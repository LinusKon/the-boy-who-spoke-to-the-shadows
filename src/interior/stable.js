import {anchor,rattle} from './family.js';
import {hurricane} from './lanterns.js';
import {chaff,litter} from './haystack.js';
const pi=Math.PI, leather=0x60351d, brass=0xbb8949, straw=0xc6a164, steel=0x969083, iron=0x473a2c;

function loop(k,m,c,x,y,z,w,h,r,n=16) {
  const pts=[];
  for(let i=0;i<=n;i++) pts.push([x+w*Math.cos(i*2*pi/n),y+h*Math.sin(i*2*pi/n),z]);
  k.line(m,c,pts,r);
}
// Tarred eye and a single continuous spiral. The loose end crosses the coil
// twice before touching the ground, where the whipping has started to come off.
export function rope(k) {
  k.shade(.371,.363,1.08,.987);
  const coils=[];
  for(let i=0;i<=120;i++) {
    const a=i*pi/10,r=.046+.00243*i;
    coils.push([.379+r*Math.cos(a),.023+.003*Math.sin(3*a),.365+r*.91*Math.sin(a)]);
  }
  coils.push([.706,.039,.507],[.652,.052,.642],[.539,.065,.691],[.398,.073,.573],
    [.316,.072,.389],[.203,.071,.278],[.139,.061,.327],[.168,.059,.398],[.367,.078,.424],
    [.62,.071,.531],[.71,.031,.704],[.83,.022,.751],[.903,.019,.746]);
  k.line('linen',0xaf885e,coils,.021);
  for(let i=0;i<7;i++) k.beam('linen',0x543823,.823+.009*i,.022,.751,.83+.009*i,.022,.75,.024);
  for(let i=0;i<7;i++) k.line('linen',i%2?0xcbaa72:0x926733,[[.9,.019,.747],[.932,.018,.729+i*.007],[.951+k.rand()*.052,.007,.709+i*.016]],.004);
}

