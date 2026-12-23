import {slot,stop} from '../interior/cover.js';
import {drift,gather} from '../interior/form.js';
import {opening,within} from '../interior/nook.js';

import {cutting,ground,log,shards,sheet,stain} from '../interior/timber.js';
import {random} from './mesh.js';
import {billets} from './stack.js';

const pi=Math.PI, heart=0x7d593d, rust=0x905633;
// The mouth of the tunnel, stacked by hand from inside: centre, radius, cut
// (0 round, 1 half, 2 quarter), turn, look of the sawn end.
const mouth=[
  [-.312,.074,.074,0,0,1],[-.158,.066,.068,2,.4,0],[-.012,.079,.079,0,1,3],[.142,.062,.064,0,2,1],[.29,.08,.079,1,.2,2],
  [-.247,.206,.069,0,.5,2],[-.094,.196,.059,1,-.25,0],[.066,.2,.067,0,1.1,2],[.196,.203,.07,0,.8,3],[.335,.216,.066,0,2,1],
  [-.147,.334,.064,0,1.4,3],[-.285,.345,.071,2,-.5,0],[.153,.336,.064,0,.1,0],[.291,.35,.072,1,.5,3],
  [-.253,.468,.066,0,2.1,1],[-.115,.468,.066,0,.9,0],[.022,.487,.071,1,3.3,3],[.153,.468,.063,0,1.7,2],[.287,.493,.068,0,.3,0]
];

