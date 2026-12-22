import {Vector3} from 'three';
import {touches} from './space.js';
import {Navigation, straight, hunterRadius, hunterHeight} from './navigation.js';
import {Tracker} from './tracker.js';
import {Mishear} from './mishear.js';
import {threshold, veiled} from './traps.js';
import {mount,under} from './ambush.js';
import {Heron} from './heron.js';
import {Thoughts} from './thoughts.js';
import {PREP, NIGHT, start, warning, materials, recipes, trapKeys, partsList, recordings, flat, clamp, smooth, mix, damp, facing, deltaYaw} from './rules.js';

const RADIUS=.275, BODY=1.62, STEPS=.025;
const reach=.24, bite=1.54, hold=.72;
const emptyInput={};

export class Game {
  player=new Vector3(); eye=new Vector3(); look=new Vector3();
  lightOrigin=new Vector3(); lightDirection=new Vector3();
  quietOrigin=new Vector3(); scratch=new Vector3();
  found=new Set(); taken=new Set(); shelters=new Set(); traps=[]; clouds=[];
  stats={};
  mishear=new Mishear();
  gun=new Heron(this);
  thoughts=new Thoughts(this);

  constructor(space,sound,rand=Math.random,spawn=start){
    this.space=space;this.sound=sound;this.rand=rand;this.spawn=spawn;
    this.nav=new Navigation(space);
    this.routes=[spawn,...space.hides.map(h=>h.entry),...space.links.map(h=>h.a)];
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

  reset(mode){
    this.hidden?.pose?.(false);
    for(const h of this.space.hides){h.torn=false;h.pull?.(0);}
    this.knocked=null;this.dragFrom=null;
    this.sound.reset();this.hunter.reset();this.mishear.reset();this.gun.reset();
    for(const d of this.space.doors){
      d.open=d.initial;d.broken=d.fall=d.impactSide=0;d.brace=null;d.amount=+d.initial;this.space.poseDoor(d,d.amount);
    }
    for(const r of this.space.rattles)r.boy=r.creature=false;
    this.mode=mode; this.phase='sunset';this.time=0;this.evening=PREP;
    this.survived=0;this.transition=0;this.night=0;this.dawn=0;
    this.frozen=mode==='explore';this.lamp=false;this.focus=false;this.boost=1;
    this.peek=0;this.tube=this.under=false;this.shoulder=this.glance=0;
    this.speed=0;this.run=false;this.tired=false;this.crouching=false;this.exertion=0;
    this.stamina=1;this.air=1;this.holding=false;this.gasp=false;this.bob=0;
    this.lean=0;this.dip=0;this.stance=1.57;this.distance=0;
    this.yaw=this.spawn.yaw; this.pitch=this.spawn.pitch;this.player.copy(this.spawn);
    this.hidden=null;this.travel=null;this.preview=null;this.building=null;
    this.reading=false;this.readAt=-1;this.recognized=false;
    this.thoughts.reset();
    this.taken.clear();this.found.clear();this.shelters.clear();this.traps.length=0;this.clouds.length=0;
    this.bag=Object.fromEntries(Object.keys(materials).map(id=>[id,0]));this.stats.sprung=0;
    this.tape=null;this.recorder=null;this.playingUntil=-1;this.lastPulse=-1;
    this.replyAt=-1;this.replyUntil=this.nextCall=0;this.warned=false;this.setTrail();
    this.shadow=0;this.tension=0;this.flash=null;this.cut=0;
    this.wasHidden=false;this.attack=0;this.impactAt=-1;this.note('',0);
    this.pose(1,emptyInput);
  }

  begin(mode){
    this.reset(mode);
    if(mode==='endless'){this.skipEvening();return;}
    this.emit('warning');this.note(warning,5.3);
    this.thoughts.until=4.85;
    if(this.frozen)this.evening=PREP;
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

  changeLamp(){
    if(this.hidden?.kind==='reed'){
      if(this.gasp&&!this.tube){this.note('Catch my breath first.',1.4);return;}
      this.under=!this.under;this.peek=0;
      this.emit('dive',this.eye,{under:this.under});
      if(this.under&&!this.tube)this.note('No air. I need a hollow reed.',1.4);
      return;
    }
    if(this.hidden){this.peek=this.peek?0:.31;this.emit('torch');return;}
    this.lamp=!this.lamp;this.emit('torch');
  }

  setDoor(d,open,byPlayer=true){
    if(open===d.open||d.broken)return;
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
    this.emit('door',d,{open});
    if(byPlayer)this.hunter.hear(d,this.run?34:18,1);
  }

  hide(h){
    if(h.torn){this.note('That door won’t close again.',1.45);return;}
    const seen=this.hunter.sees();
    if(seen)this.shelters.add(h);else this.thoughts.discover(h);
    this.reading=false;
    this.hidden=h;this.player.copy(h.entry);this.speed=0;
    this.yaw=h.yaw;this.pitch=this.lean=this.dip=this.shoulder=this.glance=0;
    this.under=this.tube=false;this.gun.putAway();
    this.lamp=false;this.focus=false;this.cut=.28;
    this.hunter.eyeContact=this.hunter.breathEvidence=this.hunter.beamEvidence=0;
    this.build(null);h.pull?.(0);h.pose?.(true);
    this.emit('hide',h.entry,{hide:h.kind,enter:true});
    this.hunter.visible=false;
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
    const h=this.hidden,hound=this.hunter;
    const pry=hound.proof===h?hound.pry:-1,shove=this.phase==='night'&&pry>=0;
    if(shove&&pry<.28){this.note('It has the door. Wait for the pull.',.48);return;}
    const dest=other&&h.exit?h.exit:h.entry;
    this.player.copy(dest);this.hidden=null;this.cut=pry<0?.27:shove?.22:0;this.holding=false;this.peek=0;
    if(shove){
      h.torn=true;h.pull?.(1);hound.proof=null;hound.follow(dest,'hunt');hound.lastSeen=this.time;
      const side=deltaYaw(h.yaw+Math.PI,hound.yaw)<0?-1:1;
      hound.recoil('shove',1.65,side);this.emit('slam',h.entry);this.note('Run!',1.15);
    }
    this.under=this.tube=false;this.dip=0;this.lean=0;this.stance=1.54;h.pose?.(false);
    this.emit('hide',dest,{hide:h.kind,enter:false});this.hunter.hear(dest,9);
    this.pose(0,emptyInput);
    if(this.phase==='night'&&this.thoughts.said.has('still')&&!hound.proof&&hound.feet.distanceToSquared(dest)>36&&
        !hound.clearLine(this.eye,hound.muzzle,2))this.thoughts.once('wait');
  }

  takeLink({link,from,to}){
    this.travel={from,to,t:0};this.player.copy(from);this.emit('board',from);
    this.hunter.hear(from,22); this.build(null);this.note(link.name,1.6);
  }

  // Aim disambiguates e.g. two supplies on the same table. A closed door or
  // solid wall hides prompts on the far side. Hiding anchors are on the near
  // side of the visual cavity so the player never needs to click through it.
  interaction(){
    if(this.travel||this.hidden||this.building||this.shoulder>.45)return null;
    const space=this.space,p=this.player,eye=this.eye,point=this.scratch;
    let best=null,score=-Infinity;
    const offer=(type,v,where,raise,r,bonus,ignore)=>{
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
      if(type==='copper'?alignment<.89:alignment<.35&&d>.45)return;
      const value=bonus+alignment*2.4-d*.34;
      if(value<=score)return;
      point.copy(where);point.y+=raise;
      if((1-space.ray(eye,point,ignore))*length>(type==='copper'?0:.17))return;
      best={type,v};score=value;
    };
    for(const o of space.tapes)if(!this.found.has(o.id))offer('tape',o,o,.06,1.8,.28);
    for(const o of space.loot)if(!this.taken.has(o))offer('material',o,o,.11,1.8,.27);
    if(space.letter)offer('letter',space.letter,space.letter,.022,1.43,.24);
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
    for(const t of this.traps)if(!t.door)offer('trap',t,t,t.height??.18,t.height?2.12:1.55,-.04);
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
        if(!this.recognized){
          if(!this.recorder&&this.time<this.playingUntil)this.stopTape();
          this.thoughts.once('letter',true);
        }
        break;
      case 'hide':this.hide(v);break;
      case 'link':this.takeLink(v);break;
      case 'material':{
        this.taken.add(v);this.bag[v.kind]++;this.emit('pickup');
        if((this.readAt>=0||this.phase==='night')&&this.tension<.42)this.thoughts.once(v.kind);
        const kind=trapKeys.find(k=>recipes[k].parts[v.kind]===this.bag[v.kind]&&this.available(k));
        this.remind(kind?`I can make a ${recipes[kind].name.toLowerCase()} now.`:`Picked up ${materials[v.kind].toLowerCase()}.`,2.3);
        break;
      }
      case 'trap':{
        this.removeTrap(v,false);
        this.emit('pickup');this.note('I’ve got the parts back.');break;
      }
      case 'tape':
        this.found.add(v.id);this.tape=v.id;this.emit('pickup');
        if(this.found.size===6)this.note('All six tapes. I should call out again, down by the jetty.',5);
        else this.note(recordings[v.id].text,5.7);
        break;
      case 'recorder':this.stopTape();this.recorder=null;this.emit('pickup');this.note('I’ve got the recorder back.',2);break;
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
      this.emit('tape',dock,{id:'secret',handheld:false});this.note(recordings.secret.text,7);this.replyUntil=this.time+7;
      this.hunter.hear(this.player,136,3);this.nextCall=this.time+10;return;
    }
    this.emit('call',null,{urgent:this.exertion>.32||this.tension>.35});this.note('Where are you?',1.62);
    this.hunter.hear(this.player,148,2);this.nextCall=this.time+6;
    this.replyAt=this.time+1.62+this.rand()*1.3;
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
    this.note(drop?'It’ll hear that.':recordings[this.tape].text,drop?2.3:6.7);
    this.playingUntil=this.time+9;this.lastPulse=this.time-2;
  }

  available(kind){
    const parts=recipes[kind].parts;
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
    else for(const k in recipes[t.kind].parts)this.bag[k]+=recipes[t.kind].parts[k];
  }

  build(kind){
    this.preview=null;
    if(!kind||this.building===kind){this.building=null;return;}
    if(this.hidden||this.travel)return;
    if(this.reading)this.putDown();
    if(!this.available(kind)){
      this.note(`Still need: ${partsList(kind,this.bag).toLowerCase()}.`);this.building=null;return;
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
    for(const k in recipes[t.kind].parts)this.bag[k]-=recipes[t.kind].parts[k];
    if(t.door){t.door.brace=t;t.wear=0;t.blow=0;}
    t.armed=this.time+.75;
    if(t.kind==='lure'){t.rings=4;t.nextRing=8;}
    this.traps.push(t);this.emit('place',t);this.hunter.hear(t,t.kind==='can'?24:13);
    this.note(`${recipes[t.kind].name} armed.`,2);this.build(null);
    if(this.tension<.42&&t.kind!=='brace')this.thoughts.once(t.kind==='lure'?'knocker':t.kind==='drop'?'drop':'wire');
  }

  brushTins(p){
    for(const t of this.traps){
      if(t.kind!=='can'||t.armed>this.time)continue;
      const x=p.x-t.x,z=p.z-t.z;
      if(Math.abs(p.y-t.y)>.41||Math.max(Math.abs(x),Math.abs(z))>t.width+.34){t.touched=false;continue;}
      const s=Math.sin(t.yaw),c=Math.cos(t.yaw);
      // Hysteresis prevents a rattle per tick at the edge of the wire.
      const near=Math.abs(x*s+z*c)<(t.touched?.36:.18)&&Math.abs(x*c-z*s)<t.width+.08;
      if(near&&!t.touched&&!this.crouching){
        t.rang=this.time;this.emit('brush',t);
        this.hunter.hear(t,46,2);this.note('I hit the wire. Crouch to cross quietly.',2.1);
      }
      t.touched=near;
    }
  }

  knocks(dt){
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
      if(t.door||t.kind==='lure'||t.armed>this.time||Math.abs(t.y-p.y)>.46||flat(p,t)>t.width+1.65)continue;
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

  hitsWithLight(at,range,angle){
    const ray=this.scratch.subVectors(at,this.lightOrigin);
    return ray.lengthSq()<range*range&&ray.normalize().dot(this.lightDirection)>angle&&
      this.space.ray(this.lightOrigin,at)>=.995&&!veiled(this,this.lightOrigin,at);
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
    const flag=boy?'boy':'creature';
    for(const r of this.space.rattles){
      const near=Math.abs(at.x-r.x)<r.radius&&Math.abs(at.y-r.y)<1.65&&flat(at,r)<r.radius;
      if(near&&!r[flag]&&(!boy||!this.crouching)){
        r.shake?.();this.emit(r.kind,r);
        if(boy)this.hunter.hear(at,r.kind==='sheet'?this.run?23:7:43,2);
      }
      r[flag]=near;
    }
  }

  locomotion(dt,u){
    const p=this.player,held=(u.hold||u.crouch||this.under&&!this.tube)&&this.hidden;
    this.holding=!!held&&!this.gasp;
    this.air=clamp(this.air+(this.holding?-1/11:1/8)*dt,0,1);
    if(!this.air&&!this.gasp){
      this.gasp=true;this.exertion=1;this.hunter.hear(this.player,18,2);
      if(this.under&&!this.tube){this.under=false;this.emit('dive',this.eye,{under:false});}
      this.note('I need air.',1.8);
    }
    if(this.gasp&&this.air>.45)this.gasp=false;
    const cx=u.side||0,cz=u.forward||0,amount=Math.hypot(cx,cz);
    this.crouching=!!(u.crouch||u.headY&&u.headY<1.21);
    if(!this.crouching&&!this.hidden&&this.space.obstacle(p.x,p.y,p.z,RADIUS,BODY))this.crouching=true;
    this.run=!!(u.run&&!this.crouching&&amount>.1&&cz>amount*.53&&!this.tired&&!this.hidden&&!this.travel&&!this.gun.loading);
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
        const stride=this.run?1.67:this.crouching?.54:.86;
        this.bob+=Math.PI*d/stride;this.distance+=d/stride;
        if(this.distance>=1){
          this.distance%=1;
          const surface=this.space.surface(p.x,p.y,p.z);
          this.emit('step',p,{surface,speed:this.speed,crouch:this.crouching});
          const volume=surface==='corn'?.69:surface==='rug'?.48:surface==='water'?1.42:1;
          this.hunter.hear(p,(this.run?30:this.crouching?3.5:10)*volume,1,this.run);
        }
        this.rustle(p,true);this.brushTins(p);
      }
    }else{
      this.speed=0;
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
    if(this.hidden)this.peek=u.focus&&!this.under?.12:Math.max(0,this.peek-dt);
    this.focus=!!(u.focus&&!this.hidden&&!this.gun.out&&!this.building&&this.boost>.008);
    if(this.focus)this.lamp=true;
    this.boost=clamp(this.boost+(this.focus?-1/4:u.focus?0:1/9)*dt,0,1);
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
    if(!this.frozen)this.evening=Math.max(0,prev-dt);
    if(this.time>=6&&this.time-dt<6&&this.evening>50&&!this.taken.size){
      this.remind('Twine and empty tins. I left them on the farmhouse table.',5.4);
    }
    if(prev>32&&this.evening<=32)this.remind('It’s almost dark.',3.5);
    const target=.19*smooth(145,22,this.evening)+.81*smooth(26,0,this.evening);
    this.night=Math.min(target,this.night+.16*dt);
    if(!this.evening){
      this.phase='night';this.night=1;this.hunter.arrive();this.setTrail();
      this.mishear.next=this.time+6+this.rand()*14;
      this.note(this.mode==='endless'?'I’m not alone anymore.':'I just have to make it to dawn.',4.5);
    }
  }

  setTrail(){
    this.quietOrigin.copy(this.player);
    this.echoIn=25+this.rand()*17;
    this.warnIn=this.echoIn-4.6-this.rand()*4;
  }

  shadows(dt){
    const h=this.hunter, p=this.player;
    if(flat(p,this.quietOrigin)>12||Math.abs(p.y-this.quietOrigin.y)>2.0)this.setTrail();
    this.warnIn-=dt;this.echoIn-=dt;
    if(this.warnIn<=0&&this.warnIn+dt>0){
      if(!this.warned)this.note('If I stay here, the shadows will call out in my voice.',4.2);
      this.warned=true;
      this.emit('shadow',this.quietOrigin);
    }
    if(this.echoIn<=0){
      this.emit('answer',this.quietOrigin,{follow:false});this.note('“Here.”',1.8);this.replyUntil=this.messageUntil;
      h.hear(this.quietOrigin,610,1);this.setTrail();
    }
    const d=p.distanceTo(h.feet), was=this.shadow;
    const reaches=h.visible&&!this.hidden&&d<8.6&&Math.abs(p.y-h.feet.y)<.64&&h.stun<=0&&
      !(this.lamp&&(this.hitsWithLight(h.muzzle,16,.89)||this.hitsWithLight(h.feet,12,.84)));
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
    this.wasHidden=!!this.hidden;this.reading=false;
    this.thoughts.interrupt();
    if(this.hidden){
      if(this.hunter.pry>=0)this.dragFrom=this.eye.clone();
      this.emerge();
      if(this.dragFrom){this.dragTo=this.eye.clone();this.eye.copy(this.dragFrom);}
    }
    this.build(null);this.stopTape(); this.note('',0);this.tension=1;
    const h=this.hunter,space=this.space,p=this.player;
    h.speed=0;
    this.attackFrom=h.feet.clone();this.lunge=h.feet.clone();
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
        this.lunge.copy(q);break endPoint;
      }
    }
    h.yaw=gap>.07?angle:facing(this.lunge,p);
  }

