import * as T from 'three';
import {Batch,point,random,tau} from './mesh.js';
import {Leaves,kinds,domes,boughKinds} from './canopy.js';
import {cells} from './boughs.js';
import {Skeleton,sweep} from './limbs.js';
import {bole} from './bole.js';
import {tiles} from './bark.js';

const mix=T.MathUtils.lerp,up=point(0,1,0);

// Spanish moss: each hank is half a tube that turns as it falls, so no
// bearing ever finds it edge-on, and no two threads share a plane.
export function hank(leaves,{at,length,turn,width,rank},cell,coarse,light=1) {
  const [u0,v0,u1,v1]=cells[`moss${cell}`],r=.09*width*Math.sqrt(length/1.1),rows=coarse?2:4,cols=coarse?1:2;
  const twist=Math.sin(turn*5)*1.5,lean=.05*length*Math.sin(turn*3),drift=turn*7,first=leaves.pos.length/3;
  const p=point(),n=point();
  leaves.hold(at,kinds.moss,rank);
  for(let j=0;j<=rows;j++) {
    const t=j/rows,a=turn+twist*t,open=r*(.42+1.15*t*(1.3-t))*(1+.3*Math.sin(drift*3+t*(5+length*2))-.38*t*t),bend=lean*t*t+.045*Math.sin(drift+t*length*2.6)*t;
    for(let i=0;i<=cols;i++) {
      const s=i/cols,b=a+(s-.5)*2.3,shade=(.4+.3*Math.min(1,t*2.2))*light;
      n.set(Math.sin(b),.12,Math.cos(b));
      p.set(at.x+bend*Math.cos(turn)+2*open*(Math.sin(b)-.4*Math.sin(a)),at.y-length*t,at.z+bend*Math.sin(turn)+2*open*(Math.cos(b)-.4*Math.cos(a)));
      leaves.vertex(p,n.normalize(),u0+(u1-u0)*s,v1+(v0-v1)*t,.82*shade,.93*shade,shade);
      if(i&&j){const m=first+j*(cols+1)+i,l=m-cols-1;leaves.index.push(l-1,l,m-1,l,m,m-1);}
    }
  }
}

// Creepers hug the bark they climb. Collapsing towards the pith hides them.
function creeper(leaves,p,spine,radius,from,to,bearing,drift,light) {
  const curve=new T.CatmullRomCurve3(spine,false,'centripetal'),c=point(),q=point(),n=point(),step=1.12;
  const centre=y=>{
    const last=spine.length-1;let s=0;
    while(s<last-1&&spine[s+1].y-p.y<y)s++;
    return curve.getPoint((s+Math.min(1,(y+p.y-spine[s].y)/(spine[s+1].y-spine[s].y)))/last,c);
  };
  for(let k=0,y0=from;y0<to-.3;k++,y0+=step*.86) {
    const [u0,v0,u1,v1]=cells[`vine${k%2}`],first=leaves.pos.length/3,rows=6,cols=3;
    for(let j=0;j<=rows;j++) {
      const y=y0+step*j/rows,at=centre(y),bark=radius(y);
      leaves.hold(at,kinds.herb);
      for(let i=0;i<=cols;i++) {
        const s=i/cols,a=bearing+drift*(y-from)+.22*Math.sin(y*1.7+bearing)+(s-.5)*.3/bark;
        const stand=.012+.045*Math.sin(Math.PI*s)*(.5+.5*Math.sin(y*9+s*5));
        n.set(Math.cos(a),.25,Math.sin(a)).normalize();
        q.set(at.x+(bark+stand)*Math.cos(a),y+p.y,at.z+(bark+stand)*Math.sin(a));
        const l=light*(.8+.25*Math.sin(y*4+i));
        leaves.vertex(q,n,u0+(u1-u0)*s,v0+(v1-v0)*j/rows,l,l,l);
        if(i&&j){const m=first+j*(cols+1)+i,o=m-cols-1;leaves.index.push(o-1,m-1,o,o,m-1,m);}
      }
    }
  }
}

