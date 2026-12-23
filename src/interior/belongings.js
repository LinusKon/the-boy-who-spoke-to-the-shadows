import {decorate} from './heirlooms.js';
import {creases,crumple,drift,gather} from './form.js';
import {hang,hook} from './garments.js';
import {closeup} from './sculpt.js';
import {ring,settled,wire as bent} from './sweep.js';
import {smooth} from '../rules.js';

// Small, non-interactive traces. Positions are local to the room or work surface.
const pi=Math.PI, brass=0xbc904d, walnut=0x785032, wire=0x40342b, faded=0xe8dbc0;

export function mark(k,tile,x,y,z,w,d=w,yaw=0) {
  k.panel('residue',0xffffff,x,y,z,w,d,yaw,-pi/2,tile);
}

function steps(k,x,z,yaw,count) {
  k.at(x,0,z,yaw,()=>{
    for(let i=0;i<count;i++) {
      const s=i%2?1:-1;
      mark(k,8+i%4,.126*s,.005,-i*.472,.262,.412,s*.124+k.rand()*.096);
    }
  });
}

// The high and low folds share a hem. The drape ends on the floor, not in it.
export function rag(k,x,y,z,width,depth,drop,color,fabric='linen') {
  // Slung over by hand: the pleats gather towards one end and that corner hangs lower.
  const seed=habit(k,x,y,z), way=drift(seed,3)<0?-1:1;
  const cloth=(u,v)=>{
    const f=Math.min(1,v*2),t=Math.max(0,2*v-1),a=way<0?1-u:u;
    const pleat=gather(width*(5.1*a+1.6*a*a)+.31*v,seed);
    const wave=.017*(1+pleat)*(.5+.5*a)+.011*drift(u*2.7,seed+2.3*v);
    const fold=.004+(.024+wave)*(.12+.65*f*f*f);
    const hem=(drop-.012)*(.95+.05*pleat*t)+.045*(a-.5)+.017*drift(u*3.1,seed+9);
    return [x+u*width+.024*Math.cos(4*v+u)+way*.031*t*t*(1-a),y+fold*(1-t)-t*hem,
      z+(f-1)*depth+.015+wave*t+.028*t,1-.42*Math.max(0,-pleat)*(.25+.75*t)];
  };
  k.drape(color,30,18,cloth,fabric,width,depth+drop);
  const trim=[[0x754833,.911,.946],[0x4c6468,.885],[0x8a7450,.872,.89,.955]][Math.floor(seed)%3];
  for(const t of trim.slice(1)) k.drape(trim[0],30,1,(u,v)=>{
    const p=cloth(u,t+v*(trim.length===2?.041:.014));p[2]+=.0025;return p;
  },fabric,width,.008);
}

// A place in the house decides how a thing was put down. Not the layout's RNG.
function habit(k,x,y,z) {
  const p=k.point(x,y,z);
  return Math.abs(p.x*3.17+p.y*11.3+p.z*7.91)%97;
}

