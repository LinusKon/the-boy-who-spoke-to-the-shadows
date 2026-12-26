// Metres, Y up. The player, the tracker and acoustics query the same registered volumes.
const CELL = 4;
const key = (x, z) => x + z * 256;
const cell = v => Math.floor(v / CELL);
const empty = [];
const stepHeight = 0.38;

function insert(index, o, padding) {
  for (let z = cell(o.z0 - padding); z <= cell(o.z1 + padding); z++) {
    for (let x = cell(o.x0 - padding); x <= cell(o.x1 + padding); x++) {
      const k = key(x, z);
      if (!index.has(k)) index.set(k, []);
      index.get(k).push(o);
    }
  }
}

const inside = (s, x, z) => s.x0 <= x && x <= s.x1 && s.z0 <= z && z <= s.z1;
const floorY = (s, z) => s.y0 + (z - s.z0) * s.slope;

export function touches(o, x, y, z, radius, height) {
  if (o.y0 >= y + height || o.y1 <= y + .09) return false;
  const dx = Math.max(o.x0 - x, 0, x - o.x1), dz = Math.max(o.z0 - z, 0, z - o.z1);
  return dx*dx + dz*dz < radius*radius;
}

export class Space {
  boxes = new Map();
  slabs = new Map();
  doors = [];
  hides = [];
  links = [];
  rattles = [];
  // Compressors on the house current.
  motors = [];
  lights = [];
  porches = [];
  decks = [];
  tapes = [];
  loot = [];
  cells = [];
  // Things that make him say something when he first looks at them.
  sights = [];
  rayId = 0;
  rooms = [];
  limits = {x0: 14, z0: 10, x1: 244, z1: 165};
  ground = () => 0;
  material = () => 'grass';

  block(x0, y0, z0, x1, y1, z1, {opaque=true, solid=true}={}) {
    const box = {x0,y0,z0,x1,y1,z1,opaque,solid,enabled:true,door:null};
    // Padded so a capsule near a hash-cell edge reads from one bucket only.
    insert(this.boxes,box,.65);
    return box;
  }

  floor(x0, z0, x1, z1, y, surface='wood') {
    insert(this.slabs,{x0,z0,x1,z1,y0:y,slope:0,surface},0);
    this.block(x0,y-.10,z0,x1,y-.007,z1,{solid:false});
  }

  ramp(x0, z0, x1, z1, y0, y1, surface='wood') {
    insert(this.slabs,{x0,z0,x1,z1,y0,slope:(y1-y0)/(z1-z0),surface},0);
  }

  door({id,box,parts=empty,pose,open=false}) {
    const d = {id,box,parts,pose,initial:open,open,amount:+open,broken:0,leaves:[],
      x:(box.x0+box.x1)*.5, y:box.y0, z:(box.z0+box.z1)*.5};
    box.door=d;
    // Register the leaf's other resting place too. Paths through a doorway
    // must go around the end of an open door, not through the wood.
    d.pose(1);
    for(const {moving,side} of parts){
      const {x,z}=moving.position,w=side*Math.max(box.x1-box.x0,box.z1-box.z0)/parts.length;
      const a=moving.rotation.y,u=x+Math.cos(a)*w,v=z-Math.sin(a)*w;
      const leaf=this.block(Math.min(x,u)-.04,box.y0,Math.min(z,v)-.04,
        Math.max(x,u)+.04,box.y1,Math.max(z,v)+.04,{opaque:box.opaque});
      leaf.parked=d;d.leaves.push(leaf);
    }
    this.doors.push(d);this.poseDoor(d,d.amount);
    return d;
  }

  poseDoor(d,amount){
    d.pose(amount);
    d.box.enabled=!d.open||amount<(d.broken?.71:.93);
    for(const leaf of d.leaves)leaf.enabled=!d.broken&&amount>.81;
  }

