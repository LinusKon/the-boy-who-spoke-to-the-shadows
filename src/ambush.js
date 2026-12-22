import {Vector3} from 'three';
import {clamp,flat} from './rules.js';
import {straight} from './navigation.js';

const aim=new Vector3(),point=new Vector3(),nearby=[];
const sides=[1,-1];

// A closed leaf and its parked box bound the whole quarter turn. Keep the
// knocker, or another door's hammer, out of that space even while it's empty.
function swept(space,t,pad){
  for(const d of space.doors){
    if(d===t.anchor||d.broken||d.box.y1<t.y+t.height-.2||d.y>t.y+t.height+.2)continue;
    const b=d.box;
    for(const l of d.leaves){
      if(t.x>=Math.min(b.x0,l.x0)-pad&&t.x<=Math.max(b.x1,l.x1)+pad&&
        t.z>=Math.min(b.z0,l.z0)-pad&&t.z<=Math.max(b.z1,l.z1)+pad)return true;
    }
  }
  return false;
}

// The long axis turns parallel to a jamb as the timber glances off the
// creature. Pick a side with an actual strip of floor, not a stairwell.
function landing(space,t,nx,nz,side){
  const offset=side*.61*t.width/.43;
  for(let i=0;i<5;i++){
    const x=t.x+nz*offset+nx*(.15+i*.24),z=t.z-nx*offset+nz*(.15+i*.24);
    if(Math.abs(space.walkY(x,z,t.y,.155,.37)-t.y)>.065)return false;
  }
  return true;
}

function lintel(g,t){
  const {space,eye,look}=g;
  let best=2.35;
  for(const d of space.doors){
    if(Math.abs(d.y-g.player.y)>.38||flat(d,eye)>2.4)continue;
    const b=d.box,w=b.x1-b.x0,l=b.z1-b.z0,wide=w>l;
    const depth=wide?look.z:look.x;
    if(Math.abs(depth)<.43)continue;
    const range=(wide?d.z-eye.z:d.x-eye.x)/depth;
    if(range<.12||range>best)continue;
    aim.copy(eye).addScaledVector(look,range);
    if(Math.abs(wide?aim.x-d.x:aim.z-d.z)>Math.max(w,l)/2+.055)continue;
    if(aim.y<d.y+1.43||aim.y>b.y1+.27)continue;
    best=range;
    if(d.broken||d.brace||d.leaves.length!==1||b.y1-d.y<2.1||b.y1-d.y>2.55){
      t.reason=d.broken?'The door is gone':d.brace?'Pull the wedges out first':'Find a full-height single door';
      continue;
    }
    // Use the normal *away* from the parked leaf, not the player's side.
    // This stays fixed through opening, closing and hinges on either jamb.
    const leaf=d.leaves[0],nx=wide?0:Math.sign(2*d.x-leaf.x0-leaf.x1),nz=wide?Math.sign(2*d.z-leaf.z0-leaf.z1):0;
    t.x=d.x+.31*nx;t.z=d.z+.31*nz;t.yaw=Math.atan2(nx,nz);
    t.y=space.level(t.x,t.z,d.y);t.height=b.y1-.33-t.y;t.width=Math.max(w,l)*.43;
    t.anchor=d;
    point.set(t.x,t.y+t.height,t.z);
    if(d.box.enabled&&(eye.x-d.x)*nx+(eye.z-d.z)*nz<0)t.reason='Open it or go round to the other side';
    else if(eye.distanceToSquared(point)>2.55**2||space.ray(eye,point)<.999||!straight(space,g.player,t,.08,.8,false))t.reason='Get a clear view of the lintel';
    else if(Math.abs(t.y-d.y)>.12||space.obstacle(t.x,t.y,t.z,.24,t.height+.15)||swept(space,t,.62))t.reason='No room for the hammer';
    else{
      t.side=sides.find(s=>landing(space,t,nx,nz,s));
      t.reason=t.side?'':'No clear floor beside this door';
    }
  }
}

