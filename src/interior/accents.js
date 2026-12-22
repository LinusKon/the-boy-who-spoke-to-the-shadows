import {chair, rattle, books} from './family.js';
import {flask} from './heirlooms.js';
import {plant,porchFern} from './foliage.js';
import {basket, bucket, net, rope} from './stable.js';
import {bicycle} from './bicycle.js';
import {teaTable} from './porch-table.js';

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
      k.eased('oak',0xa74a32,0,.111,0,.403,.072,.213,.008);
      for(const s of [-1,1]) for(const j of [-1,1]) {
        k.at(s*.121,.074,j*.108,0,()=>{
          k.cyl('oak',0x35302a,0,0,0,.063,.034,1,14);
          k.cyl('varnish',0xb44a30,0,j*.018,0,.048,.005,1,14);
          for(let m=0;m<6;m++) {
            const t=m*pi/3;
            k.beam('oak',0x633827,0,j*.021,0,.042*Math.sin(t),j*.021,.042*Math.cos(t),.004);
          }
          k.cyl('iron',brass,0,j*.024,0,.016,.01);
        },pi/2);
        k.ball('iron',0xe4bd7b,s*.121,.074,j*.139,.013);
      }
      if(i>0) k.beam('iron',brass,-.244,.109,.009,-.18,.109,0,.014);
      if(i===0) {
        k.at(-.064,.217,0,0,()=>{
          k.cyl('varnish',0x38766a,0,0,0,.084,.257,1,18);
          for(const y of [-.101,-.047,.078,.127]) k.cyl('iron',brass,0,y,0,.085,.008,1,18);
          k.cyl('oak',leather,0,.133,0,.068,.008,1,16);
          k.cyl('iron',brass,0,.143,0,.034,.017,1,14);
          k.ball('enamel',ceramic,0,.153,0,.046,.026,.046);
        },0,pi/2);
        k.cyl('oak',leather,-.142,.324,0,.023,.115,1.58,12);
        k.cyl('iron',brass,-.142,.374,0,.038,.011,1,12);
        k.cyl('oak',0x302522,-.142,.382,0,.028,.003,1,12);
        k.ball('iron',brass,-.056,.301,0,.052);
        k.eased('oak',0xaf3821,.111,.182,0,.135,.091,.18,.007);
        k.eased('oak',0x315851,.111,.345,0,.178,.03,.214,.009);
        k.detail(()=>{
          for(const s of [-1,1]) for(const j of [-1,1]) {
            k.eased('oak',0xc23d24,.111+s*.056,.274,j*.078,.024,.122,.024,.004);
          }
        });
        for(const j of [-1,1]) k.beam('iron',brass,-.121,.074,j*.139,.121,.074,j*.139,.008);
      } else if(i===1) {
        for(const s of [-1,1]) for(const j of [-1,1]) k.eased('oak',0x3c6458,s*.115,.206,j*.097,.029,.157,.019,.005);
        k.at(0,.185,0,0,()=>{
          for(const [z,h] of [[-.041,0],[.041,0],[0,.067]]) {
            k.cyl('oak',leather,h,0,z,.041,.355,1,11);
            for(const j of [-1,1]) k.cyl('oak',0xdcb477,h,j*.179,z,.035,.004,1,11);
          }
        },0,pi/2);
      } else {
        for(const s of [-1,1]) {
          k.eased('oak',0xd8aa4b,0,.173,s*.086,.361,.065,.022,.004);
          k.eased('oak',0xd8aa4b,s*.17,.218,0,.022,.151,.178,.004);
        }
        k.detail(()=>{
          for(const s of [-1,1]) {
            for(const j of [-1,1]) k.box('oak',0xd8aa4b,j*.053,.243,s*.085,.024,.094,.022);
            k.beam('iron',brass,-.177,.186,s*.097,.177,.186,s*.097,.004);
          }
          k.eased('oak',0x40594c,0,.293,0,.389,.036,.226,.013);
          k.eased('oak',0xc89439,0,.317,0,.303,.027,.104,.007);
        });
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
  if(!hang) {
    k.shade(x,z,.986,.984);
    k.block(x,.231,z,.365,.447,.358);
  }
  porchFern(k,x,y,z,hang);
}

