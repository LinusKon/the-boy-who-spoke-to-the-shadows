import * as T from 'three';
import {Batch,radial,point,tau,random} from './mesh.js';
import {upload} from './canopy.js';
import {sunLayer,torchLayer} from '../sunlight.js';

const stalk=0x77563a;

// The recurved ends and five carpels affect both the silhouette and
// the direction of the small highlight on the skin. Top at y=.041 m.
function apple(b,mid,coarse=false) {
  const warm=new T.Color(0xdbaa45),red=new T.Color(0x962012);
  const tint=new T.Color(),n=point(),sides=coarse?8:20,rows=coarse?6:16;
  for(let y=0;y<=rows;y++) {
    const angle=y*Math.PI/rows,c=Math.cos(angle),s=Math.sin(angle);
    for(let x=0;x<=sides;x++) {
      const a=x*tau/sides,i=b.pos.length/3;
      const ridge=(.014+.059*c*c)*Math.cos(5*a-.76*s);
      const girth=.053*s*(1+ridge+.098*c);
      const p=radial(mid,a,girth,.056*c-.015*c**19+.024*ridge*s*c);
      const tilt=s*(1-4.87*c**18);
      n.set(tilt*Math.cos(a),c+.082*(2*c*c-1),tilt*Math.sin(a)).normalize();
      tint.lerpColors(warm,red,T.MathUtils.smoothstep(s*Math.cos(a)-.21*c,-.72,.36));
      b.vertex(p,n,2+x/sides,y/rows,tint.getHex(),1.-.77*c**40);
      if(x&&y)b.quad(i-sides-2,i-sides-1,i,i-1);
    }
  }
  if(coarse)return;
  const calyx=radial(mid,0,0,-.042);
  for(let j=0;j<5;j++) {
    const a=j*tau/5;
    b.twig([calyx,radial(calyx,a,.004,-.002),radial(calyx,a+.31,.007,-.005)],
      [.0024,.0015,.00012],4,j%2?0x623820:0x9c7945);
  }
}

// Low boughs are close enough to look up through. A single instanced
// growing tip carries its stems, translucent foliage and the ripe fruit.
function sprig(coarse) {
  const b=new Batch(),r=random(927),base=point(0,0,0);
  const axis=[base,point(.28,.134,.007),point(.56,.155,-.023),point(.81,.082,-.11)];
  b.twig(axis,[.014,.009,.0054,.0029],5,stalk);
  function leaf(p,heading,slope,len) {
    const tint=[0x51712e,0x73802f,0x8e9238,0x385832][Math.floor(r(0,4))];
    const roll=r(-.51,.49),sag=r(.17,.62),w=r(.17,.244)*len;
    const normal=point(),along=point(),side=point(),q=point();
    const start=b.pos.length/3;
    for(const t of coarse?[0,.38,.71,1]:[0,.14,.213,.35,.536,.723,.84,1]) {
      const s=Math.max(0,Math.sin((t-.143)*Math.PI/.857));
      const span=t<=.14?.0012:Math.max(.00016,w*(1.25-.56*t)*s**.77);
      const mid=radial(p,heading,t*len,(slope*t-sag*t*t)*len);
      along.set(Math.cos(heading),slope-2*sag*t,Math.sin(heading));
      side.set(-along.z,roll+t*Math.sin(heading+t*5)*.52,along.x).normalize();
      const i=b.pos.length/3;
      for(let j=-1;j<=1;j++) {
        const curl=.39-.45*t+.076*Math.sin(19*t+j);
        q.copy(mid).addScaledVector(side,j*span);
        q.y+=j*j*span*curl;
        normal.crossVectors(side,along).addScaledVector(side,-j*curl).normalize();
        b.vertex(q,normal,j-2,t,t<.14?stalk:tint,.6+.35*s+.33*t);
      }
      if(i!==start){b.quad(i-3,i-2,i+1,i);b.quad(i-2,i-1,i+2,i+1);}
    }
  }
  for(let j=0;j<6;j++) {
    const k=Math.floor(j/2),sign=j%2?1:-1,a=sign*r(.64,1.28);
    const from=axis[k].clone().lerp(axis[k+1],j===5?1:r(.11,.57));
    const length=r(.26,.53),elbow=radial(from,a,length*.55,r(.014,.174));
    const bud=radial(elbow,a-.23*sign,length*.45,j===3?-.21:r(-.125,.12));
    b.twig([from,elbow,bud],[.0063,.0048,.0017],3,stalk);
    for(let l=0;l<7;l++) {
      const right=l%2===0?1:-1,t=(l+.71)/7;
      const at=t<.55?from.clone().lerp(elbow,t/.55):elbow.clone().lerp(bud,(t-.55)/.45);
      leaf(at,a+right*r(.71,1.53),r(-.48,.44),r(.126,.207));
    }
    if(j!==3)continue;
    const top=radial(bud,-a,.014,-.036);
    b.twig([bud,radial(bud,-a,.013,-.012),top],[.0019,.0021,.0026],4,stalk);
    apple(b,radial(top,0,0,-.041),coarse);
  }
  return b.geometry();
}

