import {chair, rattle, books} from './family.js';
import {flask} from './heirlooms.js';
import {plant,porchFern} from './foliage.js';
import {basket, bucket, net, rope} from './stable.js';
import {bicycle} from './bicycle.js';

const pi=Math.PI, oak=0xa07242, leather=0x563922, brass=0xb48448, ceramic=0xe6d5ac;

const bezel=[[.281,.094],[.271,.117],[.256,.126],[.251,.134],[.241,.131],[.239,.119]];
// The hands have stopped at 6:17. The missing second hand is resting on the sill.
export function clock(k) {
  k.at(0,0,0,0,()=>{
    k.cyl('oak',0x9d714f,0,.052,0,.306,.092,1,36);
    k.cyl('iron',brass,0,.099,0,.278,.029,1,36);
    k.turned('iron',0xc99e55,0,0,0,bezel,1,1,36);
    k.cyl('enamel',ceramic,0,.116,0,.243,.013,1,36);
  },pi/2);
  for(let i=1;i<60;i++) if(i%5) {
    k.at(0,0,.124,0,()=>k.panel('iron',leather,0,.224,0,.0038,.013),0,i*pi/30);
  }
  for(const x of [-.092,.092]) k.ball('iron',0x443121,x,-.056,.124,.017,.017,.009);
  for(let i=0;i<12;i++) {
    const angle=i*pi/6;
    k.box('iron',leather,.203*Math.sin(angle),.203*Math.cos(angle),.127,i%3===0?.021:.012,.033,.008,0,0,-angle);
  }
  k.beam('iron',leather,0,0,.137,-.021,-.127,.137,.018,true);
  k.beam('iron',leather,0,0,.146,.181,-.041,.146,.012,true);
  k.ball('iron',brass,0,0,.152,.049);
  k.box('oak',oak,0,-.346,.086,.59,.027,.169);
  k.box('iron',0x952d18,.041,-.328,.104,.196,.009,.007,0,.248);
}

export function shelf(k,pantry) {
  const w=pantry?1.819:1.42;
  for(const y of [0,.417]) k.box('oak',oak,w/2,y,.138,w+.098,.046,.288);
  for(const x of [.032,w-.032]) {
    k.box('oak',oak,x,.181,.132,.054,.719,.284);
    k.beam('oak',oak,x,-.244,.027,x,-.029,.241,.056,true);
  }
  if(pantry) {
    for(let i=0;i<8;i++) {
      const x=.176+i*.202,h=.172+k.rand()*.146;
      const y=i===3||i===5?.441:.024;
      const c=i%3===0?0x51634b:i%3===1?0x87452b:0x955829;
      k.cyl('enamel',c,x,y+h/2,.141,.076,h,1,13);
      k.cyl('glass',0xc6d19c,x,y+h/2,.141,.081,h+.01,1,13,true);
      k.cyl('iron',brass,x,y+h+.012,.141,.082,.024);
      k.label(ceramic,x,y+h*.48,.141,.083,.127,8+i%4,.183*Math.sin(i*4));
      if(i===1||i===4||i===6) {
        k.drape(i===6?0xbb7164:0xe7d8ba,18,4,(u,v)=>{
          const a=u*2*pi,r=.067+v*(.038+.008*Math.cos(11*a));
          return [x+r*Math.cos(a),y+h+.032-.071*v*v+.008*Math.sin(9*a),.141+r*Math.sin(a)];
        },'ticking',.491,.097);
        k.cyl('ticking',0xf2cc9d,x,y+h+.029,.141,.076,.009,1,14);
      }
    }
    flask(k,.819,.024,.144,0x4f4722,.852);
    if(k.house==='mill') {
      for(let i=0;i<5;i++) {
        const x=.158+i*.163,y=-.213-.056*Math.sin(i*1.367);
        k.beam('linen',0xae906e,x,-.019,.241,x,y,.241,.004);
        k.cyl('iron',brass,x,-.024,.236,.017,.043);
        k.ball('enamel',0xba3c22,x,y,.241,.066,.098,.066);
        k.cyl('enamel',ceramic,x,y,.241,.032,.028);
        k.cyl('oak',leather,x,y-.057,.241,.012,.061);
      }
    } else plant(k,.976,.441,.145,.646);
    for(let i=0;i<4;i++) k.cyl('enamel',ceramic,.288,.473+i*.037,.144,.089,.046,1.34);
    k.panel('album',ceramic,1.519,.632,.142,.259,.321,0,-.159,k.house==='mill'?11:4);
    k.box('varnish',leather,1.519,.628,.116,.307,.362,.027,-.159);
  } else {
    k.at(.098,.026,-.071,0,()=>books(k,5));
    k.at(.834,.441,-.071,0,()=>books(k,3));
    for(let i=0;i<7;i++) {
      const x=.629+i*.091,h=.23+k.rand()*.141;
      k.box('linen',[0x58432c,0x703428,0x365050][i%3],x,.027+h/2,.102,.087,h,.153);
      k.box('iron',brass,x,h-.046,.184,.082,.032,.008);
    }
    k.panel('album',ceramic,.309,.601,.112,.248,.321,0,-.093,1);
    k.box('varnish',leather,.309,.607,.091,.29,.351,.025,-.093);
    plant(k,.649,.44,.141,.628);
  }
}

