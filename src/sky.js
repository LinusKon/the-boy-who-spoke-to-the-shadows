import * as T from 'three';
import {assetURL} from './assets.js';
import {smooth, mix, clamp, damp} from './rules.js';
import {sunLayer,torchLayer} from './sunlight.js';
import {lampAngle,lampRange} from './cell.js';

const vertexShader=`
varying vec3 vWorld;
void main() {
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  vec4 p=projectionMatrix*viewMatrix*vec4(vWorld,1.);
  gl_Position=p.xyww;
}`;
const fragmentShader=`
uniform sampler2D panorama;
uniform float night, morning, elevation;
uniform vec3 moon, horizon;
varying vec3 vWorld;
const float PI=3.14159265;
float hash(vec2 cell){
  vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z);
}
float mare(vec2 p,vec2 at,float tight){p-=at;return exp(-tight*dot(p,p));}
void main() {
  vec3 d=normalize(vWorld-cameraPosition);
  vec2 west=normalize(vec2(-.96,-.25))*(1.-2.*morning);
  float lat=asin(clamp(d.y,-1.,1.));
  float lon=atan(west.x*d.z-west.y*d.x,dot(d.xz,west));
  float mapped=lat+(.230-elevation)*(1.-smoothstep(.25,1.54,lat));
  vec2 uv=vec2(.59888 + lon/(2.*PI), 1.-(.5-mapped/PI)*2048./1088.);
  // Unwrapped texture gradients prevent a visible mip seam at the back.
  vec2 du=dFdx(uv),dv=dFdy(uv); du.x-=floor(du.x+.5); dv.x-=floor(dv.x+.5);
  vec3 hdr=max(vec3(.0),exp2(7.*(textureGrad(panorama,uv,du,dv).rgb-.21176))-.45);
  float intensity=dot(hdr,vec3(.30,.57,.13));
  float low=exp(-2.3*max(lat,.0));
  vec3 amber=mix(vec3(1.72,.74,.29),vec3(1.59,.82,.56),morning);
  vec3 clouds=pow(hdr,vec3(1.25))*.305 * mix(vec3(.48,.75,1.12),amber,low);
  // Even the sky opposite the sun has a rose band above the earth's shadow.
  clouds+=vec3(.27,.082,.059)*low*exp(-3.*abs(lat-.18));
  clouds*=mix(vec3(1.),vec3(1.08,.61,.49),smoothstep(0.,.48,night));
  float darkness=smoothstep(.14,.91,night);
  vec3 noon=clouds*(1.-darkness);
  float sep=length(moon-d);
  float soft=fwidth(sep);
  vec3 skyN=vec3(0.);
  if(darkness>0.){
    // Low cumulus drifts in with the dark. It comes from the same photograph,
    // turned so that the moon stands in a gap beside its brightest bank. Colour,
    // not luminance, separates cloud from sky: the sunset must not shine again.
    vec2 low2=vec2(uv.x-.0365,1.-(.5-(.62*max(lat,0.)+.075)/PI)*2048./1088.);
    vec3 bank=max(vec3(.02),exp2(7.*(textureGrad(panorama,low2,du,dv*.62).rgb-.21176))-.45);
    float cover=smoothstep(.74,1.17,bank.r/bank.b);
    skyN=vec3(.005,.010,.021)*(.45+.73*low)*(.63+.52*cover);
    // The aureole lights the thin rims from behind; the thick hearts stay slate.
    float rim=cover*(1.-.72*cover);
    skyN+=vec3(.081,.111,.137)*((.24+.5*cover)*exp(-6.2*sep)+(.3+2.6*rim)*exp(-15.*sep)+exp(-63.*sep)*2.1);
    skyN+=vec3(.032,.041,.051)*rim*exp(-1.9*sep);
    if(sep<.0104){
      // A degree-wide disc with its grey maria, veiled by passing cloud.
      vec3 mx=normalize(cross(vec3(0.,1.,0.),moon)),my=cross(moon,mx);
      vec2 m=vec2(dot(d,mx),dot(d,my))/.0089;
      float maria=mare(m,vec2(-.31,.36),7.)*.52+mare(m,vec2(.17,.41),13.)*.47
        +mare(m,vec2(.41,.09),12.)*.45+mare(m,vec2(-.55,-.06),9.)*.38-mare(m,vec2(-.09,-.63),60.)*.24;
      float limb=sqrt(max(0.,1.-dot(m,m)));
      skyN+=vec3(1.02,1.16,1.19)*(.66+.34*limb)*(1.-maria)*(1.-.45*cover)*(1.-smoothstep(.0089-soft,.0089+soft,sep));
    }
    vec2 st=vec2(atan(d.x,d.z),lat)*173.;
    float spark=hash(floor(st));
    float star=1.-smoothstep(.035,.20,length(fract(st)-.5));
    skyN+=vec3(.8,.88,1.)*star*smoothstep(.985,.999,spark)*(1.-cover)*smoothstep(.05,.43,lat);
  }
  vec3 twilight=vec3(.17,.087,.145)*4.*darkness*(1.-darkness)*low;
  vec3 col=noon+skyN*darkness+twilight;
  col=mix(horizon,col,smoothstep(-.09,.08,d.y));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

// An old bulb and a ribbed, slightly off-centre reflector, not a white circle.
function reflector(){
  const n=256, data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*2/n-1.023,v=y*2/n-1,r=Math.hypot(u,v);
    const theta=Math.atan2(v,u);
    const r2=r*(1+.009*Math.cos(theta*6)+.004*Math.sin(theta*13));
    // Decades of handling have dulled the pressed ribs. The rim still gathers
    // light, but unevenly round the dish; most of it spreads as a soft skirt.
    const hub=Math.exp(-(r2**2.65)*27),edge=Math.exp(-((r2-.64)**2)*430)*(1+.42*Math.cos(theta*2+.7));
    const lamp=.073+.825*hub+.0155*edge+.022*Math.exp(-((r2-.32)**2)*190)+.0125*Math.exp(-((r2-.34)**2)*17);
    const rings=.0036*Math.sin(88*r2)+.0025*Math.cos(171*r2)+.003*Math.sin(theta*78);
    const i=(y*n+x)*4;
    data[i]=255*(lamp+rings);data[i+1]=data[i]*(.96-r*.12);data[i+2]=data[i]*(.90-r*.21);data[i+3]=255;
  }
  const map=new T.DataTexture(data,n,n);
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function skylight(image){
  // The same photograph in the reflection probe, in linear HDR. A broken
  // tree line creates dark, interrupted reflections on polished wood and tin.
  const w=256,h=128,c=document.createElement('canvas');c.width=w;c.height=68;
  const ctx=c.getContext('2d');ctx.drawImage(image,0,0,w,68);
  const {data:photo}=ctx.getImageData(0,0,w,68);
  const data=new Uint16Array(w*h*4),{toHalfFloat:f}=T.DataUtils;
  const scatter=[.65,.76,.97],horizon=[1.52,.81,.44];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const at=4*(w*y+x), a=x/w*Math.PI*2,b=y/h;
    const edge=.527+.034*Math.sin(a*7)+.021*Math.sin(a*19)+.009*Math.sin(a*33)+.007*Math.sin(a*125);
    const lower=b<edge;
    const skyIndex=(Math.min(67,h-1-y)*w+Math.floor((x+.557*w)%w))*4;
    const k=Math.exp(-8*Math.max(0,b-.5));
    for(let ch=0;ch<3;ch++){
      const radiance=Math.pow(2,7*(photo[skyIndex+ch]-54)/255)-.45;
      const light=lower?.033*(1+.5*Math.sin(a*15)):.48*clamp(radiance,0,27)*mix(scatter[ch],horizon[ch],k);
      data[at+ch]=f(light);
    }
    data[at+3]=f(1);
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.HalfFloatType);
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true;
  return tex;
}

function midges(scene){
  const verts=[],seed=[];
  for(let i=0;i<940;i++){
    verts.push(Math.random()*30,Math.random()*5.5,Math.random()*30);
    seed.push(Math.random());
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,1));
  const uniforms={timer:{value:0},night:{value:0},beam:{value:0},aim:{value:new T.Vector3()},origin:{value:new T.Vector3()},indoors:{value:0}};
  const points=new T.Points(g,new T.ShaderMaterial({
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float timer,night,beam,indoors;
      uniform vec3 aim,origin;
      attribute float seed;
      varying vec3 vGlow;
      void main(){
        float t=timer*(.6+seed)+seed*161.;
        vec3 p=position;
        p.xz=mod(p.xz-cameraPosition.xz+15.,30.)+cameraPosition.xz-15.;
        p+=sin(vec3(t*.93,t*1.1,t*.62)+seed*17.)*.17;
        float d=length(p-cameraPosition);vec3 v=p-origin;
        float pulse=pow(max(.0,sin(t*.85)),1.7);
        bool fire=seed>.91&&indoors<.5;
        float glint=beam*smoothstep(.94,.985,dot(normalize(v),aim))/(1.+.1*dot(v,v));
        vec3 lights=vec3(.96,.64,.28)*glint;
        if(fire)lights+=vec3(.98,.88,.22)*pulse*(.35+night*.65);
        lights+=vec3(.52,.31,.12)*pulse*(1.-night)*.36;
        vGlow=lights*(1.-smoothstep(6.,14.,d))*smoothstep(.22,.60,d);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        gl_PointSize=clamp((fire?37.:7.)/max(.3,d),1.8,21.);
      }`,
    fragmentShader:`
      varying vec3 vGlow;
      void main(){float r=length(gl_PointCoord-.5);
      gl_FragColor=vec4(vGlow,exp(-r*14.)*1.4);
      #include <colorspace_fragment>
      }`
  }));points.frustumCulled=false;scene.add(points);
  return uniforms;
}

