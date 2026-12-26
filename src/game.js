import {Vector3} from 'three';
import {touches} from './space.js';
import {Navigation, straight, hunterRadius, hunterHeight} from './navigation.js';
import {Tracker} from './tracker.js';
import {trailStops} from './patrol.js';
import {Mishear} from './mishear.js';
import {threshold, veiled} from './traps.js';
import {mount,under} from './ambush.js';
import {Heron} from './heron.js';
import {Thoughts,lastLines} from './thoughts.js';
import {tracks,witness} from './imprints.js';
import {start, warning, levels, materials, recipes, trapKeys, preferredParts, recordings, questions, flat, clamp, smooth, mix, damp, facing, deltaYaw} from './rules.js';
import {Workbench} from './workbench.js';
import {voltage,tickLamp,replaceCell,lampAngle,lampRange} from './cell.js';
import {bite,strike} from './night.js';

const RADIUS=.275, BODY=1.62, STEPS=.025;
const hold=.8;
const wornCharge=14; // Ordinary beam seconds left in the old flashlight.
const coverRange={closet:9,bed:5,crawl:6,screen:8,hay:6,reed:13};
const firstStep=.56;
const emptyInput={};

export class Game {
  player=new Vector3(); eye=new Vector3(); look=new Vector3();
  lightOrigin=new Vector3(); lightDirection=new Vector3();
  scratch=new Vector3();
  found=new Set(); taken=new Set(); shelters=new Set(); traps=[]; clouds=[];
  stats={};
  bench=new Workbench(this);
  mice=[];
  mishear=new Mishear();
  gun=new Heron(this);
  thoughts=new Thoughts(this);
  trace=tracks.map(()=>({at:-1,watch:0,count:0}));

  constructor(space,sound,rand=Math.random,spawn=start){
    this.space=space;this.sound=sound;this.rand=rand;this.spawn=spawn;
    this.nav=new Navigation(space);
    this.routes=[spawn,...space.hides.map(h=>h.entry),...space.links.map(h=>h.a),...trailStops(space)];
    this.hunter=new Tracker(this);
    this.reset('story');
  }

  emit(kind,point=null,options){this.sound.emit(kind,point,options)}
  note(text,seconds=3,clue=false){
    this.message=text;this.messageUntil=this.time+seconds;this.inscription=clue;
  }
  // Routine notices mustn't erase an inscription while he is reading it.
  remind(text,seconds){
    if(!this.inscription||this.time>=this.messageUntil)this.note(text,seconds);
  }

  pickup(kind,number){
    this.picked=kind;this.quantity=number;this.pickTime=this.time;
    this.emit(kind==='heron'||kind==='fish'?'key':'pickup',null,{item:kind});
  }

  noise(point,range,priority=1,running=false,step=false){
    const n=range<=6?1:range<=19?2:3;
    if(step){this.stepLevel=n;this.stepUntil=this.time+.49;}
    else if(n>=this.loudness||this.time>=this.loudUntil){this.loudness=n;this.loudUntil=this.time+.78;}
    this.hunter.hear(point,range*this.difficulty.hearing,priority,running);
  }

  reset(mode,level='normal'){
    this.level=level;this.difficulty=levels[level];
    this.bench.clear();this.bench.open=false;this.kits=Object.fromEntries(trapKeys.map(k=>[k,0]));this.mice.length=0;
    this.callAt=-1;this.loudUntil=this.stepUntil=0;this.loudness=this.stepLevel=0;
    this.picked=null;this.pickTime=-10;this.result=null;this.readVerse=false;
    this.hidden?.pose?.(false);
    for(const h of this.space.hides){h.torn=false;h.pull?.(0);}
    this.knocked=null;this.lineFound=false;this.lineAt=this.ringAt=-1;this.repeats=0;
    this.sound.reset();this.hunter.reset();this.mishear.reset();this.gun.reset();
    for(const d of this.space.doors){
      d.open=d.initial;d.broken=d.fall=d.impactSide=0;d.brace=null;d.amount=+d.initial;this.space.poseDoor(d,d.amount);
    }
    for(const r of this.space.rattles){r.boy=r.creature=false;r.at=-1;}
    this.mode=mode; this.phase='sunset';this.time=0;this.evening=this.difficulty.prep;
    this.survived=0;this.transition=0;this.night=0;this.dawn=0;
    this.frozen=mode==='explore';this.lamp=false;this.focus=false;this.boost=1;
    this.hasLamp=mode==='endless';this.cell=this.hasLamp?wornCharge:0;
    this.cells=+(level==='easy');this.cellTime=-1;this.flinch=-10;
    this.focusBlocked=false;this.tube=this.under=false;this.shoulder=this.glance=0;
    this.speed=0;this.run=false;this.tired=false;this.crouching=false;this.exertion=0;
    this.stamina=1;this.air=1;this.holding=false;this.gasp=false;this.bob=0;
    this.lean=0;this.dip=0;this.stance=1.57;this.distance=0;this.stepLength=firstStep;
    this.yaw=this.spawn.yaw; this.pitch=this.spawn.pitch;this.player.copy(this.spawn);
    this.hidden=null;this.hideAt=this.exitAt=-Infinity;this.travel=null;this.preview=null;this.building=null;
    this.reading=false;this.readAt=this.writeAt=-1;this.recognized=false;
    for(const mark of this.trace){mark.at=-1;mark.watch=mark.count=0;}
    this.birdAt=-1;
    this.thoughts.reset();
    this.taken.clear();this.found.clear();this.shelters.clear();this.traps.length=0;this.clouds.length=0;
    this.bag=Object.fromEntries(Object.keys(materials).map(id=>[id,0]));this.stats.sprung=0;
    this.tape=null;this.recorder=null;this.playingUntil=-1;this.lastPulse=-1;
    this.replyAt=-1;this.replyUntil=this.nextCall=this.calls=0;
    this.shadow=0;this.tension=0;this.flash=null;this.cut=0;
    this.face=null;this.caughtIn=this.caughtBy=null;this.caughtUnder=false;this.attack=0;this.impactAt=-1;this.note('',0);
    this.pose(1,emptyInput);
  }

  begin(mode,level){
    this.reset(mode,level);
    if(mode==='endless')this.skipEvening();
  }