// Four thicknesses, 62 mm. Pairs turn over a round edge at the front, the other
// two over the back; both ends show the layers, none of them quite in line.
export function folded(k,x,y,z,w,d,color) {
  const seed=habit(k,x,y,z), n=4, h=.062;
  const swell=t=>Math.sqrt(Math.max(0,1-(2*t-1)**2));
  const wall=(px,pz,v)=>{
    const q=v*n,l=Math.min(n-1,Math.floor(q));
    const front=smooth(.5,.97,pz),back=smooth(.5,.97,-pz);
    const round=swell(q-l)*(1-front-back)+swell(q%2/2)*front+swell((q+1)%2/2)*back;
    const slip=.011*drift(seed+(front>.5?l>>1:l)*5.3,1.3*px+2.1*pz)+.013*(l/n-.4)*drift(seed,7);
    const out=.012*round-.012+slip;
    return [x+px*(w/2+out),y+h*v+.005*v*drift(px*1.4+seed,pz*1.7),z+pz*(d/2+out),.43+.57*smooth(0,.72,round)];
  };
  k.drape(color,40,n*5,(u,v)=>{
    const a=2*pi*u,s=Math.sin(a),c=-Math.cos(a);
    return wall(Math.sign(s)*Math.abs(s)**.3,Math.sign(c)*Math.abs(c)**.3,v);
  },'linen',2*(w+d),.18);
  // The last fold left a line across it; someone pressed the middle flat.
  const lines=[[-.47,.11,.52,.19,.0045,.03],[-.31,-.42,.12,.37,.006,.06],[.44,-.33,-.09,.41,.005,-.05]];
  const lid=(a,b)=>{
    const edge=Math.max(Math.abs(a),Math.abs(b));
    const rise=.007*(1-a**4)*(1-b**4)-.009*edge**9+creases(a*.5,b*.5,lines)+.0035*drift(a*2.4+seed,b*2.1);
    return [x+a*(w/2-.006)*(1-.03*b**6),y+h+rise+.005*drift(a*1.4+seed,b*1.7),z+b*(d/2-.006)*(1-.03*a**6),1-.22*edge**9];
  };
  k.drape(color,18,14,(u,v)=>lid(2*u-1,2*v-1),'linen',w,d);
  // Woven ends run over the fold with the cloth. Some blankets are plain.
  const pale=(color>>8&255)>150, kind=Math.floor(seed*7)%3;
  const stripes=kind===0?[]:kind===1?[[.67,.052]]:[[.58,.017],[.66,.034],[.745,.017]];
  for(const [at,wide] of stripes) k.drape(pale?0x7d5a45:0xd3bd97,3,20,(u,v)=>{
    const a=at+(u-.5)*wide*2/w;
    if(v<.7) {const p=lid(a,-.985+1.97*v/.7);p[1]+=.0022;return p;}
    const p=wall(a,1,1-(v-.7)/.3);p[2]+=.0024;return p;
  },'linen',wide,d+.08);
}

function keys(k,x,y,z) {
  k.at(x,y,z,.397,()=>{
    const loop=[];
    for(let j=0;j<=14;j++) loop.push([.042*Math.cos(j*pi/7),.004,.043*Math.sin(j*pi/7)]);
    k.line('iron',brass,loop,.003);
    for(let j=0;j<3;j++) k.at(-.028+j*.029,.005,.029,.78*(j-1),()=>{
      const c=j===0?0xa8a297:brass;
      k.ball('iron',c,0,0,.011,.034,.007,.034);
      k.beam('iron',c,0,0,.021,0,0,.098,.009,true);
      for(const a of [.077,.091]) k.box('iron',c,.007,0,a,.019,.006,.007);
    });
  });
}

export function tin(k,x,y,z,r,h,color,art,yaw=0) {
  k.cyl('iron',color,x,y+h*.5,z,r,h,1,17);
  for(const t of [.007,h-.006]) k.cyl('iron',brass,x,y+t,z,r+.002,.011,1,17,true);
  k.cyl('iron',wire,x,y+h+.001,z,r*.862,.004,1,16);
  k.cyl('iron',color,x,y+h+.004,z,r*.831,.004,1,16);
  if(art!=null) k.label(faded,x,y+h*.5,z,r+.002,h*.724,art,yaw);
  k.shade(x,z,r*3.52,r*3.54,y+.002);
}

function mending(k,x,y,z) {
  k.at(x,y,z,-.344,()=>{
    for(let i=0;i<3;i++) {
      const a=i*.083,h=.084+.016*i;
      k.cyl('linen',[0x674022,0x446966,0xb89063][i],a,h*.5,0,.031,h,1,11);
      for(const b of [.006,h]) k.cyl('oak',0xc29456,a,b,0,.037,.009,1,12);
      k.cyl('oak',wire,a,h+.005,0,.009,.002,1,8);
    }
    k.ball('linen',0x9c4a3b,.179,.051,.141,.184,.092,.134);
    for(let i=0;i<7;i++) {
      const a=.128+k.rand()*.091,b=.102+k.rand()*.078;
      k.beam('iron',brass,.17,.064,.137,a,.135,b,.0015);
      k.ball('enamel',i%2?0xd99e48:0xffedd2,a,.135,b,.009);
    }
    k.line('linen',0x528375,[[.094,.04,0],[.071,.003,.064],[.087,.003,.115],[.047,.003,.206],[-.026,.003,.174],[-.081,.003,.188]],.002);
  });
}

