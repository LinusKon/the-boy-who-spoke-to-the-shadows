import {Vector3} from 'three';
import {heldShut,veiled} from './traps.js';
import {hunterRadius as radius, hunterHeight as height, straight} from './navigation.js';
import {clamp, damp, deltaYaw, facing, flat, smooth} from './rules.js';
import {groundAt} from './struggle.js';

const investigation=5.8,prying=1.85;

// The only live inputs to the pursuit are observations. A noise marks the
// place it came from, not the player who made it. Doors and decoys use exactly
// the same mechanism. Proof of entering a hiding place is a separate memory.
export class Tracker {
  feet = new Vector3();
  muzzle = new Vector3();
  target = new Vector3();
  goal = new Vector3();
  stareAt = new Vector3();
  lastPlace = new Vector3();
  lastMotion = new Vector3();
  listenAt = new Vector3();
  scratch = new Vector3();
  path = [];
  constructor(game){
    this.game=game; this.space=game.space; this.nav=game.nav;
    this.reset();
  }
  reset(){
    this.slowUntil=0;this.whiteUntil=0;
    this.trap=null;this.trapAt=-100;this.trapSide=1;this.slide=0;this.contact=-1;
    this.eyeContact=0;
    this.mode='away'; this.yaw=0; this.speed=0; this.moved=0;
    this.alert=0; this.tight=0; this.stun=0; this.dazzle=0; this.glare=0;
    this.windup=0; this.breathEvidence=0;
    this.watchUntil=0;this.nextWatch=0;this.gaze=0;this.surgeUntil=0;
    this.peering=0;this.nextPeek=0;this.lastMotion.setScalar(0);
    this.beamEvidence=0;this.low=0;this.blind=null;
    this.locked=0; this.proof=null; this.door=null; this.climb=null;
    this.lastSeen=-100; this.lastSound=-100; this.soundPriority=0;
    this.visible=false; this.checkSight=0; this.replan=0; this.dwell=0;
    this.feet.set(0,0,0); this.path=[]; this.next=0;
  }

  // An uncovered face must never appear on screen, including at the edges
  // of a wide HMD. Corn rows alone are NOT an opaque screen. Test the whole
  // silhouette and leave enough space in front of it for the head and claws.
  screened(eye,x,y,z,dist){
    const dx=(z-eye.z)*1.66/dist,dz=(eye.x-x)*1.66/dist;
    for(const side of [0,-1,1])for(const up of [1.08,.08,1.85]){
      if(this.space.ray(eye,this.scratch.set(x+dx*side,y+up,z+dz*side))>=1-1.58/dist)return false;
    }
    return true;
  }

  // One arrival behind cover, then a physical approach. Walk across the
  // last light rather than materialising on the line between eye and sky.
  arrive(){
    const g=this.game,p=g.player,s=this.space,nav=this.nav;
    const best=new Vector3(),yaw=g.yaw+g.shoulder;
    const scale=Math.min(1,Math.max(s.limits.x1-s.limits.x0,s.limits.z1-s.limits.z0)/94);
    let score=-Infinity;
    const consider=(x,z)=>{
      const y=s.ground(x,z),dist=Math.hypot(x-g.eye.x,z-g.eye.z);
      if(dist<14*scale||!Number.isFinite(y)||s.room(x,y,z)||s.material(x,z)==='water'||
        s.walkY(x,z,y,radius,height,true)===-Infinity)return;
      const across=((g.eye.x-x)*Math.sin(yaw)+(g.eye.z-z)*Math.cos(yaw))/dist;
      const blocked=this.screened(g.eye,x,y,z,dist);
      if(!blocked&&across>-.39)return;
      // Prefer actual cover on the flank. When looking out over empty water
      // the sound can come from behind instead. Do not favour the gaze ray.
      const value=(blocked?1.1:0)-.52*Math.abs(across-.18)+g.rand();
      if(value<=score)return;
      const q=this.scratch.set(x,y,z);
      if(nav.nearest(q)<0)return;
      score=value;best.copy(q);
    };
    for(let i=0;i<72;i++){
      const angle=i*2.40+g.rand(),r=(37+g.rand()*19)*scale;
      consider(p.x-Math.sin(angle)*r,p.z-Math.cos(angle)*r);
    }
    // On the edge of the farm with every nearby approach in view, try
    // further afield. Never relax the visibility rule to solve a bad roll.
    if(score===-Infinity)for(let i=0;i<150;i++){
      const {x0,x1,z0,z1}=s.limits;
      consider(x0+g.rand()*(x1-x0),z0+g.rand()*(z1-z0));
    }
    if(score===-Infinity){this.replan=1;return;}
    this.feet.copy(best);this.yaw=facing(best,p);this.setMuzzle();
    this.nextWatch=g.time+1.5;
    g.emit('arrival',best);
    // A scent in the general area, not knowledge of a boy's exact position
    // or his hiding place. From here on only sight, sound and tracks help.
    const a=this.yaw+(g.rand()<.5?1:-1)*1.19;
    const x=p.x+Math.sin(a)*13*scale,z=p.z+Math.cos(a)*13*scale;
    const id=nav.nearest(this.scratch.set(x,s.ground(x,z),z),false);
    if(id<0)this.chooseTrail();else this.follow(nav.point(id),'roam');
  }

