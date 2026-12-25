import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {waterY} from './terrain.js';
import {perch} from '../imprints.js';
import {sunView} from '../sunlight.js';
import {point, radial, random, tau, Batch} from './mesh.js';

// Apply the same optical path to the underside and to submerged objects. The physical
// camera, not the reflection camera below the plane, determines which medium is active.
const immersion=`
  vec3 throughWater(vec3 light,float d,float hour,float immersed) {
    vec3 veil=mix(vec3(.016,.025,.019),vec3(.022,.049,.042),immersed);
    veil=mix(veil,vec3(.0025,.0075,.009),hour);
    // Amber light through tannic shallows gives way to green ambient
    // light as the eye dips out of the direct sun.
    vec3 extinction=mix(vec3(1.37,1.57,1.96),vec3(2.83,2.04,2.24),immersed);
    vec3 transmittance=exp(-d*extinction);
    return veil+(light-veil)*transmittance;
  }`;
// Every wavelet is a weak lens. Together they draw the sun into a net of
// bright threads: two sheets of wandering cells, brightest where the seams of
// both meet. One on average, so that it moves the light and adds none.
const threads=`
  vec2 seat(vec2 cell,float t){
    vec3 q=fract(cell.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return .5+.42*sin(t+6.2831853*fract((q.xx+q.yz)*q.zy));
  }
  float seam(vec2 p,float t){
    vec2 cell=floor(p),f=p-cell;
    float a=9.,b=9.;
    for(int i=0;i<9;i++){
      vec2 g=vec2(float(i%3)-1.,float(i/3)-1.);
      float d=length(g+seat(cell+g,t)-f);
      if(d<a){b=a;a=d;}else b=min(b,d);
    }
    return exp(-7.*(b-a));
  }
  float threads(vec2 p,float t,float width){
    float soft=smoothstep(.05,.2,width);
    if(soft>=1.)return 1.;
    p=2.4*p+.23*sin(vec2(2.3,-2.5)*p.yx+vec2(.7,-.6)*t);
    float a=seam(p,t),b=seam(p*1.62+3.7,1.3*t);
    float net=.42+1.15*a*(.35+b)+.42*b*b;
    return mix(1.66*net*net,1.,soft);
  }`;
// The same light once more, thrown up from the surface against whatever
// overhangs it: piles, the joists of the jetty, the foot of a cypress.
const thrown=`
  vec3 thrown(vec3 at,vec3 n,float width){
    float h=at.y-(${waterY});
    vec3 up=vec3(keyRay.x,-keyRay.y,keyRay.z);
    float facing=dot(n,up);
    if(h<.0||h>2.8||width>.13||facing<=0.||keyRay.w<=0.)return vec3(0.);
    // Back down the ray to the spot on the water that sends it here.
    float low=max(.09,keyRay.y);
    vec2 spot=at.xz+keyRay.xz*(h/low);
    float bed=(texture2D(plan,(spot+vec2(.08333,8.08333))/extent).r*255.-128.)/52.;
    float open_=smoothstep(-.02,-.17,bed-(${waterY}));
    if(open_<=0.)return vec3(0.);
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      // Along a parallel light that spot lies this much lower in the map.
      float flat_=sqrt(max(0.,1.-keyRay.y*keyRay.y));
      vec3 step_=vec3(0.,-2.*flat_*h/${(sunView.top-sunView.bottom).toFixed(1)},-(1.-2.*keyRay.y*keyRay.y)*h/(low*${(sunView.far-sunView.near).toFixed(1)}));
      open_*=farmShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,1.,
        directionalLightShadows[0].shadowBias,2.,vDirectionalShadowCoord[0]+vec4(step_,0.));
    #endif
    // Low sun glances off a pond like off a sheet of tin, high moon hardly.
    float glance=.02+.98*pow(1.-keyRay.y,5.);
    float net=threads(spot,swell,.03*h+.3*width/low);
    return keyTint*(keyRay.w*glance*facing*open_*net*smoothstep(2.8,1.5,h)*smoothstep(.13,.06,width));
  }`;