export function bedside(k) {
  k.panel('print',faded,.103,.635,.173,.173,.243,.174,-pi/2,k.house==='mill'?5:3);
  k.panel('print',faded,.119,.637,.176,.131,.168,-.106,-pi/2,k.house==='white'?1:0);
  mark(k,2,.122,.634,.501,.192);
  if(k.house==='farm') {
    keys(k,.487,.634,.387);
    k.shade(.535,.15,.17,.17,.632);k.scan('tonic',.535,.63,.15,-.4,{scale:.86});
    k.scan('alarm-clock',.085,.63,.4,-1.1);
  } else if(k.house==='white') mending(k,.354,.631,.086);
  else {
    tin(k,.541,.631,.102,.077,.072,0x645429);
    for(let i=0;i<3;i++) {
      const x=.333+.063*i;
      k.ball('trim',i%2?0xa5341e:0xe1cc92,x,.651,.081,.037,.034,.078);
      k.beam('oak',brass,x,.651,.036,x,.651,.135,.004);
    }
  }
}

export function onBench(k,room) {
  switch(room) {
    case 'hall':
      keys(k,1.193,.501,.286);
      k.at(1.71,0,.49,pi,()=>rag(k,.716,.497,.6,.317,.341,.306,0xc1aa82,'ticking'));
      break;
    case 'upper':
      mending(k,.823,.499,.152);
      folded(k,1.395,.499,.263,.462,.298,0xbeb197);
      k.scan('straw-hat',1.397,.562,.268,.3);
      break;
    case 'bed':
      folded(k,1.184,.499,.252,.57,.377,0x977257);
      folded(k,1.152,.566,.237,.51,.346,0xc3bea2);
      break;
  }
}

function pegRail(k,r,face,along,clothes,pitch=.312) {
  k.wall(r,face,along,0,()=>settled(k,1,()=>closeup(k,()=>{
    k.eased('oak',0x835434,2*pitch,1.931,.002,4*pitch+.129,.128,.032,.007);
    clothes.forEach((entry,i)=>{
      const [kind,color]=[entry].flat();
      if(kind) hang(k,kind,i*pitch,1.936,{color,turn:.16*Math.sin(i*2.7+along)});
      else hook(k,i*pitch,1.936);
    });
  })),.032);
}

function dominoes(k) {
  k.at(2.458,.018,4.027,.194,()=>{
    k.box('oak',0x7e4828,0,.021,.181,.331,.041,.171);
    k.panel('print',faded,0,.043,.186,.272,.141,0,-pi/2,11);
    for(const [x,z,angle,value] of [[-.29,-.12,.22,4],[-.418,.069,1.33,3],[-.296,.135,.178,1],[-.136,-.12,.018,2],[.028,-.118,.086,5],[.132,-.14,pi/2,3],[-.333,-.257,1.682,2],[.294,.169,2.142,4]]) {
      k.at(x,0,z,angle,()=>{
        k.box('enamel',0xe2cfac,0,.009,0,.14,.018,.067);
        k.box('oak',wire,0,.019,0,.002,.002,.06);
        for(const s of [-1,1]) {
          const count=s===1?value:6-value;
          for(let i=0;i<count;i++) {
            const a=i===count-1&&count%2?0:i%2===0?-.017:.017;
            k.cyl('oak',wire,.034*s+a,.019,i<2?a:-a,.005,.002,1,5);
          }
        }
      });
    }
  });
}

function notices(k,r,face,along,y=1.527) {
  k.wall(r,face,along,y,()=>{
    k.box('oak',0x986f43,0,0,0,1.218,.723,.029);
    for(const s of [-1,1]) k.box('oak',0x75462a,0,s*.346,.016,1.227,.031,.052);
    for(const [i,a,b,r,w] of [[5,-.327,.011,.102,.399],[4,.239,.042,-.082,.352],[1,-.117,.039,.166,.211],[6,.433,-.092,.102,.226],[0,.031,-.165,-.083,.201]]) {
      k.at(a,b,.02+i*.001,0,()=>{
        k.panel('print',faded,0,0,0,w,w*1.164,0,0,i);
        k.ball('iron',i%2?0xb44132:brass,0,.493*w,.007,.021);
      },0,r);
    }
  },.014);
}

