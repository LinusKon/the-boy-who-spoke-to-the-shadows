import * as T from 'three';
import {slot,stop} from '../interior/cover.js';
import {random,tau} from './mesh.js';

const green=[0x7e8c48,0x9ba452,0xa89a67,0x5f6c3a,0x566438,0x86804c];
const straw=[0x71754d,0x7f8b50,0xb9a678,0x978058,0x596d3d,0x9a985f];

// Unlike the household ferns, these blades have parallel vascular bundles.
// Dry edges turn copper before the green rib does. Mip the ribs: most of
// their relief is only visible to somebody sitting *inside* the stand.
function rush() {
  const w=96,h=384,data=new Uint8Array(4*w*h),r=random(7304);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++) {
    const t=1-y/h,u=x/(w-1)*2-1, q=(x+w*y)*4;
    const rib=Math.exp(-309*u*u), fibre=u*87+Math.sin(6*t+4*u);
    const dry=Math.abs(u)**8+t**5*.39;
    const blemish=Math.max(0,Math.cos(u*16+34*t)*Math.cos(t*112-u*16)-.81);
    const v=r(167,185)+15*Math.cos(fibre)+10*Math.cos(fibre*.347)+12*Math.sin(7*t)-243*blemish;
    data[q]=Math.min(255,v+64*rib+24*dry);data[q+1]=Math.min(255,v+54*rib-8*dry);
    data[q+2]=Math.min(255,v+34*rib-42*dry);data[q+3]=255;
  }
  const map=new T.DataTexture(data,w,h);
  map.generateMipmaps=map.needsUpdate=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00055,vertexColors:true,roughness:.47,side:T.DoubleSide});
}

