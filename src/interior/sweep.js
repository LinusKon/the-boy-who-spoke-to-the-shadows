import {BufferAttribute,BufferGeometry,DataTexture,DoubleSide,LinearFilter,LinearMipmapLinearFilter,MeshStandardMaterial,Quaternion,RepeatWrapping,SRGBColorSpace,Vector2,Vector3} from 'three';

// Working rope, wire and harness leather. One continuous skin per piece: it
// turns a corner without opening, and its lay or stitching follows the bend.
const pi=Math.PI, still=new Quaternion();
const a=new Vector3(),t=new Vector3(),n=new Vector3(),b=new Vector3(),q=new Vector3();

// A rebuilt prop may draw more or less at random than the one it replaces. The
// layout generator must leave it exactly where the farm was planned with it.
export function settled(k,draws,build) {
  k.detail(build);
  for(let i=0;i<draws;i++) k.rand();
}

// Centripetal curve through the given points, at an even spacing along it.
export function spline(points,step=.03,closed=false) {
  const m=points.length,at=i=>closed?points[(i%m+m)%m]:points[Math.max(0,Math.min(m-1,i))];
  const dense=[];
  for(let i=0;i<(closed?m:m-1);i++) {
    const p0=at(i-1),p1=at(i),p2=at(i+1),p3=at(i+2);
    const span=Math.hypot(p2[0]-p1[0],p2[1]-p1[1],p2[2]-p1[2]);
    const cuts=Math.max(2,Math.ceil(span/step*2));
    const knot=(u,v)=>Math.max(1e-4,Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2])**.5);
    const d1=knot(p0,p1),d2=knot(p1,p2),d3=knot(p2,p3);
    for(let j=0;j<cuts;j++) {
      const s=j/cuts,s2=s*s,s3=s2*s;
      dense.push(p1.map((v,c)=>{
        const m1=p0===p1?p2[c]-v:d2*((v-p0[c])/d1-(p2[c]-p0[c])/(d1+d2)+(p2[c]-v)/d2);
        const m2=p3===p2?p2[c]-v:d2*((p2[c]-v)/d2-(p3[c]-v)/(d2+d3)+(p3[c]-p2[c])/d3);
        return (2*s3-3*s2+1)*v+(s3-2*s2+s)*m1+(3*s2-2*s3)*p2[c]+(s3-s2)*m2;
      }));
    }
  }
  dense.push(at(closed?0:m-1));
  let length=0;
  const arc=dense.map((p,i)=>length+=i?Math.hypot(p[0]-dense[i-1][0],p[1]-dense[i-1][1],p[2]-dense[i-1][2]):0);
  const rings=Math.max(1,Math.round(length/step)),out=[];
  for(let i=0,j=1;i<=rings;i++) {
    const want=length*i/rings;
    while(j<arc.length-1&&arc[j]<want) j++;
    const s=(want-arc[j-1])/Math.max(1e-6,arc[j]-arc[j-1]);
    out.push(dense[j-1].map((v,c)=>v+(dense[j][c]-v)*Math.min(1,s)));
  }
  return out;
}

// Scratch grids by topology, like the Workshop's own cloth panels.
const grids=new Map();
function grid(rings,cols) {
  const key=rings*64+cols;
  let g=grids.get(key);
  if(!g) {
    const count=rings*cols,index=[];
    g=new BufferGeometry();
    for(const [id,size] of [['position',3],['normal',3],['uv',2]]) g.setAttribute(id,new BufferAttribute(new Float32Array(count*size),size));
    for(let i=1;i<rings;i++) for(let j=1;j<cols;j++) {
      const c=i*cols+j;
      index.push(c-cols-1,c-1,c-cols,c-cols,c-1,c);
    }
    g.setIndex(index);
    g.userData.tone=new Float32Array(count);
    grids.set(key,g);
  }
  return g;
}