  setMuzzle(){
    const p=this.feet;
    this.muzzle.set(p.x-Math.sin(this.yaw)*.85,p.y+1.04-this.low*.71,p.z-Math.cos(this.yaw)*.85);
    // Do not let an animated head leading the body see through a thin wall.
    if(this.space.ray(this.scratch.set(p.x,p.y+1,p.z),this.muzzle)<1){
      this.muzzle.copy(this.scratch);
    }
  }

  sees(){
    const g=this.game;
    if(this.mode==='away'||this.mode==='dead'||this.stun>0||g.hidden)return false;
    const d=flat(this.feet,g.player), angle=Math.abs(deltaYaw(this.yaw,facing(this.feet,g.player)));
    const lit=g.lamp&&this.muzzle.distanceToSquared(g.lightOrigin)<2304;
    const range=lit?47:g.crouching?14:24;
    if(d>range||d>2.9&&angle>(lit?1.58:1.23))return false;
    return this.clearLine(this.muzzle,g.eye,lit?5:g.crouching?1:3);
  }

  clearLine(from,to,limit){
    if(this.space.ray(from,to)<.998||veiled(this.game,from,to))return false;
    const d=flat(from,to);
    if(d>3.5)for(let t=.5;t<d;t+=1.15){
      const k=t/d,x=from.x+(to.x-from.x)*k,z=from.z+(to.z-from.z)*k;
      if(this.space.material(x,z)==='corn'&&from.y+(to.y-from.y)*k<this.space.ground(x,z)+2.1&&--limit<0)return false;
    }
    return true;
  }

  startWatch(){
    const g=this.game;
    this.follow(g.player,'watch');this.stareAt.copy(g.eye);
    this.speed=0;this.watchUntil=g.time+6.2+4*g.rand();
    this.nextWatch=this.watchUntil+19+23*g.rand();
  }

  // At this distance there is a shape, not yet a target. Turning out
  // of the stare in darkness or ducking into cover can break the lock.
  // After a charge he has the last observation, never a live GPS fix.
  watch(interval){
    const g=this.game;
    if(this.mode!=='watch'&&(this.mode!=='roam'&&this.mode!=='search'||g.time<this.nextWatch||this.climb||this.door))return false;
    const ray=this.scratch.subVectors(this.muzzle,g.eye),d=ray.length();
    const angle=d?g.look.dot(ray)/d:0;
    const open=d>25&&d<53&&!g.hidden&&(!g.crouching||g.lamp)&&
      Math.abs(deltaYaw(this.yaw,facing(this.feet,g.player)))<1.37&&this.clearLine(this.muzzle,g.eye,2);
    if(this.mode!=='watch'){
      if(!open||angle<.70)return false;
      this.startWatch();
    }
    if(open&&(angle>.915||g.lamp)){
      this.stareAt.copy(g.eye);this.target.copy(g.player);
      this.gaze+=interval*(g.lamp?.78:.35);
      if(this.gaze>=1){
        g.emit('grin',this.muzzle);this.lastSeen=g.time;
        this.follow(g.player,'hunt');return false;
      }
    }else this.gaze=Math.max(0,this.gaze-interval*.86);
    if(g.time>this.watchUntil){this.chooseTrail();return false;}
    return d>25;
  }