// Turn bones into wood (near, far, middle) and two grades of leaves. The coarser crown
// is the exact set of pieces the finer one has kept by the time they swap.
export function raise(bones,{p=point(),stem=null,bark,fibres,seed=1,tint=0xd6dae0,leaf=0xffffff,light=1,extra=null}) {
  const tile=tiles[bark],wood=[new Batch(),new Batch(),new Batch()],crown=[new Leaves(),new Leaves()],boughs=[];
  bones.settle();
  let radius=()=>0;
  if(stem) {
    // The light must meet the same bark as the eye, or it draws bands on it.
    for(const batch of [wood[2],wood[0]])radius=bole(batch,p,stem.spine,stem.girth,stem.roots,{tile,tint,seed,steps:fibres,wet:stem.wet,rise:stem.rise??.5,gnarl:stem.gnarl});
    bole(wood[1],p,stem.spine,stem.girth,stem.roots,{tile,tint,seed,steps:stem.wet?2:1,wet:stem.wet,rise:2.4,gnarl:0});
  }
  for(const limb of bones.limbs) {
    const thick=limb.girth>.24,o=limb.order;
    const fine={tile,tint,sides:thick?16:limb.girth>.1?10:[8,6,4,4][o],ring:[.4,.34,.27,.3][o],collar:o<2?.42:.3,gnarl:thick?.12:.09};
    sweep(wood[0],limb,fine);
    if(o<2)sweep(wood[2],limb,{...fine,sides:thick?10:6,ring:.62});
    else if(limb.girth>.02)sweep(wood[2],limb,{tile,tint,sides:4,ring:.8,collar:.2,gnarl:0,least:.012});
    // Never let a tuft float: whatever carries leaves to the horizon stays.
    if(limb.girth>(o>1?.055:.012))sweep(wood[1],limb,{tile,tint,sides:thick?6:4,ring:2,collar:.2,gnarl:0,least:.03});
  }
  const x=point(),y=point(),z=point();
  bones.boughs.forEach((b,i)=>{
    const set=boughKinds[b.kind],j=set[Math.floor(b.tone*set.length)];
    // Carry broad and narrow fans through both crown meshes and into
    // the individual shoots. The axis of the supporting branch stays put.
    const width=.66+.69*(b.tone*set.length%1),roll=.92*(i*.413%1-.5),dome=domes[j];
    const look={tint:leaf,light:b.light*light*(.88+.26*((i*.7549)%1)),width,
      sheet:(a,b)=>dome(a,b)+roll*a*b,shell:b.shell,facet:.68};
    const name=`bough${j}`;
    crown[0].hold(b.at,kinds.bough,b.rank).card(name,b.at,b.dir,b.face,b.size,{...look,cols:2,rows:2});
    if(b.rank<.33)crown[1].hold(b.at,kinds.bough,b.rank).card(name,b.at,b.dir,b.face,b.size,{...look,cols:1,rows:1});
    y.copy(b.dir);x.crossVectors(y,b.face).normalize();z.crossVectors(x,y);
    boughs.push({j,m:new T.Matrix4().makeBasis(x,y,z).scale(point(width*b.size,b.size,b.size)).setPosition(b.at)});
  });
  bones.veils.forEach((v,i)=>{
    // The long photographs for long hanks: threads keep their true weight.
    const cell=v.length>1.3?1+i%2:i%2*3;
    hank(crown[0],v,cell,false);
    if(v.rank<.33)hank(crown[1],v,cell,true);
  });
  bones.ferns.forEach(({at,dir,face,size},i)=>{
    crown[0].hold(at,kinds.herb).card(`fern${i%2}`,at,dir,face,size,{light:.7+.4*((i*.618)%1),cols:2,rows:3,
      sheet:(a,b)=>.5*Math.abs(a)-1.5*b*b});
  });
  extra?.(crown,radius);
  const pack=list=>list.map(b=>b.geometry());
  // Where it reaches: for whoever plants it beside a roof.
  const tips=bones.limbs.flatMap(l=>l.path.filter((_,i)=>i%2));
  for(const b of bones.boughs)tips.push(b.at,b.at.clone().addScaledVector(b.dir,b.size));
  for(const v of bones.veils)tips.push(v.at.clone().setY(v.at.y-v.length));
  return {wood:pack(wood),crown:pack(crown),boughs,radius,bark,tips};
}

function toes(r,rad,count,lo,hi,shoulder=[2.1,3.9]) {
  const roots=[];
  for(let j=0;j<count;j++) {
    const curl=r(-1,1);
    roots.push([(j+r(-.26,.26))*tau/count,rad*r(lo,hi),rad*r(...shoulder),curl*.26*tau/count,1.75+.5*curl]);
  }
  return roots;
}

