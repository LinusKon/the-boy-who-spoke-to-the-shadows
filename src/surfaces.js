import {Texture,ImageLoader,RedFormat,RGFormat,SRGBColorSpace,RepeatWrapping} from 'three';
import {fetchAsset} from './assets.js';

// Upload before a room, trap or creature is first seen, not in the middle
// of a frame. A bitmap decodes off-thread and (unlike an HTMLImageElement)
// must be flipped *before* the GL upload. Keep an ordinary, evictable image
// from the same compressed bytes for context restoration, not a second set
// of pinned, full-resolution RGBA bitmaps. No second network round trip.
export function surfaces(renderer,onUpload){
  const lanes=Array.from({length:Math.min(6,navigator.hardwareConcurrency||4)},()=>Promise.resolve());
  const images=new ImageLoader();
  let next=0,total=0,ready=0;
  return async (url,srgb,repeat,anisotropy,channels=4)=>{
    total++;
    const r=await fetchAsset(url);
    if(!r.ok)throw new Error(`${url}: ${r.status}`);
    const blob=await r.blob(),i=next++%lanes.length;
    return lanes[i]=lanes[i].then(async()=>{
      const ref=URL.createObjectURL(blob);
      let bitmap;
      try{
        const pair=await Promise.all([createImageBitmap(blob,{imageOrientation:'flipY',
          premultiplyAlpha:'none',colorSpaceConversion:'none'}),images.loadAsync(ref)]);
        bitmap=pair[0];
        const texture=new Texture(bitmap);
        if(srgb)texture.colorSpace=SRGBColorSpace;
        // R8 for height or clearcoat; RG8 for height/occlusion + roughness.
        // WebGL discards unused channels on upload, without a canvas copy.
        if(channels===1)texture.format=RedFormat;
        if(channels===2)texture.format=RGFormat;
        if(repeat)texture.wrapS=texture.wrapT=RepeatWrapping;
        texture.anisotropy=anisotropy;
        texture.needsUpdate=true;
        renderer.initTexture(texture);
        texture.image=pair[1];
        onUpload(++ready/total);
        return texture;
      }finally{
        bitmap?.close();
        URL.revokeObjectURL(ref);
      }
    });
  };
}