  exploreDawn(){
    // Keep the body for the win scene. When the boy steps back into the
    // morning, leave neither a visible body nor a blocked doorway behind.
    if(this.hunter.mode==='dead')this.hunter.reset();
    this.phase='morning';
  }

  skipEvening(){
    if(this.phase!=='sunset')return;
    this.frozen=false;this.evening=Math.min(this.evening,9);
    this.note(this.mode==='endless'?'There won’t be a sunrise this time.':'Last light.',3.5);
  }

  get beam(){return this.hasLamp&&this.lamp&&this.cellTime<0?voltage(this.cell,!!this.hidden):0;}
  changeCell(){replaceCell(this);}

  changeLamp(){
    if(this.hidden?.kind==='reed'){
      if(this.gasp&&!this.tube){this.note('Catch my breath first.',1.4);return;}
      this.under=!this.under;
      this.emit('dive',this.eye,{under:this.under});
      if(this.under&&!this.tube)this.note('No air. I need a hollow reed.',1.4);
      return;
    }
    if(this.cellTime>=0)return;
    if(!this.hasLamp||!this.cell){replaceCell(this,true);return;}
    this.lamp=!this.lamp;
    if(!this.lamp&&this.focus){this.focus=false;this.focusBlocked=true;}
    this.emit('torch');
  }

  blocksLeaf(d){
    const p=this.player;
    for(const leaf of d.leaves)if(touches(leaf,p.x,p.y,p.z,RADIUS,BODY))return true;
    return false;
  }

  setDoor(d,open,byPlayer=true){
    if(open===d.open||d.broken)return;
    if(open&&this.blocksLeaf(d)){this.note('Step back from the door.',1.5);return;}
    const p=this.player,h=this.hunter.feet;
    if(!open&&(touches(d.box,p.x,p.y,p.z,RADIUS,BODY)||
      this.hunter.mode!=='away'&&(touches(d.box,h.x,h.y,h.z,.27,1.42)||
        touches(d.box,this.hunter.muzzle.x,h.y,this.hunter.muzzle.z,.48,1.42)))){
      this.note('Something’s in the way.',1.5);return;
    }
    if(open&&d.brace){
      if(d.brace.wear&&d===this.hunter.door){this.note('It’s pushing against the wedges.',1.35);return;}
      this.removeTrap(d.brace,false);
      this.note('I pulled the wedges out.',1.7);
    }
    d.open=open;if(!open)d.box.enabled=true;
    const range=byPlayer?this.run?34:this.crouching?6:18:18;
    this.emit('door',d,{open,range});
    if(byPlayer)this.noise(d,range);
  }

  coverSound(h,point,enter,shove=false){
    const range=coverRange[h.kind]*(this.crouching?4/9:enter&&this.run?1.5:1);
    this.emit('hide',point,{hide:h.kind,enter,weight:shove?1:range/9});
    this.noise(point,shove?42:range);
  }

  hide(h){
    if(h.torn){this.note('That door won’t close again.',1.45);return;}
    const seen=this.hunter.sees();
    if(seen)this.shelters.add(h);else this.thoughts.discover(h);
    this.reading=false;
    this.hidden=h;this.hideAt=this.time;this.player.copy(h.entry);this.speed=0;
    this.yaw=h.yaw;this.pitch=this.lean=this.dip=this.shoulder=this.glance=0;
    this.under=this.tube=false;this.gun.putAway();
    this.lamp=this.focus=false;this.focusBlocked=true;this.cut=.28;
    this.hunter.eyeContact=this.hunter.breathEvidence=0;
    this.build(null);h.pull?.(0);h.pose?.(true);
    this.hunter.visible=this.hunter.farLock=false;this.hunter.exposure=0;
    this.coverSound(h,h.entry,true);
    if(seen){
      this.hunter.witnessed(h);this.note('It saw me go in.',2.8);
    }else if(h.kind==='reed')this.note('One of these reeds must be hollow.',2.7);
    else this.note('',0);
    this.pose(0,emptyInput);
  }

  reedReady(){
    const stalk=this.hidden?.reed;
    if(!stalk||this.tube)return false;
    const at=this.scratch.subVectors(stalk,this.eye);at.y-=.47*this.dip;
    return at.normalize().dot(this.look)>.974;
  }

  emerge(other=false){
    const h=this.hidden,hound=this.hunter,witnessed=hound.proof===h;
    const pry=witnessed?hound.pry:-1,shove=this.phase==='night'&&pry>=0;
    if(shove&&pry<.28){this.note('It has the door. Wait for the pull.',.48);return;}
    const dest=other&&h.exit?h.exit:h.entry;
    this.player.copy(dest);this.hidden=null;this.cut=pry<0?.27:shove?.22:0;this.holding=false;
    // Keep pursuing the witnessed entrance unless the exit is actually heard or seen.
    this.exitAt=this.time;
    hound.proof=hound.proofReason=null;hound.windup=0;
    if(shove){
      h.torn=true;h.pull?.(1);hound.follow(dest,'hunt');hound.lastSeen=this.time;
      const side=deltaYaw(h.yaw+Math.PI,hound.yaw)<0?-1:1;
      hound.recoil('shove',1.65,side);this.emit('slam',h.entry);this.note('Run!',1.15);
    }
    this.under=this.tube=false;this.dip=0;this.lean=0;this.stance=1.54;h.pose?.(false);
    this.coverSound(h,dest,false,shove);
    this.pose(0,emptyInput);
    if(this.phase==='night'&&this.thoughts.said.has('still')&&!witnessed&&hound.feet.distanceToSquared(dest)>36&&
        !hound.clearLine(this.eye,hound.muzzle,2))this.thoughts.once(this.thoughts.said.has('quiet')?'wait':'quiet');
  }

  takeLink({link,from,to}){
    this.travel={from,to,t:0};this.player.copy(from);this.emit('board',from);
    this.noise(from,22); this.build(null);this.note(link.name,1.6);
  }

