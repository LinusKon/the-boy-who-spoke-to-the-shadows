import {anchor,chair,desk,rattle} from './family.js';
import {mark,rag,tin} from './belongings.js';
import {flask} from './heirlooms.js';
import {wallDepth} from './kit.js';

const pi=Math.PI, ivory=0xf3e5c9, teal=0x467369, steel=0x978f7e, soot=0x322d26, blue=0x284866;

const porcelain=[[0,0],[.434,0],[.512,.038],[.648,.09],[.831,.241],[.995,.454],[1,.485],[.964,.503],[.924,.483],[.813,.315],[.627,.159],[.51,.124],[0,.124]];
const rim=[[.968,.44],[1.004,.454],[1.008,.484],[.997,.501],[.971,.509],[.964,.502]];
const cup=[[0,.035],[.58,.035],[.62,0],[.767,0],[.771,.031],[.859,.048],[.923,.095],[.938,.154],
  [.974,.945],[.997,.962],[1,.984],[.978,1],[.937,1],[.91,.98],[.905,.947],[.859,.151],[.81,.102],[.733,.083],[0,.083]];
const apple=[[0,.013],[.02,.002],[.035,.01],[.049,.034],[.054,.057],[.053,.074],[.044,.091],[.029,.098],[.017,.094],[.008,.084],[0,.083]];
const pear=[[0,.011],[.018,.002],[.038,.009],[.051,.029],[.052,.052],[.038,.081],[.024,.107],[.019,.129],[.011,.135],[0,.131]];
const pedestal=[[0,0],[.102,0],[.112,.009],[.109,.019],[.066,.026],[.049,.039],[.066,.057],[.077,.059]];
const waterGlass=[[0,0],[.043,0],[.048,.012],[.053,.152],[.052,.159],[.049,.159],[.043,.016],[0,.016]];
const salt=[[0,0],[.034,0],[.041,.008],[.041,.071],[.023,.093],[.023,.1],[0,.104]];

function centerpiece(k,x,z) {
  k.at(x,.795,z,.135,()=>{
    k.panel('linen',0xa19a79,0,0,0,.518,.53,0,-pi/2);
    k.shade(0,0,.343,.326,.002);
    k.turned('enamel',ivory,0,0,0,pedestal,1,1,24);
    k.cyl('enamel',blue,0,.014,0,.112,.008,1,24,true);
    bowl(k,0,.052,0,.224,ivory);
    for(const y of [.111,.122]) k.cyl('enamel',blue,0,y,0,y===.111?.191:.198,.005,1.019,28,true);
    for(let j=0;j<14;j++) {
      const angle=j*pi/7;
      k.at(0,0,0,angle,()=>{
        k.ball('enamel',blue,0,.136,.209,.023,.014,.009);
        for(const s of [-1,1]) k.box('enamel',teal,s*.019,.14,.207,.023,.005,.007,-.584,0,s*.431);
      });
    }
    // A dark first layer under the footed bowl's rim, then the ripest fruit.
    const contents=[[-.023,.083,.004,0x77432b],[-.132,.102,.002,0x812619],[.112,.108,.029,0x862d20],
      [.064,.111,-.094,0xb97f38],[-.061,.103,-.102,0x913e23],[-.074,.108,.105,0xb7a453],[.047,.108,.119,0x732a20],
      [-.076,.18,-.011,0x992d24],[.023,.177,.049,0xbd9438],[.047,.176,-.06,0x99ab52],[.014,.245,-.032,0x912b20]];
    contents.forEach(([a,b,c,color],j)=>{
      const longer=j===4||j===8||j===9;
      const h=longer?.133:.085;
      k.at(a,b,c,j*2.4,()=>{
        k.turned('peel',color,0,0,0,longer?pear:apple,1-.059*(j%3),1,16);
        k.line('varnish',soot,[[0,h-.006,0],[.003,h+.013,0],[.012,h+.035,.005]],.0035);
        if(j%3!==0) k.drape(j%2?0x77934d:0x466237,4,7,(u,v)=>[.003+v*.069,h+.021+.013*Math.sin(pi*v)-.025*v*v+Math.abs(u-.5)*.012,(u-.5)*.036*Math.sin(v*pi)],'foliage');
      },.321*Math.sin(j*3.516),.44*Math.cos(j*4.29));
    });
  });
}

