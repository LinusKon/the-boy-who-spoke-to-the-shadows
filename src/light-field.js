import {Data3DTexture, DataUtils, HalfFloatType, LinearFilter, ShaderChunk, Vector3, Vector4} from 'three';
import {places, plans} from './atlas.js';
import {smooth} from './rules.js';
import {captureBulbs,doorShadows,lampVisibility} from './lamp-shadows.js';
import {glassPoint,glassRay} from './interior/silver.js';
import {sunView} from './sunlight.js';

// Per house: smooth skylight and diffuse return, then exact tags for panes
// and nearby lamps. Direct light is evaluated at the actual surface, not
// interpolated across shelves, different floors or the back of a wardrobe.
const sites=Object.values(places).filter(p=>p.w).sort((a,b)=>a.x-b.x);
const N=56, H=21, W=N*sites.length, width=28, ceiling=8.4;
// Two additional rows of exact room indices for reflections, one per floor.
const rows=2*H+2;
const centre=sites.map(p=>[p.x+p.w/2,p.z+p.d/2]);
const lookup=centre.map(([x,z],i)=>`
  if(abs(p.x-${x.toFixed(2)})<13.9 && abs(p.z-${z.toFixed(2)})<13.9){
    vec2 uv=.5+(p.xz-vec2(${x.toFixed(2)},${z.toFixed(2)}))/${width.toFixed(1)};
    coord=vec3((uv.x+${i.toFixed(1)})/${sites.length.toFixed(1)},clamp(p.y*${H/ceiling},.5,${H-.5})/${rows}.0,uv.y);
    return true;
  }`).join('');

