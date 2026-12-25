import * as T from 'three';

// Thin things with the light behind them. What falls on the far side comes
// through dyed, most of it straight on towards the eye. The light has been
// through its shadow test by now: whoever walks past still cuts it out.
export const lightThrough=(source,tint,body,ahead)=>source.replace('#include <lights_physical_pars_fragment>',`
  #include <lights_physical_pars_fragment>
  #undef RE_Direct
  #define RE_Direct lightThrough
  void lightThrough(const in IncidentLight light,const in vec3 p,const in vec3 n,const in vec3 v,
                    const in vec3 coat,const in PhysicalMaterial m,inout ReflectedLight result){
    RE_Direct_Physical(light,p,n,v,coat,m,result);
    float behind=-dot(n,light.direction);
    if(behind>0.)result.directDiffuse+=light.color*BRDF_Lambert(m.diffuseContribution)*${tint}
      *(behind*(${body}+${ahead}*pow4(saturate(-dot(v,light.direction)))));
  }`);

// One ribbed leaf, from stalk (v=0 in the drape) to tip. The veins follow
// the bent surface even on the little paired leaflets of the porch fern.
export function leafSurface() {
  const w=96,h=256,pixels=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const u=(i+.5)/w*2-1,t=1-(j+.5)/h,a=Math.abs(u),p=4*(i+w*j);
    const vein=t*13.2+.21*Math.sin(19*t)-a*(1.48+.72*t)-a*a*.65+.19*u;
    const rib=Math.exp(-a*a*(610+1920*t));
    const branches=Math.pow(.5+.5*Math.cos(6.283*vein),16)*(1-a);
    const edge=a**8,freckle=Math.max(0,Math.sin(34*u+61*t)*Math.cos(16*u-88*t)-.76);
    const light=139+74*Math.sin(2.23*t)+15*u+27*branches+6*Math.sin(vein*37.7)-183*freckle;
    pixels[p]=Math.min(255,light+103*rib+61*edge);
    pixels[p+1]=Math.min(255,light+80*rib+26*edge);
    pixels[p+2]=Math.min(255,light+27*rib);
    pixels[p+3]=255;
  }
  const map=new T.DataTexture(pixels,w,h);
  map.generateMipmaps=map.needsUpdate=true;
  map.magFilter=T.LinearFilter;
  map.minFilter=T.LinearMipmapLinearFilter;
  const leaf=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.49,side:T.DoubleSide});
  // The outer fronds shade the heart of the plant, a leaf never itself.
  leaf.defines.SHEER='.0002';
  leaf.onBeforeCompile=shader=>{
    shader.fragmentShader=lightThrough(shader.fragmentShader,'vec3(1.5,1.55,.5)','.85','1.5');
  };
  return leaf;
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

const pi=Math.PI;
const bowl=[[0,.014],[.079,.014],[.084,.006],[.103,.006],[.107,.018],[.106,.03],[.13,.044],
  [.154,.069],[.177,.116],[.192,.176],[.195,.225],[.207,.234],[.209,.248],[.203,.262],[.19,.263],[.18,.247],[.173,.211]];
const saucer=[[.096,-.009],[.153,-.009],[.16,-.003],[.175,.036],[.175,.042],[.168,.045],[.162,.04],[.153,.008],[.12,.004]];
const rope=0xc4a57a;

function hanger(k,x,y,z) {
  const metal=0x967245;
  k.at(x,y,z,.71*z,()=>{
    // Four paired strands split at the rim, link to their neighbours
    // underneath the bowl and gather into a single knotted tassel.
    for(let j=0;j<4;j++) {
      const a=j*pi/2;
      const point=(r,h,turn=0)=>[r*Math.cos(a+turn),h,r*Math.sin(a+turn)];
      k.beam('linen',rope,0,.759,0,...point(.217,.284),.006);
      k.ball('oak',0x8a5135,...point(.21,.3),.025,.041,.025);
      for(const s of [-1,1]) {
        const b=pi/4*s;
        k.line('linen',rope,[point(.217,.284),point(.217,.232,.28*b),point(.199,.163,.69*b),point(.178,.107,b),
          point(.151,.057,.8*b),point(.107,.007,.44*b),[0,-.027,0]],.0049);
      }
      k.ball('linen',rope,...point(.178,.107,pi/4),.017,.021,.017);
    }
    k.cyl('linen',rope,0,-.033,0,.019,.034,.8,8);
    for(let i=0;i<12;i++) {
      const a=i*2.4;
      k.beam('linen',rope,.012*Math.cos(a),-.047,.012*Math.sin(a),.024*Math.cos(a),-.153+.016*Math.cos(a*4),.024*Math.sin(a),.004);
    }
    k.cyl('linen',rope,0,.759,0,.013,.063,.75,8);
    k.line('iron',metal,[[0,.772,0],[.022,.793,0],[.016,.813,0],[0,.819,0],[-.02,.806,0],[-.02,.793,0]],.005);
    k.beam('iron',metal,0,.818,0,0,1.04,0,.005);
  });
}

