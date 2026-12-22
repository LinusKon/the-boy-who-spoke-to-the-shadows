import {anchor,chair,desk,rattle} from './family.js';
import {mark,rag,tin} from './belongings.js';
import {flask} from './heirlooms.js';
import {wallDepth} from './kit.js';
import {shell} from './form.js';
import {silver} from './silver.js';
import {bath} from './baths.js';

const pi=Math.PI, ivory=0xf3e5c9, teal=0x467369, steel=0x978f7e, soot=0x322d26, blue=0x284866;

const porcelain=[[0,0],[.434,0],[.512,.038],[.648,.09],[.831,.241],[.995,.454],[1,.485],[.964,.503],[.924,.483],[.813,.315],[.627,.159],[.51,.124],[0,.124]];
const rim=[[.968,.44],[1.004,.454],[1.008,.484],[.997,.501],[.971,.509],[.964,.502]];
const cup=[[0,.035],[.58,.035],[.62,0],[.767,0],[.771,.031],[.859,.048],[.923,.095],[.938,.154],
  [.974,.945],[.997,.962],[1,.984],[.978,1],[.937,1],[.91,.98],[.905,.947],[.859,.151],[.81,.102],[.733,.083],[0,.083]];
const apple=[[0,.013],[.02,.002],[.035,.01],[.049,.034],[.054,.057],[.053,.074],[.044,.091],[.029,.098],[.017,.094],[.008,.084],[0,.083]];
const pear=[[0,.011],[.018,.002],[.038,.009],[.051,.029],[.052,.052],[.038,.081],[.024,.107],[.019,.129],[.011,.135],[0,.131]];
const pedestal=[[0,0],[.102,0],[.112,.009],[.109,.019],[.066,.026],[.049,.039],[.066,.057],[.077,.059]];
const waterGlass=[[0,0],[.043,0],[.048,.012],[.053,.152],[.052,.159],[.049,.159],[.043,.016],[0,.016]];
const vase=[[0,.018],[.041,.018],[.046,.021],[.049,.029],[.06,.052],[.081,.096],[.093,.139],[.094,.166],[.085,.206],
  [.064,.242],[.053,.262],[.049,.289],[.05,.323],[.057,.342],[.059,.347],[.056,.349],[.051,.344],[.044,.32],[0,.316]];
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
const jarProfile=[[0,0],[.077,0],[.091,.012],[.091,.231],[.088,.25],[.072,.267],[.072,.279],[0,.279]];
function jar(k,x,y,z,i=0) {
  k.turned('enamel',i%2?0x995739:0x475d43,x,y,z,jarProfile,1,1,16);
  k.cyl('iron',steel,x,y+.281,z,.078,.019,1,16);
  k.cyl('iron',soot,x,y+.273,z,.079,.005,1,16,true);
  k.label(ivory,x,y+.143,z,.093,.146,8+i%4,.154);
}
export function bottles(k) {
  k.block(.383,.283,.25,.761,.56,.5,false);
  k.shade(.394,.269,1.22,.889);
  for(let i=0;i<3;i++) for(let j=0;j<2;j++) {
    const x=.154+.23*i,z=.146+.196*j;
    flask(k,x,.009,z,i===2?0x804520:0x405134,1.076+.15*((j+i)%2),j?.31-i*.25:pi);
  }
  for(const y of [.063,.235]) for(const side of [-1,1]) {
    k.box('oak',0xc39558,.391,y,.255+side*.237,.766,.119,.037);
    k.box('oak',0xb1804e,.387+side*.361,y,.256,.033,.117,.451);
  }
  k.detail(()=>{
    k.box('oak',0x775537,.389,.016,.256,.747,.03,.457);
    for(const x of [.038,.738]) for(const z of [.055,.458]) {
      k.box('oak',0xa67247,x,.153,z,.054,.306,.049);
      for(const y of [.059,.252]) k.ball('iron',soot,x,y,z<.1?-.003:.514,.021);
    }
  });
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
      k.eased('iron',steel,x-.195,.799,z,.014,.009,.184,.004);
      k.ball('iron',steel,x-.195,.799,z+.079,.026,.01,.07);
      shell(k,'iron',steel,x-.195,.795,z-.112,[[0,0,0],[.002,.015,.027],[.012,.026,.041],[.015,.025,.04],[.007,.014,.023],[.006,0,0]],1,12);
    }
    k.turned('enamel',teal,.815,.79,.586,vase,1,1,26);
    k.shade(.815,.586,.31,.29,.8175);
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
const stockpot=[[0,0],[.148,0],[.168,.009],[.177,.041],[.179,.196],[.183,.205],[.185,.215],[.172,.22],[.17,.192]];
const lid=[[.182,0],[.178,.007],[.163,.008],[.151,.021],[.086,.038],[.029,.041],[0,.041]];
function pot(k,x,y,z,c) {
  k.turned('iron',c,x,y,z,stockpot,1,1,20);
  k.turned('iron',steel,x,y+.217,z,lid,1,1,20);
  k.cyl('iron',soot,x,y+.266,z,.023,.022);
  k.ball('enamel',soot,x,y+.283,z,.078,.034,.066);
  for(const s of [-1,1]) {
    k.eased('iron',soot,x+s*.232,y+.181,z,.039,.035,.121,.011);
    for(const a of [-1,1]) {
      k.beam('iron',steel,x+s*.17,y+.156,z+a*.045,x+s*.231,y+.18,z+a*.045,.012);
      k.ball('iron',steel,x+s*.174,y+.153,z+a*.045,.026);
    }
  }
}
export function pots(k,wallZ) {
  desk(k,1.011,.617,.76,0x94784d);
  pot(k,.32,.762,.285,steel);jar(k,.705,.761,.296,2);mug(k,.875,.762,.428,ivory);
  const south=wallZ>0, inset=wallDepth/2+.035;
  k.at(south?1.011:0,0,wallZ+(south?-inset:inset),south?pi:0,()=>{
    k.box('oak',0x80592e,.474,1.47,0,.914,.073,.071);
    k.detail(()=>{
      for(const [i,x] of [.184,.478,.791].entries()) {
        k.line('iron',soot,[[x,1.47,.023],[x,1.465,.101],[x,1.497,.106]],.007);
        k.at(x,1.471,.084,0,()=>{
          k.cyl('varnish',0xb17e4a,0,-.067,0,.016,.179,.82,8);
          k.ball('iron',steel,0,.015,0,.026);
          k.beam('iron',steel,0,-.143,0,0,-.278,.007,.009);
          if(i===0) k.turned('iron',steel,0,-.348,.034,porcelain,.087,.147,16);
          else if(i===1) {
            k.eased('iron',steel,0,-.318,.014,.116,.141,.012,.005,-.12);
            for(let j=-1;j<=1;j++) k.box('iron',soot,.027*j,-.324,.021,.011,.079,.003,-.12);
          } else k.ball('varnish',0xa37444,0,-.312,0,.091,.139,.029);
        },-.057,.13-i*.092);
      }
    });
  });
}
// In the farmhouse, flour belongs at the pastry board, not on a burner.
function pastryCart(k) {
  const maple=0xd6a96e,paint=0x658379;
  k.shade(0,0,1.07,1.41);
  k.block(0,.46,0,.59,.924,1.079);
  for(let i=-2;i<=2;i++)k.eased('oak',maple,i*.118,.906,0,.1182,.036,1.11,.002);
  for(const side of [-1,1]){
    k.box('varnish',paint,0,.772,.461*side,.512,.23,.033);
    k.box('varnish',paint,.241*side,.78,0,.023,.215,.92);
    k.eased('varnish',paint,-.26,.792,.212*side,.033,.156,.405,.007);
    k.beam('iron',soot,-.27,.792,.212*side,-.308,.792,.212*side,.01);
    k.ball('enamel',ivory,-.312,.792,.212*side,.042);
    for(const z of [-.465,.465])k.at(.249*side,0,z,0,()=>{
      k.eased('varnish',paint,0,.495,0,.048,.786,.052,.005);
      k.box('iron',soot,0,.078,0,.045,.08,.028);
      k.at(0,.045,.012,Math.sin(z*side),()=>k.cyl('iron',soot,0,0,0,.045,.035,1,14),pi/2);
    });
  }
  for(let j=-2;j<=2;j++)k.box('varnish',paint,.088*j,.187,0,.08,.035,.973);
  k.detail(()=>{
    for(const j of [0,1,2,3])bowl(k,0,.208+.032*j,-.182,.181,ivory);
    tin(k,0,.208,.222,.147,.265,0x644b4b,8,3.29);
    k.at(-.029,.926,.213,.154,()=>{
      k.shade(0,0,.41,.51,0);
      k.ball('linen',0xe2c895,0,.009,0,.299,.021,.375);
      k.at(0,.047,.077,-.46,()=>{
        k.turned('oak',maple,0,0,0,[[0,-.248],[.01,-.244],[.016,-.201],[.011,-.155],[.014,-.146],
          [.029,-.145],[.033,-.138],[.033,.138],[.029,.145],[.014,.146],[.011,.155],[.016,.201],[.01,.244],[0,.248]],1,1,20);
      },0,-pi/2);
      // A fluted pastry cutter, open to the dough underneath.
      k.cyl('iron',steel,.014,.035,-.094,.04,.033,1,25,true);
      k.cyl('iron',steel,.014,.05,-.094,.042,.005,1,25,true);
    });
    bowl(k,.149,.925,-.304,.102,ivory);
    for(const s of [-1,1])k.ball('enamel',s>0?0xc58553:ivory,.155+s*.027,.966,-.304,.053,.055,.07);
    rag(k,.138,.926,.548,.198,.087,.327,0x725638,'ticking');
  });
  anchor(k,'flour',-.131,.924,-.365);
}

