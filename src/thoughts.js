import {clues} from './heron.js';
import {start} from './rules.js';

// These are thoughts, not sounds in the world: they never mark the boy's
// position. The subtitle points follow a single, uninterrupted recording.
const letter=[
  [0,'Oh shit.'],
  [1.8,'“I taught my shadow how to speak.'],
  [4.7,'Now I must hide, and it must seek.'],
  [8.25,'Set traps. Stay still. Keep out of sight.'],
  [12.1,'It wears my voice till morning light.'],
  [15.05,'And if you hear me at the door…'],
  [17.15,'it isn’t me.'],
  [18.45,'Not anymore.”'],
  [20.8,'That’s… that’s my handwriting.']
];
// The last couplet is still wet. It comes up under his eyes as he gets there.
export const lastLines=[15.5,3.4];
const lines={
  letter:[23.45],
  flee:[4.29,'Shit. What was that? I need to get out. Now!'],
  solve:[3.24,'It’s a riddle. That’s where he hid the key.'],
  knife:[3.01,'I can cut that twine. Make a snare.'],
  shoes:[4.1,'Those are my shoes. Why are my shoes out here?'],
  paper:[4.95,'“Boy missing a third night.” But… I’m right here.'],
  mirror:[2.2,'Why can’t I see myself?'],
  scared:[3.25,'Oh God! Oh God!'],
  weak:[3,'No, no, not out here. Stay on.'],
  cell:[3.63,'Still sealed. Might fit my flashlight.'],
  deadwire:[2.2,'Someone cut the wire.'],
  answer:[4.13,'Hello? Hello? Is anybody there?'],
  lineverse:[6.03,clues.line],
  gone:[1.75,'It was right behind me.'],
  lookback:[2.3,'Don’t look back. Don’t look back!'],
  coming:[1.55,'It’s still coming!'],

  thatwas:[2.1,'That was my voice.'],
  dawn:[3.95,'The sun’s up. Where’s my shadow?'],
  watched:[3.5,'I keep feeling like… something’s watching me.'],
  quiet:[1.97,'I think it’s gone.'],
  cord:[4.95,'Mom’s clothesline. One knot at each end… ankle high.'],
  can:[3.16,'Hear that? I could hang these on a string.'],
  wedge:[4.51,'Grandpa used these to keep the doors open. I need them shut.'],
  flour:[5.43,'Look at that. A handprint in the flour. Too long to be mine.'],
  flash:[5.9,'Dad saved these for birthdays. One flash… right in its eyes.'],
  bell:[3.08,'There. I’ll hear every step now.'],
  mouse:[3,'Run that way, little guy. I’ll go this way.'],
  drop:[3.52,'One step… and all that comes down.'],
  wire:[2.33,'Remember where you put that.'],
  knocker:[2.86,'Let it hear that instead of me.'],
  shelter:[2.24,'I could hide in there.'],
  closet:[3.67,'See that crack? I could watch it from inside.'],
  under:[3.05,'I could fit under there. Just.'],
  hay:[2.65,'I could bury myself in that.'],
  water:[4.28,'One end just above the water. Keep dead still.'],
  perch:[2.88,'From up here, I’d see it coming.'],
  shells:[4.52,'All those empty shells. What was Dad shooting at?'],
  lock:[3.84,'Shit. Padlock. What does that say?'],
  riddle:[6.53,clues.cabinet],
  rush:[3.27,'Shit. Where’s the gun? Think!'],
  key:[2.21,'That’s the same bird.'],
  keyHome:[2.62,'Got it. Back to the washhouse. Hurry.'],
  case:[7.81,'Another lock. '+clues.case],
  copper:[3.42,'A brass fish. Like the one on that case.'],
  double:[3.37,'Two barrels. One for each eye.'],
  hint_stables:[4.73,'The stables. Dad kept shells there. Maybe I can find his gun.'],
  hint_box:[4.95,'Behind glass. Where we wash the sheets. I should check the washhouse.'],
  hint_bird:[3.82,'The white bird on this key… I saw it in the stables.'],
  hint_fish:[3.53,'A fish on the key. Who used to take the boat out?'],
  hint_ropes:[4.6,'Two ropes… a seat that rocks. Where did I see that?'],
  hint_board:[3.75,'Under the last board. Somewhere out over the water.'],
  hint_birdLock:[3.29,'I have the key. I could get to the washhouse.'],
  hint_fishLock:[4.04,'That brass fish… I should try the case in the cabin.'],
  hint_birdOpen:[3.75,'I left the gun in the washhouse. The cabinet’s open.'],
  hint_fishOpen:[3.37,'The case is open. I left the gun in the cabin.'],
  trip:[2.88,'It fell! Bought me a few seconds.'],
  crash:[2.70,'That won’t hold it long.'],
  gave:[1.84,'It’s getting back up.'],
  blind:[2.52,'It can’t see me. Move.'],
  tangle:[1.59,'It’s caught. Go!'],
  seen:[1.72,'It saw me.'],
  noticed:[2.06,'I can feel its breath.'],
  scratched:[2.88,'Those scratches are on the inside.'],
  gun:[2.91,'Single shot. I can’t miss.'],
  second:[2.69,'Come on… come on!'],
  run:[2.08,'Run! Run!'],
  still:[1.8,'Don’t breathe.'],
  wait:[2.04,'Where did it go?']
};
const refuge={closet:'closet',hay:'hay',reed:'water',bed:'under',crawl:'under'};