export const fieldGLSL=`
uniform highp sampler3D probes;
uniform float lanternPower,mains;
const vec3 wick=vec3(1.,.382,.128);
const vec3 filament=vec3(1.,.68,.43);
bool probeCoord(vec3 p,out vec3 coord){
  if(p.y>${ceiling.toFixed(2)}||p.y<-.1)return false;
  ${lookup}
  return false;
}
`;
const sceneValues=`
uniform vec4 keyRay,beamBounce,primaryBeam;
uniform vec3 keyTint;
uniform float lightDarkness;
uniform bool stereoHaze,softSun;
`;
// Stereo can't reuse the desktop depth buffer. Integrate the low layer
// analytically along each eye ray, in linear light before the tone curve.
const aerial=`
  if(stereoHaze){
    vec3 offset=transpose(mat3(viewMatrix))*fieldDelta;
    float range=length(offset);
    vec3 dir=offset/max(.001,range);
    float a=max(0.,cameraPosition.y);
    float b=max(0.,cameraPosition.y+offset.y);
    float change=b-a;
    float low=abs(change)<.04 ? exp(-.78*a) : (exp(-.78*a)-exp(-.78*b))/(.78*change);
    float bayou=1.-smoothstep(58.,78.,cameraPosition.x+offset.x*.5);
    float extinction=(.0019+low*(.003+.013*bayou))*(1.+.63*lightDarkness);
    float g=.6;
    float phase=(1.-g*g)/pow(1.+g*g-2.*g*dot(dir,keyRay.xyz),1.5);
    vec3 air=mix(vec3(.19,.2,.24),vec3(.010,.017,.025),lightDarkness);
    air+=keyTint*keyRay.w*(.045+.056*phase);
    gl_FragColor.rgb=mix(air,gl_FragColor.rgb,exp(-min(62.,range)*extinction));
  }
`;
const reflection=`
// Intersect the perturbed reflection ray with the real glazed openings of
// this room. Approximate the rough specular lobe by its projected footprint
// on the pane. The diffuse return doesn't move with the observer.
void roomLight(vec3 coord,vec3 point,vec3 n,vec3 ray,float roughness,
               inout vec3 irradiance,inout vec3 radiance){
  ivec3 cell=ivec3(int(coord.x*${W}.0),${H},int(coord.z*${N}.0));
  vec4 ids=texelFetch(probes,cell,0);
  if(ids.w<0.){
    // Under an open-sided roof, reflection of the sky stops at the eave
    // and the rail. The sharp highlights break at the nearest real posts.
    radiance*=.54;
    bool alongZ=ids.w<-1.5;
    vec3 relative=ids.xyz-point;
    float facing=alongZ?ray.x:ray.z;
    if(roughness>.70||abs(facing)<.05)return;
    float t=(alongZ?relative.x:relative.z)/facing;
    if(t<.02)return;
    float pen=.032+t*1.12*roughness*roughness;
    vec3 hit=ray*t-relative;
    float y=abs(hit.y);
    float mask=smoothstep(-pen,pen,.714-y)-smoothstep(-pen,pen,-.714-y);
    vec4 poles=abs(texelFetch(probes,cell+ivec3(0,1,0),0)-(alongZ?hit.z:hit.x));
    float post=min(min(poles.x,poles.y),min(poles.z,poles.w));
    mask*=1.-.98*(smoothstep(-pen,pen,.076-post)-smoothstep(-pen,pen,-.076-post));
    mask*=smoothstep(.05,.38,abs(facing))*(1.-smoothstep(.46,.70,roughness));
    vec3 outdoor=mix(vec3(.757,.798,.882),vec3(.042,.079,.124),lightDarkness);
    outdoor+=keyTint*keyRay.w*.822*pow(max(dot(keyRay.xyz,ray),0.),8.);
    radiance+=outdoor*mask*(1.03+.54*smoothstep(-.04,.262,ray.y));
    return;
  }
  if(ids.w==0.)return;
  if(point.y>=ids.w)ids=texelFetch(probes,cell+ivec3(0,1,0),0);
  if(point.y>=ids.w)return;
  radiance*=.20+.30*roughness;
  vec3 skyLight=mix(vec3(1.22,1.59,2.18),vec3(.064,.109,.185),lightDarkness);
  for(int i=0;i<3;i++){
    // Two low bits distinguish a sash, barred light, door and double gate.
    int tag=int(ids[i]);
    if(tag==0)break;
    int form=tag&3;
    vec4 pane=panes[(tag>>2)-1];
    if(abs(pane.w)<.015)continue;
    bool westEast=pane.w<0.;
    vec3 rel=pane.xyz-point;
    vec3 wi=rel*inversesqrt(max(.0001,dot(rel,rel)));
    float cosWindow=abs(westEast?wi.x:wi.z);
    float glint=pow(max(dot(wi,keyRay.xyz),0.),6.);
    vec3 color=skyLight+keyTint*keyRay.w*.57*glint;
    vec2 size=vec2(abs(pane.w),form==0?.78:form==1?.60:form==2?1.125:1.6275);
    float solidAngle=4.*cosWindow*size.x*size.y/(dot(rel,rel)+1.3);
    float facingPane=max(dot(wi,n),0.);
    #ifdef SHEER
      // A drawn curtain is a lampshade with the whole evening behind it.
      facingPane+=.46*max(-dot(wi,n),0.);
    #endif
    irradiance+=color*facingPane*solidAngle*.414;
    if(roughness>.85)continue;
    float facing=westEast?ray.x:ray.z;
    if(abs(facing)<.025)continue;
    float t=(westEast?rel.x:rel.z)/facing;
    if(t<.02||t>22.)continue;
    vec3 hit=abs(ray*t-rel);
    vec2 uv=westEast?hit.zy:hit.xy;
    float cone=.013+1.38*t*roughness*roughness;
    vec2 penumbra=vec2(cone/max(.37,cosWindow),cone);
    if(form<2)size-=form==0?.086:.046;
    vec2 mask=smoothstep(-penumbra,penumbra,size-uv)-smoothstep(-penumbra,penumbra,-size-uv);
    if(form==0&&cone<.31){
      // Horizontal meeting rail, narrow putty bars in the upper and lower
      // lights. Convolve at the gloss footprint, not a fixed texture scale.
      vec2 gap=abs(uv-vec2(.22,uv.y<.195?0.:.39));
      vec2 bar=vec2(.019,uv.y<.195?.046:.019);
      vec2 cover=smoothstep(-penumbra,penumbra,bar-gap)-smoothstep(-penumbra,penumbra,-bar-gap);
      mask*=1.-.83*cover*(1.-smoothstep(.09,.31,penumbra));
    }
    radiance+=1.34*color*mask.x*mask.y*(1.-smoothstep(.62,.85,roughness));
  }
}
`;
// A curtain hangs closer to the wall than one of its folds to the next, and
// the shadow map can't tell the two apart. Follow the sunbeam back to the
// openings of the room: it has to come in through one of them.
const glazed=`
float glazed(vec3 at){
  vec3 p=transpose(mat3(viewMatrix))*at+cameraPosition,coord;
  if(!probeCoord(p,coord))return 1.;
  ivec3 cell=ivec3(int(coord.x*${W}.0),${H},int(coord.z*${N}.0));
  vec4 ids=texelFetch(probes,cell,0);
  if(ids.w<=0.)return 1.;
  if(p.y>=ids.w)ids=texelFetch(probes,cell+ivec3(0,1,0),0);
  if(p.y>=ids.w)return 1.;
  float open_=0.;
  for(int i=0;i<3;i++){
    int tag=int(ids[i]);
    if(tag==0)break;
    int form=tag&3;
    vec4 pane=panes[(tag>>2)-1];
    bool westEast=pane.w<0.;
    float along=westEast?keyRay.x:keyRay.z;
    if(abs(along)<.02)continue;
    float t=(westEast?pane.x-p.x:pane.z-p.z)/along;
    if(t<0.)continue;
    vec3 hit=abs(p+keyRay.xyz*t-pane.xyz);
    vec2 gap=vec2(abs(pane.w),form==0?.78:form==1?.60:form==2?1.125:1.6275)-vec2(westEast?hit.z:hit.x,hit.y);
    open_=max(open_,smoothstep(-.012,.018,min(gap.x,gap.y)));
  }
  return open_;
}
`;
// A static lamp probe cannot contain a moving actor. Project the animated
// torso and feet toward the incident light; occlude the sky by their solid
// angle. Unlike a root decal these shadows also fall on steps and walls.
const occlusion=`
uniform vec4 blockers[JOINTS];
vec2 actorOcclusion(vec3 p,vec3 n,vec3 lightDir){
  float sky=1.,lamp=1.;
  if(blockers[0].w==0.||distance(p,blockers[0].xyz)>4.7)return vec2(1.);
  for(int i=0;i<JOINTS;i++){
    vec3 d=blockers[i].xyz-p;
    float height=dot(n,d),r=blockers[i].w;
    if(height<-.04)continue;
    float d2=dot(d,d);
    float cone=min(.94,r*r/(d2+.001));
    sky*=1.-.87*cone*clamp((height+.05)*inversesqrt(d2+.001),0.,1.);
    float t=dot(d,lightDir);
    if(t<=0.)continue;
    float pen=t*.14+r*.48;
    float mask=smoothstep(r-pen,r+pen,length(d-lightDir*t));
    lamp*=mix(.08+.92*mask,1.,smoothstep(1.9,3.7,t));
  }
  return vec2(sky,lamp);
}
`;
const localLights=`
  mat3 worldDir=transpose(mat3(viewMatrix));
  vec3 hitPoint=worldDir*geometryPosition+cameraPosition;
  vec3 faceNormal=worldDir*nonPerturbedNormal;
  vec3 lightCoord;
  bool local=probeCoord(hitPoint+.135*faceNormal,lightCoord);
  ivec4 lights=ivec4(-1);
  if(local){
    ivec3 cell=ivec3(lightCoord*vec3(${W}.,${rows}.,${N}.));
    lights=ivec4(texelFetch(probes,cell+ivec3(0,${H+2},0),0))-1;
  }
  vec2 visibility=vec2(1.);
  #ifdef RIG_SURFACE
    // The moon is the last light handled above, shadow and all. Fur and the
    // rim of an ear let it past: a cold thread along the side that hides it.
    if(!local&&lightDarkness>0.){
      float edge=1.-abs(dot(geometryNormal,geometryViewDir));
      float beyond=smoothstep(-.3,.85,-dot(geometryViewDir,directLight.direction));
      reflectedLight.directSpecular+=directLight.color*(lightDarkness*beyond*1.7*edge*edge*edge);
    }
  #endif
  #ifndef RIG_SURFACE
    vec3 incoming=vec3(0.);
    for(int i=0;i<4;i++){
      int id=lights[i];if(id<0)break;
      if(bulbs[id].w>0. || mains>.01){incoming=normalize(bulbs[id].xyz-hitPoint);break;}
    }
    visibility=actorOcclusion(hitPoint,faceNormal,incoming);
  #endif
  if(local){
    vec4 diffuse=texture(probes,lightCoord);
    float open=diffuse.a;
    irradiance*=open;
    radiance*=.061+.939*open;
    if(open<.992){
      vec3 ray=worldDir*reflect(-geometryViewDir,geometryNormal);
      roomLight(lightCoord,hitPoint,worldDir*geometryNormal,ray,material.roughness,irradiance,radiance);
    }
    ${glassRay}
    vec3 returns=wick*lanternPower*min(1.45,sqrt(diffuse.r))+filament*mains*min(1.85,sqrt(diffuse.g));
    irradiance+=(.175-.14*open)*returns;
    #ifdef RIG_SURFACE
      // Narrow glancing return from the warm room and the cold window.
      // Preserve the silhouette on the dark side of the moving animal.
      float rim=1.-abs(dot(geometryNormal,geometryViewDir));
      irradiance+=(1.-open)*(.6+2.2*rim*rim)*(vec3(.014,.018,.024)+.18*returns);
    #endif
    if(beamBounce.w>.001){
      vec3 delta=beamBounce.xyz-hitPoint;
      float spread=primaryBeam.w, dd=.155+spread*spread+dot(delta,delta);
      // Dark wood and wallpaper shift the return towards warm grey. Keep
      // it on the illuminated side of a pane or wall, not in the next room.
      float front=smoothstep(-.16,.37,dot(delta,primaryBeam.xyz));
      float visible=max(.0,(dot(worldDir*geometryNormal,delta)+.53*spread)*inversesqrt(dd));
      vec3 returnRGB=vec3(1.,.733,.502)*beamBounce.w*(1.-open)*front/dd;
      irradiance+=returnRGB*(.35+2.41*visible);
      radiance+=returnRGB*.34*visible;
    }
    for(int j=0;j<4;j++){
      int id=lights[j];if(id<0)break;
      vec4 bulb=bulbs[id];
      if(bulb.w<0. && mains<=0.)continue;
      vec3 ray=hitPoint-bulb.xyz;
      float d2=max(.0001,dot(ray,ray)),d=sqrt(d2);
      vec4 reach=influence[id];
      float fall=1.-d2*reach.x;
      if(fall<=0.)continue;
      vec3 dir=mat3(viewMatrix)*(-ray/d),side=faceNormal;
      if(dot(geometryNormal,dir)<-.03){
        #ifdef SHEER
          // Test the face of the cloth that the lamp does see.
          side=-faceNormal;
        #else
          continue;
        #endif
      }
      float lit=visibility.y*castByRoom(id,ray,side,d);
      if(lit<.001)continue;
      for(int i=1;i<4;i++){
        int door=int(reach[i])-1;if(door<0)break;
        lit*=castByLeaf(door,bulb.xyz,ray);
      }
      vec3 flux=bulb.w>0. ? wick*lanternPower : filament*mains;
      directLight.direction=dir;
      directLight.color=lit*abs(bulb.w)*flux*(fall*fall/(.085+d2));
      directLight.visible=true;
      // A lantern is not an infinitely small emitter. Widen the microfacet
      // lobe, not the diffuse shadow, as the apparent bulb radius increases.
      float unlitRoughness=material.roughness;
      float alpha=unlitRoughness*unlitRoughness;
      material.roughness=min(1.,sqrt(sqrt(alpha*alpha+.0028/(.044+d2))));
      RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
      material.roughness=unlitRoughness;
    }
  }
  irradiance*=visibility.x;
  radiance*=visibility.x;
`;
// Tags always use texelFetch; interpolating a pane ID invents a window.
function openings(space,buf,panes,moving){
  for(const [id,levels] of Object.entries(plans)){
    const site=places[id],s=sites.indexOf(site),[cx,cz]=centre[s];
    for(const [level,plan] of levels.entries())for(const r of plan.rooms){
      const room=space.rooms.find(o=>o.id===id+'.'+r.id),ids=[];
      function add(x,z,dir,span,h,door){
        if(dir==='x')x+=span/2;else z+=span/2;
        if(x<r.x||z<r.z||x>r.x+r.w||z>r.z+r.d)return;
        const half=span*(dir==='x'?.5:-.5);
        const pane=new Vector4(site.x+x,room.y0+h,site.z+z,half);
        const form=door?(door.parts.length===2?3:2):id==='barn'?1:0;
        if(door)moving.push({pane,door,half,dir,centre:pane[dir],latch:form===2?span*.5:0});
        ids.push(panes.push(pane)*4+form);
      }
      for(const [x,z,dir] of plan.windows)add(x,z,dir,1.32,id==='barn'?1.76:1.58);
      for(const d of plan.doors)if(d.a===r.id&&d.b.startsWith('@')){
        const door=space.doors.find(o=>o.id===id+'.'+r.id+'.'+d.b);
        add(d.x,d.z,d.axis,d.width,(door.box.y1-door.box.y0)*.5,door);
      }
      const tag=[ids[0]||0,ids[1]||0,ids[2]||0,room.y1].map(DataUtils.toHalfFloat);
      const x0=(room.x0-cx+width/2)*N/width;
      const z0=(room.z0-cz+width/2)*N/width;
      for(let z=z0;z<z0+r.d*N/width;z++)for(let x=x0;x<x0+r.w*N/width;x++){
        buf.set(tag,4*((z*rows+H+level)*W+s*N+x));
      }
    }
  }
}
// No rooms are stacked over the verandas. Reuse both tag rows here:
// opening centre and axis, then four post offsets from that centre.
function awnings(space,buf){
  const half=DataUtils.toHalfFloat,shaded=half(.69);
  for(const {house,deck,halfX,halfZ,posts,opening,alongZ} of space.porches){
    const s=sites.indexOf(places[house]),[cx,cz]=centre[s];
    const index=p=>Math.round((p/width+.5)*N);
    const x1=index(deck.x+halfX-cx),z1=index(deck.z+halfZ-cz);
    const tag=[opening.x,opening.y,opening.z,alongZ?-2:-1].map(half);
    const axis=alongZ?'z':'x',origin=DataUtils.fromHalfFloat(tag[alongZ?2:0]);
    const poles=posts.map(p=>p[axis]-origin);
    for(let z=index(deck.z-halfZ-cz);z<z1;z++)for(let x=index(deck.x-halfX-cx);x<x1;x++){
      const pos=(alongZ?cz:cx)+((alongZ?z:x)+.5-.5*N)*width/N-origin;
      poles.sort((a,b)=>Math.abs(a-pos)-Math.abs(b-pos));
      const k=4*(z*rows*W+s*N+x);
      for(let y=0;(y+.5)*ceiling/H<deck.y+2.52;y++)buf[k+y*4*W+3]=shaded;
      buf.set(tag,k+H*4*W);
      for(let j=0;j<4;j++)buf[k+(H+1)*4*W+j]=half(poles[j]??100);
    }
  }
}
function bake(space,panes,moving,sources){
  const buf=new Uint16Array(W*N*rows*4);
  const point=new Vector3(),sky=new Vector3();
  const ranks=new Float32Array(4);
  const {toHalfFloat:f}=DataUtils;
  const sightLines=[[7,0],[-7,0],[0,7],[0,-7],[5,5],[-5,-5],[5,-5],[-5,5]];
  for(let s=0;s<sites.length;s++){
    const house=sites[s],[cx,cz]=centre[s];
    const lamps=space.lights.filter(l=>Math.abs(l.x-cx)<13.7&&Math.abs(l.z-cz)<13.7);
    const site=Object.keys(places).find(key=>places[key]===house);
    for(const lamp of lamps){lamp.baked=true;lamp.site=site;lamp.index=f(sources.push(lamp));}
    const top=Math.max(...space.rooms.filter(room=>room.x0>=house.x&&room.x0<=house.x+house.w).map(room=>room.y1));
    for(let z=0;z<N;z++)for(let y=0;y<H;y++)for(let x=0;x<N;x++){
      const k=4*((z*rows+y)*W+s*N+x);
      point.set(cx+((x+.5)/N-.5)*width,(y+.5)/H*ceiling,cz+((z+.5)/N-.5)*width);
      const inside=Math.abs(point.x-cx)<house.w/2&&Math.abs(point.z-cz)<house.d/2&&point.y<top;
      let open=1;
      if(inside){
        open=.046;
        for(const [dx,dz] of sightLines){
          sky.set(point.x+dx,point.y+2,point.z+dz);
          const d=space.ray(point,sky,null,true);
          open+=d*(.032+.072*d*d*d);
        }
      }
      ranks.fill(0);
      const tags=k+4*W*(H+2);
      let oil=0,mains=0;
      for(const lamp of lamps){
        const d2=point.distanceToSquared(lamp),fall=1-d2/(lamp.range*lamp.range);
        if(fall<=0)continue;
        const flux=lamp.power*fall*fall/(.14+d2);
        const lit=(1-space.ray(lamp,point,null,true))*Math.sqrt(d2)<=.22;
        if(lit){if(lamp.oil)oil+=flux;else mains+=flux;}
        const rank=flux*(lit?1:.085);
        if(rank<=ranks[3])continue;
        let n=3;
        while(n>0&&ranks[n-1]<rank){
          ranks[n]=ranks[n-1];buf[tags+n]=buf[tags+n-1];n--;
        }
        ranks[n]=rank;buf[tags+n]=lamp.index;
      }
      buf[k]=f(oil);buf[k+1]=f(mains);buf[k+3]=f(open);
      if(inside)buf[k+2]=f(site==='barn'?.013:.0025);
    }
  }
  awnings(space,buf);
  openings(space,buf,panes,moving);
  const tex=new Data3DTexture(buf,W,rows,N);
  tex.type=HalfFloatType;tex.minFilter=tex.magFilter=LinearFilter;tex.needsUpdate=true;
  return tex;
}

