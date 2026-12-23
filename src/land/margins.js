import * as T from 'three';
import {Batch, point, radial, random, tau} from './mesh.js';
import {waterY} from './terrain.js';
import {windfalls} from './sprig.js';
import {bole} from './bole.js';
import {tiles} from './bark.js';

function thickets(group,field,space,mat,r) {
  const {x0,z0,x1,z1}=space.limits;
  const logs=new Batch();
  const {flora}=mat,edge=random(4417);
  // The property ends in a wall of growth: myrtle and saplings in front of
  // palmetto, with the odd dark gap that leads nowhere.
  const hedge=(x,z)=>{
    const y=field.height(x,z);
    if(y<waterY-.2)return;
    const h=r(1.9,4.1),a=r(0,tau),at=(dx,dz)=>point(x+dx,field.surface(x+dx,z+dz)-.05,z+dz);
    if(h>3.3)flora.add(`sapling${h>3.7?1:0}`,at(edge(-.6,.6),edge(-.6,.6)),a,h*.27,edge(-.12,.12));
    flora.add(`shrub${Math.floor(edge(0,2.99))}`,at(edge(-.3,.3),edge(-.3,.3)),a,edge(1.1,1.75));
    if(edge()<.42)flora.add(`palmetto${Math.floor(edge(0,2.99))}`,at(edge(-.9,.9),edge(-.9,.9)),a+2,edge(.9,1.3));
  };
  for(let x=x0;x<=x1;x+=.91){hedge(x,z0-r(.35,1.86));hedge(x,z1+r(.42,1.85))}
  for(let z=z0;z<=z1;z+=.92){hedge(x0-r(.45,1.89),z);hedge(x1+r(.45,1.93),z)}
  // Decaying snags with exposed buttress roots punctuate the otherwise open woodland loop.
  for(const [x,z,angle] of [[71,55,.25],[66,123,1.87],[113,151,1.4],[177,151,1.3],[216,139,.47],[220,118,1.74],[235,95,-.48],[226,43,2.81],[202,22,1.65],[180,23,1.17],[78,43,-.89]]) {
    const y=field.height(x,z),p=point(x,y-.17,z),top=radial(p,angle,.25,r(1.24,2.16));
    // Snapped off at hip height: a ragged, hollowing crown over broad toes.
    const roots=Array.from({length:7},(_,j)=>[(j+edge(-.25,.25))*tau/7,edge(.72,1.2),edge(.5,.9),edge(-.2,.2),1.7]);
    const rise=top.y-p.y,spine=[point(p.x,p.y-.2,p.z),radial(p,angle,.03,.2),radial(p,angle,.12,rise*.6),radial(p,angle,.22,rise*.92),radial(p,angle,.25,rise)];
    const girth=bole(logs,p,spine,[.6,.5,.4,.37,.3],roots,{tile:tiles.water,steps:4,rise:.2,gnarl:.11,seed:Math.round(x*7+z),tint:0xc4b8a6});
    const box=space.block(x-.42,y-.13,z-.42,x+.42,top.y,z+.42);
    box.round=girth(Math.min(1.5,rise*.9));
    for(let j=0;j<11;j++) {
      const a=r(0,tau),q=radial(top,a,.27,-.06);
      logs.twig([q,radial(q,a,.02,r(.11,.57))],[.082,.006],4,0xa3907a,0,tiles.water[0]);
      const foot=radial(p,a,r(.66,1.79),0);
      if(j%2)flora.add(`fern${j%4===1?0:1}`,point(foot.x,field.surface(foot.x,foot.z)-.03,foot.z),a,edge(.6,.95),edge(-.15,.15));
    }
    field.shade(x,z,2.2,.94);
  }
  logs.add(group,mat.bark);
}

function orchard(group,field,mat,r) {
  const basket=new Batch(),sites=[];
  const low=field.surface(94.8,117.4)+.218,high=field.surface(95.38,117.4)+.291;
  // A tipped picker’s basket. The stakes bow outward; the rolled hoops
  // and the thin cross-weave pass alternately inside and outside them.
  const centre=t=>point(94.8+t*.58,low+t*(high-low),117.4);
  const p=(t,a,d=0)=>{
    const w=.21+.079*t+.035*Math.sin(2.93*t)+d,Y=w*Math.cos(a);
    return centre(t).add(point(-Y*(high-low)/.58,Y,w*Math.sin(a)));
  };
  for(let j=0;j<28;j++) {
    const a=tau*j/28;
    basket.twig([p(0,a),p(.32,a),p(.63,a),p(1,a)],[.008,.009,.01,.011],5,0xe7bc7c);
  }
  for(let i=0;i<35;i++) {
    const t=i/34,bound=i<2||i>31,radius=bound?.013:.009,ring=[];
    for(let j=0;j<=56;j++){
      const a=tau*j/56;
      ring.push(p(t,a,bound?.006:Math.cos(14*a+i*Math.PI)*.015));
    }
    basket.twig(ring,ring.map(()=>radius),4,bound?0xb78b51:i%5===2?0xde9653:0xf9c782);
  }
  for(const a of [1.12,1.12+Math.PI]){
    const path=Array.from({length:13},(_,i)=>p(.887+.317*Math.sin(Math.PI*i/12),a+.34*Math.cos(Math.PI*i/12),.015));
    basket.twig(path,path.map(()=>.012),6,0xf4c794);
  }
  basket.twig([centre(-.003),centre(.012),centre(.031)],[.002,.212,.002],24,0xb28c56);
  basket.add(group,mat.wood);
  field.shade(95.12,117.4,1.34,.82);
  field.flattened.push({body:{x0:94.83,x1:95.62,z0:117.21,z1:117.57}});
  for(let i=0;i<41;i++) {
    const x=95.47+r(0,1.47),z=117.4+r(-.69,.81),s=r(.039,.064),at=point(x,field.surface(x,z)+s*.83,z);
    if(sites.some(([p,u])=>p.distanceToSquared(at)<(.052*u+s)**2))continue;
    sites.push([at,s/.053]);field.shade(x,z,.21,.93);
  }
  for(let i=0;i<3;i++)for(let j=-1;j<=1;j++)sites.push([p(.24+i*.26+.056*j,Math.PI+j*.53,-.074),.94]);
  windfalls(group,sites,mat);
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
  orchard(group,field,mat,r);
  fireflies(group,field,mat.weather,r);
}
