import {slot} from '../interior/cover.js';
import {drift,gather} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {board,courses,cutting,nail,plank,shards,stain} from '../interior/timber.js';
import {windfalls} from './sprig.js';

const pi=Math.PI, pine=[0xb08c63,0xa07a53,0xc0a077,0x957250,0xb59a78], old=[0x8a7860,0x776651,0x9b8568];
const curtain=(k,w,x,y,z,h,seed,color)=>k.drape(color,64,20,(u,v)=>{
  const q=gather(u*5.3+.2*v,seed);
  return [x+w*(u-.5)+.006*q,y-h*v+.013*Math.sin(17*u+seed),z+(.027*q+.009*gather(u*11,seed+3))*(.35+.65*v),1-.45*Math.max(0,-q)];
},'linen',w*.42,h*.42);

// A field bin among stacks of picking flats: two-inch slats with air between
// them, so the apples can breathe. One slat was kicked in.
export function crates(k,hide) {
  const filled=[];
  k.block(0,.793,0,1.38,1.59,1.34,false);
  for(const s of [-1,1]) k.block(s*.654,.77,0,.057,1.56,1.31);
  k.block(0,1.644,0,1.36,.06,1.43);
  const pitch=.1065,first=.021,eye=1.054;
  // The slat at his eyes sits on this course.
  const lift=eye-(first+pitch*Math.round((eye-first)/pitch));
  opening(k,hide,.64,[{x:.01,y:eye,w:.2,h:.12},{x:0,y:eye+.02,w:1.14,h:1.05,slats:1/pitch}],
    {glow:1.1,sun:.55,cold:1.6,stays:.6,bounce:[0,.86,-.6],ambient:.09,room:[-.648,.648,.03,1.64,-.6,.65]});
  within(k,hide,Infinity,far=>{
    for(const s of [-1,1]) for(const t of [-1,1]) k.at(s*.575,.745,t*.596,0,()=>board(k,stain(0x7d6046),1.76,.07,.07,{seed:s*3+t,face:1,wane:.002,bow:.002}));
    for(let i=0,y=first+lift;y<1.6;i++,y+=pitch) {
      const w=.0925+.004*drift(i*2.7,4),color=stain(i===13||i===4?0x8f4032:pine[i*3%5]);
      const slat=(a,b,z,opts={})=>plank(k,color,a,b,w,.0125,{seed:i*1.9+z*5,face:i%3?1:0,wane:.0016,bow:.004*drift(i*3.1,z),torn:[.002,.002],rows:20,...opts});
      const front=Math.abs(y-eye)<.03;
      if(!front) slat([-.677,y,.65],[.677,y+.005*drift(i*5,1),.65],0);
      else {
        slat([.677,y,.65],[.112,y-.008,.647],0,{torn:[.03,.002],rows:12});
        slat([-.677,y+.006,.65],[-.098,y-.058,.632],0,{torn:[.002,.038],rows:12});
        shards(k,stain(0xd2ae7d),22,81,r=>{const s=r()<.5?-1:1,at=s>0?[.116,y-.008+r(-.04,.04),.645]:[-.102,y-.057+r(-.04,.04),.632];return {at,to:[at[0]-s*r(.01,.06),at[1]+r(-.014,.014),at[2]+r(-.02,.012)],thick:r(.0006,.0019)};});
      }
      slat([-.677,y+.003,-.65],[.677,y,-.65],1,{rows:12});
      for(const s of [-1,1]) {
        slat([s*.655,y,-.64],[s*.655,y+.004*drift(i*7,s),.64],s,{turn:s*pi/2,rows:13});
        nail(k,s*.575,y+.012,.6572,1,i);nail(k,s*.592,y-.019,.6572,1,i+3);
      }
    }
    for(const x of [-.31,.33]) k.at(x,.8,.633,0,()=>board(k,stain(0x8c7053),1.55,.052,.016,{seed:x*9,face:1,rows:22}),0,.006*Math.sign(x));
    for(let i=-3;i<=3;i++) plank(k,stain(old[(i+3)%3]),[i*.194,1.645,-.715],[i*.194,1.645,.715],.168+.012*drift(i*3,1),.021,{seed:i+20,rows:22});
    courses(-.6,.6,19,(i,z,w)=>plank(k,stain(old[i%3]),[-.62,.105,z],[.62,.105,z],w,.02,{seed:i+31,turn:pi/2,rows:16}),{gap:[.006,.02]});
    for(const s of [-1,1]) k.box('oak',0x534337,s*.39,.045,0,.108,.09,1.46);
    for(const x of [-.443,.443]) {
      k.eased('iron',0x6b4630,x,.59,.6605,.042,1.0,.005,.002);
      for(const y of [.14,.5,.94]) k.ball('iron',0x7d5a3f,x,y,.665,.015,.015,.007);
    }
    // Unloaded ventilated flats beside it, the top one still full.
    for(const s of [-1,1]) {
      const count=s>0?3:2;
      if(!far) k.block(s*1.162,.239*count,0,.92,.478*count,.964);
      for(let j=0;j<count;j++) k.at(s*1.162,.034+j*.472,0,j===count-1?.098*s:.012*(j%2?1:-1),()=>{
        for(let i=0;i<5;i++) plank(k,stain(old[i%3]),[-.41,.012,-.36+i*.18],[.41,.012,-.36+i*.18],.15,.012,{seed:i+j*7+s,turn:pi/2,rows:8,cols:4});
        for(const t of [-1,1]) for(const u of [-1,1]) k.at(u*.372,.225,t*.41,0,()=>board(k,stain(0x8c7053),.43,.055,.055,{seed:u+t*2+j,face:1,rows:7,cols:4}));
        for(let i=0;i<4;i++) for(const t of [-1,1]) {
          const y=.075+.115*i,c=stain(pine[(i*2+j+(t>0?1:0))%5]),o={seed:i*3+j*11+t+s*5,face:i%2,rows:9,cols:4,wane:.0015};
          plank(k,c,[-.42,y,t*.445],[.42,y+.003*t,t*.445],.093,.011,o);
          plank(k,c,[t*.414,y,-.45],[t*.414,y,.45],.093,.011,{...o,turn:t*pi/2});
        }
        if(!far&&j===count-1) for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++) {
          const x=a*.104+.016*k.rand()-.008,z=b*.112+.014*k.rand()-.007;
          if(k.rand()<.15) continue;
          const scale=.758+.219*k.rand();
          filled.push([k.point(x,.386+.05*scale,z),scale]);
        }
      });
    }
  });
  // Inside: feed sacks hung against the draught, and what rolled into corners.
  for(const [x,z] of [[-.44,.36],[-.35,.43],[-.47,.21],[.43,.4],[.5,.27],[.36,-.31],[-.2,-.42],[.05,.5]]) filled.push([k.point(x,.148,z),.72+.2*k.rand()]);
  windfalls(k.scene,filled,k.mats);
  within(k,hide,2.6,()=>{
    for(const s of [-1,1]) k.at(s*.565,0,0,s*pi/2,()=>curtain(k,.92,-s*.06,1.5,0,1.32,3+s,s>0?0xb0966c:0xa58d66));
    curtain(k,1.02,0,1.52,-.535,1.4,21,0xb39b72);
    for(const s of [-1,1]) for(let i=0;i<7;i++) k.line('linen',0xcbb68c,[[s*(.12+.06*i),1.53,-.53],[s*(.12+.06*i)+.004,1.56,-.545],[s*(.12+.06*i),1.585,-.56]],.0013);
    for(let i=0;i<22;i++) {
      const a=i*2.399,q=.1+.42*Math.sqrt(i/22);
      cutting(k,`oak${i%4}`,[0xb59257,0x967845,0xc4a262][i%3],q*Math.cos(a),.119+.005*(i%4),q*Math.sin(a),.09,.1,{yaw:a*2,pitch:-1.42,curl:.15});
    }
  },{cast:false});
  slot(k,hide,.008,eye,.64,.19,.108,-.65,.65,.1,1.619,.018);
}