// Seasoning rack. A row of billets across a sagging bearer leaves a child's
// tunnel below; both ends open onto grass.
export function cordwood(k,hide) {
  k.shade(0,0,4.18,2.44);
  k.block(0,.754,0,2.86,1.51,1.32,false);
  for(const s of [-1,1]) {
    for(const t of [-1,1]) k.eased('oak',heart,s*1.422,.71,t*.508,.095,1.694,.116,.006,0,0,-s*.022);
    k.block(s*.943,.71,0,1.05,1.45,1.29);
  }
  k.block(0,.593,0,2.86,.088,1.23);k.box('oak',0x534337,0,.6,0,2.86,.074,1.23);
  billets(k);
  k.block(0,1,0,2.86,.76,1.25);
  for(const s of [-1,1]) {
    k.box('tin',0xa68467,s*.777,1.539,0,1.58,.044,1.617,0,0,-s*.138);
    k.box('iron',rust,s*.052,1.666,0,.113,.009,1.636,0,0,-s*.149);
    for(const side of [-1,1]) {
      k.eased('oak',heart,s*.753,1.503,side*.76,1.501,.043,.073,.005,0,0,-s*.139);
      for(let j=0;j<7;j++) k.cyl('iron',rust,s*(.084+j*.235),1.66-j*.0325,side*.761,.009,.016,.77,8);
    }
    k.eased('oak',0xc29a6a,0,.076,s*.558,2.84,.12,.156,.012);
  }
  // Light falls in at the main gap and through the chinks between round logs.
  opening(k,hide,.5,[{x:.003,y:.341,w:.155,h:.118},{x:-.255,y:.405,w:.035,h:.03},{x:.262,y:.275,w:.034,h:.03},{x:-.175,y:.265,w:.03,h:.03},{x:.09,y:.403,w:.05,h:.03}],
    {glow:1.7,tint:0xd2e0f2,cold:1.5,stays:1.0,bounce:[0,.22,-.28],ambient:.07,room:[-.42,.42,-.02,.556,-.56,.52]});
  within(k,hide,14,()=>{
    for(const [i,[x,y,r,cut,turn,look]] of mouth.entries()) {
      // Butts point roughly at whoever pushed them in.
      const l=.29+.05*drift(i*3.1,2),z=.505+.03*drift(i*1.7,5);
      k.at(x*1.04,y+(y-.34)*.04,z,x*.22+.05*drift(i*2.2,1),()=>k.at(0,0,0,0,()=>log(k,{r,l,cut,seed:i+3,look,bark:i%3===1?stain(0x5c6a48):0xffffff,sides:36,rows:6}),0,turn),(y-.34)*-.16);
    }
    // Walls and roof of the tunnel: long billets that carry the stack.
    for(const s of [-1,1]) for(const [i,[y,r]] of [[.078,.076],[.226,.071],[.366,.068],[.5,.066]].entries())
      k.at(s*(.372+r-.012*(i%2)),y,-.13,.03*s*drift(i,3),()=>k.at(0,0,0,0,()=>log(k,{r,l:.98,seed:i*3+s+30,look:i%4,bark:i===2?stain(0x56643f):0xffffff,sides:24,rows:9}),0,i));
    for(let i=0;i<9;i++) k.at(-.384+i*.096,.606+.02*(i%2)+.006*drift(i*3,1),-.03,.02*drift(i*5,2),()=>k.at(0,0,0,0,()=>log(k,{r:.066+.004*drift(i,7),l:1.16,cut:i===3?1:0,seed:i+50,look:i%4,sides:22,rows:9}),0,i===3?pi:i*1.3));
  });
  within(k,hide,2.6,()=>{
    const r=random(5151),floor=(x,z)=>Math.max(.006,ground(k,x,z)+.012)+.012*drift(x*6,z*5)+.05*smoothEdge(Math.abs(x));
    sheet(k,'earth',0x6b5a44,18,24,(u,v)=>{const x=-.44+.88*u,z=-.62+1.05*v;return [x,floor(x,z),z,.8,x,z];});
    // Bark, chips and last year's leaves.
    for(let i=0;i<64;i++) {
      const x=r(-.36,.36),z=r(-.3,.42),a=r(0,pi),l=r(.018,.075),w=r(.006,.02),y=floor(x,z);
      if(i%3) k.at(x,y+.004,z,a,()=>sheet(k,i%2?'crust':'wood',i%2?0xffffff:stain(0xc79f72),3,3,(u,v)=>[(u-.5)*w,.006*Math.sin(pi*u)+.004*r(0,1),(v-.5)*l,.8,u*w+i,v*l+i]));
      else cutting(k,`oak${i%4}`,[0xa58450,0x8a6c42,0xb8975a][i%3],x,y+.004,z,.07,.08,{yaw:a,pitch:-1.42,curl:.2});
    }
    shards(k,stain(0xd6ae7c),34,17,r=>{const s=r()<.5?-1:1,x=s*r(.03,.26),y=r()<.5?r(.262,.285):r(.402,.42);return {at:[x,y,r(.355,.37)],to:[x+r(-.02,.02),y+r(-.03,.03),r(.325,.35)],thick:r(.0005,.0014)};});
    // Webs across two chinks, slack with dust.
    for(const [x,y,z,s] of [[-.21,.402,.357,.055],[.115,.408,.352,.06],[.255,.28,.36,.04]]) {
      const rays=7,tip=i=>{const a=2*pi*(i+.3*drift(i*3,x*50))/rays;return [x+s*(1+.25*drift(i,y*90))*Math.cos(a),y+s*.62*Math.sin(a),z+.01*Math.sin(i*2)];};
      for(let i=0;i<rays;i++) {
        k.line('linen',0xc9c6bd,[[x,y,z-.004],tip(i)],.00022);
        for(let q=1;q<5;q++) {const f=q/5.2,a=tip(i),b=tip((i+1)%rays),p=n=>[x+(n[0]-x)*f,y+(n[1]-y)*f,z+(n[2]-z)*f-.004*(1-f)];const u=p(a),v=p(b);k.line('linen',0xb7b4ab,[u,[(u[0]+v[0])/2,(u[1]+v[1])/2-.003,(u[2]+v[2])/2],v],.00016);}
      }
    }
    // The back way out is a piece of old hatch cover.
    k.drape(0x6a5f48,40,16,(u,v)=>{const q=gather(u*2.7+.3*v,9);return [.43-.86*u,.562-v*.548,-.5+.022*q*(.3+v)-.05*v*v,1-.4*Math.max(0,-q)];},'tarp',.86,.55);
  },{cast:false});
  stop(k,0,.28,-.5,.8,.56,.024);
  for(const s of [-1,1]) stop(k,s*.4,.3,0,.05,.55,1.16);
  slot(k,hide,.003,.341,.49,.15,.1,-.42,.42,0,.549,.069);
}
const smoothEdge=x=>Math.max(0,(x-.24)/.2)**2;

