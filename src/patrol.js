import {Vector3} from 'three';
import {hunterRadius,hunterHeight} from './navigation.js';

// Connect the long loop, ford and cross-trails to the farm circuit. The
// worn paths share junctions; don't turn each junction into several stops.
export function trailStops(space){
  const stops=[];
  for(const path of space.woodsPaths??[])for(const [x,z] of path){
    if(stops.some(p=>(x-p.x)**2+(z-p.z)**2<36**2))continue;
    const y=space.ground(x,z);
    if(Number.isFinite(y)&&!space.obstacle(x,y,z,hunterRadius,hunterHeight,true))stops.push(new Vector3(x,y,z));
  }
  return stops;
}

// Time is measured from the observation, not arrival. Even on Hard the
// search has a perimeter, a finite number of stops and a way out.
const sweeps={
  easy:{seconds:12,stops:1,radius:8,quiet:90,ramp:120,bias:.34},
  normal:{seconds:21,stops:2,radius:12,quiet:60,ramp:90,bias:.55},
  hard:{seconds:32,stops:3,radius:16,quiet:35,ramp:60,bias:.96}
};

// Patrol intelligence is a square on the map, never a target. In particular
// the two floors of a house, both exits and the yard can have the same value.
const sector=v=>64*Math.floor(v/64)+32;

export class Patrol {
  origin=new Vector3();
  probe=new Vector3();
  spots=[];
  visits=new Map();
  failures=[];

  reset(at=-Infinity){
    this.at=at;this.nextArea=0;
    this.spots.length=this.failures.length=0;this.visits.clear();
    this.until=-1;this.step=0;this.searching=false;
  }

  mark(g,point,seen=false){
    this.origin.copy(point);this.at=g.time;this.until=g.time+sweeps[g.level].seconds;
    this.step=0;this.bearing=null;this.nextArea=0;
    // Separate sightings, not frames of one chase. A knocker or a voice
    // earns a search, never a lesson about where the boy actually goes.
    if(!seen||g.level!=='hard')return;
    let oldest=0;
    for(let i=0;i<this.spots.length;i++){
      const s=this.spots[i];
      if(s.at<this.spots[oldest].at)oldest=i;
      if(Math.abs(point.y-s.point.y)>1.7||s.point.distanceToSquared(point)>49)continue;
      const age=g.time-s.at;
      if(age>150){s.learned=false;s.point.copy(point);}
      else if(age>=9)s.learned=true;
      s.at=g.time;return;
    }
    let s=this.spots[oldest];
    if(this.spots.length<8){s={point:new Vector3()};this.spots.push(s);}
    s.point.copy(point);s.at=g.time;s.learned=false;s.checked=-100;
  }

  reject(point,time){
    const failure=this.failures.length<4?new Vector3():this.failures.shift();
    failure.copy(point);failure.retry=time+8;this.failures.push(failure);
  }

  blocked(point,time){
    for(const at of this.failures)if(at.retry>time&&at.distanceToSquared(point)<4)return true;
    return false;
  }

  // The route list includes empty hides, ladders and forest trails.
  next(g,feet){
    const {time,routes,space}=g,{stops,radius,quiet,ramp,bias}=sweeps[g.level];
    this.searching=time<this.until&&this.step<stops;
    if(this.searching)this.step++;
    else for(const s of this.spots){
      const age=time-s.at;
      if(!s.learned||age<32||age>150||time-s.checked<55||feet.distanceToSquared(s.point)<36||this.blocked(s.point,time))continue;
      s.checked=time;return s.point;
    }
    // Only cold patrol legs get a bias. No refresh en route. A real lure,
    // sighting or flash restarts the grace period; prep time never counts.
    const silence=Math.min(g.survived,time-this.at);
    const pressure=this.searching?0:bias*Math.min(1,Math.max(0,silence-quiet)/ramp);
    // Several successive stops use the same old square. Leaving it
    // quietly works even if the next leg starts just after a crossing.
    if(pressure&&time>=this.nextArea){
      this.areaX=sector(g.player.x);this.areaZ=sector(g.player.z);
      this.nextArea=time+70;
    }
    let best=null,score=Infinity;
    const rank=point=>{
      const d=feet.distanceTo(point);
      if(d<(this.searching?2.6:6)||this.blocked(point,time))return;
      const visited=this.visits.get(point)??-Infinity,age=time-visited;
      if(age<12)return;
      let value;
      if(this.searching){
        const r=this.origin.distanceTo(point);
        if(r>radius||Math.abs(point.y-this.origin.y)>1.8||visited>=this.at)return;
        value=r*.6+d*.4+g.rand()*4;
      }else{
        // Favour connected short legs, but let unvisited trails beat a
        // repeated circuit of neighbouring rooms.
        const cooldown=g.level==='hard'?360:150;
        value=d*.55+Math.max(0,cooldown-age)*.38+g.rand()*18;
        // The middle of the sector is a broad plateau, not a waypoint.
        // Recent visits still cost enough to send it round another side.
        if(pressure)value+=pressure*Math.max(0,Math.hypot(point.x-this.areaX,point.z-this.areaZ)-29);
      }
      if(value<score){best=point;score=value;}
    };
    for(const point of routes)rank(point);
    if(this.searching)for(const door of space.doors)rank(door);
    if(best){this.visits.set(best,time);return best;}

    // Open ground: fan out around the fixed mark, never a random walk
    // starting at the previous stop. With no route left, leave the area.
    const center=this.searching?this.origin:feet;
    if(!this.searching||this.bearing===null)this.bearing=g.rand()*Math.PI*2;
    const bearing=this.bearing+this.step*2.4;
    for(let i=0;i<12;i++){
      const a=bearing+i*2.4,r=this.searching?radius*(.33+.46*this.step/stops+.2*g.rand()):10+12*g.rand();
      const x=center.x+Math.sin(a)*r,z=center.z+Math.cos(a)*r;
      const y=space.level(x,z,center.y);
      if(!Number.isFinite(y)||Math.abs(y-center.y)>1.8||space.obstacle(x,y,z,hunterRadius,hunterHeight,true))continue;
      this.probe.set(x,y,z);
      if(feet.distanceToSquared(this.probe)>9&&!this.blocked(this.probe,time))return this.probe;
    }
    return null;
  }
}
