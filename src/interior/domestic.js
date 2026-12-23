import {anchor,chair,desk,rattle} from './family.js';
import {mark,rag,tin} from './belongings.js';
import {flask} from './heirlooms.js';
import {wallDepth} from './kit.js';
import {drift,shell} from './form.js';
import {silver} from './silver.js';
import {settled} from './sweep.js';
import {bath,beadChain,curtain,drain,faucet,stopper} from './baths.js';
import {nub,pipe,skin,stand,vessel,wares} from './ware.js';
import {beansAndRice,cream,crumbs,cup,fishSupper,friedEgg,glass,halfLemon,knife,
  placemat,plate,slice,spoon} from './supper.js';
import {smooth} from '../rules.js';

const {PI:pi,sin,cos,abs,max,min}=Math;
const ivory=0xf3e5c9, steel=0x978f7e, soot=0x322d26;
const nickel=0xb7b0a0, iron=0x3b3733, black=0x1d1b19;

// A loose flake of enamel gone from an edge. `y` is the direction it faces.
function chip(k,x,y,z,r,yaw=0,pitch=0) {
  k.at(x,y,z,yaw,()=>vessel(k,'glaze',11,ivory,0,0,0,[[r,-.0004],[r*.92,.0005],[r*.6,.0003],[0,.0002]],
    {sides:18,fine:1,edge:a=>.72+.2*cos(2*a+x*90)+.13*cos(5*a+z*70),along:(at,[,q])=>q/r}),pitch);
}

// ---- The table. Boards run along X, let into a cross board at either end.
// Shrunk apart, cupped, dented along the open edge and scrubbed round.
function board(k,mat,color,x0,x1,z0,z1,y0,y1,seed,front=0,back=0) {
  const w=z1-z0,mid=(z0+z1)/2,r=.0024,n=26;
  const worn=(x,side)=>side*(.0014+.0052*max(0,drift(x*8.3,seed))**2+.0068*max(0,drift(x*3.1+9,seed+4)-.45));
  // Over the top from the front to the back, and underneath to the front.
  const ring=[[.5,-1,0],[.5,.35,0],[.5,.8,.2],[.5,1,.8],[.42,1,1],[.2,1,1],[0,1,1],[-.2,1,1],[-.42,1,1],[-.5,1,.8],[-.5,.8,.2],[-.5,.35,0],[-.5,-1,0],[-.5,-1,0],[.5,-1,0]];
  skin(k,mat,null,color,ring.length-1,n+2,(u,v,j,i)=>{
    const x=x0+(x1-x0)*min(1,max(0,(i-1)/n)),end=i===0||i===n+2;
    if(end) return [x,(y0+y1)/2,mid,.5];
    const [a,b,c]=ring[j],lip=worn(x,a>0?front:back)*(abs(a)>.41?1:0);
    const z=mid+a*w-Math.sign(a)*(abs(a)>.49?.0006+r*c+lip*(.4+c):.0006);
    const cup=.0007*(abs(a)*2)**2-.0005*max(0,drift(x*5,seed+a*3)),dip=abs(a)>.41&&b>.5?lip*.55*(b<1?1.9:1):0;
    return [x,b<0?y0:y0+(y1-y0)*(.5+.5*b)-(b>.5?cup+(1-c)*r*.5+dip:0),z,b<.4?.62:c<.5?.8:1];
  },{loop:true,uv:(u,v,j,i)=>[x0+(x1-x0)*v+seed*.37,ring[j][0]*w+(ring[j][1]<.9?.03*(1-ring[j][1]):0)+seed*.213]});
}
const leg=[[0,0],[.019,0],[.0235,.005],[.0268,.024],[.0252,.05],[.0192,.066],[.0225,.078],[.0305,.095],[.0362,.155],[.0408,.25],[.0428,.35],[.0408,.43],
  [.033,.492],[.0268,.516],[.0268,.516],[.0342,.53],[.0402,.541],[.0342,.554],[.0295,.562],[.0295,.562],[.036,.576],[.0452,.592],[.0452,.598]];