export function fork(k) {
  k.shade(.266,.511,.66,.527);
  const neck=[.304,.689,.407], shoulder=[.224,.387,.499];
  k.beam('oak',0xb18a58,.58,1.984,.111,...neck,.027);
  k.beam('iron',iron,.322,.772,.388,...shoulder,.032);
  k.beam('iron',steel,.324,.783,.386,.316,.742,.395,.035);
  k.ball('iron',steel,.31,.707,.43,.018);
  for(let i=0;i<6;i++) k.beam('linen',i%2?0xa07b50:0x8d6845,.518+.002*i,1.694+.01*i,.178-.002*i,.52+.002*i,1.703+.01*i,.176-.002*i,.03);
  k.ball('oak',0x754825,.581,1.985,.11,.055,.063,.055);
  k.line('iron',0x654632,[[.043,.432,.487],[.166,.406,.495],shoulder,[.414,.361,.491]],.021);
  for(let j=0;j<5;j++) {
    const x=.048+j*.091;
    k.line('iron',steel,[[x,.428-j*.017,.485],[x-.023,.246,.497],[x-.036,.109,.549],[x-.044,.035,.608]],.009);
    k.beam('iron',0xc3b29a,x-.044,.036,.607,x-.048,.009,.652,.005);
  }
  // Weighted three-foot rack. The high fork heel rests inside the iron bow.
  for(const x of [.188,.591]) k.beam('oak',leather,x,.014,.143,.415,1.21,.264,.037,true);
  k.beam('oak',0x744832,.422,.013,.611,.415,1.21,.264,.036,true);
  k.at(.415,1.183,.274,0,()=>loop(k,'iron',steel,0,0,0,.079,.061,.009),pi/2);
  k.beam('oak',0x9c754d,.47,.081,.232,.277,1.636,.277,.018);
  k.box('oak',0x827158,.47,.056,.232,.384,.084,.092,0,-.16);
  for(let i=0;i<10;i++) k.beam('iron',steel,.296+.036*i,.053,.205+i*.006,.296+.036*i,.01,.307+i*.006,.006);
  chaff(k,2,0xd0a673,.133,.071,.588,.31,.132,.24,-.64,.102);
  litter(k,.266,.51,.38,5);
  rattle(k,'chain',.223,.286,.51,.472);
}
export function bucket(k,tilted=false) {
  k.shade(.277,.31,.941,.79);
  k.at(.291,tilted?.266:.019,.319,0,()=>{
    const g=k.cluster('Pail',23,()=>{
      k.cyl('iron',0xb1ada0,0,.202,0,.183,.403,1.263,28,true);
      k.cyl('iron',iron,0,.202,0,.177,.389,1.269,28,true);
      k.cyl('iron',iron,0,.009,0,.185,.021);
      for(const y of [.03,.086,.107,.354,.399]) k.cyl('iron',y===.399?0xd2c6ae:steel,0,y,0,.189+y*.121,y===.399?.019:.009,1,28,true);
      for(const s of [-1,1]) {
        k.box('iron',iron,s*.226,.32,0,.016,.113,.061);
        for(const y of [.296,.344]) k.ball('iron',steel,s*.236,y,0,.023);
        k.at(s*.241,.352,0,pi/2,()=>loop(k,'iron',steel,0,0,0,.032,.039,.006,10));
      }
      k.line('iron',0x766351,[[-.241,.358,0],[-.258,.435,0],[-.236,.518,0],[-.18,.58,0],[-.095,.611,0],[.095,.611,0],[.18,.58,0],[.236,.518,0],[.258,.435,0],[.241,.358,0]],.007);
      k.beam('oak',leather,-.089,.611,0,.089,.611,0,.022);
      if(!tilted) k.cyl('enamel',0x443d2d,0,.142,0,.195,.011,1,28);
    },true);
    const initial=g.quaternion.clone();
    let time=0;
    rattle(k,'pail',0,.165,0,.765,()=>{time=.87;});
    k.motion.push(dt=>{
      if(time<=0)return;
      time=Math.max(0,time-dt);
      g.quaternion.copy(initial);g.rotateZ(.156*time*Math.sin(28*time));
    });
  },0,tilted?-pi/2:0);
}
export function lantern(k) {
  k.shade(.12,.119,.391,.4);
  hurricane(k,.12,0,.119,6.35,5.7,true);
}
function feedSack(k,x,z,h,open) {
  k.shade(x,z,.791,.77);
  // Pinched Hessian gathered under a drawstring, or folded back around the corn.
  const radius=t=>.19+.038*Math.sin(t*pi)-(open?.021:.161)*t**5;
  const sack=(u,v)=>{
    const a=u*2*pi,t=1-v,r=radius(t)+.014*Math.sin(8*a+t*4)+.012*Math.cos(13*t+4*a);
    return [x+.072*t*t+r*Math.cos(a),.005+h*t+.01*Math.cos(a*6+t*3),z+r*.86*Math.sin(a)];
  };
  k.drape(0xd4b785,28,14,sack,'linen',1.34,h);
  for(const t of [.214,.252,.72]) k.drape(t===.72?0x72472d:0x4c5753,28,2,(u,v)=>{
    const p=sack(u,t+v*.024),a=u*pi*2;
    p[0]+=.004*Math.cos(a);p[2]+=.004*Math.sin(a);
    return p;
  },'linen',1.34,.017);
  if(open) {
    k.ball('straw',0xcfa06b,x+.065,h-.045,z,.355,.141,.294);
    for(let i=0;i<24;i++) {
      const a=k.rand()*pi*2, r=.14*k.rand();
      k.ball('oak',i%3?0xc48e46:0xe8c597,x+.065+r*Math.cos(a),h+.027-r*r*1.61,z+r*Math.sin(a)*.8,.023,.012,.012);
    }
  } else {
    k.cyl('linen',0x765235,x+.071,h-.015,z,.055,.036,1,14);
    k.drape(0xd4b785,24,4,(u,v)=>{
      const a=u*pi*2,r=.043+.062*v+.018*Math.sin(a*7);
      return [x+.071+r*Math.cos(a),h+.059*v+v*.017*Math.cos(a*4),z+r*Math.sin(a)];
    },'linen',.52,.077);
  }
}

