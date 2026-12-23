import * as T from 'three';
import {point,random,tau} from './mesh.js';

// One skin from the toes of the buttresses to the crown. Each pair of
// adjacent roots bounds a sector which twists and flattens with height.
// Perimeter coordinates let the grain turn up the sides of the fins.
// Returns the mean bark radius by height, for whoever hides behind it.
export function bole(wood,p,spine,girth,roots,{tint=0xffffff,steps=4,tile,wet=false,rise=.5,gnarl=.055,seed=1}) {
  const n=roots.length*steps,r=random(seed);
  const phase=r(0,tau),across=r(),along=r(),last=spine.length-1;
  const curve=new T.CatmullRomCurve3(spine,false,'centripetal');
  const heights=spine.map(v=>v.y-p.y),top=heights[last],base=wet?.24:.04;
  // Close rings where the roots leave the stem, wide ones up the pole.
  const levels=[heights[0]];
  for(let y=heights[0];y<top;) {
    y+=T.MathUtils.clamp(rise*(.4+.4*Math.max(0,y-.2)),rise*.4,rise*2.8);
    levels.push(top-y<rise*.4?top:Math.min(y,top));
  }
  const repeats=Math.max(1,Math.round(tau*girth[Math.min(2,last)]*1.1/tile[0]));
  const start=wood.pos.length/3,centre=point(),q=point(),prev=point(),normal=point();
  const arc=new Float32Array(n+1),lifts=new Float32Array(roots.length),bearings=new Float32Array(roots.length+1),mean=[];
  let s=0;
  for(const [row,y] of levels.entries()) {
    while(s<last-1&&heights[s+1]<y)s++;
    const f=Math.min(1,(y-heights[s])/(heights[s+1]-heights[s]));
    curve.getPoint((s+f)/last,centre);centre.y=p.y+y;
    // Ease the taper through each measured girth instead of breaking there.
    const g1=girth[s],g2=girth[s+1],m1=.5*(g2-girth[Math.max(0,s-1)]),m2=.5*(girth[Math.min(last,s+2)]-g1),f2=f*f,f3=f2*f;
    const width=Math.max(.004,(2*f3-3*f2+1)*g1+(f3-2*f2+f)*m1+(3*f2-2*f3)*g2+(f3-f2)*m2);
    for(let i=0;i<roots.length;i++) {
      const [a,reach,shoulder,curl]=roots[i];
      const t=Math.min(1,Math.max(0,(y-base)/(shoulder-base)));
      lifts[i]=Math.max(0,reach-width)*(1-t)**(wet?2.06:3.05);
      bearings[i]=a+curl*Math.sin(t*3.72)+.079*Math.sin(phase+.84*y);
    }
    bearings[roots.length]=bearings[0]+tau;
    const first=wood.pos.length/3;
    let sum=0;
    for(let j=0;j<=n;j++) {
      const sector=Math.floor(j%n/steps),u=(j%steps)/steps;
      const profile=u<.5?sector:(sector+1)%roots.length;
      const a=bearings[sector]*(1-u)+bearings[sector+1]*u;
      const ridge=(.5+.5*Math.cos(tau*u))**roots[profile][4];
      // Old scars, burls and the memory of dead limbs: no stem is a cylinder.
      const burl=.7*Math.max(0,Math.sin(2.1*a+phase+1.3*y)*Math.sin(1.7*y+phase*3))**6;
      const twist=gnarl*(Math.sin(a*5+.22*y)+1.05*Math.cos(a*3-y*.29+phase)+.75*Math.cos(2*a+.55*y+phase*2)+.5*Math.sin(a*9+.66*y)+burl*1.6);
      const extension=lifts[profile]*ridge;
      const d=width*(1+twist)+extension;
      if(j<n)sum+=d;
      q.set(centre.x+d*Math.cos(a),centre.y,centre.z+d*Math.sin(a));
      if(j)arc[j]=arc[j-1]+q.distanceTo(prev);
      prev.copy(q);
      const enfold=(lifts[sector]*(1-u)+lifts[(sector+1)%roots.length]*u)/Math.max(.01,width);
      const shade=(1+twist*.8)/(1+.5*enfold*(1-ridge));
      // Follow the slope of the root, or the bark smears where it lies flat.
      wood.vertex(q,normal,0,along+(y-.62*extension)/tile[1]+.03*Math.sin(2*a+phase+.34*y),tint,shade);
      if(row&&j){const i=first+j;wood.quad(i-n-2,i-1,i,i-n-1);}
    }
    mean.push([y,sum/n]);
    for(let j=0;j<=n;j++)wood.uv[(first+j)*2]=across+repeats*(.7*arc[j]/arc[n]+.3*j/n);
  }
  // Average tangent directions rather than triangle areas. The two charts
  // either side of the wrap must share a normal, including at the root tips.
  const a=point(),b=point(),c=point(),d=point();
  const edge=(v,i)=>v.fromArray(wood.pos,i*3).sub(q).normalize();
  for(let row=0;row<levels.length;row++) {
    const first=start+(n+1)*row;
    for(let j=0;j<n;j++) {
      const i=first+j;
      q.fromArray(wood.pos,i*3);
      edge(a,row<levels.length-1?i+n+1:i).sub(edge(b,row?i-n-1:i));
      edge(c,i+1).sub(edge(d,j?i-1:first+n-1));
      normal.crossVectors(a,c).normalize().toArray(wood.normals,i*3);
      if(!j)normal.toArray(wood.normals,(i+n)*3);
    }
  }
  return y=>{
    const i=Math.max(1,mean.findIndex(m=>m[0]>=y)),[y0,a]=mean[i-1],[y1,b]=mean[i];
    return a+(b-a)*(y-y0)/(y1-y0);
  };
}
