import * as T from 'three';
import {dive} from './dive.js';
import {Batch,point,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {nooks} from '../interior/nook.js';
import {damp,mix,smooth} from '../rules.js';
import {shapes} from '../armory/shapes.js';
import {glove,sleeve,thumb} from '../armory/tailor.js';

// Origin at the lip end, +Y up the stem. One continuous wall: worn, pale
// pith at the mouth, two swollen joints, a torn intake and two dark bores.
const length=.455,gripAt=.215;
function cane() {
  const b=new Batch(),sides=48;
  const rings=[
    [.054,.009,0x100904,0,-1],[.008,.009,0x392312,0,-1],[.001,.0096,0x73411e,0,-1],
    [0,.0098,0xfce3a7,0,2],[0,.012,0xffedbe,0,2],[.001,.0126,0xf7d999],[.004,.013,0xc99d5e],
    [.046,.0131,0x997c42],[.11,.0136,0x7e6d3b],[.112,.0147,0x56391a],[.114,.015,0xe6c078],
    [.118,.014,0x89652d],[.125,.0133,0xc4a450],[.16,.0135,0x988141],[.18,.0134,0x534120],
    [.25,.0136,0x59411c],[.275,.0141,0xb6934e],[.322,.0135,0x897643],[.364,.0135,0x968247],[.37,.014,0x604719],
    [.373,.0153,0xd7b778],[.38,.0155,0xebd894],[.382,.0135,0x977335],[.411,.0135,0xd7b16e],
    [.452,.014,0xf7d999,1],[length,.014,0xf5d397,1],[length,.014,0xffedbe,1,1],
    [length,.0105,0xffe7a1,1,1],[length,.0105,0x754425,1,-1],[.444,.01,0x291909,1,-1],[.38,.01,0x130e07,0,-1]
  ];
  for(let i=0;i<=sides;i++) {
    const a=i*tau/sides,c=Math.cos(a),s=Math.sin(a);
    const split=-.019*s+.002*Math.sin(7*a)+.0014*Math.cos(13*a)+(i===32?.009:i===39?.006:0);
    const grain=.97+.17*Math.sin(11*a)+.08*Math.cos(5*a)+.06*Math.sin(15*a);
    const lip=.00055*Math.sin(9*a)+.00032*Math.cos(17*a)-.0023*s;
    for(const [y,r,color,cut=0,face=0] of rings) {
      const width=r*(1+.015*Math.cos(5*a)+.009*Math.sin(13*a));
      const p=point(c*width,y+cut*split+(y<.006?lip:0),s*width);
      const n=face===1?point(0,.59,.81):face===2?point(0,-1,0):point(c,0,s).multiplyScalar(face||1);
      const j=b.pos.length/3;
      b.vertex(p,n,i/sides,y*2.4,color,face>0?1.52*grain:grain);
      if(i&&j%rings.length)b.quad(j-rings.length-1,j-rings.length,j,j-1);
    }
  }
  for(const i of [1,4,13,16,19,27,37,40]) {
    const a=i*tau/sides,c=Math.cos(a),s=Math.sin(a),y=length-.019*s;
    b.twig([point(.013*c,y-.014,.013*s),point(.014*c,y+.001,.014*s),
      point(.017*c,y+.008+.004*c,.017*s)],[.001,.0007,.00007],3,0xe8c285);
  }
  // A loose ribbon of sheath at the top joint. It stays with the same end
  // through the turn, even when the aperture is seen edge on.
  b.twig([point(-.01,.373,0),point(-.025,.397,.003),point(-.056,.413,.005),point(-.083,.415,.001),point(-.107,.396,-.01)],
    [.005,.006,.004,.002,.0002],6,0xc8ae63);
  b.twig([point(-.025,.396,.003),point(-.044,.414,.01),point(-.064,.437,.01)],[.002,.002,.0002],4,0xf5d191);
  b.twig([point(.011,.394,0),point(.021,.443,.006),point(.019,.466,.008)],[.002,.0015,.0001],5,0xd8a64e);
  return b.geometry();
}

// Refract only the submerged length, in the physical eye's frame. The cuff
// and reed share the same distortion and travelling strip of reflected sky.
function wet(material,weather,straw=false) {
  const hook=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(straw?'/cane':'/soaked');
  material.onBeforeCompile=function(shader,renderer){
    hook.call(this,shader,renderer);
    shader.uniforms.pondClock=weather.time;shader.uniforms.pondEye=weather.eye;
    const common='uniform float pondClock;uniform vec3 pondEye;varying vec3 pondAt;\n';
    shader.vertexShader=common+shader.vertexShader.replace('#include <project_vertex>',`
      pondAt=(modelMatrix*vec4(transformed,1.)).xyz;
      float h=pondAt.y-(${waterY}),above=smoothstep(-.035,.035,pondEye.y-(${waterY}));
      float through=mix(max(0.,h),max(0.,-h),above);
      vec2 p=pondAt.xz-pondEye.xz;
      vec2 wobble=sin(p*41.+p.yx*15.+pondClock*vec2(4.,-3.3));
      vec3 apparent=pondAt;
      apparent.y+=above*min(.062,through*.29);
      apparent.xz+=smoothstep(0.,.066,through)*(.004*wobble+.042*p*(2.*above-1.));
      vec4 mvPosition=viewMatrix*vec4(apparent,1.);
      gl_Position=projectionMatrix*mvPosition;`);
    shader.fragmentShader=common+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 pn=(vec4(normal,0.)*viewMatrix).xyz;
      float h=pondAt.y-(${waterY}),soaked=1.-smoothstep(-.01,.032,h);
      float surface=exp(-410.*abs(h));
      float ridge=sin(pondAt.x*27.+pondClock*3.+2.2*sin(pondAt.z*16.-pondClock));
      float pondStrip=pow(max(0.,pn.y*.72+.28),4.)*(.36+.64*smoothstep(-.9,.86,ridge));
      float pondEdge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      ${straw?`
      float grain=1.-smoothstep(.004,.024,fwidth(vMapUv.x));
      float ribs=sin(188.5*vMapUv.x+.47*sin(vMapUv.y*25.));
      vec3 fibre=vColor.rgb*(.38+.62*diffuseColor.rgb);
      outgoingLight+=fibre*(.19+.36*max(0.,dot(pn,vec3(-.61,.69,.39))));
      outgoingLight*=1.+grain*(.13*ribs+.09*sin(339.3*vMapUv.x));`:`
      outgoingLight+=vColor.rgb*(.055+.39*max(0.,pn.y));`}
      outgoingLight*=mix(vec3(1.),vec3(.58,.85,.89),soaked);
      outgoingLight+=vec3(.083,.152,.19)*(pondStrip+pondEdge*.66+surface*1.15)*(.48+.52*soaked);
      ${straw?`
      // The damp pith absorbs almost all the light inside the sleeve.
      outgoingLight*=smoothstep(.004,.135,vColor.r);
      float shadow=max(smoothstep(.012,.11,vMapUv.y),smoothstep(.126,.173,distance(pondEye,pondAt)));
      outgoingLight*=.12+.88*shadow;`:''}
      #include <opaque_fragment>`);
  };
  return material;
}

// Same glove pattern, indigo cuff and seams as the paper and the gun. The
// knuckles arc round the far side, the thumb opposes them on the near side.
function grasp(gear,weather){
  const fabric=source=>{
    const m=source.clone();Object.assign(m.defines,source.defines);
    m.onBeforeCompile=source.onBeforeCompile;
    m.customProgramCacheKey=source.customProgramCacheKey;
    return wet(m,weather);
  };
  const mats={leather:fabric(gear.leather),linen:fabric(gear.linen)};
  const hand=shapes(mats,({put})=>{
    const axis=[0,1,0],wrist=sleeve(put,[70,-46,47],[.59,-.79,.13],axis,430);
    const fingers=[];
    for(let i=0;i<4;i++){
      const y=[-28,-10,9,28][i],r=[8.2,9.3,9.7,9.5][i],short=i===0?6:0;
      fingers.push([[30,y,-8+short,r,11],[19,y+1,-20+short*.4,r,10],[0,y+1,-23,r*.96,9.6],
        [-16,y,-16,r*.92,9.2],[-22,y-2,-1-short*.5,r*.89,8.7],[-17,y-4,13-short,r*.83,8.3]]);
    }
    const palm=glove(put,wrist,axis,[[59,-32,37,32,22],[46,-17,25,37,19],[36,-5,13,39,16],[33,0,2,38,15]],fingers);
    thumb(put,[[63,-30,42,13,13],[50,-13,38,20,20],[35,3,34,19,19],[22,17,29,15,15],
      [9,25,25,12.7,12],[-6,29,23,11.5,11],[-15,28,17,10.5,10]],[0,1,0],-.52,palm);
  });
  // Spread the distal pads, not the stitched webs. Bring the thumb over
  // the index last and squeeze again just before breaking the surface.
  const leather=hand.children.find(m=>m.material===mats.leather);
  const g=leather.geometry,p=g.attributes.position;
  const open=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const pad=smooth(25,-12,x),thumb=smooth(12,22,z)*smooth(8,25,y);
    open.setXYZ(i,-11*pad,thumb*pad*8,pad*(thumb*35-14));
  }
  g.morphTargetsRelative=true;g.morphAttributes.position=[open];leather.updateMorphTargets();
  hand.scale.setScalar(.001);
  return {hand,fingers:leather.morphTargetInfluences};
}