// Caught on the levee. Local X from the nose to the tail, +Z towards the viewer.
const catchProfile=[[0,-.254],[.026,-.242],[.063,-.183],[.086,-.118],[.088,-.038],[.071,.047],[.047,.125],[.023,.19],[0,.201]];
function bass(k) {
  k.at(0,0,0,0,()=>k.turned('enamel',0x708476,0,0,0,catchProfile,1,1,16),0,-pi/2);
  for(const [x,y,w,h] of [[.181,.001,.111,.169],[-.047,.068,.131,.099],[.006,-.061,.072,-.064]]) {
    k.drape(0x646336,6,4,(u,v)=>x>0?[x+w*v-.046*Math.sin(u*pi)*v,(u-.5)*(.035+h*v),0]:
      [x+w*(u-.5)+.059*v,y+h*v*(1-.69*u),0],'linen',.138,.112);
  }
  k.ball('enamel',0xd0b579,-.176,.021,.067,.031);
  k.ball('enamel',0x12110e,-.177,.021,.078,.021);
  k.line('iron',soot,[[-.249,-.006,.026],[-.211,-.017,.045],[-.187,-.018,.064]],.004);
  for(let j=0;j<9;j++) {
    const x=-.116+.031*j, radius=.091-.047*(j/8)**2;
    k.ball('enamel',j%2?0x404936:0x53603d,x,.009,radius-.009,.032,.034-.017*k.rand(),.019);
    k.ball('enamel',0xc1b380,x,-.027,radius-.006,.013,.009,.009);
  }
}
function fishSupper(k) {
  k.at(.745,.799,.686,-.228,()=>{
    k.shade(.031,0,.934,.473,.001);
    k.soft('enamel',0x385d66,0,.016,0,.73,.032,.357);
    k.soft('enamel',ivory,0,.031,0,.699,.032,.322);
    k.at(-.013,.133,.022,.096,()=>bass(k),-pi/2);
    for(let j=0;j<4;j++) {
      const x=.093+j*.036,z=-.108;
      k.cyl('peel',0xe7b425,x,.059+j*.009,z,.049,.016,1,14);
      k.cyl('enamel',0xf7dd88,x,.068+j*.009,z,.044,.003,1,14);
      for(let t=0;t<4;t++) k.box('enamel',ivory,x,.07+j*.009,z,.083,.002,.002,0,t*pi/4);
    }
  });
}
function placeSetting(k) {
  k.at(1.29,.793,.804,-.113,()=>{
    k.panel('linen',0xb8a58b,0,0,0,.475,.441,0,-pi/2);
    for(const s of [-1,1]) {
      const a=s*.183;
      k.box('iron',steel,a,.011,.015,.013,.008,.198);
      k.box('varnish',0x8c4d32,a,.015,.063,.024,.014,.123);
      if(s===1) k.box('iron',0xb8b6aa,a,.013,-.091,.023,.006,.118);
      else {
        k.box('iron',steel,a,.011,-.077,.036,.008,.027);
        for(let j=0;j<4;j++) k.box('iron',steel,a-.016+j*.01,.013,-.11,.004,.005,.057,.086);
      }
    }
  });
  k.at(.831,.79,.221,0,()=>{
    k.shade(0,0,.387,.365,-.001);
    k.cyl('varnish',0xa77c4b,0,.009,0,.133,.018,1,24);
    for(const t of [-1,1]) {
      k.turned('enamel',t>0?ivory:0x694732,t*.054,.018,0,salt,1,1,12);
      k.cyl('iron',steel,t*.054,.125,0,.027,.024,1,12);
      for(let j=0;j<5;j++) k.cyl('iron',soot,t*.054+.014*Math.cos(j*1.257),.138,.014*Math.sin(j*1.257),.002,.002,1,4);
    }
  });
  const a=1.603,z=.557;
  k.shade(a,z,.195,.172,.791);
  k.turned('glass',0xe8ece9,a,.789,z,waterGlass,1,1,20);
  k.cyl('enamel',0x854221,a,.854,z,.044,.092,1.086,20);
  k.cyl('enamel',0xc9aa6a,a,.946,z,.052,.004,1,20,true);
  flask(k,.585,.79,.156,0x72743d,.938,-2.66);
}
function bowl(k,x,y,z,r,color) {
  k.shade(x,z,r*2.38,r*2.38,y+.003);
  k.turned('enamel',color,x,y,z,porcelain,r,r,32);
  k.turned('enamel',teal,x,y,z,rim,r,r,32);
}
function mug(k,x,y,z,c,empty=false) {
  k.turned('enamel',c,x,y,z,cup,.063,.139);
  const stripe=c===ivory?teal:ivory;
  k.cyl('enamel',stripe,x,y+.129,z,.0616,.003,1,24,true);
  k.cyl('enamel',stripe,x,y+.123,z,.0615,.001,1,24,true);
  if(!empty) {
    k.cyl('enamel',0x362015,x,y+.113,z,.057,.003,1,24);
    k.cyl('enamel',0x825038,x,y+.115,z,.0555,.002,1,24,true);
    k.shade(x,z,.235,.215,y+.003);
  }
  k.drape(c,8,14,(u,v)=>{
    const a=pi*(v-.5),r=.0095*Math.cos(u*2*pi);
    return [x+.056+(.051+r)*Math.cos(a),y+.079+(.039+r)*Math.sin(a),z+.009*Math.sin(u*2*pi)];
  },'enamel',.059,.147);
  if(empty) for(const a of [2.7,2.784]) k.ball('iron',soot,x+.061*Math.cos(a),y+.138,z+.06*Math.sin(a),.006,.006,.008);
}
function jar(k,x,y,z,i=0) {
  k.cyl('enamel',i%2?0x995739:0x475d43,x,y+.142,z,.091,.278,1,16);
  k.cyl('iron',steel,x,y+.297,z,.094,.039);
  k.label(ivory,x,y+.143,z,.093,.146,8+i%4,.154);
}
export function bottles(k) {
  k.block(.383,.283,.25,.761,.56,.5,false);
  k.shade(.394,.269,1.22,.889);
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
    const x=.154+.23*i,z=.146+.196*j;
    k.cyl('enamel',0x344329,x,.217,z,.078,.411);
    k.cyl('enamel',0x3e5131,x,.45,z,.078,.062,.417);
    k.cyl('enamel',0x3b4627,x,.525,z,.032,.096);
    k.cyl('iron',steel,x,.585,z,.036,.033);
  }
  for(const y of [.063,.235]) for(const side of [-1,1]) {
    k.box('oak',0xc39558,.391,y,.255+side*.237,.766,.119,.037);
    k.box('oak',0xb1804e,.387+side*.361,y,.256,.033,.117,.451);
  }
  rattle(k,'glass',.384,.212,.483);
}
function crumbs(k,x,y,z,w,d,n) {
  for(let i=0;i<n;i++) {
    const r=.003+k.rand()**3*.017;
    const color=[0xcd9855,0x9f6635,0x754225,0xc59259][i%4];
    k.box('linen',color,x+(k.rand()-.5)*w,y+r*.213,z+(k.rand()-.5)*d,r,r*.517,r*.758,.19,k.rand()*pi,.169);
  }
}