function fishingRods(k) {
  for(let i=0;i<3;i++) {
    const x=.193+i*.172;
    k.at(x,0,.248,0,()=>{
      k.cyl('oak',0x986239,0,1.107,0,.018,2.211,.237,8);
      k.cyl('leather',0x694d2e,0,.187,0,.023,.367,1,10);
      k.at(0,.283,.075,0,()=>{
        k.cyl('linen',0x7a8765,0,0,0,.047,.072,1,12);
        for(const end of [-.034,.034]) k.cyl('iron',brass,0,end,0,.069,.011,1,14);
        k.line('iron',wire,[[0,-.038,0],[0,-.053,0],[.046,-.055,.029],[.046,-.077,.029]],.006);
        k.ball('varnish',wire,.046,-.081,.029,.023);
      },0,pi/2);
      k.beam('iron',wire,0,.27,0,0,.27,.083,.012);
      k.beam('linen',0x998252,0,.328,.079,0,2.207,.016,.0016);
      for(let j=0;j<5;j++) k.beam('iron',brass,0,.672+j*.373,0,0,.672+j*.373,.061-.011*j,.006);
    },-.047,-.169+i*.029);
  }
}

function schoolSlate(k,r) {
  k.wall(r,'east',4.577,1.315,()=>{
    k.box('oak',0xa87948,0,0,0,1.815,1.056,.05);
    k.box('linen',0x384540,0,0,.029,1.714,.954,.012);
    k.box('oak',0xb48142,0,-.508,.064,1.8,.053,.132);
    for(let i=0;i<3;i++) k.box('linen',[0xf5e8c7,0xbd7548,0xa8bc99][i],.361+i*.146,-.472,.094,.108,.018,.017,0,.178);
    // One more chalk tally every evening. The last group is unfinished.
    for(let i=0;i<14;i++) {
      const a=-.758+i%4*.05+.266*Math.floor(i/4);
      k.beam('linen',faded,a,.348,.039,a+.019,.166+k.rand()*.045,.039,.006);
      if(i%4===3) k.beam('linen',faded,a-.166,.194,.039,a+.039,.321,.039,.006);
    }
    const pts=[[0,.116],[.101,.079],[.128,.018],[.112,-.12],[.182,-.194],[.057,-.137],[0,-.162],[-.093,-.146],[-.157,-.198],[-.128,-.077],[-.105,.079],[0,.116]];
    for(const [x,y] of [[-.392,-.079],[.262,.046],[.451,-.233]]) {
      k.line('linen',0xc0c6b4,pts.map(([u,v])=>[x+u,y+v,.039]),.005);
      for(const a of [-.04,.04]) k.ball('linen',faded,x+a,y+.033,.042,.023,.038,.009);
    }
    k.panel('print',faded,.621,.226,.042,.297,.364,0,0,2);
    k.ball('iron',0xb23c2c,.651,.379,.049,.027);
    // The chalk still hangs on its string from the frame.
    k.ball('iron',brass,-.86,.5,.034,.014);
    k.scan('slate',-.852,.03,.075,.2,{scale:1.47});
  },.025);
}

// Stood in the corner to dry: its point on the boards, the crook at the wall.
function umbrella(k,x,z,yaw) {
  k.shade(x,z,.3,.28);
  k.at(x,.004,z,yaw,()=>k.scan('umbrella',0,0,0,.4,{rx:-.19,scale:1.04}));
}

function soapRack(k,r) {
  k.wall(r,'south',3.939,1.589,()=>{
    k.box('oak',0x9a7552,.785,0,.116,1.654,.049,.251);
    for(const x of [.142,1.443]) k.beam('oak',0x7c5a38,x,-.218,.014,x,-.024,.231,.034,true);
    tin(k,.184,.026,.121,.093,.237,0x6c634f,10);
    tin(k,.446,.026,.109,.079,.163,0x65523b,11);
    for(let i=0;i<3;i++) {
      folded(k,1.181,.027+.067*i,.125,.457,.222,i%2?0x9d7159:0xb6bfaa);
      k.soft('enamel',0xd1b784,.744,.052+.055*i,.139,.142,.057,.106,0,.12*i);
    }
    k.beam('iron',wire,.133,-.21,.175,1.435,-.21,.175,.01);
    for(let i=0;i<6;i++) k.box('oak',0xc89656,.782+.109*i,-.239,.182,.022,.113,.036,.091,.135,.263*k.rand());
  });
}

