import {bedside, folded, onBench, rag, mark} from './belongings.js';
import {carpet,picture} from './heirlooms.js';
import {drift,gather,shell} from './form.js';
import {smooth} from '../rules.js';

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
const lampFoot=[[0,0],[.138,0],[.143,.008],[.142,.021],[.121,.03],[.118,.039],[.091,.048],[.062,.071],[.057,.092],[.066,.099]];
const lampVase=[[.052,.005],[.08,.032],[.098,.077],[.097,.113],[.083,.148],[.044,.181],[.033,.213],[.044,.22]];
export function lamp(k) {
  desk(k,.64,.617,.63);
  bedside(k);
  k.shade(.283,.33,.461,.454,.633);
  k.turned('iron',brass,.283,.63,.33,lampFoot,1,1,18);
  k.turned('enamel',k.house==='mill'?0x90664b:0x819789,.283,.707,.33,lampVase,1,1,20);
  k.cyl('iron',brass,.283,.918,.33,.048,.015,1,20);
  k.cyl('iron',brass,.283,.916,.33,.031,.182);
  k.drape(0xc69261,64,3,(u,v)=>{
    const angle=2*pi*u, radius=.103+.08*v+.006*Math.cos(angle*32);
    return [.283+radius*Math.cos(angle),1.163-.236*v,.33+radius*Math.sin(angle)];
  },'glow');
  for(const y of [.925,1.162]) k.cyl('linen',0x705034,.283,y,.33,y<1?.187:.109,.014,1,32,true);
  k.beam('iron',brass,.174,1.164,.33,.393,1.164,.33,.005);
  k.ball('iron',brass,.283,1.181,.33,.033,.049,.033);
  k.line('iron',brass,[[.283,.957,.33],[.379,.949,.33],[.391,.89,.34],[.39,.804,.34]],.003);
  k.ball('varnish',walnut,.39,.8,.34,.021,.037,.021);
  k.line('linen',wire,[[.261,.653,.216],[.252,.637,.162],[.266,.639,.106],[.211,.637,.049],[.2,.623,-.01],[.212,.396,-.017],[.18,.009,-.034],[.084,.004,-.057]],.005);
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
  if(!heavy) {
    k.box('varnish',honey,w/2,h-.149,d/2,w-.086,.017,d-.088);
    k.detail(()=>{
      k.box('varnish',0x693a21,w/2,h-.066,d/2,w-.031,.014,d-.037);
      for(const s of [-1,1]) {
        const x=w/2+s*(w/2-.085);
        for(const z of [.045,d-.045]) k.ball('varnish',0x75432a,x,h-.102,z,.019);
        if(h<.7) k.beam('varnish',color,x,.179,.082,x,.179,d-.084,.024);
      }
      if(w<1.1) {
        k.eased('varnish',color,w/2,h-.106,d-.038,w-.292,.089,.041,.007);
        k.ball('iron',brass,w/2,h-.104,d-.011,.041);
      }
    });
  }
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
    k.detail(()=>{
      const face=back+(south?-.035:.035);
      for(const x of [.084,1.626]) {
        k.turned('varnish',honey,x,.811,back,finial,1,1,10);
        k.ball('iron',brass,x,.681,face,.029);
      }
      k.eased('varnish',walnut,.855,.765,back,1.667,.028,.081,.009);
      k.box('cane',0xae8862,.855,.687,face,1.328,.091,.016);
    });
  }
}
const knob=[[.017,-.034],[.026,-.029],[.035,-.014],[.0365,.003],[.031,.02],[.018,.033],[0,.037]];
const finial=[[.035,0],[.038,.016],[.026,.028],[.029,.046],[.044,.063],[.038,.089],[.021,.098],[0,.104]];
export function chair(k,x,z,yaw,large=false) {
  const w=large?.637:.474, wood=large?0x985f3a:0x886641;
  k.at(x,0,z,yaw,()=>{
    k.shade(0,0,w*1.66,.86);
    k.block(0,.437,0,w*.869,.872,.418,false);
    k.eased('varnish',wood,0,.451,0,w,.06,.478,.016);
    const cloth=large?0x607675:k.house==='mill'?0x8b7454:k.house==='white'?0xaa7755:0x8d9b89;
    const seat=w/2-(large?.034:.019),top=large?.555:.518;
    shell(k,'linen',cloth,0,0,0,[[.477,seat-.022,.183],[.493,seat,.211],[top-.012,seat-.003,.21],[top,seat-.019,.194],[top+.006,seat*.65,.131],[top-.009,0,0]],.441,16);
    if(!large) {
      for(const s of [-1,1]) k.line('linen',0xb28d65,[[s*.164,.483,-.18],[s*.209,.478,-.24],[s*.222,.391,-.26],[s*.249,.356,-.244]],.009);
    }
    for(const s of [-1,1]) {
      const u=s*(w/2-.046);
      k.beam('oak',wood,u*1.16,.008,.248,u,.462,.176,.031);
      k.beam('oak',wood,u*1.16,.008,-.238,u,.462,-.189,.035);
      k.beam('oak',wood,u,.452,-.189,u,1.003,-.271,.032);
      k.beam('oak',wood,u,.186,-.206,u,.186,.214,.027);
      if(large) {
        k.eased('oak',honey,u,.689,-.004,.072,.056,.466,.022,.039);
        k.cyl('oak',wood,u,.552,.178,.031,.237);
      }
    }
    if(k.house==='mill'&&!large) {
      for(let i=0;i<3;i++) k.beam('oak',wood,-.183,.597+i*.091,-.212-i*.013,.183,.597+i*.091,-.212-i*.013,.024);
    } else for(let i=-2;i<3;i++) k.beam('oak',wood,i*w*.125,.465,-.186,i*w*.131,.871,-.246,.014);
    k.box('varnish',wood,0,.924,-.249,w,.149,.054,-.139);
    k.eased('varnish',honey,0,.996,-.275,w+.019,.038,.066,.014);
    k.detail(()=>{
      for(const s of [-1,1]) {
        k.ball('iron',brass,s*(w/2-.039),.913,-.283,.018);
        k.ball('linen',cloth,s*seat*.46,top+.004,.044,.022,.01,.022);
      }
      k.beam('varnish',wood,-w*.39,.157,.205,w*.39,.157,.205,.018);
      if(large) {
        k.eased('varnish',wood,0,.721,-.225,w*.746,.333,.039,.015,-.134);
        k.box('cane',0xb6926d,0,.712,-.199,w*.68,.263,.013,-.134);
      }
    });
    for(const s of [-1,1]) {
      k.turned('varnish',wood,s*(w/2-.042),1.032,-.274,knob,1,1,14);
      k.box('varnish',honey,0,.914,-.249+s*.029,w-.062,.093,.013,-.139);
      k.box('cane',0xae8662,0,.916,-.25+s*.036,w-.087,.066,.012,-.139);
    }
  });
}
export function chest(k,room) {
  k.shade(.714,.35,2.28,1.33);
  k.block(.715,.336,.35,1.43,.673,.7);
  k.box('chestnut',0xdeb987,.715,.334,.35,1.423,.556,.696);
  k.eased('oak',0x90603b,.715,.631,.35,1.43,.098,.7,.017);
  k.detail(()=>{
    k.box('varnish',wire,.715,.58,.35,1.428,.015,.707);
    k.eased('varnish',walnut,.715,.067,.35,1.442,.06,.709,.012);
    for(const s of [-1,1]) {
      const x=.715+s*.714;
      for(const z of [.089,.611]) {
        k.box('iron',wire,x,.619,z,.026,.084,.176);
        k.box('iron',wire,x-.041*s,.621,z<.3?0:.701,.091,.081,.018);
        k.ball('iron',brass,x+.017*s,.619,z,.024);
      }
      k.line('leather',0x704324,[[x,.451,.191],[x+.042*s,.421,.216],[x+.057*s,.366,.255],[x+.057*s,.366,.455],[x+.042*s,.421,.488],[x,.451,.501]],.019);
      for(const z of [.186,.505]) k.ball('iron',brass,x,.446,z,.051);
    }
    k.eased('iron',wire,.715,.575,.729,.063,.118,.017,.006);
    k.box('iron',brass,.715,.638,.737,.094,.02,.025);
  });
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
    const seed=(x*13.7+z*5.1+c%89)%41;
    const side=(u,v,s)=>{
      const a=2*u-1,b=2*v-1, rise=Math.max(0,(1-a*a)*(1-b*b));
      const puckering=Math.exp(-28*(a*a+b*b));
      // The filling has slumped; short puckers run in from the piping.
      const crease=.045*gather(2.6*a+seed,s+b)*b**4+.04*gather(2.3*b-seed,s+a)*a**4+.052*drift(1.7*a+seed,1.9*b+s)*rise;
      const slump=-.026*(1-a*a)*(b>0?1:.35)+.013*drift(a*1.6,seed);
      return [w*.5*a*(1-.114*b*b)+.012*drift(b*1.4,seed+4)*a*a,w*(.481*b*(1-.125*a*a)+slump),
        s*thick*((.456-.075*b)*rise**.411-.193*puckering+crease),.71+.29*smooth(0,.3,rise)-.2*puckering];
    };
    for(const s of [-1,1]) k.drape(c,15,15,(u,v)=>side(s>0?1-u:u,v,s),mat,w,w);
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
    k.eased(fabric,shade,x,.423,.389,.616,.158,.709,.041);
    k.drape(shade,14,9,(u,v)=>{
      const a=2*u-1,b=2*v-1;
      return [x+.303*a,.5+.024*(1-a*a)*(1-b*b)+.006*Math.sin(29*u+v*6)*b**4,.389+.332*b];
    },fabric,.616,.668);
    k.at(x,.772,z,.027*(i-1),()=>{
      k.eased(fabric,shade,0,0,.021,.616,.546,.19,.064);
      const panel=(u,v)=>{
        const a=2*u-1,b=1-2*v;
        const bite=Math.exp(-75*((Math.abs(a)-.415)**2+(b-.09)**2));
        return [.307*a*(1-.057*b**6),.272*b*(1-.047*a**6),
          -.058-.085*((1-a*a)*(1-b*b))**.45+.046*bite+.009*Math.sin(33*a+5*b)*b**6+.007*Math.sin(28*b-7*a)*a**6];
      };
      k.drape(shade,20,14,(u,v)=>panel(1-u,v),fabric,.619,.547);
      for(const s of [-1,1]) {
        const [bx,by,bz]=panel(.5+.207*s,.455);
        k.ball('linen',0x785f43,bx,by,bz-.012,.032,.032,.025);
        const pts=[];
        for(let j=0;j<=8;j++) pts.push(panel((s+1)/2,j/8));
        k.line('linen',farm?0x8d9576:0xb28961,pts,.006);
      }
    },.176);
    for(const h of [.385,.478]) k.line('linen',0xad976e,[[x-.3,h,.067],[x-.28,h,.04],[x-.258,h,.033],[x+.259,h,.033],[x+.279,h,.04],[x+.301,h,.066]],.005);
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
    k.at(1.18,.61,.271,.119,()=>{
      k.eased('leather',0x574936,0,0,0,.449,.163,.366,.038);
      for(const x of [-.129,.129]) k.box('iron',brass,x,0,-.187,.056,.072,.026);
      k.line('leather',0x7e603f,[[-.059,.051,0],[-.052,.154,-.011],[.07,.154,-.011],[.07,.042,-.011]],.013);
      k.detail(()=>{
        k.eased('leather',0x805536,0,.054,0,.454,.062,.37,.026);
        for(const x of [-.129,.129]) {
          k.eased('leather',0x623c2a,x,0,0,.039,.174,.378,.017);
          k.box('iron',brass,x,.006,-.205,.036,.011,.006);
        }
      });
    });
  } else {
    folded(k,1.169,.53,.293,.459,.334,0xb98959);
    folded(k,1.211,.598,.296,.422,.316,0xa6a888);
  }
}
export function radio(k) {
  desk(k,1.006,.601,.678,honey);
  k.eased('varnish',0x704122,.53,.953,.33,.833,.516,.375,.06);
  k.eased('varnish',0xaa7b46,.53,.949,.145,.761,.451,.067,.031);
  k.box('cane',0xad9164,.396,.956,.105,.43,.349,.026);
  k.detail(()=>{
    k.eased('varnish',wire,.53,.705,.329,.826,.055,.388,.018);
    k.box('iron',brass,.751,1.015,.111,.236,.16,.019);
    k.box('iron',wire,.751,1.015,.098,.222,.147,.017);
    k.panel('glass',0xf3cc8c,.751,1.015,.074,.211,.132,pi);
    k.box('iron',0xa83625,.719,1.015,.077,.004,.118,.006);
    for(const x of [.69,.817]) k.at(x,.849,.111,0,()=>{
      k.cyl('iron',brass,0,.011,0,.052,.02,1,16);
      k.cyl('enamel',wire,0,.038,0,.043,.047,.914,16);
      k.cyl('iron',brass,0,.062,0,.026,.006,1,14);
    },-pi/2);
    for(let i=0;i<7;i++) k.box('varnish',wire,.279+i*.075,1.212,.265,.029,.004,.147);
    k.line('linen',wire,[[.923,.818,.502],[.969,.699,.499],[1.013,.687,.513],[1.031,.611,.542],[1.026,.352,.586],[1.082,.01,.637]],.006);
  });
  for(let i=0;i<9;i++) k.box('oak',honey,.206+i*.048,.955,.079,.016,.338,.026);
  k.panel('print',0xffeca7,.751,1.015,.086,.211,.131,pi,0,15);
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
const black=0x262320;
const readingShade=[[.161,-.09],[.165,-.081],[.149,-.071],[.125,.003],[.087,.049],[.048,.073],[.041,.089],[.02,.091]];
function treadle(k) {
  // Cast iron swan neck. The needle, cloth and shuttle share a working height.
  k.eased('iron',black,1.26,.825,.404,.669,.062,.362,.024);
  k.eased('iron',black,1.441,.875,.427,.206,.049,.191,.021);
  k.eased('iron',black,1.29,1.184,.431,.364,.112,.141,.049);
  k.eased('iron',0x99846a,.982,1.135,.431,.018,.166,.102,.008);
  shell(k,'enamel',black,1.462,0,.427,[[.879,.094,.089],[.921,.082,.079],[1.001,.068,.066],
    [1.049,.074,.07],[1.102,.102,.078],[1.126,.141,.08],[1.194,.111,.079],[1.229,.083,.067],[1.244,0,0]],.8,16);
  shell(k,'enamel',black,1.061,0,.431,[[1.025,.043,.051],[1.039,.069,.072],[1.127,.086,.078],
    [1.186,.103,.08],[1.221,.084,.068],[1.242,.057,.052],[1.247,0,0]],.77,16);
  k.box('iron',black,1.139,.094,.386,.471,.028,.272,.269);
  for(const x of [.967,1.332]) k.box('iron',black,x,.379,.419,.037,.689,.037);
  k.detail(()=>{
    k.eased('varnish',walnut,1.26,.807,.404,.713,.026,.396,.009);
    k.shade(1.26,.421,1.1,.731,.795);
    k.eased('iron',brass,1.26,.855,.404,.614,.006,.311,.003);
    k.eased('enamel',black,1.26,.858,.404,.595,.005,.293,.002);
    k.eased('iron',0xbeb59e,1.057,.863,.403,.146,.007,.218,.003);
    k.beam('iron',0xd0bf9c,1.041,1.065,.421,1.041,.923,.421,.009);
    k.beam('iron',0xe4d3aa,1.041,.919,.421,1.041,.869,.421,.002);
    k.line('iron',steel,[[1.077,1.043,.433],[1.077,.892,.433],[1.066,.879,.388],[1.039,.879,.384]],.008);
    k.cyl('iron',brass,1.041,.931,.421,.016,.032);
    k.cyl('iron',steel,1.052,1.242,.437,.028,.034);
    k.cyl('iron',brass,1.052,1.276,.437,.014,.049);
    for(const x of [1.029,1.077,1.45]) k.ball('iron',brass,x,1.133,.352,.021);
    for(const y of [1.153,1.215]) k.beam('iron',brass,1.135,y,.37,1.397,y,.37,.003);
    k.ball('iron',brass,1.263,1.184,.36,.127,.047,.007);
    k.ball('enamel',black,1.263,1.184,.356,.107,.034,.006);
    k.at(1.47,1.005,.362,0,()=>{
      k.cyl('iron',brass,0,.007,0,.048,.013,1,16);
      k.cyl('iron',black,0,.016,0,.034,.014,1,14);
      k.box('iron',brass,0,.025,.009,.037,.005,.005);
    },-pi/2);
    // Tension discs and thread path from spool to needle.
    k.at(1.118,1.12,.368,0,()=>{
      for(const y of [.017,.029,.042]) k.cyl('iron',y===.042?brass:steel,0,y,0,.024,.009,1,12);
      k.cyl('iron',black,0,.03,0,.015,.068);
    },-pi/2);
    const thread=0xb54932;
    k.cyl('linen',thread,1.289,1.301,.423,.039,.116);
    for(const y of [1.248,1.36]) k.cyl('oak',honey,1.289,y,.423,.045,.009,1,16);
    k.cyl('iron',brass,1.289,1.37,.423,.009,.021);
    k.line('linen',thread,[[1.261,1.331,.402],[1.119,1.261,.385],[1.111,1.14,.327],[1.13,1.114,.327],[1.087,1.091,.344],[1.045,1.032,.386],[1.041,.872,.421]],.0015);
    k.at(1.589,1.161,.433,0,()=>{
      k.cyl('iron',brass,0,0,0,.151,.029,1,24,true);
      k.cyl('iron',black,0,0,0,.143,.043,1,24,true);
      k.cyl('iron',steel,0,-.008,0,.042,.084,1,16);
      for(let i=0;i<4;i++) k.at(0,0,0,i*pi*.25,()=>k.beam('iron',black,-.144,0,0,.144,0,0,.009));
      k.ball('iron',brass,0,-.057,0,.041);
    },0,pi/2);
    for(let i=0;i<8;i++) k.box('iron',0x695139,.959+.052*i,.108,.386,.016,.01,.246,.269);
    k.line('leather',walnut,[[1.592,1.168,.277],[1.592,.818,.274],[1.592,.793,.274]],.006);
    k.line('iron',wire,[[1.592,.74,.274],[1.46,.264,.312],[1.345,.108,.331]],.011);
    const feed=(u,v)=>{
      const t=Math.max(0,2*v-1),f=Math.min(1,2*v),wave=Math.sin(16*u+4*v)*.018+Math.sin(31*u-4*v)*.009;
      return [.932+.301*u+.044*v+.022*Math.cos(7*v),
        .872-.059*Math.min(1,Math.max(0,(f-.63)*3))-.394*t+.045*Math.sin(u*6)*t+wave*f*f*.44,
        .604-.621*f+wave*t-.033*t];
    };
    k.drape(0x607e82,20,22,(u,v)=>feed(1-u,v),'ticking',.32,1.03);
    k.drape(linen,2,22,(u,v)=>{
      const p=feed(.903-u*.044,v);p[1]+=.003;p[2]-=.003;return p;
    },'linen',.012,1.027);
    for(const [x,z,c] of [[.124,.603,0x478276],[.31,.646,0xa24129],[.22,.547,linen]]) {
      k.cyl('linen',c,x,.86,z,.047,.123);
      for(const y of [.801,.921]) k.cyl('varnish',honey,x,y,z,.054,.011,1,12);
      k.cyl('oak',wire,x,.927,z,.013,.003);
    }
    for(const s of [-1,1]) {
      k.at(.279,.811,.299,.3+.169*s,()=>{
        k.beam('iron',steel,0,.004*s,-.09,0,.004*s,.105,.01,true);
        k.beam('iron',steel,0,.004*s,.105,0,.004*s,.144,.005);
        k.turned('iron',brass,0,.004*s,-.122,scissorBow,1,1,12);
      });
    }
    k.ball('iron',brass,.279,.822,.299,.021);
  });
}
const steel=0xb8b098,scissorBow=[[.023,0],[.031,.003],[.034,.009],[.029,.015],[.022,.011],[.023,0]];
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
    k.cyl('iron',wire,1.577,.802,.537,.145,.017,1,21);
    k.cyl('iron',0x546c63,1.577,.832,.537,.142,.048,.47,21);
    k.cyl('iron',brass,1.577,.86,.537,.053,.019,1,16);
    k.line('linen',wire,[[1.689,.807,.547],[1.776,.798,.602],[1.789,.799,.757],[1.768,.799,.819],[1.746,.674,.835],[1.726,.013,.84]],.005);
    k.detail(()=>{
      k.beam('iron',0x527771,1.54,.865,.533,1.594,1.161,.523,.009);
      k.beam('iron',0x527771,1.594,1.161,.523,1.405,1.431,.464,.009);
      for(const [x,y,z] of [[1.631,1.161,.526],[1.433,1.467,.467]]) {
        k.beam('iron',steel,x,y,z+.027,x,y,z-.027,.011);
        k.ball('iron',brass,x,y,z-.027,.021);
      }
      k.cyl('iron',black,1.506,.833,.492,.017,.036,1,10);
      k.ball('enamel',wire,1.506,.86,.492,.019,.031,.019);
      k.at(.707,.795,.148,-.037,()=>{
        for(let i=0;i<3;i++) {
          const a=.156*i;
          k.drape(0xd3a765,8,2,(u,v)=>{
            const t=4.74*u,r=.01+.017*v;
            return [a*.398+r*Math.sin(t),.007+.006*Math.sin(2*t)+.002*u,.019*i+r*Math.cos(t)];
          },'linen',.101,.018);
        }
        k.eased('linen',0xb16251,.25,.018,.054,.081,.036,.045,.007,0,-.244);
        k.box('linen',0xd4c7ae,.26,.018,.058,.047,.038,.046,0,-.244);
      });
    });
    k.line('iron',brass,[[1.577,.849,.537],[1.631,1.161,.526],[1.433,1.467,.467],[1.308,1.47,.418]],.014);
    for(const a of [[1.577,.849,.537],[1.631,1.161,.526],[1.433,1.467,.467]]) k.ball('iron',wire,...a,.049);
    k.at(1.292,1.407,.405,0,()=>{
      k.turned('iron',0x507167,0,0,0,readingShade,1,1,20);
      k.cyl('iron',brass,0,-.087,0,.165,.014,1,20,true);
      k.cyl('iron',black,0,.099,0,.037,.053,1,14);
      k.ball('glow',0xffd391,0,-.075,0,.098,.113,.098);
    },.256,-.45);
    light(k,1.247,1.312,.385,4.12,3.53);
    k.ball('enamel',0x659089,1.638,.033,-.234,.066);
    rattle(k,'glass',1.638,0,-.234,.498);
  } else {
    treadle(k);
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
    k.eased('iron',0x37281b,0,.031,-.083,.162,.059,.139,.023);
    k.eased('leather',0x81523b,0,.114,-.019,.174,.123,.252,.051);
    shell(k,'iron',0x422f21,0,0,.023,[[.017,0,0],[.017,.084,.191],[.041,.092,.194],[.056,.093,.192],[.064,.085,.184],[.064,0,0]],.642,16);
    shell(k,'leather',0x986649,0,0,.023,[[.054,.089,.189],[.081,.091,.181],[.108,.084,.174],[.137,.076,.16,-.007],[.159,.072,.109,-.049],[.198,.083,.093,-.085],[.243,.078,.089,-.088],[.286,.083,.091,-.089],[.399,.094,.102,-.091]],.779,16);
    k.detail(()=>{
      for(let j=0;j<4;j++) k.box('iron',0x48301b,0,.014,.067+j*.041,.133,.027,.017);
      k.beam('leather',0xa27557,-.076,.128,.112,.076,.128,.112,.004);
      mark(k,14,0,.006,.052,.427,.637);
    });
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
    const h=[1.27,.914,.873][i],fabric=i===1?'ticking':'linen';
    const cloth=(u,v)=>{
      const a=2*u-1,fold=.033*Math.sin(16*a+2*v+i)+.013*Math.sin(33*a-v);
      return [x+a*(.17+.054*v)+.028*Math.sin(v*4+i),y-.011-v*h-.116*Math.abs(a)+.032*v*Math.cos(a*8+i),.171+.052*v+fold+.044*(1-a*a)];
    };
    k.drape(c,26,18,cloth,fabric,.46,h);
    for(const s of [-1,1]) {
      k.at(x+s*.156,y-.092,.188,0,()=>{
        k.drape(c,10,15,(u,v)=>{
          const a=2*pi*u,r=.071+.016*Math.sin(3*a+v)+.008*Math.sin(v*29+3*a)-.022*v;
          return [r*Math.sin(a)+s*.023*Math.sin(v*3),-.696*v-.032*Math.sin(a),r*Math.cos(a)+.082*v];
        },fabric,.436,.725);
        k.cyl(fabric,c,0,-.683,.081,.069,.083,1.067,12,true);
        k.ball('iron',brass,0,-.682,.151,.016);
      },0,s*.033);
      k.drape(i===2?0xaf7951:0x87765c,5,7,(u,v)=>[x+s*(.023+.093*u*(1-v)+.037*Math.sin(v*pi)),y-.034-.256*v-.041*u,.252+.033*u+.043*v],'linen',.123,.254);
      if(i!==1) k.drape(c,8,5,(u,v)=>{
        const p=cloth(.5+s*(.128+.201*u),.505+.136*v-.027*u);p[2]+=.017;return p;
      },'linen',.11,.163);
    }
    k.drape(0x503c2b,2,17,(u,v)=>{
      const p=cloth(.481+.046*u,v*.87+.125);p[2]+=.007;return p;
    },'linen',.026,h*.87);
    for(let j=0;j<5;j++) {
      const p=cloth(.502,.219+.144*j);p[2]+=.017;k.ball('iron',brass,...p,.022);
    }
  }
}
