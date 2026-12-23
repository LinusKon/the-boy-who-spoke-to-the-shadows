import {BufferAttribute,Color,IcosahedronGeometry,InstancedMesh,MeshStandardMaterial,Object3D} from 'three';
import {contactHeight} from './flour.js';

// Chalky fractured faces, darker soil line. No emissive marker: the torch
// picks out the cut faces, just as it does the tin rims in the houses.
function limestone(){
  const shape=new IcosahedronGeometry(1,1),p=shape.attributes.position;
  const color=new Float32Array(p.count*3),stone=new Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const k=.96+.12*Math.sin(x*6+z*7+y*3);
    p.setXYZ(i,x*k+.16*y,Math.min(.76-.22*x,y*k),z*k);
    const light=.32+.48*(y+.84)+.14*Math.sin(Math.floor(i/3)*17);
    stone.setHex(y>.37?0xdbcdb4:0xa99983).multiplyScalar(Math.max(.19,light)).toArray(color,3*i);
  }
  shape.setAttribute('color',new BufferAttribute(color,3));shape.computeVertexNormals();
  return shape;
}

// Only nearby clusters enter the draw. A rock needs its matrix written on
// entry, while skipping along the ground and once when it comes to rest.
export function shingle(scene,space,sites){
  const count=7,pose=new Object3D(),tint=new Color();
  const mesh=new InstancedMesh(limestone(),new MeshStandardMaterial({vertexColors:true,roughness:.72}),sites.length*count);
  mesh.frustumCulled=false;mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh);
  const patches=sites.map((r,i)=>{
    const chips=[];
    for(let j=0;j<count;j++){
      const a=r.yaw+j*2.4+.28*Math.cos(i*7+j),dist=j===0?0:.113+.016*j+.018*Math.sin(i+j);
      const c=Math.cos(a),s=Math.sin(a),size=(j===0?.087:j<4?.057:.034)*(1+.23*Math.sin(i*3+j));
      const x=r.x+dist*c,z=r.z+dist*s,roll=.16+.055*(j%4);
      chips.push({x,z,c,s,roll,size,a});
      mesh.setColorAt(i*count+j,tint.setHex(j%3===1?0xd6c5ac:j===5?0x95867c:0xf4f3ee));
    }
    return {r,chips,slot:-1,progress:0};
  });
  return game=>{
    let used=0,dirty=false;
    for(let i=0;i<patches.length;i++){
      const patch=patches[i],{r,chips}=patch;
      if(game.eye.distanceToSquared(r)>20**2){patch.slot=-1;continue;}
      const slot=used;used+=count;
      const t=r.at<0?0:Math.min(1,(game.time-r.at)/.48);
      if(patch.slot===slot&&patch.progress===t)continue;
      const moved=1-(1-t)**3;
      for(let j=0;j<count;j++){
        const {x,z,c,s,roll,size,a}=chips[j],dx=roll*moved;
        const X=x+dx*c,Z=z+dx*s,Y=contactHeight(space,X,Z,space.ground(X,Z));
        const hop=Math.abs(Math.sin(2*Math.PI*t))*(1-t)*roll*.35;
        pose.position.set(X,Y+size*.245+hop,Z);
        pose.rotation.set(.21*s,a+moved*2.8,.2*c+hop*12);
        pose.scale.set(size*1.1,size*(.51+.17*c),size*(.8+.12*s));
        pose.updateMatrix();mesh.setMatrixAt(slot+j,pose.matrix);
      }
      patch.slot=slot;patch.progress=t;dirty=true;
    }
    mesh.count=used;mesh.visible=used>0;
    if(dirty)mesh.instanceMatrix.needsUpdate=true;
  };
}
