import {BufferAttribute,BufferGeometry,Color,Quaternion} from 'three';
import {random} from '../land/mesh.js';
import {drift} from './form.js';
import {wire} from './sweep.js';
import {smooth} from '../rules.js';

// Wood for places where an eye rests a hand's breadth from it. No flat cut
// edge: arrises are worn round, faces wander, broken ends stand in splinters.
const pi=Math.PI, still=new Quaternion(), grids=new Map();
export const lerp=(a,b,t)=>a+(b-a)*t;

// From across a field a board is a box and a nail is nothing.
let far=false;
export const distant=on=>{far=on;};

// Albedo of a stain, a coat of paint or a dye on the evenly bright wood scan.
export const stain=hex=>new Color(hex).multiplyScalar(1/.3);

function grid(nu,nv) {
  const key=nu*512+nv;
  let g=grids.get(key);
  if(!g) {
    const count=(nu+1)*(nv+1),index=[];
    g=new BufferGeometry();
    for(const [id,size] of [['position',3],['normal',3],['uv',2]]) g.setAttribute(id,new BufferAttribute(new Float32Array(count*size),size));
    for(let j=1;j<=nv;j++) for(let i=1;i<=nu;i++) {
      const c=j*(nu+1)+i;
      index.push(c-nu-2,c-1,c-nu-1,c-nu-1,c-1,c);
    }
    g.setIndex(index);g.userData.tone=new Float32Array(count);
    grids.set(key,g);
  }
  return g;
}
// point(u,v) gives x,y,z, light, and texture coordinates. Seen from outside, u
// runs right and v runs down. A closed section shares its normals at the seam.
export function sheet(k,mat,color,nu,nv,point,loop=false) {
  // Only shapes that do not count their columns can be thinned out.
  if(far&&point.length<3) {nu=Math.max(Math.min(nu,6),Math.round(nu/3));nv=Math.max(1,Math.round(nv/3));}
  const g=grid(nu,nv),{position,normal,uv}=g.attributes,tone=g.userData.tone;
  for(let j=0,i=0;j<=nv;j++) for(let l=0;l<=nu;l++,i++) {
    const [x,y,z,light=1,s=l/nu,t=1-j/nv]=point(l/nu,j/nv,l,j);
    position.setXYZ(i,x,y,z);uv.setXY(i,s,t);tone[i]=light;
  }
  g.computeVertexNormals();
  if(loop) for(let j=0;j<=nv;j++) {
    const a=j*(nu+1),b=a+nu,x=normal.getX(a)+normal.getX(b),y=normal.getY(a)+normal.getY(b),z=normal.getZ(a)+normal.getZ(b),l=Math.hypot(x,y,z)||1;
    normal.setXYZ(a,x/l,y/l,z/l);normal.setXYZ(b,x/l,y/l,z/l);
  }
  k.stamp(g,mat,color,0,0,0,1,1,1,still);
}

