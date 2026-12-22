import {Matrix4,Quaternion,Vector3,Vector4,MeshDepthMaterial,MathUtils} from 'three';

// The nav capsule is the animal's planted core, not the 2 m span of its
// fingers. Fit a free horizontal corridor around that core. Translate the
// head at the neck as a unit (including eyes, jaw and attached locks), then
// let the flexible extremities fold at the contact planes. The compression
// has unit slope on entry, tends to the plane without crossing it, and is
// identical in the colour, stereo and depth passes. No per-vertex CPU work.
function yieldAt(v,lo,hi,pad){
  const room=v<0?lo:hi;
  const e=Math.max(0,Math.abs(v)-room+pad);
  return v-Math.sign(v)*e*e/(e+pad);
}

// Support of a box projected onto one world axis, relative to the neck
// pivot. The face narrows considerably towards the nose. A single box
// around it would pull it out of a doorway as soon as it turned.
function include(bounds,axis,m,x,y,z,w,h,d){
  const i=axis*2;
  const c=m[i]*x+m[i+4]*y+m[i+8]*z+m[i+12];
  const r=Math.abs(m[i])*w+Math.abs(m[i+4])*h+Math.abs(m[i+8])*d;
  bounds[axis]=Math.min(bounds[axis],c-r);
  bounds[axis+2]=Math.max(bounds[axis+2],c+r);
}

