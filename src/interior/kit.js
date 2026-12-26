import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { leafSurface, lightThrough } from './foliage.js';
import { ScanBatch } from './scans.js';

// Metres per repeat, relief gain and occlusion intensity. ORM is linear on the first UV set.
const finish = {
  clapboard:[2.62,.81,.7], trim:[1.43,.23,.31], barn:[2.41,1.08,.96], oak:[1.43,.43,.57],
  maple:[1.91,.41,.54], boards:[3.42,.59,.71], deck:[1.93,1.16,.95], tin:[1.94,1,.82],
  brick:[1.85,1,.83], paper:[2.32,.63,.51], tile:[1.34,.72,.58], earth:[1.85,1.16,.67],
  linen:[.34,.53,.78], ticking:[.33,.45,.63], straw:[1.02,1.04,.89], iron:[.62,.61,.65],
  enamel:[.56,.24,.24], cane:[.232,.77,.85], chestnut:[1.87,.94,.86], leather:[.41,.69,.85],
  varnish:[1.31,.59,.59], peel:[1,.69,.66],
};
const weave={sheer:'linen'};
const directional=new Set(['oak','trim','maple','varnish']);
const wall=new Set(['clapboard','barn','paper']);
export const wallDepth=.148;

// One extra linear RG lookup, independent of the grain's repeat. The first
// channel is water streaks (wallpaper and oxidation scans), the second is
// abraded varnish. Project in the batch's space: the wear moves with a door.
// ground: colour under a wiped-down finish, of which `grain` is left exposed.
// raw: undersides were never oiled or walked on. Above 1 they also stayed paler.
// sawn: no face of it ever was. Weathered grain scatters more than it gleams.
const weathering={
  clapboard:{scale:.191,amount:.77}, barn:{scale:.146,amount:1},
  earth:{scale:.124,amount:.93}, deck:{scale:.243,amount:.81},
  boards:{scale:.187,amount:.33,ground:0x80664e,grain:.52,satin:.56,raw:1.55},
  enamel:{scale:.847,amount:.08,ground:0xfaf9f5,grain:.15,satin:.287},
  iron:{scale:.581,amount:.23,ground:0xccc6b9,grain:.32,satin:.46},
  // Wood and brushed paint. fibre: relief of the pores; mean: linear average
  // of the scan; chroma: how much of the stain has not yet oxidised to umber.
  trim:{scale:.41,amount:.26,ground:0xd9cdb5,grain:.235,satin:.53,raw:1,fibre:.31,mean:.477,chroma:.94},
  sash:{scale:.41,amount:.63,ground:0xdcd2c0,grain:.61,satin:.71,raw:1,fibre:.42,mean:.477,chroma:.9},
  maple:{scale:.69,amount:.31,ground:0xddd2bb,grain:.58,satin:.415,raw:1,fibre:.53,mean:.614,chroma:.79},
  oak:{scale:.317,amount:.37,ground:0xcfc6b6,grain:.52,satin:.56,raw:1,fibre:.54,mean:.559,chroma:.81},
  timber:{scale:.27,amount:.72,ground:0xb5a996,grain:.87,satin:.8,raw:1,sawn:true,fibre:.83,mean:.559,chroma:.64},
  varnish:{scale:.589,amount:.34,ground:0xcdc1b3,grain:.43,satin:.4,raw:1,fibre:.81,mean:.515,chroma:.68},
};
function weather(shader,patina,{scale,amount,ground=0,grain=1,satin=0,raw=0,sawn=false,fibre=0,mean=1,chroma=1}) {
  shader.uniforms.patina={value:patina};
  shader.uniforms.wear={value:[scale,amount]};
  shader.uniforms.groundCoat={value:new T.Color(ground)};
  shader.uniforms.finishMix={value:[grain,satin,raw]};
  shader.vertexShader='varying vec3 vPatina; uniform vec2 wear;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`#include <begin_vertex>
      vPatina=vec3((abs(normal.y)>.71 ? position.xz : vec2(position.x+position.z,position.y))*wear.x,${sawn?'max(.62,step(normal.y,-.71))':'step(normal.y,-.71)'});`);
  shader.fragmentShader='varying vec3 vPatina; uniform vec2 wear; uniform vec3 groundCoat,finishMix,pores; uniform sampler2D patina;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      diffuseColor.rgb=mix(groundCoat,diffuseColor.rgb,finishMix.x);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      vec2 age=(texture2D(patina,vPatina.xy).rg-.5)*wear.y;
      diffuseColor.rgb*=1.+age.x*vec3(.87,1.09,1.29)+age.y*.53;
      roughnessFactor=mix(finishMix.y,roughnessFactor,finishMix.x)+.64*age.y-.22*age.x;
      ${fibre?`// The scan spans a metre and a half. Read its fibres again at the
      // width of a pore: along the board, filtered by its own mip chain.
      float pore=dot(texture2D(map,vMapUv*vec2(2.7,10.3)+.37).rgb,vec3(1./3.))/pores.y-1.;
      diffuseColor.rgb*=max(.2,1.+pores.x*pore);
      diffuseColor.rgb=mix(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))*vec3(1.17,.97,.78),diffuseColor.rgb,pores.z);
      roughnessFactor-=.31*pores.x*pore;`:''}
      diffuseColor.rgb*=1.+vPatina.z*max(0.,finishMix.z-1.);
      roughnessFactor=clamp(mix(roughnessFactor,max(.77,roughnessFactor),vPatina.z*min(1.,finishMix.z)),.19,.947);`);
  shader.uniforms.pores={value:[fibre,mean,chroma]};
}

