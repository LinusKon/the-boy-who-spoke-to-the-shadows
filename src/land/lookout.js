import {slot} from '../interior/cover.js';
import {drift} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {wire} from '../interior/sweep.js';
import {board,courses,cutting,nail,plank,shards,stain} from '../interior/timber.js';
import {lookoutGear} from './traces.js';

const pi=Math.PI;
const grey=[0x8f8371,0x7c6f5f,0xa3947d,0x6c6154,0x8b7a64], coat=[0x8ea69a,0xb8b299,0x7e978f];

// The children's fort on the oak: shutters, fence and a bed slat, nailed to
// four posts by somebody who was nine. One board has slipped on its last nail.
export function lookout(k,hide) {
  k.shade(0,0,1.97,1.56);
  k.block(0,.82,0,1.36,1.64,1.06,false);
  k.block(0,.81,-.49,1.33,1.62,.055);
  for(const s of [-1,1]) k.block(s*.64,.8,0,.075,1.6,1);
  k.block(0,1.634,0,1.437,.065,1.202);
  opening(k,hide,.5,[{x:-.17,y:1.086,w:.62,h:.09},{x:0,y:1.32,w:1.1,h:.012},{x:0,y:.93,w:1.1,h:.012},{x:0,y:1.47,w:1.1,h:.01}],
    {glow:1.15,sun:.5,cold:1.7,stays:.5,bounce:[-.05,.95,-.52],ambient:.1,room:[-.655,.655,.012,1.63,-.49,.5]});
  within(k,hide,Infinity,()=>{
    const timber=(i,at,l,w,opts)=>{
      const painted=i%5===2;
      at(()=>board(k,painted?coat[i%3]:stain(grey[i*3%5]),l,w,.02,{mat:painted?'paint':'wood',seed:i*1.7,face:i%4===1?1:0,wane:.0032,bow:.005*drift(i*2.1,5),torn:[.004,.004],...opts}));
    };
    for(const x of [-.6,.6]) for(const z of [-.445,.447]) k.at(x,.83,z,0,()=>board(k,stain(0x6f5c48),1.66,.084,.084,{seed:x*3+z,wane:.002,bow:.002}));
    plank(k,stain(0x8a7a66),[.61,1.112,.474],[-.53,.846,.474],.122,.019,{seed:23,bow:.004,wane:.005,torn:[.004,.045],rows:26});
    shards(k,stain(0xb99a72),16,71,r=>({at:[-.5+r(-.02,.02),.856+r(-.05,.05),.474],to:[-.56-r(0,.05),.839+r(-.07,.05),.47+r(-.02,.01)],thick:r(.0006,.002)}));
    nail(k,.55,1.098,.463,-1,1);nail(k,.565,1.061,.4635,-1,2);
    wire(k,'iron',0x5f4634,[[-.47,1.166,.49],[-.472,1.163,.472],[-.468,1.152,.462],[-.459,1.136,.461]],.0019,{sides:5,step:.006});
    // The upright the front was hung on, and a repair strip with the tally on it.
    k.at(.335,.81,.472,0,()=>board(k,stain(0x7d6a55),1.58,.078,.03,{seed:9,face:1,wane:.002,rows:24}),0,.012);
    k.at(0,.72,.4795,0,()=>board(k,stain(0x9a8468),.42,.26,.0155,{seed:31,face:1,wane:.003,torn:[.003,.004]}),0,.02);
    // Front: laid flat, with the sky in every joint, and one course missing. Drawn after what
    // stands before it, so that is not lit twice.
    let n=0;
    for(const [a,b] of [[.018,1.03],[1.139,1.612]]) courses(a,b,b*41,(i,y,w)=>timber(n++,make=>k.at(0,y,.5,0,make,0,pi/2+.011*drift(n*1.9,2)),1.3,w,{rows:24}),{gap:[.004,.015]});
    for(const s of [-1,1]) {
      courses(.02,1.6,s*7+20,(i,y,w)=>timber(i+(s>0?30:47),make=>k.at(s*.655,y,0,0,()=>k.at(0,0,0,s*pi/2,make),pi/2+.014*drift(i*2.3,s)),1.03,w,{rows:13}),{gap:[.005,.016]});
      k.at(s*.635,.8,-.02,s*pi/2,()=>board(k,stain(0x7d6a55),1.55,.07,.022,{seed:s+13,face:1,rows:20}));
    }
    courses(-.625,.625,61,(i,x,w)=>timber(i+64,make=>k.at(x,.81,-.49,0,make,0,.006*drift(i*3,3)),1.6,w,{rows:14}),{gap:[.004,.014]});
    for(const y of [.32,1.28]) plank(k,stain(0x7d6a55),[-.58,y,-.467],[.58,y,-.467],.075,.024,{seed:y*7,face:1});
    courses(-.6,.6,83,(i,z,w)=>timber(i+80,make=>k.at(0,1.638,z,0,()=>k.at(0,0,0,0,()=>k.at(0,0,0,0,make,0,pi/2),pi/2)),1.44,w,{rows:14}),{gap:[.003,.012],w:[.115,.148]});
    for(const x of [-.42,.4]) plank(k,stain(0x6f5c48),[x,1.606,-.5],[x,1.606,.5],.055,.045,{seed:x*5,face:1,turn:pi/2});
    courses(-.47,.47,97,(i,z,w)=>timber(i+95,make=>k.at(0,.012,z,0,()=>k.at(0,0,0,0,make,0,pi/2),-pi/2),1.27,w,{rows:13}),{gap:[.002,.007]});
    for(const s of [-1,1]) for(let i=0;i<11;i++) nail(k,s*.6,.08+i*.142,.5112,1,i+s);
  });
  within(k,hide,2.5,()=>{
    // String telephone, sill treasures, leaves the wind has brought.
    wire(k,'wood',stain(0xa58c62),[[.112,1.6,.44],[.106,1.42,.446],[.118,1.262,.45]],.0016,{sides:5,step:.03});
    k.at(.118,1.245,.45,.4,()=>{k.cyl('iron',0x8c7a5f,0,0,0,.021,.034,1,18,true);k.cyl('iron',0x6b5a45,0,.017,0,.0215,.002,1,18);},.3);
    for(let i=0;i<13;i++) {
      const a=i*2.4;
      cutting(k,`oak${i%4}`,[0xc9a873,0xa88a5a,0xb4a06a][i%3],.42*Math.sin(a*1.7),.024+.004*(i%3),.34*Math.cos(a),.1+.03*(i%3),.11,{yaw:a,pitch:-1.45,curl:.1});
    }
    for(const [x,y,z,yaw,roll,w] of [[.6,1.21,.62,2.4,1.1,.2],[-.71,1.02,.3,-1.2,-1.3,.22],[-.42,1.166,.56,.3,2.7,.17]]) cutting(k,'oak1',0xffffff,x,y,z,w,w,{yaw,roll,curl:.12});
  },{cast:false});
  k.detail(()=>lookoutGear(k));
  slot(k,hide,-.045,1.087,.5,.22,.088,-.637,.637,0,1.607,.02);
}