function under(k,color,drawer) {
  k.shade(.89,.56,2.51,1.99);
  k.block(.89,.3895,.56,1.78,.779,1.12,false);
  for(const s of [-1,1]) {
    k.eased('varnish',color,.89,.694,.56+s*.496,1.62,.112,.024,.003);
    k.eased('varnish',color,.89+s*.826,.694,.56,.024,.112,.97,.003);
    k.eased('varnish',color,.89,.643,.56+s*.5085,1.6,.008,.006,.002);
    k.eased('varnish',color,.89+s*.8385,.643,.56,.006,.008,.95,.002);
  }
  k.box('varnish',0x693a21,.89,.741,.56,1.68,.013,1.02);
  for(const x of [.084,1.696]) for(const z of [.087,1.033]) {
    vessel(k,'varnish',null,color,x,0,z,leg,{sides:20,fine:2});
    k.eased('varnish',color,x,.671,z,.0915,.153,.0915,.004);
    k.shade(x,z,.19,.18,.019);k.shade(x,z,.34,.337,.0195);
  }
  if(!drawer) return;
  // The knife drawer never shut flush. A cup pull, polished under the lip.
  k.box('varnish',0x2c1b12,.89,.697,1.0735,.532,.086,.012);
  k.eased('varnish',color,.89,.697,1.079,.522,.078,.018,.005,.014);
  k.at(.89,.694,1.0885,0,()=>{
    vessel(k,'metal',0,0x94815d,0,0,0,[[.047,-.001],[.049,.0014],[.0445,.003],[.0385,.014],[.0275,.0212],[.012,.0242],[0,.0248]],{sides:30,edge:a=>-cos(a)<0?.44:1/Math.hypot(sin(a),cos(a)/.52),along:(at,[h])=>h});
    for(const s of [-1,1]) nub(k,'metal',0,0x6f6250,s*.0405,.002,.0035,.007,.007,.004);
  },pi/2);
}
// Pressed steel under three coats of enamel, turned down at the edge.
function enamelTop(k,color) {
  under(k,color,true);
  const w=.896,d=.5665;
  vessel(k,'glaze',3,0xeeeadd,.89,0,.56,[[.75,w-.03,d-.03],[.75,w-.004,d-.004],[.7525,w,d],[.777,w+.0005,d+.0005],[.7845,w-.0026,d-.0026],[.7868,w-.009,d-.009],[.787,w-.03,d-.03],[.7871,w*.6,d*.6],[.7872,0,0]],
    {sides:72,power:.16,box:true,along:(at,[h,a])=>at<3?.0077+.775-h:a-w+.0072});
  for(const [x,z,r,yaw] of [[.004,.018,.017,.4],[1.779,1.108,.021,1.9],[1.19,1.1235,.0125,.9],[-.0035,.71,.011,2.2]]) chip(k,x,.7866,z,r,yaw,0);
  k.eased('varnish',0x7f7a68,.89,.763,.56,1.75,.022,1.09,.004);
}
// Four varnished boards inside a moulded edge.
function planked(k,color,trim) {
  under(k,trim,false);
  const x0=-.006,x1=1.786,z0=-.0065,z1=1.1265,w=(z1-z0)*.25;
  for(let i=0;i<4;i++) board(k,'varnish',i%2?color:mixed(color,.97),x0+(i%3)*.0006,x1-(i%2)*.0009,z0+w*i,z0+w*(i+1),.749,.787-(i%2)*.0004,i*1.7+3,i===3?.35:0,i===0?.35:0);
  for(const [y,o] of [[.756,.0065],[.7665,.0025]]) {
    for(const s of [-1,1]) k.eased('varnish',color,.89,y,.56+s*(.5665-o),1.792-2*o,.009,.007,.003);
    for(const s of [-1,1]) k.eased('varnish',color,.89+s*(.896-o),y,.56,.007,.009,1.133-2*o,.003);
  }
}
// Two kitchen tables pushed together, the drawers on opposite sides.
function pushed(k,tint) {
  k.shade(.89,.56,2.51,1.99);
  k.block(.89,.3895,.56,1.78,.779,1.12,false);
  k.scan('table',.444,0,.566,0,{fit:[.89,.787,.985],tint});
  k.scan('table',1.337,0,.552,pi-.006,{fit:[.89,.787,.985],tint});
}
const mixed=(c,q)=>(min(255,(c>>16&255)*q)<<16)+(min(255,(c>>8&255)*q)<<8)+min(255,(c&255)*q)|0;

function scuffed(k,soft=false) {
  for(let i=0;i<9;i++) mark(k,4+i%4,.217+k.rand()*1.349,.7884+i*.00004,.139+k.rand()*.829,.198+k.rand()*.381,.082+k.rand()*.139,(k.rand()-.5)*.971);
  if(soft) return;
  mark(k,0,.264,.7889,.416,.163);
  mark(k,2,1.13,.789,.516,.145);
  mark(k,1,1.58,.7891,.915,.193);
  mark(k,14,1.366,.7888,.791,.649,.489);
}
function spill(k,x,z,r,seed) {
  vessel(k,'glaze',8,0x2f1a0d,x,.7879,z,[[r,0],[r*.985,.0009],[r*.93,.0014],[0,.0014]],{sides:38,fine:2,edge:a=>.74+.16*cos(a+seed)+.1*cos(2*a+seed*2)+.05*cos(5*a),along:(at,[,q])=>q/r});
}
function tipped(k,x,z,yaw=.714) {
  spill(k,x+.13*sin(yaw+.25),z+.13*cos(yaw+.25),.098,yaw);
  k.shade(x+.02,z+.03,.18,.17,.7885);
  // On its side, the handle propped against the table, the mouth to the spill.
  k.at(x,.787+.053,z,yaw,()=>k.at(0,0,0,0,()=>k.scan('mug',.0125,-.05,0,0,{tint:0xb9c4cc}),0,1.9),pi/2+.03);
  mark(k,3,x+.115,.789,z+.112,.262,.178,.141);
}

