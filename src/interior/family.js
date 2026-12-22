import {bedside, folded, onBench, rag, mark} from './belongings.js';
import {carpet,picture} from './heirlooms.js';

const pi=Math.PI, walnut=0x724328, honey=0xb88a54, brass=0xb48a4c, wire=0x3c3327, linen=0xe3d5b4;

export function anchor(k,kind,x,y,z) {
  const p=k.point(x,y,z),yaw=Math.atan2(k.frame.elements[8],k.frame.elements[10])+.19;
  if(kind==='tape') k.space.tapes.push({id:k.house,...p,yaw});
  else k.space.loot.push({kind,...p,yaw});
}
export function rattle(k,kind,x,y,z,radius=.69,shake) {
  k.space.rattles.push({...k.point(x,y,z),kind,radius,shake});
}
export function light(k,x,y,z,power,range=6,always=false) {
  k.space.lights.push({...k.point(x,y,z),color:0xffb466,power,range,always});
}
const bell=[[.319,.064],[.323,.072],[.317,.086],[.227,.104],[.14,.154],[.107,.197],[.077,.203]];
const lining=[[.078,.197],[.104,.192],[.136,.149],[.224,.099],[.313,.081],[.317,.067]];
const bulb=[[0,-.069],[.032,-.061],[.055,-.042],[.064,-.014],[.063,.012],[.052,.033],[.032,.067],[.031,.092]];
export function pendant(k,x,y,z,ceiling,power,always=false) {
  k.cyl('iron',wire,x,ceiling-.079,z,.107,.134,1.17);
  k.cyl('iron',wire,x,(ceiling+y)/2,z,.012,ceiling-y);
  k.cyl('iron',wire,x,y+.169,z,.074,.201,.65);
  k.turned('iron',0x52776a,x,y,z,bell,1,1,18);
  k.turned('glow',0x66584a,x,y,z,lining,1,1,18);
  k.cyl('iron',brass,x,y+.068,z,.324,.012,1,18,true);
  k.cyl('iron',brass,x,y+.079,z,.038,.033,1,12,true);
  k.turned('glow',0xfff8ec,x,y,z,bulb,1,1,14);
  light(k,x,y-.127,z,power,7.35,always);
}
export function lamp(k) {
  desk(k,.64,.617,.63);
  bedside(k);
  k.cyl('iron',brass,.283,.679,.33,.137,.102,.52);
  k.ball('enamel',0x819789,.283,.796,.33,.193,.259,.193);
  k.cyl('iron',brass,.283,.916,.33,.031,.182);
  k.drape(0xc69261,64,3,(u,v)=>{
    const angle=2*pi*u, radius=.103+.08*v+.006*Math.cos(angle*32);
    return [.283+radius*Math.cos(angle),1.163-.236*v,.33+radius*Math.sin(angle)];
  },'glow');
  for(const y of [.925,1.162]) k.cyl('glow',0x54361c,.283,y,.33,y<1?.187:.109,.014,1,32,true);
  for(let i=0;i<8;i++) {
    const a=i*pi/4,x=Math.cos(a),z=Math.sin(a);
    k.beam('iron',brass,.283+x*.108,1.162,.33+z*.108,.283+x*.189,.925,.33+z*.189,.0027);
  }
  light(k,.283,1.022,.352,7.7,5.8);
  if(k.house!=='farm') anchor(k,'flash',.494,.63,.495);
}
const spindle=[[.033,.003],[.048,.016],[.048,.038],[.034,.059],[.029,.131],[.042,.157],[.038,.184],
  [.023,.24],[.034,.461],[.049,.496],[.05,.54],[.036,.556],[.035,.578],[.057,.597],[.053,.645],[.052,.747]];
