import * as T from 'three';
import {Batch,radial,point,tau,random} from './mesh.js';

// Low boughs are close enough to look up through. A single instanced
// growing tip carries its stems, translucent foliage and the ripe fruit.
function sprig() {
  const b=new Batch(),r=random(927),base=point(0,0,0);
  const axis=[base,point(.28,.134,.007),point(.56,.155,-.023),point(.81,.082,-.11)];
  const stalk=0x77563a;
  b.twig(axis,[.014,.009,.0054,.0029],5,stalk);
  function leaf(p,heading,slope,len) {
    const start=b.pos.length/3;
    const tint=[0x51712e,0x687a31,0x727437,0x43592c][Math.floor(r(0,4))];
    const side=point(-Math.sin(heading),r(-.42,.42),Math.cos(heading));
    const sag=r(.24,.59),w=r(.136,.212)*len;
    const normal=point(),along=point(),q=point();
    for(const t of [0,.32,.69,1]) {
      const s=Math.sin(t*Math.PI),span=s*w;
      const mid=radial(p,heading,t*len,(slope*t-sag*t*t)*len);
      along.set(Math.cos(heading),slope-2*sag*t,Math.sin(heading));
      const sides=t===0||t===1?0:1;
      for(let j=-sides;j<=sides;j++) {
        q.copy(mid).addScaledVector(side,j*span);
        q.y+=j*j*span*(.38-.51*t);
        normal.crossVectors(side,along).addScaledVector(side,j*(.51*t-.38)).normalize();
        // Negative U identifies a leaf; positive U is stationary wood or flesh.
        b.vertex(q,normal,j-2,t,tint,.6+.37*s+.35*t);
      }
    }
    const i=start;
    b.index.push(i,i+2,i+1,i,i+3,i+2,i+4,i+5,i+7,i+5,i+6,i+7);
    b.quad(i+1,i+2,i+5,i+4);b.quad(i+2,i+3,i+6,i+5);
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
    const mid=radial(top,0,0,-.041),warm=new T.Color(0xdeb438),blush=new T.Color(0x99280c);
    const tint=new T.Color(),n=point();
    for(let y=0;y<=7;y++) {
      const angle=y*Math.PI/7,s=Math.sin(angle),c=Math.cos(angle);
      for(let x=0;x<=12;x++) {
        const a=x*tau/12,i=b.pos.length/3;
        n.set(s*Math.cos(a),c,s*Math.sin(a));
        const p=radial(mid,a,.053*s*(1+.065*c),.056*c-.015*c**19);
        tint.lerpColors(warm,blush,T.MathUtils.smoothstep(n.x-.3*c,-.41,.3));
        b.vertex(p,n,2+x/12,y/7,tint.getHex(),y?1:.31);
        if(x&&y)b.quad(i-14,i-13,i,i-1);
      }
    }
  }
  return b.geometry();
}

export function fruitwood(group,sites,weather) {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59,side:T.DoubleSide});
  mat.onBeforeCompile=shader=>{
    shader.uniforms.clock=weather.time;
    shader.vertexShader='uniform float clock; varying vec2 blade;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      blade=uv;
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
          diffuseColor.rgb*=1.+ridge*vec3(1.19,.84,.75);
          roughnessFactor=gl_FrontFacing?.44:.74;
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
  const mesh=new T.InstancedMesh(sprig(),mat,sites.length),matrix=new T.Matrix4(),axis=new T.Euler(0,0,0,'YXZ');
  const r=random(1731);
  sites.forEach(([at,a,lift],i)=>{
    axis.set(r(-.21,.21),-a,lift+r(-.13,.036));
    const size=r(.73,1.2);
    matrix.makeRotationFromEuler(axis).scale(point(size,size,size)).setPosition(at);
    mesh.setMatrixAt(i,matrix);
  });
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
}
