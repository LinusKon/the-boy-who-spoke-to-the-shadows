import * as T from 'three';
import {Batch, point, tau} from './land/mesh.js';
import {watchWater} from './land/wader.js';
import {smooth} from './rules.js';

// The bottom of the tower is open. Its braces start above head height so the
// four posts and the piston are the only things a runner can collide with.
function windpump(scene,space,mats){
  const x=134.95,z=65.72,y=space.ground(x,z),hub=14.22;
  const tower=new T.Group();tower.position.set(x,y,z);scene.add(tower);
  const iron=new Batch(),mount=new Batch(),fan=new Batch(),stone=new Batch();
  const spine=0x756756, silver=0xdfded3,red=0xa94224;
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]];
  const corner=(n,h)=>{
    const [sx,sz]=corners[n%4],r=1.48-h*.092;
    return point(sx*r,h,sz*r);
  };
  const bolts=(o,r,batch)=>{
    for(const [i,j] of corners){
      const a=o.clone().add(point(r*i,0,r*j));
      batch.twig([a,a.clone().add(point(0,.052,0))],[.034,.034],6,spine);
    }
  };
  const block=(p,r,h)=>space.block(x+p.x-r,y-.15,z+p.z-r,x+p.x+r,y+h,z+p.z+r);
  for(let i=0;i<4;i++){
    const foot=corner(i,.16);
    block(foot,.21,.26); block(corner(i,1),.124,2.68);
    stone.beam(corner(i,-.18),foot,.432,.432,0xaaa191);
    const flange=point(foot.x,.184,foot.z);
    iron.beam(foot,flange,.38,.38,spine);bolts(flange,.129,iron);
    iron.beam(foot,corner(i,13.73),.113,.122,0x969788);
    for(let j=0;j<5;j++){
      const lo=2.37+j*2.21,hi=lo+2.21;
      iron.beam(corner(i,lo),corner(i+1,lo),.055,.065,spine);
      iron.beam(corner(i,lo),corner(i+1,hi),.038,.044,silver);
      iron.beam(corner(i+1,lo),corner(i,hi),.022,.027,spine);
    }
  }
  // Rotten circular service platform, wheel bearing and tail on a swivel.
  const deck=new Batch();
  for(let i=-4;i<=4;i++){
    const a=i*.215,b=Math.sqrt(1.06-a*a);
    deck.beam(point(a,12.87,-b),point(a,12.87,b),.197,.079,0xa18766);
  }
  deck.add(tower,mats.deck);
  stone.beam(point(0,-.15,0),point(0,.213,0),.78,.78,0xbcaca1);
  iron.beam(point(0,.217,0),point(0,.26,0),.55,.55,spine);bolts(point(0,.26,0),.221,iron);
  const pipe=(batch,color,segments)=>batch.twig(segments.map(([h])=>point(0,h,0)),segments.map(([,r])=>r),16,color);
  pipe(iron,0x6d3625,[[.26,.218],[.48,.137],[.93,.104],[.95,.155],[1.02,.154],[1.04,.117],[1.23,.116],[1.26,.1],[1.29,.048]]);
  iron.twig([point(0,.9,0),point(-.28,.91,0),point(-.34,.87,0),point(-.34,.83,0)],[.06,.044,.045,.047],12,spine);
  pipe(iron,spine,[[12.84,.2],[13.73,.26],[13.86,.14],[hub,.14]]);
  block(point(0,0,0),.325,1.3);
  space.rattles.push({kind:'chain',x,y:y+.9,z,radius:.788});
  stone.add(tower,mats.brick);iron.add(tower,mats.iron);
  const rod=new Batch();pipe(rod,silver,[[1,.031],[1.46,.031],[1.47,.068],[1.55,.068],[1.58,.022],[hub,.022]]);
  const piston=rod.add(tower,mats.iron);
  const pivot=new T.Group();pivot.position.y=hub;tower.add(pivot);
  const steel=mats.iron.clone();steel.side=T.DoubleSide;
  const shaft=(batch,sizes,color)=>batch.twig(sizes.map(([d])=>point(0,0,d)),sizes.map(([,r])=>r),22,color);
  shaft(mount,[[-.64,.012],[-.4,.319],[.23,.256],[.41,.17],[1.24,.091]],spine);
  for(const s of [-1,1])mount.beam(point(0,s*.162,-.29),point(0,s*.33,-3.25),.046,.046,spine);
  for(const [a,b,h,r,c] of [[-2.31,-3.61,.36,.624,silver],[-3.61,-3.82,.624,.65,red]]){
    const k=mount.pos.length/3;
    for(const [d,v] of [[a,h],[a,-h],[b,-r],[b,r]])mount.vertex(point(0,v,d),point(1,0,0),d,v,c);
    mount.quad(k,k+1,k+2,k+3);
  }
  mount.add(pivot,steel);
  // Thin dished steel sails catch moving slivers of light instead of one flat
  // circular highlight. Twin hoop stays and six spokes carry the pitched tips.
  const spoke=(a,r,h=0)=>point(r*Math.cos(a),r*Math.sin(a),h);
  shaft(fan,[[-.16,.07],[-.088,.191],[.104,.191],[.197,.139],[.24,.008]],red);
  for(let i=0;i<18;i++){
    const a=i*tau/18;
    if(i%3===0)fan.beam(spoke(a,.15,.05),spoke(a,2.58,-.11),.038,.035,spine);
    for(const r of [1,2.34])for(let k=0;k<3;k++){
      fan.beam(spoke(a+k*tau/54,r,-.065),spoke(a+(k+1)*tau/54,r,-.065),.021,.024,spine);
    }
    const first=fan.pos.length/3;
    for(let j=0;j<=6;j++){
      const u=j/6,g=a-.12+.265*u;
      const slope=.68-.86*u;
      const n=point(Math.sin(g)*slope,-Math.cos(g)*slope,1).normalize();
      for(const [r,tint] of [[.90,silver],[2.38,silver],[2.39,red],[2.58,red]]){
        const t=r*.265*(.68*u-.43*u*u-.12);
        fan.vertex(spoke(g,r,t),n,r/1.51,u*.58+i*.31,tint,.88+.12*Math.cos(i*7));
      }
      if(j)for(let q=0;q<3;q++){
        const k=first+4*j+q;fan.quad(k-4,k-3,k+1,k);
      }
    }
  }
  const wheel=fan.add(pivot,steel);wheel.position.z=1.21;
  const seam=point(x,y+2.5,z);
  let stroke=0;
  return (time,game)=>{
    const angle=.72*time+.92*Math.sin(.286*time)+.19*Math.sin(.873*time);
    const cycle=Math.floor(angle/tau);
    pivot.rotation.y=-.52+.17*Math.sin(time*.163);
    wheel.rotation.z=angle;
    piston.position.y=Math.sin(angle)*.13;
    if(cycle>stroke&&game.eye.distanceToSquared(seam)<30*30)game.emit('pump',seam);
    stroke=cycle;
  };
}

