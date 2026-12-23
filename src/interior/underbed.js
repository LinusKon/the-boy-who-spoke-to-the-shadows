import {stop} from './cover.js';
import {drift,gather} from './form.js';
import {opening,within} from './nook.js';
import {wire} from './sweep.js';
import {board,plank,sheet,stain} from './timber.js';
import {random} from '../land/mesh.js';
import {smooth} from '../rules.js';

const pi=Math.PI, foot=2.123;
const looks={
  farm:{tint:0xd8d2c6,rest:0xb5a385,floor:0x573a2a,seed:3,at:[.3,.1]},
  white:{tint:0xb9c0c6,rest:0x9caaa5,floor:0x5c4231,seed:19,at:[.82,.3]},
  mill:{tint:0xb7a689,rest:0x858e74,floor:0x4c3527,seed:41,at:[.08,.41]}
};

// Dust that has rolled itself into something with a shape.
function fluff(k,r,x,z,size,color=0x9a9184) {
  for(let i=0;i<46;i++) {
    const a=r(0,2*pi),b=r(-.2,1.3),l=size*r(.35,1),turn=r(-1.6,1.6),y0=.004+size*.32;
    const path=[];
    for(let j=0;j<=4;j++) {
      const t=j/4-.35,q=a+turn*t;
      path.push([x+l*t*Math.cos(q)*Math.cos(b)+size*.1*Math.sin(i),Math.max(.0022,y0+l*t*Math.sin(b)*.7),z+l*t*Math.sin(q)*Math.cos(b)]);
    }
    wire(k,'linen',i%5?color:0xc9c0ae,path,t=>.00034+.00016*Math.sin(pi*t),{sides:3});
  }
}
const globe=Array.from({length:13},(_,i)=>[Math.max(0,Math.sin(pi*i/12)),-Math.cos(pi*i/12)]);
function top(k) {
  const cone=[[0,-.034],[.0035,-.030],[.004,-.024],[.012,-.017],[.021,-.006],[.0232,.001],[.0215,.0065],[.012,.0105],[.0052,.013],[.0042,.027],[.0046,.033],[0,.0345]];
  k.turned('enamel',0x8f3d2d,0,0,0,cone,1,1,28);
  for(const [y,s,c,up] of [[-.0095,.0186,0xd2bc84,1.12],[.0012,.0238,0x3f6f74,.99]]) k.cyl('enamel',c,0,y,0,s,.003,up,28,true);
}
function suitcase(k,x,z,yaw,color) {
  k.at(x,.094,z,yaw,()=>{
    k.eased('leather',color,0,0,0,.56,.17,.38,.018);
    for(const y of [-.082,.082]) for(const s of [-1,1]) k.eased('iron',0x5b4630,0,y,s*.188,.55,.008,.006,.002);
    for(const s of [-1,1]) {
      k.eased('leather',0x3d291b,s*.17,0,.002,.031,.178,.389,.004);
      k.eased('iron',0x9a7b48,s*.17,.02,.198,.036,.03,.004,.0015);
      for(const a of [-1,1]) for(const b of [-1,1]) k.ball('leather',0x4d3524,s*.272,a*.078,b*.183,.036,.03,.036);
    }
    wire(k,'leather',0x3d291b,[[-.06,.012,.193],[-.05,.012,.222],[0,.012,.231],[.05,.012,.222],[.06,.012,.193]],.0075,{sides:8,step:.02,flat:.7});
  });
}

