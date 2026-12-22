import {Vector3} from 'three';
import {damp} from './rules.js';

// The clues also go in the map. Nothing fixes the order of the key,
// shells and chase. Only distance travelled *under pursuit* draws the
// shadow away from the glass; waiting out a timer won't open it.
export const clues={
  shells:'The heron sleeps behind glass where we hang wet sheets. Two close shots. I never got the second off.',
  cabinet:'I tied the key under the seat that keeps swinging after you get off.'
};

export function lead(a){
  if(a.hits===2)return 'It lies still.';
  if(a.g.phase==='morning')return 'There’s nothing to hunt now.';
  if(a.box&&!a.loaded&&!a.reserve)return a.g.mode==='endless'?'No shells left. Keep moving.':'No shells left. Make it to dawn.';
  if(a.taken&&a.box)return a.hits?'One more close shot.':'Two shots at close range.';
  if(a.taken)return 'The empty box in the cabinet says “Stables”.';
  if(a.unlocked>=0)return 'The glass cabinet is open.';
  if(a.read&&a.clearAt<0)return 'It holds the glass shut. Draw it out after dark. Run until the shadow lets go.';
  if(a.key&&a.read)return 'The glass is clear. Try the key in the washhouse.';
  if(a.read)return clues.cabinet;
  if(a.box)return clues.shells;
  if(a.key)return 'The key has a white heron. I’ve seen that bird in the stables.';
  return 'I saw empty shells in the stables.';
}

const center=new Vector3(),end=new Vector3(),from=new Vector3(),aim=new Vector3();
const range=64;

// A tight, deterministic pattern. Missing an eye by a pixel must not make
// a close hit miss, but grazing cover must not put a shot through a door.
// Test the head and the mass along the spine independently against cover.
function hitDistance(g,wall){
  const h=g.hunter;
  if(g.phase!=='night'||h.mode==='away')return Infinity;
  const face=g.face||h.muzzle;
  let nearest=Infinity;
  for(let i=0;i<5;i++){
    if(i===0)center.copy(face);
    else {
      const f=(i-2)*-.34;
      center.set(h.feet.x-Math.sin(h.yaw)*f,h.feet.y+.79-h.low*.19,h.feet.z-Math.cos(h.yaw)*f);
      if(i===1)center.lerp(face,.46);
    }
    const length=from.distanceTo(center);
    if(length>wall+.35||length>28)continue;
    const cross=end.subVectors(center,from),along=cross.dot(aim);
    if(along<=0)continue;
    const r=(i===0?.32:.39)+.013*length;
    if(cross.addScaledVector(aim,-along).lengthSq()>r*r||g.space.ray(from,center,null,false,true)<.998)continue;
    nearest=Math.min(nearest,along);
  }
  return nearest;
}