// Place both folded margins normal to the centre line even where the tip
// turns back to the ground. Roll progressively reveals the dry underside.
function blade(k,r,c,width,path,twist=r(-1.85,1.85)) {
  const roll=r(-.84,.84),fold=r(.23,.58),curl=r(5,13);
  // Held a hand's breadth from the eye: no visible corners along the arch.
  const rings=Array.from({length:17},(_,i)=>path(i/16));
  k.drape(c,2,16,(u,t)=>{
    const i=Math.round(t*16),[x,y,z]=rings[i],a=rings[Math.max(0,i-1)],b=rings[Math.min(16,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1];
    const turn=roll+twist*t+.28*Math.sin(curl*t),angle=Math.atan2(dy,dx);
    const span=(2*u-1)*width*(.39+.64*Math.sin(t*2.66))*(1-.991*t**5);
    const bend=Math.abs(span)*(fold+.18*Math.sin(19*t+x));
    const across=span*Math.cos(turn)-bend*Math.sin(turn);
    return [x-across*Math.sin(angle),y+across*Math.cos(angle),z+span*Math.sin(turn)+bend*Math.cos(turn)];
  },'rush');
}

function seedhead(k,r,x,y,z,lean) {
  k.at(x,y,z,0,()=>{
    const h=r(.116,.193);
    k.cyl('oak',0x93903d,0,-.105,0,.0047,.46,.65,7);
    k.cyl('leather',0x693f29,0,0,0,.014,h,.97,12);
    for(const s of [-1,1])k.ball('leather',0x653a2b,0,h*s*.5,0,.027,.019,.027);
    k.cyl('oak',0x97753c,0,h*.5+.038,0,.003,.091,.3,7);
  },0,lean);
}

function cob(k,r,x,y,z,s) {
  k.at(x,y,z,0,()=>{
    k.cyl('oak',0x878544,0,-.04,0,.012,.139,1.4,7);
    k.ball('enamel',0xc28a30,0,.081,0,.052,.166,.052);
    // A split in the wrapper exposes a few rows, not a bare yellow cone.
    for(let j=0;j<7;j++)for(let i=-1;i<=1;i++) {
      const a=.342*i,rad=.026-j*j*.00019;
      k.ball('enamel',j%3?0xe2a138:0xd78621,rad*Math.sin(a),.09+j*.009,-rad*Math.cos(a),.01,.011,.01);
    }
    for(let j=0;j<6;j++)k.at(0,0,0,tau*(.5+j)/6,()=>{
      blade(k,r,j%2?0x9c912d:0xb29d41,.027,t=>[.018*Math.sin(3*t),.228*t-.023,.012+.017*Math.sin(.65+3*t)+.043*t**4],.06);
    });
    for(let j=0;j<13;j++) {
      const side=r(-.026,.026),fall=r(.05,.12);
      k.line('linen',j%2?0xa9572c:0x69412b,Array.from({length:8},(_,i)=>{
        const t=i/7;
        return [side*t+.003*Math.cos(j+t*16),.157+.071*Math.sin(.15+t*2.93)-fall*t*t,-.038*t];
      }),.00072);
    }
  },.08,s*.36);
}

function stand(k,h) {
  const water=h.kind==='reed',pier=h.id==='jetty.reed',r=random(Math.round(h.eye.x*79));
  const colours=water?straw:green,depth=water?.607:.367,half=water?.153:.106;
  const floor=water?-.415:-.712,top=water?(pier?.51:.86):1.32;
  const tint=()=>colours[Math.floor(r()*colours.length)];
  const width=()=>water?r(.005,.019):r(.016,.037);
  for(const s of [-1,1]) {
    // Two flattened tufts interleave over a fist-sized gap. Parabolas share
    // a clearance only at their apex; neither side makes a straight edge.
    for(const sign of [-1,1])for(let i=0;i<(water?(sign===1?58:16):38);i++) {
      const x=s*r(.273,.58),a=r(.73,2.14),z=depth+r(-.036,.118),w=width();
      const spread=sign>0?top*.53:water?.066:.318;
      const gap=spread*r()**1.3,centre=sign*(.053+w+gap);
      const slope=(.112+gap*1.81)*r(-1,1),bend=r(.38,1.32),away=r(-.039,.116);
      blade(k,r,tint(),w,t=>{
        const X=x*(1-a*t);
        return [X,centre+slope*X-bend*X*X,z+away*t*t+.033*Math.sin(5*t+s)];
      });
    }
    // Upright stalks come out of shared roots. Their arching blades partly
    // obscure the entrance from the bank; leave the breathing cane clear.
    for(let i=0;i<(water?21:12);i++) {
      const x=s*(half+.016+i*(water?.019:.032)),z=depth+r(-.025,.134);
      const lean=r(-.08,.204),tip=r(.48,1.04)*top,far=r(-.057,.161);
      k.beam('oak',tint(),x,floor,z,x+s*lean,tip,z+far,water?.0052:.014);
      if(water&&i%9===5)seedhead(k,r,x+s*lean,tip-.087,z+far,-s*lean*1.41);
      if(!water&&i===(s===1?7:2))cob(k,r,x+s*lean*.51,.072+(s===1?.268:0),z-.045,s);
      for(let j=0;j<5;j++) {
        const age=j*.146,reach=s*r(-.288,.323),lift=tip-floor,deep=r(-.148,.185);
        const l=water?r(.63,1.23):r(.41,.87),sag=r(.035,.731),base=floor+age*lift;
        blade(k,r,tint(),width(),t=>{
          const y=base+l*lift*(1-age)*(t-sag*t*t*t);
          const min=half+.014-y*y*1.83;
          const X=x+s*lean*(age+t)+reach*t*t;
          return [s*Math.max(min,s*X),y,z+far*age+deep*t*t];
        });
      }
    }
    // A deep, irregular return makes a hiding *place* in stereo, even
    // when looking to the side. Do not invade the hand-to-mouth arc.
    const side=water?.56:.421;
    k.at(s*side,0,0,s*Math.PI/2,()=>{
      for(let j=0;j<(water?116:68);j++) {
        const x=r(-.65,.63),z=r(-.051,.125),reach=r(-.37,.37),curl=r(-.098,.26);
        const height=r(.66,1.21)*(top-floor);
        blade(k,r,tint(),width(),t=>[x+reach*t*t,floor+height*(t-.16*t*t*t),z+curl*t*t]);
      }
    });
    stop(k,s*side,0,0,.04,.49,depth*1.54);
  }
  slot(k,h,0,0,depth,2*half,.115,-.51,.51,water?-.09:-.44,top*.52,.016);
}

// Work in each row's sight frame; lateral +X is the player's left.
export function fieldCover(k) {
  k.mats.rush=rush();
  for(const h of k.space.hides)if(h.kind==='reed'||h.id.startsWith('corn.')) {
    const {x,y,z}=h.eye;
    k.base=y-.69;
    k.at(x,y,z,h.yaw+Math.PI,()=>k.cluster(`${h.id}.cover`,0,()=>stand(k,h)));
  }
}
