import {folded} from './belongings.js';
import {drift,gather} from './form.js';
import {hang} from './garments.js';
import {within} from './nook.js';
import {skin} from './sculpt.js';
import {wire} from './sweep.js';
import {board,plank,stain} from './timber.js';
import {smooth} from '../rules.js';

const pi=Math.PI;
// Rough inside: whatever the carpenter had left, sawn faces inwards.
function carcass(k,w,d,h) {
  const tones=[0x7d5a3c,0x6d4d33,0x866446,0x725139],mid=(h+.24)/2,l=h-.25;
  const row=(n,place)=>{for(let i=0;i<n;i++) place(i,(i+.5)/n);};
  row(12,(i,t)=>k.at(.09+t*(w-.18),mid,.079,0,()=>board(k,stain(tones[i*7%4]),l,.134,.018,{seed:i+3,face:i%3?1:0,wane:.0018,bow:.002,rows:22})));
  for(const s of [-1,1]) row(4,(i,t)=>k.at(w/2+s*(w/2-.097),mid,.09+t*(d-.13),-s*pi/2,()=>board(k,stain(tones[(i+1)*5%4]),l,.14,.018,{seed:i*3+s*9+40,face:i%2,wane:.0018,bow:.002,rows:22})));
  // The fixed panels beside the doors, seen from behind.
  for(const s of [-1,1]) row(3,(i,t)=>k.at(w/2+s*(.36+t*.47),1.15,d-.077,pi,()=>board(k,stain(tones[(i+(s>0?2:0))%4]),1.8,.153,.018,{seed:i*5+s*7+60,face:1,wane:.002,bow:.002,rows:22})));
  row(5,(i,t)=>{
    for(const [y,turn] of [[.262,-pi/2],[h-.112,pi/2]]) k.at(w/2,y,.08+t*(d-.1),0,()=>k.at(0,0,0,0,()=>board(k,stain(tones[i%4]),w-.16,.13,.016,{seed:i*7+y*11,wane:.002,rows:20}),0,pi/2),turn);
  });
}

// Heavy wool that hangs where his shoulders go. `side` is which side of the
// face it brushes; the front edge almost reaches the door.
function overcoat(k,side,{color,art=null,x=0,near=.105,z0=.2,z1=.69,seed=1,top=1.79,bottom=.62}) {
  const fold=(u,v,lift=0)=>{
    const y=top-(top-bottom)*v,open=smooth(0,.16,v),t=u-.5;
    const run=gather(u*2.7+.35*v+seed,seed)*.021+gather(u*6.1-.2*v,seed+4)*.0075+.006*drift(u*9,v*7+seed);
    const z=z0+(z1-z0)*(.5+t*(.34+.66*open)),reach=near+.27*(1-u)**1.7+.055*(1-open)+.028*Math.sin(v*2.6+seed);
    return [x+side*(reach-(run+lift)*(.25+.75*open)),y-.03*Math.sin(pi*u)*(1-open),z,1-.45*Math.max(0,-run/.021)];
  };
  const wide=.62,tall=top-bottom,mirror=(x,y)=>(u,v)=>[1-Math.abs(1-(u*x)%2),1-Math.abs(1-(v*y)%2)];
  const across=side>0?u=>1-u:u=>u;
  skin(k,art==null?'linen':'print',color,54,58,(u,v)=>fold(across(u),v),{w:wide,h:tall,art,uv:art==null?null:mirror(2.4,4.6)});
  skin(k,'linen',0x1f1a17,20,14,(u,v)=>fold(1-across(u),v,-.009),{w:wide,h:tall});
  // Front edge: turned, stitched twice, and two horn buttons left.
  wire(k,art==null?'linen':'print',color,Array.from({length:40},(_,i)=>fold(1,i/39,-.003).slice(0,3)),.0052,{sides:7});
  for(const v of [.29,.55]) {
    const [a,b,c]=fold(.93,v,.0085);
    k.at(a,b,c,side*-1.2,()=>k.at(0,0,0,0,()=>k.cyl('enamel',0x2c2018,0,0,0,.0115,.0045,.86,14),pi/2));
  }
}
function hanger(k,x,z,y,turn) {
  k.at(x,y,z,turn,()=>{
    wire(k,'wood',stain(0x9b7447),[[-.205,-.052,0],[-.11,-.012,.004],[0,0,.006],[.11,-.012,.004],[.205,-.052,0]],t=>.0085+.005*Math.sin(pi*t),{sides:8,step:.03,flat:.8});
    wire(k,'iron',0x7d6a55,[[0,.004,.004],[0,.045,.002],[.013,.067,0],[.004,.088,0],[-.014,.079,0]],.0019,{sides:5,step:.01});
  });
}