// Water oak: a clear pole reaching for the canopy, high ascending limbs, a
// lean that it corrected as it grew. `broken` lost its leader to a storm.
export function waterOak(seed,rad,h,{lean=.05,low=.38,spread=.3,limbs=11,size=1,kind='water',broken=false,moss=.5,vine=0,light=1,bark='water'}={}) {
  const r=random(seed),bones=new Skeleton(r),a=r(0,tau),b=r(0,tau),n=9,p=point();
  const spine=[],girth=[],top=h*(broken?.62:.88);
  for(let i=0;i<=n;i++) {
    const t=i/n,y=i?top*t**1.15:-.34;
    // Straight past a man's height, so the bark stays inside its footprint.
    const free=Math.max(0,y-1.7)/h,off=lean*h*(free*1.7-free*free*.9),wob=.018*h*Math.min(1,free*3);
    spine.push(point(off*Math.cos(a)+wob*Math.sin(y*.62+b),y,off*Math.sin(a)+wob*Math.cos(y*.51+b*2)));
    girth.push(rad*(i===0?1.3:mix(1.1,broken?.52:.2,t**.92))*(i===n&&!broken?.7:1));
  }
  const at=y=>{let i=1;while(i<n&&spine[i].y<y)i++;const f=(y-spine[i-1].y)/(spine[i].y-spine[i-1].y);
    return {p:spine[i-1].clone().lerp(spine[i],f),girth:mix(girth[i-1],girth[i],f)};};
  const habit={gap:[.62,.5,.4],spread:[.46,.52],kind,size,crook:.42,rise:.35,droop:.04,pitch:.4};
  for(let j=0;j<limbs;j++) {
    const f=(j+r(.1,.8))/limbs,y=mix(h*low,top*.97,f);
    if(r()<.1)continue;
    const {p:q,girth:g}=at(y),az=a+j*2.4+r(-.5,.5),tilt=mix(.12,1.02,f)+r(-.16,.26);
    const len=h*spread*(1.08-.5*f)*r(.66,1.24);
    const dir=point(Math.cos(az)*Math.cos(tilt),Math.sin(tilt),Math.sin(az)*Math.cos(tilt));
    const limb=bones.limb(q,dir,len,Math.min(g*.74,.022+.021*len+rad*.12),1,{crook:.46,sag:f<.4?.34:.05,rise:.5});
    bones.ramify(limb,habit);
    if(f<.62&&r()<moss)bones.drape(limb,r(.16,.4),r(.55,.9),r(.7,2.3),{gap:.19});
  }
  if(broken) {
    // Splintered crown: two stubs and a few regrown whips.
    for(let j=0;j<3;j++)bones.limb(at(top*.985).p,point(r(-.4,.4),1,r(-.4,.4)),r(.35,1.1),girth[n]*r(.3,.55),2,{crook:.2,tip:.1});
  } else for(let j=0;j<3;j++) {
    const az=j*2.1+b,limb=bones.limb(spine[n].clone(),point(Math.cos(az)*.5,1,Math.sin(az)*.5),h*r(.1,.17),girth[n]*.9,1,{crook:.5,rise:.2});
    bones.ramify(limb,habit);
  }
  // Dead lower limbs snap off short and stay for years.
  for(let j=0;j<3;j++) {
    const y=h*r(.2,low),{p:q,girth:g}=at(y),az=r(0,tau);
    bones.limb(q,point(Math.cos(az),r(-.1,.5),Math.sin(az)),r(.2,1.1),g*r(.12,.24),2,{crook:.7,tip:.3});
  }
  return raise(bones,{p,stem:{spine,girth,roots:toes(r,rad,5+Math.floor(r(0,2.9)),1.9,3.3),rise:.44,gnarl:.06},bark,fibres:4,seed,light,
    extra:vine?([near,far],radius)=>{
      for(let k=0;k<vine;k++){
        const az=r(0,tau),y=r(2.6,h*.5),d=r(-.09,.09);
        creeper(near,p,spine,radius,.5,y,az,d,.85);
      }
    }:null});
}