// section(s,i) returns [across, out, normal across, normal out, u, tone] columns.
// `face` turns the section: a fixed direction the outside looks towards, or none
// for a frame that is carried along without twisting.
export function skin(k,mat,color,path,section,{face=null,v=1,closed=false,grain=false}={}) {
  const last=path.length-1,cols=section(0,0).length;
  const g=grid(path.length,cols),{position,normal,uv}=g.attributes,tone=g.userData.tone;
  let length=0;
  for(let i=0;i<=last;i++) {
    const p=path[i],next=path[i<last?i+1:closed?1:last],prev=path[i>0?i-1:closed?last-1:0];
    t.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize();
    if(i) length+=Math.hypot(p[0]-path[i-1][0],p[1]-path[i-1][1],p[2]-path[i-1][2]);
    if(face) n.fromArray(typeof face==='function'?face(i/last):face);
    else if(!i) n.set(0,1,0).addScaledVector(a.set(1,0,.31),Math.abs(t.y)>.9?3:0);
    n.addScaledVector(t,-n.dot(t)).normalize();
    b.crossVectors(n,t);
    const ring=section(i/last,i);
    for(let j=0;j<cols;j++) {
      const [x,y,nx,ny,u,light=1]=ring[j],c=i*cols+j;
      position.setXYZ(c,p[0]+b.x*x+n.x*y,p[1]+b.y*x+n.y*y,p[2]+b.z*x+n.z*y);
      q.copy(b).multiplyScalar(nx).addScaledVector(n,ny).normalize();
      normal.setXYZ(c,q.x,q.y,q.z);
      if(grain) uv.setXY(c,length*v,u);else uv.setXY(c,u,length*v);
      tone[c]=light;
    }
  }
  k.stamp(g,mat,color,0,0,0,1,1,1,still);
  return length;
}

const circles=new Map(), timber=new Set(['oak','varnish','maple','trim']);
// Runs from the binormal away from the face, so that the skin looks outwards.
function circle(sides) {
  if(!circles.has(sides)) circles.set(sides,Array.from({length:sides+1},(_,j)=>[Math.cos(2*pi*j/sides),-Math.sin(2*pi*j/sides),j/sides]));
  return circles.get(sides);
}

// Drawn or forged stock. A radius function tapers it; both ends are closed.
export function wire(k,mat,color,points,r,{sides=6,step,closed=false,flat=1,face}={}) {
  const path=step?spline(points,step,closed):points;
  const size=typeof r==='function'?r:()=>r, arc=circle(sides);
  const ends=closed?path:[path[0],...path,path.at(-1)],last=ends.length-1;
  return skin(k,mat,color,nudge(ends,closed),(s,i)=>{
    const w=closed?size(s):i===0||i===last?0:size((i-1)/Math.max(1,last-2));
    return arc.map(([c,d,u])=>[c*w,d*w*flat,c*flat,d,u*2*pi*size(.5)*2,1]);
  },{closed,face,v:timber.has(mat)?1:2,grain:timber.has(mat)});
}
// End caps repeat a point. Keep their direction defined.
function nudge(path,closed) {
  if(closed) return path;
  const out=path.map(p=>p.slice()),m=out.length;
  for(let c=0;c<3;c++) {
    out[0][c]+=(path[1][c]-path[2][c])*.004;
    out[m-1][c]+=(path[m-2][c]-path[m-3][c])*.004;
  }
  return out;
}
export function ring(k,color,x,y,z,r,w,{yaw=0,pitch=0,roll=0,sides=5,turns=14,oval=1,mat='iron'}={}) {
  const path=[];
  for(let i=0;i<=turns;i++) path.push([r*Math.cos(2*pi*i/turns),r*oval*Math.sin(2*pi*i/turns),0]);
  k.at(x,y,z,yaw,()=>wire(k,mat,color,path,w,{sides,closed:true}),pitch,roll);
}

