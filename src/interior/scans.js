import * as T from 'three';
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {fetchAsset} from '../assets.js';

// Photographed things (assets/scans). Every scan of a size class is one layer
// of two compressed arrays, so a furnished room stays one draw per class.
async function bytes(path){
  const r=await fetchAsset(path);
  if(!r.ok)throw new Error(`${path}: ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
}
const part=(data,[at,length])=>data.subarray(at,at+length);

function finish(colour,relief,grit){
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:1});
  m.customProgramCacheKey=()=>'scan';
  m.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{scanColour:{value:colour},scanRelief:{value:relief},grit:{value:grit}});
    const share=`varying vec2 vSheet;varying vec3 vGrit;flat varying vec4 vSpin;flat varying vec2 vPage;\n`;
    shader.vertexShader=share+'attribute vec2 sheet;attribute vec4 page,spin;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vSheet=sheet;vPage=page.xy;vSpin=spin;vGrit=position;`);
    shader.fragmentShader=share+`uniform mat3 normalMatrix;uniform sampler2D grit;
      uniform highp sampler2DArray scanColour,scanRelief;\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec3 at=vec3(vSheet,vPage.x);
        vec4 scan=texture(scanRelief,at);
        vec3 turned=scan.xyz*2.-1.;
        vec4 spin=normalize(vSpin);
        turned+=2.*cross(spin.xyz,cross(spin.xyz,turned)+spin.w*turned);
        // A scan has a millimetre or two per texel. Dust and wear finer than
        // that come from the same patina as the walls, projected in metres.
        vec3 side=abs(turned);
        vec2 plan=side.y>max(side.x,side.z)?vGrit.xz:side.x>side.z?vGrit.zy:vGrit.xy;
        vec2 dust=texture2D(grit,plan*3.7).rg-.5,fine=texture2D(grit,plan.yx*15.3).rg-.5;
        diffuseColor.rgb*=texture(scanColour,at).rgb*(1.+.13*dust.x+.17*fine.y);`)
      .replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=clamp(scan.a+.16*dust.y+.13*fine.x,.16,1.);`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=vPage.y;')
      .replace('#include <normal_fragment_maps>',`
        // Opposing scan normals can filter to exactly half grey. Keep the
        // mesh normal there: normalizing zero sends NaNs into the bloom mips.
        if(turned!=vec3(0.))normal=normalize(normalMatrix*turned);`);
  };
  m.distant=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
  return m;
}

const spin=new T.Quaternion(),yaw=new T.Quaternion(),up=new T.Vector3(0,1,0);
const linear=Float32Array.from({length:256},(_,i)=>(i/=255)<=.04045?i/12.92:((i+.055)/1.055)**2.4);
const p=new T.Vector3(),n=new T.Vector3(),q=new T.Vector3(),s=new T.Vector3(),flat=new T.Matrix3(),tint=new T.Color();

// Static things of one size class in one buffer. Beyond a few metres a second,
// welded mesh takes over, with its colours at the corners and no texture.
export class ScanBatch{
  parts=[];
  constructor(scans){this.scans=scans;}
  add(name,matrix,color=0xffffff,base){
    this.parts.push([this.scans.model(name),matrix.clone(),color,base]);
  }
  build(material,level){
    let count=0,length=0;
    for(const [m] of this.parts){count+=m[level].count;length+=m[level].index.length;}
    const close=level==='near',pos=new Float32Array(3*count),nor=new Int8Array(4*count),rgb=new Uint8Array(4*count);
    const sheet=close&&new Uint16Array(2*count),page=close&&new Uint8Array(4*count),turn=close&&new Int8Array(4*count);
    const index=new (count>65535?Uint32Array:Uint16Array)(length);
    let v=0,a=0;
    for(const [m,matrix,color,base] of this.parts){
      const {pos:from,packed,index:tri,count:n_}=m[level],i8=new Int8Array(packed.buffer),u8=packed,u16=new Uint16Array(packed.buffer);
      matrix.decompose(p,spin,s);spin.multiply(yaw.setFromAxisAngle(up,m.turn));
      flat.getNormalMatrix(matrix);tint.set(color);
      const floor=base??p.y,wash=tint.toArray();
      for(let i=0;i<n_;i++){
        const k=v+i;
        q.fromArray(from,3*i).applyMatrix4(matrix);q.toArray(pos,3*k);
        n.set(i8[16*i+8],i8[16*i+9],i8[16*i+10]).applyMatrix3(flat).normalize();
        nor[4*k]=n.x*127;nor[4*k+1]=n.y*127;nor[4*k+2]=n.z*127;
        const ao=(.74+.26*Math.min(1,Math.max(0,(q.y-floor)*1.7)))*(.91+.09*n.y);
        for(let c=0;c<3;c++){
          const own=close?1:linear[u8[16*i+12+c]];
          rgb[4*k+c]=255*Math.min(1,own*wash[c]*ao);
        }
        rgb[4*k+3]=255;
        if(!close)continue;
        sheet[2*k]=u16[8*i+6];sheet[2*k+1]=u16[8*i+7];
        page[4*k]=m.layer;page[4*k+1]=m.metal;
        turn[4*k]=spin.x*127;turn[4*k+1]=spin.y*127;turn[4*k+2]=spin.z*127;turn[4*k+3]=spin.w*127;
      }
      for(const i of tri)index[a++]=v+i;
      v+=n_;
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(pos,3));
    g.setAttribute('normal',new T.BufferAttribute(nor,4,true));
    g.setAttribute('color',new T.BufferAttribute(rgb,4,true));
    if(close){
      g.setAttribute('sheet',new T.BufferAttribute(sheet,2,true));
      g.setAttribute('page',new T.BufferAttribute(page,4));
      g.setAttribute('spin',new T.BufferAttribute(turn,4,true));
    }
    g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();
    const mesh=new T.Mesh(g,material);
    mesh.castShadow=mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;
    return mesh;
  }
  meshes(material){return [this.build(material,'near'),this.build(material.distant,'far')];}
}

export async function readScans(renderer,small=false){
  let [index,geometry]=await Promise.all([bytes('/scans/index.json'),bytes('/scans/mesh.bin'),MeshoptDecoder.ready]);
  const {classes,scans}=JSON.parse(new TextDecoder().decode(index)),models=new Map();
  function model(name){
    let m=models.get(name);
    if(m)return m;
    const d=scans[name];
    if(!d)throw new Error(`No scan: ${name}`);
    const level=(count,length,vertices,triangles)=>{
      const packed=new Uint8Array(16*count),tri=new Uint8Array(2*length);
      MeshoptDecoder.decodeVertexBuffer(packed,count,16,part(geometry,vertices));
      MeshoptDecoder.decodeIndexBuffer(tri,length,2,part(geometry,triangles));
      const u16=new Uint16Array(packed.buffer),pos=new Float32Array(3*count);
      for(let i=0;i<count;i++)for(let k=0;k<3;k++)pos[3*i+k]=d.from[k]+u16[8*i+k]/65535*d.box[k];
      return {count,pos,packed,index:new Uint16Array(tri.buffer)};
    };
    m={size:d.size,layer:d.layer,turn:d.turn,metal:d.metal,box:d.box,
      near:level(d.count,d.near,d.vertices,d.triangles),far:level(...d.far,d.corners,d.hull)};
    models.set(name,m);return m;
  }

  const arrays={},sources=Object.entries(classes).map(([id,{layers}])=>
    ({id,layers,mine:Object.values(scans).filter(d=>d.size===id)}));
  async function sheets(){
    const loader=new KTX2Loader().detectSupport(renderer);
    try{
      await Promise.all(sources.map(async source=>{
        const {id,layers,mine}=source,file=source.packed??await bytes(`/scans/${id}.bin`);
        // The offline HTML consumes each embedded asset once. Keep only its
        // compressed sheets for restoring the GPU, never the expanded mipmaps.
        if(import.meta.env.MODE==='portable')source.packed=file;
        for(const kind of ['colour','relief']){
          let sheet;
          await Promise.all(mine.map(async d=>{
            const [at,length]=d[kind],copy=file.slice(at,at+length).buffer;
            const one=await new Promise((done,failed)=>loader.parse(copy,done,failed));
            // RGBA fallback costs four times as much as a BC7 or ASTC
            // layer. Drop one extra mip rather than quadruple VRAM use.
            const skip=Number(small)+Number(one.format===T.RGBAFormat);
            const levels=skip?one.mipmaps.slice(skip):one.mipmaps;
            if(!sheet){
              const stack=levels.map(({width,height,data})=>({width,height,data:new Uint8Array(data.byteLength*layers)}));
              const {width,height}=levels[0];
              sheet=arrays[id+kind]??=new T.CompressedArrayTexture(stack,width,height,layers,one.format,one.type);
              sheet.mipmaps=stack;sheet.minFilter=T.LinearMipmapLinearFilter;sheet.magFilter=T.LinearFilter;
              sheet.anisotropy=kind==='colour'?4:2;
              if(kind==='colour')sheet.colorSpace=T.SRGBColorSpace;
            }
            levels.forEach(({data},i)=>sheet.mipmaps[i].data.set(new Uint8Array(data.buffer,data.byteOffset,data.byteLength),d.layer*data.byteLength));
          }));
          sheet.needsUpdate=true;renderer.initTexture(sheet);
          // Compressed levels live on the GPU only. A lost context reads them again.
          for(const level of sheet.mipmaps)level.data=null;
        }
      }));
    }finally{loader.dispose();}
  }
  await sheets();
  const api={model,restore:sheets,box:name=>scans[name].box,has:name=>name in scans,
    // Every placed and carried object now owns its finished vertex buffers.
    releaseMeshes(){models.clear();geometry=null;},
    materials:grit=>Object.fromEntries(Object.keys(classes).map(id=>['scan.'+id,finish(arrays[id+'colour'],arrays[id+'relief'],grit)])),
    size:name=>scans[name].size,
    // One thing that is picked up, carried or thrown: its own mesh, free to move.
    object(name,mats,color){
      const batch=new ScanBatch(api),id='scan.'+api.size(name);
      batch.add(name,new T.Matrix4(),color);
      const mesh=batch.build(mats[id],'near');mesh.matrixAutoUpdate=true;return mesh;
    }};
  return api;
}