const churn=[[0,0],[.174,0],[.189,.005],[.195,.016],[.195,.036],[.187,.052],[.181,.463],[.178,.489],[.165,.512],
  [.124,.564],[.106,.583],[.099,.604],[.098,.634],[.114,.661],[.114,.671],[.11,.676],[.087,.68],[.081,.632]];
const lid=[[.107,.659],[.119,.666],[.119,.683],[.111,.688],[.107,.698],[.084,.705],[.073,.701],[.036,.701],[.028,.705],[0,.705]];

function milkCan(k,x,z,scale) {
  k.shade(x,z,.776,.821);
  k.block(x,.33*scale,z,.34*scale,.66*scale,.34*scale);
  k.at(x,0,z,z*1.7,()=>{
    k.turned('iron',0xbac0bb,0,0,0,churn,scale,scale);
    k.turned('iron',0x808077,0,0,0,lid,scale,scale);
    for(const [y,r,h] of [[.021,.197,.024],[.064,.19,.008],[.429,.184,.011],[.471,.184,.027],[.627,.103,.012]]) {
      k.cyl('iron',0x76786e,0,y*scale,0,r*scale,h*scale,1,24,true);
    }
    for(const s of [-1,1]) {
      const a=s*.176*scale,b=s*.233*scale;
      k.beam('iron',0x635344,a,.471*scale,-.027,a,.471*scale,.027,.018);
      k.line('iron',0x594537,[[a,.47*scale,0],[b,.493*scale,0],[b,.597*scale,0],[a,.609*scale,0],[s*.12*scale,.554*scale,0]],.011);
      k.cyl('oak',0x704931,b,.546*scale,0,.017,.078*scale,1,9);
      k.ball('iron',brass,a,.471*scale,s*.03,.021);
    }
    k.line('iron',leather,[[-.05*scale,.7*scale,0],[-.043*scale,.738*scale,0],[.043*scale,.738*scale,0],[.05*scale,.7*scale,0]],.009);
    for(let j=0;j<10;j++) {
      const a=j*pi/5;
      k.ball('iron',0x9f9075,.184*scale*Math.sin(a),.471*scale,.184*scale*Math.cos(a),.013);
    }
    for(const s of [-1,1]) {
      k.ball('iron',brass,0,.346*scale,s*.184*scale,.113*scale,.071*scale,.012);
      k.ball('enamel',0x3e5d55,0,.346*scale,s*.188*scale,.093*scale,.057*scale,.009);
      for(let j=-1;j<=1;j++) k.ball('iron',0xe9cb8f,.021*j,.346*scale,s*.192*scale,.011,j===0?.034:.021,.004);
    }
  });
}

function porchTable(k) {
  k.at(-.864,0,4.712,.084,()=>{
    teaTable(k);
    rattle(k,'glass',-.123,.682,.061,.542);
  });
}

