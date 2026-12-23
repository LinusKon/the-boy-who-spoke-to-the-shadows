import * as T from 'three';

// Outlines run anticlockwise with a normal at each point: [x,y,nx,ny,...].
const TAU=Math.PI*2;
export function circle(r=0,sides=32,x=0,y=0){
  const o=[];
  for(let i=0;i<=sides;i++){const a=TAU*i/sides,c=Math.cos(a),s=Math.sin(a);o.push(x+r*c,y+r*s,c,s);}
  return o;
}
export function rounded(w,h,r,x=0,y=0,steps=5){
  const o=[];
  for(let q=0;q<4;q++){
    const cx=x+(q===0||q===3?1:-1)*(w/2-r),cy=y+(q<2?1:-1)*(h/2-r);
    for(let i=0;i<=steps;i++){
      const a=(q+i/steps)*Math.PI/2,c=Math.cos(a),s=Math.sin(a);
      o.push(cx+r*c,cy+r*s,c,s);
    }
  }
  o.push(o[0],o[1],o[2],o[3]);return o;
}
// Straight runs that keep their corner; the normal changes, not the point.
export function polygon(...points){
  const o=[],n=points.length;
  for(let i=0;i<n;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%n],l=Math.hypot(bx-ax,by-ay),nx=(by-ay)/l,ny=(ax-bx)/l;
    o.push(ax,ay,nx,ny,bx,by,nx,ny);
  }
  return o;
}
// The same outline without its lowest run, for a wall that is made apart.
export function openBelow(o){
  const n=(o.length-4)/16,cut=n*12;
  return [...o.slice(cut,-4),...o.slice(0,cut)];
}
export function milled(r,ridges,depth,x=0,y=0){
  const o=[];
  for(let i=0;i<=ridges*4;i++){
    const a=TAU*i/ridges/4,k=i%4,rr=r-(k===0||k===3?0:depth),lean=k<2?.46:-.46;
    o.push(x+rr*Math.cos(a),y+rr*Math.sin(a),Math.cos(a+lean),Math.sin(a+lean));
  }
  return o;
}
const toShape=(o,shape=new T.Shape())=>{
  for(let i=0;i<o.length-4;i+=4)shape[i?'lineTo':'moveTo'](o[i],o[i+1]);
  shape.closePath();return shape;
};
export function plate(outline,...holes){
  const shape=toShape(outline);
  shape.holes=holes.map(h=>toShape(h,new T.Path()));
  return shape;
}

