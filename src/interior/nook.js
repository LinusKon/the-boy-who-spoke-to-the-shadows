import * as T from 'three';
import {assetURL} from '../assets.js';
import {smooth} from '../rules.js';
import {distant} from './timber.js';

// The inside of a hiding place. Everything within arm's reach is lit by what
// comes through its openings: the sky or the room as small area lights, one
// lamp or the moon as a blade, and the little that both throw back.
const most=6, still=new T.Matrix4(), waterline='-.64';
const light={
  sill:{value:new T.Matrix4()},                                         // world to opening: y up, z out
  gaps:{value:Array.from({length:most},()=>new T.Vector4())},           // centre, half width, half height
  edges:{value:Array.from({length:most},()=>new T.Vector4())},          // lean, waviness, waves per metre, slats per metre
  daylight:{value:new T.Color()},blade:{value:new T.Color()},source:{value:new T.Vector4(0,0,1,0)},
  returned:{value:new T.Vector4(0,-.2,-.5,.1)},                         // where the light lands first, and how much stays
  ambient:{value:.05},reveal:{value:0},eyeshine:{value:.3},drowned:{value:0},hour:{value:0},
  rake:{value:new T.Vector4()},
  cell:{value:new T.Vector3(1,1,-.5)},span:{value:new T.Vector3(1,1,1)}  // the room behind the opening, centre and half size
};
const shared=`
uniform mat4 sill;
uniform vec4 gaps[${most}],edges[${most}],source,returned;
uniform vec3 daylight,blade;
uniform float reveal;
float overlap(float d,float w,float pen){return clamp((min(d+pen,w)-max(d-pen,-w))/(2.*pen),0.,1.);}
// Share of a source with this penumbra that passes the openings at p.
float through(vec2 p,float pen){
  float sum=0.;
  for(int i=0;i<${most};i++){
    vec4 g=gaps[i],e=edges[i];if(g.z<=0.)break;
    vec2 d=p-g.xy;d.x-=e.x*d.y+e.y*sin(d.y*e.z);
    float pass=overlap(d.x,g.z,pen)*overlap(d.y,g.w,pen);
    if(e.w>0.){float f=abs(fract(d.y*e.w)-.5)/e.w;pass*=overlap(f,.17/e.w,pen);}
    sum=max(sum,pass);
  }
  return sum;
}`;
// One representative point per opening, spread along its longer side. The sum
// of the arriving light keeps a direction, so grain and folds stay readable.
const arriving=`
vec3 fromOutside(vec3 p,vec3 n){
  vec3 sum=vec3(0.);
  for(int i=0;i<${most};i++){
    vec4 g=gaps[i];if(g.z<=0.)break;
    vec2 slack=g.zw*max(vec2(0.),1.-g.wz/g.zw),q=g.xy+clamp(p.xy-g.xy,-slack,slack);
    q.x+=edges[i].x*(q.y-g.y);
    vec3 to=vec3(q-p.xy,max(.014,-p.z));
    float d2=dot(to,to),d=sqrt(d2);
    float area=4.*g.z*g.w*d/sqrt(d2+slack.x*slack.x+slack.y*slack.y);
    if(edges[i].w>0.)area*=.36;
    // Between the two edges of a gap half the world is in view.
    float lip=min(g.z,g.w);
    float flux=area*min(1.,(to.z+lip*exp(p.z*31.))/d)/(3.14*d2+area);
    // On a deep split the pale inner lip returns light nearly parallel to
    // the wood. Keep the aperture's solid angle; only the direction changes.
    if(i==0 && reveal>0.){
      to.z-=reveal;
      d=sqrt(dot(to,to)+.000001);
    }
    sum+=to/d*flux;
  }
  return sum;
}`;

