import * as T from 'three';
import {point,tau} from './mesh.js';
import {cells,boughs} from './boughs.js';

// What a vertex belongs to. The fraction beside it ranks its piece: the
// lowest third stay to the horizon, the others fold up on the way there.
export const kinds={bough:0,spray:1,herb:2,moss:3,twig:4,stalk:5};
const x=point(),y=point(),z=point(),p=point(),n=point(),q=point(),tone=new T.Color();

// Pieces of the photographed plants on small curved sheets. All share one
// material and one atlas; each knows the point at which it grows.
export class Leaves {
  pos=[]; normals=[]; uv=[]; tint=[]; hub=[]; index=[];
  hold(at,kind,rank=0) {
    this.x=at.x;this.y=at.y;this.z=at.z;this.w=kind+Math.min(.999,Math.max(0,rank));
    return this;
  }
  vertex(p,n,u,v,r,g,b) {
    this.pos.push(p.x,p.y,p.z);this.normals.push(n.x,n.y,n.z);this.uv.push(u,v);
    this.tint.push(r,g,b);this.hub.push(this.x,this.y,this.z,this.w);
  }
  // `sheet(a,b)` lifts a point of the flat cutting out of its plane, in metres.
  // `shell` is the lie of the whole crown; `facet` how far a piece keeps its own.
  card(name,at,along,face,size,{tint=0xffffff,light=1,cols=2,rows=2,sheet=null,shell=null,facet=1,flip=false,width=1}={}) {
    const [u0,v0,u1,v1,x0,y0,x1,y1]=cells[name],first=this.pos.length/3;
    y.copy(along).normalize();x.crossVectors(y,face).normalize();z.crossVectors(x,y);
    tone.setHex(tint).multiplyScalar(light);
    const e=.01*(x1-x0),side=flip?-1:1;
    // Hinge the two sides along the stalk, not the centre of the crop.
    const hinge=this.w<2&&cols===2?-x0/(x1-x0):1/cols;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++) {
      const s=i===1?hinge:i/cols,t=j/rows;
      const a=(x0+(x1-x0)*s)*width,b=y0+(y1-y0)*t,h=sheet?sheet(a,b):0;
      p.copy(at).addScaledVector(x,side*a*size).addScaledVector(y,b*size).addScaledVector(z,h*size);
      n.copy(z);
      if(sheet)n.addScaledVector(x,-side*(sheet(a+e,b)-h)/e).addScaledVector(y,-(sheet(a,b+e)-h)/e).normalize();
      if(shell)n.multiplyScalar(facet).add(shell).normalize();
      this.vertex(p,n,u0+(u1-u0)*s,v0+(v1-v0)*t,tone.r,tone.g,tone.b);
      if(i&&j){
        const k=first+j*(cols+1)+i,l=k-cols-1;
        // Turn the diagonal towards the middle, or a dome reads as a roof.
        if((i*2<=cols)===(j*2<=rows))this.index.push(l-1,l,k,l-1,k,k-1);
        else this.index.push(l-1,l,k-1,l,k,k-1);
      }
    }
  }
  // A thin shoot, three sides. Never wider than a leaf stalk.
  shoot(path,tint=0x6a5a49) {
    const first=this.pos.length/3;tone.setHex(tint);
    for(let i=0;i<path.length;i++) {
      const [a,r]=path[i],[b]=path[Math.min(i+1,path.length-1)],[c]=path[Math.max(0,i-1)];
      y.subVectors(b,c).normalize();x.set(y.y,-y.x,.31).cross(y).normalize();z.crossVectors(x,y);
      for(let k=0;k<3;k++) {
        n.copy(x).multiplyScalar(Math.cos(k*tau/3)).addScaledVector(z,Math.sin(k*tau/3));
        this.vertex(p.copy(a).addScaledVector(n,r),n,0,0,tone.r,tone.g,tone.b);
        if(i){const m=first+3*(i-1),l=(k+1)%3;this.index.push(m+k,m+l,m+3+l,m+k,m+3+l,m+3+k);}
      }
    }
  }
  geometry() {
    const g=new T.BufferGeometry(),count=this.pos.length/3;
    const pack=(src,size,Type,scale)=>{
      const data=new Type(count*4);
      for(let i=0;i<count;i++)for(let k=0;k<size;k++)data[4*i+k]=Math.round(Math.min(1,src[size*i+k])*scale);
      return new T.BufferAttribute(data,4,true);
    };
    g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
    g.setAttribute('normal',pack(this.normals,3,Int8Array,127));
    g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
    g.setAttribute('tint',pack(this.tint.map(v=>v*.5),3,Uint8Array,255));
    g.setAttribute('hub',new T.Float32BufferAttribute(this.hub,4));
    g.setIndex(this.index);g.computeBoundingSphere();
    return g;
  }
}

