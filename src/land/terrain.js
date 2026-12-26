import * as T from 'three';
import {places} from '../atlas.js';
import {assetURL} from '../assets.js';

export const waterY=-.64;
const yards=[places.farm,places.barn,places.white,places.mill];
export function cleared(x,z,pad=1.4) {
  for(const b of yards) {
    if(x>=b.x-pad-(b===places.farm?2.6:b===places.mill?1.6:0)&&x<=b.x+b.w+pad&&
      z>=b.z-pad&&z<=b.z+b.d+pad+(b===places.farm?2:b===places.white?1.2:0)) return true;
  }
  return false;
}
export function corn(x,z) {
  return z>80-(x-139)*.057 && z<114+(x-130)*.086 && x>139-(z-80)*.265 && x<209-(z-76)*.205 &&
    Math.abs(x-156+(z-91)*.216)>1.23 && Math.abs(z-95-(x-139)*.09)>1.25;
}

export async function fields() {
  // Packed in plan-space at six samples per metre. Red is signed elevation in 1/52 m,
  // green is trail wear (including paired wheel ruts), blue is the forest density.
  const map=await new T.TextureLoader().loadAsync(assetURL('/land/fields.png'));
  const {width:w,height:h}=map.image;
  const ctx=document.createElement('canvas').getContext('2d');
  ctx.canvas.width=w; ctx.canvas.height=h;
  ctx.drawImage(map.image,0,0);
  const data=ctx.getImageData(0,0,w,h).data;
  ctx.canvas.width=ctx.canvas.height=1;
  const col=x=>Math.max(0,Math.min(w-2,x*6));
  const row=z=>Math.max(0,Math.min(h-2,(z+8)*6));
  function height(x,z) {
    const a=col(x), b=row(z), i=4*((a|0)+(b|0)*w), t=a%1, s=b%1, j=i+4*w;
    return ((data[i]*(1-t)+data[i+4]*t)*(1-s)+(data[j]*(1-t)+data[j+4]*t)*s-128)/52;
  }
  const trail=(x,z)=>data[4*((col(x)|0)+(row(z)|0)*w)+1]/255;
  const woods=(x,z)=>data[4*((col(x)|0)+(row(z)|0)*w)+2]/255;
  const ground=(x,z)=>{const y=height(x,z);return y<waterY-.8?-Infinity:y};
  // Stones are strewn where the carts turn, around the four buildings. Further out the tracks are bare earth.
  const strewn=(x,z)=>yards.some(b=>Math.hypot(Math.max(b.x-x,0,x-b.x-b.w),Math.max(b.z-z,0,z-b.z-b.d))<11);
  function material(x,z) {
    const y=height(x,z);
    if(y<waterY) return 'water';
    if(y<-.33&&x<70 || Math.abs(x-118)<1.12&&Math.abs(z-84)<.6) return 'mud';
    if(corn(x,z)) return 'corn';
    if(trail(x,z)>.42) return strewn(x,z)?'gravel':'earth';
    return woods(x,z)>.37?'forest':'grass';
  }
  // Broad canopy occlusion and the much darker contact patch belong to the soil, not to
  // the moving sun shadow. Painting them here keeps both shadow cascades and XR cheap.
  const shadow=document.createElement('canvas');
  shadow.width=w;shadow.height=h;
  const draw=shadow.getContext('2d');
  draw.fillStyle='white'; draw.fillRect(0,0,shadow.width,shadow.height);
  draw.scale(6,6);draw.translate(0,8);
  const stamp=document.createElement('canvas');stamp.width=stamp.height=96;
  const pen=stamp.getContext('2d'), gradient=pen.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'#000');gradient.addColorStop(.44,'#0007');gradient.addColorStop(1,'#0000');
  pen.fillStyle=gradient; pen.fillRect(0,0,96,96);
  function shade(x,z,r,opacity=.5) {
    draw.globalAlpha=opacity;
    draw.drawImage(stamp,x-r,z-r,r*2,r*2);
  }
  for(const p of yards) {
    for(let i=0;i<=p.w;i+=2) {shade(p.x+i,p.z,3,.49);shade(p.x+i,p.z+p.d,3,.49)}
    for(let i=0;i<=p.d;i+=2) {shade(p.x,p.z+i,3,.49);shade(p.x+p.w,p.z+i,3,.49)}
  }
  // Place small debris on the rendered triangular faces, rather than on the finer
  // collision samples, to keep tiny stones and shed leaves grounded on banks.
  function surface(x,z) {
    const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j;
    const a=height(i+1,j),b=height(i,j+1);
    return u+v<1?a*u+b*v+height(i,j)*(1-u-v):height(i+1,j+1)*(u+v-1)+a*(1-v)+b*(1-u);
  }
  // Shorten the last clumps before the foundation; wind and footsteps can
  // otherwise bend a tall blade through a wall despite a clear root.
  const flattened=yards.map(({x,z,w,d})=>({body:{x0:x-.22,x1:x+w+.22,z0:z-.22,z1:z+d+.22}}));
  return {data,shadow,shade,height,ground,material,trail,woods,surface,flattened};
}