const faceWide=.15, sheetWide=.3, sheetLong=.6;
// Long axis Y, face towards +Z and -Z, origin in the middle. face: 0 weathered,
// 1 sawn. break: how far splinters stand out at the lower and the upper end.
export function board(k,color,l,w,t,{seed=0,face=0,bow=.004,twist=0,cup=.0012,wane=.0022,torn=[.002,.002],mat='wood',shade=null,rows,cols,rough=0}={}) {
  if(far) {k.box(mat,color,0,0,0,w,l,t);return;}
  const across=cols??(Math.max(...torn)>.008?18:Math.max(4,Math.round(w/.026))),n=rows??Math.max(6,Math.min(26,Math.round(l/.055)));
  const r=Math.min(.45*t,.0052),half=w/2,phase=seed*7.31+.7;
  // One loop round the section: the +Z face, an arris, the back, an arris.
  const ring=[];
  for(const side of [1,-1]) for(let i=0;i<=across;i++) {
    const s=side*(2*i/across-1);
    ring.push([s*(half-r*.55),side*t/2]);
    if(i===across) ring.push([side*(half-.12*r),side*(t/2-.42*r)],[side*half,side*(t/2-r)],[side*half,-side*(t/2-r)],[side*(half-.12*r),-side*(t/2-.42*r)]);
  }
  ring.push(ring[0]);
  const scale=Math.min(1,(faceWide-.008)/w),u0=face*faceWide+.004+(faceWide-.008-w*scale)*(.5+.5*drift(phase*3.7,2)),v0=(phase*.3771%1)*sheetLong;
  // Everything but the board scan repeats in metres.
  const map=mat==='wood'||mat==='paint'?(x,y)=>[(u0+x*scale)/sheetWide,(y+v0)/sheetLong]:(x,y)=>[x+phase,y+v0];
  const spike=(s,end)=>{
    const d=torn[end];
    if(d<.008) return d*drift(s*31+phase,end*9);
    // Long fibres hold on where the grain runs true, the rest snaps short.
    const a=Math.abs(drift(s*46+phase,end*7+3)),b=Math.abs(drift(s*113+phase,end*5));
    return d*(1.5*(1-a)**5+.55*(1-b)**3-.55+.8*drift(s*13+phase,end));
  };
  const at=(s,z,v)=>{
    const lo=-l/2-spike(s,0),hi=l/2+spike(s+.013*Math.sign(z),1),y=lerp(hi,lo,v),q=2*y/l,edge=smooth(half-.012,half,Math.abs(s));
    const side=Math.sign(s)*edge*wane*(1.1*drift(y*7+phase,Math.sign(s)*3)+.55*drift(y*31+phase,Math.sign(s)*5));
    const lift=bow*(1-q*q)+cup*(1-(s/half)**2)*2+twist*s*q+.0007*drift(s*37+phase,y*9)+(face?0:.0009*drift(s*90+phase,y*5));
    // Decay follows the fibre: ribs of sound wood with troughs between them.
    const rot=rough?rough*Math.sign(z)*((1-Math.abs(drift(s*34+phase,y*1.6+Math.sign(z)*9)))**3*1.5-.6+.55*drift(s*83+phase,y*4.1)+.35*drift(s*21,y*17+phase)):0;
    return [s+side,y,z+lift+rot];
  };
  sheet(k,mat,color,ring.length-1,n,(u,v,i)=>{
    const [s,z]=ring[i],[x,y,Z]=at(s,z,v),rim=Math.abs(s)>half-.7*r&&Math.abs(z)<t/2-.2*r;
    const over=t/2-Math.abs(z)*Math.sign(z*(s||1));
    const across=(s+half-(rim?Math.sign(s)*Math.max(0,over)*.8:0))*scale;
    return [x,y,Z,(rim?1.1:1)*(1-.3*smooth(l/2-.012,l/2,Math.abs(y)))*(shade?shade(x,y,z):1),...map(across/scale,y)];
  });
  for(const end of [0,1]) sheet(k,mat,color,across,1,(u,v)=>{
    const s=(2*u-1)*(half-r*.55),z=(end?v-.5:.5-v)*t*.96,p=at(s,z,end?0:1);
    p.push(.62*(shade?shade(p[0],p[1],z):1),...map(s+half,p[1]+z*2));
    return p;
  });
}
// From one point to another. up: which way the +Z face looks.
export function plank(k,color,a,b,w,t,opts={}) {
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz);
  const pitch=Math.atan2(dz,dy),roll=Math.asin(Math.max(-1,Math.min(1,-dx/l)));
  k.at((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,0,()=>{
    if(opts.turn) k.at(0,0,0,opts.turn,()=>board(k,color,l,w,t,opts));else board(k,color,l,w,t,opts);
  },Math.abs(dy)+Math.abs(dz)>1e-6?pitch:0,roll);
}

// Slivers along a break: points run from the root to the tip.
export function shards(k,color,count,seed,place,mat='wood') {
  if(far) return;
  const r=random(seed);
  for(let i=0;i<count;i++) {
    const {at,to,thick=.0016}=place(r,i),bend=r(-.12,.12)*Math.hypot(to[0]-at[0],to[1]-at[1],to[2]-at[2]);
    const mid=at.map((v,c)=>(v+to[c])/2+(c===i%3?bend:0));
    wire(k,mat,color,[at,mid,to],s=>thick*(1-s)**.7+.00012,{sides:3});
  }
}

