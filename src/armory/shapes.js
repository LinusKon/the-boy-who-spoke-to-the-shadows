import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU=2*Math.PI;
const power=(x,n)=>Math.sign(x)*Math.abs(x)**n;
const point=new T.Vector3(),tint=new T.Color();

// A section is a varying superellipse in a moving frame. Close the normals
// across the UV seam, but not across abrupt changes of material.
function surface(rows,sides,section){
  const count=(sides+1)*rows,xyz=new Float32Array(count*3),uv=new Float32Array(count*2),rgb=new Float32Array(count*3);
  const index=new Uint16Array((rows-1)*sides*6);
  let v=0,k=0;
  for(let i=0;i<rows;i++){
    const {p,right,up,w,h,round,u,color,sideUV}=section(i);
    for(let j=0;j<=sides;j++,v++){
      const theta=j/sides*TAU;
      const y=-power(Math.cos(theta),round);
      point.copy(p).addScaledVector(right,w*power(Math.sin(theta),round)).addScaledVector(up,h*y);
      point.toArray(xyz,v*3);uv[2*v]=u;
      // Project the engraving onto the cheeks, keeping the design true
      // across the near-flat area of a very rounded rectangle.
      uv[2*v+1]=sideUV?.5+(.25-.23*y)*(j<sides/2?1:-1):1-j/sides;
      tint.setHex(color).toArray(rgb,v*3);
      if(i&&j){
        const a=v-sides-2;
        index[k++]=a;index[k++]=a+1;index[k++]=v;index[k++]=v;index[k++]=v-1;index[k++]=a;
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(xyz,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));
  g.setAttribute('color',new T.BufferAttribute(rgb,3));g.setIndex(new T.BufferAttribute(index,1));g.computeVertexNormals();
  const n=g.attributes.normal;
  for(let a=0;a<count;a+=sides+1){
    const b=a+sides;
    point.set(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();
    n.setXYZ(a,point.x,point.y,point.z);n.setXYZ(b,point.x,point.y,point.z);
  }
  return g;
}

// The small sculpting coordinates are scaled to the scene once, on the root.
export function shapes(mats,draw){
  const batches=new Map();
  function put(g,material,color,x=0,y=0,z=0,rx=0,ry=0,rz=0){
    if(rx)g.rotateX(rx);if(ry)g.rotateY(ry);if(rz)g.rotateZ(rz);
    if(x||y||z)g.translate(x,y,z);
    if(!g.attributes.color){
      const rgb=new Float32Array(g.attributes.position.count*3);tint.setHex(color);
      for(let i=0;i<rgb.length;i+=3)tint.toArray(rgb,i);
      g.setAttribute('color',new T.BufferAttribute(rgb,3));
    }
    if(!g.index){
      const indices=new Uint16Array(g.attributes.position.count);
      for(let i=0;i<indices.length;i++)indices[i]=i;
      g.setIndex(new T.BufferAttribute(indices,1));
    }
    if(!batches.has(material))batches.set(material,[]);
    batches.get(material).push(g);
  }
  const box=(x,y,z,w,h,d,r,col,rx,ry,rz)=>put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),'steel',col,x,y,z,rx,ry,rz);
  const ring=(x,y,z,r,s,col,ry=0)=>put(new T.TorusGeometry(r,s,6,32),'steel',col,x,y,z,0,ry);
  const disk=(x,y,z,r,d,col,ry=0)=>put(new T.CylinderGeometry(r,r,d,28),'steel',col,x,y,z,Math.PI/2,ry);
  function wire(path,r,color,material='steel',sides=6){
    const curve=new T.CatmullRomCurve3(path.map(a=>new T.Vector3(...a)));
    put(new T.TubeGeometry(curve,path.length*3,r,sides),material,color);
  }
  function loft(material,sections,col=0xffffff,round=1,sides=32){
    const right=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),p=new T.Vector3();
    const start=sections[0][0],length=sections.at(-1)[0]-start;
    put(surface(sections.length,sides,i=>{
      const [z,w,low,high,color=col,x=0]=sections[i];
      p.set(x,(low+high)*.5,z);
      return {p,right,up,w,h:(high-low)*.5,round,u:(z-start)/length,color,sideUV:material==='lock'||material==='copper'};
    }),material);
  }
  function sweep(material,sections,col,axis,round=1,sides=16){
    const path=new T.CatmullRomCurve3(sections.map(([x,y,z])=>new T.Vector3(x,y,z)));
    const right=new T.Vector3(...axis),up=new T.Vector3(),p=new T.Vector3(),d=new T.Vector3();
    const last=sections.length-1;
    put(surface(last*2+1,sides,i=>{
      const a=sections[i>>1],b=sections[Math.min(last,(i>>1)+1)],u=i/(2*last);
      const w=i%2?(a[3]+b[3])/2:a[3],h=i%2?(a[4]+b[4])/2:a[4];
      path.getPoint(u,p);path.getTangent(u,d);
      up.crossVectors(d,right).normalize();right.crossVectors(up,d).normalize();
      return {p,right,up,w,h,round,u,color:a[5]??col};
    }),material);
  }
  draw({put,box,ring,disk,wire,loft,sweep});
  const root=new T.Group();
  for(const [key,list] of batches){
    const mesh=new T.Mesh(list.length===1?list[0]:mergeGeometries(list),mats[key]);
    mesh.receiveShadow=true;root.add(mesh);
  }
  return root;
}
