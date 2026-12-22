import * as T from 'three';

// One ribbed leaf, from stalk (v=0 in the drape) to tip. The veins follow
// the bent surface even on the little paired leaflets of the porch fern.
export function leafSurface() {
  const w=96,h=256,pixels=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const u=(i+.5)/w*2-1,t=1-(j+.5)/h,a=Math.abs(u),p=4*(i+w*j);
    const vein=t*13.2+.21*Math.sin(19*t)-a*(1.48+.72*t)-a*a*.65+.19*u;
    const rib=Math.exp(-a*a*(610+1920*t));
    const branches=Math.pow(.5+.5*Math.cos(6.283*vein),16)*(1-a);
    const edge=a**9,light=111+81*Math.sin(2.23*t)+15*u+19*branches+7*Math.sin(vein*37.7);
    pixels[p]=Math.min(255,light+86*rib+51*edge);
    pixels[p+1]=Math.min(255,light+55*rib+28*edge);
    pixels[p+2]=Math.min(255,light+22*rib);
    pixels[p+3]=255;
  }
  const map=new T.DataTexture(pixels,w,h);
  map.generateMipmaps=map.needsUpdate=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  return new T.MeshStandardMaterial({map,vertexColors:true,roughness:.49,side:T.DoubleSide});
}

const greens=[0x7a9349,0x9bb75a,0x588d48,0x618f46,0xa2b451,0x5e8051];
const pot=[[0,.008],[.066,.008],[.073,0],[.084,0],[.091,.007],[.093,.019],[.124,.148],[.136,.151],[.14,.158],[.14,.186],[.136,.192],[.126,.193],[.12,.188],[.116,.159]];

export function plant(k,x,y,z,scale=1) {
  k.shade(x,z,.49*scale,.435*scale,y+.003);
  const clay=k.house==='white'?0x68897e:k.house==='mill'?0xb48d66:0xb36a4c;
  k.turned('enamel',clay,x,y,z,pot,scale,scale,24);
  k.cyl('earth',0x62482c,x,y+.17*scale,z,.119*scale,.009,1,19);
  k.cyl('enamel',0xe1bc84,x,y+.162*scale,z,.141*scale,.004*scale,1,24,true);
  // The inner leaves are younger and more upright. Each petiole emerges
  // from the soil, broadens into a blade and turns down under its own weight.
  for(let i=0;i<23;i++) {
    const age=i/22,az=i*2.4+x+z,span=.087+.147*age+.076*k.rand(),lift=.192+.179*k.rand();
    const curl=age*(.23+.10*Math.sin(az*4)),width=.017+.034*age;
    const co=Math.cos(az),si=Math.sin(az);
    k.drape(greens[i%greens.length],4,11,(u,t)=>{
      const v=T.MathUtils.clamp((t-.18)/.82,0,1),a=2*u-1;
      const blade=Math.sin(Math.PI*v)**.72*(1-.38*v);
      const side=a*(.002*(1-t)+width*blade),r=.021+span*(.45*t+.55*t*t);
      const twist=.66*Math.sin(az+t*3.4),bend=.021*t*t*Math.cos(az*3);
      const h=.169+lift*Math.sin(2.02*t)-curl*t*t*t+side*twist+Math.abs(side)*.48;
      return [x+scale*(co*r-si*(side+bend)),y+scale*h,z+scale*(si*r+co*(side+bend))];
    },'foliage');
  }
}

export function porchFern(k,x,y,z,hang) {
  k.turned('oak',0xb96744,x,y,z,pot,1.46,1.64,24);
  if(hang) k.cyl('earth',0x301e12,x,y+.012,z,.022,.005,1,12);
  k.cyl('earth',0x604528,x,y+.284,z,.17,.022,1,20);
  for(let i=0;i<24;i++) {
    const age=i/23,az=i*2.4+k.rand()*.39,span=.13+.25*age+.115*k.rand(),lift=.23+.24*k.rand();
    const co=Math.cos(az),si=Math.sin(az),drop=(hang?.78:.455)*age;
    const color=greens[i%greens.length];
    const point=(t,side,arch)=>{
      const r=.035+span*(1.42*t-.42*t*t),b=.055*Math.sin(t*3.2+az)*t+side;
      return [x+r*co-b*si,y+.284+lift*Math.sin(2.19*t)-drop*t*t+arch,z+r*si+b*co];
    };
    k.drape(color,1,24,(u,t)=>point(t,(u-.5)*(.009-.006*t),0),'foliage');
    // Cut the pinnae along the curved spine at their true width. A constant
    // parameter step would stretch them into spears at the hanging tips.
    const pairs=6+Math.floor(14*age);
    for(let j=0;j<pairs;j++) for(const sign of [-1,1]) {
      const s=(j+(sign>0?.36:0))/pairs,t=1-.865*(1-s)**1.47;
      const speed=Math.hypot(span*(1.42-.84*t),lift*2.19*Math.cos(2.19*t)-2*drop*t);
      const len=(.028+.061*Math.sin(Math.PI*s))*(1+.17*Math.cos(j*2.2+az));
      const rake=len*(.65+.21*Math.cos(az+sign))/speed;
      k.drape(color,2,4,(u,v)=>{
        const width=(u-.5)*.029*Math.sin(Math.PI*v)**.65;
        return point(t+width/speed+rake*v*v,sign*v*len,.009*Math.sin(v*Math.PI)+len*.43*v*Math.sin(az+sign)+.38*Math.abs(width));
      },'foliage');
    }
  }
}
