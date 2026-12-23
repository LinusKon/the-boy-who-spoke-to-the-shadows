import * as T from 'three';
import {Batch,point,random} from './mesh.js';
import {Timber} from './carpentry.js';
import {Leaves,kinds} from './canopy.js';
import {hank} from './species.js';

// A two-wire rural party line. The dead end doesn't stand on a marked path:
// its last span is the only thing pointing the way through the trees.
const end={x:339.5,z:57.5,yaw:-1.02};
const facing=point(Math.sin(end.yaw),0,Math.cos(end.yaw));
const poles=[[271.7,68.1,5.8,.36],[292.2,68.9,6.1,-.49],[317,67,5.55,.23],
  [end.x-.205*facing.x,end.z-.205*facing.z,5.1,0]];

export function lineClear(x,z,margin) {
  for(let i=0;i<poles.length;i++) {
    const [a,b]=poles[i];
    if((x-a)**2+(z-b)**2<margin**2)return false;
    // A shaft of sunset under the wires. Regrowth has reached the stays
    // but a trunk must not pass through either of the two conductors.
    if(margin>1&&i) {
      const [u,v]=poles[i-1];
      if(x>=u&&x<=a&&Math.abs(z-v-(x-u)*(b-v)/(a-u))<1.79)return false;
    }
  }
  return (x-end.x)**2+(z-end.z)**2>4.3**2;
}

function cord(batch,knots,radius,color=0x352f29,steps=24) {
  const path=new T.CatmullRomCurve3(knots).getPoints(steps);
  batch.twig(path,path.map(()=>radius),6,color);
}