  hear(point,range,priority=1,running=false){
    const now=this.game.time;
    if(this.mode==='away'||this.mode==='dead'||this.stun>0||this.proof||now-this.lastSeen<.82||this.visible)return;
    if(priority<this.soundPriority&&now-this.lastSound<3.4)return;
    // Repeated pulses from the same decoy must not restart the gesture.
    if(this.blind&&this.listenAt.distanceToSquared(point)<.09)return;
    if(this.feet.distanceTo(point)>range)return;
    this.scratch.copy(point); this.scratch.y+=.85;
    if(this.space.ray(this.muzzle,this.scratch)<1&&this.feet.distanceTo(point)>range*.52)return;
    this.soundPriority=priority;this.lastSound=now;
    this.follow(point,running&&now-this.lastSeen<4.2?'hunt':'listen');
  }

  follow(point,mode){
    if(mode==='hunt'&&this.mode!=='hunt')this.surgeUntil=this.game.time+2.2;
    this.target.copy(point);
    if(this.mode!==mode||this.dwell>0)this.replan=0;
    this.mode=mode;this.dwell=0;this.gaze=0;
    this.blind=null;
    if(mode==='roam'||mode==='listen')this.inspect(mode==='listen'?2.45:.55);
  }

  // Investigate a suspicious spot, including an empty one. Stop a body's
  // length short and put the nose, rather than the pelvis, at the opening.
  inspect(reach){
    const at=this.scratch,space=this.space,mark=this.listenAt.copy(this.target);
    let best=reach*reach;
    spots:for(const hide of space.hides){
      if(hide.torn)continue;
      const near=mark.distanceToSquared(hide.entry);
      if(near>=best||Math.abs(mark.y-hide.entry.y)>1.62)continue;
      if(near>.3&&!straight(space,mark,hide.entry,.16,height,false))continue;
      const {eye,yaw,entry}=hide;
      const distances=hide.kind==='bed'||hide.kind==='crawl'?[2.37,2.06,1.91,1.60]:[2.37,2.06,1.91];
      for(const offset of [0,-.22,.22,-.45,.45])for(const d of distances){
        const x=eye.x-Math.sin(yaw+offset)*d, z=eye.z-Math.cos(yaw+offset)*d;
        const y=space.level(x,z,entry.y);at.set(x,y,z);
        if(!Number.isFinite(y)||space.obstacle(x,y,z,.32,height)||!straight(space,at,entry,radius,height,false))continue;
        this.target.copy(at);this.stareAt.copy(eye);this.blind=hide;
        best=near;continue spots;
      }
    }
  }

  get sniff(){return this.blind&&this.dwell>0?investigation-this.dwell:-1;}

  get pry(){return this.proof?.kind==='closet'&&this.windup>0?Math.min(1,this.windup/prying):-1;}

  witnessed(hide){
    this.proof=hide;this.visible=false;this.windup=this.eyeContact=0;
    this.follow(hide.entry,'hunt');this.game.thoughts.once('seen',true);
  }

  // The face moves up to this aperture on the second inhale. Test both
  // sides of the short opening, not a line through the whole wardrobe.
  // Use the simulated head pose so that a slow GPU cannot change the odds.
  lookingBack(hide){
    if(this.blind!==hide||hide.kind!=='closet'||this.sniff<4.03)return false;
    const g=this.game,eye=this.scratch.copy(hide.slit||hide.eye);
    eye.x-=.56*Math.sin(hide.yaw);eye.z-=.56*Math.cos(hide.yaw);eye.y+=.045;
    if(this.space.ray(g.eye,eye)<.998||this.space.ray(eye,this.muzzle)<.998)return false;
    return eye.sub(g.eye).normalize().dot(g.look)>.93;
  }

