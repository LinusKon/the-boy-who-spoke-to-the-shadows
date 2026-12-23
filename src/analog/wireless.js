import * as T from 'three';
import {Bench,circle,levels,milled,plate,polygon,rounded} from './bench.js';
import {coat,grain,under} from './matter.js';
import {keys,scale} from './prints.js';
import {smooth,songTime,station} from '../rules.js';

// A four-band portable from around 1970: leathercloth over a wooden sleeve,
// drawn aluminium, a slide-rule dial. Millimetres; the set stands on y=0.
const {smooth:plain,stipple,hide,brushed,lit,mesh}=grain;
const cloth=coat(0x2b1a12,.6,0,hide,1,under.cloth),alloy=coat(0xc2b595,.42,.52,brushed,1);
const chrome=coat(0xc4c1b8,.17,1,plain,1,under.brass),spun=coat(0xc9bfa9,.3,1,brushed,.9);
const black=coat(0x110f0e,.41,0,stipple,.7),matt=coat(0x0b0a09,.83,0,stipple,1),rubber=coat(0x100e0d,.9);
const ivory=coat(0xc9b98f,.34,0,stipple,.25),brass=coat(0x9b7437,.36,1),wax=coat(0xe0c65a,.55);
const window={x:0,y:157,w:292,h:44},grille={x:-46,y:73,w:188,h:102},tuner=[103,88],needle=[125,139.4];
const first=-37,HALF=Math.PI/2;

