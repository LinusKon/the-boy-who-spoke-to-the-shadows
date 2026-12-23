import * as T from 'three';
import {Batch,point,radial,random,tau,Sector} from './mesh.js';
import {cleared,corn,waterY} from './terrain.js';
import {understory} from './understory.js';
import {Leaves,kinds} from './canopy.js';
import {Grass,trimGrass} from './grass.js';
import {cattails,wildflowers} from './herbs.js';
import {reeds} from './reed.js';
import {sunLayer,torchLayer} from '../sunlight.js';

// The old reeds keep their planting sequence: the same stream later decides
// sight blockers in the corn. Draw all botanical variation from a private seed.
function sedges(group,field,mat,hides) {
  const cells=new Map(),r=random(611),color=new T.Color();
  return {
    tuft(x,z,w,h,a,light) {
      const id=Math.floor(x/16)+16*Math.floor(z/16);
      if(!cells.has(id))cells.set(id,new Grass());
      const grass=cells.get(id);
      const blades=r(9,15),old=r()<.26;
      for(let i=0;i<blades;i++) {
        const sprawl=r(),d=w*(.035+.21*sprawl);
        let angle=a+i*2.4+r(-.35,.35);
        const X=x+d*Math.cos(angle),Z=z+d*Math.sin(angle);
        // Old strap leaves near the breathing stem lie outwards over the
        // water, never between the concealed eye and the broken stalk.
        for(const {reed} of hides) {
          const dx=X-reed.x,dz=Z-reed.z;
          if(dx*dx+dz*dz<1.69&&dx*Math.cos(angle)+dz*Math.sin(angle)<0)angle+=Math.PI;
        }
        const dead=sprawl>.58&&r()<(old?.83:.36);
        const lean=r(.065,.23)+.39*sprawl+(dead?.28:0);
        color.setHex(dead?0xab966a:old?0x82834d:r()<.63?0x688047:0x4a653b);
        const height=h*r(.77,1.06)*(1-.22*sprawl);
        grass.add(X,field.surface(X,Z),Z,height,angle,r(.012,.025),lean,color,light*r(.85,1.21),48);
      }
    },
    add() {
      const banks=[];
      for(const cell of cells.values())banks.push(cell.mesh(group,mat.grass,true,true));
      return banks;
    }
  };
}

