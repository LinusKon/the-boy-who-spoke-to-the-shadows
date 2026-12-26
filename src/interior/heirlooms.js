import {anchor} from './family.js';
import {settled} from './sweep.js';
import {stand} from './ware.js';

// +Z is the front of a piece; room positions are measured from the NW corner.
const pi=Math.PI, bone=0xffefd0, gilt=0xd4a65c, espresso=0x573526, pecan=0xa86c48, ink=0x37291f;

export function picture(k,room,face,along,y,w,h,art,tilt=0) {
  k.wall(room,face,along,y,()=>framed(k,0,0,w,h,art,tilt));
}

// An oil in a gilt frame, by somebody who knew this water.
function painting(k,room,face,along,y,scale,tilt=0) {
  k.wall(room,face,along,y,()=>{
    k.panel('shade',0,0,-.28*scale-.02,.004,.97*scale,.88*scale);
    k.at(0,0,.026*scale,0,()=>k.scan('painting',0,-.28*scale,0,0,{scale}),0,tilt);
  });
}

function framed(k,x,y,w,h,art,tilt,standing=false) {
  k.at(x,y,.02,0,()=>{
    const rail=Math.min(.058,w*.071),mat=rail*(art<4?1.91:1.18);
    if(!standing) k.panel('shade',0,0,-.024,-.016,w*1.56,h*1.58);
    k.box('varnish',espresso,0,0,0,w,h,.041);
    k.panel('linen',bone,0,0,.022,w-rail,h-rail);
    k.panel('album',0xfff9ea,0,0,.024,w-2*mat,h-2*mat,0,0,art);
    for(const s of [-1,1]) {
      for(const [t,c,d] of [[.88,pecan,.034],[.22,gilt,.04]]) {
        const x0=s*(w/2-rail*(1-t/2)),y0=s*(h/2-rail*(1-t/2));
        k.box('varnish',c,x0,0,d,rail*t,h,.026);
        k.box('varnish',c,0,y0,d,w-rail*1.8,rail*t,.026);
      }
    }
    if(!standing&&w>.39) {
      k.line('iron',ink,[[-w*.35,h*.46,-.008],[0,h*.602,-.011],[w*.35,h*.46,-.008]],.003);
      k.ball('iron',gilt,0,h*.602,-.011,.021);
    }
  },0,tilt);
}

export function carpet(k,x,z,w,d,index) {
  const along=w>=d, size=along?w:d, length=along?d:w;
  const a=k.point(x,.013,z);
  k.space.floor(a.x,a.z,a.x+w,a.z+d,a.y,'rug');
  k.at(x+w/2,0,z+d/2,along?0:pi/2,()=>{
    k.shade(0,0,size*1.42,length*1.48,.004);
    k.box('linen',0x6d4632,0,.007,0,size,.014,length);
    if(index===null) {
      // Washable flatweave with bound ends in work rooms and on the landing.
      const weave=(u,v)=>{
        const x=u-.5,z=v-.5;
        const ripples=.005*Math.sin(19*u+9*v)+.003*Math.cos(15*v-4*u);
        const curl=Math.max(0,1.8*x+1.6*z-1.42);
        return [size*x,.021+Math.abs(ripples)+.474*curl*curl,length*z-.116*curl*curl];
      };
      const tone=k.base>1?0xa68c6e:k.house==='white'?0x9b9985:0xb0916d;
      // Rag weft, three times the gauge of a shirt.
      k.drape(tone,18,12,weave,'linen',size*.31,length*.31);
      for(const s of [-1,1]) for(const [offset,width,tint] of [[.094,.052,0x645748],[.15,.013,0x765948]]) {
        k.drape(tint,1,12,(u,v)=>{
          const p=weave(.5+s*(.5-(offset+width*(.5-u))/size),v);p[1]+=.004;return p;
        },'linen',width,length);
      }
    } else k.panel('heirloom',0xffefd7,0,.016,0,size,length,0,-pi/2,index);
    for(const s of [-1,1]) {
      const border=index===null?.025:.017;
      k.box('linen',0x997656,s*(size/2-.008),border,0,.016,.008,length);
      k.beam('linen',index===null?0x966e47:0x66412e,-size/2,border,s*length/2,size/2,border,s*length/2,.006);
      const n=Math.round(length*48);
      for(let j=0;j<n;j++) {
        const t=(j+.5)/n, tip=.027+k.rand()*.055, lift=k.rand()*.004;
        const slope=.022*Math.sin(29*t)+.032*(k.rand()-.5);
        const color=j%3?0xcdaf85:0xa89177;
        k.drape(color,1,2,(u,v)=>[s*(size/2-.006+tip*v),
          border+lift-(border-.005)*v**.7,(t-.5)*length+(u-.5)*(.019-.008*v)+slope*v*v],'linen',.018,tip);
      }
    }
  });
}

