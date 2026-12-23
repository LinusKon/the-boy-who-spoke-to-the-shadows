import {Vector3} from 'three';
import {hunterRadius,hunterHeight} from './navigation.js';
import {flat} from './rules.js';

// Somewhere to stand unseen, with one edge to look round. Root, edge and face
// are one record: the path ends at it, the pose holds on to it, and the gaze,
// the lamp and the scratching nails are measured against the same points.
export const brow=1.5,spill=.36;
const solids=[],probe=new Vector3(),chest=new Vector3();
const outline=[[0,1.1],[0,1.62],[-.29,.95],[.29,.95],[0,.3]];

export function concealed(space,eye,root,toward){
  for(const [side,up] of outline){
    probe.set(root.x+toward.z*side,root.y+up,root.z-toward.x*side);
    if(space.ray(eye,probe)>.985)return false;
  }
  return true;
}

function consider(space,eye,from,box,x,z,side,radius,found){
  const cx=(box.x0+box.x1)/2,cz=(box.z0+box.z1)/2;
  const span=Math.hypot(eye.x-x,eye.z-z);
  if(span<5||span>23)return;
  const toward={x:(eye.x-x)/span,z:(eye.z-z)/span};
  const out={x:toward.z*side,z:-toward.x*side};
  // Corner boards stand a little proud of the wall that stops a body.
  const edge=new Vector3(x+out.x*.055,0,z+out.z*.055);
  if(radius)edge.set(cx+out.x*radius,0,cz+out.z*radius);
  const back=radius?radius+.45:.6;
  const root=new Vector3((radius?cx:x-out.x*.45)-toward.x*back,0,(radius?cz:z-out.z*.45)-toward.z*back);
  root.y=space.level(root.x,root.z,from.y+.3);
  if(!(Math.abs(root.y-from.y)<1.4)||space.obstacle(root.x,root.y,root.z,hunterRadius+.02,hunterHeight)||
    space.surface(root.x,root.y,root.z)==='water')return;
  edge.y=root.y;
  const face=new Vector3(edge.x+out.x*spill,root.y+brow,edge.z+out.z*spill);
  // It must fit past the edge from behind it, not lean through a side wall.
  // A trunk is round; the corners of its box are only air.
  chest.set(root.x,root.y+brow,root.z);
  if(space.ray(chest,face,radius?box:null)<.985||space.ray(eye,face)<.985||!concealed(space,eye,root,toward))return;
  found.push({root,edge,out,toward,radius,face,span});
}

// Both silhouette edges of every tall opaque thing around `from`.
export function blinds(space,eye,from,range){
  const found=[];
  space.solids(from,range,1.6,solids);
  for(const b of solids){
    if(!b.opaque||b.door||b.parked||b.y1-from.y<1.7||b.y0-from.y>.45)continue;
    const cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2;
    if(b.round){
      for(const side of [-1,1])consider(space,eye,from,b,cx,cz,side,b.round,found);
      continue;
    }
    const dx=cx-eye.x,dz=cz-eye.z;
    let low=Infinity,high=-Infinity,left,right;
    for(const x of [b.x0,b.x1])for(const z of [b.z0,b.z1]){
      const u=x-eye.x,v=z-eye.z;
      const angle=(dx*v-dz*u)/(dx*u+dz*v);
      if(angle<low){low=angle;left=[x,z];}
      if(angle>high){high=angle;right=[x,z];}
    }
    for(const [x,z] of [left,right]){
      const side=Math.sign((eye.z-z)*(x-cx)-(eye.x-x)*(z-cz));
      if(side)consider(space,eye,from,b,x,z,side,0,found);
    }
  }
  return found;
}

export function length(from,path){
  let d=0,p=from;
  for(const q of path){d+=q.via?9:flat(p,q);p=q;}
  return d;
}

// Every stretch of the way there stays out of his sight.
export function unseen(space,eye,from,path){
  let p=from;
  for(const q of path){
    if(q.via)return false;
    const n=Math.ceil(flat(p,q)/.9);
    for(let i=1;i<=n;i++){
      probe.set(p.x+(q.x-p.x)*i/n,p.y+(q.y-p.y)*i/n+1,p.z+(q.z-p.z)*i/n);
      if(space.ray(eye,probe)>.985)return false;
    }
    p=q;
  }
  return true;
}
