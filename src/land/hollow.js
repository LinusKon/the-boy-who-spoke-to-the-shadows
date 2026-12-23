import {slot,stop} from '../interior/cover.js';
import {drift} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {wire} from '../interior/sweep.js';
import {board,cutting,ground,shards,sheet} from '../interior/timber.js';
import {random} from './mesh.js';
import {smooth} from '../rules.js';

const pi=Math.PI;
// Half turn over the ground: a runs from the left sill over the back of the
// trunk to the right one. Fins of the old butt swell towards the front.
const girth=(a,z)=>{
  const flare=smooth(.6,1.75,z),fin=(.5+.5*Math.cos(a*5+.5))**1.5;
  return [.80+.05*Math.sin(3*a+z*.7)+.03*drift(a*2.3,z*1.3)+flare*(.02+.15*fin),.93+.05*Math.sin(2*a-z)+flare*(.05+.12*fin)];
};
const bark=(a,z)=>{
  const [w,h]=girth(a,z),q=.011*drift(a*13,z*3)+.007*drift(a*29,z*7);
  return [-Math.cos(a)*(w+q),-.06+Math.sin(a)*(h+q)+.05*Math.sin(z*1.3+1)*Math.sin(a),z];
};
// The bore. Ribs of sound heartwood run down its whole length.
const bore=(a,z,deep=1)=>{
  const rib=(1-Math.abs(drift(a*6.3+3,z*.7)))**3*.055+.018*drift(a*17,z*2.3)+.008*drift(a*41,z*6),r=.455-deep*rib+.02*Math.sin(z*2.1);
  return [-Math.cos(a)*r,-.05+Math.sin(a)*(r*1.62-.02),z,.55+.45*smooth(.05,-.01,rib)];
};

