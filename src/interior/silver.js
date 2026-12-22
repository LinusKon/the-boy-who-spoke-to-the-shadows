import {CanvasTexture,HalfFloatType,Mesh,MeshStandardMaterial,PerspectiveCamera,PlaneGeometry,UnsignedByteType,Vector3,Vector4,WebGLRenderTarget} from 'three';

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
    directLight.color=vec3(.65,.772,.733)*torch.color*(rim*smoothstep(torch.coneCos,1.,cone)/(.44+dot(ray,ray)));
    directLight.direction=mat3(viewMatrix)*direction;
    directLight.visible=true;
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
  }
  #endif
`;

// A child's finger marks, with the long drip where it hesitated. The mask
// changes the wetness of the glass; it doesn't light up like an overlay.
function condensation() {
  const paper=document.createElement('canvas');paper.width=paper.height=384;
  const ctx=paper.getContext('2d');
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
    [41,128,57,205,71,165,91,199,104,116],
    [119,128,124,192],[150,110,156,189],[120,158,155,149],
    [208,114,174,118,178,189,212,178],[175,150,197,144],
    [235,183,230,109,254,102,266,108,262,129,234,146,275,176],
    [332,94,289,100,295,176,331,161],[290,138,321,128],
    [73,302,91,222,118,303],[77,272,112,267],
    [136,310,131,229,160,267,179,216,192,291],
    [232,214,263,210],[246,215,253,283],[234,285,269,280],
    [283,218,295,201,318,199,325,216,305,243,304,257],[306,276,306,277]
  ].entries())stroke(7.5+Math.sin(4*i)*1.43,path);
  ctx.globalAlpha=.53;
  for(const [x,y,n] of [[57,205,57],[92,199,24],[155,186,29],[177,190,16],[275,176,84],
    [293,176,12],[76,303,17],[136,310,51],[160,269,27],[254,282,39],[307,274,81]]) {
    stroke(2,[x,y,x+.67,y+n*.48,x+.28,y+n]);
    stroke(4,[x+.26,y+n-2,x+.29,y+n]);
  }
  return new CanvasTexture(paper);
}

// Reflect only the house and the hunter. A player whose shoes are already
// on the jetty leaves a shadow but no reflection. In particular the floating
// first-person hands mustn't get into the glass or its shadow pass.
const reflected=6;
export function reflectRooms(scene,buildings,creature) {
  const reflect=o=>{if(o.isMesh&&!o.userData.silver)o.layers.enable(reflected);};
  buildings.traverse(reflect);creature.root.traverse(reflect);
  for(const light of scene.children)if(light.isLight)light.layers.enable(reflected);
}

function workshop() {
  // The three washstands face south. The mirror itself is the off-axis near
  // rectangle for an eye at (x,y,-z) on the other side of its wall. Even in
  // stereo we draw just that rectangle, never another full-sized frame or
  // more forest. The next eye can reuse the target after the first draw.
  let image;
  const plane=new PlaneGeometry(w,h),back=new PerspectiveCamera(),eye=new Vector3();
  back.rotation.y=Math.PI;back.layers.set(reflected);
  const trace={value:condensation()},face={value:null};
  function render(renderer,world,camera){
    eye.setFromMatrixPosition(camera.matrixWorld).sub(this.position);
    if(eye.z<=.01)return;
    if(!image){
      image=new WebGLRenderTarget(384,356,{type:world.userData.hdr?HalfFloatType:UnsignedByteType});
      face.value=image.texture;
    }
    back.position.copy(this.position).add(eye);back.position.z-=2*eye.z;
    back.near=eye.z;back.far=eye.z+19;
    back.projectionMatrix.makePerspective(eye.x-w/2,eye.x+w/2,h/2-eye.y,-h/2-eye.y,back.near,back.far);
    back.projectionMatrixInverse.copy(back.projectionMatrix).invert();
    back.updateMatrixWorld();
    const target=renderer.getRenderTarget(),xr=renderer.xr.enabled;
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
      Object.assign(s.uniforms,{face,trace,words,steamed,tarnish:{value:k.mats.streaks.map}});
      s.vertexShader='varying vec2 paneUV;\n'+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\npaneUV=uv;');
      s.fragmentShader='varying vec2 paneUV;uniform sampler2D face,trace,tarnish;uniform float words,steamed;\n'+s.fragmentShader
        .replace('#include <opaque_fragment>',`
          vec2 uvp=vec2(1.-paneUV.x,paneUV.y);
          float abrasion=texture2D(tarnish,paneUV).a;
          float edge=max(abs(paneUV.x-.5),abs(paneUV.y-.5));
          float fogging=steamed*(.108+words*.066+abrasion*.31)+smoothstep(.37,.51,edge)*(.21+abrasion*.45);
          float finger=texture2D(trace,paneUV).r*smoothstep(.13,1.,words);
          vec2 wobble=vec2(.0021*sin(25.*uvp.x)+.007*abrasion,.0017*sin(19.*uvp.y));
          vec3 silver=texture2D(face,uvp+wobble).rgb*vec3(.74,.84,.79);
          outgoingLight=mix(silver*(1.-finger*.48),outgoingLight,clamp(fogging,0.,.95)*(1.-finger*.89));
          #include <opaque_fragment>
        `);
    };
    const m=new Mesh(plane,film);
    m.userData.silver=true;m.name=k.house+'.mirror';
    m.position.copy(place);m.updateMatrix();m.matrixAutoUpdate=false;
    m.receiveShadow=true;m.visible=false;m.onBeforeRender=render;
    k.scene.add(m);
    k.motion.push((dt,v)=>{
      const d=place.distanceToSquared(v.eye);
      // Walls and the cabinet back still occlude at a distance. Do not pay
      // for a reflection when the viewer is on another floor or behind it.
      m.visible=d<45&&v.eye.y<place.y+1.24&&v.eye.z>place.z&&v.eye.x>place.x-1.47;
      const close=m.visible&&v.hunter&&v.hunter.distanceToSquared(place)<39;
      steamed.value=Math.min(1,Math.max(.061,steamed.value+dt*(close?-2.13:.41)));
      if(farm){
        const awake=v.night>.6&&d<6;
        words.value=Math.min(1,Math.max(0,words.value+dt*(close?-1.93:awake?.785:-.44)));
      }
    });
  };
}

export function silver(k,x,y,z) {
  (k.mirror??=workshop())(k,k.point(x,y,z));
}
