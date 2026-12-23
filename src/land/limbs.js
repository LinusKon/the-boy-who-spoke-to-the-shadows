import * as T from 'three';
import {point,tau} from './mesh.js';

const up=point(0,1,0),mix=T.MathUtils.lerp;
const side=point(),lift=point(),n=point(),v=point(),w=point(),q=point();

// The bones of one tree. Limbs know their own course; boughs and moss hang
// from them by reference, so the leaves always end where the wood ends.
export class Skeleton {
  limbs=[]; boughs=[]; veils=[]; ferns=[];
  // Space that somebody else needs: nothing grows where this says no.
  open=()=>true;
  constructor(r){this.r=r;}
  // Bend by the difference of two slow waves: a limb wanders, it never kinks.
  // `sag` pulls the loaded middle down, `rise` turns the end to the light.
  limb(at,dir,len,girth,order,{crook=.4,sag=0,rise=0,tip=.14,step=[.7,.5,.36,.24][order],path=null}={}) {
    const r=this.r,count=Math.max(4,Math.ceil(len/step)),a=r(0,tau),b=r(0,tau),f=r(3.4,6.2);
    const wave=t=>crook*(Math.sin(a+f*t)+.42*Math.sin(b+2.7*f*t)),heave=t=>crook*.62*(Math.sin(b+f*.8*t)+.5*Math.sin(a+3.1*f*t));
    const d=dir.clone().normalize(),spine=[at.clone()];
    if(path)spine.push(...path);
    else for(let i=1;i<=count;i++) {
      const t=i/count,h=1/count;
      side.crossVectors(d,up);
      if(side.lengthSq()<.004)side.set(Math.cos(a),0,Math.sin(a));
      side.normalize();lift.crossVectors(side,d);
      d.addScaledVector(side,wave(t)-wave(t-h)).addScaledVector(lift,heave(t)-heave(t-h));
      d.y+=(rise*2*t-sag*2*(1-t))*h;
      d.normalize();
      spine.push(spine[i-1].clone().addScaledVector(d,len*h));
    }
    const last=spine.length-1;
    const limb={path:spine,radii:spine.map((_,i)=>girth*mix((1-i/last)**.82,1,tip)),order,len,girth,seed:r()};
    this.limbs.push(limb);return limb;
  }
  at(limb,t) {
    const last=limb.path.length-1,i=Math.min(last-1,Math.floor(t*last)),f=t*last-i;
    return {p:limb.path[i].clone().lerp(limb.path[i+1],f),d:limb.path[i+1].clone().sub(limb.path[i]).normalize(),
      girth:mix(limb.radii[i],limb.radii[i+1],f)};
  }
  // Leave the parent sideways; `roll` lifts the fork out of the flat.
  fork(d,sign,angle,roll=0) {
    side.crossVectors(d,up);
    if(side.lengthSq()<.004)side.set(1,0,0);
    side.normalize();lift.crossVectors(side,d);
    return d.clone().multiplyScalar(Math.cos(angle)).addScaledVector(side,sign*Math.cos(roll)*Math.sin(angle))
      .addScaledVector(lift,Math.sin(roll)*Math.sin(angle)).normalize();
  }
  bough(at,dir,face,size,kind) {
    const along=dir.clone().normalize();
    if(!this.open(at)||!this.open(at.clone().addScaledVector(along,size)))return;
    this.boughs.push({at,dir:along,face:face.clone().normalize(),size,kind,rank:0});
  }
  // Branch on until the shoots are as long as a photographed bough.
  ramify(limb,habit) {
    const {r}=this,{order,len}=limb,{gap,spread,kind,size,from=.24,droop=0,pitch=.35}=habit;
    const count=Math.max(1,Math.round(len*(1-from)/gap[order-1]));
    let sign=r()<.5?-1:1;
    for(let j=0;j<count;j++) {
      const t=mix(from,.95,(j+r(.12,.88))/count),{p,d,girth}=this.at(limb,t);
      sign=-sign;
      const reach=len*spread[order-1]*(1.16-.74*t)*r(.68,1.28);
      const dir=this.fork(d,sign,r(.62,1.12),r(-.32,.62)*pitch*2);
      dir.y-=droop*.5;
      if(order>2||reach<.62){this.tuft(p,dir,habit,size*r(.78,1.02));continue;}
      const child=this.limb(p,dir,reach,Math.min(girth*.68,.012+.02*reach),order+1,
        {crook:habit.crook*1.15,sag:droop,rise:habit.rise*.8,tip:.22});
      if(!child.path.every(this.open)){this.limbs.pop();continue;}
      this.ramify(child,{...habit,from:.22});
    }
    const {p,d}=this.at(limb,.985);
    this.tuft(p,d,habit,size*r(.9,1.08));
  }
  // Oaks throw their shoots to every side of the twig; only cypress lays
  // its sprays flat. Two tufts never share an axis, so none form a cross.
  tuft(p,d,{kind,droop=0},size) {
    const r=this.r,wild=kind==='wet'?.45:1.25,dir=d.clone();
    dir.y=dir.y*.72-droop+r(-.16,kind==='wet'?.2:.42);
    this.bough(p,dir,point(r(-wild,wild),kind==='wet'?1:r(.1,1),r(-wild,wild)),size,kind);
  }
  // Curtains, not single threads: a stretch of the limb carries a row of
  // hanks, longest near its middle, thinning towards both ends.
  drape(limb,from,to,length,{gap=.13,floor=-1e9,thick=1}={}) {
    const r=this.r,run=limb.len*(to-from),count=Math.max(2,Math.round(run/gap));
    for(let i=0;i<count;i++) {
      const f=(i+r(.1,.9))/count,{p,d,girth}=this.at(limb,mix(from,to,f));
      side.crossVectors(d,up).normalize();
      p.addScaledVector(side,r(-.75,.75)*girth);p.y-=girth*.45;
      // Many short beards, few that reach right down.
      const crest=length*(.3+.7*Math.sin(Math.PI*(.1+.8*f)))*(.22+1.12*r()**1.7);
      // One old hank with shorter, thinner growth caught on the same bark.
      for(let k=0,n=r()<.45?2:1;k<n;k++) {
        const fall=Math.min(crest*(k?r(.3,.7):1),p.y-floor);
        if(fall>.24)this.veils.push({at:k?p.clone().addScaledVector(d,r(-.09,.09)).addScaledVector(side,r(-.05,.05)):p,length:fall,turn:r(0,tau),width:thick*r(.5,1.35)*(k?.75:1)*(fall>1.4?.78:1.1)});
      }
    }
  }
  // How far each bough lies inside the crown, and which way out is.
  settle() {
    const {boughs,r}=this,box=new T.Box3();
    if(!boughs.length)return this;
    const centres=boughs.map(b=>{const c=b.at.clone().addScaledVector(b.dir,.6*b.size);box.expandByPoint(c);return c;});
    const mid=box.getCenter(point()),half=box.getSize(point()).multiplyScalar(.5).addScalar(.4);
    mid.y-=half.y*.22;
    // Order by a low-discrepancy sequence: any share of the boughs that is
    // left at a distance still covers the whole crown evenly.
    boughs.forEach((b,i)=>{
      const c=centres[i];
      let above=0;
      for(const o of centres) {
        const dx=o.x-c.x,dy=o.y-c.y,dz=o.z-c.z,d2=dx*dx+dy*dy+dz*dz;
        if(d2<4.4&&d2>.01)above+=(.55+dy/Math.sqrt(d2))*(1-d2/4.4)*(dy>-.6?1:0);
      }
      b.shell=point((c.x-mid.x)/half.x,(c.y-mid.y)/half.y,(c.z-mid.z)/half.z);
      const depth=Math.min(1,b.shell.length());
      b.light=mix(.42,1.06,T.MathUtils.smoothstep(depth+.3*b.shell.y,.18,1.05))*mix(1,.62,Math.min(1,above/7.5));
      b.shell.multiplyScalar(1.05);b.shell.y+=.42;
      b.rank=(i*.61803+.3)%1;b.tone=r();
    });
    this.veils.forEach((h,i)=>{h.rank=(i*.61803+.11)%1;});
    return this;
  }
}