function surface(weather) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=weather.time;
    shader.vertexShader='uniform float clock; varying vec2 blade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      blade=uv;
      // Rotate the freckles to avoid a repeated mark on each windfall.
      if(uv.x>1.9)blade.x+=fract(dot(instanceMatrix[3].xz,vec2(.153,2.319)));
      if(uv.x<0.){
        float phase=dot(instanceMatrix[3].xz,vec2(.67,.48))+position.x*5.;
        transformed.y+=.017*uv.y*uv.y*sin(2.83*clock+phase);
      }
    `);
    shader.fragmentShader='varying vec2 blade;\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float dist=abs(blade.x+2.);
        float at=blade.y*11.-dist*(.71+.45*blade.y);
        float fw=max(fwidth(at),.001),w=max(fwidth(blade.x),.001);
        if(blade.x<0.) {
          float rib=saturate((.038-dist)/w+.5)*min(1.,.076/w);
          float vein=saturate((.04-abs(fract(at)-.5))/fw+.5)*min(1.,.08/fw);
          float ridge=.57*rib+.23*vein;
          if(dist>1.-.021*abs(fract(blade.y*42.)-.34)*saturate(1.-fw*3.))discard;
          diffuseColor.rgb*=.98+.07*sin(31.*blade.y+dist*3.1)+ridge*vec3(1.19,.84,.75);
          roughnessFactor=gl_FrontFacing?.44:.74;
        }else if(blade.x>1.9){
          vec2 cell=vec2(92.,49.)*blade;
          float theta=6.283185*blade.x,streak=sin(41.*theta+sin(11.*blade.y));
          vec2 tile=floor(cell);tile.x=mod(tile.x,92.);
          vec2 id=fract(vec2(dot(tile,vec2(.7731,.031)),dot(tile,vec2(.3137,.6571))));
          float d=length(fract(cell)-.18-id*.64);
          float lint=(1.-smoothstep(.07,.16,d))*step(.27,id.y)*(1.-smoothstep(.22,.97,w*92.));
          diffuseColor.rgb*=1.+.108*sin(theta*7.+blade.y*9.)+.153*streak*saturate(1.-w*93.);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.59,.21),lint*.53);
          roughnessFactor=.294+.07*sin(theta*3.+blade.y*13.)+.28*lint;
        }
      `)
      .replace('#include <lights_fragment_end>',`
        #include <lights_fragment_end>
        if(blade.x<0.)reflectedLight.indirectDiffuse*=2.15;
      `)
      .replace('#include <lights_physical_pars_fragment>',`
        #include <lights_physical_pars_fragment>
        #undef RE_Direct
        #define RE_Direct bladeLight
        void bladeLight(const in IncidentLight light,const in vec3 p,const in vec3 n,
          const in vec3 v,const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight result) {
          RE_Direct_Physical(light,p,n,v,coat,m,result);
          if(blade.x<0.){
            float back=saturate(.14-dot(n,light.direction));
            result.directDiffuse+=.53*back*light.color*BRDF_Lambert(m.diffuseColor)*vec3(1.35,1.,.45);
          }
        }
      `);
  };
  return mat;
}

export function windfalls(group,sites,mat) {
  const b=new Batch();
  apple(b,point());
  b.twig([point(0,.041,0),point(.003,.056,.001),point(.011,.064,.004)],[.0026,.002,.0017],5,stalk);
  const mesh=new T.InstancedMesh(b.geometry(),mat.fruit,sites.length),m=new T.Matrix4(),r=random(9531);
  sites.forEach(([at,s],i)=>{
    m.makeRotationFromEuler(new T.Euler(r(-.97,1.49),r(0,tau),r(-1.1,1.1)));
    mesh.setMatrixAt(i,m.scale(point(s,s,s)).setPosition(at));
    mesh.setColorAt(i,new T.Color(i%5?0xffddb7:0xa78a58));
  });
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
}

export function fruitwood(group,sites,mat) {
  mat.fruit=surface(mat.weather);
  const small=sprig(true);
  const shade=new T.InstancedMesh(small,mat.fruit,sites.length);
  shade.layers.set(sunLayer);shade.layers.enable(torchLayer);shade.castShadow=true;
  const close=new T.InstancedMesh(sprig(false),mat.fruit,sites.length);
  const far=new T.InstancedMesh(small,mat.fruit,sites.length);
  for(const m of [close,far]) {
    m.receiveShadow=true;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  group.add(close,far,shade);
  const r=random(1731),matrix=new T.Matrix4(),axis=new T.Euler(0,0,0,'YXZ');
  sites.forEach(([at,a,lift],i)=>{
    axis.set(r(-.21,.21),-a,lift+r(-.13,.036));
    const size=r(.73,1.2);
    matrix.makeRotationFromEuler(axis).scale(point(size,size,size)).setPosition(at);
    shade.setMatrixAt(i,matrix);
  });
  return (eye,sector,low)=>{
    close.count=far.count=0;
    // Keep centres, stem bearings and colours identical to the shadow
    // grove. Only the sub-pixel calyx and intermediate rings drop out.
    for(let i=0;i<sites.length;i++){
      const p=sites[i][0],d=p.distanceToSquared(eye);
      if(d>152**2||!sector.includes(p.x-eye.x,p.y-eye.y,p.z-eye.z,2.94))continue;
      const pool=d<(low?9:16)**2?close:far;
      shade.getMatrixAt(i,matrix);pool.setMatrixAt(pool.count++,matrix);
    }
    upload(close);upload(far);
  };
}