export class Heron {
  constructor(game){this.g=game;}
  reset(){
    this.box=this.read=this.key=this.taken=this.out=false;
    this.unlocked=this.clearAt=this.touched=-1;this.flight=this.reserve=this.hits=this.ads=0;
    this.loading=this.loaded=this.spent=false;
    this.reloadAt=this.fireAt=this.hitAt=-1000;
    this.impact=null;this.wound=false;
  }
  busy(){const g=this.g;return g.hidden||g.travel||g.building||g.reading;}
  pursued(dt){
    const g=this.g,h=g.hunter;
    if(this.clearAt>=0||g.phase!=='night'||g.hidden||h.mode!=='hunt'||g.time-h.lastSeen>6||h.stun>0)return;
    this.flight+=g.speed*dt;
    if(this.flight<45)return;
    this.clearAt=g.time;
    if(this.read)g.note('The shadow is out of the glass. It’s on me.',2.9);
  }
  found(kind){
    const g=this.g;
    if(kind==='shells'){
      this.box=true;this.reserve=4;g.emit('pickup');g.thoughts.once('shells');g.note(clues.shells,11,true);
    }else if(kind==='key'){
      this.key=true;g.emit('key');g.note(lead(this),5.5);
      if(this.read||this.box)g.thoughts.once('key');
    }else if(this.clearAt<0){
      this.read=true;this.touched=g.time;g.emit('glass',g.space.quest.cabinet);
      if(g.phase==='morning'){g.note(lead(this),3);return;}
      if(this.key||!g.thoughts.said.has('glass'))g.thoughts.once('glass');
      else g.thoughts.once('seat');
      g.note(this.key?lead(this):'“'+clues.cabinet+'”',10.4,true);
    }else if(!this.key){
      this.read=true;g.emit('key');g.thoughts.once('seat');g.note('Locked. “'+clues.cabinet+'”',8.7,true);
    }else if(this.unlocked<0){
      this.read=true;this.unlocked=g.time;g.emit('cabinet',g.space.quest.cabinet);
      g.hunter.hear(g.player,21);g.note('It fits.',1.4);
    }else if(g.time-this.unlocked>=.74){
      this.taken=true;this.out=true;g.emit('pickup');
      g.thoughts.once('gun',true);
      g.note(this.box?'Empty chamber. One shot at a time.':lead(this),3.8);
    }
  }
  putAway(){
    if(this.loading&&this.age>=.62)this.spent=false;
    this.loading=false;this.ads=0;
  }
  toggle(){
    if(!this.taken||this.busy())return;
    this.out=!this.out;this.putAway();this.g.emit('pickup');
  }
  reload(){
    const g=this.g;
    if(!this.out||this.loading||this.loaded||this.busy())return;
    if(!this.reserve){g.note(lead(this),3.5);return;}
    this.loading=true;this.reloadAt=g.time;this.age=0;
    g.emit('reload',null,{spent:this.spent});
    if(this.hits===1)g.thoughts.once('second',true);
  }
  tick(dt,u){
    if(!this.out)return;
    const g=this.g;
    if(this.busy()){this.putAway();return;}
    this.ads=damp(this.ads,u.aim&&!this.loading&&!g.run?1:0,17,dt);
    if(!this.loading)return;
    const prev=this.age,t=g.time-this.reloadAt;this.age=t;
    if(t>=.62&&prev<.62&&this.spent)g.emit('eject');
    if(t>=1.72&&prev<1.72)g.emit('chamber');
    if(t>=2.38&&prev<2.38){
      // Commit once, at the snap, not at the beginning of the animation.
      g.emit('latch');this.loaded=true;this.spent=false;this.reserve--;
      g.hunter.hear(g.player,11);
    }
    if(t>=2.7)this.loading=false;
  }
  fire(){
    const g=this.g,h=g.hunter;
    if(!this.out||this.busy()||this.loading)return;
    if(!this.loaded){g.emit('click');g.note(this.reserve?'Empty. I need to reload.':lead(this),2.5);return;}
    if(g.run||g.shoulder>.25){g.note('Slow down to fire.',1.35);return;}
    aim.copy(g.lightDirection);from.copy(g.lightOrigin);
    end.copy(from).addScaledVector(aim,range);
    let wall=g.space.ray(from,end,null,false,true)*range;
    for(let d=.28;d<wall;d+=.28){
      if(from.y+aim.y*d<=g.space.ground(from.x+aim.x*d,from.z+aim.z*d)){
        wall=d;break;
      }
    }
    if(wall<.88||g.space.ray(g.eye,from,null,false,true)<.999){g.note('No room. Step back.',1.3);return;}
    const d=hitDistance(g,wall);
    this.loaded=false;this.spent=true;this.fireAt=g.time;this.wound=d<wall;
    this.impact=Math.min(d,wall)<range?from.clone().addScaledVector(aim,Math.min(d,wall)):null;
    g.emit('fire',g.eye,{inside:!!g.space.room(g.player.x,g.player.y,g.player.z)});
    h.hear(g.player,500,4);
    if(!this.wound){
      if(this.impact)g.emit('pellets',this.impact);
      return;
    }
    this.hitAt=g.time;
    if(d>12){
      h.disable(.68,false);g.emit('wound',h.muzzle);g.note('Too far. Let it come closer.',2.1);return;
    }
    if(++this.hits===1){
      h.disable(2.1,false);g.emit('wound',h.muzzle);g.note('It’s hurt. One more.',2);return;
    }
    h.mode='dead';h.speed=h.alert=h.stun=0;h.door=null;h.visible=false;
    g.shadow=g.tension=g.transition=g.speed=0;g.phase='slain';g.replyAt=-1;g.stopTape();
    g.thoughts.interrupt();g.emit('kill',h.feet);g.note('',0);
  }
}