export function partyLine(group,space,field,mat) {
  const r=random(4811),wood=new Batch(),iron=new Batch(),glass=new Batch(),vines=new Leaves();
  const rust=new T.MeshStandardMaterial({vertexColors:true,roughness:.76,metalness:.27});
  const pinGlaze=new T.MeshStandardMaterial({vertexColors:true,roughness:.16,metalness:.08});
  let previous;
  for(const [i,[x,z,h,lean]] of poles.entries()) {
    const y=field.ground(x,z),base=point(x,y,z),tip=point(x+lean*.33,y+h,z+lean);
    const fore=poles[Math.min(i+1,poles.length-1)],back=poles[Math.max(i-1,0)];
    const across=point(fore[1]-back[1],0,back[0]-fore[0]).normalize();
    const p=(u,lift)=>tip.clone().addScaledVector(across,u).setY(tip.y+lift);
    const stem=t=>base.clone().lerp(tip,t);
    wood.twig([stem(-.1),stem(.045),stem(.32),stem(.76),tip,p(0,.025)],
      [.189,.171,.142,.124,.119,.001],16,0x99887a,.032,.83);
    field.shade(x,z,.84,.8);
    space.block(x-.17,y-.27,z-.17,x+.17,y+h,z+.17).round=.145;
    const ledge=-.42;
    wood.beam(p(-1.09,ledge),p(1.06,ledge),.118,.146,0xb0a394,.9,.008);
    const pair=[];
    for(const s of [-1,1]) {
      const u=s*.83;
      iron.beam(stem(1-1.17/h),p(s*.61,ledge),.033,.054,0x724c32);
      iron.twig([p(u,ledge),p(u,-.145)],[.023,.017],7,0x85664a);
      // Bell skirt, drip edge, neck groove, rounded crown of old green glass.
      const heights=[-.277,-.269,-.252,-.218,-.209,-.192,-.183,-.156,-.143,-.14];
      glass.twig(heights.map(t=>p(u,t)),[.036,.065,.067,.051,.054,.039,.056,.053,.037,.001],14,
        i%2&&s===1?0xc8c6a8:0x679f8b);
      const top=p(u,-.196);pair.push(top);
      if(previous) {
        const from=previous[pair.length-1],path=[];
        const length=from.distanceTo(top),a=length*(i===2?.9:1.54)+s*.9;
        const drop=a*Math.cosh(length/(2*a));
        for(let j=0;j<=26;j++) {
          const t=j/26,v=from.clone().lerp(top,t);
          v.y+=a*Math.cosh(length*(t-.5)/a)-drop;
          path.push(v);
        }
        iron.twig(path,path.map(()=>.012),5,0x2a2520);
      } else {
        cord(iron,[top,p(u-.1,-.62),p(u+.24,-1.51),p(u+.18,-2.13),p(u+.26,-2.28)],.011);
      }
    }
    previous=pair;
    // Wild grape has caught on the stays. Small separate hanks ripple in
    // the same wind as the canopy; the cable between them stays taut.
    for(let j=0;j<21;j++) {
      const u=r(-1,1),at=p(u,ledge-.05);
      hank(vines,{at,length:r(.18,1.2)*(1-.5*Math.abs(u)),turn:r(0,6.28),width:r(.62,1.46),rank:0},j%4,false,.85);
    }
    const runner=[];
    for(let j=0;j<=44;j++) {
      const t=j/44,angle=t*10+.37*Math.sin(17*t),d=.177-.04*t;
      const v=stem(t).add(point(d*Math.sin(angle),0,d*Math.cos(angle)));
      runner.push(v);
      if(j%2===0||i===3&&t<.49)continue;
      const dir=point(Math.sin(angle),r(-.83,.74),Math.cos(angle));
      vines.hold(v,kinds.herb).card(`fern${j%3?0:1}`,v,dir,point(.32,1,.46),r(.3,.64),
        {cols:2,rows:4,light:.68,sheet:(x,y)=>.31*Math.abs(x)-1.1*y*y});
    }
    wood.twig(runner,runner.map((_,j)=>.023-.00037*j),5,0x564e34);
  }
  const {x,z,yaw}=end,y=field.ground(x,z)+1.42;
  space.exchange={x,y,z,yaw};
  const root=new T.Group();root.position.set(x,y,z);root.rotation.y=yaw;group.add(root);
  const boards=new Timber(),bolts=new Batch();
  // Three edge-joined planks, two cleats behind. z=0 is the face, not the
  // centre of the wood. Keep the whole central area flush for the handset.
  for(const s of [-1,1])boards.beam(point(-.33,.47*s,-.078),point(.33,.47*s,-.078),.05,.1,0x9c917d);
  for(let j=-1;j<=1;j++) {
    const u=.222*j,low=-.64-r(0,.024),high=.68+r(0,.018);
    boards.beam(point(u,low,-.027),point(u,high,-.027),.054,.219,[0xf6dec7,0xd2c5ad,0xe7d5b7][j+1],1,.004);
    for(const s of [-1,1]) {
      const a=u+.068*s,b=.585*s+.018;
      bolts.twig([point(a,b,-.01),point(a,b,.003),point(a,b,.006),point(a,b,.007)],[.014,.015,.01,.001],8,0x70432d);
      const l=a+r(-.035,.035);
      boards.twig([point(l,s<0?low:high,.001),point(l+.009,s*.574,.001),point(l+.003,s*.512,.001)],[.004,.002,.0002],4,0x3a271e);
    }
  }
  // Three narrow spans approximate the board in the shared collision grid.
  // Keep the object pivot in front of every span for approach and visibility.
  const at=(u,v,w)=>point(u,v,w).applyAxisAngle(point(0,1,0),yaw).add(root.position);
  for(const u of [-.22,0,.22]) {
    const a=at(u,0,-.05);
    space.block(a.x-.082,y-.64,a.z-.104,a.x+.082,y+.68,a.z+.104,{opaque:false});
  }
  cord(iron,[previous[0],at(.25,2.92,-.13),at(.16,2.2,-.18),at(.23,1.51,-.08),
    at(.27,1.04,-.06),at(.223,.844,.06),at(.193,.769,.047)],.014);
  for(const s of [-1,1])cord(iron,[at(.193,.77,.047),at(.194+s*.014,.741,.049),at(.17+s*.023,.702,.055)],.004,0xbe7442,5);
  cord(iron,[previous[1],at(-.22,2.87,-.29),at(-.16,2.28,-.19),at(-.28,1.77,-.076),
    at(-.47,1.12,.034),at(-.38,.84,.067),at(-.24,1.04,.049),at(-.334,1.24,.084),at(-.445,1.12,.091),at(-.323,.79,-.04),at(-.19,.54,-.061)],.011);
  boards.add(root,mat.sawn);bolts.add(root,rust);
  wood.add(group,mat.wood);iron.add(group,rust);glass.add(group,pinGlaze);
  mat.drape(group,vines);
}
