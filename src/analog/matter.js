import * as T from 'three';

// Small manufactured things, looked at from a hand's breadth. Every piece
// carries its own finish per vertex, so a moulded case, its chrome, printed
// paper and rubber feet are still a single draw.
export const grain={smooth:0,stipple:1,hide:2,brushed:3,lit:4,mesh:5};
export const under={polish:0,cloth:1,brass:2,steel:3};
export const coat=(color,rough,metal=0,kind=grain.smooth,gain=1,shows=under.polish)=>
  ({color:new T.Color(color),rough,metal,kind,gain,shows});

// Tileable height fields, filtered by their own mip chain. Red: spark-eroded
// mould texture. Green: the pebble of leathercloth. Blue: drawn metal, along
// U. Alpha: grease, handling and settled dust.
function relief(){
  const n=512,data=new Uint8Array(n*n*4);
  let seed=90458;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const lattice=(w,h)=>{
    const cells=Float32Array.from({length:w*h},rand);
    return (x,y)=>{
      const u=x*w/n,v=y*h/n,i=Math.floor(u),j=Math.floor(v);
      let a=u-i,b=v-j;a*=a*(3-2*a);b*=b*(3-2*b);
      const l=i%w,r=(i+1)%w,p=j%h*w,q=(j+1)%h*w;
      return (cells[p+l]*(1-a)+cells[p+r]*a)*(1-b)+(cells[q+l]*(1-a)+cells[q+r]*a)*b;
    };
  };
  const fine=lattice(170,170),pit=lattice(74,74),line=lattice(5,256),wire=lattice(9,113),band=lattice(3,31);
  const stain=[4,9,21,47,128].map(k=>lattice(k,k)),weight=[.34,.27,.19,.12,.08];
  const m=38,cell=n/m,sx=new Float32Array(m*m),sy=new Float32Array(m*m);
  for(let i=0;i<m*m;i++){sx[i]=.14+.72*rand();sy[i]=.14+.72*rand();}
  const clamp=v=>v<0?0:v>1?1:v;
  for(let y=0,k=0;y<n;y++)for(let x=0;x<n;x++,k+=4){
    const u=x/cell,v=y/cell,i=Math.floor(u),j=Math.floor(v);
    let near=9,next=9;
    for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
      const c=(i+a+m)%m+(j+b+m)%m*m,dx=i+a+sx[c]-u,dy=j+b+sy[c]-v,d=dx*dx+dy*dy;
      if(d<near){next=near;near=d;}else if(d<next)next=d;
    }
    const valley=clamp((Math.sqrt(next)-Math.sqrt(near))*2.7);
    data[k]=255*clamp(.62*fine(x,y)+.38*pit(x,y));
    data[k+1]=255*clamp(valley*(2-valley)*.84+.16*fine(x,y));
    data[k+2]=255*clamp(.5+1.1*(.5*line(x,y)+.32*wire(x,y)+.18*band(x,y)-.5));
    let age=0;for(let s=0;s<5;s++)age+=stain[s](x,y)*weight[s];
    data[k+3]=255*clamp(.5+2.1*(age-.5));
  }
  const map=new T.DataTexture(data,n,n);
  map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

