import * as T from 'three';
import {fetchAsset} from '../assets.js';

// Worn cotton takes up water at the rubber binding. The diamond stamp and
// the two coloured rules belong to the foxing, not to the canvas above it.
// Weave and stamps fade independently as soon as a pixel covers a thread.
function material(patina){
  const m=new T.MeshStandardMaterial({roughness:.87});
  m.onBeforeCompile=s=>{
    s.uniforms.grit={value:patina};
    // Subpixel stitches often miss the pixel centre. Never extrapolate
    // dark lining past a light edge into a negative linear-light colour.
    const input='centroid varying vec3 dye; varying vec2 sewn; varying vec3 foot; varying float hide;\n';
    s.vertexShader=input+'attribute vec3 pigment; attribute float fibre;\n'+s.vertexShader.replace('#include <color_vertex>',`
      #include <color_vertex>
      sewn=uv*1000.;foot=position*250.;hide=fibre;
      dye=pow(pigment,vec3(2.2));`);
    s.fragmentShader=input+'uniform sampler2D grit;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec2 pattern=foot.zy+foot.x*vec2(.82,-.57);
      float stain=texture2D(grit,pattern*.0052).r;
      float fleck=texture2D(grit,pattern*.068).g-.5;
      float powder=texture2D(grit,sewn*.23).g-.5;
      float splash=1.-smoothstep(7.,44.,foot.y+22.*(stain-.48)-11.*fleck);
      float dirty=splash*smoothstep(.67,.86,stain-.65*powder-.34*fleck);
      float etch=powder*.076+fleck*.064+dirty*.192;
      diffuseColor.rgb=saturate(dye)*(1.+.53*fleck+.77*powder);
      bool rope=hide>1.5&&hide<2.5;
      if(hide<.5||rope){
        vec2 w=(rope?mat2(.9,.49,-.49,.9)*sewn:sewn)*7.4;
        vec2 rib=sin(w)*max(vec2(0.),1.-.22*fwidth(w));
        float nap=rib.x*rib.y+.18*min(rib.x,rib.y);
        etch+=.102*nap;
        diffuseColor.rgb*=.93+.45*nap+.38*(stain-.48);
        float rub=smoothstep(.72,.88,stain+.26*powder+.17*fleck);
        diffuseColor.rgb+=.071*rub*sqrt(diffuseColor.rgb);
        roughnessFactor=.91-.29*splash;
      }else if(hide>2.5&&hide<3.5){
        metalnessFactor=.71;roughnessFactor=.197+.27*stain;
        etch*=.079;
      }else{
        if(hide>4.5&&hide<5.5){
          float stripe=min(abs(sewn.y-11.7)-.976,abs(sewn.y-14.1)-.287);
          float aa=.051+.61*fwidth(sewn.y);
          float ink=(1.-smoothstep(-aa,aa,stripe))*(1.-smoothstep(.34,.51,powder+.45*fleck));
          diffuseColor.rgb*=mix(vec3(1.),vec3(.072,.064,.053),ink);
        }else if(hide>5.5&&hide<6.5){
          vec2 p=mat2(1.,1.,1.,-1.)*sewn*3.1;
          vec2 cut=cos(p)*max(vec2(0.),1.-.21*fwidth(p));
          float pits=max(cut.x,cut.y);
          etch+=.212*pits;diffuseColor.rgb*=.905+.21*pits;
        }else if(hide>6.5){
          float r=length(sewn);
          diffuseColor.rgb*=.42+.58*smoothstep(.11,.32+.47*fwidth(r),abs(r-12.7));
        }
        float worn=texture2D(grit,pattern*vec2(.008,.181)).r-.5;
        etch+=.102*worn;
        diffuseColor.rgb*=1.+.43*worn;
        roughnessFactor=.51+.26*stain-.235*splash+.18*worn;
      }
      diffuseColor.rgb*=1.-.61*dirty;
      vec3 x=dFdx(-vViewPosition),y=dFdy(-vViewPosition);
      vec3 dx=cross(y,normal),dy=cross(normal,x);
      float det=dot(x,dx);
      normal=normalize(abs(det)*normal-sign(det)*.001*(dx*dFdx(etch)+dy*dFdy(etch)));
    `);
  };
  return m;
}

// A single frozen mesh. All three index ranges address the same quantised
// vertices; neither a walk down the pier nor stereo allocates a new buffer.
export async function readShoes(){
  const r=await fetchAsset('/interior/shoes.bin');
  if(!r.ok)throw Error(`Shoes: ${r.status}`);
  const buf=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const [n,near,mid,far]=new Uint32Array(buf,0,4);
  let offset=16;
  function attr(type,count,width,normalized){
    const data=new type(buf,offset,count*width);
    offset+=data.byteLength;
    return new T.BufferAttribute(data,width,normalized);
  }
  const g=new T.BufferGeometry();
  g.setIndex(attr(Uint16Array,near+mid+far,1,false));
  g.setAttribute('position',attr(Int16Array,n,3,true));
  g.setAttribute('uv',attr(Int16Array,n,2,true));
  g.setAttribute('normal',attr(Int8Array,n,3,true));
  g.setAttribute('pigment',attr(Uint8Array,n,3,true));
  g.setAttribute('fibre',attr(Uint8Array,n,1,false));
  g.computeBoundingSphere();
  return (scene,patina)=>{
    const pair=new T.Mesh(g,material(patina));
    pair.name='Left on the last board';
    pair.castShadow=pair.receiveShadow=true;
    pair.scale.setScalar(.25);
    pair.position.set(50.303,.21975,91.461);
    pair.updateMatrix();pair.matrixAutoUpdate=false;
    const pos=new T.Vector3();
    pair.onBeforeRender=(renderer,scene,eye)=>{
      const d=pos.setFromMatrixPosition(eye.matrixWorld).distanceToSquared(pair.position);
      if(d<1.36**2)g.setDrawRange(0,near);
      else if(d<4.69**2)g.setDrawRange(near,mid);
      else g.setDrawRange(near+mid,far);
    };
    pair.onBeforeShadow=()=>g.setDrawRange(near+mid,far);
    scene.add(pair);
  };
}
