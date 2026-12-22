export const PREP = 150; // Seconds of active simulation only
export const NIGHT = 300;
export const station = {x:47.032, y:.923, z:90.458, lost:17, off:20};
export const songTime = g=>g.frozen?g.time:PREP-g.evening;
export const start = {x:50.68, y:.22, z:91.4, yaw:.95, pitch:-.09};
export const warning = 'It’s getting dark. I should get ready for the night.';
export const materials = {cord:'Twine', can:'Tins', flash:'Flash cube', flour:'Flour', wedge:'Oak wedges'};
export const recipes = {
  can: {name:'Tin tripwire', hint:'Knock it flat. Crouch to cross silently.', parts:{cord:1,can:1}, delay:3.65},
  flash: {name:'Flash trap', hint:'Blind it. Make it lose your trail.', parts:{cord:1,flash:1}, delay:6.5},
  snare: {name:'Braided snare', hint:'Catch a claw. Leave it limping.', parts:{cord:2}, delay:1.65},
  flour: {name:'Flour sack', hint:'Block its view. Follow the prints.', parts:{cord:1,flour:1}, delay:.76},
  brace: {name:'Door jam', hint:'Hold a shut door until it breaks in.', parts:{cord:1,wedge:1}},
  drop: {name:'Deadfall', hint:'Hang oak above a single door. It strikes from overhead.', parts:{cord:1,wedge:1}, delay:4.4},
  lure: {name:'Wall knocker', hint:'Lure it away. Four knocks after dark.', parts:{can:1,wedge:1}}
};
export const trapKeys=Object.keys(recipes);
export function partsList(kind,bag){
  const parts=[];
  for(const [k,n] of Object.entries(recipes[kind].parts)){
    const need=n-(bag?bag[k]:0);
    if(need>0)parts.push(need===1?materials[k]:`${need} × ${materials[k]}`);
  }
  return parts.join(bag?' and ':' + ');
}
export const recordings = {
  jetty: {no:'01', title:'The Jetty', text:'I knocked twice. Something under the boards knocked three times.'},
  farm: {no:'02', title:'My Room', text:'Today the knocking came from the closet. I’d left it open.'},
  barn: {no:'03', title:'The Halter', text:'The horses have been gone since May. Listen to that leather strain.'},
  white: {no:'04', title:'The Tap', text:'I turned off the tap. The drops kept coming. Right up to my door.'},
  mill: {no:'05', title:'The Latch', text:'Mom called to me from outside. She was asleep right next to me.'},
  oak: {no:'06', title:'The Swing', text:'I tied the swing to the tree. Its shadow kept swinging.'},
  secret: {no:'00', title:'Side B', text:'I recognized the voice beneath the jetty. It was mine.'}
};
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
export function clock(s){
  s=Math.max(0,Math.floor(s));
  return `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
}
