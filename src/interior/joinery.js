import {BufferGeometry, Float32BufferAttribute, Quaternion, Euler} from 'three';

// Run a cutter profile (height, projection in metres) down the length of a
// board. Use only the exposed faces, with separate normals at every arris.
// Ends die into another timber, a corner block or a sheet-metal stop.
const sections=new Map(), rotation=new Quaternion(), angles=new Euler();
function section(path) {
  const g=new BufferGeometry(), vertices=[],uv=[],index=[];
  let v=0;
  for(let i=1;i<path.length;i++) {
    const [y,z]=path[i-1], [Y,Z]=path[i], j=vertices.length/3;
    vertices.push(-.5,y,z,.5,y,z,-.5,Y,Z,.5,Y,Z);
    uv.push(0,v,1,v);
    v+=Math.hypot(y-Y,z-Z);
    uv.push(0,v,1,v);
    index.push(j,j+1,j+2,j+2,j+1,j+3);
  }
  g.setAttribute('position',new Float32BufferAttribute(vertices,3));
  g.setAttribute('uv',new Float32BufferAttribute(uv,2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function mould(k,path,m,c,x,y,z,length,rx=0,ry=0,rz=0) {
  let g=sections.get(path);
  if(!g) sections.set(path,g=section(path));
  // One grain offset, as for a sawn Workshop timber. stamp copies directly
  // into the current batch so the same short strip can serve the whole run.
  const u=k.rand(), uv=g.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setX(i,u+(i&1));
  k.stamp(g,m,c,x,y,z,length,1,1,rotation.setFromEuler(angles.set(rx,ry,rz,'YXZ')));
}

// Room-facing and weather-facing parts of the same stock.
export function bothFaces(path) {
  return path.concat(path.map(([y,z])=>[y,-z]).reverse(),[path[0]]);
}

export const drip=[[-.024,-.054],[-.024,.011],[-.018,.022],[-.008,.025],[.007,.043],[.011,.056],[.026,.056],[.026,-.054]];
export const handrail=bothFaces([[-.023,.052],[-.015,.058],[-.001,.059],[.014,.051],[.024,.026]]);