function tipped(k,x,z) {
  k.at(x,.854,z,.714,()=>mug(k,0,0,0,blue,true),pi/2);
  k.shade(x+.061,z+.043,.28,.316,.794);
  mark(k,3,x+.135,.793,z+.126,.362,.218,.141);
}

function brokenBread(k,x,z) {
  k.at(x,.81,z,.387,()=>{
    k.soft('linen',0xa66c32,0,.021,0,.139,.035,.143);
    k.soft('linen',0xe2be7d,0,.028,0,.125,.035,.127);
    k.box('enamel',0xd9ad57,-.009,.048,0,.081,.007,.053,0,-.215);
    crumbs(k,0,.049,0,.104,.107,10);
  });
}

function scuffedTop(k) {
  for(let i=0;i<13;i++) {
    const x=.217+k.rand()*1.349,z=.119+k.rand()*.869;
    mark(k,4+i%4,x,.789,z,.198+k.rand()*.381,.082+k.rand()*.139,(k.rand()-.5)*.971);
  }
  mark(k,0,.264,.79,.416,.263);
  mark(k,2,.608,.79,.346,.215);
  mark(k,1,1.58,.79,.915,.263);
  mark(k,14,1.366,.79,.791,.649,.489);
  crumbs(k,1.474,.791,.702,.426,.244,39);
  crumbs(k,.442,.791,.196,.529,.217,21);
  for(const z of [-.018,1.138]) for(let i=0;i<24;i++) {
    const x=.041+1.697*k.rand(),w=.005+k.rand()**3*.047;
    k.box('iron',i%3===0?soot:0x9c632e,x,.763+k.rand()*.014,z,w,.006,.003,.07,0,.186);
  }
}

