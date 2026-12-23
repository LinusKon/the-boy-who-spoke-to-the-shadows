import * as T from 'three';
import {slot,stop} from '../interior/cover.js';
import {drift} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';
import {wire} from '../interior/sweep.js';
import {ground,shards,sheet} from '../interior/timber.js';
import {smooth} from '../rules.js';
import {random,tau} from './mesh.js';

const cornGreen=[0x7c8f45,0x66803b,0x8f9c50,0x587236,0x9aa058], husks=[0xb39a68,0x9a7f50,0xc4ad7c,0x857048];
const rushGreen=[0x7d8f48,0x66793c,0x98a158,0x566a36,0xa8a868,0x8a8f50], tan=[0xb39a66,0x947b4c,0xc7b07e,0x7d6740];

// Unlike the household ferns, these blades have parallel vascular bundles.
// Dry edges turn copper before the green rib does. Mip the ribs: most of
// their relief is only visible to somebody sitting *inside* the stand.
function rush() {
  const w=128,h=384,data=new Uint8Array(4*w*h),r=random(7304);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const t=1-y/h,u=x/(w-1)*2-1,q=(x+w*y)*4;
    const rib=Math.exp(-309*u*u),fibre=u*87+Math.sin(6*t+4*u);
    const dry=Math.abs(u)**8+t**5*.39;
    const blemish=Math.max(0,Math.cos(u*16+34*t)*Math.cos(t*112-u*16)-.81);
    const v=r(167,185)+15*Math.cos(fibre)+10*Math.cos(fibre*.347)+12*Math.sin(7*t)-243*blemish;
    data[q]=Math.min(255,v+64*rib+24*dry);data[q+1]=Math.min(255,v+54*rib-8*dry);
    data[q+2]=Math.min(255,v+34*rib-42*dry);data[q+3]=255;
  }
  const map=new T.DataTexture(data,w,h);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=map.needsUpdate=true;map.anisotropy=8;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  const m=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:1.1,vertexColors:true,roughness:.5,side:T.DoubleSide});
  m.name='rush';
  return m;
}