function suspended(group) {
  const foam=new T.MeshPhongMaterial({color:0x94bfc4,transparent:true,depthWrite:false,shininess:88});
  foam.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),1.72);
      float glint=pow(max(0.,dot(normal,vec3(-.36,.74,.566))),20.);
      diffuseColor.a=.08+rim*.83+glint*.81;
      outgoingLight+=vec3(.09,.17,.21)*rim+vec3(.7,.83,.94)*glint;
      #include <opaque_fragment>`);
  };
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,8),foam,32);
  const silt=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0x91ac98,transparent:true,opacity:.51,depthWrite:false}),216);
  const r=random(718),m=new T.Matrix4(),dust=[];
  for(let i=0;i<silt.count;i++) {
    const a=r(0,tau),d=r(.24,1.56);
    dust.push({x:d*Math.sin(a),z:-d*Math.cos(a),y:r(-.59,-.04),size:r(.0006,.0026)});
  }
  group.add(bubbles,silt);
  bubbles.frustumCulled=silt.frustumCulled=false;
  bubbles.visible=silt.visible=false;
  bubbles.renderOrder=4;
  let start=-10,depth=0;
  return (h,view,centre)=>{
    const {time,dip}=view;
    // Air trapped in the cuff breaks free once. Subsequent breaths leave
    // through the top of the reed; holding still must not spawn a bubble jet.
    if(!h||dip<.04)start=-10;
    else if(depth<=.095&&dip>.095){
      start=time;
      bubbles.position.lerpVectors(view.eye,centre,.58);bubbles.position.y=waterY;
      bubbles.rotation.y=h.stem.rotation.y;
    }
    depth=dip;
    silt.visible=!!h&&depth>.075;
    const age=view.grip?view.gripAge:time-start;
    if(view.grip){
      // Entrained air follows the plunging hand, not the reed pickup.
      // Even a diver holding his breath without a tube sees the burst.
      bubbles.position.copy(view.grip);
      bubbles.position.y=Math.min(waterY-.006,view.grip.y);
    }
    bubbles.visible=age>=0&&age<1;
    if(silt.visible) {
      silt.material.opacity=.51*smooth(.075,.15,depth);
      silt.position.set(h.x,waterY,h.z);
      for(let i=0;i<dust.length;i++) {
        const {x,y,z,size}=dust[i];
        m.makeScale(size*1.6,size*.76,size).setPosition(x+.085*Math.sin(time*.34+z*5),y+.027*Math.sin(i+time*.91),z);
        silt.setMatrixAt(i,m);
      }
      silt.instanceMatrix.needsUpdate=true;
    }
    if(!bubbles.visible)return;
    for(let i=0;i<bubbles.count;i++) {
      if(view.grip){
        const f=(age-.029-.19*(.5+.5*Math.cos(i*3.1)))*2.1;
        const s=(.006+.0038*Math.sin(i*5+.7))*smooth(0,.1,f)*smooth(1,.78,f);
        const a=i*2.4+f,spread=.071+.045*Math.sin(1.9*i)+.119*f;
        m.makeScale(s,s*(1+.2*Math.cos(i+f*19)),s).setPosition(
          Math.sin(a)*spread,Math.min(waterY-bubbles.position.y-s,f*.202),Math.cos(a)*spread);
        bubbles.setMatrixAt(i,m);
        continue;
      }
      const f=age*(1.32+.32*Math.sin(i))+.18*Math.cos(i*2.7);
      const s=(.0039+.0028*Math.sin(i*5+.7)+.0017*f*f)*smooth(0,.14,f)*smooth(1,.96,f);
      const spread=.069+f*.056;
      m.makeScale(s,s*(.89+.09*Math.sin(f*18+i)),s).setPosition(Math.sin(i*4.49+f*1.4)*spread,(f-1)*.242-.007,.8*spread*Math.cos(i+f*2));
      bubbles.setMatrixAt(i,m);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  };
}