export function trough(k) {
  k.shade(1.15,.36,3.256,1.36);
  k.block(1.15,.395,.36,2.296,.791,.718);
  for(const x of [.1,2.2]) {
    for(const s of [-1,1]) k.beam('oak',leather,x,.037,.36+s*.336,x,.786,.36-s*.28,.085,true);
    k.box('oak',0xa57b4d,x,.588,.36,.073,.341,.689);
  }
  for(const z of [.051,.669]) k.box('chestnut',0xdeb687,1.146,.604,z,2.234,.348,.066,z<.36?-.173:.173);
  k.box('oak',leather,1.15,.409,.36,2.208,.057,.516);
  k.box('enamel',0x4c5741,1.15,.576,.36,2.021,.012,.532);
  for(const x of [.104,2.191]) {
    k.box('iron',iron,x,.599,.741,.056,.351,.02,.17);
    for(const y of [.48,.716]) k.ball('iron',steel,x,y,.749+.18*(y-.589),.035,.034,.022);
  }
  k.panel('streaks',0x764225,.865,.593,.742,1.332,.348,0,.173);
  k.panel('residue',0x45362a,1.126,.012,.857,2.539,1.121,0,-pi/2);
  litter(k,.819,.747,.72,11);
  for(let i=0;i<4;i++) chaff(k,2+i%2,0xbe9b61,.342+i*.31,.59,.366,.282,.105,k.rand()*pi,-pi/2);
  feedSack(k,2.548,.081,.625,true);
  feedSack(k,3.031,.019,.671,false);
  k.box('oak',0xae8457,1.809,.798,.351,.483,.041,.746);
  anchor(k,'cord',1.819,.819,.425);
}
function shoe(k,x,y,z,turn) {
  k.at(x,y,z,0,()=>{
    const pts=[];
    for(let i=0;i<=16;i++) {
      const a=pi*(.215+i*1.57/16);
      const u=.07*Math.sin(a),v=.087*Math.cos(a);
      pts.push([u,v,0]);
      if(i%2===1) k.ball('iron',0x211812,u,v,.009,.009,.012,.004);
    }
    k.line('iron',0xaa9780,pts,.023,true);
    for(const s of [-1,1]) k.box('iron',steel,s*.046,.073,0,.029,.021,.036);
  },0,turn);
}

function tackRail(k,length) {
  k.box('oak',0x93603e,0,0,0,length,.163,.065);
  k.panel('streaks',0xb79b78,0,-.277,-.025,length,.733);
  for(const s of [-1,1]) {
    k.box('iron',0x664531,s*(length*.5-.041),0,.034,.047,.165,.015);
    for(const y of [-.053,.053]) k.ball('iron',steel,s*(length*.5-.041),y,.044,.019);
  }
}

function bridle(k,x,y,z) {
  k.at(x,y,z,0,()=>{
    k.line('iron',steel,[[0,0,0],[0,-.026,.162],[0,.055,.181]],.014);
    for(let i=0;i<3;i++) {
      const span=.34+i*.111;
      const strap=(u,v)=>{
        const a=u*2*pi, r=.107+.018*i;
        return [(r+.017*Math.cos(4*a))*Math.sin(a)+.038*i*(1-Math.cos(a)),span*(Math.cos(a)-1)+.009,.086+.047*Math.sin(2*a+i)+v*.036];
      };
      k.drape(i===1?0xa46b41:0x55301f,32,1,strap,'leather',2*span+.4,.039);
      loop(k,'iron',i===1?steel:brass,.076*i,-2*span-.014,.102+.047*Math.sin(i),.042,.051,.008,12);
    }
    k.line('leather',leather,[[-.119,-.416,.112],[.147,-.466,.148],[.21,-.648,.09],[.091,-.794,.085]],.026,true);
    for(const x of [-.089,.109]) {
      k.box('iron',brass,x,-.419,.151,.071,.052,.012,0,0,-.16);
      k.box('leather',leather,x,-.419,.159,.034,.041,.01);
    }
  });
}