  // Aim disambiguates e.g. two supplies on the same table. A closed door or
  // solid wall hides prompts on the far side. Hiding anchors are on the near
  // side of the visual cavity so the player never needs to click through it.
  interaction(){
    if(this.travel||this.hidden||this.building||this.shoulder>.45)return null;
    const space=this.space,p=this.player,eye=this.eye,point=this.scratch;
    let best=null,score=-Infinity;
    const offer=(type,v,where,raise,r,bonus,ignore)=>{
      if(this.cellTime>=0&&type!=='door')return;
      const d=flat(where,p);
      if(d>r||Math.abs(where.y+raise-eye.y)>1.82)return;
      point.copy(where);point.y+=raise;
      const length=eye.distanceTo(point);
      if(length>2.3)return;
      let alignment=length>.03?this.look.dot(point.sub(eye))/length:1;
      if(type==='hide'||type==='link'){
        if(Math.abs(p.y-where.y)>.52)return;
        if(type==='hide')alignment=Math.max(alignment,Math.cos(deltaYaw(this.yaw,facing(p,v.eye)))*.82);
        if(d<.84)alignment=Math.max(alignment,.61);
      }else if(type==='door'){
        if(eye.y<v.box.y0||p.y>=v.box.y1)return;
        alignment=Math.max(alignment,Math.cos(deltaYaw(this.yaw,facing(p,where)))*.76);
      }
      if((v.height&&type==='trap'||type==='key')&&alignment<.84)return;
      if(v.kind==='knife'&&alignment<.98)return;
      if(type==='copper'?alignment<.89:alignment<.35&&d>.45)return;
      // Ease out the reach bias on a direct look at small props, so a
      // nearby item can't eclipse the one under the reticle.
      const bias=bonus-d*.34;
      const tabletop=type==='letter'||type==='flashlight'||type==='cell'||type==='material';
      const value=alignment*2.4+(tabletop?mix(bias,.3,smooth(.98,1,alignment)):bias);
      if(value<=score)return;
      point.copy(where);point.y+=raise;
      if((1-space.ray(eye,point,ignore))*length>(type==='copper'?0:.17))return;
      best={type,v};score=value;
    };
    for(const o of space.tapes)if(!this.found.has(o.id))offer('tape',o,o,.06,1.8,.28);
    for(const o of space.loot)if(!this.taken.has(o))offer('material',o,o,o.kind==='knife'?.013:.11,1.8,.27);
    for(const o of space.cells)if(!this.taken.has(o))offer('cell',o,o,.036,1.76,.24);
    if(space.exchange)offer('line',space.exchange,space.exchange,0,1.48,.36);
    if(space.letter)offer('letter',space.letter,space.letter,.022,1.43,.24);
    if(space.flashlight&&!this.hasLamp)offer('flashlight',space.flashlight,space.flashlight,0,1.54,.24);
    if(space.bench)offer('bench',space.bench,space.bench,.02,1.65,.18);
    const q=space.quest,a=this.gun;
    if(q){
      if(!a.box)offer('shells',q.shells,q.shells,0,1.54,.5);
      if(!a.heron)offer('cabinet',q.cabinet,q.cabinet,0,1.74,.4);
      if(!a.key)offer('key',q.key,q.key,0,1.53,.6);
      if(!a.fisher)offer('case',q.case,q.case,0,1.71,.42);
      if(!a.copper)offer('copper',q.copper,q.copper,0,1.48,.6);
    }
    for(const d of space.doors)if(!d.broken)offer('door',d,d,Math.min(this.stance,1.28),1.63,d.open?-.3:-.04,d.box);
    for(const h of space.hides)offer('hide',h,h.entry,1.06,1.39,h.torn?-3:.14);
    for(const l of space.links){
      const from=this.player.distanceToSquared(l.a)<this.player.distanceToSquared(l.b)?l.a:l.b;
      if(flat(p,from)<1.55)offer('link',{link:l,from,to:from===l.a?l.b:l.a},from,1.04,1.55,.12);
    }
    if(this.recorder)offer('recorder',this.recorder,this.recorder,.08,1.52,.31);
    for(const t of this.traps)if(!t.door&&t.lastRing===undefined)offer('trap',t,t,t.height??.18,t.height?2.12:1.55,-.04);
    return best;
  }

  interact(other=false){
    if(this.hidden){
      if(!other&&this.reedReady()&&this.hunter.proof!==this.hidden){
        this.tube=true;this.emit('reed',this.hidden.reed);
        this.note('I can breathe through this.',2);
      }else this.emerge(other);
      return;
    }
    if(this.reading){this.putDown();return;}
    if(this.building){this.placeTrap();return;}
    const selected=this.interaction();
    if(!selected)return;
    const {type,v}=selected;
    switch(type){
      case 'door':this.setDoor(v,!v.open);break;
      case 'shells':case 'key':case 'cabinet':case 'case':case 'copper':this.gun.found(type);break;
      case 'letter':
        this.reading=true;this.readAt=this.time;this.emit('paper');this.note('',0);
        if(this.writeAt<0)this.writeAt=this.time+lastLines[0];
        if(!this.recognized){
          if(!this.recorder&&this.time<this.playingUntil)this.stopTape();
          this.thoughts.once('letter',true);
        }
        break;
      case 'hide':this.hide(v);break;
      case 'link':this.takeLink(v);break;
      case 'bench':return 'bench';
      case 'flashlight':
        this.hasLamp=this.lamp=true;this.cell=wornCharge;
        this.pickup('torch');this.emit('torch');
        break;
      case 'cell':
        this.taken.add(v);this.pickup('cell',++this.cells);
        if(this.tension<.42)this.thoughts.once('cell');
        break;
      case 'line':this.answerLine();break;
      case 'material':{
        this.taken.add(v);this.pickup(v.kind,++this.bag[v.kind]);
        if(v.kind==='knife'){
          this.remind('I can cut twine for a snare at the stable workbench.',3.2);
          break;
        }
        if(!this.gun.loading&&this.tension<.42)this.thoughts.once(v.kind);
        if(!this.readVerse&&trapKeys.some(k=>recipes[k].parts[v.kind]&&this.available(k)))
          this.remind('I can put these together at the workbench by the stable stairs.',3.2);
        break;
      }
      case 'trap':{
        this.removeTrap(v,false);
        this.emit('pickup');this.note(`${recipes[v.kind].name} packed.`,1.9);break;
      }
      case 'tape':
        this.found.add(v.id);this.tape=v.id;this.pickup('tape');
        if(this.found.size===6)this.note('All six tapes. I should call out again, down by the jetty.',5);
        break;
      case 'recorder':this.stopTape();this.recorder=null;this.emit('pickup');this.note('I’ve got the recorder back.',2);break;
    }
  }

