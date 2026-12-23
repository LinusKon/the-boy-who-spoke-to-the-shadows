import {chair, rattle, books} from './family.js';
import {flask} from './heirlooms.js';
import {plant,porchFern} from './foliage.js';
import {basket, bucket, net, rope as hank} from './stable.js';
import {bicycle} from './bicycle.js';
import {teaTable} from './porch-table.js';
import {breeching,bridle,collar,halter,lines,peg} from './tack.js';
import {crumple,drift,gather} from './form.js';
import {smooth} from '../rules.js';
import {rope,settled,skin,spline,wire} from './sweep.js';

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
    // Stood on end in their threes. The last of them have leant over.
    settled(k,14,()=>{
      for(let i=0;i<3;i++) k.scan('book',.79+.187*i,.146-.004*i,.13,i===1?pi:0,{scale:1.16,rz:(i===1?-1:1)*(pi/2+(i===2?.07:0)),tint:[0xc79a80,0xffffff,0x9fae9c][i]});
    });
    k.panel('album',ceramic,.309,.601,.112,.248,.321,0,-.093,1);
    k.box('varnish',leather,.309,.607,.091,.29,.351,.025,-.093);
    plant(k,.649,.44,.141,.628);
  }
}

// Run off the rug in the middle of a journey. The carriages are gone.
export function train(k) {
  settled(k,13,()=>{
    k.shade(0,0,.72,.32,.017);
    k.scan('locomotive',0,.017,0,.12,{scale:1.55});
  });
}

