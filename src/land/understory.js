import {Batch,point,radial,random,tau} from './mesh.js';
import {cleared,corn} from './terrain.js';
import {briar} from './herbs.js';
import {sweep} from './limbs.js';
import {tiles} from './bark.js';

export function understory(group,field,mat) {
  const r=random(3836),blooms=new Batch(),plants=[];
  const settle=(name,x,z,size,lean=0,sink=.02)=>mat.flora.add(name,point(x,field.surface(x,z)-sink,z),r(0,tau),size,lean);
  // Foundation shrubs round the porch, with an old climbing rose in them.
  // Leave room for the second root's jitter and the wind-blown tips. The
  // east stoop runs from z=76.65 to 80.21: flank its steps, not its sill.
  for(const [x,z,h] of [[75.78,70.5,.93],[75.58,71.45,1.07],[76.04,72.59,.69],[76.2,73.3,.53],
    [75.73,80.94,.93],[75.36,82.09,1.31],[75.92,83.18,.76],[77.86,85.51,.92],[79.52,85.36,.78],
    [80.61,85.91,1.18],[81.46,85.48,.83],[89.86,85.54,.87],[90.67,85.28,.61],[95.68,85.79,1.14],[96.72,85.24,.72],
    [97.95,82.16,1.12],[98.36,81.55,.66],[97.86,74.82,1.04],[98.57,75.39,.86]]) {
    settle(h>.8?'shrub0':'shrub2',x,z,h*.86);settle('shrub2',x+r(-.3,.3),z+r(-.3,.3),h*.9);
    const y=field.surface(x,z);
    for(let j=0;j<3;j++) {
      const a=j*2.1+r(-.3,.3),tip=point(x+Math.cos(a)*h*r(.3,.6),y+h*r(.62,.95),z+Math.sin(a)*h*r(.3,.6));
      briar(blooms,tip,a+r(-.62,.62),.66+.51*h);
    }
    settle(`fern${plants.length++%2}`,x+r(-.5,.5),z+r(-.5,.5),r(.5,.8));
    field.shade(x,z,h*1.36,.66);
  }
  const free=(x,z)=>!cleared(x,z,3.4)&&!corn(x,z)&&field.trail(x,z)<.07&&field.height(x,z)>-.4;
  const near=(x,z,d)=>plants.some(p=>(p[0]-x)**2+(p[1]-z)**2<d*d);
  plants.length=0;
  // Plants keep company. A colony has one species, a crowded heart and a few
  // outliers; between colonies the litter lies open. Palmetto takes the damp
  // hollows, fern the shade beside them, wax myrtle the lighter edges.
  for(let i=0;i<620;i++) {
    const x=r(16,245),z=r(12,162),woods=field.woods(x,z);
    if(woods<r(.24,.8)||!free(x,z))continue;
    const damp=.5+.5*Math.sin(x*.071+2.1*Math.sin(z*.052))*Math.cos(z*.083-x*.021);
    const pick=damp+r(-.24,.24),sort=pick>.5?0:pick>.3?1:2;
    const count=Math.round([r(3,9),r(4,11),r(1,4)][sort]),spread=[1.5,1.1,1.3][sort]*Math.sqrt(count)*.62;
    for(let j=0;j<count;j++) {
      const a=r(0,tau),d=spread*r()**.62,X=x+d*Math.cos(a),Z=z+d*Math.sin(a),heart=1-d/(spread+.01);
      if(!free(X,Z)||near(X,Z,sort===1?.34:.62))continue;
      plants.push([X,Z]);
      if(sort===0)settle(`palmetto${Math.floor(r(0,2.99))}`,X,Z,r(.72,1.1)*(.86+.36*heart),r(-.12,.12));
      else if(sort===1)settle(`fern${Math.floor(r(0,1.99))}`,X,Z,r(.7,1.12)*(.8+.4*heart),r(-.14,.14));
      else settle(`shrub${Math.floor(r(0,2.99))}`,X,Z,r(.8,1.35),r(-.1,.1));
    }
    field.shade(x,z,spread*1.5,.5);
  }
  // Whippy saplings wait below every gap in the canopy; they give way.
  for(let i=0;i<360;i++) {
    const x=r(16,245),z=r(12,162);
    if(field.woods(x,z)<r(.2,.7)||!free(x,z)||near(x,z,.9))continue;
    settle(`sapling${i%2}`,x,z,r(.62,1.2),r(-.16,.16),.05);
  }
  // Storm-shed limbs lie where they fell, half sunk and furred with moss.
  // None is thicker than a stride can clear.
  const timber=[new Map(),new Map()];
  for(let i=0;i<210;i++) {
    const x=r(16,245),z=r(12,162);
    if(field.woods(x,z)<r(.3,.75)||!free(x,z))continue;
    const a=r(0,tau),len=r(1.3,4.6),girth=r(.035,.1),kind=r()<.35?0:1,bend=r(-.3,.3),path=[],radii=[];
    for(let j=0;j<=6;j++) {
      const t=j/6,X=x+Math.cos(a+bend*t)*len*(t-.5),Z=z+Math.sin(a+bend*t)*len*(t-.5);
      path.push(point(X,field.surface(X,Z)+girth*(.45-.5*t)+.05*Math.sin(t*5+i),Z));radii.push(girth*(1-.62*t)*(j===6?.5:1));
    }
    const id=Math.floor(x/48)+8*Math.floor(z/48),regions=timber[kind];
    if(!regions.has(id))regions.set(id,new Batch());
    const wood=regions.get(id),tile=[tiles.live,tiles.water][kind];
    sweep(wood,{path,radii,girth,len,seed:r(),order:1},{sides:7,ring:.34,tile,collar:.25,gnarl:.14,tint:0xaeb0ae});
    for(let k=0;k<3;k++) {
      const n=1+Math.floor(r(0,4.9)),q=path[n],b=a+(k%2?1:-1)*r(.5,1.2),l=r(.25,.8);
      sweep(wood,{path:[q,radial(q,b,l*.5,r(.02,.2)),radial(q,b+r(-.4,.4),l,r(-.03,.3))],radii:[girth*.4,girth*.28,.004],girth:girth*.4,len:l,seed:r(),order:2},{sides:4,ring:.3,tile,collar:.3,tint:0xaeb0ae});
    }
    if(girth>.07)for(let k=0;k<3;k++)settle(`fern${k%2}`,x+r(-.5,.5),z+r(-.5,.5),r(.4,.7),r(-.2,.2));
  }
  timber.forEach((regions,k)=>{for(const wood of regions.values())wood.add(group,[mat.oak,mat.bark][k],false);});
  blooms.add(group,mat.leaves,false);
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