// Pressed clay octagons, their small dark insets and the sanded joints. The
// scan holds exactly twelve per repeat, so the setting stays in register.
// Everything below a tile's footprint converges on the average of the floor.
function ceramic(shader,patina) {
  shader.uniforms.patina={value:patina};
  shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 pitch=vMapUv*12., bay=fract(pitch)-.5, off=abs(bay);
      float footprint=max(length(dFdx(pitch)),length(dFdy(pitch)))+.0001;
      float corner=(off.x+off.y-.74)*.7071, inset=step(0.,corner);
      vec3 lot=fract(vec3(floor(pitch+.5*inset)+.5*inset,7.3).xyx*vec3(.1031,.1030,.0973));
      lot+=dot(lot,lot.yxz+33.33);lot=fract((lot.xxy+lot.yzz)*lot.zyx);
      float resolved=1.-smoothstep(.31,.94,footprint);
      vec2 film=texture2D(patina,vMapUv*.39).rg-.5;
      // Distance to the joint, slightly uneven where the pressed edge is worn.
      float reach=inset>.5?corner:min(.5-max(off.x,off.y),-corner);
      float seam=.0145+.007*film.y;
      float joint=clamp((min(reach+.5*footprint,seam)-max(reach-.5*footprint,-seam))/footprint,0.,1.);
      float crazed=step(.945,lot.z)*(1.-inset)*resolved;
      float crack=crazed*(1.-smoothstep(.004,.006+footprint,abs(dot(bay,vec2(cos(lot.x*6.3),sin(lot.x*6.3)))+.035*sin(19.*(bay.x-bay.y))+.09*lot.y-.05)));
      diffuseColor.rgb*=1.38+resolved*(.38*lot.x-.19+vec3(.05,0.,-.09)*(lot.y-.5)-.47*inset);
      diffuseColor.rgb*=1.+film.x*vec3(.33,.38,.47)+.16*film.y;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.245,.171,.129)*(1.+.9*film.x),max(joint,.7*crack));`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(mix(roughnessFactor*.72+.13*lot.y+.42*max(0.,film.y)-.12*film.x,.93,joint),.17,.93);`)
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
      // Rounded shoulders and a fraction of a degree of settlement per tile.
      vec2 fall=inset>.5?-.7071*sign(bay):-corner<.5-max(off.x,off.y)?.7071*sign(bay):off.x>off.y?vec2(sign(bay.x),0.):vec2(0.,sign(bay.y));
      vec2 lean=fall*.41*(1.-smoothstep(seam,seam+.047,reach))*(1.-smoothstep(.04,.17,footprint))+(lot.xz-.5)*.037*resolved;
      normal=normalize(normal+mat3(viewMatrix)*vec3(lean.x,0.,-lean.y));`);
}

// Cotton and wool: loose fibres scatter towards a raking light, and there is
// no coherent film on top to reflect it. Handling marks span whole folds.
function cloth(shader,patina,sheer) {
  shader.uniforms.patina={value:patina};
  shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 worn=texture2D(patina,vMapUv*.173).rg-.5;
      diffuseColor.rgb*=1.+worn.x*vec3(.15,.2,.27)+.11*worn.y;`)
    .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
      float nap=1.-saturate(dot(normal,normalize(vViewPosition)));
      material.diffuseContribution*=.92+.61*nap*nap*nap;
      material.specularColor*=.55;material.specularColorBlended*=.55;material.specularF90=.31;`);
  // A washed curtain passes a good third of the evening sun, a little warmer.
  if(sheer) shader.fragmentShader=lightThrough(shader.fragmentShader,'vec3(1.05,.93,.76)',.44,.5);
}

// Clear centre, brighter towards the edge. A reflection stays as bright as
// it is on the pane instead of being faded with the glass behind it.
function glazing(shader) {
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <opaque_fragment>',`
      float skim=1.-saturate(abs(dot(normal,normalize(vViewPosition))));
      float body=min(.8,diffuseColor.a*(.71+3.1*skim*skim*skim));
      vec3 glint=reflectedLight.directSpecular+reflectedLight.indirectSpecular*(.16+skim*skim);
      diffuseColor.a=min(1.,body+max(glint.r,max(glint.g,glint.b)));
      outgoingLight=(totalDiffuse*body+glint)/max(.02,diffuseColor.a);
      #include <opaque_fragment>`);
}