export function terrain(group,field,mat) {
  const {height,data,shadow}=field;
  const width=shadow.width/6;
  // Reuse the height buffer. Its spare channel holds contact occlusion;
  // separate maps here would exceed WebGL2's sixteen fragment samplers.
  const ao=shadow.getContext('2d').getImageData(0,0,shadow.width,shadow.height).data;
  for(let i=0;i<data.length;i+=4)data[i+3]=ao[i];
  const map=new T.DataTexture(new Uint8Array(data.buffer),shadow.width,shadow.height);
  shadow.width=shadow.height=1;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  mat.plan={map,extent:new T.Vector2(width,192)};
  mat.ground.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{wearMap:{value:map},soil:{value:mat.mud},soilN:{value:mat.mudNormal},
      silt:{value:mat.silt},siltN:{value:mat.siltN},duff:{value:mat.duff},duffN:{value:mat.duffN},
      night:mat.weather.night});
    shader.fragmentShader=`uniform sampler2D wearMap, soil, soilN, silt, siltN, duff, duffN;
      uniform float night;\n`+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 plot=vMapUv*vec2(2.9,-2.9);
        vec2 st=vec2((plot.x+.08333)/${width}.,(plot.y+8.08333)/192.);
        vec4 field=texture2D(wearMap,st);
        // Clods and turf stand a centimetre or two proud of their hollows.
        // Shift along the world-space eye ray, only while a pixel resolves it.
        vec2 gx=dFdx(vMapUv),gy=dFdy(vMapUv);
        float grain=2.9*sqrt(abs(gx.x*gy.y-gx.y*gy.x));
        float near=1.-smoothstep(.006,.015,grain);
        vec2 at=vMapUv;
        if(near>0.){
          vec3 toEye=(vec4(vViewPosition,0.)*viewMatrix).xyz;
          float clod=textureGrad(siltN,at*1.16,gx*1.16,gy*1.16).b-.53;
          at+=clamp(clod,-.17,.15)*near*.039*toEye.xz*vec2(1.,-1.)/max(toEye.y,.42*length(toEye));
        }
        // Broad depressions shift the seams between dry grass, roadside
        // gravel, silt and oak duff together, not as four tiled overlays.
        vec2 uvSilt=at*1.16;
        vec3 swale=texture2D(siltN,uvSilt*.27).rgb;
        vec2 drift=(swale.rg-.5)*.054;
        vec3 grass=texture2D(map,at+drift).rgb;
        // The scan's shortest blades end at a hand's width. Turn the same turf
        // and lay it in at a third of the size, relative to its own mean.
        vec2 blade=vec2(0.);
        float thatch=1.;
        if(near>0.){
          const mat2 turn=mat2(.83,.5578,-.5578,.83);
          vec2 fine=turn*at*3.17,fx=turn*gx*3.17,fy=turn*gy*3.17;
          vec3 turf=textureGrad(map,fine,fx,fy).rgb;
          thatch=mix(1.,clamp(dot(turf,vec3(1.31,1.72,1.9)),.34,2.1),near*.86);
          blade=(textureGrad(normalMap,fine,fx,fy).xy*2.-1.)*turn*near;
        }
        vec2 uvDirt=at*1.87+drift;
        vec3 earth=texture2D(soil,uvDirt).rgb;
        float bank=1.-smoothstep(.38,.472,field.r);
        float sown=smoothstep(0.,1.,min(min(plot.y-80.+(plot.x-139.)*.057,114.+(plot.x-130.)*.086-plot.y),
          min(plot.x-139.+(plot.y-80.)*.265,209.-(plot.y-76.)*.205-plot.x)));
        float row=.5+.5*cos((plot.x-135.+(plot.y-75.)*.216)*3.8312);
        vec2 uvLeaves=at*1.52-drift;
        vec3 peat=texture2D(silt,uvSilt).rgb;
        vec3 debris=texture2D(duff,uvLeaves).rgb;
        vec3 mudGrain=texture2D(siltN,uvSilt).rgb;
        vec3 forestGrain=texture2D(duffN,uvLeaves).rgb;
        float ao=field.a;
        float edge=(grass.g-.16)*.54-(earth.g-.09)*.63+(forestGrain.b-.8)*.58;
        float low=(.53-swale.b)*1.42;
        float wear=field.g+edge+low*.48;
        float dirt=smoothstep(.08,.71,max(max(bank,wear),sown*(.58+.23*row))+field.b*.52);
        // Between the tussocks the wet ground shows through its thin sward.
        float scalp=smoothstep(.02,.115,.545-mudGrain.b*.62-swale.b*.38+(1.-thatch)*.036);
        dirt=max(dirt,.7*scalp);
        float pressed=smoothstep(.35,.9,wear);
        // Bare pebbles break the surface of compacted tyre tracks. The
        // shoulder picks up windblown leaf fragments, not a feathered line.
        float grit=smoothstep(.095,.21,earth.g+edge*.18);
        float silty=max(max(bank,scalp*.72),pressed*(.86-.72*grit));
        float shoulder=smoothstep(.06,.31,wear)*(1.-smoothstep(.32,.64,wear));
        float mulch=field.b+(1.-ao)*.47+shoulder*.39+low+edge+debris.r*.84;
        // Metres above the bayou. High water leaves a ragged line of leaves
        // and dried froth; below it the silt stays slick all evening.
        float tide=(field.r*255.-128.)/52.-(${waterY})+(mudGrain.b-.53)*.31+(swale.b-.53)*.22;
        float wrack=smoothstep(.055,.10,tide)*(1.-smoothstep(.13,.25,tide));
        float litter=max(smoothstep(.33,.76,mulch)*(1.-max(bank,pressed*.95)),wrack*smoothstep(.13,.34,debris.r+forestGrain.b-.72));
        float wet=1.-smoothstep(.347,.458,field.r);
        // Standing water follows the broad hollows of the ruts. Fine silt only
        // frays its rim; stones above the level stay dry.
        float basin=swale.b*.83+mudGrain.b*.17;
        float pooled=1.-smoothstep(.468,.535,basin+grit*.021);
        float slick=1.-smoothstep(.0,.085,tide);
        float water=max(max(wet*.84,slick),pressed*pooled);
        float standing=smoothstep(.62,.93,pressed*pooled);
        // The low runners disappear into a matching, uneven mat. Keep
        // standing water, wheel tracks and leaf litter out of its tint.
        float growth=clamp(.48+3.1*low-2.*(mudGrain.b-.53),0.,1.);
        vec3 dryColor=grass*mix(vec3(.71,.77,.41),vec3(.39,.67,.32),growth)*(1.-.38*field.b)*thatch;
        vec3 mudColor=mix(earth*vec3(1.32,1.27,1.21),peat*vec3(1.16,1.06,.96),silty);
        vec3 loam=mix(mix(dryColor,mudColor,dirt),debris*vec3(1.48,1.37,1.32),litter);
        loam=mix(loam,vec3(.031,.026,.017),standing*.8);
        float froth=wrack*(1.-litter)*smoothstep(.55,.66,mudGrain.b);
        loam=mix(loam,vec3(.29,.26,.19),froth*.42);
        float pocket=clamp(.98-low*.72+(forestGrain.b-.77)*litter+(mudGrain.b-.53)*1.35*dirt,.42,1.36);
        diffuseColor.rgb *= loam*(.17+.83*ao)*pocket*mix(1.,.48,water);
      `)
      .replace('#include <normal_fragment_maps>',`
        vec2 soilSlope=mix(texture2D(soilN,uvDirt).xy,mudGrain.xy,silty);
        vec2 slope=mix(mix(texture2D(normalMap,at+drift).xy,soilSlope,dirt),forestGrain.xy,litter)*2.-1.;
        slope+=(swale.rg-.5)*.36+blade*(1.-dirt)*(1.-litter)*1.1;
        slope*=1.+.45*near*silty;
        normal=normalize(tbn*vec3(slope*normalScale*(1.-water*.96),.66));
        roughnessFactor=mix(mix(.83,.47+mudGrain.b*.26,silty),mix(.145,.052,standing),water);
      `)
      .replace('#include <opaque_fragment>',`
        // The narrow reflected band above the treeline is visible only on unbroken films.
        vec3 V=normalize(vViewPosition);
        vec3 reflectedRay=(vec4(reflect(-V,normal),0.)*viewMatrix).xyz;
        float fresnel=pow(1.-clamp(dot(V,normal),0.,1.),4.);
        float sheen=fresnel*smoothstep(.25,1.,water)*smoothstep(.04,.38,reflectedRay.y)*ao;
        outgoingLight+=sheen*mix(vec3(.25,.22,.19),vec3(.024,.04,.066),night);
        #include <opaque_fragment>
      `);
  };
  // Crack-free grid; coarser outside the playable rectangle. Slope normals are shared
  // across chunks by sampling the same continuous field on both sides of a seam.
  const xs=[-60,0,48,96,144,192,240,288,336,width,width+60], zs=[-68,-8,40,88,136,184,244];
  const east=new T.Group();
  east.matrixAutoUpdate=false;
  group.add(east);
  const axis=(start,end)=>Math.round((end-start)*(end-start>48?.2:1));
  for(let i=1;i<xs.length;i++) for(let j=1;j<zs.length;j++) {
    const x0=xs[i-1],z0=zs[j-1],w=xs[i]-x0,d=zs[j]-z0,n=axis(x0,xs[i]),m=axis(z0,zs[j]);
    const geom=new T.PlaneGeometry(w,d,n,m).rotateX(-Math.PI/2);
    const {position,normal,uv}=geom.attributes, rgb=new Float32Array(position.count*3);
    const v=new T.Vector3();
    for(let p=0;p<position.count;p++) {
      const x=position.getX(p)+x0+w/2,z=position.getZ(p)+z0+d/2;
      const y=height(x,z);
      position.setXYZ(p,x,y,z);
      uv.setXY(p,x/2.9,-z/2.9);
      v.set(height(x-.37,z)-height(x+.37,z),.74,height(x,z-.37)-height(x,z+.37)).normalize();
      normal.setXYZ(p,v.x,v.y,v.z);
      const k=.86+.08*Math.sin(z*.72+x*.46)+.14*Math.sin(x*.25-z*.2)+.09*Math.sin(x*1.38+z*.97);
      rgb[p*3]=k;rgb[p*3+1]=k;rgb[p*3+2]=k;
    }
    geom.setAttribute('color',new T.BufferAttribute(rgb,3));
    const mesh=new T.Mesh(geom,mat.ground);
    mesh.receiveShadow=true;
    // The costliest surface of all lies under everything. Let grass, trunks
    // and planks cover their part of it first.
    mesh.renderOrder=.5;
    (x0>=240?east:group).add(mesh);
  }
  return eye=>{east.visible=eye.x>125;};
}
