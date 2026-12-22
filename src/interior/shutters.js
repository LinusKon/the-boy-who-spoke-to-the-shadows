import {smooth} from '../rules.js';

const walnut=0x764929, honey=0xb68653, brass=0xbd9054, iron=0x714f32;
const eye=1.337, radius=.055, sill=eye-.056, lintel=eye+.056;

// Incisions on the unfinished face: a broken dark groove with a fine lip of
// exposed sapwood on one edge. The last group of marks stops short of five.
function scores(k,s) {
  function cut(x,y,X,Y) {
    const z=-.023;
    k.beam('oak',0x381b10,x,y,z,X,Y,z,.0017);
    k.beam('oak',0xd9a874,x+.0013,y+.001,z,X+.0014,Y-.002,z,.00076);
  }
  for(let i=0;i<(s>0?7:3);i++) {
    const x=s*(.146+.012*i+(i>3?.016:0));
    const y=1.343-.024*k.rand()-.005*i;
    cut(x,y,x-.002,y+.033);
    cut(x-.002,y+.033,x+.006*k.rand(),y+.054+.017*k.rand());
  }
  if(s>0)cut(.136,1.369,.194,1.331);
}

function shutter(k,s) {
  const x=s*.263;
  // The stiles are notched opposite each other. Ease the inside corners
  // back to the panel, so the second eye can see past the oblique edge.
  k.box('oak',walnut,s*.281,1.15,0,.386,1.774,.046);
  for(const [a,b] of [[.263,sill],[lintel,2.037]]) {
    k.eased('oak',0x8c5d39,s*.029,(a+b)/2,0,.058,b-a,.049,.004);
    k.box('oak',honey,s*.007,(a+b)/2,-.024,.007,b-a-.007,.004);
  }
  k.eased('oak',0x875734,s*.093,1.15,0,.076,1.774,.053,.023);
  for(const a of [.088,.442]) k.box('oak',honey,s*a,1.151,.022,.06,1.771,.027);
  for(const y of [.305,1.002,1.995])k.box('oak',walnut,x,y,.025,.341,.082,.035);
  for(const [y,h] of [[.654,.552],[1.499,.852]]) {
    k.eased('oak',0x855739,x,y,.026,.234,h,.023,.008);
    for(const t of [-1,1]) {
      k.box('oak',honey,x+t*.126,y,.031,.011,h+.032,.012);
      k.box('oak',honey,x,y+t*(h/2+.008),.031,.264,.013,.012);
    }
  }
  // Scraped varnish and old prying marks on the lip of the slot.
  for(let i=0;i<9;i++) {
    const y=sill+.005+.12*k.rand(), x=s*(radius+.006);
    k.beam('oak',i%3?honey:0x482514,x,y,-.026,x+s*(.006+.019*k.rand()),y-.012*k.rand(),-.0267,.0004+.00068*k.rand());
  }
  scores(k,s);
  k.eased('iron',iron,s*.088,1.202,.041,.057,.193,.015,.006);
  for(const y of [1.139,1.27])k.ball('iron',brass,s*.088,y,.051,.022,.022,.019);
  k.line('iron',brass,[[s*.088,1.139,.055],[s*.088,1.16,.089],[s*.088,1.248,.089],[s*.088,1.27,.055]],.011);
  k.ball('iron',0x241812,s*.088,1.171,.05,.013,.021,.006);
  // Keeper, pivot and countersunk screws visible from the inside.
  k.eased('iron',iron,s*.039,1.243,-.028,.034,.075,.009,.004);
  for(const y of [1.214,1.273]) {
    k.ball('iron',brass,s*.039,y,-.033,.01,.01,.005);
    k.box('iron',0x2b1a10,s*.039,y,-.0355,.008,.0011,.001,0,0,y*16);
  }
  if(s<0)k.eased('iron',0xa77b47,-.043,1.249,-.042,.017,.009,.023,.003);
  for(let i=0;i<4;i++) {
    const a=s*(.018+.007*i);
    k.beam('oak',i%2?0xc39961:0x472c18,a,lintel+.012,-.024,a-s*.008,lintel-.003*k.rand(),-.023,.0008);
  }
}