function farrier(k) {
  // Cold shoeing station; keep the anvil on the existing saddle-stand footprint.
  k.shade(1.113,.46,.795,.81);
  k.cyl('oak',0x745237,1.136,.354,.43,.228,.708,.908,15);
  for(const y of [.116,.642]) k.cyl('iron',iron,1.136,y,.43,.236-y*.028,.057,1,15,true);
  k.cyl('maple',0xac7850,1.136,.712,.43,.205,.019,1,15);
  k.soft('iron',0x584739,1.13,.751,.425,.328,.063,.214);
  for(const s of [-1,1]) k.box('iron',0x736758,1.13+s*.082,.832,.425,.067,.141,.158,0,0,-s*.412);
  k.box('iron',0x665647,1.13,.819,.425,.156,.142,.134);
  k.soft('iron',0x918677,1.16,.924,.425,.406,.111,.159);
  k.box('iron',0xc7bba4,1.16,.977,.425,.409,.017,.158);
  k.box('iron',0x251d18,1.012,.987,.425,.032,.005,.032);
  k.at(1.351,.913,.425,0,()=>k.cyl('iron',0x847668,0,.104,0,.069,.228,.123,16),0,-1.371);
  k.at(1.089,.996,.398,.671,()=>{
    k.beam('oak',0xa3754f,0,.022,-.036,0,.013,.365,.018);
    k.soft('iron',iron,0,.02,0,.161,.057,.057);
    k.box('iron',steel,.082,.02,0,.017,.058,.059);
  });
  k.at(1.69,1.935,-.324,0,()=>{
    tackRail(k,1.405);
    for(let i=0;i<4;i++) {
      const x=-.495+.253*i;
      k.beam('iron',steel,x,0,.024,x,.026,.132,.008);
      shoe(k,x,-.056,.083,pi+.14*i-.17);
    }
    bridle(k,.476,0,.03);
    // The nail tin, rasp and tongs live under a narrow shelf, clear of the aisle.
    k.box('oak',0x8a623f,-.107,-.465,.13,1.053,.047,.283);
    for(const x of [-.56,.267]) k.beam('iron',iron,x,-.694,0,x,-.48,.258,.014);
    for(let j=0;j<2;j++) {
      const x=-.461+.216*j;
      k.cyl('iron',j?steel:0x745b41,x,-.376,.109,.082,.132);
      for(let i=0;i<11;i++) k.beam('iron',steel,x,-.387,.11,x-.067+k.rand()*.13,-.285+k.rand()*.076,.063+k.rand()*.09,.005);
    }
    for(const s of [-1,1]) k.line('iron',steel,[[s*.062,-.364,.08],[s*.071,-.398,.231],[0,-.529,.316],[-s*.063,-.945,.352]],.012);
    k.ball('iron',brass,0,-.529,.316,.038);
    k.box('iron',steel,.21,-.529,.285,.047,.273,.017,.266);
    k.beam('oak',leather,.21,-.66,.251,.21,-.796,.214,.018);
  });
  litter(k,1.23,.64,.381,7);
}

