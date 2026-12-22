import * as T from 'three';
import {Batch,point,random,radial,tau} from './mesh.js';
import {sunLayer,torchLayer} from '../sunlight.js';

// One botanical hierarchy per species. Prune small stems and transfer their
// leaf area to neighbouring buds, never to a camera-facing card. A vertex
// carries its next position so the switch of index buffers is continuous.
const thresholds=[1.9,5.6,11.4,16.0];
const batches=(n=5)=>Array.from({length:n},()=>Object.assign(new Batch(),{next:[]}));
function stem(bs,path,radii,last=1,tint=0x665242) {
  for(let level=0;level<=last;level++){
    const b=bs[level],offset=b.pos.length;
    b.twig(path,radii,3,tint);
    for(let i=offset;i<b.pos.length;i+=3){
      const node=path[Math.floor((i-offset)/12)];
      if(level===last)b.next.push(node.x,node.y,node.z);
      else b.next.push(b.pos[i],b.pos[i+1],b.pos[i+2]);
    }
  }
}

function leaves(needle) {
  const bs=batches(),r=random(needle?2768:3612);
  const palette=needle?[0x667647,0x55673f,0x647a45,0x857e4c]:[0x526536,0x677b39,0x4b693b,0x8b8648];
  const axis=point(),side=point(),across=point(),n=point(),p=point();
  const sizes=[1.11,1.44,3.38,7.74,12.25];
  // Bases, shoulders and tips follow the growing shoots. Opposite margins
  // twist independently about the rib; in profile they still catch light.
  function blade(start,azimuth,pitch,last,colour,shade){
    const len=r(.084,.144),wide=r(.337,.471),sag=r(.11,.48),roll=r(-1.01,1.01),twist=r(-.57,.57);
    axis.set(Math.cos(azimuth),pitch,Math.sin(azimuth)).normalize();
    side.set(-axis.z,0,axis.x).normalize().applyAxisAngle(axis,roll);
    function bladePoint(level,u,v){
      const width=2*Math.min(v,1-v);
      const length=len*sizes[level];
      const shift=(length-len*sizes[0])*.465;
      const height=level===0?v*v:v;
      across.copy(side).applyAxisAngle(axis,twist*(level===0?v:.5));
      p.copy(start).addScaledVector(axis,length*v-shift).addScaledVector(across,length*u*wide*width);
      p.y+=sag*(shift-length*height)+width*Math.abs(u)*length*(level?.091:.061);
    }
    for(let level=0;level<=last;level++) {
      const b=bs[level],i=b.pos.length/3;
      function emit(u,v){
        bladePoint(level,u,v);
        n.crossVectors(across,axis).addScaledVector(axis,sag*v*1.38).addScaledVector(across,-.36*u).normalize();
        b.vertex(p,n,-2+2*u*Math.min(v,1-v),v,colour,shade*(.81+.28*v-.066*u));
        if(level===4){
          // Nothing follows the last level. Keep the place within the
          // rounded mass of the spray instead (see `dome` in the shader).
          b.next.push(p.x*mass,(p.y-heart)*mass,p.z*mass);
          return;
        }
        if(level===last)p.copy(start);
        else bladePoint(level+1,u,v);
        b.next.push(p.x,p.y,p.z);
      }
      emit(0,0);
      if(!level){
        for(const v of [.236,.50,.777])for(const u of [-1,0,1])emit(u,v);
        emit(0,1);
        b.index.push(i,i+2,i+1,i,i+3,i+2,i+7,i+8,i+10,i+8,i+9,i+10);
        for(const j of [1,2,4,5])b.quad(i+j,i+j+1,i+j+4,i+j+3);
      }else{
        emit(-1,.5);emit(1,.5);emit(0,1);
        b.index.push(i,i+3,i+1,i,i+2,i+3);
      }
    }
  }
  const origin=point();
  for(let j=0;j<6;j++) {
    const a=j*2.4+r(-.38,.38),az=a+r(-.43,.43),rad=r(.42,.67)*(j===5?.39:1);
    const end=radial(origin,az,rad,.244+j*.102+r(-.1,.17));
    const mid=radial(origin,a,.36*rad,end.y*.56+r(.016,.135));
    stem(bs,[origin,mid,end],[.0106,.0066,.0024],2);
    for(let k=0;k<3;k++) {
      const base=mid.clone().lerp(end,[.21,.59,1][k]);
      const dir=az+(k===0?-1:1)*r(.42,1.33)*(k===2?.27:1);
      const length=r(.18,.345),slope=r(-.26,.73)-(needle?.27:0);
      const tip=radial(base,dir,length,slope*length);
      stem(bs,[base,tip],[.0038,.0011]);
      const age=r(),tint=palette[age<.28?0:age>.89?3:age>.69?2:1];
      for(let l=0;l<3;l++) {
        const from=base.clone().lerp(tip,.25+l*.355),angle=dir+(l-1)*r(.57,1.44);
        const rise=r(-.161,.166),bud=radial(from,angle,r(.206,.344),rise);
        stem(bs,[from,bud],[.00194,.00048],0,0x785f3d);
        const shade=r(.74,1.18)*(.68+.37*end.y+.069*k);
        for(let i=0;i<10;i++) {
          const t=.085+i*.101,at=from.clone().lerp(bud,t);
          const sign=i%2?-1:1;
          const keep=l===1&&i===5?(k===1?4:3):i===5||i===2?2:i===0||i===7||i===8?1:0;
          blade(at,angle+sign*r(.52,1.45)*(i===9?.25:1),rise*2+r(-.39,.83),keep,tint,shade*r(.67,1.28));
        }
      }
    }
  }
  return bs;
}

