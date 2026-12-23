import * as T from 'three';
import {Bench,circle,levels,openBelow,plate,polygon,rounded} from './bench.js';
import {coat,grain,under} from './matter.js';

// A compact cassette at its real size: 100.4 x 63.8 x 8.7 mm, 12 at the head.
// Drawn face up in XY, the mouth towards -Y.
const {smooth:plain,stipple,brushed}=grain,HALF=Math.PI/2,TAU=Math.PI*2;
const oxide=coat(0x2b130b,.24,.12,brushed,.34),felt=coat(0x8d8064,.97),spring=coat(0xa8793f,.34,1,brushed,.6);
const steel=coat(0x9c988d,.3,1,plain,1,under.steel),dark=coat(0x080706,.9),paper=coat(0xffffff,.74,0,stipple,.12);
export const hubs=[-21.25,21.25],hubY=3;
// Six recorded tapes from three packets: smoke, bone and black mouldings.
const shells=[0x1d1b1a,0xb9ae95,0x25211f,0x191a1c,0xaca48f,0x231e1b,0x2b2927];
const shape=()=>rounded(100.4,63.8,2.2,0,0,3);

function halves(b,shell){
  const mould=coat(shell,.43,0,stipple,.55),open=[...hubs.map(x=>circle(5.7,26,x,hubY)),rounded(23.4,10.2,1.1,0,hubY,2)];
  // Holes for the capstans and for the pins that seat it in a machine.
  const heads=[circle(2.45,14,-15.9,-24.6),circle(2.45,14,15.9,-24.6)],pins=[circle(2.1,14,-34.7,-23.6),circle(2.1,14,34.7,-23.6)];
  const holes=[...open,...heads,...pins];
  for(const side of [1,-1])b.at(0,0,0,()=>{
    b.face(plate(rounded(98.96,62.36,1.5,0,0,3),...holes),4.35,mould);
    b.sweep(shape(),[[0,3.65],[.24,4.16],[.72,4.35]],mould,{wear:.92});
    b.sweep(openBelow(shape()),[[0,.14],[0,3.65]],mould);
    for(const h of holes)b.sweep(h,[[-.3,4.35],[0,4.05],[0,2.6]],mould,{wear:.7});
    // Inner face of the other half, looked at through the openings.
    b.face(plate(rounded(99,63.6,1),...holes),-2.7,{...mould,color:new T.Color(shell).multiplyScalar(.4)});
    // Thick step over the head, with its shoulders and finger ribs.
    const step=polygon([-34.5,-31.9],[34.5,-31.9],[31.2,-17],[-31.2,-17]);
    b.sweep(step,[[0,4.3],[0,5.6],[.5,6]],mould,{wear:.9});
    b.face(plate(polygon([-33.94,-31.4],[33.94,-31.4],[30.8,-17.5],[-30.8,-17.5]),...heads),6,mould);
    for(const h of heads)b.sweep(h,[[-.3,6],[0,5.7],[0,2.6]],mould,{wear:.6});
    for(const s of [-1,1])for(let i=0;i<9;i++)b.slab(s*47.4,-14.5+i*2.4,4.3,3.1,.95,.34,.14,mould);
    for(const [x,y,t] of [[-46.4,28,.3],[46.4,28,1.1],[-46.4,-28.2,.8],[46.4,-28.2,-.2]])b.screw(x,y,4.3,1.75,steel,t+side);
    b.screw(0,-24.2,6,1.75,steel,.55*side);
  },0,side<0?Math.PI:0);
  // Parting line. The two shells never close quite flush.
  b.sweep(openBelow(rounded(99.9,63.3,2,0,0,3)),[[0,-.16],[0,.16]],{...mould,color:new T.Color(shell).multiplyScalar(.3)},{wear:0});
  b.at(0,-31.9,0,()=>{
    const mouth=[[0,14.4],[-16.4,8.2],[16.4,8.2],[-32.2,9],[32.2,9]].map(([x,w])=>rounded(w,5.7,.5,x,0,2));
    b.face(plate(polygon([-48,-3.66],[48,-3.66],[48,3.66],[-48,3.66]),...mouth),0,mould);
    for(const o of mouth)b.sweep(o,[[-.2,0],[0,-.24],[0,-1.2]],mould,{wear:.8});
    b.face(plate(polygon([-46,-3],[46,-3],[46,3],[-46,3])),-6.4,dark);
    b.slab(0,0,-3.6,7,4.6,1.4,.3,felt);
    b.draw([[-12.4,0,-5.2],[-7,0,-4.2],[0,0,-3.7],[7,0,-4.2],[12.4,0,-5.2]],rounded(3.4,.22,.1,0,0,1),spring,{up:[0,0,1],steps:14});
  },HALF);
  for(const s of [-1,1])b.turn(s*41.3,-27.6,-2.6,[[2.6,0],[2.6,5.2]],coat(0xc8c0a6,.36),{sides:16,front:true});
  // Lugs at the back edge. One is broken off, so nobody can record over it.
  for(const s of [-1,1])b.at(s*42.4,31.9,0,()=>{
    b.face(plate(rounded(7,5.4,.5)),.03,s<0?dark:{...mould,color:new T.Color(shell).multiplyScalar(.8)});
    b.sweep(rounded(7,5.4,.5),[[-.24,0],[0,.12],[.12,.03]],mould);
  },-HALF);
}
function guided(b,from,to){
  b.draw([[from,-30.4,0],[(from+to)/2,-30.42,0],[to,-30.4,0]],rounded(.08,3.81,.02,0,0,1),oxide,{up:[0,0,1],steps:3});
}
function hub(b){
  const white=coat(0xd6cfba,.4,0,stipple,.3);
  b.turn(0,0,0,[[11,-1.9],[11,2.1],[10.4,2.5],[5.4,2.5],[5,2.1],[5,-2.4]],white,{sides:30});
  for(let i=0;i<6;i++){const a=i*TAU/6;b.at(4.15*Math.cos(a),4.15*Math.sin(a),0,()=>b.slab(0,0,-2.4,2,1.25,4.5,.25,white),0,0,a);}
  // The clip that pins the leader, the one thing that shows it is turning.
  b.at(0,8,2.5,()=>b.face(plate(rounded(6.4,3.6,.4,0,0,2)),.03,{...white,color:new T.Color(0x8c8570)}));
}
// The wound tape, seen through the window and between the hub teeth.
const pack=(b,r)=>b.turn(0,0,-1.9,[[r,0],[r,3.7],[10.9,3.82]],oxide,{sides:44,wear:0});
export function reel(b,r){hub(b);pack(b,r);}

