import {bedside, onBench, mark} from './belongings.js';
import {carpet,picture} from './heirlooms.js';
import {hang} from './garments.js';
import {closeup,leaf} from './sculpt.js';
import {deskFrame} from './seating.js';
import {settled} from './sweep.js';
import {smooth} from '../rules.js';

const pi=Math.PI, walnut=0x724328, honey=0xb88a54, brass=0xb48a4c, wire=0x3c3327, linen=0xe3d5b4;

export function anchor(k,kind,x,y,z) {
  const p=k.point(x,y,z),yaw=Math.atan2(k.frame.elements[8],k.frame.elements[10])+.19;
  if(kind==='tape') k.space.tapes.push({id:k.house,...p,yaw});
  else if(kind==='cell') k.space.cells.push({kind,...p,yaw});
  else k.space.loot.push({kind,...p,yaw});
}
export function rattle(k,kind,x,y,z,radius=.69,shake) {
  k.space.rattles.push({...k.point(x,y,z),kind,radius,shake});
}
export function light(k,x,y,z,power,range=6,always=false) {
  k.space.lights.push({...k.point(x,y,z),color:0xffb466,power,range,always});
}
const lining=[[.031,.127],[.044,.111],[.108,.099],[.154,.075],[.184,.043],[.203,.013],[.209,-.002]];
const bulb=[[0,-.069],[.026,-.061],[.041,-.043],[.046,-.016],[.043,.012],[.034,.033],[.026,.061]];
// The shade came out of the stable. Its flex runs on to the ceiling rose.
export function pendant(k,x,y,z,ceiling,power,always=false) {
  k.cyl('iron',wire,x+.004,ceiling-.079,z-.037,.107,.134,1.17);
  k.scan('pendant',x,y-.052,z,0,{scale:1.71});
  k.cyl('linen',wire,x+.004,(ceiling+y+.66)/2,z-.037,.0062,ceiling-y-.66);
  k.turned('glow',0x4c4034,x,y,z,lining,1,1,24);
  k.turned('glow',0xfff8ec,x,y,z,bulb,1,1,14);
  light(k,x,y-.127,z,power,7.35,always);
}
export function lamp(k) {
  k.shade(.32,.309,.91,1.1);k.shade(.32,.3,.66,.62,.006);
  k.block(.32,.315,.3085,.64,.63,.617,false);
  settled(k,{farm:12,white:17,mill:3}[k.house],()=>{
    k.scan('nightstand',.32,0,.305,{farm:.03,white:-.05,mill:.06}[k.house],{fit:[.59,.65,.52],tint:{farm:0xffffff,white:0xdfe6dc,mill:0xc9b08d}[k.house]});
    bedside(k);
  });
  k.shade(.283,.33,.34,.33,.633);
  // The pleats let the bulb through, which a photograph cannot: a lit shade
  // over the scanned one, and neither may stand in the way of its own light.
  const foot=k.cluster(`${k.house}.${k.base>1?1:0}.lamp`,19,()=>k.scan('bedside-lamp',.283,.63,.33,.4,{scale:1.12,tint:k.house==='mill'?0xb98a62:0xffffff}));
  for(const mesh of foot.children) mesh.castShadow=false;
  k.drape(0xc69261,96,3,(u,v)=>{
    const angle=-2*pi*u,radius=.088+.106*v+.009*Math.sin(pi*v)+.0032*Math.cos(angle*48);
    return [.283+radius*Math.cos(angle),1.146-.226*v,.33+radius*Math.sin(angle)];
  },'glow');
  k.line('linen',wire,[[.261,.639,.216],[.252,.637,.162],[.266,.639,.106],[.211,.637,.049],[.2,.623,-.01],[.212,.396,-.017],[.18,.009,-.034],[.084,.004,-.057]],.0035);
  light(k,.283,1.022,.352,7.7,5.8);
  if(k.house!=='farm') anchor(k,'flash',.494,.63,.495);
}
export function desk(k,w,d,h,color=walnut) {
  k.shade(w/2,d/2,w*1.41,d*1.78);
  k.block(w/2,h/2,d/2,w,h,d,false);
  if(k.house!=='barn') return settled(k,3,()=>{
    const p=k.point(0,0,0);
    deskFrame(k,w,d,h,color,Math.abs(p.x*2.3+p.z*4.1)%31);
    if(w<1.1&&h<.7) {
      // One shallow drawer, let into the rail with a shadow round it.
      k.box('varnish',0x160d08,w/2,h-.086,d-.0655,w-.272,.082,.004);
      k.eased('varnish',color,w/2,h-.086,d-.058,w-.284,.071,.022,.005);
      k.at(w/2,h-.086,d-.047,0,()=>k.turned('varnish',0x4a2c1b,0,0,0,pull,1,1,14),pi/2);
    }
    for(const x of [.078,w-.078]) for(const z of [.078,d-.078]) k.shade(x,z,.2,.2,h>.74?.019:.008);
  });
  k.eased('oak',color,w/2,h-.033,d/2,w,.066,d,.009);
  k.box('oak',color,w/2,h-.103,d/2,w-.103,.102,d-.108);
  for(const x of [.084,w-.084]) for(const z of [.087,d-.087]) {
    k.cyl('oak',color,x,h*.475,z,.036,h*.917,1.47,8);
    for(const y of [.085,h-.224]) k.cyl('oak',color,x,y,z,.055,.039,1.05,8);
    k.shade(x,z,.337,.337,h>.74?.019:.008);
  }
}
const pull=[[.0085,0],[.0075,.007],[.0095,.012],[.0165,.018],[.0178,.0235],[.0145,.029],[.006,.0318],[0,.032]];
// A marked work board under the stable stairs. The world board and the
// inventory have the same four slots; the supplies flank the working area.
function workshop(k){
  k.block(.855,.43,.395,1.71,.86,.79);
  k.shade(.855,.4,2.28,1.29,.003);
  k.scan('workbench',.855,0,.395,0,{fit:[1.71,.86,.79]});
  for(const x of [.13,1.58])k.box('oak',walnut,x,1.083,.081,.066,.446,.079);
  for(let i=0;i<3;i++){
    k.eased('oak',0x906546,.855,.948+.15*i,.123,1.68,.149,.035,.005);
    for(const x of [.13,1.58])k.ball('iron',0x543625,x,.932+.15*i,.142,.013,.013,.008);
  }
  k.eased('oak',0x583930,.855,.88,.465,.614,.04,.607,.006);
  for(const x of [.713,.997])for(const z of [.323,.607]){
    k.eased('oak',0xac7844,x,.901,z,.275,.012,.275,.005);
    for(const s of [-1,1]){
      k.box('linen',0xdbcb96,x+s*.129,.9071,z,.003,.0008,.259);
      k.box('linen',0xdbcb96,x,.9071,z+s*.129,.259,.0008,.003);
    }
  }
  k.space.bench=k.point(.855,.908,.465);
  k.space.bench.approach=k.point(.855,0,1.35);
  anchor(k,'cord',.382,.86,.62);anchor(k,'can',1.378,.86,.613);
  anchor(k,'cell',1.59,.86,.53);
  k.scan('shears',.367,.861,.341,.92);
  k.scan('mouse',1.355,.862,.28,-.21);k.scan('bell',1.224,.862,.374);
  for(const [x,z,w,d] of [[.367,.341,.25,.184],[1.355,.28,.341,.243],[1.224,.374,.128,.086]])k.shade(x,z,w,d,.861);
  // Pinned hammer, farrier's shoe, and a screw vise over the front apron.
  k.scan('horseshoe',.382,1.136,.153,-.1,{rx:pi/2});
  k.eased('oak',honey,1.39,1.085,.169,.029,.269,.027,.009);
  k.eased('iron',wire,1.39,1.232,.167,.144,.048,.046,.011);
  for(const x of [1.345,1.426])k.box('iron',wire,x,1.202,.174,.013,.018,.068);
  for(const z of [.773,.838])k.eased('iron',0x395050,.214,.871,z,.163,.098,.046,.006);
  k.box('iron',0x395050,.214,.8,.82,.072,.097,.15);
  k.beam('iron',wire,.214,.801,.808,.214,.801,.964,.031,true);
  k.beam('iron',wire,.144,.914,.957,.245,.751,.957,.009,true);
  for(const [x,y] of [[.144,.914],[.245,.751]])k.ball('iron',wire,x,y,.957,.021,.021,.021);
}
export function bench(k,room) {
  if(room==='rise'){settled(k,17,()=>workshop(k));return;}
  const south=room==='hall'||room==='bed';
  if(south||room==='upper') settled(k,6,()=>{
    k.shade(.855,.245,2.41,.87);
    k.block(.855,.2485,.245,1.71,.497,.49,false);
    k.scan('bench',.855,0,south?.21:.28,south?pi/2:-pi/2,{fit:[.65,1.049,1.71],tint:room==='bed'?0xd8c3a6:0xffffff});
  });
  else desk(k,1.71,.49,.497,honey);
  onBench(k,room);
  if(k.house==='barn'||room==='net') k.box('oak',walnut,.855,.18,.245,1.591,.064,.084);
  else k.rand();
  if(room==='gallery') {
    anchor(k,'tape',.86,.497,.26);
    anchor(k,'cord',.42,.497,.253);anchor(k,'wedge',1.356,.497,.263);
    anchor(k,'cell',1.108,.497,.311);
  } else if(room==='net') {
    anchor(k,'tape',1.279,.497,.245);anchor(k,'cord',.419,.497,.261);
    anchor(k,'wedge',.855,.497,.246);
    anchor(k,'cell',.648,.497,.35);
    // Out of the backwater, from before he fished it with nets.
    k.shade(1.54,.25,.42,.6,.499);k.scan('gator-skull',1.54,.497,.25,pi+.12,{scale:.92});
  } else {
    if(room==='hall') {
      anchor(k,'wedge',1.512,.497,.272);anchor(k,'cord',.111,.497,.217);
    }
    for(let i=0;i<3;i++) leaf(k,i%2?6:4,.388+i*.052,.498+i*.0035,.226,.348,.228,i*.23,{curl:.03,seed:i*7+2});
  }
}
// Nobody pushes a chair back in quite square.
export function chair(k,x,z,yaw,large=false) {
  const w=large?.637:.474;
  k.at(x,0,z,yaw,()=>settled(k,large?7:5,()=>{
    k.shade(0,0,w*1.66,.86);k.shade(0,0,w*1.05,.56,.006);
    k.block(0,.437,0,w*.869,.872,.418,false);
    const p=k.point(0,0,0),seed=Math.abs(p.x*3.1+p.z*5.7)%29;
    if(large) k.scan('armchair',0,0,.03,.08*Math.sin(seed*2.7),{scale:.95,tint:seed%2<1?0xffffff:0xcdb8a4});
    else k.scan('chair',0,0,.01,.17*Math.sin(seed*2.7),{scale:1.02+.02*Math.sin(seed*5.3),
      tint:[{farm:0xffffff,mill:0xd8b48c,white:0xf4dcc0},{farm:0xd9cfc0,mill:0xc4a27e,white:0xe0c8b0}][Math.floor(seed)%2][k.house]});
  }));
}
// Packed and never sent on. The suitcase goes with it.
export function chest(k,room) {
  const landing=room==='landing',x=landing?.68:.56;
  k.shade(x,.36,1.72,1.56);k.shade(x,.37,1.2,1.05,.006);
  k.block(.715,.336,.35,1.43,.673,.7);
  settled(k,4,()=>{
    k.scan('trunk',x,0,.36,{stairs:.02,landing:-.03}[room]??.015,{fit:[landing?1.16:1.1,.694,.94],tint:k.house==='white'?0xe9d6b8:0xffffff});
    if(landing) k.scan('suitcase',.93,.677,.27,.31,{scale:.86});
    else {k.shade(1.29,.36,.6,.8,.007);k.scan('suitcase',1.29,0,.34,pi/2-.07,{tint:k.house==='white'?0xd2c0a8:0xffffff});}
    if(k.house==='white') k.scan('linens',.31,.676,.25,-.06,{scale:.74});
    closeup(k,()=>leaf(k,1,.7,.686,.6,.239,.141,.36,{curl:.035}));
  });
  if(landing) anchor(k,'cord',.373,.68,.418);
  if(k.house==='white') anchor(k,'tape',.609,.68,.484);
  if(landing||k.house==='white')anchor(k,'cell',.208,.678,.54);
}
// One velvet settee, bought three times over by the same family.
export function sofa(k) {
  settled(k,k.house==='mill'?16:1,()=>{
    k.shade(1.19,.5,3.1,1.76);k.shade(1.19,.5,2.36,1.06,.007);
    k.block(1.19,.451,.5,2.38,.89,1);
    const farm=k.house==='farm',white=k.house==='white';
    k.scan('sofa',1.19,0,.5,pi,{fit:[2.32,.94,1.02],tint:farm?0xffffff:white?0xffe2c4:0xc58f70});
    if(farm) closeup(k,()=>{
      // Paper sags into the hollow it was left in.
      for(let i=0;i<3;i++) leaf(k,i===2?6:4,1.219,.503+i*.0045,.278+i*.057,.228,.298,-.113+i*.274,{curl:.03,seed:i*9});
      leaf(k,1,1.205,.5175,.278,.136,.147,.376,{curl:.016});
    });
    else if(white) k.scan('linens',1.75,.49,.33,.22,{scale:.72});
    else k.scan('suitcase',1.18,.487,.33,pi+.119,{scale:.94,tint:0xb99a80});
  });
}
// His evening place: the set, and a table too small for anything else.
export function radio(k) {
  k.shade(.47,.33,1.3,1.1);
  k.block(.503,.339,.3005,1.006,.678,.601,false);
  settled(k,16,()=>{
    k.scan('table',.47,0,.34,pi+.03,{fit:[.82,.679,.74],tint:0xb98f68});
    for(const x of [.12,.82]) for(const z of [.05,.63]) k.shade(x,z,.2,.2,.007);
    k.shade(.377,.36,.72,.46,.681);
    k.scan('wireless',.377,.678,.353,pi-.04,{scale:1.133});
    k.shade(.735,.4,.26,.26,.681);k.scan('ashtray',.735,.678,.4,.7,{scale:.8});
  });
  anchor(k,'flash',.377,1.211,.353);
}
export function rug(k,w=2.5,d=1.64) {
  if(k.base<1) carpet(k,-.231,-.352,3.61,2.601,1);
  else carpet(k,0,0,w,d,d<1.5?null:2);
}
// Tied up in threes, as they came from the sale.
export function books(k,n=6) {
  settled(k,3*n,()=>{
    k.shade(.2,.21,.44,.46,.004);
    for(let i=0;i<n/3;i++) k.scan('book',.2+.012*i,.1545*i,.21,.2+.47*i+.9*Math.sin(n*2.3),{tint:[0xffffff,0xc79a80,0xa9b3a4][(n+i)%3]});
  });
}
// A seam run half way. The cloth still lies under the foot and has slid over
// the edge of the table since.
function seam(k) {
  const cloth=(u,v)=>{
    const s=1.04*v,z=Math.max(-.012,.55-s),fall=Math.max(0,s-.562),a=2*u-1;
    const bed=smooth(.17,.27,z),wave=.5+.5*Math.sin(15*u+5*v);
    const fold=(1-bed)*(.004+.017*wave*smooth(.3,.62,v));
    return [1.352+a*(.15+.02*v)+.05*v*v+.012*Math.sin(9*v),
      .7975+.0725*bed+fold-fall-.02*a*a*smooth(0,.2,fall),z-fold*smooth(0,.05,fall)*1.4-.03*fall,1-.3*(1-wave)*(1-bed)];
  };
  k.drape(0x607e82,16,30,(u,v)=>cloth(1-u,v),'ticking',.34,1.04);
}
export function writing(k,child) {
  k.shade(.92,.41,2.6,1.46);
  k.block(.92,.3965,.41,1.84,.793,.82,false);
  // Two kitchen tables pushed together. They never matched.
  settled(k,child?41:13,()=>{
    k.scan('table',.459,0,.415,pi,{fit:[.914,.794,.85],tint:child?0xe6cda6:0xffffff});
    k.scan('table',1.381,0,.41,child?pi:0,{fit:[.914,.7925,.83],tint:child?0xffffff:0xd9bd96});
    for(const x of [.09,.83,1.01,1.75]) for(const z of [.07,.75]) k.shade(x,z,.2,.2,.007);
    k.panel('print',linen,.718,.799,.285,.407,.371,pi-.102,-pi/2,child?7:6);
    if(child) drawings(k);
    else {
      k.shade(1.21,.42,.68,.5,.7955);
      k.scan('sewing-machine',1.205,.7935,.41,pi+.045,{scale:1.09});
      seam(k);
      k.scan('shears',.66,.7945,.245,-.62);
      k.shade(.29,.5,.56,.54,.7965);k.scan('sewing-box',.29,.794,.5,pi+.24);
      k.shade(1.66,.6,.3,.22,.796);k.scan('clothes-iron',1.66,.794,.6,.74,{scale:1.12});
      k.scan('spool',.93,.7935,.607,.8,{tint:0xe8b9a0});
      for(const [x,z,c] of [[.62,.663,0x478276],[.7,.706,0xa24129]]) {
        k.cyl('linen',c,x,.86,z,.047,.123);
        for(const y of [.801,.921]) k.cyl('varnish',honey,x,y,z,.054,.011,1,12);
        k.cyl('oak',wire,x,.927,z,.013,.003);
      }
      k.scan('chain',1.142,0,.07,.6,{scale:.46});
    }
  });
  if(child) {
    anchor(k,'tape',1.274,.793,.257);
    light(k,1.247,1.312,.385,4.12,3.53);
    k.ball('enamel',0x659089,1.638,.033,-.234,.066);
    rattle(k,'glass',1.638,0,-.234,.498);
  } else rattle(k,'chain',1.142,.054,.021,.61);
}
function drawings(k) {
  k.at(.044,.793,.363,0,()=>books(k,3));
  k.shade(.289,.452,.514,.621,.795);
  k.panel('print',linen,.331,.798,.241,.224,.181,pi+.173,-pi/2,3);
  k.panel('print',linen,.317,.951,.545,.163,.143,pi+.406,-pi/2,1);
  const colors=[0x9a3430,0x4d6c55,0xd09036,0x523727,0x223e63,0xb4b088,0x452d36];
  for(let i=0;i<7;i++) k.at(.583+i*.071,.8,.565+k.rand()*.071,k.rand()*.86,()=>{
    k.at(0,0,0,0,()=>{
      k.cyl('linen',colors[i],0,-.004,0,.0052,.11,1,8);
      k.cyl('linen',colors[i],0,.057,0,.0046,.012,.4,8);
    },pi/2);
  });
  k.cyl('iron',0x97714b,1.187,.853,.639,.041,.118,1,20,true);
  k.cyl('iron',wire,1.187,.799,.639,.04,.008,1,20);
  for(let i=0;i<6;i++) k.beam('oak',colors[i],1.187,.803,.639,1.162+.011*i,.963+.05*k.rand(),.62+k.rand()*.04,.0038);
  k.scan('desk-light',1.49,.7935,.43,-.17,{scale:1.33});
  k.shade(1.6,.43,.36,.34,.796);
  k.ball('glow',0xffd391,1.302,1.222,.41,.052);
  k.line('linen',wire,[[1.689,.803,.547],[1.776,.798,.602],[1.789,.799,.757],[1.768,.799,.819],[1.746,.674,.835],[1.726,.013,.84]],.0035);
}

