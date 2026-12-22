import * as T from 'three';
import {point,radial,random,tau,Batch} from './mesh.js';
import {cleared,corn,waterY} from './terrain.js';
import {cypress,driftwood} from './cypress.js';
import {bole} from './bole.js';
import {fruitwood} from './sprig.js';
import {canopy,Crown,upload} from './canopy.js';
import {sunLayer,torchLayer} from '../sunlight.js';

// Make the limb and its leaves together. Attachment points are shared with the lichen,
// so the moss follows even the crooked silhouette of the old oaks.
function grow(wood,green,r,p,h,radius,kind,foliage,far,buds) {
  if(kind==='wet')return cypress(wood,green,p,radius,h,foliage);
  const oak=kind==='oak',fruit=kind==='fruit',wild=kind==='wild';
  const tint=0xfff1df;
  const crown=oak?11:h*r(.29,.41),lean=r(0,tau);
  const base=radial(p,0,0,-.32);
  const trunk=[base,radial(p,0,0,.18),radial(p,lean,.07,h*.12),radial(p,lean,h*.021,h*.33),radial(p,lean+.33,h*.036,h*.59),radial(p,lean+.82,h*.044,h*.81),radial(p,lean+.6,h*.064,h)];
  const sizes=[oak?1.71:1.29,oak?1.42:1.16,1.06,.88,.69,.38,.022].map(k=>k*radius);
  if(wild) {
    trunk[2]=radial(trunk[2],lean+1.8,.09);
    trunk[3]=radial(trunk[3],lean+1.8,.21);
    far.twig([base,trunk[3],trunk[6]],[radius*1.26,radius*.88,.015],4,0x4d473d);
  }
  // The oak's fourteen feet share the placement stream. New secondary
  // growth must not move the orchard, physical grove or their shadows.
  const root=oak?r:random(Math.floor(lean*13719)),feet=oak?14:fruit?4:5;
  const roots=[];
  for(let j=0;j<feet;j++) {
    const a=(j+root(-.22,.22))*tau/feet,reach=radius*root(1.9,4.25);
    const curl=root(-1,1),shoulder=radius*root(2.13,3.9);
    roots.push([a,reach,shoulder,curl*.26*tau/feet,1.73+.54*curl]);
  }
  bole(wood,green,p,trunk,sizes,roots,tint,oak?8:4);
  const count=oak?17:fruit?8:7;
  const season=fruit?1:r(.89,1.15);
  for(let j=0;j<count;j++) {
    const f=j/count,b=oak?.5+.44*f:f*.51+(fruit?.25:.34);
    const k0=b<.33?2:b<.59?3:b<.81?4:5;
    const baseY=trunk[k0].y;
    const start=trunk[k0].clone().lerp(trunk[k0+1],(p.y+b*h-baseY)/(trunk[k0+1].y-baseY));
    const a=lean+j*2.4+r(-.38,.38), reach=crown*r(.64,1.2)*(1-.41*f*f);
    const bend=r(-.52,.52);
    const knuckle=radial(start,a+.21,reach*.36,r(.01,.33)*reach);
    const elbow=radial(start,a+bend*.6,reach*.71,reach*r(.17,.37));
    const tip=radial(start,a+bend,reach,reach*r(.38,.76));
    const k=radius*(1-f*.66);
    const limb=[start,radial(start,a,reach*.12,.13*reach),knuckle,elbow,tip];
    const thickness=[k*.74,k*.44,k*.35,k*.16,.009];
    curvedLimb(wood,limb,thickness,oak?11:fruit?6:5,tint);
    if(far)far.twig([start,knuckle,tip],[k*.67,k*.37,.008],3,0x453f36);
    for(let m=0;m<(oak?4:2);m++) {
      const root=m%2===0?knuckle:elbow;
      const angle=a+(m%2===0?1:-1)*r(.61,1.37);
      const bough=radial(root,angle,reach*r(.29,.59),r(.04,.4)*reach);
      const crook=root.clone().lerp(bough,.44);
      crook.y+=(j%3-1)*.054*reach;crook.z+=.027*reach;
      wood.twig([root,crook,bough],[k*.24,k*.16,Math.min(.035,k*.06)],oak?6:4,tint,.1);
      const leafScale=crown*r(.42,.76);
      if(oak) {
        const end=radial(bough,angle+.52,reach*.24,reach*.17);
        wood.twig([bough,end],[k*.074,.005],3,tint);
        if(r()<.82) {
          const drape=Math.min(r(.86,4.5),bough.y-p.y-2.18);
          for(let l=0;l<3;l++) {
            const hook=bough.clone().lerp(crook,l*.47);
            const width=r(.52,1.52),height=drape*r(.63,1.06),yaw=angle+r(-.62,.62);
            foliage.add(hook,yaw,width*r(.76,1.22),height,2,r(-.043,.043));
          }
        }
      }
      const low=fruit&&(j<3||bough.y<p.y+3.38);
      if(low)buds.push([bough,angle,Math.max(-.32,Math.min(.61,2.31+p.y-bough.y))]);
      for(let l=0;l<(oak?3:2);l++) {
        const spread=r(.78,1.23),lift=r(.79,1.36),curl=r(-.46,.35);
        if((low||wild)&&l)continue;
        const width=Math.min(oak?3.46:wild?2.58:1.23,leafScale*(low?.53:.78)*spread)*season;
        const q=l===0?bough:l===1?crook:radial(bough,angle+.52,reach*.24,reach*.17);
        foliage.add(q,angle+l*2.19,width,width*lift,0,curl);
      }
      if(wild&&j%3===0&&m===0) {
        const veil=Math.min(2.8,reach*.63);
        foliage.add(root,a,veil*.51,veil,2);
      }
    }
    const width=Math.min(oak?3.65:wild?2.93:1.39,crown*.61);
    const height=width*r(.75,1.19),turn=r(-.45,.04);
    if(fruit&&tip.y<p.y+2.14)buds.push([tip,a,.31]);
    foliage.add(tip,a,width,height,0,turn);
    if(!fruit)foliage.add(elbow,a+1.39,width*.89,height,0,.19);
  }
  foliage.add(trunk[6],lean,Math.min(2.9,crown*.58),Math.min(2.65,crown*.5));
}