// Old live oak: a short bole breaking into heavy limbs that run out level,
// sag under their own weight and turn up again at the ends.
export function liveOak(seed,rad,h,{limbs=8,reach=.62,moss=.9}={}) {
  const r=random(seed),bones=new Skeleton(r),p=point(),a=r(0,tau),crotch=h*.27;
  const spine=[point(0,-.34,0),point(0,.7,0),point(.05,1.7,.03),point(.12*Math.cos(a),crotch,.12*Math.sin(a)),point(.35*Math.cos(a),h*.42,.35*Math.sin(a)),point(.6*Math.cos(a+.7),h*.58,.6*Math.sin(a+.7))];
  const girth=[1.3,1.12,1.06,1.02,.6,.36].map(k=>k*rad);
  const habit={gap:[.74,.52,.42],spread:[.42,.5],kind:'live',size:1,crook:.6,rise:.6,droop:.05,pitch:.5};
  for(let j=0;j<limbs;j++) {
    const f=j/limbs,az=a+j*2.4+r(-.3,.3),y=mix(crotch*.86,h*.56,f),tilt=mix(.3,1.05,f)+r(-.1,.15);
    const q=point().lerpVectors(spine[3],spine[5],Math.max(0,(y-crotch)/(h*.58-crotch)));q.y=y;
    const len=h*reach*(1-.42*f)*r(.8,1.14);
    const limb=bones.limb(q,point(Math.cos(az)*Math.cos(tilt),Math.sin(tilt),Math.sin(az)*Math.cos(tilt)),len,rad*mix(.52,.3,f),1,{crook:.55,sag:f<.5?.62:.2,rise:.55});
    bones.ramify(limb,habit);
    if(r()<moss)bones.drape(limb,.2,.92,r(1.1,2.7),{gap:.17,floor:2.3});
    epiphytes(bones,limb,.05,.6,.2);
  }
  return raise(bones,{p,stem:{spine,girth,roots:toes(r,rad,8,2.1,3.7),rise:.4,gnarl:.075},bark:'live',fibres:4,seed});
}

// Resurrection fern roots in the moss along the upper side of a limb.
export function epiphytes(bones,limb,from,to,gap,size=1) {
  const {r}=bones;
  for(let s=from*limb.len;s<to*limb.len;s+=gap*r(.4,1.6)) {
    const {p,d,girth}=bones.at(limb,s/limb.len);
    if(Math.abs(d.y)>.8)continue;
    const across=point().crossVectors(d,up).normalize(),crown=point().crossVectors(across,d),k=r(-.7,.7);
    for(let i=0;i<2;i++) {
      const out=crown.clone().multiplyScalar(r(.45,.9)).addScaledVector(across,r(-.75,.75)).addScaledVector(d,r(-.7,.7));
      bones.ferns.push({at:p.clone().addScaledVector(crown,girth*.9*Math.cos(k)).addScaledVector(across,girth*.9*Math.sin(k)),dir:out,face:crown,size:r(.3,.56)*size});
    }
  }
}

// Orchard: headed low by the saw, open in the middle, propped by its fruit.
export function appleTree(seed,rad,h) {
  const r=random(seed),bones=new Skeleton(r),a=r(0,tau),head=h*.3,p=point();
  const spine=[point(0,-.3,0),point(0,.3,0),point(.03,head*.6,-.02),point(.08*Math.cos(a),head,.08*Math.sin(a)),point(.16*Math.cos(a),head*1.24,.16*Math.sin(a))];
  const habit={gap:[.42,.36,.3],spread:[.42,.5],kind:'live',size:.74,crook:.7,rise:.35,droop:.12,pitch:.5,from:.2};
  for(let j=0;j<6;j++) {
    const az=a+j*2.4+r(-.3,.3),tilt=j<4?r(.38,.78):r(.9,1.25);
    const limb=bones.limb(spine[3].clone().lerp(spine[4],j/6),point(Math.cos(az)*Math.cos(tilt),Math.sin(tilt),Math.sin(az)*Math.cos(tilt)),h*r(.36,.5),rad*r(.42,.6),1,{crook:.8,sag:.36,rise:.1});
    bones.ramify(limb,habit);
  }
  const tree=raise(bones,{p,stem:{spine,girth:[1.35,1.12,1.02,1,.5].map(k=>k*rad),roots:toes(r,rad,4,1.7,2.4),rise:.3,gnarl:.1},bark:'water',fibres:4,seed,leaf:0xf6ffd8,light:1.22});
  // Fruit sits under the outer shoots, never in the shade of the middle.
  tree.fruit=bones.boughs.filter((b,i)=>b.shell.lengthSq()>.42&&i%2===0).map(b=>b.at.clone().addScaledVector(b.dir,b.size*r(.25,.7)).add(point(0,-.06,0)));
  return tree;
}