  answerLine(){
    if(!this.lineFound){
      this.lineFound=true;this.thoughts.once('lineverse',true);
      this.note('After dark I can leave my voice here once.',9,true);
      return;
    }
    if(this.lineAt>=0){this.note('Dead again.',1.7);return;}
    if(this.phase!=='night'){this.note('Not till dark.',1.6);return;}
    this.lineAt=this.time;this.thoughts.once('answer',true);
  }

  deadLine(){
    const at=this.space.exchange;
    if(!at)return;
    if(this.lineAt<0){
      const gap=this.player.distanceToSquared(at);
      if(gap<28*28&&this.time>this.ringAt){this.ringAt=this.time+18;this.emit('telephone',at);}
      if(gap<4*4&&!this.lineFound&&!this.thoughts.busy)this.thoughts.once('deadwire');
      return;
    }
    // The telephone, not the fleeing child, is where the voice comes from.
    // A hunter that can still see him cannot be fooled by a call.
    if(this.phase==='night'&&this.repeats<3&&this.time-this.lineAt>=5+5*this.repeats){
      this.repeats++;this.emit('deadLine',at);
      const p=this.scratch.copy(at);p.x+=.77*Math.sin(at.yaw);p.z+=.77*Math.cos(at.yaw);
      p.y=this.space.ground(p.x,p.z);this.hunter.hear(p,620,3);
    }
  }

  putDown(){this.reading=false;this.emit('paper');}

  get atMarks(){
    const h=this.hidden;
    return !!h?.scores&&this.scratch.subVectors(h.scores,this.eye).normalize().dot(this.look)>.951;
  }
  get canKnock(){
    return this.phase==='night'&&this.atMarks&&this.thoughts.said.has('scratched')&&!this.hunter.proof;
  }
  call(){
    if(this.time<this.nextCall)return;
    if(this.hidden){
      if(this.canKnock){
        this.knocked=this.hidden;this.replyAt=this.time+5.4;this.nextCall=this.time+15;
        this.emit('knuckle',this.hidden.scores);
        this.note('It’ll answer here. Even if I leave.',4.3);
      }
      return;
    }
    this.thoughts.interrupt();
    const dock=this.space.tapes.find(t=>t.id==='jetty');
    if(this.found.size===6&&dock&&flat(dock,this.player)<12){
      this.found.add('secret');this.tape='secret';
      this.emit('tape',dock,{id:'secret',handheld:false});this.note(recordings.secret.text,recordings.secret.seconds);
      this.replyUntil=this.nextCall=this.time+recordings.secret.seconds;
      this.noise(this.player,136,3);return;
    }
    // He asks who. The second time he asks what for, and that has an answer.
    const {id,text,seconds}=questions[this.calls++%2];
    this.callAt=this.time;this.emit('call',null,{line:id});this.note(text,seconds);
    this.noise(this.player,148,2);this.nextCall=this.time+6;
    this.replyAt=this.time+seconds+.3+this.rand()*1.1;
  }

  stopTape(){this.emit('stopTape');this.playingUntil=-1;}

  playTape(drop=false){
    if(!this.tape){this.note('I need a tape. There’s one down at the jetty.');return;}
    if(this.recorder){this.note('I left the recorder behind. It’s marked on my map.');return;}
    if(!drop&&this.playingUntil>this.time){this.stopTape();return;}
    if(drop){
      if(this.hidden||this.travel||this.space.surface(this.player.x,this.player.y,this.player.z)==='water'){
        this.note('I need dry ground to set it down.');return;
      }
      this.recorder={x:this.player.x,y:this.player.y,z:this.player.z,yaw:this.yaw};
    }
    this.thoughts.interrupt();
    this.emit('tape',this.recorder||this.eye,{id:this.tape,handheld:!drop});
    const {text,seconds}=recordings[this.tape];
    this.note(drop?'It’ll hear that.':text,drop?2.3:seconds-1.4);
    this.playingUntil=this.time+seconds;this.lastPulse=this.time-2;
  }

  available(kind,parts=preferredParts(kind,this.bag)){
    for(const k in parts)if(this.bag[k]<parts[k])return false;
    return true;
  }

  removeTrap(t,sprung){
    this.traps.splice(this.traps.indexOf(t),1);
    if(t.door){t.door.brace=null;t.door.pose(t.door.amount);}
    if(sprung){
      this.stats.sprung++;
      if(t.kind==='can'||t.kind==='drop'||t.kind==='lure')t.fallen=this.time;
    }
    else this.kits[t.kind]++;
  }

  build(kind){
    this.preview=null;
    if(!kind||this.building===kind){this.building=null;return;}
    if(this.hidden||this.travel||this.cellTime>=0)return;
    if(this.reading)this.putDown();
    if(!this.kits[kind]){
      this.note(`Make a ${recipes[kind].name.toLowerCase()} at the workbench by the stable stairs.`);this.building=null;return;
    }
    this.building=kind;
    this.preview=this.findSite();
  }

  findSite(){
    const p=this.player,space=this.space,c=Math.cos(this.yaw),s=Math.sin(this.yaw);
    const reach=clamp((this.stance-.12)/Math.tan(clamp(-this.pitch,.04,1.49)),.47,2.75);
    const t={kind:this.building,x:p.x-s*reach,z:p.z-c*reach,y:p.y,yaw:this.yaw,width:0,valid:false};
    if(t.kind==='brace')return threshold(this,t);
    if(t.kind==='drop'||t.kind==='lure')return mount(this,t);
    const y=space.level(t.x,t.z,p.y);
    if(Math.abs(y-p.y)>.30||!Number.isFinite(y)||space.surface(t.x,y,t.z)==='water')return t;
    t.y=y;
    if(!straight(space,p,t,.18,.50,false)||this.traps.some(o=>flat(o,t)<1.28&&Math.abs(t.y-o.y)<.65))return t;
    for(let d=.1;d<1.17;d+=.1){
      const l=space.walkY(t.x-c*d,t.z+s*d,y,.047,.47);
      const r=space.walkY(t.x+c*d,t.z-s*d,y,.047,.47);
      if(Math.abs(y-l)>.12||Math.abs(y-r)>.12)break;
      t.width=d;
    }
    t.valid=t.width>=.29;
    return t;
  }

