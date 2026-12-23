// The hunter uses the same walk test as a player, but can plan through a door.
// Keep a dense terrain layer and a sparse second floor, not a 3D voxel world.
export const hunterRadius = .252, hunterHeight = 1.42;
const GRID = .29;
// A tangent can cut a rounded post *between* two valid test points.
// Plan with the hypotenuse of radius and half the step, then walk with
// the true radius. Diagonal edges require both side cells to be clear.
const gridClearance=Math.hypot(hunterRadius, GRID/2)+.002;
const sweepClearance=Math.hypot(hunterRadius, GRID/4)+.002;
const X = [0, 1, 0, -1, 1, 1, -1, -1];
const Z = [-1, 0, 1, 0, -1, 1, 1, -1];

export function straight(space, a, b, radius = sweepClearance, height = hunterHeight, doors = true) {
  const dx=b.x-a.x, dz=b.z-a.z;
  // The current foot can be partway between two clearance samples on a
  // tangent. In this case a shortcut may go *away* from the nearest corner
  // (so escape is possible), never deeper into its safety margin.
  const edge=space.obstacle(a.x,a.y,a.z,radius,height,doors);
  if(edge){
    const nx=a.x-Math.max(edge.x0,Math.min(edge.x1,a.x));
    const nz=a.z-Math.max(edge.z0,Math.min(edge.z1,a.z));
    if(nx*dx+nz*dz<0)return false;
  }
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.145));
  let y=a.y;
  for (let i=1;i<=steps;i++) {
    y=space.walkY(a.x+dx*i/steps,a.z+dz*i/steps,y,radius,height,doors);
    if (y===-Infinity) return false;
  }
  return Math.abs(b.y-y)<.22;
}

// Binary heap. A node may be reinserted with a better cost; stale entries are
// skipped once it has been expanded. Storage is reused across chases.
class Frontier {
  ids=[];
  costs=[];
  size=0;
  push(id,cost){
    const {ids,costs}=this;
    let i=this.size++;
    while(i>0){
      const parent=(i-1)>>1;
      if(costs[parent]<=cost)break;
      ids[i]=ids[parent]; costs[i]=costs[parent]; i=parent;
    }
    ids[i]=id; costs[i]=cost;
  }
  pop(){
    const {ids,costs}=this, n=--this.size, top=ids[0], id=ids[n], cost=costs[n];
    let i=0, child=1;
    while(child<n){
      if(child+1<n&&costs[child+1]<costs[child])child++;
      if(costs[child]>=cost)break;
      ids[i]=ids[child];costs[i]=costs[child]; i=child;child=i*2+1;
    }
    ids[i]=id;costs[i]=cost;
    return top;
  }
}

export class Navigation {
  jumps=new Map();
  queue=new Frontier();
  stamp=0;

  constructor(space) {
    this.space=space;
    const {x0,z0,x1,z1}=space.limits;
    // Leave an impassable border for neighbour queries.
    this.x0=x0-GRID; this.z0=z0-GRID;
    this.w=3+Math.round((x1-x0)/GRID); this.d=3+Math.round((z1-z0)/GRID);
    const n=this.w*this.d;
    this.offset=X.map((dx,i)=>dx+this.w*Z[i]);
    const floor=new Float32Array(n).fill(-Infinity), roofs=[], indices=[];
    this.upper=new Int32Array(n);
    for (let j=1;j<this.d-1;j++) {
      const z=this.z0+GRID*j;
      for (let i=1;i<this.w-1;i++) {
        const x=this.x0+GRID*i, id=j*this.w+i;
        const high=space.level(x,z,Infinity);
        if(high===-Infinity)continue;
        const low=space.level(x,z,high-.45);
        const stacked=high-low>hunterHeight+.1&&low!==-Infinity;
        const ground=stacked?low:high;
        if(!space.obstacle(x,ground,z,gridClearance,hunterHeight,true))floor[id]=ground;
        if(stacked&&!space.obstacle(x,high,z,gridClearance,hunterHeight,true)){
          this.upper[id]=n+indices.length;
          indices.push(id);roofs.push(high);
        }
      }
    }
    const total=n+indices.length;
    this.indices=Int32Array.from(indices);
    this.y=new Float32Array(total);this.y.set(floor);this.y.set(roofs,n);
    this.cost=new Float32Array(total);
    this.prev=new Int32Array(total);
    this.visited=new Int32Array(total);
    for(const link of space.links){
      const a=this.nearest(link.a), b=this.nearest(link.b);
      if(a<0||b<0)throw new Error(`Unreachable: ${link.name}`);
      this.jumps.set(a,{other:b,from:link.a,to:link.b,link});
      this.jumps.set(b,{other:a,from:link.b,to:link.a,link});
    }
  }

