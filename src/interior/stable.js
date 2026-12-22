import {anchor,rattle} from './family.js';
import {hurricane} from './lanterns.js';
import {chaff,litter} from './haystack.js';
import {drift,gather} from './form.js';
const pi=Math.PI, leather=0x60351d, brass=0xbb8949, straw=0xc6a164, steel=0x969083, iron=0x473a2c;

function loop(k,m,c,x,y,z,w,h,r,n=16) {
  const pts=[];
  for(let i=0;i<=n;i++) pts.push([x+w*Math.cos(i*2*pi/n),y+h*Math.sin(i*2*pi/n),z]);
  k.line(m,c,pts,r);
}

// A single indexed sweep, instead of a pile of open hexagonal tubes. Let
// the three lays roll around the cord as it follows the uneven floor.
function hawser(k,path) {
  const rings=[];
  let distance=0;
  for(let i=0;i<path.length;i++) {
    const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
    const [x,y,z]=path[i],dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    distance+=Math.hypot(x-a[0],y-a[1],z-a[2]);
    rings.push([x,y,z,-dz/len,dx/len,distance]);
  }
  const n=path.length-1;
  k.drape(0xc59b68,n,6,(u,v)=>{
    const [x,y,z,nx,nz,s]=rings[Math.round(u*n)];
    const a=s*5.7-v*2*pi, r=v*6%2?.018:.024;
    return [x+nx*r*Math.cos(a),y+r*Math.sin(a),z+nz*r*Math.cos(a)];
  },'linen',distance,.139);
}

// Tarred eye and a single continuous spiral. The loose end crosses the coil
// twice before touching the ground, where the whipping has started to come off.
export function rope(k) {
  k.shade(.371,.363,1.08,.987);
  const coils=[],phase=k.seed*2*pi/4294967296;
  for(let i=0;i<=120;i++) {
    const a=i*pi/10,r=.046+.00243*i+.011*Math.sin(3*a+.023*i+phase)+.006*Math.cos(5*a);
    coils.push([.379+r*Math.cos(a),.023+.003*Math.sin(3*a),.365+r*.91*Math.sin(a)]);
  }
  const tail=[[.706,.039,.507],[.652,.052,.642],[.539,.065,.691],[.398,.073,.573],
    [.316,.072,.389],[.203,.071,.278],[.139,.061,.327],[.168,.059,.398],[.367,.078,.424],
    [.62,.071,.531],[.71,.031,.704],[.83,.022,.751],[.903,.019,.746]];
  // Cut the corners of the slack bight so the twisting cross section
  // cannot fold through itself on the return.
  for(let i=0;i<tail.length-1;i++) {
    const a=tail[i],b=tail[i+1];
    for(const t of [.24,.76])coils.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]),a[2]+t*(b[2]-a[2])]);
  }
  coils.push(tail.at(-1));
  hawser(k,coils);
  const tar=0x533522;
  for(let i=0;i<3;i++) {
    const x=.411+i*.014;
    k.line('linen',i===1?0x92683b:tar,[[x,.016,.161],[x,.049,.174],[x+.018,.052,.291],[x+.029,.024,.31]],.007);
  }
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
  k.eased('oak',0x9d825b,.47,.056,.232,.384,.084,.092,.008,0,-.16);
  k.detail(()=>{
    // The rake has a strapped socket and bent stays. A rawhide collar
    // holds the three feet of the rack together just below the bow.
    for(const s of [-1,1]) {
      k.beam('iron',iron,.447,.285,.239,.47+s*.149,.088,.232+s*.023,.007);
      k.ball('iron',steel,.47+s*.149,.094,.232+s*.023,.019);
      k.beam('iron',iron,.254,.491,.469,.22+s*.105,.387-s*.02,.497,.009);
    }
    k.beam('iron',0x765842,.448,.274,.238,.47,.086,.233,.022);
    for(let i=0;i<4;i++) k.at(.413,1.055+i*.025,.286,0,()=>{
      loop(k,'leather',i%2?0xa06937:0x855130,0,0,0,.051,.054,.014,9);
    },pi/2);
    k.beam('iron',iron,.403,1.038,.296,.413,1.166,.27,.024);
  });
  for(let i=0;i<10;i++) k.beam('iron',steel,.296+.036*i,.053,.205+i*.006,.296+.036*i,.01,.307+i*.006,.006);
  chaff(k,2,0xd0a673,.133,.071,.588,.31,.132,.24,-.64,.102);
  litter(k,.266,.51,.38,5);
  rattle(k,'chain',.223,.286,.51,.472);
}
const pailShell=[[.178,.005],[.188,.005],[.19,.018],[.184,.025],[.192,.079],[.197,.082],
  [.197,.089],[.194,.092],[.196,.102],[.2,.105],[.2,.111],[.197,.114],[.225,.343],
  [.231,.351],[.232,.358],[.228,.362],[.231,.394],[.24,.396],[.242,.406],[.238,.412],
  [.227,.412],[.223,.404],[.222,.393],[.177,.021]];
