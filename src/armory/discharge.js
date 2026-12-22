import * as T from 'three';
import {smooth} from '../rules.js';
import {paint} from './finishes.js';

function powder(c,rand){
  for(let i=0;i<420;i++){
    const a=rand()*Math.PI*2,d=rand()**.76*83,x=128+Math.sin(a)*d,y=128+Math.cos(a)*d;
    const r=10+rand()*34,g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#fff3');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
  }
}
function flame(c,rand){
  c.translate(128,128);
  // Uneven curls of burning gas around a blown-out core, with only a few
  // sharp flecks of powder. Preserve dark pockets between the lobes.
  for(let i=0;i<15;i++){
    c.rotate(rand()*Math.PI);
    const length=36+rand()*62,bend=rand()*48-24;
    for(let j=0;j<20;j++){
      const t=rand(),x=t*length,y=bend*t*t+(rand()-.5)*19,r=(1.35-t)*(rand()*17+5);
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,t<.55?'#ffe7a894':'#ff873058');g.addColorStop(1,'#ea481a00');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    c.fillStyle='#ffa83a7b';c.fillRect(length+18,0,rand()*7,.9);
  }
  const halo=c.createRadialGradient(0,0,3,0,0,119);
  halo.addColorStop(0,'#fff');halo.addColorStop(.13,'#ffdfa2');halo.addColorStop(.32,'#ff81226c');
  halo.addColorStop(.68,'#fb782010');halo.addColorStop(1,'#ef512000');
  c.fillStyle=halo;c.fillRect(-128,-128,256,256);
}
export function discharge(scene){
  const smoke=paint(256,256,powder),flash=paint(256,256,flame),fx=new T.Group();
  const sprite=map=>{
    const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));fx.add(s);return s;
  };
  const flare=sprite(flash);
  // Two independent smoke trails: a second trigger pull can overlap the
  // first, even if the muzzle has swung to a new target in the meantime.
  const clouds=Array.from({length:2},()=>({
    time:-1000,origin:new T.Vector3(),dir:new T.Vector3(),impact:new T.Vector3(),
    mist:Array.from({length:8},()=>sprite(smoke)),
  }));
  flare.material.blending=T.AdditiveBlending;flare.material.color.setScalar(8);
  const chips=new T.InstancedMesh(new T.TetrahedronGeometry(1),new T.MeshStandardMaterial(),17);
  chips.frustumCulled=false;fx.add(chips);scene.add(fx);fx.visible=false;
  const piece=new T.Object3D();
  let last=-1000,current=0;
  return (g,tip,forward)=>{
    const gun=g.gun,t=g.time-gun.fireAt;
    fx.visible=t>=0&&t<1.15;
    if(!fx.visible){
      if(last!==-1000)last=clouds[0].time=clouds[1].time=-1000;
      return;
    }
    if(gun.fireAt!==last){
      current=1-current;
      const cloud=clouds[current];
      last=cloud.time=gun.fireAt;cloud.origin.copy(tip);cloud.dir.copy(forward);
      cloud.hit=!!gun.impact;cloud.wound=gun.wound;cloud.short=gun.kind==='fisher';
      if(cloud.hit)cloud.impact.copy(gun.impact);
      chips.material.color.setHex(gun.wound?0x351825:0xa78864);
    }
    const {dir,short}=clouds[current];
    flare.visible=t<.095;
    if(flare.visible){
      flare.position.copy(tip).addScaledVector(dir,.055);flare.scale.setScalar((short?.49:.44)+t*2.6);
      flare.material.rotation=current*2.4+t*31;flare.material.opacity=smooth(.095,.017,t);
    }
    for(const cloud of clouds){
      const age=g.time-cloud.time;
      for(let i=0;i<cloud.mist.length;i++){
        const s=cloud.mist[i],hit=i>=4,u=age-.029*(i%4);
        s.visible=u>=0&&u<1.03&&(!hit||cloud.hit);if(!s.visible)continue;
        const f=1-Math.exp(-4*u);
        s.position.copy(hit?cloud.impact:cloud.origin).addScaledVector(cloud.dir,hit?-.28*f:(.2+.19*i)*f);
        s.position.x+=Math.sin(i*4+u)*f*.12;s.position.y+=u*.19+Math.cos(i*7)*f*.12;
        s.material.rotation=i*41+u*(i%2?1:-1);s.scale.setScalar(.09+f*(hit?.59:.37)+u*.2);
        s.material.color.setHex(hit?(cloud.wound?0x322134:0x99816c):0xafaead);
        s.material.opacity=(hit?.45:cloud.short?.39:.31)*smooth(1.03,0,u);
      }
    }
    chips.visible=!!gun.impact&&t<.54;
    if(chips.visible){
      for(let i=0;i<chips.count;i++){
        const dx=Math.cos(i*17),dy=Math.sin(i*7.93);
        piece.position.copy(gun.impact).addScaledVector(dir,-.032-t*(.25+.14*i));
        piece.position.x+=t*dx*2;piece.position.y+=t*(dy*1.6+.8-4.9*t);piece.position.z+=t*Math.sin(i*34)*1.2;
        piece.rotation.set(i+t*17,t*32+i*3,i*44);piece.scale.set(.008,.005,.015+.008*dx).multiplyScalar(smooth(.54,.23,t));
        piece.updateMatrix();chips.setMatrixAt(i,piece.matrix);
      }
      chips.instanceMatrix.needsUpdate=true;
    }
  };
}