// A leaf on its way out of the sheath: folded along the rib, turned over by
// its own weight, rippled at the margin. at(t) is the line of the midrib.
function leaf(k,color,width,at,{turn=0,twist=0,fold=.35,rows=12,cols=4,phase=0}={}) {
  const rings=Array.from({length:rows+1},(_,i)=>at(i/rows));
  sheet(k,'rush',color,cols,rows,(u,v,i,j)=>{
    const t=1-v,row=rows-j,[x,y,z]=rings[row],a=rings[Math.max(0,row-1)],b=rings[Math.min(rows,row+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1;
    // Across: horizontal and square to the run of the leaf. Up: what is left.
    const h=Math.hypot(dx,dz)||1e-5,c=[dz/h,0,-dx/h],n=[-dx*dy/(l*h),h/l,-dz*dy/(l*h)];
    const s=2*u-1,w=width*Math.min(1,.42+t*3.2)*(1-t**2.4)**.8,q=turn+twist*t,ripple=.16*w*s*Math.sin(t*31+phase+(s>0?0:1.9))*Math.abs(s);
    const across=s*w*Math.cos(q),up=s*w*Math.sin(q)+Math.abs(s)*w*fold+ripple;
    return [x+c[0]*across+n[0]*up,y+n[1]*up,z+c[2]*across+n[2]*up,.72+.28*t+(s?0:.12),.02+.96*u,.02+.96*t];
  });
}

function maize(k,r,x,z,height,{lean=r(-.05,.05),away=r(-.05,.05),clear=0,ear=false,far=false}) {
  // Roots and collars are lost on whoever lies two metres away.
  const plain=far||z>1.9;
  const base=ground(k,x,z)-.02,thick=r(.0135,.0178),nodes=[.035,.075,.13,.21,.33,.48,.64,.81,.99,1.18,1.38,1.58,1.8].filter(y=>y<height);
  const axis=y=>[x+lean*y+.006*Math.sin(y*9+x*30),base+y,z+away*y+.006*Math.cos(y*7+z*20)];
  const path=[],rad=[];
  for(const [i,y] of nodes.entries()) {
    if(i) {path.push(axis((y+nodes[i-1])/2));rad.push(thick*(1-.32*y/height));}
    for(const [d,g] of [[-.007,1],[0,1.17],[.007,1.02]]) {path.push(axis(y+d));rad.push(thick*g*(1-.32*y/height));}
  }
  path.push(axis(height));rad.push(thick*.35);
  const green=cornGreen[Math.floor(r(0,5))],skin=(from,to,color)=>wire(k,'blade',color,path.slice(from,to),t=>rad[from+Math.min(to-from-1,Math.round(t*(to-from-1)))],{sides:far?4:7});
  skin(0,12,[0xa68c5a,0x9c7a4e,0xa89a5c][Math.floor(r(0,3))]);skin(11,path.length,green);
  // Two whorls of prop roots, red where they are young, muddy at the foot.
  for(const [y,n,reach] of [[.036,9,.055],[.078,8,.088],...(r()<.5?[[.132,5,.115]]:[])]) for(let i=0;i<n;i++) {
    const a=tau*(i+r(-.3,.3))/n,[X,Y,Z]=axis(y),d=reach*r(.8,1.2),gx=X+d*Math.cos(a),gz=Z+d*Math.sin(a);
    if(!plain) wire(k,'blade',i%3?0x8b5a3c:0xa07c50,[[X+thick*.7*Math.cos(a),Y,Z+thick*.7*Math.sin(a)],[X+d*.62*Math.cos(a),Y-(Y-base)*.32,Z+d*.62*Math.sin(a)],[gx,ground(k,gx,gz)-.012,gz]],t=>.0036-.0012*t,{sides:3});
  }
  // Leaves stand in two ranks. The lowest have been dead since August.
  const rank=r(0,tau);
  for(const [i,y] of nodes.entries()) {
    if(i<3||clear&&y>.36&&y<.86) continue;
    const dead=i<4||i===4&&r()<.6;
    const a=rank+(i%2)*Math.PI+r(-.35,.35),l=dead?r(.34,.5):r(.5,.82)*(1-.25*Math.abs(y-1)),rise=dead?r(.1,.35):r(.75,1.15),drop=dead?r(1.5,2.1):r(.85,1.5);
    const [X,Y,Z]=axis(y+.05),c=Math.cos(a),s=Math.sin(a);
    // Nothing broad within a forearm of his face.
    if(Math.hypot(X+c*l*.6,Z+s*l*.6)<(dead?.62:.3)) continue;
    leaf(k,dead?husks[i%4]:cornGreen[(i+Math.floor(x*40)+50)%5],dead?r(.016,.026):r(.034,.046),t=>{
      const run=l*(t*.95-.18*t*t),px=X+c*run,pz=Z+s*run,py=Y+l*(rise*t-drop*t*t)+(dead?.02*Math.sin(t*9):0);
      if(!clear||Math.abs(py)>.19) return [px,Math.max(py,ground(k,px,pz)+.012),pz];
      // Keep the lane between the rows free at the height of his eyes.
      const need=clear*(.095+.045*Math.max(0,pz))*smooth(.19,.12,Math.abs(py));
      return [Math.sign(x)*Math.max(need,Math.sign(x)*px),Math.max(py,ground(k,px,pz)+.012),pz];
    },{turn:r(-.3,.3),twist:r(-.8,.8)*(dead?2:1),fold:dead?.75:.3,rows:far?5:dead?10:14,cols:plain?2:4,phase:r(0,6)});
    // The sheath hugs the stem below the collar.
    if(!dead&&!plain) wire(k,'blade',cornGreen[(i+1)%5],[axis(y-.004),axis(y+.03),axis(y+.056)],t=>thick*(1.14-.1*t)*(1-.32*y/height),{sides:8});
  }
  if(ear) cob(k,r,...axis(.86),Math.sign(x)||1,far);
}
function cob(k,r,x,y,z,s,far) {
  k.at(x,y,z,0,()=>{
    for(let j=0;j<9;j++) {
      const a=tau*j/9+r(-.1,.1);
      if(!far||j%3===0) leaf(k,j%3?0xa39a52:0xb59f5c,.027,t=>[Math.cos(a)*(.012+.022*Math.sin(.5+2.6*t)),.235*t-.02,Math.sin(a)*(.012+.022*Math.sin(.5+2.6*t))],{rows:7,cols:3,fold:.2,turn:Math.PI/2});
    }
    for(let j=0;j<16;j++) {
      const a=r(0,tau),d=r(.006,.03),fall=r(.04,.11);
      if(!far) k.line('rush',j%2?0xa9572c:0x69412b,Array.from({length:5},(_,i)=>{const t=i/4;return [d*Math.cos(a)*t*1.4,.2+.05*Math.sin(t*2.9)-fall*t*t,d*Math.sin(a)*t*1.4];}),.0006);
    }
  },.1,-s*.42);
}

// He lies between two rows where the seed drill stuttered: the plants stand
// a hand apart, and the lane between them runs on for a stone's throw.
function row(k,h) {
  let r;
  opening(k,h,1.5,[{x:0,y:.35,w:.62,h:1.9},{x:-.85,y:.5,w:.3,h:1.6},{x:.85,y:.5,w:.3,h:1.6}],
    {glow:.8,tint:0xdce8f0,cold:2.6,stays:.22,bounce:[0,-.4,-.4],ambient:.5,airy:true,room:[-1.6,1.6,-.9,2.4,-1.2,1.5]});
  within(k,h,16,far=>{
    // Both levels draw the same lots: every plant stays where it stands.
    r=random(Math.round(h.eye.x*79));
    for(const s of [-1,1]) {
      for(const [i,z] of [.4,.7,1.02,1.4,1.86,2.4,3.05,3.85].entries())
        maize(k,r,s*(.165+.058*z+r(-.022,.022)),z+s*.05+r(-.05,.05),r(1.75,2.2),{far,clear:1,lean:s*r(-.012,.04),ear:i===2&&s>0||i===4&&s<0});
      for(const [i,z] of [-.55,.05,.62,1.2,1.95,2.8].entries()) maize(k,r,s*(.52+.045*z+r(-.06,.06)),z+r(-.1,.1),r(1.7,2.2),{far,ear:i===3});
    }
    // Two young leaves stand up beside his right cheek and nod over at the top.
    if(h.id==='corn.west') for(const [x,z,w,l,c] of [[-.186,.34,.046,1.14,1],[-.279,.385,.05,1.26,0]]) leaf(k,cornGreen[c],w,
      t=>[x-.02*t-.05*t**4,-.66+l*t-.3*t**4,z+.03*t+.1*t**4],{turn:.12,twist:-.22,rows:18,phase:x*40});
    for(const [x,z] of [[-.16,-.62],[.2,-.72],[.02,-1.02]]) maize(k,r,x,z,r(1.8,2.1),{far});
  },{detail:7});
  within(k,h,5,()=>{
    // A furrow after rain: crumbs, clods, trash from last year's stubble.
    sheet(k,'earth',0x8d7a62,40,64,(u,v)=>{
      const x=-1.05+2.1*u,z=-1.1+4.5*v,y=ground(k,x,z)+.012+.035*Math.exp(-(((Math.abs(x)-.24)/.13)**2))+.013*drift(x*13,z*11)+.007*drift(x*31,z*27);
      return [x,y,z,.72+.35*drift(x*13,z*11),x,z];
    });
    for(let i=0;i<150;i++) {const x=r(-.6,.6),z=r(-.4,2.2),q=r(.006,.026);k.ball('earth',[0x8a745a,0x6f5c48,0x9c876c][i%3],x,ground(k,x,z)+.018+q*.3,z,q*r(1,1.6),q*.8,q);}
    for(let i=0;i<44;i++) {
      const x=r(-.55,.55),z=r(-.3,2.4),a=r(0,tau),l=r(.12,.34),y=ground(k,x,z)+.03;
      leaf(k,husks[i%4],r(.012,.028),t=>[x+l*(t-.5)*Math.cos(a),y+.02*Math.sin(t*7+i)+.012*Math.sin(t*3.1),z+l*(t-.5)*Math.sin(a)],{twist:r(-2,2),fold:.6,rows:7,cols:3,phase:i});
    }
  },{cast:false});
  slot(k,h,0,0,.5,.19,.3,-.51,.51,-.6,.62,.016);
  for(const s of [-1,1]) stop(k,s*.42,0,0,.04,.62,.6);
}

function cane(k,r,x,z,top,thick,{lean=r(-.07,.07),away=r(-.06,.06),dead=false}={}) {
  const foot=-.8,wet=r(.03,.22),n=9,at=y=>[x+lean*(y+.1)*(1+.5*y)+.004*Math.sin(y*11+x*50),y,z+away*(y+.1)+.004*Math.cos(y*13+z*40)];
  const joint=r(.11,.19),knot=y=>1+.17*Math.exp(-((((((y/joint)%1+1)%1)-.5)/.055)**2));
  const part=(a,b,color,g=1)=>{
    const path=Array.from({length:n+1},(_,i)=>at(a+(b-a)*i/n));
    wire(k,'blade',color,path,t=>thick*g*(1-.35*smooth(0,1.4,a+(b-a)*t))*knot(a+(b-a)*t),{sides:8});
  };
  const low=tan[Math.floor(r(0,4))],high=dead?tan[Math.floor(r(0,4))]:rushGreen[Math.floor(r(0,6))];
  part(foot,wet,low,1.12);part(wet-.004,top,high);
  return {at,high,low};
}

// Standing water among bulrush and cane. Everything is upright; what he sees
// is whatever falls between one stem and the next.
function reedbed(k,h) {
  const pier=h.id==='jetty.reed',r=random(Math.round(h.eye.x*79)),surface=-.095;
  const found=Math.sign((h.eye.x-h.reed.x)*Math.cos(h.yaw)-(h.eye.z-h.reed.z)*Math.sin(h.yaw))*.702;
  const top=()=>pier?r(.3,.5):r(.7,1.65);
  opening(k,h,1.1,[{x:0,y:.7,w:3,h:2.4}],{glow:.24,tint:0xdce8f0,sun:.55,cold:1.5,stays:.3,bounce:[0,-.1,-.5],ambient:.5,airy:true,room:[-1.7,1.7,-.9,2.4,-1.7,1.1]});
  // Bearings that stay open: his view, two slivers beside it, the broken reed.
  const free=(x,z,w)=>{
    const a=Math.atan2(x,z),d=Math.hypot(x,z),m=w/d;
    if(Math.abs(a)<.078+m) return false;
    if(Math.abs(a-.285)<.026+m||Math.abs(a+.33)<.03+m) return false;
    return Math.abs(a-found)>(d<.8?.17:.055)+m;
  };
  within(k,h,18,()=>{
    const stems=[];
    for(const [count,near,far,thin,thick] of [[9,.33,.5,.0042,.0072],[62,.52,.88,.0038,.0082],[62,.88,1.5,.0045,.0105]]) for(let i=0,tries=0;i<count&&tries<count*30;tries++) {
      const a=r(-1.75,1.75)*(near<.4?.95:1),d=r(near,far),x=d*Math.sin(a),z=d*Math.cos(a),w=r(thin,thick);
      if(!free(x,z,w+.004)||near<.4&&Math.abs(a)<.24||stems.some(s=>Math.hypot(s.x-x,s.z-z)<.022)) continue;
      // Lean along the line of sight, hardly across it: gaps stay gaps.
      const tilt=r(-.035,.035),c=cane(k,r,x,z,top(),w,{lean:tilt*Math.cos(a),away:-tilt*Math.sin(a)+r(-.05,.08),dead:r()<.22});
      stems.push({x,z,a,d,...c});i++;
    }
    for(let i=0;i<30;i++) {const a=r(1.7,4.6),d=r(.45,1.2);cane(k,r,d*Math.sin(a),d*Math.cos(a),top(),r(.004,.009));}
    // Leaves leave the stem high up and arch over. None hangs across the view.
    for(const [i,s] of stems.entries()) for(let j=0;j<(pier?1:i%3?1:3);j++) {
      const y=pier?r(.12,.3):r(.16,.8),a=r(0,tau),l=pier?r(.16,.3):r(.28,.7),[X,Y,Z]=s.at(y),steep=r(.75,1.2),droop=r(.5,1.35);
      leaf(k,s.high,r(.0045,.0105),t=>{
        const run=l*t*(.35+.35*t),x=X+run*Math.cos(a),z=Z+run*Math.sin(a),py=Y+l*(steep*t-droop*t**2.6);
        return [x,Math.min(pier?.52:9,py),z];
      },{rows:9,cols:2,fold:.5,turn:r(-.4,.4),twist:r(-1.2,1.2),phase:i});
    }
    // Cat-tails, some already gone to down.
    if(!pier) for(const [i,s] of stems.entries()) if(i%13===6) {
      const [X,Y,Z]=s.at(r(.75,1.15));
      wire(k,'leather',i%2?0x6b412a:0x7d5236,[[X,Y-.08,Z],[X+.001,Y,Z],[X+.003,Y+.09,Z]],t=>.0125*Math.min(1,8*t,8*(1-t)),{sides:10,step:.02});
    }
    // What the last flood broke: pale stubs, lengths of cane caught between.
    for(let i=0;i<20;i++) {
      const a=r(-1.5,1.5),d=r(.5,1.15),x=d*Math.sin(a),z=d*Math.cos(a),b=r(0,tau),l=r(.16,.42),up=r(.1,.62),w=r(.004,.0075),tip=[x+l*Math.cos(b),surface+l*up,z+l*Math.sin(b)];
      if(!free(x,z,.03)||!free((x+tip[0])/2,(z+tip[2])/2,.03)||!free(tip[0],tip[2],.03)) continue;
      const color=tan[i%4];
      wire(k,'blade',color,[[x-l*.5*Math.cos(b),surface-l*up*.55,z-l*.5*Math.sin(b)],[x,surface,z],[(x+tip[0])/2,surface+l*up*.52,(z+tip[2])/2],tip],t=>w*(1-.12*t),{sides:7});
      shards(k,color,5,i+9,q=>({at:[tip[0]+q(-w,w)*.7,tip[1]-.004,tip[2]+q(-w,w)*.7],to:[tip[0]+q(-.01,.01)+.016*Math.cos(b),tip[1]+q(.004,.02),tip[2]+q(-.01,.01)+.016*Math.sin(b)],thick:q(.0008,.002)}),'blade');
    }
    // Duckweed drifts against everything that stands still.
    for(let i=0;i<240;i++) {
      const s=stems[Math.floor(r(0,stems.length))],a=r(0,tau),d=r(.008,.07);
      k.ball('blade',[0x7f9a3e,0x93a84a,0x6a8434][i%3],s.x+d*Math.cos(a),surface+.0012,s.z+d*Math.sin(a),r(.003,.0062),.0012,r(.003,.0055));
    }
  });
  slot(k,h,0,.03,.607,.12,.23,-.51,.51,-.09,pier?.27:.45,.016);
  for(const s of [-1,1]) stop(k,s*.56,0,0,.04,.49,.93);
}

// Work in each row's sight frame; lateral +X is the player's left.
export function fieldCover(k) {
  k.mats.rush=rush();
  for(const h of k.space.hides) if(h.kind==='reed'||h.id.startsWith('corn.')) {
    const {x,y,z}=h.eye;
    k.base=y-.69;
    k.at(x,y,z,h.yaw+Math.PI,()=>(h.kind==='reed'?reedbed:row)(k,h));
  }
}
