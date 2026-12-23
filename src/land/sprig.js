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

function surface() {
  const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.59});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 skin;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      skin=uv;
      // Rotate the freckles to avoid a repeated mark on each windfall.
      if(uv.x>1.9)skin.x+=fract(dot(instanceMatrix[3].xz,vec2(.153,2.319)));
    `);
    shader.fragmentShader='varying vec2 skin;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      if(skin.x>1.9){
        float w=max(fwidth(skin.x),.001);
        vec2 cell=vec2(92.,49.)*skin;
        float theta=6.283185*skin.x,streak=sin(41.*theta+sin(11.*skin.y));
        vec2 tile=floor(cell);tile.x=mod(tile.x,92.);
        vec2 id=fract(vec2(dot(tile,vec2(.7731,.031)),dot(tile,vec2(.3137,.6571))));
        float d=length(fract(cell)-.18-id*.64);
        float lint=(1.-smoothstep(.07,.16,d))*step(.27,id.y)*(1.-smoothstep(.22,.97,w*92.));
        diffuseColor.rgb*=1.+.108*sin(theta*7.+skin.y*9.)+.153*streak*saturate(1.-w*93.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.59,.21),lint*.53);
        roughnessFactor=.294+.07*sin(theta*3.+skin.y*13.)+.28*lint;
      }
    `);
  };
  return mat;
}

// One apple on its stalk; the stem end is the origin when it hangs.
function hung(coarse,drop=0) {
  const b=new Batch(),mid=point(0,-drop,0);
  apple(b,mid,coarse);
  b.twig([radial(mid,0,0,.041),radial(mid,.3,.003,.056),radial(mid,.35,.011,.064)],[.0026,.002,.0017],coarse?3:5,stalk);
  return b.geometry();
}

export function windfalls(group,sites,mat) {
  const mesh=new T.InstancedMesh(hung(false),mat.fruit,sites.length),m=new T.Matrix4(),r=random(9531);
  sites.forEach(([at,s],i)=>{
    m.makeRotationFromEuler(new T.Euler(r(-.97,1.49),r(0,tau),r(-1.1,1.1)));
    mesh.setMatrixAt(i,m.scale(point(s,s,s)).setPosition(at));
    mesh.setColorAt(i,new T.Color(i%5?0xffddb7:0xa78a58));
  });
  mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
}

export function orchardFruit(group,sites,mat) {
  mat.fruit=surface();
  const near=new T.InstancedMesh(hung(false,.05),mat.fruit,sites.length),coarse=hung(true,.05);
  const far=new T.InstancedMesh(coarse,mat.fruit,sites.length),shade=new T.InstancedMesh(coarse,mat.fruit,sites.length);
  shade.layers.set(sunLayer);shade.layers.enable(torchLayer);shade.castShadow=true;
  for(const m of [near,far]) {
    m.receiveShadow=true;m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  }
  group.add(near,far,shade);
  const r=random(1731),matrix=new T.Matrix4(),euler=new T.Euler();
  sites.forEach((at,i)=>{
    const size=r(.62,.98);
    matrix.makeRotationFromEuler(euler.set(r(-.3,.3),r(0,tau),r(-.3,.3))).scale(point(size,size,size)).setPosition(at);
    shade.setMatrixAt(i,matrix);
  });
  return (eye,sector,low)=>{
    near.count=far.count=0;
    for(let i=0;i<sites.length;i++) {
      const p=sites[i],d=p.distanceToSquared(eye);
      if(d>90**2||!sector.includes(p.x-eye.x,p.y-eye.y,p.z-eye.z,.3))continue;
      const pool=d<(low?6:10)**2?near:far;
      shade.getMatrixAt(i,matrix);pool.setMatrixAt(pool.count++,matrix);
    }
    upload(near);upload(far);
  };
}
