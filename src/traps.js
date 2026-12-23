import {Vector3} from 'three';
import {flat,clamp,smooth} from './rules.js';

const center=new Vector3(),crossing=new Vector3();
export const blows=[.08,.43,1.63,2.67,2.92,4.24,5.06,5.49,5.83];
const breach=6.36;

// Use the same clock for both forearms, the leaf and the impact sound.
export function striking(h){
  const d=h.door,t=d?.brace;
  if(!d||t?.wear<0)return 0;
  if(!t){
    if(d.broken)return smooth(.27,0,d.fall);
    return h.locked>0?smooth(.165,0,h.locked):smooth(.26,0,-h.locked);
  }
  const next=blows[t.blow]??breach, prev=blows[t.blow-1]??-1;
  const half=(next-prev)*.5;
  return Math.max(smooth(Math.min(.18,half),0,next-t.wear),smooth(Math.min(.27,half),0,t.wear-prev));
}

// Aim at the face of a closed leaf from either side. Don't let a wall,
// floor, or an open door just behind it become the target instead.
export function threshold(g,t){
  let best=-Infinity;
  const p=g.player;
  t.reason='Face a closed door';
  for(const d of g.space.doors){
    const gap=flat(d,p);
    if(gap>2.16||Math.abs(p.y-d.y)>.31)continue;
    const toward=((p.x-d.x)*Math.sin(g.yaw)+(p.z-d.z)*Math.cos(g.yaw))/Math.max(.01,gap);
    const score=toward-.15*gap;
    if(toward<.44||score<=best)continue;
    const b=d.box;
    center.set(d.x,Math.min(g.eye.y,b.y1-.09),d.z);
    if(g.space.ray(g.eye,center,b)<.992)continue;
    best=score;t.door=d;t.x=d.x;t.y=d.y;t.z=d.z;
    const w=b.x1-b.x0,l=b.z1-b.z0;
    t.yaw=w>l?0:Math.PI/2;t.width=Math.max(w,l)/2;
    t.reason=d.broken?'The door is gone':d.brace?'Already wedged':d.open||d.amount>0?'Shut the door first':
      g.traps.some(o=>Math.abs(o.y-d.y)<.65&&flat(o,d)<1.28)?'Another trap is too close':'';
    t.valid=!t.reason;
  }
  return t;
}

// The hunter is physically stopped by the closed leaf. His blows rattle
// the real hinged mesh without opening the collision/sight barrier.
export function heldShut(g,d,dt){
  const t=d.brace;
  // A boy standing behind the hinge cannot pin the hunter outside forever.
  if(!t&&(d.open||g.hunter.locked>0||!g.blocksLeaf(d)))return false;
  const b=d.box,p=g.hunter.feet;
  d.bystander=g.player;
  d.impactSide=(b.x1-b.x0<b.z1-b.z0?p.x<d.x:p.z<d.z)?1:-1;
  // The first shut door it can't open, it asks.
  if(t&&!t.wear&&!g.thoughts.said.has('asked')&&flat(g.player,d)<12&&!g.hunter.visible){
    g.thoughts.said.add('asked');t.wear=-3.4;
    g.emit('mimic',{x:d.x,y:d.y+1.3,z:d.z},{line:'inside'});
    g.note('“Let me in. It’s only me.”',3);g.replyUntil=g.messageUntil;
  }
  if(t)t.wear+=dt;
  if(!t||t.wear>=breach){
    d.broken=d.impactSide;d.fall=0;d.open=true;
    if(t)g.removeTrap(t,true);
    g.emit('splinter',d);
    g.note('It broke through.',1.85);return false;
  }
  if(t.wear>=blows[t.blow]){
    if(!t.blow)g.note('It’s at the wedged door.',2.1);
    g.emit('pound',d,{blow:t.blow++});
  }
  if(t.blow){
    const age=t.wear-blows[t.blow-1];
    if(age<.37)d.pose(.019*Math.exp(-12*age)*Math.sin(48*age));
    else d.pose(0);
  }
  return true;
}

// A cloud veils a line of sight, never sound or the last known trail.
// Check the actual side of the wall and height of the closest crossing.
export function veiled(g,a,b){
  if(!g.clouds.length)return false;
  const dx=b.x-a.x, dz=b.z-a.z, d2=dx*dx+dz*dz;
  if(d2<1.5**2)return false;
  for(const cloud of g.clouds){
    const age=g.time-cloud.time;
    const r=(.31+1.37*smooth(0,.42,age))*smooth(6.6,5.55,age);
    const t=clamp(((cloud.x-a.x)*dx+(cloud.z-a.z)*dz)/d2,0,1);
    crossing.lerpVectors(a,b,t);center.copy(cloud);center.y+=1;
    if(Math.abs(crossing.y-center.y)>1.16||flat(crossing,center)>=r)continue;
    if(g.space.ray(center,crossing)>=.99)return true;
  }
  return false;
}
