import {CanvasTexture,HalfFloatType,Mesh,MeshStandardMaterial,PerspectiveCamera,PlaneGeometry,SRGBColorSpace,UnsignedByteType,Vector3,Vector4,WebGLRenderTarget} from 'three';

const w=.759,h=.703;
export const glassPoint={value:new Vector4(0,0,0,0)};
// Project the existing torch across the pane. No second lamp or shadow map.
// The finite aperture keeps the return off faces that can't see the glass.
export const glassRay=`
  #if NUM_SPOT_LIGHTS > 0
  if(glassPoint.w>0.){
    SpotLight torch=spotLights[0];
    vec3 origin=worldDir*torch.position+cameraPosition-glassPoint.xyz;
    origin.z=-origin.z;
    vec3 ray=hitPoint-glassPoint.xyz-origin;
    vec2 aperture=abs(origin.xy-ray.xy*(origin.z/max(ray.z,.03)))/vec2(${w/2},${h/2});
    float rim=1.-smoothstep(.73,1.08,max(aperture.x,aperture.y));
    vec3 direction=normalize(-ray);
    float cone=dot(worldDir*torch.direction,direction*vec3(1.,1.,-1.));
    // The silver returns the centre of the torch, not a broad white fill
    // that illuminates the whole doorway and both sides of the jaw equally.
    float iris=smoothstep(torch.coneCos,1.,cone);
    float centre=1.-smoothstep(.004,.028,1.-cone);
    directLight.color=vec3(.68,.733,.76)*torch.color*(rim*iris*(.246+.577*centre)/(.49+dot(ray,ray)));
    directLight.direction=mat3(viewMatrix)*direction;
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  #endif
`;

// A child's finger marks, with the long drip where it hesitated. The mask
// changes the wetness of the glass; it doesn't light up like an overlay.
function condensation() {
  const paper=document.createElement('canvas');paper.width=paper.height=768;
  const ctx=paper.getContext('2d');ctx.scale(2,2);
  ctx.fillStyle='#000';ctx.fillRect(0,0,384,384);
  ctx.strokeStyle='#fff';ctx.lineJoin=ctx.lineCap='round';
  ctx.translate(33,17);ctx.scale(.884,.957);
  function stroke(width,path){
    ctx.beginPath();ctx.lineWidth=width;
    ctx.moveTo(path[0],path[1]);
    for(let i=2;i<path.length;i+=2)ctx.lineTo(path[i],path[i+1]);
    ctx.stroke();
  }
  for(const [i,path] of [
    [94,193,99,103,128,161,161,98,170,196],
    [205,107,233,151],[268,98,236,150,229,204],
    [19,217,49,303,83,211],
    [131,216,109,224,97,255,104,292,125,304,147,287,153,252,143,223,127,214],
    [181,211,178,305],
    [250,224,226,213,206,233,201,269,213,298,243,293],
    [318,209,279,217,276,303,323,294],[278,260,311,252]
  ].entries())stroke(8.9+Math.sin(4*i)*1.6,path);
  ctx.globalAlpha=.53;
  for(const [x,y,n] of [[94,193,31],[170,196,18],[229,204,24],[49,303,43],[125,304,62],
    [178,305,17],[213,298,29],[276,303,55],[322,294,21],[83,211,12]]) {
    stroke(2,[x,y,x+.67,y+n*.48,x+.28,y+n]);
    stroke(4,[x+.26,y+n-2,x+.29,y+n]);
  }
  return new CanvasTexture(paper);
}

// Reflect only the house and the hunter. A player whose shoes are already
// on the jetty leaves a shadow but no reflection. In particular the floating
// first-person hands mustn't get into the glass or its shadow pass.
const reflected=6;
export function reflectRooms(scene,buildings) {
  // Silver returns the room, never the thing following the boy.
  buildings.traverse(o=>{if(o.isMesh&&!o.userData.silver)o.layers.enable(reflected);});
  for(const light of scene.children)if(light.isLight)light.layers.enable(reflected);
}

