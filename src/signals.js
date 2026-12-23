// One drawing for both the HUD and the stereo panel. A widening eye
// shows exposure; only an identified target gets the three lashes.
const rings=[
  'M-23 -4q-5 4 0 8M23 -4q5 4 0 8',
  'M-28 -7q-8 7 0 14M28 -7q8 7 0 14',
  'M-33 -10q-12 10 0 20M33 -10q12 10 0 20'
];
const eyes=['','M-13 0Q0 -7 13 0Q0 6 -13 0M0 -1v2',
  'M-13 0Q0 -14 13 0Q0 13 -13 0M0 -3.6a3.6 3.6 0 1 0 .1 0M0 -1.2v2.4',
  'M-13 0Q0 -16 13 0Q0 15 -13 0M0 -4a4 4 0 1 0 .1 0M0 -1.7v3.4M0 -11v-4M-7 -9l-2 -3M7 -9l2 -3'];
const noise=['',...rings.map((_,i)=>rings.slice(0,i+1).join(''))];
const eyeInk=['','#e9d6b7','#ffde98','#ff8766'],ink=['','#c4bfaf','#f6e7cd','#ffcd86'];
export function signalHTML(cue){
  if(!cue)return '';
  const e=cue>>2,n=cue&3;
  return `<svg class="senses" viewBox="-44 -16 88 32" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true">${e?`<path stroke="${eyeInk[e]}" d="${eyes[e]}"/>`:''}${n?`<path stroke="${ink[n]}" d="${noise[n]}"/>`:''}</svg>`;
}
export function drawSignals(c,cue,x,y){
  if(!cue)return;
  const e=cue>>2,n=cue&3;
  c.save();c.translate(x,y);c.scale(1.46,1.46);c.lineWidth=1.85;c.lineCap=c.lineJoin='round';c.shadowColor='#000';c.shadowBlur=4;
  if(n){c.strokeStyle=ink[n];c.stroke(new Path2D(noise[n]));}
  if(e){c.strokeStyle=eyeInk[e];c.stroke(new Path2D(eyes[e]));}
  c.restore();
}
