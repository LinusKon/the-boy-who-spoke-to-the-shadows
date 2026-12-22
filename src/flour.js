import * as T from 'three';
import {smooth} from './rules.js';
import {groundAt} from './struggle.js';

// A single batch per effect. The alpha lives on each vertex so a new print or
// a second spill never restarts the fade on an old one.
const U=[-1,1,1,-1], V=[-1,-1,1,1];
function batch(scene,map,count){
  const g=new T.BufferGeometry(),faces=[];
  function attribute(name,size){
    const a=new T.BufferAttribute(new Float32Array(count*4*size),size).setUsage(T.DynamicDrawUsage);
    g.setAttribute(name,a);return a;
  }
  const p=attribute('position',3),normal=attribute('normal',3),uv=attribute('uv',2),color=attribute('color',4);
  for(let i=0;i<count*4;i++){
    if(!(i%4))faces.push(i,i+1,i+2,i+2,i+3,i);
    normal.setXYZ(i,0,1,0);color.setXYZW(i,1,1,1,0);uv.setXY(i,(1+U[i%4])/2,(1+V[i%4])/2);
  }
  g.setIndex(faces);
  const mat=new T.MeshStandardMaterial({map,vertexColors:true,color:0xfff2d4,roughness:1,transparent:true,depthWrite:false});
  const mesh=new T.Mesh(g,mat);mesh.visible=false;mesh.frustumCulled=false;mesh.receiveShadow=true;
  scene.add(mesh);
  return {mesh,p,normal,color,uv};
}

function talons(ctx){
  ctx.fillStyle='#fff';
  function pad(x,y,w,h,a){
    ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,Math.PI*2);ctx.fill();
  }
  pad(91,163,39,21,.16);pad(77,183,20,28,.32);pad(118,178,19,23,-.52);
  for(let i=0;i<4;i++){
    const x=36+i*38,y=[119,86,76,101][i],a=(i-1.75)*.24;
    ctx.save();ctx.translate(x,y);ctx.rotate(a);
    pad(0,0,12,19,0);pad(-1,31,9,8,0);
    ctx.beginPath();ctx.moveTo(-8,-24);ctx.quadraticCurveTo(-8,-38,6,-67);
    ctx.quadraticCurveTo(2,-47,5,-25);ctx.fill();ctx.restore();
  }
  // Loose flour collects around the pressed pads, not in solid white stamps.
  ctx.filter='blur(7px)';ctx.globalAlpha=.72;ctx.drawImage(ctx.canvas,0,0);ctx.filter='none';
  ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';
  for(let i=0;i<8100;i++){
    ctx.fillStyle=i%3?'#ffffff57':'#ffffffcb';ctx.fillRect(Math.random()*192,Math.random()*256,Math.random()*5,1+Math.random()*3);
  }
}

// The collision field is sampled every sixth of a metre, but rendered dirt
// is made of metre-wide triangles. Conform the decal to the latter.
export function contactHeight(space,x,z,y){
  if(space.ground(x,z)!==y)return y;
  const i=Math.floor(x),j=Math.floor(z),u=x-i,v=z-j,ground=space.ground;
  const a=ground(i+1,j),b=ground(i,j+1);
  return u+v<1?a*u+b*v+ground(i,j)*(1-u-v):a*(1-v)+b*(1-u)+ground(i+1,j+1)*(u+v-1);
}

function trail(scene,space,sheet){
  const count=64,life=12,born=new Float64Array(count);
  const {mesh,p,color,uv}=batch(scene,sheet(192,256,talons),count);
  const corners=Array.from({length:4},()=>new T.Vector3());
  let cursor=0,size=0;
  function mark(point,limb,game){
    const {feet,yaw}=game.hunter, {x,z}=point;
    const y=space.walkY(x,z,point.y,.19,.29);
    if(!Number.isFinite(y)||space.surface(x,y,z)==='water')return;
    // Limbs can reach beyond the collider. Include closed screens, which
    // deliberately let a sight ray through but stop a claw.
    const n=Math.ceil(Math.hypot(x-feet.x,z-feet.z)/.13);
    for(let i=1;i<n;i++){
      const t=i/n;
      if(space.obstacle(feet.x+(x-feet.x)*t,feet.y+(y-feet.y)*t,feet.z+(z-feet.z)*t,.078,.25))return;
    }
    const hand=limb[0]==='V',left=limb[1]==='L',a=yaw+(left?1:-1)*(hand?.22:.1);
    const c=Math.cos(a),s=Math.sin(a),scale=hand?1:.8;
    for(let i=0;i<4;i++){
      const u=U[i]*.13*scale,v=-V[i]*.18*scale;
      const px=x+c*u+s*v,pz=z+c*v-s*u,py=space.level(px,pz,y);
      if(Math.abs(py-y)>.09||space.surface(px,py,pz)==='water')return;
      const h=contactHeight(space,px,pz,py);
      if(!Number.isFinite(h))return;
      corners[i].set(px,h+.009,pz);
    }
    for(let i=0;i<4;i++){
      const k=cursor*4+i;
      p.setXYZ(k,corners[i].x,corners[i].y,corners[i].z);uv.setX(k,(1+(left?-1:1)*U[i])/2);
    }
    p.needsUpdate=uv.needsUpdate=true;born[cursor]=game.time;
    cursor=(cursor+1)%count;size=Math.min(count,size+1);mesh.geometry.setDrawRange(0,size*6);
  }
  function reset(){size=cursor=0;mesh.visible=false;}
  function update(game){
    if(!size)return;
    let live=false;
    for(let i=0;i<size;i++){
      const age=game.time-born[i],alpha=.82*smooth(life,life-5,age);
      if(alpha>0)live=true;
      for(let j=0;j<4;j++)color.setW(i*4+j,alpha);
    }
    if(!live){reset();return;}
    color.needsUpdate=true;mesh.visible=true;
  }
  return {mark,update,reset};
}