// Interpolate through the forks rather than cutting across the elbows.
// Branch tips, attached epiphytes and the knots of the swing stay fixed.
function curvedLimb(wood,path,thickness,sides,tint) {
  const count=(path.length-1)*3;
  const points=new T.CatmullRomCurve3(path).getPoints(count);
  const widths=points.map((_,i)=>{
    const j=Math.floor(i/3);
    return i===count?thickness[j]:T.MathUtils.lerp(thickness[j],thickness[j+1],(i%3)/3);
  });
  wood.twig(points,widths,sides,tint,.11,1.42);
}

function swingArm(wood,foliage) {
  const r=random(619);
  const p=[point(146.4,8.86,137.4),point(143,9.66,133.4),point(140.5,9.75,132),point(137.5,9.51,132.36),point(135,9.02,133),point(133,9.22,132.5),point(129,11.1,134)];
  curvedLimb(wood,p,[.86,.68,.58,.44,.34,.29,.05],20,0xdfd0bb);
  for(let i=1;i<p.length;i++) {
    const a=p[i],b=radial(a,r(0,tau),r(1.8,3.3),r(1,3));
    const bend=a.clone().lerp(b,.52);bend.z-=.31;bend.y+=.28;
    curvedLimb(wood,[a,bend,b],[.26,.15,.065],9,0xc3b6aa);
    for(let j=0;j<3;j++) {
      const turn=r(0,tau),at=j===2?bend:b,q=radial(at,turn,r(1,2.13),r(.31,1.76));
      curvedLimb(wood,[at,radial(at.clone().lerp(q,.41),turn+.3,.1,.13),q],[.059,.042,.017],6,0xcfbda4);
      foliage.add(q,turn,r(1.62,2.21),r(1.52,2.21),0,r(-.57,.178));
    }
    if(i!==4)foliage.add(a,1.2,1.4,r(1.7,3.9),2);
  }
}

// Inflate the four planes for the distance and rotation until the next
// upload. Mirroring the branch, not the eye, reuses the same planes on
// the far side of the water. XR retains even the peripheral view either
// side of the headset, irrespective of the device's asymmetric frusta.
class CrownView {
  f=point(); u=point(); r=point();
  update(v,travel) {
    if(!travel&&this.xr===v.xr&&this.aspect===v.aspect&&Math.abs(this.fov-v.fov)<3&&
        this.f.distanceToSquared(v.forward)+this.u.distanceToSquared(v.up)<.005)return false;
    this.f.copy(v.forward);this.u.copy(v.up);this.r.crossVectors(this.f,this.u);
    this.xr=v.xr;this.aspect=v.aspect;this.fov=v.fov;
    const vAngle=Math.max(v.fov,65)*Math.PI/360;
    const hAngle=Math.min(Math.PI*.5,Math.atan(v.aspect*Math.tan(vAngle))+.144);
    this.hsin=Math.sin(hAngle);this.hcos=Math.cos(hAngle);
    this.vsin=Math.sin(vAngle+.144);this.vcos=Math.cos(vAngle+.144);
    const {x,y,z}=v.eye;
    this.reflect=y>waterY-.8&&(x<93&&z<140||z<59&&x<185);
    this.height=2*(waterY-y);
    return true;
  }
  intersects(x,y,z,radius) {
    const {r,u,f}=this,depth=f.x*x+f.y*y+f.z*z;
    if(this.xr)return depth>=-radius||(depth+radius)**2<.22*(x*x+y*y+z*z);
    if(depth < -radius)return false;
    return this.hcos*Math.abs(r.x*x+r.y*y+r.z*z)<=depth*this.hsin+radius &&
      this.vcos*Math.abs(u.x*x+u.y*y+u.z*z)<=depth*this.vsin+radius;
  }
  includes(x,y,z,radius) {
    return this.intersects(x,y,z,radius)||this.reflect&&this.intersects(x,this.height-y,z,radius);
  }
}