// Spanish moss: loose, curled hanks suspended in depth on both sides of the
// limb. Each ribbon is cut into separate threads by `strands`, which wander
// and break off at different heights. Wind grows towards the hanging end.
function moss(){
  const bs=batches(4),r=random(13591),p=point(),n=point();
  for(let i=0;i<48;i++) {
    const arm=i%5,a=arm*2.4,phase=r(0,tau),kink=r(.023,.091);
    const offsetX=r(-.119,.119)+Math.cos(a)*.207,offsetZ=r(-.076,.076)+Math.sin(a)*.134;
    const length=(.76+.058*arm)*r(.36,1.06),tint=[0x81877a,0x949a8c,0x646b5d][i%3];
    const w=r(.0085,.021),fall=r(5,11),freq=r(13,24),shade=r(.69,1.32);
    const last=i%8===0?3:i%4===0?2:i%2===0?1:0;
    const path=[];
    for(let j=0;j<=16;j++) {
      const t=j/16,open=Math.min(.16+t*6,1)*(1.-t*.414),flow=t*fall+phase;
      path.push(point(open*(offsetX+kink*Math.cos(flow)+.029*Math.sin(phase+freq*t)),
        -length*t,open*(offsetZ+kink*.77*Math.sin(flow))));
    }
    function edge(j,l,s){
      const t=j/16,angle=a+phase+Math.sin(8*t+phase)*1.63;
      const width=w*(1.09-.34*t-.7*t*t*t)*s*[1,1.36,1.9,2.6][l];
      n.set(Math.cos(angle),.39-t*.58,Math.sin(angle)).normalize();
      p.copy(path[j]);p.z+=width*n.x;p.x-=width*n.z;
    }
    const left=point();
    for(let l=0;l<=last;l++){
      const b=bs[l],step=1<<l;
      for(let j=0;j<=16;j+=step){
        const start=b.pos.length/3;
        for(const s of [-1,1]){
          edge(j,l,s);b.vertex(p,n,5.49+.49*s+i%4,j/16,tint,shade*(.67+.62*j/16));
          if(l===last)p.copy(path[j]);
          else if(j%(step*2)){
            edge(j-step,l+1,s);left.copy(p);edge(j+step,l+1,s);p.lerp(left,.5);
          }else edge(j,l+1,s);
          b.next.push(p.x,p.y,p.z);
        }
        if(j)b.quad(start-2,start-1,start+1,start);
      }
    }
  }
  return bs;
}

