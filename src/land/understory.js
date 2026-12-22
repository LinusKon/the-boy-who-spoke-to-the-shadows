import {Batch,point,radial,random,tau} from './mesh.js';
import {cleared,corn} from './terrain.js';
import {briar} from './herbs.js';

// Supporting fern layer behind the individual near-field pinnae. Narrow
// the foot to a common crown and bend the fans out and over at the tips.
export function fernFan(b,x,y,z,w,h,a,light,lean) {
  const c=Math.cos(a),s=Math.sin(a),p=point(),n=point();
  for(let row=0;row<3;row++) {
    const t=row*.5,reach=h*t*(.24+.51*t)+lean*t;
    const start=b.pos.length/3;
    for(let side=-1;side<=1;side+=2) {
      const across=w*side*(.19+.38*t),rise=h*t*(1.68-.88*t+.19*s*side);
      p.set(x+c*reach-s*across,y+rise,z+s*reach+c*across);
      n.set(c*(.83-t)-s*side*.35,.42+.63*t,s*(.83-t)+c*side*.35).normalize();
      b.vertex(p,n,.125+.119*side,.003+.202*t,0xb4c698,light*(.38+.68*t));
      b.wind.push(.064*t*t);
    }
    if(row)b.quad(start-2,start-1,start+1,start);
  }
}

export function understory(group,field,mat) {
  const r=random(3836),regions=new Map(),blooms=new Batch();
  function shrub(x,z,h,garden=false) {
    const id=Math.floor(x/40)+10*Math.floor(z/40);
    if(!regions.has(id))regions.set(id,[new Batch(),new Batch()]);
    const [brush,green]=regions.get(id);
    const y=field.surface(x,z),p=point(x,y-.07,z);
    const tint=garden?0xb0ce9b:r()<.67?0xabb886:0xdbaa7d;
    const stems=garden?9:5;
    for(let j=0;j<stems;j++) {
      const a=tau*j/stems+r(-.32,.32),d=r(.18,.69)*h;
      const knee=radial(p,a+.24,d*.54,h*r(.13,.43));
      const tip=radial(p,a,d,h*r(.56,.97));
      brush.twig([p,knee,tip],[.025*h,.015*h,.002],4,0x8e775c);
      for(let n=0;n<3;n++) {
        const q=knee.clone().lerp(tip,n*.43);
        const reach=h*r(.43,.99),rise=h*r(.21,.47),angle=a+n*1.4;
        green.spray((n+j)%2,q.x,q.y,q.z,reach*(garden?.76:1),rise,angle,tint,r(.68,1.12),.04,h*r(-.23,.23));
      }
      if(garden&&j%3===1) {
        briar(blooms,tip,a+r(-.62,.62),.66+.51*h);
      }
    }
    for(let j=0;j<5;j++) {
      const q=radial(p,r(0,tau),h*r(.23,.61));
      fernFan(green,q.x,field.surface(q.x,q.z)-.045,q.z,h*r(.42,.87),h*r(.34,.64),r(0,tau),r(.73,1.18),h*.13);
    }
    field.shade(x,z,h*1.36,.66);
  }
  for(const [x,z,h] of [[76.86,70.5,.93],[76.66,71.45,1.07],[76.98,72.59,.69],[76.5,73.3,.53],
    [76.4,80.94,.93],[76.93,82.09,1.31],[76.4,83.18,.76],[78.07,84.55,.92],[79.52,84.66,.78],
    [80.61,84.59,1.18],[81.46,84.75,.83],[90.86,84.56,.87],[91.97,84.74,.61],[94.1,84.67,1.14],[95.42,84.6,.72],
    [96.55,81.42,1.12],[97.13,80.08,.66],[96.49,78.92,1.04],[96.94,77.91,.86]])shrub(x,z,h,true);
  // Islands, not uniformly spaced landmarks. Keep an open channel through the briars
  // wherever the trail texture shows deliberate wear. These flexible stems are passable.
  for(let i=0;i<1601;i++) {
    const x=r(18,245),z=r(14,161),density=field.woods(x,z);
    if(density<r(.33,.96)||field.trail(x,z)>.24||field.height(x,z)<-.38)continue;
    const n=r(1,4);
    for(let j=0;j<n;j++) {
      const a=x+r(-1.8,1.8),b=z+r(-1.8,1.8);
      if(cleared(a,b,4)||corn(a,b)||field.trail(a,b)>.07||field.height(a,b)<-.43)continue;
      shrub(a,b,r(.49,1.6)*(j===0?1.5:.84));
    }
  }
  const petals=mat.leaves.clone();
  petals.map=mat.maize.map;petals.alphaTest=0;
  petals.onBeforeCompile=mat.leaves.onBeforeCompile;
  blooms.add(group,petals,false);
  for(const [brush,green] of regions.values()) {
    brush.add(group,mat.bark,false);
    green.add(group,mat.leaves);
  }
}

// Litter on the deck and footpaths curling up at the edges, with one raised midrib.
export function litter(batch,p,a,len,tint) {
  const start=batch.pos.length/3,side=a+Math.PI*.5;
  const q=radial(p,a,len*.56),tip=radial(p,a,len,len*.18);
  const left=radial(q,side,len*.19,len*.13),right=radial(q,side,-len*.22,len*.084);
  const n=point(0,1,0);
  batch.vertex(p,n,.78,.01,tint);
  batch.vertex(left,n,.74,.07,tint,1.3);
  batch.vertex(tip,n,.78,.14,tint,1.1);
  batch.vertex(right,n,.81,.07,tint,.84);
  batch.vertex(q,n,.78,.08,tint,.81);
  for(let i=0;i<4;i++)batch.index.push(start+i,start+(i+1)%4,start+4);
}