// One rail to an animal, or to a job. Named by where it hangs, not dealt out
// at random: the pair of blinkered bridles belongs with the two hames.
const rails={
  65:(k,a,b)=>{bridle(k,a,1.985,{turn:.5,size:1.24});halter(k,b,2.0,0,{seed:12});},
  61:(k,a,b)=>{collar(k,a,2.36);bridle(k,b,1.985,{turn:-.3});},
  53:(k,a,b)=>{breeching(k,a,1.99,.01);bridle(k,b,1.985,{turn:.2,size:1.26,tint:0xd8c6b6});},
  58:(k,a,b)=>{lines(k,a,1.99,.02);collar(k,b,2.36,{turn:.3,tint:0xa38d7c});},
};
export function harness(k,stall=false) {
  settled(k,53,()=>{
    k.eased('oak',oak,.445,1.955,.024,.939,.12,.062,.005,0,0,.004);
    // The stall boards stop at chest height; carry the rack up to the beam.
    for(const x of [.084,.804]) {
      k.box('oak',0x7a5a40,x,stall?2.276:1.696,-.043,.096,stall?1.864:.704,.103);
      for(const y of [1.93,1.982]) k.ball('iron',0x8a7c6a,x,y,.057,.019,.019,.009);
    }
    const [a,b]=[.169,.622];
    const z=Math.round(k.point(0,0,0).z);
    // A collar stands half a metre off the wall, so it goes above head height.
    for(const x of [a,b]) peg(k,x,z===61&&x===a||z===58&&x===b?2.36:1.985);
    rails[z](k,a,b);
  });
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

function milkCan(k,x,z,scale) {
  k.shade(x,z,.78,.8);
  k.block(x,.33*scale,z,.34*scale,.66*scale,.34*scale);
  k.scan('milkcan',x,0,z,z*3.7,{scale:1.1*scale,tint:scale<.9?0xd9d2c4:0xffffff});
}

function porchTable(k) {
  k.at(-.864,0,4.712,.084,()=>{
    teaTable(k);
    rattle(k,'glass',-.123,.682,.061,.542);
  });
}

// Pinned up by its tail, the way it dries without marks: yoke and collar hang
// lowest, and the empty sleeves reach further down than the shirt itself.
function shirt(k,at,dye,trim) {
  const long=.69,seed=k.house==='white'?21:8;
  const half=d=>.279-.018*smooth(.3,.5,d)-.012*Math.sin(d*7)-.176*smooth(.575,long,d);
  const cloth=(side,u,v,out=0)=>{
    const d=v*long,s=2*u-1,[x,y]=at(.5+s*.46),z=at(.5)[2],open=side>0?.018*smooth(.3,0,d)*Math.sign(s)*(1-Math.abs(s)):0;
    const round=Math.sqrt(Math.max(0,1-s*s)),pin=smooth(0,.16,d),fold=gather(s*2.1+.35*d+side*.3,seed+side);
    const drape=(.021*fold+.014*drift(s*3.2+seed,d*4.1))*pin+.012*crumple(s*2.4,d*5,seed)*smooth(.35,.7,d);
    return [x+.012+side*(round*(.012+.05*pin*Math.sin(Math.min(1,d/.62)*pi*.62))+out)+drape*(.35+.65*round)+.085*d*d,
      y-.012-d-.035*(1-Math.abs(s)**3)*(1-pin*.6)-.012*Math.abs(s)*pin,z+s*half(d)+open+.02*d*drift(d*3,seed),
      1-.4*Math.max(0,-fold)*pin*round];
  };
  for(const side of [-1,1]) k.drape(dye,34,24,(u,v)=>cloth(side,side>0?1-u:u,v),'linen',.56,long);
  // Placket down the front with its buttons, one of them lost.
  k.drape(dye,3,24,(u,v)=>cloth(1,.532-.064*u,v,.0035),'linen',.036,long);
  for(const u of [.471,.529]) wire(k,'linen',trim,Array.from({length:25},(_,i)=>cloth(1,u,i/24,.0045).slice(0,3)),.0011,{sides:3});
  for(let i=0;i<7;i++) if(i!==2) {const [x,y,z]=cloth(1,.5,.08+.137*i,.007);k.ball('enamel',ceramic,x,y,z,.005,.011,.011);}
  // Breast pocket, upside down like the rest, flap side empty.
  k.drape(dye,8,7,(u,v)=>cloth(1,.795-.2*u,.5+.2*v,.0045+.004*Math.sin(u*pi)),'linen',.11,.13);
  wire(k,'linen',trim,[[.795,.7],[.795,.5],[.695,.485],[.595,.5],[.595,.7]].flatMap(([u,v],i,l)=>i?[0,.5].map(t=>[l[i-1][0]+(u-l[i-1][0])*(t+.5),l[i-1][1]+(v-l[i-1][1])*(t+.5)]):[[u,v]]).map(([u,v])=>cloth(1,u,v,.006).slice(0,3)),.0012,{sides:3});
  // Yoke seam across the shoulders, then collar and stand fallen open.
  for(const side of [-1,1]) wire(k,'linen',trim,Array.from({length:19},(_,i)=>cloth(side,.04+.92*i/18,.84,.003).slice(0,3)),.0011,{sides:3});
  const [nx,ny,nz]=cloth(1,.5,1);
  for(const lift of [0,1]) k.drape(lift?dye:trim,26,4,(u,v)=>{
    const t=2*pi*(u-.5)*.93,flare=lift?.052+.035*v:.052,wave=.006*Math.sin(5*t);
    return [nx-.042+(flare*.62+wave*v)*Math.cos(t),ny+.018-(lift?.03:.036)*v-(lift?.026*v*Math.abs(Math.sin(t/2))**4:0),nz+(flare*1.72)*Math.sin(t)*(1+.12*v),.72+.28*v];
  },'linen',.4,.05);
  for(const s of [-1,1]) {
    const [x,y,z]=cloth(1,s>0?1:0,.79),swing=s*.03;
    const path=spline([[x-.02,y+.1,z-s*.012],[x-.012,y+.02,z+s*.034],[x+.01,y-.1,z+s*.052],[x+.034,y-.27,z+s*.047+swing*.4],[x+.047,y-.43,z+s*.05+swing],[x+.05,y-.535,z+s*.046+swing]],.036);
    const sleeve=(wide,deep)=>(t,i)=>Array.from({length:17},(_,j)=>{
      const b=-2*pi*j/16,c=Math.cos(b),q=Math.sin(b),w=wide*(1-.4*t)*(1+.05*drift(i*.9,j*.6+s)),e=.012*drift(i*.8+s*4,c*2)*(1-t);
      const elbow=.009*Math.sin(i*2.3+c*2)*Math.exp(-(((t-.5)*5)**2));
      return [(w+e)*c,(deep*(1-.25*t)+elbow)*q+.012*gather(c*1.2+s,t*2+seed)*.6,c,q,j/16*.36,1-.22*Math.max(0,-Math.sin(i*2.3+c*2))*Math.exp(-(((t-.5)*5)**2))];
    });
    skin(k,'linen',dye,path,sleeve(.092,.034),{face:[1,0,0]});
    skin(k,'linen',trim,path.slice(-3).map(([a,b,c])=>[a,b-.004,c]),(t,i)=>sleeve(.0945,.0365)(.9+.1*t,path.length-3+i),{face:[1,0,0]});
    const [ex,ey,ez]=path.at(-1);k.ball('enamel',ceramic,ex+.03,ey+.02,ez-s*.02,.005,.011,.011);
  }
}

function laundry(k) {
  const line=u=>[-1.852+.032*Math.sin(pi*u),2.193-.184*Math.sin(pi*u),.232+2.424*u];
  rope(k,0xb7a27c,Array.from({length:15},(_,j)=>line(j/14)),.0045,{smooth:false,sides:5});
  const white=k.house==='white';
  for(const [start,width,len,dye] of [[.033,.207,.77,white?0xc49f8a:0xd6c79e],[.336,.241,.841,white?0x84a6a4:0x94afba],[.696,.257,.624,white?0xe2d3b7:0xe2c9a0]]) {
    const worn=start===.336;
    const pegs=()=>{for(const u of worn?[.07,.93]:[.061,.919]) {
      k.at(...line(start+u*width),.119,()=>{
        k.eased('oak',0xd6a46b,.013,.022,0,.014,.089,.015,.002,0,0,-.109);
        k.detail(()=>k.eased('oak',oak,-.005,.022,0,.014,.089,.015,.002,0,0,.109));
        k.beam('iron',0x74614c,.004,.015,-.012,.004,.015,.012,.006);
      });
    }};
    if(worn) {shirt(k,u=>line(start+u*width),dye,white?0x8fa9a6:0x7f98a3);pegs();continue;}
    const hem=start<.1?0x943f32:0x445f5c;
    const cloth=(u,v,bias=0)=>{
      const [x,y,z]=line(start+u*width);
      const roll=(.027*gather(u*2.6+start*7+.4*v,start*50)+.013*drift(u*4+start*9,v*3))*Math.min(1,.3+2*v);
      const sag=.035*Math.sin(pi*u)*Math.sin(3*v)+.027*v*Math.cos(11*u+start);
      return [x+.009+roll*Math.sin(2.4*v)+v*v*(.094+.055*Math.cos(7*u))+bias,
        y-len*v-sag,z+v*(.05*Math.sin(3*v+start*17)+.041*(u-.5))];
    };
    const mat='ticking';
    k.drape(dye,32,14,cloth,mat,width*2.42,len);
    // The folded return is on the far side of the rope.
    k.drape(dye,24,5,(u,v)=>{
      const [x,y,z]=cloth(u,.091*v);
      return [x-.011*(1-Math.cos(v*pi)),y+.009*(1-v),z];
    },mat,width*2.42,.082);
    {
      for(const [offset,size] of [[.865,.009],[.89,.033],[.934,.008],[.984,.016]]) {
        k.drape(hem,32,1,(u,v)=>cloth(u,offset+size*v,.0025),'linen',width*2.42,len*size);
      }
      for(let j=0;j<27;j++) {
        const [x,y,z]=cloth((j+.5)/27,1);
        k.beam('linen',dye,x,y,z,x+.005,y-.019-.009*Math.sin(j*4),z+.004,.0027);
      }
    }
    pegs();
  }
  for(const u of [0,1]) {
    const [x,y,z]=line(u);
    k.beam('iron',leather,x,y,z,x,2.674,z,.009);
    k.ball('iron',brass,x,y,z,.019);
  }
}

function rocker(k,x,z,angle,shawl) {
  // The scan looks along +X.
  function build() {
    k.scan('rocker',0,0,0,-pi/2,{scale:1.07,tint:shawl?0xe2cfbc:0xffffff});
    if(!shawl) return;
    const throwPoint=(u,v)=>{
      const x=.036+.189*u-.019*v;
      const b=.027*Math.cos(12*u+2*v)+.008*Math.cos(26*u-v);
      const t=Math.max(0,v-.25);
      return [x,1.2-.049*(x/.29)**2-.939*Math.abs(v-.25)+.019*Math.cos(7*u)*v+.092*t**6,
        -.475+b+.05*Math.tanh(49*(v-.25))+.46*t+.33*t**4];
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

// The tub is full, the board is still in it. Nobody wrung this out.
function washday(k) {
  k.at(11.13,0,9.46,.3,()=>{
    k.shade(0,0,.98,.96);
    k.block(0,.165,0,.5,.33,.5,false);
    k.scan('laundry-tub');
    k.scan('washboard',-.05,.16,.02,.12,{scale:1.08,rx:-.42});
  });
}

// Blade down, leather to the wall.
function oar(k,side) {
  k.scan('oar',-.235,.004,5.185+side*.13,-pi/2+side*.17,{scale:1.09,rx:-.079,rz:side*.03,tint:side>0?0xc9bba6:0xb3a48e});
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

const planned={farm:341,white:160,mill:90};
export function porchLife(k) {settled(k,planned[k.house],()=>furnishPorch(k));}
function furnishPorch(k) {
  if(k.house==='farm') {
    k.detail(()=>{
      k.at(-2.895,-k.base,9.948,-pi/2,()=>bicycle(k),-.131);
    });
    rocker(k,-.852,5.541,-1.342,false);
    rocker(k,-.773,3.945,-1.709,true);
    porchTable(k);laundry(k);
    milkCan(k,-.414,6.521,1.093);milkCan(k,-.727,6.868,.803);
    milkCan(k,-.519,11.093,.948);
    k.scan('bundles',-.2,1.38,6.77,-pi/2,{scale:1.08});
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
    washday(k);
    milkCan(k,1.227,9.599,1);
  } else if(k.house==='mill') {
    fern(k,-1.637,4.45,false);
    chair(k,-.612,7.969,-1.721,true);
    k.scan('straw-hat',-.6,.55,7.97,-1.2,{rx:.07});
    k.at(-.074,0,1.42,-pi/2,()=>net(k));
    k.at(-1.111,0,4.522,0,()=>hank(k));
    k.at(-.639,0,5.173,0,()=>bucket(k));
    for(const s of [-1,1]) oar(k,s);
  }
}