export function portrait(k,r,face,along,y,art,size) {
  const subject=art===2?(size>1?8:k.house==='mill'?9:14):art;
  // The large landscape clears the light switch beside the bath doorway.
  picture(k,r,face,along,y+(subject===8?.247:0),size,size*(subject===8?.814:1.112),subject,(k.rand()-.5)*.066);
}
// The left boot is in the hall. The right one never came back.
export function boots(k) {
  settled(k,6,()=>{
    const white=k.house==='white',stairs=!white&&k.point(0,0,0).z>72;
    mark(k,14,.241,.006,.283,.62,.66,.4);
    if(stairs) {
      k.shade(.24,.27,.42,.34,.005);
      k.scan('boot',.24,0,.27,-1.9);
    } else {
      k.shade(.19,.26,.42,.44,.005);
      k.scan('wellies',.19,0,.26,white?-.5:.34,{tint:white?0xd9c7a8:0xffffff});
      if(!white) {k.shade(.53,.24,.44,.36,.005);k.scan('boot',.53,.062,.24,2.3,{rx:pi/2-.12});}
    }
  });
}
export function coat(k) {
  settled(k,2,()=>closeup(k,()=>{
    k.eased('oak',walnut,.43,1.792,.006,1.232,.127,.03,.006);
    k.eased('oak',walnut,.789,1.585,.004,.061,.388,.026,.005);
    hang(k,'chore',0,1.798,{turn:-.13});
    hang(k,'denim',.395,1.798,{turn:-.17});
    hang(k,'shirt',.79,1.436,{turn:.1,scale:.74});
  }));
}