// Whoever sat here got up in the middle of it. The chair is south of the plate.
function place(k,x,z,eat,yaw=0) {
  k.at(x,.7877,z,yaw,()=>{
    eat();
    k.scan('fork',-.178,.0158,.093,.05,{rx:-pi/2});
    k.at(.171,0,.012,-.08,()=>knife(k));
  });
}
function farmSupper(k) {
  // Bones on the plate to the south, beans going cold to the north of them.
  place(k,1.255,.8,()=>stand(k,'plate',0,0,0,.7));
  k.at(.455,.787,.232,pi+.12,()=>beansAndRice(k));
  k.at(.905,.787,.887,.62,()=>{k.shade(0,0,.4,.42,.0018);k.scan('napkin',0,0,0,0,{scale:.76});});
  stand(k,'fruit-bowl',.79,.787,.545,.8,{scale:.98});
  stand(k,'bread',.8,.787,.2,-.4);
  k.space.loot.push({kind:'knife',...k.point(1,.787,.19),yaw:2.75});
  crumbs(k,.83,.7882,.32,.26,.12,34);
  stand(k,'bitten-apple',1.098,.787,.537,-.5);
  stand(k,'shaker',1.318,.787,.5,.35);
  stand(k,'tonic',1.312,.787,.142,-.5);
  stand(k,'tin',.128,.787,.197,.9);
  cup(k,.633,.787,.846,2.2,.066,0xc3ccd6);
  // Leave the western end clear for the warning, lamp and spare.
  k.space.flashlight={kind:'flashlight',...k.point(.31,.826,.44),yaw:1.26};
  anchor(k,'cell',.161,.787,.976);
  cup(k,1.66,.787,.905,-2.5,.03);
  glass(k,1.546,.787,.628,.071);
  crumbs(k,1.4,.7882,.93,.11,.07,26);
}
function whiteSupper(k) {
  place(k,1.285,.822,()=>{
    placemat(k,.455,.325,0xb8a58b,2);
    plate(k,0,.0022,0,'dinner',1);
    k.at(-.032,.0086,-.017,.4,()=>friedEgg(k));
    k.at(.047,.0112,.022,-.35,()=>slice(k,0xe2c48b,[[.043,-.036,.02],[.024,-.054,.019]],true),.03,.09);
    crumbs(k,.03,.009,.03,.07,.06,16);
  },-.055);
  stand(k,'daisy-vase',.79,.787,.53,.4,{scale:.96});
  stand(k,'bread',.46,.787,.48,1.2,{scale:.94,tint:0xe9dfd2});
  stand(k,'knife',.645,.787,.37,2.6);
  crumbs(k,.52,.7882,.62,.22,.12,30);
  stand(k,'shaker',1.13,.787,.53,-.5);
  stand(k,'orange',.985,.787,.66,.4);
  stand(k,'pear',.905,.787,.74,2.7);
  // This one rolled as far as the edge.
  k.shade(1.13,1.06,.11,.1,.789);
  k.at(1.13,.787+.04,1.06,0,()=>k.scan('apple',0,-.036,0,1.3),1.2,.5);
  stand(k,'crock',.31,.787,.83,.4,{scale:.62,tint:0xe8dccb});
  cup(k,1.66,.787,.84,-2.2,.05,0xd2d8d2);
  glass(k,1.546,.787,.628,.052);
  tipped(k,.411,.135);
  stand(k,'tonic',.15,.787,.3,.6);
}
function millSupper(k) {
  k.panel('print',ivory,.464,.7892,.547,.674,.535,.163,-pi/2,5);
  k.at(.74,.79,.676,-.228,()=>fishSupper(k));
  stand(k,'knife',.83,.7898,.44,1.75);
  k.at(1.043,.787,.517,.8,()=>halfLemon(k));
  place(k,1.285,.8,()=>{
    plate(k,0,0,0,'soup',1);
    k.at(0,.0096,.002,-.45,()=>slice(k,0xdcbd84,[[-.041,-.044,.021],[-.017,-.059,.019],[-.056,-.022,.017]],true));
    crumbs(k,0,.01,0,.075,.075,18);
  });
  k.at(.92,.787,.9,2.1,()=>{k.shade(0,0,.36,.38,.0018);k.scan('napkin',0,0,0,0,{scale:.7,tint:0x7f9a94});});
  stand(k,'pear',1.17,.787,.5,1.9);
  k.shade(1.25,.45,.13,.1,.789);
  k.at(1.245,.787+.034,.45,.8,()=>k.scan('pear',0,-.034),0,1.35);
  stand(k,'beans',1.63,.787,.86,2.4);
  stand(k,'shaker',.838,.787,.214,.3);
  stand(k,'flask',.6,.787,.17,-.7);
  cup(k,.303,.787,.3,-1.8,.066,0xb9c4b4);
  glass(k,1.546,.787,.628,.071);
  crumbs(k,1.4,.7882,.93,.11,.07,26);
}
function setDining(k) {
  // A family runner: heavy cotton, creased where it lay folded in the drawer.
  const runner=(u,v)=>{
    const s=v*1.71-.285,over=max(0,-s-.002)+max(0,s-1.142),z=min(1.142,max(-.002,s)),side=s<.5?-1:1;
    const ridge=.0016*Math.exp(-(((s-.36)*90)**2))+.0014*Math.exp(-(((s-.79)*80)**2))+.0012*Math.exp(-(((u-.5)*70)**2));
    const swing=min(1,over*9);
    return [.655+u*.375+.008*cos(s*9)+.012*over*sin(9*u)+.013*drift(s*3,2),
      .7897+(over?0:ridge+.0028*max(0,drift(u*4,s*6)))-over*.98,
      z+side*swing*(.0075+over*(.035+.052*drift(u*5+side,1)+.03*sin(17*u+side))),1-.23*swing*max(0,-drift(u*5+side,1))];
  };
  skin(k,'ticking',null,0xcdb791,26,58,runner,{uv:(u,v)=>[u*.375,(1-v)*1.71]});
  for(const [at,wide] of [[.018,.016],[.045,.006],[.941,.006],[.961,.016]]) skin(k,'linen',null,0x71402f,26,2,(u,v)=>{
    const p=runner(u,at+wide*v);p[1]+=.0012;p[2]+=at<.5?-.0014:.0014;return p;
  },{uv:(u,v)=>[u*.375,v*.025]});
  stand(k,'tin',.21,.787,.9,.4);
  tipped(k,.369,.555);
  // Four were called to the table. One had started.
  for(const [x,z,eaten] of [[.417,.234,1],[1.249,.882,0],[1.463,.426,0]]) {
    plate(k,x,.787,z,'dinner',1);
    plate(k,x,.794,z,'soup',1,cream,.86);
    k.at(x-.176,.787,z+.012,.06+x*.1,()=>eaten?spoon(k):k.scan('fork',0,.0158,.093,0,{rx:-pi/2}));
    if(!eaten) k.at(x+.176,.787,z+.012,-.05,()=>knife(k));
  }
  k.at(.414,.8022,.236,.5,()=>slice(k,0xdcbd84,[[.043,-.036,.022],[.02,-.057,.019]],true),.09);
  crumbs(k,.417,.801,.234,.07,.06,16);crumbs(k,.31,.7882,.4,.16,.09,22);
  cup(k,1.6,.787,.93,-2.6,.07);
  k.panel('print',0xf0dabb,1.252,.7885,.223,.272,.309,.22,-pi/2,6);
  k.panel('print',0xf3ddbc,1.193,.7896,.171,.155,.179,-.066,-pi/2,2);
  stand(k,'daisy-vase',.84,.7915,.57,-.5,{scale:1.16});
}

