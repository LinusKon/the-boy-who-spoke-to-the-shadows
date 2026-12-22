import * as T from 'three';
import {point,radial,random,tau,Batch,Sector} from './mesh.js';
import {cleared,corn,waterY} from './terrain.js';
import {cypress,driftwood} from './cypress.js';
import {bole} from './bole.js';
import {fruitwood} from './sprig.js';
import {sunLayer,torchLayer} from '../sunlight.js';

// Make the limb and its leaves together. Attachment points are shared with the lichen,
// so the moss follows even the crooked silhouette of the old oaks.
function grow(wood,green,r,p,h,radius,kind,far,buds) {
  if(kind==='wet')return cypress(wood,green,p,radius,h);
  const oak=kind==='oak',fruit=kind==='fruit',wild=kind==='wild';
  const tint=0xfff1df;
  const crown=oak?11:h*r(.29,.41),lean=r(0,tau);
  const base=radial(p,0,0,-.32);
  const trunk=[base,radial(p,0,0,.18),radial(p,lean,.07,h*.12),radial(p,lean,h*.021,h*.33),radial(p,lean+.33,h*.036,h*.59),radial(p,lean+.82,h*.044,h*.81),radial(p,lean+.6,h*.064,h)];
  const sizes=[oak?1.71:1.29,oak?1.42:1.16,1.06,.88,.69,.38,.022].map(k=>k*radius);
  if(wild) {
    trunk[2]=radial(trunk[2],lean+1.8,.09);
    trunk[3]=radial(trunk[3],lean+1.8,.21);
    // Keep a solid bole all the way to the horizon. Its small atlas patch
    // comes from the centre of the trunk in cell 10, below the first fork.
    far.twig([base,trunk[5]],[radius*1.32,radius*.24],4,tint);
    for(let i=0;i<far.uv.length;i+=2) {
      far.uv[i]=.625+(far.uv[i]-.5)*.005;
      far.uv[i+1]=.263+far.uv[i+1]*.005;
      far.wind.push(0);
    }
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
  const color=fruit?0xf1e89d:r()<.5?0xc1dbbc:0xe2dba5;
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
    if(wild)wood.twig(limb,thickness,5,tint,.07);
    else curvedLimb(wood,limb,thickness,oak?11:6,tint);
    for(let m=0;m<(oak?4:2);m++) {
      const root=m%2===0?knuckle:elbow;
      const angle=a+(m%2===0?1:-1)*r(.61,1.37);
      const bough=radial(root,angle,reach*r(.29,.59),r(.04,.4)*reach);
      wood.twig([root,bough],[k*.17,.011],oak?4:3,tint);
      const leafScale=crown*r(.42,.76);
      if(oak) {
        const end=radial(bough,angle+.52,reach*.24,reach*.17);
        wood.twig([bough,end],[k*.074,.005],3,tint);
        if(r()<.82) {
          const drape=Math.min(r(.86,4.5),bough.y-p.y-2.18);
          for(let l=0;l<3;l++) {
            const hook=bough.clone().lerp(root,l*.3);
            green.spray(l===1?2:3,hook.x,hook.y,hook.z,r(.52,1.52),-drape*r(.63,1.06),angle+r(-.62,.62),0xe0d6b8,r(.76,1.22),drape*.039,r(-.23,.23));
          }
        }
      }
      const width=leafScale*(wild?1.7:1.36),low=fruit&&(j<3||bough.y<p.y+3.38);
      if(low)buds.push([bough,angle,Math.max(-.32,Math.min(.61,2.31+p.y-bough.y))]);
      for(let l=0;l<(oak?3:2);l++) {
        const spread=leafScale*r(.68,1.28),gain=r(.84,1.4),curl=leafScale*r(.08,.68);
        if(low)continue;
        const t=angle+l*1.95,q=l?bough.clone().lerp(root,.41):bough;
        green.spray((j+m+l)%2,q.x,q.y-.06,q.z,width,spread,t,color,gain,.105,curl);
      }
      if(wild&&j%3===0&&m===0) {
        const veil=Math.min(2.8,reach*.63);
        green.spray(2,root.x,root.y,root.z,veil*.35,-veil,a,0xe4d8c1,.94,.084,.12);
        green.spray(3,root.x,root.y,root.z,veil*.5,-veil*.7,a+1.72,0xd4d0af,.87,.051,-.13);
      }
    }
    // Dense inner foliage behind the detailed outer sprays.
    const d=crown*1.25;
    const high=d*r(.65,1.13),light=r(.87,1.41);
    if(fruit && tip.y<p.y+2.14) buds.push([tip,a,.31]);
    else if(fruit) tuft(green,tip,a,Math.min(1.81,d*.61),color,light);
    else green.spray(j%2+8,tip.x,tip.y-d*.27,tip.z,d,high,a+1.57,color,light,.085);
    if(far&&j!==2&&j!==4) {
      const q=tip.clone().lerp(start,.32);
      far.spray(j%2+8,q.x,tip.y-d*.31,q.z,d*1.57,high*1.24,a+1.57,color,light*.93,.085);
    }
  }
  if(fruit)tuft(green,trunk[5],lean,1.58,color,1.23);
}