// Seven arched fronds, not crossed sheets. The folded, twisted ribbon only
// carries the outline; `frond` cuts the opposed leaflets out of it at any
// distance, so the geometry can halve with every step back.
function fern() {
  const bs=batches(),r=random(824),n=point(),p=point(),left=point(),tip=point();
  for(let j=0;j<7;j++) {
    const a=j*2.41+r(-.24,.24),c=Math.cos(a),s=Math.sin(a);
    const lift=r(.73,1.18),spread=r(.61,1.02),curl=r(.8,1.54),bend=r(-.25,.24);
    const tint=[0x66823a,0x50682f,0x4a6c33,0x667a34,0x627a3b,0x8f7d4c,0x587334][j];
    function edge(row,side,out) {
      const t=row/16,l=side*Math.max(.004,.121*Math.sin(Math.PI*t**.82)**.8*(1.22-.55*t));
      const reach=t*spread+Math.abs(l)*(.19+.32*t),cross=bend*t*t+l;
      return out.set(c*reach-s*cross,lift*t*(1.98-curl*t)+.17*Math.abs(l)-2.3*l*l+l*Math.sin(a+t*6)*.29,
        s*reach+c*cross);
    }
    for(let level=0;level<5;level++) {
      const b=bs[level],step=Math.min(8,1<<level);
      for(let row=0;row<=16;row+=step) {
        const t=row/16,first=b.pos.length/3;
        for(let side=-1;side<=1;side++) {
          edge(row,side,p);
          const slope=lift*(1.98-2*curl*t),turn=side*(.39+.23*Math.sin(a+t*12));
          n.set(-c*slope+s*turn,spread,-s*slope-c*turn).normalize();
          b.vertex(p,n,3.5+.5*side,t,tint,(.36+.79*t)*(side?1.04:.82));
          if(level<3&&(row/step)%2){
            edge(row-step,side,left);edge(row+step,side,tip);
            p.lerpVectors(left,tip,.5);
          }
          b.next.push(p.x,p.y,p.z);
        }
        if(row)for(let i=first;i<first+2;i++)b.quad(i-3,i-2,i+1,i);
      }
    }
  }
  return bs;
}

// Leaves use u<0, fern fronds 3-4 and moss 5-9; stems stay below 3.
const heart=.22,mass=.9;
const leafUV=`
  vec2 sampleCoord(vec2 uv,float layer,float species){
    return vec2(.25*(3.+uv.x)+.5*species,.25*(3.-layer+uv.y));
  }
`;
const cutouts=leafUV+`
  // Leaflets of one frond: signed margin in units of half their spacing.
  float pinna(float q,float s,float grain){
    float lobes=.11*cos(44.*s)*(1.-smoothstep(.02,.07,grain));
    return .94*pow(max(0.,1.-s),.56)*(1.-lobes)-abs(fract(q)-.5)*2.;
  }
  // Neighbours merge before they shrink below a pixel. The outline stays
  // feathered in the distance without a second texture or any noise.
  float frond(vec2 uv,out float q){
    float s=abs(2.*uv.x-7.),t=uv.y;
    q=25.*(t-s*(.028+.042*t)-.026*s*s)+.25*sign(uv.x-3.5);
    float fw=max(1e-4,fwidth(25.*t)+fwidth(s)),scale=log2(max(1.,2.4*fw)),k=floor(scale);
    float n=exp2(-k),grain=fwidth(s);
    float a=pinna(q*n,s,grain)/(2.*fw*n);
    if(scale>0.)a=mix(a,pinna(q*n*.5,s,grain)/(fw*n),smoothstep(.2,.9,scale-k));
    return max(a,(.05-s)/max(grain,.001));
  }
  float strands(vec2 uv,out float thread){
    // Five threads on their own paths cross and separate, never a weave.
    float hank=floor(uv.x),x=uv.x-hank,t=uv.y,best=-9.;
    float fw=max(.001,fwidth(uv.x));
    thread=0.;
    for(int i=0;i<5;i++){
      float k=float(i),phase=2.4*k+1.7*hank,ends=.55+.45*fract(.618*k+.29*hank);
      float path=.5+(.33-.12*t)*sin((5.+2.3*k)*t+phase)+.085*sin((23.+3.*k)*t+2.*phase);
      float w=max((.054-.026*t)*(1.-smoothstep(ends-.2,ends,t)),.45*fw*step(t,ends));
      float d=(w-abs(x-path))/fw;
      if(d>best){best=d;thread=k;}
    }
    return best;
  }
`;