// The pad of a bough droops at its sides and its tip: the dome that
// cuttings.py bends its twigs over before it photographs them.
const span=[1.22,1.22,1.22,1.3,1.3,1.3,1.34,1.34];
export const domes=span.map(s=>(a,b)=>.06*b-(.34*a*a+.2*Math.max(0,b-.45*s)**2)/s);
export const boughKinds={live:[0,1,2],water:[3,4,5],wet:[6,7]};

// Every photographed twig of one bough in its place, for the last few metres.
function detail(j) {
  const leaves=new Leaves(),{kind,sprays:list,twigs}=boughs[j];
  // Data: x across, y along, z to the sky; the frame of an instance follows it.
  const v=(a,i)=>point(a[i],a[i+1],a[i+2]);
  twigs.forEach((path,i)=>{
    leaves.hold(v(path[0],0),kinds.twig,i?.3:0);
    leaves.shoot(path.map(a=>[v(a,0),a[3]]),i%3?0x6f5f4e:0x5d5145);
  });
  list.forEach((s,i)=>{
    // The weight bends the stem down, but adjacent blades roll in opposite
    // directions. Do not correlate the roll with the sag or the cutting.
    const at=v(s,0),cup=(i*.618%1)*.86-.39,curl=.28+1.18*(i*.413%1),twist=3.6*(i*.287%1)-1.8;
    leaves.hold(at,kinds.spray,(i*.7549)%1);
    leaves.card(kind+s[10],at,v(s,3),v(s,6),s[9],{
      light:s[11]*(.74+.32*Math.min(1,.5+s[2]*2)),cols:kind==='wet'?1:2,flip:i%2===1,
      sheet:(a,b)=>cup*(Math.sqrt(a*a+.0004)-.02)+b*(twist*a-curl*b)});
  });
  return leaves.geometry();
}

