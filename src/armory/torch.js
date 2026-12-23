import * as T from 'three';
import {shapes} from './shapes.js';
import {nearby} from './finishes.js';
import {changingHand,torchHand} from './hands.js';

const {PI,sin,cos}=Math,turn=PI*2;
const enamel=0x525853,black=0x202323,nickel=0xe5e2d5,brass=0xd6a755;

// Cross sections in radius, Z (mm), wound around the beam axis. The return
// is as important as the outside: the player looks down the open bore.
function lathe(put,profile,color){
  put(new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),64),'steel',color,0,0,0,PI/2);
}
function helix(wire,z,r,laps,rise,gauge,color,endRadius=r){
  const points=[],n=Math.ceil(24*laps);
  for(let i=0;i<=n;i++){
    const t=i/n,a=t*turn*laps,w=r+(endRadius-r)*t;
    points.push([w*cos(a),w*sin(a),z+rise*t]);
  }
  wire(points,gauge,color);
}
// Four starts, 28 mm lead. The ridges inside the cap sit half a pitch
// between the ones on the body, even as the cap travels along the thread.
function thread(wire,z,r){
  for(let i=0;i<4;i++){
    const points=[];
    for(let j=0;j<=16;j++){
      const a=i*PI/2+.14*j;
      points.push([r*cos(a),r*sin(a),z+28*.14*j/turn]);
    }
    wire(points,1.15,brass);
  }
}
function body({put,box,ring,disk,wire}){
  lathe(put,[[42,-185],[46,-185],[47,-184],[47,-144],[46,-141],[32,-81],[30,-77],
    [29,-71],[28.4,85],[28,87],[23,87],[23,98],[22,99],[18.2,99],[18.2,34],[0,34]],enamel);
  lathe(put,[[22,98],[23,98],[23,99],[22,100],[18.6,100],[17.9,99.3],[17.9,92]],nickel);
  lathe(put,[[17.9,92],[17.9,38],[17.8,36],[0,36]],black);
  disk(0,0,-184,42,3,0xd7dbd2);
  for(let i=0;i<6;i++)ring(0,0,-144-i*7.55,46.2,1.8,i===0||i===5?nickel:enamel);
  for(const z of [-80,-74,83])ring(0,0,z,z===83?28.4:30,1.8,nickel);
  lathe(put,[[46,-140],[46.4,-139],[45.5,-135],[44,-134]],brass);
  lathe(put,[[28.4,72],[29.2,73],[29.2,78],[28.4,79]],0xabae9f);
  for(let i=0;i<6;i++){
    const a=turn*i/6;
    box(sin(a)*29.1,cos(a)*29.1,75.5,5,1,1.7,.45,black,0,0,-a);
  }
  for(let i=0;i<32;i++){
    const a=turn*i/32;
    box(sin(a)*28.25,cos(a)*28.25,5,3.3,2.2,130,1,0x444a46,0,0,-a);
  }
  thread(wire,87.8,23.15);
  box(0,28.9,-50,27,8,42,3,0x867c63);
  box(0,32.6,-48,18,4,29,1.8,black);
  for(const z of [-67,-33])put(new T.CylinderGeometry(1.65,1.8,1,12),'steel',nickel,0,33,z);
}
function slider({box}){
  box(0,34.8,-48,16,5,25,1.7,0x544834,-.083);
  for(let k=0;k<6;k++)box(0,36.6+k*.32,-58+k*3.9,14,1.2,1.6,.5,nickel);
}
function tail({put,box,ring,disk,wire}){
  thread(wire,-11.7,24.5);
  lathe(put,[[24.6,-15.5],[28.8,-15.5],[30,-14],[30,10],[29,12.5],[26,14.5],
    [23,14.5],[22,13],[0,13],[0,9],[23,9],[24.6,7],[24.6,-15.5]],enamel);
  for(const z of [-13,9.5])ring(0,0,z,29.25,1.45,nickel);
  for(let i=0;i<36;i++){
    const a=turn*i/36;
    box(30*sin(a),30*cos(a),-1.5,3.4,2.1,18,1,i%9?enamel:brass,0,0,-a);
  }
  ring(0,0,13.2,18,.8,0x756e5e);disk(0,0,9,13,1.6,brass);
  // Eccentric folding bail gives the eye a witness for the rotation.
  for(const x of [-8,8])box(x,0,13.6,4,6,1.8,.8,nickel);
  box(0,0,14,16,2,1,.45,brass);ring(0,5.7,13.5,6.6,.88,brass);
}