// A cypress butt the ants have hollowed. Its broken end has come apart into
// upright slabs of red rot, and two of them no longer meet.
export function hollow(k,hide) {
  for(const s of [-1,1]) k.block(s*.616,.384,0,.408,.911,3.62);
  k.block(0,.435,0,1.665,1.06,3.73,false);
  k.block(0,.877,0,1.12,.545,3.59);
  const crack=[{x:-.012,y:.335,w:.09,h:.47,lean:.16,wave:.012,waves:15}];
  opening(k,hide,1.69,[...crack,{x:-.275,y:.46,w:.016,h:.22,lean:-.1},{x:.262,y:.5,w:.02,h:.17,lean:.12}],
    {glow:1.6,sun:.55,cold:2.6,stays:.85,bounce:[0,.12,-.5],ambient:.07,room:[-.47,.47,-.1,.72,-1.75,1.71]});
  const end=(a,s)=>s*(1.80+.05*drift(a*5,s)+.09*Math.abs(drift(a*19,s*3)));
  within(k,hide,Infinity,()=>{
    // The slabs, first because they hide most of the bore. Their inner edges leave a tall, ragged crack.
    const slabs=[[-.375,.60,1.55,.16,.52,.5],[.38,.62,1.56,.17,-.55,.52],[-.262,.68,1.655,.15,.3,.66],[.271,.70,1.65,.16,-.32,.62],[-.139,.76,1.70,.142,.12,.76],[.136,.75,1.695,.15,-.14,.745]];
    for(const [i,[x,l,z,w,yaw,h]] of slabs.entries()) k.at(x,h/2-.045,z,yaw,()=>board(k,[0xc9bfae,0xe2dccb,0xb7a793][i%3],l+.05,w,.036,
      {mat:'rot',seed:i*3+5,rough:.0105,cols:26,rows:34,wane:.013,bow:.012*(i%2?1:-1),torn:[.01,.07],twist:.02}),-.03,-.055*Math.sign(x)*(i>3?1:.4));
    sheet(k,'crust',0xd8cfc0,84,26,(u,v)=>{
      const a=pi*u,z=end(a,-1)+(end(a,1)-end(a,-1))*v,p=bark(a,z);
      return [...p,.8+.25*drift(a*9,z*4),a*.9,z];
    });
    sheet(k,'rot',0xd6cebd,96,30,(u,v)=>{
      const a=pi*(1-u),z=end(a,-1)*.985+(end(a,1)-end(a,-1))*.985*v,p=bore(a,z);
      return [...p,a*.62,z];
    });
    // Broken rims: end grain torn to a brush.
    for(const s of [-1,1]) sheet(k,'rot',0xa8957f,84,5,(u,v)=>{
      const a=pi*(s>0?1-u:u),A=bark(a,end(a,s)),B=bore(a,end(a,s)*.985),t=v,out=s*(.02*Math.sin(pi*t)+.045*Math.abs(drift(a*23,t*4))*Math.sin(pi*t));
      return [A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t+out,.75+.3*drift(a*31,t*5),a*.8,t*.4];
    });
    for(const s of [-1,1]) shards(k,0xb39c80,90,s*3+40,r=>{
      const a=r(.05,pi-.05),t=r(.05,.95),A=bark(a,end(a,s)),B=bore(a,end(a,s)*.985),p=A.map((v,i)=>v+(B[i]-v)*t),l=r(.03,.14);
      return {at:[p[0],p[1],p[2]-s*.02],to:[p[0]+r(-.012,.012),p[1]+r(-.012,.012),p[2]+s*l],thick:r(.0022,.008)};
    },'rot');
    // Fallen branch stub, bracket fungus down the north side.
    wire(k,'crust',0xb8ae9f,[[.53,.6,-.602],[.857,.932,-.626],[1.0,1.13,-.71],[1.053,1.246,-.788]],t=>.105-.045*t,{sides:14,step:.08});
    const r=random(8);
    for(let i=0;i<11;i++) {
      const a=.42+r(0,.35),z=-.2+r(0,1.1),[x,y]=bark(a,z),s=r(.05,.1);
      k.at(x,y,z,-pi/2,()=>sheet(k,'shelf',i%2?0xe9cfa4:0xd2b48a,14,5,(u,v)=>{
        const q=pi*u,e=v*(1-.1*Math.sin(q*3+i));return [Math.cos(q)*s*e,.012*Math.sin(pi*v)-.05*s*v,Math.sin(q)*s*.72*e,.7+.3*v,u*s*2,v*s];
      }));
    }
  });
  within(k,hide,2.8,()=>{
    const r=random(61),floor=(x,z)=>Math.max(-.03,ground(k,x,z)+.012)+.15*smooth(1.15,.62,z)+.02*drift(x*5,z*4)+.13*Math.max(0,Math.abs(x)-.27);
    sheet(k,'earth',0x5d4a36,20,40,(u,v)=>{const x=-.5+u,z=-1.7+3.36*v;return [x,floor(x,z),z,.75,x,z];});
    // Threads of heartwood still hold across the crack and from the roof.
    shards(k,0xffe2c8,70,33,r=>{
      const y=r(.1,.62),s=r()<.5?-1:1,e=s*(.078+.055*(y-.335)),l=r(.02,.05);
      return {at:[e,y,1.69+r(-.008,.008)],to:[e-s*l,y+r(-.05,.03),1.67+r(-.03,.02)],thick:r(.0006,.0026)};
    },'rot');
    for(let i=0;i<34;i++) {
      const a=r(.55,pi-.55),z=r(.95,1.66),[x,y]=bore(a,z),l=r(.03,.17);
      wire(k,'rot',0xc9a58c,[[x,y+.01,z],[x+r(-.012,.012),y-l*.55,z+r(-.01,.01)],[x+r(-.025,.025),y-l,z+r(-.02,.02)]],t=>.0021*(1-t)+.0003,{sides:4});
    }
    for(let i=0;i<120;i++) {
      const x=r(-.36,.36),z=r(.7,1.66),q=r(.004,.017);
      k.ball('rot',[0x9a5b40,0xc78a68,0x7a4634][i%3],x,floor(x,z)+q*.3,z,q*r(1,2.4),q*.8,q*1.3);
    }
    for(let i=0;i<20;i++) {const a=i*2.4;cutting(k,`oak${i%4}`,[0x9a7a48,0x7f6238,0xb08f55][i%3],...((x,z)=>[x,floor(x,z)+.014,z])(r(-.33,.33),r(.72,1.62)),.085,.095,{yaw:a,pitch:-1.42,curl:.2});}
    // Cobwebs slung between two ribs.
    for(const [x,y,z,X,Y,Z] of [[-.3,.42,1.5,-.13,.5,1.66],[-.32,.36,1.46,-.12,.4,1.66],[.33,.5,1.44,.14,.44,1.66],[.29,.56,1.5,.13,.52,1.66]]) for(let i=0;i<6;i++) {
      const o=.012*i,s=.02+.012*(i%3);
      k.line('linen',0xb9b6ae,[[x,y+o,z],[(x+X)/2,(y+Y)/2+o*.6-s,(z+Z)/2],[X,Y+o*.4,Z]],.0002);
    }
    // Something dragged leaf mould in behind him.
    sheet(k,'shelf',0x8a6a55,22,12,(u,v)=>[.5-u,.72-.82*v,-1.5+.08*drift(u*9,v*7)+.1*Math.sin(u*5+v*3)*.5,.6+.4*drift(u*13,v*11),u,v*.8]);
    for(let i=0;i<18;i++) cutting(k,i%3?'twig0':`oak${i%4}`,0x9b8260,r(-.4,.4),r(-.02,.5),-1.43,.22,.24,{yaw:r(-.5,.5),pitch:r(-.4,.4),roll:r(-1.5,1.5)});
  },{cast:false});
  stop(k,0,.3,-1.515,.98,.81,.119);
  slot(k,hide,-.012,.337,1.698,.082,.4,-.45,.45,-.1,.75,.043);
}