function birdRig(scene,flock,count,shoulder,wrist){
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true});
  const birds=new T.InstancedMesh(flock.geometry(),mat,count);
  const beat=new T.InstancedBufferAttribute(new Float32Array(count*2),2);
  birds.geometry.setAttribute('wings',beat);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.joints={value:new T.Vector2(shoulder,wrist)};
    shader.vertexShader='uniform vec2 joints;attribute vec2 wings;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      float span=abs(position.x);
      float elbow=clamp(span-joints.x,0.,joints.y-joints.x), wrist=max(span-joints.y,0.);
      transformed.y+=dot(wings,vec2(elbow,wrist));
      transformed.x-=dot(wings*wings,vec2(elbow,wrist))*.5*sign(position.x);`);
  };
  scene.add(birds);birds.frustumCulled=false;
  return {mat,birds,beat};
}

// A startled flock cuts across the beam, then separates above the field.
function fishCrows(scene){
  const flock=new Batch();
  const body=[[-.14,.023,.008],[-.045,0,.074],[.079,.009,.068],[.118,.034,.043],[.155,.03,.03],[.209,.022,.002]];
  flock.twig(body.map(([z,y])=>point(0,y,z)),body.map(q=>q[2]),11,0x28272e);
  for(const side of [-1,1]){
    const quad=(vertices,color)=>{
      const i=flock.pos.length/3;
      for(const [x,y,z] of vertices)flock.vertex(point(side*x,y,z),point(0,1,0),0,0,color);
      if(side>0)flock.quad(i,i+1,i+2,i+3);else flock.quad(i+3,i+2,i+1,i);
    };
    quad([[0,.01,-.08],[.025,.01,-.08],[.068,.043,-.213],[0,.045,-.249]],0x201e1c);
    quad([[.031,.022,.063],[.202,.047,.103],[.203,.029,-.136],[.04,.015,-.097]],0x332f36);
    quad([[.202,.047,.103],[.321,.043,.077],[.31,.03,-.127],[.203,.029,-.136]],0x26232a);
    for(let j=0;j<7;j++){
      const z=.06-j*.026, tip=.462+.035*Math.sin(j*.65)-.015*j;
      quad([[.303,.031,z+.019],[tip,.006,z-.052],[tip-.012,.006,z-.067],[.302,.032,z-.028]],0x1a1821);
    }
  }
  const {mat,birds,beat}=birdRig(scene,flock,6,.07,.203);
  const pose=new T.Object3D();pose.rotation.order='YXZ';
  return game=>{
    const {kind,point:origin,flight,time}=game.mishear;
    const age=game.time-time;
    birds.visible=kind==='birds'&&age<3.9;
    if(!birds.visible)return;
    mat.opacity=1-smooth(3.,3.9,age);
    birds.count=0;
    for(let i=0;i<beat.count;i++){
      const t=age-i*.057;if(t<0)break;
      const offset=Math.cos(i*2.16)*.64,heading=Math.atan2(flight.x,flight.z)+offset*.58;
      const travel=t*(4.25+i*.61);
      pose.position.copy(origin);
      pose.position.x+=Math.sin(heading)*travel+flight.z*offset;
      pose.position.z+=Math.cos(heading)*travel-flight.x*offset;
      pose.position.y+=t*(2.35+i*.31)+1.22*(1.-Math.exp(-t*5.1));
      pose.rotation.set(-.365-.54*Math.exp(-t*3),heading,offset*.72*Math.cos(t*2.3));
      pose.updateMatrix();birds.setMatrixAt(i,pose.matrix);
      const angle=t*(26.4+.6*i)+i*2.13;
      beat.setXY(i,.89*Math.sin(angle)+.14,.92*Math.sin(angle-.72)-.12);
      birds.count++;
    }
    birds.instanceMatrix.needsUpdate=beat.needsUpdate=true;
  };
}

// Great egrets: retracted neck, feet trailing well beyond the tail. A single
// instanced mesh, with an independently flapping elbow and wrist on each bird.
function egrets(scene){
  const flock=new Batch(),bone=0xfff7d9;
  const axial=(shape,color)=>flock.twig(shape.map(([z,y])=>point(0,y,z)),shape.map(p=>p[2]),9,color);
  axial([[-.365,.01,.013],[-.17,0,.087],[.089,-.003,.11],[.19,-.014,.071],[.222,.058,.046],[.315,.075,.045],[.36,.066,.025]],bone);
  axial([[.36,.066,.024],[.482,.05,.001]],0xd49722);
  for(const side of [-1,1]){
    flock.twig([point(.029*side,0,-.13),point(.029*side,-.088,-.601),point(.023*side,-.089,-.691)],[.021,.01,.008],5,0x312913);
    const sections=[[.06,.159,-.203],[.35,.185,-.223],[.54,.139,-.199],[.711,.069,-.186],[.852,-.076,-.17]];
    for(let i=0;i<sections.length;i++){
      const [span,front,back]=sections[i],k=flock.pos.length/3;
      for(const cord of [front,back])flock.vertex(point(side*span,.032,cord),point(0,1,0),0,0,bone);
      if(i){if(side>0)flock.quad(k-2,k,k+1,k-1);else flock.quad(k-1,k+1,k,k-2);}
    }
  }
  const {mat,birds,beat}=birdRig(scene,flock,5,.075,.415);
  const path=new T.CatmullRomCurve3([[34,4,91],[37,5.5,68],[35,7,48],[16,16,39],[-38,25,42],[-76,22,84],[-42,25,118],[9,27,116],[26,7,103]].map(q=>point(...q)),true);
  const length=path.getLength(),pose=new T.Object3D(),q=point();
  pose.rotation.order='YXZ';
  return ({time,night,eye})=>{
    birds.visible=night<.7&&eye.x<118;
    if(!birds.visible)return;
    mat.opacity=1-smooth(.2,.7,night);
    for(let i=0;i<birds.count;i++){
      const t=(1+(time*7.95-i*3.62-.67*Math.sin(i*12))/length)%1;
      path.getPointAt(t,pose.position);
      path.getPointAt((t+.003)%1,q).sub(pose.position).normalize();
      pose.rotation.set(-Math.asin(q.y),Math.atan2(q.x,q.z),-.082);
      pose.position.y+=i*.42+.18*Math.sin(i*.74+time*2);
      pose.translateX(2.3*Math.sin(i*7.98));pose.updateMatrix();birds.setMatrixAt(i,pose.matrix);
      const amp=.77*smooth(-.51,.04,Math.sin(time*1.79+i*.51)),a=time*(11+i*.17)+3.6*i;
      beat.setXY(i,amp*Math.sin(a)+.062,amp*Math.sin(a-.46)-.11);
    }
    beat.needsUpdate=birds.instanceMatrix.needsUpdate=true;
  };
}

export function skyline(scene,space,mats){
  const wheel=windpump(scene,space,mats),marsh=egrets(scene),crows=fishCrows(scene),wader=watchWater(scene);
  return (view,game)=>{wheel(view.time,game);marsh(view);crows(game);wader(view);};
}