// Sunlight sees the same fixed bough silhouette across all camera LODs.
function shade(folia){
  const m=new T.MeshDepthMaterial({side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    s.uniforms.folia={value:folia};
    s.vertexShader='attribute vec4 pruning;varying vec2 leaf;\n'+leafUV+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float i=clamp(floor(pruning.w)-1.,0.,3.);
      leaf=uv.x<0.?sampleCoord(uv,i,step(.1,fract(pruning.w))):uv.x>2.9?uv:vec2(-1.);
    `);
    s.fragmentShader='uniform sampler2D folia; varying vec2 leaf;\n'+cutouts+s.fragmentShader.replace('#include <alphatest_fragment>',`
      float part;
      if(leaf.x>4.9){if(strands(leaf,part)<0.)discard;}
      else if(leaf.x>2.9){if(frond(leaf,part)<0.)discard;}
      else if(leaf.x>=0. && texture2D(folia,leaf).r<.38)discard;
    `);
  };
  return m;
}

function surface(mat,quality){
  const m=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,mat.weather,{budget:quality,folia:{value:mat.folia}});
    s.vertexShader=`
      uniform vec3 eye;
      uniform float time,budget;
      attribute vec4 pruning;
      varying vec4 blade;
      varying vec3 dome;
    `+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float stage=floor(pruning.w);
      vec3 origin=instanceMatrix[3].xyz;
      if(stage<4.){
        float unit=min(budget*length(instanceMatrix[0].xyz),2.5*budget);
        float d=distance(origin,eye);
        const vec4 levels=vec4(${thresholds.map(t=>t.toFixed(1))});
        float end=levels[int(stage)]*unit;
        float prune=smoothstep(.74*end,end,d);
        transformed=mix(position,pruning.xyz,prune);
        stage+=prune;
      }
      float needle=step(.1,fract(pruning.w));
      dome=vec3(0.);
      if(uv.x<0.){
        // A few flat facets cannot light a distant crown. Hand over to the
        // rounded mass of each spray: dark heart, bright shell, one hue.
        vec3 q=pruning.w<4.?(transformed-vec3(0.,${heart},0.))*${mass}:pruning.xyz;
        float soft=smoothstep(.5,3.2,stage),shell=smoothstep(.12,1.05,length(q)+.35*q.y);
        dome=normalize(normalMatrix*mat3(instanceMatrix)*q+vec3(0.,1e-4,0.))*.8*soft;
        vec3 hue=mix(vec3(.78,1.21,.36),vec3(.82,1.18,.41),needle);
        float tone=dot(vColor.rgb,vec3(.3,.6,.1));
        vColor.rgb=mix(vColor.rgb,hue*mix(tone,.118,.62*soft),.72*soft)*mix(1.,.46+.72*shell,soft);
        // Whole stands ripen a little earlier than their neighbours.
        float stand=sin(origin.x*.17+1.6*sin(origin.z*.11));
        vColor.rgb*=1.+stand*vec3(.11,.02,-.07);
      }
      if(pruning.w<4.){
        vec3 loc=(instanceMatrix*vec4(transformed,1.)).xyz;
        float swing=sin(dot(loc.xz,vec2(.62,-.23))+time*1.71);
        transformed.x+=abs(transformed.y)*.021*swing;
        transformed.z+=transformed.y*.009*sin(time*2.71+loc.x+1.37*loc.z);
      }
      // Leaves are the same size on every plant. A forest bough needs whole
      // twigs where a garden shrub or an apple tree still shows single ones.
      float twigs=pruning.w<4.?step(1.5,length(instanceMatrix[0].xyz)):1.;
      blade=vec4(uv,clamp(stage-1.+twigs,twigs,3.),needle);
    `);
    s.fragmentShader='varying vec4 blade; varying vec3 dome; uniform sampler2D folia;\n'+cutouts+s.fragmentShader
      .replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        if(blade.x<0.)normal=normalize(normal*(1.-length(dome))+dome+vec3(0.,0.,.001));
      `)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        if(blade.x<0.) {
          float row=min(floor(blade.z+.0005),3.),next=blade.z-row;
          vec2 uv=sampleCoord(blade.xy,row,step(.5,blade.w));
          vec3 dye=texture2D(folia,uv).rgb;
          if(next>.001)dye=mix(dye,texture2D(folia,uv-vec2(0.,.25)).rgb,next);
          // Minified tufts would otherwise close the gaps between them.
          if(dye.r<.292+.045*blade.z)discard;
          float light=max(.23,.94+2.87*(dye.g-.47));
          diffuseColor.rgb*=light*vec3(.58+dye.b,1.,1.28-.64*dye.b);
        }else if(blade.x>4.9){
          float thread;
          if(strands(blade.xy,thread)<0.)discard;
          diffuseColor.rgb*=.7+.5*fract(thread*.618+floor(blade.x)*.27);
        }else if(blade.x>2.9){
          float q;
          if(frond(blade.xy,q)<0.)discard;
          // Each leaflet is folded along its vein and shaded by the next.
          float s=abs(2.*blade.x-7.),near=1.-smoothstep(.12,.5,fwidth(q));
          float fold=fract(q)-.5;
          float vein=1.-smoothstep(.03,.1,abs(fold)),rib=1.-smoothstep(.03,.075,s);
          diffuseColor.rgb*=(.7+.46*s)*(1.+near*(.62*fold+.17*vein));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.084,.034),.7*rib);
        }else{
          // Furrows on the plain far trunks, under the shade of their crown.
          float fw=fwidth(blade.x*9.),groove=sin(56.5*blade.x+2.1*sin(3.7*blade.y));
          diffuseColor.rgb*=vec3(.62,.68,.74)*(.9+.16*sin(blade.y*5.3+4.*blade.x)+.2*groove*(1.-smoothstep(.2,.7,fw)));
        }
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        reflectedLight.indirectDiffuse*=1.18;
        #if NUM_HEMI_LIGHTS > 0
          if(blade.x<0.){
            vec3 bounce=getHemisphereLightIrradiance(hemisphereLights[0],-normal);
            reflectedLight.indirectDiffuse+=vec3(.57,.47,.29)*bounce*BRDF_Lambert(diffuseColor.rgb);
          }
        #endif
      `)
      .replace('#include <lights_lambert_pars_fragment>',`
        #include <lights_lambert_pars_fragment>
        #undef RE_Direct
        #define RE_Direct leafLight
        void leafLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
                        const in vec3 v,const in vec3 coat,const in LambertMaterial m,
                        inout ReflectedLight result){
          float nl=dot(n,light.direction);
          vec3 front=vec3(.113+.79*max(nl,0.));
          float sun=saturate(dot(-v,light.direction));
          // One leaf transmits; many of them in depth absorb most of it.
          vec3 back=vec3(1.18,1.,.53)*(.44*max(0.,-nl)*(1.-.75*length(dome))+.43*pow2(pow2(sun)));
          float h=pow4(saturate(dot(n,normalize(light.direction+v))));
          float wax=h*h*h*saturate(nl)*.028;
          result.directDiffuse+=light.color*(BRDF_Lambert(m.diffuseColor)*(front+back)+wax);
        }
      `);
  };
  return m;
}