  placeTrap(){
    const t=this.findSite();
    if(!t.valid){this.note(t.reason||'No room for the tripwire.',1.9);return;}
    this.kits[t.kind]--;
    if(t.door){t.door.brace=t;t.wear=0;t.blow=0;}
    t.armed=this.time+.75;
    if(t.kind==='lure'){t.rings=4;t.nextRing=8;}
    this.traps.push(t);this.emit('place',t);this.noise(t,t.kind==='can'?24:13);
    this.note(`${recipes[t.kind].name} armed.`,2);this.build(null);
    if(this.tension<.42&&t.kind!=='brace')this.thoughts.once(t.kind==='lure'?'knocker':t.kind==='drop'?'drop':t.kind==='mouse'?'mouse':'wire');
  }

  crossLine(p){
    for(let i=this.traps.length-1;i>=0;i--){
      const t=this.traps[i];
      if((t.kind!=='can'&&(t.kind!=='mouse'||this.phase!=='night'))||t.armed>this.time)continue;
      const x=p.x-t.x,z=p.z-t.z;
      if(Math.abs(p.y-t.y)>.41||Math.max(Math.abs(x),Math.abs(z))>t.width+.34){t.touched=false;continue;}
      const s=Math.sin(t.yaw),c=Math.cos(t.yaw);
      // Hysteresis prevents a rattle per tick at the edge of the wire.
      const near=Math.abs(x*s+z*c)<(t.touched?.36:.18)&&Math.abs(x*c-z*s)<t.width+.08;
      if(near&&!t.touched&&!this.crouching){
        if(t.kind==='mouse'){
          this.removeTrap(t,true);t.fallen=this.time;t.pulse=0;
          this.mice.push(t);this.note('Go on. Follow it.',1.4);
        }else{
          t.rang=this.time;this.emit('brush',t);
          this.noise(t,46,2);this.note('I hit the wire. Crouch to cross quietly.',2.1);
        }
      }
      t.touched=near;
    }
  }

  knocks(dt){
    // The spring rolls the toy for five seconds. A threshold or the bank
    // stops the wheels; the winding key still chatters where it came to rest.
    for(let i=this.mice.length-1;i>=0;i--){
      const t=this.mice[i],age=this.time-t.fallen;
      if(age>=5){this.mice.splice(i,1);continue;}
      if(!t.stopped){
        const d=3.72*dt*smooth(0,.32,age)*smooth(5,4.3,age);
        const x=t.x-d*Math.sin(t.yaw),z=t.z-d*Math.cos(t.yaw),y=this.space.walkY(x,z,t.y,.11,.15);
        if(Math.abs(y-t.y)>.06||this.space.surface(x,y,z)==='water')t.stopped=true;
        else{t.x=x;t.z=z;t.y=y;}
      }
      if(age>=t.pulse){this.emit('mouse',t);this.hunter.hear(t,64,3);t.pulse+=.65;}
    }
    // The spring is latched until dark. Sound travels even if he is
    // stunned, hammering on another door or too far away to be fooled.
    for(let i=this.traps.length-1;i>=0;i--){
      const t=this.traps[i];
      if(t.kind!=='lure'||(t.nextRing-=dt)>0)continue;
      t.lastRing=this.time;this.emit('lure',t);this.hunter.hear(t,88,3);
      t.nextRing=3.18;
      if(!--t.rings)this.removeTrap(t,true);
    }
  }

  triggerTrap(h){
    const p=h.feet;
    for(let i=0;i<this.traps.length;i++){
      const t=this.traps[i];
      if(t.door||t.kind==='lure'||t.kind==='mouse'||t.armed>this.time||Math.abs(t.y-p.y)>.46||flat(p,t)>t.width+1.65)continue;
      if(t.kind==='drop'){
        if(!under(this,h,t))continue;
        this.removeTrap(t,true);this.emit('drop',t);
        h.recoil(t.kind,recipes.drop.delay,t.side);h.slowUntil=this.time+9;
        this.note('It’s pinned. Go!',2);return true;
      }
      const c=Math.cos(t.yaw),s=Math.sin(t.yaw);
      // Body plus the leading pair of claws. A thin line can't be skipped
      // between simulation steps even at full gallop.
      for(let lead=0;lead<=1;lead+=.5){
        const dx=p.x-Math.sin(h.yaw)*lead-t.x,dz=p.z-Math.cos(h.yaw)*lead-t.z;
        if(Math.abs(dx*s+dz*c)>.30||Math.abs(dx*c-dz*s)>t.width+.2)continue;
        if(!straight(this.space,p,t,.045,.5,false))continue;
        this.removeTrap(t,true);
        const side=dx*Math.cos(h.yaw)-dz*Math.sin(h.yaw)>0?-1:1;
        if(t.kind==='bell'){
          h.bellUntil=this.time+24;this.emit('bell',t);
          if(p.distanceToSquared(this.eye)<26**2)this.thoughts.once('bell');
          return false;
        }
        h.recoil(t.kind,recipes[t.kind].delay,side);this.emit(t.kind,t);
        if((t.kind==='snare'||t.kind==='flash')&&p.distanceToSquared(this.eye)<23**2)
          this.thoughts.once(t.kind==='snare'?'tangle':'blind',true);
        switch(t.kind){
          case 'can':{
            const a=deltaYaw(this.yaw,facing(this.player,t));
            const where=Math.abs(a)<.66?'ahead':Math.abs(a)>2.42?'behind me':a<0?'on the right':'on the left';
            this.note(`Tins ${where}!`,1.65);break;
          }
          case 'flash':this.flash={at:t,time:this.time};this.note('The flash! It’s lost my trail.',2.9);break;
          case 'snare':h.slowUntil=this.time+11;this.note('It’s dragging the snare.',1.9);break;
          case 'flour':
            this.clouds.push({x:t.x,y:t.y,z:t.z,time:this.time});h.whiteUntil=this.time+27;
            this.note('There’ll be tracks in the flour.',2);break;
        }
        return true;
      }
    }
    return false;
  }