export function desk(k,w,d,h,color=walnut) {
  k.shade(w/2,d/2,w*1.41,d*1.78);
  k.block(w/2,h/2,d/2,w,h,d,false);
  const heavy=k.house==='barn',wood=heavy?'oak':'varnish';
  k.eased(wood,color,w/2,h-.033,d/2,w,.066,d,.009);
  k.box(wood,color,w/2,h-.103,d/2,w-.103,.102,d-.108);
  if(!heavy) k.box('varnish',honey,w/2,h-.149,d/2,w-.086,.017,d-.088);
  for(const x of [.084,w-.084]) for(const z of [.087,d-.087]) {
    if(heavy) {
      k.cyl('oak',color,x,h*.475,z,.036,h*.917,1.47,8);
      for(const y of [.085,h-.224]) k.cyl('oak',color,x,y,z,.055,.039,1.05,8);
    } else k.turned('varnish',color,x,0,z,spindle,1,h/.8,9);
    k.shade(x,z,.337,.337,h>.74?.019:.008);
  }
}
export function bench(k,room) {
  desk(k,1.71,.49,.497,honey);
  onBench(k,room);
  k.box('oak',walnut,.855,.18,.245,1.591,.064,.084);
  if(room==='gallery') {
    anchor(k,'tape',.86,.497,.26);
    anchor(k,'cord',.42,.497,.253);anchor(k,'wedge',1.356,.497,.263);
  } else if(room==='rise') {
    anchor(k,'cord',.421,.497,.253);anchor(k,'can',.93,.497,.221);
    k.soft('linen',0xad9b70,1.36,.581,.23,.471,.167,.426,.04,.091);
  } else if(room==='net') {
    anchor(k,'tape',1.279,.497,.245);anchor(k,'cord',.419,.497,.261);
    anchor(k,'wedge',.855,.497,.246);
  } else {
    if(room==='hall') {
      anchor(k,'wedge',1.512,.497,.272);anchor(k,'cord',.111,.497,.217);
    }
    for(let i=0;i<3;i++) k.panel('print',linen,.388+i*.052,.5+i*.005,.226,.348,.228,i*.23,-pi/2,i%2?6:4);
    const south=room==='hall'||room==='bed',back=south?.437:.053;
    k.eased('oak',honey,.855,.69,back,1.73,.141,.058,.009);
    for(const x of [.084,1.626]) k.box('oak',walnut,x,.649,back+(south?-.015:.015),.056,.384,.052);
  }
}
export function chair(k,x,z,yaw,large=false) {
  const w=large?.637:.474, wood=large?0x985f3a:0x886641;
  k.at(x,0,z,yaw,()=>{
    k.shade(0,0,w*1.66,.86);
    k.block(0,.437,0,w*.869,.872,.418,false);
    k.soft('varnish',wood,0,.451,0,w,.06,.478);
    if(large) k.soft('linen',0x607675,0,.505,0,w-.067,.117,.447);
    else {
      k.soft('linen',k.house==='mill'?0x8b7454:0x8d9b89,0,.491,0,w-.038,.052,.422);
      for(const s of [-1,1]) k.line('linen',0xb28d65,[[s*.164,.483,-.18],[s*.209,.478,-.24],[s*.222,.391,-.26],[s*.249,.356,-.244]],.009);
    }
    for(const s of [-1,1]) {
      const u=s*(w/2-.046);
      k.beam('oak',wood,u*1.16,.008,.248,u,.462,.176,.031);
      k.beam('oak',wood,u*1.16,.008,-.238,u,.462,-.189,.035);
      k.beam('oak',wood,u,.452,-.189,u,1.003,-.271,.032);
      k.beam('oak',wood,u,.186,-.206,u,.186,.214,.027);
      if(large) {
        k.box('oak',honey,u,.689,-.004,.072,.056,.466,.039);
        k.cyl('oak',wood,u,.552,.178,.031,.237);
      }
    }
    for(let i=-2;i<3;i++) k.beam('oak',wood,i*w*.125,.465,-.186,i*w*.131,.871,-.246,.014);
    k.box('varnish',wood,0,.924,-.249,w,.149,.054,-.139);
    k.box('varnish',honey,0,.996,-.275,w+.045,.038,.066);
    for(const s of [-1,1]) {
      k.ball('varnish',wood,s*(w/2-.042),1.032,-.274,.073);
      k.box('varnish',honey,0,.914,-.249+s*.029,w-.062,.093,.013,-.139);
      k.box('cane',0xae8662,0,.916,-.25+s*.036,w-.087,.066,.012,-.139);
    }
  });
}
export function chest(k,room) {
  k.shade(.714,.35,2.28,1.33);
  k.block(.715,.336,.35,1.43,.673,.7);
  k.box('chestnut',0xdeb987,.715,.334,.35,1.423,.556,.696);
  k.box('oak',0x90603b,.715,.631,.35,1.43,.098,.7);
  for(const x of [.15,1.28]) {
    k.box('iron',wire,x,.354,.35,.087,.694,.715);
    for(let i=0;i<6;i++) k.ball('iron',brass,x,.129+.092*i,.718,.024);
  }
  k.box('iron',brass,.715,.539,.712,.133,.19,.021);
  k.ball('iron',wire,.715,.525,.727,.022,.054,.015);
  k.panel('print',linen,.985,.683,.293,.308,.239,.141,-pi/2,1);
  mark(k,6,.723,.682,.577,.549,.167,.139);
  if(k.house==='white') {
    folded(k,.344,.699,.209,.445,.269,0x806e56);
    folded(k,.393,.763,.233,.488,.311,0xccb98a);
  }
  if(room==='landing') anchor(k,'cord',.373,.68,.418);
  if(k.house==='white') anchor(k,'tape',.609,.68,.484);
}
function cushion(k,x,y,z,w,thick,mat,c,angle,roll) {
  // Two panels sewn along a shared rolled edge. Crown the stuffing at the
  // middle, and let creases spread out from the hand-sewn button.
  k.at(x,y,z,angle,()=>{
    const side=(u,v,s)=>{
      const a=2*u-1,b=2*v-1, rise=Math.max(0,(1-a*a)*(1-b*b));
      const puckering=Math.exp(-28*(a*a+b*b));
      const crease=.019*Math.cos(24*a+7*b)*b**4+.014*Math.sin(b*31-8*a)*a**4;
      return [w*.5*a*(1-.114*b*b),w*.481*b*(1-.125*a*a),s*thick*(.456*rise**.411-.193*puckering+crease)];
    };
    for(const s of [-1,1]) k.drape(c,15,15,(u,v)=>side(u,v,s),mat,w,w);
    k.ball('linen',0x8f623e,0,0,-.276*thick,.033,.033,.022);
    for(const edge of [0,1]) for(const vertical of [false,true]) {
      const line=[];
      for(let i=0;i<=7;i++) line.push(vertical?side(edge,i/7,0):side(i/7,edge,0));
      k.line('linen',0xe3c188,line,.006);
    }
  },.326,roll);
}

