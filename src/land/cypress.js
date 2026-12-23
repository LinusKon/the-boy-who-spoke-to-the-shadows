import {point,radial,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {Skeleton,sweep} from './limbs.js';
import {raise} from './species.js';
import {tiles} from './bark.js';
import * as T from 'three';

const mix=T.MathUtils.lerp;

// Bald cypress. Set the waterline independently of bed depth: the flutes and knees
// broke the surface long before the channel silted in around them.
export function cypress(foot,radius,height,knees) {
  const seed=Math.round(foot.x*1781+foot.z*3877),r=random(seed),near=foot.z>65&&foot.z<99&&foot.x>34&&foot.x<68;
  const tint=r()<.46?0xa2a4a7:0x979ba1,lean=r(0,tau),tilt=r(.01,.06),b=r(0,tau);
  foot.y=Math.max(foot.y,waterY-.21);
  const p=point();
  const spine=[],girth=[],top=height*r(.88,.97);
  const rise=[-.93,.1,.9,2.1,3.6,height*.32,height*.5,height*.68,height*.84,top];
  for(const [i,y] of rise.entries()) {
    const t=Math.max(0,y/height),free=Math.max(0,y-2)/height;
    // Keep the thick foot inside its collision footprint; the wind bent the rest.
    spine.push(point(p.x+height*tilt*free*Math.cos(lean)+.05*Math.sin(y*.9)+.26*free*Math.sin(y*.5+b),p.y+y,
      p.z+height*tilt*free*Math.sin(lean)+.05*Math.cos(y*.7)+.26*free*Math.cos(y*.43+b)));
    girth.push(radius*(i===rise.length-1?.1:1.2-1.02*t**.86+.16*Math.exp(-Math.max(0,y)*.8)));
  }
  const feet=near?12:9,roots=[];
  for(let i=0;i<feet;i++)roots.push([(i+r(-.24,.24))*tau/feet,r(1.75,3.5)*radius,r(1.9,4.3),r(-.09,.09),r(.8,1.5)]);
  const at=y=>{let i=1;while(i<rise.length-1&&rise[i]<y)i++;const f=(y-rise[i-1])/(rise[i]-rise[i-1]);
    return {q:spine[i-1].clone().lerp(spine[i],f),g:mix(girth[i-1],girth[i],f)};};
  const bones=new Skeleton(r),walk=point(57-foot.x,0,85-foot.z);
  // Level, crooked arms in loose tiers under a flat, storm-cut crown.
  const count=near?17:14,low=height*r(.26,.4);
  for(let j=0;j<count;j++) {
    const f=(j+r(.1,.8))/count,y=mix(low,top*.985,f**.86),{q,g}=at(y),az=lean+j*2.4+r(-.5,.5);
    const crown=.45+.75*Math.sin(Math.PI*(.2+.66*f)),len=height*.2*crown*r(.72,1.3),tiltUp=mix(-.05,.42,f)+r(-.12,.2);
    const limb=bones.limb(q,point(Math.cos(az)*Math.cos(tiltUp),Math.sin(tiltUp),Math.sin(az)*Math.cos(tiltUp)),len,
      Math.min(g*.6,.016+.017*len),1,{crook:.62,sag:.12,rise:.3,tip:.2});
    // The lowest arms have died back and carry nothing but moss.
    const dead=j<(near?4:3)&&r()<.75;
    if(!dead)bones.ramify(limb,{gap:[.52,.46,.4],spread:[.4,.5],kind:'wet',size:r(.8,1),crook:.5,rise:.12,droop:.1,pitch:.16,from:.2});
    else for(let k=0;k<4;k++){
      const {p:s,d,girth:w}=bones.at(limb,r(.3,.98));
      bones.limb(s,bones.fork(d,k%2?1:-1,r(.5,1.3),r(-.4,.6)),r(.3,1.1),w*.5,2,{crook:1.1,tip:.12});
    }
    if(r()<(dead?.95:.72)) {
      // Leave the view from the landing to the porch open beneath the veils.
      const vista=q.distanceTo(walk)<16&&Math.abs(Math.sin(az-Math.atan2(-.29,1)))<.5;
      bones.drape(limb,r(.12,.3),r(.7,.98),r(.9,3.1),{gap:near?.12:.17,floor:waterY-foot.y+(vista?3.7:2.5),thick:1.05});
    }
  }
  for(let j=0;j<3;j++) {
    const az=j*2.2+b,limb=bones.limb(spine.at(-1).clone(),point(Math.cos(az)*1.4,1,Math.sin(az)*1.4),height*r(.05,.1),girth.at(-2)*.4,1,{crook:.7});
    bones.ramify(limb,{gap:[.5,.45,.4],spread:[.45,.5],kind:'wet',size:.86,crook:.5,rise:.1,droop:.08,pitch:.2});
  }
  // Knees stand in the shallows round the foot, polished by every flood.
  for(let j=0,n=Math.floor(r(6,14));j<n;j++) {
    const a=r(0,tau),d=r(1.19,3.51),h=r(.12,.72)*r(.6,1.1),s=h*r(.13,.21)+.02;
    if(d>2.45&&h<.41)continue;
    const root=radial(foot,a,d,-.5),tip=radial(root,a+r(-1,1),r(.02,.12),.5+h);
    sweep(knees,{path:[root,radial(root,a,.03,.3),root.clone().lerp(tip,.74),tip,radial(tip,a,.012,s*.5)],radii:[s*3.1,s*2.1,s*1.2,s*.74,.006],girth:s,seed:r(),len:.5+h,order:1},
      {tile:tiles.wet,tint:0x98938e,sides:near?10:7,ring:.11,collar:0,gnarl:.17});
  }
  return raise(bones,{p,stem:{spine,girth,roots,wet:true,rise:.46,gnarl:.045},bark:'wet',fibres:near?5:4,seed,tint,leaf:0xffffff,light:1.04});
}

export function driftwood(wood) {
  const r=random(4967);
  // Sun-bleached snag, washed up with a tide line of twigs by the jetty.
  for(const [x,z,a,len] of [[57.3,86.37,-.12,2.24],[61.68,89.87,.67,1.81],[61,84.85,.92,1.35],[44.82,86.63,1.8,2.5]]) {
    const p=point(x,waterY-.086,z),limb=[];
    for(let i=0;i<8;i++)limb.push(radial(p,a+r(-.066,.066),len*i/7,Math.sin(i*.49)*.18));
    wood.twig(limb,[.175,.16,.12,.094,.092,.068,.055,.014],9,0xc8bcab,.2,.94);
    for(let i=1;i<6;i++) {
      const q=limb[i],angle=a+r(-2.4,2.4),k=r(.15,.53);
      const tip=radial(q,angle,k,r(.06,.29));
      wood.twig([q,radial(q,angle+.46,k*.6,.085),tip,radial(tip,angle,.13,.14)],[.038,.025,.018,.003],5,0xcfc3b2,.16);
    }
  }
}