// The sun is half a degree wide. At the foot of a post its shadow is sharp;
// from a crown across the yard it has four fingers of half-light. Whatever
// stands more than `away` metres off goes through a disc that wide, always
// the same dozen points of it. The two layers overlap for `handover` metres,
// or a bright seam would cross every trunk's shadow where they meet.
const away=6.5,handover=2,disc=.066,metre=1/(sunView.far-sunView.near);
const disk=Array.from({length:12},(_,i)=>{
  const r=disc*Math.sqrt((i+.5)/12),a=i*2.399963;
  const u=r*Math.cos(a)/(sunView.right-sunView.left),v=r*Math.sin(a)/(sunView.top-sunView.bottom);
  return `vec2(${u.toFixed(7)},${v.toFixed(7)})`;
});
// The map has no mipmaps. Naming level zero spares Direct3D the gradients, or
// it would have to take every sample below on every pixel.
const look=(points,depth)=>points.map(at=>`textureLod(atlas,vec3(p.xy+${at},${depth}),0.)`).join('\n      +');
// Four points spread round the rim, for a question that needs no fine answer.
const rim=[8,9,10,11].map(i=>disk[i]);
// No temporal accumulation: a per-screen-pixel rotation of Three's PCF
// disk crawls over walls. Four bilinear comparisons in light space keep
// the same variance per axis (radius^2 / 4), independent of the camera.
const surfaceShadows=`
#include <shadowmap_pars_fragment>
#if defined(USE_SHADOWMAP) && defined(SHADOWMAP_TYPE_PCF)
float farmShadow(highp sampler2DShadow atlas,vec2 size,float strength,float bias,float radius,vec4 coord){
  vec3 p=coord.xyz/coord.w;
  p.z+=bias;
  #ifdef SHEER
    p.z-=SHEER;
  #endif
  if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
  vec2 d=.5*radius/size;
  float lit=textureLod(atlas,vec3(p.xy-d,p.z),0.)+textureLod(atlas,vec3(p.xy+d,p.z),0.)
           +textureLod(atlas,vec3(p.xy+vec2(d.x,-d.y),p.z),0.)+textureLod(atlas,vec3(p.xy+vec2(-d.x,d.y),p.z),0.);
  return mix(1.,lit*.25,strength);
}
float sunShadow(highp sampler2DShadow atlas,vec2 size,float strength,float bias,float radius,vec4 coord){
  float lit=farmShadow(atlas,size,1.,bias,radius,coord);
  vec3 p=coord.xyz;
  p.z+=bias;
  if(softSun&&p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&p.z<1.){
    float past=farmShadow(atlas,size,1.,bias-${((away+handover)*metre).toFixed(7)},radius,coord);
    // Not in most of a room: nothing in the distance, but a wall right in front.
    if(lit>0.||past<1.){
      float beyond=p.z-${(away*metre).toFixed(7)},some=${look(rim,'beyond')};
      // Nor out in the open or deep in the shade of a crown.
      if(past<=0.&&some<=.6)lit=0.;
      else if(lit<1.||some<4.){
        float wide=(some+${look(disk.slice(0,8),'beyond')})/12.;
        // Of the light that gets past the distant crowns, how much do the near
        // things leave? Behind a leaf the map has not seen the wall of the house.
        // Ask the gaps around the leaf, or its shape would shine into the room.
        // One of them walled up is enough, and a single one proves nothing: a
        // crack between two boards keeps its shape.
        float near=min(1.,lit/max(.001,past));
        if(past<.5){
          float around=some>.6?max(0.,4.*(${look(rim,'p.z')})/some-3.)*smoothstep(.6,2.4,some):0.;
          near=mix(around,near,past*2.);
        }
        lit=wide*near;
      }
    }
  }
  return mix(1.,lit,strength);
}
#define getShadow farmShadow
#endif
`;