const base=[[0,0],[.061,0],[.076,.012],[.073,.038],[.048,.056],[.04,.092],[.051,.121],[.044,.154],[.072,.168]];

// Patent medicine. `c` only leans the brown of the glass one way or the other.
export function flask(k,x,y,z,c,scale=1,yaw=.276) {
  const top=Math.max(c>>16,c>>8&255,c&255),pale=v=>Math.round(120+135*(v&255)/top);
  stand(k,'tonic',x,y,z,yaw,{scale:1.2*scale,tint:pale(c>>16)<<16|pale(c>>8)<<8|pale(c)});
}

// The set stands on its own legs now. The geranium next to it was hers.
function television(k) {
  k.shade(.885,.294,2.53,1.13);k.shade(.62,.3,1.3,.76,.006);k.shade(1.44,.3,.74,.66,.006);
  k.block(.885,.305,.294,1.77,.61,.588);
  k.scan('television',.62,0,.296,-.03);
  k.at(.33,1.0,.2,-.2,()=>framed(k,0,.165,.29,.33,1,0,true));
  k.scan('nightstand',1.45,0,.28,.05,{tint:0xc7a37c});
  k.shade(1.43,.27,.5,.46,.604);
  k.scan('potted-plant',1.43,.602,.27,.7);
}
// Downstairs the good sideboard, upstairs a chest of drawers left half packed.
// What stands on them was moved from one to the other and never sorted.
function bureau(k,w) {
  const upstairs=k.base>1,top=upstairs?1.12:.945;
  k.shade(w/2,.267,w*1.43,1.03);
  k.block(w/2,.469,.267,w,.938,.534);
  if(upstairs) {
    k.scan('dresser',.57,0,.27,.02);
    k.scan('suitcase',1.4,0,.24,-.13);
    k.scan('straw-hat',1.41,.352,.24,.8,{scale:.95,rz:.03});
  } else k.scan('sideboard',.825,0,.27,0,{fit:[1.54,.945,.53]});
  k.scan('daisy-vase',.3,top,.2,.5);
  k.at(.72,top+.17,.16,-.223,()=>{
    framed(k,0,0,.405,.336,1,0,true);
    k.box('varnish',espresso,0,-.065,-.046,.038,.226,.023,.51);
  });
  k.scan('tonic',upstairs?.96:1.36,top,.2,.3,{scale:.8});
}

function refrigerator(k) {
  const fisher=k.house==='mill';
  k.space.motors.push(k.point(.437,.34,.86));
  k.shade(.437,.385,1.467,1.318);k.shade(.437,.385,1,.95,.006);
  k.block(.437,.932,.385,.856,1.86,.768);
  settled(k,60,()=>{
    k.scan('refrigerator',.437,0,.385,0,{fit:[.86,1.6,.8],tint:fisher?0xb4cbd0:0xffffff});
    // Flat sheets under a magnet, off the bulge of the door at their edges.
    for(const [x,y,z,yaw,a,rot] of [[.35,1.34,.7443,-.018,1,.072],[.622,1.27,.7411,.053,2,-.112],[.42,.99,.7449,0,6,-.055],[.66,.76,.7386,.076,7,.142]]) {
      if(fisher&&a===7) continue;
      k.at(x,y,z,yaw,()=>{
        k.panel('print',bone,0,0,0,.246,.298,0,0,fisher&&a===6?5:a);
        k.ball('enamel',a%2?0x8a3523:0x376556,.017,.137,.004,.032,.032,.014);
      },0,rot);
    }
    if(fisher) {
      stand(k,'straw-hat',.52,1.592,.4,.7);
      stand(k,'lantern',.22,1.59,.24,-.5);
    } else stand(k,'potted-plant',.34,1.593,.36,1.9,{scale:.96});
  });
}