// Sweep a crooked, never quite round tube along a limb. Texture coordinates
// stay in true metres right round the wood; they fold along the top, under
// the moss, and along the belly, instead of stretching to close a seam.
export function sweep(batch,limb,{sides=8,ring=.34,tint=0xffffff,tile,collar=.5,gnarl=.1,least=0}={}) {
  const {path,radii,girth,seed,len}=limb;
  // An even count puts an edge along the belly, where the chart folds back.
  sides+=sides%2;
  const curve=new T.CatmullRomCurve3(path,false,'centripetal'),last=path.length-1;
  const count=Math.max(2,Math.min(last*3,Math.ceil(len/Math.max(ring,girth*.9))));
  // Young bark splits along the shoot in fine, long fissures; broad plates
  // only fit on old limbs. `least` keeps far twigs from dropping out of view.
  const age=Math.min(2.6,Math.max(1,.13/girth)),grain=tile[1]*Math.sqrt(age);
  const phase=seed*tau,across=seed*3.7%1,first=batch.pos.length/3;
  const points=curve.getPoints(count),row=sides+1;
  let arc=0;
  for(let j=0;j<=count;j++) {
    const a=points[j],f=j/count*last,i=Math.min(last-1,Math.floor(f));
    v.subVectors(points[Math.min(count,j+1)],points[Math.max(0,j-1)]).normalize();
    if(!j) {
      n.copy(up).addScaledVector(v,-v.y);
      if(n.lengthSq()<.02)n.set(1,0,0).addScaledVector(v,-v.x);
      n.normalize();
    } else {n.addScaledVector(v,-n.dot(v)).normalize();arc+=a.distanceTo(points[j-1]);}
    w.crossVectors(v,n);
    const base=Math.max(least,mix(radii[i],radii[i+1],f-i));
    // A collar where the fork left the parent: wood laid down in the crotch.
    const flare=1+collar*Math.exp(-arc/(1.5*girth));
    const grade=j?(base-mix(radii[Math.max(0,i-1)],radii[i],Math.max(0,f-i)))/Math.max(.05,len/last):0;
    const swell=1+gnarl*.8*Math.sin(arc*2.3/(girth*5+.3)+phase)*Math.min(1,girth*7);
    const girdle=tau*base*flare;
    for(let k=0;k<=sides;k++) {
      const t=k/sides,angle=t*tau;
      const lump=gnarl*(.55*Math.sin(2*angle+phase+arc*.7)+.5*Math.sin(3*angle-phase*2-arc*1.1)+.3*Math.sin(5*angle+arc*1.9));
      const slope=gnarl*(1.1*Math.cos(2*angle+phase+arc*.7)+1.5*Math.cos(3*angle-phase*2-arc*1.1)+1.5*Math.cos(5*angle+arc*1.9));
      const c=Math.cos(angle),s=Math.sin(angle),radius=base*flare*swell*(1+lump);
      q.copy(a).addScaledVector(n,c*radius).addScaledVector(w,s*radius);
      if(!j)q.addScaledVector(v,-girth*.5);
      const out=point().copy(n).multiplyScalar(c+slope*s).addScaledVector(w,s-slope*c).addScaledVector(v,-grade).normalize();
      const shadow=(.74+.26*Math.min(1,arc/(girth*3+.02)))*(1+lump*.9);
      batch.vertex(q,out,across+Math.abs(t-.5)*girdle*age/tile[0],arc/grain,tint,shadow);
      if(j&&k){const m=first+j*row+k;batch.quad(m-row-1,m-row,m,m-1);}
    }
  }
  // Close a broken end over ragged, darker heartwood.
  if(radii[last]>.012) {
    const m=batch.pos.length/3,end=points[count];
    q.copy(end).addScaledVector(v,radii[last]*.8);
    batch.vertex(q,v,across,arc/grain,tint,.5);
    for(let k=0;k<sides;k++)batch.index.push(m-row+k,m-row+k+1,m);
  }
}