// thin: share that shines through a leaf or a cloth from behind.
function enclose(shader,thin,house) {
  Object.assign(shader.uniforms,light);
  // A swipe opens a lane in a haystack or a row of green leaves. The
  // falloff is in the opening frame, not screen space, so both eyes see
  // the same parting and the surrounding wall stays where it was.
  shader.vertexShader='uniform mat4 sill; uniform vec4 rake; varying vec3 vNook;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    vNook=(sill*modelMatrix*vec4(transformed,1.)).xyz;
    ${thin>=.6?`if(rake.w>0.){
      vec3 delta=vNook-rake.xyz;
      float sweep=rake.w*(1.-smoothstep(.12,.55,length(delta.xy)))*(1.-smoothstep(.24,.78,abs(delta.z)));
      vec3 shift=vec3(delta.xy,0.)*(sweep/max(.047,length(delta.xy)));
      vNook+=shift;
      transformed+=transpose(mat3(sill*modelMatrix))*shift;
    }`:''}
    #include <project_vertex>`);
  // Lamps are known to the house by its fixed furniture. These doors are not
  // part of that; the blade below stands in for the one lamp that matters.
  shader.fragmentShader=`varying vec3 vNook; uniform vec3 cell,span; uniform float ambient,eyeshine,drowned,hour;\n${house?'#define probeCoord(p,c) false\n':''}${shared}${arriving}\n`+shader.fragmentShader
    .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getPointLightInfo( pointLight, geometryPosition, directLight );',
      'getPointLightInfo( pointLight, geometryPosition, directLight );directLight.color*=eyeshine;'))
    .replace('#include <lights_fragment_end>',`
      vec3 nookN=mat3(sill)*inverseTransformDirection(geometryNormal,viewMatrix);
      // One board has a face in here and a face in the weather.
      vec3 beyond=abs(vNook-cell)-span;
      float outside=${house?'0.':'smoothstep(-.004,.009,max(beyond.x,max(beyond.y,beyond.z)))'};
      irradiance*=mix(ambient,1.,outside);radiance*=mix(ambient,1.,outside);
      #include <lights_fragment_end>
      if(outside<1.){
        ReflectedLight weather=reflectedLight;
        vec3 soft=fromOutside(vNook,nookN);
        float amount=length(soft);
        directLight.visible=true;
        if(amount>.0001){
          vec3 dir=soft/amount,seen=mat3(viewMatrix)*(transpose(mat3(sill))*dir);
          directLight.direction=seen;directLight.color=daylight*amount*3.14;
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          reflectedLight.indirectDiffuse+=daylight*amount*material.diffuseContribution*(${thin.toFixed(2)}*max(0.,-dot(nookN,dir))+.07);
        }
        vec3 ray=source.w>0.?source.xyz-vNook:source.xyz;
        float reach2=source.w>0.?dot(ray,ray):1.;
        float pass=1.;
        if(vNook.z<-.004){
          pass=0.;
          if(ray.z>.01){float t=-vNook.z/ray.z;pass=through(vNook.xy+ray.xy*t,.0025+.021*length(ray)*t/max(1.,length(ray)));}
        }
        if(pass>.002){
          vec3 dir=ray*inversesqrt(dot(ray,ray));
          directLight.direction=mat3(viewMatrix)*(transpose(mat3(sill))*dir);
          directLight.color=blade*pass/(source.w>0.?.1+reach2:1.);
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
          reflectedLight.indirectDiffuse+=directLight.color*material.diffuseContribution*${(thin*.32).toFixed(3)}*max(0.,-dot(nookN,dir));
        }
        vec3 back=returned.xyz-vNook;
        float b2=dot(back,back);
        float wrap=.62+.38*dot(nookN,back*inversesqrt(b2+.0001));
        vec3 lent=daylight+blade*.16;lent=mix(vec3(dot(lent,vec3(.3,.6,.1))),lent,.5);
        reflectedLight.indirectDiffuse+=lent*returned.w*wrap*wrap/(.16+b2)*.16*material.diffuseContribution;
        reflectedLight.indirectSpecular+=lent*returned.w*(.4+.6*wrap)/(.16+b2)*.05*material.specularColorBlended;
        reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,weather.directDiffuse,outside);
        reflectedLight.directSpecular=mix(reflectedLight.directSpecular,weather.directSpecular,outside);
        reflectedLight.indirectDiffuse=mix(reflectedLight.indirectDiffuse,weather.indirectDiffuse,outside);
      }`)
    // Stems stand in brown water. What is below the line is seen through it.
    .replace('#include <opaque_fragment>',house?'#include <opaque_fragment>':`
      float sunk=${waterline}-(cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz).y;
      if(sunk>0.){
        float path=length(vViewPosition)*(drowned>.5?1.:sunk/max(.001,sunk+cameraPosition.y-(${waterline})));
        outgoingLight=mix(mix(vec3(.105,.085,.035),vec3(.013,.017,.016),hour),outgoingLight*(drowned>.5?exp(-1.1*sunk):1.),exp(-path*(drowned>.5?1.05:3.4)));
      }else if(drowned>.5)outgoingLight=mix(mix(vec3(.105,.085,.035),vec3(.013,.017,.016),hour),outgoingLight*.35*exp(1.6*sunk),exp(-1.05*length(vViewPosition)));
      #include <opaque_fragment>`);
}