// One end of the boy's string telephone points at his train. The other
// points into the dark under the bed. The cotton falls over the rug lip.
const receiver=[[0,0],[.058,0],[.059,.009],[.058,.142],[.061,.146],[.061,.153],[.056,.154],[.054,.011],[0,.011]];
function telephone(k) {
  for(const [x,y,z,yaw] of [[2.91,.08,3.704,-.61],[3.93,.062,2.61,pi-.18]]) {
    k.at(x,y,z,yaw,()=>{
      k.shade(0,.064,.228,.313,-.06);
      k.at(0,0,0,0,()=>{
        k.turned('iron',0xb9b6a3,0,0,0,receiver,1,1,18);
        for(const h of [.008,.019,.137,.149]) k.cyl('iron',faded,0,h,0,.061,.006,1,18,true);
        k.label(0xd5a787,0,.078,0,.061,.105,8,2.726);
      },pi/2);
    });
  }
  k.line('linen',0xffdda2,[[2.91,.08,3.704],[2.948,.033,3.653],[3.053,.021,3.586],
    [3.23,.02,3.551],[3.384,.021,3.49],[3.431,.019,3.397],[3.411,.007,3.317],
    [3.343,.006,3.227],[3.335,.006,3.108],[3.41,.006,3.019],[3.608,.006,2.979],
    [3.837,.006,2.917],[3.918,.018,2.789],[3.93,.062,2.61]],.004);
}

// The toy wheels clear the player even when the plane banks over the boy's desk.
function biplane(k) {
  k.at(2.022,2.02,5.862,-2.26,()=>{
    for(const s of [-1,1]) k.beam('linen',wire,s*.17,.2+s*.036,.05,0,.958,.013,.0014);
    k.ball('iron',brass,0,.947,.013,.021);
    k.scan('biplane',0,0,0,0,{scale:1.72,rx:.063,rz:.21});
  });
}
function wallPhone(k,r) {
  k.wall(r,'east',4.112,1.479,()=>{
    k.panel('shade',0,-.01,-.01,.003,.6,.8);
    k.scan('wall-phone',.03,-.33,.158,0,{scale:1.03});
  });
}

function sewingSamples(k,r) {
  // The dress nobody came to fetch, and the tapes it was measured with.
  k.wall(r,'west',5.317,1.984,()=>{
    k.eased('varnish',walnut,0,0,.043,1.528,.127,.066,.009);
    for(const x of [-.577,-.116,.535]) {
      k.beam('varnish',walnut,x,0,.058,x,.018,.163,.019);
      k.ball('varnish',0xab7755,x,.018,.163,.054);
    }
    k.scan('dress',-.116,-1.113,.142,.09,{scale:1.04});
    for(const s of [-1,1]) k.drape(0xc8a875,4,15,(u,v)=>[.54+.032*u+s*(.022+.06*v)+.034*Math.sin(v*5),
      .021-v*(s<0?.793:.583),.158+.031*Math.cos(v*6+u*.3)],'linen',.039,.741);
  });
}