function laundry(k) {
  const line=u=>[-1.852+.032*Math.sin(pi*u),2.193-.184*Math.sin(pi*u),.232+2.424*u];
  k.line('linen',0x897660,Array.from({length:15},(_,j)=>line(j/14)),.006);
  const white=k.house==='white';
  for(const [start,width,len,dye] of [[.033,.207,.77,white?0xc49f8a:0xd6c79e],[.336,.241,.841,white?0x84a6a4:0x94afba],[.696,.257,.624,white?0xe2d3b7:0xe2c9a0]]) {
    const shirt=start===.336;
    const hem=shirt?0x57717b:start<.1?0x943f32:0x445f5c;
    const cloth=(u,v,bias=0)=>{
      const [x,y,z]=line(start+u*width);
      const roll=.021*Math.sin(17*u+start*41+v*2)+.013*Math.sin(31*u-v*3);
      const sag=.035*Math.sin(pi*u)*Math.sin(3*v)+.027*v*Math.cos(11*u+start);
      return [x+.009+roll*Math.sin(2.4*v)+v*v*(.094+.055*Math.cos(7*u))+bias,
        y-len*v-sag+(shirt?.032*v*v*Math.cos(2*pi*u):0),z+v*(.05*Math.sin(3*v+start*17)+.041*(u-.5))];
    };
    const mat=shirt?'linen':'ticking';
    k.drape(dye,32,14,cloth,mat,width*2.42,len);
    // The folded return is on the far side of the rope.
    k.drape(dye,24,5,(u,v)=>{
      const [x,y,z]=cloth(u,.091*v);
      return [x-.011*(1-Math.cos(v*pi)),y+.009*(1-v),z];
    },mat,width*2.42,.082);
    if(shirt) {
      k.drape(hem,2,14,(u,v)=>cloth(.482+.036*u,v,.004),'linen',.022,len);
      for(let i=0;i<6;i++) k.ball('enamel',ceramic,...cloth(.5,.165+i*.136,.008),.011);
      for(const sign of [-1,1]) {
        const sleeve=(u,v)=>{
          const [x,y,z]=cloth(sign>0?1:0,.269*u);
          const turn=Math.min(1,2.75*v);
          return [x+.023*Math.sin(pi*u)*turn-.028*v,y-.581*v+.181*u*turn,
            z+sign*(.143*v+.034*Math.sin(pi*v)-.126*u*turn)];
        };
        k.drape(dye,8,11,sleeve,'linen',.223,.576);
        k.drape(hem,8,2,(u,v)=>{
          const [x,y,z]=sleeve(u,.92+.08*v);
          return [x+.003,y,z];
        },'linen',.223,.045);
        k.drape(dye,6,4,(u,v)=>cloth(.5+sign*(.137*u+.087*v),.009+v*(.108+.051*u),.012+.03*Math.sin(pi*v)),'linen',.114,.144);
      }
      k.drape(dye,8,5,(u,v)=>cloth(.59+.221*u,.242+.175*v+.033*v*Math.sin(pi*u),.008+.012*Math.sin(v*pi)),'linen',.124,.151);
      k.drape(hem,8,1,(u,v)=>cloth(.59+.221*u,.235+.015*v,.011),'linen',.124,.012);
    } else {
      for(const [offset,size] of [[.865,.009],[.89,.033],[.934,.008],[.984,.016]]) {
        k.drape(hem,32,1,(u,v)=>cloth(u,offset+size*v,.0025),'linen',width*2.42,len*size);
      }
      for(let j=0;j<27;j++) {
        const [x,y,z]=cloth((j+.5)/27,1);
        k.beam('linen',dye,x,y,z,x+.005,y-.019-.009*Math.sin(j*4),z+.004,.0027);
      }
    }
    for(const u of [.061,.919]) {
      k.at(...line(start+u*width),.119,()=>{
        k.eased('oak',0xd6a46b,.013,.022,0,.014,.089,.015,.002,0,0,-.109);
        k.detail(()=>k.eased('oak',oak,-.005,.022,0,.014,.089,.015,.002,0,0,.109));
        k.beam('iron',0x74614c,.004,.015,-.012,.004,.015,.012,.006);
      });
    }
  }
  for(const u of [0,1]) {
    const [x,y,z]=line(u);
    k.beam('iron',leather,x,y,z,x,2.674,z,.009);
    k.ball('iron',brass,x,y,z,.019);
  }
}

const post=[[.021,0],[.028,.019],[.028,.056],[.022,.079],[.016,.151],[.021,.179],[.025,.19],[.022,.224],
  [.017,.245],[.026,.367],[.031,.386],[.031,.449],[.019,.469],[.022,.523],[.028,.55],[.024,.564],[.018,.591],[.029,.625]];
