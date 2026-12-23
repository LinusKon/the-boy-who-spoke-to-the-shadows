import {Vector3} from 'three';
import {flat} from './rules.js';

// The noises have fixed world positions. Birds and a slammed door are real:
// the animal can investigate either. The echoes sound like feet, not UI cues.
export class Mishear {
  point=new Vector3();
  flight=new Vector3();

  reset(){
    this.kind='';this.time=-100;this.next=Infinity;this.door=null;this.echo=0;
    this.lastBird=this.lastEcho=-100;
  }

  tick(g){
    const {player:p,space,hunter:h,time,rand}=g;
    if(this.door){
      const d=this.door;
      if(d.open)this.door=null;
      else if(d.amount===0){
        this.door=null;
        this.point.set(d.x,d.y,d.z);
        g.emit('slam',this.point);h.hear(this.point,47,2);g.tension=Math.max(g.tension,.42);
      }
      return;
    }
    if(this.echo>0){
      if(time>=this.knockAt){
        this.echo--;this.knockAt=time+.26+rand()*.27;
        g.emit('claw',this.point,{surface:this.floor,limb:this.echo%2?'VL':'HR',speed:1.2});
      }
      return;
    }
    if(time<this.next)return;
    // A window opens, not a deadline. Do not obscure a real approach or
    // slam a door on a running player. Wait for the right piece of terrain.
    this.next=time+.4+rand()*.28;
    if(g.travel||g.cut>0||h.mode==='hunt'||h.visible||h.proof||g.tension>.19||h.feet.distanceTo(p)<10)return;
    if(!g.run){
      for(const d of space.doors){
        if(d.broken||!d.open||d.amount<1||Math.abs(d.y-p.y)>.52)continue;
        const gap=flat(d,p),w=Math.max(d.box.x1-d.box.x0,d.box.z1-d.box.z0);
        if(gap<w*.5+1.22||gap>5.3||this.kind==='door'&&time-this.time<93)continue;
        g.setDoor(d,false,false);
        if(!d.open){this.door=d;this.happened(g,'door');return;}
      }
    }
    if(g.speed>.8&&!g.crouching&&!g.hidden&&p.y<2&&!space.room(p.x,p.y,p.z)&&time-this.lastBird>70){
      const s=Math.sin(g.yaw),c=Math.cos(g.yaw),side=rand()>.5?1:-1;
      for(const sign of [side,-side]){
        const x=p.x-2.85*s+1.24*c*sign,z=p.z-2.85*c-1.24*s*sign;
        const y=space.ground(x,z);
        if(!Number.isFinite(y)||!['corn','grass','forest','mud'].includes(space.surface(x,y,z))||space.room(x,y,z))continue;
        if(space.obstacle(x,y,z,.36,3.5)||space.obstacle(p.x-2.9*s,y,p.z-2.9*c,.37,3.5))continue;
        this.point.set(x,y+.27,z);this.flight.set(-c*sign-.13*s,0,s*sign-.13*c).normalize();
        if(space.ray(g.eye,this.point)<1)continue;
        this.happened(g,'birds');this.lastBird=time;
        g.emit('flush',this.point);h.hear(this.point,44,2);g.tension=Math.max(g.tension,.33);return;
      }
    }
    if(g.speed>.5||g.crouching||time-this.lastEcho<80||rand()>.28)return;
    // After the player stops, two or three more contacts from nearby.
    // Never mark this private echo as evidence of entering a hiding spot.
    for(let i=0;i<7;i++){
      const a=g.yaw+(g.hidden?2.9:0)+1.96*(rand()-.5),d=1.91+rand()*2.21;
      const x=p.x+Math.sin(a)*d,z=p.z+Math.cos(a)*d;
      const y=space.level(x,z,p.y);
      if(!Number.isFinite(y)||space.obstacle(x,y,z,.25,1.34))continue;
      this.point.set(x,y+.18,z);this.floor=space.surface(x,y,z);
      this.knockAt=time;this.echo=2+Number(rand()<.46);
      this.happened(g,'echo');this.lastEcho=time;return;
    }
  }

  happened(g,kind){
    this.time=g.time;this.kind=kind;this.next=g.time+29+g.rand()*45;
  }
}