// Same order as the notebook's lead: open lock, matching key, then
// unsolved inscriptions. Finding a key first doesn't imply seeing its lock.
function memoryFor(a){
  if(a.unlocked>=0)return 'hint_birdOpen';
  if(a.caseAt>=0)return 'hint_fishOpen';
  if(a.key&&(a.read||a.box))return 'hint_birdLock';
  if(a.copper)return a.caseRead?'hint_fishLock':'hint_fish';
  if(a.caseRead)return 'hint_board';
  if(a.read)return 'hint_ropes';
  if(a.key)return 'hint_bird';
  return a.box?'hint_box':'hint_stables';
}
const destination={
  hint_stables:'barn',hint_box:'white',hint_birdLock:'white',
  hint_birdOpen:'white',hint_fishLock:'mill',hint_fishOpen:'mill'
};

export class Thoughts {
  said=new Set();
  get memory(){return this.line?.startsWith('hint_');}
  constructor(game){this.g=game;}
  reset(){
    this.said.clear();this.line=this.next=this.spot=this.sight=this.porch=this.after=null;this.at=this.until=this.check=0;
    this.recallAt=0;
  }
  interrupt(){
    if(this.line){
      if(this.line==='letter'&&!this.g.recognized)this.said.delete('letter');
      this.g.emit('quiet');
    }
    this.line=this.porch=this.next=this.after=null;this.until=0;
  }
  get caption(){
    if(this.line==='letter'){
      const age=this.g.time-this.at;
      for(let i=letter.length-1;i>=0;i--)if(age>=letter[i][0])return letter[i][1];
    }
    if(this.line)return lines[this.line][1];
    return this.g.time<this.g.messageUntil?this.g.message:'';
  }
  once(id,urgent=false){
    if(this.said.has(id))return;
    const g=this.g;
    // The first thing he notices on the pier is his shoes, not a
    // crafting tutorial. With a knife the idea occurs at the bench.
    if(id==='cord'&&(g.bag.knife||g.phase==='sunset'&&g.player.distanceToSquared(start)<15**2))return;
    if(urgent||this.memory)this.interrupt();
    if(!urgent&&this.busy){
      // A short delay for two items on one table; never replay a backlog
      // of observations about another room in the middle of a chase.
      this.next=id;this.expires=g.time+3.4;return;
    }
    this.said.add(id);this.line=id;this.next=null;
    this.at=g.time;this.until=g.time+lines[id][0];
    g.emit('thought',null,{id});
  }
  get busy(){
    const g=this.g;
    return g.time<this.until||g.replyAt>=0||g.time<g.replyUntil||g.playingUntil>g.time&&!g.recorder;
  }
  // Looks round and there is nothing there. Or there is a hand on a corner.
  haunted(h,t){
    const g=this.g;
    if(!h.ambush||g.hidden)return;
    if(h.ambush.amount>.53&&!this.said.has('scared')&&h.ambush.seen>.06){
      g.flinch=t;this.once('scared',true);return;
    }
    if(!this.said.has('gone')&&t-h.vanishedAt>.7&&t-h.vanishedAt<8&&!this.busy&&
      g.scratch.subVectors(h.vanished,g.eye).normalize().dot(g.look)>.86&&g.space.ray(g.eye,h.muzzle)<.98)this.once('gone');
  }
  // A handful of things in the world mean something to him. He has to face
  // them, close by, with nothing in between, for as long as it takes to see.
  look(t){
    const g=this.g;let found=null;
    for(const s of g.space.sights){
      if(this.said.has(s.id)||g.eye.distanceToSquared(s)>s.reach**2||s.front&&g.eye.z<s.z+s.front)continue;
      if(g.scratch.subVectors(s,g.eye).normalize().dot(g.look)>.9&&g.space.ray(g.eye,s)>.9){found=s;break;}
    }
    if(found!==this.sight){this.sight=found;this.seen=t;}
    if(found&&t-this.seen>.45&&!this.busy)this.once(found.id);
  }
  discover(place){
    const g=this.g;
    if(g.shelters.has(place))return;
    g.shelters.add(place);
    if(g.phase==='morning'||!g.recognized&&g.phase!=='night'||g.tension>.28||g.hunter.visible)return;
    const specific=place.id==='oak.lookout'?'perch':refuge[place.kind];
    if(!this.said.has('shelter'))this.once('shelter');
    else if(specific)this.once(specific);
  }
  remember(h,t,gap){
    const g=this.g;
    // Leave room to listen, even through a solid wall. Recheck during
    // speech: a knock, a tightening search or a reply wins.
    if(g.gun.taken||h.visible||h.proof||h.blind===g.hidden||h.mode==='hunt'||h.ambush||
      gap<22**2||g.tension>.19||g.holding||g.gasp||g.under||g.cellTime>=0||
      t-g.mishear.time<2||t<g.messageUntil||g.replyAt>=0||t<g.replyUntil||
      t<g.playingUntil||this.next||!this.memory&&this.busy){
      if(this.memory)this.interrupt();
      this.recallAt=Math.max(this.recallAt,t+5);
      return;
    }
    if(this.memory||t<this.recallAt||t-g.hideAt<18||g.survived<6||!g.space.quest)return;
    const id=memoryFor(g.gun),duration=lines[id][0],house=destination[id],p=g.player;
    if(this.said.has(id)||
      g.mode!=='endless'&&g.difficulty.night-g.survived<duration+2||
      house&&g.space.room(p.x,p.y,p.z)?.house===house)return;
    this.once(id);this.recallAt=t+75;
  }
  tick(){
    const g=this.g,h=g.hunter,t=g.time;
    if(this.memory&&(!g.hidden||g.hideAt>this.at||g.phase!=='night'))this.interrupt();
    if(this.line==='letter'&&!g.recognized&&t-this.at>=letter.at(-1)[0]){
      g.recognized=true;
      // A reply on the porch, not a forced camera turn or a spawn. Never
      // swing the door on a reader who has moved away or into the doorway.
      const door=g.space.doors.find(d=>d.id==='farm.kitchen.@Veranda');
      if(door&&!door.broken&&g.reading&&g.phase==='sunset'&&g.player.distanceToSquared(door)<13){
        g.setDoor(door,false,false);
        if(!door.open){this.porch=door;this.knock=t+2.73;this.answer=this.knock+1.08;}
      }
    }
    const d=this.porch;
    if(d){
      if(d.open||d.broken||g.phase!=='sunset'||g.player.distanceToSquared(d)>20)this.porch=null;
      else if(t>=this.answer){
        g.emit('mimic',{x:d.x-.21,y:d.y+1.42,z:d.z},{line:'inside'});
        g.note('“Let me in. It’s only me.”',3);g.replyUntil=g.messageUntil;
        this.after='flee';this.until=g.replyUntil+.13;this.porch=null;
      }else if(t>=this.knock){
        g.emit('knuckle',{x:d.x,y:d.y+1.1,z:d.z});this.knock=Infinity;g.replyUntil=this.answer;
      }
    }
    if(t>=this.until){
      const ended=this.line,answer=this.after;
      this.line=this.after=null;
      if(ended==='lock'&&!g.gun.key)this.once('riddle',true);
      else if((ended==='riddle'||ended==='case')&&!this.said.has('solve')){
        // Let the last word settle. Picking up the key or being caught
        // while he reads cancels this thought. No stale hint later.
        this.after=ended;this.until=t+.59;
      }else if(answer==='flee')this.once('flee',true);
      else if(answer==='riddle'&&!g.gun.key||answer==='case'&&!g.gun.copper)this.once('solve',true);
    }
    if(t<this.check)return;
    this.check=t+.12;
    const danger=g.phase==='night'&&(h.visible||g.tension>.48);
    this.haunted(h,t);
    if(this.next&&(t>=this.expires||danger))this.next=null;
    if(this.next&&!this.busy)this.once(this.next);
    if(!this.busy&&!this.said.has('scratched')&&g.atMarks)this.once('scratched');
    if(g.phase==='night'){
      const gap=g.player.distanceToSquared(h.feet);
      if(g.hidden)this.remember(h,t,gap);
      if(g.hidden&&!h.proof&&g.holding&&gap<63&&!this.said.has('still'))this.once('still',true);
      if(danger&&g.run&&g.speed>4&&h.mode==='hunt'&&gap<28**2){
        if(!this.said.has('run')){this.once('run',true);this.fled=t;}
        else if(!this.busy&&g.glance>.9&&t-this.fled>14)this.once('lookback');
      }
      if(!this.busy){
        const a=g.gun;
        if(g.hidden&&g.hidden===h.blind&&h.sniff>1.3&&h.sniff<3.4){
          // This time the whisper comes *through* the door. The hunter
          // knows the boy's words, not his location: do not call hear().
          if(!this.said.has('mimic')){
            this.said.add('mimic');
            g.emit('mimic',h.muzzle,{line:'out'});g.note('“It’s gone. You can come out now.”',2.6);
            g.replyUntil=g.messageUntil;this.once('thatwas');
          }else this.once('noticed');
        }
        else if((h.trap==='can'||h.trap==='drop')&&t-h.trapAt<4.4&&h.stun>0&&h.stun<1.1&&gap<21**2&&
          g.scratch.subVectors(h.muzzle,g.eye).normalize().dot(g.look)>.74&&h.clearLine(g.eye,h.muzzle,1))this.once('gave');
        else if(a.hits===1&&h.stun<=0&&t-a.hitAt<12&&t-a.hitAt>2.2&&!this.said.has('coming'))this.once('coming');
        else if(!a.taken&&(a.box||a.read||a.caseRead)&&this.said.has('run')&&g.survived>24&&h.stun<.1&&
          !g.hidden&&g.exertion>.61&&g.run&&danger&&gap<30**2)this.once('rush');
      }
    }
    if(g.phase==='sunset'&&!this.busy&&!g.hidden&&!g.reading&&!g.travel){
      // On the bank, once the footsteps on the dock are out of earshot.
      if(!this.said.has('watched')&&g.trace[0].count&&g.readAt<0&&g.player.x>start.x+14&&g.player.x<77&&
        g.player.distanceToSquared(start)<34**2)this.once('watched');
      else if(!this.said.has('knife')&&g.bag.knife&&g.bag.cord&&!g.kits.snare&&g.space.bench&&
        g.player.distanceToSquared(g.space.bench)<2.48**2)this.once('knife');
    }
    if(g.run||g.hidden||g.reading||g.travel||g.building||danger||g.time<5){
      this.spot=this.sight=null;return;
    }
    this.look(t);
    if(!g.recognized&&g.phase!=='night'){this.spot=null;return;}
    const target=g.interaction();
    const spot=target?.type==='hide'?target.v:null;
    if(spot!==this.spot){this.spot=spot;this.since=t;}
    if(spot&&t-this.since>.35)this.discover(spot);
  }
}