function saddle(k,second) {
  const hide=second?0x71462e:0x865637, piping=0xc08d5a;
  // Wool saddle blanket over a timber horse. Side stripes follow the folds.
  const cloth=(u,v)=>{
    const d=v*2-1;
    return [.531*(2*u-1),1.35-.659*d*d+.037*Math.sin(5*u+1.4)*d*d,
      (.346+.016*Math.sin(u*34+v*4))*Math.sin(d*1.54)];
  };
  k.drape(second?0x8f9b92:0xa47a56,28,22,cloth,'linen',1.07,1.61);
  for(const s of [-1,1]) {
    for(const band of [.016,.043]) k.drape(band<.02?0xd4b88c:0x472a1d,28,1,(u,v)=>{
      const p=cloth(u,(1+s)*.5-s*(band+.009*v));
      p[2]+=.005*s;
      return p;
    },'linen',1.08,.024);
  }
  const skirt=(u,v)=>{
    const t=v*2-1, a=u*2-1;
    return [.499*a*(1-.134*t*t),1.414-.498*t*t+.037*Math.sin(3*pi*u)+.057*a*a,
      (.349+.019*Math.cos(7*u))*Math.sin(t*1.61)];
  };
  k.drape(hide,28,21,skirt,'leather',.99,1.23);
  const seat=(u,v)=>{
    const t=2*v-1, a=u*2-1;
    const width=.239-.099*u+.041*Math.cos(u*2*pi);
    return [.395*a+.037*t*t,1.49+.185*a**4-.146*t*t-.063*u,t*width];
  };
  k.drape(second?0x482b23:0x553022,24,12,seat,'leather',.81,.464);
  for(const s of [-1,1]) {
    const edge=[], seam=[];
    for(let j=0;j<=20;j++) {
      const t=(1+s)/2;
      edge.push(seat(j/20,t));seam.push(skirt(j/20,t));
    }
    k.line('leather',0x9e7045,edge,.019);
    k.line('leather',piping,seam,.007);
    k.drape(hide,20,4,(u,v)=>{
      const p=seat(u,(s+1)/2);
      p[1]-=v*.158;p[2]+=s*.069*v;
      return p;
    },'leather',.795,.171);
    const strap=(u,v)=>[.133-.123*v+(u-.5)*(.053+.156*Math.sin(v*pi)**2),
      1.374-.785*v,s*(.257+.149*Math.sin(v*1.67)+.035*Math.sin(pi*v))];
    k.drape(hide,6,15,strap,'leather',.196,.811);
    for(const edge of [.063,.937]) k.drape(piping,1,16,(u,v)=>{
      const p=strap(edge+.026*u,v);p[2]+=s*.004;return p;
    },'leather',.006,.798);
    for(const x of [-.302,.284]) {
      k.ball('iron',brass,x,1.302,s*.326,.048,.049,.023);
      k.line('leather',0x563321,[[x,1.302,s*.321],[x+.029,1.113,s*.369],[x-.023,.94,s*.382]],.024,true);
      loop(k,'iron',brass,x-.023,.912,s*.382,.032,.043,.007,12);
    }
    loop(k,'iron',steel,.012,.519,s*.415,.084,.116,.012,16);
    k.box('iron',steel,.012,.405,s*.415,.197,.022,.098);
    k.soft('leather',0x4d2c21,.012,.646,s*.421,.078,.082,.042);
    k.box('iron',brass,.012,.66,s*.446,.088,.014,.013);
    for(let i=0;i<4;i++) k.ball('iron',0x352315,.036+.009*i,.749+.054*i,s*.434,.011);
  }
  // Rolled cantle, swell and leather-wrapped horn.
  const rim=[];
  for(let i=0;i<=16;i++) rim.push(seat(0,i/16));
  k.line('leather',hide,rim,.038);
  k.drape(hide,14,5,(u,v)=>{
    const p=seat(0,u);
    p[0]-=.034*v;p[1]-=.265*v;
    return p;
  },'leather',.549,.26);
  k.ball('leather',hide,.365,1.49,0,.211,.217,.502);
  k.cyl('leather',0x653b20,.366,1.615,0,.057,.157,.66);
  k.ball('leather',0x9d7042,.366,1.694,0,.129,.047,.118);
  k.cyl('iron',brass,.366,1.647,0,.049,.013);
  if(!second) {
    // Lariat thrown over the horn, tails hanging loose beyond the blanket.
    for(let j=0;j<4;j++) {
      const coils=[];
      for(let i=0;i<=30;i++) {
        const a=i*pi/15, t=(1-Math.cos(a))*.5;
        coils.push([.362+.141*Math.sin(a)-.116*t,1.644-t*(.853+.042*j),.04+.365*Math.sin(t*pi/2)**.5+.013*j]);
      }
      k.line('linen',j%2?0xb69666:0xd0b07e,coils,.009);
    }
    k.line('linen',0xd9b57c,[[.364,1.644,.051],[.467,1.451,.314],[.5,1.24,.403],[.472,.825,.429],[.458,.588,.468]],.009);
  }
}