export function table(k,dining=false) {
  desk(k,1.78,1.12,.779,dining?0x75442b:0xa29773);
  k.eased('maple',dining?0xa0653d:0xc4a880,.89,.768,.56,1.792,.038,1.133,.009);
  scuffedTop(k);
  for(const z of [-.011,1.131]) {
    k.box('iron',steel,.89,.762,z,1.804,.028,.011);
    for(const x of [.112,.672,1.109,1.671]) k.ball('iron',soot,x,.762,z,.012);
  }
  for(const x of [-.012,1.792]) k.box('iron',steel,x,.762,.56,.009,.028,1.155);
  chair(k,.457,-.194,.103);chair(k,1.268,1.303,pi-.102);
  if(k.house!=='farm'||dining) chair(k,-.169,.613,pi/2+.157);
  chair(k,1.979,.544,-pi/2+.139);
  if(dining) {
    // A family runner, wrinkled on both drop ends. The wood is bare at each place setting.
    k.drape(0xcdb791,18,26,(u,v)=>[.652+u*.39+.009*Math.cos(v*9),.802+.008*Math.sin(18*u+v)+.006*Math.cos(v*31+u*8),1.151*v-.017],'ticking',.39,1.153);
    for(const z of [-.02,1.148]) k.drape(0xd6b88f,18,9,(u,v)=>[.651+u*.39+.018*v,.808-.273*v+.022*Math.sin(8*u)*v,z+(z>0?1:-1)*(.017+v*.019*Math.cos(u*26))],'ticking',.39,.272);
    tin(k,.164,.788,.923,.102,.206,0x525842,8);
    tin(k,.37,.788,.926,.065,.095,0x913923,9);
    tipped(k,.369,.535);
    brokenBread(k,.417,.234);
    crumbs(k,.294,.79,.451,.431,.155,24);
    k.at(1.548,0,.976,pi,()=>mug(k,0,.788,0,ivory));
    k.panel('print',0xf0dabb,1.252,.792,.253,.272,.309,.22,-pi/2,6);
    k.panel('print',0xf3ddbc,1.193,.794,.191,.155,.179,-.066,-pi/2,2);
    for(const [x,z] of [[.417,.234],[1.249,.882],[1.513,.426]]) {
      bowl(k,x,.791,z,.166,ivory);
      k.box('iron',steel,x-.195,.799,z,.022,.012,.186);
      k.ball('iron',steel,x-.195,.808,z-.111,.046,.025,.077);
    }
    k.ball('enamel',teal,.815,.944,.586,.189,.276,.189);
    k.cyl('enamel',teal,.815,1.081,.586,.051,.106);
    for(let i=0;i<11;i++) {
      const a=.815+k.rand()*.32-.16,b=.586+k.rand()*.256-.128,h=1.225+k.rand()*.215;
      k.beam('linen',0x637339,.815,1.094,.586,a,h,b,.004);
      k.drape(0x697236,4,7,(u,v)=>[.815+(a-.815)*.48+.106*v*(i%2?1:-1),1.094+(h-1.094)*.48+.047*Math.sin(v*pi)+.014*Math.abs(u-.5),.586+(b-.586)*.48+(u-.5)*.046*Math.sin(v*pi)],'foliage');
      k.ball('linen',0x724628,a,h,b,.032,.026,.032);
      for(let j=0;j<6;j++) {
        const t=j*pi/3+i;
        k.panel('linen',i%2?0xc29d41:ivory,a+.022*Math.cos(t),h+.007,b+.022*Math.sin(t),.033,.031,-t,-1.03);
      }
    }
  } else {
    if(k.house==='mill') k.panel('print',ivory,.464,.792,.547,.674,.535,.163,-pi/2,5);
    anchor(k,'cord',1.11,.787,.292);anchor(k,'can',1.507,.787,.304);
    if(k.house==='mill') fishSupper(k);
    else centerpiece(k,.812,.656);
    placeSetting(k);
    bowl(k,1.311,.795,.819,.139,ivory);
    k.at(.303,.793,.442,-1.812,()=>mug(k,0,0,0,blue));
    brokenBread(k,1.316,.818);
    if(k.house==='farm') {
      tin(k,.176,.788,.158,.093,.228,0x784736,9,-2.36);
      tin(k,.379,.788,.152,.071,.119,0x596349,8,2.958);
      // A work shirt left over the back of the empty chair. One sleeve
      // hangs outside the frame, the other folds back into the seat.
      k.at(.457,0,-.194,.103,()=>{
        k.drape(0x638387,23,18,(u,v)=>{
          const a=17*u+v*5,wave=.018*Math.sin(a)+.011*Math.cos(36*u-2*v);
          const t=2*v-1,fall=t<0?-.41*t:.593*t;
          return [-.138+.325*u+.039*Math.sin(4*v+2*u),1.038-fall+.045*t*Math.cos(7*u)+wave*.74,
            -.277+.078*Math.tanh(-12*t)+wave-.021*t];
        },'ticking',.362,1.093);
        k.drape(0x62848a,9,10,(u,v)=>[.164+.077*u+.061*Math.sin(v*2)+.014*Math.cos(14*u+v),
          1.017-.478*v-.031*u,-.296-.093*v+.031*Math.cos(u*7+v*2)],'ticking',.112,.483);
      });
      k.at(1.689,0,.945,pi,()=>mug(k,0,.788,0,teal));
    } else if(k.house==='mill') {
      tin(k,1.633,.788,.903,.089,.099,0x4a654c);
      rag(k,.34,.79,1.136,.474,.274,.381,0x486357);
    } else {
      tipped(k,.411,.135);
      rag(k,.893,.791,1.137,.181,.272,.329,0xc2b8b3);
    }
    if(k.house==='white') jar(k,.306,.787,.851,1);
    if(k.house==='farm') {
      // Leave the tabletop bare below the warning; it lifts off in hand.
      rag(k,.446,.79,1.138,.346,.213,.347,0xd1cba9,'ticking');
    }
  }
  rattle(k,'glass',1.74,.725,.688,.516);
}
const boiler=[[0,0],[.117,0],[.135,.012],[.145,.065],[.144,.118],[.125,.172],[.088,.204],
  [.091,.213],[.092,.219],[.08,.229],[.042,.238],[0,.241]];
