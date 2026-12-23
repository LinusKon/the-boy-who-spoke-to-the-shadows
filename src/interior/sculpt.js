import {Color, PlaneGeometry, Quaternion, Vector3} from 'three';
import {drift} from './form.js';

// Modelled surfaces for things you hold up to your eye. Everything lands in
// the Workshop's current batch: no extra objects, materials or frame work.
const pi=Math.PI, still=new Quaternion(), grids=new Map(), cloth=new Color(), under=new Color();
const a=new Vector3(), b=new Vector3(), c=new Vector3();

function grid(nu,nv) {
  const key=nu*1024+nv;
  let g=grids.get(key);
  if(!g) {
    grids.set(key,g=new PlaneGeometry(1,1,nu,nv));
    g.userData.tone=new Float32Array((nu+1)*(nv+1));
    g.userData.rub=new Float32Array((nu+1)*(nv+1));
  }
  return g;
}
function join(normal,list) {
  a.set(0,0,0);
  for(const i of list) a.add(b.fromBufferAttribute(normal,i));
  a.normalize();
  for(const i of list) normal.setXYZ(i,a.x,a.y,a.z);
}

// Seen from outside u runs right and v down, as in Workshop.drape. point()
// gives [x,y,z,light,rub]: light is what is left in a fold, rub how far
// `worn` (bare hide, dried mud, faded dye) has come through. w and h are the
// size of the cut piece in metres, art a tile of the print or album atlas.
export function skin(k,mat,color,nu,nv,point,{w=1,h=1,loop=false,worn=null,art=null,uv=null}={}) {
  const g=grid(nu,nv),{position,normal,uv:map}=g.attributes,{tone,rub}=g.userData;
  for(let i=0,n=0;i<=nv;i++) for(let j=0;j<=nu;j++,n++) {
    const p=point(j/nu,i/nv);
    position.setXYZ(n,p[0],p[1],p[2]);
    tone[n]=p[3]??1;rub[n]=p[4]??0;
    if(uv) map.setXY(n,...uv(j/nu,i/nv));
    else if(art==null) map.setXY(n,j/nu*w,(1-i/nv)*h);
    else map.setXY(n,j/nu,1-i/nv);
  }
  g.computeVertexNormals();
  if(loop) for(let i=0;i<=nv;i++) join(normal,[i*(nu+1),i*(nu+1)+nu]);
  for(const row of [0,nv]) {
    const at=row*(nu+1);
    a.fromBufferAttribute(position,at);b.fromBufferAttribute(position,at+(nu>>1));
    if(a.distanceToSquared(b)<1e-10) join(normal,Array.from({length:nu+1},(_,j)=>at+j));
  }
  k.stamp(g,mat,color,0,0,0,1,1,1,still,art);
  if(worn==null) return;
  cloth.set(color);under.set(worn);
  const {rgb}=k.batch.get(mat),from=rgb.length-rub.length*3;
  const red=under.r/Math.max(.004,cloth.r)-1,green=under.g/Math.max(.004,cloth.g)-1,blue=under.b/Math.max(.004,cloth.b)-1;
  for(let n=0;n<rub.length;n++) {
    const t=Math.min(1,Math.max(0,rub[n]));
    rgb[from+n*3]*=1+red*t;rgb[from+n*3+1]*=1+green*t;rgb[from+n*3+2]*=1+blue*t;
  }
}

// Catmull-Rom through control points, t from 0 to 1.
export function through(points) {
  const n=points.length-1;
  return t=>{
    const s=Math.min(n-1e-6,Math.max(0,t*n)),i=Math.floor(s),f=s-i;
    const p=points[Math.max(0,i-1)],q=points[i],r=points[i+1],e=points[Math.min(n,i+2)],out=[];
    for(let j=0;j<q.length;j++) out.push(q[j]+.5*f*(r[j]-p[j]+f*(2*p[j]-5*q[j]+4*r[j]-e[j]+f*(3*(q[j]-r[j])+e[j]-p[j]))));
    return out;
  };
}
export const power=(x,e)=>Math.sign(x)*Math.abs(x)**e;