// One opaque instanced plant. Leaves emerge from alternating nodes, unfold,
// twist in the breeze and turn down under their own weight. Bake the curve
// and its changing tangent once instead of evaluating it per vertex per eye.
function maizePlant(fine,young) {
  const plant=new Batch(),r=random(young?8104:8101),p=point(),n=point();
  const nodes=young?9:11,spikes=young?5:9;
  const stalk=[point(0,-.06,0)],radii=[young?.024:.031];
  if(fine)for(let j=0;j<nodes;j+=2) {
    const f=j/(nodes-1),y=.23+1.5*f,width=.024-.014*f;
    stalk.push(point(0,y,0),point(0,y+.014,0));
    radii.push(width*1.24,width);
  }
  stalk.push(point(0,1.94,0));radii.push(.008);
  plant.twig(stalk,radii,fine?5:4,young?0x748c50:0x86955e,0,2.1);
  const stem=plant.pos.length;
  if(fine&&!young) {
    // A full green husk with one open flag and a tuft of spent silks.
    const ear=point(.105,1.142,.045);
    plant.twig([point(0,.83,0),point(.031,.866,.015),point(.05,.918,.024),point(.067,.985,.031),
      point(.083,1.052,.038),point(.096,1.106,.042),ear],
      [.011,.026,.0345,.0355,.0295,.018,.007],9,0x8a9a58,.03,.42);
    // Loose tips of the outer wrappers.
    for(let j=0;j<2;j++) {
      const a=.7+2.5*j,q=point(.085,1.06,.038);
      plant.twig([radial(q,a,.02),radial(q,a,.034,.07),radial(q,a,.062,.105-.03*j),radial(q,a,.079,.07-.03*j)],
        [.008,.0075,.004,.0004],3,j?0x9b9a5e:0xaaa56c);
    }
    for(let j=0;j<7;j++) {
      const a=2.4*j,d=.011+.0035*(j%4);
      plant.twig([ear,radial(ear,a,d,.024-.002*j),radial(ear,a+.5,d*2.5,-.012-.006*(j%3))],
        [.0021,.0016,.0003],3,j%3?0x8f6c48:0xb59a68);
    }
  }
  for(let i=1;i<plant.pos.length;i+=3)plant.wind.push(Math.max(0,plant.pos[i])**2*.018);
  const steps=fine?10:2,cols=fine?3:2;
  const vertices=plant.pos.length/3+nodes*(cols*steps+1)+(fine?7:3)*spikes;
  const fold=new Float32Array(3*vertices);
  for(let i=stem;i<plant.pos.length;i+=3) {
    fold[i]=-plant.pos[i];
    fold[i+2]=-plant.pos[i+2];
  }
  for(let j=0;j<nodes;j++) {
    const f=j/(nodes-1),a=j*3.03+r(-.52,.52),base=.23+f*1.5;
    const span=r(.71,.98)*(1-.41*f*f),width=r(.051,.078)*(1-.23*f*f);
    const rise=(young?.82:.68)+f*.7,curl=r(1.18,1.78)-.58*f;
    const twist=r(-1.45,1.45),arc=r(-.68,.68);
    const tint=young?(j<3?0x7f9050:0x708f52):j<2?0x9a9078:j===2?0x8d8f62:j<6?0x70834f:0x87985b;
    const start=plant.pos.length/3;
    for(let i=0;i<=steps;i++) {
      const t=i/steps,b=a+arc*t,c=Math.cos(b),s=Math.sin(b);
      const reach=span*t*(.9+.59*t-.67*t*t);
      const y=base+span*t*(rise-curl*t*(.35+.65*t));
      const w=width*(.19+t*(3.43-3.62*t)),roll=twist*t+.22*Math.sin(t*8+j);
      const b0=plant.pos.length/3;
      for(let k=0;k<cols;k++) {
        const side=i===steps?0:2*k/(cols-1)-1;
        const ripple=Math.sin(21*t+side*1.7+2*j);
        const rim=Math.abs(side)*(.32-.25*t+.16*ripple);
        const dx=w*(side*Math.cos(roll)-rim*Math.sin(roll));
        const dy=w*(side*Math.sin(roll)+rim*Math.cos(roll));
        p.set(reach*c-dx*s,y+dy,reach*s+dx*c);
        const slope=curl*t*(.7+1.95*t)-rise,across=-side*rim-Math.sin(roll);
        const run=.9+1.18*t-2.01*t*t;
        n.set(c*slope-s*across,run*Math.cos(roll),s*slope+c*across).normalize();
        const light=(.43+.53*f+.26*t)*(side?1+side*.14+.05*ripple:1.19);
        plant.vertex(p,n,((j%4)+.5+.48*side)*.25,.02+.95*t,tint,light);
        plant.wind.push(base*base*.018+t*t*.051);
        if(i===steps)break;
        if(i&&k)plant.quad(b0-cols+k-1,b0-cols+k,b0+k,b0+k-1);
      }
      if(i===steps)for(let k=b0-cols;k<b0-1;k++)plant.index.push(k,k+1,b0);
    }
    // The folded wing and both margins converge on the same coarse leaf.
    // Use its actual two edge samples so the rolled tip never jumps in XR.
    if(fine)for(let i=0;i<steps;i++)for(let side=0;side<3;side++) {
      const src=start+3*i+side,half=i<steps/2?0:steps/2;
      const lo=start+3*half,hi=lo+3*steps/2;
      for(let k=0;k<3;k++) {
        const a=T.MathUtils.lerp(plant.pos[3*lo+k],plant.pos[3*lo+6+k],.5*side);
        const b=half?plant.pos[3*hi+k]:T.MathUtils.lerp(plant.pos[3*hi+k],plant.pos[3*hi+6+k],.5*side);
        fold[3*src+k]=T.MathUtils.lerp(a,b,2*i/steps%1)-plant.pos[3*src+k];
      }
    }
  }
  // Tassels have a narrow pedicel, a fuller pollen-bearing section and a
  // drooping point. Only the coarse plants retain single triangles.
  for(let i=0;i<spikes;i++) {
    const a=i*2.4,c=Math.cos(a),s=Math.sin(a),d=r(.026,.198),y=r(1.85,1.93);
    n.set(c,.7,s).normalize();
    const segments=fine?3:1;
    for(let j=0;j<=segments;j++) {
      const t=j/segments,b=plant.pos.length/3;
      const rise=t*(2.32-1.55*d-y)+.31*d*t*(1-t);
      const width=fine?[.003,.009,.006,0][j]:.009*(1-t);
      for(let k=-1;k<=1;k+=2) {
        p.set(c*d*t-s*k*width,y+rise,s*d*t+c*k*width);
        plant.vertex(p,n,.12+k*.065,.18+.72*t,j?0xcdb98a:0xaca06d,.91+.33*t);
        plant.wind.push(p.y*p.y*.018);
        if(!width)break;
      }
      if(!width)plant.index.push(b-2,b-1,b);
      else if(j)plant.quad(b-2,b-1,b+1,b);
    }
  }
  const geometry=plant.geometry();
  geometry.setAttribute('fold',new T.BufferAttribute(fold,3));
  return geometry;
}

