import {rag} from './belongings.js';
import {drift,gather} from './form.js';
import {nub,pipe,skin,stand,vessel,wares} from './ware.js';

const {PI:pi,sin,cos,abs,max,min}=Math, tau=2*pi;
const nickel=0xb7b0a0, china=0xece4d2, iron=0x3b3733, white=0xe6dabe;

// Taps are plated brass. The bell of each base sits in a smear of old putty.
const bell=[[0,.0005],[.027,.0005],[.0285,.0025],[.0275,.0055],[.0205,.0095],[.0165,.0165],[.0152,.028],[.0168,.0365],[.0205,.041],[.0208,.0455],[.0165,.0495],[.0118,.052],[0,.052]];
function handle(k,x,hot) {
  k.at(x,0,0,(hot?.31:-.22),()=>{
    k.shade(0,0,.088,.084,.0006);
    vessel(k,'metal',0,nickel,0,0,0,bell,{sides:24});
    vessel(k,'metal',0,nickel,0,.05,0,[[.0075,0],[.0075,.016],[.0118,.0195],[.0132,.0255],[.0118,.0315],[.0082,.0335]],{sides:18});
    for(const a of [0,pi/2]) k.at(0,.0757,0,a,()=>{
      pipe(k,'glaze',0,china,[[-.0415,0,0],[-.036,0,0],[-.022,0,0],[0,.0004,0],[.022,0,0],[.036,0,0],[.0415,0,0]],
        [.0068,.0083,.0054,.0062,.0054,.0083,.0068],{sides:12});
      for(const s of [-1,1]) pipe(k,'metal',0,nickel,[[s*.0118,0,0],[s*.0158,0,0]],[.0076,.0067],{sides:12,fine:2});
    });
    // The letter disc under its screwed collar. Red has faded faster than blue.
    vessel(k,'metal',0,nickel,0,.0815,0,[[.0112,0],[.0114,.0035],[.0102,.0048],[.0092,.0042],[.0092,.0034]],{sides:22,fine:2});
    vessel(k,'glaze',0,china,0,.0815,0,[[.0093,.0033],[.006,.0044],[0,.0047]],{sides:18,fine:2});
    const ink=hot?0x9b3d30:0x2f4d70;
    for(const [a,b,c,d] of hot?[[-.0032,-.004,-.0032,.004],[.0032,-.004,.0032,.004],[-.0032,0,.0032,0]]:
      [[.0034,-.0032,0,-.0044],[0,-.0044,-.0033,-.0015],[-.0033,-.0015,-.0033,.0015],[-.0033,.0015,0,.0044],[0,.0044,.0034,.0032]])
      pipe(k,'glaze',9,ink,[[a,.0862,b],[c,.0862,d]],[.0009,.0009],{sides:5,fine:1});
  });
}
export function faucet(k,x,y,z,reach=.115) {
  k.at(x,y,z,0,()=>{
    k.shade(0,0,.12,.11,.0007);
    vessel(k,'metal',0,nickel,0,0,0,bell.map(([r,h])=>[r*1.17,h]),{sides:26});
    const h=.245;
    pipe(k,'metal',0,nickel,[[0,.048,0],[0,.115,0],[0,h-.062,.004],[0,h-.021,.021],[0,h-.0015,reach*.42],[0,h,reach*.62],[0,h-.018,reach*1.02],[0,h-.052,reach*1.27],[0,h-.077,reach*1.31]],
      [.0135,.0118,.0113,.0111,.0109,.0109,.0109,.0113,.0116],{sides:18,fine:5});
    // Aerator, and a drop that has been getting ready for a while.
    k.at(0,h-.081,reach*1.31,0,()=>{
      vessel(k,'metal',0,nickel,0,0,0,[[.0092,-.0165],[.0128,-.0165],[.0137,-.0145],[.0137,-.0035],[.0124,-.0015],[.0092,0]],{sides:24});
      vessel(k,'metal',3,iron,0,-.0145,0,[[0,0],[.0094,0]],{sides:16,fine:1});
      vessel(k,'clear',2,0xc7d4d2,.0025,-.0172,.002,[[0,-.0088],[.0021,-.0076],[.0029,-.0052],[.0022,-.0022],[.0031,0]],{sides:12,fine:2});
    });
    for(const s of [-1,1]) handle(k,s*.108,s<0);
  });
}