function pantry(k) {
  settled(k,32,()=>{
    if(k.house==='farm') {
      // A hutch, and a chest of drawers from upstairs to make up the length.
      k.shade(1.01,.28,2.89,1.08);
      k.block(1.01,.4405,.28,2.02,.881,.56);
      k.block(.578,1.4,.12,1.112,1.04,.33);
      k.scan('cabinet',.578,0,.27);
      k.scan('dresser',1.578,0,.28,0,{fit:[.88,.881,.56]});
      stand(k,'bread',1.73,.8805,.27,.7);
      stand(k,'coffee-mill',.86,.9555,.38,-.5);
      flask(k,1.21,.8805,.13,0x744123,.86,.4);
      k.scan('mug',.44,.9555,.4,.6);
      k.scan('mug',.3,.9555,.33,2.4,{tint:0xb9c4cc});
      return;
    }
    k.shade(1.01,.28,2.89,1.08);
    k.block(1.01,.4405,.28,2.02,.881,.56);
    k.scan('sideboard',1.31,0,.28,0,{fit:[1.4,.881,.56]});
    k.scan('nightstand',.31,0,.25,.04,{scale:1.1,tint:0xdfe2d4});
    stand(k,'crock',.31,.681,.25,.7,{scale:.8});
    stand(k,'bread',.87,.8805,.29,.5);
    stand(k,'coffee-mill',1.76,.8805,.3,-.35);
    for(let j=0;j<3;j++) flask(k,1.13+j*.17,.8805,.13,[0x385540,0x744123,0x909447][j],.79+j*.07,j*1.9);
    k.scan('mug',1.03,.8805,.4,2.1,{tint:0xc9d2d6});
  });
  anchor(k,'flour',1.309,.885,.408);
}

function gallery(k,subjects,scale=1) {
  // Crooked pictures cluster around a larger framed print.
  const pieces=[[0,0,.899,.756,.017],[-.712,.183,.396,.47,-.049],[-.731,-.293,.355,.342,.019],
    [.781,.12,.502,.631,.031],[.639,-.374,.263,.239,-.04],[.961,-.357,.266,.271,.064],[.019,-.601,.641,.315,-.027]];
  subjects.forEach((art,i)=>{
    const [x,y,w,h,t]=pieces[i];
    framed(k,x*scale,y*scale,w*scale,h*scale,art,t);
  });
}

function wallpaperCalendar(k,room,face,along) {
  k.wall(room,face,along,1.539,()=>k.at(0,0,.016,0,()=>{
    k.box('varnish',pecan,0,0,0,.495,.673,.032);
    k.panel('album',bone,0,0,.019,.466,.631,0,0,15);
    k.box('iron',gilt,0,.326,.023,.489,.023,.02);
    k.ball('iron',ink,0,.332,.037,.018);
  },0,-.017));
}