// A clone that is lit from the opening. The original keeps its own look.
function lined(src,house) {
  const m=src.clone();m.defines={...src.defines};
  const paint=src.onBeforeCompile,key=src.customProgramCacheKey();
  const thin={linen:.3,ticking:.22,quilt:.25,husk:.8,chaff:.6,brush:.6,blade:.45,rush:.6,reticella:.6,foliage:.7,tarp:.05}[src.name]??0;
  // A hand parts these in the vertex shader. Nothing else may stand in for them.
  m.userData.pliant=thin>=.6;
  m.onBeforeCompile=(shader,renderer)=>{paint.call(src,shader,renderer);enclose(shader,thin,house);};
  m.customProgramCacheKey=()=>`${key}/nook${thin}${house?'h':''}`;
  return m;
}

const loader=new T.TextureLoader(), pending=[];
function scan(name,srgb,repeat=[1,1]) {
  const t=loader.load(assetURL(`/interior/den-${name}.webp`));
  if(srgb) t.colorSpace=T.SRGBColorSpace;
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.repeat.set(...repeat);
  pending.push(t);
  return t;
}
// B of the relief pack is the light that is left in a crack. Within half a
// metre the same scan is read once more at the width of a single fibre.
function close(shader) {
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <map_fragment>',`#include <map_fragment>
      vec3 pack=texture2D(normalMap,vNormalMapUv).xyz;
      float near=1.-smoothstep(.22,.8,length(vViewPosition));
      vec3 fine=near>0.?texture2D(normalMap,vNormalMapUv*vec2(3.1,2.7)+.37).xyz:vec3(.5,.5,.8);
      float pit=pack.z*1.25,hair=fine.z*1.25-1.;
      diffuseColor.rgb*=(.42+.58*pit)*(1.+.42*near*hair);`)
    .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.28*(1.-pit)-.12*near*hair,.2,1.);`)
    .replace('#include <normal_fragment_maps>',`
      vec2 slope=(pack.xy*2.-1.)*normalScale+near*.55*(fine.xy*2.-1.)*normalScale;
      normal=normalize(tbn*vec3(slope,1.));`);
}
function scanned(name,repeat,relief,opts={}) {
  const m=new T.MeshStandardMaterial({map:scan(name,true,repeat),normalMap:scan(name+'-n',false,repeat),
    normalScale:new T.Vector2(relief,relief),vertexColors:true,roughness:.84,...opts});
  m.onBeforeCompile=close;m.customProgramCacheKey=()=>'close';
  return m;
}
// Oil paint on the same boards: it fills the grain, chalks, and lifts off in
// flakes along the cracks and wherever hands have been.
function painted(wood) {
  const m=wood.clone();
  m.normalScale=new T.Vector2(.75,.75);m.roughness=.62;
  m.onBeforeCompile=shader=>{
    close(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      float body=dot(texture2D(map,vMapUv).rgb,vec3(1./3.))/.3;
      float broad=texture2D(map,vMapUv*vec2(.7,.31)+.13).g/.3-1.;
      float bare=smoothstep(.30,.12,pit*.62+.22*body+.10*broad);
      vec3 coat=vColor.rgb*(.93+.10*(body-1.)+.09*broad)*(.72+.28*smoothstep(.3,.9,pit));
      diffuseColor.rgb=mix(coat,vec3(.115,.072,.045)*body,bare);`);
  };
  m.customProgramCacheKey=()=>'painted';
  return m;
}
// Duck canvas dressed with wax: dull where it hangs, greasy where it was folded.
function waxed(linen,wear) {
  const m=new T.MeshStandardMaterial({map:linen.map,normalMap:linen.normalMap,normalScale:new T.Vector2(.34,.34),vertexColors:true,roughness:.5,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.wear={value:wear};
    shader.fragmentShader='uniform sampler2D wear;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 film=texture2D(wear,vMapUv*.21).rg-.5,rub=texture2D(wear,vMapUv*.83+.31).rg-.5;
        float weave=texture2D(map,vMapUv*2.3).g-.72;
        float cracked=smoothstep(.02,.30,rub.g+.4*film.r);
        diffuseColor.rgb*=1.+.5*film.x+.4*rub.y+1.1*weave+cracked*vec3(.34,.32,.27);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.46+.5*rub.x-.45*film.y+.34*cracked,.24,.93);`);
  };
  m.customProgramCacheKey=()=>'waxed';
  return m;
}