// The handle is a chromed bail with a moulded grip. The palm has polished
// its crown; the two ends still have their mould texture.
function bail(b){
  const flat=rounded(3.1,9,1.2,0,0,3),span=[];
  for(const s of [-1,1]){
    b.draw([[s*162.6,143,0],[s*162.8,176,0],[s*162.2,212,0],[s*157,230,0],[s*143,237.5,0],[s*119,238.2,0],[s*102,238.3,0]],
      flat,chrome,{up:[0,0,1],steps:34,wear:(u,x)=>.35+.3*Math.abs(x)});
    b.at(s*161,143,0,()=>{
      b.turn(0,0,0,[[12,-2.2],[12,2.6],[11,3.8],[8.4,3.9],[7.9,5.6],[7,6.3]],chrome,{sides:30,front:true});
      b.at(0,0,6.3,()=>b.sweep(polygon([-5.4,-.8],[5.4,-.8],[5.4,.8],[-5.4,.8]),[[0,.2],[0,.12]],{...matt,color:black.color},{front:true}),0,0,.7*s);
    },0,s*HALF,0);
  }
  for(let i=0;i<=16;i++){const u=i/8-1;span.push([u*108,238.6+1.9*(1-u*u),0,1-.16*u**10+(i>3&&i<13?.028*Math.cos(i*Math.PI):0)]);}
  const grip=rounded(11.4,15.6,4.6,0,0,4);
  b.draw(span,grip,black,{up:[0,0,1],steps:64,caps:true,wear:(u,x)=>.86*Math.max(0,x)*(1-(2*u-1)**4)});
}
function whip(b){
  b.at(141,191,-29,()=>{
    b.slab(0,4,-7,15,9,14,2.2,chrome);
    b.turn(0,7,-8.2,[[4.3,0],[4.3,16.4]],brass,{sides:18,front:true,back:true});
    b.at(0,7,0,()=>{
      // Seven drawn tubes. Two have never quite straightened out again.
      let x=0,y=0,lean=0;
      [[3.5,43],[3.05,49],[2.6,50],[2.18,51],[1.78,52],[1.4,53],[1.05,46]].forEach(([r,l],i)=>{
        lean+=[0,0,0,0,.062,.036,-.021][i];
        b.at(x,y,0,()=>b.turn(0,0,0,[[r,-1],[r,l-2.4],[r+.16,l-1.8],[r*.8,l-.3],[r*.7,l]],chrome,{sides:14,front:true,wear:.7}),-HALF,lean);
        x+=l*Math.sin(lean);y+=l*Math.cos(lean);
      });
      b.at(x,y,0,()=>b.turn(0,0,0,[[1.2,-1],[2.3,.2],[2.5,1.4],[2.1,2.7],[1.1,3.3]],chrome,{sides:14,front:true}),-HALF);
    },0,0,-.38);
  });
}
function meterNeedle(c){
  const b=new Bench();
  b.sweep(polygon([-.42,-4],[.42,-4],[.16,29],[-.16,29]),[[0,0],[0,.35]],c,{front:true,wear:0});
  b.turn(0,0,-.5,[[2.6,0],[2.6,1.6],[2,2.1]],matt,{sides:18,front:true});
  return b;
}
function cursor(){
  const b=new Bench(),red=coat(0xb5160c,.38,0,plain,1,under.steel);
  b.sweep(polygon([-.62,-20.6],[.62,-20.6],[.62,21],[-.62,21]),[[0,0],[0,.7],[.2,.95]],red,{front:true,wear:.35});
  return b;
}
function dial(){
  const b=new Bench();
  b.turn(0,0,0,[[31.4,0],[31.4,1.6],[30.6,2.4],[28.6,2.5]],chrome,{sides:64});
  b.sweep(milled(28.8,92,.95),[[0,2.2],[0,14.6],[.9,15.7],[2.1,16.1]],black,{wear:.95});
  b.turn(0,0,0,[[26.8,16.1],[26,16.6],[24.9,16.2],[24.7,15.1]],chrome,{sides:64});
  // A turned insert with a shallow well for one finger.
  const dish=[];
  for(let i=0;i<=7;i++){const r=24.8-i*3.54;dish.push([r,15.2+.52*Math.cos(i*.45)]);}
  b.turn(0,0,0,dish,spun,{sides:64,wear:0});
  b.turn(0,14.6,15.3,[[6.9,-.4],[6.6,.5],[6,.7],[5.2,.35],[3.2,.12],[.01,.06]],{...spun,rough:.24},{sides:28,wear:.5});
  return b;
}
function smallKnob(b,x,y,turn){
  b.at(x,y,37.6,()=>{
    b.turn(0,0,0,[[12.9,0],[12.9,.8],[12.2,1.3]],chrome,{sides:36});
    b.sweep(milled(11.5,36,.7),[[0,1],[.5,11.4],[1.1,12.3],[2,12.5]],black);
    b.turn(0,0,0,[[9.5,12.5],[9.2,12.9],[.01,12.6]],spun,{sides:36,wear:.4});
    b.sweep(polygon([-.5,4.6],[.5,4.6],[.5,11],[-.5,11]),[[0,12.4],[.1,13]],{...black,kind:plain},{front:true,wear:0});
  },0,0,turn);
}
function cabinet(art){
  const b=new Bench();
  const sleeve=rounded(318,190.4,13.5,0,98.8,9);
  b.sweep(sleeve,[[7,-39],[7,-44],[4.8,-45.8],[2,-45.5],[.4,-43.6],[0,-41],[0,35.4],[.5,38.4],[2.2,40.5],[4.6,40.6],[6,38.8],[6.2,33]],cloth,{crease:.55,wear:.98});
  const rim=rounded(305,177.4,8,0,98.8,7);
  b.sweep(rim,[[0,34],[0,40.8],[.45,42.1],[1.5,42.8],[2.6,42.1],[3,40.6],[3,35.5]],chrome,{crease:.4,wear:.75});
  const pane=rounded(window.w+3,window.h+3,3.2,window.x,window.y,4),opening=rounded(grille.w,grille.h,3.4,grille.x,grille.y,4);
  b.face(plate(rounded(299.2,171.6,5.2,0,98.8),pane,opening),37.6,alloy);
  b.sweep(opening,[[-.01,37.6],[.55,37.2],[.7,34]],alloy,{wear:.8});
  b.sweep(rounded(window.w+7.4,window.h+7.4,5.2,window.x,window.y,5),[[0,37.5],[0,38.8],[.6,39.7],[1.6,39.9],[2.2,39.4],[2.3,37],[2.3,29]],chrome,{crease:.4,wear:.6});
  // Scale, its black throat and the little wall before the meter.
  b.face(plate(rounded(window.w,window.h,.4,window.x,window.y,1)),29.6,coat(0xffffff,.62,0,lit),art.dial);
  b.sweep(rounded(window.w,window.h,1.4,window.x,window.y,3),[[0,37.4],[0,29.4]],matt);
  b.slab(102.6,window.y,29.4,2.2,window.h,6.4,.3,matt);
  // Sheet, pressed out a little by its frame and dented by some hard corner.
  const dent=(x,y)=>34.7+1.7*(1-(x/94)**4)*(1-(y/51)**4)-1.55*Math.exp(-((x+47)**2+(y-25)**2)/74)-.7*Math.exp(-((x-71)**2+(y+31)**2)/31);
  b.at(grille.x,grille.y,0,()=>{
    const flat=(u,v)=>[grille.w*(u-.5),grille.h*(v-.5)];
    b.patch(40,24,(u,v)=>{const [x,y]=flat(u,v);return [x,y,dent(x,y)];},{...alloy,kind:mesh,rough:.43},{uv:flat});
  });
  b.face(plate(rounded(75,75,.4,...tuner,1),circle(27,40,...tuner)),37.66,alloy,art.tuning);
  for(const [x,name,turn] of [[82,'volume',-1.2],[125,'tone',.55]]){
    b.face(plate(rounded(36,36,.4,x,32,1)),37.66,alloy,art[name]);smallKnob(b,x,32,turn);
  }
  for(const s of [-1,1])for(const y of [18.6,127])b.screw(s*145.3,y,37.6,1.9,chrome,s+y);
  // Band keys in a tray on top. FM is down and stays down.
  b.at(-62,194,10,()=>{
    b.sweep(rounded(128,22,3.4,0,0,4),[[0,-.4],[0,2],[.7,2.8],[1.9,2.9],[2.4,2.2],[2.5,.5]],chrome,{crease:.4});
    b.face(plate(rounded(123.4,17.4,1,0,0,2)),.5,matt);
    keys.forEach((_,i)=>{
      const down=i===1,h=down?3.3:6.7;
      b.at(-48+i*24,0,.4,()=>{
        b.sweep(rounded(22.4,15.4,1.6,0,0,3),[[-.35,0],[0,h-1.5],[.45,h-.45],[1.5,h]],i?ivory:{...ivory,color:new T.Color(0x9e3b22)},{front:true,wear:.62});
        b.face(plate(rounded(20,11,.4,0,0,1)),h+.05,i?ivory:{...ivory,color:new T.Color(0x9e3b22)},art.keys[i]);
      });
    });
  },-HALF);
  bail(b);
  // Rear moulding, its louvres and the battery hatch.
  b.at(0,98.8,-43.2,()=>{
    const slots=[];
    for(let i=0;i<9;i++)for(const s of [-1,1])slots.push(rounded(82,3.2,1.6,s*62,64-i*7.2,3));
    b.face(plate(rounded(302,175,7),...slots),0,black);
    for(const slot of slots)b.sweep(slot,[[0,0],[.3,-3.4]],black,{wear:.4});
    b.face(plate(rounded(260,72,2,0,35)),-3.5,{...matt,color:new T.Color(0x040303)});
    b.face(plate(rounded(153.4,59.4,2,-58,-48,3)),.06,matt);
    b.slab(-58,-48,0,152,58,1.7,1.4,black);
    for(let i=0;i<5;i++)b.slab(-58+(i-2)*4.2,-73,1.5,1.7,5,.9,.5,black);
    b.sweep(rounded(17,9,3,-58,-26),[[0,1.6],[.5,.6]],black);
    b.face(plate(rounded(74,42.3,.5,84,-48,1)),.12,coat(0xffffff,.55),art.back);
    for(const s of [-1,1])for(const y of [-78,78])b.screw(s*141,y,0,3.1,chrome,s*y);
  },0,Math.PI);
  b.at(159,62,-18,()=>{
    b.slab(0,0,-.2,17,50,1,.6,chrome);
    for(const y of [-14,3]){
      b.turn(0,y,.8,[[4.6,0],[4.6,1.4],[3.8,1.9],[2.9,1.6],[2.6,-.4]],chrome,{sides:22});
      b.turn(0,y,.9,[[2.7,.1]],matt,{sides:16,front:true});
    }
    b.turn(0,17,.8,[[3.4,0],[3.4,4],[2.9,4.6]],brass,{sides:18,front:true});
  },0,HALF);
  whip(b);
  for(const x of [-128,128])for(const z of [-31,25])
    b.at(x,3.9,z,()=>b.turn(0,0,0,[[8,0],[7.6,2.8],[6.4,3.9]],rubber,{sides:20,front:true}),HALF);
  // Somebody marked his station in china pencil, on the glass.
  b.draw([[first-.5,172.6,38.9,.6],[first+.1,168,38.95],[first-.2,163.8,38.95],[first+.3,160.9,38.9,.4]],rounded(1.5,.5,.24,0,0,2),wax,{up:[0,0,1],steps:9});
  return b;
}
function glass(){
  const b=new Bench();
  b.sweep(rounded(window.w+2.6,window.h+2.6,3,window.x,window.y,4),[[0,37.2],[0,38.2],[.6,38.7]],coat(0xb6b2a2,.09,.035,0,.85),{front:true,wear:.35});
  return b;
}
function distant(art){
  const b=new Bench();
  b.sweep(rounded(318,194,13,0,97,2),[[1,-45],[0,-43],[0,38],[3,40.6]],cloth,{front:true,back:true});
  b.face(plate(rounded(299,172,5,0,98.8,1)),41,alloy);
  b.face(plate(rounded(grille.w,grille.h,3,grille.x,grille.y,1)),41.4,{...alloy,kind:mesh});
  b.face(plate(rounded(window.w,window.h,.4,window.x,window.y,1)),41.6,coat(0xffffff,.62,0,lit),art.dial);
  b.turn(tuner[0],tuner[1],40,[[29,0],[28,16]],black,{sides:14,front:true});
  b.at(0,233,0,()=>b.slab(0,0,-6,322,11,12,2,black));
  for(const s of [-1,1])b.slab(s*160,185,-3,4,92,6,1,chrome);
  b.at(141,196,-29,()=>b.draw([[0,0,0],[70,165,0],[136,309,0]],circle(2.2,5),chrome,{steps:2}));
  return b;
}