export function lightField(scene,space,creature){
  const panes=[],moving=[],sources=[],actors=new Set();
  creature.root.traverse(o=>{if(o.material)actors.add(o.material);});
  const blockers=creature.shadows.map(()=>new Vector4());
  const probes=bake(space,panes,moving,sources);
  const leaves=doorShadows(space,sources);
  const bulbs=sources.map(l=>new Vector4(l.x,l.y,l.z,l.oil?l.power:-l.power));
  const portrait=scene.userData.portrait={frame:new Vector4(0,0,0,0),atlas:null};
  // Nothing opaque is lit from behind: spare those faces the search for a shadow.
  const lighting=ShaderChunk.lights_fragment_begin.replace('receiveShadow ) ? getShadow( directionalShadowMap[ i ]',
    'receiveShadow && ( TRANSLUCENT || dot( geometryNormal, directLight.direction ) > 0. ) ) ? GLAZED portraitAt( vDirectionalShadowCoord[ i ] ) * sunShadow( directionalShadowMap[ i ]');
  const uniforms={probes:{value:probes},lanternPower:{value:1},mains:{value:1},
    bulbDepth:{value:null},portraitFrame:{value:portrait.frame},bulbs:{value:bulbs},...leaves.uniforms,
    panes:{value:panes},blockers:{value:blockers},glassPoint,stereoHaze:{value:false},softSun:{value:false},keyRay:{value:new Vector4()},
    keyTint:{value:null},beamBounce:{value:null},primaryBeam:{value:null},lightDarkness:{value:0}};
  scene.userData.softSun=uniforms.softSun;
  const lit=new Set();
  scene.traverse(o=>{
    if(o.material?.isMeshStandardMaterial||o.material?.fog&&!o.isSprite)lit.add(o.material);
  });
  for(const m of lit){
    const custom=m.onBeforeCompile,cacheKey=m.customProgramCacheKey();
    const rig=actors.has(m);
    m.customProgramCacheKey=()=>cacheKey+(rig?'/rig':'/lit');
    m.onBeforeCompile=(sh,ren)=>{
      custom.call(m,sh,ren);
      Object.assign(sh.uniforms,uniforms);
      if(m.isMeshStandardMaterial){
        const sheer='SHEER' in m.defines;
        const dynamic=(rig?'#define RIG_SURFACE\n':'#define JOINTS '+blockers.length+'\n'+occlusion)
          +`#define TRANSLUCENT ${rig||sheer}\n#define GLAZED ${sheer?'glazed( geometryPosition ) *':''}\n${sheer?glazed:''}`;
        sh.fragmentShader=fieldGLSL+`uniform vec4 glassPoint,panes[${panes.length}], bulbs[${bulbs.length}];\n`
          +lampVisibility+leaves.glsl+reflection+dynamic+sh.fragmentShader
          .replace('#include <lights_fragment_begin>',lighting)
          .replace('#include <lights_fragment_end>',localLights+'\n#include <lights_fragment_end>');
      }
      if((m.isMeshStandardMaterial||m.isMeshLambertMaterial)&&!m.transparent&&!m.alphaToCoverage){
        // Leave the share of fill light in the spare channel. The contact
        // shade in grade.js must not dim what the sun or a lamp hits directly.
        sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`#include <opaque_fragment>
          if(!stereoHaze)gl_FragColor.a=min(1.,luminance(reflectedLight.indirectDiffuse+reflectedLight.indirectSpecular)
            /max(.00001,luminance(outgoingLight)));`);
      }
      if(m.fog&&sh.vertexShader.includes('#include <fog_vertex>')){
        const delta='varying vec3 fieldDelta;\n';
        sh.vertexShader=delta+sh.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\nfieldDelta=mvPosition.xyz;');
        sh.fragmentShader=delta+sh.fragmentShader.replace('#include <tonemapping_fragment>',aerial+'\n#include <tonemapping_fragment>');
      }
      sh.fragmentShader=sceneValues+sh.fragmentShader.replace('#include <shadowmap_pars_fragment>',surfaceShadows);
    };
  }
  return {uniforms,capture(renderer,buildings){
    portrait.atlas=captureBulbs(renderer,buildings,sources);
    uniforms.bulbDepth.value=portrait.atlas.depthTexture;
  },update(view,sky,circuit){
    uniforms.keyRay.value.set(view.sun.x,view.sun.y,view.sun.z,sky.key.intensity);
    uniforms.keyTint.value=sky.key.color;
    uniforms.beamBounce.value=sky.bounce;
    uniforms.primaryBeam.value=sky.beam;
    uniforms.lightDarkness.value=smooth(.25,.8,view.night);
    uniforms.stereoHaze.value=view.xr||!scene.userData.hdr;
    uniforms.softSun.value=view.quality==='high'&&!view.xr;
    uniforms.lanternPower.value=(.35-.277*uniforms.lightDarkness.value)*(1+.063*Math.sin(view.time*9)*Math.sin(view.time*2.6));
    uniforms.mains.value=circuit*(.257+.138*uniforms.lightDarkness.value);
    leaves.update();
    // A screen admits light even shut. A timber door uncovers its opening
    // from the latch inwards; a pair of gates opens from the middle.
    for(const {pane,door,half,dir,centre,latch} of moving){
      const shut=door.amount>=1?0:door.amount<=0?1:Math.cos(door.amount*Math.PI*.5);
      const cover=door.box.opaque?shut:.21*shut;
      pane.w=half*(1-cover);
      pane[dir]=centre+latch*cover;
    }
    if(creature.root.visible&&creature.root.position.distanceToSquared(view.eye)<1600){
      for(let i=0;i<blockers.length;i++){
        const {joint,radius}=creature.shadows[i];
        joint.updateWorldMatrix(true,false);
        const m=joint.matrixWorld.elements;
        blockers[i].set(m[12],m[13],m[14],radius);
      }
    }else blockers[0].w=0;
  }};
}
