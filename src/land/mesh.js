import * as T from 'three';
import {grassMaterials} from './grass.js';
import {barkSkin} from './bark.js';

export function random(seed) {
  return (min=0,max=1) => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return min+(max-min)*seed/4294967296;
  };
}
export const tau=Math.PI*2;
export const point=(x,y,z)=>new T.Vector3(x,y,z);
export const radial=(p,a,d,h=0)=>point(p.x+Math.cos(a)*d,p.y+h,p.z+Math.sin(a)*d);
const up=point(0,1,0), east=point(1,0,0), scratch=new T.Color();

// Cull the instanced landscape in plan view. Reflecting in the water changes
// elevation but not azimuth. XR supplies the spread of both eyes together.
export class Sector {
  heading=Infinity;
  update(view) {
    const f=view.forward,heading=Math.atan2(f.z,f.x);
    const y=Math.tan(Math.max(view.fov,68)*Math.PI/360);
    const half=view.xr?view.xrSpread:Math.atan2(y*view.aspect,Math.hypot(f.x,f.z)-Math.abs(f.y)*y);
    if(Math.abs(heading-this.heading)+Math.abs(half-this.half)<.08)return false;
    this.heading=heading;this.half=half;
    this.x=Math.cos(heading);this.z=Math.sin(heading);
    this.full=half+.12>=Math.PI*.5;
    this.s=Math.sin(half+.12);this.c=Math.cos(half+.12);
    return true;
  }
  includes(dx,dz,radius) {
    return this.full||(dx*this.x+dz*this.z)*this.s+radius>=Math.abs(dx*this.z-dz*this.x)*this.c;
  }
}