export function train(k) {
  for(let i=0;i<3;i++) {
    const a=i*.417;
    k.at(a,0,.055*i*i,-i*.26,()=>{
      k.shade(0,0,.593,.411,.017);
      k.box('oak',0x814129,0,.111,0,.403,.072,.213);
      for(const s of [-1,1]) for(const j of [-1,1]) {
        k.at(s*.121,.074,j*.108,0,()=>k.cyl('oak',0x35302a,0,0,0,.063,.034,1,9),pi/2);
        k.ball('iron',brass,s*.121,.074,j*.135,.037);
      }
      if(i===0) {
        k.at(-.064,.209,0,0,()=>k.cyl('oak',0x284946,0,0,0,.084,.257,1,10),0,pi/2);
        k.cyl('oak',leather,-.142,.324,0,.024,.115,1.72,9);
        k.box('oak',0xab3821,.111,.227,0,.135,.214,.18);
        k.box('oak',0x333832,.111,.345,0,.169,.025,.214);
      } else {
        k.box('oak',i===1?0x466962:0xc49c45,0,.187,0,.361,.12,.181);
        for(let j=-1;j<=1;j++) k.box('oak',0x343833,j*.107,.196,.096,.066,.064,.017);
      }
    });
  }
}

export function harness(k,stall=false) {
  k.box('oak',oak,.445,1.955,.024,.939,.12,.068);
  // The stall boards stop at chest height; carry the rack up to the beam.
  for(const x of [.084,.804]) k.box('oak',leather,x,stall?2.276:1.696,-.043,.096,stall?1.864:.704,.103);
  for(const x of [.169,.622]) {
    k.beam('iron',0x453a2a,x,1.962,.042,x,2.015,.192,.023);
    const points=[];
    for(let i=0;i<=18;i++) {
      const a=pi*i/9;
      const fall=(1-Math.cos(a))*.5;
      points.push([x+.137*Math.sin(a)+.058*fall,1.962-(x>.3?1.164:1.283)*fall,.148+.046*Math.cos(a*2+x*3)]);
    }
    k.line('leather',leather,points,.031,true);
    k.line('leather',0x794831,[[x,1.968,.168],[x+.187,1.356,.18],[x-.134,1.321,.165],[x+.073,.906,.167]],.028,true);
    for(const y of [1.376,.853]) {
      k.box('iron',brass,x+.043,y,.183,.081,.099,.033);
      k.box('oak',leather,x+.043,y,.208,.052,.071,.014);
    }
  }
  rattle(k,'chain',.44,1.089,.271,.621);
}

function fern(k,x,z,hang) {
  const y=hang?1.741:.01;
  if(hang) {
    for(const s of [-1,1]) k.beam('iron',leather,x+s*.174,y+.274,z,x,2.525,z,.009);
  } else {
    k.shade(x,z,.986,.984);
    k.block(x,.231,z,.365,.447,.358);
  }
  porchFern(k,x,y,z,hang);
}

const churn=[[0,0],[.181,0],[.195,.036],[.187,.077],[.181,.463],[.171,.516],[.103,.593],[.095,.634],[.112,.671],[.087,.68],[.081,.632]];
const bottle=[[0,0],[.051,0],[.057,.011],[.052,.174],[.046,.193],[.021,.214],[.02,.281],[.024,.287],[.024,.298],[.016,.301],[.016,.277]];