export function tack(k,second) {
  k.shade(.657,.36,1.991,1.244);
  k.block(.65,.722,.401,1.315,1.456,.745,false);
  const x=second?.672:.452;
  k.at(x,0,.357,0,()=>{
    for(const u of [-.322,.322]) for(const s of [-1,1]) {
      k.beam('oak',0x895a33,u,.008,s*.291,u,1.321,0,.071,true);
      k.ball('iron',iron,u,.192,s*.279,.036);
      k.box('iron',iron,u,.061,s*.28,.083,.084,.076,-s*.207);
    }
    k.box('oak',0x69452d,0,.195,0,.732,.065,.069);
    for(const u of [-.322,.322]) k.box('oak',0x8b613f,u,.195,0,.079,.061,.517);
    k.box('oak',0x966237,0,1.294,0,1.019,.097,.285);
    saddle(k,second);
  });
  if(second) {
    anchor(k,'flash',.686,1.485,.377);
    k.at(1.431,1.954,-.324,0,()=>{
      tackRail(k,1.471);
      for(const u of [-.456,-.019,.403]) bridle(k,u,0,.029);
    });
  } else farrier(k);
  rattle(k,'chain',.582,.627,.766);
}
function manger(k) {
  k.at(2.452,0,5.494,pi,()=>{
    k.at(0,1.514,0,0,()=>tackRail(k,1.456));
    for(const y of [.634,1.32]) k.box('oak',0x845432,0,y,y*.383-.131,1.293,.08,.073);
    for(const s of [-1,1]) {
      k.beam('oak',0xab7c48,s*.616,.638,.119,s*.616,1.496,.018,.069,true);
      k.beam('iron',steel,s*.616,1.305,.375,s*.616,1.478,.021,.03,true);
      k.beam('iron',steel,s*.616,.641,.11,s*.616,1.315,.376,.029,true);
    }
    // Wall-mounted slatted rack, with clumps escaping through the bars.
    k.drape(0xffedcc,28,16,(u,v)=>{
      const t=Math.min(1,(1-v)*4/3),back=Math.max(0,1-4*v);
      const rise=.014*Math.sin(37*u+5*v)+.016*Math.sin(20*u)+.021*Math.cos(9*u);
      return [(u-.5)*1.151,.683+(.702+rise)*t+.024*Math.sin(pi*back),
        .076+.245*t-.027*t**7-.277*back+.009*Math.sin(36*u+v*4)];
    },'straw',1.15,.96);
    for(let i=0;i<9;i++) {
      const x=(i-4)*.123;
      k.beam('oak',i%3?0xac8055:0x775533,x,.646,.124,x,1.316,.366,.042,true);
      k.ball('iron',steel,x,1.313,.404,.018);
      chaff(k,4+i%2,0xe4cdaa,x,1.355+k.rand()*.088,.263,.413,.251,.45*k.rand(),.34*k.rand(),k.rand()*1.2-.6);
      chaff(k,2+i%2,0xd5b179,x,.943+.222*k.rand(),.237,.364,.177,.24,.55*k.rand(),k.rand()*1.82-.91);
      chaff(k,3+i%3,0xe4c9a2,x,.694+.084*k.rand(),.133,.332,.134,.27,.35,k.rand()*.78-.39);
    }
    k.panel('streaks',0x714934,0,.783,.012,1.476,1.429);
    litter(k,0,.587,.684,19);
    k.at(-1.189,1.895,0,0,()=>{
      tackRail(k,.781);
      bridle(k,.122,0,.039);bridle(k,-.174,.011,.039);
    });
  });
  k.at(.213,1.929,5.494,pi,()=>{
    tackRail(k,.827);bridle(k,.089,0,.024);
    shoe(k,-.21,-.064,.069,pi-.18);
  });
  k.panel('residue',0x553019,.861,.009,4.443,2.134,1.408,0,-pi/2);
  litter(k,.831,4.264,.661,13);
  litter(k,1.466,2.393,.96,9);
}

