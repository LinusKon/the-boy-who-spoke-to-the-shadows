// These are thoughts, not sounds in the world: they never mark the boy's
// position. The subtitle points follow a single, uninterrupted recording.
const letter=[
  [0,'Oh shit.'],
  [1.77,'Set your traps before dark.'],
  [3.88,'Find a place to hide.'],
  [5.56,'The boy speaks to the shadows.'],
  [7.8,'Last night one answered… in my voice.'],
  [11.12,'That’s strange. That’s my handwriting.']
];
const lines={
  letter:[14.1],
  cord:[3.65,'Twine… I could string it across a door.'],
  can:[3.24,'Hang these on a wire. I’d hear it coming.'],
  wedge:[2.62,'These might hold a door shut.'],
  flour:[3.37,'Flour. I could see its tracks.'],
  flash:[4.05,'One of Dad’s flash cubes. Bright enough to blind it.'],
  drop:[3.52,'One step… and all that comes down.'],
  wire:[2.33,'Remember where you put that.'],
  knocker:[2.86,'Let it hear that instead of me.'],
  shelter:[2.24,'I could hide in there.'],
  closet:[3.67,'See that crack? I could watch it from inside.'],
  under:[3.05,'I could fit under there. Just.'],
  hay:[2.65,'I could bury myself in that.'],
  water:[4.4,'One hollow reed. I could stay under for hours.'],
  perch:[2.88,'From up here, I’d see it coming.'],
  shells:[3.87,'Four left. Why are there so many empties?'],
  glass:[5.55,'It’s holding the glass shut. What if I get it to follow me instead?'],
  seat:[3.92,'A seat that keeps swinging. I know where that is.'],
  key:[2.21,'That’s the same bird.'],
  clear:[3.44,'The glass. I bet it’s clear now.'],
  gun:[2.91,'Single shot. I can’t miss.'],
  second:[2.69,'Come on… come on!'],
  run:[2.08,'Run! Run!'],
  still:[1.8,'Don’t breathe.'],
  wait:[2.04,'Where did it go?']
};
const refuge={closet:'closet',hay:'hay',reed:'water',bed:'under',crawl:'under'};

export class Thoughts {
  said=new Set();
  constructor(game){this.g=game;}
  reset(){
    this.said.clear();this.line=this.next=this.spot=null;this.at=this.until=this.check=0;
  }
  interrupt(){
    if(this.line){
      if(this.line==='letter'&&!this.g.recognized)this.said.delete('letter');
      this.g.emit('quiet');
    }
    this.line=this.next=null;this.until=0;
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
    if(!urgent&&this.busy){
      // A short delay for two items on one table; never replay a backlog
      // of observations about another room in the middle of a chase.
      this.next=id;this.expires=g.time+3.4;return;
    }
    if(urgent)this.interrupt();
    this.said.add(id);this.line=id;this.next=null;
    this.at=g.time;this.until=g.time+lines[id][0];
    g.emit('thought',null,{id});
  }
  get busy(){
    const g=this.g;
    return g.time<this.until||g.replyAt>=0||g.time<g.replyUntil||g.playingUntil>g.time&&!g.recorder;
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
  tick(){
    const g=this.g,h=g.hunter,t=g.time;
    if(this.line==='letter'&&t-this.at>=letter.at(-1)[0])g.recognized=true;
    if(t>=this.until)this.line=null;
    if(t<this.check)return;
    this.check=t+.12;
    const danger=g.phase==='night'&&(h.visible||g.tension>.48);
    if(this.next&&(t>=this.expires||danger))this.next=null;
    if(this.next&&!this.busy)this.once(this.next);
    if(g.phase==='night'){
      const gap=g.player.distanceToSquared(h.feet);
      if(g.hidden&&!h.proof&&g.holding&&gap<63&&!this.said.has('still'))this.once('still',true);
      if(danger&&g.run&&g.speed>4&&h.mode==='hunt'&&gap<28**2&&!this.said.has('run'))this.once('run',true);
      const gun=g.gun;
      if(!this.busy&&gun.clearAt>=0&&gun.touched>=0&&gun.unlocked<0&&
          g.player.distanceToSquared(g.space.quest.cabinet)<13**2)this.once('clear');
    }
    if(g.run||g.hidden||g.reading||g.travel||g.building||danger||g.time<5||!g.recognized&&g.phase!=='night'){
      this.spot=null;return;
    }
    const target=g.interaction();
    const spot=target?.type==='hide'?target.v:null;
    if(spot!==this.spot){this.spot=spot;this.since=t;}
    if(spot&&t-this.since>.35)this.discover(spot);
  }
}