export function sofa(k) {
  const farm=k.house==='farm',shade=farm?0x507479:k.house==='mill'?0xb56f57:0xb0825b;
  const fabric=k.house==='mill'?'leather':'linen';
  k.shade(1.176,.5,3.16,1.835);
  k.block(1.19,.451,.5,2.38,.89,1);
  for(const x of [.214,2.163]) for(const z of [.164,.823]) k.cyl('oak',walnut,x,.101,z,.046,.205,1.44,7);
  k.soft(fabric,shade,1.19,.264,.515,2.34,.303,.89);
  k.soft(fabric,shade,1.19,.643,.823,2.364,.849,.316,.114);
  k.box('varnish',walnut,1.19,.183,.515,2.351,.047,.911);
  for(const side of [-1,1]) {
    const x=1.19+side*1.052;
    k.soft(fabric,shade,x,.495,.461,.264,.503,.914);
    k.soft(fabric,shade,x,.72,.47,.294,.146,.984);
    k.ball(fabric,shade,x,.693,.035,.307,.223,.199);
    for(let i=0;i<8;i++) k.ball('iron',brass,x,.251+.052*i,.001,.021);
    for(let i=0;i<9;i++) {
      const a=pi*(i/8+.023);
      k.ball('iron',brass,x+.134*Math.cos(a),.678+.104*Math.sin(a),-.016,.017);
    }
  }
  for(let i=0;i<3;i++) {
    const x=.566+.618*i,z=.678+.014*Math.sin(i*6.87);
    k.soft(fabric,shade,x,.436,.389,.616,.178,.709);
    k.soft(fabric,shade,x,.772,z,.631,.55,.218,.176,.011*(i-1));
    for(const h of [.385,.496]) k.beam('linen',0xcfb586,x-.273,h,.031,x+.273,h,.031,.006);
    for(const a of [-1,1]) {
      k.ball('linen',0x514131,x+a*.121,.789,z-.111,.035);
      k.beam('linen',0x765839,x+a*.287,.536,z-.126,x+a*.287,1.008,z-.04,.008);
    }
  }
  cushion(k,1.864,.748,.337,.461,.283,'linen',0xbc7045,.335,.324);
  cushion(k,.539,.758,.391,.478,.273,'linen',farm?0xd8bd89:0x6a8178,-.279,-.216);
  k.at(.909,0,.024,pi,()=>rag(k,0,.526,0,.532,.313,.385,0x965740,'linen'));
  if(k.house==='white') k.drape(0xeee0c1,30,14,(u,v)=>[.985+.677*u+.047*v,1.109-.353*Math.max(0,v*1.319-.319)+.013*Math.sin(23*u+v),
    .921-.357*Math.min(1,v*4.132)-.021*Math.cos(27*u+v)-.047*v],'reticella');
  if(k.house==='farm') {
    for(let i=0;i<3;i++) k.panel('print',linen,1.219,.532+i*.003,.278+i*.057,.228,.298,-.113+i*.274,-pi/2,i===2?6:4);
    k.panel('print',linen,1.205,.544,.278,.136,.147,.376,-pi/2,1);
  } else if(k.house==='mill') {
    k.soft('leather',0x574936,1.18,.61,.271,.449,.163,.366,0,.119);
    for(const x of [1.046,1.304]) k.box('iron',brass,x,.61,.089,.056,.072,.036);
    k.line('leather',0x7e603f,[[1.121,.661,.271],[1.128,.764,.26],[1.25,.764,.26],[1.25,.652,.26]],.013);
  } else {
    folded(k,1.169,.53,.293,.459,.334,0xb98959);
    folded(k,1.211,.598,.296,.422,.316,0xa6a888);
  }
}
export function radio(k) {
  desk(k,1.006,.601,.678,honey);
  k.soft('oak',0x704122,.53,.953,.33,.833,.516,.375);
  k.soft('oak',0xaa7b46,.53,.949,.145,.761,.451,.067);
  k.box('linen',0x4f3822,.396,.956,.105,.43,.349,.026);
  for(let i=0;i<9;i++) k.box('oak',honey,.206+i*.048,.955,.079,.016,.338,.026);
  k.panel('print',0xffeca7,.751,1.015,.105,.211,.131,pi,0,15);
  for(const x of [.69,.817]) {
    k.ball('iron',wire,x,.849,.085,.088);
    k.box('iron',brass,x,.869,.039,.006,.027,.009);
  }
  anchor(k,'flash',.377,1.211,.353);
}
export function rug(k,w=2.5,d=1.64) {
  if(k.base<1) carpet(k,-.231,-.352,3.61,2.601,1);
  else carpet(k,0,0,w,d,d<1.5?null:2);
}
const covers=[0x673727,0x44524b,0x73542f,0x273b48,0x704329];
export function books(k,n=6) {
  for(let i=0;i<n;i++) k.at(.202+i*.012,i*.051+.024,.212,k.rand()*.32,()=>{
    k.box('linen',linen,0,0,0,.277,.043,.183);
    for(const s of [-1,1]) k.box('linen',covers[i%5],0,s*.022,0,.287,.006,.196);
    k.box('linen',covers[i%5],0,0,.095,.292,.052,.014);
    for(const x of [-.089,.089]) k.box('iron',brass,x,0,.104,.015,.051,.003);
  });
}
export function writing(k,child) {
  desk(k,1.84,.82,.793,honey);
  for(let i=0;i<3;i++) {
    const a=.34+.581*i;
    k.box('oak',walnut,a,.647,.055,.551,.127,.079);
    k.ball('iron',brass,a,.646,.001,.051);
  }
  k.panel('print',linen,.718,.799,.285,.407,.371,pi-.102,-pi/2,child?7:6);
  if(child) {
    anchor(k,'tape',1.274,.793,.257);
    k.at(.044,.793,.363,0,()=>books(k,3));
    k.shade(.289,.452,.514,.621,.795);
    k.panel('print',linen,.331,.798,.241,.224,.181,pi+.173,-pi/2,3);
    k.panel('print',linen,.317,.951,.545,.163,.143,pi+.406,-pi/2,1);
    const colors=[0x9a3430,0x4d6c55,0xd09036,0x523727,0x223e63,0xb4b088,0x452d36];
    for(let i=0;i<7;i++) {
      const x=.583+i*.071,z=.565+k.rand()*.071;
      k.at(x,.804,z,k.rand()*.86,()=>{
        k.beam('linen',colors[i],0,0,-.059,0,0,.051,.008);
        k.beam('oak',0xd5b275,0,0,.051,0,0,.067,.006);
        k.ball('linen',colors[i],0,0,.068,.009);
      });
    }
    k.cyl('iron',0x97714b,1.187,.869,.639,.067,.148,1,14,true);
    k.cyl('iron',wire,1.187,.921,.639,.062,.007);
    k.panel('print',linen,1.187,.863,.571,.085,.105,pi,0,9);
    for(let i=0;i<6;i++) k.beam('oak',colors[i],1.187,.888,.639,1.16+.014*i,1.013+.083*k.rand(),.651+k.rand()*.048,.007);
    k.cyl('iron',0x546c63,1.577,.828,.537,.142,.068,.47,21);
    k.line('iron',brass,[[1.577,.849,.537],[1.631,1.161,.526],[1.433,1.467,.467],[1.308,1.47,.418]],.014);
    for(const a of [[1.577,.849,.537],[1.631,1.161,.526],[1.433,1.467,.467]]) k.ball('iron',wire,...a,.049);
    k.at(1.292,1.407,.405,0,()=>{
      k.cyl('iron',0x507167,0,0,0,.162,.175,.294,24,true);
      k.cyl('iron',brass,0,-.087,0,.165,.014,1,24,true);
      k.ball('glow',0xffd391,0,-.075,0,.098,.113,.098);
    },.256,-.45);
    light(k,1.247,1.312,.385,4.12,3.53);
    k.ball('enamel',0x659089,1.638,.033,-.234,.066);
    rattle(k,'glass',1.638,0,-.234,.498);
  } else {
    k.soft('iron',wire,1.26,.831,.404,.631,.067,.349);
    k.soft('iron',wire,1.465,.996,.427,.141,.363,.151,0,0,-.114);
    k.soft('iron',wire,1.246,1.174,.431,.531,.132,.146);
    k.soft('iron',wire,1.041,1.122,.441,.122,.191,.141);
    k.cyl('iron',brass,1.041,.961,.441,.008,.191);
    k.cyl('linen',0xb15d44,1.289,1.312,.423,.036,.146);
    k.at(1.575,1.139,.433,0,()=>k.cyl('iron',brass,0,0,0,.157,.046,1,18,true),0,pi/2);
    k.box('iron',wire,1.139,.094,.386,.471,.051,.272,.269);
    for(const x of [.967,1.332]) k.box('iron',wire,x,.379,.419,.037,.689,.037);
    rattle(k,'chain',1.142,.054,.021,.61);
  }
}