function milkCan(k,x,z,scale) {
  k.shade(x,z,.776,.821);
  k.block(x,.33*scale,z,.34*scale,.66*scale,.34*scale);
  k.turned('iron',0xb4b8b0,x,0,z,churn,scale,scale);
  for(const y of [.073,.427,.477,.626]) {
    k.cyl('iron',0x6f756d,x,y*scale,z,(y>.51?.108:.191)*scale,.026*scale,1,24,true);
  }
  for(const s of [-1,1]) {
    const a=x+s*.175*scale;
    k.line('iron',leather,[[a,.474*scale,z],[a+s*.067,.531*scale,z],[a+s*.062,.602*scale,z],[a,.612*scale,z],[x+s*.11,.558*scale,z]],.014);
  }
  k.cyl('iron',0x635d52,x,.68*scale,z,.119*scale,.044,.53,18);
  k.ball('iron',brass,x,.709*scale,z,.076,.041,.076);
}

function porchTable(k) {
  k.at(-.864,0,4.712,.084,()=>{
    k.block(0,.351,0,.481,.688,.52,false);
    k.shade(0,0,.876,.879);
    k.cyl('trim',0xb6a476,0,.661,0,.308,.049,1,20);
    k.cyl('oak',0x73523d,0,.599,0,.246,.086,.964,16);
    for(const s of [-1,1]) for(const t of [-1,1]) {
      k.beam('trim',0xc3b48c,s*.196,.013,t*.158,s*.131,.587,t*.132,.046,true);
    }
    k.panel('print',0xede0c1,0,.687,.052,.321,.257,.28,-Math.PI/2,4);
    k.turned('enamel',0x395e52,.077,.686,-.139,bottle);
    k.turned('enamel',0x554632,.133,.686,.051,bottle);
    k.cyl('iron',0x927955,.133,.952,.051,.021,.054);
    k.cyl('iron',0x917d53,-.18,.706,-.001,.062,.043,1,16);
    k.box('linen',ceramic,-.161,.736,-.028,.098,.008,.009,0,.513);
    rattle(k,'glass',-.123,.682,.061,.542);
  });
}

function laundry(k) {
  // Pegs follow a sagging wire. A sleeve trails beyond the bottoms of the two towels.
  const line=u=>[-1.852+.032*Math.sin(pi*u),2.193-.184*Math.sin(pi*u),.232+2.424*u];
  k.line('iron',0x6c6453,Array.from({length:15},(_,j)=>line(j/14)),.006);
  for(const [start,width,len,m,c] of [[.054,.214,.817,'ticking',0xcac5a9],[.339,.271,.994,'linen',0xc7d2ca],[.697,.253,.706,'ticking',0xe7d09d]]) {
    const cloth=(u,v)=>{
      const [x,y,z]=line(start+u*width);
      return [x+.039*Math.sin(20*u+v)+.127*v*v,y-v*len+.029*Math.sin(18*u)*v,z+.061*Math.cos(5*v)*v];
    };
    k.drape(c,21,8,cloth,m,width*2.42,len);
    for(const u of [.076,.889]) k.box('oak',oak,...cloth(u,0),.023,.105,.014,.138,.088,.06);
  }
  for(const u of [0,1]) {
    const [,y,z]=line(u);
    k.beam('iron',leather,-1.852,y,z,-1.852,2.674,z,.012);
  }
}

function rocker(k,x,z,angle) {
  chair(k,x,z,angle,true);
  k.at(x,0,z,angle,()=>{
    for(const s of [-1,1]) {
      const a=s*.286;
      k.line('oak',0x804828,[[a,.106,-.521],[a,.041,-.338],[a,.021,-.167],[a,.021,.223],[a,.048,.397],[a,.099,.497]],.043,true);
      k.beam('trim',0xb78559,a,.728,-.209,a,1.25,-.329,.029);
      k.ball('oak',oak,a,1.271,-.329,.084);
    }
    k.box('cane',0xd3ba93,0,1.092,-.286,.524,.259,.034,-.157);
    k.box('oak',oak,0,1.241,-.327,.596,.063,.051,-.167);
    k.drape(0xc3ac7d,19,13,(u,v)=>[.069+.264*u+.032*v,1.253-.722*v+.034*Math.cos(6*u),-.301+.032*Math.sin(16*u+v)+.279*v],'ticking',.327,.726);
  });
}