const p=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3(),euler=new T.Euler(),step=new T.Matrix4();
// Everything is drawn in millimetres, front towards +Z, and is committed
// into one set of indexed arrays. Nothing here survives to the first frame.
export class Bench{
  pos=[];nor=[];uv=[];rgb=[];coat=[];kind=[];ink=[];idx=[];
  frame=new T.Matrix4();
  at(x,y,z,make,rx=0,ry=0,rz=0){
    const prior=this.frame;
    this.frame=step.makeRotationFromEuler(euler.set(rx,ry,rz)).setPosition(x,y,z).clone().premultiply(prior);
    make();this.frame=prior;return this;
  }
  vertex(x,y,z,nx,ny,nz,u,v,c,wear=0,ink){
    p.set(x,y,z).applyMatrix4(this.frame);n.set(nx,ny,nz).applyNormalMatrix(normal);
    this.pos.push(p.x*.001,p.y*.001,p.z*.001);this.nor.push(n.x,n.y,n.z);this.uv.push(u,v);
    this.rgb.push(c.color.r,c.color.g,c.color.b);this.coat.push(c.rough,c.metal,wear,c.gain);this.kind.push(c.kind,c.shows);
    if(ink)this.ink.push(ink[0],ink[1],1);else this.ink.push(0,0,0);
    return this.pos.length/3-1;
  }
  // rings: [inset, z, wear?] from the back round to the front. Convex turns
  // are rubbed, concave ones hold dust, both within a few millimetres.
  sweep(outline,rings,c,{front=false,back=false,crease=.72,wear=1,ink}={}){
    normal.getNormalMatrix(this.frame);
    const count=outline.length/4,list=[];
    const facing=k=>{
      const da=rings[k][0]-rings[k+1][0],dz=rings[k+1][1]-rings[k][1],l=Math.hypot(da,dz)||1;
      return [dz/l,-da/l];
    };
    const faces=rings.slice(1).map((_,k)=>facing(k)),last=rings.length-1;
    if(front)faces.push([0,1]);
    let run=0;
    for(let k=0;k<=last;k++){
      const [inset,z,given]=rings[k],a=faces[k-1],b=faces[k];
      if(k)run+=Math.hypot(inset-rings[k-1][0],z-rings[k-1][1]);
      const turn=a&&b?a[0]*b[1]-a[1]*b[0]:back&&!k?.6:0;
      const w=given??Math.max(-1,Math.min(1,turn*1.6))*wear;
      list.push({inset,z,run,w,a,b,soft:a&&b&&a[0]*b[0]+a[1]*b[1]>crease});
    }
    // Hold the wear beside its edge on a long flat instead of fading across.
    const rows=[];
    for(let k=0;k<=last;k++){
      const r=list[k],s=list[k+1];
      const m=r.soft?[r.a[0]+r.b[0],r.a[1]+r.b[1]]:null;
      if(m){const l=Math.hypot(...m);m[0]/=l;m[1]/=l;}
      if(r.a&&(k===last||!m))rows.push([r.inset,r.z,r.run,r.w,k===last&&m?m:r.a,true]);
      if(!s)continue;
      rows.push([r.inset,r.z,r.run,r.w,m||r.b,!!m]);
      const long=s.run-r.run;
      if(long>9)for(const t of [3.2/long,1-3.2/long])
        rows.push([r.inset+(s.inset-r.inset)*t,r.z+(s.z-r.z)*t,r.run+long*t,0,r.b,true]);
    }
    let previous=-1;
    for(let j=0;j<rows.length;j++){
      const [inset,z,v,w,face,joined]=rows[j],first=this.pos.length/3;
      let around=0;
      for(let i=0;i<count;i++){
        const o=i*4,x=outline[o]-inset*outline[o+2],y=outline[o+1]-inset*outline[o+3];
        if(i)around+=Math.hypot(outline[o]-outline[o-4]-inset*(outline[o+2]-outline[o-2]),outline[o+1]-outline[o-3]-inset*(outline[o+3]-outline[o-1]));
        this.vertex(x,y,z,outline[o+2]*face[0],outline[o+3]*face[0],face[1],around,v,c,w);
      }
      if(j&&joined&&rows[j-1][2]!==v)for(let i=0;i<count-1;i++){
        const a=previous+i,b=first+i;this.idx.push(a,a+1,b+1,b+1,b,a);
      }
      previous=first;
    }
    if(front)this.cap(outline,list[last].inset,list[last].z,1,c,list[last].w,ink);
    if(back)this.cap(outline,list[0].inset,list[0].z,-1,c,list[0].w);
    return this;
  }
  cap(outline,inset,z,side,c,wear,ink){
    const count=outline.length/4;
    let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
    const at=(i,d)=>[outline[i*4]-d*outline[i*4+2],outline[i*4+1]-d*outline[i*4+3]];
    for(let i=0;i<count;i++){const [x,y]=at(i,inset);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
    const cx=(x0+x1)/2,cy=(y0+y1)/2,small=Math.min(x1-x0,y1-y0);
    const put=(x,y,w)=>this.vertex(x,y,z,0,0,side,x,y,c,w,ink&&[ink[0]+ink[2]*(x-x0)/(x1-x0),ink[1]+ink[3]*(y-y0)/(y1-y0)]);
    const rim=[],inner=[],lap=Math.min(2.6,small*.2);
    for(let i=0;i<count;i++){const [x,y]=at(i,inset);rim.push(put(x,y,wear));}
    for(let i=0;i<count;i++){const [x,y]=at(i,inset+lap);inner.push(put(x,y,0));}
    const hub=put(cx,cy,0);
    for(let i=0;i<count-1;i++){
      const quad=[rim[i],rim[i+1],inner[i+1],inner[i+1],inner[i],rim[i],inner[i],inner[i+1],hub];
      if(side<0)quad.reverse();
      this.idx.push(...quad);
    }
  }
  // A flat sheet with real openings in it.
  face(shape,z,c,ink){
    normal.getNormalMatrix(this.frame);
    const g=new T.ShapeGeometry(shape,6),a=g.attributes.position,first=this.pos.length/3;
    g.computeBoundingBox();const {min,max}=g.boundingBox;
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i);
      this.vertex(x,y,z,0,0,1,x,y,c,0,ink&&[ink[0]+ink[2]*(x-min.x)/(max.x-min.x),ink[1]+ink[3]*(y-min.y)/(max.y-min.y)]);
    }
    for(let i=0;i<g.index.count;i++)this.idx.push(first+g.index.getX(i));
    return this;
  }
  // Sheet that isn't flat: at(u,v) gives the point, u x v its front.
  patch(nx,ny,at,c,{ink,uv=(u,v)=>[u*100,v*100]}={}){
    normal.getNormalMatrix(this.frame);
    const first=this.pos.length/3,e=.002,o=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,q=at(u,v);
      a.fromArray(at(u+e,v)).sub(o.fromArray(at(u-e,v)));b.fromArray(at(u,v+e)).sub(o.fromArray(at(u,v-e)));a.cross(b).normalize();
      this.vertex(q[0],q[1],q[2],a.x,a.y,a.z,...uv(u,v),c,0,ink&&[ink[0]+ink[2]*u,ink[1]+ink[3]*v]);
      if(i&&j){const d=first+j*(nx+1)+i,f=d-nx-1;this.idx.push(f-1,f,d,d,d-1,f-1);}
    }
    return this;
  }
  // Drawn along a path. The section keeps `up` as its second axis, so flat
  // stock and tape stay flat round a bend. The third entry scales the section.
  draw(path,section,c,{up=[0,0,1],steps=path.length*4,closed=false,caps=false,wear=0,tension=.5}={}){
    normal.getNormalMatrix(this.frame);
    const curve=new T.CatmullRomCurve3(path.map(q=>new T.Vector3(q[0],q[1],q[2])),closed,'catmullrom',tension);
    const count=section.length/4,axis=new T.Vector3(),side=new T.Vector3(),over=new T.Vector3(),t=new T.Vector3(),q=new T.Vector3(),past=new T.Vector3();
    let along=0,previous=0;
    for(let k=0;k<=steps;k++){
      const u=k/steps;curve.getPoint(u,q);curve.getTangent(u,t);
      if(k)along+=q.distanceTo(past);past.copy(q);
      if(typeof up==='function')axis.fromArray(up(u,t));else axis.fromArray(up);
      side.crossVectors(axis,t).normalize();over.crossVectors(t,side);
      const f=u*(path.length-1+closed),i=Math.min(path.length-1,Math.floor(f)),a=path[i][3]??1,b=path[(i+1)%path.length][3]??a,s=a+(b-a)*(f-i);
      const first=this.pos.length/3;
      let around=0;
      for(let j=0;j<count;j++){
        const o=j*4,x=section[o]*s,y=section[o+1]*s;
        if(j)around+=Math.hypot(section[o]-section[o-4],section[o+1]-section[o-3])*s;
        this.vertex(q.x+side.x*x+over.x*y,q.y+side.y*x+over.y*y,q.z+side.z*x+over.z*y,
          side.x*section[o+2]+over.x*section[o+3],side.y*section[o+2]+over.y*section[o+3],side.z*section[o+2]+over.z*section[o+3],
          along,around,c,typeof wear==='function'?wear(u,section[o+2],section[o+3]):wear);
        if(k&&j){const b=first+j,a=previous+j;this.idx.push(a-1,a,b,b,b-1,a-1);}
      }
      previous=first;
      if(caps&&(!k||k===steps)){
        const sign=k?1:-1,hub=this.vertex(q.x,q.y,q.z,sign*t.x,sign*t.y,sign*t.z,0,0,c,0),rim=this.pos.length/3;
        for(let j=0;j<count;j++){const x=section[j*4]*s,y=section[j*4+1]*s;this.vertex(q.x+side.x*x+over.x*y,q.y+side.y*x+over.y*y,q.z+side.z*x+over.z*y,sign*t.x,sign*t.y,sign*t.z,x,y,c,0);}
        for(let j=1;j<count;j++)k?this.idx.push(hub,rim+j-1,rim+j):this.idx.push(hub,rim+j,rim+j-1);
      }
    }
    return this;
  }
  turn(x,y,z,profile,c,{sides=32,...options}={}){
    // profile: [radius, z], from the back.
    return this.at(x,y,z,()=>this.sweep(circle(0,sides),profile.map(([r,h,w])=>[-r,h,w]),c,options));
  }
  slab(x,y,z,w,h,d,r,c,options){
    // z is the back face. The arris is a true quarter round.
    const e=Math.min(r,d*.45),k=.3*e;
    return this.at(x,y,z,()=>this.sweep(rounded(w,h,Math.max(r,.01),0,0,r>3?6:3),[[e*.6,0],[k*.4,k],[0,e],[0,d-e],[k,d-k],[e,d]],c,{front:true,...options}));
  }
  // Cross-head screw: the recess is cut, one shoulder of it is chewed.
  screw(x,y,z,r,c,turn=0){
    const s=r*.22,l=r*.66,cross=[];
    for(let q=0;q<4;q++){
      const a=q*Math.PI/2,co=Math.cos(a),si=Math.sin(a);
      for(const [px,py] of [[l,-s],[l,s],[s,s]])cross.push([px*co-py*si,px*si+py*co]);
    }
    return this.at(x,y,z,()=>{
      const head=circle(r,14),cut=polygon(...cross);
      this.sweep(head,[[0,0],[0,r*.2],[r*.12,r*.34]],c);
      this.face(plate(circle(r*.88,14),cut),r*.34,c);
      this.sweep(cut,[[0,r*.34],[r*.05,r*.05]],c,{wear:0});
      this.face(plate(cut),r*.05,{...c,color:dark,metal:0,rough:.9});
    },0,0,turn);
  }
  mesh(material,shadow=true){
    const g=new T.BufferGeometry();
    for(const [name,array,size] of [['position',this.pos,3],['normal',this.nor,3],['uv',this.uv,2],['color',this.rgb,3],['ink',this.ink,3]])
      g.setAttribute(name,new T.Float32BufferAttribute(array,size));
    g.setAttribute('coat',new T.Float32BufferAttribute(this.coat,4));
    g.setAttribute('kind',new T.Uint8BufferAttribute(this.kind,2));
    g.setIndex(this.idx);g.computeBoundingSphere();
    const m=new T.Mesh(g,material);
    m.castShadow=shadow;m.receiveShadow=true;return m;
  }
}
const dark=new T.Color(0x0a0807);

// Close work within arm's reach and a plain stand-in across the yard. Three
// picks the level itself, once per camera.
export function levels(near,far,distance=5.5){
  const lod=new T.LOD();
  lod.addLevel(near,0).addLevel(far,distance,.06);return lod;
}
