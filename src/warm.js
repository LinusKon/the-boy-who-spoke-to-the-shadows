import {BufferAttribute,BufferGeometry,InstancedMesh,Mesh,Scene,SkinnedMesh,SRGBColorSpace,Vector4,WebGLRenderTarget} from 'three';

function firstThree(a){
  return new BufferAttribute(a.array.subarray(0,3*a.itemSize),a.itemSize,a.normalized);
}

function sample(o){
  const {geometry:g,material:m}=o,triangle=new BufferGeometry();
  for(const [key,a] of Object.entries(g.attributes))triangle.setAttribute(key,firstThree(a));
  for(const [key,targets] of Object.entries(g.morphAttributes))triangle.morphAttributes[key]=targets.map(firstThree);
  triangle.morphTargetsRelative=g.morphTargetsRelative;
  if(o.isInstancedMesh){
    const mesh=new InstancedMesh(triangle,m,1);
    if(o.instanceColor)mesh.setColorAt(0,m.color);
    return mesh;
  }
  if(o.isSkinnedMesh){
    const mesh=new SkinnedMesh(triangle,m);
    mesh.bind(o.skeleton,o.bindMatrix);
    return mesh;
  }
  return new Mesh(triangle,m);
}

// On Metal a linked WebGL program isn't a render pipeline yet. The first draw
// also specializes it for the vertex layout, blending and MSAA attachments.
// Exercise the actual lit materials without uploading every distant room.
export async function warmSurfaces(renderer,scene,camera,target,progress,restoring){
  const stage=new Scene(),seen=new Set(),samples=[];
  stage.matrixWorldAutoUpdate=false;
  stage.fog=scene.fog;stage.environment=scene.environment;
  // Borrow the live lights without moving them or rendering their shadows.
  scene.traverseVisible(o=>{if(o.isLight)stage.children.push(o);});
  scene.traverse(o=>{
    const m=o.material,g=o.geometry;
    if(!o.isMesh||!m?.isMeshStandardMaterial||!m.visible)return;
    // Several rooms use the same program with different maps. Where a
    // material has multiple variants (e.g. hanging and fallen apples),
    // currentProgram only describes the last one seen by compileAsync.
    const {programs,currentProgram}=renderer.properties.get(m);
    const morph=g.morphAttributes;
    // After context loss the original uploads are gone too. Give each
    // material its own turn to restore its maps before it comes into view.
    const key=!restoring&&programs.size===1?currentProgram:
      `${m.id}/${o.type}/${!!o.isInstancedMesh}/${!!o.instanceColor}/${morph.position?.length}/${!!morph.normal}`;
    if(seen.has(key))return;
    seen.add(key);
    const mesh=sample(o);
    mesh.frustumCulled=false;
    samples.push(mesh);
  });
  const shadows=renderer.shadowMap,gl=renderer.getContext();
  const lights=stage.children.length;
  // Reflections are single-sampled HDR, or sRGB8 when drawing directly
  // to the canvas. In the latter case keep the warm-up beneath the loader.
  const mirror=target?.samples===0?null:new WebGLRenderTarget(1,1,
    target?{type:target.texture.type}:{colorSpace:SRGBColorSpace});
  const scissor=target?null:renderer.getScissor(new Vector4());
  const clipping=renderer.getScissorTest();
  try{
    if(!target){renderer.setScissor(0,0,1,1);renderer.setScissorTest(true);}
    for(let i=0;i<samples.length;){
      if(gl.isContextLost())throw Error('Graphics interrupted during startup');
      stage.children.length=lights;
      const end=Math.min(i+4,samples.length);
      while(i<end)stage.add(samples[i++]);
      const {autoUpdate,needsUpdate}=shadows;
      try{
        shadows.autoUpdate=shadows.needsUpdate=false;
        renderer.setRenderTarget(target);
        renderer.render(stage,camera);
        if(mirror){
          renderer.setRenderTarget(mirror);
          renderer.render(stage,camera);
        }
      }finally{
        shadows.autoUpdate=autoUpdate;shadows.needsUpdate=needsUpdate;
        renderer.setRenderTarget(null);
      }
      progress?.(i/samples.length);
      await new Promise(requestAnimationFrame);
    }
  }finally{
    if(!target){renderer.setScissor(scissor);renderer.setScissorTest(clipping);}
    mirror?.dispose();
    for(const mesh of samples){
      mesh.geometry.dispose();
      if(mesh.isInstancedMesh)mesh.dispose();
    }
  }
}