  get lampOrigin(){return this.projection?.origin||this.lightOrigin;}

  hitsWithLight(at,range=lampRange,angle=0){
    const frame=this.projection;
    if(this.beam<.12||frame&&!frame.torch.intensity)return false;
    const from=this.lampOrigin,dir=frame?.aim||this.lightDirection;
    const ray=this.scratch.subVectors(at,from),d=ray.length();
    // Ignore the dark feathered rim, spill on nearby walls and reflected light.
    const cone=frame?frame.torch.angle:lampAngle(this.hidden,+this.focus);
    if(d>=range||ray.dot(dir)<=d*Math.max(angle,Math.cos(.9*cone)))return false;
    const s=this.space;
    if(s.ray(from,at)<1||s.ray(this.eye,from)<1||veiled(this,from,at))return false;
    // Besides solid cover and individual stalks, account for banks and
    // several metres of dense leaves below the top of the corn.
    let leaves=0;
    for(let t=.5;t<d;t+=.75){
      const f=t/d,x=from.x+f*ray.x,z=from.z+f*ray.z,above=from.y+f*ray.y-s.ground(x,z);
      if(above<0||above<2.1&&s.material(x,z)==='corn'&&++leaves>5)return false;
    }
    return true;
  }

  // Slide along walls. Physical headset travel uses this same test.
  move(dx,dz){
    const p=this.player,space=this.space,h=this.crouching?1.05:BODY;
    const tryStep=(x,z)=>{
      const y=space.walkY(x,z,p.y,RADIUS,h);
      if(y===-Infinity){
        if(this.run){
          const door=space.obstacle(x,p.y,z,RADIUS,h)?.door;
          if(door&&!door.brace)this.setDoor(door,true);
        }
        return false;
      }
      if(this.hunter.obstructs(x,y,z,p))return false;
      p.set(x,y,z);return true;
    };
    if(!tryStep(p.x+dx,p.z+dz)){
      if(dx)tryStep(p.x+dx,p.z);
      if(dz)tryStep(p.x,p.z+dz);
    }
  }

  rustle(at,boy){
    const flag=boy?'boy':'creature',rattles=this.space.rattles;
    for(let i=0;i<rattles.length;i++){
      const r=rattles[i];
      // Floor debris is a risk for the boy, not a network of free alarms.
      // The hunter can still brush hanging hardware or trip a set line.
      if(!boy&&r.underfoot)continue;
      let x=at.x-r.x,z=at.z-r.z,radius=r.radius;
      if(Math.abs(x)>=radius||Math.abs(z)>=radius||Math.abs(at.y-r.y)>=(r.underfoot?.28:1.65)){
        if(r[flag])r[flag]=false;
        continue;
      }
      if(r.line){
        const line=r.line,d=clamp(x*line.x+z*line.z,-line.half,line.half);
        x-=d*line.x;z-=d*line.z;radius=line.width;
      }
      const near=x*x+z*z<radius*radius;
      if(near&&!r[flag]&&(!boy||!this.crouching||r.underfoot)&&
          !(r.at>=0&&(r.kind==='twig'||r.kind==='looseStone'))){
        r.at=this.time;r.shake?.();
        if(r.underfoot){
          // One impulse drives loudness at the listener and range at the hunter.
          const force=this.crouching?17:this.run?46:34;
          this.emit(r.kind,r,{weight:force/46});
          this.noise(r,force*(r.carry??1),2);
        }else{
          this.emit(r.kind,r);
          if(boy)this.noise(at,r.kind==='sheet'?this.run?23:7:43,2);
        }
      }
      r[flag]=near;
    }
  }