  ending(dt){
    const before=this.transition;this.transition+=dt;
    if(this.phase==='caught'){
      this.attack=clamp((this.transition-reach)/(bite-reach),0,1);
      if(this.dragFrom)this.eye.lerpVectors(this.dragFrom,this.dragTo,smooth(0,.54,this.transition));
      const h=this.hunter;
      h.feet.lerpVectors(this.attackFrom,this.lunge,smooth(0,.64,this.transition));
      if(flat(h.feet,this.player)>.03)h.yaw=facing(h.feet,this.player);
      if(before<.51&&this.transition>=.51)this.emit('attack',h.muzzle);
      if(before<bite&&this.transition>=bite){this.impactAt=this.time;this.emit('bite');}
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
    this.thoughts.tick();
    if(this.clouds.length&&this.time-this.clouds[0].time>=7)this.clouds.shift();
    if(this.replyAt>=0&&this.replyAt<=this.time){
      this.replyAt=-1;
      if(this.phase==='night'){
        this.note('“Here.”',2);
        if(this.knocked){
          this.emit('answer',this.knocked.eye,{follow:false});this.hunter.hear(this.knocked.entry,120,3);
        }else this.emit('answer',this.hunter.muzzle);
      }
      else this.note('No answer.',1.6);
      this.knocked=null;this.replyUntil=this.messageUntil;
    }
    if(this.phase==='night'){
      this.survived+=dt;
      if(this.mode!=='endless'&&this.survived+1e-8>=NIGHT){
        this.survived=NIGHT;this.phase='dawn';this.transition=0;this.speed=0;
        this.hunter.reset();this.tension=0;this.shadow=0;this.build(null);
        this.thoughts.interrupt();this.stopTape();this.emit('dawn');this.note('Listen. The first bird.',4.5);return;
      }
      if(this.playingUntil>this.time&&this.time-this.lastPulse>1.2){
        this.hunter.hear(this.recorder||this.player,this.recorder?90:40,3);this.lastPulse=this.time;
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
