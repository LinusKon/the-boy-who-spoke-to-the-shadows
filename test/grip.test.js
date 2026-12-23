import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Quaternion, Vector3} from 'three';
import {grasp, lineUp} from '../src/grip.js';
import {bite} from '../src/night.js';

function skull(den,eye,xr=false){
  const root=new Group(),head=new Vector3(),rotation=new Quaternion();
  lineUp(root,den);root.updateMatrixWorld();
  const inverse=root.matrixWorld.clone().invert();
  const pose={caughtIn:den,eye,xr,caughtUnder:eye.y<den.waterY,depth:den.waterY-eye.y,transition:bite};
  grasp().body(pose,inverse,0,new Vector3(),new Quaternion(),new Quaternion(),head,rotation);
  return {head:head.applyMatrix4(root.matrixWorld),rotation:rotation.premultiply(root.quaternion),root};
}

test('Der Griff unter dem Bett kommt durch den schrägen Saum, nicht vom Laufziel am Bettfuss.',()=>{
  const eye=new Vector3(1,.176,1.814),slit=new Vector3(1.25,.15,2.13);
  const den={kind:'bed',eye,slit,entry:new Vector3(1,0,2.676),yaw:Math.PI};
  const {head,rotation,root}=skull(den,eye);
  const approach=root.position.clone().sub(eye).setY(0).normalize();
  const aperture=slit.clone().sub(eye).setY(0);
  assert.ok(approach.dot(aperture.clone().normalize())>.999);
  assert.ok(head.clone().sub(slit).dot(approach)>.5,'skull must remain outside the gap');
  assert.ok(head.y<.32,'cheek too high for the opening');
  assert.ok(new Vector3(0,1,0).applyQuaternion(rotation).y<.45,'head must turn on its side');
});

test('Die Maske schaut durch das Wasser hinunter. Oberhalb lässt sie dem Headset Raum.',()=>{
  const den={kind:'reed',yaw:-1.38,entry:new Vector3(58.37,-1,109.52),eye:new Vector3(57.32,-.545,109.45),waterY:-.64};
  const eye=den.eye.clone();eye.y-=.31;
  const {head,rotation}=skull(den,eye);
  const gaze=new Vector3(0,0,-1).applyQuaternion(rotation);
  assert.ok(head.y>den.waterY&&gaze.y<-.8,'snout above, not looking along the surface');
  assert.ok(gaze.dot(eye.clone().sub(head).normalize())>.95,'the dive must stay in sight');
  const desktop=skull(den,den.eye),stereo=skull(den,den.eye,true);
  assert.ok(stereo.head.distanceTo(den.eye)>desktop.head.distanceTo(den.eye)+.18);
});
