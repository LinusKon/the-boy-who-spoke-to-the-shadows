import * as T from 'three';
import {damp,mix,smooth} from './rules.js';
import {heirloom,muzzle} from './armory/heirloom.js';
import {hands} from './armory/hands.js';
import {discharge} from './armory/discharge.js';

function animate(gun,grip,t,kick){
  const unlatch=smooth(0,.23,t)*smooth(.61,.34,t);
  const open=smooth(.17,.61,t)*smooth(2.38,2.02,t);
  gun.lever.rotation.y=.48*unlatch;
  grip.thumb.rotation.set(.48*unlatch,-.64*unlatch,0);
  grip.thumb.position.z=136-12*unlatch;
  grip.index.rotation.y=kick*.22;
  gun.barrel.rotation.x=-.79*open-.052*smooth(.47,.61,t)*smooth(.79,.61,t);

  const {shell}=gun;
  const hold=grip.left,carry=grip.pinch;
  const loose=smooth(.39,.86,t)*smooth(2.31,1.91,t);
  hold.visible=loose<1;
  hold.position.set(-174*loose,-306*loose,-218+67*loose);
  hold.rotation.set(-.08-.17*loose,-.11+.53*loose,.085+.61*loose);
  const reach=smooth(.93,1.36,t),seat=smooth(1.35,1.72,t),depart=smooth(1.72,2.04,t);
  shell.visible=t>=.93&&t<2.38;
  carry.visible=t>=.93&&t<2.04;
  if(shell.visible){
    const away=1-reach,tilt=smooth(1.47,1.3,t);
    shell.position.set(-105*away-13*tilt,-247*away+6*tilt,81*(1-seat)-142*away);
    shell.rotation.set(-.52*away-.08*tilt,-.31*away-.18*tilt,.39*away);
    carry.position.copy(shell.position);
    carry.position.x-=120*depart;carry.position.y-=275*depart;carry.position.z-=131*depart;
    carry.rotation.set(.21+.26*away,-.94-.12*seat,-.56+.3*away+.29*depart,'YXZ');
  }
}

// Follow the opening barrel only until the release. After that even an
// abrupt head turn leaves the hull on its original world-space arc.
function ejection(scene,{spent,body,barrel},tip){
  const at=new T.Vector3(),orient=new T.Quaternion();
  spent.visible=false;spent.scale.setScalar(.001);scene.add(spent);
  let released=false;
  return (state,t)=>{
    spent.visible=state.spent&&t>=.22&&t<1.15;
    if(!spent.visible){released=false;return;}
    if(!released){
      orient.multiplyQuaternions(body.quaternion,barrel.quaternion);
      at.set(0,0,.014*smooth(.35,.62,t)-muzzle*.001).applyQuaternion(orient).add(tip);
      released=t>=.62;
    }
    const u=Math.max(0,t-.62);
    spent.position.set(-.53*u,.74*u,.94*u).applyQuaternion(orient).add(at);
    spent.position.y-=4.9*u*u;
    spent.rotation.set(7*u,-11*u,5*u);spent.quaternion.premultiply(orient);
  };
}

// Opaque walls, thin floors and solid glass are all real scene occluders.
// Anticipate contact along the intended stance, then check the actual pose
// again (including a low barrel, a tracked hand, or the middle of a reload).
function clearance(space){
  const ray=new T.Ray(),box=new T.Box3(),hit=new T.Vector3(),near=[],low=new T.Vector3();
  return (eye,tip)=>{
    const distance=eye.distanceTo(tip),ground=space.ground(tip.x,tip.z)+.06;
    let room=space.ray(eye,tip)*distance;
    if(tip.y<ground&&tip.y<eye.y)room=Math.min(room,distance*(eye.y-ground)/(eye.y-tip.y));
    ray.origin.copy(eye);ray.direction.subVectors(tip,eye).normalize();
    low.copy(eye);low.y-=distance+.16;
    space.solids(low,Math.max(.72,distance+.06),distance*2+.22,near);
    for(const b of near){
      box.min.set(b.x0,b.y0,b.z0);box.max.set(b.x1,b.y1,b.z1);box.expandByScalar(.033);
      if(ray.intersectBox(box,hit))room=Math.min(room,eye.distanceTo(hit));
    }
    return Math.max(0,room);
  };
}