const backPost=[[.024,0],[.026,.317],[.032,.357],[.032,.429],[.021,.452],[.021,.577],[.031,.608],[.031,.671],
  [.023,.696],[.02,.801],[.025,.842],[.029,.859],[.025,.887],[.02,.919],[.017,1.08],[.027,1.12],[.027,1.197],[.017,1.219]];
const spoke=[[.011,0],[.01,.066],[.014,.136],[.014,.165],[.008,.201],[.007,.333],[.012,.389],[.013,.422],[.009,.448],[.009,.638]];
const finial=[[.023,0],[.026,.007],[.014,.016],[.031,.039],[.033,.055],[.026,.07],[.01,.078],[0,.079]];
const roundSign=x=>Math.sign(x)*Math.abs(x)**.42;

function seat(k,dye) {
  // Compressed cotton with the welt following the rounded corner, not four
  // straight lengths of trim meeting in mid-air.
  const edge=(t,s,y)=>{
    const a=t*2*pi;
    return [.253*roundSign(Math.sin(a))*s,y,.211*roundSign(Math.cos(a))*s+.006];
  };
  k.drape(dye,40,6,(t,v)=>edge(t,.92+.08*Math.sin(pi*v),.461+.085*v),'linen',1.71,.097);
  k.drape(dye,40,9,(t,v)=>{
    const [x,,z]=edge(t,v*.92,0);
    const pull=(Math.abs(x)-.116)**2+(Math.abs(z)-.098)**2;
    return [x,.546+.028*(1-v**3)-.016*Math.exp(-pull*320),z];
  },'linen',1.71,.233);
  for(const h of [.474,.533]) k.drape(0xbba372,40,2,(t,v)=>edge(t,.963+.012*Math.sin(pi*v),h+.006*v),'linen',1.71,.006);
  for(const s of [-1,1]) for(const t of [-1,1]) k.ball('linen',0x58432f,s*.116,.557,t*.098,.021,.011,.021);
}