export function decorate(k,r) {
  const farm=k.house==='farm',mill=k.house==='mill';
  switch(r.id) {
    case 'kitchen':
      if(farm) {
        k.at(2.58,0,.13,0,()=>pantry(k));
        k.at(5.88,0,1.646,-pi/2,()=>refrigerator(k));
        k.detail(()=>picture(k,r,'north',4.17,1.63,.44,.56,3,-.031));
        carpet(k,.916,2.849,3.275,2.141,null);
        wallpaperCalendar(k,r,'east',2.954);
        picture(k,r,'west',3.954,1.721,.631,.817,6,-.023);
        settled(k,46,()=>stand(k,'potted-plant',2.479,.949,6.527,2.6,{scale:.72}));
      } else if(mill) {
        k.at(.14,0,.12,0,()=>refrigerator(k));
        carpet(k,.461,2.81,2.581,.914,0);
        picture(k,r,'north',1.545,1.74,.824,.58,8,.024);
        picture(k,r,'west',3.911,1.728,1.019,.706,11,-.025);
        wallpaperCalendar(k,r,'south',5.665);
      } else {
        k.at(5.32,0,.13,0,()=>pantry(k));
        carpet(k,.432,2.119,2.359,1.543,null);
        k.wall(r,'south',1.58,1.713,()=>gallery(k,[4,6,7,3,10]));
        wallpaperCalendar(k,r,'west',1.269);
      }
      break;
    case 'dining':
      k.wall(r,'west',1.733,1.704,()=>gallery(k,[7,5,8,2,11,1]));
      picture(k,r,'east',5.194,1.741,1.069,.816,4,.018);
      carpet(k,.754,1.017,3.35,2.311,null);
      break;
    case 'living':
      k.at(.128,0,2.34,pi/2,()=>settled(k,99,()=>television(k)));
      picture(k,r,'west',2.652,1.672,.618,.752,6,.031);
      picture(k,r,'west',.488,1.633,.545,.65,1,-.017);
      k.wall(r,'south',1.022,1.737,()=>gallery(k,[0,1,4,3,8,2,11],.776));
      picture(k,r,'west',5.416,1.774,1.244,.959,7,-.019);
      picture(k,r,'south',4.138,1.763,.863,1.034,5,-.026);
      picture(k,r,'north',3.88,1.596,.455,.573,1,.027);
      break;
    case 'hall':
      k.at(4.87,0,.75,-pi/2,()=>settled(k,87,()=>bureau(k,1.65)));
      picture(k,r,'east',1.604,1.941,1.313,.833,9,-.016);
      picture(k,r,'south',4.434,1.736,.538,.719,1,-.027);
      picture(k,r,'south',2.978,1.788,.466,.551,4,.019);
      carpet(k,1.913,.933,1.191,3.198,0);
      break;
    case 'stairs':
      picture(k,r,'east',3.835,2.014,.921,1.153,4);
      settled(k,9,()=>painting(k,r,'south',3.416,1.72,1.72,.013));
      break;
    case 'upper':
      k.wall(r,'east',1.24,1.736,()=>gallery(k,[9,3,6,7]));
      picture(k,r,'south',1.097,1.591,1.193,.843,10,-.032);
      break;
    case 'landing':
      picture(k,r,'north',1.97,1.718,1.494,1.029,8,.022);
      k.detail(()=>k.wall(r,'north',4.283,1.625,()=>gallery(k,[0,3,7,1,6],.83)));
      carpet(k,.736,1.831,1.812,2.331,null);
      break;
    case 'bed':
      picture(k,r,'north',1.422,1.843,1.301,.886,mill?11:farm?4:7,-.014);
      if(farm) {
        k.at(5.866,0,.29,-pi/2,()=>settled(k,87,()=>bureau(k,1.686)));
        carpet(k,.896,3.047,3.918,2.151,1);
        picture(k,r,'south',4.976,1.762,.674,.812,6,.016);
        picture(k,r,'west',1.78,1.704,.922,.736,0);
      } else {
        carpet(k,.461,2.768,1.543,.872,mill?2:3);
        if(mill) picture(k,r,'south',4.642,1.634,1.442,.971,9,.018);
        else picture(k,r,'south',1.821,1.634,1.276,.843,4,.018);
      }
      break;
    case 'child':
      picture(k,r,'north',3.997,1.732,.862,.716,2,-.013);
      picture(k,r,'west',5.714,1.761,1.062,.723,10,.017);
      break;
    case 'sew':
      carpet(k,1.303,1.647,2.45,1.64,null);
      // The north wall is split by the hall doorway. Hang the full set
      // together on the solid east run beyond the child's door instead.
      k.wall(r,'east',5.47,1.88,()=>gallery(k,[5,4,0,6,10,7,9]));
      picture(k,r,'south',.82,1.743,.712,.864,6,-.031);
      break;
    case 'linen':
      // Taken down and stood with its face to the wall.
      k.shade(1.24,4.83,.95,.36);
      k.at(1.24,.006,4.8,.05,()=>k.scan('painting',0,0,0,0,{scale:1.24,rx:.13}));
      break;
    case 'net':
      picture(k,r,'west',.886,1.617,1.192,.733,11);
      wallpaperCalendar(k,r,'north',4.164);
      break;
  }
}
