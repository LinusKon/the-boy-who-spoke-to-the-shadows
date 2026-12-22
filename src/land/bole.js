import {point,random,tau} from './mesh.js';

// One skin from the toes of the buttresses to the crown. Each pair of
// adjacent roots bounds a sector which twists and flattens with height.
// Perimeter coordinates let the grain turn up the sides of the fins.
export function bole(wood,green,p,spine,girth,roots,tint,steps,wet=false) {
  const n=roots.length*steps, r=random(Math.round(p.x*167+p.z*417+girth[1]*29123));
  const phase=r(0,tau), across=r(), along=r();
  const oak=girth[1]>1, pitch=oak?.91:1.17;
  // The oak's foot is three times as wide as its stem: share the difference.
  const repeats=Math.max(1,Math.round(tau*girth[2]*(oak?1.34:1)/pitch));
  const heights=spine.map(v=>v.y-p.y);
  const extra=wet?[.32,.76,1.39,2.22]:oak?[.36,.64,1.12,1.51,1.94,3.06,4.38]:[.44,.79];
  const levels=heights.concat(extra.filter(y=>heights.every(h=>Math.abs(y-h)>.09))).sort((a,b)=>a-b);
  const start=wood.pos.length/3,base=wet?.24:.05;
  const centre=point(),q=point(),prev=point(),normal=point();
  const arc=new Float32Array(n+1),lifts=new Float32Array(roots.length),bearings=new Float32Array(roots.length+1);
  let s=0;
  for(const [row,y] of levels.entries()) {
    while(heights[s+1]<y)s++;
    const f=(y-heights[s])/(heights[s+1]-heights[s]);
    centre.lerpVectors(spine[s],spine[s+1],f);
    const width=girth[s]+f*(girth[s+1]-girth[s]);
    for(let i=0;i<roots.length;i++) {
      const [a,reach,shoulder,curl]=roots[i];
      const t=Math.min(1,Math.max(0,(y-base)/(shoulder-base)));
      lifts[i]=Math.max(0,reach-width)*(1-t)**(wet?2.06:3.05);
      bearings[i]=a+curl*Math.sin(t*3.72)+.079*Math.sin(phase+.84*y);
    }
    bearings[roots.length]=bearings[0]+tau;
    const first=wood.pos.length/3;
    for(let j=0;j<=n;j++) {
      const sector=Math.floor(j%n/steps), u=(j%steps)/steps;
      const profile=u<.5?sector:(sector+1)%roots.length;
      const a=bearings[sector]*(1-u)+bearings[sector+1]*u;
      const ridge=(.5+.5*Math.cos(tau*u))**roots[profile][4];
      const twist=.051*Math.sin(a*5+.22*y)+.056*Math.cos(a*3-y*.29+phase)+.027*Math.sin(a*9+.66*y);
      const extension=lifts[profile]*ridge;
      const d=width*(1+twist)+extension;
      q.set(centre.x+d*Math.cos(a),centre.y,centre.z+d*Math.sin(a));
      if(j)arc[j]=arc[j-1]+q.distanceTo(prev);
      prev.copy(q);
      const enfold=(lifts[sector]*(1-u)+lifts[(sector+1)%roots.length]*u)/Math.max(.01,width);
      const shade=(1+twist*.8)/(1+.46*enfold*(1-ridge));
      // Follow the slope of the root, or the scan smears where it lies flat.
      const v=along+(y-(oak?.52:.3)*extension)/pitch+.043*Math.sin(2*a+phase+.34*y);
      wood.vertex(q,normal,0,v,tint,shade);
      if(row&&j) {
        const i=first+j;
        wood.quad(i-n-2,i-1,i,i-n-1);
      }
    }
    const follow=oak?.7:.46;
    for(let j=0;j<=n;j++)wood.uv[(first+j)*2]=across+repeats*(follow*arc[j]/arc[n]+(1-follow)*j/n);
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
  // Resurrection fern grows out of pockets above the old flood line.
  // Seat neighbouring rhizomes on actual vertices, not the nominal radius.
  const colonies=oak?16:wet&&steps>=6?Math.floor(r(.2,3.9)):0;
  for(let i=0;i<colonies;i++) {
    const j=Math.floor(r(0,n)),row=levels.findIndex(y=>y>=base+.54+(i%4)*.39);
    for(let k=0,len=r(1.2,3);k<len;k++) {
      const site=start+(n+1)*row+(j+k)%n;
      normal.fromArray(wood.normals,site*3);
      q.fromArray(wood.pos,site*3).addScaledVector(normal,-.012);
      const angle=Math.atan2(normal.z,normal.x);
      for(let f=-1;f<=1;f++)frond(green,q,angle+.67*f+r(-.25,.25),r(.11,.32),r(.4,1.53),r);
    }
  }
}

// Folded pairs of pinnae attached along an arched midrib. Sample the rib
// of the palmetto scan in the existing foliage atlas, not a second cutout.
function frond(green,root,a,len,age,r) {
  const out=point(Math.cos(a),0,Math.sin(a)),side=point(-out.z,0,out.x);
  const p=point(),n=point(),q=point(),normal=point();
  const tint=r()<.17?0xc9b377:0x7f9858;
  const rings=9,twist=r(-.24,.24);
  for(let j=0;j<=rings;j++) {
    const t=j/rings;
    p.copy(root).addScaledVector(out,len*t*(.43+.34*t)).addScaledVector(side,len*t*t*twist);
    p.y+=len*t*(1.08-age*t);
    n.copy(out).multiplyScalar(2*age*t-1.08);n.y=.43+.68*t;n.normalize();
    const arch=len*(.009+.086*Math.sin(Math.PI*t))*(1.12-.38*t);
    const start=green.pos.length/3;
    for(const l of [-1,0,1]) {
      q.copy(p).addScaledVector(side,l*len*(j===rings?.001:.011));
      green.vertex(q,n,.624,.106+t*.024,tint,l?.66:1.13);green.wind.push(len*t*t*.045);
    }
    if(!j)continue;
    // Last row contributed three rib points and, except at the base, six pinna points.
    const before=start-(j===1?3:9);
    for(const sign of [-1,1]) {
      const l=before+1+sign,m=start+1+sign;
      green.quad(before+1,l,m,start+1);
      const first=green.pos.length/3;
      for(let u=-1;u<=1;u++) {
        const w=arch*(u===0?1.48:1.2);
        q.copy(p).addScaledVector(side,sign*w).addScaledVector(out,w*(.25+.138*u));
        q.y+=w*(.26+twist*sign-.32*t);
        normal.copy(n).addScaledVector(side,-.18*sign).normalize();
        green.vertex(q,normal,.624+sign*.052,.09+.028*t+.011*u,tint,.91+.14*t);
        green.wind.push(len*t*t*.046);
      }
      green.index.push(l,first,first+1,l,first+1,m,m,first+1,first+2);
    }
  }
}