function battery(source,spent){
  const part=source.clone();
  function close(original){
    const m=original.clone();
    m.defines={...original.defines};
    if(spent)m.color.multiplyScalar(.54);
    // Keep the scan's array samplers and packed tangents. Three's clone
    // doesn't copy material callbacks or their program-cache keys.
    const compile=original.onBeforeCompile,key=original.customProgramCacheKey();
    m.customProgramCacheKey=()=>key+'-held';
    m.onBeforeCompile=(shader,renderer)=>{
      compile.call(m,shader,renderer);
      if(compile!==nearby)nearby(shader);
    };
    return m;
  }
  part.traverse(child=>{
    if(!child.isMesh)return;
    child.castShadow=false;
    child.material=Array.isArray(child.material)?child.material.map(close):close(child.material);
  });
  const upright=new T.Group().add(part);
  upright.rotation.set(-PI/2,0,spent?0:.69,'ZXY');
  return new T.Group().add(upright);
}

export function makeTorch(finishes,cell){
  // housing's polish uses metres; keep the same real grain on the mm jig.
  const steel=finishes.housing.clone();steel.defines={...finishes.housing.defines,BENCH:'1.'};
  steel.onBeforeCompile=finishes.housing.onBeforeCompile;
  const build=draw=>shapes({steel},draw);
  const torch=new T.Group(),jig=build(body),cap=build(tail),rocker=build(slider);
  jig.scale.setScalar(.001);cap.position.z=103;
  // Share the housing meshes, without either hand or any of the moving
  // innards. The wider lens rim lifts the front 17 mm above the tail.
  rocker.position.z=4;jig.add(rocker,cap);
  const resting=jig.clone();
  resting.rotation.x=.065;
  resting.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  const spring=build(({wire})=>helix(wire,0,11,4,-34,.91,nickel,6.2));
  spring.position.z=8;spring.scale.z=14/34;cap.add(spring);
  const old=battery(cell,true),fresh=battery(cell,false);
  // The model's own metre pivot remains on the flat negative contact.
  for(const piece of [old,fresh])piece.scale.setScalar(1000);
  const {grip,bend}=changingHand(finishes),right=torchHand(finishes);
  const lift=right.children[1].morphTargetInfluences;
  grip.visible=old.visible=fresh.visible=spring.visible=false;
  jig.add(grip,old,fresh);torch.add(jig,right);

  const target=new T.Vector3(),hip=new T.Vector3(),turnTo=new T.Quaternion(),angles=new T.Euler(0,0,0,'YXZ');
  let t,changing=false;
  const s=(a,b)=>T.MathUtils.smoothstep(t,a,b);
  function update(g,view,headQuaternion,xr){
    t=g.cellTime;
    if(!(t>=0&&t<4.8)){
      if(changing){
        changing=false;
        grip.visible=old.visible=fresh.visible=spring.visible=false;
        cap.position.set(0,0,103);cap.rotation.set(0,0,0);spring.scale.z=14/34;
      }
      rocker.position.z=g.lamp?0:4;
      lift[0]=g.lamp?0:.32;
      return;
    }
    changing=true;
    const a=s(.48,.73),b=s(.87,1.08),c=s(3.75,3.96),d=s(4.09,4.30);
    const turns=a+b-c-d,angle=turns*1.4;
    const jerk=s(1.34,1.58)-s(1.59,1.79),strike=s(2.4,2.48)-s(2.48,2.56);
    const twist=a-s(.73,.87)+b-s(1.1,1.35)-c+s(3.96,4.09)-d+s(4.31,4.58);
    const click=s(4.43,4.53),snap=click-s(4.53,4.61);
    rocker.position.z=4*(1-click);
    lift[0]=.32+.59*s(.18,.52)-.59*s(4.23,4.43)-.32*click-.14*snap;
    if(!view.xr){
      // Blend from and back to the *current* walking pose, not a saved
      // world transform. A turn, step or pause never gives up camera control.
      const show=s(0,.43)*(1-s(4.31,4.8));
      const swing=sin(g.bob)*Math.min(1,g.speed/7.2);
      const pitch=.095+.405*(s(1.19,1.54)-s(1.8,2.17))+.19*jerk-.18*(s(1.85,2.32)-s(3.24,3.76))+.14*snap;
      target.set(.058+.009*swing+.005*sin(9*t)+.009*strike-.017*jerk,
        -.044+.005*sin(7*t)+.009*swing+.059*(s(1.19,1.57)-s(1.8,2.2))+.011*jerk,-.376+.012*cos(5*t));
      target.applyQuaternion(headQuaternion).add(view.eye);
      angles.set(pitch,-1.16+.083*cos(4*t),-.13-.38*twist+.044*sin(13*t));
      turnTo.setFromEuler(angles).premultiply(headQuaternion);
      torch.position.lerp(target,show);torch.quaternion.slerp(turnTo,show);
    }

    // Both trips return to the same coat pocket, even with a tracked
    // controller. The spring follows the negative contact until it unloads.
    turnTo.copy(torch.quaternion).invert();
    hip.set(-.26,-.58,-.22).applyQuaternion(headQuaternion).add(view.eye)
      .sub(torch.position).applyQuaternion(turnTo).multiplyScalar(1000);
    const off=s(1.08,1.33)-s(3.48,3.69),pocket=s(1.22,1.67)-s(3.34,3.59);
    const pull=angle*28/turn+69*off;
    cap.position.set(0,0,103+pull).lerp(hip,pocket);
    cap.rotation.set(.38*pocket,-.83*(s(1.14,1.31)-s(3.49,3.64)),angle);
    spring.visible=t>=1.08&&t<3.69;
    spring.scale.z=Math.min(1,(14+pull)/34);

    // Let gravity take over once the last millimetre clears. Rotating the
    // controller mustn't turn the downward acceleration into a sideways one.
    old.visible=t>=1.08&&t<2.28;
    const fall=Math.max(0,t-1.79),slide=T.MathUtils.clamp((t-1.4)/.39,0,1);
    old.position.set(0,-4905*fall*fall,0).applyQuaternion(turnTo);
    old.position.z+=97+64.5*slide*slide+fall*331;
    old.rotation.set(-fall*8,fall*3,.42+fall*9);

    // Still at a slant on first contact. Let the positive button skid on
    // the lip, back off, find the bore, then follow the thumb straight in.
    fresh.visible=t>=1.84&&t<3.69;
    const draw=1-s(1.89,2.34),miss=1-s(2.49,2.69),recoil=s(2.48,2.56)-s(2.56,2.69);
    const feed=s(2.69,3.08),seat=s(3.05,3.08)-s(3.08,3.15);
    const approach=1-s(2.26,2.48);
    fresh.position.set(13*miss,-32*miss-8*recoil,
      161.5+43*approach-1.3*miss+23*recoil-64.5*feed-1.4*seat).lerp(hip,draw);
    fresh.rotation.set(.19*miss+.52*draw,.065*miss-.49*draw,0);

    const insert=t>=1.84&&t<3.34;
    const push=s(2.87,3.055),release=s(3.14,3.34);
    grip.visible=t>=.07&&t<4.67;
    if(insert){
      grip.position.copy(fresh.position);
      grip.position.z+=58*s(3.08,3.21);
      grip.position.lerp(hip,release);
      grip.rotation.copy(fresh.rotation);
    }else{
      // Part the fingers and approach along the axis, not through the
      // barrel. Unwind the wrist *alone* on the two re-grips.
      const reach=1-s(.09,.36)+s(4.38,4.65);
      grip.position.copy(cap.position);
      grip.position.z+=56*(1-s(.3,.43)+s(4.3,4.44));
      grip.position.lerp(hip,reach);
      grip.rotation.set(cap.rotation.x,cap.rotation.y,angle+.08-1.4*s(.73,.87)+1.4*s(3.96,4.09));
    }
    bend[0]=insert?1-push:0;bend[1]=insert?push:0;
    bend[2]=1-s(.38,.43)+s(.73,.79)-s(.79,.87)+s(3.96,4.02)-s(4.02,4.09)+s(4.3,4.36);
  }
  return {torch,resting,update};
}