export function bodyFit(root,meshes,mask,jaw){
  const limit=2.44,room=new Vector4(limit,limit,limit,limit),next=new Vector4();
  const handRoom=new Vector4(),ahead=new Vector4();
  let fx=0,fz=0;
  const stem=new Vector3(),p=root.position,near=[];
  const skull=new Matrix4(),hinge=new Matrix4(),bounds=new Float64Array(4);
  const forward=new Vector3(),straight=new Quaternion(),wanted=new Quaternion(),up=new Vector3(0,1,0);
  // Authoring keys stay neck-local. The evaluated matrix cancels the
  // *whole* inherited stretch, not just the X/Y scales after a head turn.
  mask.matrixAutoUpdate=false;
  const clearance={value:room},reach={value:handRoom};
  function constrain(material){
    const prior=material.onBeforeCompile,key=material.customProgramCacheKey();
    material.customProgramCacheKey=()=>key+'|body-contact';
    material.onBeforeCompile=(s,r)=>{
      prior.call(material,s,r);
      s.uniforms.bodyRoom=clearance;s.uniforms.bodyReach=reach;
      s.vertexShader='uniform vec4 bodyRoom, bodyReach;\n'+s.vertexShader.replace('#include <skinning_vertex>',`
        #include <skinning_vertex>
        mat2 axes=mat2(modelMatrix[0].xz,modelMatrix[2].xz);
        vec2 bodyPoint=axes*transformed.xz;
        vec2 side=step(vec2(0.),bodyPoint);
        vec2 gap=mix(bodyRoom.xy,bodyRoom.zw,side);
        vec2 past=-sign(axes[1].yx)*bodyPoint.yx;
        gap+=smoothstep(1.,1.46,past)*mix(bodyReach.xy,bodyReach.zw,side);
        vec2 over=max(vec2(0.), abs(bodyPoint)-gap+.105);
        transformed.xz-=(sign(bodyPoint)*over*over/(over+.105))*axes;
      `);
    };
  }
  const depth=new MeshDepthMaterial();constrain(depth);
  for(const m of [meshes.body,meshes.fleece,meshes.hair,meshes.horn]){
    constrain(m.material);
    if(m.castShadow)m.customDepthMaterial=depth;
  }

  // Fit two overlapping corridors. A door leaf at the shoulder must
  // not squeeze fingers a metre *past* its edge into a line. The second
  // corridor still obeys every obstacle that extends into it.
  function plane(i,gap,extent){
    next.setComponent(i,Math.min(next.getComponent(i),gap));
    const extra=1.25*MathUtils.smoothstep(1-extent,0,.32);
    ahead.setComponent(i,Math.min(ahead.getComponent(i),gap+extra));
  }
  function prepare(space,dt,width,attack){
    if(!space){room.setScalar(limit);handRoom.setScalar(0);return;}
    space.solids(p,2.03,attack>0?2.02:1.66,near);
    next.setScalar(limit);ahead.setScalar(limit);
    fx=-Math.sin(root.rotation.y);fz=-Math.cos(root.rotation.y);
    const x=Math.abs(fx),z=Math.abs(fz);
    const sizeX=x*1.42+z*width, sizeZ=z*1.42+x*width;
    for(const o of near){
      const left=p.x-o.x1,right=o.x0-p.x,front=p.z-o.z1,back=o.z0-p.z;
      const a=Math.max(left,right),b=Math.max(front,back);
      // One separating plane suffices even at a corner. Choose the one
      // with more room for the LONG axis, so a jamb folds the shoulders
      // rather than pushing the snout back while passing through.
      if(a<=0&&b<=0)continue;
      if(a*sizeZ>b*sizeX)plane(left>0?0:2,a,fz>0?-front:-back);
      else plane(front>0?1:3,b,fx>0?-left:-right);
    }
    // Contact is immediate; let the body unfold instead of popping on exit.
    for(let i=0;i<4;i++){
      const clear=Math.max(.035,next.getComponent(i)-.019);
      room.setComponent(i,Math.min(clear,room.getComponent(i)+dt*6.4));
    }
    // Only use that slice if contact on the other axis cannot push a
    // vertex back inside the first metre. Fade out before swapping sides.
    const ax=MathUtils.smoothstep(fz<0?room.y:room.w,1.105,1.38)*MathUtils.smoothstep(z,.24,.66);
    const az=MathUtils.smoothstep(fx<0?room.x:room.z,1.105,1.38)*MathUtils.smoothstep(x,.24,.66);
    handRoom.set((ahead.x-next.x)*ax,(ahead.y-next.y)*az,(ahead.z-next.z)*ax,(ahead.w-next.w)*az);
  }

  function point(v){
    const x=v.x-p.x,z=v.z-p.z;
    const ax=MathUtils.smoothstep(Math.sign(fz)*z,1,1.46),az=MathUtils.smoothstep(Math.sign(fx)*x,1,1.46);
    v.x=p.x+yieldAt(x,room.x+ax*handRoom.x,room.z+ax*handRoom.z,.105);
    v.z=p.z+yieldAt(z,room.y+az*handRoom.y,room.w+az*handRoom.w,.105);
  }
  function envelope(rotation){
    skull.makeRotationFromQuaternion(rotation).scale(mask.scale);
    hinge.multiplyMatrices(skull,jaw.matrix);
    bounds[0]=bounds[1]=Infinity;bounds[2]=bounds[3]=-Infinity;
    // Bind-space extents including both morphs. The cheek is weighted
    // between the two bones; enclosing both endpoints covers every blend.
    for(let i=0;i<2;i++){
      include(bounds,i,skull.elements,-.009,.025,-.22,.244,.33,.18);
      include(bounds,i,skull.elements,-.005,-.052,-.5,.135,.175,.1);
      include(bounds,i,hinge.elements,-.01,-.059,-.18,.217,.19,.13);
      include(bounds,i,hinge.elements,0,-.135,-.37,.12,.115,.07);
    }
  }
  function duck(rotation){
    const base=mask.parent.matrixWorld;
    stem.copy(mask.position).applyMatrix4(base);
    if(Math.min(room.x,room.y,room.z,room.w)<1.96){
      jaw.updateMatrix();
      envelope(rotation);
      const width=room.x+room.z,depth=room.y+room.w;
      if(bounds[2]-bounds[0]>width||bounds[3]-bounds[1]>depth){
        // Tuck the chin and face along a tight slot rather than scaling
        // the skull. Keep as much of the requested look as will fit.
        forward.set(0,0,-1).applyQuaternion(rotation);
        const yaw=width<depth?(forward.z>0?Math.PI:0):forward.x>0?-Math.PI/2:Math.PI/2;
        straight.setFromAxisAngle(up,yaw);
        let lo=0,hi=1;
        wanted.copy(rotation);
        for(let i=0;i<6;i++){
          const t=(lo+hi)*.5;
          envelope(rotation.slerpQuaternions(wanted,straight,t));
          if(bounds[2]-bounds[0]>width||bounds[3]-bounds[1]>depth)lo=t;
          else hi=t;
        }
        envelope(rotation.slerpQuaternions(wanted,straight,hi));
      }
      stem.x=MathUtils.clamp(stem.x,p.x-room.x-bounds[0],p.x+room.z-bounds[2]);
      stem.z=MathUtils.clamp(stem.z,p.z-room.y-bounds[1],p.z+room.w-bounds[3]);
    }else skull.makeRotationFromQuaternion(rotation).scale(mask.scale);
    skull.setPosition(stem);
    mask.matrix.copy(base).invert().multiply(skull);
    mask.matrixWorldNeedsUpdate=true;
    mask.updateWorldMatrix(false,false);
  }
  return {prepare,point,duck};
}