function hoist(k) {
  k.box('oak',0xa97547,-.299,2.299,0,.833,.097,.116);
  k.beam('oak',leather,0,1.929,0,-.571,2.264,0,.076,true);
  k.beam('iron',steel,-.621,2.331,0,-.621,2.032,0,.023);
  k.at(-.621,2.039,0,0,()=>{
    k.cyl('oak',0x724727,0,0,0,.146,.068,1,20);
    for(const y of [-.045,.045]) {
      k.cyl('iron',iron,0,y,0,.164,.021,1,20);
      k.cyl('iron',steel,0,y*1.42,0,.043,.021);
    }
  },pi/2);
  k.line('linen',0xb39161,[[-.77,.916,0],[-.77,2.047,0],[-.697,2.181,0],[-.568,2.183,0],[-.479,2.092,0],[-.064,.556,0]],.014);
  k.line('iron',steel,[[-.77,.971,0],[-.77,.862,0],[-.824,.828,0],[-.818,.777,0],[-.754,.754,0],[-.703,.78,0],[-.703,.826,0]],.016);
  for(let i=0;i<6;i++) k.at(0,.341+.035*i,0,0,()=>loop(k,'linen',0xbda078,0,0,0,.108,.101,.016,10),pi/2);
  k.line('linen',0x916e49,[[.082,.417,0],[.145,.109,.086],[.243,.017,.123],[.422,.017,.225],[.558,.017,.224]],.015);
  litter(k,.219,.223,.482,8);
}

// The middle is swept clear for the cart. Matted bedding gathers under
// the kickboards, with loose straw kicked into the lane at the gates.
function aisle(k) {
  for(const [x,z,width,depth] of [[.12,2.03,.28,1.76],[.12,6.81,.47,3.61],[.12,12.43,.48,3.39],
    [.12,16.83,.36,1.93],[3.88,2.16,.37,3.76],[3.88,8.29,.6,4.27],[3.88,12.38,.42,3.49],[3.88,16.87,.57,2.18]]) {
    k.at(x,0,z,x<2?pi/2:-pi/2,()=>{
      k.shade(0,.095,depth*1.39,width*2.48);
      k.drape(0xc3a679,13,3,(u,v)=>{
        const ridge=.69+.17*Math.sin(19*u+z)+.115*Math.cos(41*u);
        return [(u-.5)*depth,-.014+(.07+.095*ridge)*(1-v)**2*Math.sin(pi*u)+.018*Math.sin(17*u+9*v),
          -.045+v*width*ridge];
      },'straw',depth,width);
      for(let i=0;i<11;i++) {
        const u=(i+.38+k.rand()*.32)/11, along=(u-.5)*depth, reach=(.11+.71*k.rand())*width;
        chaff(k,i%2,i%3?0xe0c598:0xc7a66c,along,.025+.032*k.rand(),reach,.54+.31*k.rand(),.166+k.rand()*.132,.36*k.rand(),-1.056,.196*k.rand()-.092);
        chaff(k,2+i%4,0xe5c997,along,.021,reach+.101,.443,.237,k.rand()*pi,-1.47);
      }
    });
  }
  for(const [x,z] of [[.66,14.27],[.72,8.43],[3.22,15.06],[2.65,7.64],[3.15,5.83],[1.3,3.14]]) litter(k,x,z,.729,14);
  // Hemp line tied back clear of the passage, through a sheave bolted
  // to the eighth crossbeam. Leave the lantern and its sightline clear.
  const z=.813+7*1.808;
  k.at(2.96,2.81,z,0,()=>{
    for(const s of [-1,1]) k.box('iron',iron,0,.168,s*.091,.071,.423,.024);
    k.at(0,0,0,0,()=>{
      k.cyl('oak',0x8f6842,0,0,0,.124,.137,1,14);
      for(const s of [-1,1]) k.cyl('iron',steel,0,.112*s,0,.031,.026,1,7);
    },pi/2);
    k.box('iron',iron,-1.77,.218,0,.081,.116,.063);
    k.beam('iron',steel,.938,-1.389,.323,.756,-1.389,.323,.019);
    k.line('linen',0xd9b277,[[-1.77,.191,0],[-1.192,-.049,0],[-.663,-.136,0],[-.294,-.065,0],[-.077,.105,0],[.031,.131,0],[.12,.051,0],[.791,-1.329,.323]],.017);
    k.line('linen',0xb48251,[[.791,-1.329,.323],[.813,-1.433,.268],[.833,-1.437,.412],[.722,-1.492,.382],[.751,-1.773,.387],[.819,-2.028,.352]],.014);
  });
}