  index(id){return id<this.upper.length?id:this.indices[id-this.upper.length]}
  point(id){
    const p=this.index(id);
    return {x:this.x0+(p%this.w)*GRID, z:this.z0+Math.floor(p/this.w)*GRID, y:this.y[id]};
  }

  adjacent(base,y,allow=.37) {
    if(Math.abs(this.y[base]-y)<=allow)return base;
    const up=this.upper[base];
    return up&&Math.abs(this.y[up]-y)<=allow?up:-1;
  }

  // A foot may be on a threshold or exactly between grid cells. Check the
  // final connector as well, rather than snapping across a thin room wall.
  nearest(p, walk=true){
    const ix=Math.round((p.x-this.x0)/GRID), iz=Math.round((p.z-this.z0)/GRID);
    let best=-1, min=Infinity;
    for(let ring=0;ring<=8;ring++){
      const reach=(ring-.5)*GRID;
      if(ring&&min<reach*reach)break;
      for (let z=iz-ring;z<=iz+ring;z++)for (let x=ix-ring;x<=ix+ring;x++){
        if(Math.max(Math.abs(z-iz),Math.abs(x-ix))!==ring||x<=0||x>=this.w-1||z<=0||z>=this.d-1)continue;
        const id=this.adjacent(z*this.w+x,p.y,walk?.48:1.24);
        if(id<0)continue;
        const q=this.point(id),d=(p.x-q.x)**2+(p.z-q.z)**2+(p.y-q.y)**2;
        if(d<min&&(!walk||straight(this.space,p,q))){min=d;best=id;}
      }
    }
    return best;
  }

  path(start,end,range=Infinity){
    if(straight(this.space,start,end))return [end];
    const from=this.nearest(start);
    let to=this.nearest(end),exact=to>=0;
    if(!exact)to=this.nearest(end,false);
    if(from<0||to<0)return [];
    const {queue,visited,cost,prev}=this,stamp=++this.stamp;
    const target=this.index(to),tx=target%this.w,tz=Math.floor(target/this.w);
    // Local ambushes need no detours across the farm. Budget in grid steps,
    // including the cheapest remaining walk and a cell at either connector.
    const budget=range/GRID+2;
    const visit=(parent,id,base,g)=>{
      if(visited[id]===-stamp||visited[id]===stamp&&cost[id]<=g)return;
      const dx=Math.abs(tx-base%this.w),dz=Math.abs(tz-Math.floor(base/this.w));
      const steps=Math.max(dx,dz)+Math.min(dx,dz)*.414;
      if(g+steps>budget)return;
      const h=steps+Math.abs(this.y[id]-this.y[to])*2;
      prev[id]=parent;cost[id]=g;visited[id]=stamp;queue.push(id,g+h*1.21);
    };
    queue.size=0;
    visit(-1,from,this.index(from),0);
    while(queue.size){
      const id=queue.pop();
      if(visited[id]===-stamp)continue;
      visited[id]=-stamp;
      if(id===to)return this.unpack(id,exact?end:null);
      const base=this.index(id),y=this.y[id],g=cost[id];
      let sides=0;
      for(let i=0;i<8;i++){
        // A diagonal may not cut a corner, even across a staircase landing.
        if(i>=4&&(!(sides&1<<(i-4))||!(sides&1<<((i-3)%4))))continue;
        const dst=base+this.offset[i],next=this.adjacent(dst,y);
        if(next<0)continue;
        if(i<4)sides|=1<<i;
        visit(id,next,dst,g+(i<4?1:Math.SQRT2));
      }
      const jump=this.jumps.get(id);
      if(jump)visit(id,jump.other,this.index(jump.other),g+25);
    }
    return [];
  }

  unpack(id,end){
    const reverse=end?[end]:[];
    let direction=0;
    while(id!==-1){
      const previous=this.prev[id], jump=this.jumps.get(previous);
      const step=this.index(id)-this.index(previous);
      // Consecutive collinear cells need no extra waypoints.
      if(jump?.other===id){
        reverse.push(this.point(id),{...jump.to,via:jump},jump.from);
        direction=0;
      }else{
        if(step!==direction||previous===-1)reverse.push(this.point(id));
        direction=step;
      }
      id=previous;
    }
    return reverse.reverse();
  }
}