// Outward-growing elbows make a shallow domed mass. From underneath
// one sees overlapping leaves instead of the thin edges of upright cards.
function tuft(green,p,bearing,span,color,light) {
  for(let i=0;i<5;i++) {
    const a=bearing+i*2.41,length=span*(.86+.15*Math.cos(a*1.77));
    green.spray(i%2,p.x,p.y-.045,p.z,length,length*(.49+i*.105),a,color,light,.076,length*(1.-.216*i));
  }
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

function swingArm(wood,green) {
  const r=random(619);
  const p=[point(146.4,8.86,137.4),point(143,9.66,133.4),point(140.5,9.75,132),point(137.5,9.51,132.36),point(135,9.02,133),point(133,9.22,132.5),point(129,11.1,134)];
  curvedLimb(wood,p,[.86,.68,.58,.44,.34,.29,.05],20,0xdfd0bb);
  for(let i=1;i<p.length;i++) {
    const a=p[i],b=radial(a,r(0,tau),r(1.8,3.3),r(1,3));
    wood.twig([a,b],[.23,.033],7,0xc3b6aa,.09);
    for(let j=0;j<5;j++)green.spray(0,b.x,b.y,b.z,4,3.2,r(0,tau),0xb6cd98,1,.08,r(-1,1));
    if(i!==4)green.spray(2,a.x,a.y,a.z,1.2,-r(1.4,4.2),r(-.45,.45),0xd6caba,1,.13);
  }
}

export function grove(group,space,field,mat) {
  const r=random(17629), locations=[], chunks=new Map(),buds=[];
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
    grow(wood,green,r,point(x,p.y,z),h,rad,kind,null,buds);
    if(kind==='oak')swingArm(wood,green);
  }
  specimen(146.4,137.4,'oak',1.12,20);
  for(const [x,z,radius,h] of [[55.5,83.31,.41,16.7],[60.3,88.09,.44,15.7],[61.8,92.22,.32,21.5],[57,96.5],[50.7,96.6],[43.4,88],[44,81],[46,76.6],[53.3,77.2],[57,62.5],[50,60],[62,64.8],[67,88.25],[64.3,95],[36,96],[58,55],[53,59],[66,51],[72,38],[85,33],[97,29],[146,25],[54,99],[63,105],[56,119],[43,110],[38,104]]) {
    specimen(x,z,'wet',radius??r(.26,.57),h??r(13.4,23.6));
  }
  const strand=new Batch(),wrack=new Batch();
  driftwood(strand,wrack);
  strand.add(group,mat.willow);
  wrack.add(group,mat.leaves);
  for(let z=108;z<=130;z+=7)for(const x of [79,84,95,101,108])specimen(x+r(-.72,.72),z+r(-.68,.68),'fruit',r(.15,.27),r(4.2,6.9));
  for(const [id,[wood,green]] of chunks){wood.add(group,id>=100?mat.willow:mat.bark);green.add(group,mat.leaves)}
  fruitwood(group,buds,mat.weather);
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
    forest.push(a);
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
    const bark=new Batch(),leaves=new Batch(),far=new Batch();
    const h=r(11.5,16.5);
    grow(bark,leaves,r,point(0,0,0),h,.377,'wild',far);
    far.spray(8+k%2,0,-.21,0,h*.49,h*.23,.71,0x99987b,.62,.04);
    const count=forest.filter(p=>p.variant===k).length;
    const matrices=()=>new T.InstancedBufferAttribute(new Float32Array(16*count),16).setUsage(T.DynamicDrawUsage);
    const wood=bark.geometry(),green=leaves.geometry();
    const pair=(transforms,layer)=>{
      const trunk=mesh(wood,mat.bark,transforms,true),crown=mesh(green,mat.leaves,transforms,true);
      trunk.layers.set(layer);crown.layers.set(layer);
      trunk.castShadow=crown.castShadow=layer!==0;
      return {trunk,crown};
    };
    // Keep the full silhouettes of the physical grove in the sun pass,
    // independent of either eye's LOD. The non-playable horizon backdrop
    // must not black out the sunset through the gap across the bayou.
    const near=matrices();
    bands.push({near:pair(near,0),torch:pair(near,torchLayer),shade:pair(matrices(),sunLayer),
      far:mesh(far.geometry(),mat.leaves,matrices(),false),bounds:wood.boundingSphere.clone().union(green.boundingSphere)});
  }
  const casters=forest.filter(tree=>tree.physical);
  for(const tree of casters)tree.sphere=bands[tree.variant].bounds.clone().applyMatrix4(tree.matrix);
  const last=point(-100,-100,-100),sector=new Sector();
  let limit=0;
  function upload(obj){
    if(!obj.count)return;
    obj.instanceMatrix.clearUpdateRanges();
    obj.instanceMatrix.addUpdateRange(0,16*obj.count);
    obj.instanceMatrix.needsUpdate=true;
  }
  return view=>{
    const d=view.quality==='low'?31:48;
    if(view.sunFrustum){
      for(const {shade} of bands)shade.trunk.count=0;
      for(const tree of casters)if(view.sunFrustum.intersectsSphere(tree.sphere)){
        const trunk=bands[tree.variant].shade.trunk;
        trunk.setMatrixAt(trunk.count++,tree.matrix);
      }
      for(const {shade} of bands){
        shade.crown.count=shade.trunk.count;upload(shade.trunk);
      }
    }
    if(!sector.update(view)&&d===limit&&last.distanceToSquared(view.eye)<4)return;
    limit=d;last.copy(view.eye);
    for(const {near,far} of bands)near.trunk.count=far.count=0;
    for(const tree of forest) {
      const dx=tree.x-last.x,dz=tree.z-last.z,dist=dx*dx+dz*dz;
      if(dist>168**2)continue;
      const {near,far}=bands[tree.variant];
      // Do not toggle the silhouette on slow reversals or headset sway.
      tree.close=dist<(limit+(tree.close?3:0))**2;
      // Near matrices are shared with the hand light. Only reject the
      // unshadowed horizon, allowing crown overhang and centre hysteresis.
      if(!tree.close&&!sector.includes(dx,dz,18))continue;
      const obj=tree.close?near.trunk:far;
      obj.setMatrixAt(obj.count++,tree.matrix);
    }
    for(const {near,torch,far} of bands){
      torch.trunk.count=torch.crown.count=near.crown.count=near.trunk.count;
      upload(near.trunk);upload(far);
    }
  };
}