export function grove(group,space,field,mat) {
  const r=random(17629), locations=[], chunks=new Map(),buds=[];
  const foliage=canopy(group,mat);
  mat.crown=new Crown();
  function occupied(x,z,d) {
    for(const p of locations) if((x-p.x)**2+(z-p.z)**2<d*d)return true;
    return false;
  }
  function add(x,z,rad,kind) {
    const y=field.height(x,z),a={x,y,z,kind,rad};
    locations.push(a);
    a.physical=x>12&&x<246&&z>8&&z<167;
    if(a.physical) {
      const w=rad*(kind==='wet'||kind==='oak'?1.36:1.04);
      space.block(x-w,y-.22,z-w,x+w,y+(kind==='fruit'?2.8:8.4),z+w);
      field.shade(x,z,rad*12,.45);
      field.shade(x,z,rad*4.4,.92);
    }
    return a;
  }
  function specimen(x,z,kind,rad,h) {
    const p=add(x,z,rad,kind);
    const id=Math.floor(x/32)+Math.floor(z/32)*10+(kind==='wet'?100:0);
    if(!chunks.has(id))chunks.set(id,[new Batch(),new Batch()]);
    const [wood,green]=chunks.get(id);
    grow(wood,green,r,point(x,p.y,z),h,rad,kind,mat.crown,null,buds);
    if(kind==='oak')swingArm(wood,mat.crown);
  }
  specimen(146.4,137.4,'oak',1.12,20);
  for(const [x,z,radius,h] of [[55.5,83.31,.41,16.7],[60.3,88.09,.44,15.7],[61.8,92.22,.32,21.5],[57,96.5],[50.7,96.6],[43.4,88],[44,81],[46,76.6],[53.3,77.2],[57,62.5],[50,60],[62,64.8],[67,88.25],[64.3,95],[36,96],[58,55],[53,59],[66,51],[72,38],[85,33],[97,29],[146,25],[54,99],[63,105],[56,119],[43,110],[38,104]]) {
    specimen(x,z,'wet',radius??r(.26,.57),h??r(13.4,23.6));
  }
  const strand=new Batch();
  driftwood(strand,mat.crown);
  strand.add(group,mat.willow);
  for(let z=108;z<=130;z+=7)for(const x of [79,84,95,101,108])specimen(x+r(-.72,.72),z+r(-.68,.68),'fruit',r(.15,.27),r(4.2,6.9));
  for(const [id,[wood,green]] of chunks){wood.add(group,id>=100?mat.willow:mat.bark);green.add(group,mat.leaves)}
  const orchard=fruitwood(group,buds,mat);
  const forest=[];
  function wild(x,z) {
    // Leave a narrow gap through the far bank along the sunset bearing. Trunks
    // outside it still cast broken shadows onto the lower porch and the yard.
    const projected=z+(80-x)*.25/.96;
    if(x>-8&&x<80&&projected>69&&projected<82)return;
    // Low regrowth opposite the landing, with breaks where the two near trunks
    // and the weather faces of the railings can catch the last streaks of light.
    const s=r(.67,1.44)*(x<22&&projected>86&&projected<97?.42:1);
    const a=add(x,z,s*.377,'wild');
    a.variant=Math.floor(r(0,4));
    a.matrix=new T.Matrix4().makeRotationY(r(0,tau)).scale(point(s,s,s)).setPosition(x,a.y,z);
    // Beyond the walkable woodland only the emergent trees break the skyline.
    const edge=Math.max(12-x,x-246,8-z,z-167);
    if(s>=.26+.89*T.MathUtils.smoothstep(edge,6,26))forest.push(a);
  }
  for(const [x,z] of [[73,69],[80,62],[80,38],[98,37.8],[101,61.1],[102,65.1],[108,41.4],[112,43.5],[109,69],[78,91],[84,89],[104,97],[111,100],[143,61],[149,50],[156,44],[162,42],[185,47],[188,52],[191,38],[191,33],[202,31],[216,56],[211,58],[220,76],[214,92],[212,110],[207,124],[197,135],[181,139],[161,137],[151,130],[131,142],[104,138],[79,138],[68,122]])wild(x,z);
  for(let z=-53;z<223;z+=4.73)for(let x=-46;x<311;x+=4.68) {
    const a=x+r(-2,2),b=z+r(-2,2),edge=a<14||a>244||b<10||b>165;
    if(!edge&&(field.woods(a,b)<r(.32,.79)||field.trail(a,b)>.05||cleared(a,b,4)||corn(a,b)))continue;
    if(field.height(a,b)<waterY-.22||occupied(a,b,2.5))continue;
    wild(a,b);
  }
  // Pool the middle and distant bands. Hysteresis on the centre keeps the CPU work
  // off stationary frames. Both bands retain the branch bearings and crown heights.
  const mesh=(geometry,material,matrices,shadow)=>{
    const obj=new T.InstancedMesh(geometry,material,0);
    obj.instanceMatrix=matrices;
    obj.frustumCulled=false;obj.receiveShadow=shadow;obj.castShadow=shadow;
    group.add(obj);return obj;
  };
  const bands=[];
  for(let k=0;k<4;k++) {
    const bark=new Batch(),tips=new Crown(),far=new Batch();
    const h=r(11.5,16.5);
    grow(bark,null,r,point(0,0,0),h,.377,'wild',tips,far);
    const count=forest.filter(p=>p.variant===k).length;
    const matrices=()=>new T.InstancedBufferAttribute(new Float32Array(16*count),16).setUsage(T.DynamicDrawUsage);
    const wood=bark.geometry(),green=foliage.silhouette(tips,far);
    const pair=layer=>{
      const transforms=matrices(),trunk=mesh(wood,mat.bark,transforms,true);
      const crown=mesh(green,foliage.material,transforms,true);
      crown.customDepthMaterial=foliage.depth;
      trunk.layers.set(layer);crown.layers.set(layer);
      return {trunk,crown};
    };
    // Keep the full silhouettes of the physical grove in the sun pass,
    // independent of either eye's LOD. The non-playable horizon backdrop
    // must not black out the sunset through the gap across the bayou.
    const near=mesh(wood,mat.bark,matrices(),false);near.receiveShadow=true;
    bands.push({tips,near,torch:pair(torchLayer),shade:pair(sunLayer),
      far:mesh(green,foliage.material,matrices(),false),bounds:wood.boundingSphere.clone().union(green.boundingSphere)});
  }
  const casters=forest.filter(tree=>tree.physical);
  for(const tree of forest)tree.sphere=bands[tree.variant].bounds.clone().applyMatrix4(tree.matrix);
  const last=point(-100,-100,-100),sector=new CrownView();
  let limit=0;
  return view=>{
    const low=view.quality==='low',d=low?35:51;
    if(view.sunFrustum){
      foliage.sun(view.sunFrustum);
      for(const {shade} of bands)shade.trunk.count=0;
      for(const tree of casters)if(view.sunFrustum.intersectsSphere(tree.sphere)){
        const trunk=bands[tree.variant].shade.trunk;
        trunk.setMatrixAt(trunk.count++,tree.matrix);
      }
      for(const {shade} of bands){
        shade.crown.count=shade.trunk.count;upload(shade.trunk);
      }
    }
    if(!sector.update(view,d!==limit||last.distanceToSquared(view.eye)>=.49))return;
    limit=d;last.copy(view.eye);
    orchard(last,sector,low);
    for(const {near,far,torch} of bands)near.count=far.count=torch.trunk.count=0;
    foliage.begin(low);
    foliage.paint(mat.crown,last,sector);
    for(const tree of forest) {
      const dx=tree.x-last.x,dz=tree.z-last.z,dist=dx*dx+dz*dz;
      if(dist>168**2)continue;
      const {near,far,torch,tips}=bands[tree.variant];
      if(dist<34**2)torch.trunk.setMatrixAt(torch.trunk.count++,tree.matrix);
      const {center,radius}=tree.sphere;
      if(!sector.includes(center.x-last.x,center.y-last.y,center.z-last.z,radius+1.92))continue;
      tree.close=dist<(limit+(tree.close?3:0))**2;
      if(tree.close)foliage.paint(tips,last,sector,tree);
      const obj=tree.close?near:far;
      obj.setMatrixAt(obj.count++,tree.matrix);
    }
    foliage.finish();
    for(const {near,torch,far} of bands){
      torch.crown.count=torch.trunk.count;
      upload(near);upload(torch.trunk);upload(far);
    }
  };
}
