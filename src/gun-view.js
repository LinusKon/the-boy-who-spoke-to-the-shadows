import * as T from 'three';
import {damp,mix,smooth} from './rules.js';
import {fieldKit,heirloom} from './armory/heirloom.js';
import {fisher} from './armory/fisher.js';
import {animate,ejection} from './armory/action.js';
import {hands} from './armory/hands.js';
import {discharge} from './armory/discharge.js';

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
      box.min.set(b.x0,b.y0,b.z0);box.max.set(b.x1,b.y1,b.z1);box.expandByScalar(.043);
      if(ray.intersectBox(box,hit))room=Math.min(room,eye.distanceTo(hit));
    }
    return Math.max(0,room);
  };
}

export function makeGun(scene,space,mats){
  const single=heirloom(mats),double=heirloom(mats,fisher),grip=hands(mats);
  const {light,lens,shells,hulls}=fieldKit(mats);
  const barrelTip=new T.Vector3(),forward=new T.Vector3(0,0,-1),flashTip=new T.Vector3();
  const pose=new T.Vector3(),probe=new T.Vector3();
  const angles=new T.Euler(0,0,0,'YXZ'),aim=new T.Quaternion(),room=clearance(space);
  const shot=discharge(scene),eject=ejection(scene,hulls);
  let gun,tucked=0,walk=0,run=0,last=0,drawAt=0;
  function equip(next){
    if(gun)scene.remove(gun.body);
    gun=next;
    gun.body.add(grip.right);gun.tube.add(grip.left,grip.pinch,light,...shells);
    light.scale.setScalar(gun===double?.78:1);
    light.position.set(0,gun===double?-1:0,gun===double?-11:0);
    scene.add(gun.body);
  }
  // Attach the shared hands and lamp before room lighting and shader warmup.
  equip(single);
  gun.body.visible=false;
  function update(g,view,headQuaternion,xr){
    const s=g.gun,time=g.time,dt=Math.max(0,Math.min(.11,time-last));last=time;
    const visible=s.out&&!g.hidden&&!g.travel&&!g.building&&!g.reading&&g.phase!=='caught'&&g.phase!=='lost';
    const twin=s.kind==='fisher',next=twin?double:single;
    if(visible){
      if(gun!==next||!gun.body.visible){
        if(gun!==next)equip(next);
        drawAt=time;
      }
      const {body,barrel}=gun,{eye}=view,tracked=view.xr;
      const t=s.loading?time-s.reloadAt:-1,age=time-s.fireAt;
      const draw=age>=0&&age<.54||s.loading?0:smooth(.32,0,time-drawAt);
      const closing=s.loadCount===2?t-.97:t;
      const kick=age>=0&&age<.54?smooth(0,.051,age)*smooth(.34,.051,age)-.105*smooth(.14,.3,age)*smooth(.54,.3,age):0;
      const side=twin?(s.rightShot?1:-1):1;
      const inspect=smooth(.01,.57,t)*smooth(2.7,2.15,closing),ads=tracked?0:s.ads*(1-inspect);
      let base=tracked?xr.hand:headQuaternion;
      if(ads>0){
        probe.set(0,0,-1).applyQuaternion(base);
        base=aim.setFromUnitVectors(probe,g.look).multiply(base).slerp(base,1-ads);
      }
      // Support releases, the stock settles, the rim seats and the hinge snaps shut.
      const weight=smooth(.51,.79,t)*smooth(1.32,.89,t);
      const pass=t>=1.9?closing:t;
      const press=smooth(1.45,1.72,pass)*smooth(1.9,1.72,pass);
      const snap=smooth(2.22,2.38,closing)*smooth(2.54,2.38,closing);
      const move=g.run&&g.speed>.85?1:0;
      walk=damp(walk,Math.min(g.speed/6,1),12,dt);run=damp(run,move,9,dt);
      const stride=Math.sin(g.bob)*walk,jog=Math.cos(2*g.bob)*walk;
      const breathe=Math.sin(time*2.45)*(.0024+.005*g.exertion);
      const x=((twin?.127:.146)+.018*stride)*(1-ads),y=mix(-.116+.016*jog+breathe,-.027,ads),z=mix(twin?-.345:-.367,-.334,ads);
      const depth=.69-gun.muzzle*.001;
      probe.set(tracked?0:x*.79,tracked?0:y*.8,-depth-.06).applyQuaternion(base).add(eye);
      if(tracked)probe.add(xr.handOffset);
      const wall=smooth(depth,.34,room(eye,probe));
      tucked=time===drawAt?wall:Math.max(wall,damp(tucked,wall,12,dt));
      const sprint=(tracked?0:run)*(1-inspect)*(1-ads);
      const pitch=Math.atan2(-y,6+z)+ads*.009;
      const yaw=Math.atan2(x,6+z);
      if(tracked)pose.set(0,0,-.115);
      else pose.set(mix(x,-.048,inspect)+.03*sprint,mix(y,-.096,inspect)-.075*sprint,mix(z,-.352,inspect));
      const reach=tracked?.52:1;
      if(!tracked)pose.x=mix(pose.x,.153,tucked);
      pose.y-=(.136*tucked+.009*weight+.006*press+.16*draw)*reach;
      pose.z+=(.263*tucked-.008*press+.066*draw)*reach+kick*(twin?.055:.042);
      body.position.copy(pose).applyQuaternion(base).add(eye);
      if(tracked)body.position.add(xr.handOffset);
      const lift=(tracked?0:pitch)+(twin?.219:.174)*kick+.14*inspect-.28*sprint-.044*weight+.062*snap-.42*draw*reach;
      const turn=(tracked?0:yaw)+side*.026*kick+(.75*inspect+.035*press)*reach+.4*sprint;
      const cant=(tracked?0:(-.12+.025*stride)*(1-ads))-.36*inspect+side*.038*kick-.31*sprint+.048*weight-.034*press-.26*draw*reach;
      angles.set(mix(lift,-1.32,tucked),turn,cant-.28*tucked);
      body.quaternion.setFromEuler(angles).premultiply(base);
      lens.material.emissiveIntensity=g.lamp?4:0;
      animate(gun,grip,shells,s,t,closing,kick);
      forward.set(0,0,-1).applyQuaternion(barrel.quaternion).applyQuaternion(body.quaternion);
      barrelTip.set(0,0,gun.muzzle).add(gun.tube.position).applyQuaternion(barrel.quaternion)
        .add(barrel.position).multiplyScalar(.001).applyQuaternion(body.quaternion).add(body.position);
      const gap=room(eye,barrelTip),distance=eye.distanceTo(barrelTip);
      if(gap<distance){
        probe.subVectors(eye,barrelTip).multiplyScalar((distance-gap+.04)/distance);
        body.position.add(probe);barrelTip.add(probe);
      }
      flashTip.set(side*gun.bore*.001,0,0).applyQuaternion(body.quaternion).add(barrelTip);
      eject(gun,s,t);
    }else eject(gun,s,-1);
    gun.body.visible=visible;
    shot(g,flashTip,forward);
  }
  return {update,model:single.model,fisherModel:double.model,barrelTip,forward};
}