const uniformsGLSL=`
  uniform vec3 eye;
  uniform float time,reach,horizon,ground;
  attribute vec4 hub;
  attribute vec4 tint;
`;
// Growth and wind in world space; the colour, the lamp and the sun pass share it.
const growth=`
  #ifdef USE_INSTANCING
    mat4 stand=instanceMatrix;
  #else
    mat4 stand=mat4(1.);
  #endif
  float kind=floor(hub.w),rank=fract(hub.w);
  vec3 root=(stand*vec4(hub.xyz,1.)).xyz;
  float away=distance(root,eye),size=1.,near=0.;
  if(kind<.5||kind==3.){
    #ifdef SHADE
      // One fixed crown per tree for the light, whatever the camera sees.
      float stage=1.;
    #else
      float stage=smoothstep(.34,.94,distance(stand[3].xyz,eye)/horizon);
    #endif
    float fold=.85*(1.-rank)/.67;
    size=rank<.33?mix(1.,kind<.5?1.52:1.24,stage):1.-smoothstep(fold,fold+.15,stage);
    #ifndef SHADE
      if(kind<.5){
        near=1.-smoothstep(.78*reach,reach,away);
        // Once the sprays are present, the photograph is entirely hidden.
        // Collapse it here rather than fetching and discarding every texel.
        if(near>.68)size=0.;
      }
    #endif
  }else if(kind==2.||kind>4.5){
    size=1.-smoothstep(.78,1.,away/ground);
  }else{
    near=1.-smoothstep(.78*reach,reach,distance(stand[3].xyz,eye));
    size=kind==4.?smoothstep(0.,.21,near):smoothstep(.31*rank,.31*rank+.47,near);
    // Leaves give way before they brush the eye itself.
    if(kind==1.)size*=smoothstep(.12,.4,away);
    near=0.;
  }
  vec3 arm=(transformed-hub.xyz)*size;
  transformed=hub.xyz+arm;
  // In close-up the stand is one bough. Its twigs and their leaves must
  // follow the same travelling gust as the whole bough they replace.
  bool detail=kind==1.||kind==4.;
  vec3 joint=detail?stand[3].xyz:root;
  float phase=dot(joint.xz,vec2(.31,.23));
  // Neighbouring boughs answer a gust together; the crown below them
  // is sheltered. Leave a lull between gusts and anchor the twig roots.
  float pulse=.55+.45*sin(.58*time-phase*.72+sin(.44*joint.y-.33*time));
  float gust=(.22+1.23*pulse*pulse)*(.76+.54*smoothstep(3.,13.,joint.y));
  vec3 blow=vec3(0.);
  if(kind==3.){
    float drop=max(0.,-arm.y);
    blow.x=drop*drop*(.036*sin(.83*time+phase*3.)+.012*sin(2.1*time+phase*9.-drop*2.3));
    blow.z=drop*drop*(.027*sin(.67*time+phase*4.1+1.3)+.01*sin(1.7*time-phase*7.-drop*2.));
    blow*=gust;
  }else if(kind<2.||kind==4.){
    vec3 lever=detail?transformed:arm;
    float bend=min(1.65,dot(lever,lever))*gust;
    float wave=phase*2.3+joint.y*.53;
    // One static set to each year's growth. A repeated cutting bends
    // differently on every tree, including in the light's view.
    float reach2=min(1.2,dot(lever,lever));
    blow=reach2*vec3(.11*sin(wave*1.3),-.12+.19*sin(wave),.139*cos(wave-.8));
    blow+=bend*vec3(.05*sin(1.29*time-wave),.03*sin(1.71*time-wave*1.3),.031*sin(1.1*time-wave+1.6));
    if(kind==1.){
      float ripple=sin(6.2*time+phase*5.+rank*24.+arm.x*12.);
      blow.y+=.095*length(arm)*gust*ripple;
    }
  }else if(kind==2.){
    float l=length(arm);
    blow=l*gust*vec3(.02*sin(1.31*time+phase*4.)+.008*sin(4.3*time+rank*40.+7.*arm.x),
      .013*sin(1.9*time+phase*5.+rank*9.)+.006*sin(5.1*time+rank*70.),.014*sin(1.1*time+phase*3.+2.));
  }
  // Undo the turn of the stand, not its size.
  transformed+=(vec4(blow,0.)*stand).xyz/max(.01,dot(stand[1].xyz,stand[1].xyz));
`;
const coverage=`
  // Filtered alpha thins out with every mip level, single threads first.
  float level(vec2 st){
    vec2 px=st*vec2(2048.,2560.),dx=dFdx(px),dy=dFdy(px);
    return max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
  }
`;

