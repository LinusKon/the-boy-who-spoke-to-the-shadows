import {sunLayer,torchLayer} from '../sunlight.js';

const turn=2*Math.PI;
// A strip of admitted bearings at an opening. Narrow the strip at the
// NEXT door, not at the destination room. An L in a corridor then hides
// the room beyond it even with every door open. Widths enclose the jambs
// and both eye positions. Horizontal only: never clip a view up the stairs.
function visit(room,eye,angle,spread,mask){
  room.seen=true;mask|=room.bit;
  for(const p of room.paths){
    if(p.to.bit&mask)continue;
    const d=p.door;
    if(d?.box.opaque&&!d.amount&&!d.broken&&!d.brace?.blow)continue;
    if(!p.radius){visit(p.to,eye,angle,spread,mask);continue;}
    const x=p.x-eye.x,z=p.z-eye.z;
    if(p.nx*x+p.nz*z<-.15)continue;
    const length=Math.sqrt(x*x+z*z);
    if(length<=p.radius){visit(p.to,eye,angle,spread,mask);continue;}
    const arc=Math.asin(p.radius/length),axis=Math.atan2(z,x);
    if(spread>=Math.PI){visit(p.to,eye,axis,arc,mask);continue;}
    // Work in the parent's frame so a view across -PI is continuous.
    const delta=axis-angle,offset=delta-Math.round(delta/turn)*turn;
    const lo=Math.max(-spread,offset-arc),hi=Math.min(spread,offset+arc);
    if(hi>=lo)visit(p.to,eye,angle+(lo+hi)*.5,(hi-lo)*.5,mask);
  }
}

// Houses are convex. From inside, a ray cannot exit and re-enter a
// different room of the same house. The stable has gaps right through
// the partitions and must not use this test.
export function roomSight(site,levels,space,furniture){
  const rooms=Array.from(furniture,([id,meshes],i)=>({
    ...space.rooms.find(r=>r.id===id),bit:1<<i,paths:[],meshes,shown:true,seen:true
  }));
  const get=id=>rooms.find(r=>r.id.endsWith('.'+id));
  const outside={paths:[],bit:0};
  function opening(from,to,x,z,axis,span,door){
    x+=site.x+(axis==='x'?span/2:0);z+=site.z+(axis==='z'?span/2:0);
    const nx=axis==='z'?Math.sign(to.x0+to.x1-2*x):0,
          nz=axis==='x'?Math.sign(to.z0+to.z1-2*z):0;
    from.paths.push({to,door,x,z,nx,nz,radius:span*.5+.15});
  }
  for(const plan of levels){
    for(const {a,b,x,z,axis,width} of plan.doors){
      const room=get(a),other=get(b),door=space.doors.find(d=>d.id===room.id+'.'+b);
      opening(other||outside,room,x,z,axis,width,door);
      if(other)opening(room,other,x,z,axis,width,door);
    }
    for(const [x,z,dir] of plan.windows){
      const cx=x+(dir==='x'?.66:0),cz=z+(dir==='z'?.66:0);
      for(const r of plan.rooms)if(cx>=r.x&&cx<=r.x+r.w&&cz>=r.z&&cz<=r.z+r.d)
        opening(outside,get(r.id),x,z,dir,1.32);
    }
  }
  if(levels.length>1){
    const lower=get(levels[0].stair.room),upper=get(levels[1].stair.room);
    lower.paths.push({to:upper});upper.paths.push({to:lower});
  }
  // Leave the reflected eye and both shadow views independent of the
  // boy's sight lines. A hidden chair can still throw a visible shadow.
  for(const room of rooms)for(const m of room.meshes)if(m.castShadow){
    m.layers.enable(sunLayer);m.layers.enable(torchLayer);
  }
  return (dt,{eye,forward,xr,xrSpread,fov,aspect})=>{
    const {x,y,z}=eye;
    if(x<site.x-20||x>site.x+site.w+20||z<site.z-20||z>site.z+site.d+20)return;
    for(const r of rooms)r.seen=false;
    const angle=Math.atan2(forward.z,forward.x);
    let spread=xrSpread;
    if(!xr){
      const radius=Math.tan(fov*Math.PI/360)*Math.sqrt(1+aspect*aspect);
      const span=radius/Math.sqrt((1+radius*radius)*(1-forward.y*forward.y));
      spread=span<1?Math.asin(span):Math.PI;
    }
    if(spread<Math.PI/2)spread=Math.min(Math.PI/2,spread+.07);
    let inside=false;
    for(const r of rooms){
      if(x<r.x0-.11||x>r.x1+.11||z<r.z0-.11||z>r.z1+.11||y<r.y0-.13||y>r.y1+.11)continue;
      visit(r,eye,angle,spread,0);inside=true;
    }
    if(!inside||x<=site.x+.11||x>=site.x+site.w-.11||z<=site.z+.11||z>=site.z+site.d-.11)
      visit(outside,eye,angle,spread,0);
    for(const room of rooms)if(room.seen!==room.shown){
      room.shown=room.seen;
      for(const m of room.meshes)if(room.seen)m.layers.enable(0);else m.layers.disable(0);
    }
  };
}