// Three left-handed strands. The yarns of each run nearly along the rope.
function layMaps() {
  const w=96,h=384,color=new Uint8Array(w*h*4),relief=new Uint8Array(w*h*4);
  const hash=(x,y)=>{const v=Math.sin(x*127.1+y*311.7)*43758.5453;return v-Math.floor(v);};
  const height=(x,y)=>{
    const u=(x+w)%w/w,v=(y+h)%h/h,f=(3*u+12*v)%1,d=2*f-1;
    return Math.sqrt(Math.max(0,1-d*d*.93));
  };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x/w,v=y/h,p=4*(y*w+x),f=(3*u+12*v)%1,d=2*f-1,strand=Math.floor((3*u+12*v)%3);
    const crown=height(x,y);
    // Integer counts of yarn close up round the rope and along the tile.
    const yarn=.5+.5*Math.sin(2*pi*(24*u+13*v)+2.1*d+strand),fine=hash(x*.5|0,y>>3)*.6+hash(x,y>>2)*.4;
    const soil=.5+.28*Math.sin(2*pi*v+1.1)+.22*Math.sin(2*pi*(3*v+u)+4);
    const light=(.31+.69*crown**1.6)*(.8+.16*yarn+.2*fine-.13*soil);
    color[p]=Math.min(255,238*light);color[p+1]=Math.min(255,222*light*(.985+.015*crown));color[p+2]=Math.min(255,192*light*(.93+.07*crown));color[p+3]=255;
    const thread=(i,j)=>height(i,j)*9.4+.62*Math.sin(2*pi*(24*i/w+13*j/h)+2.1*d+strand)+.55*hash(i*.5|0,j>>3);
    const dx=(thread(x+1,y)-thread(x-1,y))*.5,dy=(thread(x,y+1)-thread(x,y-1))*.5,l=1/Math.hypot(dx,dy,1);
    relief[p]=127.5-127.5*dx*l;relief[p+1]=127.5-127.5*dy*l;relief[p+2]=127.5+127.5*l;relief[p+3]=255;
  }
  return [color,relief].map((data,i)=>{
    const map=new DataTexture(data,w,h);
    map.wrapS=map.wrapT=RepeatWrapping;map.generateMipmaps=true;map.anisotropy=4;
    map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;
    if(!i) map.colorSpace=SRGBColorSpace;
    map.needsUpdate=true;return map;
  });
}
// `turns`: circumferences of rope per unit of v. The Workshop's sweeps count four.
export function hemp(turns=4) {
  const [map,normalMap]=layMaps();
  for(const m of [map,normalMap]) m.repeat.set(1,turns/4);
  return new MeshStandardMaterial({map,normalMap,normalScale:new Vector2(.9,.9),vertexColors:true,roughness:.91});
}

// The tile holds four turns of the lay: four circumferences of any weight.
export function rope(k,color,points,r,{sides=6,step=Math.max(.018,r*1.5),smooth=true,frayed=0,seed=1}={}) {
  k.mats.hemp??=hemp();
  const path=smooth?spline(points,step):points,arc=circle(sides);
  const ends=nudge([path[0],...path,path.at(-1)],false),last=ends.length-1;
  skin(k,'hemp',color,ends,(s,i)=>{
    const w=i===0||i===last?0:r;
    return arc.map(([c,d,u])=>[c*w,d*w,c,d,u,1]);
  },{v:1/(8*pi*r)});
  if(frayed) fray(k,color,path.at(-2),path.at(-1),r,frayed,seed);
}
// The strands come apart, then the yarns. All of it hangs a little.
export function fray(k,color,from,to,r,length,seed=1) {
  const dir=to.map((v,c)=>v-from[c]),l=Math.hypot(...dir),d=dir.map(v=>v/l);
  for(let j=0;j<9;j++) {
    const w=j*2.4+seed,out=r*(.4+.9*(j%3)),reach=length*(.55+.45*Math.sin(j*3.7+seed)**2);
    const u=Math.cos(w)*out,v=Math.sin(w)*out,across=Math.abs(d[1])>.8?[u,0,v]:[v*d[2],Math.max(-r*.4,u),-v*d[0]];
    const at=(s,m)=>to.map((p,c)=>p+d[c]*reach*s+across[c]*m-(c===1?.13*reach*s*s:0));
    wire(k,'linen',color,[at(0,.35),at(.45,1),at(1,1.5+.5*Math.sin(j*5))],s=>r*(.27-.19*s),{sides:4});
  }
}
// Tight turns of tarred twine, with the end tucked under.
export function whipping(k,color,x,y,z,r,length,turns=6) {
  const w=length/turns*.54;
  for(let i=0;i<turns;i++) k.cyl('linen',color,x,y+(i+.5)*length/turns-length/2,z,r+w*.55,w*1.72,1,10,true);
}