function shade(atlas,uniforms) {
  const m=new T.MeshDepthMaterial({side:T.DoubleSide});
  m.defines={SHADE:1};
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms,{atlas:{value:atlas}});
    s.vertexShader=uniformsGLSL+'varying vec4 leaf;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${growth}
      leaf=vec4(uv,kind,0.);
    `);
    s.fragmentShader='uniform sampler2D atlas; varying vec4 leaf;\n'+coverage+s.fragmentShader.replace('#include <alphatest_fragment>',`
      if(leaf.z<3.5&&texture2D(atlas,leaf.xy).a*(1.+(leaf.z>2.5?.1:.02)*level(leaf.xy))<.5)discard;
    `);
  };
  return m;
}

function surface(atlas,relief,uniforms) {
  const m=new T.MeshLambertMaterial({side:T.DoubleSide});
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms,{atlas:{value:atlas},relief:{value:relief}});
    s.vertexShader=uniformsGLSL+'varying vec4 leaf; varying vec3 dye;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ${growth}
      leaf=vec4(uv,kind,near);
      dye=tint.rgb*2.;
      // A whole patch of outer leaves bleaches together. Preserve the
      // cool dark heart of the crown and the pale reverse of each fan.
      float age=sin(phase*2.33+joint.y*.76)+.47*sin(joint.x*1.53-joint.z*.76);
      if(kind<1.5){
        float sky=smoothstep(3.,12.,joint.y+age*1.8);
        dye*=mix(vec3(.64,.81,.76),vec3(1.02,1.1,.89),sky);
        dye*=1.+age*vec3(.144,.053,-.083);
      }else if(kind==2.)dye*=vec3(.81,.95,.81)*(1.+age*vec3(.09,.039,-.042));
      else if(kind==3.)dye*=.84+.11*age;
    `);
    s.fragmentShader='uniform sampler2D atlas,relief; varying vec4 leaf; varying vec3 dye;\nvec3 facing; float glow,wax,lod;\n'+coverage+s.fragmentShader
      .replace('#include <color_fragment>',`
        float hanging=step(2.5,leaf.z)*step(leaf.z,3.5);
        vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);
        vec2 u=dFdx(leaf.xy),v=dFdy(leaf.xy);
        facing=normalize(cross(px,py));
        if(leaf.z<3.5){
          // Leave individual blades in both eyes, even seen edge-on.
          float edgewise=leaf.z<.5?.67*(1.-smoothstep(.025,.29,dot(facing,normalize(vViewPosition)))):0.;
          vec4 ink=texture2D(atlas,leaf.xy);
          lod=level(leaf.xy);
          float a=ink.a*(1.+(.032+.007*hanging)*lod)*(1.-max(leaf.w,edgewise));
          if(a<.5)discard;
          diffuseColor.rgb=ink.rgb*dye;
        }else diffuseColor.rgb=dye;
      `)
      .replace('#include <normal_fragment_begin>',`
        // Light a leaf by the lie of its crown, then by its own veins and
        // folds. Never flip the shell: both faces belong to the same tree.
        vec3 normal=normalize(vNormal);
        glow=0.;wax=0.;
        if(leaf.z<3.5){
          wax=1.-hanging;glow=.37+.18*hanging;
        }
        // Past some twenty metres a pixel holds several leaves: their mean
        // is a flat blade that lets a little less than half the light by.
        if(leaf.z<3.5&&lod<3.6){
          vec3 bump=textureLod(relief,leaf.xy,max(0.,lod-1.)).rgb;
          float detail=1.-smoothstep(2.4,3.6,lod);
          glow=mix(glow,bump.b,detail);
          // A thick vein blocks light even when the rest of the blade
          // is all but transparent. Read the existing transmission scan.
          diffuseColor.rgb*=1.+(glow-.45)*(.48-.26*hanging)*detail;
          vec3 t=cross(py,facing)*u.x+cross(facing,px)*v.x,b=cross(py,facing)*u.y+cross(facing,px)*v.y;
          float unit=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-20));
          vec2 slope=bump.rg*2.-1.;
          vec3 own=(t*slope.x+b*slope.y)*(unit*detail);
          normal=normalize(normal-own*.94);
          facing=normalize(facing-own*.9);
        }
        vec3 nonPerturbedNormal=normal;
      `)
      .replace('#include <normal_fragment_maps>','')
      .replace('#include <lights_lambert_pars_fragment>',`
        #include <lights_lambert_pars_fragment>
        #undef RE_Direct
        #define RE_Direct leafLight
        void leafLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
                       const in vec3 v,const in vec3 coat,const in LambertMaterial m,
                       inout ReflectedLight result){
          // Most leaves lie outside most lamps, or in the shade of the sun.
          float peak=max(light.color.r,max(light.color.g,light.color.b));
          if(peak<.0004)return;
          // A lamp held against a leaf must not burn it out.
          vec3 energy=light.color/(1.+.045*peak);
          float shell=saturate(.25+.75*dot(n,light.direction)),front=smoothstep(-.27,.41,dot(facing,light.direction));
          float against=saturate(dot(-v,light.direction)),flare=pow4(against);
          vec3 body=BRDF_Lambert(m.diffuseColor);
          if(wax<.5&&glow>0.){
            // Threads scatter forwards: a dull grey veil until the sun is behind.
            result.directDiffuse+=energy*body*(.12+.47*shell+vec3(2.35,2.08,1.52)*glow*(flare*1.85+.16*against));
            return;
          }
          // Forward scattering is broad across a group of leaves. Only
          // thin, backlit blades catch its warm peak; stems stay dark.
          float scatter=leaf.z<1.5?(.47+1.54*against*against+2.48*flare)*(1.-.91*front):(.31+2.38*flare)*(1.-front);
          vec3 through=vec3(1.43,1.28,.44)*glow*scatter;
          vec3 h=normalize(light.direction+v);
          // Wax gleams at a slant; straight back at the lamp it shows its green.
          float gloss=pow(saturate(dot(facing,h)),31.);
          float film=(gloss*.017+gloss*gloss*.046)*front*wax*(1.-.85*pow4(saturate(dot(v,light.direction))));
          result.directDiffuse+=energy*(body*(front*shell+through)+film*(.22+.78*shell));
        }
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        // Sky seen through and under the leaf, not only from above it.
        reflectedLight.indirectDiffuse*=leaf.z<1.5?vec3(.92,.97,1.)+vec3(.96,.69,.43)*glow:vec3(1.08);
      `);
  };
  return m;
}