export function clothes(k,hide,w,d,h) {
  const x=w/2,mill=k.house==='mill';
  within(k,hide,2.2,()=>{
    const prior=k.fine;k.fine=k.batch;
    carcass(k,w,d,h);
    wire(k,'wood',stain(0x9b7447),[[.1,1.905,.33],[x,1.897,.33],[w-.1,1.905,.33]],.0135,{sides:10,step:.12});
    overcoat(k,-1,{x,color:mill?0x948872:0x74777d,near:.158,seed:mill?8.1:2.4,z1:.688});
    overcoat(k,1,{x,color:0xd8c4b4,art:12,near:mill?.219:.183,seed:mill?5.2:11.6,z1:.684,top:1.77});
    for(const [s,z] of [[-1,.42],[1,.43]]) hanger(k,x+s*.27,z,1.822,pi/2);
    // The rest of the rail. None of it has been worn since her funeral.
    const rail=mill?[['chore',.44],['overalls',.29],['shirt',1.42],['denim',1.56]]:[['dress',.4],['chore',.27],['shirt',1.45],['dress',1.6]];
    for(const [kind,at] of rail) k.at(at,1.83,.32,at<x?pi/2:-pi/2,()=>{hang(k,kind,0,0);});
    k.at(x-.12,1.8,.093,0,()=>hang(k,mill?'shirt':'denim',0,0));
    k.at(x+.2,1.79,.093,0,()=>hang(k,mill?'denim':'chore',0,0));
    k.fine=prior;
    // On the floor: a hat box, a fallen hanger, a moth-eaten blanket.
    for(const [i,c] of [0x5f5645,0x75452f,0x474f49].entries()) folded(k,.42,.273+i*.064,.36,.46-.03*i,.34,c);
    k.cyl('leather',0x6b4a33,1.43,.36,.35,.165,.17,1.02,30);k.cyl('leather',0x7a563b,1.43,.452,.35,.171,.03,1,30);
    hanger(k,x+.16,.41,.279,.6);
  },{cast:false});
}

// Shelves of bed linen to either side, and the bay in the middle where a boy
// fits if he breathes out. Every fold faces the slats.
export function shelves(k,hide,w,d,h) {
  const x=w/2,seedy=hide.id.endsWith('1')?5:0,whites=[0xe6ddc9,0xd9d2c0,0xece5d4,0xcfc8b7,0xdcd0b6];
  within(k,hide,2.2,()=>{
    carcass(k,w,d,h);
    for(const s of [-1,1]) {
      const inner=x+s*(s>0?.195:.168),outer=x+s*.815;
      for(const [i,y] of [.69,1.085,1.535].entries()) {
        for(let j=0;j<4;j++) {
          const z=.155+j*.151;
          plank(k,stain([0x8c6a48,0x7c5a3c,0x94724e][(i+j)%3]),[inner,y,z],[outer,y,z],.147,.0185,{seed:i*4+j+s*17+seedy,face:1,turn:pi/2,wane:.0016});
        }
        // Lip worn hollow by forearms.
        plank(k,stain(0x9d7a54),[inner-s*.004,y-.004,.082],[inner-s*.004,y-.004,.69],.036,.014,{seed:i+s*3,face:1,wane:.002});
        let up=y+.0095;
        const count=[5,5,4][i];
        for(let n=0;n<count;n++) {
          const wide=.33-.014*n+.02*drift(n*3+i,s),deep=.42+.05*drift(n*5+i,s+seedy),shift=.012*drift(n*7.7+i,s*3+seedy);
          // Nearest the door they were pushed back in a hurry.
          folded(k,inner+s*(.014+wide/2)+shift,up,.42+.02*drift(n*2.9+seedy,i),wide,deep,whites[(n*3+i+seedy)%5]);
          up+=.063;
        }
        folded(k,inner+s*.55,y+.0095,.36,.24,.4,whites[(i+2)%5]);folded(k,inner+s*.55,y+.0725,.37,.23,.38,0x9aa39c);
      }
      k.at(inner,1.1,.082,0,()=>board(k,stain(0x7f5d3f),1.75,.036,.03,{seed:70+s,face:1,rows:20}));
    }
    // A sheet has slipped and hangs over the edge, into the light.
    k.drape(0xe2d8c2,18,30,(u,v)=>{
      const a=2*u-1,slip=smooth(.12,.3,v),fall=Math.max(0,v-.2),pleat=gather(u*2.3+.4*v,31+seedy);
      return [x-.168-.17*(1-slip)+.014*slip+.013*pleat*slip,1.41+.006*(1-slip)-.44*fall-.02*a*a*slip,.52+.15*a*(1-.22*fall)+.012*drift(v*5,3),1-.4*Math.max(0,-pleat)*slip];
    },'linen',.3,.55);
    for(const [z,c] of [[.3,0xb9b19c],[.24,0x8d9a92]]) k.drape(c,14,12,(u,v)=>[x-.34+.68*u,.29+.05*Math.sin(pi*u)*(1-v)+.012*gather(u*4,z*9),z+.24*(v-.5),1],'linen',.7,.26);
  },{cast:false});
}
