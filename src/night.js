import {clock,levels,smooth} from './rules.js';

// Same attack on the live rig and the last cut. The first contact is
// already at full gape. Withdraw, twist and come back from the other side.
export const bite=.67;
export function strike(t){
  return t>=bite?1:.915-.167*smooth(.09,.31,t)+.19*smooth(.32,.425,t)+.062*smooth(.56,bite,t);
}

// Times start at nightfall, not at the title screen or the first sunset step.
export function splitTime(t){
  const tenths=Math.round(t*10);
  return `${clock(tenths/10)}.${tenths%10}`;
}
export function recordRun(save,g){
  const key=`${g.mode}:${g.level}`,r=save.records[key]??={},t=g.survived;
  const longest=r.longest===undefined||t>r.longest+.0001;
  const fastest=g.gun.hits===2&&(r.fastest===undefined||t<r.fastest-.0001);
  if(longest)r.longest=t;
  if(fastest)r.fastest=t;
  if(longest||fastest)save.records[key]=r;
  return fastest?'Fastest kill':longest?'Longest night':'';
}
export function times(save,mode,level){
  const r=save.records[`${mode}:${level}`];
  return [levels[level].name,...['longest','fastest'].map(k=>r?.[k]===undefined?'—':splitTime(r[k]))];
}

// A wave is the boy's own noise, never confirmation that something heard
// him. The eye has no direction and cannot reveal a shape behind a wall.
export function senses(g){
  const h=g.hunter;
  const noise=Math.max(g.time<g.loudUntil?g.loudness:0,g.time<g.stepUntil?g.stepLevel:0,
    g.hidden&&!g.holding?g.exertion>.55?2:1:0);
  let eye=0;
  if(g.phase==='night'&&h.stun<=0&&h.mode!=='away'){
    if(h.visible||g.hidden&&h.proof===g.hidden)eye=3;
    else if(g.hidden)eye=h.eyeContact>.01||h.beamEvidence>.01?2:0;
    else if(h.exposure>0||h.observed)eye=2;
    else if(h.edge&&g.level!=='hard')eye=1;
  }
  return noise+4*eye;
}
