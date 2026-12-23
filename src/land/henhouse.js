import {slot,stop} from '../interior/cover.js';
import {drift} from '../interior/form.js';
import {stem} from '../interior/burrow.js';
import {husk,thatch} from '../interior/haystack.js';
import {opening,within} from '../interior/nook.js';
import {wire} from '../interior/sweep.js';
import {board,courses,cutting,nail,plank,shards,stain} from '../interior/timber.js';
import {random} from './mesh.js';

const pi=Math.PI, pine=0xc29a6a, heart=0x7d593d, rust=0x905633;
const lime=[0xa79f8d,0x958a77,0xb5ad9b,0x877a66,0x9d9280];

// Twisted netting: two slack sides to every cell, and a double strand between
// neighbours. Rows sag from the staples; a fox has opened one corner.
function netting(k,x0,x1,y0,y1,z,seed,cell=.0285) {
  const w=cell,h=cell*.86,r=random(seed);
  const at=(x,y)=>[x+.0035*drift(x*19+seed,y*17),y+.004*drift(x*13,y*23+seed),z+.006*Math.sin((x-x0)/(x1-x0)*pi)+.004*drift(x*9,y*11+seed)];
  const hole=(x,y)=>((x-x1+.055)/.05)**2+((y-y0-.045)/.052)**2<1;
  for(let j=0,y=y0;y<y1;j++,y+=h) for(let x=x0+(j%2?w/2:0);x<x1;x+=w) {
    const a=at(x,y),b=at(x+w/2,y+h*.32),c=at(x-w/2,y+h*.32),d=at(x+w/2,y+h),torn=hole(x,y);
    if(torn&&r()<.8) continue;
    const c0=[0x7d5a42,0x8f7a63,0x6a4c39][Math.floor(r(0,3))];
    if(x+w/2<x1) k.line('iron',c0,[a,b],.00052);
    if(x-w/2>x0) k.line('iron',c0,[a,c],.00052);
    if(x+w/2<x1&&y+h<y1&&!torn) k.line('iron',c0,[b,[(b[0]+d[0])/2+.0006,(b[1]+d[1])/2,b[2]],d],.00088);
  }
}

