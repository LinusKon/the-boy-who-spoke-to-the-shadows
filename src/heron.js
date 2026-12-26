import {Vector3} from 'three';
import {damp,smooth} from './rules.js';
import {prone} from './struggle.js';

// The paper on each lock, the thoughts and the map share the same words.
export const clues={
  line:'What speaks from here will draw him near. So leave your voice. Then disappear.',
  shells:'Dad’s Heron hangs behind glass, where we wash the sheets. Two close shots. I never got the second off.',
  cabinet:'I hang by two ropes. I rock in the air. Look under my seat when nobody’s there.',
  case:'Where water keeps a second sky, under the last board, a fish stays dry.'
};
const arms={
  heron:{name:'Heron',capacity:1,range:12},
  fisher:{name:'Fisher',capacity:2,range:7}
};
const opening=.82;
const birdHint=a=>a.read||a.box?'Try the heron key in the washhouse.':'The key has a white heron. I’ve seen that bird in the stables.';
const fishHint=a=>a.caseRead?'Try the fish key in the cabin.':'A fish cut from brass. Who else had a boat?';

export function lead(a){
  if(a.hits===2)return a.g.phase==='morning'?'Where’s the body?':'It lies still.';
  if(a.g.phase==='morning')return 'There’s nothing to hunt now.';
  if(!a.heron&&a.unlocked>=0)return 'The cabinet is open. Take the Heron.';
  if(!a.fisher&&a.caseAt>=0)return 'The case is open. Take the Fisher.';
  if(a.taken&&!a.reserve&&!a.loaded){
    if(a.racks[a.other].loaded)return `Switch to the ${arms[a.other].name}. It’s loaded.`;
    if(!a.box)return 'The shell box says “Stables”.';
    if(!a.fisher)return a.caseRead?'There was a gun case in the fisher’s cabin. Maybe there’s a shell left.':a.copper?fishHint(a):'There might be shells somewhere else.';
    return a.g.mode==='endless'?'No shells left. Keep moving.':'No shells left. Make it to dawn.';
  }
  if(!a.heron&&a.key&&(a.read||a.box))return birdHint(a);
  if(!a.fisher&&a.copper)return fishHint(a);
  if(!a.fisher&&a.caseRead)return clues.case;
  if(!a.heron&&a.read)return clues.cabinet;
  if(a.taken){
    if(a.g.level==='hard'&&!a.box&&!a.hits)return 'One shell. I need more from the stables.';
    return `${a.hits?'One more hit':'Two hits'} within ${a.spec.range} metres.${a.g.level==='hard'?' Finish with a shot to the face.':''}`;
  }
  if(a.box)return clues.shells;
  if(a.key)return birdHint(a);
  return 'I saw empty shells in the stables.';
}

const center=new Vector3(),end=new Vector3(),from=new Vector3(),aim=new Vector3();
const range=64;

// A tight, deterministic pattern. Missing an eye by a pixel must not make
// a close hit miss, but grazing cover must not put a shot through a door.
// Test the head and the mass along the spine independently against cover.
function hitDistance(g,wall,headOnly=false){
  const h=g.hunter;
  if(g.phase!=='night'||h.mode==='away')return Infinity;
  const face=g.face||h.muzzle,down=prone(h.trap,g.time-h.trapAt);
  let nearest=Infinity;
  for(let i=0;i<(headOnly?1:5);i++){
    if(i===0)center.copy(face);
    else {
      const f=(i-2)*-.34;
      center.set(h.feet.x-Math.sin(h.yaw)*f,h.feet.y+.79-.44*down-h.low*.19,h.feet.z-Math.cos(h.yaw)*f);
      if(i===1)center.lerp(face,.46);
    }
    const length=from.distanceTo(center);
    if(length>wall+.35||length>28)continue;
    const cross=end.subVectors(center,from),along=cross.dot(aim);
    if(along<=0)continue;
    const r=headOnly?.145+.005*length:(i===0?.32:.39)+.013*length;
    if(cross.addScaledVector(aim,-along).lengthSq()>r*r||g.space.ray(from,center,null,false,true)<.998)continue;
    nearest=Math.min(nearest,along);
  }
  return nearest;
}