// Furnish the far side as seen *from* the hide. Wall mounts sit on the existing
// studs, and the tackle is secured to the loft's standing lamp posts.
export function barnDetails(k,room) {
  switch(room) {
    case 'aisle': aisle(k);break;
    case 'box2': manger(k);break;
    case 'hay':
      k.at(2.194,1.914,3.86,-pi/2,()=>{
        tackRail(k,1.253);bridle(k,-.489,0,.039);bridle(k,.421,0,.039);
      });
      litter(k,1.728,2.81,.641,14);
      break;
    case 'loft': k.at(.19,0,3.067,0,()=>hoist(k));break;
    case 'gallery':
      k.at(2.38,0,4.689,pi,()=>hoist(k));
      break;
  }
}

export function basket(k,linen) {
  k.shade(.36,.36,1.147,1.131);
  k.block(.366,.297,.366,.693,.594,.694,false);
  k.cyl('cane',0xe8c38d,.366,.282,.366,.271,.556,1.251,19,true);
  for(const i of [0,1,9,10]) k.cyl('oak',i%2?straw:0xae7440,.366,.035+.05*i,.366,.281+i*.007,.037,1.013,19,true);
  for(let j=0;j<13;j++) {
    const a=j*pi*2/13;
    k.beam('oak',straw,.366+.282*Math.cos(a),.011,.366+.282*Math.sin(a),.366+.346*Math.cos(a),.566,.366+.346*Math.sin(a),.014);
  }
  for(let i=0;i<4;i++) k.soft('linen',[0x94775d,0xe3d5b9,0x7a7c77,linen?0xd2c9aa:0x945333][i],.369,.273+.078*i,.365,.431,.139,.374,.077,i*.763,.071);
  loop(k,'oak',straw,.368,.518,.374,.313,.257,.026,14);
}
export function net(k) {
  const pt=(u,v)=>[1.34+u*2.534+.323*Math.sin(v*pi),2.281-v*1.681-.329*Math.sin(pi*u),.149+.113*Math.sin(pi*v)+.103*Math.cos(11*u)];
  for(let i=0;i<=18;i++) {
    const a=[];
    for(let j=0;j<=9;j++) a.push(pt(i/18,j/9));
    if(i===0||i===18) {
      const [x,y,z]=a[0];
      k.beam('iron',iron,x,y,-.002,x,y,z+.024,.018);
    }
    k.line('linen',i%6===0?straw:0x826f55,a,.005);
    if(i%2===0) k.ball('oak',i%4===0?0xbf5d2b:straw,...a[0],.099,.148,.102);
  }
  for(let i=0;i<=12;i++) {
    const a=[];
    for(let j=0;j<=12;j++) a.push(pt(j/12,i/12));
    k.line('linen',0x80694f,a,i%12===0?.013:.005);
  }
}
