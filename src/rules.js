export const station = {x:47.032, y:.923, z:90.458, lost:17, off:20, end:150};
export const songTime = g=>g.frozen?g.time:g.difficulty.prep-g.evening;
export const start = {x:50.68, y:.22, z:91.4, yaw:.95, pitch:-.09};
export const warning = 'It’s getting dark. I should get ready for the night.';
// Durations count active simulation seconds. Dawn and two close hits are
// independent ways to win on every difficulty.
export const levels={
  easy:{name:'Easy',prep:180,night:300,cell:168,sight:.76,hearing:.70,pace:.87,notice:1.65,hint:'More time to slip away.'},
  normal:{name:'Normal',prep:120,night:900,cell:124,sight:1,hearing:1,pace:.90,notice:1,hint:'Break its line of sight.'},
  hard:{name:'Hard',prep:60,night:1800,cell:90,sight:1.16,hearing:1.22,pace:1.05,notice:.61,hint:'Watch where you step.'}
};
export const materials = {cord:'Twine', can:'Tins', flash:'Flash cube', flour:'Flour', wedge:'Oak wedges', knife:'Kitchen knife'};
export const recipes = {
  can: {name:'Tin tripwire', hint:'Trips it for 3½ s. Crouch to cross quietly.', parts:{cord:1,can:1}, delay:3.65},
  flash: {name:'Flash trap', hint:'Blinds it for 6½ s. It loses your trail.', parts:{cord:1,flash:1}, delay:6.5},
  snare: {name:'Braided snare', hint:'Holds it for 1½ s. It limps for 9 more.', parts:{cord:2}, cut:{knife:1,cord:1}, delay:1.65},
  flour: {name:'Flour sack', hint:'Blocks its view. Follow white prints for 27 s.', parts:{cord:1,flour:1}, delay:.76},
  brace: {name:'Door jam', hint:'Wedge a shut door. Holds it off for 6 s.', parts:{cord:1,wedge:1}},
  drop: {name:'Deadfall', hint:'Hang over a single door. Pins it for 4½ s.', parts:{cord:1,wedge:1}, down:true, delay:4.4},
  lure: {name:'Wall knocker', hint:'Mount on a wall. Four knocks after dark.', parts:{can:1,wedge:1}},
  bell: {name:'Claw bell', hint:'Tags its ankle. Hear it move for 24 s.', parts:{cord:1,can:1}, down:true},
  mouse: {name:'Tin mouse', hint:'After dark, walk across it. It rolls the way you aimed, drawing it away.', parts:{can:1,wedge:1}, down:true}
};
export const trapKeys=Object.keys(recipes);
export function preferredParts(kind,bag){
  return kind==='snare'&&bag.knife?recipes.snare.cut:recipes[kind].parts;
}
export function partsList(required,bag){
  const parts=[];
  for(const [k,n] of Object.entries(required)){
    const need=n-(bag?bag[k]:0);
    if(need>0)parts.push(need===1?materials[k]:`${need} × ${materials[k]}`);
  }
  return parts.join(bag?' and ':' + ');
}
// `seconds` is the length each reel is cut to in assets/audio/field.py.
export const recordings = {
  jetty: {no:'01', seconds:8.6, title:'First night', text:'There’s nobody out here to talk to. So I talk to my shadow.'},
  farm: {no:'02', seconds:9.2, title:'Second night', text:'I taught it my name. Tonight… it said it back.'},
  barn: {no:'03', seconds:10.4, title:'Third night', text:'It asked me what the horses are afraid of. This morning the stalls were empty.'},
  white: {no:'04', seconds:9.4, title:'Fourth night', text:'It won’t stay on the wall. I turned the lamp off… and it was still there.'},
  mill: {no:'05', seconds:10.6, title:'Fifth night', text:'Mom called me from outside. She was asleep right next to me.'},
  oak: {no:'06', seconds:9, title:'Sixth night', text:'It wants to trade places. Just for one night, it said.'},
  secret: {no:'07', seconds:11.4, title:'Seventh night', text:'I said yes. If you can hear this, then you’re the one who went home. I want my voice back.'}
};
export const questions = [
  {id:'who', text:'Who are you?', seconds:1.4},
  {id:'want', text:'What do you want from me?', seconds:1.95}
];
export const clamp = (v,min,max) => Math.min(max,Math.max(min,v));
export const mix = (a,b,t) => a+(b-a)*t;
export const damp = (a,b,rate,dt) => mix(a,b,1-Math.exp(-rate*dt));
export const deltaYaw = (a,b) => Math.atan2(Math.sin(b-a),Math.cos(b-a));
export const facing = (p,q) => Math.atan2(p.x-q.x,p.z-q.z);
export const flat = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export function smooth(a,b,v){
  const t=clamp((v-a)/(b-a),0,1);
  return t*t*(3-2*t);
}
// The house current. It dips once, then fails with the last note of the evening and returns with the light.
export const mains=g=>g.phase==='sunset'?smooth(0,.32,g.evening)*(1.-.62*smooth(.24,0,Math.abs(g.evening-.92))):g.dawn;
export function clock(s){
  s=Math.max(0,Math.floor(s));
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
}