function planter(k,x,y,z,hang) {
  const clay=k.house==='white'?0x70938c:k.house==='mill'?0xb59164:z>12?0x697f71:0xbc6d49;
  if(hang) {
    const glaze=z<8?0x7b9d91:k.house==='white'?0x955639:0xc39f72;
    k.turned('enamel',glaze,x,y,z,bowl,1,1,28);
    k.cyl('enamel',0x435448,x,y+.014,z,.078,.003,1,20);
    k.cyl('enamel',0xedce9c,x,y+.24,z,.21,.008,1,28,true);
    k.cyl('enamel',0x3b5041,x,y+.228,z,.201,.005,1,28,true);
    hanger(k,x,y,z);
  } else {
    k.turned('enamel',clay,x,y,z,pot,1.46,1.64,24);
    k.turned('enamel',0x865236,x,y,z,saucer,1,1,24);
    for(const h of [.257,.27,.301]) k.cyl('enamel',h===.27?0x734631:0xf1d89b,x,y+h,z,.205,.005,1,24,true);
    k.shade(x,z,.54,.55,y+.001);
  }
  k.cyl('earth',0x694f32,x,y+(hang?.227:.28),z,.181,.022,1,20);
}

export function porchFern(k,x,y,z,hang) {
  planter(k,x,y,z,hang);
  const soil=y+(hang?.235:.285);
  for(let i=0;i<24;i++) {
    const age=i/23,az=i*2.4+k.rand()*.62,span=.104+.254*age+.161*k.rand(),lift=.247+.213*k.rand();
    const co=Math.cos(az),si=Math.sin(az),drop=(hang?.768:.405)*age*(1+.189*Math.cos(7*az));
    const color=greens[(i+Math.floor(4*z))%greens.length];
    const point=(t,side,arch)=>{
      const r=.04+span*(1.49*t-.49*t*t),b=.078*Math.sin(t*3.2+az)*t+side;
      return [x+r*co-b*si,soil+lift*Math.sin(2.19*t)-drop*t*t+arch,z+r*si+b*co];
    };
    k.drape(0xb5bf61,1,18,(u,t)=>point(t,(u-.5)*(.007-.005*t),0),'foliage');
    // Locate the pinnae by approximate arc length. Stagger, cup and tilt
    // each side separately; a few old tips have dried to straw.
    const pairs=5+Math.floor(13*age);
    for(let j=0;j<pairs;j++) for(const sign of [-1,1]) {
      const s=(j+(sign>0?.34:0))/pairs,t=1-.879*(1-s)**1.31;
      const speed=Math.hypot(span*(1.49-.98*t),lift*2.19*Math.cos(2.19*t)-2*drop*t);
      const len=(.014+.068*Math.sin(pi*s)**.83)*(1+.24*Math.cos(j*2.2+az));
      const rake=len*(.57+.26*Math.cos(az+sign+2*s))/speed;
      const twist=.43*Math.sin(az+sign+2*t)+.13*Math.cos(7*j);
      const dry=age>.79&&Math.cos(az*3+j)>.84;
      k.drape(dry?0xb39947:color,2,age>.66?5:3,(u,v)=>{
        const width=(u-.5)*(.005*(1-v)+.024*Math.sin(pi*v)**.72*(1.1-.38*v));
        return point(t+width/speed+rake*(.37*v+.63*v*v),sign*v*len,
          len*(.159*Math.sin(v*pi)+twist*v-.25*v*v)+.48*Math.abs(width)+width*Math.sin(az+j+v*4));
      },'foliage');
    }
    k.drape(color,2,3,(u,v)=>point(.952+.088*v,(u-.5)*.017*Math.sin(pi*v),.003*Math.sin(pi*v)),'foliage');
    if(hang&&i>19) {
      const runner=[];
      for(let j=0;j<10;j++) {
        const v=j/9;
        const r=.097+.161*Math.sin(2.35*v)+.033*Math.sin(5*v+az);
        runner.push([x+r*co+.023*v*v,soil+.118*Math.sin(5*v)-(.396+.143*si)*v*v,z+r*si]);
      }
      k.line('linen',0x876437,runner,.0019);
    }
  }
}