function workshop() {
  // The three washstands face south. The mirror itself is the off-axis near
  // rectangle for an eye at (x,y,-z) on the other side of its wall. Even in
  // stereo we draw just that rectangle, never another full-sized frame or
  // more forest. The next eye can reuse the target after the first draw.
  let image,last,maxWidth;
  const plane=new PlaneGeometry(w,h),back=new PerspectiveCamera(),eye=new Vector3();
  back.rotation.y=Math.PI;back.layers.set(reflected);
  const trace={value:condensation()},face={value:null},crop={value:1};
  function render(renderer,world,camera){
    eye.setFromMatrixPosition(camera.matrixWorld).sub(this.position);
    if(eye.z<=.01)return;
    // Allocate at most one plane-sized target for all three rooms. Use a
    // sub-rectangle when backing away instead of reallocating on each step.
    // MSAA also turns the thin, alpha-to-coverage hair back into filaments.
    const target=renderer.getRenderTarget(),xr=renderer.xr.enabled;
    const height=camera.viewport?.w??target?.height??renderer.domElement.height;
    const pixels=.5*w*height*camera.projectionMatrix.elements[5]/Math.max(.12,eye.length());
    const cap=Math.min(maxWidth,Math.max(512,128*Math.ceil(height/128)));
    const size=Math.min(cap,Math.max(256,64*Math.ceil(pixels*1.12/64)));
    if(!image||image.width<size||image.width>cap){
      image?.dispose();
      const width=size<=384?384:cap;
      image=new WebGLRenderTarget(width,Math.round(width*h/w),{type:world.userData.hdr?HalfFloatType:UnsignedByteType,
        samples:Math.min(4,renderer.capabilities.maxSamples),resolveDepthBuffer:false});
      if(!world.userData.hdr)image.texture.colorSpace=SRGBColorSpace;
      image.scissorTest=true;face.value=image.texture;
    }
    last=this;crop.value=size/image.width;
    image.viewport.set(0,0,size,Math.round(size*h/w));image.scissor.copy(image.viewport);
    back.position.copy(this.position).add(eye);back.position.z-=2*eye.z;
    back.near=eye.z;back.far=eye.z+19;
    back.projectionMatrix.makePerspective(eye.x-w/2,eye.x+w/2,h/2-eye.y,-h/2-eye.y,back.near,back.far);
    back.projectionMatrixInverse.copy(back.projectionMatrix).invert();
    back.updateMatrixWorld();
    const auto=renderer.shadowMap.autoUpdate,update=world.matrixWorldAutoUpdate;
    try {
      world.matrixWorldAutoUpdate=renderer.xr.enabled=renderer.shadowMap.autoUpdate=false;
      renderer.setRenderTarget(image);renderer.state.buffers.depth.setMask(true);
      if(!renderer.autoClear)renderer.clear();
      glassPoint.value.set(this.position.x,this.position.y,this.position.z,1);
      renderer.render(world,back);
    } finally {
      glassPoint.value.w=0;
      world.matrixWorldAutoUpdate=update;renderer.xr.enabled=xr;renderer.shadowMap.autoUpdate=auto;
      renderer.setRenderTarget(target);
      if(camera.viewport)renderer.state.viewport(camera.viewport);
    }
  }
  return (k,place)=>{
    const farm=k.house==='farm',words={value:0},steamed={value:1};
    const film=new MeshStandardMaterial({color:0x80968f,roughness:.61});
    film.onBeforeCompile=s=>{
      Object.assign(s.uniforms,{face,crop,trace,words,steamed,tarnish:{value:k.mats.streaks.map}});
      s.vertexShader='varying vec2 paneUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npaneUV=uv;');
      s.fragmentShader='varying vec2 paneUV;uniform sampler2D face,trace,tarnish;uniform float crop,words,steamed;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec2 uvp=vec2(1.-paneUV.x,paneUV.y);
          float abrasion=texture2D(tarnish,paneUV).a;
          float edge=max(abs(paneUV.x-.5),abs(paneUV.y-.5));
          float margins=smoothstep(.338,.504,edge+.046*abrasion);
          float fogging=steamed*(.083+words*.124+abrasion*.25)+margins*(.147+abrasion*.49);
          vec2 slip=vec2(.006*abrasion,.0013*sin(91.*paneUV.x));
          float finger=texture2D(trace,paneUV+slip).r*smoothstep(.14,.99,words);
          vec2 warp=vec2(.0018*sin(9.*uvp.x)+.0007*abrasion,.0014*sin(8.*uvp.y));
          vec2 windowUV=clamp(uvp+warp*(.233+margins),.0025,.9975)*crop;
          vec3 silver=texture2D(face,windowUV).rgb*vec3(.806,.84,.817);
          outgoingLight=mix(silver*(1.-finger*.49),outgoingLight/(1.+.28*outgoingLight),clamp(fogging,0.,.95)*(1.-finger*.97));
          #include <opaque_fragment>
        `);
    };
    const m=new Mesh(plane,film);
    m.userData.silver=true;m.name=k.house+'.mirror';
    m.position.copy(place);m.updateMatrix();m.matrixAutoUpdate=false;
    m.receiveShadow=true;m.visible=false;m.onBeforeRender=render;
    m.getRenderTarget=()=>last===m?image:null;
    k.scene.add(m);
    k.motion.push((dt,v)=>{
      const d=place.distanceToSquared(v.eye);
      // Walls and the cabinet back still occlude at a distance. Do not pay
      // for a reflection when the viewer is on another floor or behind it.
      m.visible=d<45&&v.eye.y<place.y+1.24&&v.eye.z>place.z&&v.eye.x>place.x-1.47;
      if(last===m&&d>81){image.dispose();image=last=face.value=null;}
      if(m.visible)maxWidth=v.quality==='high'?(v.xr?576:1280):(v.xr?384:512);
      const close=m.visible&&v.hunter&&v.hunter.distanceToSquared(place)<39;
      steamed.value=Math.min(1,Math.max(.028,steamed.value+dt*(close?-2.13:.41)));
      if(farm){
        const awake=v.night>.6&&d<6;
        words.value=Math.min(1,Math.max(0,words.value+dt*(close?-1.93:awake?.785:-.44)));
      }
    });
  };
}

export function silver(k,x,y,z) {
  const glass=k.point(x,y,z);
  k.space.sights.push({id:'mirror',x:glass.x,y:glass.y,z:glass.z,reach:1.9,front:.2});
  (k.mirror??=workshop())(k,glass);
}