// A section carried along a curve without the elbows of a chain of beams.
// size(t) → [half width, half height, light, rub]. `side` fixes the width axis
// (a sawn or bent member); without it the section follows the curve.
export function limb(k,mat,color,points,size,{n=(points.length-1)*4,sides=6,square=1,side=null,open=false,worn=null}={}) {
  const at=through(points),rows=[],T=[],N=[],B=[],P=[];
  let length=0;
  for(let i=0;i<=n;i++) {
    const p=new Vector3(...at(i/n));
    a.fromArray(at(Math.min(1,i/n+.004))).sub(b.fromArray(at(Math.max(0,i/n-.004)))).normalize();
    const t=a.clone();
    if(side) c.fromArray(side);
    else if(i) c.copy(N[i-1]);
    else c.set(Math.abs(t.y)>.9?1:0,Math.abs(t.y)>.9?0:1,0);
    const x=c.addScaledVector(t,-c.dot(t)).normalize().clone();
    if(i) length+=p.distanceTo(P[i-1]);
    P.push(p);T.push(t);N.push(x);B.push(new Vector3().crossVectors(t,x));
    rows.push([i,1,0]);
  }
  // Closed ends turn over a small radius into one point.
  if(!open) {
    rows.unshift([0,0,-.62],[0,.71,-.44]);
    rows.push([n,.71,.44],[n,0,.62]);
  }
  const across=rows.length-1,radius=size(.5)[0];
  skin(k,mat,color,across,sides,(u,v)=>{
    const [i,scale,out]=rows[Math.round(u*across)],[w,h=w,light=1,rub=0]=size(i/n),angle=2*pi*v;
    const x=power(Math.cos(angle),square)*w*scale,y=power(Math.sin(angle),square)*h*scale,o=out*Math.min(w,h),p=P[i],q=N[i],r=B[i],t=T[i];
    return [p.x+q.x*x+r.x*y+t.x*o,p.y+q.y*x+r.y*y+t.y*o,p.z+q.z*x+r.z*y+t.z*o,light,rub];
  },{w:length,h:2*pi*radius,worn});
}
// Paper has been carried in a pocket, pinned or walked on. Corners lift, the
// middle keeps the memory of a fold. `wall` hangs it instead of laying it down.
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
export function leaf(k,art,x,y,z,w,h,yaw=0,{curl=.022,fold=.0025,wall=false,mat='print',color=0xe8dbc0,seed=x*7.1+z*3.7+art,follow=null}={}) {
  k.at(x,y,z,wall?0:yaw,()=>{
    const lift=corners.map((_,i)=>curl*Math.max(0,.45+.9*drift(seed+i*3.7,i)));
    skin(k,mat,color,9,11,(u,v)=>{
      const s=2*u-1,t=2*v-1;
      let rise=.0011+fold*Math.max(0,1-Math.abs(t+.06)*5)+.0016*(1+drift(s*1.3+seed,t*1.6));
      corners.forEach(([i,j],n)=>{
        const reach=Math.max(0,(s*i+t*j-.93)/1.07);
        rise+=lift[n]*reach*reach;
      });
      const px=s*w/2*(1-.6*Math.max(0,rise-.006)),pz=t*h/2;
      return wall?[px,-pz,rise]:[px,rise+(follow?follow(px,pz):0),pz];
    },{art});
  },0,wall?yaw:0);
}

// Individual stitches along a curve. path(t) sits on the surface.
export function stitch(k,color,path,count,r=.0008,fill=.63) {
  for(let i=0;i<count;i++) {
    const [x,y,z]=path(i/count),[X,Y,Z]=path((i+fill)/count);
    k.beam('linen',color,x,y,z,X,Y,Z,r);
  }
}

// Thread, eyelets and stitching: gathered per arrangement into one cluster that
// costs nothing until you are close enough to see it and never casts a shadow.
export function closeup(k,build,range=4.6) {
  if(k.fine) return build();
  const parts=k.fine=new Map();
  build();
  k.fine=null;
  const group=k.cluster(`${k.house}.${k.base>1?1:0}.fine`,range,()=>{for(const [mat,batch] of parts) k.batch.set(mat,batch);});
  for(const mesh of group.children) mesh.castShadow=false;
}
export function fine(k,build) {
  const {batch}=k;
  k.batch=k.fine;
  build();
  k.batch=batch;
}
