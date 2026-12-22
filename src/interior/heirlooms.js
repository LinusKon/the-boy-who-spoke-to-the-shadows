import {anchor} from './family.js';
import {plant} from './foliage.js';
import {shell} from './form.js';

// +Z is the front of a piece; room positions are measured from the NW corner.
const pi=Math.PI, bone=0xffefd0, gilt=0xd4a65c, espresso=0x573526, pecan=0xa86c48, ink=0x37291f;

export function picture(k,room,face,along,y,w,h,art,tilt=0) {
  k.wall(room,face,along,y,()=>framed(k,0,0,w,h,art,tilt));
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

const decanter=[[0,0],[.067,0],[.072,.013],[.07,.184],[.069,.207],[.058,.227],[.031,.248],[.029,.316],[.034,.32],[.034,.339],[.026,.339],[.024,.316]];
const base=[[0,0],[.061,0],[.076,.012],[.073,.038],[.048,.056],[.04,.092],[.051,.121],[.044,.154],[.072,.168]];

export function flask(k,x,y,z,c,scale=1,yaw=.276) {
  k.shade(x,z,.28,.278,y+.003);
  k.turned('glass',c,x,y,z,decanter,scale,scale,18);
  // What is left in it reads darker than the wall of the glass.
  k.turned('enamel',(c>>2)&0x3f3f3f,x,y,z,decanter,scale*.955,scale*.985,18);
  k.label(bone,x,y+.113*scale,z,.073*scale,.116*scale,11,yaw);
  k.cyl('iron',gilt,x,y+.342*scale,z,.033*scale,.028*scale,1,16);
  k.cyl('iron',espresso,x,y+.33*scale,z,.034*scale,.006*scale,1,16,true);
}

// Sideboards share joinery; the television cabinet is lower and has a slatted grille.
function cabinet(k,w,h,depth,tv=false,cream=false) {
  const stain=cream?0xa7bbaa:pecan, wood=cream?'trim':'varnish';
  k.shade(w/2,depth/2,w*1.43,depth*1.93);
  k.block(w/2,h/2,depth/2,w,h,depth);
  for(const a of [.113,w-.113]) for(const b of [.105,depth-.105]) k.turned('varnish',espresso,a,0,b,base,.91,1,9);
  k.box(wood,cream?0x75837a:espresso,w/2,h/2+.039,depth/2,w-.097,h-.193,depth-.064);
  for(const [y,dy,over] of [[.148,.058,.02],[.195,.023,-.037],[h-.086,.038,-.029]])
    k.box(wood,stain,w/2,y,depth/2,w+over,dy,depth+over);
  k.eased(wood,stain,w/2,h-.031,depth/2,w+.042,.062,depth+.042,.012);
  const rows=tv?1:3;
  for(let j=0;j<rows;j++) for(const i of [0,1]) {
    const width=(w-.183)/2, height=(h-.325)/rows, a=.087+width*(i+.5), b=.209+height*(j+.5);
    const front=depth+(!tv&&j===1&&i===1?.058:0);
    k.box(wood,stain,a,b,front-.035,width-.012,height-.013,.104);
    k.eased(wood,cream?0xd6d1b7:0xb17c55,a,b,front+.021,width-.109,height-.056,.023,.006);
    if(tv) {
      k.box('cane',0x735639,a,b,front+.036,width-.129,height-.068,.012);
      for(let n=0;n<12;n++) k.box('varnish',stain,a+(n-5.5)*(width-.175)/12,b,front+.051,.016,height-.049,.028);
    } else for(const s of [-1,1]) {
      const x=a+s*.227*width;
      k.box('iron',cream?ink:gilt,x,b,front+.038,.109,.034,.011);
      for(const dx of [-.037,.037]) k.ball('iron',gilt,x+dx,b,front+.045,.027,.037,.023);
      k.line('iron',gilt,[[x-.037,b,front+.043],[x-.039,b-.017,front+.068],[x-.024,b-.042,front+.076],[x+.024,b-.042,front+.076],[x+.039,b-.017,front+.068],[x+.037,b,front+.043]],.006);
    }
  }
  k.detail(()=>{
    for(const s of [-1,1]) {
      const x=w/2+s*(w/2-.061);
      k.eased(wood,stain,x,h*.5+.043,depth-.036,.067,h-.324,.082,.011);
      for(const dx of [-.016,.016]) k.beam(wood,cream?bone:pecan,x+dx,.226,depth+.005,x+dx,h-.149,depth+.005,.006);
    }
    if(!cream&&!tv) {
      k.panel('linen',0xaf9f82,w*.48,h+.004,depth*.5,w*.4,depth*.91,0,-pi/2);
      k.drape(0xd3c7ae,12,6,(u,v)=>[w*(.279+.402*u),h+.007-.133*v+.024*v*Math.sin(21*u),
        depth+.028+.01*v*Math.cos(23*u)],'reticella',.69,.14);
    }
  });
}

function television(k) {
  cabinet(k,1.77,.61,.588,true);
  k.at(.814,.618,.289,-.033,()=>{
    k.shade(0,0,1.298,.769,.002);
    k.eased('varnish',pecan,0,.339,0,.963,.663,.545,.033);
    k.box('iron',ink,0,.352,.269,.918,.592,.028);
    k.soft('enamel',0x665e51,-.084,.351,.279,.735,.567,.069);
    k.soft('enamel',0x202528,-.084,.353,.295,.684,.525,.093);
    // Curved face of the tube, slightly grey even with the set off.
    k.drape(0x434948,18,12,(u,v)=>[-.084+(u-.5)*(.634-.051*(2*v-1)**4),.352+(.5-v)*(.48-.042*(2*u-1)**4),.342+.041*Math.sin(pi*u)*Math.sin(pi*v)],'enamel',.648,.475);
    for(const y of [.434,.556]) k.at(.355,y,.291,0,()=>{
      k.cyl('iron',gilt,0,.011,0,.058,.026,1,15);
      k.cyl('enamel',ink,0,.03,0,.045,.039,1,14);
      k.box('iron',bone,0,.05,.022,.005,.004,.035);
    },pi/2);
    for(let i=0;i<16;i++) k.box('varnish',pecan,.361,.09+i*.016,.293,.128,.007,.012);
    k.detail(()=>{
      k.box('cane',0x493429,.36,.208,.286,.14,.266,.012);
      for(const y of [.434,.556]) for(let j=0;j<9;j++) {
        const t=(j-4)*.608;
        k.box('iron',bone,.355+.05*Math.sin(t),y+.05*Math.cos(t),.316,.003,.011,.003,0,0,-t);
      }
      k.box('iron',gilt,-.077,.039,.29,.156,.023,.009);
      for(let i=0;i<6;i++) k.box('varnish',ink,.092+i*.043,.671,-.033,.021,.006,.176);
    });
    k.cyl('enamel',ink,0,.684,-.113,.078,.038,.67);
    for(const s of [-1,1]) {
      k.beam('iron',0x978c72,0,.68,-.113,s*.273,.958,-.128,.008);
      k.beam('iron',0xd8d0bd,s*.273,.958,-.128,s*.528,1.214,-.141,.004);
      k.ball('enamel',ink,s*.528,1.214,-.141,.019);
    }
  });
  plant(k,1.491,.612,.29,.924);
  k.at(.173,.611,.32,.184,()=>{
    for(let i=0;i<3;i++) {
      k.box('enamel',ink,0,.021+.042*i,0,.214,.041,.129,0,-i*.04);
      k.box('linen',bone,0,.02+.042*i,.066,.165,.029,.005,0,-i*.04);
    }
  });
}

function bureau(k,w) {
  cabinet(k,w,.938,.534);
  plant(k,.246,.941,.259,.924);
  k.at(w*.48,1.106,.203,-.223,()=>{
    framed(k,0,0,.405,.336,1,0,true);
    k.box('varnish',espresso,0,-.065,-.046,.038,.226,.023,.51);
  });
  k.panel('album',bone,w*.638,.947,.339,.212,.159,-.392,-pi/2,0);
  k.panel('print',bone,w*.663,.951,.362,.181,.122,.166,-pi/2,1);
  flask(k,w-.218,.94,.154,0x805036,.771);
  flask(k,w-.324,.94,.29,0x748472,.544);
  k.soft('varnish',espresso,w-.214,.993,.402,.316,.112,.144,0,.065);
  k.box('iron',gilt,w-.219,.984,.479,.044,.039,.014);
}

function refrigerator(k) {
  k.shade(.437,.385,1.467,1.318);
  k.block(.437,.932,.385,.856,1.86,.768);
  k.box('iron',ink,.438,.899,.378,.816,1.771,.707);
  const fisher=k.house==='mill';
  k.eased('enamel',fisher?0x7a9087:0x9da68a,.436,.956,.321,.872,1.815,.651,.045);
  for(const [y,h] of [[.701,1.227],[1.593,.519]]) {
    k.box('iron',ink,.44,y,.651,.828,h-.012,.029);
    k.eased('enamel',fisher?0x9fb3a1:0xc3c4a0,.439,y,.699,.864,h,.121,.046);
    k.box('iron',gilt,.441,y-h/2+.023,.757,.79,.014,.011);
    const handle=y>1?1.537:1.074;
    k.eased('iron',0xd4d2bc,.098,handle,.816,.036,.327,.042,.014);
    for(const s of [-1,1]) {
      k.eased('iron',0x8c7c5d,.099,handle+s*.156,.769,.038,.045,.115,.014,s*.158);
      k.cyl('iron',0x8d846d,.855,y+s*(h/2-.066),.665,.022,.106,1,10);
    }
    k.detail(()=>{
      k.eased('varnish',espresso,.097,handle,.837,.024,.256,.009,.004);
      k.box('enamel',ink,.441,y-h/2+.035,.759,.782,.007,.007);
    });
  }
  for(const [x,y,a,rot] of [[.246,1.587,1,.072],[.598,1.487,2,-.112],[.367,1.09,6,-.055],[.643,.781,7,.142]]) {
    k.at(x,y,.764,0,()=>{
      if(fisher&&a===7) return;
      k.panel('print',bone,0,0,0,.246,.298,0,0,fisher&&a===6?5:a);
      k.ball('enamel',a%2?0x8a3523:0x376556,.017,.119,.008,.044,.043,.016);
    },0,rot);
  }
  for(let j=0;j<3;j++) k.box('iron',ink,.451,.031+j*.014,.734,.74,.007,.034);
  plant(k,.25,1.868,.348,.933);
  if(fisher) k.detail(()=>k.at(.636,1.97,.548,-.943,()=>{
    // The old decoy rests on a cigar box above the freezer door.
    k.eased('varnish',0x825635,0,-.061,0,.252,.084,.382,.009);
    k.eased('varnish',0xbc8a52,0,-.012,0,.264,.023,.394,.006);
    k.box('iron',gilt,.13,-.029,0,.012,.035,.051);
    k.shade(0,0,.428,.498,.002);
    shell(k,'varnish',0x9c7455,0,0,0,[[0,.07,.155],[.043,.104,.226],[.095,.096,.19,.031],[.133,.057,.124,.04],[.144,0,0]],1,16);
    k.ball('varnish',0x743d26,0,.13,.114,.126,.128,.114);
    k.ball('varnish',0x315044,0,.195,.137,.109,.136,.122);
    k.ball('varnish',0xd9aa53,0,.183,.219,.069,.026,.11);
    k.cyl('varnish',bone,0,.154,.13,.059,.013);
    for(const s of [-1,1]) {
      k.ball('varnish',ink,s*.051,.207,.157,.015);
      k.ball('varnish',0x584636,s*.072,.081,-.046,.068,.075,.268);
      k.beam('varnish',bone,s*.108,.072,-.041,s*.098,.082,-.085,.006);
    }
  }));
  else {
    k.cyl('iron',0x996445,.639,1.986,.392,.108,.246);
    k.cyl('iron',gilt,.639,2.116,.392,.11,.022);
  }
}

function pantry(k) {
  cabinet(k,2.02,.881,.56,false,true);
  anchor(k,'flour',1.309,.885,.408);
  k.eased('maple',0xbb8962,.653,.903,.323,.893,.037,.382,.014,0,.044);
  k.at(.735,.923,.312,.089,()=>{
    const crust=(u,v)=>{
      const a=2*pi*u,b=2*v-1,m=Math.max(0,1-b*b)**.31;
      const cut=Math.max(0,Math.cos(26*v+1.6*Math.sin(a)))**6;
      return [.232*b,.036+m*(.118*Math.max(-.27,Math.cos(a))-.014*cut+.005*Math.sin(9*a+4*v)),.126*Math.sin(a)*m];
    };
    k.drape(0xbc7635,16,32,(u,v)=>crust(u,1-v),'linen',.645,.463);
    for(let i=1;i<=3;i++) k.drape(0xe9b36b,8,2,(u,v)=>{
      const a=(u-.5)*.258,p=crust(a,i*pi/13-.0615*Math.sin(a*2*pi)+.041*(.5-v));
      p[1]+=.004;return p;
    },'linen',.19,.02);
    k.shade(0,0,.642,.365,.002);
  });
  k.box('iron',0xc4c2a6,.406,.93,.324,.062,.014,.239,0,.58);
  k.box('varnish',espresso,.303,.939,.171,.044,.032,.164,0,.58);
  for(let j=0;j<3;j++) flask(k,1.267+j*.179,.883,.163,[0x385540,0x744123,0x909447][j],.79+j*.103);
  for(const x of [1.62,1.808]) {
    k.cyl('enamel',bone,x,.96,.407,.071,.154,1.04,16,true);
    k.cyl('enamel',0x91826c,x,.903,.407,.07,.024,1,16);
    k.cyl('enamel',0x506855,x,1.021,.407,.075,.007,1,16,true);
    k.line('enamel',bone,[[x,.999,.466],[x,.984,.517],[x,.933,.52],[x,.921,.47]],.009);
  }
  k.drape(bone,18,7,(u,v)=>[1.121+.263*u+.035*v,.896-.463*v+.01*Math.sin(14*u),.625+.028*Math.sin(22*u+v)],'linen',.28,.474);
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
        carpet(k,.916,2.849,3.275,2.141,null);
        wallpaperCalendar(k,r,'east',2.954);
        picture(k,r,'west',3.954,1.721,.631,.817,6,-.023);
        plant(k,2.479,.949,6.527,.628);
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
      k.at(.128,0,2.34,pi/2,()=>television(k));
      picture(k,r,'west',2.652,1.672,.618,.752,6,.031);
      picture(k,r,'west',.488,1.633,.545,.65,1,-.017);
      k.wall(r,'south',1.022,1.737,()=>gallery(k,[0,1,4,3,8,2,11],.776));
      picture(k,r,'west',5.416,1.774,1.244,.959,7,-.019);
      picture(k,r,'south',4.138,1.763,.863,1.034,5,-.026);
      picture(k,r,'north',3.88,1.596,.455,.573,1,.027);
      break;
    case 'hall':
      k.at(4.87,0,.75,-pi/2,()=>bureau(k,1.65));
      picture(k,r,'east',1.604,1.941,1.313,.833,9,-.016);
      picture(k,r,'south',4.434,1.736,.538,.719,1,-.027);
      picture(k,r,'south',2.978,1.788,.466,.551,4,.019);
      carpet(k,1.913,.933,1.191,3.198,0);
      break;
    case 'stairs':
      picture(k,r,'east',3.835,2.014,.921,1.153,4);
      picture(k,r,'south',3.416,1.724,1.285,.931,9);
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
        k.at(5.866,0,.29,-pi/2,()=>bureau(k,1.686));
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
    case 'net':
      picture(k,r,'west',.886,1.617,1.192,.733,11);
      wallpaperCalendar(k,r,'north',4.164);
      break;
  }
}