// Harness leather, one hide's thickness. u runs 0..1 over the grain side, then
// 2..3 over the flesh; from 4 upwards both edges are saddle-stitched. A broad
// panel counts metres from 8 instead. v is always metres.
function hide(k) {
  const m=k.mats.leather.clone();
  m.side=DoubleSide;m.normalScale=new Vector2(.34,.34);
  m.onBeforeCompile=shader=>{
    // The scan covers 41 cm of hide: map it in metres, whatever the strap's width.
    shader.vertexShader='varying vec2 vStrap;\n'+shader.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vStrap=uv;
      vMapUv=vNormalMapUv=vRoughnessMapUv=vAoMapUv=vec2(uv.x<8.?.061*uv.x:2.44*uv.x,2.44*uv.y);`);
    shader.fragmentShader=`varying vec2 vStrap;
      vec2 strapHash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
      float strapNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(strapHash(i).x,strapHash(i+vec2(1.,0.)).x,f.x),mix(strapHash(i+vec2(0.,1.)).x,strapHash(i+1.).x,f.x),f.y);}
      float strapGloss,strapRise;\n`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float kind=floor(vStrap.x),panel=step(7.5,kind),across=fract(vStrap.x),flesh=step(1.5,mod(kind,4.)),sewn=step(3.5,kind)*(1.-flesh)*(1.-panel);
        float metres=vStrap.y,reach=mix(min(across,1.-across),.5,panel);
        across*=1.+panel*9.;
        vec2 grain=vec2(across*5.,metres*34.);
        float oil=strapNoise(vec2(across*1.3+kind,metres*6.1)),scuff=strapNoise(grain*vec2(3.1,1.));
        // Dry leather cracks across the bend, never along it.
        float near=1.-smoothstep(.0009,.0032,fwidth(metres));
        float ridge=abs(strapNoise(vec2(across*2.6+7.,metres*210.))-.5);
        float crack=(1.-smoothstep(.015,.075,ridge))*smoothstep(.52,.76,oil)*near;
        float burnish=1.-smoothstep(.0,.115,reach);
        // Four millimetres to a stitch, each lying slightly askew in its own prick.
        float pitch=metres/.0043,row=abs(reach-.17),stitch=abs(fract(pitch+(across>.5?.13:-.13)*sign(reach-.17)*row*30.)-.5);
        float detail=1.-smoothstep(.22,.62,fwidth(pitch));
        float groove=sewn*(1.-smoothstep(.024,.062,row));
        float thread=sewn*(1.-smoothstep(.016,.034,row))*(1.-smoothstep(.29,.4,stitch))*detail;
        vec3 tan_=diffuseColor.rgb;
        tan_*=.72+.5*oil+.21*(scuff-.5);
        tan_=mix(tan_,tan_*vec3(.31,.27,.26),burnish*.83*(1.-flesh));
        tan_=mix(tan_,tan_*vec3(1.75,1.72,1.6)+.012,smoothstep(.61,.9,scuff*.55+oil*.5)*(1.-burnish)*.48);
        tan_*=1.-.62*crack-.46*groove*(1.-thread);
        // The flesh side stayed pale and furry, dark where the horse sweated.
        tan_=mix(tan_,(diffuseColor.rgb*.8+vec3(.035,.026,.017))*(.72+.55*scuff),flesh*.8);
        diffuseColor.rgb=mix(tan_,vec3(.44,.36,.235)*(.72+.4*oil),mix(thread,groove*.27*sewn,1.-detail));
        strapGloss=-.17*panel+(1.-flesh)*(.19*oil+.13*burnish-.31*crack-.2*thread)-.2*flesh;
        strapRise=.00055*thread-.0005*groove-.00045*crack;`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.16+roughnessFactor*.98-strapGloss*.86,.36,.96);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        {
          // Relief of thread, groove and crack from the same height, per pixel.
          vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition);
          vec3 rx=cross(py,normal),ry=cross(normal,px);
          float det=dot(px,rx);
          vec3 slope=sign(det)*(dFdx(strapRise)*rx+dFdy(strapRise)*ry);
          normal=normalize(max(abs(det),1e-9)*normal-slope*.8);
        }`);
  };
  m.customProgramCacheKey=()=>'harness';
  return m;
}
const leatherwork=k=>{k.mats.strap??=hide(k);};

// Domed grain side, softer flesh side, burnished edges. `face` as in skin().
const belt=[[-1,0,-1,0,0],[-.91,.5,-.4,.92,.045],[0,.66,0,1,.5],[.91,.5,.4,.92,.955],[1,0,1,0,1]];
const flesh=[[1,0,.5,2.01],[0,-.45,0,2.5],[-1,0,-.5,2.99]];
export function strap(k,color,points,width,face,{thick=.0042,sewn=false,step=.028,smooth=true,point=0}={}) {
  leatherwork(k);
  const path=smooth?spline(points,step):points,base=sewn?4:0;
  const size=typeof width==='function'?width:()=>width;
  let length=0;
  for(let i=1;i<path.length;i++) length+=Math.hypot(...path[i].map((v,c)=>v-path[i-1][c]));
  // A buckled end is cut to a point; the other is skived square.
  const w=s=>size(s)*.5*(point?Math.min(1,.3+.7*Math.sqrt(Math.max(0,(1-s)*length/point))):1);
  skin(k,'strap',color,path,s=>belt.map(([x,y,nx,ny,u])=>[x*w(s),y*thick,nx,ny,base+.01+.98*u]),{face});
  skin(k,'strap',color,path,s=>flesh.map(([x,y,nx,u])=>[x*w(s),y*thick,nx,-1,u,.82]),{face});
  return path;
}

// Rolled frame, tongue across it and the bar the strap folds round. The
// billet's keeper sits just below. Local z looks out of the leather.
export function buckle(k,x,y,z,w,h,{yaw=0,pitch=0,roll=0,color=0xb08a4e,leather=0x5a3420,keeper=true}={}) {
  leatherwork(k);
  k.at(x,y,z,yaw,()=>{
    const r=Math.min(w,h)*.062,cut=.26*Math.min(w,h),u=w/2,v=h/2;
    wire(k,'iron',color,[[-u+cut,v,0],[u-cut,v,0],[u-cut*.25,v-cut*.25,0],[u,v-cut,0],[u,-v+cut,0],[u-cut*.25,-v+cut*.25,0],[u-cut,-v,0],
      [-u+cut,-v,0],[-u+cut*.25,-v+cut*.25,0],[-u,-v+cut,0],[-u,v-cut,0],[-u+cut*.25,v-cut*.25,0],[-u+cut,v,0]],r,{sides:5,closed:true});
    wire(k,'iron',color,[[-u,0,-r*.6],[u,0,-r*.6]],r*.72,{sides:4});
    wire(k,'iron',color,[[0,-r*.4,r*.9],[0,v*.5,r*2.1],[0,v+r*1.1,r*.9]],s=>r*(1-.36*s),{sides:4});
    if(keeper) {
      const o=.0052,p=u*.86;
      strap(k,leather,[[-p,0,-.002],[-p*.96,0,o],[0,0,o*1.35],[p*.96,0,o],[p,0,-.002]].map(([i,,j])=>[i,-v-h*.36,j]),h*.3,[0,0,1],{smooth:false,thick:.0026});
    }
  },pitch,roll);
}
// One visible stitch: a flat thread between two pricks, `up` away from the hide.
export function stitch(k,color,a,b,w,up) {
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
  let p=y*up[2]-z*up[1],q=z*up[0]-x*up[2],r=x*up[1]-y*up[0];
  const l=w/Math.hypot(p,q,r);p*=l;q*=l;r*=l;
  k.drape(color,1,1,(u,v)=>{const s=2*u-1,e=v?a:b;return [e[0]+p*s,e[1]+q*s,e[2]+r*s];},'linen',.004,.004);
}
// Punched holes, hammered through from the grain side.
export function holes(k,path,face,from,to,count,r=.0021) {
  for(let i=0;i<count;i++) {
    const [x,y,z]=path[Math.round((path.length-1)*(from+(to-from)*i/Math.max(1,count-1)))];
    k.ball('strap',0x120b08,x+face[0]*.0021,y+face[1]*.0021,z+face[2]*.0021,r*2.2,r*2.2,r*1.3);
  }
}

// Twisted welded links, each turned a quarter against its neighbours. A slack
// chain hangs through the points like any other line.
export function chain(k,color,points,r=.0034,link=.036) {
  const pitch=link-2.6*r,path=spline(points,pitch);
  const u=link*.5-r,v=link*.31-r*.5,loop=[];
  for(let j=0;j<=6;j++) {
    const c=Math.cos(2*pi*(j+.5)/6),s=Math.sin(2*pi*(j+.5)/6);
    loop.push([Math.sign(c)*Math.abs(c)**.8*v,Math.sign(s)*Math.abs(s)**.8*u,0]);
  }
  for(let i=1;i<path.length;i++) {
    const p=path[i-1],o=path[i],dx=o[0]-p[0],dy=o[1]-p[1],dz=o[2]-p[2],flat=Math.hypot(dx,dz);
    k.at((p[0]+o[0])/2,(p[1]+o[1])/2,(p[2]+o[2])/2,Math.atan2(dx,dz),()=>
      k.at(0,0,0,0,()=>k.at(0,0,0,i%2?.7:.7+pi/2,()=>wire(k,'iron',color,loop,r*1.08,{sides:3,closed:true})),pi/2-Math.atan2(dy,flat)));
  }
  return path;
}
