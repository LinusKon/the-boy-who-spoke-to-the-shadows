import {slot,stop} from '../interior/cover.js';
import {drift,gather} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {rope,wire} from '../interior/sweep.js';
import {board,courses,cutting,plank,stain} from '../interior/timber.js';
import {random} from './mesh.js';

const pi=Math.PI, pine=0xc29a6a;

// A duck blind left beside the east trail: four posts, a tin roof, cane and
// palmetto lashed to rails. Nobody has cut the brush back from the slot.
export function blind(k,hide) {
  k.block(0,.922,0,2.217,1.954,1.641,false);
  for(const s of [-1,1]) {
    k.block(s*1.016,.852,0,.148,1.78,1.532);
    k.block(0,.716,s*.746,2.09,.1,.066);
    k.eased('oak',pine,0,1.831,s*.772,2.39,.099,.121,.012);
    k.box('tin',0x8a8063,s*.604,1.939,0,1.242,.052,2.079,0,0,-s*.189);
  }
  const eye=1.079,floorOf=x=>1.024+.017*Math.sin(x*7+1)+.02*drift(x*4,2)-.02*Math.exp(-(((x+.02)/.2)**2)),roofOf=x=>1.142+.018*Math.sin(x*5)+.02*drift(x*6,8)+.018*Math.exp(-(((x+.02)/.2)**2));
  opening(k,hide,.63,[{x:-.02,y:1.085,w:.62,h:.118},{x:-.52,y:1.085,w:.34,h:.085},{x:.5,y:1.083,w:.34,h:.08},{x:.2,y:1.45,w:.05,h:.035},{x:-.33,y:.83,w:.04,h:.05}],
    {glow:1.6,sun:.8,tint:0xbdd4f4,cold:1.8,stays:.45,bounce:[0,.86,-.62],ambient:.1,room:[-1.0,1.0,.01,1.84,-.6,.70]});
  within(k,hide,Infinity,far=>{
    const r=random(717),reeds=[0x94866a,0x7d7054,0xa89a7a,0x6c6148,0x877a5c];
    for(const s of [-1,1]) for(const t of [-1,1]) {
      wire(k,'crust',0xffffff,[[s*1.045,-.25,t*.749],[s*1.04,.6,t*.745],[s*1.045,1.4,t*.752],[s*1.05,2.03,t*.75]],q=>.064-.014*q,{sides:14,step:.12});
      if(!far) rope(k,0x9a8355,Array.from({length:22},(_,i)=>{const a=i*pi/3.5;return [s*1.045+.069*Math.cos(a),1.735+i*.0045,t*.749+.069*Math.sin(a)];}),.0055,{step:.02});
    }
    // Peeled rails. The slot is what they left free.
    for(const [y,z,w] of [[1.158,.655,.0165],[1.0,.652,.019],[.716,.746,.03],[.34,.7,.024],[1.55,.7,.022],[.716,-.746,.03],[1.4,-.7,.024],[.3,-.7,.022]])
      wire(k,'wood',stain(0x75654d),[[-1.09,y+.01,z],[-.4,y-.008*Math.sign(z),z+.006],[.35,y+.006,z-.006],[1.09,y-.006,z]],t=>w*(1.08-.2*t),{sides:12,step:.09});
    // One cane: joints a hand apart, the sheath still on some of them.
    const cane=(x,y0,y1,z,lean,thick,color)=>{
      const n=far?2:7,path=Array.from({length:n+1},(_,i)=>{const t=i/n;return [x+lean*t+.008*Math.sin(t*4+x*9),y0+(y1-y0)*t,z+.012*Math.sin(t*3+x*17)];});
      wire(k,'blade',color,path,t=>(far?2.1:1)*thick*(1-.25*t)*(1+.16*Math.exp(-((((t*n)%1-.5)/.12)**2))),{sides:far?3:7});
    };
    const bundle=(count,place)=>{for(let i=0;i<count;i+=far?3:1) place(i);};
    bundle(300,i=>{const x=-1.0+2.0*(i+r(-.4,.4))/300,y=floorOf(x)-r(0,.07)+(r()<.06?.05:0);cane(x,-.05,y,.668+r(-.028,.03),r(-.035,.035),r(.0032,.0068),reeds[i%5]);});
    bundle(280,i=>{const x=-1.0+2.0*(i+r(-.4,.4))/280;cane(x,1.86,roofOf(x)+r(-.004,.05),.668+r(-.028,.03),r(-.03,.03),r(.003,.0065),reeds[(i*3)%5]);});
    for(const s of [-1,1]) bundle(190,i=>{const z=-.72+1.42*(i+r(-.4,.4))/190;cane(s*(1.0+r(-.02,.025)),-.05,1.84+r(-.08,.1),z,r(-.03,.03),r(.0052,.0105),reeds[(i*2+(s>0?1:0))%5]);});
    bundle(230,i=>{const x=-1.0+2.0*(i+r(-.4,.4))/230;cane(x,-.05,1.8+r(-.1,.1),-.66+r(-.03,.03),r(-.04,.04),r(.005,.0105),reeds[(i*4)%5]);});
    // Palmetto thatch over the front, dead for two seasons.
    for(let i=0;i<26;i++) {
      const up=i%2,x=-1.0+2.0*((i>>1)+r(-.2,.2))/12.5,h=r(.6,.72);
      if(up) cutting(k,i%4===1?'gold':'fan',0xd8c8a0,x,1.86,.735+r(-.02,.04),h*1.05,h,{yaw:r(-.3,.3),pitch:pi-.14,roll:r(-.25,.25),curl:.12});
      else cutting(k,i%4?'gold':'fan',0xcdbb90,x,.30+r(-.08,.05),.735+r(-.02,.05),h*1.05,h,{yaw:r(-.3,.3),pitch:.12,roll:r(-.3,.3),curl:.14});
    }
    courses(-1.0,1.0,57,(i,x,w)=>plank(k,stain([0x7d6a50,0x6c5a44,0x8a765b][i%3]),[x,1.80+.058*(1-Math.abs(x)),-.86],[x,1.80+.058*(1-Math.abs(x)),.86],w,.018,{seed:i*3,turn:0,rows:18,wane:.003}),{gap:[.006,.025]});
    if(!far) for(const s of [-1,1]) rope(k,0x9a8355,Array.from({length:60},(_,i)=>[s*(1-.0169*i),1.158+.026*Math.sin(i*1.9),.655+.026*Math.cos(i*1.9)]),.0032,{step:.03});
    // Burlap sagging behind the cane keeps the low sun off his neck.
    for(const s of [-1,1]) k.drape(0xb7a478,far?12:44,far?3:16,(u,v)=>{
      const x=s*(.24+.74*u),q=gather(x*3.4+.3*v,s*4+7);return [x,.96-.93*v+.03*Math.sin(pi*u*3)*(1-v),.60+.022*q*(.3+v),1-.4*Math.max(0,-q)];
    },'linen',.34,.43);
    k.drape(0xc4ae80,far?16:60,far?3:18,(u,v)=>{const x=.99-1.98*u,q=gather(x*2.6+.2*v,19);return [x,1.72-1.7*v,-.58+.03*q*(.3+.7*v),1-.42*Math.max(0,-q)];},'linen',.9,.78);
  });
  within(k,hide,2.8,()=>{
    const r=random(93);
    // The fringe: broken cane, grass and fronds that cross the slot.
    for(let i=0;i<230;i++) {
      const up=r()<.56,x=r(-.85,.85),y=up?roofOf(x)+r(.012,.07):floorOf(x)-r(.012,.06),mid=Math.exp(-(((x+.02)/.17)**2)),l=r(.03,.105)*(1-.62*mid),z=.645+r(-.04,.03),lean=r(-.6,.6);
      const tip=[x+lean*l,y+(up?-1:1)*l,z+r(-.03,.02)];
      if(Math.abs(tip[1]-eye)<.028+.018*mid) continue;
      wire(k,'blade',[0xb49a5e,0x8d7a48,0xcab47c,0x7f8a4c][i%4],[[x,y,z],[(x+tip[0])/2+r(-.008,.008),(y+tip[1])/2,(z+tip[2])/2-.006],tip],t=>r(.0011,.0026)*(1-t*.8)+.0002,{sides:3,flat:.4});
    }
    for(const [id,x,y,z,s,yaw,roll] of [['fan',-.17,1.37,.6,.26,.4,2.95],['gold',.2,1.385,.6,.27,-.3,-2.9],['fan',.03,1.42,.615,.25,.1,3.2],['fan',.19,.79,.6,.25,-.2,-.2],['gold',-.15,.77,.605,.26,.3,.25],['gold',-.42,1.36,.6,.27,.6,2.8],['fan',.46,1.36,.6,.26,-.6,-2.8],['oak1',.13,1.18,.61,.09,.4,2.6],['oak3',-.23,1.02,.6,.08,-.3,.5],['twig0',.55,1.02,.6,.18,0,.9],['moss',-.12,1.33,.62,.05,0,3.1],['moss',.27,1.32,.615,.06,.6,3.2],['moss',-.6,1.36,.62,.075,.2,3.05]])
      cutting(k,id,id[0]==='o'?0xc9b98a:0xd6c79c,x,y,z,id==='moss'?s:s,id==='moss'?s*3.1:s,{yaw,pitch:-.05,roll,curl:.2});
    // A plank to sit on, spent brass.
    plank(k,stain(0x8d7454),[-.92,.43,-.36],[.92,.425,-.36],.21,.032,{seed:3,turn:pi/2,rows:26,wane:.004});
    for(const s of [-1,1]) k.at(s*.7,.2,-.36,0,()=>board(k,stain(0x7d6a50),.42,.17,.03,{seed:s+7}));
    courses(-.55,.6,77,(i,z,w)=>plank(k,stain([0x75634a,0x66553f,0x85715a][i%3]),[-.98,.05,z],[.98,.05,z],w,.02,{seed:i+9,turn:pi/2,rows:24,wane:.003}),{gap:[.005,.02]});
    for(let i=0;i<9;i++) k.at(r(-.6,.6),.072,r(-.2,.45),r(0,6),()=>{k.cyl('enamel',i%2?0x8c2f22:0x2f4a38,0,.012,0,.0105,.046,1,12);k.cyl('iron',0xb8934f,0,-.012,0,.0112,.012,1,12);},pi/2);
    for(let i=0;i<30;i++) cutting(k,i%5?`oak${i%4}`:'twig1',[0xa38650,0x86703f,0xb89a60][i%3],r(-.8,.8),.067,r(-.4,.55),.1,.11,{yaw:i*2.4,pitch:-1.42,curl:.2});
  },{cast:false});
  stop(k,0,.899,-.569,2.078,1.851,.034);
  slot(k,hide,-.02,eye,.63,.36,.092,-1.04,1.04,0,1.848,.02);
}