// Seeded draws of the first furniture, by house. Hay, toys and books that are
// planned after a table keep their places in the same stream.
const tableDraws={farm:570,white:575,mill:584};
export function table(k,dining=false) {
  wares(k);
  settled(k,dining?697:tableDraws[k.house],()=>{
    if(dining) planked(k,0xa0653d,0x75442b);
    else if(k.house==='white') enamelTop(k,0xb9b39d);
    else pushed(k,k.house==='mill'?0xb9a48c:0xffffff);
    scuffed(k,dining||k.house==='white');
    chair(k,.457,-.194,.103);chair(k,1.268,1.303,pi-.102);
    if(k.house!=='farm'||dining) chair(k,-.169,.613,pi/2+.157);
    chair(k,1.979,.544,-pi/2+.139);
    if(dining) setDining(k);
    else {
      anchor(k,'cord',1.11,.787,.292);anchor(k,'can',1.507,.787,.304);
      if(k.house==='farm') {
        farmSupper(k);
        workShirt(k);
        // Leave the tabletop bare below the warning; it lifts off in hand.
        rag(k,.446,.7885,1.062,.346,.213,.347,0xd1cba9,'ticking');
      } else if(k.house==='mill') {
        millSupper(k);
        rag(k,.34,.7885,1.062,.474,.274,.381,0x486357);
      } else {
        whiteSupper(k);
        rag(k,.893,.7885,1.137,.181,.272,.329,0xc2b8b3);
      }
    }
    rattle(k,'glass',1.74,.725,.688,.516);
  });
}
// His shirt, hung by the collar on one ear of the empty chair.
function workShirt(k) {
  k.at(.457,0,-.194,.103,()=>k.scan('shirt',.17,.1,-.3,pi-.12));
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

// ---- Pots, pans and the range
export function pots(k,wallZ) {
  wares(k);
  settled(k,6,()=>{
    desk(k,1.011,.617,.76,0x94784d);
    k.shade(.3,.3,.45,.42,.7615);
    const farm=k.house==='farm',mill=k.house==='mill';
    if(farm) stand(k,'coffee-mill',.27,.7605,.29,.5);
    else if(mill) stand(k,'pot',.3,.7605,.3,2.2,{scale:.92,tint:0xb9c4bb});
    else stand(k,'kettle',.29,.7605,.29,2.6,{scale:.95,tint:0xd6dcd2});
    stand(k,'crock',.655,.7605,.26,mill?2.2:.3,{scale:.74,tint:farm?0xffffff:mill?0xd2c4a8:0xc9d6cf});
    cup(k,.853,.761,.402,-.8,.066,farm?0xffffff:0xc6ccd0);
    k.at(.52,.7765,.52,1.3,()=>{k.shade(0,0,.05,.33,.0006);k.scan('spoon',0,0,.15,0,{rx:-pi/2});});
    // Kept off the floorboards nobody walks on.
    k.shade(.5,.3,.8,.6,.004);
    if(farm) k.scan('milkcan',.3,0,.29,.4,{scale:.94});
    else if(mill) k.scan('coil',.46,0,.3,.7,{tint:0xe6dccb});
    else k.scan('potatoes',.52,0,.28,.2,{scale:.9});
    const south=wallZ>0,inset=wallDepth/2+.035;
    k.at(south?1.011:0,0,wallZ+(south?-inset:inset),south?pi:0,()=>{
      k.eased('oak',0x80592e,.474,1.47,0,.914,.073,.071,.006);
      for(const x of [.062,.886]) nub(k,'metal',3,iron,x,1.47,.036,.013,.013,.005,0,0,0,'round');
      for(const x of [.184,.462,.755]) pipe(k,'metal',3,iron,[[x,1.468,.032],[x,1.4635,.068],[x,1.4585,.092],[x,1.4655,.107],[x,1.4775,.108]],[.0045,.0036,.0034,.0034,.0024],{sides:9});
      k.at(.184,1.463,.088,.2,()=>k.scan('ladle',.036,-.331,.04),0,.03);
      k.at(.462,1.463,.083,.06,()=>k.scan('spatula',0,-.294),0,-.045);
      // The pan's back leans on the wall below the rail.
      k.at(.755,1.468,-.012,0,()=>k.scan('pan',.031,0,.24,1.06),pi/2);
    });
  });
}
// In the farmhouse, flour belongs at the pastry board, not on a burner.
function pastryCart(k) {
  const maple=0xd6a96e,paint=0x658379;
  k.shade(0,0,1.07,1.41);
  k.block(0,.46,0,.59,.924,1.079);
  // Built up on edge from five staves, dished in the middle by the knife.
  k.at(0,0,0,pi/2,()=>{for(let i=-2;i<=2;i++) board(k,'maple',mixed(maple,1+.05*sin(i*4)),-.555,.555,i*.118-.059,i*.118+.059,.888,.924,i*1.3+8,i===2?.8:0,i===-2?.8:0);});
  for(const side of [-1,1]) {
    k.box('varnish',paint,0,.772,.461*side,.512,.23,.033);
    k.box('varnish',paint,.241*side,.78,0,.023,.215,.92);
    k.box('varnish',0x23302c,-.2535,.792,.212*side,.006,.172,.421);
    k.eased('varnish',paint,-.262,.792,.212*side,.03,.156,.405,.006,0,.012*side);
    k.at(-.277,.792,.212*side,0,()=>vessel(k,'glaze',0,ivory,0,0,0,[[.0125,0],[.0095,.004],[.0088,.012],[.0165,.0205],[.0195,.028],[.0165,.0345],[0,.0372]],{sides:26}),0,pi/2);
    for(const z of [-.465,.465]) k.at(.249*side,0,z,0,()=>{
      k.eased('varnish',paint,0,.495,0,.048,.786,.052,.005);
      k.box('iron',soot,0,.092,0,.045,.052,.028);
      k.at(0,.045,.012,sin(z*side),()=>{
        for(const s of [-1,1]) k.box('metal',iron,.0165*s,.018,-.005,.003,.058,.024);
        k.at(0,0,0,0,()=>vessel(k,'glaze',9,0x201d1a,0,0,0,[[.012,-.0125],[.037,-.0125],[.0435,-.009],[.045,0],[.0435,.009],[.037,.0125],[.012,.0125]],{sides:26,fine:2}),0,pi/2);
      });
    });
  }
  for(let j=-2;j<=2;j++) k.eased('varnish',paint,.088*j,.187,0,.08,.035,.973,.004);
  k.shade(0,-.182,.4,.4,.206);
  for(const [i,shape] of ['dinner','dinner','dinner','soup','soup','deep','deep'].entries())
    plate(k,.003*sin(i*5),.205+[0,.0085,.017,.0265,.036,.054,.068][i],-.182+.003*cos(i*3),shape,i>4?2:1,cream,i<3?1.03:1);
  k.shade(0,.23,.5,.5,.207);
  k.scan('potatoes',0,.204,.222,-1.4,{scale:.72});
  k.at(-.029,.9245,.213,.154,()=>{
    k.shade(-.02,.02,.48,.7,.0005);
    // Rolled once, then something at the door.
    k.scan('pastry',-.02,0,.02,pi/2);
    k.scan('rolling-pin',.215,0,.03,pi/2-.12);
  });
  plate(k,.149,.9245,-.304,'deep',2,cream);
  for(const [x,z,yaw,c] of [[-.022,-.006,.4,0xc58553],[.026,.012,2.2,0xead9bd],[.004,-.037,1.3,0xb97a4b]]) nub(k,'larder',0,c,.149+x,.9245+.0355,-.304+z,.0435,.0565,.0435,yaw,1.35,.2,'egg');
  rag(k,.138,.9255,.548,.198,.087,.327,0x725638,'ticking');
  anchor(k,'flour',-.131,.924,-.365);
}

const stoveDraws={farm:55,white:31,mill:31};
export function stove(k) {
  wares(k);
  settled(k,stoveDraws[k.house],()=>range(k));
}
function range(k) {
  k.block(.69,.473,.446,1.38,.946,.892);
  k.shade(.69,.43,2.24,1.59);
  k.shade(.69,.43,1.3,1);
  k.scan('stove',.69,0,.43,0,{fit:[1.15,1.041,.84],tint:k.house==='mill'?0xc6d8dc:k.house==='white'?0xe6ecf2:0xffffff});
  // A splash of old tiles. Set by hand: none is quite in plane with the next.
  k.box('earth',0x9a8d78,.69,1.532,-.004,1.312,.66,.026);
  for(let row=0;row<3;row++) for(let i=0;i<7;i++) {
    const x=.149+i*.1802,y=1.327+row*.1802,a=sin(i*7.1+row*3.7),b=cos(i*3.3+row*5.9),scenic=row===0;
    k.eased('glaze',scenic?0xe4ddcb:[0xe2d9c3,0xdcd1b8,0xe6dfcd][(i*2+row)%3],x,y,.0105,.1768,.1768,.0092,.0022,.0065*a,.0065*b,.0018*a);
    if(scenic) k.at(x,y,.0156,.0065*b,()=>k.panel('album',0xc1b9a5,0,0,0,.164,.164,0,0,12),.0065*a);
  }
  hood(k);
  if(k.house==='white') {
    k.scan('pan',.425,.974,.6,-.5);
    k.scan('pot',.96,.976,.28,.5,{scale:.88,tint:0xdde3da});
  } else {
    k.scan('kettle',.41,.976,.58,.5);
    if(k.house==='farm') k.scan('pot',.96,.976,.27,-.6,{scale:.86});
    else k.scan('pan',.94,.974,.29,.9);
  }
  if(k.house==='farm') k.at(1.021,0,2.127,.034,()=>pastryCart(k));
  else if(k.house==='mill') anchor(k,'flour',.715,.95,.732);
  rattle(k,'pail',1.327,.747,.971,.523);
}
function hood(k) {
  k.box('iron',steel,.687,2.459,.215,.508,1.079,.388);
  k.box('iron',0xa6977d,.687,2.01,.215,.577,.104,.443);
  shell(k,'iron',0xb6ac97,.681,1.968,.262,[[0,.677,.312,.036],[.032,.665,.311,.032],[.24,.298,.211,-.035],[.265,.271,.195,-.042]],.28,16);
  k.box('iron',steel,.681,1.921,.297,1.382,.127,.644);
  k.eased('iron',soot,.681,1.901,.612,1.385,.043,.041,.012);
  // Rolled seams and their rivets, a pull for the damper.
  for(let i=0;i<13;i++) nub(k,'metal',0,0x8d8472,.041+i*.1067,1.956,.6205,.0115,.0115,.0055,0,0,0,'round');
  pipe(k,'metal',0,nickel,[[1.21,1.93,.633],[1.21,1.93,.654]],[.0042],{sides:8,fine:1});
  nub(k,'glaze',9,black,1.21,1.93,.66,.021,.021,.017,0,0,0,'round');
  for(const x of [.174,1.194]) k.beam('iron',steel,x,1.601,.021,x,1.878,.441,.034,true);
}

// ---- Sinks
const lavatory=[[.677,0,0],[.677,.204,.153],[.707,.324,.21],[.766,.416,.277],[.809,.454,.326],[.828,.473,.345],[.84,.485,.355],[.866,.4915,.3595],[.897,.491,.358],[.914,.484,.351],[.9205,.466,.334],
  [.918,.4,.27,.022],[.9135,.366,.236,.029],[.906,.349,.221,.032],[.891,.34,.21,.034],[.85,.325,.195,.035],[.805,.301,.176,.034],[.775,.25,.139,.031],[.761,.17,.09,.01],[.757,.08,.05,-.02],[.757,0,0,-.026]];
export function basin(k,counter,room,z) {
  wares(k);
  settled(k,counter?33:2,()=>{
    const w=counter?1.85:1;
    k.shade(w/2,.35,w*1.64,1.366);
    k.block(w/2,.463,.346,w,.926,.69);
    if(!counter) return washstand(k,wallDepth/2-z);
    cabinet(k,room);
    // One continuous skirt, rolled lip and actual hollow well. The rear ledge
    // carries the mixer; the stain below the spout is as old as the washer.
    vessel(k,'glaze',6,ivory,.49,0,.357,lavatory,{sides:60,power:.392,box:true,
      along:(at,[h])=>at<11?max(.004,.92-h):min(-.006,h-.912),light:at=>at<12?1:1-.13*smooth(12,17,at)});
    k.eased('glaze',ivory,.491,.885,.081,.974,.058,.156,.012);
    drain(k,.49,.7592,.331);
    for(let i=-2;i<3;i++) k.at(.49+i*.0165,.883,.187,0,()=>nub(k,'glaze',9,0x0c0a08,0,0,0,.0065,.0145-.002*abs(i),.004,0,-.2,0,'round'));
    // Plug on its chain, slung over the back ledge.
    const chain=[[.555,.921,.081],[.572,.9215,.108],[.588,.921,.139],[.594,.914,.164],[.596,.888,.182],[.594,.842,.197],[.588,.801,.219],[.578,.789,.242]];
    beadChain(k,chain);
    k.at(.572,.7605,.262,.9,()=>stopper(k),-.12);
    chip(k,.93,.9165,.66,.0125,1.1,.25);
    stand(k,'soap',.79,.9185,.603,.3,{scale:.95});
    faucet(k,.494,.9195,.083,.125);
  });
}
function cabinet(k,room) {
  k.box('oak',0xb3aa88,.925,.386,.35,1.807,.713,.669);
  k.box('oak',0x2a211a,.925,.032,.34,1.77,.064,.6);
  for(let i=0;i<4;i++) {
    const u=.247+.448*i,side=i%2?-1:1,ajar=i===2?.011:0;
    k.box('oak',0x2c241c,u,.48,.6855,.436,.7,.004);
    k.at(u-side*.215,0,.694,side*-ajar*2,()=>k.at(side*.215,0,0,0,()=>{
      // Rails and stiles stand round a sunk panel; the bead is worn at the knob.
      k.box('trim',0x93a18f,0,.48,.0075,.326,.57,.014);
      for(const s of [-1,1]) {
        k.eased('oak',0xd2c5a2,s*.1865,.48,.009,.057,.694,.036,.0045);
        k.eased('oak',0xd2c5a2,0,.48+s*.3155,.009,.317,.063,.036,.0045);
        k.eased('oak',0xc6b993,s*.1545,.48,.0165,.008,.569,.01,.0032);
        k.eased('oak',0xc6b993,0,.48+s*.2805,.0165,.317,.008,.01,.0032);
      }
      const knob=side*.177;
      k.at(knob,.7,.027,0,()=>{
        vessel(k,'metal',0,0x97815a,0,0,0,[[.0185,0],[.018,.0022],[.0095,.0045],[.0072,.0105],[.0125,.0165],[.0155,.0225],[.0138,.0285],[0,.0312]],{sides:26});
      },pi/2);
      for(const y of [.211,.735]) {
        pipe(k,'metal',0,0x7f7565,[[-side*.2165,y-.031,.022],[-side*.2165,y+.031,.022]],[.0042],{sides:9,fine:1});
        k.eased('metal',0x7f7565,-side*.204,y,.0275,.022,.052,.0022,.0008);
      }
    }));
  }
  k.box('oak',0xb3aa88,1.376,.795,.35,.902,.108,.669);
  k.box('oak',0xb3aa88,.046,.787,.355,.048,.11,.663);
  drainer(k);
  if(room==='wash') {
    anchor(k,'cord',1.318,.948,.34);
    anchor(k,'wedge',1.608,.948,.496);
    tin(k,1.71,.948,.179,.078,.232,0x56746e,11);
    stand(k,'clothes-iron',1.13,.9475,.2,.5);
    rag(k,.935,.947,.741,.212,.41,.555,0xbac5bf,'ticking');
  } else {
    // Washed up, not put away.
    k.shade(1.25,.37,.5,.46,.9425);
    k.scan('drainer',1.25,.947,.37,.06);
    // The enamel mug drips upside down across two ribs.
    k.at(1.655,.948+.105,.3,.7,()=>k.scan('mug'),pi+.012);
    k.at(1.62,.9535,.55,.32,()=>{spoon(k);k.scan('fork',.031,.015,.1,.13,{rx:-pi/2});});
  }
}
// Pressed zinc: nine ribs falling towards the sink, a lip turned down in front.
function drainer(k) {
  const x0=.976,x1=1.854;
  // The first columns hook over the rim of the sink.
  const hook=[[.9,-.071],[.966,-.066],[.9712,-.002],[.9738,.0052],[.98,.0048]];
  skin(k,'metal',4,0xaaa9a2,108,17,(u,v,j)=>{
    const [x,lift]=hook[j]??[.988+(x1-.988)*(j-5)/103,0],run=smooth(.985,1.02,x)*smooth(1.815,1.78,x);
    const s=v*.794,z=min(.712,s),down=max(0,s-.712),rib=(.5+.5*cos((x-1.042)/.0868*2*pi))**1.6;
    const ends=smooth(.045,.11,z)*smooth(.668,.61,z),edge=max(smooth(.026,.012,z),smooth(.694,.708,z),smooth(1.838,1.85,x));
    const y=.9412+.0012*(x-x0)+.0062*rib*run*ends+.0042*edge*(1-ends);
    return [x,lift+(down?y-.0035*min(1,down/.004):y)-max(0,down-.002),z+.0085*sin(min(1,down/.007)*pi/2),1-.17*(1-rib)*run*ends];
  });
  k.eased('metal',0x9d9d96,1.412,.9005,.359,.88,.071,.709,.006);
}
// Basin, mirror, shelf and what a family leaves on it.
function washstand(k,wall) {
  k.shade(.49,.26,.62,.6,.004);
  k.scan('basin',.49,0,.262,0,{fit:[.76,.95,.66]});
  // The left tap has been getting ready to drip for a while.
  vessel(k,'clear',2,0xc7d4d2,.3235,.828,.19,[[0,-.0092],[.0021,-.008],[.003,-.0054],[.0023,-.0024],[.0032,0]],{sides:12,fine:2});
  // Trap and waste behind the pedestal, two valves on the wall.
  pipe(k,'metal',0,nickel,[[.49,.63,.06],[.49,.5,.05],[.49,.43,.04],[.49,.405,.0],[.49,.43,-.05],[.49,.47,-.08],[.49,.478,-.12],[.49,.478,-.2]],[.0165],{sides:14});
  for(const x of [.35,.63]) {
    pipe(k,'metal',0,nickel,[[x,.79,.02],[x,.62,.0],[x,.52,-.02],[x,.489,-.05],[x,.484,-.09],[x,.484,-.214]],[.0058],{sides:9});
    nub(k,'metal',0,nickel,x,.484,-.075,.028,.034,.022,0,0,0,'round');
    pipe(k,'metal',0,nickel,[[x-.021,.484,-.051],[x+.021,.484,-.051]],[[.006,.0035]],{sides:8,fine:1});
  }
  k.at(0,0,wall,0,()=>{
    k.eased('iron',0x938368,.496,1.709,.023,.839,.837,.048,.019);
    k.eased('glaze',0x727f78,.496,1.721,.052,.769,.717,.021,.009);
    k.eased('oak',0x8f876e,.49,1.267,.123,.961,.031,.25,.007);
    silver(k,.496,1.721,.068);
    k.panel('streaks',0x746858,.496,1.72,.065,.751,.697);
    for(const s of [-1,1]) {
      for(const t of [-1,1]) nub(k,'metal',0,nickel,.496+.393*s,1.721+t*.355,.081,.013,.013,.007,0,0,0,'round');
      k.eased('metal',nickel,.496+.393*s,1.721,.067,.017,.762,.023,.0045);
      k.eased('metal',nickel,.496,1.721+.364*s,.067,.772,.017,.023,.0045);
      const x=.488+s*.333;
      pipe(k,'metal',3,iron,[[x,1.103,.012],[x,1.13,.0165],[x,1.185,.041],[x,1.225,.097],[x,1.2455,.171],[x,1.251,.222]],[[.0092,.0042],[.0085,.0036],[.0078,.0034],[.0078,.0034],[.0085,.0036],[.0092,.0032]],{sides:10});
      pipe(k,'metal',3,iron,[[x,1.25,.0085],[x,1.17,.006],[x,1.085,.006]],[[.0092,.0032]],{sides:8,fine:2});
    }
    const y=1.2826;
    stand(k,'toothbrush',.177,y,.137,.5,{scale:.92});
    tin(k,.752,y,.163,.052,.118,0x8c482f,10);
    // Either side of the glass, clear of whoever stands behind you in it.
    for(const [x,z,h,c] of [[.297,.166,.112,0x6d421f],[.89,.141,.094,0x35503f]]) {
      k.shade(x,z,.1,.1,y+.0008);
      const rows=[[0,.003],[.022,.002],[.0265,0],[.0285,.004],[.0288,h*.66],[.026,h*.8],[.0145,h*.93],[.0118,h]];
      vessel(k,'clear',1,c,x,y,z,rows.slice(0,5).map(([r,q])=>[r*.93,q+.002]).concat([[0,h*.6]]),{sides:26});
      vessel(k,'clear',0,c,x,y,z,rows,{sides:30});
      vessel(k,'glaze',9,black,x,y+h-.003,z,[[.0125,0],[.0145,.001],[.0145,.0165],[.0125,.019],[0,.0192]],{sides:22,warp:(a,b,d,u)=>{const q=1+.03*(b<.016?cos(u*2*pi*16):0);return [a*q,b,d*q];}});
      k.label(ivory,x,y+h*.36,z,.0291,h*.46,11,x>.5?-.3:.25);
    }
  });
}

// ---- Tub
export function tub(k,wash) {
  wares(k);
  settled(k,wash?19:9,()=>{
    k.shade(.99,.449,2.94,1.49);
    k.block(1,.349,.456,2,.701,.913);
    if(wash) return washday(k);
    k.shade(1,.457,2,1,.004);
    k.scan('tub',1,0,.457,pi/2,{fit:[.91,.69,1.9],tint:k.house==='mill'?0xd3dcd2:k.house==='white'?0xf0f2ea:0xffffff});
    const water=.586;
    // Clear at the rim and closing over with depth, a curl where it wets the wall.
    vessel(k,'clear',2,k.house==='mill'?0x4b5f55:0x5b7a74,1,0,.457,[[water+.0024,.832,.367],[water+.0006,.829,.364],[water,.82,.356],[water,.5,.2],[water,0,0]],{sides:56,power:.556,box:true,fine:2});
    beadChain(k,[[.19,.612,.457],[.2,.54,.459],[.215,.46,.464],[.235,.38,.468],[.27,.29,.47],[.32,.235,.468],[.385,.222,.461]],.0024);
    k.at(.397,.213,.457,0,()=>stopper(k));
    k.at(.094,.689,.455,pi/2,()=>faucet(k,0,0,0,.105));
    stand(k,'soap',1.369,.689,.878,.6,{scale:.92});
    bath(k);
    pipe(k,'metal',0,nickel,[[.021,2.167,.939],[2.049,2.167,.939]],[.0112],{sides:14,fine:1});
    for(const x of [.073,1.99]) {
      pipe(k,'metal',0,nickel,[[x,2.172,.939],[x,2.91,.939]],[.0045],{sides:8,fine:1});
      vessel(k,'metal',0,nickel,x,2.151,.939,[[.008,0],[.0145,.003],[.0145,.029],[.008,.032]],{sides:16,fine:2});
    }
    curtain(k,k.house==='white'?.859:k.house==='mill'?.457:.649,k.house==='mill'?0x859282:0xd6cbb3);
  });
}
// The last sheet, stopped halfway through the rollers.
function wrung(k,color) {
  const path=[[.09,.43],[.03,.46],[-.02,.6],[-.075,.8],[-.11,.884],[-.155,.8885],[-.2,.884],[-.31,.852],[-.4,.832],[-.432,.808],[-.444,.7],[-.449,.54],[-.452,.4]];
  const at=t=>{const q=min(path.length-1.001,t*(path.length-1)),i=Math.floor(q),f=smooth(0,1,q-i)*.3+(q-i)*.7;return [0,1].map(j=>path[i][j]+(path[i+1][j]-path[i][j])*f);};
  skin(k,'linen',null,color,46,60,(u,v)=>{
    const [z,y]=at(v),nip=Math.exp(-(((v-.415)/.09)**2)),loose=1-nip;
    const pleat=drift(u*8.3+1,4)*.65+drift(u*17+v*1.6,8)*.35,wide=.31-.05*nip+.04*smooth(.6,1,v);
    return [(u-.5)*wide+.016*drift(v*6,3)*loose,y+loose*(.012+.012*pleat)*(v>.6&&v<.75?1:.4),z+loose*.024*pleat-.012*(v>.75?1:0),.62+.38*smooth(-.7,.5,pleat)*loose+.2*nip];
  },{uv:(u,v)=>[u*.31,(1-v)*1.3]});
}
// Wringer, wash bench and a tub of overalls left to soak.
function washday(k) {
  k.shade(.42,.34,1,1.05,.006);
  k.at(.42,0,.325,.05,()=>{
    k.scan('wringer',0,0,0,0,{tint:0xf4f4e6});
    wrung(k,0xd9cfb9);
  });
  const oak=0x9a7a55;
  for(const [i,z] of [.075,.225,.375,.525].entries()) board(k,'oak',mixed(oak,1+.07*sin(i*5)),.93,1.985,z,z+.147,.385,.42,i*1.9+2,i===3?1:0,i===0?1:0);
  for(const x of [1.04,1.875]) {
    k.eased('oak',oak,x,.352,.372,.09,.066,.56,.006);
    for(const s of [-1,1]) k.at(x,.17,.372+s*.22,0,()=>k.eased('oak',oak,0,0,0,.075,.35,.062,.006),-s*.13);
    k.shade(x,.372,.3,.8,.006);
  }
  k.eased('oak',oak,1.457,.14,.372,.84,.06,.028,.005);
  k.shade(1.3,.36,.8,.62,.4215);
  k.scan('laundry-tub',1.28,.42,.35,.6);
  // The board stands in the wash and leans on the rim.
  k.at(1.3,.5,.28,.09,()=>k.scan('washboard'),-.6);
  stand(k,'soap',1.745,.4205,.42,1.4);
  stand(k,'hairbrush',1.79,.4205,.21,1.9,{scale:.85});
}

export function wc(k) {
  wares(k);
  settled(k,2,()=>{
    k.shade(.314,.429,.992,1.195);
    k.shade(.316,.374,.46,.6,.003);
    k.block(.313,.424,.413,.626,.841,.82);
    k.scan('toilet',.316,0,.42,-pi/2,{fit:[.84,.92,.56],tint:k.house==='mill'?0xf1ead8:0xffffff});
    // Soil pipe into the wall, an angle valve on the skirting and a flexible tail.
    pipe(k,'glaze',0,ivory,[[.316,.215,.03],[.316,.215,-.42]],[.066],{sides:20,fine:1});
    pipe(k,'metal',0,nickel,[[.106,.5,.1],[.1045,.43,.1],[.1015,.33,.08],[.103,.24,.03],[.103,.205,-.02]],[.0062,.0058,.0058,.0058,.0068],{sides:11});
    pipe(k,'metal',0,nickel,[[.103,.198,-.01],[.103,.198,-.42]],[.0088],{sides:12,fine:1});
    vessel(k,'metal',0,nickel,.103,.186,-.024,[[.0095,0],[.0125,.003],[.0125,.022],[.0095,.026]],{sides:6,fine:1});
    // Spare roll on the cistern, its last leaf still attached.
    const y=.9055;
    k.shade(.433,.139,.17,.17,y+.0006);
    vessel(k,'linen',null,0xe1d3b7,.433,y,.139,[[.0212,0],[.04,.0003],[.0535,.0002],[.0555,.002],[.0558,.055],[.0555,.1092],[.0535,.111],[.04,.1105],[.0212,.1112],[.0212,.1112],[.0205,.002]],{sides:32,fine:2,warp:(a,b,c,u)=>{const q=1+.012*cos(u*2*pi+2);return [a*q,b,c*q];}});
    skin(k,'linen',null,ivory,9,7,(u,v)=>{const a=u*.105/.056;return u<.35?[.433+.0566*sin(a*1.02+.1),y+.001+v*.109,.139+.0566*cos(a*1.02+.1)]:[.433+.0566*sin(.76)+(u-.35)*.071,y+.001+v*.109-(u-.35)*.021*(1-v),.139+.0566*cos(.76)-(u-.35)*.024+.011*sin((u-.35)*7)];},{uv:(u,v)=>[u*.105,v*.11]});
  });
}
// Over an old broomstick between two plated brackets.
export function towel(k) {
  wares(k);
  pipe(k,'oak',null,0x8a5a35,[[.004,1.461,.19],[.823,1.461,.19]],[.0124],{sides:14,fine:1});
  for(const x of [0,.827]) k.at(x,1.461,0,0,()=>{
    vessel(k,'metal',0,nickel,0,0,0,[[.0285,0],[.029,.003],[.0235,.008],[.0125,.0135],[.0098,.03],[.0098,.158],[.0128,.168],[.0168,.18],[.0168,.193],[.0125,.2035],[0,.2075]],{sides:26});
  },pi/2);
  k.scan('towel',.38,.724,.19,0,{tint:k.house==='mill'?0xc9d2bd:k.house==='farm'?0xf4e9d4:0xffffff});
}
