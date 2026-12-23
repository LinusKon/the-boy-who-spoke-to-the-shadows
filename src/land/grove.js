import * as T from 'three';
import {point,random,tau,Batch} from './mesh.js';
import {places} from '../atlas.js';
import {cleared,corn,waterY} from './terrain.js';
import {cypress,driftwood} from './cypress.js';
import {waterOak,liveOak,appleTree} from './species.js';
import {swingOak} from './oldoak.js';
import {orchardFruit} from './sprig.js';
import {canopy,put,upload} from './canopy.js';
import {flora} from './flora.js';
import {atSlough} from './bayou.js';
import {bottomland} from './bottomland.js';
import {sunLayer,torchLayer} from '../sunlight.js';

// Inflate the four planes for the distance and rotation until the next
// upload. Mirroring the branch, not the eye, reuses the same planes on
// the far side of the water. In stereo the planes enclose both lenses.
class CrownView {
  f=point(); u=point(); r=point();
  update(v,travel) {
    if(!travel&&this.xr===v.xr&&Math.abs(this.aspect-v.aspect)<.01&&Math.abs(this.fov-v.fov)<3&&
        this.f.distanceToSquared(v.forward)+this.u.distanceToSquared(v.up)<.005)return false;
    this.f.copy(v.forward);this.u.copy(v.up);this.r.crossVectors(this.f,this.u);
    this.xr=v.xr;this.aspect=v.aspect;this.fov=v.fov;
    const vAngle=Math.max(v.fov,65)*Math.PI/360;
    const hAngle=Math.min(Math.PI*.5,Math.atan(v.aspect*Math.tan(vAngle))+.144);
    this.hsin=Math.sin(hAngle);this.hcos=Math.cos(hAngle);
    this.vsin=Math.sin(vAngle+.144);this.vcos=Math.cos(vAngle+.144);
    const {x,y,z}=v.eye;
    this.reflect=y>waterY-.8&&(x<93&&z<140||z<59&&x<185||atSlough(x,z));
    this.height=2*(waterY-y);
    return true;
  }
  intersects(x,y,z,radius) {
    const {r,u,f}=this,depth=f.x*x+f.y*y+f.z*z;
    if(this.xr){if(this.fov>=180)return true;radius+=.08;}
    if(depth < -radius)return false;
    return this.hcos*Math.abs(r.x*x+r.y*y+r.z*z)<=depth*this.hsin+radius &&
      this.vcos*Math.abs(u.x*x+u.y*y+u.z*z)<=depth*this.vsin+radius;
  }
  includes(x,y,z,radius) {
    return this.intersects(x,y,z,radius)||this.reflect&&this.intersects(x,this.height-y,z,radius);
  }
}

// Every footprint of the round-ten map, tree by tree: where each orchard tree
// stands in the stream of random numbers that placed it.
const planted=[3653323199,3813639533,2886294315,1402936953,386295511,1288236997,3277093059,461612369,2782387439,1662790429,
  560537435,3569462569,1321274375,3943798645,3064246003,2514720257,173102111,39163085,2787673995,3944202201];

// What the hand lamp can throw a shadow of. It trails the eye by a few
// degrees on the run and points anywhere in a tracked hand.
class LampView {
  lit=false; f=point();
  update({torch,forward,aim,xr}) {
    const bearing=xr?aim:forward,lit=torch.intensity>0;
    const changed=lit!==this.lit||lit&&(xr!==this.xr||this.f.distanceToSquared(bearing)>.02);
    if(changed){this.lit=lit;this.xr=xr;this.f.copy(bearing);}
    return changed;
  }
  includes(x,y,z,radius) {
    if(!this.lit)return false;
    if(this.xr)radius+=1.25; // A tracked hand can be an arm's length from the eye.
    const {f}=this,along=f.x*x+f.y*y+f.z*z,off=Math.sqrt(Math.max(0,x*x+y*y+z*z-along*along));
    return along>-radius&&off*.62<=Math.max(0,along)*.78+radius;
  }
}