// It has not been wound since. Its hands disagree with the clock beside it.
function tallClock(k) {
  k.shade(.27,4.62,.62,1);k.shade(.27,4.62,.44,.68,.006);
  k.block(.27,1.05,4.62,.38,2.1,.6);
  k.scan('grandfather-clock',.268,0,4.62,pi/2);
}
// Between the lamp and the wall she throws the shadow of somebody standing there.
function dressForm(k) {
  k.shade(4.08,6.1,.72,.72);
  k.block(4.08,.76,6.1,.36,1.52,.34);
  k.scan('dress-form',4.08,0,6.1,pi+.42);
}
// Under the window, hood towards the stairs. The sheet has hung over it for
// eleven years and still keeps the shape of what stands below.
function pram(k) {
  k.shade(.92,4.33,1.5,.98);k.shade(.92,4.33,1.1,.66,.006);
  k.block(.92,.5,4.33,1.06,1,.6,false);
  k.at(.92,0,4.33,.13,()=>{
    for(const x of [-.33,.33]) {
      for(const z of [-.235,.235]) {
        ring(k,0x2b2724,x,.2,z,.19,.0085,{turns:22});ring(k,0x6d665c,x,.2,z,.179,.0042,{turns:22,sides:3});
        for(let i=0;i<10;i++) {const a=i*pi/5+x;k.beam('iron',0x7c746a,x,.2,z,x+.178*Math.cos(a),.2+.178*Math.sin(a),z,.0016);}
        k.ball('iron',brass,x,.2,z*1.03,.032);
        bent(k,'iron',0x35302c,[[x,.2,z*.94],[x*.94,.33,z*.94],[x*.6,.43,z*.92],[x*.25,.45,z*.92]],.0075,{step:.03});
      }
      k.beam('iron',0x35302c,x,.2,-.235,x,.2,.235,.007);
    }
    k.box('leather',0x201c1a,0,.52,0,.86,.24,.4);
    for(const z of [-.2,.2]) bent(k,'iron',0x5e564d,[[-.38,.62,z],[-.56,.84,z],[-.72,.93,z],[-.77,.93,z]],.0085,{step:.03});
    k.at(-.77,.93,0,0,()=>k.cyl('varnish',walnut,0,0,0,.0155,.43,1,12),pi/2);
    // Half lengths of the thing below, then what is left of the cloth falls.
    const L=.51,W=.265;
    k.drape(0xb9ae98,40,30,(u,v)=>{
      const s=.95*(2*u-1),t=.78*(2*v-1),x=Math.max(-L,Math.min(L,s)),z=Math.max(-W,Math.min(W,t));
      const dx=s-x,dz=t-z,out=Math.hypot(dx,dz),nx=out?dx/out:0,nz=out?dz/out:0;
      // Taut over the ribs of the hood, slack from there down to the foot end.
      const h=(x+.13)/(x<-.13?.41:.67),hood=h<0?Math.sqrt(1-h*h):(1-h)**1.7;
      const y=.72+.33*hood*(1-.42*(z/W)**2)-.035*Math.sin(pi*Math.max(0,h))*(1-(z/W)**2)+.014*crumple(s*3.1,t*3.4,7);
      // Folds start at the edge and open towards the hem.
      const round=smooth(0,.09,out),along=Math.abs(nx)>Math.abs(nz)?z*3.4+nx:x*3.4+2*nz,pleat=gather(along*1.15+.5*out,5+Math.sign(nx+2*nz));
      const reach=.034*round+(.02+.085*out)*(.5+pleat)*round;
      return [x+nx*reach,y-out*.93+.03*round+.012*drift(s*4,t*4),z+nz*reach*.72,1-.42*Math.max(0,-pleat)*round];
    },'linen',1.9,1.56);
  });
}
// Closed since the funeral. Somebody has wiped three of the keys.
function piano(k) {
  k.shade(4.58,1.98,1.2,2.1);k.shade(4.58,1.98,.76,1.6,.006);
  k.block(4.59,.63,1.98,.66,1.26,1.5);
  k.scan('piano',4.585,0,1.98,-pi/2);
  k.scan('daisy-vase',4.72,1.258,1.42,.9);
  k.scan('clock',4.73,1.258,2.05,-pi/2+.06);
  k.scan('ashtray',4.7,1.258,2.5,.2,{scale:.8});
}
// She has been turned round. She used to look at the bed. The rabbit was put
// to its lessons, the bear holds the other end of the line.
function dolls(k) {
  k.shade(1.9,.48,1.1,1.2);
  k.block(1.9,.37,.48,.66,.74,.73,false);
  k.scan('drawing-desk',1.9,0,.48,-pi/2);
  k.scan('rabbit',1.88,.36,.7,pi,{scale:.92});
  k.shade(.86,6.02,1.35,.75);
  k.block(.86,.33,6.02,1,.66,.5,false);
  k.scan('rocking-horse',.86,0,6.02,pi-.42);
  k.scan('bear',3.12,.02,3.62,.9,{scale:.85});
  k.shade(4.63,3.42,.5,.52);
  k.block(4.67,.2,3.42,.34,.4,.36,false);
  k.scan('doll',4.64,0,3.42,-pi/2+.05,{scale:1.06});
}