function vapor(ctx){
  const w=192,noise=document.createElement('canvas');noise.width=noise.height=64;
  const field=noise.getContext('2d'),patch=field.createImageData(64,64);
  for(let i=0;i<patch.data.length;i+=4){
    const v=255*Math.random();patch.data[i]=patch.data[i+1]=patch.data[i+2]=v;patch.data[i+3]=255;
  }
  field.putImageData(patch,0,0);
  for(let n=6;n<=48;n*=2){ctx.globalAlpha=6/n;ctx.drawImage(noise,0,0,n,n,0,0,w,w);}
  const image=ctx.getImageData(0,0,w,w),pixels=image.data;
  for(let y=0;y<w;y++)for(let x=0;x<w;x++){
    const j=(y*w+x)*4,f=pixels[j]/255,r=Math.hypot(2*x/w-1,2*y/w-1);
    pixels[j+3]=255*smooth(1,.08,r)*(f*1.7+.2)*smooth(.06,.42,f);
    pixels[j]=pixels[j+1]=pixels[j+2]=255;
  }
  ctx.putImageData(image,0,0);
}

export function powder(scene,space,sheet){
  const prints=trail(scene,space,sheet),billows=22;
  // Each supply can burst once. Allow one extra low plume from a body
  // hitting dry boards or dirt. Both use the same shadowed draw.
  const capacity=space.loot.filter(o=>o.kind==='flour').length+1;
  const {mesh,p,color,normal}=batch(scene,sheet(192,192,vapor),capacity*billows);
  mesh.renderOrder=2;
  const up=new T.Vector3(),right=new T.Vector3(),towards=new T.Vector3();
  const seeds=Array.from({length:billows},(_,i)=>({angle:i*2.4,radius:Math.sqrt(i/billows),lift:(i*.618)%1,spin:Math.sin(5*i)}));
  function update(game){
    prints.update(game);
    mesh.visible=false;
    const h=game.hunter,hit=groundAt(h.trap),t=game.time-h.trapAt-hit;
    const fall=hit>0&&t>=0&&t<1.44&&game.eye.distanceToSquared(h.feet)<32**2;
    if(!game.clouds.length&&!fall)return;
    const yaw=game.yaw+game.shoulder;
    towards.copy(game.look).negate();right.set(Math.cos(yaw),0,-Math.sin(yaw));up.crossVectors(towards,right);
    let k=0;
    for(const cloud of game.clouds){
      const age=game.time-cloud.time;
      if(age>=7||game.eye.distanceToSquared(cloud)>40*40)continue;
      const burst=1-Math.exp(-age*6),spread=.16+.72*burst+.26*smooth(.18,4,age),fade=smooth(7,5.7,age);
      for(const seed of seeds){
        const a=seed.angle+age*.083*seed.spin,r=seed.radius*spread;
        const x=cloud.x+r*Math.cos(a),z=cloud.z+r*Math.sin(a);
        const y=cloud.y+.29+burst*(.13+seed.lift*1.26)+.11*Math.sin(a+age)-.24*smooth(4,7,age);
        const depth=(game.eye.x-x)*towards.x+(game.eye.y-y)*towards.y+(game.eye.z-z)*towards.z;
        if(depth<.035)continue;
        const radius=(.38+.93*burst)*(.94+.16*seed.spin),alpha=.67*fade*smooth(.035,.28,depth);
        const angle=a+seed.spin*age*.27,c=Math.cos(angle)*radius,s=Math.sin(angle)*radius;
        for(let i=0;i<4;i++,k++){
          const u=U[i]*c-V[i]*s,v=(U[i]*s+V[i]*c)*.84;
          p.setXYZ(k,x+u*right.x+v*up.x,y+v*up.y,z+u*right.z+v*up.z);
          normal.setXYZ(k,towards.x*.69+U[i]*right.x*.38,.65+towards.y*.55+V[i]*.29,towards.z*.69+U[i]*right.z*.38);
          color.setXYZW(k,1,1,1,alpha);
        }
      }
    }
    if(fall){
      const feet=h.feet,surface=space.surface(feet.x,feet.y,feet.z);
      const dry=surface!=='water'&&surface!=='mud';
      const pulse=(1-Math.exp(-12*t))*smooth(1.44,.24,t),spread=1-Math.exp(-3.7*t);
      for(const seed of seeds){
        const d=seed.radius*(.22+.96*spread),r=(.13+.35*spread)*(.88+.26*seed.spin);
        const x=feet.x-.36*Math.sin(h.yaw)+d*Math.sin(seed.angle),z=feet.z-.36*Math.cos(h.yaw)+d*Math.cos(seed.angle);
        const y=feet.y+.058+pulse*seed.lift*(dry?.21:.14);
        for(let i=0;i<4;i++,k++){
          const u=r*U[i],v=r*V[i]*.57;
          p.setXYZ(k,x+u*right.x+v*up.x,y+v*up.y,z+u*right.z+v*up.z);
          normal.setXYZ(k,towards.x,.9,towards.z);
          color.setXYZW(k,dry?.62:.49,dry?.46:.52,dry?.29:.57,pulse*(dry?.18:.09));
        }
      }
    }
    if(!k)return;
    mesh.geometry.setDrawRange(0,k/4*6);mesh.visible=true;
    p.needsUpdate=normal.needsUpdate=color.needsUpdate=true;
  }
  return {mark:prints.mark,update,reset(){prints.reset();mesh.visible=false;}};
}