export class Crown {
  buds=[];
  add(at,angle,span,rise,kind=0,tilt=0){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(0,-angle,tilt,'YXZ'));
    m.scale(point(span,rise,span*(kind===2?.94:.867))).setPosition(at);
    this.buds.push({m,kind,span,reach:1.65*Math.max(span,rise)});
  }
}

function detail(b,step){
  const g=b.geometry(),data=new Float32Array(g.getAttribute('position').count*4);
  for(let i=0,j=0;i<data.length;i+=4){
    for(let k=0;k<3;k++)data[i+k]=b.next[j++];
    data[i+3]=step;
  }
  g.setAttribute('pruning',new T.BufferAttribute(data,4));return g;
}

export function canopy(group,mat){
  const budget={value:1},material=surface(mat,budget),depth=shade(mat.folia);
  const palette=[leaves(false),leaves(true),moss(),fern()];
  const pool=(g,n,layer)=>{
    const mesh=new T.InstancedMesh(g,material,n);
    mesh.frustumCulled=false;mesh.count=0;
    mesh.layers.set(layer);mesh.castShadow=!!layer;mesh.receiveShadow=!layer;
    if(layer)mesh.customDepthMaterial=depth;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);return mesh;
  };
  const groups=palette.map((steps,kind)=>{
    const geometries=steps.map((b,l)=>detail(b,kind===2&&l===3?4:kind===1?l+.25:l));
    return {lod:geometries.map((g,i)=>pool(g,[64,256,512,1024,2048][i],0)),
      sun:pool(geometries[3],1024,sunLayer),beam:pool(geometries[2],512,torchLayer)};
  });
  const put=(obj,m)=>{
    const a=obj.instanceMatrix;
    if(obj.count>=a.count){
      obj.dispose();
      const next=new Float32Array(a.array.length*2);next.set(a.array);
      obj.instanceMatrix=new T.InstancedBufferAttribute(next,16).setUsage(T.DynamicDrawUsage);
    }
    obj.setMatrixAt(obj.count++,m);
  };
  // Identical crowns in the horizon, pooled with each trunk instead of
  // uploading thousands of tiny transforms as the player turns.
  function silhouette(crown,b){
    const norm=new T.Matrix3(),p=point();
    b.next=Array(b.pos.length).fill(0);
    for(const {kind,m} of crown.buds){
      const src=palette[kind].at(-1),base=b.pos.length/3;
      norm.getNormalMatrix(m);
      for(let i=0;i<src.pos.length;i+=3){
        p.fromArray(src.pos,i).applyMatrix4(m);b.pos.push(p.x,p.y,p.z);
        p.fromArray(src.normals,i).applyNormalMatrix(norm);b.normals.push(p.x,p.y,p.z);
        const depth=p.fromArray(src.next,i).length();
        p.applyNormalMatrix(norm).multiplyScalar(depth);b.next.push(p.x,p.y,p.z);
      }
      b.uv.push(...src.uv);b.color.push(...src.color);
      for(const j of src.index)b.index.push(base+j);
    }
    return detail(b,4);
  }
  const m=new T.Matrix4(),sphere=new T.Sphere();
  function sun(shadow){
    for(const q of groups)q.sun.count=0;
    for(const bud of mat.crown.buds){
      sphere.center.setFromMatrixPosition(bud.m);sphere.radius=bud.reach;
      if(shadow.intersectsSphere(sphere))put(groups[bud.kind].sun,bud.m);
    }
    for(const q of groups)upload(q.sun);
  }
  function begin(low){
    budget.value=low?.62:1;
    for(const q of groups){q.beam.count=0;for(const obj of q.lod)obj.count=0;}
  }
  function paint(crown,eye,sector,tree){
    const scale=tree?tree.rad/.377:1;
    for(const bud of crown.buds){
      const q=groups[bud.kind],at=tree?m.multiplyMatrices(tree.matrix,bud.m):bud.m;
      const e=at.elements,dx=e[12]-eye.x,dy=e[13]-eye.y,dz=e[14]-eye.z;
      const d2=dx*dx+dy*dy+dz*dz,extent=bud.reach*scale;
      if(!tree&&d2<(23+extent)**2)put(q.beam,at);
      if(d2>151**2||!sector.includes(dx,dy,dz,.89+extent))continue;
      const unit=Math.min(2.5,bud.span*scale)*budget.value;
      const d=(Math.sqrt(d2)-.72)/unit;
      const tier=d<thresholds[0]?0:d<thresholds[1]?1:d<thresholds[2]?2:d<thresholds[3]||bud.kind===2?3:4;
      put(q.lod[tier],at);
    }
  }
  function finish(){for(const q of groups){upload(q.beam);for(const obj of q.lod)upload(obj);}}
  return {begin,paint,finish,sun,silhouette,material,depth};
}

export function upload(obj){
  obj.visible=!!obj.count;
  if(!obj.visible)return;
  const b=obj.instanceMatrix;b.clearUpdateRanges();b.addUpdateRange(0,16*obj.count);b.needsUpdate=true;
}
