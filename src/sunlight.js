import * as T from 'three';

// Layers 1 and 2 belong to the headset. The sun sees the world plus the
// off-camera forest, never the colour impostors. Only lights use passLayer.
export const sunLayer=3, torchLayer=4;
const passLayer=5;

// Keep one native PCF map for surfaces, reflections and volumetrics. Between
// landscape updates, put back the bare depths under the old silhouettes, save
// the depths at their new locations, then draw the moving casters. Save all
// tiles first: the snare overlaps the hunter. No extra sampler or full-map copy.
export function movingShadows(scene,{key,torch},boy,hunter,rope){
  const shadow=key.shadow, camera=shadow.camera, beam=torch.shadow;
  const actors=new T.Scene(), pass=new T.OrthographicCamera();
  // The head is a sun silhouette, not a solid between the boy's eyes
  // and his own light when he draws it close to a wall or a stalk.
  boy.layers.set(sunLayer);
  actors.add(boy,hunter,rope);scene.add(actors);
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
  const tiles=[tile(boy,boy.boundingSphere),hunterTile,ropeTile];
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
  let pending=false;
  scene.onBeforeRender=(renderer,world,eye,target)=>{
    if(!pending)return;
    pending=false; // Not again in the water reflection or the landscape pass.
    if(!boy.visible&&!hunter.visible&&(shadow.needsUpdate||!tiles.some(saved))){
      for(const tile of tiles)tile.saved=false;
      return;
    }
    const xr=renderer.xr.enabled,clear=renderer.autoClear,rebuilt=shadow.needsUpdate;
    const worldUpdate=scene.matrixWorldAutoUpdate,beamUpdate=beam.needsUpdate;
    renderer.xr.enabled=false;renderer.autoClear=false;
    try{
      if(rebuilt){
        // World transforms are already current here. Let Three render the
        // actual shadow casters (alpha cutouts, deforming grass, doors, etc.).
        scene.matrixWorldAutoUpdate=false;actors.visible=false;
        // Leave the flashlight update for the main pass with actors present.
        beam.needsUpdate=false;
        renderer.render(scene,pass);
        actors.visible=true;
      }else{
        for(const {saved,target,source,origin} of tiles)if(saved){
          renderer.copyTextureToTexture(target.depthTexture,shadow.map.depthTexture,source,origin);
        }
      }
      stamp(renderer,rebuilt);
    }finally{
      scene.matrixWorldAutoUpdate=worldUpdate;actors.visible=true;beam.needsUpdate=beamUpdate;
      renderer.setRenderTarget(target);renderer.xr.enabled=xr;renderer.autoClear=clear;
    }
  };
  return changed=>{pending=shadow.needsUpdate||hunter.visible||hunterTile.saved||ropeTile.saved||changed;};
}