  recoil(kind,seconds,side=1){
    this.trap=kind;this.trapAt=this.game.time;this.trapSide=side;
    this.contact=groundAt(kind);
    this.slide=kind==='can'?.52*clamp(this.speed/5,.25,1):0;
    this.skid=this.yaw;
    if(kind==='shove'){
      // Clear a way out on one side, not straight through the animal.
      // The opposite shoulder must have room to take the fall.
      const p=this.feet;
      for(const sign of [side,-side,0]){
        const a=this.yaw+Math.PI+sign*.72;
        this.scratch.set(p.x-Math.sin(a)*.92,p.y,p.z-Math.cos(a)*.92);
        if(!straight(this.space,p,this.scratch,radius,height,false))continue;
        this.skid=a;this.slide=.92;this.trapSide=sign||side;break;
      }
    }
    this.disable(seconds,kind==='flash');
  }

  down(dt){
    const g=this.game,p=this.feet,t=g.time-this.trapAt;
    if(this.slide&&t-dt<.46){
      const end=this.trap==='shove'?.32:this.contact;
      const d=this.slide*(smooth(.03,end,t)-smooth(.03,end,t-dt));
      const dx=-Math.sin(this.skid),dz=-Math.cos(this.skid);
      const x=p.x+dx*d,z=p.z+dz*d,y=this.space.walkY(x,z,p.y,radius,height);
      // No inertia through a shut door, a stair edge or a piece of furniture.
      if(Math.abs(y-p.y)<.11&&(this.trap==='shove'||straight(this.space,p,this.scratch.set(x+dx*1.38,y,z+dz*1.38),.19,.81,false))){
        p.set(x,y,z);this.setMuzzle();
      }else this.slide=0;
    }
    if(this.contact>=0&&t>=this.contact){
      this.contact=-1;
      g.emit('body',p,{surface:this.space.surface(p.x,p.y,p.z)});
      if(p.distanceToSquared(g.eye)<32**2)g.thoughts.once(this.trap==='can'?'trip':'crash',true);
    }
    this.stun=Math.max(0,this.stun-dt);this.speed=0;
  }

  // Flank a stunned animal; the passage through its ribcage is not an
  // exit. If a lunge ended too close, allow steps away from the body.
  obstructs(x,y,z,p){
    if(!this.stun||Math.abs(y-this.feet.y)>1)return false;
    const dx=x-this.feet.x,dz=z-this.feet.z;
    if(dx*dx+dz*dz>2.4)return false;
    const sx=Math.sin(this.yaw),sz=Math.cos(this.yaw);
    const along=clamp(dx*sx+dz*sz,-.78,.44),u=dx-along*sx,v=dz-along*sz;
    return u*u+v*v<.61**2&&u*(x-p.x)+v*(z-p.z)<0;
  }

  disable(seconds,forget){
    this.stun=Math.max(this.stun,seconds);this.glare=0;this.windup=0;
    this.visible=false;this.speed=this.peering=0;
    if(forget){
      this.proof=null;this.breathEvidence=0;this.lastSeen=-100;
      this.follow(this.feet,'listen');
    }
  }