export function makeGun(scene,space,mats){
  const gun=heirloom(mats),grip=hands(mats,gun);
  const body=gun.body,barrelTip=new T.Vector3(),forward=new T.Vector3(0,0,-1);
  const pose=new T.Vector3(),probe=new T.Vector3();
  const angles=new T.Euler(0,0,0,'YXZ'),aim=new T.Quaternion(),room=clearance(space);
  const shot=discharge(scene),eject=ejection(scene,gun,barrelTip);
  body.scale.setScalar(.001);body.visible=false;scene.add(body);
  function locate(){
    forward.set(0,0,-1).applyQuaternion(gun.barrel.quaternion).applyQuaternion(body.quaternion);
    barrelTip.set(0,0,muzzle).add(gun.tube.position).applyQuaternion(gun.barrel.quaternion)
      .add(gun.barrel.position).multiplyScalar(.001).applyQuaternion(body.quaternion).add(body.position);
  }
  let tucked=0,walk=0,run=0,last=0;
  function update(g,view,headQuaternion,xr){
    const s=g.gun,time=g.time,dt=Math.max(0,Math.min(.11,time-last));last=time;
    const visible=s.out&&!g.hidden&&!g.travel&&!g.building&&!g.reading&&g.phase!=='caught'&&g.phase!=='lost';
    if(visible){
      const {eye}=view,tracked=view.xr;
      const t=s.loading?time-s.reloadAt:-1,age=time-s.fireAt;
      const kick=age>=0&&age<.55?smooth(0,.057,age)*smooth(.34,.057,age)-.105*smooth(.14,.3,age)*smooth(.55,.3,age):0;
      const inspect=smooth(.01,.57,t)*smooth(2.7,2.15,t),ads=tracked?0:s.ads*(1-inspect);
      let base=tracked?xr.hand:headQuaternion;
      if(ads>0){
        probe.set(0,0,-1).applyQuaternion(base);
        base=aim.setFromUnitVectors(probe,g.look).multiply(base).slerp(base,1-ads);
      }
      // Support releases, the stock settles, the rim seats and the hinge snaps shut.
      const weight=smooth(.51,.79,t)*smooth(1.32,.89,t);
      const press=smooth(1.45,1.72,t)*smooth(1.95,1.72,t);
      const snap=smooth(2.22,2.38,t)*smooth(2.54,2.38,t);
      const move=g.run&&g.speed>.85?1:0;
      walk=damp(walk,Math.min(g.speed/6,1),12,dt);run=damp(run,move,9,dt);
      const stride=Math.sin(g.bob)*walk,jog=Math.cos(2*g.bob)*walk;
      const breathe=Math.sin(time*2.45)*(.0024+.005*g.exertion);
      const x=(.146+.018*stride)*(1-ads),y=mix(-.116+.016*jog+breathe,-.027,ads),z=mix(-.367,-.334,ads);
      probe.set(tracked?0:x*.79,tracked?0:y*.8,-1.45).applyQuaternion(base).add(eye);
      if(tracked)probe.add(xr.handOffset);
      const wall=smooth(1.39,.34,room(eye,probe));
      tucked=body.visible?Math.max(wall,damp(tucked,wall,12,dt)):wall;
      const sprint=(tracked?0:run)*(1-inspect)*(1-ads);
      const pitch=Math.atan2(-y,6+z)+ads*.009;
      const yaw=Math.atan2(x,6+z);
      if(tracked)pose.set(0,0,-.115);
      else pose.set(mix(x,-.048,inspect)+.03*sprint,mix(y,-.096,inspect)-.075*sprint,mix(z,-.352,inspect));
      const reach=tracked?.52:1;
      if(!tracked)pose.x=mix(pose.x,.153,tucked);
      pose.y-=(.136*tucked+.009*weight+.006*press)*reach;
      pose.z+=(.263*tucked-.008*press)*reach+kick*.042;
      body.position.copy(pose).applyQuaternion(base).add(eye);
      if(tracked)body.position.add(xr.handOffset);
      const lift=(tracked?0:pitch)+.174*kick+.14*inspect-.28*sprint-.044*weight+.062*snap;
      const turn=(tracked?0:yaw)+.026*kick+(.75*inspect+.035*press)*reach+.4*sprint;
      const cant=(tracked?0:(-.12+.025*stride)*(1-ads))-.36*inspect+.036*kick-.31*sprint+.048*weight-.034*press;
      angles.set(mix(lift,-1.32,tucked),turn,cant-.28*tucked);
      body.quaternion.setFromEuler(angles).premultiply(base);
      gun.lens.material.emissiveIntensity=g.lamp?4:0;
      animate(gun,grip,t,kick);locate();
      const gap=room(eye,barrelTip),distance=eye.distanceTo(barrelTip);
      if(gap<distance){
        probe.subVectors(eye,barrelTip).multiplyScalar((distance-gap+.04)/distance);
        body.position.add(probe);barrelTip.add(probe);
      }
      eject(s,t);
    }else eject(s,-1);
    body.visible=visible;
    shot(g,barrelTip,forward);
  }
  return {update,model:gun.model,barrelTip,forward};
}
