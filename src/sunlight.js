import * as T from 'three';

// Layers 1 and 2 belong to the headset. The sun sees the world plus the
// off-camera forest, never the colour impostors. Only lights use passLayer.
export const sunLayer=3, torchLayer=4;
const passLayer=5;
// What the sun's map covers, in metres of light space.
export const sunView={left:-47,right:47,top:30,bottom:-18,near:2,far:450};

// A finger is smaller than one texel of the landscape map. Render only
// the boy at about 2 mm resolution, with the same light, depth interval and
// receiver bias. Remap the sun's existing UVs, also in mirrors and stereo.
function portrait(scene,camera,boy){
  const halfW=.98,halfH=1.225,close=camera.clone(),centre=new T.Vector3();
  function draw(renderer){
    const {atlas,frame}=scene.userData.portrait;
    if(!boy.visible){frame.set(0,0,0,0);return;}
    centre.copy(boy.position);centre.y+=1.12;
    centre.applyMatrix4(camera.matrixWorldInverse);
    close.position.copy(camera.position);close.quaternion.copy(camera.quaternion);
    close.left=centre.x-halfW;close.right=centre.x+halfW;
    close.top=centre.y+halfH;close.bottom=centre.y-halfH;close.updateProjectionMatrix();
    const dx=camera.right-camera.left,dy=camera.top-camera.bottom;
    frame.set((centre.x-camera.left)/dx,(centre.y-camera.bottom)/dy,dx/(2*halfW),dy/(2*halfH));
    renderer.setRenderTarget(atlas);renderer.clear(false,true,false);renderer.render(boy,close);
  }
  return {draw,prepare(renderer){renderer.compile(boy,close);}};
}

