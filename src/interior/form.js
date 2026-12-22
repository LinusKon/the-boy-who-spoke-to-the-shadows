const cell=(i,j)=>{const h=Math.sin(i*127.1+j*311.7)*43758.5453;return 2*(h-Math.floor(h))-1;};
// Smooth displacement in [-1,1]. It never repeats, so neither do the folds.
export function drift(x,y=0) {
  const i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j,s=a*a*(3-2*a),t=b*b*(3-2*b);
  const near=cell(i,j)*(1-s)+cell(i+1,j)*s, far=cell(i,j+1)*(1-s)+cell(i+1,j+1)*s;
  return near+(far-near)*t;
}
// Hanging fullness, about one pleat per unit. No two are as wide or as deep.
export function gather(x,seed) {
  return Math.sin(6.2832*(x+.47*drift(x*.71,seed)))*(.66+.34*drift(x*.53+5,seed));
}
// Narrow crests meeting at odd angles, flat cloth between them: 0 to 1.
export function crumple(x,y,seed) {
  const bend=.55*drift(x*.6+seed,y*.6);
  return (1-Math.abs(drift(x+bend,y*.72+seed)))**4*.62+(1-Math.abs(drift(x*1.13-y*.94,x*.61+y*1.07+seed+3-bend)))**5*.38;
}
// Creases pulled tight from a point: [x0,z0,x1,z1,height,radius]. Each fans out
// and dies away; one flank is steep with a trough, the other a slack slope.
export function creases(x,z,pulls) {
  let rise=0;
  for(const [x0,z0,x1,z1,height,radius] of pulls) {
    const dx=x1-x0,dz=z1-z0,l=Math.hypot(dx,dz),t=((x-x0)*dx+(z-z0)*dz)/(l*l);
    if(t<=0||t>=1) continue;
    const bow=.09*l*Math.sin(Math.PI*t)*Math.sign(height*radius);
    const q=(((x-x0)*dz-(z-z0)*dx)/l-bow)/(Math.abs(radius)*(.55+.9*t));
    const ridge=q<0?Math.exp(-2.1*q*q)-.32*Math.exp(-3*(q+1.35)**2):Math.exp(-.7*q*q);
    rise+=Math.abs(height)*ridge*Math.min(1,t*5)*(1-t)**.7;
  }
  return rise;
}

const sectionsByShape=new Map();
function perimeter(power,sides) {
  const key=sides+power;
  let arc=sectionsByShape.get(key);
  if(!arc) {
    const signed=a=>Math.abs(a)<1e-9?0:Math.sign(a)*Math.abs(a)**power;
    arc=[];
    for(let i=0;i<=sides;i++) {
      const a=2*Math.PI*i/sides;
      arc.push([signed(Math.sin(a)),-signed(Math.cos(a))]);
    }
    sectionsByShape.set(key,arc);
  }
  return arc;
}

// Horizontal sections [height, half-width, half-depth, fore/aft offset].
// Follow the contour from the underside up the outside and back into the well.
// The seam sits against the wall. A power of one makes an elliptical section.
export function shell(k,mat,color,x,y,z,sections,power=.67,sides=24) {
  const arc=perimeter(power,sides);
  let length=0,width=0;
  for(let i=1;i<sections.length;i++) {
    const [a,b,c]=sections[i-1], [u,v,t]=sections[i];
    length+=Math.hypot(u-a,(v-b+t-c)*.5);
    width=Math.max(width,b+c,v+t);
  }
  k.drape(color,sides,sections.length-1,(u,v)=>{
    const [a,b]=arc[Math.round(u*sides)], [level,rx,rz,shift=0]=sections[Math.round(v*(sections.length-1))];
    return [x+a*rx,y+level,z+b*rz+shift];
  },mat,width*3.44,length);
}