function submerged(material,weather,plan) {
  const shaderHook=material.onBeforeCompile,solid=material.isMeshStandardMaterial;
  material.onBeforeCompile=function(shader,renderer) {
    shaderHook.call(this,shader,renderer);
    shader.uniforms.depthBelow=weather.depthBelow;
    shader.uniforms.hour=weather.night;
    shader.uniforms.swell=weather.time;
    if(plan){shader.uniforms.plan={value:plan.map};shader.uniforms.extent={value:plan.extent};}
    if(plan)shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_pars_fragment>',
      '#include <clipping_planes_pars_fragment>\n'+thrown);
    shader.fragmentShader=`uniform float depthBelow,hour,swell;${plan?'uniform sampler2D plan;uniform vec2 extent;':''}\n${immersion}\n${solid?threads:''}\n`
      +shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Use the actual submerged distance on each receiver. In particular the
      // first stair under the surface must not have the opacity of the riverbed.
      float head=cameraPosition.y-(${waterY});
      float rise=dot(vViewPosition,viewMatrix[1].xyz);
      ${solid?`{
        vec3 at=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
        float width=length(fwidth(at)),under=${waterY}-at.y;
        // Follow the bent ray up to the surface: the net leans on a pile and
        // slides over the bed. It takes a few centimetres of water to focus,
        // and an arm's length of this brew swallows it again.
        if(under>0.&&under<1.1&&dot(reflectedLight.directDiffuse,vec3(1.))>.0005)
          outgoingLight+=reflectedLight.directDiffuse*smoothstep(0.,.07,under)*smoothstep(1.1,.7,under)
            *1.35*(threads(at.xz+keyRay.xz*(.8*under),swell,.05*under+width)-1.);
        ${plan?'outgoingLight+=material.diffuseContribution*.42*thrown(at,inverseTransformDirection(normal,viewMatrix),width);':''}
      }`:''}
      if(depthBelow>0.){
        float path=length(vViewPosition)*min(1.,max(0.,-head)/max(.0001,-rise));
        outgoingLight=throughWater(outgoingLight,path,hour,depthBelow);
      }else if(head>0. && rise>head){
        // Snell's law, eta = 1/1.333. The bottom is drawn once, not recaptured.
        float cosine2=rise*rise/dot(vViewPosition,vViewPosition);
        float path=(rise-head)*inversesqrt(.4375+.5625*cosine2);
        outgoingLight=throughWater(outgoingLight,path,hour,0.);
      }
      #include <opaque_fragment>
    `).replace('#include <fog_fragment>',`
      if(depthBelow<.99){
        #include <fog_fragment>
      }
    `);
  };
  material.customProgramCacheKey=()=>`marsh.${!!plan}.${shaderHook}`;
}

// Large Nymphaea have a rolled rim and submerged stem. The smaller pads
// can share their wax, pigmentation and veins in the same draw call.
function waterLilies(group,field,mat){
  const r=random(583),up=point(0,1,0);
  let leaves=new Batch();
  function flower(p,scale){
    // Whorls close from the outside in. Each petal cups a little light.
    for(let rank=0;rank<=2;rank++)for(let j=0;j<8;j++){
      const a=(j+rank*.46)*tau/8+r(-.07,.07),len=scale*r(.89,1.11);
      const i=leaves.pos.length/3;
      for(const u of [0,.39,.78,1]){
        const h=len*u*(.14+.17*rank+.28*u);
        const q=radial(p,a,len*(.12+u*(.91-.27*rank)),h);
        const w=len*(.017+.215*Math.sin(.21+2.91*u))*(1-.14*rank);
        for(let side=-1;side<=1;side++){
          const n=radial(up,a,-(.13+.48*u+.54*rank));
          n.x+=.36*side*Math.sin(a);n.z-=.36*side*Math.cos(a);
          leaves.vertex(radial(q,a+tau*.25,side*w,w*.27*side*side),n.normalize(),0,0,
            !u?0xffc551:u===1?0xf1dbd5:0xfffbed,!u?.48:side?1:.87);
        }
      }
      for(let k=i;k<i+9;k+=3)for(const h of [k,k+1])leaves.quad(h,h+1,h+4,h+3);
    }
    const crown=p.clone().addScaledVector(up,scale*.25);
    leaves.twig([p,crown,radial(crown,0,0,.11*scale)],[scale*.22,scale*.27,.001],12,0xffba2b,.23);
  }
  const wax=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.44});
  wax.onBeforeCompile=shader=>{
    shader.uniforms.mottle={value:mat.siltN};
    shader.vertexShader='varying vec2 pad;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pad=uv;
    `);
    shader.fragmentShader='varying vec2 pad; uniform sampler2D mottle;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        if(pad.x<0.){
          vec2 p=pad+vec2(2.,0.);
          float r=length(p),cells=texture2D(mottle,p*.43+diffuseColor.gb).b;
          float turn=2.86479*atan(p.y,p.x+.00001)+(.28+.16*r)*r;
          float w=max(.014,fwidth(turn));
          float vein=smoothstep(.5-w,.5,abs(fract(turn)-.5))*.014/w;
          diffuseColor.rgb*=.4+1.11*cells+.73*vein;
          // Grazed, sun-scorched and splashed: brown lesions gather towards
          // the rim, and a film of mud dries where the pad dips.
          vec3 scar=texture2D(mottle,p*.137+diffuseColor.rb*2.7).rgb;
          float worn=smoothstep(.612,.705,scar.b*.72+cells*.28+.085*r*r);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.074,.047,.019)*(.5+cells),.82*worn);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.095,.064),.24*(1.-smoothstep(.4,.52,scar.b))*(1.-.5*r));
          diffuseColor.rgb*=gl_FrontFacing?vec3(1.):vec3(1.6,.32,.59);
          roughnessFactor=.18+.34*cells+.31*worn;
        }
      `);
  };
  submerged(wax,mat.weather);
  // Eddies either side of the main sunset streak and the breathing reed.
  for(const [x,z,stretch,angle] of [[44.4,93.43,2.73,-.54],[41.05,92.63,2.45,.27],
      [38.18,95.08,2.22,.05],[45.04,87.03,1.89,-.64],[42.88,79.81,2.13,.58],
      [52.85,84.22,1.82,-.21],[58.11,89.07,2.11,.36],[58.46,96.92,1.78,1.4],
      [58.52,107.85,.79,.13],[55.55,109.8,.98,-.51]]){
    const center=point(x,waterY+.009,z),spots=[];
    for(let attempt=0;attempt<45;attempt++){
      const d=r(-1,1),size=r(.065,.22)*(1.07-.33*d*d);
      const q=radial(center,angle,d*stretch);
      const p=radial(q,angle+tau*.25,(r(-.74,.74)+.55*d*d)*(1.-.43*d*d),r(-.002,.004));
      const bottom=field.surface(p.x,p.z);
      if(bottom>waterY-.24||spots.some(({at,radius})=>p.distanceToSquared(at)<(size+radius)**2))continue;
      spots.push({at:p,radius:size});
      const a=r(0,tau),foot=radial(p,a,r(.11,.43));foot.y=bottom-.04;
      const path=[foot];
      for(let k=1;k<=4;k++){
        const t=k*.2;
        path.push(radial(foot.clone().lerp(p,t),a+t*1.76,.085*Math.sin(t*Math.PI)));
      }
      path.push(p);
      leaves.twig(path,[.004,.004,.004,.0038,.0036,.0036],3,0x312c18);
      if(spots.length===4||spots.length===17){flower(p,.08+r()*.041);continue;}
      const tint=r()<.16?0x91824a:r()<.47?0x69824b:0x4a6638;
      const cut=r(.02,.47),base=leaves.pos.length/3,roll=r(.017,.35);
      leaves.vertex(p,up,-2,0,tint,.63);
      for(let j=0;j<=17;j++){
        const b=cut*.5+(tau-cut)*j/17,t=a+b;
        const radius=size*(1.-.16*Math.cos(b))*r(.935,1.04);
        const curl=.023+roll*Math.max(0,Math.cos(a+2*b))**4;
        for(const f of [.71,1]){
          const raised=f===1;
          const n=radial(up,t,raised?-3*curl:.015*Math.sin(b*4)).normalize();
          leaves.vertex(radial(p,t,f*radius,raised?size*curl:0),n,f*Math.cos(b)-2,f*Math.sin(b),
            raised&&j%8===1?0x9a853d:tint,r(.76,1.1));
        }
        if(j){const k=base+2*j+1;leaves.index.push(base,k,k-2);leaves.quad(k-2,k,k+1,k-1);}
      }
    }
  }
  const scatter=random(8805);
  function small(x,z,radius) {
    if(field.surface(x,z)>waterY-.016)return;
    const p=point(x,waterY+scatter(.003,.009),z),a=scatter(0,tau),cut=scatter(.08,.58);
    const base=leaves.pos.length/3,tint=scatter()<.17?0x8f784b:scatter()<.51?0x566c3e:0x6b7d48;
    leaves.vertex(p,up,-2,0,tint,.56);
    for(let j=0;j<=12;j++) {
      const b=cut*.5+(tau-cut)*j/12,t=b+a;
      const roll=.031+.124*Math.max(0,Math.sin(t*3))**6;
      const width=radius*(1.-.092*Math.cos(b))*scatter(.96,1.04);
      leaves.vertex(radial(p,t,width,roll*width),radial(up,t,-2*roll).normalize(),
        Math.cos(b)-2,Math.sin(b),tint,scatter(.72,1.04));
      if(j)leaves.index.push(base,base+j+1,base+j);
    }
  }
  for(let i=0;i<127;i++) {
    const a=scatter(39,65),b=scatter(27,119);
    if(b>73&&b<95||field.height(a,b)>waterY-.06)continue;
    for(let j=0;j<8;j++)small(a+scatter(-.78,.78),b+scatter(-.78,.78),scatter(.053,.162));
  }
  // In the lee of the pilings. Keep the swim steps and air intakes clear.
  for(const [x,z] of [[46.35,89.16],[44.95,88.6],[47.54,83.27],[51.29,84.42],
    [54.44,79.38],[56.26,79.02],[55.38,94.7],[53.69,106.06],[58.19,110.52]]){
    for(let i=0;i<19;i++){
      const d=scatter(-.65,.65);
      small(x+d,z+d*.48+scatter(-.25,.25),scatter(.022,.087));
    }
  }
  leaves.add(group,wax,false);
  leaves=new Batch();
  for(const [x,z] of [[287,85],[289,90],[295,82],[288,97],[299,100],[302,94],[296,108],[302,103]]) {
    for(let i=0;i<41;i++) {
      const d=scatter(-1.65,1.65);
      small(x+d,z+.33*d+scatter(-.74,.74),scatter(.036,.17));
    }
  }
  return leaves.add(group,wax,false);
}

// Salvinia and duckweed drift into the lee of the bank. The sheet lies in the
// surface film; its cover is decided per vertex, single leaves per fragment.
function floatingWeed(detail,field,mat,clear,east=false){
  const step=.64,pos=[],normal=[],cover=[],index=[],ids=new Map();
  const ring=[.55,1.15,1.9,2.8,3.9].map(d=>[d,Array.from({length:9},(_,i)=>[d*Math.cos(i*tau/9+d),d*Math.sin(i*tau/9+d)])]);
  function lee(x,z){
    if(field.height(x,z)>waterY+.07)return 0;
    let reach=9;
    for(const [d,offsets] of ring)if(offsets.some(([a,b])=>field.height(x+a,z+b)>waterY)){reach=d;break;}
    // Coves fill up; a clean gap remains wherever the bank is exposed.
    const cove=.5+.31*Math.sin(x*.21+1.3*Math.sin(z*.13))+.27*Math.sin(z*.29-x*.11+.8);
    let k=1-T.MathUtils.smoothstep(reach,.3+3.1*cove,.9+4.3*cove);
    for(const [a,b,inner,outer] of clear)k*=T.MathUtils.smoothstep(Math.hypot(x-a,z-b),inner,outer);
    return k;
  }
  const memo=new Map();
  function at(i,j){
    const key=i*1000+j;
    if(!memo.has(key))memo.set(key,lee(i*step,j*step));
    return memo.get(key);
  }
  function vertex(i,j){
    const key=i*1000+j;
    if(!ids.has(key)){
      ids.set(key,pos.length/3);
      pos.push(i*step,waterY+.0025,j*step);normal.push(0,1,0);cover.push(at(i,j));
    }
    return ids.get(key);
  }
  const [x0,z0,x1,z1]=east?[277,71,312,117]:[0,7.68,172,122];
  for(let i=Math.floor(x0/step);i<x1/step;i++)for(let j=Math.round(z0/step);j<z1/step;j++){
    if(!east&&i*step>70&&j*step>36)continue;
    if(Math.max(at(i,j),at(i+1,j),at(i,j+1),at(i+1,j+1))<.02)continue;
    const a=vertex(i,j),b=vertex(i,j+1),c=vertex(i+1,j+1),d=vertex(i+1,j);
    index.push(a,b,d,b,c,d);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  g.setAttribute('cover',new T.Float32BufferAttribute(cover,1));
  g.setIndex(index);
  const weed=new T.MeshStandardMaterial({roughness:.6,side:T.DoubleSide,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetUnits:-4});
  weed.onBeforeCompile=shader=>{
    shader.uniforms.mottle={value:mat.siltN};
    shader.uniforms.eye=mat.weather.eye;shader.uniforms.time=mat.weather.time;
    shader.vertexShader='attribute float cover;varying vec3 raft;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      raft=vec3(position.xz,cover);
    `);
    shader.fragmentShader=`varying vec3 raft;uniform sampler2D mottle;uniform vec3 eye;uniform float time;
      // One leaf per cell: signed distance, tilt and a private seed. The pixel
      // footprint replaces the outline by its mean before a leaf can shimmer.
      vec4 leafAt(vec2 p,float cell,float density,float px){
        // Slide each row by its own amount: no columns to line up along.
        vec2 q=p/cell;q.x+=fract(floor(q.y)*.618034)*3.;
        vec2 id=floor(q),f=q-id-.5;
        vec4 h=fract(vec4(id.xyx,id.y)*vec4(.1031,.1030,.0973,.1099));
        h+=dot(h,h.wzxy+33.33);h=fract((h.xxyz+h.yzzw)*h.zywx);
        f-=(h.xy-.5)*.27;
        float a=6.2831853*h.z,c=cos(a),s=sin(a);
        f=vec2(c*f.x+s*f.y,c*f.y-s*f.x);
        float w=px/cell,r=.2+.21*h.w;
        // A pair of round lobes folded along the shared midrib.
        float d=length(vec2(abs(f.x)*1.22-.085,f.y*1.13))-r;
        float inside=mix(1.-smoothstep(-.6*w,.6*w,d),.55,smoothstep(.35,.9,w));
        float fold=sign(f.x)*smoothstep(0.,.07+w,abs(f.x))*(.34-f.x*f.x)*(1.-smoothstep(.2,.7,w));
        float seed=fract(h.x*7.13+h.w*3.7);
        return vec4(inside*smoothstep(seed-.09,seed+.09,density),vec2(c,s)*fold+(h.yx-.5)*.23,seed);
      }
      \n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 weedPos=raft.xy+.012*vec2(sin(time*.61+raft.y*2.1),cos(time*.53+raft.x*1.9));
        float weedPx=max(length(dFdx(raft.xy)),length(dFdy(raft.xy)));
        vec3 clump=texture2D(mottle,weedPos*.153+.31).rgb,crumb=texture2D(mottle,weedPos*.83).rgb;
        // A body or a boat pushes the carpet aside and leaves black water.
        vec2 loose=weedPos+(crumb.rg-.5)*.062+(clump.rg-.5)*.13;
        float parted=1.-smoothstep(.31,.74,distance(raft.xy,eye.xz));
        parted*=1.-smoothstep(1.35,1.7,eye.y-(${waterY}));
        float crowd=raft.z*1.55-.74+(clump.b-.53)*5.1+(crumb.b-.53)*1.9-1.7*parted;
        crowd*=smoothstep(.0,.09,raft.z);
        vec4 big=leafAt(loose,.0173,min(.86,crowd),weedPx);
        vec4 small=leafAt(mat2(.81,.586,-.586,.81)*loose+3.7,.0101,min(.8,crowd*1.27+.09),weedPx);
        float carpet=smoothstep(.61,.96,crowd);
        float top=max(big.x,small.x);
        diffuseColor.a=max(top,carpet);
        if(diffuseColor.a<.012)discard;
        float picked=step(small.x*.8,big.x);
        vec2 leafTilt=mix(small.yz,big.yz,picked)*top;
        float leafSeed=mix(small.w,big.w,picked);
        // New growth is grey green. Crowded leaves rust from the rim inward.
        vec3 green=mix(vec3(.041,.081,.019),vec3(.087,.142,.041),leafSeed);
        float old=smoothstep(.54,.75,clump.r*.6+crumb.g*.4+.19*leafSeed);
        green=mix(green,vec3(.115,.074,.031)*(.6+.8*leafSeed),.7*old);
        diffuseColor.rgb=mix(vec3(.021,.026,.0085)*(.55+crumb.b),green,top)*(.62+.72*crumb.b);
      `)
      .replace('#include <normal_fragment_maps>',`
        leafTilt+=(crumb.rg-.5)*.34;
        normal=normalize(mat3(viewMatrix)*vec3(leafTilt.x,1.,leafTilt.y))*faceDirection;
        roughnessFactor=mix(.41,.69+.2*leafSeed,top);
      `);
  };
  submerged(weed,mat.weather);
  const sheet=new T.Mesh(g,weed);
  sheet.name='Floating weed';sheet.receiveShadow=true;sheet.renderOrder=1;
  detail.add(sheet);
  return sheet;
}

