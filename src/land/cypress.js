import {point,radial,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {bole} from './bole.js';

// Bald cypress. Set the waterline independently of bed depth: the flutes and knees
// broke the surface long before the channel silted in around them.
export function cypress(wood,leaves,p,radius,height) {
  const r=random(Math.round(p.x*1781+p.z*3877));
  const close=p.z>65&&p.z<99&&p.x>34&&p.x<68;
  const old=random(Math.round(512*p.x+99*p.z));
  const tint=r()<.46?0xdccbbb:0xd6cdc7;
  const crownTint=r()<.58?0xb8caa3:0xccce9f;
  const direction=r(0,tau),tilt=r(.024,.117),twist=r(-1.7,1.7);
  p.y=Math.max(p.y,waterY-.21);
  const stem=[],sizes=[];
  const rise=[-.93,-.11,.19,.53,1.06,1.75,2.83,height*.24,height*.39,height*.56,height*.73,height*.9,height];
  for(const [i,y] of rise.entries()) {
    const t=Math.max(0,y/height),offset=y*tilt*(.32+t*.77);
    const q=radial(p,direction+t*twist,offset,y);
    // Above the buttresses a wind-kink survives several metres of new
    // growth. Keep the thicker foot inside its collision footprint.
    const scar=radius*.41*Math.sin(y*.84+direction)*Math.min(1,Math.max(0,y-1.6));
    q.x+=Math.sin(y*.91)*(.034+.12*t)-scar*Math.sin(direction);
    q.z+=Math.cos(y*.73)*(.021+.16*t)+scar*Math.cos(direction);
    stem.push(q);
    const flare=r(-.082,.091)+1.08*(1-t**1.42)+.21*Math.exp(-Math.max(0,y)*1.08);
    sizes.push(radius*(i===rise.length-1?.015:Math.max(.17,flare)));
  }
  const feet=close?13:8, roots=[];
  for(let i=0;i<feet;i++) {
    const a=(i+r(-.21,.21))*tau/feet,bend=r(-.09,.09),s=radius*r(.69,1.28);
    const reach=r(1.84,4.16)*radius,crown=r(1.56,3.61);
    roots.push([a,reach,crown,bend,r(.84,1.66)]);
    if(close&&r()<.56) {
      const heel=radial(p,a+bend*.43,reach*.88,.19);
      const fork=radial(heel,a+.43,r(.34,.81),r(-.19,.08));
      wood.twig([radial(p,a,radius*.91,.22),heel,fork,radial(fork,a+.7,.34,-.44)],
        [s*.36,s*.24,s*.12,.012],7,0xab9989,.15);
    }
  }
  bole(wood,leaves,p,stem,sizes,roots,tint,close?6:4,true);
  for(let j=0,n=Math.floor(r(6,14));j<n;j++) {
    const a=r(0,tau),d=r(1.19,3.51),s=r(.046,.172),h=r(.18,.94);
    const q=radial(p,a,d,-.46),knob=radial(q,a,r(-.15,.24),.46+h);
    if(d>2.45&&h<.41)continue;
    const lip=knob.clone().lerp(q,.164),top=radial(knob,a,s*.27,.51*s);
    wood.twig([q,radial(q,a,.06,.36),lip,knob,top,radial(top,a,.01,s*.16)],
      [s*1.67,s*1.12,s*.92,s*.72,s*.42,.008],close?9:6,0xb09882,.28,1.12);
    if(close&&j%3===1){
      const bud=radial(lip,a-2,s*.91,s*.38);
      wood.twig([q,bud,radial(bud,a-2,s*.13,s*.58),radial(bud,a-2,s*.1,s*.67)],
        [s*.94,s*.63,s*.32,.005],6,0xbcad96,.24);
    }
  }
  const veil=(q,a,h)=>{
    // High overhanging sprays above the approach; allow the central vista to
    // breathe while retaining full length ragged streamers on each side.
    const overWalk=q.x>51&&q.x<67&&q.z<88-(q.x-49.7)*.29&&q.z>88-(q.x-49.7)*.65;
    const length=Math.min(h,q.y-1.57,overWalk?q.y-1.37-.227*(q.x-49.7):h);
    if(length<.32)return;
    const count=close?4:2;
    for(let l=0;l<count;l++) {
      const w=r(.24,.49)*length;
      const hook=radial(q,a,r(-.095,.095),r(-.03,.05));
      leaves.spray(l===0?2:3,hook.x,hook.y,hook.z,w,-length*r(.53,1.17),
        a+l*1.29+r(-.28,.28),0xe3ddce,r(.75,1.3),length*.056,r(-.17,.17));
    }
  };
  // Round each elbow about its control point. Return the new centre
  // by reference so offshoots, their moss and the limb stay attached.
  function scaffold(path,radii,sides) {
    if(!close)return wood.twig(path,radii,sides,tint,.11);
    const limb=[path[0]],width=[radii[0]];
    let prev=path[0];
    for(let j=1;j<path.length-1;j++) {
      const joint=path[j],b=joint.clone(),next=path[j+1];
      const q=b.clone().lerp(prev,.43),s=b.clone().lerp(next,.43);
      const f=sides>=7?4:2;
      for(let i=0;i<=f;i++){
        const u=i/f,v=1-u;
        const a=q.clone().multiplyScalar(v*v).addScaledVector(b,2*u*v).addScaledVector(s,u*u);
        if(i*2===f)joint.copy(a);
        limb.push(a);
        width.push(radii[j]+.43*((radii[j-1]-radii[j])*v*v+(radii[j+1]-radii[j])*u*u));
      }
      prev=b;
    }
    limb.push(path.at(-1));width.push(radii.at(-1));
    wood.twig(limb,width,sides,tint,.13);
  }
  // A dead lateral forks back on itself and loses its fine outer spray.
  // Taper the bones down to slivers rather than leaving an exposed beam.
  function forklets(root,a,l,k){
    const elbow=radial(root,a,l*.32,old(-.19,.15)*l);
    const crooked=a+old(-1.18,1.18);
    const crook=radial(elbow,crooked,l*.36,-.16*l);
    const tip=radial(crook,a,l*.35,old(-.3,.12)*l);
    scaffold([root,elbow,crook,tip],[k,k*.61,k*.31,.0025],4);
    for(const [j,at] of [elbow,crook].entries()){
      const turn=a+(j?1:-1)*old(.46,1.21);
      const branch=radial(at,turn,l*.23,old(-.12,.12)*l);
      wood.twig([at,branch,radial(branch,turn-.47,l*.16,-.085*l)],
        [k*.29,k*.18,.0018],3,0xada697);
      if(old()<.32)leaves.spray(3,branch.x,branch.y,branch.z,l*.19,-l*.67,turn,0xcecbbb,1,.054,.071);
    }
  }
  // Old lateral scaffolds bear flattish sprays; secondary axes sag under the epiphytes.
  const count=close?13:10;
  const basal=height*r(.21,.37);
  for(let j=0;j<count;j++) {
    const t=j/count,y=basal+(height*.93-basal)*t;
    const i=rise.findIndex(v=>v>=y);
    const origin=stem[i-1].clone().lerp(stem[i],(y-rise[i-1])/(rise[i]-rise[i-1]));
    const a=direction+j*2.4+r(-.49,.49),reach=height*r(.16,.32)*(1-.5*t*t),bend=r(-.44,.44);
    const lift=reach*r(.07,.56),k=radius*(1-.72*t)*r(.29,.57);
    const b=[origin,radial(origin,a,reach*.14,reach*r(.075,.15)),
      radial(origin,a+bend*.42,reach*.34,lift*.56+reach*.11),
      radial(origin,a+bend,reach*.58,lift*.8+reach*.084),
      radial(origin,a+bend*.81,reach*.79,lift*.93+reach*.043),
      radial(origin,a+bend*.64,reach,lift)];
    const oldLimb=close&&j<5;
    if(oldLimb){
      const dip=old(.3,.68),curl=old(-.57,.57);
      for(let i=2;i<b.length;i++){
        const bow=Math.sin((i-1)*1.79);
        b[i].y+=dip*(.37*bow-.21*(i-1));
        b[i].z+=curl*bow*Math.cos(a);b[i].x-=curl*bow*Math.sin(a);
      }
    }
    scaffold(b,[1.24,.94,.66,.46,.28,.059].map(f=>k*f),close?7:5);
    if(oldLimb&&b[2].y>4.8)forklets(b[2],a+bend+old(-.19,.58),reach*.33,k*.25);
    if(r()<.65)veil(b[3],a+bend,r(1.26,4.9));
    for(let m=0;m<(close?4:3);m++) {
      const fork=b[m+2],sign=m%2===0?1:-1;
      const angle=a+bend+sign*r(.34,1.42),span=r(.19,.59)*reach;
      const elbow=radial(fork,angle,span*.55,span*r(.11,.43));
      const tip=radial(elbow,angle+r(-.64,.32),span*.51,span*r(-.32,.47));
      const joint=(k*.38+.008)*(1-.28*m);
      scaffold([fork,elbow,tip],[joint,joint*.53,.004],4);
      if(oldLimb&&m<2&&elbow.y>4.6)forklets(elbow,angle+sign*.53,span*.59,joint*.44);
      if(r()<.61)veil(elbow,angle,r(.75,3.72));
      if(close) {
        const end=radial(tip,angle+.63,.49,.15);
        wood.twig([tip,radial(tip,angle-.5,.18,.05),end],[.004,.003,.001],3,tint);
      }
      if(j<3&&r()<.46)continue;
      const d=r(1.31,3.26)*(1+.31*t);
      for(let n=0;n<3;n++) {
        const q=tip.clone().lerp(elbow,n*.23);
        leaves.spray(1,q.x,q.y,q.z,d*1.45,d*r(.4,.86),angle+1.57+n*1.82,crownTint,r(.83,1.36),.087,d*r(-.25,.68));
      }
    }
  }
}

export function driftwood(wood,leaves) {
  const r=random(4967);
  // Sun-bleached snag, washed up with a tide line of twigs by the jetty.
  for(const [x,z,a,len] of [[57.3,86.37,-.12,2.24],[61.68,89.87,.67,1.81],[61,84.85,.92,1.35],[44.82,86.63,1.8,2.5]]) {
    const p=point(x,waterY-.086,z),limb=[];
    for(let i=0;i<8;i++)limb.push(radial(p,a+r(-.066,.066),len*i/7,Math.sin(i*.49)*.18));
    wood.twig(limb,[.175,.16,.12,.094,.092,.068,.055,.014],9,0xb3a28b,.26,.94);
    for(let i=1;i<6;i++) {
      const q=limb[i],angle=a+r(-2.4,2.4),k=r(.15,.53);
      const tip=radial(q,angle,k,r(.06,.29));
      wood.twig([q,radial(q,angle+.46,k*.6,.085),tip,radial(tip,angle,.13,.14)],[.038,.025,.018,.003],5,0xc0ae93,.16);
      if(i%2)leaves.spray(3,q.x,q.y,q.z,.42,-.21,angle,0x8c925d,.88,.014);
    }
  }
}