export function stove(k) {
  k.block(.69,.473,.446,1.38,.946,.892);
  k.shade(.69,.43,2.24,1.59);
  const finish=k.house==='mill'?0x9ca99a:k.house==='white'?0xe9e2cd:0xe1d5af;
  k.eased('enamel',finish,.69,.494,.441,1.371,.827,.889,.042);
  k.box('iron',soot,.691,.895,.443,1.35,.039,.871);
  k.eased('enamel',ivory,.689,.92,.445,1.39,.06,.904,.017);
  k.eased('enamel',finish,.69,1.074,.031,1.38,.302,.069,.021);
  k.box('iron',0x736953,.69,1.549,.007,1.312,.69,.029);
  for(let i=0;i<7;i++) k.panel('album',0xc1b9a5,.149+i*.18,1.351,.024,.176,.178,0,0,12);
  k.box('iron',steel,.687,2.459,.215,.508,1.079,.388);
  k.box('iron',0xa6977d,.687,2.01,.215,.577,.104,.443);
  for(let i=0;i<5;i++) k.box('iron',steel,.69,.997+.022*i,.073,.404,.011,.019);
  k.detail(()=>{
    shell(k,'iron',0xb6ac97,.681,1.968,.262,[[0,.677,.312,.036],[.032,.665,.311,.032],[.24,.298,.211,-.035],[.265,.271,.195,-.042]],.28,16);
    for(const x of [.128,1.25]) {
      k.box('iron',soot,x,.132,.443,.163,.264,.749);
      k.eased('iron',steel,x,.292,.925,.047,.104,.027,.009);
    }
    k.eased('iron',steel,.695,.154,.875,1.26,.108,.046,.02);
    k.eased('enamel',finish,.695,.148,.896,1.238,.096,.024,.011);
    k.box('iron',soot,.695,.176,.911,.359,.016,.017);
    k.box('iron',soot,.69,1.149,.068,.273,.084,.011);
    k.eased('iron',steel,.69,1.149,.073,.258,.073,.014,.006);
    for(let i=-3;i<=3;i++) k.box('iron',soot,.69+i*.028,1.153,.081,.006,i%3?.018:.034,.004);
    k.ball('enamel',0x853019,.564,.828,.887,.028);
    k.ball('enamel',0xb2822f,.6,.828,.887,.028);
  });
  for(const x of [.322,1.058]) {
    for(const z of [.267,.653]) {
      const size=x>.5&&z>.5?.806:1;
      mark(k,14,x,.952,z,.474,.395,z+x);
      k.cyl('iron',0x655d4e,x,.957,z,.178*size,.01,1,20);
      k.cyl('iron',soot,x,.963,z,.161*size,.009,1,20);
      k.cyl('iron',steel,x,.976,z,.074*size,.018,1,16);
      k.cyl('iron',0x28241e,x,.988,z,.077*size,.008,.942,16);
      for(let i=0;i<3;i++) k.at(x,0,z,i*pi/3,()=>{
        k.box('iron',soot,0,.986,.116*size,.021,.027,.15*size);
        k.detail(()=>k.box('iron',soot,0,.986,-.116*size,.021,.027,.15*size));
      });
    }
    for(const s of [-1,1]) k.at(x+s*.135,.827,.891,0,()=>{
      k.cyl('iron',steel,0,.003,0,.051,.012,1,16);
      k.cyl('iron',soot,0,.023,0,.043,.047,.894,16);
      k.cyl('enamel',0x332c26,0,.048,0,.03,.009,1,16,true);
      k.box('enamel',ivory,0,.049,-.026,.006,.004,.027);
    },pi/2,x>.5&&s<0?.49:0);
  }
  k.eased('iron',steel,.691,.498,.893,1.209,.523,.064,.026);
  k.eased('enamel',0x312b24,.691,.471,.934,1.076,.335,.031,.015);
  k.eased('enamel',0x191a19,.691,.471,.945,.929,.262,.014,.006);
  k.panel('glass',0x829280,.691,.471,.953,.907,.244);
  k.eased('iron',soot,.69,.707,.978,.924,.052,.042,.014);
  for(const x of [.239,1.14]) k.box('iron',steel,x,.705,.926,.029,.039,.108);
  rag(k,.397,.725,1.002,.354,.051,.377,0xc4b89e);
  kettle(k,.353,1,.596);pot(k,1.08,1,.299,soot);
  if(k.house==='farm') k.at(1.021,0,2.127,.034,()=>pastryCart(k));
  else if(k.house==='mill') anchor(k,'flour',.715,.95,.732);
  k.box('iron',steel,.681,1.921,.297,1.382,.127,.644);
  k.box('iron',soot,.681,1.901,.612,1.375,.039,.035);
  for(const x of [.174,1.194]) k.beam('iron',steel,x,1.601,.021,x,1.878,.441,.034,true);
  rattle(k,'pail',1.327,.747,.971,.523);
}
const tapBase=[[.048,0],[.047,.012],[.032,.019],[.029,.037],[.024,.045],[.023,.069],[.032,.075],[.032,.088],[.017,.091]];
const foot=[[0,0],[.177,0],[.193,.018],[.191,.048],[.159,.059],[.152,.083],[.139,.096],[.114,.201],[.103,.498],[.124,.597],[.159,.665],[.172,.675],[.175,.689],[.171,.703]];
function faucet(k,x,y,z) {
  const metal=k.house==='white'?0xb5a788:0x938768;
  k.at(x,y,z,0,()=>{
    k.turned('iron',metal,0,0,0,tapBase,1,1,12);
    k.line('iron',metal,[[0,.064,0],[0,.189,0],[0,.23,.014],[0,.251,.044],[0,.262,.091],[0,.251,.137],[0,.23,.168],[0,.201,.181]],.019);
    k.cyl('iron',steel,0,.192,.181,.026,.036,.86,12);
    k.cyl('iron',soot,0,.173,.181,.021,.004);
    for(const s of [-1,1]) k.at(s*.147,0,0,s*.22,()=>{
      k.turned('iron',metal,0,0,0,tapBase,.861,1,12);
      k.cyl('iron',steel,0,.108,0,.017,.055);
      for(const a of [0,pi/2]) k.at(0,0,0,a,()=>{
        k.beam('enamel',ivory,-.053,.122,0,.053,.122,0,.013);
        for(const end of [-.053,.053]) k.ball('enamel',ivory,end,.122,0,.033);
      });
      k.cyl('iron',metal,0,.13,0,.024,.023,1,10);
      k.cyl('enamel',s<0?0x9b4331:blue,0,.143,0,.015,.004);
    });
  });
}
function soap(k,x,y,z) {
  k.at(x,y,z,.152,()=>{
    shell(k,'enamel',ivory,0,0,0,[[0,.073,.039],[.005,.094,.052],[.022,.104,.063],[.026,.103,.06],[.016,.081,.044],[.015,0,0]],.57,16);
    k.eased('enamel',0xe9d39e,0,.04,0,.142,.049,.078,.022,0,-.217);
    k.ball('enamel',0xceba8b,0,.064,0,.059,.002,.029);
  });
}
export function basin(k,counter,room,z) {
  const w=counter?1.85:1;
  k.shade(w/2,.35,w*1.64,1.366);
  k.block(w/2,.463,.346,w,.926,.69);
  if(counter) {
    k.box('oak',0xb3aa88,.925,.386,.35,1.807,.713,.669);
    for(let i=0;i<4;i++) {
      const u=.247+.448*i;
      k.box('oak',0xd2c5a2,u,.48,.694,.43,.694,.049);
      k.box('trim',0x9ba999,u,.48,.721,.317,.558,.019);
      for(const s of [-1,1]) {
        k.box('oak',0xd1c7a1,u+s*.159,.48,.735,.015,.578,.011);
        k.box('oak',0xd1c7a1,u,.48+s*.286,.735,.323,.014,.011);
      }
      const knob=u+(i%2?-.142:.142);
      k.ball('iron',soot,knob,.712,.747,.049);
      k.detail(()=>{
        k.eased('iron',steel,knob,.707,.731,.056,.086,.017,.008);
        for(const y of [.211,.73]) k.cyl('iron',steel,u+(i%2?.21:-.21),y,.718,.009,.082,1,7);
      });
    }
    k.detail(()=>{
      k.box('oak',0xb3aa88,1.376,.795,.35,.902,.108,.669);
      k.box('oak',0xb3aa88,.046,.787,.355,.048,.11,.663);
    });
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
    k.turned('enamel',ivory,.487,0,.265,foot,1,1,20);
    k.line('iron',steel,[[.487,.56,.36],[.487,.463,.366],[.487,.403,.328],[.487,.403,-.2]],.037);
    for(const x of [.327,.648]) k.line('iron',steel,[[x,.751,.094],[x,.491,.094],[x,.484,-.214]],.012);
    k.at(0,0,wallDepth/2-z,0,()=>{
      k.eased('iron',0x938368,.496,1.709,.023,.839,.837,.048,.019);
      k.eased('enamel',0x727f78,.496,1.721,.052,.769,.717,.021,.009);
      k.eased('oak',0x8f876e,.49,1.267,.123,.961,.051,.25,.009);
      silver(k,.496,1.721,.068);
      k.panel('streaks',0x746858,.496,1.72,.065,.751,.697);
      k.detail(()=>{
        for(const s of [-1,1]) {
          for(const t of [-1,1]) k.ball('iron',soot,.496+.393*s,1.721+t*.355,.082,.011);
          k.box('iron',steel,.496+.393*s,1.721,.067,.019,.762,.025);
          k.box('iron',steel,.496,1.721+.364*s,.067,.772,.02,.025);
          const x=.488+s*.333;
          k.beam('iron',steel,x,1.105,.018,x,1.25,.217,.015);
          k.ball('iron',soot,x,1.105,.016,.041);
        }
        k.at(.177,1.296,.137,-1.88,()=>mug(k,0,0,0,ivory,true));
        for(const a of [-.21,.139]) k.at(.188,1.311,.151,0,()=>{
          k.eased('enamel',a>0?teal:ivory,0,.108,0,.018,.219,.011,.005);
          k.box('linen',0xc9b9a4,0,.196,.01,.017,.039,.014);
        },.087,a);
      });
      tin(k,.752,1.297,.163,.072,.161,0x8c482f,10);
      for(let i=0;i<2;i++) {
        // Either side of the glass, clear of whoever stands behind you in it.
        const x=i?.89:.297,z=i?.141:.166,h=i?.129:.157;
        k.cyl('enamel',i?0x455d4a:0x754b2b,x,1.295+h/2,z,.051,h,.929,11);
        k.cyl('iron',steel,x,1.315+h,z,.029,.067,.846,9);
      }
    });
  }
  // One continuous skirt, rolled lip and actual hollow well. The rear ledge
  // supports the mixer, with the drain below it rather than on the rim.
  shell(k,'enamel',ivory,.49,0,.357,[
    [.677,0,0],[.677,.204,.153],[.707,.324,.21],[.766,.416,.277],[.809,.454,.326],
    [.828,.473,.345],[.837,.484,.354],[.897,.49,.356],[.917,.481,.349],[.922,.454,.326],
    [.918,.37,.238,.026],[.907,.349,.221,.03],[.896,.342,.21,.033],
    [.805,.301,.176,.034],[.773,.246,.137,.031],[.761,.159,.084,.005],[.757,0,0]
  ],counter?.392:.618,28);
  k.cyl('iron',steel,.49,.766,.331,.047,.009,1,16);
  k.cyl('iron',soot,.49,.772,.331,.037,.004,1,16);
  for(let i=0;i<3;i++) k.at(.49,.776,.331,i*pi/3,()=>k.beam('iron',steel,-.037,0,0,.037,0,0,.004));
  if(counter) {
    k.eased('enamel',ivory,.502,.914,.647,.916,.019,.12,.009);
    k.eased('enamel',ivory,.491,.893,.081,.974,.055,.156,.012);
  }
  mark(k,1,.482,.77,.361,.348,.162,.176);
  soap(k,.782,.922,.599);
  faucet(k,.494,.918,.091);
}
export function tub(k,wash) {
  const c=wash?steel:k.house==='mill'?0x5c7771:k.house==='white'?0xb9bca7:ivory;
  k.shade(.99,.449,2.94,1.49);
  k.block(1,.349,.456,2,.701,.913);
  for(const x of [.31,1.69]) for(const z of [.229,.685]) {
    const s=z<.3?-1:1;
    k.ball('iron',steel,x,.054,z+s*.048,.123,.115,.113);
    k.beam('iron',steel,x,.077,z+s*.048,x,.243,z,.049);
    k.ball('iron',steel,x,.183,z,.16,.135,.122);
    for(let i=-1;i<2;i++) k.ball('iron',0xb89b6d,x+.032*i,.058,z+.089*s,.033,.078,.035);
    k.shade(x,z+.043*s,.354,.319);
  }
  shell(k,wash?'iron':'enamel',c,1,0,.457,[
    [.145,0,0],[.145,.622,.221],[.171,.746,.282],[.223,.819,.319],
    [.316,.863,.351],[.541,.917,.395],[.611,.936,.404],[.647,.956,.424]
  ],.694,32);
  shell(k,'enamel',wash?0xb1af9d:ivory,1,0,.457,[
    [.618,.956,.428],[.628,.987,.45],[.647,.999,.456],[.673,.993,.448],[.685,.963,.421],
    [.684,.907,.372],[.67,.878,.35],[.607,.851,.34],[.45,.813,.303],[.261,.746,.263],[.223,.617,.191],[.221,0,0]
  ],.694,32);
  shell(k,'enamel',wash?0x70817a:k.house==='mill'?0x455348:0x627871,1,0,.457,[[.58,.851,.341],[.59,.816,.309],[.586,.536,.218],[.584,0,0]],.694,32);
  k.at(.08,.681,.455,pi/2,()=>faucet(k,0,0,0));
  soap(k,1.369,.684,.818);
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
    k.detail(()=>bath(k));
    k.beam('iron',steel,.021,2.167,.939,2.049,2.167,.939,.021);
    for(const x of [.073,1.99]) k.beam('iron',steel,x,2.167,.939,x,2.91,.939,.011);
    const reach=k.house==='white'?.859:k.house==='mill'?.457:.649;
    const curtain=(u,v)=>[.105+reach*u+.086*v+.037*Math.sin(5*v+u)*v,
      2.122-1.667*v+.044*v*Math.sin(u*13+.2)-.017*Math.sin(8*pi*u)**2,
      .941+(.047+.021*v)*Math.sin(16*pi*u+v*1.4)+v*.019*Math.cos(23*u+v*5)];
    k.drape(k.house==='mill'?0x859282:0xd6cbb3,48,15,curtain,'linen',1.176,1.662);
    for(const [t,h] of [[0,.024],[.893,.021],[.932,.007]]) k.drape(0x8a8d72,48,1,(u,v)=>{
      const p=curtain(u,t+h*v);p[2]+=.003;return p;
    },'linen',1.176,h*1.67);
    for(let j=0;j<9;j++) {
      const x=.105+reach*j/8;
      k.box('iron',steel,x,2.116,.94,.016,.019,.021);
      k.drape(steel,4,10,(u,v)=>{
        const a=2*pi*v,r=.039+.005*Math.cos(2*pi*u);
        return [x+.005*Math.sin(2*pi*u),2.151+r*Math.cos(a),.939+r*Math.sin(a)];
      },'iron',.03,.249);
    }
  }
}
const roll=[[.03,0],[.086,0],[.087,.124],[.084,.13],[.029,.13],[.028,.123],[.028,0]];
export function wc(k) {
  k.shade(.314,.429,.992,1.195);
  k.block(.313,.424,.413,.626,.841,.82);
  shell(k,'enamel',ivory,.317,0,.139,[[.398,0,0],[.398,.224,.099],[.421,.26,.112],[.842,.299,.126],[.862,.301,.122],[.872,.276,.114]],.435);
  k.eased('enamel',ivory,.317,.883,.139,.63,.055,.269,.025);
  k.eased('iron',steel,.127,.799,.275,.104,.033,.037,.014,0,0,.104);
  k.ball('iron',steel,.168,.804,.268,.055,.055,.046);
  shell(k,'enamel',ivory,.316,0,.458,[[0,.164,.23,-.084],[.024,.178,.236,-.083],[.049,.163,.227,-.088],[.102,.132,.187,-.104],[.214,.121,.167,-.106],[.259,.147,.201,-.054],[.304,.181,.26,-.021],[.386,.229,.315],[.441,.239,.316],[.462,.237,.311],[.471,.207,.29],[.466,0,0]],.874);
  shell(k,'varnish',0x6c442a,.316,0,.502,[[.473,.216,.269],[.485,.239,.285],[.503,.237,.287],[.51,.218,.274],[.51,0,0]],.906);
  shell(k,'varnish',k.house==='mill'?0x77523c:0xa6764f,.316,0,.502,[[.512,.224,.281],[.52,.232,.282],[.538,.224,.278],[.551,.199,.253],[.557,0,0]],.906);
  k.eased('oak',0x704526,.316,.51,.282,.274,.049,.051,.014);
  for(const x of [.216,.416]) k.beam('iron',steel,x-.021,.521,.28,x+.021,.521,.28,.019);
  k.line('iron',steel,[[.106,.413,.156],[.103,.244,.156],[.103,.198,.117],[.103,.198,0]],.012);
  // Spare roll on the cistern, its last leaf still attached.
  k.turned('linen',0xe1d3b7,.433,.912,.139,roll,1,1,16);
  k.drape(ivory,6,4,(u,v)=>[.49+.087*u,.912+v*.127,.189+.031*Math.sin(2.6*u)+.007*v],'linen',.089,.128);
}
export function towel(k) {
  k.beam('iron',steel,0,1.461,.19,.827,1.461,.19,.019);
  for(const x of [0,.827]) k.beam('iron',steel,x,1.461,0,x,1.461,.19,.021);
  for(const x of [0,.827]) k.at(x,1.461,0,0,()=>k.cyl('iron',steel,0,.019,0,.054,.038,.723),pi/2);
  const towel=(u,v)=>{
    const t=2*v-1,wrinkle=.022*Math.sin(15*u+v*3)+.016*Math.cos(29*u-v);
    return [.092+.569*u-.028*t,1.492-Math.abs(t)*(t<0?.509:.727)+wrinkle*t,.19+.038*Math.tanh(21*t)+wrinkle*t];
  };
  k.drape(0xe4d5b9,24,18,towel,'linen',.577,1.22);
  for(const t of [.932,.951]) k.drape(0x567465,24,1,(u,v)=>{
    const p=towel(u,t+.008*v);p[2]+=.004;return p;
  },'linen',.573,.012);
}
