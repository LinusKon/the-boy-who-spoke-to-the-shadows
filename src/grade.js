import * as T from 'three';
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js';
import {smooth} from './rules.js';
import {fieldGLSL} from './light-field.js';
import {warmSurfaces} from './warm.js';

// Small, tileable 3D turbulence field. Advect it in world space, so wisps
// keep their depth when the player turns. Generated once, not per ray step.
function mistVolume(){
  const n=48, data=new Uint8Array(n*n*n);
  const grid=[3,6,12,24].map((size,i)=>{
    const values=Float32Array.from({length:size**3},()=>Math.random());
    return {values, size, weight:[.48,.30,.15,.07][i]};
  });
  let index=0;
  for(let z=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let value=0;
    for(const {values,size,weight} of grid){
      const u=x*size/n,v=y*size/n,w=z*size/n;
      const a=smooth(0,1,u%1),b=smooth(0,1,v%1),c=smooth(0,1,w%1);
      for(let i=0;i<8;i++){
        const X=i&1,Y=i>>1&1,Z=i>>2;
        const offset=(Math.floor(u)+X)%size+size*((Math.floor(v)+Y)%size+size*((Math.floor(w)+Z)%size));
        value+=values[offset]*weight*(X?a:1-a)*(Y?b:1-b)*(Z?c:1-c);
      }
    }
    data[index++]=value*255;
  }
  const tex=new T.Data3DTexture(data,n,n,n); tex.format=T.RedFormat;
  tex.magFilter=tex.minFilter=T.LinearFilter; tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping;
  tex.needsUpdate=true;return tex;
}