function wall(g,t){
  const {space,eye,look}=g;
  aim.copy(eye).addScaledVector(look,2.18);
  const fraction=space.ray(eye,aim);
  if(fraction===1)return;
  aim.lerpVectors(eye,aim,fraction);
  if(aim.y-g.player.y<1.2||aim.y-g.player.y>1.98)return;
  // Resolve the exact face hit by the sight ray. Non-solid crops, windows,
  // tree volumes, furniture backs and either resting pose of a door are out.
  point.copy(aim);point.y-=.18;space.solids(point,.65,.36,nearby);
  for(const b of nearby){
    if(!b.opaque||b.door||b.parked||b.y1-b.y0<2||aim.y<b.y0+.24||aim.y>b.y1-.24)continue;
    const nx=Math.abs(aim.x-b.x0)<.0001?-1:Math.abs(aim.x-b.x1)<.0001?1:0;
    const nz=Math.abs(aim.z-b.z0)<.0001?-1:Math.abs(aim.z-b.z1)<.0001?1:0;
    if(Math.abs(nx)+Math.abs(nz)!==1||nx*look.x+nz*look.z>-.42)continue;
    const depth=nx?b.x1-b.x0:b.z1-b.z0,lo=nx?b.z0:b.x0,hi=nx?b.z1:b.x1;
    const hit=nx?aim.z:aim.x;
    if(hit<lo||hit>hi||depth<.1||depth>.21||hi-lo<.1)continue;
    const post=hi-lo<.21;
    const u=post?(lo+hi)/2:hit;
    t.x=(nx?aim.x:u)+nx*.11;t.z=(nz?aim.z:u)+nz*.11;t.yaw=Math.atan2(nx,nz);
    const x=t.x+.15*nx,z=t.z+.15*nz;
    t.y=space.level(x,z,g.player.y);t.height=clamp(aim.y-t.y,1.36,1.74);t.width=.2;
    t.anchor=b;
    point.set(t.x,t.y+t.height,t.z);
    if(Math.abs(t.y-g.player.y)>.32||space.surface(x,t.y,z)==='water'||space.ray(eye,point)<.999||!straight(space,g.player,t,.08,.8,false))t.reason='Get closer to a clear wall';
    else if(swept(space,t,.27))t.reason='In the way of a door';
    else if(!post&&Math.min(u-lo,hi-u)<.25||space.obstacle(x,t.y,z,.23,t.height+.23))t.reason='Find a clear patch of wall';
    else t.reason='';
    return;
  }
}

export function mount(g,t){
  if(t.kind==='drop'){
    t.reason='Aim at the top of a full-height door';lintel(g,t);
  }else{
    t.reason='Aim at a wall or post at eye level';wall(g,t);
  }
  if(!t.reason&&g.traps.some(o=>Math.abs(t.y-o.y)<.65&&flat(o,t)<1.28))t.reason='Another trap is too close';
  t.valid=!t.reason;
  return t;
}

export function under(g,h,t){
  const d=t.anchor,p=h.feet;
  if(!d.open||d.box.enabled||d.broken||Math.abs(p.y-t.y)>.4||flat(p,t)>1.25)return false;
  // Sweep the mass from hips to shoulders, not the forward-reaching claws.
  // The depth is wider than one full-speed physics step even side-on.
  const s=Math.sin(t.yaw),c=Math.cos(t.yaw),x=p.x-t.x,z=p.z-t.z;
  const depth=x*s+z*c,along=x*c-z*s,angle=h.yaw-t.yaw;
  const a=1/(Math.cos(angle)||1e-12),b=1/(Math.sin(angle)||1e-12);
  const u=(depth-.2)*a,v=(depth+.2)*a,l=(along-t.width)*b,r=(along+t.width)*b;
  if(Math.max(0,Math.min(u,v),Math.min(l,r))>Math.min(.7,Math.max(u,v),Math.max(l,r)))return false;
  aim.set(p.x,p.y+.95,p.z);point.set(t.x,t.y+.95,t.z);
  return g.space.ray(aim,point)===1;
}