// The laying house stands on stub posts. What was nailed round its foot to
// keep the foxes out is packing slats and wire, and never reached the corner.
export function henhouse(k,hide) {
  k.block(0,.82,0,2.5,1.72,1.5,false);
  k.block(0,1.15,0,2.52,1.209,1.489);
  for(const s of [-1,1]) {
    for(const t of [-1,1]) k.at(s*1.168,.774,t*.63,0,()=>k.eased('oak',heart,0,0,0,.114,1.982,.114,.006));
    k.block(s*.952,.234,0,.585,.812,1.456);
    k.box('trim',0xa24733,0,1.179,s*.682,2.454,1.17,.068);
    for(let j=-5;j<=5;j++) k.eased('trim',0xba6249,j*.22,1.168,s*.724,.045,1.136,.044,.004);
    for(const y of [.594,1.72]) k.eased('oak',pine,0,y,s*.752,2.547,.104,.086,.006);
    k.box('oak',heart,s*1.206,1.18,0,.057,1.134,1.328);
    k.box('tin',0x948878,0,1.938,s*.483,2.887,.062,1.119,s*.451);
    for(let i=-3;i<=3;i++) {
      const z=i*.163,h=.398-Math.abs(z)*.47;
      k.box('oak',pine,s*1.211,1.759+h/2,z,.045,h,.148);
    }
    // Half-height hatch doors with diagonal braces and old strap hinges.
    k.box('trim',0x743e32,s*.77,1.17,.755,.787,.909,.048);
    k.eased('trim',pine,s*.77,1.17,.789,.071,1.066,.041,.004,0,0,-s*.687);
    for(const y of [.863,1.473]) {
      k.box('iron',rust,s*1.128,y,.824,.281,.064,.025);
      k.ball('iron',rust,s*1.047,y,.843,.024,.024,.013);
    }
  }
  k.box('oak',heart,0,2.193,0,2.96,.077,.091);
  k.box('oak',0x534337,0,1.171,.754,.61,.869,.05);
  for(const s of [-1,1]) k.eased('oak',pine,s*.327,1.17,.789,.065,.962,.057,.004);
  netting(k,-.3,.3,.75,1.6,.796,9,.052);
  k.block(0,.23,-.688,1.357,.68,.081);
  k.block(-.433,.281,.652,.446,.491,.052);
  k.box('oak',pine,.956,.241,1.219,.535,.063,1.257,.566);
  k.block(.956,.215,1.219,.535,.596,1.094);
  for(let i=0;i<6;i++) k.box('oak',heart,.956,.529-i*.102,.839+i*.16,.507,.039,.048,.566);

  const open=[-.088,.083],top=.424,low=.208;
  opening(k,hide,.594,[{x:-.003,y:(top+low)/2,w:.171,h:top-low},{x:.198,y:.24,w:.021,h:.42},{x:-.212,y:.24,w:.026,h:.42},{x:-.42,y:.24,w:.014,h:.42},{x:.43,y:.24,w:.03,h:.4},{x:0,y:.472,w:1.3,h:.016}],
    {glow:1.45,tint:0xd2e0f2,cold:1.7,stays:.75,bounce:[0,.13,-.42],ambient:.09,room:[-.672,.672,-.03,.489,-.69,.6]});
  within(k,hide,Infinity,far=>{
    // Slats: any width, any age, lime-washed once. The middle one is gone.
    const cuts=[[-.656,-.53],[-.516,-.427],[-.413,-.309],[-.297,-.225],[-.199,open[0]],[open[1],.187],[.208,.302],[.311,.415],[.445,.551],[.562,.66]];
    for(const [i,[a,b]] of cuts.entries()) {
      const h=.467+.012*drift(i*3.1,2),short=i===3?.07:0;
      k.at((a+b)/2,.012+short+(h-short)/2,.6+.004*drift(i*5,1),0,()=>board(k,stain(lime[i*2%5]),h-short,b-a,.0165,{seed:i*2.3+2,face:i%4===2?1:0,wane:.0035,bow:.003*drift(i*2,7),torn:[short?.03:.006,.004],rows:14}),0,.018*drift(i*2.7,5));
      nail(k,(a+b)/2+.012,.452,.5895,-1,i);nail(k,(a+b)/2-.018,.437,.5895,-1,i+4);
    }
    const stub=board.bind(null,k,stain(lime[1]));
    k.at((open[0]+open[1])/2,(top+.475)/2,.6,0,()=>stub(.055,open[1]-open[0]-.007,.0165,{seed:55,torn:[.022,.003],cols:18}));
    k.at((open[0]+open[1])/2+.003,low/2,.601,0,()=>stub(low,open[1]-open[0]-.01,.0165,{seed:57,torn:[.004,.03],cols:18}),0,-.02);
    shards(k,stain(0xc4ab84),18,91,r=>{const up=r()<.5,x=r(open[0]+.01,open[1]-.01),y=up?top+.005:low-.004;return {at:[x,y,.6],to:[x+r(-.01,.01),y+(up?-1:1)*r(.008,.034),.6+r(-.01,.01)],thick:r(.0005,.0016)};});
    plank(k,stain(0x8a7259),[-.66,.449,.576],[.66,.444,.576],.056,.024,{seed:61,face:1,wane:.002});
    plank(k,stain(0x7d6751),[-.66,.071,.578],[.66,.079,.578],.066,.022,{seed:63,wane:.003});
    if(!far) netting(k,-.29,.285,.045,.442,.5885,5);
    for(const s of [-1,1]) courses(-.68,.62,s*5+17,(i,z,w)=>k.at(s*.672,.24,z,s*pi/2,()=>board(k,stain(lime[(i*3+2)%5]),.5,w,.018,{seed:i*2+s*9,wane:.003,rows:12})),{gap:[.004,.02]});
    courses(-.66,.66,23,(i,x,w)=>k.at(x,.24,-.69,0,()=>board(k,stain(lime[(i*2+1)%5]),.5,w,.02,{seed:i*2+70,wane:.003,rows:12})),{gap:[.004,.018]});
    // The coop floor from below, on three joists.
    courses(-.7,.62,29,(i,z,w)=>plank(k,stain([0x7d6751,0x6c5945,0x89735a][i%3]),[-1.2,.5,z],[1.2,.5,z],w,.022,{seed:i*2+90,turn:pi/2,rows:26,wane:.002}),{gap:[.003,.013]});
    for(const x of [-.46,.02,.49]) plank(k,stain(0x6c5945),[x,.46,-.69],[x,.462,.57],.052,.06,{seed:x*11,face:1,wane:.002});
    k.box('iron',rust,0,.476,.743,1.574,.058,.019);
  });
  k.mats.husk??=husk();
  within(k,hide,2.6,()=>{
    const r=random(404),bed=(x,z)=>.03+.045*Math.exp(-(((z-.5)/.2)**2))+.02*drift(x*5,z*4)+.05*Math.max(0,Math.abs(x)-.45);
    for(let i=0;i<2;i++) thatch(k,i?0xa79468:0x7d6f50,16,16,(u,v)=>{const x=-.68+1.36*u,z=-.68+1.25*v;return [x,bed(x,z)-.004*(1-i),z,.7+.3*drift(x*9,z*9+i)];},'fold',1.36,1.25,.3+i*.4);
    for(let i=0;i<520;i++) {
      const x=r(-.62,.62),z=r()<.7?r(.26,.58):r(-.6,.3),a=r(0,2*pi),l=r(.05,.19),y=bed(x,z)+r(.001,.02),rise=r(-.012,.035)*(l/.1);
      if(Math.hypot(x,z-.203)<.17) continue;
      stem(k,r,[x,y,z],[x+l*Math.cos(a),bed(x+l*Math.cos(a),z+l*Math.sin(a))+rise,Math.min(.584,z+l*Math.sin(a))],r(.0008,.0021),[0xc7ab6c,0xe2cd93,0x9a8450,0xb79a5c,0x85714a][i%5]);
    }
    // Down on the wire, quills in the straw, and the reason for the wire.
    for(const [id,x,y,z,w,h,yaw,pitch,roll] of [['plume0',-.034,.216,.583,.034,.07,.4,-.2,2.5],['plume2',.06,.4,.584,.03,.062,-.3,.1,-2.1],['plume0',.2,.09,.45,.045,.1,.5,-1.25,.3],['plume1',-.22,.1,.41,.05,.112,2.2,-1.3,.2],
      ['plume2',.05,.092,.5,.042,.1,1.2,-1.38,0],['plume1',.33,.1,.36,.04,.09,-1,-1.2,.4],['plume0',-.08,.085,.36,.03,.066,-2.4,-1.35,0],['plume0',-.36,.11,.5,.05,.11,.2,-1.1,.9],['plume2',.15,.075,.2,.05,.11,3,-1.4,0]])
      cutting(k,id,0xf2eee4,x,y,z,w,h,{yaw,pitch,roll,curl:.3});
    for(let i=0;i<16;i++) {const x=r(-.5,.5),z=r(.3,.55);k.ball('enamel',i%3?0x4a4338:0xcfc8b6,x,bed(x,z)+.006,z,r(.008,.017),r(.006,.011),r(.008,.015));}
    for(const [x,z] of [[.47,.31],[.545,.27],[.5,.21]]) k.turned('enamel',0xd9b48e,x,bed(x,z)+.012,z,egg,1,1,20);
    for(let i=0;i<7;i++) {
      const x=r(-.6,.6),z=r(-.1,.56),l=r(.05,.17);
      wire(k,'linen',0x9c968a,[[x,.486,z],[x+.01*Math.sin(i),.486-l*.6,z+.006],[x+r(-.02,.02),.486-l,z]],.0006,{sides:3});
    }
  },{cast:false});
  slot(k,hide,-.003,.314,.594,.166,.2,-.667,.667,0,.505,.02);
  stop(k,0,.49,-.05,1.34,.03,1.3);
}
const egg=Array.from({length:13},(_,i)=>{const a=pi*i/12;return [.0215*Math.sin(a)*(1+.1*Math.cos(a)),.0215-.0275*Math.cos(a)];});
