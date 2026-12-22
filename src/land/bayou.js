import * as T from 'three';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {waterY} from './terrain.js';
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
function submerged(material,weather) {
  const shaderHook=material.onBeforeCompile;
  material.onBeforeCompile=function(shader,renderer) {
    shaderHook.call(this,shader,renderer);
    shader.uniforms.depthBelow=weather.depthBelow;
    shader.uniforms.hour=weather.night;
    shader.fragmentShader=`uniform float depthBelow,hour;\n${immersion}\n`+shader.fragmentShader.replace('#include <opaque_fragment>',`
      // Use the actual submerged distance on each receiver. In particular the
      // first stair under the surface must not have the opacity of the riverbed.
      float head=cameraPosition.y-(${waterY});
      float rise=dot(vViewPosition,viewMatrix[1].xyz);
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
  material.customProgramCacheKey=()=>`marsh.${shaderHook}`;
}

// Nymphaea. Keep the cheap atlas on the far bank. At a wader's eye
// height the split, waxy rim and all the way down to the stem are visible.
function waterLilies(group,field,mat){
  const r=random(583),leaves=new Batch(),up=point(0,1,0);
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
          diffuseColor.rgb*=.49+.95*cells+.73*vein;
          diffuseColor.rgb*=gl_FrontFacing?vec3(1.):vec3(1.6,.32,.59);
          roughnessFactor=.18+.34*cells;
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
      const tint=r()<.16?0xa79447:r()<.47?0x719147:0x4a702f;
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
  leaves.add(group,wax,false);
}

const shader={
  name:'Oxbow',
  uniforms:{...T.UniformsLib.fog,tDiffuse:{value:null},textureMatrix:{value:null},color:{value:null},
    drift:{value:null},planar:{value:0},pulse:{value:0},center:{value:point()},stereo:{value:0},captureEye:{value:point()}},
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
    uniform float time,night,planar,travel,pulse;
    uniform vec3 sun,eye,center;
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
      if(pulse>0.)slope+=wake(p-center.xz,pulse*.054);
      vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
      vec3 V=normalize(cameraPosition-world);
      float face=clamp(dot(V,N),0.,1.);
      vec3 R=reflect(-V,N);
      vec3 sky=mix(vec3(.53,.45,.36),vec3(.22,.32,.44),smoothstep(.04,.6,R.y));
      sky=mix(sky,vec3(.016,.032,.061),night);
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
        water+=glint*mix(vec3(2.,1.25,.58),vec3(.07,.11,.17),night)/alpha;
        // Windrows of pollen and torn duckweed collect on sheltered margins.
        float driftLine=(1.-openWater)*smoothstep(.54,.76,gust.b);
        float pollen=driftLine*smoothstep(.62,.81,capillary.b);
        water=mix(water,mix(vec3(.12,.109,.046),vec3(.009,.013,.008),night),pollen);
        alpha=mix(alpha,1.,pollen);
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

export function bayou(group,detail,field,mat) {
  mat.weather.depthBelow={value:0};
  for(const material of [mat.ground,mat.wood,mat.sawn,mat.willow,mat.bark,mat.leaves,mat.maize,mat.grass.material])submerged(material,mat.weather);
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
  const pond=new Reflector(g,{textureWidth:960,textureHeight:576,multisample:0,shader});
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
  let allow=false,clock=0,last=-1,interval=1/30;
  const lastCamera=point(),lastRotation=new T.Quaternion();
  const cyclops=new T.PerspectiveCamera(),target=pond.getRenderTarget();
  let xrPass=false,nextCapture=0;
  function capture(renderer,scene,camera) {
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(!basins.some(box=>frustum.intersectsBox(box))) {u.planar.value=0;return false}
    detail.visible=false;
    try { render.call(pond,renderer,scene,camera) }
    finally { detail.visible=true }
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
      if(capture(renderer,scene,camera)){
        lastCamera.copy(camera.position);lastRotation.copy(camera.quaternion);
        last=clock;
      }
    }
  };
  group.add(pond);
  const r=random(8805),pads=new Batch();
  for(let i=0;i<127;i++) {
    const a=r(39,65),b=r(27,119);
    if(b>73&&b<95||field.height(a,b)>waterY-.06) continue;
    for(let j=0;j<8;j++) {
      const x=a+r(-.78,.78),z=b+r(-.78,.78),w=r(.13,.38);
      pads.spray(14,x,waterY+r(.008,.02),z,w,.003,r(0,6.28),0xcabb8d,r(.58,.95),.004,w);
    }
  }
  // Smaller colonies in the lee of pilings and cypress knees; keep the
  // swim steps and the openings around the two breathing reeds clear.
  for(const [x,z] of [[46.35,89.16],[44.95,88.6],[47.54,83.27],[51.29,84.42],
    [54.44,79.38],[56.26,79.02],[55.38,94.7],[53.69,106.06],[58.19,110.52]]){
    for(let i=0;i<19;i++){
      const dx=r(-.65,.65),a=x+dx,b=z+dx*.48+r(-.25,.25);
      if(field.surface(a,b)>waterY-.018)continue;
      const w=r(.042,.19);
      pads.spray(14,a,waterY+r(.004,.012),b,w,.002,r(0,6.28),i%4?0xc1b682:0xffb036,r(.81,1.46),.003,w);
    }
  }
  pads.add(group,mat.leaves,false);
  waterLilies(group,field,mat);
  return (dt,view,straw)=>{
    clock+=dt;
    const x=view.eye.x,z=view.eye.z;
    u.depthBelow.value=T.MathUtils.smoothstep(waterY-view.eye.y,0,.045);
    allow=x<92&&z<139||z<58&&x<184;
    xrPass=view.xr;
    if(u.stereo.value!==+view.xr){
      u.stereo.value=+view.xr;
      u.planar.value=0;
      target.setSize(view.xr?352:960,view.xr?320:576);
      nextCapture=0;
    }
    interval=view.quality==='high'?1/30:1/12;
    if(straw)u.center.value.copy(straw);
    u.pulse.value=straw?1:0;
  };
}
