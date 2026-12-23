import * as T from 'three';
import {flat, smooth} from './rules.js';
import {movingShadows} from './sunlight.js';
import {boyRig} from './silhouette.js';

const risen=new Set(['dawn','morning','won','lost']);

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

// The boy opens his hand, then drops it. The shadow doesn't. Later in
// the night it sometimes cups its mouth even before the voice calls.
function silhouette(scene,sky,hunter,rope,gear){
  const {body,pose,show}=boyRig(scene,gear);
  const {prepare,refresh}=movingShadows(scene,sky,body,hunter,rope);
  let lastStride,lastBob,lastStance,lastRaise,lastCup,lastSpeech,lastLamp,lastReach;
  function update(g,xr){
    // The boy who walks out into the morning doesn't cast one.
    const visible=!g.hidden&&!g.travel&&g.time>0&&!risen.has(g.phase);
    const moved=body.visible!==visible||body.rotation.y!==g.yaw||!body.position.equals(g.player);
    body.visible=visible;
    if(!visible){show(g,0);refresh(moved);return;}
    body.rotation.y=g.yaw;body.position.copy(g.player);
    const stride=Math.min(1,g.speed/5.5);
    const t=g.callAt<0?-1:g.time-g.callAt;
    const lift=smooth(.02,.73,t),release=smooth(4.02,3.47,t);
    const mimic=g.phase==='night'?smooth(4.1,3.36,g.echoIn)*smooth(0,.66,g.echoIn):0;
    const raise=Math.max(lift*release,mimic);
    const cup=Math.max(smooth(1.95,2.7,t)*release,mimic*smooth(2.98,2.27,g.echoIn));
    const speech=cup*(.52+.32*Math.sin(g.time*18)+.16*Math.sin(g.time*31));
    // Don't put an untracked hand in the headset or over the letter.
    const reach=.51+.38*smooth(.22,.96,g.shoulder);
    show(g,!xr&&!g.reading&&!g.building&&!g.gun.out?lift*smooth(1.8,1.17,t):0,reach,stride);
    const changed=lastStride!==stride||lastBob!==g.bob||lastStance!==g.stance||lastRaise!==raise||
      lastCup!==cup||lastSpeech!==speech||lastLamp!==g.lamp||raise&&lastReach!==reach;
    refresh(moved||changed);
    if(!changed)return;
    lastStride=stride;lastBob=g.bob;lastStance=g.stance;lastRaise=raise;lastCup=cup;lastSpeech=speech;lastLamp=g.lamp;
    lastReach=reach;
    pose(g,stride,raise,cup,speech,reach);
  }
  return {prepare,update};
}

export function makeShadows(scene,space,sky,hunter,rope,gear){
  const mat=new T.MeshBasicMaterial({map:claw(),transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const boy=silhouette(scene,sky,hunter,rope,gear);
  const strips=[-1,1].map(side=>{
    const geo=new T.PlaneGeometry(1,1,2,32);
    const mesh=new T.Mesh(geo,mat);mesh.frustumCulled=false;scene.add(mesh);
    return {side,mesh,pts:geo.attributes.position};
  });
  function update(game,xr){
    boy.update(game,xr);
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
  }
  return {prepare:boy.prepare,update};
}