// Emit continuous UVs in metres, and tint each ring/board for local colour and occlusion.
export class Batch {
  pos=[]; uv=[]; normals=[]; color=[]; index=[]; wind=[];
  vertex(p,n,u,v,tint=0xffffff,k=1) {
    this.pos.push(p.x,p.y,p.z);
    this.normals.push(n.x,n.y,n.z);
    this.uv.push(u,v);
    scratch.setHex(tint);
    this.color.push(scratch.r*k,scratch.g*k,scratch.b*k);
  }
  quad(a,b,c,d) { this.index.push(a,b,d,b,c,d); }
  // Tapered sweeps with a parallel-transport frame. The first and last ring may be buried.
  twig(path,radii,sides=5,color=0xffffff,furrow=0,scale=1.7) {
    const p=point(), tangent=point(), n=point(), v=point(), u=point();
    let arc=0;
    for(let j=0;j<path.length;j++) {
      const start=this.pos.length/3, a=path[j];
      tangent.subVectors(path[Math.min(j+1,path.length-1)],path[Math.max(0,j-1)]).normalize();
      if(j===0) u.crossVectors(tangent,Math.abs(tangent.y)<.94?up:east).normalize();
      else {
        u.addScaledVector(tangent,-u.dot(tangent)).normalize();
        arc+=a.distanceTo(path[j-1]);
      }
      v.crossVectors(tangent,u);
      const r=radii[j];
      const next=Math.min(j+1,path.length-1);
      const incline=(r-radii[next])/Math.max(.1,a.distanceTo(path[next]));
      const repeats=Math.max(.45,Math.round(tau*radii[1]/scale));
      for(let i=0;i<=sides;i++) {
        const angle=tau*i/sides;
        const ridge=(Math.sin(angle*7+.12*arc)+.6*Math.sin(angle*3+arc*.2))*.61;
        n.copy(u).multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));
        p.copy(a).addScaledVector(n,r*(1+furrow*ridge));
        n.addScaledVector(tangent,incline).normalize();
        const light=(j===0&&furrow ? .49 : 1)*(1+ridge*furrow*1.4);
        this.vertex(p,n,repeats*i/sides,arc/scale,color,light);
        if(i&&j) {
          const b=start+i;
          this.quad(b-sides-2,b-sides-1,b,b-1);
        }
      }
    }
  }
  // Grain runs along the axis. Individual faces are split for crisp edges.
  beam(a,b,w,h=w,tint=0xffffff,shade=1,bevel=0) {
    const axis=point().subVectors(b,a).normalize();
    const side=point().crossVectors(axis,Math.abs(axis.y)<.97?up:east).normalize();
    const top=point().crossVectors(side,axis);
    const offset=(a.x*.593+a.z*.413+a.y*.17)%1;
    const len=a.distanceTo(b), p=point();
    const face=(o,u,v,n,du,dv,k)=>{
      const i=this.pos.length/3;
      for(let j=0;j<4;j++) {
        const dx=j===1||j===2?1:0, dy=j>=2?1:0;
        p.copy(o).addScaledVector(u,(dx-.5)*du).addScaledVector(v,(dy-.5)*dv);
        this.vertex(p,n,offset+dx*du/.64,offset+dy*dv/.93,tint,k*shade);
      }
      this.quad(i,i+1,i+2,i+3);
    };
    const mid=point().lerpVectors(a,b,.5);
    for(const s of [1,-1]) {
      face(mid.clone().addScaledVector(top,h*.5*s),side.clone().multiplyScalar(s),axis,top.clone().multiplyScalar(s),s>0?w-2*bevel:w,len,s>0?1:.55);
      face(mid.clone().addScaledVector(side,w*.5*s).addScaledVector(top,-bevel*.5),top.clone().multiplyScalar(-s),axis,side.clone().multiplyScalar(s),h-bevel,len,.83);
      if(bevel) {
        const center=mid.clone().addScaledVector(side,(w-bevel)*.5*s).addScaledVector(top,(h-bevel)*.5);
        const normal=top.clone().addScaledVector(side,s).normalize();
        face(center,side.clone().addScaledVector(top,-s).normalize(),axis,normal,bevel*Math.SQRT2,len,1.11);
      }
      const end=s===1?b:a,cap=axis.clone().multiplyScalar(s);
      if(!bevel)face(end,top.clone().multiplyScalar(s),side,cap,h,w,.75);
      else {
        const start=this.pos.length/3;
        for(const [u,v] of [[0,0],[0,h-bevel],[bevel,h],[w-bevel,h],[w,h-bevel],[w,0]]) {
          p.copy(end).addScaledVector(top,v-h/2).addScaledVector(side,s*(u-w/2));
          this.vertex(p,cap,offset+v,offset+u,tint,shade*.75);
        }
        for(let i=1;i<5;i++)this.index.push(start,start+i,start+i+1);
      }
    }
  }
  geometry() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(this.normals,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('color',new T.Float32BufferAttribute(this.color,3));
    if(this.wind.length) g.setAttribute('bend',new T.Float32BufferAttribute(this.wind,1));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
  add(group,material,cast=true) {
    if(!this.index.length) return;
    const mesh=new T.Mesh(this.geometry(),material);
    mesh.castShadow=cast; mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
}

// An intermittent film of water on the worn fibres of the dock.
function weathered(material) {
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      vec3 woodSample=texture2D(normalMap,vNormalMapUv).rgb;
      vec2 fibre=woodSample.rg*2.-1.;
      vec3 woodPos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float tidal=1.-smoothstep(-.61,-.22+woodSample.b*.21,woodPos.y);
      float stain=texture2D(normalMap,vNormalMapUv*.29+.136).b;
      float grain=clamp(woodSample.b*.54+stain*.46,0.,1.);
      float film=1.-smoothstep(.58,.707,grain+.052*sin(dot(woodPos.xz,vec2(1.2,1.47)))+.023*sin(dot(woodPos.zx,vec2(4.6,7.86))));
      float wet=max(tidal,film*(1.-smoothstep(.29,2.34,woodPos.y)));
      roughnessFactor=mix(.45+.31*grain,.053+.086*stain,wet);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.50,.54,.57),wet);
      normal=normalize(tbn*vec3(fibre*normalScale*(1.-wet*.87),.89));
    `);
  };
}

// Both the thin seed heads and the broad blades transmit some of a light
// behind them. Use the shadowed incident light, not a separate unlit rim.
const foliageLight=`
  #include <lights_lambert_pars_fragment>
  #undef RE_Direct
  #define RE_Direct leafLight
  void leafLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
                 const in vec3 v,const in vec3 coat,const in LambertMaterial surface,
                 inout ReflectedLight reflected) {
    float nl=dot(n,light.direction);
    float wrap=.12+.79*max(0.,nl)+.39*max(0.,-nl);
    float glow=saturate(-dot(v,light.direction));
    vec3 scatter=vec3(1.,.84,.43)*pow4(glow)*.78;
    vec3 energy=light.color;
    #ifdef MAIZE
      // The handheld reflector can be centimetres from a blade. Bound its
      // near-field irradiance before the pigment is applied, not after grading.
      float peak=max(energy.r,max(energy.g,energy.b));
      energy/=1.+peak*.065;
      // The long waxy fold catches a narrow glint at the bend, not a
      // broad white streak right in front of the handheld reflector.
      float shine=pow(abs(dot(n,normalize(v+light.direction))),46.);
      reflected.directDiffuse+=energy*.016*shine*(1.-.92*saturate(dot(v,light.direction)));
    #endif
    reflected.directDiffuse+=energy*BRDF_Lambert(surface.diffuseColor)*(wrap+scatter);
  }