const shared=`
flat varying vec3 vKind;
varying vec4 vCoat;
varying vec3 vInk,vBody,vFace;
varying vec2 vBench;
`;
const vertex=`attribute vec4 coat;
attribute vec2 kind;
attribute vec3 ink;
${shared}
#ifdef WIRELESS
  varying vec3 vSight,vPlace,vTurn;
  uniform mat4 cabinet;
#endif
`;
const place=`#include <begin_vertex>
  vKind=vec3(kind,coat.w);vCoat=coat;vInk=ink;vBench=uv;
  vBody=position*1000.;vFace=normal;
  #ifdef WIRELESS
    // Rigidly placed: the transpose undoes the rotation.
    vSight=vBody-1000.*((cameraPosition-modelMatrix[3].xyz)*mat3(modelMatrix));
    // Knob and cursor move, the lamps don't.
    mat4 fixture=cabinet*modelMatrix;
    vPlace=1000.*(fixture*vec4(position,1.)).xyz;vTurn=mat3(fixture)*normal;
  #endif
`;
const library=`${shared}
uniform sampler2D micro,atlas;
#ifdef WIRELESS
  varying vec3 vSight,vPlace,vTurn;
  uniform float power;
  uniform vec4 dial;
  // Two pea lamps behind the top edge of the scale.
  float pilot(vec2 p){
    vec2 a=(p-vec2(dial.x-.27*dial.z,dial.y+.46*dial.w))/vec2(66.,31.);
    vec2 b=(p-vec2(dial.x+.27*dial.z,dial.y+.46*dial.w))/vec2(66.,31.);
    return .23+.92*exp(-dot(a,a))+.86*exp(-dot(b,b));
  }
#endif
`;
// Slope of a height in millimetres, laid on through the bench coordinates.
const surface=`
  vec4 pick=vec4(equal(vec4(vKind.x),vec4(1.,2.,3.,-1.)));
  vec2 tile=vBench*(pick.x*vec2(.043)+pick.y*vec2(.0176)+pick.z*vec2(.0051,.0207)+vec2(.000001));
  float height=dot(texture2D(micro,tile),pick);
  float over=dot(texture2D(micro,tile+vec2(.001953,0.)),pick)-height;
  float across=dot(texture2D(micro,tile+vec2(0.,.001953)),pick)-height;
  float footprint=length(fwidth(vBench));
  vec2 slope=vec2(over,across)*vKind.z*(pick.x*.42+pick.y*.94+pick.z*.72);
  // The same blotches, twice: as large as a palm and as small as a nail.
  vec2 lie=abs(vFace.z)>.7?vBody.xy:abs(vFace.y)>.7?vBody.xz:vBody.zy;
  float grease=texture2D(micro,lie*.0061+.31).a,nick=texture2D(micro,lie*.0383+.17).a;
  float edge=vCoat.z;
  // Whole stretches of an edge are handled, others never. A constant fringe
  // of chips looks like a stitched seam.
  float worn=smoothstep(.72,.95,edge+1.35*(grease-.56)+.27*(nick-.5));
  float seat=clamp(-edge,0.,1.);
  vec3 base=diffuseColor.rgb;
  float metalnessFactor=vCoat.y;
  // Burnished high spots, matt where the sweep of a hand never comes.
  float roughnessFactor=vCoat.x*(.8+.42*grease)+.09*(1.-pick.z)*(.5-height)*step(.5,vKind.x);
  roughnessFactor+=pick.z*(.11*(nick-.5)+.17*smoothstep(.12,1.3,footprint));
  if(vKind.x==2.)base*=.71+.42*height;
  if(vKind.x==3.)base*=.86+.28*height;
  // Labels bring their own paper; legends only the lacquer they are in.
  vec4 print=texture2D(atlas,vInk.xy)*step(.5,vInk.z);
  {
    base=mix(base,print.rgb,print.a);
    metalnessFactor*=1.-print.a;
    roughnessFactor=mix(roughnessFactor,max(roughnessFactor,.58),print.a);
  }
  if(vKind.y<.5){
    base=mix(base,base*1.42+.011,worn*.75);roughnessFactor=mix(roughnessFactor,roughnessFactor*.63,worn);
  }else{
    vec3 bared=vKind.y<1.5?vec3(.30,.215,.137):vKind.y<2.5?vec3(.47,.285,.12):vec3(.36,.345,.32);
    float scrape=smoothstep(.3,.6,worn);
    base=mix(base,bared*(.62+.6*nick),scrape);
    metalnessFactor=mix(metalnessFactor,vKind.y<1.5?0.:.92,scrape);
    roughnessFactor=mix(roughnessFactor,vKind.y<1.5?.94:.46,scrape);
    slope*=1.-.7*scrape;
  }
  // Pits in old plate, then dust: on top, in corners, never on a rub.
  float speck=smoothstep(.73,.86,nick)*vCoat.y*(1.-pick.z);
  base=mix(base,vec3(.092,.057,.034),.62*speck);
  metalnessFactor*=1.-.8*speck;roughnessFactor+=.3*speck;
  float dust=clamp(.62*seat*(.5+nick)+smoothstep(.3,1.,vFace.y)*(.13+.36*smoothstep(.3,.95,grease)+.1*nick),0.,.66)*(1.-.7*worn);
  base=mix(base,vec3(.32,.27,.205),dust*.52);
  metalnessFactor*=1.-.62*dust;
  roughnessFactor=mix(roughnessFactor,.93,dust*.86);
  #ifdef WIRELESS
    vec3 emit=vec3(0.);vec2 rim=vec2(0.);
    if(vKind.x==4.){
      emit=base*pilot(vPlace.xy);base*=.55;
    }else if(vKind.x==5.){
      // Punched sheet. Look down through each hole: first its own wall, then
      // the cone and its surround where they really are behind the plate.
      const float pitch=4.1,radius=1.38;
      vec2 g=vec2(pitch,pitch*1.7320508);
      vec2 a=mod(vBench,g)-.5*g,b=mod(vBench+.5*g,g)-.5*g;
      vec2 local=dot(a,a)<dot(b,b)?a:b;
      vec3 sight=normalize(vSight);
      vec2 ray=sight.xy/max(.12,-sight.z);
      float aa=.5*footprint+.02,d=length(local);
      float hole=mix(1.-smoothstep(radius-aa,radius+aa,d),.41,smoothstep(1.1,2.6,footprint));
      float wall=smoothstep(radius-aa,radius+aa,length(local+ray*1.1));
      vec2 back=vBench+ray*7.;
      float rho=length(back),deep=length(vBench+ray*(8.+16.*(1.-smoothstep(12.,45.,rho))));
      float basket=smoothstep(46.,47.5,rho)*(1.-smoothstep(52.,53.,rho));
      vec3 cone=vec3(.052,.043,.034)*(.55+.45*smoothstep(8.,47.,deep))*(.88+.12*sin(deep*1.9));
      cone=mix(cone,vec3(.12,.105,.085),1.-smoothstep(12.,13.2,deep));
      cone=mix(cone,vec3(.016,.014,.012),smoothstep(41.,43.,rho));
      cone=mix(cone,vec3(.088,.083,.074),basket);
      cone*=.34+.5*smoothstep(-26.,54.,back.y);
      base=mix(base,mix(cone,base*.34,wall),hole);
      metalnessFactor*=1.-hole*(1.-.8*wall);
      roughnessFactor=mix(roughnessFactor,.9,hole*(1.-wall));
      rim=-local/max(d,.01)*.58*smoothstep(radius+.62,radius+.05,d)*(1.-hole)*(1.-smoothstep(.5,1.4,footprint));
    }
  #endif
  diffuseColor.rgb=base;
`;
const bumps=`
  {
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 sx=cross(dy,normal),sy=cross(normal,dx);
    vec2 ux=dFdx(vBench),uy=dFdy(vBench);
    #ifdef WIRELESS
      slope+=rim;
    #endif
    float area=dot(dx,sx);
    vec3 gradient=(sx*dot(slope,ux)+sy*dot(slope,uy))*.001;
    normal=normalize(normal-sign(area)*gradient/max(1.e-12,abs(area)));
  }
`;
const spill=`
  #ifdef WIRELESS
    totalEmissiveRadiance+=emit*power*vec3(1.,.77,.47);
    // The lit strip reaches the lands and knobs just below it.
    if(power>.001&&vKind.x!=4.){
      vec3 to=vec3(clamp(vPlace.x,dial.x-.5*dial.z,dial.x+.5*dial.z),dial.y,39.)-vPlace;
      float d2=dot(to,to);
      vec3 l=to*inversesqrt(d2+1.);
      float got=max(0.,dot(normalize(vTurn),l))*max(0.,.1-l.z)*(420./(d2+240.));
      totalEmissiveRadiance+=got*power*vec3(1.,.56,.21)*(diffuseColor.rgb*.8+.05);
    }
  #endif
`;
function finish(shader,uniforms){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>',place);
  shader.fragmentShader=library+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',surface).replace('#include <metalnessmap_fragment>','')
    .replace('#include <normal_fragment_maps>',bumps)
    .replace('#include <emissivemap_fragment>',spill);
}
// Window perspex and polystyrene: nearly absent face on, a pane at grazing
// angles. Reflections, dust and hairlines keep their strength over it.
function clear(shader,uniforms){
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=vertex+shader.vertexShader.replace('#include <begin_vertex>',place);
  shader.fragmentShader=library+shader.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      vec2 lie=abs(vFace.z)>.7?vBody.xy:abs(vFace.y)>.7?vBody.xz:vBody.zy;
      float grease=texture2D(micro,lie*.0067+.13).a,nick=texture2D(micro,lie*.041+.6).a;
      vec2 turned=mat2(.83,.56,-.56,.83)*lie;
      float hair=smoothstep(.79,.93,texture2D(micro,turned*vec2(.0021,.0109)+.4*grease).b);
      hair=max(hair,smoothstep(.83,.95,texture2D(micro,turned.yx*vec2(.0017,.0127)).b));
      float film=vCoat.w*(.10+.42*smoothstep(.41,.9,grease)+.17*smoothstep(.6,.95,nick));
      float roughnessFactor=clamp(vCoat.x+.34*film*grease+.3*hair,.05,.9);`)
    .replace('#include <metalnessmap_fragment>','float metalnessFactor=0.;')
    .replace('#include <opaque_fragment>',`
      float skim=1.-saturate(abs(dot(normal,normalize(vViewPosition))));
      float body=min(.86,vCoat.y+.52*pow(skim,3.)+.10*film+.07*hair*vCoat.w+.30*max(0.,vCoat.z));
      vec3 glint=reflectedLight.directSpecular+reflectedLight.indirectSpecular*(.34+.66*skim);
      diffuseColor.a=min(1.,body+max(glint.r,max(glint.g,glint.b)));
      outgoingLight=(totalDiffuse*body+glint)/max(.02,diffuseColor.a);
      #include <opaque_fragment>`);
}

export function matter(atlas){
  const micro={value:relief()},ink={value:atlas};
  const make=(patch,uniforms,defines,options)=>{
    const m=new T.MeshStandardMaterial({vertexColors:true,...options});
    Object.assign(m.defines,defines);
    const all={micro,atlas:ink,...uniforms};
    m.onBeforeCompile=shader=>patch(shader,all);
    m.customProgramCacheKey=()=>'analog.'+patch.name;
    return m;
  };
  const power={value:0},dial={value:new T.Vector4()},cabinet={value:new T.Matrix4()};
  const pane={transparent:true,depthWrite:false};
  return {power,dial,cabinet,micro:micro.value,
    solid:make(finish,{},{}),
    wireless:make(finish,{power,dial,cabinet},{WIRELESS:1}),
    clear:make(clear,{},{},pane)};
}