// Repainted paper: the relief of the seams survives the last coat. Distances
// to the jambs are in metres, positive for window light, negative for doors.
function limewash(shader) {
  shader.vertexShader='attribute vec2 reveals; varying vec2 vReveals;\n'+shader.vertexShader
    .replace('#include <begin_vertex>','#include <begin_vertex>\nvReveals=reveals;');
  shader.fragmentShader='varying vec2 vReveals;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      vec2 q=vMapUv;
      vec2 wash=texture2D(map,q*.52).rg-.5;
      vec2 fleck=texture2D(map,q*3.81+wash*.024).rg-.5;
      float y=q.y*${finish.paper[0]};
      float edge=min(y-1.014,2.803-y)+.047*wash.x;
      float dust=1.-smoothstep(.0,.28,edge);
      vec2 windowFalloff=1.-smoothstep(vec2(0.),vec2(1.18),abs(vReveals)+.17*wash.x);
      float sun=dot(windowFalloff,step(vec2(0.),vReveals))*smoothstep(0.,.31,2.36-y);
      vec2 jamb=abs(vReveals)+.034*fleck.x;
      float hand=dot(1.-smoothstep(vec2(.065),vec2(.36),jamb),step(vReveals,vec2(0.)))
        *(1.-smoothstep(0.,.38,abs(y-1.205+wash.y*.067)));
      float rub=hand*(.75+.52*wash.x+.45*fleck.y);
      float stain=smoothstep(.095,.55,wash.x+.46*fleck.y)*(.43+dust);
      diffuseColor.rgb*=1.+.145*wash.y+.154*wash.x+.098*fleck.y+.061*fleck.x
        +vec3(.18,.215,.255)*sun-vec3(.13,.17,.215)*(dust+rub*1.61)
        -vec3(.092,.198,.28)*stain;`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(.81+.11*wash.y-.25*rub,.44,.94);`);
}

