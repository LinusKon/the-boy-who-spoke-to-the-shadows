import {slot,stop} from '../interior/cover.js';
import {creases,crumple,drift,gather} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {rope,wire} from '../interior/sweep.js';
import {cutting,ground,plank,sheet,stain} from '../interior/timber.js';
import {random} from './mesh.js';
import {smooth} from '../rules.js';

const pi=Math.PI, heart=0x7d593d, wet=0x534337;
const paint=[0x53726d,0xb9a988,0x883e2e,0xa45536,0x894431];
// u from bow to stern, v from gunwale to keel; s the side.
const hull=(u,v,s)=>[4.35*u-2.175,.208+.565*v+.2*(1-u)**5+.06*u**4,
  s*.735*(1-.97*(1-u)**3-.29*u**5)*(1-.17*v-.47*v**4)];
const torn=[.335,.675];

// The clinker-built pirogue is upside down on two sleepers, two strakes gone
// between the middle ribs. A waxed hatch cover hangs over the hole.
export function skiff(k,hide) {
  const lip=x=>{
    // Hitched up in two places, so the hem runs in shallow, uneven swags.
    const a=(x+.62)/.5,b=(x-.2)/.42;
    return .335+.052*Math.exp(-a*a)+.066*Math.exp(-b*b)-.012*Math.cos(x*11)-.10*smooth(.52,.98,Math.abs(x))+.008*drift(x*17,3);
  };
  opening(k,hide,.67,[{x:-.02,y:.315,w:.92,h:.105},{x:-.62,y:.3,w:.34,h:.07}],
    {glow:1.45,tint:0xdfe8f4,cold:1.9,stays:.8,bounce:[0,.12,-.45],ambient:.08,room:[-1.9,1.9,-.05,.76,-.60,.70]});
  within(k,hide,Infinity,far=>{
    for(const s of [-1,1]) {
      for(let i=0;i<5;i++) {
        const pieces=i<3?[[0,torn[0]+.02*(i-1)+.012],[torn[1]-.018*i,1]]:[[0,1]];
        for(const [a,b] of pieces) {
          const n=Math.ceil(44*(b-a));
          const face=(inner)=>(u,v)=>{
            const q=inner===(s>0)?u:1-u;
            // Splintered where a strake was wrenched off its ribs.
            const break_=i<3?(a===0?smooth(.93,1,q):-smooth(.07,0,q))*.022*(drift(v*9+i*3,a*7+s)+.5*drift(v*23,i+s)):0;
            const at=Math.max(.0002,Math.min(1,a+(b-a)*q+break_)),p=hull(at,(i+v)/5,s);
            p[2]+=s*(inner?-.012:.034-.017*v);
            p[1]+=.0015*drift(at*60,i*3+v*2);
            return [...p,inner?.8+.2*v:1,((inner?.004:.154)+.14*(inner?v:1-v))/.3,at*4.42/.6+i*.37+s*.2];
          };
          sheet(k,'wood',stain([0x8a7055,0x7a624a,0x937a5d][i%3]),n,4,face(true));
          sheet(k,'paint',paint[i],n,3,face(false));
          sheet(k,'wood',stain(0x4d3f33),n,1,(u,v)=>{
            const q=s>0?u:1-u,p=hull(a+(b-a)*q,i/5,s);p[2]+=s*(.036-.05*v);p[1]-=.001;
            return [...p,.7,.1+.05*v,(a+(b-a)*q)*7];
          });
        }
      }
      for(const u of [.136,.281,.335,.67,.748,.901]) {
        const rib=[];
        for(let i=0;i<=5;i++) {const p=hull(u,i/5,s);p[2]-=s*.03;rib.push(p);}
        wire(k,'wood',stain(0x9a7a56),rib,.024,{sides:8,step:.06,flat:.72});
        for(let i=1;i<5;i++) {const p=hull(u,(i+.12)/5,s);k.ball('iron',0x6a4a38,p[0]+.004,p[1],p[2]-s*.052,.009,.009,.006);}
      }
      // Gunwale rail: what the hem hangs over, polished by thirty years of oars.
      const rail=[];
      for(let j=0;j<=22;j++) {const p=hull(j/22,0,s);p[1]-=.004;p[2]-=s*.012;rail.push(p);}
      wire(k,'wood',stain(0x8b6d4c),rail,.027,{sides:10,flat:.8});
      for(const i of [4,5]) {
        const edge=[];
        for(let j=0;j<=16;j++) edge.push(hull(j/16,i/5,s));
        wire(k,'paint',i===5?0x5b6b66:paint[3],edge,.016,{sides:6});
      }
    }
    for(const top of [1,-1]) sheet(k,'wood',stain(top>0?0x7d5a45:0x7f6a52),40,4,(u,v)=>{const p=hull(top>0?u:1-u,1,v*2-1);p[1]+=top>0?.004:-.014;return [...p,.9,.004+.14*v/.3,(top>0?u:1-u)*7.3];});
    sheet(k,'wood',stain(0x6b5642),30,3,(u,v)=>[2.05-4.1*u,.742-.02*Math.sin(pi*v),-.045+.09*v,.7+.2*v,.2+v*.14,u*6.8]);
    k.eased('oak',wet,0,.824,0,4.13,.082,.078,.01,0,0,-.023);
    k.eased('oak',heart,2.154,.459,0,.069,.452,.779,.012);
    // The cover: wax gone white along every fold, held with twine and a stone.
    const cover=(side,edge)=>(u,v,lift=0)=>{
      const x=(u-.5)*2.46,y1=edge(x),q=gather(x*1.6+.25*v,side*3+4),slack=smooth(0,.5,v);
      const pull=creases(x,.6*v,[[-.62,.0,-.52,.42,.020,.05],[-.6,.02,-.98,.5,.017,-.05],[.2,.0,.09,.44,.021,.05],[.21,.0,.55,.46,.019,-.06],[.2,.03,.32,.5,.014,.04],[-.6,.0,-.2,.46,.013,-.04]]);
      const y=.612-(.612-y1)*v,over=hull(.5+x/4.35,Math.max(0,(.612-.208)/.565*(1-v)),side)[2];
      return [x,y-.018*Math.sin(pi*(u*5%1))*(1-v),over+side*(.022+slack*(.020*q+pull+.018*crumple(x*2.3,v*2.1,side+6)-.004)-.02*Math.sin(pi*v)*(1-slack)+lift),1-.5*slack*Math.max(0,-q)+Math.min(.12,pull*4)];
    };
    const front=cover(1,lip),back=cover(-1,()=>-.03);
    k.drape(0x6b6a50,far?40:120,far?6:34,(u,v)=>front(u,v),'tarp',2.46,.32);
    k.drape(0x6f6e54,far?24:72,far?5:24,(u,v)=>back(1-u,v),'tarp',2.46,.64);
    // A paddle on the hull.
    wire(k,'wood',stain(0xa98a62),[[-1.64,.837,-.224],[0,.86,-.2],[1.486,.845,-.177]],.016,{sides:9,step:.3});
    k.soft('oak',0xb89765,1.576,.86,-.184,.841,.036,.17,0,-.023);
    if(far) return;
    // Turned hem with a rope in it, brass eyes, a frayed corner.
    wire(k,'tarp',0x8c8a6c,Array.from({length:130},(_,i)=>front(i/129,1).slice(0,3)),t=>.0068+.0015*drift(t*70,1),{sides:8});
    const r=random(26);
    for(let i=0;i<9;i++) {
      const [x,y,z]=front((i+.5)/9,.9,.004);
      for(const s of [-1,1]) wire(k,'iron',0xa08350,Array.from({length:11},(_,j)=>[x+.0105*Math.cos(2*pi*j/10),y+.0105*Math.sin(2*pi*j/10),z+s*.0035-.003]),.0026,{sides:5,closed:true});
      k.ball('iron',0x0d0b09,x,y,z-.003,.0145,.0145,.0062);
    }
    for(const x of [-.6,.21]) {
      const u=x/2.46+.5,[a,b,c]=front(u,1);
      rope(k,0xb59b70,[[a,b-.004,c+.012],[a+.006,b+.03,c+.02],[a+.002,.47,c+.03],[a-.012,.60,c-.05],[a,.71,c-.19]],.0042,{step:.03});
      rope(k,0xb59b70,[[a-.012,b+.012,c+.014],[a+.012,b+.02,c+.017],[a+.008,b+.004,c+.02],[a-.01,b+.008,c+.02]],.004,{step:.012,frayed:.03,seed:3});
    }
    for(let i=0;i<70;i++) {
      const [x,y,z]=front(r(.01,.99),1),l=r(.006,.04);
      wire(k,'linen',0xa9a184,[[x,y+.003,z],[x+r(-.01,.01),y-l*.5,z+r(-.004,.006)],[x+r(-.016,.016),y-l,z+r(-.006,.01)]],.0005,{sides:3});
    }
    // Lashings over the paddle.
    for(const x of [-.861,.79]) for(let i=0;i<3;i++) rope(k,0xb59b70,[[x+.013*i,.691,.355],[x+.013*i,.86,.09],[x+.013*i,.885,-.1],[x+.013*i,.872,-.228],[x+.013*i,.705,-.365]],.0048);
  });
  for(const s of [-1,1]) {
    const x=s*1.227;
    k.eased('oak',wet,x,.056,0,.229,.38,1.69,.02);k.block(x,.056,0,.229,.38,1.69);
    k.block(x,.47,0,1.84,.525,1.05);
  }
  within(k,hide,3,()=>{for(const s of [-1,1]) plank(k,stain(0x77634c),[s*1.098,.062,-.84],[s*1.098,.066,.84],.36,.026,{seed:s+9,turn:-s*pi/2,wane:.006,bow:.004});},{cast:false,part:'sleepers'});
  k.block(.168,.357,0,3.97,.803,1.42,false);
  k.block(0,.678,0,1.17,.205,1.14);
  within(k,hide,3,()=>{
    const r=random(88),floor=(x,z)=>ground(k,x,z)+.018+.014*drift(x*3,z*4)+.05*smooth(.42,.66,z)*(.6+.5*drift(x*7,2));
    sheet(k,'earth',0xa39272,40,20,(u,v)=>{const x=-1.2+2.4*u,z=-.66+1.4*v;return [x,floor(x,z),z,.75,x,z];});
    // Trampled sedge inside, green where the light gets at it.
    for(let i=0;i<260;i++) {
      const z=r()<.6?r(.45,.68):r(-.5,.45),x=r(-1.05,1.05),l=r(.05,z>.45?.17:.26),a=r(0,2*pi),up=z>.45?r(.3,.95):r(.02,.2),y=floor(x,z);
      if(Math.hypot(x,z-.188)<.24) continue;
      const w=r(.0012,.0032),tip=[x+l*Math.cos(a)*(1-up*.6),y+l*up,z+l*Math.sin(a)*(1-up*.6)];
      wire(k,'blade',z>.45&&i%3?0x74803f:0x9b8a58,[[x,y-.004,z],[(x+tip[0])/2,y+l*up*.62,(z+tip[2])/2],tip],t=>w*(1-t)+.0002,{sides:3,flat:.3});
    }
    // One oar pushed in beside him, and the seine that was drying on it.
    wire(k,'wood',stain(0x9d7a50),[[-.95,.085,.30],[-.3,.148,.44],[.4,.219,.60],[1.05,.262,.74]],.0165,{sides:12,step:.06});
    sheet(k,'wood',stain(0x9d7a50),26,3,(u,v)=>{
      const t=u,x=-.95-.5*t,w=.062*Math.sin(pi*Math.min(1,.16+t*.88))**.6;return [x,.08+.004*Math.sin(v*pi)-.045*t,.30-.11*t+w*(v-.5)*2,1,.02+v*.13/.3,t];
    });
    wire(k,'leather',0x4d3524,[[.06,.1845,.522],[.13,.1916,.538]],.0192,{sides:12});
    const net=(u,v)=>{const x=-.98+1.02*u,z=.24+.42*v,h=.035+.185*smooth(.12,.9,v)*(.55+.45*Math.sin(pi*u))+.05*Math.sin(pi*u)*Math.sin(pi*v)*(.7+.5*drift(u*6,v*5))+.018*drift(u*17,v*13);return [x+.05*drift(v*7,u*3),h,z+.04*drift(u*9,v*4)];};
    for(let i=0;i<=46;i++) for(const s of [-1,1]) {
      const path=[];
      for(let j=0;j<=13;j++) {const u=(i+s*j*.62)/46;if(u>=0&&u<=1) path.push(net(u,j/13));}
      if(path.length>1) k.line('linen',i%5?0x8d8056:0xa3946a,path,.00085);
    }
    for(let i=0;i<6;i++) {const [x,y,z]=net(.08+.17*i,.96);k.turned('oak',i%2?0xa0573a:0xb49468,x,y+.012,z,[[0,-.02],[.016,-.017],[.0205,0],[.016,.017],[0,.02]],1,1,14);}
    rope(k,0x9e8c62,Array.from({length:14},(_,i)=>{const p=net(i/13,.98);p[1]+=.006;return p;}),.0045,{step:.03});
    for(let i=0;i<9;i++) cutting(k,`oak${i%4}`,0x9b8250,r(-.7,.7),floor(0,.3)+.012,r(.1,.6),.08,.09,{yaw:i*2.4,pitch:-1.4,curl:.2});
    // Spiders like a dry hull.
    for(const [x,s] of [[-.41,1],[.17,-1]]) for(let i=0;i<5;i++) k.line('linen',0xa8a59c,[[x,.7-.03*i,.2+.03*i],[x+s*(.06+.012*i),.655-.026*i,.28+.02*i],[x+s*(.13+.02*i),.66-.02*i,.36]],.0002);
  },{cast:false});
  stop(k,0,.253,-.6,2.446,.683,.024);
  slot(k,hide,.02,.323,.67,.6,.095,-1.213,1.213,-.084,.62,.02);
}
