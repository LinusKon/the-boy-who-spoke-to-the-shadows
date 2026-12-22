import * as T from 'three';
import {smooth} from '../rules.js';

// Chambers are visited in loading order. A top-up leaves the live left
// cartridge alone; the empty right bore gets the only hand pass.
function insert(shell,carry,x,t){
  const away=smooth(1.36,.93,t),seat=smooth(1.35,1.72,t),tilt=smooth(1.47,1.3,t);
  shell.position.set(x-157*away-13*tilt,-247*away+6*tilt,81*(1-seat)-142*away);
  shell.rotation.set(-.52*away-.08*tilt,-.31*away-.18*tilt,.39*away);
  if(t>=1.9)return;
  const depart=smooth(1.72,1.9,t);
  carry.visible=true;
  carry.position.copy(shell.position);
  carry.position.x-=157*depart;carry.position.y-=247*depart;carry.position.z-=61*depart;
  carry.rotation.set(.21+.26*away,-.94-.12*seat,-.56+.3*away+.29*depart,'YXZ');
}

export function animate(gun,grip,shells,s,t,closing,kick){
  const unlatch=smooth(0,.23,t)*smooth(.61,.34,t);
  const open=smooth(.17,.61,t)*smooth(2.38,2.02,closing);
  const twin=gun.chamber!==0;
  gun.lever.rotation.y=.48*unlatch;
  grip.thumb.rotation.set(.48*unlatch,-.64*unlatch,0);
  grip.thumb.position.z=136-12*unlatch;
  grip.index.rotation.y=kick*.22;
  gun.barrel.rotation.x=-.79*open-.052*smooth(.47,.61,t)*smooth(.79,.61,t);
  for(let i=0;i<gun.hammers.length;i++){
    const fired=s.spent&(i===0?2:1);
    gun.hammers[i].rotation.x=fired?-.19+.6*smooth(.21,.57,t):.41;
  }
  const hold=grip.left,carry=grip.pinch;
  const loose=smooth(.39,.86,t)*smooth(2.31,1.91,closing);
  hold.visible=loose<1;
  hold.position.set(-174*loose,-306*loose,(twin?-201:-218)+67*loose);
  hold.rotation.set(-.08-.17*loose,-.11+.53*loose,.085+.61*loose);
  carry.visible=false;
  for(let i=0;i<shells.length;i++){
    const shell=shells[i],live=i<s.loadFrom,pass=t-(i-s.loadFrom)*.97;
    shell.visible=closing<2.38&&(live?t>=.17:i<s.loadFrom+s.loadCount&&pass>=.93);
    if(!shell.visible)continue;
    const x=i?gun.chamber:-gun.chamber;
    if(live){shell.position.set(x,0,0);shell.rotation.set(0,0,0);}
    else insert(shell,carry,x,pass);
  }
}

// The brass follows the extractor up to release. Both velocities and the
// frame of the breech are then fixed in the world, not the player's hands.
export function ejection(scene,hulls){
  const at=new T.Vector3(),orient=new T.Quaternion();
  for(const hull of hulls){hull.visible=false;hull.scale.setScalar(.001);scene.add(hull);}
  let released=false,mask=0;
  return (gun,s,t)=>{
    if(t<.17||t>=1.32){
      if(mask)for(const hull of hulls)hull.visible=false;
      released=false;mask=0;return;
    }
    if(!released){
      mask=mask||s.spent;
      if(!mask)return;
      const {body,barrel,tube}=gun;
      orient.multiplyQuaternions(body.quaternion,barrel.quaternion);
      at.copy(tube.position);at.z+=14*smooth(.35,.62,t);
      at.applyQuaternion(barrel.quaternion).add(barrel.position).multiplyScalar(.001)
        .applyQuaternion(body.quaternion).add(body.position);
      released=t>=.62;
    }
    const u=Math.max(0,t-.62);
    for(let i=0;i<hulls.length;i++){
      const hull=hulls[i],side=i?1:-1;
      const bit=gun.chamber?(i?1:2):(i?0:1);
      hull.visible=!!(mask&bit);
      if(!hull.visible)continue;
      // The mouth must clear the chamber before the hull can tumble.
      const speed=1.34+.26*i,free=Math.max(0,u-.056/speed);
      hull.position.set(side*(gun.chamber*.001+.64*free),(.69-.15*i)*free,speed*u)
        .applyQuaternion(orient).add(at);
      hull.position.y-=4.9*free*free;
      hull.rotation.set((8+3*i)*free,side*11*free,-side*5*free);hull.quaternion.premultiply(orient);
    }
  };
}