// Link fabric: long wires hooked into the frame by short coil springs, tied
// across by twisted links. The mattress has sagged into every square.
function springs(k,w,seed) {
  const nx=Math.round((w-.2)/.112),nz=15,y0=.372;
  const X=i=>.1+(w-.2)*i/nx,Z=j=>.12+(1.955-.12)*j/nz;
  const sag=(x,z)=>.030*Math.sin(pi*Math.min(1,Math.max(0,x/w)))*Math.sin(pi*Math.min(1,z/2.1))+.004*drift(x*4+seed,z*3);
  const level=(x,z)=>y0-sag(x,z);
  sheet(k,'mattress',0xffffff,nx*7,nz*7,(u,v)=>{
    const x=.03+(w-.06)*(1-u),z=.05+1.97*v,a=(x-.1)/(w-.2)*nx,b=(z-.12)/(1.955-.12)*nz;
    const p=Math.abs(Math.sin(pi*a))**.75,q=Math.abs(Math.sin(pi*b))**.75,full=p*q;
    const lot=.75+.4*drift(Math.floor(a)*1.7+seed,Math.floor(b)*2.3);
    return [x,level(x,z)+.0075-.0195*full*lot-.004*drift(x*17,z*13+seed),z,.36+.64*smooth(0,.55,full),x,z];
  });
  const steel=0x6b5a49;
  for(let i=0;i<=nx;i++) {
    const x=X(i),path=[];
    for(let j=0;j<=nz*2;j++) {const z=.12+(1.955-.12)*j/nz/2;path.push([x+(j%2?.0:.0024*(j%4?1:-1)),level(x,z)-.0035*(j%2?1:0),z]);}
    wire(k,'iron',steel,path,.0017,{sides:5});
    // Coils at the foot. One has let go of its rail.
    const from=[x,level(x,1.955),1.955],gone=i===2+seed%3,to=gone?[x+.02,from[1]-.055,1.99]:[x,.383,2.012],turns=9,coil=[from];
    for(let q=0;q<=turns*9;q++) {
      const t=q/(turns*9),a=2*pi*turns*t,r=.0072*smooth(0,.08,t)*smooth(1,.92,t);
      coil.push([from[0]+(to[0]-from[0])*t+r*Math.cos(a),from[1]+(to[1]-from[1])*t+r*Math.sin(a),from[2]+.008+(to[2]-from[2]-.012)*t]);
    }
    coil.push(to);
    wire(k,'iron',0x7d6a55,coil,.00125,{sides:4});
  }
  for(let j=0;j<=nz;j++) {
    const z=Z(j),path=[];
    for(let i=0;i<=nx*2;i++) {const x=.1+(w-.2)*i/nx/2;path.push([x,level(x,z)-.0022-(i%2?-.001:.0024),z+(i%2?0:.0022)]);}
    wire(k,'iron',steel,path,.0014,{sides:4});
    if(j>6) for(let i=0;i<=nx;i++) {
      // The twist where two wires meet.
      const x=X(i),y=level(x,z)-.003,knot=[];
      for(let q=0;q<=10;q++) {const a=q*1.25;knot.push([x-.011+.0022*q,y+.0034*Math.cos(a),z+.0034*Math.sin(a)]);}
      wire(k,'iron',0x7d6a55,knot,.0011,{sides:4});
    }
  }
  for(const x of [.052,w-.052]) k.eased('iron',0x4e4136,x,.383,1.03,.03,.026,1.95,.004);
  k.eased('iron',0x4e4136,w/2,.387,2.011,w-.12,.03,.011,.003);k.eased('iron',0x4e4136,w/2,.374,2.0,w-.12,.004,.03,.0015);
}