export function makeWireless(scene,finish,art){
  const {wireless:body,clear,power,dial:strip,cabinet:home}=finish;
  const near=new T.Group(),set=levels(near,distant(art).mesh(body),6.2);
  strip.value.set(window.x-20,window.y,window.w-52,window.h);
  const fixed=cabinet(art).mesh(body),knob=dial().mesh(body),pointer=cursor().mesh(body,false),
    hand=meterNeedle(coat(0x130d09,.5)).mesh(body,false),pane=glass().mesh(clear,false);
  knob.position.set(tuner[0]*.001,tuner[1]*.001,.0377);
  pointer.position.set(0,window.y*.001,.0326);hand.position.set(needle[0]*.001,needle[1]*.001,.0312);
  pane.renderOrder=3;
  near.add(fixed,knob,pointer,hand,pane);
  // Lamplight on the boards: scale what is already lit there, never add fog.
  const pool=new T.Mesh(new T.PlaneGeometry(.44,.21),new T.ShaderMaterial({uniforms:{power},transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,
    vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 p;uniform float power;void main(){
      // Horizontal irradiance under a lit strip 157 mm up, at its foot.
      float z=.105-p.y,x=max(0.,abs(p.x)-.11),d=z*z+x*x+.0246;
      float e=z*.157/(d*d)*.012;
      vec2 edge=smoothstep(vec2(0.),vec2(.05,.03),vec2(.22,.105)-abs(p));
      gl_FragColor=vec4(vec3(1.,.55,.2)*e*power*edge.x*edge.y,1.);
    }`}));
  pool.rotation.x=-HALF;pool.position.set(0,.0012,.147);pool.renderOrder=2;near.add(pool);
  set.position.copy(station);set.rotation.y=1.42;scene.add(set);
  set.updateMatrixWorld();home.value.copy(set.matrixWorld).invert();
  let swing=0,past=0;
  return game=>{
    set.visible=game.eye.distanceToSquared(set.position)<37**2;
    if(!set.visible)return;
    const t=songTime(game),drift=smooth(station.lost,station.off,t);
    // The cord drives cursor and tuning shaft together, whoever turns it.
    const x=first+129*drift+6*drift*(1-drift)*Math.sin(63*t);
    pointer.position.x=x*.001;knob.rotation.z=-(x-first)/12.9;
    const flutter=drift>0&&drift<1?.83+.17*Math.sin(41*t)*Math.sin(17.3*t):1;
    power.value=(1-drift)*1.9*flutter;pool.visible=power.value>.004;
    // Carrier strength, not loudness; the coil lags and falls back on its stop.
    const off=Math.max(0,1-1.7*drift),level=off*(.71+.022*Math.sin(1.7*t)+.013*Math.sin(5.1*t+1))+.09*drift*(1-drift)*Math.sin(29*t);
    const dt=Math.min(.1,Math.max(0,t-past));
    swing=t<past||t-past>.5?level:swing+(level-swing)*(1-Math.exp(-9*dt));past=t;
    hand.rotation.z=.62-1.24*Math.max(0,Math.min(1,swing));
  };
}