function pile(shader,patina) {
  shader.uniforms.patina={value:patina};
  shader.fragmentShader='uniform sampler2D patina;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec2 rug=fract(vMapUv*2.);
      vec2 nap=texture2D(patina,rug*1.48).rg-.5;
      float path=1.-smoothstep(.03,.47,abs(rug.y-.5+nap.x*.21));
      float bare=clamp(.23+.21*nap.y+.235*path,.13,.66);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.212,.126,.068),bare);
      diffuseColor.rgb*=1.+.27*nap.x+.14*nap.y;`);
}

export async function materials(surface,scans) {
  const load=(name,srgb=true,channels=4)=>surface(`/interior/${name}.webp`,srgb,true,4,channels);
  const std = opts => new T.MeshStandardMaterial({vertexColors: true, ...opts});
  const basic = opts => new T.MeshBasicMaterial({vertexColors: true, ...opts});
  const mats = {};
  const wearMap=load('patina',false,2);
  const base=Object.entries(finish).map(async ([id, [, relief, aoMapIntensity]]) => {
    const metal=id==='iron'||id==='tin'||id==='chestnut';
    const [map, normalMap, orm] = await Promise.all([id==='paper'?wearMap:load(id),load(id+'-n',false),load(id+'-orm',false,metal?4:2)]);
    mats[id] = std({map, normalMap, aoMap:orm, aoMapIntensity, roughnessMap:orm, metalnessMap:metal?orm:null,
      normalScale:new T.Vector2(relief,relief),metalness:metal?1:0,
      side: ['linen','ticking','leather','straw'].includes(id) ? T.DoubleSide : T.FrontSide});
  });
  const extras={print:'keepsakes',album:'album',heirloom:'heirloom',reticella:'reticella'};
  const [streaks,residue,chaff,bale,baleN,patina,...maps]=await Promise.all([
    load('streaks'),load('residue'),load('chaff'),load('stable-bale'),load('stable-bale-n',false),
    wearMap,...Object.values(extras).map(name=>load(name)),...base
  ]);
  // Same maps on lumber that never saw a brush, and paint that saw forty summers.
  const bare=(id,relief)=>{const m=mats[id].clone();m.normalScale.setScalar(relief);return m;};
  mats.timber=bare('oak',.97);mats.sash=bare('trim',.61);
  // The folds of a curtain lie within a hand's width of each other. Take the
  // sun's shadow from in front of all of them: the bars of the window count.
  mats.sheer=bare('linen',.53);mats.sheer.defines.SHEER='.00034';
  for(const [id,finish] of Object.entries(weathering)) {
    mats[id].onBeforeCompile=shader=>weather(shader,patina,finish);
    mats[id].customProgramCacheKey=()=>finish.sawn?'weather.sawn':finish.fibre?'weather.fibre':'weather';
  }
  mats.tile.onBeforeCompile=shader=>ceramic(shader,patina);
  mats.linen.onBeforeCompile=shader=>cloth(shader,patina);
  mats.sheer.onBeforeCompile=shader=>cloth(shader,patina,true);
  Object.keys(extras).forEach((id,i)=>{
    const scale=id==='print'||id==='album'?.29:id==='heirloom'?1.47:.83;
    mats[id]=std({map:maps[i],normalMap:mats.linen.normalMap,normalScale:new T.Vector2(scale,scale),
      roughnessMap:mats.linen.roughnessMap,side:T.DoubleSide,alphaTest:id==='reticella'?.39:0});
  });
  mats.paper.onBeforeCompile=limewash;
  mats.heirloom.onBeforeCompile=shader=>pile(shader,patina);
  mats.ticking.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      diffuseColor.rgb=mix(vec3(.63,.592,.524),diffuseColor.rgb,.171);`);
  };
  mats.foliage=leafSurface();
  mats.chaff=std({map:chaff,alphaTest:.4,side:T.DoubleSide,roughness:.82});
  mats.bale=std({map:bale,normalMap:baleN,roughness:.87});
  mats.streaks=std({map:streaks, transparent:true, depthWrite:false, roughness:.76});
  mats.residue=std({map:residue, transparent:true,depthWrite:false,roughness:.87});
  mats.glass = std({transparent:true, opacity:.159, roughness:.13, side:T.DoubleSide, depthWrite:false,
    normalMap:mats.enamel.normalMap,normalScale:new T.Vector2(.077,.077),roughnessMap:mats.enamel.roughnessMap});
  mats.glass.forceSinglePass = true;
  mats.glass.onBeforeCompile = glazing;
  mats.wick = basic({toneMapped:false, side:T.DoubleSide});
  mats.glow = std({side:T.DoubleSide, roughness:.34, emissive:0xffbe83});
  // The pressed-metal reflector and pleated fabric transmit much less
  // light than the bare globe. They still share the house circuit.
  mats.glow.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= vColor.rgb;');
  };
  const pixels = new Uint8Array(64*64*4);
  for (let i=0; i<4096; ++i) {
    const x = (i%64-31.5)/32, y = ((i>>6)-31.5)/32;
    pixels[i*4+3] = Math.round(170*Math.max(0,1-x*x-y*y)**1.45);
  }
  const fade = new T.DataTexture(pixels,64,64);
  fade.magFilter = T.LinearFilter;
  fade.minFilter = T.LinearMipMapLinearFilter;
  fade.generateMipmaps = fade.needsUpdate = true;
  mats.shade = new T.MeshBasicMaterial({map:fade, transparent:true, depthWrite:false});
  Object.assign(mats,scans.materials(patina));
  // Every workshop that is handed these finishes can set out the scans too.
  return Object.defineProperty(mats,'scans',{value:scans});
}

