import {smooth} from '../rules.js';
import {drift} from './form.js';
import {opening,widen,within} from './nook.js';
import {wire} from './sweep.js';
import {board,nail,plank,shards,sheet,stain} from './timber.js';

const walnut=0x764929, brass=0xbd9054, iron=0x4b382b;
const eye=1.337, low=.263, high=2.037;

// A split runs the whole height of the two meeting stiles. Both the painted
// linen press and the walnut wardrobe have the same bent latch and rail.
const middle=(low+high)/2,half=.024,lean=.014;
const edge=(s,y)=>s*half-lean*(y-eye);
const grip=s=>s*.088;
const pitch=.033,paint=[0xcfc4a6,0xc8bb9b,0xd3cab0,0xbfb18f];

function leaf(k,s,louvred) {
  const w=s>0?.137:.151;
  // A few fibres of the pale, rough core are left on the arris. A deeper
  // shoulder on one side catches the light even from well behind the doors.
  k.at(edge(s,middle)+s*w/2,middle,-.004,0,()=>board(k,louvred?paint[s>0?0:2]:stain(s>0?0x996844:0x865438),high-low,w,.022,
    {mat:louvred?'paint':'wood',seed:11*s+30,face:1,bow:-.003,twist:.02*s,wane:.0026,rough:.0014,rows:56,cols:14,
      shade:x=>.72+.88*smooth(w/2-.026,w/2,-s*x)}),0,lean);
  shards(k,stain(0xc79a68),s>0?16:11,60+s,r=>{
    const y=r(eye-.34,eye+.36),e=edge(s,y)+s*r(.0005,.003),z=r(-.014,.001);
    return {at:[e,y,z],to:[e-s*r(.001,.0065),y+r(-.03,.035),z+r(-.005,.004)],thick:r(.0004,.0011)};
  });
  if(s>0) tally(k,.063,0,-.019,louvred?.0056:.0088);

  if(louvred) louvres(k,s);
  else {
    const tones=[0x9a6a42,0x8a5c39,0xa3744b,0x7f5535];
    let x=s*(half+w);
    for(const [i,width] of (s>0?[.148,.149]:[.127,.157]).entries()) {
      k.at(x+s*width/2,middle,-.006,0,()=>board(k,stain(tones[(i+(s>0?1:3))%4]),high-low-.004*(i+1),width-.0035,.019,
        {seed:11*s+i*3+33,face:1,bow:.003,twist:.006,wane:.0016,rows:34}),0,.0015*i*s);
      x+=s*width;
    }
    for(const y of [.43,1.86]) plank(k,stain(0x8b6240),[s*.045,y,-.026],[s*.465,y+.006*s,-.026],.098,.021,{seed:y*9+s,face:1,wane:.003});
    plank(k,stain(0x7d5637),[s*.075,.515,-.0262],[s*.44,1.045,-.0262],.086,.019,{seed:4+s,face:1,wane:.003});
    // Nails were driven through and bent over; the points still catch a sleeve.
    for(const [i,q] of [.075,.13,.21,.27,.36,.43].entries()) for(const y of [.405,.452,1.838,1.884]) {
      nail(k,s*q,y,-.0375,-1,i+y*3);
      wire(k,'iron',0x5e4432,[[s*q,y,-.037],[s*q+.002,y-.006,-.0395],[s*q+.003*Math.sin(i*5),y-.017,-.0375]],t=>.0016*(1-t)+.0003,{sides:4});
    }
  }
}

// The overlaps keep the eye from seeing straight through the slats. The
// side fields still admit thin bands of daylight onto the shelves.
function louvres(k,s) {
  const a=.159,b=.474,rail=.036,mid=s*(a+b)/2;
  for(const x of [a+rail/2,b-rail/2]) k.at(s*x,middle,0,0,()=>board(k,paint[s>0?2:0],high-low,rail,.03,{mat:'paint',seed:41*s+x,wane:.0012,bow:.0015,rows:30}));
  for(const [y,h] of [[low+.05,.1],[high-.035,.07],[.93,.062]]) plank(k,paint[2],[s*(a+rail),y,0],[s*(b-rail),y,0],h,.026,{mat:'paint',seed:y*7+s,wane:.001});
  const l=b-a-2*rail+.012;
  for(let i=0,y=eye-pitch*29.5;y<high-.085;y+=pitch,i++) {
    if(Math.abs(y-.93)<.042) continue;
    // Turn around the long axis; the ends stay buried in the two rails.
    const drop=.001*drift(i*2.3,s);
    plank(k,paint[i%4],[mid-l/2,y+drop,0],[mid+l/2,y-drop,0],.044,.0062,
      {mat:'paint',seed:i*5+s*13,turn:.56+.06*drift(i*1.7+s,3),wane:.0012,bow:.0025,cup:.0004,rows:8});
  }
}