export function livedIn(k,r) {
  decorate(k,r);
  switch(r.id) {
    case 'kitchen':
      if(k.house==='farm') {
        notices(k,r,'west',1.037);
        umbrella(k,.27,1.312,pi/2);
        steps(k,.364,2.461,-pi/2,4);
        mark(k,14,.78,.006,2.511,1.65,1.269);
        k.at(.197,0,.296,.219,()=>{
          for(let i=0;i<5;i++) k.panel('print',faded,.271+i*.038,.009+i*.001,.281+.043*i,.322,.492,.197*i,-pi/2,i%2?4:5);
          tin(k,.251,.02,.281,.112,.21,0x435950,9);
        });
        pegRail(k,r,'east',4.778,['apron',null,'towel',null,null],.265);
      } else if(k.house==='mill') {
        steps(k,.441,2.523,-1.426,4);
        notices(k,r,'north',4.224);
      } else {
        steps(k,3.458,4.679,.196,4);
        pegRail(k,r,'east',.371,[['shirt',0x8a8f86],null,'apron',null,null]);
      }
      break;
    case 'living':
      dominoes(k);
      notices(k,r,'east',1.98,1.79);
      k.detail(()=>piano(k));
      steps(k,4.673,3.413,pi/2,3);
      k.at(3.336,0,5.876,.219,()=>{
        for(let i=0;i<4;i++) k.panel('print',faded,0,.009+i*.002,i*.074,.341,.429,.112*i,-pi/2,i%2?6:4);
        k.scan('mug',.03,.018,.2,2.1);
      });
      break;
    case 'dining':
      mark(k,15,4.398,.006,.76,1.212,1.436);
      mark(k,12,2.973,.006,5.783,2.764,.939);
      k.at(3.46,0,.684,.279,()=>{
        k.panel('print',faded,0,.01,0,.312,.413,.528,-pi/2,4);
        k.shade(0,0,.46,.46,.013);k.scan('crock',0,.012,0,.6,{scale:.88});
      });
      break;
    case 'wash':
      pegRail(k,r,'south',5.528,['overalls',['towel',0xc9c3a9],null,['shirt',0xc2bca8],['towel',0xb39a86]]);
      soapRack(k,r);
      mark(k,13,1.34,.006,1.416,2.26,.937);
      steps(k,3.546,.331,pi,4);
      break;
    case 'bed':
      if(k.house==='mill') {
        k.at(5.882,0,2.904,-pi/2,()=>fishingRods(k));
        k.panel('print',faded,4.337,.007,1.241,.304,.211,.447,-pi/2,5);
      } else if(k.house==='white') {
        pegRail(k,r,'south',5.71,['dress',null,['towel',0xc3c9b6],null,null],.226);
      } else {
        pegRail(k,r,'east',4.619,['overalls',null,['shirt',0x9a8a76],null,null]);
      }
      break;
    case 'net':
      // The wet bundle between the rope coils and the pail.
      k.scan('net',3.13,.002,.63,.28,{scale:.93});
      steps(k,4.665,2.418,pi/2,4);
      k.detail(()=>{
        k.at(.42,.01,.2,.35,()=>k.scan('oar',0,0,0,0,{rx:-.05,rz:.13}));
        k.wall(r,'north',1.13,1.29,()=>{k.panel('shade',0,0,.28,.004,.62,.8);k.scan('deer-trophy',0,0,.209,0);});
      });
      break;
    case 'hall':
      steps(k,2.453,.361,pi,5);
      k.detail(()=>{wallPhone(k,r);tallClock(k);umbrella(k,1.31,.27,0);});
      break;
    case 'landing':k.detail(()=>pram(k));break;
    case 'bath': {
      const north=k.house==='farm';
      const x=north?3.87:2.092,z=north?1.55:3.438;
      mark(k,13,x,.006,z,1.46,.718,north?-.137:.229);
      k.detail(()=>steps(k,x-.14,z,north?-.16:pi-.157,3));
      break;
    }
    case 'sew':k.detail(()=>{sewingSamples(k,r);dressForm(k);});break;
    case 'child':
      k.detail(()=>{biplane(k);dolls(k);});
      telephone(k);
      schoolSlate(k,r);
      notices(k,r,'south',2.107);
      k.wall(r,'west',2.691,2.403,()=>{
        for(const x of [0,2.367]) k.beam('iron',brass,x,x?.027:0,-.008,x,x?.027:0,.036,.009);
        k.line('linen',faded,[[0,0,0],[.56,-.156,0],[1.228,-.212,0],[1.893,-.122,0],[2.367,.027,0]],.005);
        for(let i=0;i<7;i++) {
          const a=.147+.349*i,y=.009-.216*Math.sin(pi*a/2.367);
          k.drape([0x975234,0xb68436,0x476057][i%3],5,3,(u,v)=>[a+(u-.5)*.278*(1-v),y-v*.372,.013+.026*Math.sin(v*4+u*6)],'linen',.28,.37);
        }
      },.02);
      // His blocks are back in their box. He did not put them there.
      settled(k,32,()=>{
        k.shade(4.46,6.42,1.2,1.3);k.shade(4.46,6.42,.86,.94,.006);
        k.block(4.46,.225,6.42,.8,.45,.88,false);
        k.scan('toy-chest',4.46,0,6.42,-.2);
      });
      break;
  }
}