const label=rounded(89,41,1.3,0,8,3),cut=rounded(66,16.2,7.9,0,hubY,8);
export const sticker=(b,region)=>b.face(plate(label,cut),4.43,paper,region);
export function shell(b,index,loose=false){
  halves(b,shells[index]);
  if(loose){guided(b,-40,-9.6);guided(b,13.6,40);}else guided(b,-40,40);
  // The sticker has a thickness of its own.
  b.sweep(label,[[0,4.34],[0,4.43]],{...paper,color:new T.Color(0xc6b892)},{wear:0});
}

// The hinged polystyrene box, shut on an empty tray and the card he drew.
function box(b){
  const c=coat(0xc8c6bb,.12,.045,0,.85);
  b.sweep(rounded(109,69.6,1.5,0,0,3),[[0,.3],[0,15.6],[.6,16.4]],c,{front:true,wear:.9});
  b.sweep(rounded(106.4,67,1,0,0,2),[[0,14.9],[0,1.2]],{...c,metal:.02},{wear:.2});
  // The lid laps the tray on three sides and turns on two moulded ears.
  b.sweep(rounded(109.7,58,1.5,0,-6.2,2),[[0,5.2],[0,16],[.4,16.5]],{...c,metal:.03},{wear:.9});
  for(const s of [-1,1])b.at(s*54.6,30.4,8,()=>b.turn(0,0,0,[[2.6,0],[2.6,.5],[1.7,.8]],c,{sides:14,front:true}),0,s*HALF);
}
function card(b,art,id){
  const [u,v,w,h]=art.card[id],spine=h*13/79;
  b.face(plate(rounded(103,64,.4)),14.6,paper,[u,v+spine,w,h-spine]);
  b.at(0,-32.4,8,()=>b.face(plate(rounded(103,13,.3)),0,paper,[u,v,w,spine]),HALF);
  const tray=coat(0x2a2623,.46,0,stipple,.6);
  b.sweep(rounded(105,66,.8,0,0,2),[[0,.1],[0,1.4]],tray,{front:true});
}
// A few centimetres have been pulled out by a finger and never wound back.
function slack(b){
  // x and z on the boards, then the twist: 0 stands on edge, 1.5 lies flat.
  const path=[[-9.6,62.4,0],[-10.4,66.5,.1],[-7.2,76,.5],[3.6,82.4,1.2],[14.6,78.6,1.4],[13.8,70.8,.9],[4.6,70.6,.3],[-1.4,77.4,-.2],[3.4,87.4,-.9],[15.4,88.8,-1.3],[21,79.6,-.9],[16.6,69,-.3],[13.6,62.4,0]];
  const n=path.length-1,lift=i=>i===0||i===n?5.9:i===1||i===n-1?4.4:.22+1.9*Math.cos(path[i][2])+(i>5&&i<9?1.1:0);
  b.draw(path.map(([x,z],i)=>[x,lift(i),z]),rounded(.07,3.81,.02,0,0,1),coat(0x351609,.2,.2,brushed,.5),{steps:130,
    up:(u,t)=>{
      const f=u*n,i=Math.min(n-1,Math.floor(f)),a=path[i][2]+(path[i+1][2]-path[i][2])*(f-i),l=Math.hypot(t.x,t.z)||1;
      return [-t.z/l*Math.sin(a),Math.cos(a),t.x/l*Math.sin(a)];
    }});
}
// It leans on its box, so the writing faces whoever finds it. The step at
// the head touches the boards; the back edge rests on the lid's front edge.
const lean=.2725;
export function keepsake(finish,art,scan,id,index){
  const near=new T.Group(),far=new Bench(),body=new Bench(),clear=new Bench(),loose=index===0||index===4;
  const tape=(b,make)=>b.at(-1.5,14.36,32.2,make,lean-HALF),tray=(b,make)=>b.at(3,0,-27,make,-HALF,0,-.035);
  tray(body,()=>card(body,art,id));tray(clear,()=>box(clear));
  const cassette=scan.clone();cassette.scale.z=.30; // 8.7 mm moulding
  cassette.rotation.x=lean-HALF;
  cassette.position.set(-.0015,.01436-.032*Math.sin(lean),.0322+.032*Math.cos(lean));
  tape(body,()=>sticker(body,art.label[id]));
  if(loose)slack(body);
  near.add(body.mesh(finish.solid),clear.mesh(finish.clear,false));
  near.children[1].renderOrder=2;
  near.add(cassette);
  tray(far,()=>{far.slab(0,0,0,109,69.6,16,1,coat(0x4a453c,.3));far.face(plate(rounded(103,64,.4,0,0,1)),16.2,paper,art.card[id]);});
  tape(far,()=>{
    const c=coat(shells[index],.45);
    far.slab(0,0,-4.35,100.4,63.8,8.7,1,c);far.face(plate(rounded(89,41,1,0,8,1),rounded(66,16,7.9,0,hubY,3)),4.6,paper,art.label[id]);
  });
  return levels(near,far.mesh(finish.solid));
}
