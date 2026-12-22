import * as T from 'three';
import {flat, smooth} from './rules.js';
import {movingShadows} from './sunlight.js';

// A tapered forearm, knuckles and hooked nails; deformation is in world
// space so the shadow crawls over wood, dirt and changes of elevation.
function claw(){
  const c=document.createElement('canvas');c.width=256;c.height=760;
  const ctx=c.getContext('2d');ctx.fillStyle='black';ctx.shadowBlur=6;ctx.shadowColor='#111';
  const paths=[
    'M108 760 Q124 586 102 458 L110 412 Q134 358 113 248 L80 184 Q101 148 183 164 L145 249 Q138 311 153 416 L159 433 Q142 570 189 760Z',
    'M127 204 L67 163 L46 113 L34 100 L42 95 L67 102 L82 126 L82 142 L146 180Z',
    'M97 185 L82 136 L74 71 L90 18 L114 55 L96 38 L93 85 L104 124 L127 158Z',
    'M124 175 L116 111 L131 37 L149 7 L174 50 L153 29 L150 50 L139 95 L147 168Z',
    'M143 167 L160 111 L194 66 L216 42 L210 93 L204 65 L183 102 L177 123 L165 182Z',
    'M153 190 L190 141 L218 116 L238 121 L207 143 L178 185 L139 210Z'
  ];
  for(const p of paths)ctx.fill(new Path2D(p));
  return new T.CanvasTexture(c);
}

// Only rendered into depth by the lights, not over the first-person view.
// The boy cups a hand around his mouth to call. Late at night his shadow
// sometimes makes that same gesture *before* anything speaks.
function silhouette(scene,sky,hunter,rope){
  const shape=new T.InstancedMesh(new T.SphereGeometry(1,11,7),
    new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,fog:false}),24);
  shape.castShadow=true;
  shape.boundingSphere=new T.Sphere(new T.Vector3(0,.9,0),1.28);
  shape.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const refresh=movingShadows(scene,sky,shape,hunter,rope);
  const joint=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  let index=0,lastStride,lastBob,lastStance,lastSpeak,lastLamp;
  function sphere(x,y,z,a,b,c){
    joint.position.set(x,y,z);joint.scale.set(a,b,c);
    joint.updateMatrix();shape.setMatrixAt(index++,joint.matrix);joint.quaternion.identity();
  }
  function limb(x,y,z,X,Y,Z,r){
    const len=axis.set(X-x,Y-y,Z-z).length();
    joint.quaternion.setFromUnitVectors(up,axis.divideScalar(len));
    sphere((x+X)/2,(y+Y)/2,(z+Z)/2,r,r+len*.5,r);
  }
  return g=>{
    const visible=!g.hidden&&!g.travel&&g.time>0&&g.phase!=='lost';
    const moved=shape.visible!==visible||shape.rotation.y!==g.yaw||!shape.position.equals(g.player);
    shape.visible=visible;
    if(!visible){refresh(moved);return;}
    const stride=Math.min(1,g.speed/5.5);
    const call=smooth(0.,.9,g.replyAt-g.time);
    const mimic=g.phase==='night'?smooth(5.,.87,g.echoIn)*smooth(0,.57,g.echoIn):0;
    const gesture=Math.max(call,mimic);
    const pose=lastStride!==stride||lastBob!==g.bob||lastStance!==g.stance||lastSpeak!==gesture||lastLamp!==g.lamp;
    refresh(moved||pose);
    shape.rotation.y=g.yaw;shape.position.copy(g.player);
    if(!pose)return;
    lastStride=stride;lastBob=g.bob;lastStance=g.stance;lastSpeak=gesture;lastLamp=g.lamp;
    index=0;
    const bend=smooth(1.5,.90,g.stance);
    const y=Math.max(.76,g.stance),shoulder=y-.213,hip=Math.max(.32,shoulder-.492+.22*bend);
    const back=.071+.15*bend;
    sphere(0,y-.022,.018,.105,.137,.118);
    sphere(.012,y+.044,.004,.117,.077,.131);
    sphere(0,y-.025,-.099,.031,.024,.021);
    limb(0,y-.108,.047,0,shoulder,.068,.057);
    sphere(0,shoulder-.031,.093,.211,.122,.113);
    joint.rotation.x=-bend*.4;
    sphere(0,(shoulder+hip)/2,back,.177,(shoulder-hip)*.5+.117,.132);
    for(const s of [-1,1]){
      const swing=s*Math.sin(g.bob)*stride,lift=Math.max(0,-s*Math.cos(g.bob))*stride;
      const knee=hip*.56+.08*lift,kz=-.31*bend+.22*swing;
      const foot=.082+.27*lift,fz=.51*swing+.21*lift+.11*bend;
      limb(s*.087,hip,back,s*.104,knee,kz,.089);
      limb(s*.104,knee,kz,s*.103,foot,fz,.067);
      sphere(s*.103,foot-.022,fz-.049,.063,.058,.127);
      const speak=s===-1?gesture:0,lit=s===1&&g.lamp?1:0;
      const ex=s*(.204+speak*.136),ey=shoulder-.275+.226*speak,ez=.038-.151*swing-.096*speak;
      const hx=s*(.208-.152*speak),hy=T.MathUtils.lerp(shoulder-.506+.31*stride+.37*lit,y-.078,speak);
      const hz=T.MathUtils.lerp(-.081-.196*lit-.152*stride-.23*swing,-.136,speak);
      limb(s*.15,shoulder,.069,ex,ey,ez,.068);
      limb(ex,ey,ez,hx,hy,hz,.044);
      sphere(hx,hy,hz,.044,.084,.039);
      if(lit)sphere(hx,hy,hz-.057,.043,.043,.137);
    }
    shape.count=index;shape.instanceMatrix.needsUpdate=true;
  };
}

export function makeShadows(scene,space,sky,hunter,rope){
  const mat=new T.MeshBasicMaterial({map:claw(),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const boy=silhouette(scene,sky,hunter,rope);
  const strips=[-1,1].map(side=>{
    const geo=new T.PlaneGeometry(1,1,2,32);
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
    return {side,mesh,pts:geo.attributes.position};
  });
  return game=>{
    boy(game);
    const from=game.hunter.feet,to=game.player;
    const distance=flat(from,to);
    const active=game.shadow>0&&game.phase==='night'&&distance>.1;
    for(const s of strips)s.mesh.visible=active;
    if(!active)return;
    mat.opacity=.85*smooth(0,.28,game.shadow);
    const fx=(to.x-from.x)/distance, fz=(to.z-from.z)/distance;
    for(const {side,pts} of strips){
      const t=game.time*4.5+side*1.36;
      const reach=game.shadow*(distance+.7-.34*Math.sin(t));
      for(let row=32;row>=0;row--){
        const u=(32-row)/32;
        const d=reach*u;
        const bend=side*(.35+.18*Math.sin(t-9*u)*u+.13*Math.sin(u*3.4));
        for(let c=-1;c<=1;c++){
          const offset=bend+c*side*.61;
          const x=from.x+fx*d-fz*offset, z=from.z+fz*d+fx*offset;
          const y=space.level(x,z,from.y+(to.y-from.y)*u);
          pts.setXYZ(3*row+c+1,x,(Number.isFinite(y)?y:from.y)+.027,z);
        }
      }
      pts.needsUpdate=true;
    }
  };
}