export async function makeSky(scene,space){
  const panorama=await new T.TextureLoader().loadAsync(assetURL('/sky/scythian.webp'));
  panorama.wrapS=T.RepeatWrapping;
  const moon=new T.Vector3(.34,.54,-.77).normalize(), sun=new T.Vector3();
  const sky={panorama:{value:panorama},night:{value:0},morning:{value:0},elevation:{value:0},moon:{value:moon},horizon:{value:new T.Color()}};
  const dome=new T.Mesh(new T.SphereGeometry(400,16,12),new T.ShaderMaterial({uniforms:sky,vertexShader,fragmentShader,side:T.BackSide,depthWrite:false}));
  dome.renderOrder=999;dome.position.set(133,0,78);dome.frustumCulled=false;scene.add(dome);
  scene.fog=new T.FogExp2(0xffdbba,.006);
  // PMREM needs float colour attachments. Without them the hemisphere takes over.
  if(scene.userData.hdr)scene.environment=skylight(panorama.image);
  const hemi=new T.HemisphereLight(0xffefde,0x806843,1);
  const key=new T.DirectionalLight();
  key.name='Sun & Moon'; key.castShadow=true;
  key.shadow.autoUpdate=false;key.shadow.needsUpdate=true;
  key.shadow.mapSize.set(4096,3072);
  key.shadow.camera.layers.enable(sunLayer);
  Object.assign(key.shadow.camera,{left:-47,right:47,top:30,bottom:-18,near:2,far:450});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.012;key.shadow.bias=-.000059/2;key.shadow.radius=1.15;
  const torch=new T.SpotLight(0xf7f8ff,0,lampRange,lampAngle(false,0),.31,1.28);
  torch.castShadow=true;torch.shadow.mapSize.set(768,768);torch.map=reflector();
  torch.shadow.autoUpdate=false;torch.shadow.needsUpdate=true;torch.shadow.camera.near=.09;
  torch.shadow.camera.layers.enable(torchLayer);
  torch.shadow.bias=-.00012;torch.shadow.normalBias=.009;torch.shadow.radius=1;
  scene.add(hemi,key,key.target,torch,torch.target);
  const motes=midges(scene), lamps=[];
  for(let i=0;i<2;i++){
    const light=new T.PointLight(0xffad68,0,2); scene.add(light);lamps.push(light);
  }
  let shadowDelay=0,filterAt=-1,focus=0,exposure=1,glare=1;
  const right=new T.Vector3(),vertical=new T.Vector3(),bearing=new T.Vector3();
  const centre=new T.Vector3(187,1,84),follow=new T.Vector3(Infinity,0,0);
  let doorMoving=false;
  function daylight(dt,view,g){
    const {eye}=view,{shadow}=key,{camera,mapSize}=shadow;
    const moving=space.doors.some(d=>d.amount!==+d.open);
    const hinge=doorMoving||moving;doorMoving=moving;
    shadowDelay-=dt;
    view.sunFrustum=null;
    // The sun's elevation changes through dusk and dawn. Between landscape
    // passes, keep both its direction and the corresponding map together.
    const turn=bearing.distanceToSquared(sun);
    const travel=(follow.x-eye.x)**2+(follow.z-eye.z)**2;
    if(!hinge&&turn<.00025**2&&travel<4&&shadowDelay>0&&g.cut<=0)return;
    shadowDelay=view.speed>.1?.12:.28;
    if(turn||travel>=4){
      if(travel>=4)follow.set(eye.x,1,eye.z);
      bearing.copy(sun);
      right.set(sun.z,0,-sun.x).normalize();
      vertical.crossVectors(sun,right);
      const dx=(camera.right-camera.left)/mapSize.x,dy=(camera.top-camera.bottom)/mapSize.y;
      // Lock the grid to light-space texels, not world-space metres. Keep
      // the depth interval fixed across the farm, including the far bank.
      key.target.position.copy(sun).multiplyScalar(centre.dot(sun))
        .addScaledVector(right,Math.round(follow.dot(right)/dx)*dx)
        .addScaledVector(vertical,Math.round(follow.dot(vertical)/dy)*dy);
      key.position.copy(key.target.position).addScaledVector(sun,226);
      key.target.updateMatrixWorld();key.updateMatrixWorld();shadow.updateMatrices(key);
      view.sunFrustum=shadow.getFrustum();
    }
    shadow.needsUpdate=true;
  }
  const tracked=[],anchor=new T.Vector3(Infinity,0,0);
  const tint=new T.Color(),fogColor=new T.Color();
  function lanterns(t,game,eye,night){
    if(t>=filterAt||t<filterAt-.3||anchor.distanceToSquared(eye)>1.44){
      tracked.length=0;
      for(const lamp of space.lights){
        if(lamp.baked)continue;
        const d=eye.distanceTo(lamp);
        if(d>lamp.range+12)continue;
        // Do not light a hallway from a floor above, or a porch through a wall.
        const blocked=space.ray(eye,lamp)<.92;
        lamp.rank=d+Math.abs(eye.y-lamp.y)*1.35+(blocked?8:0);
        lamp.factor=blocked?.16:1;tracked.push(lamp);
      }
      tracked.sort((a,b)=>a.rank-b.rank);
      anchor.copy(eye);filterAt=t+.24;
    }
    for(let i=0;i<lamps.length;i++){
      const light=lamps[i],lamp=tracked[i];
      if(!lamp){light.intensity=0;continue;}
      light.color.setHex(lamp.color);light.position.copy(lamp);light.distance=lamp.range;
      const flicker=1+.024*Math.sin(37*t+lamp.x)*Math.sin(t*8.94);
      light.intensity=lamp.power*lamp.factor*(1.-.86*night)*flicker;
    }
    const age=game.time-game.gun.fireAt;
    if(age<.19){
      const l=lamps[1];l.position.copy(torch.position);l.distance=18;
      l.color.setHex(0xffb85c);l.intensity=720*Math.exp(-34*age);
    }else if(game.flash){
      const l=lamps[1];l.position.copy(game.flash.at);l.position.y+=.53;l.distance=15;
      l.color.setHex(0xfff6dd);l.intensity=265*Math.exp(-(game.time-game.flash.time)*10);
    }else if(game.attack>0){
      // Keep the light *behind* the face-to-eye contact plane for every
      // direction of attack. A world-X offset can enter the creature's
      // nose at impact and turn individual triangles pitch black.
      const l=lamps[1],a=game.caughtIn?game.caughtIn.yaw+Math.PI:game.hunter.yaw,x=Math.sin(a),z=Math.cos(a);
      l.position.set(eye.x-.127*x-.152*z,eye.y-.052,eye.z-.127*z+.152*x);
      l.distance=2.9;l.color.setHex(game.lamp?0xffeddf:0xd7e6ff);
      l.intensity=(.92+.83*(1-smooth(.74,.94,game.attack)))*(1-.46*smooth(.948,1,game.attack));
      if(game.caughtUnder){
        // A cold rim coming down through the broken surface. Keep it
        // off the reed and out of the plunging palm.
        l.position.set(eye.x-.31*z,eye.y+.35,eye.z+.31*x);
        l.color.setHex(0xa5daef);l.intensity=.52;
      }
    }else if(game.cellTime>=0){
      // Only the gloves are close enough to catch this cold return.
      const l=lamps[1];l.position.copy(eye);l.position.y+=.23;l.distance=.94;
      l.color.setHex(0xabcaff);l.intensity=.21*night;
    }else if(game.hidden&&night>0){
      // The eye adapts to the black. A very local bounce picks out edges
      // of the straw and glances off wet teeth without lighting the room.
      const l=lamps[1];l.position.copy(eye);l.position.y-=.105;l.distance=2.9;
      l.color.setHex(0x97b5bd);l.intensity=(game.hidden.kind==='closet'?.042:.017)*night;
      if(game.hidden.kind==='closet'){
        // A short, cool return OUTSIDE the crack. A passing profile
        // catches an edge of light; the back wall and the inside stay dark.
        const slit=game.hidden.slit,eyelet=game.hidden.eye,w=lamps[0];
        w.position.subVectors(slit,eyelet);w.position.y=0;w.position.normalize();
        const a=w.position.x,b=w.position.z;
        w.position.set(slit.x+2.37*a-.47*b,slit.y+.68,slit.z+2.37*b+.47*a);
        w.color.setHex(0xbac7dd);w.distance=2.37;
        w.intensity=1.44*night*(1-smooth(.17,.49,eye.distanceTo(eyelet)));
      }
      if(game.hunter.pry>0){
        // The growing aperture admits more of the room’s cold return.
        // Sweep it across the teeth, into the same corner as the bite light.
        const k=smooth(.48,.98,game.hunter.pry),a=game.hunter.yaw;
        l.position.x-=k*(.127*Math.sin(a)+.152*Math.cos(a));
        l.position.z+=k*(.152*Math.sin(a)-.127*Math.cos(a));
        l.color.lerp(tint.setHex(0xd7e6ff),k);l.intensity+=1.335*k;
      }
    }
  }

  // The patch struck by the old flashlight is itself an area light. Trace
  // the central lobe against actual leaves, walls and the floor; never
  // pin the return to the camera (especially with a hand-held light in XR).
  const bounce=new T.Vector4(),beam=new T.Vector4(),hit=new T.Vector3();
  function throwOf(start,dir){
    const d=8*space.ray(start,hit.copy(start).addScaledVector(dir,8));
    if(dir.y>-.02)return d;
    const floor=(space.level(start.x,start.z,start.y)-start.y)/dir.y;
    return floor>0?Math.min(d,floor):d;
  }
  function returnLight(dt,indoors,start,dir,d){
    if(!indoors||!torch.intensity){bounce.w=0;return;}
    // A broad source has no hot spot at its origin. Its reach contracts
    // with the hotspot as the lens is focused. Fade into open thresholds.
    const radius=.16+.38*d*torch.angle;
    hit.copy(start).addScaledVector(dir,d-.27*radius);
    beam.set(dir.x,dir.y,dir.z,radius);
    const flux=.025*torch.intensity*torch.angle**2*smooth(.06,.4,d)*(1.-smooth(5.2,8,d));
    const ease=bounce.w<.003?1:1-Math.exp(-20*dt);
    bounce.set(mix(bounce.x,hit.x,ease),mix(bounce.y,hit.y,ease),mix(bounce.z,hit.z,ease),mix(bounce.w,flux,ease));
  }

  return {key, torch, sun, bounce, beam, get exposure(){return exposure;},
    update(dt,view,g,lightAt,lightAim){
      const {eye,time:t,night}=view;
      const dark=smooth(.35,.88,night),morning=g.dawn>0;
      sky.night.value=night;sky.morning.value=+morning;
      const alt=(morning?.176:.224)-night*.47;
      sky.elevation.value=alt;
      const isMoon=night>.56;
      if(isMoon)sun.copy(moon);
      else {
        const sign=morning?1:-1;
        sun.set(sign*.96,Math.tan(Math.max(.025,alt)),sign*.25).normalize();
      }
      key.color.setHex(isMoon?0x8eb6e4:morning?0xffdbac:0xffc67d);
      if(!isMoon&&!morning)key.color.lerp(tint.setHex(0xff8452),smooth(.02,.38,night));
      // Take most of the light out of the open sky, not the diffuse fill:
      // moonlit ground should go dark without losing trunks under the canopy.
      key.intensity=isMoon?.102*smooth(.56,.94,night):5.1*smooth(-.035,.14,alt);
      sky.horizon.value.copy(fogColor.setHex(morning?0xe8c1ac:0xe3bd9b).lerp(tint.setHex(0xb99692),smooth(0,.36,night)).lerp(tint.setHex(0x0b1320),dark));
      scene.fog.color.copy(fogColor);scene.fog.density=view.xr?mix(.0085,.011,night):mix(.0055,.008,night);
      hemi.color.setHex(0xdce5fd).lerp(tint.setHex(0x8daabb),dark);
      hemi.groundColor.setHex(0xb59474).lerp(tint.setHex(0x536574),dark);
      hemi.intensity=mix(.43,.071,dark)+(scene.environment?0:mix(.72,.021,dark));
      scene.environmentIntensity=mix(.43,.011,dark);
      scene.environmentRotation.y=morning?Math.PI:0;
      const indoors=!!space.room(eye.x,eye.y,eye.z);
      const lowLight=indoors&&(g.hidden||!g.lamp)&&g.phase!=='caught';
      // Without the HDR pupil (also in XR), retain a fraction of its night
      // adaptation outdoors. Otherwise unlit trunks merge into a black wall.
      const openSky=!indoors&&(view.xr||!scene.userData.hdr)?1+.22*dark:1;
      exposure=damp(exposure,lowLight?mix(1.15,g.hidden?1.36:1.14,dark):openSky,lowLight?1.09:5.9,dt);
      daylight(dt,view,g);
      focus=damp(focus,+g.focus,13,dt);
      const enabled=g.phase==='lost'||g.phase==='caught'?0:g.beam;
      const reach=enabled?throwOf(lightAt,lightAim):8;
      // The pupil closes on a wall at arm's length before it burns out.
      glare=damp(glare,g.hidden?1:Math.min(1,(Math.max(.2,reach)/2.4)**torch.decay),9,dt);
      torch.intensity=enabled*(g.hidden?4.8:glare*(43+119*focus));
      torch.angle=lampAngle(g.hidden,focus);torch.position.copy(lightAt);
      torch.target.position.copy(lightAt).addScaledVector(lightAim,12);
      if(enabled)torch.shadow.needsUpdate=true;
      returnLight(dt,indoors,lightAt,lightAim,reach);
      motes.timer.value=t; motes.night.value=night; motes.indoors.value=+indoors;
      motes.aim.value.copy(lightAim);motes.origin.value.copy(lightAt);motes.beam.value=enabled?1:0;
      lanterns(t,g,eye,dark);
    }
  };
}