// Two orthographic captures of the detailed plant, used only beyond picking
// distance. Keep them in planting space, never billboarding to either eye.
function distantPlant() {
  const crop=new Batch(),p=point(),n=point();
  for(let k=0;k<2;k++) {
    const i=crop.pos.length/3;
    for(let u=0;u<=1;u++)for(let v=0;v<=1;v++) {
      const a=2*u-1;
      p.set(k?0:a,2.5*v-.1,k?-a:0);
      n.set(k?.31:a*.6,.65+.34*v,k?-a*.6:.31).normalize();
      crop.vertex(p,n,(k+.01+.98*u)*.5,.01+.98*v,0xffffff,.81+.13*v);
      crop.wind.push(.075*v);
    }
    crop.quad(i,i+2,i+3,i+1);
  }
  return crop.geometry();
}

function plantedRows(group,mat,transforms,colors) {
  const count=colors.length/3;
  const stems=new T.InstancedBufferAttribute(new Float32Array(transforms),16);
  const tints=new T.InstancedBufferAttribute(new Float32Array(colors),3);
  const sector=new Sector(),last=point(-100,0,-100);
  const bounds=new T.Box3();
  for(let i=0;i<count;i++)bounds.expandByPoint(last.fromArray(stems.array,16*i+12));
  const sphere=bounds.expandByScalar(2.8).getBoundingSphere(new T.Sphere());
  last.set(-100,0,-100);
  function band(geometry,material,shadow=false,capacity=count) {
    const mesh=new T.InstancedMesh(geometry,material,capacity);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    if(shadow) {
      mesh.layers.set(sunLayer);mesh.layers.enable(torchLayer);
      mesh.customDepthMaterial=mat.maizeDepth;
      mesh.castShadow=true;
    } else {
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(3*capacity),3).setUsage(T.DynamicDrawUsage);
      mesh.receiveShadow=true;
    }
    mesh.boundingSphere=sphere;
    mesh.visible=false;
    group.add(mesh);
    return mesh;
  }
  // Keep the shorter, still-green plants in their own draw. They have a
  // smaller tassel, tighter leaves and haven't set a full ear yet.
  const age=new Uint8Array(count);
  let youngCount=0;
  for(let i=0;i<count;i++) {
    if(stems.array[i*16+5]<.96) {age[i]=1;youngCount++;}
  }
  const near=[],mid=[],shade=[];
  for(const young of [0,1]) {
    const coarse=maizePlant(false,young),capacity=young?youngCount:count-youngCount;
    // A 24 m diameter disc can touch at most 17 slanted rows of 59 plants.
    near.push(band(maizePlant(true,young),mat.maize,false,Math.min(capacity,17*59)));
    mid.push(band(coarse,mat.maize,false,capacity));
    shade.push(band(coarse,mat.maize,true,capacity));
  }
  const far=band(distantPlant(),mat.distant),tiers=new Uint8Array(count);
  const bands=[...near,...mid,far];
  function upload(data,n) {
    data.clearUpdateRanges();
    data.addUpdateRange(0,data.itemSize*n);
    data.needsUpdate=true;
  }
  // Use the union of the two *light* frusta on a shadow refresh. A head turn
  // must never take a caster out of a cached sunset map or a hand-held beam.
  const lampDir=point(),plant=new T.Sphere(point(),2.03);
  const priorLight=point(),priorDir=point();
  let priorAngle=0;
  function shadows(view) {
    const {sunFrustum:sun,torch}=view,origin=torch.position;
    const lit=torch.intensity>0&&bounds.distanceToPoint(origin)<torch.distance;
    if(!lit&&!sun){for(const mesh of shade)mesh.visible=false;return;}
    lampDir.subVectors(torch.target.position,origin).normalize();
    if(!sun&&(shade[0].visible||shade[1].visible)&&priorDir.dot(lampDir)>.998&&priorLight.distanceToSquared(origin)<.25&&torch.angle<=priorAngle)return;
    priorDir.copy(lampDir);priorLight.copy(origin);priorAngle=torch.angle;
    const angle=torch.angle+.08,cos=Math.cos(angle),sin=Math.sin(angle);
    const range=(torch.distance+2.8)**2;
    for(const mesh of shade)mesh.count=0;
    for(let i=0;i<count;i++) {
      const p=plant.center.fromArray(stems.array,16*i+12);
      p.y+=1.18;
      if(!sun?.intersectsSphere(plant)) {
        if(!lit)continue;
        p.sub(origin);
        const d2=p.lengthSq(),axial=lampDir.dot(p);
        if(d2>range||axial< -2.8||Math.sqrt(Math.max(0,d2-axial*axial))*cos>axial*sin+2.8)continue;
      }
      const mesh=shade[age[i]];
      mesh.instanceMatrix.copyAt(mesh.count++,stems,i);
    }
    for(const mesh of shade) {
      mesh.visible=mesh.count>0;
      if(mesh.visible)upload(mesh.instanceMatrix,mesh.count);
    }
  }
  return view=>{
    shadows(view);
    if(!sector.update(view)&&last.distanceToSquared(view.eye)<1)return;
    last.copy(view.eye);
    for(const mesh of bands)mesh.count=0;
    for(let i=0;i<count;i++) {
      const dx=stems.array[i*16+12]-last.x,dz=stems.array[i*16+14]-last.z;
      if(!sector.includes(dx,dz,3.2))continue;
      const d2=dx*dx+dz*dz;
      const tier=d2<12*12?0:d2<(tiers[i]===1?29:26)**2?1:2;
      tiers[i]=tier;
      const mesh=tier===2?far:tier===0?near[age[i]]:mid[age[i]];
      mesh.instanceMatrix.copyAt(mesh.count,stems,i);
      mesh.instanceColor.copyAt(mesh.count++,tints,i);
    }
    for(const mesh of bands) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      upload(mesh.instanceMatrix,mesh.count);
      upload(mesh.instanceColor,mesh.count);
    }
  };
}