// Beads on a link of wire, run along any curve.
export function beadChain(k,points,r=.0021) {
  let carry=0;
  for(let i=1;i<points.length;i++) {
    const [a,b,c]=points[i-1],[x,y,z]=points[i],l=Math.hypot(x-a,y-b,z-c);
    for(;carry<l;carry+=r*2.6) {
      const t=carry/l;
      nub(k,'metal',0,nickel,a+(x-a)*t,b+(y-b)*t,c+(z-c)*t,2*r);
    }
    carry-=l;
  }
  for(let i=1;i<points.length;i++) pipe(k,'metal',0,nickel,[points[i-1],points[i]],[r*.36],{sides:4,fine:1});
}
export function stopper(k) {
  k.shade(0,0,.085,.082,.0006);
  vessel(k,'glaze',9,0x23211f,0,0,0,[[0,0],[.0195,0],[.0215,.002],[.0238,.0135],[.0262,.0145],[.0265,.0175],[.0235,.0195],[.008,.0195],[0,.0192]],{sides:26});
  pipe(k,'metal',0,nickel,[[-.0045,.018,0],[-.004,.0265,0],[0,.0295,0],[.004,.0265,0],[.0045,.018,0]],[.0011],{sides:7});
}
// Cross bars let into a seat of plated brass, the pipe open and black below.
export function drain(k,x,y,z) {
  k.at(x,y,z,.35,()=>{
    vessel(k,'metal',0,nickel,0,0,0,[[.0355,-.0004],[.035,.0014],[.0305,.0022],[.0265,.001],[.0245,-.003],[.024,-.007]],{sides:32});
    vessel(k,'glaze',9,0x0c0a08,0,.0004,0,[[.0246,0],[0,-.0003]],{sides:20,fine:1});
    for(let i=0;i<3;i++) {
      const a=i*pi/3,c=cos(a)*.0255,s=sin(a)*.0255;
      pipe(k,'metal',0,0x8d8472,[[-c,.0004,-s],[0,.0015,0],[c,.0004,s]],[[.0019,.0013]],{sides:7,fine:2});
    }
  });
}

function shower(k) {
  // Riser, two standoffs and the swan neck are one bent pipe.
  pipe(k,'metal',0,nickel,[[.018,.01,.455],[.018,1.3,.455],[.018,2.04,.455],[.0215,2.112,.455],[.046,2.158,.455],[.1,2.176,.455],
    [.35,2.178,.455],[.404,2.163,.455],[.428,2.126,.455],[.433,2.094,.455]],[.0115],{sides:14});
  for(const y of [.716,1.68]) {
    vessel(k,'metal',0,nickel,.018,y-.019,.455,[[.0115,0],[.0172,.002],[.0185,.008],[.0185,.03],[.0172,.036],[.0115,.038]],{sides:18});
    if(y>1) pipe(k,'metal',0,nickel,[[.018,y,.455],[-.02,y,.455]],[.0075,.0075],{sides:10,fine:1});
  }
  pipe(k,'metal',0,nickel,[[.018,2.012,.455],[.021,2.163,.939]],[.0055],{sides:8,fine:1});
  k.at(.434,2.099,.455,0,()=>{
    vessel(k,'metal',0,nickel,0,0,0,[[0,-.0755],[.07,-.0765],[.0775,-.0745],[.0805,-.0705],[.079,-.0665],[.068,-.055],[.038,-.032],[.0205,-.0185],[.0155,-.0125],[.0172,-.006],[.0165,.001],[.0118,.003]],{sides:36,
      along:at=>.3+.05*at});
    // Eyelets, several of them limed shut.
    for(let j=0;j<5;j++) for(let i=0;i<max(1,j*7);i++) {
      const a=tau*i/max(1,j*7)+j*.4,r=j*.0148,shut=(i*7+j*3)%5===0;
      nub(k,'glaze',9,shut?0xb9b3a2:0x14110f,r*sin(a),shut?-.0772:-.0764,r*cos(a),.0036,shut?.0024:.0009,.0036);
    }
  },0,.278);
}

