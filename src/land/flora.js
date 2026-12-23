import * as T from 'three';
import {point,random} from './mesh.js';
import {Leaves,kinds,domes,boughKinds,put,upload} from './canopy.js';
import {Skeleton} from './limbs.js';
import {sunLayer,torchLayer} from '../sunlight.js';

const cell=16;

// Dwarf palmetto: stiff pleated fans on long stalks from a buried trunk. The
// oldest lie on the ground, the youngest stand up in the middle.
function palmetto(seed,fans,old) {
  return (leaves,coarse)=>{
    const r=random(seed);
    for(let i=0;i<fans;i++) {
      const age=(i+.5)/fans,a=i*2.4+r(-.3,.3),lift=1.42-1.16*age**1.3+r(-.1,.1),len=r(.5,.72)*(.72+.4*age);
      const dir=point(Math.cos(a)*Math.cos(lift),Math.sin(lift),Math.sin(a)*Math.cos(lift));
      const foot=point(Math.cos(a)*.03,-.05,Math.sin(a)*.03),knee=foot.clone().addScaledVector(dir,len*.6);
      const hub=foot.clone().addScaledVector(dir,len);hub.y-=.05*len+.1*age*len;hub.y=Math.max(.06,hub.y);
      leaves.hold(foot,kinds.stalk);
      leaves.shoot([[foot,.008],[knee,.006],[hub,.0045]],age>.8?0x8f8155:0x6e8a4c);
      const out=point(Math.cos(a)*Math.cos(lift*.62),Math.sin(lift*.62)-.12*age,Math.sin(a)*Math.cos(lift*.62));
      const face=point(-Math.cos(a)*Math.sin(lift*.8),Math.cos(lift*.8)+.15,-Math.sin(a)*Math.sin(lift*.8));
      const which=age>.82&&old?2:i%3===1?1:0,n=coarse?2:4,droop=r(.34,.8)*(1+age);
      leaves.hold(hub,kinds.herb);
      leaves.card(`fan${which}`,hub,out,face,r(.84,1.1)*(1.05-.18*age),{cols:n,rows:n,light:(.72+.42*(1-age))*r(.88,1.1),
        sheet:(x,y)=>.36*Math.abs(x)-droop*Math.max(0,Math.hypot(x,y)-.12)**2});
    }
  };
}

function fern(seed,fronds,size) {
  return (leaves,coarse)=>{
    const r=random(seed);
    for(let i=0;i<fronds;i++) {
      const age=(i+.5)/fronds,a=i*2.4+r(-.3,.3),lift=mix(1.35,.42,age)+r(-.1,.1),bend=r(1.,1.7);
      const at=point(Math.cos(a)*.03,-.03,Math.sin(a)*.03);
      const dir=point(Math.cos(a)*Math.cos(lift),Math.sin(lift),Math.sin(a)*Math.cos(lift));
      const face=point(-Math.cos(a)*Math.sin(lift),Math.cos(lift),-Math.sin(a)*Math.sin(lift));
      leaves.hold(at,kinds.herb);
      leaves.card(`fern${i%2}`,at,dir,face,size*r(.75,1.15),{cols:2,rows:coarse?2:5,light:(.62+.5*(1-age))*r(.86,1.12),
        tint:age>.86?0xe8c890:0xffffff,sheet:(x,y)=>.42*Math.abs(x)-bend*y*y});
    }
  };
}
const mix=T.MathUtils.lerp;

// Woody undergrowth, grown like the trees above it from the same boughs.
function thicket(seed,{stems,height,spread,kind,size,girth,per=3}) {
  const r=random(seed),bones=new Skeleton(r);
  for(let j=0;j<stems;j++) {
    const a=j*2.4+r(-.4,.4),tilt=stems===1?r(1.35,1.5):r(.85,1.35),len=height*r(.72,1.1);
    const limb=bones.limb(point(Math.cos(a)*.05,-.06,Math.sin(a)*.05),point(Math.cos(a)*Math.cos(tilt)*spread,Math.sin(tilt),Math.sin(a)*Math.cos(tilt)*spread),len,girth*r(.7,1.1),2,{crook:.55,rise:.1,tip:.25});
    let sign=1;
    for(let k=0;k<per;k++) {
      const {p,d}=bones.at(limb,mix(stems===1?.34:.24,.93,(k+r(.1,.9))/per));sign=-sign;
      const dir=bones.fork(d,sign,r(.6,1.15),r(-1.2,1.2));dir.y=dir.y*.6+.12;
      bones.bough(p,dir,point(r(-.5,.5),1,r(-.5,.5)),size*r(.72,1.1),kind);
    }
    const {p,d}=bones.at(limb,.97);
    bones.bough(p,d,point(r(-1,1),.6,r(-1,1)),size*r(.7,.95),kind);
  }
  bones.settle();
  const boughs=bones.boughs.map(b=>{
    const j=boughKinds[kind][Math.floor(b.tone*boughKinds[kind].length)],y=b.dir.clone(),x=point().crossVectors(y,b.face).normalize(),z=point().crossVectors(x,y);
    return {b,j,m:new T.Matrix4().makeBasis(x,y,z).scale(point(b.size,b.size,b.size)).setPosition(b.at)};
  });
  const build=(leaves,coarse)=>{
    for(const {path,radii} of bones.limbs) {
      leaves.hold(path[0],kinds.stalk);
      const keep=path.map((p,i)=>[p,radii[i]]).filter((_,i)=>!coarse||i%2===0||i===path.length-1);
      leaves.shoot(keep,0x74675a);
    }
    for(const {b,j} of boughs)leaves.hold(b.at,kinds.bough,b.rank).card(`bough${j}`,b.at,b.dir,b.face,b.size,
      {light:b.light*1.02,sheet:domes[j],shell:b.shell,facet:.6,cols:coarse?1:2,rows:2});
  };
  build.boughs=boughs;return build;
}