// Count of nights, cut with a nail. The last group stops short of five.
function tally(k,x,drop=0,z=-.0166,pace=.0088) {
  // A groove, not a line: one wall in the dark, the other one raw and pale,
  // and a burr that was pushed up along it.
  const cut=(x,y,X,Y,deep=1)=>{
    const l=Math.hypot(X-x,Y-y),c=(X-x)/l,q=(Y-y)/l,walls=[.95,.10,.03,.06,.5,1.75,1.05];
    sheet(k,'wood',stain(0x8a5c39),6,9,(u,v,i)=>{
      const w=.00125*deep*Math.min(1,9*v,1.15*(1-v)**.5)*(.5-u)*2,d=v*l,bend=.0007*Math.sin(v*5+x*900);
      return [x+c*d-q*(w+bend),y+q*d+c*(w+bend),z,walls[i],.62+u*.01,v*l/.6];
    });
  };
  for(let i=0;i<(pace>.007?9:5);i++) {
    const X=x+pace*i+(i>4?.013:0),y=eye+.004-.012*k.rand()+drop;
    if(i%5<4) cut(X+.003*k.rand(),y+.052+.012*k.rand(),X,y-.004*k.rand(),.8+.4*k.rand());
    else cut(X-pace*5,y+.05,X-.002,y+.008,1.1);
  }
}