  sense(dt){
    const g=this.game, t=g.time;
    this.checkSight-=dt;
    if(this.checkSight<=0){
      const waiting=this.watch(.07-this.checkSight);
      this.checkSight=.07;
      const was=this.visible;
      this.visible=!waiting&&this.sees();
      if(this.visible){
        if(t-this.lastSeen>4){
          const p=this.scratch.copy(this.feet);p.y+=.83;
          const gap=flat(p,g.eye);
          // His nose can clear a corner before the rest of him. Let him
          // rise and listen there, but only on a fresh sighting at distance.
          if(gap>8&&gap<34&&t>this.nextPeek&&!this.door&&!this.climb&&
            (this.space.ray(g.eye,p)<1||this.space.obstacle(p.x,this.feet.y,p.z,.59,height,true))){
            this.peering=.87;this.nextPeek=t+18;this.stareAt.copy(g.eye);
          }
          g.emit('grin',this.muzzle);
        }
        if(was)this.lastMotion.subVectors(g.player,this.lastPlace).divideScalar(Math.max(.012,t-this.lastSeen));
        else this.lastMotion.setScalar(0);
        this.lastPlace.copy(g.player);this.lastSeen=t;this.proof=null;
        this.follow(g.travel?g.travel.to:g.player,'hunt');
      }else if(was&&!this.proof&&this.mode==='hunt'&&this.lastMotion.lengthSq()>16){
        // One guess when a runner vanishes, including round a building.
        // A sharp turn out of sight defeats it. Never use his new position.
        for(const ahead of [1.15,.54]){
          const at=this.scratch.copy(this.lastPlace).addScaledVector(this.lastMotion,ahead);
          at.y=this.space.walkY(at.x,at.z,this.lastPlace.y,radius,height,true);
          if(Number.isFinite(at.y)&&straight(this.space,this.lastPlace,at)){
            this.follow(at,'hunt');break;
          }
        }
      }
    }
    if(this.proof&&this.proof!==g.hidden&&flat(this.proof.entry,this.feet)<2.8){
      this.proof=null;
    }
    const entry=g.hidden?.entry;
    if(entry&&!this.proof){
      this.scratch.copy(entry);this.scratch.y+=1;
      const earshot=this.muzzle.distanceTo(this.scratch)<4.1+g.exertion*2.5&&
        this.space.ray(this.muzzle,this.scratch)>.97;
      if(earshot&&!g.holding)this.breathEvidence+=dt*(.72+g.exertion)*(g.under?.56:1);
      else this.breathEvidence=Math.max(0,this.breathEvidence-dt*.85);
      // A light can reach him through the *actual* slit in a door. One
      // brief glimpse is safe. Several close together can give you away.
      const lit=g.peek>0&&g.dip<.10&&g.hitsWithLight(this.muzzle,12,.937)&&
        Math.abs(deltaYaw(this.yaw,facing(this.feet,g.eye)))<1.47;
      this.beamEvidence=Math.max(0,this.beamEvidence+dt*(lit?1:-.48));
      this.eyeContact=this.lookingBack(g.hidden)?this.eyeContact+dt:0;
      if(this.breathEvidence>2.35||this.beamEvidence>.57||this.eyeContact>=.70){
        g.emit('grin',this.muzzle);this.witnessed(g.hidden);
      }
    }else this.eyeContact=this.breathEvidence=this.beamEvidence=0;

    // Focusing a charged beam on his eyes buys a second. The flash trap,
    // unlike the lamp, also erases his trail.
    this.dazzle-=dt;
    if(g.focus&&this.dazzle<=0&&this.visible&&g.hitsWithLight(this.muzzle,12,.963)){
      this.glare+=dt;
      if(this.glare>.46){
        this.dazzle=16;this.disable(1.65,false);
        g.emit('shadow',this.muzzle);g.note('It’s backing off. Run!',1.8);
      }
    }else this.glare=Math.max(0,this.glare-dt*2);
  }

  chooseTrail(){
    const g=this.game,p=this.feet;
    const recent=g.time-Math.max(this.lastSound,this.lastSeen)<18;
    const roams=g.routes;
    if(!recent&&roams.length&&g.rand()<.76){
      const point=roams[Math.floor(g.rand()*roams.length)];
      if(flat(p,point)>6){this.follow(point,'roam');return;}
    }
    for(let i=0;i<16;i++){
      const angle=g.rand()*Math.PI*2, d=recent?3+g.rand()*12:8+g.rand()*26;
      const x=p.x+Math.cos(angle)*d,z=p.z+Math.sin(angle)*d;
      const y=this.space.level(x,z,p.y);
      if(Number.isFinite(y)&&this.space.walkY(x,z,y,radius,height,true)!==-Infinity){
        this.follow(this.scratch.set(x,y,z),recent?'search':'roam');return;
      }
    }
    this.mode='search';this.blind=null;this.gaze=0;this.dwell=.65;
  }

  turn(target,dt,lead=0){
    const change=deltaYaw(this.yaw,facing(this.feet,target));
    const arc=(3.8+1.6*smooth(.8,5.6,this.speed))*dt;
    this.yaw+=clamp(damp(0,change+lead,16,dt),-arc,arc);
    return Math.abs(change);
  }

  pushDoor(d){
    this.door=d;this.locked=this.mode==='hunt'?.41:1.1;
    if(!d.open)this.game.emit('board',d);
    this.speed=0;
  }