  // Local contact hull of an articulated actor, independent of rendering
  // tier and field of view. Reuse the result array and the ray visit stamp.
  solids(p,r,h,out){
    out.length=0;
    const edge=r-.64,stamp=++this.rayId;
    for(let ix=cell(p.x-edge);ix<=cell(p.x+edge);ix++){
      for(let iz=cell(p.z-edge);iz<=cell(p.z+edge);iz++){
        for(const b of this.boxes.get(key(ix,iz))||empty){
          if(b.stamp===stamp||!b.enabled||!b.solid)continue;
          b.stamp=stamp;
          if(touches(b,p.x,p.y,p.z,r,h))out.push(b);
        }
      }
    }
  }

  level(x,z,fromY) {
    if (!inside(this.limits,x,z)) return -Infinity;
    let level=this.ground(x,z);
    for (const s of this.slabs.get(key(cell(x),cell(z))) || empty) {
      if (!inside(s,x,z)) continue;
      const y=floorY(s,z);
      if (s.slope) return y;
      if (y<=fromY+stepHeight && y>level) level=y;
    }
    return level;
  }

  surface(x,y,z) {
    const s=this.slabs.get(key(cell(x),cell(z)));
    if(s)for(let i=s.length-1;i>=0;i--){
      if(inside(s[i],x,z)&&Math.abs(floorY(s[i],z)-y)<.12)return s[i].surface;
    }
    return this.material(x,z);
  }

  obstacle(x,y,z,r,h,passDoors=false) {
    for(const o of this.boxes.get(key(cell(x),cell(z)))||empty) {
      if(!o.solid||passDoors&&o.door)continue;
      // Reserve the open leaf as soon as it moves. Sight still follows the
      // hinge, but a runner cannot step into the leaf before it settles.
      if((o.enabled||o.parked&&!o.parked.broken&&(passDoors||o.parked.open))&&touches(o,x,y,z,r,h))return o;
    }
    return null;
  }

  walkY(x,z,fromY,r,h,passDoors=false) {
    const y=this.level(x,z,fromY);
    if(Math.abs(y-fromY)>stepHeight||this.obstacle(x,y,z,r,h,passDoors))return -Infinity;
    return y;
  }

  // The first intersection, as a fraction of the segment. March buckets, not geometry.
  ray(a,b, ignore=null,passDoors=false,physical=false) {
    let x=cell(a.x),z=cell(a.z),hit=1;
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
    const ix=1/(dx||1e-12),iy=1/(dy||1e-12),iz=1/(dz||1e-12);
    const sx=dx>0?1:-1,sz=dz>0?1:-1;
    const tx=dx?CELL*Math.abs(ix):Infinity,tz=dz?CELL*Math.abs(iz):Infinity;
    let nextX=dx?((x+(dx>0))*CELL-a.x)*ix:Infinity;
    let nextZ=dz?((z+(dz>0))*CELL-a.z)*iz:Infinity;
    const stamp=++this.rayId;
    while (true) {
      for (const o of this.boxes.get(key(x,z))||empty) {
        if (!o.enabled||(!o.opaque&&!(physical&&o.solid))||o===ignore||ignore&&o.parked?.box===ignore||o.stamp===stamp||passDoors&&o.door) continue;
        o.stamp=stamp;
        const near=Math.max(0,((dx<0?o.x1:o.x0)-a.x)*ix,
          ((dy<0?o.y1:o.y0)-a.y)*iy, ((dz<0?o.z1:o.z0)-a.z)*iz);
        if(near>=hit)continue;
        const far=Math.min(((dx<0?o.x0:o.x1)-a.x)*ix,
          ((dy<0?o.y0:o.y1)-a.y)*iy, ((dz<0?o.z0:o.z1)-a.z)*iz);
        if(far>near)hit=near;
      }
      if(hit<=Math.min(nextX,nextZ))return hit;
      if(nextX<nextZ){x+=sx;nextX+=tx}else{z+=sz;nextZ+=tz}
    }
  }

  room(x,y,z) {return this.rooms.find(o=>inside(o,x,z)&&y>=o.y0-.12&&y<o.y1-.12)}
}