// Cleft or round firewood. Local Z is the axis; cut: 0 round, 1 halved, 2 a
// quarter. The pith of a split billet lies at its inner corner.
export function log(k,{r,l,seed=0,cut=0,look=seed%4,bark=0xffffff,wood=0xffffff,sides=26,rows=5,ends=[1,1],stub=0}) {
  const phase=seed*3.17+.4,span=cut===0?pi*2:cut===1?pi:pi*.56,rim=[];
  const knobs=a=>r*(1+.045*drift(Math.cos(a)*1.7+phase,Math.sin(a)*1.7)+.035*drift(Math.cos(a)*4+phase,Math.sin(a)*4+7));
  const skin=cut?Math.round(sides*(cut===1?.6:.42)):sides;
  for(let i=0;i<=skin;i++) rim.push(cut?-span/2+span*i/skin+pi/2:-2*pi*i/skin);
  const bend=.02*r*drift(phase,3)+.004,sway=z=>bend*(1-(2*z/l)**2)*4;
  const lump=(a,z)=>knobs(a)*(1+.03*drift(z*7+phase,a*1.3)+stub*Math.exp(-(((z-l*.2)/(r*.55))**2)-(((a-1)/.42)**2)))+.0032*drift(a*r*46,z*13+phase);
  // Bark overhangs the saw cut by a few ragged millimetres.
  const end=(s,a)=>s*l/2+.004*drift(a*5+phase,s*3)+s*.02*r*Math.cos(a+phase);
  const turn=cut?-1:1;
  sheet(k,'crust',bark,skin,rows,(u,v,i)=>{
    const a=rim[cut?skin-i:i],z=lerp(end(-1,a),end(1,a),v),q=lump(a,z)*(v===0||v===1?.985:1);
    return [q*Math.cos(a)+sway(z),q*Math.sin(a),z,.72+.36*(q/r-.9)*3,a*r+phase,z+phase];
  },!cut);
  if(cut) for(const s of [-1,1]) sheet(k,'wood',wood,9,rows*2,(u,v)=>{
    // Riven faces follow the fibre: long shallow steps, never a plane.
    const a=pi/2+s*span/2,d=s>0?u:1-u,z=lerp(-l/2,l/2,v),q=d*lump(a,z)*.985,step=.0065*r/.08*(drift(d*8+phase*s,z*2.1)+.45*drift(d*23+phase,z*5+s));
    return [q*Math.cos(a)+sway(z)-s*Math.sin(a)*-step*Math.min(1,6*d),q*Math.sin(a)+s*Math.cos(a)*-step*Math.min(1,6*d),z,.8+.35*d,(.154+.14*d*Math.min(1,r/.14))/sheetWide,z/sheetLong+phase];
  });
  for(const s of [-1,1]) if(ends[s>0?1:0]) sheet(k,'cut',wood,skin,4,(u,v,i)=>{
    const a=rim[(s>0)===(turn>0)?i:skin-i],f=1-v**1.15,q=f*lump(a,s*l/2)*.988,x=q*Math.cos(a),y=q*Math.sin(a);
    const cell=look%4,cx=(cell%2+.5)/2,cy=((cell>>1?0:1)+.5)/2;
    return [x+sway(s*l/2),y,end(s,a)*(f>.98?.997:1)+s*(.0014*drift(x*60+phase,y*60)-(f>.9?.0025:0)),f>.98?.7:1,cx+x/r*.236/1.04,cy+y/r*.236/1.04];
  });
}

// Forged nail, driven and rusted, its black stain running down the grain.
export function nail(k,x,y,z,s=1,seed=0) {
  if(far) return;
  k.at(x,y,z,0,()=>{
    k.cyl('iron',0x4a3225,0,.0008*s,0,.0056,.0032,.8,7);
    k.ball('iron',0x5d3f2c,.0007*drift(seed,1),.0026*s,.0006*drift(seed,2),.0092,.0032,.0088);
  },s*pi/2);
}

// Height of the real ground under a point of the current frame.
export const ground=(k,x,z)=>{const p=k.point(x,0,z);return k.space.ground(p.x,p.z)-p.y;};

// Boards laid side by side until the wall is full, no two of a width.
export function courses(from,to,seed,each,{w=[.1,.148],gap=[.004,.013]}={}) {
  const r=random(seed);
  for(let at=from,i=0;at<to-.03;i++) {
    const wide=Math.min(r(...w),to-at);
    each(i,at+wide/2,wide,r);
    at+=wide+r(...gap);
  }
}

// Cut-outs of assets/interior/hideouts.py, rooted at the lower edge of the tile.
const cuts={fan:[0,0,512,512],gold:[512,0,512,512],oak0:[0,512,256,256],oak1:[256,512,256,256],oak2:[0,768,256,256],oak3:[256,768,256,256],
  twig0:[512,512,256,256],twig1:[768,512,256,256],moss:[512,768,96,256],plume0:[616,768,128,256],plume1:[752,768,128,256],plume2:[888,768,128,256]};
export function cutting(k,id,color,x,y,z,w,h,{yaw=0,pitch=0,roll=0,curl=.18}={}) {
  const [a,b,c,d]=cuts[id];
  k.at(x,y,z,yaw,()=>sheet(k,'brush',color,3,4,(u,v)=>{
    const t=1-v,s=2*u-1;
    return [s*w/2,h*t*(1-.3*curl*t),curl*h*(t*t-.35*s*s*t),.7+.3*t,(a+1+(c-2)*u)/1024,1-(b+1+(d-2)*v)/1024];
  }),pitch,roll);
}