export function cover(group,space,field,mat) {
  const r=random(12993),shore=cattails(group,mat,field);
  const hides=[
    {id:'jetty.reed',name:'Under the dock',x:49.26,z:86.73,yaw:-1.25,side:1,entry:[50.98,86.47],exit:[47.41,86.8]},
    {id:'pond.reed',name:'Reed bed',x:57.32,z:109.45,yaw:-1.38,side:-1,entry:[58.37,109.52],exit:[56.06,110.11]}
  ];
  const anchor=([x,z])=>({x,y:field.height(x,z),z});
  const sedge=sedges(group,field,mat,hides);
  for(const h of hides) {
    const eye=h.eye=point(h.x,waterY+.095,h.z);
    h.forward=point(-Math.sin(h.yaw),0,-Math.cos(h.yaw));
    h.right=point(Math.cos(h.yaw),0,-Math.sin(h.yaw));
    h.reed=eye.clone().addScaledVector(h.forward,.428).addScaledVector(h.right,h.side*.362);
    h.reed.y=waterY+.107;
    space.hides.push({id:h.id,name:h.name,kind:'reed',entry:anchor(h.entry),exit:anchor(h.exit),eye,yaw:h.yaw,reed:h.reed,waterY});
  }
  for(const h of hides) {
    const {eye,forward,right}=h;
    for(let i=0;i<32;i++) {
      // Keep the moving blades behind the broken stalk, even at full lean.
      const a=r(h.side===1?1.09:.68,tau-(h.side===-1?1.09:.68));
      const radius=.72+.41*Math.max(0,Math.sin(a)*h.side);
      const p=eye.clone().addScaledVector(forward,radius*Math.cos(a)).addScaledVector(right,radius*Math.sin(a));
      const y=field.height(p.x,p.z);
      const dock=h.id==='jetty.reed';
      const w=(dock?.41:.9)*r(.74,1.14),height=r(1.2,2.12);
      // The fan can touch the beams, never pierce the planks above it.
      const top=dock?Math.min(height,(.079-y)*.89):height;
      const angle=r(0,tau),light=r(.52,1.12);
      if(i%4===0)shore.spike(p.x,p.z,w,top,angle,light);
      sedge.tuft(p.x,p.z,w,top,angle,light);
    }
  }
  const updateReeds=reeds(group,mat,hides);
  for(let j=0;j<1883;j++) {
    const x=r(8,166),z=x>68?r(10,35):r(12,121), y=field.height(x,z);
    if(y<waterY-.47||y>waterY+.45||z>77&&z<95&&x>43&&x<65)continue;
    for(let i=0;i<5;i++) {
      const a=x+r(-.58,.58),b=z+r(-.58,.58);
      const w=r(.7,1.5),h=r(1.1,2.48),angle=r(0,tau),light=r(.73,1.24);
      if(i%3)sedge.tuft(a,b,w,h,angle,light);
      else shore.spike(a,b,w,h,angle,light);
    }
  }
  for(const [x,z] of [[44,85],[49,78],[55,82.96],[58,87.9],[60,92.6],[54.9,95.7],[55.3,90.4],[60.7,85.8],[54.1,106.1],[58,110.56]]) {
    for(let j=0;j<26;j++) {
      const a=x+r(-1.1,1.1),b=z+r(-.51,.51);
      const w=r(.51,1.22),h=r(.85,1.68),angle=r(0,tau),light=r(.66,1.12);
      if(j%7)sedge.tuft(a,b,w,h,angle,light);
      else shore.spike(a,b,w,h,angle,light);
    }
  }
  const banks=sedge.add();
  shore.add(banks);
  // The drowned track through the slough is passable. Tall reeds gather
  // on the shoulders of the two lobes, away from the crossing itself.
  const marsh=sedges(group,field,mat,[]),heads=cattails(group,mat,field),rush=random(6255);
  for(let i=0;i<380;i++) {
    const x=rush(279,310),z=rush(72,115),y=field.height(x,z);
    if(y<waterY-.26||y>waterY+.21||Math.abs(z-94-.23*(x-293))<3.7||Math.sin(x*.7+z*.27)<-.11)continue;
    for(let j=0;j<10;j++){
      const a=x+rush(-.78,.78),b=z+rush(-.86,.86),h=rush(.63,1.6),angle=rush(0,tau);
      marsh.tuft(a,b,rush(.42,.82),h,angle,rush(.53,1.07));
      if(j%4===0)heads.spike(a,b,.75,h,angle,.92);
    }
  }
  banks.push(...marsh.add());heads.add(banks);
  // Picking alleys are empty all the way down. A few intact stretches of each row block
  // sight, but not movement; running across the row still rustles at the feet.
  const matrix=new T.Matrix4(),tint=new T.Color();
  const transforms=[],colors=[];
  for(let row=135;row<222;row+=1.64)for(let z=76+r();z<121;z+=r(.42,.73)) {
    const x=row-(z-75)*.216+r(-.13,.13);
    if(!corn(x,z))continue;
    const y=field.height(x,z),h=r(1.87,2.67),a=r(0,tau);
    // Preserve the planting stream, including all six former wing samples:
    // the next draw decides the very same non-solid sight blocker as before.
    const ripe=.22+.16*Math.sin(.62*x+.47*z)+.11*Math.sin(2.13*z);
    tint.setHex(r()<ripe?0xf2e5c9:0xf9fbe4).multiplyScalar(r(.84,1.37));
    const leanX=r(-.1,.1),width=r(.85,1.38),leanZ=r(-.1,.1),depth=r(.85,1.38),offset=r(-.1,.1);
    const c=Math.cos(a),s=Math.sin(a);
    matrix.set(c*width,leanX,-s*depth,x, 0,h/2.25,0,field.surface(x,z)+offset*.21, s*width,leanZ,c*depth,z, 0,0,0,1);
    matrix.toArray(transforms,transforms.length);
    tint.toArray(colors,colors.length);
    field.shade(x,z,.61,.54);
    if(r()<.26)space.block(x-.18,y,z-.21,x+.18,y+h*.77,z+.21,{solid:false});
  }
  for(const [id,row,z] of [['west',8,90],['east',28,108]]) {
    const x=135+row*1.64-(z-75)*.216+.8, y=field.height(x,z);
    space.hides.push({id:`corn.${id}`,name:'Corn row',kind:'hay',entry:anchor([x+.19,z-.92]),
      eye:{x,y:y+.69,z},yaw:-.212,exit:anchor([x-.23,z+1.12])});
  }
  const rows=plantedRows(group,mat,transforms,colors);
  return view=>{
    rows(view);
    for(const mesh of banks) {
      const {center,radius}=mesh.boundingSphere??mesh.geometry.boundingSphere;
      const x=center.x-view.eye.x,z=center.z-view.eye.z;
      mesh.visible=x*x+z*z<(radius+48*mat.grass.range)**2;
    }
    return updateReeds(view);
  };
}