  approach(dt){
    const g=this.game, p=this.feet;
    if(this.door){
      this.speed=0; this.locked-=dt;
      if(heldShut(g,this.door,dt))return;
      if(!this.door.open&&this.locked<=0){
        if(this.mode==='hunt'||g.time-this.lastSeen<4.2)g.emit('slam',this.door);
        g.setDoor(this.door,true,false);
      }
      if(this.door.open&&!this.door.box.enabled)this.door=null;
      return;
    }
    if(this.dwell>0){
      const scent=this.sniff;
      this.dwell-=dt; this.speed=0;
      if(this.blind){
        this.turn(this.stareAt,dt);
        if((scent<1.65&&this.sniff>=1.65)||(scent<3.75&&this.sniff>=3.75))
          g.emit('sniff',this.muzzle,{second:scent>3});
      }else{
        // Leave the feet planted. The neck turns toward a possible exit;
        // the next path, not a sine wave, turns the animal's body.
        const angle=this.yaw+.52*Math.sin(1.92*this.dwell);
        this.stareAt.set(p.x-2.9*Math.sin(angle),p.y+1.4,p.z-2.9*Math.cos(angle));
      }
      if(this.dwell<=0)this.chooseTrail();
      return;
    }
    this.replan-=dt;
    if(!this.path.length&&this.replan>0)return;
    if(this.replan<=0&&(this.path.length===0||this.goal.distanceToSquared(this.target)>.7)){
      this.goal.copy(this.target);this.replan=this.visible?.13:.35;
      this.path=this.nav.path(p,this.goal); this.next=0;
      if(!this.path.length){
        this.speed=0;
        if(this.proof&&this.proof===g.hidden){this.turn(this.target,dt);return;}
        this.proof=this.blind=null;this.mode='search';this.dwell=.65;return;
      }
    }
    while(this.next<this.path.length){
      const at=this.path[this.next];
      if(at.via){
        this.climb={...at.via,t:0};this.speed=0;this.next++;return;
      }
      // Pull a string through the next corners, stopping at a ladder.
      if(this.next+1<this.path.length&&flat(p,at)<1.6){
        const ahead=this.path[this.next+1];
        if(!ahead.via&&straight(this.space,p,ahead)){
          this.next++;continue;
        }
      }
      const dist=flat(p,at);
      if(dist<.003){this.next++;continue;}
      // Lead a bend with the shoulders. The feet still travel the clear
      // path, with no sideways shortcuts through door jambs or stairs.
      const ahead=this.path[this.next+1];
      const bend=ahead&&!ahead.via&&dist<1.07?deltaYaw(facing(p,at),facing(at,ahead)):0;
      const lead=bend*.52*smooth(1.07,0,dist);
      const angle=Math.max(this.turn(at,dt,lead),Math.abs(lead));
      const gap=p.distanceTo(this.target),charge=this.mode==='hunt';
      // A short burst on detection, then a sustained gallop. A boy running
      // flat out gains a little ground around a bend, never by backpedalling.
      const run=charge?7.14+1.02*smooth(9,26,gap)+1.38*smooth(0,.45,this.surgeUntil-g.time):
        this.mode==='listen'?1.34+4.42*smooth(1.7,7,gap):1.32+2.85*smooth(3.2,17,gap);
      const squeezed=this.space.obstacle(p.x,p.y,p.z,.62,height,true)?1:0;
      this.tight=damp(this.tight,squeezed,11,dt);
      const pace=g.time<this.slowUntil?Math.min(run,2.06):run;
      const terrain=this.space.material(p.x,p.z);
      const medium=terrain==='corn'?.78:terrain==='water'&&p.y<-.65?.62:1;
      const wanted=pace*medium*(1-.56*smooth(.43,2.42,angle))*(1-this.tight*.082);
      this.speed=damp(this.speed,wanted,charge?10:6.3,dt);
      const step=Math.min(dist,this.speed*dt);
      const dx=(at.x-p.x)/dist,dz=(at.z-p.z)/dist;
      // The patrol footprint can turn a tight corner, but the rig reaches
      // 1.43 m past its root at the crawl (1.62 m at a gallop). Meet a
      // closed leaf with its front claws, not with its hind legs.
      // At the last mark of a chase, the boy may have vanished directly
      // behind a door. A stopped scent trail just *outside* that threshold
      // isn't an invitation to run his shoulders into the wood. Check the
      // segment, not just the far tip: a thin leaf can be between samples.
      const recent=charge&&this.next+1===this.path.length&&g.time-this.lastSeen<5;
      const reach=Math.min(dist+(recent?1.22:0),step+(this.speed>3?1.47:1.3));
      for(let probe=.24;probe<reach+.25;probe+=.25){
        const t=Math.min(probe,reach);
        const obstacle=this.space.obstacle(p.x+dx*t,p.y,p.z+dz*t,.15,height);
        if(obstacle?.door){this.pushDoor(obstacle.door);return;}
        if(obstacle)break;
      }
      const x=p.x+dx*step,z=p.z+dz*step;
      const y=this.space.walkY(x,z,p.y,radius,height);
      if(y===-Infinity){
        const o=this.space.obstacle(x,p.y,z,radius,height);
        if(o?.door)this.pushDoor(o.door);
        else{
          this.path=[]; this.replan=.18;
        }
        this.speed=0;
        return;
      }
      this.moved+=Math.hypot(step,y-p.y);
      p.set(x,y,z);g.rustle(p,false);return;
    }
    this.speed=0;this.path=[];
    if(this.proof&&this.proof===g.hidden){this.replan=.18;return;}
    this.proof=null;
    // Search a plausible refuge near the last sighting, occupied or not.
    // Do not query the player's current hide or go through a shut door.
    if(this.mode==='hunt'&&!this.visible){
      this.inspect(2.85);
      if(this.blind){this.mode='listen';this.replan=0;return;}
    }
    this.dwell=this.blind?investigation:this.mode==='roam'?1.6:3.7;
    if(!this.blind)this.stareAt.set(p.x-2.9*Math.sin(this.yaw),p.y+1.45,p.z-2.9*Math.cos(this.yaw));
    this.mode='search';
  }