// Sliding leaves stack over recessed side panels. Their entire throw stays
// inside the case width, even with another wardrobe immediately beside it.
export function slidingDoors(k,h,x,d) {
  h.slit=k.point(x,eye,d);
  h.scores=k.point(x+.18,eye+.01,d-.023);
  const frame=k.frame.elements, movers=[];
  for(const s of [-1,1]) {
    // Overlap the outer lip even along a grazing ray from the far eye.
    const a=x+s*.609;
    k.box('oak',walnut,a,1.15,d-.066,.504,1.78,.049);
    k.block(a,1.15,d-.066,.504,1.78,.049);
    for(const y of [.303,1.003,1.995])k.box('oak',honey,a,y,d-.039,.505,.078,.019);
    for(const z of [-.032,.032])k.box('iron',iron,x+s*.442,.277,d+z,.881,.025,.008);
    const boxes=[];
    function panel(u,v,b,t) {
      const box=k.block(x+s*(u+v)/2,(b+t)/2,d,v-u,t-b,u===radius?.016:.046);
      // The case supplies the walk blocker. These boxes only move the sight
      // and light tests. Throw is below Space's .65 m hash bucket padding.
      box.solid=false;
      boxes.push({box,x0:box.x0,x1:box.x1,z0:box.z0,z1:box.z1});
    }
    panel(radius,.474,.263,2.037);
    panel(0,radius,.263,sill);
    panel(0,radius,lintel,2.037);
    k.at(x,0,d,0,()=>{
      const group=k.cluster(`${h.id}.slide${s}`,19,()=>shutter(k,s),true);
      movers.push({s,group,boxes,start:group.position.clone()});
    });
  }
  // The interior latch pivots down after the keeper tears free.
  let bolt;
  k.at(x+.039,1.261,d-.039,0,()=>{
    bolt=k.cluster(`${h.id}.latch`,19,()=>{
      k.eased('iron',brass,-.042,0,0,.111,.016,.008,.003);
      k.ball('iron',iron,0,0,-.005,.019,.019,.012);
    },true);
  });
  const pivot=bolt.position.clone(), rest=bolt.quaternion.clone();
  h.grip=(side,out)=>{
    const {group}=movers[side<0?1:0];
    return out.set(-side*.088,eye-.12,.09).applyQuaternion(group.quaternion).add(group.position);
  };
  const score=h.scores.clone();
  h.pull=u=>{
    const slam=smooth(.222,.28,u)-smooth(.28,.354,u);
    const wrench=smooth(.43,.61,u)-smooth(.61,.72,u);
    for(const {s,group,boxes,start} of movers) {
      const breakAt=s<0?.61:.637, slide=smooth(breakAt,.824,u);
      const bounce=smooth(.824,.891,u)-smooth(.891,.977,u);
      const lateral=s*(.004*slam+.008*wrench+.378*slide-.016*bounce);
      const depth=.006*(smooth(.04,.15,u)-smooth(.15,.22,u))-.009*slam+.024*wrench+.044*(smooth(.61,.712,u)-smooth(.712,.928,u));
      const dx=lateral*frame[0]+depth*frame[8],dz=lateral*frame[2]+depth*frame[10];
      group.position.set(start.x+dx,start.y,start.z+dz);
      for(const {box,x0,x1,z0,z1} of boxes) {
        box.x0=x0+dx;box.x1=x1+dx;box.z0=z0+dz;box.z1=z1+dz;
      }
      if(s>0) {
        bolt.position.set(pivot.x+dx,pivot.y,pivot.z+dz);
        h.scores.set(score.x+dx,score.y,score.z+dz);
      }
    }
    bolt.quaternion.copy(rest);
    bolt.rotateZ(1.53*smooth(.61,.73,u)+.37*(smooth(.706,.765,u)-smooth(.765,.853,u))-.12*(smooth(.853,.89,u)-smooth(.89,1,u)));
  };
  h.pull(0);
}