  locomotion(dt,u){
    const p=this.player,held=(u.hold||u.crouch||this.under&&!this.tube)&&this.hidden;
    this.holding=!!held&&!this.gasp;
    this.air=clamp(this.air+(this.holding?-1/11:1/8)*dt,0,1);
    if(!this.air&&!this.gasp){
      this.gasp=true;this.exertion=1;this.noise(this.player,18,2);
      if(this.under&&!this.tube){this.under=false;this.emit('dive',this.eye,{under:false});}
      this.note('I need air.',1.8);
    }
    if(this.gasp&&this.air>.45)this.gasp=false;
    const cx=u.side||0,cz=u.forward||0,amount=Math.hypot(cx,cz);
    this.crouching=!!(u.crouch||u.headY&&u.headY<1.21);
    if(!this.crouching&&!this.hidden&&this.space.obstacle(p.x,p.y,p.z,RADIUS,BODY))this.crouching=true;
    this.run=!!(u.run&&!this.crouching&&amount>.1&&cz>amount*.53&&!this.tired&&!this.hidden&&!this.travel&&!this.gun.loading&&this.cellTime<0);
    const rear=u.rear&&!this.hidden&&!this.reading&&!this.building&&!this.gun.loading;
    this.glance=clamp(this.glance+(rear?dt:-dt)/.275,0,1);
    this.shoulder=2.96*smooth(0,1,this.glance);
    if(!this.hidden&&!this.travel){
      const x=p.x,z=p.z;
      if(amount>.01){
        const surface=this.space.surface(x,p.y,z);
        let speed=this.crouching?1.24:this.run?8.02:3.02-.92*smooth(0,-.69,cz/amount);
        if(surface==='water')speed*=.54;
        if(surface==='corn')speed*=.85;
        const r=dt*speed*(1-(this.run?.15:.42)*smooth(.79,1,this.shadow))/Math.max(1,amount);
        const facing=u.runYaw??this.yaw,c=Math.cos(facing),s=Math.sin(facing);
        this.move((cx*c-cz*s)*r,(-cx*s-cz*c)*r);
        // Lower the paper on a deliberate step, not when the headset
        // moves a few millimetres to read a word at the edge of the page.
        if(this.reading&&Math.hypot(p.x-x,p.z-z)>.24*dt)this.putDown();
      }
      if(u.physicalX||u.physicalZ)this.move(u.physicalX*dt,u.physicalZ*dt);
      const d=Math.hypot(p.x-x,p.z-z); this.speed=d/dt;
      if(d>0){
        // Head, sole and hearing radius share one distance clock. A
        // slight change in footing breaks up long, dead-straight runs.
        const stride=this.run?2.22:this.crouching?.69:1.24;
        const part=d/(stride*this.stepLength);
        this.bob+=Math.PI*part;this.distance+=part;
        if(this.distance>=1){
          this.distance%=1;
          this.stepLength=1+.052*Math.sin(p.x*1.81+p.z*1.49)+.034*Math.sin(this.bob*.59);
          const surface=this.space.surface(p.x,p.y,p.z);
          this.emit('step',p,{surface,speed:this.speed,crouch:this.crouching});
          // A deflected sprint or a small stick movement is not a full
          // gallop. Compensate for the drag of the medium before weighting it.
          const pace=this.speed/(surface==='water'?.54:surface==='corn'?.85:1);
          const range=this.crouching?3.5*clamp(pace/1.24,.35,1):
            10*clamp(pace/3.02,.35,1)+20*clamp((pace-3.02)/5,0,1);
          const volume=surface==='corn'?.69:surface==='rug'?.48:surface==='water'?1.42:1;
          this.noise(p,range*volume,1,pace>4,true);
        }
        this.rustle(p,true);this.crossLine(p);
      }else this.stepLength=firstStep;
    }else{
      this.speed=0;this.stepLength=firstStep;
      if(this.travel){
        const link=this.travel;link.t=Math.min(1,link.t+dt/1.55);
        p.lerpVectors(link.from,link.to,smooth(0,1,link.t));
        if(link.t===1){this.travel=null;this.emit('board',p);}
      }
    }
    const running=this.run&&this.speed>.85;
    this.stamina=clamp(this.stamina+(running?-1/12:1/7)*dt,0,1);
    this.exertion=damp(this.exertion,running||this.gasp?1:0,running?.38:.29,dt);
    if(!this.stamina)this.tired=true;
    if(this.stamina>.34)this.tired=false;
    const powered=this.hasLamp&&this.cell>0&&this.cellTime<0;
    // A trigger held through a hide or a battery change must be released
    // before it can light the way again, even on the first step back out.
    this.focusBlocked=!!u.focus&&(this.focusBlocked||!!this.hidden||this.cellTime>=0);
    const request=u.focus&&!this.focusBlocked;
    this.focus=!!(request&&powered&&!this.gun.out&&!this.building&&this.boost>.008);
    if(this.focus)this.lamp=true;
    this.boost=clamp(this.boost+(this.focus?-1/4:request?0:1/9)*dt,0,1);
  }

  pose(dt,u){
    if(this.hidden){
      this.eye.copy(this.hidden.eye);
      this.lean=damp(this.lean,u.lean??(u.side||0)*.047,12,dt);
      this.eye.x+=Math.cos(this.hidden.yaw)*this.lean;this.eye.z-=Math.sin(this.hidden.yaw)*this.lean;
      this.dip=damp(this.dip,this.under?.31:0,4.6,dt);
      this.eye.y-=this.dip;
    }else{
      // A physical bend is already in the HMD matrix. Do not add synthetic
      // vertical motion when it passes the game's crouch threshold.
      if(u.headY!==undefined&&!u.crouch)this.stance=u.headY;
      else this.stance=damp(this.stance,this.crouching?.91:1.57,16,dt);
      this.eye.copy(this.player);this.eye.y+=this.stance;
    }
    const c=Math.cos(this.pitch),yaw=this.yaw+this.shoulder;
    this.look.set(-Math.sin(yaw)*c,Math.sin(this.pitch),-Math.cos(yaw)*c);
    this.lightDirection.copy(u.lightDir||this.look);
    this.lightOrigin.copy(this.eye);
    if(u.lightOffset&&!this.hidden)this.lightOrigin.add(u.lightOffset);
  }

  dusk(dt){
    const prev=this.evening;
    if(!this.frozen)this.evening=prev-dt<1e-8?0:prev-dt;
    if(this.time>=6&&this.time-dt<6&&this.evening>50&&!this.hasLamp){
      this.remind('My flashlight’s on the farmhouse kitchen table, beside the note.',5.4);
    }
    if(prev>32&&this.evening<=32){
      if(!this.recognized&&!this.thoughts.busy){
        this.emit('warning');this.note(warning,4.85);this.thoughts.until=this.time+4.85;
      }else this.remind('It’s almost dark.',3.5);
    }
    const target=.19*smooth(this.difficulty.prep-5,22,this.evening)+.81*smooth(26,0,this.evening);
    this.night=Math.min(target,this.night+.16*dt);
    if(!this.evening){
      this.phase='night';this.night=1;this.hunter.arrive();
      this.mishear.next=this.time+6+this.rand()*14;
      this.note(this.mode==='endless'?'I’m not alone anymore.':'I just have to make it to dawn.',4.5);
    }
  }

  shadows(dt){
    const h=this.hunter,p=this.player,d=p.distanceTo(h.feet),was=this.shadow;
    const reaches=h.visible&&!this.hidden&&d<8.6&&Math.abs(p.y-h.feet.y)<.64&&h.stun<=0&&
      !(this.hitsWithLight(h.muzzle,16,.89)||this.hitsWithLight(h.feet,12,.84));
    this.shadow=clamp(was+dt*(reaches?.46:-1.95),0,1);
    if(was<.17&&this.shadow>=.17){
      this.emit('shadow',h.feet);this.note('Shine the light on its shadow!',1.6);
    }
    const charge=h.mode==='hunt'&&this.time-h.lastSeen<6;
    const attention=h.visible||charge?1:Math.max(smooth(21,3,d)*.72,h.gaze*.58);
    const threat=h.pry>=0?1:attention>0&&d<54&&h.clearLine(h.muzzle,this.eye,3)?attention:0;
    this.tension=damp(this.tension,threat,threat>this.tension?1.4:.72,dt);
  }

