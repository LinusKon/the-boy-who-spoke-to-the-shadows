import {random} from '../land/mesh.js';
import {drift} from './form.js';
import {ring,rope,wire} from './sweep.js';

// Lifting gear and rope from the loft.
const pi=Math.PI, iron=0x54483d, worn=0xa39c90, rust=0x7a563f;

// Cheeks of ash, an iron strop round both, and one lignum sheave. `y` is the
// eye it hangs from; the rope runs over the wheel at y-1.24*size.
export function block(k,x,y,z,size,yaw=0) {
  k.at(x,y,z,yaw,()=>{
    const s=size,c=-1.24*s;
    for(const side of [-1,1]) {
      const q=side*.31*s,arc=(u,grow)=>{const a=2*pi*u,e=Math.cos(a);return [Math.sin(a)*(.6+.07*e)*s*grow,c+e*.92*s*grow];};
      k.drape(0x9c7a55,24,4,(u,v)=>{
        const [a,b]=arc(side>0?u:1-u,1-.34*Math.max(0,1-v*2)**2);
        return [a,b,q+side*.12*s*(v<.5?1-.48*v*v:1.76-1.76*v)];
      },'oak',3.4*s,.3*s);
      k.drape(0xa98660,24,2,(u,v)=>{const [a,b]=arc(side>0?u:1-u,.9*v);return [a,b,q+side*.119*s*(1.02-.02*v)];},'oak',2*s,s);
      wire(k,'iron',iron,[[0,c-.93*s,q+side*.06*s],[0,c-.6*s,q+side*.142*s],[0,c,q+side*.148*s],[0,c+.6*s,q+side*.142*s],[0,-.2*s,q*.5]],.055*s,{sides:6,step:.4*s,flat:.55,face:[0,0,side]});
      k.at(0,c,q+side*.16*s,0,()=>{k.cyl('iron',rust,0,0,0,.17*s,.05*s,1,10);k.cyl('iron',worn,0,.04*s*side,0,.085*s,.07*s,1,6);},pi/2);
    }
    k.at(0,c,0,0,()=>{
      k.cyl('oak',0x64462f,0,0,0,.66*s,.2*s,1,22);
      for(const h of [-.14,.14]) k.cyl('oak',0x77543a,0,h*s,0,.74*s,.09*s,1,22);
    },pi/2);
    ring(k,iron,0,-.04*s,0,.2*s,.055*s,{yaw:pi/2,sides:6,turns:14});
  });
}
export function hook(k,x,y,z,size,yaw=0) {
  k.at(x,y,z,yaw,()=>wire(k,'iron',0x6d6054,[[0,0,0],[0,-.35,0],[.03,-.62,0],[.26,-.86,0],[.33,-1.2,0],[.09,-1.46,0],[-.19,-1.36,0],[-.3,-1.12,0],[-.27,-.98,0]].map(p=>p.map(c=>c*size)),
    t=>size*(.075+.055*Math.sin(pi*Math.min(1,t*1.15)))*Math.min(1,.2+(1-t)*5),{sides:8,step:size*.13}));
}

// Eleven turns thrown down by hand: five on the ground, four in the hollows
// between them, two on top. The rest leads away over the heap.
export function coil(k,x,z,seed,color=0xcdb081) {
  const rand=random(seed),r=.0152,turns=[[.316,0],[.285,0],[.253,0],[.222,0],[.191,0],[.207,1],[.238,1],[.269,1],[.3,1],[.258,2],[.224,2]],path=[],n=24;
  const lie=rand(0,6),drawn=(a,w)=>w*(1+.05*Math.sin(2*a+lie)+.024*Math.sin(3*a-lie)+.011*Math.sin(5*a));
  turns.forEach(([w,layer],i)=>{
    const next=turns[i+1]??turns[i],cross=rand(.55,.75);
    for(let j=0;j<n;j++) {
      const t=j/n,a=2*pi*t+lie,m=Math.min(1,Math.max(0,(t-cross)/(1-cross))),e=m*m*(3-2*m);
      const level=layer+(next[1]-layer)*e,rad=drawn(a,w+(next[0]-w)*e)+.0035*drift(i*3.3+t*4,seed%50);
      path.push([x+rad*Math.cos(a),r*.93+level*.0262+.006*Math.sin(pi*m)*(level>0?1:0),z+rad*.95*Math.sin(a)]);
    }
  });
  const [X,,Z]=path.at(-1),end=[x+.52,r*.8,z+.38];
  const bridge=(t,h,o)=>[X+(end[0]-X)*t+o*(end[2]-Z),h,Z+(end[2]-Z)*t-o*(end[0]-X)];
  rope(k,color,[...path,bridge(.18,.088,.2),bridge(.44,.083,.21),bridge(.66,.045,.12),bridge(.82,r,.02),end],r,{sides:6,step:.074,frayed:.075,seed:seed%7});
  // Marline where the cut end began to open.
  const [e,f]=[bridge(.88,r,.012),bridge(.95,r*.95,.006)];
  for(let i=0;i<6;i++) {
    const t=i/5,p=e.map((v,c)=>v+(f[c]-v)*t);
    ring(k,0x4a3424,p[0],p[1],p[2],r*1.06,.0026,{yaw:Math.atan2(f[0]-e[0],f[2]-e[2]),sides:4,turns:10,mat:'linen'});
  }
}