const up = new T.Vector3(0,1,0), p = new T.Vector3(), n = new T.Vector3(), tint = new T.Color();
const rot = new T.Quaternion(), euler = new T.Euler(), normal = new T.Matrix3(), local = new T.Matrix4();
const cube = new T.BoxGeometry(), round = new T.BoxGeometry(1,1,1,3,3,3);
// RoundedBoxGeometry expands each corner into six separate copies. Keep
// the original face grid (and separate UV seams), not 324 vertices per part.
{
  const src=new RoundedBoxGeometry(1,1,1,1,.155);
  for(const key of ['position','normal','uv']) {
    const dst=round.attributes[key],a=src.attributes[key];
    for(let i=0;i<a.count;i++) dst.copyAt(round.index.getX(i),a,i);
  }
}
const sphere = new T.SphereGeometry(.5,10,6), button = new T.SphereGeometry(.5,6,4);
const rivet = new T.SphereGeometry(.5,5,3), plane = new T.PlaneGeometry();
const label = new T.CylinderGeometry(1,1,1,12,1,true,-.967,1.934);
// A tapered siding face and return. Top edge sits against the structural
// wall, lower edge stands proud. Join the underside to the next course.
const lap = new T.PlaneGeometry(1,1,1,2);
for(let i=0;i<6;i++) {
  if(i===2||i===3) lap.attributes.position.setXYZ(i,i===2?-.5:.5,-.974,1);
  else lap.attributes.position.setY(i,i<2?0:-1);
  lap.attributes.normal.setXYZ(i,0,i>=4?-1:.974,i>=4?0:1);
}
const tubes = new Map();
const profiles = new Map();
const clothPanels = new Map();
function tube(top, sides, open) {
  const id = `${top}:${sides}:${open}`;
  if (!tubes.has(id)) tubes.set(id,new T.CylinderGeometry(top,1,1,sides,1,open));
  return tubes.get(id);
}

// Behind a kitchen table stand chairs, a dresser and a wall, and all of them were lit
// in full before the table covered them. Lay down the nearest depth first, then only
// the surface in front is ever shaded. Pushed back by a hair, in case another GPU
// rounds the two passes differently.
const [oneSided,twoSided]=[T.FrontSide,T.DoubleSide].map(side=>new T.MeshBasicMaterial({side,colorWrite:false,fog:false,
  polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:4}));
function hull(mesh) {
  const m=mesh.material;
  if(!m.isMeshStandardMaterial||m.transparent||m.alphaTest||m.userData.pliant) return;
  const depth=new T.Mesh(mesh.geometry,m.side===T.DoubleSide?twoSided:oneSided);
  depth.renderOrder=-4;depth.matrixAutoUpdate=depth.visible=false;
  // One set of layers for both, so the sight lines hide them together.
  depth.layers=mesh.layers;
  mesh.add(depth);
  return depth;
}

// Commit directly into indexed arrays, not one Object3D and material instance per part.
class Batch {
  pos=[]; nor=[]; uv=[]; rgb=[]; idx=[];
  mesh(mat) {
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('normal',new T.Int16BufferAttribute(this.nor,3,true));
    for (const [id,array,stride] of [['position',this.pos,3],['uv',this.uv,2],['color',this.rgb,3]]) {
      geometry.setAttribute(id,new T.Float32BufferAttribute(array,stride));
    }
    if(this.reveals) geometry.setAttribute('reveals',new T.Float32BufferAttribute(this.reveals,2));
    geometry.setIndex(this.idx);
    geometry.computeBoundingSphere();
    const m = new T.Mesh(geometry,mat);
    m.receiveShadow = !mat.transparent && !mat.isMeshBasicMaterial;
    m.castShadow = m.receiveShadow && !mat.emissive?.r;
    m.matrixAutoUpdate = false;
    return m;
  }
}