// The leaves run on an iron rail and stack over fixed side panels. Their whole
// throw stays inside the case, even with another wardrobe right beside it.
export function doors(k,h,x,d,louvred) {
  h.slit=k.point(x,eye,d);
  h.scores=k.point(x+(louvred?.077:.105),eye+.03,d-.02);
  const gaps=[{x:x+edge(0,middle),y:middle,w:2*half,h:high-low,lean:-lean}];
  if(louvred) for(const s of [-1,1]) gaps.push({x:x+s*.317,y:eye,w:.243,h:1.46,slats:1/pitch});
  else for(const [s,o] of [[1,.161],[-1,.175]]) gaps.push({x:x+s*o,y:middle,w:.0028,h:high-low-.03});
  gaps.push({x,y:high+.012,w:.9,h:.012});
  // The bounce is measured in the cabinet's frame (not relative to the
  // slit). Keep the broad fill low; let the cut edges catch the room light.
  opening(k,h,d,gaps,{glow:louvred?1.7:4.8,cold:louvred?2:3.4,bounce:[x-.17,eye-.095,-.28],stays:.21,ambient:.031,reveal:.032});
  const frame=k.frame.elements,movers=[],pin=.04;
  for(const s of [-1,1]) {
    const a=x+s*.609;
    k.block(a,1.15,d-.066,.504,1.78,.049);
    k.box('oak',walnut,a,1.15,d-.055,.504,1.78,.022);
    for(const z of [-.032,.032]) k.box('iron',0x714f32,x+s*.442,.277,d+z,.881,.025,.008);
    const boxes=[];
    const cover=(u,v,b,t)=>{
      const box=k.block(x+(u+v)/2,(b+t)/2,d,Math.abs(v-u),t-b,.028);
      // The case supplies the walk blocker. These boxes only move the sight
      // and light tests. Throw is below Space's .65 m hash bucket padding.
      box.solid=false;
      boxes.push({box,y:(b+t)/2,x0:box.x0,x1:box.x1,z0:box.z0,z1:box.z1});
    };
    for(let i=0;i<7;i++) {
      const b=low+i*(high-low)/7,t=b+(high-low)/7;
      cover(edge(s,(b+t)/2),s*.474,b,t);
    }
    k.at(x,0,d,0,()=>{
      const group=k.cluster(`${h.id}.slide${s}`,19,()=>{
        if(!louvred) {
          const a=edge(s,middle),b=s*.474;
          // Outside: planed, dark and waxed, with strap hinges long since painted over.
          for(let i=0;i<3;i++) {
            const w=(b-a-s*.011)/3,c=a+s*.011+(i+.5)*w;
            k.at(c,middle,.0125,0,()=>k.eased('oak',[walnut,0x6d4326,0x7f5030][i],0,0,0,Math.abs(w)-.004,high-low,.015,.0035),0,i?0:lean);
          }
          for(const y of [.43,1.86]) {
            wire(k,'iron',iron,[[s*.47,y,.024],[s*.3,y,.0235],[s*.12,y,.023]],t=>.019*(1-.62*t),{sides:8,flat:.16,face:[0,0,1]});
            for(const q of [.44,.33,.2]) k.ball('iron',0x6b5340,s*q,y,.0275,.012,.012,.005);
          }
        }
        handle(k,grip(s),louvred?.018:.022);
      },true);
      const lining=within(k,h,louvred?7:2.4,()=>{leaf(k,s,louvred);if(s<0) staple(k,pin-.082);},{moving:true,part:s});
      movers.push({s,group,lining,boxes,start:group.position.clone(),rest:group.quaternion.clone()});
    });
  }
  let bolt;
  k.at(x+pin,eye-.076,d-.024,0,()=>{
    bolt=within(k,h,2.4,()=>{
      // A bent hook and its staple. It has worn a bright arc into the plank.
      wire(k,'iron',0x6d5240,[[0,0,0],[-.03,.0015,-.003],[-.062,0,-.002],[-.083,-.001,.002],[-.09,-.006,.007],[-.088,-.012,.012]],t=>.0032-.0009*t,{sides:7,step:.006});
      wire(k,'iron',0x584233,[[.004,.008,.012],[.004,.008,-.003],[.002,0,-.0065],[.004,-.008,-.003],[.004,-.008,.012]],.0021,{sides:6,step:.004});
    },{cast:false,moving:true,part:'latch'});
  });
  const pivot=bolt.position.clone(), rest=bolt.quaternion.clone(), score=h.scores.clone();
  h.grip=(side,out)=>{
    const s=side<0?1:-1,{group}=movers[s>0?1:0];
    return out.set(grip(s),eye-.12,.09).applyQuaternion(group.quaternion).add(group.position);
  };
  h.pull=u=>{
    const slam=smooth(.222,.28,u)-smooth(.28,.354,u);
    const wrench=smooth(.43,.61,u)-smooth(.61,.72,u);
    let left;
    for(const {s,group,lining,boxes,start,rest} of movers) {
      const breakAt=s<0?.61:.637, slide=smooth(breakAt,.824,u);
      const bounce=smooth(.824,.891,u)-smooth(.891,.977,u);
      const lateral=s*(.004*slam+.008*wrench+.378*slide-.016*bounce);
      const depth=.006*(smooth(.04,.15,u)-smooth(.15,.22,u))-.009*slam+.024*wrench+.044*(smooth(.61,.712,u)-smooth(.712,.928,u));
      const dx=lateral*frame[0]+depth*frame[8],dz=lateral*frame[2]+depth*frame[10];
      group.position.set(start.x+dx,start.y,start.z+dz);
      // Off its rail the leaf hangs by one runner: it yaws open and sags.
      group.quaternion.copy(rest);
      const roll=s*(.006*wrench+.019*slide);
      group.rotateY(-s*(.03*wrench+.085*slide-.03*bounce)).rotateZ(-roll);
      lining.position.copy(group.position);lining.quaternion.copy(group.quaternion);
      // A hanging leaf swings furthest at the top. Apply the same movement
      // to the ray stops, the light opening and the hardware, not just the mesh.
      for(const {box,y,x0,x1,z0,z1} of boxes) {
        const x=dx+roll*y*frame[0],z=dz+roll*y*frame[2];
        box.x0=x0+x;box.x1=x1+x;box.z0=z0+z;box.z1=z1+z;
      }
      const travel=lateral+roll*eye;
      if(s<0)left=travel;
      else {
        bolt.position.set(pivot.x+dx+roll*eye*frame[0],pivot.y,pivot.z+dz+roll*eye*frame[2]);
        h.scores.set(score.x+dx+roll*eye*frame[0],score.y,score.z+dz+roll*eye*frame[2]);
        widen(h.id,(travel-left)/2,(travel+left)/2);
      }
    }
    bolt.quaternion.copy(rest);
    bolt.rotateZ(1.53*smooth(.61,.73,u)+.37*(smooth(.706,.765,u)-smooth(.765,.853,u))-.12*(smooth(.853,.89,u)-smooth(.89,1,u)));
  };
  h.pull(0);
}
const staple=(k,x)=>wire(k,'iron',0x584233,[.007,.007,0,-.007,-.007].map((y,i)=>[x,eye-.076+y,[-.008,-.024,-.0285,-.024,-.008][i]]),.0021,{sides:6,step:.004});
// Forged pull. The claws hook it from above.
function handle(k,x,z) {
  for(const y of [1.139,1.27]) {k.ball('iron',brass,x,y,z+.002,.026,.026,.012);k.ball('iron',iron,x,y,z+.008,.011,.011,.007);}
  wire(k,'iron',brass,[[x,1.27,z],[x,1.268,z+.026],[x,1.248,z+.04],[x,1.2,z+.043],[x,1.16,z+.04],[x,1.141,z+.026],[x,1.139,z]],t=>.0052+.0016*Math.sin(Math.PI*t),{sides:8,step:.012});
}