`;

function bendLeaves(shader,weather) {
    Object.assign(shader.uniforms,weather);
    shader.vertexShader=`
      attribute float bend;
      uniform float time, travel;
      uniform vec3 eye;
      #ifdef MAIZE
        attribute vec3 fold;
        uniform vec3 hunter;
        uniform vec2 hunterWake;
      #endif
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      vec3 transformed=position;
      #ifdef MAIZE
        vec2 root=instanceMatrix[3].xz;
        transformed+=fold*smoothstep(6.,11.,distance(root,eye.xz));
        // Vary sag with the lean of each stalk. The stem centreline stays
        // fixed so every blade remains attached as it turns.
        float droop=dot(transformed.xz,transformed.xz)*instanceMatrix[1].x;
        transformed.y+=droop*2.;
      #endif
      #ifdef USE_INSTANCING
        vec2 p=(instanceMatrix*vec4(transformed,1.)).xz;
      #else
        vec2 p=(modelMatrix*vec4(position,1.)).xz;
      #endif
      float wave=sin(time*1.6+p.x*.6-p.y*.27)+.48*sin(time*3.3+p.x*1.17+p.y*.81);
      vec2 repel=p-eye.xz;
      vec2 push=wave*vec2(.61,.24)+repel*travel*max(0.,1.-dot(repel,repel))*5.;
      #ifdef MAIZE
        // A shoulder parts a whole stalk. Follow the same recovering stride
        // as the grass; keep the root planted and let a direct hit lean
        // forward instead of flipping direction as the body passes.
        vec2 paw=root-hunter.xz;
        if(dot(paw,paw)<16.) {
          float trail2=dot(hunterWake,hunterWake);
          float age=clamp(dot(paw,hunterWake)/(.06+trail2),0.,1.);
          vec2 away=paw-age*hunterWake;
          float d=length(away);
          float load=(1.-smoothstep(.15,1.34,d))*(1.-.83*age*age)
            *(1.-smoothstep(.55,1.1,abs(hunter.y-instanceMatrix[3].y)));
          vec2 lean=away*(.66/max(.42,d))-hunterWake*(.37*inversesqrt(.16+trail2));
          float weight=load*max(0.,transformed.y)*.5;
          push*=1.-.68*load;
          transformed.xz+=weight*vec2(dot(lean,instanceMatrix[0].xz),dot(lean,instanceMatrix[2].xz));
          transformed.y-=weight*(.14+.24*load);
        }
        // Resolve the world-space wake in each plant's rotated growing plane.
        push=vec2(dot(push,instanceMatrix[0].xz),dot(push,instanceMatrix[2].xz));
      #endif
      transformed.xz+=bend*push;
      #ifdef MAIZE
        // Use one tangent plane for the whole stalk, not one normal per
        // vertex. Long triangles then cannot bridge across the player's head.
        // At a direct hit the stalk folds down instead of snapping sideways.
        vec2 delta=root-eye.xz;
        if(dot(delta,delta)<4.84) {
          vec3 axis=normalize(vec3(delta.x,-.17,delta.y));
          vec3 relative=(instanceMatrix*vec4(transformed,1.)).xyz-eye;
          float margin=.58-dot(relative,axis);
          float pressure=.5*(margin+sqrt(margin*margin+.012));
          pressure*=smoothstep(.055,.43,position.y)*(1.-smoothstep(3.24,4.84,dot(delta,delta)));
          transformed+=inverse(mat3(instanceMatrix))*(axis*pressure);
        }
      #endif
    `);
}

function foliage(map,weather,maize) {
  const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:maize?0:.32,side:T.DoubleSide});
  m.shadowSide=T.DoubleSide;
  if(maize)m.defines={MAIZE:1};
  m.onBeforeCompile=shader=>{
    bendLeaves(shader,weather);
    shader.fragmentShader='uniform float night;\n'+shader.fragmentShader
      .replace('#include <lights_lambert_pars_fragment>',foliageLight)
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        normal *= faceDirection;
      `).replace('#include <map_fragment>',`
        #include <map_fragment>
        #ifdef MAIZE
          // The finest bundles, only where the scan runs out of texels.
          float bundle=vMapUv.x*180.;
          float rib=cos(6.2831853*bundle+2.*sampledDiffuseColor.g);
          diffuseColor.rgb*=1.+.142*rib*(1.-smoothstep(.12,.42,fwidth(bundle)));
          float edge=abs(fract(4.*vMapUv.x)-.5);
          float scorch=smoothstep(.445,.57,edge+.26*max(0.,vMapUv.y-.53)-.25*sampledDiffuseColor.g);
          diffuseColor.rgb*=1.+scorch*vec3(.53,.04,-.23);
        #else
          // Preserve the finer seed heads without a bright fringe in the dark.
          diffuseColor.rgb *= min(1.27,1./max(.45,diffuseColor.a));
        #endif
        float grey=dot(diffuseColor.rgb,vec3(.31,.56,.13));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey),.29+.22*night);
        diffuseColor.rgb*=mix(vec3(1.,.97,.93),vec3(.74,.79,.87),night);
      `).replace('#include <color_fragment>',`
        #include <color_fragment>
        // Dead blades, tassels and silks are pale straw, not orange.
        float ochre=saturate(1.-diffuseColor.g/max(diffuseColor.r,.001));
        diffuseColor.rgb=mix(diffuseColor.rgb,dot(diffuseColor.rgb,vec3(.36,.52,.12))*vec3(1.13,1.,.78),min(.72,1.9*ochre));
      `).replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=mix(1.64,1.15,night);
      `);
  };
  return m;
}

export async function materials(load) {
  const texture=(name,normal=false)=>load(`/land/${name}${normal?'-normal':''}.webp`,!normal,true,normal?2:4);
  async function surface(name,strength) {
    const [map,normalMap]=await Promise.all([texture(name),texture(name,true)]);
    return new T.MeshStandardMaterial({map,normalMap,normalScale:new T.Vector2(strength,strength),vertexColors:true,roughness:.91});
  }
  const sheet=(name,anisotropy=4)=>Promise.all([load(`/land/${name}.webp`,true,true,anisotropy),load(`/land/${name}-normal.webp`,false,true,2)]);
  const [wood,ground,mud,mudNormal,silt,siltN,duff,duffN,husk,stand,atlas,relief,...barks]=await Promise.all([
    surface('rough_wood',.93),surface('leafy_grass',.68),
    texture('brown_mud_rocks_01'),texture('brown_mud_rocks_01',true),texture('brackish'),texture('brackish',true),
    texture('litter'),texture('litter',true),texture('maize'),texture('maize-distant'),
    load('/land/foliage.webp',true,false,4),load('/land/foliage-relief.webp',false,false,2),
    sheet('bark-liveoak'),sheet('bark-wateroak'),sheet('bark-cypress')
  ]);
  weathered(wood);
  const oak=barkSkin(barks[0],siltN,{moss:1}),bark=barkSkin(barks[1],siltN,{moss:.72}),willow=barkSkin(barks[2],siltN,{moss:.4,tide:true});
  const weather={time:{value:0}, night:{value:0}, eye:{value:point()}, sun:{value:point()}, travel:{value:0},
    hunter:{value:point()}, hunterWake:{value:new T.Vector2()}};
  const leaves=foliage(husk,weather,false),maize=foliage(husk,weather,true);
  leaves.alphaTest=0;
  const distant=foliage(stand,weather,false);
  distant.alphaTest=.23;
  const maizeDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  maizeDepth.defines={MAIZE:1};
  maizeDepth.onBeforeCompile=shader=>bendLeaves(shader,weather);
  return {oak,bark,wood,willow,ground,mud,mudNormal,silt,siltN,duff,duffN,atlas,relief,leaves,maize,maizeDepth,distant,weather,grass:grassMaterials(weather)};
}