const grip=[[.007,-.091],[.023,-.089],[.025,-.081],[.019,-.066],[.017,0],[.019,.066],
  [.025,.081],[.023,.089],[.007,.091]];
export function bucket(k,tilted=false) {
  k.shade(.277,.31,.941,.79);
  k.at(.291,tilted?.266:.019,.319,0,()=>{
    const g=k.cluster('Pail',23,()=>{
      k.turned('iron',0xb1ada0,0,0,0,pailShell,1,1,24);
      k.cyl('iron',iron,0,.009,0,.185,.021,1,24);
      k.line('iron',0x785239,[[.066,.014,.177],[.083,.087,.179],[.112,.349,.201],[.115,.395,.203]],.004);
      for(const s of [-1,1]) {
        k.box('iron',iron,s*.226,.32,0,.016,.113,.061);
        for(const y of [.296,.344]) k.ball('iron',steel,s*.236,y,0,.023);
        k.at(s*.241,.352,0,pi/2,()=>loop(k,'iron',steel,0,0,0,.032,.039,.006,10));
      }
      k.line('iron',0x766351,[[-.241,.358,0],[-.258,.435,0],[-.236,.518,0],[-.18,.58,0],[-.095,.611,0],[.095,.611,0],[.18,.58,0],[.236,.518,0],[.258,.435,0],[.241,.358,0]],.007);
      k.at(0,.611,0,0,()=>k.turned('oak',0xae7949,0,0,0,grip,1,1,10),0,pi/2);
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
    const a=-u*2*pi,t=1-v,r=radius(t)+.014*Math.sin(8*a+t*4)+.012*Math.cos(13*t+4*a);
    return [x+.072*t*t+r*Math.cos(a),.005+h*t+.01*Math.cos(a*6+t*3),z+r*.86*Math.sin(a)];
  };
  k.drape(0xd4b785,28,14,sack,'linen',1.34,h);
  for(const t of [.214,.252,.72]) k.drape(t===.72?0x72472d:0x4c5753,28,2,(u,v)=>{
    const p=sack(u,t+v*.024),a=-u*pi*2;
    p[0]+=.004*Math.cos(a);p[2]+=.004*Math.sin(a);
    return p;
  },'linen',1.34,.017);
  const seam=[];
  for(let i=0;i<=14;i++)seam.push(sack(.684,i/14));
  k.line('linen',0x866137,seam,.006);
  if(open) {
    k.drape(0xf5d8a4,28,4,(u,v)=>{
      const a=-2*pi*u,p=sack(u,0),r=.022*Math.sin(v*2.3);
      return [p[0]+r*Math.cos(a),p[1]+.023*Math.sin(v*pi)-.063*v*v,p[2]+r*Math.sin(a)];
    },'linen',1.26,.097);
    k.ball('straw',0xcfa06b,x+.065,h-.045,z,.355,.141,.294);
    // The scoop rests half buried in the oats, handle against the rolled lip.
    k.detail(()=>k.at(x+.063,h+.033,z,.62,()=>{
      k.at(0,0,0,0,()=>{
        k.cyl('iron',0xb1a089,0,0,0,.056,.118,1.12,14,true);
        k.cyl('iron',iron,0,-.057,0,.056,.008);
        k.cyl('iron',steel,0,.057,0,.067,.009,1,14,true);
        k.cyl('oak',0xcb955a,0,-.148,0,.018,.189,1.26,10);
        k.cyl('iron',steel,0,-.079,0,.024,.049);
      },-2.14);
    }));
    for(let i=0;i<24;i++) {
      const a=k.rand()*pi*2, r=.14*k.rand();
      k.ball('oak',i%3?0xc48e46:0xe8c597,x+.065+r*Math.cos(a),h+.027-r*r*1.61,z+r*Math.sin(a)*.8,.023,.012,.012);
    }
  } else {
    k.cyl('linen',0x765235,x+.071,h-.015,z,.055,.036,1,14);
    k.ball('linen',straw,x+.074,h-.013,z+.054,.042,.031,.034);
    for(const s of [-1,1]) k.line('linen',0xa27e4f,[[x+.074,h-.016,z+.061],[x+.073+s*.033,h-.055,z+.115],
      [x+.079+s*.049,h-.141,z+.173],[x+.052+s*.058,h-.207+s*.034,z+.192]],.006);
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
    k.eased('oak',0xa57b4d,x,.588,.36,.073,.341,.689,.009);
  }
  for(const s of [-1,1]) k.at(1.146,.604,.36+s*.309,0,()=>{
    for(const j of [-1,1]) k.eased('chestnut',j<0?0xb08458:0xe8c69a,0,j*.087,0,2.234,.173,.066,.005);
    k.detail(()=>{
      k.eased('oak',0xb69467,0,.168,s*.006,2.278,.032,.09,.009);
      for(const x of [-.473,.501]) {
        k.eased('iron',0x624839,x,0,s*.041,.039,.322,.012,.003);
        for(const y of [-.124,.117]) k.ball('iron',steel,x,y,s*.048,.023,.023,.014);
      }
    });
  },s*.173);
  k.detail(()=>{
    for(const x of [.1,2.2]) {
      k.box('oak',0x5c432f,x,.324,.36,.138,.082,.534);
      k.at(x+(x<1?-.051:.051),.414,.36,0,()=>{
        k.cyl('iron',iron,0,0,0,.044,.029,1,10);
        k.cyl('iron',steel,0,0,0,.026,.052,1,6);
      },0,pi/2);
    }
    k.eased('oak',0x744123,1.15,.273,.36,2.205,.114,.105,.007);
    // A corroded drain collar with a wooden bung and its retaining chain.
    k.at(.326,.495,.696,0,()=>{
      k.cyl('iron',iron,0,0,0,.061,.024,1,16);
      k.cyl('iron',0xa87c4b,0,.012,0,.049,.019,1,12);
      k.cyl('oak',0x735537,0,.033,0,.036,.036,1.12,10);
    },pi/2+.173);
    k.line('iron',steel,[[.33,.494,.749],[.355,.426,.756],[.408,.404,.759],[.461,.437,.747],[.505,.696,.731]],.004);
    for(let j=0;j<5;j++) loop(k,'iron',steel,.384+j*.022,.408+.006*j*j,.758,.009,.014,.003,7);
  });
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
  k.eased('oak',0xae8457,1.809,.798,.351,.483,.041,.746,.006);
  k.detail(()=>{
    for(const x of [1.613,2.009]) {
      k.eased('iron',iron,x,.82,.353,.031,.007,.711,.002);
      for(const z of [.044,.668]) k.ball('iron',steel,x,.825,z,.021,.009,.021);
    }
    k.panel('streaks',0x6d3c25,1.822,.8198,.411,.329,.557,0,-pi/2);
    for(let i=0;i<19;i++) {
      const a=k.rand()*pi*2,r=k.rand()*.211;
      k.ball('oak',i%3?0xc18948:0xd5b970,2.638+Math.cos(a)*r,.01,.31+Math.sin(a)*r,.016,.014,.026);
    }
  });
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
  k.eased('oak',0x93603e,0,0,0,length,.163,.065,.006);
  k.panel('streaks',0xb79b78,0,-.277,-.025,length,.733);
  for(const s of [-1,1]) {
    k.box('iron',0x664531,s*(length*.5-.041),0,.034,.047,.165,.015);
    for(const y of [-.053,.053]) k.ball('iron',steel,s*(length*.5-.041),y,.044,.019);
  }
}

function bridle(k,x,y,z) {
  k.at(x,y,z,0,()=>{
    k.line('iron',steel,[[0,0,0],[0,-.026,.162],[0,.055,.181]],.014);
    // The crown folds over the peg. Cheeks turn toward the aisle and
    // double back through the bit. Hang each set by a different strap.
    k.detail(()=>{
      const lean=(k.rand()-.5)*.22,drop=.63+.174*k.rand(),tone=k.rand()<.5?0x955630:0x572a1c;
      const cheek=(s,t)=>[s*(.036+.089*Math.sin(t*2.39))+lean*t,.014-t*drop,.135+.033*Math.sin(t*3+s)];
      const crown=[];
      for(let i=0;i<=8;i++) crown.push([-.036*Math.cos(i*pi/8),.014+.029*Math.sin(i*pi/8),.135-.018*Math.cos(i*pi/8)]);
      k.line('leather',tone,crown,.016);
      const bit=[];
      for(const s of [-1,1]) {
        k.drape(tone,4,16,(u,v)=>{
          const [x,y,z]=cheek(s,v),angle=1.39*Math.exp(-v*6)+.25*Math.cos(v*5);
          return [x+.037*(u-.5)*Math.cos(angle),y,z+.037*(u-.5)*Math.sin(angle)+.004*Math.sin(u*pi)];
        },'leather',.038,drop);
        const [a,b,c]=cheek(s,1);
        loop(k,'iron',brass,a,b-.036,c,.046,.047,.008,12);
        k.line('leather',tone,[[a,b+.091,c],[a,b+.009,c-.009],[a,b,c+.008],[a,b+.074,c+.016]],.022,true);
        k.ball('iron',brass,a,b+.059,c+.029,.014);
        bit.push([a,b-.036,c]);
        const [bx,by,bz]=cheek(s,.41);
        k.at(bx,by,bz+.01,0,()=>{
          k.line('iron',brass,[[-.026,.024,0],[.026,.024,0],[.026,-.026,0],[-.026,-.026,0],[-.026,.024,0]],.005);
          k.beam('iron',steel,0,.029,.008,0,-.018,.012,.004);
          for(let i=0;i<3;i++) k.ball('leather',0x271810,0,-.053-.026*i,.002,.009);
        },0,.094*s+lean);
      }
      const [a,b]=bit;
      k.line('iron',steel,[a,[lean-.021,a[1]-.016,.166],[lean+.019,b[1]-.007,.169],b],.011);
      k.ball('iron',brass,lean,b[1]-.012,.166,.029);
      k.drape(0x723e24,12,1,(u,v)=>{
        const t=.21+.039*Math.sin(u*pi),a=cheek(-1,t),b=cheek(1,t);
        return [a[0]*(1-u)+b[0]*u,a[1]-.043*(v-.5),a[2]*(1-u)+b[2]*u+.017+.037*Math.sin(u*pi)];
      },'leather',.195,.046);
      // Long flat reins are hung behind the headstall, not wire circles.
      for(let j=0;j<2;j++) k.drape(j?tone:0x43251b,28,1,(u,v)=>{
        const a=u*2*pi,t=(1-Math.cos(a))*.5,twist=a*2+j;
        return [(.139+.039*j)*Math.sin(a)+(lean-.104*j)*t+.023*(v-.5)*Math.cos(twist),
          .022-(drop+.295+.132*j)*t,.064+.024*j+.021*Math.sin(twist)+.023*(v-.5)*Math.sin(twist)];
      },'leather',2.36,.025);
    });
    // Folded noseband and its sliding keepers.
    k.line('leather',leather,[[-.139,-.401,.138],[-.083,-.414,.192],[.086,-.433,.196],[.15,-.43,.14]],.032,true);
    for(const s of [-1,1]) {
      k.box('iron',brass,.082*s,-.424-.009*s,.203,.052,.056,.014,0,0,-.104);
      k.box('leather',0x693b27,.082*s,-.424-.009*s,.211,.028,.04,.011,0,0,-.104);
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
  k.detail(()=>{
    k.at(1.267,.994,.417,0,()=>shoe(k,0,0,0,-.46),-pi/2);
    for(const s of [-1,1]) {
      k.eased('iron',0x42362a,1.13+.141*s,.746,.425,.033,.074,.234,.006);
      for(const t of [-1,1]) k.cyl('iron',steel,1.13+.141*s,.784,.425+t*.093,.014,.013,1,6);
    }
    // Pincers left on a staple driven into the stump.
    k.beam('iron',iron,1.077,.632,.631,1.077,.642,.692,.012);
    for(const s of [-1,1]) k.line('iron',0x887c67,[[1.077,.648,.67],[1.077+s*.038,.617,.677],
      [1.077,.563,.678],[1.077-s*.028,.482,.674],[1.077-s*.052,.31,.668]],.01);
    k.ball('iron',brass,1.077,.563,.682,.03);
  });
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
      k.cyl('iron',j?steel:0x745b41,x,-.376,.109,.082,.132,1,16,true);
      for(const h of [-.432,-.31]) k.cyl('iron',0xa88c64,x,h,.109,.086,.009,1,16,true);
      k.cyl('iron',iron,x,-.344,.109,.081,.009,1,16);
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
      (.372+.009*Math.cos(7*u))*Math.sin(t*1.61)];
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
      1.374-.785*v,s*(.28+.137*Math.sin(v*1.67)+.054*Math.sin(pi*v)+.009*Math.sin(pi*u))];
    k.drape(hide,6,15,strap,'leather',.196,.811);
    for(const edge of [.063,.937]) k.drape(piping,1,16,(u,v)=>{
      const p=strap(edge+.026*u,v);p[2]+=s*.004;return p;
    },'leather',.006,.798);
    k.detail(()=>{
      // Welt laid into the rolled edge; the narrow floral-tooled panel
      // and twisted ties sit proud of the skirt rather than in the pad.
      k.drape(0x4f2b1c,28,2,(u,v)=>{
        const p=skirt(u,(1+s)*.5-s*(.006+v*.012));
        p[2]+=s*.004;return p;
      },'leather',.93,.022);
      const seam=[];
      for(let j=0;j<=16;j++) {
        const p=seat(j/16,s===1?.93:.06);
        p[1]+=.003;seam.push(p);
      }
      k.line('leather',0xd8a96b,seam,.003);
      for(let j=0;j<9;j++) {
        const t=.118+.046*j;
        const [x,y,z]=strap(.5,t+.167);
        k.ball('leather',0x4d2618,x,y,z+s*.003,.026,.032,.008);
        k.ball('leather',0xc78e50,x,y,z+s*.006,.016,.019,.006);
      }
      for(let i=0;i<23;i++) {
        const [x,y,z]=cloth((i+.5)/23,(1+s)*.5);
        const down=.018+.024*k.rand();
        k.drape(i%3?0xdac2a0:0xa78962,1,2,(u,v)=>[x+.015*(u-.5)+.008*Math.sin(i)*v,y-down*v,z+s*.012*v*v],'linen',.015,down);
      }
      for(let j=0;j<5;j++) k.box('iron',iron,.012,.418,s*.416+(j-2)*.017,.167,.008,.008);
    });
    for(const x of [-.302,.284]) {
      k.at(x,1.287,s*.344,s<0?pi:0,()=>{
        k.at(0,0,0,0,()=>{
          k.cyl('iron',0x73472c,0,0,0,.047,.012,1,16);
          k.cyl('iron',brass,0,.009,0,.039,.011,1,12);
          k.cyl('iron',0x654633,0,.014,0,.027,.005,1,10);
        },pi/2);
        k.ball('iron',0xe2bc7b,0,0,.019,.033,.033,.023);
        for(const t of [-1,1]) k.drape(0x7c481f,1,5,(u,v)=>[.013*(u-.5)+t*.04*v*v,
          -.015-v*(.106+t*.025),.032+.036*v+.016*Math.sin(v*pi)],'leather',.014,.122);
      });
      k.line('leather',0x563321,[[x,1.293,s*.339],[x+.029,1.113,s*.386],[x-.023,.94,s*.394]],.028,true);
      loop(k,'iron',brass,x-.023,.912,s*.394,.032,.043,.007,12);
    }
    loop(k,'iron',steel,.012,.519,s*.415,.084,.116,.012,16);
    k.box('iron',steel,.012,.405,s*.415,.197,.022,.098);
    k.soft('leather',0x4d2c21,.012,.646,s*.421,.078,.082,.042);
    k.box('iron',brass,.012,.66,s*.446,.088,.014,.013);
    for(let i=0;i<4;i++) {
      const [x,y,z]=strap(.47,.78+.045*i);
      k.ball('iron',0x352315,x,y,z+s*.004,.011);
    }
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
  for(let j=0;j<4;j++) k.cyl('leather',j%2?0x996136:0x59321f,.366,1.606+j*.009,0,.054-j*.001,.009,1,14,true);
  k.cyl('leather',0xc0894f,.366,1.694,0,.064,.008,1,16,true);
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
  k.eased('oak',0xa97547,-.299,2.299,0,.833,.097,.116,.008);
  k.detail(()=>{
    for(const s of [-1,1]) {
      k.eased('iron',iron,-.621,2.177,s*.079,.069,.35,.025,.006);
      k.eased('iron',0x785238,-.073,2.299,s*.067,.23,.092,.019,.005);
      for(const x of [-.621,-.152,-.008]) k.ball('iron',steel,x,2.31,s*(x<-.2?.097:.084),.032);
    }
    k.at(-.621,2.039,0,0,()=>{
      for(const s of [-1,1]) {
        k.cyl('iron',0xa48252,0,.059*s,0,.137,.007,1,20,true);
        k.cyl('iron',steel,0,.099*s,0,.034,.024,1,6);
        for(let i=0;i<6;i++) k.cyl('iron',0x251d16,.099*Math.sin(pi*i/3),s*.056,.099*Math.cos(pi*i/3),.018,.006,1,8);
      }
    },pi/2);
    for(let j=0;j<5;j++) k.cyl('linen',j%2?0x794524:0x925728,-.77,.942+j*.013,0,.022,.014,1,10,true);
    k.cyl('iron',0xa89072,-.77,.894,0,.032,.056,.74,10);
    k.cyl('iron',iron,-.77,.919,0,.031,.015);
    k.eased('iron',steel,-.056,.478,0,.108,.131,.166,.009);
    k.line('linen',0xb98752,[[.113,.499,0],[.153,.391,-.018],[.119,.306,.056],[.089,.286,.119],[.119,.238,.183],[.158,.197,.168]],.012);
  });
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
  // Pressed laundry pushes under the willow arch and one hem falls
  // over the near rim. Leave the far end open to see between layers.
  k.ball('linen',0x94775d,.369,.334,.365,.591,.257,.55);
  k.ball('linen',0xe3d5b9,.348,.434,.39,.563,.16,.545);
  const phase=k.seed*2*pi/4294967296;
  const towel=(u,v)=>{
    const a=u-.5,lip=Math.max(0,(v-.69)/.31);
    const pleat=gather(u*3.7+v*.6,phase*3.1),fold=.017*pleat+.013*drift(u*2.9+phase,v*3.3);
    return [.354+a*(.465-.055*v)+.061*Math.sin(phase)*v,
      .571+.042*Math.sin(pi*v)+fold+.018*Math.cos(14*v+phase+u*7)-lip*lip*.164-.107*a*a,
      .133+.822*v-.202*lip*lip+fold*lip-.249*a*a,1-.32*Math.max(0,-pleat)];
  };
  k.drape(linen?0xd2c9aa:0x945333,24,18,towel,'linen',.471,.743);
  k.drape(linen?0x596467:0xd4a766,24,1,(u,v)=>{
    const p=towel(u,.925+.026*v);p[2]+=.004;return p;
  },'linen',.471,.018);
  const arch=[];
  for(let i=0;i<=16;i++) {
    const a=pi*i/16;
    arch.push([.366+.341*Math.cos(a),.505+.291*Math.sin(a),.366-.024*Math.sin(a)]);
  }
  k.line('oak',straw,arch,.022);
  for(const s of [-1,1]) k.at(.366+s*.342,.512,.366,pi/2,()=>loop(k,'leather',leather,0,0,0,.029,.041,.01,9));
}
const cork=[[.006,-.072],[.033,-.065],[.049,-.044],[.052,.037],[.046,.057],[.031,.067],[.006,.07]];
export function net(k) {
  // Hang the same diamond mesh as on the skiff. Rows share the actual
  // crossing points where the hanging net turns back over itself.
  const rows=[];
  for(let j=0;j<=16;j++) {
    const v=j/16,slack=Math.sin(v*pi),row=[];
    for(let i=0;i<=24;i++) {
      const u=i/24;
      row.push([1.34+u*2.534+.323*slack+.035*slack*Math.sin(u*8+v*3),
        2.281-v*1.681-.329*Math.sin(pi*u)+.038*v*Math.sin(18*u),
        .149+.113*slack+.103*Math.cos(11*u)+.041*slack*Math.sin(19*u+5*v)]);
    }
    rows.push(row);
  }
  for(const s of [-1,1]) for(let start=-16;start<=40;start+=2) {
    const path=[];
    for(let j=0;j<=16;j++) {
      const i=start+j*s;
      if(i>=0&&i<=24) path.push(rows[j][i]);
    }
    if(path.length>1)k.line('linen',start%6?0x927952:0xc5a771,path,.0045);
  }
  for(const i of [0,24]){
    const [x,y,z]=rows[0][i];
    k.beam('iron',iron,x,y,-.002,x,y,z+.024,.018);
    k.line('linen',0x735c40,rows.map(row=>row[i]),.011);
    loop(k,'linen',straw,x,y-.022,z,.026,.036,.007,9);
  }
  for(const j of [0,16])k.line('linen',0xb89c74,rows[j],.012);
  for(let i=0;i<=24;i+=3) {
    const [x,y,z]=rows[0][i];
    k.at(x,y,z,0,()=>{
      k.turned('oak',i%2?0xb65c2d:straw,0,0,0,cork,1,1,9);
      k.cyl('linen',0x78512c,0,.013,0,.053,.018,1,9,true);
    },0,.28*Math.sin(i)-1.42);
    const [a,b,c]=rows[16][i];
    k.cyl('iron',steel,a,b,c,.023,.052,.73,8);
  }
  // New twine marks a hand-mended run of knots.
  for(let j=3;j<=9;j++) {
    const i=6-(j%2);
    k.ball('linen',0xe7c895,...rows[j][i],.023);
    k.beam('linen',0xdcb77c,...rows[j][i],...rows[j+1][11-i],.007);
  }
}