// Refuges join the world after the landscape is built. Mark only the cells
// overlapping each ground-level shelter, including both of its worn entrances.
function shelterPaths(space,tiles,paths) {
  for(const body of space.decks)paths.push({body});
  // The stable gates swing out across soil, not a planked porch.
  for(const d of space.doors)if(d.id.includes('@'))for(const body of d.leaves)paths.push({body});
  for(const {kind,eye,entry,exit} of space.hides) {
    if(kind!=='crawl'&&kind!=='screen'||entry.y>space.ground(entry.x,entry.z)+.6)continue;
    const body=space.obstacle(eye.x,eye.y-.03,eye.z,.02,.06);
    paths.push({body,entry,exit});
  }
  // A brittle shell or bottle shard is a clue, not a blind die roll.
  // Press down the grass at ground-level noise sites, not on other storeys.
  for(const {underfoot,x,y,z,line} of space.rattles) {
    if(!underfoot||Math.abs(y-space.ground(x,z))>.12)continue;
    const a=.16+(line?Math.abs(line.x)*line.half:0),b=.16+(line?Math.abs(line.z)*line.half:0);
    paths.push({body:{x0:x-a,x1:x+a,z0:z-b,z1:z+b},tread:true});
  }
  for(const path of paths) {
    const {body}=path;
    for(const tile of tiles) {
      const {x,z,side}=tile;
      if(x>body.x1+2||x+side<body.x0-2||z>body.z1+2||z+side<body.z0-2)continue;
      (tile.paths??=[]).push(path);
    }
  }
}
function worn(paths,x,z) {
  let d2=1;
  for(const {body,entry,exit,tread} of paths) {
    const dx=Math.max(0,body.x0-x,x-body.x1),dz=Math.max(0,body.z0-z,z-body.z1);
    d2=Math.min(d2,(dx*dx+dz*dz)*(tread?6.2:1));
    if(entry)d2=Math.min(d2,(x-entry.x)**2+(z-entry.z)**2-.15);
    if(exit)d2=Math.min(d2,(x-exit.x)**2+(z-exit.z)**2-.15);
  }
  return T.MathUtils.smoothstep(d2,.022,.95);
}