export class Heron {
  constructor(game){this.g=game;}
  get spec(){return arms[this.kind];}
  get other(){return this.kind==='heron'?'fisher':'heron';}
  get loaded(){return this.racks[this.kind].loaded;}
  get spent(){return this.racks[this.kind].spent;}
  get taken(){return this.heron||this.fisher;}
  get caseShells(){return this.g.level==='hard'?1:2;}
  get canReload(){return this.out&&!this.loading&&this.loaded<this.spec.capacity&&this.reserve>0;}
  // Body and barrel share an impulse. The muzzle ray is sampled *before*
  // fireAt changes. Both barrels settle before another trigger pull.
  get recoil(){
    const t=this.g.time-this.fireAt;
    if(t<=0||t>=.54)return 0;
    return smooth(0,.039,t)*smooth(.296,.091,t)-.15*smooth(.219,.334,t)*smooth(.54,.334,t);
  }
  reset(){
    this.box=this.read=this.key=this.caseRead=this.copper=false;
    this.heron=this.fisher=this.out=this.loading=false;
    this.unlocked=this.testedAt=this.caseAt=this.caseTestedAt=-1;
    this.racks={heron:{loaded:0,spent:0},fisher:{loaded:0,spent:0}};
    this.kind='heron';this.loadCount=this.loadFrom=this.reserve=this.hits=this.ads=0;
    this.reloadAt=this.fireAt=this.hitAt=-1000;
    this.impact=null;this.wound=this.rightShot=false;this.dodge=0;
  }
  busy(){const g=this.g;return g.hidden||g.travel||g.building||g.reading||g.cellTime>=0;}
  label(where){
    const alt=where==='case',t=alt?this.caseAt:this.unlocked;
    if(t>=0)return this.g.time-t<opening?'':alt?`Take double shotgun & ${this.caseShells===1?'one shell':'two shells'}`:'Take shotgun';
    if(alt?this.copper:this.key)return alt?'Unlock case':'Unlock cabinet';
    return (alt?this.caseRead:this.read)?'Locked · Read clue':'Try padlock & read note';
  }
  found(kind){
    const g=this.g;
    if(kind==='shells'){
      const n=4-this.caseShells;
      this.box=true;this.reserve+=n;g.pickup('shell',n);g.thoughts.once('shells');g.note(clues.shells,11,true);
    }else if(kind==='key'){
      this.key=true;g.pickup('heron');g.note(birdHint(this),5.5);
      if(this.read)g.thoughts.once('keyHome',true);
      else if(this.box)g.thoughts.once('key');
    }else if(kind==='copper'){
      this.copper=true;g.pickup('fish');g.note(fishHint(this),5.5);
      if(this.caseRead)g.thoughts.once('copper',true);
    }else{
      const alt=kind==='case',lock=alt?'caseAt':'unlocked',at=g.space.quest[kind];
      if(alt)this.caseRead=true;else this.read=true;
      if(!(alt?this.copper:this.key)){
        if(alt)this.caseTestedAt=g.time;else this.testedAt=g.time;
        g.emit('padlock',at);g.noise(g.player,8);
        g.note('“'+clues[kind]+'”',11,true);
        g.thoughts.once(alt?'case':g.thoughts.said.has('lock')?'riddle':'lock',true);
      }else if(this[lock]<0){
        this[lock]=g.time;g.emit('cabinet',at);g.noise(g.player,21);
        g.note('It fits.',1.4);
      }else if(g.time-this[lock]>=opening){
        this.putAway();this.kind=alt?'fisher':'heron';this[this.kind]=true;this.out=true;
        if(alt)this.reserve+=this.caseShells;
        g.pickup('gun');g.thoughts.once(alt?'double':'gun',true);
        if(g.level==='hard'&&alt&&!this.box)g.note('Just one shell. I need more from the stables.',4);
        else g.note(this.reserve?`${this.spec.name} · within ${this.spec.range} metres${g.level==='hard'?' · Finish with a shot to the face.':''}`:lead(this),3.8);
      }
    }
  }
  putAway(){
    if(this.loading&&this.age>=.62)this.racks[this.kind].spent=0;
    this.loading=false;this.ads=0;
  }
  toggle(){
    if(!this.taken||this.busy())return;
    this.out=!this.out;this.putAway();this.g.emit('pickup',null,{item:'gun'});
  }
  swap(){
    if(!this.heron||!this.fisher||this.busy())return;
    this.putAway();this.kind=this.other;this.out=true;
    this.g.emit('pickup',null,{item:'gun'});this.g.note(`${this.spec.name} · within ${this.spec.range} metres`,1.8);
  }
  reload(){
    const g=this.g;
    if(!this.out||this.loading||this.loaded===this.spec.capacity||this.busy())return;
    if(!this.reserve){g.note(this.loaded?'One in the chamber. No spares.':lead(this),3.5);return;}
    this.loading=true;this.reloadAt=g.time;this.age=0;
    this.loadFrom=this.loaded;this.loadCount=Math.min(this.reserve,this.spec.capacity-this.loaded);
    g.emit('reload',null,{spent:this.spent});
    if(this.hits===1)g.thoughts.once('second',true);
  }
  tick(dt,u){
    if(!this.out)return;
    const g=this.g;
    if(this.busy()){this.putAway();return;}
    this.ads=damp(this.ads,u.aim&&!this.loading&&!g.run?1:0,17,dt);
    if(!this.loading)return;
    const prev=this.age,t=g.time-this.reloadAt,extra=(this.loadCount-1)*.97;this.age=t;
    if(t>=.62&&prev<.62&&this.spent)g.emit('eject',null,{both:this.spent===3});
    if(t>=1.72&&prev<1.72||extra&&t>=2.69&&prev<2.69)g.emit('chamber');
    if(t>=2.38+extra&&prev<2.38+extra){
      // Until the latch shuts, a top-up or cancelled reload leaves the
      // original live round in place and costs no shells. Spent hulls eject.
      const rack=this.racks[this.kind];
      rack.loaded+=this.loadCount;rack.spent=0;this.reserve-=this.loadCount;
      g.emit('latch');g.noise(g.player,11);
    }
    if(t>=2.7+extra)this.loading=false;
  }
  fire(){
    const g=this.g,h=g.hunter;
    if(!this.out||this.busy()||this.loading)return;
    if(!this.loaded){g.emit('click');g.note(this.reserve?'Empty. I need to reload.':lead(this),2.5);return;}
    if(g.run||g.shoulder>.25){g.note('Slow down to fire.',1.35);return;}
    if(g.time-this.fireAt<.54)return;
    aim.copy(g.lightDirection);from.copy(g.lightOrigin);
    end.copy(from).addScaledVector(aim,range);
    let wall=g.space.ray(from,end,null,false,true)*range;
    for(let d=.28;d<wall;d+=.28){
      if(from.y+aim.y*d<=g.space.ground(from.x+aim.x*d,from.z+aim.z*d)){
        wall=d;break;
      }
    }
    if(wall<.88||g.space.ray(g.eye,from,null,false,true)<.999){g.note('No room. Step back.',1.3);return;}
    // On Hard only the finishing shot needs the moving head. A nearer
    // shoulder must neither mask a valid hit nor lend it extra range.
    const finish=g.level==='hard'&&this.hits===1;
    const head=finish?hitDistance(g,wall,true):Infinity;
    const d=head<wall?head:hitDistance(g,wall);
    const rack=this.racks[this.kind];
    this.rightShot=rack.loaded===2;
    rack.spent|=this.kind==='heron'||this.rightShot?1:2;
    rack.loaded--;this.fireAt=g.time;this.wound=d<wall;
    this.impact=Math.min(d,wall)<range?from.clone().addScaledVector(aim,Math.min(d,wall)):null;
    g.emit('fire',g.eye,{short:this.kind==='fisher',inside:!!g.space.room(g.player.x,g.player.y,g.player.z)});
    g.noise(g.player,500,4);
    if(!this.wound){
      if(this.impact)g.emit('pellets',this.impact);
      return;
    }
    this.hitAt=g.time;this.dodge=0;
    if(d>this.spec.range){
      h.disable(.68,false);g.emit('wound',h.muzzle);g.note('Too far. Let it come closer.',2.1);return;
    }
    if(finish&&head>=wall){
      h.disable(.68,false);g.emit('wound',h.muzzle);g.note('It’s still up. Aim for the face.',2.5);return;
    }
    if(++this.hits===1){
      if(g.level==='hard'){
        const side=2*g.rand()-1;
        this.dodge=(side<0?-.8:.8)+.2*side;
      }
      h.disable(2.1,false);g.emit('wound',h.muzzle);
      g.note(g.level==='hard'?'It’s hurt. Aim for the face.':'It’s hurt. One more.',2);return;
    }
    h.mode='dead';h.speed=h.alert=h.stun=0;h.door=null;h.visible=false;
    g.shadow=g.tension=g.transition=g.speed=0;g.phase='slain';g.replyAt=-1;g.stopTape();
    g.thoughts.interrupt();g.emit('kill',h.feet);g.note('',0);
  }
}