function rocker(k,x,z,angle,shawl) {
  const walnut=shawl?0x804529:0x6d422c, honey=0xa86d40;
  function build() {
    for(let i=0;i<10;i++) k.box('varnish',walnut,0,.448,-.203+i*.045,.562,.026,.041);
    for(const s of [-1,1]) {
      const a=s*.276;
      k.eased('varnish',walnut,0,.422,.219*s,.574,.063,.039,.006);
      k.eased('varnish',walnut,a,.428,0,.048,.073,.478,.006);
      k.beam('oak',walnut,a,.195,-.232,a,.195,.215,.016);
      k.eased('varnish',honey,a,.689,.008,.082,.046,.536,.018,.048);
      k.eased('varnish',walnut,a,.65,.202,.058,.068,.08,.008);
      k.at(a,.047,.222,0,()=>k.turned('varnish',walnut,0,0,0,post,1,1,9),-.041);
      k.at(a,.044,-.218,0,()=>{
        k.turned('varnish',walnut,0,0,0,backPost,1,1,9);
        k.turned('varnish',honey,0,1.211,0,finial,1,1,11);
        for(const y of [.336,.605,1.097]) k.cyl('iron',brass,0,y,0,.028,.007,1,9,true);
      },-.099);
      k.drape(walnut,22,12,(u,v)=>{
        const end=.63+.37*Math.min(1,26*u,26*(1-u)),b=v*2*pi;
        const z=1.022*u-.522;
        return [a+.025*roundSign(Math.cos(b))*end,.023+.321*z*z+.023*roundSign(Math.sin(b))*end,z];
      },'varnish',1.03,.18);
      for(const z of [-.522,.5]) k.ball('varnish',walnut,a,.023+.321*z*z,z,.033,.03,.039);
      k.ball('iron',brass,a+s*.03,.422,.21,.015);
      k.ball('iron',brass,a,.703,.205,.015);
    }
    for(const z of [-.233,.215]) k.beam('varnish',walnut,-.276,.234,z,.276,.234,z,.019);
    for(let i=-4;i<=4;i++) {
      const h=i/4;
      k.at(h*.226,.447,-.26+.022*h*h,0,()=>k.turned('varnish',i%2?walnut:honey,0,0,0,spoke,1,1.045-.069*h*h,7),-.099,-.019*h);
    }
    // Bent crest rail, scooped slightly behind the spindles.
    for(const [height,radius,color] of [[1.115,.031,honey],[1.217,.036,walnut]]) {
      k.drape(color,16,12,(u,v)=>{
        const h=u*2-1,a=v*2*pi;
        return [.29*h,height-.049*h*h+radius*roundSign(Math.cos(a)),-.336+.018*h*h+.027*roundSign(Math.sin(a))];
      },'varnish',.582,.201);
    }
    for(const s of [-1,1]) k.drape(0xc69761,16,2,(u,v)=>{
      const h=s*(1-2*u);
      return [.273*h,1.122+.087*v-.049*h*h,-.335+.018*h*h+s*.013];
    },'cane',.276,.041);
    k.ball('iron',brass,0,1.22,-.307,.045,.025,.009);
    seat(k,shawl?0x607568:0x83624b);
    if(!shawl) return;
    const throwPoint=(u,v)=>{
      const x=.036+.189*u-.019*v;
      const b=.027*Math.cos(12*u+2*v)+.008*Math.cos(26*u-v);
      const t=Math.max(0,v-.25);
      return [x,1.26-.049*(x/.29)**2-.939*Math.abs(v-.25)+.019*Math.cos(7*u)*v+.092*t**6,
        -.334+b+.068*Math.tanh(49*(v-.25))+.13*t+.546*t**4];
    };
    k.drape(0xd7b68c,24,32,throwPoint,'ticking',.281,1.038);
    for(const t of [.848,.884,.942]) k.drape(0x864634,24,1,(u,v)=>{
      const [x,y,z]=throwPoint(u,t+.014*v);
      return [x,y,z+.003];
    },'linen',.281,.016);
    for(let i=0;i<24;i++) {
      const [x,y,z]=throwPoint(i/24,1);
      k.beam('linen',ceramic,x,y,z,x+.003,y-.057-.009*Math.cos(i),z+.014,.0034);
    }
  }
  k.at(x,0,z,angle,()=>{
    k.shade(0,0,1.058,.86);
    k.block(0,.437,0,.637*.869,.872,.418,false);
    for(const a of [-.276,.276])k.shade(a,0,.168,.579);
    if(shawl){build();return;}
    const chair=k.cluster(`${k.house}.porch.rocker`,33,build,true);
    const {y}=chair.position;
    let sway=.066;
    k.motion.push((dt,view)=>{
      if(!chair.visible)return;
      // It stops if you stand right in front of it. The quadratic rocker
      // profile rolls against the planks; the feet never pivot through them.
      const close=chair.position.distanceToSquared(view.eye)<3.28;
      sway+=((close?0:.057+.038*view.night)-sway)*(1-Math.exp(-dt*(close?2.62:.97)));
      const a=sway*Math.sin(view.time*2.48+.827);
      chair.rotation.set(a,angle,0,'YXZ');chair.position.y=y+a*a*.779;
    });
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

function chimes(k) {
  k.at(-1.789,0,6.485,.347,()=>{
    k.cyl('varnish',oak,0,2.417,0,.157,.023,.918,20);
    k.cyl('iron',brass,0,2.419,0,.156,.005,1,20,true);
    for(let i=0;i<6;i++) {
      const a=i*pi/3,x=.123*Math.sin(a),z=.123*Math.cos(a),length=.293+.036*i;
      if(i%2===0) k.beam('linen',leather,x,2.424,z,0,2.642,0,.003);
      k.beam('linen',leather,x,2.411,z,x,2.283,z,.003);
      k.cyl('iron',0xc39453,x,2.285-length/2,z,.018,length,1,10,true);
      k.cyl('iron',0x795434,x,2.287-length,z,.0185,.005,1,10,true);
      k.cyl('iron',0x433125,x,2.296-length,z,.016,.003,1,10);
      k.ball('oak',leather,x,2.292,z,.012);
    }
    k.beam('linen',leather,0,2.409,0,0,1.688,0,.003);
    k.cyl('varnish',oak,0,2.045,0,.094,.024,1.04);
    k.ball('iron',brass,0,1.729,0,.021);
    k.drape(0xaf6c3c,4,7,(u,v)=>[(u-.5)*.092*Math.sin(pi*v)**.74,1.724-.16*v,.012*Math.sin(pi*u)+.021*v*v],'leather',.092,.16);
  });
  rattle(k,'chain',-1.847,1.737,6.485,.565);
}

function mat(k) {
  k.at(-.551,0,7.986,0,()=>{
    k.drape(0xb58855,16,19,(u,v)=>[(u-.5)*.815,.02+.005*Math.sin(13*v)*Math.sin(9*u),1.208*v-.604],'cane',.624,.869);
    for(const x of [-.351,.351]) {
      k.eased('linen',0x654634,x,.014,0,.022,.029,1.203,.006);
      k.eased('linen',0xa4875c,x*.91,.014,0,.008,.026,1.203,.003);
    }
    for(const s of [-1,1]) {
      k.beam('linen',leather,-.403,.014,s*.598,.403,.014,s*.598,.014);
      for(let i=0;i<39;i++) {
        const x=.02*i-.38;
        k.beam('linen',i%3?0xae8657:0x755139,x,.017,s*.601,x+.009*Math.sin(i*3),.008,s*(.632+.012*Math.cos(i)),.005);
      }
    }
  });
}

function washboard(k) {
  k.at(10.904,.631,9.446,.119,()=>{
    k.eased('oak',0x95663e,0,.436,0,.413,.186,.04,.005);
    k.detail(()=>{
      for(const s of [-1,1]) {
        k.eased('oak',oak,s*.225,0,0,.054,1.37,.044,.008);
        for(const h of [-.489,.343,.549]) {
          k.ball('iron',brass,s*.225,h,.022,.014);
          if(s>0) k.eased('oak',0xb47e4a,0,h,0,.433,.042,.048,.004);
        }
      }
      k.box('tin',0x79796e,0,-.073,-.012,.41,.827,.008);
      k.drape(0xc4c5b7,3,100,(u,v)=>[(u-.5)*.41,.337-.813*v,.004+.011*Math.cos(50*pi*v)],'iron',.41,.834);
      k.eased('trim',0x6b806c,0,.444,.02,.298,.115,.012,.005);
      k.ball('iron',brass,0,.446,.027,.152,.079,.01);
      k.ball('enamel',0x533827,0,.446,.032,.128,.057,.006);
      for(const s of [-1,1]) k.ball('iron',brass,s*.128,.444,.028,.012);
      for(let j=0;j<6;j++) {
        const a=j*pi/3;
        k.ball('enamel',ceramic,.021*Math.cos(a),.446+.014*Math.sin(a),.035,.016,.011,.004);
      }
      k.eased('oak',oak,0,-.492,.048,.421,.021,.104,.005);
      k.eased('enamel',0xdaab83,.094,-.462,.049,.113,.041,.068,.017,0,-.21);
    });
  },-.39);
}

function oar(k,side) {
  const paint=side>0?0xb4462c:0x487272;
  k.at(-.197,.025,5.185+side*.091,.126*side,()=>{
    k.beam('oak',oak,0,.38,0,0,2.286,0,.016);
    k.ball('varnish',0x986643,0,2.276,0,.042,.048,.118);
    k.cyl('linen',0xb08a56,0,2.162,0,.018,.172,1,10,true);
    for(const y of [2.076,2.241]) k.cyl('linen',leather,0,y,0,.019,.009,1,10,true);
    k.eased('trim',paint,0,.727,0,.034,.055,.059,.009);
    k.drape(paint,14,12,(u,v)=>{
      const a=2*pi*v,blade=Math.min(1,Math.sqrt(u)*3.7,.14+3.17*(1-u));
      return [.017*roundSign(Math.sin(a)),u*.741,.083*blade*roundSign(Math.cos(a))];
    },'trim',.741,.324);
    for(const y of [.108,.161,.573]) {
      k.drape(ceramic,1,12,(u,v)=>{
        const a=2*pi*v;
        return [.0176*roundSign(Math.sin(a)),y+u*(y<.14?.032:.012),.084*Math.min(1,.14+3.17*(1-y/.741))*roundSign(Math.cos(a))];
      },'trim',.032,.324);
    }
  },-.177+side*.104);
}

const hat=[[.109,0],[.111,.019],[.098,.096],[.089,.108],[.059,.116],[.044,.103],[0,.092]];
function fishingHat(k) {
  k.drape(0xd8ae69,32,5,(u,v)=>{
    const a=2*pi*u,r=.104+.089*v;
    return [r*Math.sin(a),.004+v*(.018*Math.cos(2*a)+.007*Math.sin(3*a)),r*Math.cos(a)];
  },'straw',1.17,.09);
  k.turned('straw',0xd8ae69,0,0,0,hat);
  k.cyl('linen',0x495c51,0,.034,0,.111,.041,.936,24,true);
  k.ball('iron',brass,0,.034,.108,.022,.021,.006);
  k.line('leather',leather,[[.116,.012,0],[.171,-.004,.126],[.172,-.021,.211],[.129,-.194,.251],[.069,-.226,.255],[.023,-.187,.254],[-.049,-.019,.226],[-.109,.007,.042]],.0027);
}

function foldedTowels(k) {
  for(let i=0;i<3;i++) {
    k.at(.014*i,.023+.044*i,-.012*i,.116*Math.sin(7*i),()=>{
      k.eased('ticking',i===1?0x8ea19b:0xe8d4a5,0,0,0,.349,.046,.244,.019);
      k.drape(0x945341,2,8,(u,v)=>[.119+.014*u,.024*Math.cos(pi*v),.104+.019*Math.sin(pi*v)],'linen',.014,.074);
      k.beam('linen',0x7f6a4e,-.156,0,.122,.156,0,.122,.0015);
    });
  }
}

export function porchLife(k) {
  if(k.house==='farm') {
    k.detail(()=>{
      k.at(-2.895,-k.base,9.948,-pi/2,()=>bicycle(k),-.131);
      mail(k);
    });
    rocker(k,-.852,5.541,-1.342,false);
    rocker(k,-.773,3.945,-1.709,true);
    porchTable(k);laundry(k);
    milkCan(k,-.414,6.521,1.093);milkCan(k,-.727,6.868,.803);
    milkCan(k,-.519,11.093,.948);
    mat(k);
    fern(k,-2.073,5.93,true);fern(k,-2.117,9.833,true);
    fern(k,-1.907,11.417,false);fern(k,10.74,13.56,false);
    chair(k,8.618,12.508,.406,true);
    chimes(k);
  } else if(k.house==='white') {
    fern(k,1.815,10.574,true);fern(k,5.251,10.623,false);
    chair(k,7.543,9.516,.236,true);
    k.at(7.543,.564,9.516,.236,()=>foldedTowels(k));
    k.at(8.875,0,9.056,pi/2,()=>laundry(k));
    k.at(9.384,0,9.527,0,()=>basket(k,true));
    k.at(10.199,0,9.386,0,()=>bucket(k));
    washboard(k);
    milkCan(k,1.227,9.599,1);
  } else if(k.house==='mill') {
    fern(k,-1.637,4.45,false);
    chair(k,-.612,7.969,-1.721,true);
    k.at(-.612,.579,7.969,-1.721,()=>fishingHat(k));
    k.at(-.074,0,1.42,-pi/2,()=>net(k));
    k.at(-1.111,0,4.522,0,()=>rope(k));
    k.at(-.639,0,5.173,0,()=>bucket(k));
    for(const s of [-1,1]) oar(k,s);
  }
}