const common=`
varying vec2 tc;
uniform sampler2D depth;
uniform vec2 pixel, clip, fov;
float distanceAt(vec2 uv){
  float z=texture2D(depth,uv).x;
  return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
}
float ign(vec2 pos){return fract(52.982*fract(dot(pos,vec2(.06711,.00584))));}
`;
const vertexShader=`varying vec2 tc;
void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const volume=`${common}${fieldGLSL}
uniform mat4 viewWorld, solarMatrix, lampMatrix;
uniform highp sampler2DShadow solarDepth, lampDepth;
uniform highp sampler3D mist;
uniform sampler2D source;
uniform vec3 sun, sunlight;
uniform float torch, light, night, steps, clock;
vec3 pos(vec2 uv){
  // Half-res AO would otherwise sit *between* depth texels, flipping the
  // estimated slope at floating-point boundaries on flat ground and tables.
  uv=(floor(uv/pixel+.05)+.5)*pixel;
  return vec3((uv-.5)*fov,-1.)*distanceAt(uv);
}
float shadowAt(highp sampler2DShadow s, vec3 uvz, float bias){
  return texture(s,vec3(clamp(uvz.xy,.001,.999),uvz.z-bias));
}
void main(){
  vec3 p=pos(tc);
  float z=-p.z, noise=ign(gl_FragCoord.xy);
  // Normal from the smaller gradient on each axis. Do not build a normal
  // spanning the silhouette of a blade of grass and a tree 70m behind it.
  float occ=0.;
  if(z<36.){
    vec2 dx=vec2(pixel.x,0.), dy=vec2(0.,pixel.y);
    vec3 hx=pos(tc+dx)-p, lx=p-pos(tc-dx);
    vec3 hy=pos(tc+dy)-p, ly=p-pos(tc-dy);
    vec3 n=normalize(cross(abs(hx.z)<abs(lx.z)?hx:lx, abs(hy.z)<abs(ly.z)?hy:ly));
    float angle=6.283185*noise;
    vec2 q=vec2(cos(angle),sin(angle));
    float distanceBias=smoothstep(.73,4.7,z);
    float contact=mix(.003,.024,distanceBias), soft=mix(.000003,.00017,distanceBias);
    for(float i=0.;i<steps;i++){
      float ring=(.4+i+.4*noise)/steps;
      vec2 offset=q*mix(contact,.72,ring*ring)/(max(.6,z)*fov);
      vec3 v=pos(tc+offset)-p;
      float ds=dot(v,v);
      occ+=max(dot(n,v)*inversesqrt(ds+soft)-.08,0.)/(.74+4.*ds);
      q=mat2(-.73737,.67549,-.67549,-.73737)*q;
    }
    // A crack is dark because it sees little sky. A lamp or the sun shining
    // straight into it is dimmed by its own shadow map, not once more here.
    occ=clamp(occ*2.18/steps,0.,.72)*mix(.32,1.,clamp(texture2D(source,tc).a,0.,1.));
  }
  // Single scattering through a heterogeneous medium. Use the actual
  // caster maps at every step; beams stop at doors, foliage and the hunter.
  vec3 ro=viewWorld[3].xyz, rd=mat3(viewWorld)*normalize(p);
  float ds=min(length(p),55.)/steps, sunlit=0., beamLit=0., tr=1.;
  vec2 filamentLit=vec2(0.);
  float dark=smoothstep(.25,.80,night);
  vec3 wind=vec3(.15,.009,-.08)*clock;
  // Resolve the near end of the flashlight cone even when its far end
  // opens onto the sky. Use the actual width of each integration interval;
  // uniformly spaced samples made the bright cone boil during a sprint.
  float pack=step(.01,torch)*.88*smoothstep(2.,36.,length(p));
  for(float i=0.;i<steps;i++){
    float width=ds*mix(1.,(2.*i+1.)/steps,pack);
    float t=i*ds*mix(1.,i/steps,pack)+noise*width;
    vec3 w=ro+rd*t;
    float eddy=texture(mist,(w+wind)*vec3(.020,.163,.028)).r;
    float billow=smoothstep(.35,.72,eddy);
    float marsh=1.-smoothstep(59.,78.,w.x);
    float floorFog=1.-smoothstep(-.35, .86+billow*2.3, w.y+marsh*.37);
    float highMist=1.-smoothstep(5.,24.,w.y);
    float density=highMist*(.0025+.0027*billow)*(1.+.6*dark)
                 +floorFog*billow*billow*(.012+marsh*.024+dark*.009);
    vec3 coord;
    vec4 q=vec4(0.,0.,0.,1.);
    if(probeCoord(w,coord))q=texture(probes,coord);
    density*=mix(.18,1.,q.a*q.a);
    // Backlit loft dust does not follow the height of the mist over water.
    density+=q.b*(.32+.42*billow)*(1.-.61*dark);
    float extinction=width*density;
    float scattered=tr*extinction/(1.+.5*extinction);
    tr-=scattered;
    vec3 s=(solarMatrix*vec4(w,1.)).xyz;
    float vis=shadowAt(solarDepth,s,.000075);
    float boundary=min(min(s.x,s.y),min(1.-s.x,1.-s.y));
    sunlit+=scattered*mix(.53,vis,smoothstep(.0,.055,boundary))*(1.+130.*q.b);
    filamentLit+=scattered*min(vec2(9.),q.xy);
    if(torch>0.&&t<24.){
      vec4 pr=lampMatrix*vec4(w,1.);
      if(pr.w>.23){
        vec3 u=pr.xyz/pr.w;
        float radius=length(u.xy-.5);
        if(radius<.5){
          float bulb=exp(-42.*radius*radius)+.14;
          beamLit+=scattered*bulb*shadowAt(lampDepth,u,.00015)*(1.-smoothstep(.30,.5,radius))/(.7+t*t*.34);
        }
      }
    }
  }
  float cosTheta=dot(sun,rd), g=.64;
  float phase=(1.-g*g)/pow(1.+g*g-2.*g*cosTheta,1.5);
  vec3 sky=mix(vec3(.17,.20,.27),vec3(.013,.021,.034),dark);
  vec3 scatter=(1.-tr)*sky
    +sunlit*sunlight*light*(.115+.07*phase)
    +.29*(filamentLit.x*lanternPower*wick+filamentLit.y*mains*filament)
    +vec3(.97,.94,.88)*beamLit*(.052*torch/(1.+.0028*torch));
  gl_FragColor=vec4(scatter,tr*(1.-occ));
}`;
// Integrate a 4x4 sensor footprint before spreading the highlights. A
// single clipped texel on a wet surface mustn't flash across the frame.
const bright=`
  varying vec2 tc;
  uniform sampler2D source;
  uniform vec2 pixel;
  vec3 lightAt(vec2 st){
    vec3 c=texture2D(source,st).rgb;
    float y=max(max(c.r,c.g),c.b);
    return c*(smoothstep(.48,2.1,y)/(1.+.085*y));
  }
  void main(){
    vec2 other=pixel*vec2(-1.,1.);
    gl_FragColor=vec4(.25*(lightAt(tc+pixel)+lightAt(tc-pixel)+lightAt(tc+other)+lightAt(tc-other)),1.);
  }`;
// The eye takes its time to open in a room and to close on the porch. Meter
// the picture through the haze in stops, weighted towards the middle, and let
// the smallest mip average it. No readback: the result lives in one texel.
const meter=`
  varying vec2 tc;
  uniform sampler2D source, haze;
  void main(){
    vec2 rel=tc*2.-1.;
    vec4 air=texture2D(haze,tc);
    vec3 c=texture2D(source,tc).rgb*air.w+air.rgb;
    float w=1.-.62*smoothstep(.1,1.5,dot(rel,rel));
    gl_FragColor=vec4(w*log2(max(.0011,dot(min(c,vec3(3.)),vec3(.2126,.7152,.0722)))),w,0.,1.);
  }`;
const adapt=`
  uniform sampler2D stops, before;
  uniform float night, ease;
  void main(){
    vec2 m=textureLod(stops,vec2(.5),12.).rg;
    float level=m.x/m.y;
    // Half of the way to a normal print, no further. Night stays night.
    float wanted=clamp(.52*(mix(-3.1,-5.2,night)-level),mix(-.34,-.2,night),mix(1.5,.75,night));
    float was=texture2D(before,vec2(.5)).r;
    gl_FragColor=vec4(mix(was,wanted,ease*(wanted<was?1.9:1.)),level,0.,1.);
  }`;
const grade=`${common}
#include <tonemapping_pars_fragment>
uniform sampler2D iris_;
uniform sampler2D source, haze, glare;
uniform float octave;
uniform vec2 coarse, sweep;
uniform float clock, rush, stress, grip, wet, night;
uniform bool nearFocus, bitten;