  update(dt){
    const g=this.game;
    if(this.mode==='away'){if((this.replan-=dt)<=0)this.arrive();return;}
    const beneath=this.dwell>0&&(this.blind?.kind==='bed'||this.blind?.kind==='crawl');
    const crouch=beneath?Math.min(1,Math.max(0,(.92+this.feet.y-this.blind.eye.y)/.71)):0;
    this.low=damp(this.low,crouch,beneath?9.4:4.2,dt);
    this.setMuzzle();
    if(this.stun>0){this.down(dt);return;}
    if(g.triggerTrap(this))return;
    this.sense(dt);
    if(this.stun>0)return;
    this.alert=damp(this.alert,this.mode==='hunt'?1:this.mode==='listen'?.46:.08,4,dt);
    if(this.mode==='watch'){this.turn(this.stareAt,dt);this.speed=0;return;}
    if(this.peering>0){
      this.peering-=dt;this.speed=0;this.surgeUntil=g.time+2.1;
      this.turn(this.visible?g.eye:this.stareAt,dt);return;
    }
    if(this.climb){
      const c=this.climb;
      c.t=Math.min(1,c.t+dt/2.5);
      this.feet.lerpVectors(c.from,c.to,smooth(0,1,c.t));
      if(c.t===1){this.climb=null;this.replan=0;}
      return;
    }
    const discovered=this.proof&&g.hidden===this.proof;
    const victim=discovered?g.hidden.entry:g.player;
    const distance=flat(this.feet,victim);
    const closet=discovered&&g.hidden.kind==='closet';
    if(!g.travel&&(discovered||this.visible&&!g.hidden)&&distance<(closet?1.82:discovered?2.43:2.03)&&
      Math.abs(victim.y-this.feet.y)<.72&&straight(this.space,this.feet,victim,.235,height,false)){
      this.speed=0;this.turn(closet?g.hidden.eye:victim,dt);
      const prev=this.pry;
      this.windup+=dt;
      if(closet){
        const u=this.pry,hide=g.hidden;
        hide.pull?.(u);
        if(prev<.28&&u>=.28)g.emit('pry',hide.slit||hide.eye);
        if(prev<.61&&u>=.61)g.emit('rip',hide.slit||hide.eye);
        if(u>=1)g.catchPlayer();
      }else if(!discovered||this.windup>=1.27)g.catchPlayer();
      return;
    }
    this.windup=0;
    this.approach(dt);
  }
}
