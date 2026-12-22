import * as T from 'three';
import {Batch, point, radial, random, tau} from './mesh.js';
import {waterY} from './terrain.js';
import {fernFan} from './understory.js';

function thickets(group,field,space,mat,r) {
  const {x0,z0,x1,z1}=space.limits;
  const leaves=new Batch(), logs=new Batch();
  const hedge=(x,z)=>{
    const y=field.height(x,z);
    if(y<waterY-.2)return;
    const h=r(1.9,4.1),a=r(0,tau);
    for(let i=0;i<3;i++)leaves.spray(i?0:8,x,y-.31,z,4.5,h,a+i*1.07,0xa7b98a,r(.43,.81),.16,r(-.66,.66));
    fernFan(leaves,x,field.surface(x,z)-.06,z,2.3,1.32,a+.36,.91,.19);
  };
  for(let x=x0;x<=x1;x+=.91){hedge(x,z0-r(.35,1.86));hedge(x,z1+r(.42,1.85))}
  for(let z=z0;z<=z1;z+=.92){hedge(x0-r(.45,1.89),z);hedge(x1+r(.45,1.93),z)}
  // Decaying snags with exposed buttress roots punctuate the otherwise open woodland loop.
  for(const [x,z,angle] of [[71,55,.25],[66,123,1.87],[113,151,1.4],[177,151,1.3],[216,139,.47],[220,118,1.74],[235,95,-.48],[226,43,2.81],[202,22,1.65],[180,23,1.17],[78,43,-.89]]) {
    const y=field.height(x,z),p=point(x,y-.17,z),top=radial(p,angle,.25,r(1.24,2.16));
    logs.twig([p,radial(p,angle,.1,.54),top,radial(top,angle,.11,.04)],[.56,.4,.26,.004],10,0x928570,.23);
    space.block(x-.42,y-.13,z-.42,x+.42,top.y,z+.42);
    for(let j=0;j<11;j++) {
      const a=r(0,tau),q=radial(top,a,.17);
      logs.twig([q,radial(q,a,.08,r(.11,.57))],[.069,.008],4,0xd0a374);
      const foot=radial(p,a,r(.66,1.79),0);
      logs.twig([foot,radial(p,a,.61,.27),radial(p,a,.29,.81)],[.05,.13,.09],5,0x8a7660);
      fernFan(leaves,foot.x,field.surface(foot.x,foot.z)-.04,foot.z,1.1,.78+.18*Math.sin(3*a),a,.95,.12);
    }
    field.shade(x,z,2.2,.94);
  }
  logs.add(group,mat.bark);leaves.add(group,mat.leaves,false);
}

function orchard(group,field,space,mat,r) {
  const basket=new Batch(),bits=new Batch();
  const y=field.height(94.8,117.4)+.26;
  // The basket is lying on its side, wider at the open end.
  const p=(t,a)=>point(94.8+t*.58,y+(.21+.095*t)*Math.cos(a),117.4+(.21+.095*t)*Math.sin(a));
  for(let j=0;j<24;j++) {
    const a=tau*j/24;
    basket.twig([p(0,a),p(1,a)],[.029,.035],5,0xe5b47a);
  }
  for(const t of [0,.065,.35,.84,.95,1]) {
    const ring=[];
    for(let j=0;j<=24;j++)ring.push(p(t,tau*j/24));
    basket.twig(ring,ring.map(()=>.018),5,t===1?0xf4cb81:0x91715f);
  }
  basket.twig([point(94.78,y,117.4),point(94.81,y,117.4),point(94.82,y,117.4)],[.003,.23,.002],18,0xaa8e62);
  basket.add(group,mat.wood);
  for(let i=0;i<41;i++) {
    const x=95.43+r(0,1.53),z=117.4+r(-.87,.89),y=field.height(x,z),s=r(.039,.064);
    bits.twig([point(x,y,z),point(x,y+s,z),point(x,y+1.68*s,z),point(x,y+1.9*s,z)],
      [.007,s,s*.81,.006],7,r()<.5?0xa64519:0xdeb438);
    field.shade(x,z,.2,.87);
  }
  bits.add(group,new T.MeshStandardMaterial({vertexColors:true,roughness:.56}));
  const shards=new Batch();
  for(let j=0;j<26;j++) {
    const x=116.25+r(-.45,.52),z=84.55+r(-.6,.52),p=point(x,field.height(x,z)+.019,z);
    shards.twig([p,radial(p,j,.035,.01),radial(p,j+.54,.093,.015)],[.003,r(.022,.043),.002],3,0xbbc8b9);
  }
  shards.add(group,new T.MeshStandardMaterial({vertexColors:true,roughness:.11,metalness:.28}),false);
  space.rattles.push({x:116.25,y:field.height(116.25,84.55),z:84.55,kind:'glass',radius:.81});
}

// Small local congregations near the reed beds, the orchard and the cattails. Point sizes
// remain bounded when leaning in. Their slow independent pulses must not resemble pickups.
function fireflies(group,field,weather,r) {
  const pos=[];
  for(const [x,z] of [[55,85],[66,90],[55,104],[60,114],[55,63],[89,119],[82,95],[134,132],[205,123],[145,23],[221,38]]) {
    for(let j=0;j<28;j++) {
      const X=x+r(-5,5),Z=z+r(-6,6);
      pos.push(X,Math.max(field.height(X,Z),waterY)+r(.27,1.97),Z);
    }
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:weather,
    vertexShader:`
      uniform float time,night,depthBelow;
      varying float glow;
      void main(){
        float k=position.x+.6*position.z,t=time*(.49+.25*sin(k));
        vec3 point=position+vec3(.72*cos(t+k),.27*sin(t*1.94+k),.51*sin(t-k));
        vec4 p=modelViewMatrix*vec4(point,1.);
        glow=(1.-depthBelow)*(.11+.82*night)*smoothstep(.62,.99,cos(t*2.7+k*3.1))*(1.-smoothstep(9.,33.,-p.z));
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(87./max(.1,-p.z),1.,25.);
      }`,
    fragmentShader:`
      varying float glow;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float d=dot(p,p);
        gl_FragColor=vec4(1.,.89,.44,glow*(exp(-277.*d)+.17*exp(-23.*d)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const swarm=new T.Points(geom,material);swarm.renderOrder=2;group.add(swarm);
}

export function margins(group,field,space,mat) {
  const r=random(172994);
  thickets(group,field,space,mat,r);
  orchard(group,field,space,mat,r);
  fireflies(group,field,mat.weather,r);
}