const shader={
  name:'Oxbow',
  uniforms:{...T.UniformsLib.fog,tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
    drift:{value:null},planar:{value:0},pulse:{value:0},liftOff:{value:0},center:{value:point()},stereo:{value:0},captureEye:{value:point()},
    lampAt:{value:point()},lampPower:{value:0},lampMatrix:{value:null},lampDepth:{value:null}},
  vertexShader:`
    uniform mat4 textureMatrix;
    uniform float stereo;
    uniform vec3 captureEye;
    varying float depth;
    varying vec4 projected;
    varying vec3 world;
    #include <fog_pars_vertex>
    void main(){
      world=(modelMatrix*vec4(position,1.)).xyz;
      depth=uv.x;
      vec3 samplePoint=position;
      if(stereo>.5){
        // One centre-eye colour buffer. Reproject each eye's ray toward the reflected
        // tree line, not a decal stuck on the surface. Local +Y is world -Z here.
        vec3 delta=captureEye-cameraPosition;
        float weight=12./(12.+distance(world,cameraPosition));
        delta*=weight*min(1.,.18/max(.01,length(delta)));
        samplePoint+=vec3(delta.x,-delta.z,-delta.y);
      }
      projected=textureMatrix*vec4(samplePoint,1.);
      vec4 mvPosition=viewMatrix*vec4(world,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`
    uniform sampler2D tDiffuse, drift;
    varying float depth;
    uniform float time,night,planar,travel,pulse, liftOff,lampPower;
    uniform vec3 sun,eye,center,lampAt;
    uniform mat4 lampMatrix;
    uniform highp sampler2DShadow lampDepth;
    varying vec4 projected;
    varying vec3 world;
    #include <common>
    #include <fog_pars_fragment>
    ${immersion}
    // Analytic capillary slopes. Attenuate wavelengths that no longer resolve at grazing angles.
    vec2 ripple(vec2 p,vec2 wave,float speed,float amp,float footprint){
      return wave*cos(dot(p,wave)-time*speed)*amp*(1.-smoothstep(1.,4.,footprint*length(wave)));
    }
    vec2 wake(vec2 d,float strength){
      float radius=length(d);
      return d/max(radius,.01)*cos(radius*31.-time*5.5)*strength*exp(-radius*1.7);
    }
    void main(){
      vec2 p=world.xz;
      float footprint=length(fwidth(p));
      // Two drifting scales of the silty normal field: a low-pass bend of
      // the wave fronts, then short capillaries within the exposed patches.
      vec3 gust=texture2D(drift,p*.041-vec2(.007,-.004)*time,1.65).rgb;
      vec2 eddy=p+.19*(gust.xy-.5);
      vec3 capillary=texture2D(drift,eddy*vec2(.24,.14)+vec2(.021,.009)*time,.85).rgb;
      float openWater=smoothstep(.0,.57,depth);
      float chop=(.37+.87*smoothstep(.36,.68,gust.b))*(.47+.53*openWater);
      vec2 slope=ripple(eddy,vec2(3.1,1.7),1.5,.0018,footprint)
        +ripple(eddy,vec2(1.8,-4.),1.1,.0015,footprint)
        +chop*(ripple(p,vec2(-8.,11.),2.2,.00081,footprint)
        +ripple(eddy,vec2(19.,8.),3.8,.00057,footprint)
        +ripple(eddy,vec2(37.,-25.),5.6,.00024,footprint)
        +(capillary.xy-.5)*.046);
      // Skaters breaking the surface: rings fade before reaching a cell boundary.
      vec2 cell=floor(p/3.3);
      float seed=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
      vec2 offset=p-3.3*(cell+vec2(.32+.36*seed,.5+.18*sin(seed*65.)));
      float phase=fract(seed+time*.13)*4.;
      float ring=length(offset)-phase;
      slope+=wake(offset,.043*(1.-smoothstep(.0,.22,abs(ring)))*(1.-smoothstep(.0,.91,phase)));
      if(travel>0. && eye.y-world.y<1.75)slope+=wake(p-eye.xz,travel*.11);
      if(pulse>0.){
        vec2 stem=p-center.xz;
        float d=length(stem),crest=cos(67.*d-time*8.2);
        slope+=wake(stem,pulse*.09);
        slope+=stem/max(.01,d)*(.18*crest*pulse*exp(-11.*d)+.21*exp(-175.*abs(d-.018)));
      }
      if(liftOff>.31&&liftOff<4.4){
        vec2 origin=p-vec2(${perch.x},${perch.z});
        float dist=length(origin),delta=dist-.667*(liftOff-.31);
        float rise=smoothstep(.31,.56,liftOff)*(1.-smoothstep(1.38,4.4,liftOff));
        slope+=origin/max(dist,.001)*(.098*rise*sin(delta*29.)*exp(-9.*delta*delta));
      }
      vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 V=normalize(cameraPosition-world);
      float face=clamp(dot(V,N),0.,1.);
      vec3 R=reflect(-V,N);
      vec3 sky=mix(vec3(.53,.45,.36),vec3(.22,.32,.44),smoothstep(.04,.6,R.y));
      sky=mix(sky,vec3(.009,.018,.037),night);
      // At the edge of a stale capture (e.g. during a snap turn) let a broken
      // silhouette and coloured skylight show through instead of stretching a border.
      float horizon=.27+.071*sin(33.*R.x+17.*R.z)+.042*sin(69.*R.z-36.*R.x);
      vec3 reflected=sky*mix(.042,.53,smoothstep(horizon-.093,horizon+.12,R.y));
      if(planar>.0 && projected.w>0.){
        vec2 uv=projected.xy/projected.w;
        // Project the angular offset from a flat mirror into this eye's view.
        // Across the water the distortion is mostly vertical; looking down
        // the same eddy deflects the image in both dimensions.
        vec3 bend=mat3(viewMatrix)*(R*vec3(1.,-1.,1.)+V);
        uv+=bend.xy*vec2(.28,.49);
        vec2 edge=min(uv,1.-uv);
        float valid=smoothstep(0.,.03,min(edge.x,edge.y));
        vec3 mirror=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
        reflected=mix(reflected,mirror,planar*valid);
      }
      // The transmitted contribution (including turbidity) is on the
      // receivers. Composite only the reflection and unresolved sky lobe.
      float F=.021+.979*pow(1.-face,4.55);
      float alpha=mix(.068+.083*openWater,1.,F);
      vec3 water=reflected*vec3(.79,.89,.97);
      if(gl_FrontFacing){
        float spec=clamp(dot(R,sun),0.,1.);
        // A narrow azimuth lobe preserves the broken path of low sunlight
        // when the short waves have fallen below one pixel.
        vec2 streak=vec2((R.x*sun.z-R.z*sun.x)*34.,(R.y-sun.y)*8.);
        float glint=pow(spec,490.)*.46+pow(spec,3550.)*1.82
          +.63*exp(-dot(streak,streak))*smoothstep(.75,.9,spec);
        water+=glint*mix(vec3(2.,1.25,.58),vec3(.035,.054,.082),night)/alpha;
        // Windrows of pollen and torn duckweed collect on sheltered margins.
        float driftLine=(1.-openWater)*smoothstep(.54,.76,gust.b);
        float pollen=driftLine*smoothstep(.62,.81,capillary.b);
        water=mix(water,mix(vec3(.12,.109,.046),vec3(.005,.007,.004),night),pollen);
        alpha=mix(alpha,1.,pollen);
        // The flashlight enters a suspension, not a black mirror. Its patch
        // glows tea-brown below the film and breaks into glints on the ripples.
        if(lampPower>0.){
          vec4 q=lampMatrix*vec4(world,1.);
          vec3 st=q.xyz/max(.001,q.w);
          float ring=dot(st.xy-.5,st.xy-.5);
          if(q.w>.1&&ring<.25){
            vec3 ray=lampAt-world;
            float d2=dot(ray,ray);
            ray*=inversesqrt(d2);
            float pool=lampPower*(exp(-42.*ring)+.14)*(1.-smoothstep(.12,.25,ring))
              *texture(lampDepth,vec3(st.xy,st.z-.0002))*pow(d2+.4,-.64);
            // Waist deep, the lens nearly touches the surface.
            pool/=1.+pool*.041;
            float enter=1.-pow(1.-clamp(ray.y,0.,1.),4.);
            vec3 murk=vec3(.0071,.0056,.0024)*(.52+.96*smoothstep(.36,.71,capillary.b*.45+gust.b*.55))*(.4+.6*openWater);
            float facet=max(0.,dot(R,ray));
            vec3 back=murk*enter+vec3(1.,.96,.87)*(.011*pow(facet,26.)+.34*pow(facet,900.));
            water+=pool*back/alpha;
            water+=pool*pollen*vec3(.05,.047,.021);
          }
        }
      }else{
        // The real underside of the jetty and the gaps between boards show
        // through Snell's window. Beyond the critical angle the bed reflects.
        float cosine=-dot(V,N);
        float window=smoothstep(.647,.70,cosine);
        float caustic=clamp(.84+dot(slope,vec2(5.,7.)),.45,1.4);
        vec3 bed=mix(vec3(.017,.029,.019),vec3(.002,.005,.007),night);
        water=mix(bed,sky*vec3(.14,.26,.22),window)*caustic;
        water=throughWater(water,distance(cameraPosition,world),night,1.);
        alpha=1.-window*.83;
      }
      gl_FragColor=vec4(water,alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`
};

export const atSlough=(x,z)=>(x-295)**2+(z-94)**2<35**2;

export function bayou(group,detail,field,mat) {
  mat.weather.depthBelow={value:0};
  for(const material of [mat.ground,mat.leaves,mat.maize,mat.grass.material])submerged(material,mat.weather);
  for(const material of [mat.wood,mat.sawn,mat.willow,mat.bark])submerged(material,mat.weather,mat.plan);
  // One target for the continuous oxbow; remove empty triangles so clear inland views
  // incur neither a second camera nor a full-screen water pass.
  const g=new T.PlaneGeometry(184,128,92,64);
  const idx=[], p=g.attributes.position;
  for(let i=0;i<g.index.count;i+=6) {
    const first=g.index.getX(i);
    const x=p.getX(first)+85,z=66-p.getY(first)+1;
    if(x<174&&field.height(x,z)<.08 && (x<70||z<35)) for(let j=i;j<i+6;j++) idx.push(g.index.getX(j));
  }
  g.setIndex(idx);
  // The plane already has UVs; store broad bank exposure there, not in
  // another height texture. Actual contacts use the fine geometry above.
  for(let i=0;i<p.count;i++)g.attributes.uv.setX(i,waterY-field.height(p.getX(i)+84,66-p.getY(i)));
  // Both basins lie on the same water table and are separated by a whole
  // forest. Share one reflection camera and target; submit only the near basin.
  const slough=new T.PlaneGeometry(36,48,36,48);
  const bank=slough.attributes.position;
  for(let i=0;i<bank.count;i++)slough.attributes.uv.setX(i,waterY-field.height(bank.getX(i)+295,94-bank.getY(i)));
  const pond=new Reflector(g,{textureWidth:1072,textureHeight:640,multisample:0,shader});
  pond.position.set(84,waterY,66);pond.rotation.x=-Math.PI/2;
  const water=pond.material, u=water.uniforms;
  u.drift.value=mat.siltN;
  water.fog=true;water.side=T.DoubleSide;water.transparent=true;water.forceSinglePass=true;
  Object.assign(u,mat.weather);
  const render=pond.onBeforeRender, viewProjection=new T.Matrix4(), frustum=new T.Frustum();
  const basins=[
    new T.Box3(point(0,waterY,19),point(61,waterY,82)),
    new T.Box3(point(0,waterY,82),point(65,waterY,120)),
    new T.Box3(point(52,waterY,7),point(89,waterY,42)),
    new T.Box3(point(89,waterY,7),point(172,waterY,30))
  ];
  const sloughBounds=new T.Box3(point(278,waterY,72),point(312,waterY,116));
  let allow=false,unreflected=null,clock=0,last=-1,interval=1/30;
  const lastCamera=point(),lastRotation=new T.Quaternion();
  const cyclops=new T.PerspectiveCamera(),target=pond.getRenderTarget();
  // A ripple at the edge of the picture reflects what lies just outside it.
  const wider=new T.PerspectiveCamera(),margin=1.115;
  target.addEventListener('dispose',()=>{u.planar.value=0;});
  let xrPass=false,nextCapture=0;
  function capture(renderer,scene,camera) {
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    const visible=pond.geometry===slough?frustum.intersectsBox(sloughBounds):basins.some(box=>frustum.intersectsBox(box));
    if(!visible) {u.planar.value=0;return false}
    // Without float colour attachments the mirror clips to eight bits. Let the
    // sRGB curve spend them on the night, before the target is first allocated.
    if(!scene.userData.hdr&&target.texture.type!==T.UnsignedByteType) {
      target.texture.type=T.UnsignedByteType;
      target.texture.colorSpace=T.SRGBColorSpace;
    }
    detail.visible=false;
    if(unreflected)unreflected.visible=false;
    // Ripples blur what the water shows. Spare it the soft edges of shadows.
    const {softSun}=scene.userData,soft=softSun.value;
    softSun.value=false;
    try { render.call(pond,renderer,scene,camera) }
    finally { softSun.value=soft;detail.visible=true;if(unreflected)unreflected.visible=true; }
    u.planar.value=1;
    return true;
  }
  pond.onBeforeRender=function(renderer,scene,camera) {
    if(!allow||u.eye.value.y<=waterY) {u.planar.value=0;return}
    if(u.stereo.value) {
      // Three visits this mesh once per XR eye. Only the first visit may refresh
      // the shared texture. Use wall time so turning the head in a menu still works.
      if(!xrPass)return;
      xrPass=false;
      const now=performance.now();
      if(now<nextCapture)return;
      // The application's tracked eye is the viewer pose, already in world space.
      // Cover both off-axis eye frusta plus overscan for head motion between samples.
      const projection=camera.projectionMatrix.elements;
      const w=(1+Math.abs(projection[8]))/projection[0],h=(1+Math.abs(projection[9]))/projection[5];
      cyclops.position.copy(u.eye.value);
      cyclops.quaternion.setFromRotationMatrix(camera.matrixWorld);
      cyclops.fov=2*Math.atan(h*1.22)*T.MathUtils.RAD2DEG;
      cyclops.aspect=w/h;
      cyclops.near=camera.near;
      cyclops.far=Math.min(126,camera.far);
      cyclops.updateProjectionMatrix();
      cyclops.updateMatrixWorld();
      // Reflector disables XR for the nested render, then restores this eye's viewport.
      cyclops.viewport=camera.viewport;
      if(capture(renderer,scene,cyclops)){
        u.captureEye.value.copy(cyclops.position);
        nextCapture=now+1000/6;
      }
      return;
    }
    // Reprojection by the saved texture matrix keeps the image planted between updates.
    if(!u.planar.value||clock-last>=interval||lastCamera.distanceToSquared(camera.position)>.035||lastRotation.angleTo(camera.quaternion)>.07) {
      wider.far=camera.far;wider.matrixWorld.copy(camera.matrixWorld);wider.matrixWorldInverse.copy(camera.matrixWorldInverse);
      wider.projectionMatrix.copy(camera.projectionMatrix);
      wider.projectionMatrix.elements[0]/=margin;wider.projectionMatrix.elements[5]/=margin;
      if(capture(renderer,scene,wider)){
        lastCamera.copy(camera.position);lastRotation.copy(camera.quaternion);
        last=clock;
      }
    }
  };
  group.add(pond);
  const lilies=waterLilies(group,field,mat);
  // The hides, the swim steps and what lies below them stay open water.
  floatingWeed(detail,field,mat,[[49.26,86.73,1.5,3.1],[57.32,109.45,1.25,2.3],[50.26,92.94,1.1,2.4]]);
  const weeds=floatingWeed(detail,field,mat,[[293,94,5,10]],true);
  return (dt,view,straw)=>{
    clock+=dt;
    const x=view.eye.x,z=view.eye.z;
    u.depthBelow.value=T.MathUtils.smoothstep(waterY-view.eye.y,0,.045);
    const east=x>222;
    lilies.visible=weeds.visible=east;
    if(east!==(pond.geometry===slough)){
      pond.geometry=east?slough:g;
      pond.position.set(east?295:84,waterY,east?94:66);
      u.planar.value=0;
    }
    allow=x<92&&z<139||z<58&&x<184||atSlough(x,z);
    // All four buildings and this eye lie in a convex patch of dry land.
    // No segment between them can reflect across the water. Keep the real
    // buildings, light and shadows; omit the duplicate geometry pass.
    unreflected=x>67&&z>40?view.buildings:null;
    xrPass=view.xr;
    if(u.stereo.value!==+view.xr){
      u.stereo.value=+view.xr;
      u.planar.value=0;
      target.setSize(view.xr?352:1072,view.xr?320:640);
      nextCapture=0;
    }
    interval=view.quality==='high'?1/30:1/12;
    const {torch}=view;
    u.lampPower.value=torch.shadow.map?torch.intensity:0;
    u.lampAt.value.copy(torch.position);
    u.lampMatrix.value=torch.shadow.matrix;
    u.lampDepth.value=torch.shadow.map?.depthTexture??null;
    // In a reed bed the rippled underside in dive.js replaces this mirror;
    // compositing both would black out the refraction and its contact shadow.
    pond.visible=!straw||view.eye.y>=waterY;
    if(straw)u.center.value.copy(straw.centre);
    u.pulse.value=straw?.pulse??0;
    u.liftOff.value=view.flight;
  };
}
