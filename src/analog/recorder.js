import * as T from 'three';
import {Bench,circle,milled,plate,rounded} from './bench.js';
import {coat,grain,under} from './matter.js';
import {hubs,hubY,reel,shell,sticker} from './cassette.js';
import {buttons} from './prints.js';

// The flat portable with piano keys, 160 x 278 x 60 mm. Drawn from above in
// XY, keys towards -Y, then laid on its feet.
const {smooth:plain,stipple,brushed}=grain,HALF=Math.PI/2,TAU=Math.PI*2;
const casing=coat(0x1a1918,.47,0,stipple,.9),dark=coat(0x070606,.92),alloy=coat(0xaaa59a,.36,1,brushed,1);
const chrome=coat(0xc2bfb6,.18,1,plain,1,under.brass),keycap=coat(0x161514,.36,0,stipple,.35),cloth=coat(0x15110e,.97);
const door={x:-9,y:-43,w:124,h:84},tape=[-9,-44,47.4],speeds=[47.6/21.4,47.6/16.8];
const keyAt=i=>-57.5+i*23;

function key(b,i,name,art){
  const c=name==='rec'?{...keycap,color:new T.Color(0x7d1d12)}:keycap;
  b.sweep(rounded(21.6,27,1.8,0,0,3),[[-.5,0],[0,9.6],[.5,11],[1.8,11.6]],c,{front:true,wear:.8});
  // A chromed strip along the finger edge, thinned by years of thumbs.
  b.at(0,-13.6,8.7,()=>b.slab(0,0,-.2,20.6,2.7,.75,.3,chrome),HALF);
  b.face(plate(rounded(19,10.4,.4,0,2.6,1)),11.66,c,art.buttons[i]);
}
function drum(b,art,shown){
  // Ten flats. The one uppermost is what the window shows.
  const r=8.4,w=2*r*Math.tan(Math.PI/10);
  for(let i=0;i<10;i++)b.at(0,0,0,()=>b.face(plate(rounded(4.7,w,.05,0,0,1)),r,coat(0xffffff,.6),art.digits[(shown+i)%10]),i*Math.PI/5);
}
function chassis(b,art){
  const out=rounded(160,250,10,0,-13,6);
  b.sweep(out,[[3,2],[.8,2.8],[0,5],[0,28.6],[.7,29.2],[.7,29.9],[0,30.5],[0,49],[.8,51.8],[2.6,53.6],[5,54]],casing,{back:true,wear:.95,crease:.6});
  const slots=[];
  for(let i=0;i<11;i++)for(const s of [-1,1])slots.push(rounded(63,3.5,1.75,s*34.2,26.5+i*6.7,3));
  const well=rounded(door.w+2,door.h+2,3.4,door.x,door.y,3),tray=rounded(141,31,2.4,0,-115,3);
  const window=rounded(17.4,8.4,1,64.6,-13,2),mic=[0,1,2,3,4].map(i=>circle(.95,10,-67+i*3.4,17));
  b.face(plate(rounded(150,240,5.4,0,-13,5),well,tray,rounded(142,84,3,0,60,3)),54,casing);
  // Drawn plate over the speaker, let into the moulding and screwed down.
  const panel=rounded(142,84,3,0,60,4);
  b.sweep(panel,[[-.02,53.8],[.1,54.7],[.7,55.1]],alloy,{wear:.7});
  b.face(plate(rounded(140.6,82.6,2.4,0,60,4),...slots),55.1,alloy);
  for(const s of slots)b.sweep(s,[[-.2,55.1],[0,54.8],[0,52]],alloy,{wear:.6});
  b.face(plate(rounded(138,78,2,0,60)),51.4,cloth);
  for(const s of [-1,1])for(const y of [21.6,98.4])b.screw(s*67.4,y,55.1,1.6,chrome,s*y);
  b.sweep(well,[[0,54],[0,38]],casing,{wear:.5});b.face(plate(well),38.4,dark);
  b.sweep(tray,[[-.4,54],[0,53.6],[0,41]],casing,{wear:.7});b.face(plate(tray),41.6,dark);
  // Counter glass, its reset, the microphone and the small lamp.
  b.sweep(rounded(20.4,11.4,1.8,64.6,-13,3),[[0,53.8],[0,54.9],[.5,55.4],[1.5,55.2],[1.6,53.4]],chrome,{crease:.4,wear:.5});
  b.face(plate(window),54.06,dark);
  b.at(59.2,-13,46.9,()=>drum(b,art,0));b.at(64.6,-13,46.9,()=>drum(b,art,3));
  b.turn(64.6,-28,54,[[3.2,0],[3.2,1.6],[2.7,2.1]],keycap,{sides:20,front:true});
  b.turn(64.6,-50,54,[[3.6,0],[3.6,.9],[3,1.4],[2.6,1.2]],chrome,{sides:22});
  b.turn(64.6,-50,54,[[2.6,.4],[2.4,1.6],[1.6,2.3],[.5,2.6]],coat(0x4a0b07,.16),{sides:18,front:true});
  for(const h of mic)b.sweep(h,[[-.4,54.03],[0,54.05]],chrome,{wear:.3});
  for(const h of mic)b.face(plate(h),54.04,dark);
  for(const [name,x,y] of [['mic',-60.2,12],['counter',65.4,-4],['lamp',65.4,-57.6]])b.face(plate(rounded(17.6,4.6,.2,x,y,1)),54.05,casing,art.words[name]);
  // Volume wheel through the right cheek.
  b.at(75.4,-74,40,()=>{
    b.sweep(milled(9.4,40,.7),[[.5,0],[0,.6],[0,5.6],[.5,6.2]],keycap,{front:true,back:true,wear:.8});
  });
  b.at(80,-74,43,()=>b.face(plate(rounded(24,9,1)),.05,dark),0,HALF);
  b.at(80,34,20,()=>{
    for(const x of [-16,0,16]){b.turn(x,0,0,[[4.4,0],[4.4,1],[3.7,1.5],[2.8,1.3],[2.7,.1]],chrome,{sides:20});b.turn(x,0,0,[[2.8,.12]],dark,{sides:14,front:true});}
  },0,HALF);
  // The handle is part of the far end; it slides out of two shafts.
  b.draw([[-61,108,27],[-61,124,27],[-59.4,133,27],[-52,138.6,27],[-38,139.6,27],[0,139.8,27],[38,139.6,27],[52,138.6,27],[59.4,133,27],[61,124,27],[61,108,27]],
    rounded(8.6,15,3.4,0,0,4),casing,{up:[0,0,1],steps:62,wear:(u,x)=>.72*Math.max(0,-x)*(1-Math.abs(2*u-1)**6)});
  for(const x of [-61,61])b.at(x,112,27,()=>b.sweep(rounded(12.6,19,4),[[0,-.2],[0,1.4],[1,2]],chrome,{front:true,wear:.5}),-HALF);
  for(const x of [-64,64])for(const y of [-122,96])b.at(x,y,2.2,()=>b.turn(0,0,0,[[6,0],[5.7,1.7],[4.6,2.2]],coat(0x0e0d0c,.92),{sides:16,front:true}),Math.PI);
  buttons.forEach((name,i)=>{if(name!=='play')b.at(keyAt(i),-115,42.6,()=>key(b,i,name,art),.045);});
  b.at(...tape,()=>shell(b,6));
}
function lid(b){
  const outer=rounded(door.w,door.h,3.4,door.x,door.y,4),inner=rounded(104,63,2.6,door.x,door.y+2.4,4);
  b.sweep(outer,[[0,51],[0,56],[.7,57.4],[2.2,58]],casing,{wear:.95,crease:.6});
  b.face(plate(rounded(door.w-4.4,door.h-4.4,1.6,door.x,door.y,3),inner),58,casing);
  b.sweep(inner,[[-.02,58],[.7,57.3],[.9,54]],casing,{wear:.5});
  b.sweep(rounded(46,3.4,1.2,door.x,-81,3),[[0,58],[0,58.8],[.6,59.2]],chrome,{front:true,wear:.6});
}