export function underbed(k,hide,w,turn) {
  const {tint,rest,floor,seed,at}=looks[k.house]??looks.farm,peek=w/2+(foot-1.814)*Math.tan(turn),r=random(700+seed);
  // Pulled up where he crawled in, still caught on the floor at one corner.
  const hemline=x=>{
    const d=x-peek,lift=Math.exp(-((d/.33)**2)),corner=smooth(.30,.03,x);
    return Math.max(.012,.105+.132*lift+.017*Math.sin(x*9+seed)+.011*drift(x*13+seed,2)-.135*corner-.05*smooth(w-.16,w,x));
  };
  hide.slit=k.point(peek,.15,foot);
  const n=9;
  for(let i=0;i<n;i++) {
    const a=w*i/n,b=w*(i+1)/n,y=hemline((a+b)/2);
    stop(k,(a+b)/2,(y+.4)/2,foot,b-a,.4-y,.02);
  }
  for(const s of [-1,1]) stop(k,w/2+s*(w/2-.024),.235,1.08,.026,.33,2.08);
  stop(k,w/2,.2,.082,w,.4,.023);
  // Follow the lifted hem rather than letting the light through a wide
  // rectangle behind it. Leave a low band of spill on the boards either side.
  opening(k,hide,foot,[{x:peek,y:.107,w:.42,h:.214},{x:w/2,y:.05,w:w-.25,h:.10}],
    {glow:1.65,cold:2.8,stays:.74,bounce:[peek-.06,.02,-.17],ambient:.036});
  within(k,hide,2.6,()=>{
    springs(k,w,seed);
    // Bed rails and the two feet, from the side nobody planes.
    for(const s of [-1,1]) {
      plank(k,stain(0x70492f),[w/2+s*(w/2-.101),.405,.1],[w/2+s*(w/2-.101),.405,2.02],.138,.018,{seed:seed+s,face:1,turn:s*pi/2,wane:.001});
      k.at(w/2+s*(w/2-.051),.285,2.075,0,()=>board(k,stain(0x6b462d),.57,.088,.088,{seed:seed+s*5,face:1,wane:.001,bow:.0005}));
    }
    plank(k,stain(0x70492f),[.1,.404,2.022],[w-.1,.404,2.022],.136,.018,{seed:seed+9,face:1,wane:.001});
    // Floorboards at the end of his nose.
    for(let i=0,z=.03;z<2.1;i++) {
      const wide=.104+.019*drift(i*3.3+seed,1),gap=.0022+.0012*drift(i*7.1,seed);
      plank(k,stain([floor,floor-0x0a0a08,floor+0x080604][i%3]),[-.01,-.0045,z+wide/2],[w+.01,-.0045,z+wide/2],wide-gap,.014,{seed:i*3+seed,face:i%3?1:0,turn:pi/2,wane:.0009,bow:.0008,cup:.0003,rows:26});
      z+=wide;
    }
    const hem=(u,v,lift=0)=>{
      const x=-.012+(w+.024)*u,y=hemline(Math.min(w,Math.max(0,x))),q=gather(x*3.1+.25*v,seed),free=smooth(.05,.7,v);
      const rucked=Math.exp(-(((x-peek)/.42)**2));
      return [x,.425-(.425-y)*v+.007*rucked*Math.sin(v*21+x*8)*v,foot+free*(.021*q+.007*gather(x*8,seed+5))+.014*rucked*Math.sin(v*17+3*x)*free+lift-.028*(1-v),1-.42*Math.max(0,-q)*free];
    };
    // Patchwork outwards and a flour-sack back, with wadding showing where they part.
    for(const [s,o] of [[1,.0025],[-1,-.0025]]) sheet(k,'quilt',tint,96,16,(u,v)=>{const q=s>0?1-u:u;return [...hem(q,v,o),q*w+at[0],(1-v)*.33+at[1]];});
    const edge=Array.from({length:120},(_,i)=>{const p=hem(i/119,1);p[1]+=.0012*drift(i*.9,seed);return p.slice(0,3);});
    wire(k,'linen',0xd8cdb4,edge,t=>.0036+.0013*drift(t*90,seed),{sides:6});
    for(let i=0;i<150;i++) {
      const u=r(.02,.98),[x,y,z]=hem(u,1),l=r(.004,.034)*(i%7?1:1.6),d=r(-.4,.4);
      wire(k,'linen',i%4?0xd2c6ac:0x8b5a4a,[[x,y+.002,z],[x+d*l*.4,y-l*.5,z+r(-.004,.004)],[x+d*l,Math.max(.0015,y-l*r(.8,1.05)),z+r(-.008,.008)]],.00042,{sides:3});
    }
    // Blankets at the sides almost reach the floor. A thread of light does.
    for(const s of [-1,1]) {
      const cloth=(u,v)=>{
        const z=.05+2.05*u,q=gather(z*3.3,seed+s*7);
        return [w/2+s*(w/2-.02+(.016*q+.005)*v),.43-(.374+.014*drift(z*5,seed+s)+.01*Math.sin(z*7+s))*v,z,1-.4*Math.max(0,-q)*v];
      };
      k.drape(rest,72,9,(u,v)=>cloth(s>0?u:1-u,v),'linen',2.05,.38);
      wire(k,'linen',rest,Array.from({length:70},(_,i)=>cloth(i/69,1).slice(0,3)),.0032,{sides:5});
    }
    k.drape(rest,30,4,(u,v)=>[w*(1-u),.43-v*.41,.085+.02*gather(u*6,seed)*v],'linen',w,.41);
    suitcase(k,w*.33,.72,.12,seed>30?0x5a4636:0x6f4c33);
    // Shoes he was told were lost.
    for(const [x,z,yaw] of [[w*.72,1.02,.5],[w*.79,.93,.86]]) k.at(x,0,z,yaw,()=>{
      sheet(k,'leather',0x5a3a26,20,8,(u,v)=>{
        const a=2*pi*u,q=v**.8,l=.062+.066*Math.max(0,Math.cos(a)),h=.05*(1-q*.35);
        return [Math.sin(a)*.036*(1-.35*q),.006+h*(1-v)+.045*(1-Math.cos(a))*.5*(1-v),l*Math.cos(a)*(1-.28*q)-.02,.5+.5*(1-v)];
      },true);
      k.eased('leather',0x2f2018,0,.005,.012,.072,.01,.2,.004);
    });
    const c=Math.cos(turn),n=Math.sin(turn),out=(ahead,left)=>[w/2+ahead*n+left*c,1.814+ahead*c-left*n];
    // Things that roll: his best marble, the top, a button, one clothes peg.
    const [mx,mz]=out(.335,.155),[tx,tz]=out(.44,-.21);
    k.turned('enamel',0x2f7d5c,mx,.0092,mz,globe,.0092,.0092,18);
    wire(k,'enamel',0xe8dcc0,[[mx-.0078,.0125,mz-.0036],[mx-.004,.0166,mz-.0044],[mx+.002,.0178,mz-.0026],[mx+.0066,.0152,mz+.001]],t=>.0016*Math.sin(pi*t)+.0002,{sides:5,step:.002});
    k.at(tx,.0215,tz,.9,()=>top(k),.24,1.22);
    k.at(...[out(.29,-.09)].map(([x,z])=>[x,.0032,z])[0],.4,()=>{k.cyl('enamel',0xcabfa2,0,0,0,.0088,.003,.94,18);for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]) k.ball('enamel',0x30271f,a*.0021,.0015,b*.0021,.0019,.0012,.0019);});
    for(const [a,b,s] of [[.31,.06,.017],[.41,.24,.026],[.365,-.13,.021],[.27,-.17,.012],[.56,-.33,.03],[.52,.34,.022],[.24,.19,.01]]) {const [x,z]=out(a,b);if(x>.03&&x<w-.03&&z<2.12) fluff(k,r,x,z,s);}
    // Crumbs, grit and mouse dirt, thickest against the seams.
    for(let i=0;i<150;i++) {
      const [x,z]=out(r(.1,.62)**1,r(-.5,.5)),q=r(.0011,.0032);
      if(x>.04&&x<w-.04&&z<2.13) k.ball('oak',i%6?0x6d6152:0x2a211a,x,.0022,z,q*r(1,2),q*.7,q);
    }
  },{cast:false});
}