// Plants of the forest floor. A region is skipped as a whole when it lies
// behind the eye; each plant folds into its root at the edge of sight.
export function flora(foliage) {
  const models={
    palmetto0:palmetto(3,9,true),palmetto1:palmetto(8,7,false),palmetto2:palmetto(15,11,true),
    fern0:fern(4,9,1.2),fern1:fern(9,7,.95),
    shrub0:thicket(5,{stems:5,height:1.25,spread:1.2,kind:'live',size:.52,girth:.011}),
    shrub1:thicket(6,{stems:4,height:1.6,spread:1,kind:'water',size:.5,girth:.012}),
    shrub2:thicket(7,{stems:7,height:.95,spread:1.5,kind:'live',size:.46,girth:.009}),
    sapling0:thicket(21,{stems:1,height:3.4,spread:1,kind:'water',size:.66,girth:.024,per:9}),
    sapling1:thicket(22,{stems:1,height:4.6,spread:1.4,kind:'water',size:.72,girth:.03,per:11})
  };
  const types={};
  for(const [name,build] of Object.entries(models)) {
    const [near,far]=[false,true].map(coarse=>{const l=new Leaves();build(l,coarse);return l.geometry();});
    types[name]={near:foliage.pool(near,48),far:foliage.pool(far,96),sun:foliage.pool(far,96,sunLayer),beam:foliage.pool(far,32,torchLayer),
      reach:near.boundingSphere.radius+near.boundingSphere.center.length(),boughs:build.boughs??[]};
  }
  const regions=new Map(),euler=new T.Euler(0,0,0,'YXZ'),sphere=new T.Sphere();
  return {
    add(name,at,turn,size=1,lean=0) {
      const id=Math.floor(at.x/cell)+64*Math.floor(at.z/cell),type=types[name];
      if(!regions.has(id))regions.set(id,{x:(Math.floor(at.x/cell)+.5)*cell,z:(Math.floor(at.z/cell)+.5)*cell,plants:[]});
      const m=new T.Matrix4().makeRotationFromEuler(euler.set(lean,turn,lean*.6)).scale(point(size,size,size)).setPosition(at);
      regions.get(id).plants.push({type,m,x:at.x,y:at.y,z:at.z,reach:type.reach*size});
    },
    // Refuges are built after the woods: tread their thresholds and the view
    // from their slits clear, as somebody who uses them would.
    clear(hides) {
      for(const g of regions.values())g.plants=g.plants.filter(p=>!hides.some(({eye,entry,exit})=>
        [eye,entry,exit].some(s=>s&&Math.abs(s.y-p.y)<2.4&&(s.x-p.x)**2+(s.z-p.z)**2<(.75+.62*p.reach)**2)));
    },
    sun(frustum,eye) {
      for(const t of Object.values(types))t.sun.count=0;
      for(const g of regions.values()) {
        if((g.x-eye.x)**2+(g.z-eye.z)**2>60**2)continue;
        for(const p of g.plants) {
          if((p.x-eye.x)**2+(p.z-eye.z)**2>2300)continue;
          sphere.center.set(p.x,p.y+.5,p.z);sphere.radius=p.reach;
          if(frustum.intersectsSphere(sphere))put(p.type.sun,p.m);
        }
      }
      for(const t of Object.values(types))upload(t.sun);
    },
    update(eye,sector,lamp) {
      const range=foliage.uniforms.ground.value,close=foliage.uniforms.reach.value;
      for(const t of Object.values(types))t.near.count=t.far.count=t.beam.count=0;
      for(const g of regions.values()) {
        const gx=g.x-eye.x,gz=g.z-eye.z;
        if(gx*gx+gz*gz>(range+12)**2)continue;
        const seen=sector.includes(gx,-eye.y,gz,15);
        for(const p of g.plants) {
          const dx=p.x-eye.x,dy=p.y-eye.y,dz=p.z-eye.z,d2=dx*dx+dy*dy+dz*dz;
          if(d2<196&&lamp.includes(dx,dy,dz,p.reach))put(p.type.beam,p.m);
          if(!seen||d2>range*range||!sector.includes(dx,dy,dz,p.reach+.7))continue;
          put(d2<169?p.type.near:p.type.far,p.m);
          if(p.type.boughs.length&&d2<(close+p.reach)**2)foliage.paint(p.type.boughs,p.m,eye,sector);
        }
      }
      for(const t of Object.values(types)){upload(t.near);upload(t.far);upload(t.beam);}
    }
  };
}