vec4 lighting(float z){
  // Reconstruct only the noisy low-res lighting, never the material colour.
  // Fade to zero at +/-1.5 texels: a tap entering or leaving the 3x3
  // footprint must not make a step in the shade of a moving surface.
  vec4 sum=vec4(0.);float weights=0.;
  vec2 grid=tc/coarse, p=fract(grid)-.5, o=(floor(grid)+.5)*coarse;
  for(int i=0;i<9;i++){
    vec2 h=vec2(float(i%3)-1.,float(i/3)-1.);
    vec2 sampleUV=o+h*coarse;
    vec4 v=texture2D(haze,sampleUV);
    vec2 k=2.25-(p-h)*(p-h);
    float dz=distanceAt((floor(sampleUV/pixel+.05)+.5)*pixel);
    float weight=k.x*k.y/(.04+.005*z+abs(z-dz));
    sum+=weight*v; weights+=weight;
  }
  return sum/weights;
}

void main(){
  float z=distanceAt(tc), grain=ign(gl_FragCoord.xy+floor(clock*27.7)*vec2(8.,14.));
  vec2 rel=tc*2.-1.;float radial=dot(rel,rel);
  vec2 uv=tc+wet*.004*vec2(sin(16.*tc.y+clock*1.7),sin(15.*tc.x-clock)*.46);
  vec3 col=texture2D(source,uv).rgb;
  vec2 stride=(sweep-rel*rush*.0075)*radial;
  if(dot(stride,stride)>3.e-7){
    vec3 accum=col;
    for(float i=1.;i<=4.;i++)accum+=texture2D(source,uv+stride*(i-.65*grain)/4.).rgb;
    col=mix(col,accum*.2,.72);
  }
  vec4 fog=lighting(z);
  col=col*fog.w+fog.rgb;
  // Inside the blind focus past the closest stalks. Neighbours behind a
  // straw blade also receive its blur; the moving animal remains sharp.
  if(nearFocus){
    vec2 radius=pixel/pixel.y*.0038;
    vec2 dir=vec2(1.,0.);
    vec3 accum=vec3(0.);
    for(int i=0;i<14;i++){
      float r=sqrt((float(i)+.5)/14.);
      vec2 tap=uv+radius*r*dir;
      float coc=1.-smoothstep(.15,.43,min(z,distanceAt(tap)));
      float weight=smoothstep(r-.14,r+.06,coc);
      vec4 nearby=texture2D(haze,tap);
      accum+=(texture2D(source,tap).rgb*nearby.a+nearby.rgb-col)*weight;
      dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
    }
    col+=accum/14.;
  }
  // Narrow warm penumbra and a much broader neutral veil. Measure both
  // radii as angles so a resizing window doesn't change a lamp's halo.
  // In the dark the pupil is wide open and the veil around a flame grows.
  vec3 rim=textureLod(glare,uv,max(0.,octave+.72)).rgb;
  vec3 aura=.63*textureLod(glare,uv,max(0.,octave+2.51)).rgb
           +.37*textureLod(glare,uv,max(0.,octave+4.36)).rgb;
  col+=(rim*vec3(.039,.021,.016)+aura*.131)*(1.+.85*night);
  float value=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(value),col,1.+.048*(1.-night)-stress*.13);
  col*=mix(vec3(1.),vec3(.44,.84,.77),wet);
  col+=night*.0008*vec3(.26,.59,.8);
  float edge=smoothstep(.16,2.0,radial);
  col*=exp(-edge*(.58+.37*stress+1.2*grip+.78*wet));
  col*=exp2(texture2D(iris_,vec2(.5)).r);
  col=sRGBTransferOETF(vec4(ACESFilmicToneMapping(max(col,vec3(0.))),1.)).rgb;
  if(bitten){
    float ink=dot(col,vec3(.31,.59,.10));
    vec3 blood=mix(vec3(.047,.005,.013),vec3(.93,.080,.087),smoothstep(.013,.65,ink));
    col=mix(blood,vec3(1.,.82,.71),smoothstep(.56,.98,ink))*(1.-.33*edge);
  }
  // One more rounding before the last pass. Half a step of noise keeps the
  // gradients of the night from banding in it.
  col+=(ign(gl_FragCoord.yx+floor(clock*27.7)*vec2(5.,11.))-.5)/255.;
  gl_FragColor=vec4(col,dot(col,vec3(.299,.587,.114)));
}`;
// Leaves are cut out pixel by pixel, where multisampling cannot help, and a
// bright sky outshines the second sample along every rail. Look for the
// steps that are left in the finished print. Follow each one to both of its
// ends and slide it by the fraction of a pixel that is missing there. Even
// tones and the fine grain of the scans are below the threshold.
const finish=`${common}
uniform sampler2D print;
uniform float clock,stress,black;
float tone(vec2 uv){return textureLod(print,uv,0.).a;}
vec3 settled(){
  vec4 here=textureLod(print,tc,0.);
  vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
  float m=here.a,n=tone(tc+dy),s=tone(tc-dy),e=tone(tc+dx),w=tone(tc-dx);
  float high=max(m,max(max(n,s),max(e,w))),range=high-min(m,min(min(n,s),min(e,w)));
  if(range<max(.06,.2*high))return here.rgb;
  float ne=tone(tc+pixel),sw=tone(tc-pixel),nw=tone(tc+dy-dx),se=tone(tc+dx-dy);
  float rows=abs(nw+sw-2.*w)+2.*abs(n+s-2.*m)+abs(ne+se-2.*e);
  float columns=abs(nw+ne-2.*n)+2.*abs(e+w-2.*m)+abs(sw+se-2.*s);
  bool level=rows>=columns;
  vec2 along=level?dx:dy,across=level?dy:dx;
  float up=(level?n:e)-m,down=(level?s:w)-m,step_=up;
  if(abs(down)>abs(up)){across=-across;step_=down;}
  // Walk on the line between the two rows until their mean tone changes.
  vec2 edge=tc+.5*across,a=edge-along,b=edge+along;
  float middle=m+.5*step_,limit=.25*abs(step_),back=1.,ahead=1.,p=0.,q=0.;
  bool endA=false,endB=false;
  for(int i=0;i<5;i++){
    if(!endA){p=tone(a)-middle;endA=abs(p)>=limit;}
    if(!endB){q=tone(b)-middle;endB=abs(q)>=limit;}
    if(endA&&endB)break;
    // Between two texels the filter reads both at once.
    float hop=i<1?1.5:i<2?2.:i<3?4.:8.;
    if(!endA){a-=along*hop;back+=hop;}
    if(!endB){b+=along*hop;ahead+=hop;}
  }
  float nearest=min(back,ahead),end=back<ahead?p:q;
  float shift=(m<middle)!=(end<0.)?.5-nearest/(back+ahead):0.;
  // The tip of a leaf is a single pixel with no edge to follow.
  float lone=smoothstep(0.,1.,abs((2.*(n+s+e+w)+ne+nw+se+sw)/12.-m)/range);
  return textureLod(print,tc+across*max(shift,.55*lone*lone),0.).rgb;
}
void main(){
  float grain=ign(gl_FragCoord.xy+floor(clock*27.7)*vec2(8.,14.));
  gl_FragColor=vec4((settled()+(grain-.5)*(.007+stress*.0075))*(1.-black),1.);
}`;

export function makeGrade(renderer,scene,camera,sky,field){
  const {hdr}=scene.userData;
  const gl=renderer.getContext();
  // Some WebGL 2 devices expose HDR textures but no multisampled HDR
  // renderbuffers. Keep the light and colour passes, not an invalid FBO.
  const samples=hdr&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).some(n=>n>=2)?2:0;
  const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples,depthTexture:new T.DepthTexture()});
  const air=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false});
  const print=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
  const glare=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,
    generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
  const stops=new T.WebGLRenderTarget(64,36,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false,
    generateMipmaps:true,minFilter:T.LinearMipmapNearestFilter});
  const eyes=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,format:T.RGFormat,depthBuffer:false}));
  const seen=new T.Vector3(1e6,0,0);let clock=0;
  const u={
    stops:{value:stops.texture},before:{value:null},iris_:{value:null},ease:{value:1},
    ...field,mist:{value:mistVolume()},
    depth:{value:target.depthTexture}, clip:{value:new T.Vector2(camera.near,camera.far)},
    pixel:{value:new T.Vector2()},coarse:{value:new T.Vector2()}, fov:{value:new T.Vector2()},sweep:{value:new T.Vector2()},
    viewWorld:{value:camera.matrixWorld}, solarMatrix:{value:sky.key.shadow.matrix},lampMatrix:{value:sky.torch.shadow.matrix},
    solarDepth:{value:null},lampDepth:{value:null},source:{value:target.texture},haze:{value:air.texture},print:{value:print.texture},
    glare:{value:glare.texture},octave:{value:0},
    sun:{value:sky.sun},sunlight:{value:sky.key.color},steps:{value:12},nearFocus:{value:false},bitten:{value:false},
    torch:{value:0},light:{value:0},night:{value:0},clock:{value:0},rush:{value:0},wet:{value:0},stress:{value:0},grip:{value:0},black:{value:0}
  };
  const pass=fragmentShader=>new FullScreenQuad(new T.ShaderMaterial({uniforms:u,vertexShader,fragmentShader,depthWrite:false, depthTest:false}));
  const atmosphere=pass(volume),light=pass(bright),metering=pass(meter),pupil=pass(adapt),film=pass(grade),finishing=pass(finish);
  let quality,prepared=false;
  return {
    eyes,
    dropDesktopTargets(){
      // Stereo renders straight to WebXR. Don't keep a second MSAA colour,
      // depth and haze buffer alive in the headset. Allocated again on use.
      target.dispose();air.dispose();glare.dispose();stops.dispose();print.dispose();
      for(const eye of eyes)eye.dispose();
      clock=-Infinity;
    },
    async prepare(progress){
      // Match draw(): without HDR, tone mapping runs on the canvas itself.
      const surface=hdr?target:null;
      progress?.(0);
      if(surface)renderer.setRenderTarget(surface);
      try{await renderer.compileAsync(scene,camera);}
      finally{renderer.setRenderTarget(null);}
      if(!renderer.xr.isPresenting)await warmSurfaces(renderer,scene,camera,surface,progress,prepared);
      else progress?.(1);
      prepared=true;
    },
    resize(w,h,q){
      const high=q==='high';
      if(q!==quality){target.samples=high?samples:0;quality=q;target.dispose();}
      target.setSize(w,h);print.setSize(w,h);
      glare.setSize(Math.ceil(w/4),Math.ceil(h/4));
      const div=high?2:3;
      air.setSize(Math.ceil(w/div),Math.ceil(h/div));
      u.pixel.value.set(1/w,1/h);u.coarse.value.set(1/air.width,1/air.height);u.steps.value=high?18:8;
    },
    draw(g,v,sweep,blur){
      renderer.toneMappingExposure=sky.exposure;
      if(v.xr||!hdr){
        if(!v.xr)renderer.domElement.style.filter=g.impactAt>=0?'sepia(1) saturate(9) hue-rotate(-43deg)':'';
        renderer.render(scene,camera);return;
      }
      renderer.setRenderTarget(target);
      renderer.render(scene,camera);
      u.solarDepth.value=sky.key.shadow.map.depthTexture;u.lampDepth.value=sky.torch.shadow.map.depthTexture;
      const m=camera.projectionMatrix.elements;
      u.fov.value.set(2/m[0],2/m[5]);
      u.octave.value=Math.log2(glare.height*m[5]/460);
      u.torch.value=sky.torch.intensity; u.light.value=sky.key.intensity;u.clock.value=v.time;
      u.night.value=g.night;u.stress.value=g.tension;u.grip.value=g.shadow;u.wet.value=g.hidden?.kind==='reed'?smooth(.04,.24,g.dip):0;
      u.nearFocus.value=!g.caughtIn&&(g.hidden?.kind==='hay'||g.hidden?.kind==='reed');
      u.sweep.value.copy(sweep).multiplyScalar(blur?1.-smooth(.72,.93,g.attack):0);u.rush.value=blur?smooth(3.2,7,g.speed):0;
      u.bitten.value=g.impactAt>=0;
      u.black.value=g.phase==='lost'?1:smooth(.0,.22,g.cut);
      renderer.setRenderTarget(air);atmosphere.render(renderer);
      renderer.setRenderTarget(glare);light.render(renderer);
      renderer.setRenderTarget(stops);metering.render(renderer);
      // A cut or a new game starts with the pupil already open.
      const dt=v.time-clock,jump=seen.distanceToSquared(v.eye)>9||dt<0||dt>.6;
      clock=v.time;seen.copy(v.eye);
      u.ease.value=jump?1:1-Math.exp(-1.35*dt);
      u.before.value=eyes[1].texture;
      renderer.setRenderTarget(eyes[0]);pupil.render(renderer);
      u.iris_.value=eyes[0].texture;eyes.reverse();
      renderer.setRenderTarget(print);film.render(renderer);
      renderer.setRenderTarget(null);finishing.render(renderer);
    }
  };
}