export class Workshop {
  frame = new T.Matrix4();
  base = 0;
  batch = new Map();
  lod = [];
  motion = [];
  seed = 2904;
  constructor(scene, space, mats, scans=mats.scans) {
    this.scene=scene;
    this.space=space;
    this.mats=mats;
    this.scans=scans;
  }
  rand() { this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0; return this.seed/4294967296; }
  // Extra joinery must never change the seeded layout of later hay stacks.
  detail(build) {
    const seed=this.seed;
    build();
    this.seed=seed;
  }
  at(x,y,z,yaw,make,rx=0,rz=0) {
    const prior=this.frame;
    this.frame=new T.Matrix4().makeRotationFromEuler(euler.set(rx,yaw,rz,'YXZ')).setPosition(x,y,z).premultiply(prior);
    make();
    this.frame=prior;
  }
  // Measured along the plan from the NW corner, even on reversed faces.
  // Mounted pieces have their back at local Z=0, front towards the room.
  wall(room,face,along,y,make,offset=0) {
    const inset=wallDepth/2+offset;
    switch(face) {
      case 'north':return this.at(along,y,inset,0,make);
      case 'south':return this.at(along,y,room.d-inset,Math.PI,make);
      case 'west':return this.at(inset,y,along,Math.PI/2,make);
      case 'east':return this.at(room.w-inset,y,along,-Math.PI/2,make);
    }
  }
  // A photographed thing stands on (x,y,z), its front along +Z, at its own
  // size. `fit` stretches it into the room of an older piece: width, height, depth.
  scan(name,x=0,y=0,z=0,yaw=0,{scale=1,fit,rx=0,rz=0,tint=0xffffff}={}) {
    const id='scan.'+this.scans.size(name);
    let b=this.batch.get(id);
    if(!b) this.batch.set(id,b=new ScanBatch(this.scans));
    if(fit) { const box=this.scans.box(name); n.set(fit[0]/box[0],fit[1]/box[1],fit[2]/box[2]); }
    else n.setScalar(scale);
    local.compose(p.set(x,y,z),rot.setFromEuler(euler.set(rx,yaw,rz,'YXZ')),n).premultiply(this.frame);
    b.add(name,local,tint,this.base);
  }
  point(x,y,z) { return new T.Vector3(x,y,z).applyMatrix4(this.frame); }
  block(x,y,z,w,h,d,opaque=true) {
    const bounds = new T.Box3(new T.Vector3(x-w/2,y-h/2,z-d/2),new T.Vector3(x+w/2,y+h/2,z+d/2)).applyMatrix4(this.frame);
    const {min:a,max:b}=bounds;
    return this.space.block(a.x,a.y,a.z,b.x,b.y,b.z,{opaque});
  }
  cluster(id,range,build,moving=false) {
    const previous=this.batch, origin=this.frame, base=this.base;
    this.batch=new Map();
    const group = new T.Group();
    group.name = id;
    group.matrixAutoUpdate = moving;
    if (moving) {
      origin.decompose(group.position,group.quaternion,group.scale);
      this.frame=new T.Matrix4();
      this.base=0;
    }
    build();
    const near=[], scanned=[], hulls=[], outside=id.endsWith('.exterior');
    for (const [name,batch] of this.batch) {
      if(batch.parts) {
        const pair=batch.meshes(this.mats[name]);
        scanned.push(pair);
        for(const mesh of pair) { if(this.house) {mesh.renderOrder=-1;hulls.push(hull(mesh));} group.add(mesh); }
        continue;
      }
      const finish=name==='oak'&&(outside||this.house==='barn')?'timber':outside&&name==='trim'?'sash':name;
      const mesh=batch.mesh(this.mats[finish]);
      // Write opaque walls, then furniture, before the forest. Most of
      // that expensive foliage shading can be depth-rejected indoors.
      if(this.house&&!mesh.material.transparent)mesh.renderOrder=range||moving?-1:-2;
      if(this.house) hulls.push(hull(mesh));
      group.add(mesh);
      // Preserve siding, windows, trim, lamps and roofs at the horizon. Tiny details
      // inside a house should not generate another shadow pass across the valley.
      // Paper partitions and tile slabs are actual walls and floors, not decals.
      if (!range && ['ticking','linen','sheer','streaks','shade','enamel','reticella'].includes(name)) near.push(mesh);
    }
    this.scene.add(group);
    // A prop transferred between culled parents has no fixed world bounds.
    if (range!==Infinity&&(range||near.length||scanned.length||hulls.length)) {
      // Children are frozen meshes: propagate the hinge's world matrix before first cull.
      if (moving) group.updateMatrixWorld(true);
      const b = new T.Box3().setFromObject(group);
      if (moving) {
        // Include the whole swing, not just the closed leaf. Bounds are
        // shared by both eyes and need no per-frame mesh traversal.
        const {x,z}=group.position;
        const reach=Math.hypot(Math.max(x-b.min.x,b.max.x-x),Math.max(z-b.min.z,b.max.z-z));
        b.min.x=x-reach; b.max.x=x+reach;
        b.min.z=z-reach; b.max.z=z+reach;
      }
      this.lod.push({group,b,range,near,scanned,hulls:hulls.filter(Boolean),deep:false});
    }
    this.batch=previous;
    this.frame=origin;
    this.base=base;
    return group;
  }
  update(dt,view) {
    const {eye,quality}=view;
    const scale=quality==='low'?.72:1;
    for (const entry of this.lod) {
      const {group,b,range,near,scanned,hulls} = entry;
      const distance = b.distanceToPoint(eye);
      // Seen across the yard a house hides little of itself. And a headset
      // has no processor time to spare for the extra draws.
      const deep=distance<14&&!view.xr;
      if(entry.deep!==deep) {entry.deep=deep;for(const mesh of hulls) mesh.visible=deep;}
      for(const [close,distant] of scanned) distant.visible=!(close.visible=distance<24*scale);
      if(range) group.visible = distance < range*scale;
      else for(const mesh of near) mesh.visible = distance < 43*scale;
    }
    for (const effect of this.motion) effect(dt,view);
  }
  stamp(geo,mat,color,x,y,z,w,h,d,q,print,radius=0) {
    let b=this.batch.get(mat);
    if (!b) this.batch.set(mat,b=new Batch());
    const start=b.pos.length/3, a=geo.attributes, tex=finish[weave[mat]??mat]?.[0];
    local.compose(p.set(x,y,z),q,n.set(w,h,d)).premultiply(this.frame);
    normal.getNormalMatrix(local);
    tint.set(color);
    const box=geo===cube||geo===round, size=tex||1;
    const timber=directional.has(mat), du=box&&(timber||mat==='iron'||mat==='leather')?this.rand():0, dv=du*2.3;
    const sideSize=a.position.count/6;
    for(let i=0;i<a.position.count;i++) {
      p.fromBufferAttribute(a.position,i);
      n.fromBufferAttribute(a.normal,i);
      let u=a.uv.getX(i),v=a.uv.getY(i),wear=geo.userData.tone?.[i]??1;
      const face=box?Math.floor(i/sideSize):0;
      if(radius) {
        // Millimetre radius, not a fraction of the longest axis. Compute
        // face UVs before transforming so the lip doesn't stretch the grain.
        p.x=Math.sign(p.x)*(.5-radius/w)+n.x*radius/w;
        p.y=Math.sign(p.y)*(.5-radius/h)+n.y*radius/h;
        p.z=Math.sign(p.z)*(.5-radius/d)+n.z*radius/d;
        u=.5+(face<2?(face?p.z:-p.z):face===5?-p.x:p.x);
        v=.5+(face===2?-p.z:face===3?p.z:p.y);
        wear=1+.38*(Math.abs(n.x)+Math.abs(n.y)+Math.abs(n.z)-1);
        n.set(n.x*w,n.y*h,n.z*d);
      }
      p.applyMatrix4(local);
      n.applyNormalMatrix(normal);
      b.pos.push(p.x,p.y,p.z);b.nor.push(n.x*32767,n.y*32767,n.z*32767);
      const foot=T.MathUtils.clamp((p.y-this.base)*1.7,0,1);
      const ao=mat==='glow'?1:wear*(.74+.26*foot)*(.91+.09*n.y);
      b.rgb.push(tint.r*ao,tint.g*ao,tint.b*ao);
      if(print!=null) {
        if(mat==='heirloom') {
          u=((print%2)+.002+.996*u)/2; v=(1-(print>>1)+.002+.996*v)/2;
        } else {
          u=((print%4)+.015+.97*u)/4; v=(3-(print>>2)+.015+.97*v)/4;
        }
      } else if(tex) {
        let su=w,sv=h;
        if(box) {
          const side=face>>1;
          if (side===0) su=d;
          if (side===1) sv=d;
          if ((timber && sv>su)||(mat==='tin'&&side===1&&h<.1)) [u,v,su,sv]=[v,-u,sv,su];
        } else if(geo.type==='LatheGeometry' && mat!=='peel') {
          su=w*geo.userData.girth;
          sv=h;
          if(timber) [u,v,su,sv]=[v,-u,sv,su];
        } else if (geo.type==='CylinderGeometry') {
          su=w*6.28;
          if(timber && sv>su) [u,v,su,sv]=[v,-u,sv,su];
        }
        u=u*su/size+du; v=v*sv/size+dv;
        // Continue board courses and wallpaper across reveals, lintels and aprons.
        if(geo===lap) {
          u=(p.x*local.elements[0]+p.z*local.elements[2])/(size*w);
          v=(p.y-this.base)/size;
        } else if(box && wall.has(mat) && Math.abs(n.y)<.1) {
          u=(p.x*n.z-p.z*n.x)/size;
          v=(p.y-this.base)/size;
        } else if(box && (mat==='boards'||mat==='earth') && n.y>.99) {
          u=(p.x+this.base*.41)/size;
          v=(-p.z+this.base*.74)/size;
        }
      }
      b.uv.push(u,v);
    }
    if(geo.index) for(const i of geo.index.array) b.idx.push(i+start);
    else for(let i=0;i<a.position.count;i++) b.idx.push(start+i);
  }
  box(m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    this.stamp(cube,m,c,x,y,z,w,h,d,rot.setFromEuler(euler.set(rx,ry,rz,'YXZ')));
  }
  plaster(c,x,y,z,w,h,d,left,right) {
    this.box('paper',c,x,y,z,w,h,d);
    const reveals=this.batch.get('paper').reveals??=[];
    for(let i=0;i<cube.attributes.position.count;i++) {
      const u=cube.attributes.position.getX(i)+.5;
      reveals.push(left?left*(.001+u*w):4,right?right*(.001+(1-u)*w):4);
    }
  }
  siding(c,x,y,z,w,h,out) {
    this.stamp(lap,'clapboard',c,x,y,z,w,h,.016,rot.setFromAxisAngle(up,out<0?Math.PI:0));
  }
  eased(m,c,x,y,z,w,h,d,r,rx=0,ry=0,rz=0) {
    this.stamp(round,m,c,x,y,z,w,h,d,rot.setFromEuler(euler.set(rx,ry,rz,'YXZ')),null,r);
  }
  soft(m,c,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    this.stamp(round,m,c,x,y,z,w,h,d,rot.setFromEuler(euler.set(rx,ry,rz,'YXZ')));
  }
  ball(m,c,x,y,z,w,h=w,d=w) {
    this.stamp(w<.034?rivet:w<.09?button:sphere,m,c,x,y,z,w,h,d,rot.identity());
  }
  cyl(m,c,x,y,z,r,h,top=1,sides=14,open=false) {
    if(r<.022) sides=Math.min(8,sides);
    this.stamp(tube(top,sides,open),m,c,x,y,z,r,h,r,rot.identity());
  }
  label(c,x,y,z,r,h,art,yaw=0) {
    this.stamp(label,'print',c,x,y,z,r,h,r,rot.setFromAxisAngle(up,yaw),art);
  }
  turned(m,c,x,y,z,profile,r=1,h=1,sides=24) {
    let geo=profiles.get(profile);
    if (!geo) {
      geo=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),sides);
      // Use the actual distance around and along the turned piece. A
      // moulding with many profile points shouldn't gather extra grain.
      if(m!=='peel') {
        let length=0,rad=0;
        for(let i=0;i<profile.length;i++) {
          const [a,b]=profile[i];
          if(i) length+=Math.hypot(a-profile[i-1][0],b-profile[i-1][1]);
          rad=Math.max(rad,a);
          for(let j=0;j<=sides;j++) geo.attributes.uv.setY(j*profile.length+i,length);
        }
        geo.userData.girth=2*Math.PI*rad;
      }
      profiles.set(profile,geo);
    }
    this.stamp(geo,m,c,x,y,z,r,h,r,rot.identity());
  }
  beam(m,c,x,y,z,X,Y,Z,r,square=false) {
    const length=n.set(X-x,Y-y,Z-z).length();
    this.stamp(square?cube:tube(1,r<.015?4:6,true),m,c,(x+X)/2,(y+Y)/2,(z+Z)/2,r,length,r,rot.setFromUnitVectors(up,n.normalize()));
  }
  line(m,c,points,r,square=false) {
    for(let i=1;i<points.length;i++) this.beam(m,c,...points[i-1],...points[i],r,square);
  }
  panel(m,c,x,y,z,w,h,yaw=0,pitch=0,art=null) {
    this.stamp(plane,m,c,x,y,z,w,h,1,rot.setFromEuler(euler.set(pitch,yaw,0,'YXZ')),art);
  }
  shade(x,z,w,d,y=.008) { this.panel('shade',0,x,y,z,w,d,0,-Math.PI/2); }
  // Parametric double-sided fabric for hanging sheets, gathered sleeves and quilts.
  // A fourth value from point() is the light left in a fold, 1 on the open cloth.
  // Seen from outside, u runs right and v down. The shadow bias follows that face.
  drape(c,nu,nv,point,mat='linen',width=1,height=1) {
    const key=nu*256+nv;
    if(!clothPanels.has(key)) clothPanels.set(key,new T.PlaneGeometry(1,1,nu,nv));
    const g=clothPanels.get(key), tone=g.userData.tone??=new Float32Array((nu+1)*(nv+1));
    for(let i=0;i<=nv;i++) for(let j=0;j<=nu;j++) {
      const index=i*(nu+1)+j, [px,py,pz,light=1]=point(j/nu,i/nv);
      g.attributes.position.setXYZ(index,px,py,pz);
      tone[index]=light;
      g.attributes.uv.setXY(index,j/nu*width,(1-i/nv)*height);
    }
    g.computeVertexNormals();
    this.stamp(g,mat,c,0,0,0,1,1,1,rot.identity());
  }
}