// Thick enough to have an edge, with a turned hem and dirty tracks.
function bathMat(k,colour) {
  k.shade(0,0,1.02,.71,-.004);
  const lie=(u,v)=>{
    const fold=.021*Math.exp(-abs(u*.3+v-.36)*24)*(1-u),y=.0085+fold+.0032*drift(u*9,v*7)+.011*max(0,u*v-.86)*7;
    return [(u-.5)*.76+.02*sin(u*3)*v,y,(v-.5)*.5+.01*sin(9*u+v*5)];
  };
  const size=(u,v)=>[u*.76,(1-v)*.5];
  skin(k,'ticking',null,colour,30,22,(u,v)=>lie(u,v),{uv:size});
  // Rolled hem right round, and two rows of tufting that catch the light.
  const edge=[];
  for(let i=0;i<=44;i++) {
    const t=i/44*4,s=Math.floor(t)%4,f=t%1,[u,v]=i===44?[0,0]:[[f,0],[1,f],[1-f,1],[0,1-f]][s],p=lie(u,v);
    edge.push([p[0],p[1]-.003,p[2]]);
  }
  pipe(k,'linen',null,colour,edge,[.0062],{sides:7,fine:1,open:true,uv:(u,t)=>[t*2.5,u*.04]});
  for(const [at,wide,c] of [[.09,.021,white],[.14,.01,white],[.86,.01,white],[.91,.021,white]])
    skin(k,'linen',null,c,2,24,(u,v)=>{const p=lie(at+(u-.5)*wide*1.3,.02+.96*v);p[1]+=.0022+.0015*sin(pi*u);return p;},{uv:(u,v)=>[u*wide,v*.5]});
}

export function bath(k) {
  shower(k);
  const farm=k.house==='farm',mill=k.house==='mill',colour=farm?0x466269:mill?0x797050:0xb08582;
  k.at(.68,.011,1.364,.18,()=>bathMat(k,colour));
  // It still floats, a little low on one side.
  if(farm) k.at(1.41,.574,.42,.6,()=>k.scan('duck',0,0,0,0,{scale:1.2}),.05,.09);
  else rag(k,mill?1.002:1.133,.695,.921,.273,.193,.47,colour,'linen');
  stand(k,'tonic',1.6,.689,.044,.33,{scale:.6,tint:mill?0xd8c8a0:farm?0xffffff:0xb8d8c0});
}