export function portrait(k,r,face,along,y,art,size) {
  const subject=art===2?(size>1?8:k.house==='mill'?9:14):art;
  // The large landscape clears the light switch beside the bath doorway.
  picture(k,r,face,along,y+(subject===8?.247:0),size,size*(subject===8?.814:1.112),subject,(k.rand()-.5)*.066);
}
export function boots(k) {
  for(let i=0;i<2;i++) k.at(.127+.243*i,0,.231,.177-.35*i,()=>{
    k.shade(0,.015,.388,.654);
    k.soft('iron',0x37281b,0,.042,.031,.178,.061,.369);
    k.soft('leather',0x956246,0,.113,.029,.174,.131,.356);
    k.cyl('leather',0x91603d,0,.247,-.071,.083,.321,1.203,13,true);
    for(let j=0;j<5;j++) {
      const y=.173+.029*j;
      for(const s of [-1,1]) {
        k.ball('iron',brass,.051*s,y,.013,.018);
        k.beam('linen',0x967857,.051*s,y,.022,-.051*s,y+.028,.025,.005);
      }
    }
    k.cyl('linen',0x281d17,0,.303,-.071,.09,.009);
    k.cyl('linen',0x55402a,0,.397,-.071,.103,.036,1,11,true);
    k.box('leather',0x805237,0,.407,-.167,.041,.104,.019);
  });
}
export function coat(k) {
  k.box('oak',walnut,.43,1.792,0,1.232,.127,.077);
  k.box('oak',walnut,.789,1.585,0,.061,.388,.069);
  for(let i=0;i<3;i++) {
    const x=i*.395,y=i===2?1.418:1.816,c=[0x605443,0x394446,0x974632][i];
    k.line('iron',brass,[[x,y,0],[x,y,.133],[x,y+.073,.158]],.021);
    k.drape(c,23,14,(u,v)=>[x+(u-.5)*(.351+.152*v),y-.039-.98*v-.143*Math.abs(u-.5),.174+.046*Math.sin(27*u+v)+.027*v],i===1?'ticking':'linen',.46,.991);
    for(const s of [-1,1]) {
      k.soft('linen',c,x+s*.206,y-.458,.179,.137,.716,.151,0,0,s*.143);
      k.soft('linen',c,x+s*.251,y-.792,.179,.156,.081,.157,0,0,s*.143);
      k.drape(0xad9575,4,5,(u,v)=>[x+s*(.032+.097*u-.054*v),y-.041-.213*v,.233+.036*u],'linen',.131,.221);
    }
    k.beam('linen',0x604731,x,y-.128,.228,x,y-.982,.233,.011,true);
    for(let j=0;j<5;j++) k.ball('iron',brass,x,y-.227-.152*j,.245,.026);
  }
}