  catchPlayer(){
    this.phase='caught';this.transition=0;this.speed=0;this.focus=false;
    this.yaw+=this.shoulder;this.shoulder=this.glance=0;this.gun.putAway();
    this.caughtIn=this.hidden;
    this.caughtBy=this.hidden?this.hunter.proofReason:this.time-this.exitAt<1.5?'exit':this.tired?'tired':'sight';
    this.caughtUnder=this.hidden?.kind==='reed'&&this.eye.y<this.hidden.waterY;
    this.reading=false;this.thoughts.interrupt();
    this.cut=0;this.cellTime=-1;
    this.build(null);this.stopTape(); this.note('',0);this.tension=1;
    const h=this.hunter,space=this.space,p=this.player;
    h.speed=0;
    this.attack=strike(0);
    this.emit('attack',null,{kind:this.caughtIn?.kind??null,under:this.caughtUnder});
    if(this.caughtIn){
      // The grip starts at the actual opening. Keep the slit, waterline,
      // breathing tube and view in place until the player leaves this round.
      h.yaw=facing(h.feet,this.eye);return;
    }
    const gap=flat(h.feet,p),angle=gap>.07?facing(h.feet,p):h.yaw;
    // A short grip in a cramped room beats pushing a 1.8m lunge backwards
    // through a cabinet. Both the lunge and its line to the boy must be clear.
    endPoint: for(const dist of [1.82,1.64,1.4,1.12,.86]){
      for(let k=0;k<=20;k++){
        const a=angle+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/10;
        const q=this.scratch.set(p.x+Math.sin(a)*dist,0,p.z+Math.cos(a)*dist);
        if(flat(h.feet,q)>Math.max(1.7,2-gap))continue;
        q.y=space.level(q.x,q.z,h.feet.y);
        if(Math.abs(q.y-h.feet.y)>.62||!straight(space,h.feet,q,hunterRadius+.012,hunterHeight,false)||
          !straight(space,q,p,.225,hunterHeight,false))continue;
        h.feet.copy(q);break endPoint;
      }
    }
    if(flat(h.feet,p)>.03)h.yaw=facing(h.feet,p);
  }

  ending(dt){
    const before=this.transition;this.transition+=dt;
    if(this.phase==='caught'){
      // Contact is the first image. The neck recoils, then the jaw snaps shut.
      this.attack=strike(this.transition);
      if(before<bite&&this.transition>=bite){
        this.impactAt=this.time;this.emit('bite',null,{kind:this.caughtIn?.kind??null,under:this.caughtUnder});
      }
      if(this.transition>=bite+hold)this.phase='lost';
    }else if(this.phase==='slain'){
      const h=this.hunter,c=h.climb;
      if(c){
        const ground=c.from.y<c.to.y?c.from:c.to;
        const dy=4.9*dt*(before+this.transition),height=h.feet.y-ground.y;
        if(dy>=height){h.feet.copy(ground);h.climb=null;}
        else h.feet.lerp(ground,dy/height);
      }
      this.gun.ads=damp(this.gun.ads,0,2,dt);
      if(this.transition>=4.4){
        this.phase='dawn';this.transition=0;this.emit('dawn');this.note('It’s still.',3.8);
      }
    }else if(this.phase==='dawn'){
      this.dawn=smooth(0,7,this.transition);this.night=1-this.dawn;
      if(before<2.4&&this.transition>=2.4)this.thoughts.once('dawn',true);
      if(this.dawn===1)this.phase='won';
    }
  }

  step(dt,u){
    this.time+=dt;this.cut=Math.max(0,this.cut-dt);
    if(this.phase==='caught'||this.phase==='dawn'||this.phase==='slain'){this.ending(dt);return;}
    for(const d of this.space.doors){
      if(d.broken&&d.fall<2){d.fall=Math.min(2,d.fall+dt);if(d.amount===1)d.pose(1);}
      if(d.amount===Number(d.open))continue;
      d.amount=clamp(d.amount+(d.broken?2:d.open?2.9:this.mishear.door===d?-6.3:-2.6)*dt,0,1);
      this.space.poseDoor(d,smooth(0,1,d.amount));
    }
    this.locomotion(dt,u);this.pose(dt,u);this.gun.tick(dt,u);
    tickLamp(this,dt);this.deadLine();
    if(this.reading&&this.writeAt>this.time-dt&&this.writeAt<=this.time)this.emit('write');
    if(this.phase==='sunset')witness(this,dt);
    this.thoughts.tick();
    if(this.clouds.length&&this.time-this.clouds[0].time>=7)this.clouds.shift();
    if(this.replyAt>=0&&this.replyAt<=this.time){
      this.replyAt=-1;
      if(this.phase==='night'){
        if(this.knocked){
          this.note('“Here.”',2);
          this.emit('answer',this.knocked.eye,{follow:false});this.hunter.hear(this.knocked.entry,120,3);
        }else{
          const line=this.calls%2?'echo':'mine';
          this.note(line==='mine'?'“My voice.”':'“Who… are… you?”',2.4);
          this.emit('answer',this.hunter.muzzle,{line});
        }
      }
      else this.note('No answer.',1.6);
      this.knocked=null;this.replyUntil=this.messageUntil;
    }
    if(this.phase==='night'){
      this.survived+=dt;
      if(this.mode!=='endless'&&this.survived+1e-8>=this.difficulty.night){
        this.survived=this.difficulty.night;this.phase='dawn';this.transition=0;this.speed=0;
        this.hunter.reset();this.tension=0;this.shadow=0;this.build(null);
        this.thoughts.interrupt();this.stopTape();this.emit('dawn');return;
      }
      if(this.playingUntil>this.time&&this.time-this.lastPulse>1.2){
        if(this.recorder)this.hunter.hear(this.recorder,90,3);else this.noise(this.player,40,3);
        this.lastPulse=this.time;
      }
      this.knocks(dt);this.mishear.tick(this);this.hunter.update(dt);
      if(this.phase==='night')this.shadows(dt);
    }else if(this.phase==='sunset')this.dusk(dt);
    if(this.flash&&this.time-this.flash.time>.9)this.flash=null;
  }

  advance(dt,u=emptyInput){
    // No elapsed wall clock when a menu is open or the tab loses visibility.
    const n=Math.ceil(dt/STEPS);
    this.hunter.moved=0;
    for(let i=0;i<n&&this.phase!=='won'&&this.phase!=='lost';i++)this.step(dt/n,u);
    if(this.building)this.preview=this.findSite();
  }
}