// Keep one native PCF map for surfaces, reflections and volumetrics. Between
// landscape updates, put back the bare depths under the old silhouettes, save
// the depths at their new locations, then draw the moving casters. Save all
// tiles first: the snare overlaps the hunter. No extra sampler or full-map copy.
export function movingShadows(scene,{key,torch},boy,hunter,rope){
  const shadow=key.shadow, camera=shadow.camera, beam=torch.shadow;
  const actors=new T.Scene(), pass=new T.OrthographicCamera();
  const detail=portrait(scene,camera,boy);
  actors.add(hunter,rope);scene.add(actors);
  // Identity parent: the main scene traversal already updates both rigs.
  actors.matrixAutoUpdate=actors.matrixWorldAutoUpdate=false;
  const casters=[];
  actors.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const surface=mesh.material;
    const depth=mesh.castShadow?new T.MeshDepthMaterial({
      side:surface.side===T.DoubleSide?T.DoubleSide:T.BackSide,
      alphaTest:surface.alphaTest,map:surface.alphaTest?surface.map:null,colorWrite:false
    }):null;
    if(depth&&mesh.customDepthMaterial){
      depth.onBeforeCompile=mesh.customDepthMaterial.onBeforeCompile;
      depth.customProgramCacheKey=mesh.customDepthMaterial.customProgramCacheKey;
    }
    casters.push({mesh,surface,depth,visible:false});
  });
  // This pass shares Three's light state with the main camera. Keep the
  // same light counts so rebuilding the map doesn't invalidate lit programs.
  for(const light of scene.children)if(light.isLight)light.layers.enable(passLayer);
  pass.layers.set(passLayer);
  const centre=new T.Vector3();
  function tile(root,bounds){
    const w=Math.ceil(2*bounds.radius*shadow.mapSize.x/(camera.right-camera.left))+2;
    const h=Math.ceil(2*bounds.radius*shadow.mapSize.y/(camera.top-camera.bottom))+2;
    // Include enough travel for several strides. A walking frame normally
    // only copies the small old footprint back, not a second depth read.
    const width=2*w,height=2*h;
    const target=new T.WebGLRenderTarget(width,height,{format:T.RedFormat,depthTexture:new T.DepthTexture(width,height)});
    return {root,bounds,target,w,h,region:new T.Box2(),source:new T.Box2(),origin:new T.Vector2(),saved:false};
  }
  const hunterTile=tile(hunter,hunter.children.find(m=>m.castShadow).boundingSphere);
  const ropeTile=tile(rope,new T.Box3().setFromObject(rope).getBoundingSphere(new T.Sphere()));
  const tiles=[hunterTile,ropeTile];
  const saved=tile=>tile.saved;
  function stamp(renderer,rebuilt){
    const {width,height,depthTexture}=shadow.map;
    for(const tile of tiles){
      const {target,region,source,origin,root,bounds,w,h}=tile;
      if(!root.visible){tile.saved=false;continue;}
      centre.copy(bounds.center).applyMatrix4(root.matrixWorld).applyMatrix4(shadow.matrix);
      const x=Math.round(centre.x*width-w/2),y=Math.round(centre.y*height-h/2);
      if(x>=width||x+w<=0||y>=height||y+h<=0){tile.saved=false;continue;}
      origin.set(T.MathUtils.clamp(x,0,width-w),T.MathUtils.clamp(y,0,height-h));
      if(rebuilt||!tile.saved||origin.x<region.min.x||origin.y<region.min.y||
          origin.x+w>region.max.x||origin.y+h>region.max.y){
        region.min.set(T.MathUtils.clamp(x-(w>>1),0,width-target.width),T.MathUtils.clamp(y-(h>>1),0,height-target.height));
        region.max.set(region.min.x+target.width,region.min.y+target.height);
        renderer.initRenderTarget(target);
        renderer.copyTextureToTexture(depthTexture,target.depthTexture,region);
        tile.saved=true;
      }
      source.min.subVectors(origin,region.min);
      source.max.set(source.min.x+w,source.min.y+h);
    }
    if(!tiles.some(saved))return;
    for(const caster of casters){
      const {mesh,depth}=caster;
      caster.visible=mesh.visible;
      if(depth)mesh.material=depth;else mesh.visible=false;
    }
    try{
      renderer.setRenderTarget(shadow.map);
      renderer.render(actors,camera);
    }finally{
      for(const {mesh,surface,visible} of casters){
        mesh.material=surface;mesh.visible=visible;
      }
    }
  }
  // Scene compilation only sees the surface materials. Link the shadow-only
  // rig in its unlit pass, and cutouts with the main light count but no fog,
  // just like Three's depth pass. Neither needs to be in view on the dock.
  function prepare(renderer){
    const target=renderer.getRenderTarget(),fog=scene.fog;
    detail.prepare(renderer);
    renderer.setRenderTarget(tiles[0].target);
    try{
      for(const {mesh,depth,surface} of casters)if(depth){
        mesh.material=depth;
        try{renderer.compile(mesh,camera,actors);}finally{mesh.material=surface;}
      }
      scene.fog=null;
      const screens=new Set();
      scene.traverse(mesh=>{
        const m=mesh.material;
        if(!mesh.castShadow||mesh.isInstancedMesh||!m?.alphaTest||!m.map||screens.has(m))return;
        screens.add(m);
        const depth=mesh.customDepthMaterial??=new T.MeshDepthMaterial({map:m.map,alphaTest:m.alphaTest,
          side:m.side===T.DoubleSide?T.DoubleSide:T.BackSide});
        mesh.material=depth;
        try{renderer.compile(mesh,pass,scene);}finally{mesh.material=m;}
      });
    }finally{
      scene.fog=fog;renderer.setRenderTarget(target);
    }
  }
  let pending=false,poseDirty=true;
  scene.onBeforeRender=(renderer,world,eye,target)=>{
    if(!pending)return;
    pending=false; // Not again in the water reflection or the landscape pass.
    const stamping=hunter.visible||rope.visible;
    const xr=renderer.xr.enabled,clear=renderer.autoClear,rebuilt=shadow.needsUpdate;
    const worldUpdate=scene.matrixWorldAutoUpdate,beamUpdate=beam.needsUpdate;
    renderer.xr.enabled=false;renderer.autoClear=false;
    try{
      if(rebuilt&&stamping){
        // World transforms are already current here. Let Three render the
        // actual shadow casters (alpha cutouts, deforming grass, doors, etc.).
        scene.matrixWorldAutoUpdate=false;actors.visible=false;
        // Leave the flashlight update for the main pass with actors present.
        beam.needsUpdate=false;
        renderer.render(scene,pass);
        actors.visible=true;
      }else if(!rebuilt){
        for(const {saved,target,source,origin} of tiles)if(saved){
          renderer.copyTextureToTexture(target.depthTexture,shadow.map.depthTexture,source,origin);
        }
      }
      if(poseDirty){detail.draw(renderer);poseDirty=false;}
      if(stamping)stamp(renderer,rebuilt);
      else for(const tile of tiles)tile.saved=false;
    }finally{
      scene.matrixWorldAutoUpdate=worldUpdate;actors.visible=true;beam.needsUpdate=beamUpdate;
      renderer.setRenderTarget(target);renderer.xr.enabled=xr;renderer.autoClear=clear;
    }
  };
  return {prepare,refresh(changed){
    poseDirty||=shadow.needsUpdate||changed;
    pending=poseDirty||hunter.visible||rope.visible||hunterTile.saved||ropeTile.saved;
  }};
}