export function makeRecorder(finish,art){
  const root=new T.Group();
  const part=(x,y,z,draw,material=finish.solid,shadow=false)=>{
    const b=new Bench();b.at(0,0,0,()=>draw(b),-HALF);
    const m=b.mesh(material,shadow);m.position.set(x*.001,z*.001,-y*.001);root.add(m);return m;
  };
  part(0,0,0,b=>{chassis(b,art);lid(b);},finish.solid,true);
  const button=part(keyAt(1),-115,42.6,b=>key(b,1,'play',art)),wheel=part(70,-13,46.9,b=>drum(b,art,6)),name=part(...tape,b=>sticker(b,art.label.jetty));
  const reels=[21.4,16.8].map((r,i)=>part(tape[0]+hubs[i],tape[1]+hubY,tape[2],b=>reel(b,r)));
  part(0,0,0,b=>{
    b.sweep(rounded(103,62,2.4,door.x,door.y+2.4,4),[[0,55.4],[0,56.4],[.4,56.8]],coat(0x8f8b80,.1,.075,0,.8),{front:true,wear:.3});
    b.sweep(rounded(17.4,8.4,1,64.6,-13,2),[[0,54.9],[.2,55.1]],coat(0xb0aa9a,.1,.04,0,.5),{front:true});
  },finish.clear).renderOrder=2;
  const lamp=new T.Mesh(new T.CircleGeometry(.0021,16),new T.MeshBasicMaterial({color:new T.Color(5.2,.42,.16)}));
  lamp.rotation.x=-HALF;lamp.position.set(.0646,.0567,.05);root.add(lamp);
  const ink=name.geometry.attributes.ink,seat=button.position.y;
  let label='jetty',down=0,past=0;
  return {root,update(game){
    root.visible=!!game.recorder;
    if(!root.visible){down=0;return;}
    root.position.copy(game.recorder);root.rotation.y=game.recorder.yaw;
    const id=game.tape in art.label?game.tape:'jetty';
    if(id!==label){
      const [u,v]=art.label[id],[a,b]=art.label[label];
      for(let i=0;i<ink.count;i++)ink.setXY(i,ink.getX(i)+u-a,ink.getY(i)+v-b);
      ink.needsUpdate=true;label=id;
    }
    // The key is held by the mechanism and springs back at the end of the
    // tape. Both hubs turn anticlockwise; the emptier one is quicker.
    const running=game.playingUntil>game.time,dt=Math.min(.1,Math.max(0,game.time-past));past=game.time;
    down+=((running?1:0)-down)*(1-Math.exp(-(running?46:31)*dt));
    button.position.y=seat-.0052*down;button.rotation.x=.045+.07*down;
    lamp.visible=running;
    if(running){
      for(let i=0;i<2;i++)reels[i].rotation.y=(reels[i].rotation.y+speeds[i]*dt)%TAU;
      wheel.rotation.x=(wheel.rotation.x-.31*dt)%TAU;
    }
  }};
}