export function grove(group,space,field,mat) {
  const locations=[],stands=[],trees=[],cypresses=[],east=[];
  const foliage=canopy(group,mat);
  mat.flora=flora(foliage);
  const skins={live:mat.oak,water:mat.bark,wet:mat.willow};
  function occupied(x,z,d) {
    for(const p of locations)if((x-p.x)**2+(z-p.z)**2<d*d)return true;
    return false;
  }
  // One growth form with all of its places: near, far, and the shapes that
  // the sun and the hand lamp see, which never follow the camera.
  function stand(form,count=1) {
    const skin=skins[form.bark],[near,far,solid]=form.wood,[leaves,thin]=form.crown,{pool}=foliage;
    const s={form,near:pool(near,count,0,skin),mid:pool(solid,count,0,skin),leaves:pool(leaves,count),far:[pool(far,count,0,skin),pool(thin,count)],
      sun:[pool(solid,count,sunLayer,skin),pool(far,count,sunLayer,skin),pool(thin,count,sunLayer)],beam:[pool(solid,count,torchLayer,skin),pool(far,count,torchLayer,skin),pool(thin,count,torchLayer)],
      bounds:near.boundingSphere.clone().union(leaves.boundingSphere)};
    stands.push(s);return s;
  }
  const m4=new T.Matrix4(),q=point();
  const stance=(at,scale,turn,stretch)=>m4.makeRotationY(turn).scale(q.set(scale,scale*stretch,scale)).setPosition(at);
  // Roofs, porches and the lookout, with an arm's length to spare.
  const built=[['farm',3.4,9.6],['barn',.9,8.2],['white',1.6,6],['mill',2,6]].map(([id,pad,top])=>{
    const {x,z,w,d}=places[id];
    return new T.Box3(point(x-pad,-1,z-pad),point(x+w+pad,top,z+d+pad));
  });
  built.push(new T.Box3(point(140,5,133),point(146,9.4,141)));
  function plant(s,at,scale=1,turn=0,stretch=1,reach=168) {
    const m=stance(at,scale,turn,stretch).clone();
    const tree={s,m,x:at.x,y:at.y,z:at.z,scale,sphere:s.bounds.clone().applyMatrix4(m),physical:true,reach2:reach*reach};
    trees.push(tree);return tree;
  }
  function footprint(x,z,rad,kind) {
    const y=field.height(x,z),a={x,y,z};
    locations.push(a);
    a.physical=x>12&&x<space.limits.x1+2&&z>8&&z<167;
    if(a.physical) {
      const w=rad*(kind==='wet'||kind==='oak'?1.36:1.04);
      a.box=space.block(x-w,y-.22,z-w,x+w,y+(kind==='fruit'?2.8:8.4),z+w);
      field.shade(x,z,rad*12,.45);
      field.shade(x,z,rad*4.4,.92);
    }
    return a;
  }
  // Bark radius at 1.5 m: what the hunter leans out behind.
  const breast=(a,form,scale=1,stretch=1)=>{if(a.box)a.box.round=form.radius(1.5/(scale*stretch))*scale;};

  const old=footprint(146.4,137.4,1.12,'oak'),oak=swingOak(point(old.x,old.y,old.z));
  breast(old,oak);plant(stand(oak),point(old.x,old.y,old.z));

  const wet=random(2497610127),knees=new Batch();
  for(const [x,z,girth,tall] of [[55.5,83.31,.41,16.7],[60.3,88.09,.44,15.7],[61.8,92.22,.32,21.5],[57,96.5],[50.7,96.6],[43.4,88],[44,81],[46,76.6],[53.3,77.2],[57,62.5],[50,60],[62,64.8],[67,88.25],[64.3,95],[36,96],[58,55],[53,59],[66,51],[72,38],[85,33],[97,29],[146,25],[54,99],[63,105],[56,119],[43,110],[38,104]]) {
    const rad=girth??wet(.26,.57),h=tall??wet(13.4,23.6),a=footprint(x,z,rad,'wet'),at=point(x,a.y,z);
    const form=cypress(at,rad,h,knees);
    const s=stand(form);
    breast(a,form);plant(s,at);
    if(girth)cypresses.push({base:rad,s});
  }
  driftwood(knees);
  knees.add(group,mat.willow);

  const orchard=[[1,.21,5.3],[2,.2,5.9],[3,.23,4.9]].map(([seed,rad,h])=>({rad,h,s:stand(appleTree(seed,rad,h),20)})),fruit=[];
  planted.forEach((seed,i)=>{
    const r=random(seed),x=[79,84,95,101,108][i%5]+r(-.72,.72),z=108+7*Math.floor(i/5)+r(-.68,.68),rad=r(.15,.27),h=r(4.2,6.9);
    const a=footprint(x,z,rad,'fruit'),{s,rad:own,h:tall}=orchard[i%3],k=rad/own;
    breast(a,s.form,k,h/tall/k);
    const tree=plant(s,point(x,a.y,z),k,i*2.4,h/tall/k);
    for(const p of s.form.fruit)fruit.push(p.clone().applyMatrix4(tree.m));
  });
  const apples=orchardFruit(group,fruit,mat);

  // Water oaks by girth at the height of a man, so that hardly any tree is
  // scaled away from the true size of its own bark and leaves.
  const forms=[
    {base:.14,ways:[waterOak(11,.14,8.4,{lean:.2,low:.36,spread:.22,limbs:9,size:.86,moss:.2}),waterOak(12,.15,6.6,{lean:.36,low:.3,spread:.3,limbs:8,size:.86,moss:.3})]},
    {base:.28,ways:[waterOak(21,.28,14.6,{lean:.12,low:.44,spread:.21,limbs:11,vine:1}),waterOak(22,.28,12.4,{lean:.42,low:.4,spread:.27,limbs:10,moss:.6})]},
    {base:.37,ways:[waterOak(31,.37,16.8,{lean:.08,low:.36,spread:.27,limbs:13,vine:2,moss:.7}),waterOak(32,.37,14,{lean:.26,low:.3,spread:.34,limbs:12,moss:.8}),
      waterOak(33,.37,18.4,{lean:.12,low:.46,spread:.21,limbs:12,moss:.4}),waterOak(61,.37,15.5,{lean:.1,low:.34,spread:.2,limbs:9,broken:true,moss:.9,vine:2})]},
    {base:.48,ways:[waterOak(41,.48,19.2,{lean:.05,low:.36,spread:.28,limbs:15,vine:3,moss:.8}),waterOak(42,.48,15.4,{lean:.18,low:.28,spread:.37,limbs:13,moss:.9}),
      liveOak(51,.48,14.6),liveOak(52,.48,12.8,{limbs:7,reach:.7})]}
  ].map(c=>({base:c.base,ways:c.ways.map(f=>stand(f,64))}));
  const r=random(3936097591);
  function wild(x,z) {
    // Leave a narrow gap through the far bank along the sunset bearing. Trunks
    // outside it still cast broken shadows onto the lower porch and the yard.
    const projected=z+(80-x)*.25/.96;
    if(x>-8&&x<80&&projected>69&&projected<82)return;
    // Low regrowth opposite the landing, with breaks where the two near trunks
    // and the weather faces of the railings can catch the last streaks of light.
    const s=r(.67,1.44)*(x<22&&projected>86&&projected<97?.42:1),rad=s*.377;
    const pick=r(0,4),turn=r(0,tau);
    if(x>=246) {
      // Keep the old backdrop's planting stream and spacing. Decide which
      // of these sites survive only after cutting the new footpaths.
      const site={x,z,rad,pick,turn};
      locations.push(site);east.push(site);return;
    }
    grow(x,z,rad,pick,turn);
  }
  function grow(x,z,rad,pick,turn,wet=false,reach=168) {
    const a=footprint(x,z,rad,wet?'wet':'wild');
    if(wet) {
      const {base,s}=cypresses[Math.floor(pick*cypresses.length/4)],k=rad/base;
      breast(a,s.form,k);
      plant(s,point(x,a.y,z),k,turn,1,reach).physical=a.physical;
      return;
    }
    // Beyond the walkable woodland only the emergent trees break the skyline.
    const edge=Math.max(12-x,x-space.limits.x1-2,8-z,z-167);
    if(!a.physical&&rad/.377<.26+.89*T.MathUtils.smoothstep(edge,6,26))return;
    const sort=forms[rad<.2?0:rad<.325?1:rad<.425?2:3],n=sort.ways.length;
    // Seen from the farm the far bank is a ragged line: stands of tall
    // timber, storm gaps between them, thin regrowth inside the gaps.
    const relief=a.physical?1:.62+.62*T.MathUtils.smoothstep(Math.sin(x*.083+1.7*Math.sin(z*.061))+Math.cos(z*.097-x*.037),-1.1,1.2);
    // Round the lookout only clear poles: it was built to see over the farm.
    const first=(x-141)**2+(z-137)**2<260?[0,0,2,0][forms.indexOf(sort)]:Math.floor(pick*n/4),k=rad/sort.base;
    const stretch=(.9+.24*(pick*7.3%1))*relief,at=point(x,a.y,z);
    // Beside a house, try its brothers and other bearings until no limb
    // goes through the roof. Somebody has always kept these ones pruned.
    let best={s:sort.ways[first],turn,hits:Infinity};
    const near=built.filter(b=>x>b.min.x-9&&x<b.max.x+9&&z>b.min.z-9&&z<b.max.z+9);
    if(near.length)for(let i=0;i<8*n&&best.hits;i++) {
      const s2=sort.ways[(first+Math.floor(i/8))%n],bearing=turn+(i%8)*tau/8;
      stance(at,k,bearing,stretch);
      let hits=0;
      for(const p of s2.form.tips){q.copy(p).applyMatrix4(m4);if(near.some(b=>b.containsPoint(q)))hits++;}
      if(hits<best.hits)best={s:s2,turn:bearing,hits};
    }
    breast(a,best.s.form,k,stretch);
    plant(best.s,at,k,best.turn,stretch,reach).physical=a.physical;
  }
  for(const [x,z] of [[73,69],[80,62],[80,38],[98,37.8],[101,61.1],[102,65.1],[108,41.4],[112,43.5],[109,69],[78,91],[84,89],[104,97],[111,100],[143,61],[149,50],[156,44],[162,42],[185,47],[188,52],[191,38],[191,33],[202,31],[216,56],[211,58],[220,76],[214,92],[212,110],[207,124],[197,135],[181,139],[161,137],[151,130],[131,142],[104,138],[79,138],[68,122]])wild(x,z);
  for(let z=-53;z<223;z+=4.73)for(let x=-46;x<311;x+=4.68) {
    const a=x+r(-2,2),b=z+r(-2,2),edge=a<14||a>244||b<10||b>165;
    if(!edge&&(field.woods(a,b)<r(.32,.79)||field.trail(a,b)>.05||cleared(a,b,4)||corn(a,b)))continue;
    if(a<246&&field.height(a,b)<waterY-.22||occupied(a,b,2.5))continue;
    wild(a,b);
  }

  const last=point(-100,-100,-100),sector=new CrownView(),lamp=new LampView(),visible=[];
  let limit=0;
  function update(view) {
    // Darkness swallows fine detail long before the mist does: once the sky
    // is dim, draw the ranges in, 25 cm at a time.
    // Silhouettes keep their full distance.
    const low=view.quality==='low',dusk=Math.round(Math.max(0,view.night*2-1)*28)/28,d=(low?29:38)-7*dusk;
    if(!limit)mat.flora.clear(space.hides);
    if(view.sunFrustum) {
      for(const {sun} of stands)for(const mesh of sun)mesh.count=0;
      // The backdrop beyond the fence must not black out the sunset. Only
      // bark near enough to be looked at has to shade itself exactly.
      for(const t of trees)if(t.physical&&view.sunFrustum.intersectsSphere(t.sphere)) {
        put(t.s.sun[(t.x-view.eye.x)**2+(t.z-view.eye.z)**2<676?0:1],t.m);put(t.s.sun[2],t.m);
      }
      for(const {sun} of stands)for(const mesh of sun)upload(mesh);
      mat.flora.sun(view.sunFrustum,view.eye);
    }
    const moved=lamp.update(view)|d!==limit|last.distanceToSquared(view.eye)>=.49;
    if(!sector.update(view,moved))return;
    limit=d;last.copy(view.eye);
    apples(last,sector,low);
    for(const s of stands)s.nearest=0;
    for(const {near,mid,leaves,far,beam} of stands)near.count=mid.count=leaves.count=far[0].count=beam[0].count=beam[1].count=beam[2].count=0;
    foliage.begin(low,d);
    const reach=foliage.uniforms.reach.value;
    visible.length=0;
    for(const t of trees) {
      t.dist=(t.x-last.x)**2+(t.y-last.y)**2+(t.z-last.z)**2;
      if(t.dist<=t.reach2)visible.push(t);
    }
    // Near crowns first, within a stand and between them: every leaf in front
    // spares the graphics card the ones behind it.
    visible.sort((a,b)=>a.dist-b.dist);
    for(const t of visible) {
      const {dist}=t;
      const {near,mid,leaves,far,beam,form}=t.s,{center,radius}=t.sphere;
      const cx=center.x-last.x,cy=center.y-last.y,cz=center.z-last.z;
      if(dist<(15+radius*.6)**2&&lamp.includes(cx,cy,cz,radius)){put(beam[dist<100?0:1],t.m);put(beam[2],t.m);}
      if(!sector.includes(cx,cy,cz,radius+1))continue;
      if(!t.s.nearest){t.s.nearest=1+Math.sqrt(dist)*.005;leaves.renderOrder=far[1].renderOrder=t.s.nearest;}
      if(dist<(limit+1.5)**2){put(leaves,t.m);put(dist<(low?11:16)**2?near:mid,t.m);}
      else put(far[0],t.m);
      if(cx*cx+cy*cy+cz*cz<(reach+radius)**2)foliage.paint(form.boughs,t.m,last,sector);
    }
    mat.flora.update(last,sector,lamp);
    foliage.finish();
    for(const {near,mid,leaves,far,beam} of stands){upload(near);upload(mid);upload(leaves);share(far);for(const mesh of beam)upload(mesh);}
  }
  return {trees:update,woodland:()=>bottomland(group,space,field,mat,east,grow)};
}

// Wood and leaves of a stand read the same list of places.
function share([wood,leaves]) {
  if(leaves.instanceMatrix!==wood.instanceMatrix)leaves.instanceMatrix=wood.instanceMatrix;
  leaves.count=wood.count;upload(wood);leaves.visible=wood.visible;
}
