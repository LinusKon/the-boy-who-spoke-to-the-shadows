import {point,random,tau} from './mesh.js';
import {Skeleton} from './limbs.js';
import {raise,epiphytes} from './species.js';

// The oak that carries the treehouse. The limb of the swing keeps its exact
// course: ropes, knots and the roof of the lookout are fitted to it.
const arm=[[146.4,8.86,137.4],[143,9.66,133.4],[140.5,9.75,132],[137.5,9.51,132.36],[135,9.02,133],[133,9.22,132.5],[129,11.1,134]];
const room=[[140.2,5.3,133.4],[145.9,9.05,140.8]];

export function swingOak(foot) {
  const r=random(619),bones=new Skeleton(r),p=point(),local=([x,y,z])=>point(x-foot.x,y-foot.y,z-foot.z);
  const spine=[point(0,-.36,0),point(0,.5,0),point(.02,1.5,0),point(.03,2.9,.02),point(.06,4.9,.03),point(.08,7.1,.02),point(.14,9.3,-.03),point(.05,11.4,.12),point(.42,13.2,.02)];
  const girth=[1.62,1.42,1.24,1.1,1.02,.98,.92,.62,.36];
  const habit={gap:[1.05,.72,.5],spread:[.4,.5],kind:'live',size:1.02,crook:.62,rise:.6,droop:.06,pitch:.5,from:.22};
  // Nothing grows through the rooms of the lookout or into its view west.
  const [a,b]=room.map(local),post=local([142,7.4,137]);
  const clear=q=>!(q.x>a.x&&q.x<b.x&&q.y>a.y&&q.y<b.y&&q.z>a.z&&q.z<b.z);
  bones.open=q=>{const d=post.x-q.x;return q.y>2.6&&clear(q)&&!(d>0&&d<15&&Math.abs(q.z-post.z)<2.4+.62*d&&Math.abs(q.y-post.y)<1.1+.17*d);};
  const swing=bones.limb(local(arm[0]),point(-1,0,-1),20,.86,1,{path:arm.slice(1).map(local)});
  swing.radii=[.86,.68,.58,.44,.34,.29,.06];
  bones.ramify(swing,{...habit,from:.36,gap:[1.6,.7,.5],spread:[.2,.5]});
  bones.drape(swing,.3,.52,1.5,{gap:.15});bones.drape(swing,.7,.95,1.9,{gap:.15});
  epiphytes(bones,swing,.12,.85,.17,.9);
  // Bearing, height, length, first slope, girth. The low arms leave on the
  // sides that the platform and its ladder do not need.
  for(const [az,y,len,tilt,k] of [[-1.3,4.5,12.5,.5,.47],[-.62,5.3,13.2,.4,.5],[.02,4.7,13,.44,.52],[.66,5.7,12.4,.4,.46],[1.3,5,11.6,.5,.44],
    [-1.95,9.6,10,.34,.36],[2.3,9.9,9.6,.3,.36],[3.3,10.5,10.4,.42,.36],[-.3,9.2,9.6,.62,.36],[.95,9.7,9.4,.6,.34],
    [.4,11.6,7.6,1.02,.27],[2.7,12.1,7.4,.98,.26],[-1.5,11.9,7.6,1,.27],[4.2,12.9,6.6,1.1,.22],[1.5,13,6.8,1.15,.24]]) {
    let i=1;while(spine[i].y<y&&i<spine.length-1)i++;
    const q=spine[i-1].clone().lerp(spine[i],(y-spine[i-1].y)/(spine[i].y-spine[i-1].y)),low=y<6;
    let limb;
    // The same limb in other years, until one of them misses the roof.
    for(let year=0;year<12;year++) {
      limb=bones.limb(q,point(Math.cos(az)*Math.cos(tilt),Math.sin(tilt),Math.sin(az)*Math.cos(tilt)),len,k,1,
        {crook:.62,sag:low?.92:.42,rise:low?.62:.4,tip:.13,step:.8});
      if(limb.path.every(v=>clear(v)&&clear(v.clone().setY(v.y-.5))&&v.y>2.9))break;
      bones.limbs.pop();limb=null;
    }
    if(!limb)continue;
    bones.ramify(limb,habit);
    bones.drape(limb,.22,.5,r(1.2,2.4),{gap:.18,floor:2.5});
    bones.drape(limb,.6,.96,r(1.4,3),{gap:.18,floor:2.4});
    epiphytes(bones,limb,.06,low?.8:.5,low?.13:.2);
  }
  const roots=[];
  for(let j=0;j<13;j++) {
    const curl=r(-1,1);
    roots.push([(j+r(-.22,.22))*tau/13,1.12*r(1.9,3.7),1.12*r(1.9,3.4),curl*.13,1.73+.54*curl]);
  }
  bones.veils=bones.veils.filter(v=>clear(v.at)&&clear(v.at.clone().setY(v.at.y-v.length)));
  return raise(bones,{p,stem:{spine,girth,roots,rise:.36,gnarl:.06},bark:'live',fibres:5,seed:29});
}