// Folded-sheet outdoor letter box. A circular is keeping the lid ajar.
function mail(k) {
  const green=0x3c5048;
  k.at(-.095,1.274,6.763,-pi/2,()=>{
    k.panel('shade',0,0,-.038,.003,.697,.482);
    k.eased('iron',green,0,0,.075,.416,.257,.142,.012);
    k.box('iron',leather,0,.128,.077,.387,.009,.128);
    k.at(-.053,.149,.103,0,()=>{
      k.box('linen',ceramic,0,0,0,.229,.132,.013);
      k.panel('print',0xffebcb,0,0,.008,.226,.129,0,0,4);
    },-.184,-.089);
    k.eased('iron',0x456256,0,.204,.097,.439,.022,.209,.005,-.777);
    k.box('iron',brass,0,.039,.154,.135,.055,.013);
    k.panel('linen',0xc1a177,0,.039,.162,.117,.04);
    for(const x of [-.053,.053]) k.ball('iron',leather,x,.039,.163,.005);
    for(const s of [-1,1]) {
      k.ball('iron',brass,s*.174,.084,.146,.014);
      k.line('iron',green,[[s*.137,-.104,.029],[s*.137,-.23,.031],[s*.137,-.253,.082],[s*.137,-.243,.132],[s*.137,-.186,.141]],.011);
    }
    k.at(-.021,-.193,.086,.042,()=>{
      k.cyl('linen',0xebdab5,0,0,0,.049,.428,1,14,true);
      k.cyl('iron',leather,0,0,0,.045,.411,1,14);
      k.label(0xffecc6,0,0,0,.05,.415,4);
      for(const y of [-.067,-.061]) k.cyl('linen',0x866232,0,y,0,.051,.006,1,14,true);
    },0,pi/2);
    k.eased('iron',brass,.462,.018,.019,.067,.124,.023,.006);
    k.ball('iron',leather,.462,.016,.034,.047,.047,.011);
    k.ball('enamel',ceramic,.462,.016,.043,.03,.03,.014);
  });
}

export function porchLife(k) {
  if(k.house==='farm') {
    k.detail(()=>{
      k.at(-2.895,-k.base,9.948,-pi/2,()=>bicycle(k),-.131);
      mail(k);
    });
    rocker(k,-.852,5.541,-1.342);
    rocker(k,-.773,3.945,-1.709);
    porchTable(k);laundry(k);
    milkCan(k,-.414,6.521,1.093);milkCan(k,-.727,6.868,.803);
    milkCan(k,-.519,11.093,.948);
    k.box('cane',0xaf8752,-.551,.013,7.986,.813,.027,1.209);
    for(const x of [-.902,-.212]) k.box('linen',0x44342a,x,.03,7.986,.018,.005,1.104);
    fern(k,-2.073,5.93,true);fern(k,-2.117,9.833,true);
    fern(k,-1.907,11.417,false);fern(k,10.74,13.56,false);
    chair(k,8.618,12.508,.406,true);
    for(let i=0;i<6;i++) {
      const x=-1.923+i*.055,y=2.036+.087*Math.cos(i*.781);
      k.cyl('iron',leather,x,2.329,6.485,.004,.542);
      k.cyl('iron',brass,x,y,6.485,.017,.396,.981,7);
    }
    rattle(k,'chain',-1.847,1.737,6.485,.565);
  } else if(k.house==='white') {
    fern(k,1.815,10.574,true);fern(k,5.251,10.623,false);
    chair(k,7.543,9.516,.236,true);
    k.at(11.485,0,9.056,pi/2,()=>laundry(k));
    k.at(9.384,0,9.527,0,()=>basket(k,true));
    k.at(10.199,0,9.386,0,()=>bucket(k));
    k.box('oak',oak,10.904,.642,9.445,.491,1.363,.064,-.427);
    k.box('tin',0xa7ae9f,10.904,.639,9.489,.41,.866,.039,-.427);
    milkCan(k,1.227,9.599,1);
  } else if(k.house==='mill') {
    fern(k,-1.637,4.45,false);
    chair(k,-.612,7.969,-1.721,true);
    k.at(-.074,0,1.42,-pi/2,()=>net(k));
    k.at(-1.111,0,4.522,0,()=>rope(k));
    k.at(-.639,0,5.173,0,()=>bucket(k));
    for(const s of [-1,1]) {
      k.beam('oak',oak,-.163,.149,5.245,-.181,2.293,4.814+s*.287,.021);
      k.box('trim',s===1?0xb1462a:0x536c6b,-.181,.496,5.17,.057,.788,.128,-.192+s*.109);
    }
  }
}