// Herringbone ticking, blue on ecru, with the tide marks of forty years.
function striped(linen,wear) {
  const m=new T.MeshStandardMaterial({map:linen.map,normalMap:linen.normalMap,normalScale:new T.Vector2(.6,.6),vertexColors:true,roughness:.94,side:T.DoubleSide});
  m.onBeforeCompile=shader=>{
    shader.uniforms.wear={value:wear};
    shader.fragmentShader='uniform sampler2D wear;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 cloth=vMapUv;float edge=fwidth(cloth.x)*.7+.0002,at=mod(cloth.x,.031);
      float weave=texture2D(map,cloth*3.1).g/.74;
      float dyed=smoothstep(.0045+edge,.0045-edge,abs(at-.0055))+.8*smoothstep(.0009+edge,.0009-edge,abs(at-.0145))+.8*smoothstep(.0009+edge,.0009-edge,abs(at-.019))+.8*smoothstep(.0009+edge,.0009-edge,abs(at-.0235));
      vec2 stain=texture2D(wear,cloth*.31).rg-.5;
      vec3 ecru=vec3(.50,.43,.32)*(1.+.7*stain.x+.4*stain.y);
      diffuseColor.rgb*=mix(ecru,vec3(.085,.115,.17),.82*min(1.,dyed))*weave*(1.-.55*smoothstep(.13,.21,stain.x));`);
  };
  m.customProgramCacheKey=()=>'striped';
  return m;
}

// Registered once with the house's own finishes; refuges outside inherit them.
function closeups(mats) {
  if(mats.wood) return mats;
  // Two board faces of 15 x 60 cm share a sheet. The other scans repeat in metres.
  mats.wood=scanned('wood',[1,1],1.5);
  mats.paint=painted(mats.wood);
  mats.rot=scanned('rot',[1/.45,1/.9],1.9,{roughness:.93});
  // Closed slabs are seen from one side at a time; thin brackets from both.
  mats.shelf=mats.rot.clone();mats.shelf.side=T.DoubleSide;
  mats.shelf.onBeforeCompile=close;mats.shelf.customProgramCacheKey=()=>'close';
  mats.crust=scanned('bark',[2,2],1.8,{roughness:.92});
  mats.cut=scanned('rings',[1,1],1.35,{roughness:.86});
  mats.brush=new T.MeshStandardMaterial({map:scan('brush',true),alphaTest:.42,side:T.DoubleSide,vertexColors:true,roughness:.78});
  // Cane, sedge, reed: no scan needed at the width of a finger, only a skin
  // that is waxy outside, ribbed along the stem, and lets some light through.
  mats.blade=new T.MeshStandardMaterial({vertexColors:true,roughness:.52,map:mats.wood.map,normalMap:mats.wood.normalMap,normalScale:new T.Vector2(.14,.14)});
  mats.blade.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','float grain=texture2D(map,vMapUv*vec2(1.,.6)).g/.3;diffuseColor.rgb*=.62+.38*grain;');
  };
  mats.blade.customProgramCacheKey=()=>'blade';
  mats.quilt=new T.MeshStandardMaterial({map:scan('quilt',true,[1/1.2,1/.6]),vertexColors:true,side:T.DoubleSide,roughness:.94});
  mats.mattress=striped(mats.linen,mats.paper.map);
  mats.tarp=waxed(mats.linen,mats.paper.map);
  for(const id of Object.keys(mats)) if(mats[id].isMaterial&&!mats[id].name) mats[id].name=id;
  return mats;
}

const dens=new Map(), parts=[];
const liners=new WeakMap();
function lining(k) {
  const mats=closeups(k.mats);
  if(!liners.has(mats)) {
    const own={};
    liners.set(mats,new Proxy(mats,{
      get:(from,id)=>{
        const src=from[id];
        if(!src?.isMeshStandardMaterial||src.transparent) return src;
        src.name||=id;
        return own[id]??=lined(src,!!k.house);
      },
      set:(from,id,value)=>{from[id]=value;return true;}
    }));
  }
  return liners.get(mats);
}

// Build with the lining's materials. Beyond `range` nobody can look in, so it is
// not drawn. Infinity: the place itself, also seen from across the farm. With
// `detail` it is built twice; beyond that many metres plain shapes stand in for
// it, in the picture as well as in the shadow passes.
export function within(k,hide,range,build,{cast=true,moving=false,part='',detail=range===Infinity?14:0}={}) {
  const mats=k.mats;
  k.mats=lining(k);
  const group=k.cluster(`${hide.id}.nook${part}`,0,build,moving);
  k.mats=mats;
  const box=new T.Box3().setFromObject(group);
  for(const mesh of group.children) {
    mesh.castShadow&&=cast;mesh.renderOrder=-3;
  }
  const entry={group,box,range:detail||range,id:hide.id,far:null,reach:range};
  parts.push(entry);
  if(detail) {
    const seed=k.seed;
    distant(true);k.mats=lining(k);
    entry.far=k.cluster(`${hide.id}.far${part}`,0,()=>build(true));
    k.mats=mats;distant(false);
    // Whatever is built after this must not notice.
    k.seed=seed;
    for(const mesh of entry.far.children) mesh.renderOrder=-3;
  }
  return group;
}

// gaps: {x,y,w,h,lean,wave,slats} in the current frame, on the plane z.
// room: x0,x1,y0,y1,z0,z1 of the space behind it, up to the middle of its walls.
// airy: no walls at all, only stems.
export function opening(k,hide,z,gaps,{glow=1,tint=0xffffff,stays=.5,bounce=[0,-.2,-.5],ambient=.05,cold=1,sun=0,reveal=0,airy=false,room=[-1,1,-1,2,-1,0]}={}) {
  const frame=k.frame.clone().multiply(still.identity().setPosition(0,0,z));
  dens.set(hide.id,{hide,frame,inverse:frame.clone().invert(),gaps,glow,tint:new T.Color(tint),stays,bounce,ambient,cold,sun,reveal,airy,
    cell:room.filter((_,i)=>i%2===0).map((v,i)=>(v+room[i*2+1])/2-(i===2?z:0)),span:[0,2,4].map(i=>(room[i+1]-room[i])/2),
    house:k.house,space:k.space,centre:k.point(gaps[0].x,gaps[0].y,z),out:new T.Vector3(frame.elements[8],0,frame.elements[10]),part:0,shift:0});
}
// Leaves torn aside: the first opening grows with them.
export function widen(id,by,shift=0) {
  const den=dens.get(id);
  if(den){den.part=by;den.shift=shift;}
}

const lamp=new T.Vector3(), probe=new T.Vector3(), warm=new T.Color(1,.382,.128), mains=new T.Color(1,.68,.43);
// The strongest bulb with a clear line to the opening. Asked once per visit.
function brightest(den) {
  const {space,centre,out}=den;
  let best=null,most=.004;
  probe.copy(centre).addScaledVector(out,.16);
  for(const l of space.lights) {
    lamp.set(l.x,l.y,l.z);
    const d2=lamp.distanceToSquared(probe),fall=1-d2/(l.range*l.range);
    if(fall<=0||lamp.sub(probe).dot(out)<.02) continue;
    const flux=l.power*fall*fall/(.3+d2);
    if(flux<most||space.ray(probe,l)*Math.sqrt(d2)<Math.sqrt(d2)-.24) continue;
    best=l;most=flux;
  }
  return best;
}

const wash=new T.Color(), bulb=new T.Color();
function pose(den,view) {
  const {gaps,edges,sill,daylight,blade,source,returned,ambient}=light;
  sill.value.copy(den.inverse);
  light.reveal.value=den.reveal;
  for(let i=0;i<most;i++) {
    const g=den.gaps[i];
    if(!g){gaps.value[i].set(0,0,0,0);continue;}
    gaps.value[i].set(g.x+(i?0:den.shift),g.y,g.w/2+(i?0:den.part),g.h/2);
    edges.value[i].set(g.lean??0,g.wave??0,g.waves??9,g.slats??0);
  }
  const dark=smooth(.3,.9,view.night);
  // A muzzle in the opening takes the light away before it is recognised.
  const p=view.hunter,near=p?Math.hypot(p.x-den.centre.x-den.out.x*.5,p.z-den.centre.z-den.out.z*.5):9;
  const clear=1-.7*smooth(1.3,.55,near)*(p&&Math.abs(p.y-den.centre.y)<2?1:0);
  if(den.house) {
    if(den.asked!==view.hide){den.asked=view.hide;den.lamp=brightest(den);}
    const l=den.lamp;
    const live=l?(l.oil?.35:.31*(1-smooth(.9,1,view.night)+view.dawn)):0;
    bulb.copy(l?.oil?warm:mains).multiplyScalar(live*(l?.power??0));
    // The room itself: walls that the lamps have already warmed, and the window.
    daylight.value.setRGB(.30,.27,.235).multiplyScalar(1-dark).add(wash.setRGB(.017,.025,.036).multiplyScalar(dark*den.cold));
    if(l) {
      lamp.set(l.x,l.y,l.z);
      const d2=lamp.distanceToSquared(den.centre);
      daylight.value.add(wash.copy(bulb).multiplyScalar(.62/(1.1+d2)));
      lamp.applyMatrix4(den.inverse);source.value.set(lamp.x,lamp.y,lamp.z,1);
    }
    blade.value.copy(bulb).multiplyScalar(2.4*clear);
  } else {
    daylight.value.setRGB(1.32,1.05,.78).multiply(den.tint).multiplyScalar(1-dark).add(wash.setRGB(.10,.15,.215).multiplyScalar(dark*den.cold));
    // Low sun, later the moon, straight in through the same gaps.
    lamp.copy(view.sun).transformDirection(den.inverse);source.value.set(lamp.x,lamp.y,lamp.z,0);
    if(lamp.z<=.01) blade.value.setRGB(0,0,0);
    else if(view.night>.56) blade.value.setRGB(.27,.47,.77).multiplyScalar(.6*den.sun*smooth(.56,.94,view.night));
    else blade.value.setRGB(1,.53,.2).multiplyScalar(4.4*den.sun*(1-view.night/.56)*clear);
  }
  daylight.value.multiplyScalar(den.glow*clear);
  light.cell.value.fromArray(den.cell);
  // A stand of reeds has no inside until somebody is in it.
  if(den.airy&&view.hide!==den.hide.id) light.span.value.setScalar(-1);else light.span.value.fromArray(den.span);
  returned.value.set(...den.bounce,den.stays);
  ambient.value=den.ambient;
}

// Lint and flour dust. Each speck is as bright as the light at its place.
function motes() {
  const n=170,pos=new Float32Array(n*3),seed=new Float32Array(n);
  for(let i=0,s=7;i<n;i++) {
    const r=()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
    pos.set([r()-.5,r()-.5,r()],i*3);seed[i]=r();
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('seed',new T.BufferAttribute(seed,1));
  const clock={value:0},scale={value:900};
  const points=new T.Points(g,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{...light,clock,scale},
    vertexShader:`${shared}${arriving}
      uniform float clock,scale;attribute float seed;varying vec3 tone;
      void main(){
        float t=clock*(.5+seed)+seed*91.;
        vec3 p=vec3(position.x*1.1,position.y*1.2+.05,-.02-position.z*.75);
        p+=vec3(sin(t*.31+seed*40.),sin(t*.23+seed*17.)*1.4,sin(t*.27+seed*63.))*.045;
        vec3 ray=source.w>0.?source.xyz-p:source.xyz;
        float hit=ray.z>.01?through(p.xy-ray.xy*p.z/ray.z,.012):0.;
        vec4 q=modelViewMatrix*vec4(p,1.);
        float d=-q.z,size=.0009+.0016*seed*seed;
        tone=(daylight*(length(fromOutside(p,vec3(0.)))*4.+.012)+blade*hit*(source.w>0.?.3/(.1+dot(ray,ray)):.09))*smoothstep(.07,.19,d);
        gl_Position=projectionMatrix*q;
        float px=scale*size/max(.05,d);
        tone*=min(1.,px*px/4.);
        gl_PointSize=clamp(px,2.,11.);
      }`,
    fragmentShader:`varying vec3 tone;
      void main(){
        float r=length(gl_PointCoord-.5);
        gl_FragColor=vec4(tone*smoothstep(.5,.12,r)*.75,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`}));
  points.frustumCulled=false;points.matrixAutoUpdate=false;points.renderOrder=2;
  // The scans of a place nobody has entered yet would be uploaded in the frame
  // in which the door closes. Send one per frame from the first picture on.
  points.onBeforeRender=renderer=>{
    const i=pending.findIndex(t=>t.image?.complete&&t.image.naturalWidth);
    if(i>=0) renderer.initTexture(pending.splice(i,1)[0]);
    scale.value=renderer.getDrawingBufferSize(buffer).y*.85;
  };
  return {points,clock};
}
const buffer=new T.Vector2();

let dust;
export function nooks(group) {
  dust=motes();
  group.add(dust.points);
  let active=null;
  return view=>{
    for(const {group,box,range,id,far,reach} of parts) {
      const away=box.distanceToPoint(view.eye);
      group.visible=view.hide===id||away<range;
      if(far) far.visible=!group.visible&&away<reach;
    }
    let den=dens.get(view.hide);
    if(!den) {
      // From outside: whichever dark hole he is standing in front of.
      let best=36;
      for(const d of dens.values()) {
        const near=d.centre.distanceToSquared(view.eye);
        if(near<best){best=near;den=d;}
      }
    }
    const {points,clock}=dust;
    light.rake.value.w=0;
    const inside=den&&den.hide.id===view.hide;
    points.geometry.setDrawRange(0,inside&&den.hide.kind!=='reed'?170:0);
    if(!den) return;
    if(den!==active&&active) active.asked=undefined;
    active=den;
    pose(den,view);
    const rake=inside&&den.hide.kind==='hay'&&view.gripAge>=0;
    if(rake){
      const p=probe.copy(den.hide.slit).applyMatrix4(den.inverse),t=view.gripAge;
      light.rake.value.set(p.x,p.y,p.z,.074+.103*smooth(0,.13,t)-.062*smooth(.19,.34,t)+.064*smooth(.35,.48,t));
    }
    light.eyeshine.value=inside?.3:1;
    clock.value=view.time;light.hour.value=smooth(.3,.85,view.night);light.drowned.value=+(view.eye.y<-.64);
    if(inside&&!points.matrix.equals(den.frame)) {points.matrix.copy(den.frame);points.matrixWorldNeedsUpdate=true;}
  };
}