export function reeds(group,mat,hides) {
  const material=wet(new T.MeshStandardMaterial({map:mat.wood.map,roughness:.32,vertexColors:true,side:T.DoubleSide}),mat.weather,true);
  const geometry=cane(),drift=suspended(group),inside=nooks(group),below=dive(group,hides,mat.weather);
  function rest(h) {
    h.stem.position.copy(h.reed);h.stem.position.y-=length;
    h.stem.rotation.set(0,h.angle,0,'YXZ');
  }
  for(const h of hides) {
    h.angle=h.yaw-h.side*.702;
    h.stem=new T.Mesh(geometry,material);
    h.stem.receiveShadow=true;
    rest(h);group.add(h.stem);
  }
  let active=null,picked=null,hand,fingers,last=0,breathing=0;
  const base=point(),centre=point(),axis=point(),contact={centre,pulse:0};
  return view=>{
    inside(view);
    const h=hides.find(o=>o.id===view.hide);
    const {time,dip,tube,holding,forward,eye}=view;
    const dt=Math.max(0,time-last);last=time;
    if(active!==h||!tube&&picked!==null) {
      if(active&&picked!==null)rest(active);
      if(hand)hand.visible=false;
      active=h;picked=null;breathing=0;
    }
    if(!h){drift(null,view);below(view,null);return}
    const {stem,side}=h;
    let pulse=0;
    if(tube) {
      if(!hand){({hand,fingers}=grasp(view.gear,mat.weather));group.add(hand);}
      if(picked===null)picked=time;
      const t=time-picked,reach=smooth(0,.18,t),lift=smooth(.14,.58,t),seal=smooth(.70,1.08,t);
      const dive=smooth(0,.31,dip);
      breathing=damp(breathing,holding?0:1,holding?14:6,dt);
      const breath=breathing*Math.sin(2.71*t+.24*Math.sin(4.3*t));
      // The mouth follows a small turn; the far end stays out to the side.
      // The projected heading is continuous even looking straight up or back.
      const turn=forward.dot(h.right);
      const yaw=mix(h.angle,h.yaw-side*(.425+.13*dive+.018*breath)-.31*turn,lift);
      const tilt=lift*1.36-seal*(.24+.47*dive+.019*breath);
      const distance=mix(.184,.061,seal),drop=mix(.032,.104,seal);
      base.set(-distance*Math.sin(yaw),-drop+.004*breath,-distance*Math.cos(yaw)).add(eye);
      base.addScaledVector(h.right,seal*(.012*turn-.029*side));
      base.addScaledVector(h.forward,seal*.032*Math.min(0,forward.y));
      stem.position.copy(h.reed);stem.position.y-=length;
      stem.position.lerp(base,lift);
      stem.rotation.set(-tilt,yaw,side*.09*Math.sin(Math.PI*lift),'YXZ');
      if(view.grip){
        const jerk=smooth(.035,.13,view.gripAge)-.41*smooth(.18,.43,view.gripAge);
        stem.rotateZ(-side*.39*jerk);
        stem.position.addScaledVector(h.right,.043*jerk*side);
        stem.position.y-=.035*jerk;
      }
      hand.visible=true;
      fingers[0]=1-smooth(.085,.22,t)+.25*(1-seal)*lift+.035*breathing*(1+breath);
      hand.position.set(side*.089*(1-reach),gripAt-.24*(1-reach),.068*(1-reach)).applyQuaternion(stem.quaternion).add(stem.position);
      hand.quaternion.copy(stem.quaternion);hand.rotateY(side*(.05+.36*lift+.19*(1-reach)));
      hand.scale.x=side*.001;
      pulse=4*lift*(1-lift)+seal*breathing*(.18+.14*Math.sin(t*2.71));
    }
    // The ray can miss altogether while the cane clears the surface.
    axis.set(0,1,0).applyQuaternion(stem.quaternion);
    const crossing=(waterY-stem.position.y)/axis.y;
    centre.copy(stem.position).addScaledVector(axis,T.MathUtils.clamp(crossing,0,length));
    centre.y=waterY;
    if(crossing<0||crossing>length)pulse=0;
    drift(h,view,centre);below(view,h,centre,pulse,axis);
    contact.pulse=pulse;
    return contact;
  };
}