// Each leaf of the roll is wound about the spindle across two little
// brackets. At the farm the loose end has unrolled onto the wet tile.
export function dispenser(k,r) {
  wares(k);
  const farm=k.house==='farm';
  k.wall(r,'east',farm?3.52:.593,.647,()=>{
    for(const s of [-1,1]) {
      k.at(s*.074,0,0,0,()=>vessel(k,'metal',0,nickel,0,0,0,[[.0215,.0005],[.021,.004],[.0135,.0075],[.0085,.0105]],{sides:22}),pi/2);
      pipe(k,'metal',0,nickel,[[s*.074,0,.006],[s*.0745,-.003,.05],[s*.0745,-.002,.1],[s*.074,.002,.119]],[.0065,.0056,.0056,.0082],{sides:12});
    }
    const core=.021,full=farm?.047:.056;
    k.at(0,0,.115,0,()=>{
      vessel(k,'varnish',null,0x7a4a2b,0,-.073,0,[[0,0],[.0085,0],[.0105,.006],[.0105,.14],[.0085,.146],[0,.146]],{sides:16,fine:1});
      // Wound a little slack, the leaves stepped at the cut end.
      vessel(k,'linen',null,white,0,-.0565,0,[[core,0],[full*.6,.0012],[full-.002,.0004],[full,.0022],[full+.0005,.05],[full,.1108],[full-.002,.1126],[full*.6,.1116],[core,.113],[core,.113],[core,0]],
        {sides:34,fine:2,warp:(x,y,z,u)=>{const q=1+.022*cos(u*tau+1)+.009*sin(u*tau*2);return [x*q,y,z*q];}});
      vessel(k,'linen',null,0xa98a63,0,-.0568,0,[[core*.99,0],[core*.99,.1136],[core*.9,.1136],[core*.9,0]],{sides:22,fine:1});
    },0,pi/2);
    // The loose end keeps the curl of the roll, then falls plumb and rumples.
    const length=farm?.916:k.house==='mill'?.168:.217,drop=.638;
    const lay=(u,v)=>{
      const t=length*v,a=min(t/full,pi*.5),fall=max(0,t-full*pi*.5),down=min(drop-.012,fall),run=max(0,fall-down);
      const curl=farm?0:.034*max(0,v-.62)**1.6*4;
      const x=(u-.5)*.111,soft=smoothen(fall*9);
      return [x-.09*run+.004*soft*sin(t*17+u*2),
        full*cos(a)-down+.0009+(run?.0055+.0055*(1+sin(run*47+u*3))*min(1,run*14):0)+curl*.4,
        .115+full*sin(a)+.0008+soft*(.006*sin(t*9+u*3.1)+.0055*sin(u*7+t*4)*(1-abs(2*u-1)))+run*.86+curl,1-.1*soft*abs(sin(t*9+u*3))];
    };
    skin(k,'linen',null,white,10,farm?64:22,lay,{uv:(u,v)=>[u*.111,(1-v)*length]});
    // Perforations every eleven centimetres.
    for(let t=.115;t<length-.02;t+=.114) skin(k,'linen',null,0xb0a386,10,1,(u,v)=>{const p=lay(u,(t+.0016*v)/length);p[2]+=.0006;p[1]+=.0004;return p;},{uv:(u,v)=>[u*.111,v*.002]});
  });
}
const smoothen=t=>{t=min(1,max(0,t));return t*t*(3-2*t);};

// Waxed cotton on nine rings. The fullness gathers unevenly and swings out
// over the rim of the tub at the hem.
export function curtain(k,reach,color) {
  const seed=k.house==='mill'?3.1:k.house==='white'?7.7:1.3, rings=9, top=2.122;
  const pleat=u=>gather(u*rings*.98+.25,seed);
  const hang=(u,v)=>{
    const p=pleat(u),settle=.72+.28*v,tie=abs(sin(u*(rings-1)*pi));
    const wave=p*(.036+.017*v)*settle+.012*drift(u*17+seed,v*3.1)*v;
    return [.105+reach*u+.05*v*(u-.35)+.013*cos(u*rings*tau+1)*v,
      top-.013*tie*(1-v)-1.664*v+.018*v*drift(u*5+seed,9),
      .941+wave+.035*v*v,.62+.38*smoothen(.5+.9*p)];
  };
  skin(k,'linen',null,color,132,20,hang,{uv:(u,v)=>[u*1.35,(1-v)*1.664]});
  for(const [t,h,c] of [[0,.021,0xb9a98a],[.893,.019,0x7f8468],[.928,.006,0x7f8468],[.987,.012,0xa99b7f]])
    skin(k,'linen',null,c,132,1,(u,v)=>{const p=hang(u,t+h*v);p[2]+=.0024;return p;},{uv:(u,v)=>[u*1.35,v*h*1.66]});
  for(let j=0;j<rings;j++) {
    const u=j/(rings-1),x=.105+reach*u,z=hang(u,0)[2];
    // Brass eyelet, and a wire ring closed over the rail.
    k.at(x,top-.0085,z+.0015,0,()=>vessel(k,'metal',0,0xa98a52,0,0,0,[[.0042,-.0012],[.0085,-.0009],[.0088,.0008],[.0065,.0018],[.0042,.0012]],{sides:14,fine:1}),pi/2);
    const loop=[];
    for(let i=0;i<=12;i++) {const a=i/12*tau;loop.push([x+.004*sin(a*.5),2.1445+.031*cos(a),.9395+.0235*sin(a)+(z-.9395)*.5*(1-cos(a))/1.4]);}
    pipe(k,'metal',0,nickel,loop,[.0015],{sides:6,fine:2,open:true});
  }
}