function kettle(k,x,y,z) {
  k.turned('enamel',blue,x,y,z,boiler,1,1,24);
  k.cyl('iron',steel,x,y+.214,z,.094,.009,1,24,true);
  k.cyl('iron',soot,x,y+.249,z,.019,.031);
  k.ball('enamel',soot,x,y+.264,z,.077,.037,.077);
  k.at(x-.152,y+.131,z,0,()=>{
    k.cyl('enamel',blue,0,0,0,.054,.196,.41,15);
    k.cyl('iron',steel,0,.092,0,.028,.014,1,15);
    k.cyl('iron',0x191511,0,.101,0,.023,.006,1,15);
  },0,.703);
  for(const s of [-1,1]) {
    const a=x+s*.135;
    k.ball('iron',steel,a,y+.132,z,.032);
    k.line('iron',steel,[[a,y+.132,z],[x+s*.157,y+.263,z],[x+s*.119,y+.363,z],[x+s*.077,y+.379,z]],.009);
  }
  k.beam('enamel',soot,x-.089,y+.378,z,x+.089,y+.378,z,.021);
}
function pot(k,x,y,z,c) {
  k.cyl('iron',c,x,y+.113,z,.171,.214,1.038,17);
  k.cyl('iron',steel,x,y+.219,z,.191,.042,.51);
  k.ball('iron',soot,x,y+.254,z,.068,.045,.068);
  for(const s of [-1,1]) k.box('iron',soot,x+s*.192,y+.169,z,.124,.043,.066);
}
export function pots(k,wallZ) {
  desk(k,1.011,.617,.76,0x94784d);
  pot(k,.32,.762,.285,steel);jar(k,.705,.761,.296,2);mug(k,.875,.762,.428,ivory);
  const south=wallZ>0, inset=wallDepth/2+.035;
  k.at(south?1.011:0,0,wallZ+(south?-inset:inset),south?pi:0,()=>{
    k.box('oak',0x80592e,.474,1.47,0,.914,.073,.071);
    for(const x of [.184,.511,.791]) {
      k.cyl('iron',steel,x,1.303,.046,.015,.402);
      k.ball('iron',steel,x,1.148,.053,.107,.163,.042);
    }
  });
}
export function stove(k) {
  k.block(.69,.473,.446,1.38,.946,.892);
  k.shade(.69,.43,2.24,1.59);
  k.soft('enamel',0xe7dfba,.69,.494,.441,1.371,.827,.889);
  k.box('iron',soot,.691,.895,.443,1.35,.039,.871);
  k.eased('enamel',ivory,.689,.92,.445,1.39,.06,.904,.017);
  k.box('enamel',ivory,.69,1.074,.031,1.38,.302,.069);
  k.box('iron',0x736953,.69,1.549,.007,1.312,.69,.029);
  for(let i=0;i<7;i++) k.panel('album',0xc1b9a5,.149+i*.18,1.351,.024,.176,.178,0,0,12);
  k.box('iron',steel,.687,2.459,.215,.508,1.079,.388);
  k.box('iron',0xa6977d,.687,2.01,.215,.577,.104,.443);
  for(let i=0;i<5;i++) k.box('iron',steel,.69,.997+.022*i,.073,.404,.011,.019);
  for(const x of [.322,1.058]) {
    for(const z of [.267,.653]) {
      k.cyl('iron',soot,x,.965,z,.164,.024);
      for(let i=0;i<3;i++) k.box('iron',soot,x,.986,z,.391,.027,.018,0,i*pi/3);
    }
    for(const s of [-1,1]) k.at(x+s*.135,.827,.891,0,()=>{
      k.cyl('iron',steel,0,.003,0,.051,.012,1,16);
      k.cyl('iron',soot,0,.023,0,.043,.047,.894,16);
      k.cyl('enamel',0x332c26,0,.048,0,.03,.009,1,16,true);
      k.box('enamel',ivory,0,.049,-.026,.006,.004,.027);
    },pi/2,x>.5&&s<0?.49:0);
  }
  k.soft('iron',steel,.691,.498,.893,1.209,.523,.064);
  k.soft('enamel',0x312b24,.691,.471,.934,1.076,.335,.031);
  k.eased('iron',soot,.69,.707,.978,.924,.052,.042,.014);
  for(const x of [.239,1.14]) k.box('iron',steel,x,.705,.926,.029,.039,.108);
  rag(k,.397,.725,1.002,.354,.051,.377,0xc4b89e);
  kettle(k,.353,1,.596);pot(k,1.08,1,.299,soot);
  if(k.house!=='white') anchor(k,'flour',.715,.95,.732);
  k.box('iron',steel,.681,1.921,.297,1.382,.127,.644);
  k.box('iron',soot,.681,1.901,.612,1.375,.039,.035);
  for(const x of [.174,1.194]) k.beam('iron',steel,x,1.601,.021,x,1.878,.441,.034,true);
  rattle(k,'pail',1.327,.747,.971,.523);
}
function faucet(k,x,y,z) {
  k.line('iron',steel,[[x,y,z],[x,y+.213,z],[x,y+.264,z+.047],[x,y+.264,z+.162],[x,y+.193,z+.184]],.019);
  for(const s of [-1,1]) {
    k.cyl('iron',steel,x+s*.147,y+.059,z,.027,.107);
    k.box('enamel',ivory,x+s*.147,y+.111,z,.119,.029,.041);
  }
}
export function basin(k,counter,room,z) {
  const w=counter?1.85:1;
  k.shade(w/2,.35,w*1.64,1.366);
  k.block(w/2,.463,.346,w,.926,.69);
  if(counter) {
    k.box('oak',0xb3aa88,.925,.448,.35,1.807,.848,.669);
    for(let i=0;i<4;i++) {
      const u=.247+.448*i;
      k.box('oak',0xd2c5a2,u,.48,.694,.43,.694,.049);
      k.box('trim',0x9ba999,u,.48,.721,.317,.558,.019);
      for(const s of [-1,1]) {
        k.box('oak',0xd1c7a1,u+s*.159,.48,.735,.015,.578,.011);
        k.box('oak',0xd1c7a1,u,.48+s*.286,.735,.323,.014,.011);
      }
      k.ball('iron',soot,u,.712,.741,.047);
    }
    k.box('iron',steel,1.381,.886,.359,.946,.087,.721);
    for(let i=0;i<7;i++) k.box('iron',ivory,1.042+i*.119,.939,.363,.026,.017,.497);
    if(room==='wash') {
      anchor(k,'cord',1.318,.948,.34);
      anchor(k,'wedge',1.608,.948,.496);
      tin(k,1.71,.949,.179,.099,.278,0x56746e,11);
      rag(k,.935,.947,.741,.212,.41,.555,0xbac5bf,'ticking');
    }
    else {
      mug(k,1.595,.948,.389,ivory);
      for(let i=0;i<3;i++) bowl(k,1.213,.948+i*.027,.42,.153,ivory);
    }
  } else {
    k.cyl('enamel',ivory,.487,.393,.265,.171,.764,.861);
    k.at(0,0,wallDepth/2-z,0,()=>{
      k.box('iron',0x938368,.496,1.709,.023,.839,.837,.048);
      k.box('enamel',0x8f9892,.496,1.721,.052,.769,.717,.021);
      k.box('oak',0x8f876e,.49,1.267,.123,.961,.051,.25);
      mug(k,.188,1.296,.151,ivory);
      tin(k,.752,1.297,.163,.072,.161,0x8c482f,10);
      for(let i=0;i<2;i++) {
        const x=.39+.141*i;
        k.cyl('enamel',i?0x455d4a:0x754b2b,x,1.368,.159,.051,.146,.929,11);
        k.cyl('iron',steel,x,1.461,.159,.029,.067,.846,9);
      }
    });
  }
  k.soft('enamel',ivory,.489,.811,.358,.978,.184,.714);
  k.soft('enamel',steel,.493,.901,.382,.709,.038,.416);
  k.soft('enamel',0x758682,.493,.92,.382,.644,.014,.365);
  k.cyl('iron',soot,.491,.93,.327,.041,.009);
  mark(k,1,.459,.929,.372,.459,.274,.176);
  k.soft('enamel',0xe6d8a3,.815,.927,.622,.149,.057,.089,0,.19);
  faucet(k,.494,.901,.091);
}
export function tub(k,wash) {
  const c=wash?steel:ivory;
  k.shade(.99,.449,2.94,1.49);
  k.block(1,.349,.456,2,.701,.913);
  for(const x of [.246,1.758]) for(const z of [.189,.691]) k.ball('iron',steel,x,.11,z,.129,.256,.164);
  k.soft('enamel',c,1,.356,.457,1.943,.46,.848);
  for(const z of [.052,.854]) k.soft('enamel',c,1,.566,z,1.971,.219,.117);
  for(const x of [.059,1.947]) k.soft('enamel',c,x,.574,.456,.133,.196,.833);
  k.soft('enamel',0x69827a,1,.584,.453,1.797,.026,.695);
  k.at(.126,.64,.445,pi/2,()=>faucet(k,0,0,0));
  k.soft('enamel',0xe7cc94,1.559,.693,.842,.192,.046,.113,0,.17);
  if(wash) {
    rag(k,.619,.681,.891,.518,.419,.549,0x918366,'ticking');
    k.at(1.596,.581,.357,.031,()=>{
      k.box('oak',0x956338,0,.426,0,.451,.996,.043);
      k.box('tin',steel,0,.328,.032,.377,.722,.037);
      for(let i=0;i<17;i++) k.box('iron',steel,0,.031+i*.039,.055,.364,.017,.011);
      k.panel('print',ivory,0,.808,.024,.158,.139,0,0,11);
    },-.347);
    k.soft('oak',0xbb8861,1.168,.615,.394,.329,.069,.156,0,.207);
    for(let i=0;i<10;i++) k.box('linen',0x97653d,1.049+i*.027,.6,.397,.017,.061,.094);
  } else {
    k.beam('iron',steel,.021,2.167,.939,2.049,2.167,.939,.021);
    for(const x of [.073,1.99]) k.beam('iron',steel,x,2.167,.939,x,2.91,.939,.011);
    k.drape(0xb8b49a,35,13,(u,v)=>[.105+.649*u+.071*v,2.138-1.663*v+.017*Math.sin(u*21),.941+.067*Math.sin(39*u+v)]);
    for(let j=0;j<9;j++) k.box('iron',steel,.107+.081*j,2.154,.936,.017,.074,.047);
  }
}
export function wc(k) {
  k.shade(.314,.429,.992,1.195);
  k.block(.313,.424,.413,.626,.841,.82);
  k.soft('enamel',ivory,.317,.642,.139,.591,.451,.247);
  k.soft('enamel',ivory,.317,.881,.139,.63,.06,.269);
  k.box('iron',steel,.127,.799,.275,.104,.049,.037);
  k.cyl('enamel',ivory,.316,.216,.442,.159,.406,1.35);
  k.ball('enamel',ivory,.316,.368,.467,.483,.298,.633);
  k.soft('oak',0x957056,.316,.518,.484,.468,.048,.589);
}
export function towel(k) {
  k.beam('iron',steel,0,1.461,.19,.827,1.461,.19,.019);
  for(const x of [0,.827]) k.beam('iron',steel,x,1.461,0,x,1.461,.19,.021);
  k.drape(0xdcd2bb,18,10,(u,v)=>[.09+.581*u+.041*v,1.479-.723*v+.027*Math.cos(14*u),.213+.035*Math.sin(19*u+v)]);
}