export function upload(obj) {
  obj.visible=!!obj.count;
  if(!obj.visible)return;
  const b=obj.instanceMatrix;b.clearUpdateRanges();b.addUpdateRange(0,16*obj.count);b.needsUpdate=true;
}

// Instances grow on demand; a pool never shrinks during a session.
export function put(obj,m) {
  const a=obj.instanceMatrix;
  if(obj.count>=a.count) {
    obj.dispose();
    const next=new Float32Array(a.array.length*2);next.set(a.array);
    obj.instanceMatrix=new T.InstancedBufferAttribute(next,16).setUsage(T.DynamicDrawUsage);
  }
  obj.setMatrixAt(obj.count++,m);
}

export function canopy(group,mat) {
  const uniforms={eye:mat.weather.eye,time:mat.weather.time,reach:{value:8},horizon:{value:38},ground:{value:50}};
  const material=surface(mat.atlas,mat.relief,uniforms),depth=shade(mat.atlas,uniforms);
  function pool(geometry,capacity,layer=0,skin=material) {
    const mesh=new T.InstancedMesh(geometry,skin,capacity),leafy=skin===material;
    mesh.frustumCulled=false;mesh.count=0;mesh.visible=false;
    mesh.layers.set(layer);mesh.castShadow=!!layer;mesh.receiveShadow=!layer;
    if(layer&&leafy)mesh.customDepthMaterial=depth;
    // Trunks, walls and soil first: most hidden leaves then cost nothing.
    if(leafy)mesh.renderOrder=1;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    group.add(mesh);return mesh;
  }
  mat.leaf=material;
  // The uninstanced moss on the dead line and the storm snags uses the
  // same atlas cutoff and wind pose for both lights as for the eye.
  mat.drape=(group,leaves)=>{
    const mesh=new T.Mesh(leaves.geometry(),material);
    mesh.customDepthMaterial=depth;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.renderOrder=1;
    group.add(mesh);
  };
  const close=boughs.map((_,j)=>pool(detail(j),48));
  const m=new T.Matrix4();
  return {pool,uniforms,
    begin(low,horizon) {
      uniforms.reach.value=low?5:8;uniforms.horizon.value=horizon;uniforms.ground.value=horizon*1.3;
      for(const obj of close)obj.count=0;
    },
    // Swap in single twigs for the boughs within reach.
    paint(list,tree,eye,sector) {
      const far=uniforms.reach.value;
      for(const {j,m:own} of list) {
        m.multiplyMatrices(tree,own);
        const e=m.elements,dx=e[12]-eye.x,dy=e[13]-eye.y,dz=e[14]-eye.z;
        if(dx*dx+dy*dy+dz*dz<far*far&&sector.includes(dx,dy,dz,1.7))put(close[j],m);
      }
    },
    finish(){for(const obj of close)upload(obj);}
  };
}