export function meadow(group,space,field,mat) {
  const r=random(8210),stones=new Batch();
  understory(group,field,mat);
  for(let i=0;i<1590;i++) {
    const x=r(14,244),z=r(10,165),y=field.height(x,z);
    if(y<waterY||cleared(x,z,2)||corn(x,z)||field.trail(x,z)>.16||field.woods(x,z)<r(.07,.68)) continue;
    const h=r(.57,1.77);
    const wet=Math.sin(x*.071+2.1*Math.sin(z*.052))*Math.cos(z*.083-x*.021);
    for(let j=0;j<5;j++) {
      const height=h*r(.66,1.25),a=r(0,tau),size=r(.54,.94),lean=r(-.59,.59);
      const dx=(j-2)*.21*h,X=x+dx*Math.cos(a),Z=z+dx*Math.sin(a),at=point(X,field.surface(X,Z)-.03,Z);
      if(j===2)mat.flora.add(h>1.1?`shrub${i%3}`:wet>0?'palmetto1':'fern0',at,a,.5+.52*height,lean*.2);
      else if(j%2===0||h>1.3)mat.flora.add(wet>.2&&h>1.2&&j===0?`palmetto${i%3}`:`fern${j%3?0:1}`,at,a,size*(.7+.32*h),lean*.3);
    }
    field.shade(x,z,h,.47);
    if(h>1.26&&i%4===0)space.rattles.push({x,y,z,radius:.6,kind:'branch'});
  }
  const gravel=random(9301);
  for(let j=0;j<1780;j++) {
    const x=r(20,237),z=r(15,158),y=field.surface(x,z);
    const trail=field.trail(x,z);
    if(y<waterY-.12||cleared(x,z)||y>-.28&&trail<.15&&r()>.16)continue;
    const s=trail>.34?r(.056,.155):r(.11,.38),q=r(0,tau),a=point(x,y-.39*s,z);
    stones.twig([a,radial(a,q,.12*s,s*.37),radial(a,q,.24*s,s*.64),radial(a,q,.23*s,s*.74)],
      [s*.8,s,s*.69,.001],7,0xece2d1,.24);
    field.shade(x,z,s*1.89,.68);
    if(trail>.29)for(let i=0;i<5;i++) {
      const b=radial(a,gravel(0,tau),gravel(.11,.54)),d=gravel(.016,.052);
      b.y=field.surface(b.x,b.z)-d*.33;
      stones.twig([b,radial(b,q,.11*d,.38*d),radial(b,q,.27*d,.86*d)],[d*.7,d,.001],
        5,gravel()<.39?0xbba583:0xfff4e5,.21);
    }
  }
  stones.add(group,new T.MeshStandardMaterial({map:mat.mud,normalMap:mat.mudNormal,vertexColors:true,roughness:.76}),false);
  // What the canopy has let go: curled leaves on their edges and tips, now
  // and then a shed twig. Flat ones are part of the soil already.
  const at=point(),along=point(),face=point();
  function shed(floor,x,z,woods,r) {
    if(r()<.05+.05*woods) {
      const a=r(0,tau);
      at.set(x,field.surface(x,z)+.018,z);along.set(Math.cos(a),r(-.02,.05),Math.sin(a));face.set(r(-.3,.3),1,r(-.3,.3));
      floor.hold(at,kinds.herb).card(`twig${Math.floor(r(0,1.99))}`,at,along,face,r(.7,1.5),{cols:2,rows:2,light:r(.6,.95),
        sheet:(u,v)=>.05*Math.sin(7*v+3*u)+.12*Math.abs(u)});
      return;
    }
    for(let j=0,n=1+Math.floor(r(0,1.8+8*woods));j<n;j++) {
      const a=r(0,tau),X=x+r(-.3,.3),Z=z+r(-.3,.3),curl=r(2,9),tilt=r(-.5,.5);
      at.set(X,field.surface(X,Z)+.012+Math.abs(tilt)*.02,Z);along.set(Math.cos(a),tilt*.5,Math.sin(a));face.set(r(-.6,.6),1,r(-.6,.6));
      floor.hold(at,kinds.herb).card(`fallen${Math.floor(r(0,3.99))}`,at,along,face,r(.6,1.05),{cols:1,rows:2,light:r(.7,1.35),sheet:(u,v)=>curl*v*v});
    }
  }
  const tiles=[],grass=new Grass(),color=new T.Color(),straw=new T.Color(0xaea079);
  const rush=new T.Color(0x5a7643),forest=new T.Color(0x62744c),pasture=new T.Color(0x6e8147);
  const dock=new T.Color(0x58713f),herbs=wildflowers(group,mat,field);
  // Open switchgrass carries to the horizon of the detail pass. Shorter, finer
  // blades fill the spaces between these clumps in smaller cells at our feet.
  for(const fine of [false,true]) {
    const side=fine?4:12;
    for(let z=0;z<176;z+=side)for(let x=0;x<space.limits.x1+16;x+=side)tiles.push({x,z,side,fine,ready:false});
  }
  // A close, short understory between the taller individual blades. Use
  // its own seed: changing density never moves a stone, a plant or a clue.
  function runners(tile) {
    const r=random(39739+tile.x*797+tile.z),samples=866;
    for(let i=0;i<samples;i++) {
      const x=tile.x+r(0,tile.side),z=tile.z+r(0,tile.side);
      const trail=field.trail(x,z),woods=field.woods(x,z);
      if(trail>.465||cleared(x,z,.28)||corn(x,z))continue;
      const y=field.surface(x,z);
      if(y<waterY+.052)continue;
      const green=Math.sin(x*1.81+.68*Math.cos(z*2.6))*Math.cos(z*1.77+.7*x);
      if(r()<.07+.065*green+.79*woods+.91*trail)continue;
      const cover=tile.paths?worn(tile.paths,x,z):1;
      const height=cover*(.178-.14*trail+.037*green)*r(.69,1.39);
      if(height<.055)continue;
      color.copy(y<-.3?rush:woods>.45?forest:pasture).lerp(straw,.19-.13*green+.54*trail);
      grass.add(x,y,z,-height,r(0,tau),r(.81,1.58),0,color,r(.64,1.11),3.35+5.91*(1-i/samples)**2);
    }
    return grass.mesh(group,mat.grass,false,false);
  }
  function seed(tile) {
    const {x:x0,z:z0,side,fine}=tile;
    const r=random((fine?61796:37261)+x0*371+z0);
    const floor=fine?null:new Leaves();
    if(!fine)tile.plants=herbs.seed(tile,worn);
    const samples=fine?282:432;
    for(let i=0;i<samples;i++) {
      const x=x0+r(0,side),z=z0+r(0,side),y=field.surface(x,z);
      if(y<waterY-.083||cleared(x,z,.2))continue;
      const trail=field.trail(x,z),woods=field.woods(x,z),maize=corn(x,z);
      if(!fine&&!maize&&r()<.03+.62*woods+.1*trail)shed(floor,x,z,woods,r);
      if(r()<trail*1.16+woods*.34+(maize?.78:0))continue;
      // Warp two scales of growth together in world space, across cell edges.
      const patch=Math.sin(.41*x+1.62*Math.sin(.34*z))*Math.cos(.55*z+.33*Math.sin(x));
      const breakUp=Math.sin(2.18*z+Math.sin(1.46*x))*Math.cos(x*2.92+z*.56);
      const growth=.54+patch*.31+breakUp*.23;
      const wet=y<-.31,light=r(.76,1.28)*(1.-woods*.32)*(.96-.12*breakUp);
      // Dense tussocks shade out their neighbours. Let the shallow hollows
      // remain short but green and the exposed tops ripen all at once.
      const tillers=.5+.33*Math.sin(.93*x-.46*z+patch)+.17*breakUp;
      if(r()>.67+tillers*.53)continue;
      const count=fine?5+Math.floor(6*tillers):4;
      const cover=tile.paths?worn(tile.paths,x,z):1;
      if(cover<.075)continue;
      const h=(maize?.28:.22+.69*growth*growth+.16*tillers)*(1.-.81*trail)*(wet?1.28:1.)*cover;
      const a=r(0,tau),dry=wet?.05:.057+growth*growth*.36+trail*.43;
      const tint=wet?rush:woods>.53?forest:pasture;
      // Broad dock rosettes and seed spikes share the fine grass batch.
      // Favour damp, broken ground on verges, not the wheel tracks.
      const rosette=fine&&!maize&&trail<.53&&(breakUp>.17||woods>.58||trail>.21)&&i%4===0;
      const rank=1-i/samples;
      const range=fine?4.4+8.6*rank**3:15+24*rank;
      for(let j=0;j<count;j++) {
        const angle=a+j*2.4+r(-.46,.46),d=r(.005,rosette?.03:fine?.061:.12);
        const X=x+d*Math.cos(angle),Z=z+d*Math.sin(angle);
        const seedHead=fine&&j===0&&growth>.42&&r()<.17;
        const lean=seedHead?-r(.08,.26):fine?r(.1,.68)+d*3.4:r(.12,.64)+d*1.4;
        const width=seedHead?r(.0035,.006):fine?r(.0025,.009):r(.006,.012);
        const height=seedHead?h*r(1.16,1.78):h*(fine?r(.36,1.16):r(.6,1.32));
        color.copy(tint).lerp(straw,seedHead?1:r()<.1?r(.69,1):r(0,dry));
        const luminance=light*r(.77,1.22);
        if(rosette&&!seedHead) {
          color.lerp(dock,.81);
          grass.add(X,field.surface(X,Z),Z,.59*height,angle,-width*5.2,.58+lean*.53,color,luminance,range);
        } else grass.add(X,field.surface(X,Z),Z,height,angle,width,lean,color,luminance,range);
      }
    }
    tile.mesh=grass.mesh(group,mat.grass,fine,!fine);
    if(fine)tile.turf=runners(tile);
    if(floor?.index.length) {
      tile.litter=new T.Mesh(floor.geometry(),mat.leaf);
      tile.litter.receiveShadow=true;tile.litter.renderOrder=1;tile.litter.matrixAutoUpdate=false;
      group.add(tile.litter);
    }
    tile.ready=true;
  }
  function release(mesh) {
    if(!mesh)return;
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  const last=point(-60,0,-60);
  let limit=0;
  return view=>{
    if(!limit)shelterPaths(space,tiles,field.flattened);
    const scale=mat.grass.update(view);
    if(limit===scale&&last.distanceToSquared(view.eye)<.16) {
      herbs.update(view,false);
      return;
    }
    limit=scale;last.copy(view.eye);
    herbs.cells.length=0;
    for(const tile of tiles) {
      const half=tile.side*.5;
      const dx=Math.max(0,Math.abs(tile.x+half-last.x)-half);
      const dz=Math.max(0,Math.abs(tile.z+half-last.z)-half);
      // Leave enough slack for the next movement tick and clumps leaning
      // across an edge. The final fade is continuous in the vertex shader.
      const d2=dx*dx+dz*dz,far=(tile.fine?13:39)*scale+.6;
      if(!tile.ready) {
        if(d2>=far*far)continue;
        seed(tile);
      }
      const d=Math.sqrt(d2)-.6;
      if(tile.mesh)trimGrass(tile.mesh,d/scale);
      if(tile.turf)trimGrass(tile.turf,d/scale);
      if(tile.litter)tile.litter.visible=d<20*scale;
      if(tile.plants&&d<12)herbs.cells.push(tile.plants);
      if(tile.ready&&d>far+14) {
        release(tile.mesh);
        release(tile.litter);
        release(tile.turf);
        tile.mesh=tile.turf=tile.litter=tile.plants=null;
        tile.ready=false;
      }
    }
    herbs.update(view,true);
  };
}
