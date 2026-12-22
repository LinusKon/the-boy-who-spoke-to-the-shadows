import {Workshop} from './interior/kit.js';
import {hem,slot,stop} from './interior/cover.js';
import {fieldCover} from './land/field-cover.js';
import {billets} from './land/stack.js';
import {trough} from './land/trough.js';
import {windfalls} from './land/sprig.js';
import {landing,lookoutGear} from './land/traces.js';

const half=Math.PI/2, sides=[-1,1];
const pine=0xc29a6a, heart=0x7d593d, wet=0x534337, rust=0x905633;

// Local +Z faces the approach. A non-opaque body keeps walkers out; the
// individual timbers, not the bounding box, stop sight and the torch beam.
function opening(k,kind,y,z,front,back) {
  const anchor=d=>{
    const p=k.point(0,0,d);
    p.y=k.space.level(p.x,p.z,p.y);
    return p;
  };
  const m=k.frame.elements;
  const spot={kind,eye:k.point(0,y,z),yaw:Math.atan2(-m[8],-m[10]),entry:anchor(front)};
  if(back)spot.exit=anchor(back);
  return spot;
}

function plank(k,color,x,y,z,w,h,d) {
  k.box('oak',color,x,y,z,w,h,d);
  k.block(x,y,z,w,h,d);
}

function nail(k,x,y,z) {
  k.ball('iron',rust,x,y,z,.024,.024,.013);
}

// Canvas remains flexible at a back exit. Its wavy edge hangs free of the
// ground but overlaps the sill, so the crawlway doesn't read as a tunnel.
function curtain(k,w,y,z,h,colour) {
  k.drape(colour,29,8,(u,v)=>[w*(u-.5),y-v*h+.012*Math.sin(17*u),
    z+.037*Math.sin(41*u+v)-.03*v+.013*Math.sin(23*u-3*v)],'linen',w,h);
  stop(k,0,y-h/2,z,w,h,.024);
}

// A child's lookout built into the east rail, facing the rope landing.
// The two mismatched shutters meet at the missing section of a louvre.
function lookout(k) {
  k.shade(0,0,1.97,1.56);
  k.block(0,.82,0,1.36,1.64,1.06,false);
  plank(k,heart,0,.81,-.49,1.33,1.62,.055);
  for(const s of sides) {
    for(const z of [-.44,.45]) k.box('oak',heart,s*.608,.83,z,.081,1.66,.083);
    for(let i=0;i<7;i++)k.box('oak',i%3?pine:heart,s*.66,.81,-.42+i*.14,.044,1.62,.135,0,.014*i);
    k.block(s*.64,.8,0,.075,1.6,1);
    for(const t of sides)k.box('trim',0x718a83,s*(.347+t*.247),.79,.51,.083,1.56,.065);
    for(let i=0;i<12;i++) {
      if(i===8) {
        k.box('trim',s>0?0x7f9b91:0x8ca098,s*.347,1.106,.503,.423,.124,.032,-.287,0,.039*s);
        continue;
      }
      const y=.084+i*.128;
      k.box('trim',s>0?0x9da49a:0x73948d,s*.347,y,.509,.416,.125,.027,-.235);
      if(i===0||i===10) {
        k.box('iron',rust,s*.497,y,.556,.237,.037,.017);
        nail(k,s*.402,y,.568);
      }
    }
    // Short, ragged curtain behind one shutter; its free edge frames the spy hole.
    k.drape(0xc7ad93,16,5,(u,v)=>[s*(.627-u*(.51-.077*v)),1.555-v*(.91+.053*Math.sin(4*u)),
      .409+.027*Math.sin(24*u+v)-.046*v],'ticking',.64,.95);
    k.box('trim',0x798885,s*.339,.807,.476,.562,1.56,.012);
    k.box('oak',heart,s*.61,.821,0,.017,1.579,.96);
  }
  k.box('oak',pine,0,1.634,0,1.437,.065,1.202);
  k.block(0,1.634,0,1.437,.065,1.202);
  // A little pull with a rusty washer, on the inside rather than the player-facing side.
  k.line('oak',pine,[[.112,1.61,.443],[.098,1.274,.455],[.091,1.15,.438]],.004);
  k.at(.091,1.129,.438,0,()=>k.cyl('iron',rust,0,0,0,.022,.01,1,10),half);
  // The shutters meet on a repair strip. Splinters catch the light where
  // one short section of it snapped, just below the pull.
  for(const [y,h] of [[.519,1.04],[1.374,.477]]) {
    k.eased('trim',0x728779,0,y,.503,.179,h,.043,.006);
    k.box('oak',pine,0,y+(y<1?.5:-.5)*h,.499,.12,.007,.039,0,0,.035);
  }
  for(let i=0;i<7;i++) {
    const x=-.056+i*.016;
    k.beam('oak',pine,x,1.033,.487,x-.006,1.044+.005*Math.sin(8*i),.478,.002);
  }
  k.detail(()=>lookoutGear(k));
  return slot(k,opening(k,'screen',1.087,.263,1.107),0,1.087,.5,.116,.096,-.637,.637,0,1.607,.032);
}

// Seasoning rack. Two stacked cheeks and a row of billets across a sagging
// bearer leave a child's tunnel below the saw. Both ends open onto grass.
function woodpile(k) {
  k.shade(0,0,4.18,2.44);
  k.block(0,.754,0,2.86,1.51,1.32,false);
  for(const s of sides) {
    for(const t of sides)k.box('oak',heart,s*1.422,.71,t*.508,.095,1.694,.116,0,0,-s*.022);
    k.block(s*.943,.71,0,1.05,1.45,1.29);
  }
  plank(k,wet,0,.593,0,2.86,.088,1.23);
  billets(k);
  k.block(0,1,0,2.86,.76,1.25);
  for(const s of sides){
    k.box('tin',0xa68467,s*.777,1.539,0,1.58,.044,1.617,0,0,-s*.138);
    k.box('iron',rust,s*.052,1.666,0,.113,.009,1.636,0,0,-s*.149);
    for(const side of sides){
      k.box('oak',heart,s*.753,1.503,side*.76,1.501,.043,.073,0,0,-s*.139);
      for(let j=0;j<7;j++)k.cyl('iron',rust,s*(.084+j*.235),1.66-j*.0325,side*.761,.009,.016,.77,8);
    }
  }
  // Saw teeth and a bowed iron frame against the light.
  k.line('iron',rust,[[-.38,.494,.532],[-.269,.737,.532],[.27,.737,.532],[.367,.494,.532]],.015);
  k.box('iron',0xc7b79d,0,.502,.532,.763,.037,.009);
  for(let i=-10;i<=10;i++)k.box('iron',0xaa856b,i*.034,.488,.531,.021,.021,.008,0,0,.64);
  for(const s of sides) {
    k.box('oak',pine,0,.076,s*.558,2.84,.156,.156);
    k.box('oak',heart,s*.318,.327,.604,.072,.425,.087,0,0,s*.105);
    nail(k,s*.33,.193,.653);
  }
  // Loose split pieces behind the saw. The axe marks and curls of bark
  // are on the inside face, not repeated across the ends of the whole pile.
  for(const s of sides) {
    k.box('oak',wet,s*.298,.324,.538,.319,.416,.114,0,0,s*.039);
    k.box('oak',heart,s*.316,.344,-.01,.051,.472,1.16);
    stop(k,s*.316,.344,0,.05,.472,1.16);
    for(let i=0;i<4;i++) {
      const x=s*(.163+.039*i);
      k.beam('oak',pine,x,.258,.479,x+s*.014,.323+i*.028,.476,.003);
    }
  }
  k.eased('oak',heart,0,.207,.481,.651,.167,.14,.02,0,0,.032);
  k.eased('oak',wet,0,.476,.508,.672,.158,.125,.017,0,0,-.027);
  k.line('oak',pine,[[-.171,.28,.411],[-.101,.298,.403],[-.045,.287,.42],[.015,.309,.421]],.004);
  curtain(k,.795,.559,-.478,.485,0x867454);
  return slot(k,opening(k,'crawl',.343,.105,1.32,-1.34),0,.343,.491,.276,.104,-.38,.38,0,.549,.069);
}

// A hinged field bin among stacks of picking flats. The carry slot in its
// front gate and a second, missing board behind it line up with the eye.
function orchard(k) {
  const filled=[];
  k.block(0,.793,0,1.38,1.59,1.34,false);
  for(const s of sides) {
    k.block(s*.654,.77,0,.057,1.56,1.31);
    for(const t of sides)k.box('oak',heart,s*.587,.743,t*.566,.101,1.87,.102);
    for(let i=0;i<10;i++) {
      const y=.122+i*.156;
      k.box('oak',i%3?pine:heart,s*.657,y,0,.055,.143,1.292);
      if(i!==6) {
        k.box('oak',i===8?0x9d4a31:pine,0,y,s*.651,1.356,.145,.049);
        if(s>0)for(const t of sides)nail(k,t*.586,y,.678);
      }else for(const t of sides)k.eased('oak',pine,t*.388,y,s*.651,.571,.145,.049,.009);
    }
    k.drape(0x928365,24,6,(u,v)=>[s*(.594+.017*Math.sin(18*u+2*v)),1.629-1.51*v,1.25*u-.625],'linen',1.25,1.51);
    k.box('oak',wet,s*.39,.073,0,.108,.252,1.46);
    // Unloaded ventilated flats, with gaps between the staves and a crooked top box.
    const count=s>0?3:2;
    k.block(s*1.162,.239*count,0,.92,.478*count,.964);
    for(let j=0;j<count;j++)k.at(s*1.162,.034+j*.472,0,j===count-1?.098*s:0,()=>{
      k.box('oak',heart,0,.005,0,.826,.063,.92);
      for(const t of sides) {
        for(const u of sides)k.box('oak',pine,u*.356,.225,t*.398,.071,.435,.077);
        for(let i=0;i<3;i++) {
          const c=(i+j)%3===0?0xaa7b51:0xdfb883;
          k.box('oak',c,0,.09+.146*i,t*.45,.842,.112,.025);
          k.box('oak',c,t*.403,.09+.146*i,0,.024,.112,.88);
        }
      }
      if(j===count-1) {
        k.box('oak',heart,0,.371,0,.784,.034,.854);
        for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++) {
          const x=a*.104+.016*k.rand()-.008,z=b*.112+.014*k.rand()-.007;
          if(k.rand()<.15)continue;
          const scale=.758+.219*k.rand();
          filled.push([k.point(x,.386+.05*scale,z),scale]);
        }
      }
    });
  }
  windfalls(k.scene,filled,k.mats);
  for(let i=-3;i<=3;i++)k.box('oak',i%2?pine:heart,i*.195,1.643,0,.187,.062,1.428,0,0,.014*i);
  k.block(0,1.644,0,1.36,.06,1.43);
  k.box('oak',wet,0,.185,0,1.26,.063,1.254);
  k.box('oak',heart,0,.473,.697,1.282,.092,.049,0,0,.482);
  for(const x of [-.443,.443]) {
    k.box('iron',rust,x,.588,.686,.046,1.08,.015);
    k.box('iron',rust,x,.314,.704,.075,.102,.016);
    nail(k,x,.316,.716);
  }
  curtain(k,1.291,1.619,-.561,1.502,0xbca77e);
  hem(k,0xa49272,1.28,.519,(u,v)=>[(u-.5)*1.28,1.617-v*(.504+.008*Math.sin(22*u)),
    .599+.022*Math.sin(28*u+v)-.009*v]);
  k.drape(0x9e8963,36,8,(u,v)=>[1.28*(u-.5),1.004-.88*v+.011*Math.sin(21*u),
    .591+.027*Math.sin(42*u-v)],'ticking',1.28,.88);
  for(const s of sides) {
    k.eased('oak',heart,s*.361,1.053,.61,.538,.162,.028,.008);
    nail(k,s*.119,1.083,.594);
  }
  return slot(k,opening(k,'screen',1.054,.356,1.32,-1.36),0,1.054,.611,.184,.103,-.65,.65,.137,1.619);
}

// The clinker-built pirogue is upside down on two sleepers. Each strake
// follows the same curved section from the pointed bow to the transom.
function skiff(k) {
  const hull=(u,v,s)=>[4.35*u-2.175,.208+.565*v+.2*(1-u)**5+.06*u**4,
    s*.735*(1-.97*(1-u)**3-.29*u**5)*(1-.17*v-.47*v**4)];
  for(const s of sides) {
    for(let i=0;i<5;i++) {
      const tint=[0x53726d,0xdac8a3,0x883e2e,0xa45536,0x894431][i];
      // The two lowest runs are torn out between the middle pair of ribs.
      const pieces=i<2?[[0,.411-i*.01],[.605-i*.014,1]]:[[0,1]];
      for(const [a,b] of pieces) {
        const n=Math.ceil(16*(b-a)),width=4.42*(b-a);
        const section=(u,v,t)=>{
          const p=hull(a+(b-a)*u,(i+v)/5,s);
          p[2]+=s*t;
          return p;
        };
        k.drape(tint,n,2,(u,v)=>section(s>0?1-u:u,v,.036-.017*v),'oak',width,.158);
        k.drape(heart,n,2,(u,v)=>section(s<0?1-u:u,v,-.014),'oak',width,.158);
        k.drape(wet,n,1,(u,v)=>section(u,0,s*(.5-v)*.05+.011),'oak',width,.048);
        if(i<2) {
          const edge=a===0?b:a;
          k.beam('oak',pine,...hull(edge,i/5,s),...hull(edge,(i+1)/5,s),.048,true);
        }
      }
    }
    for(const u of [.136,.281,.402,.604,.748,.901]) {
      const rib=[];
      for(let i=0;i<=5;i++) {
        const p=hull(u,i/5,s);p[2]-=s*.032;rib.push(p);
      }
      k.line('oak',pine,rib,.056,true);
    }
    for(const i of [0,4,5]) {
      const edge=[];
      for(let j=0;j<=16;j++)edge.push(hull(j/16,i/5,s));
      k.line('oak',i===0?heart:pine,edge,i===0?.074:.041,true);
    }
    k.beam('oak',heart,...hull(.402,.4,s),...hull(.604,.4,s),.046,true);
  }
  k.drape(0x995238,17,2,(u,v)=>hull(u,1,v*2-1),'oak',4.42,.55);
  k.drape(heart,17,2,(u,v)=>hull(u,1,1-v*2),'oak',4.42,.55);
  k.box('oak',wet,0,.824,0,4.13,.082,.078,0,0,-.023);
  k.box('oak',heart,2.154,.459,0,.069,.452,.779);
  for(const s of sides) {
    const x=s*1.227;
    plank(k,wet,x,.056,0,.229,.38,1.69);
    k.block(x,.47,0,1.84,.525,1.05);
  }
  k.block(.168,.357,0,3.97,.803,1.42,false);
  k.block(0,.678,0,1.17,.205,1.14);
  // A paddle lashed across the hull.
  k.beam('oak',pine,-1.64,.837,-.224,1.486,.845,-.177,.031);
  k.soft('oak',0xb89765,1.576,.86,-.184,.841,.05,.192,0,-.023);
  for(const x of [-.861,.79])for(let i=0;i<3;i++)k.line('oak',pine,[[x+.018*i,.691,.355],[x+.018*i,.891,.036],[x+.018*i,.872,-.228],[x+.018*i,.705,-.365]],.009);
  // A folded oilskin tucked below the split gunwale; paired hitches hold
  // the top corners up and let the centre sag. A tightly rolled seine below.
  curtain(k,2.446,.594,-.436,.683,0x544c3b);
  hem(k,0x556862,2.37,.556,(u,v)=>{
    const x=2.37*(u-.5),lift=.421/(1+(x/.182)**8);
    return [x,.561-v*(.601-lift+.018*Math.sin(16*x)),.552+.024*Math.sin(31*x-v)+.054*v];
  });
  k.drape(0x8c714b,41,8,(u,v)=>[(u-.5)*2.52,-.069+.341*Math.sin(Math.PI*v)+.008*Math.sin(18*u),
    .556-.088*Math.cos(Math.PI*v)],'ticking',2.52,.57);
  for(const s of sides) {
    const x=.207*s;
    for(let j=0;j<3;j++)k.line('oak',pine,[[x+.011*j,.571,.566],[x+.011*j,.421,.511],[x+.011*j,.265,.58]],.0056);
    k.ball('oak',heart,x,.423,.508,.043,.028,.047);
    k.drape(0x4b5344,18,5,(u,v)=>[s*(1.069+.038*Math.sin(23*u+v)),.558-.598*v,1.12*u-.498],'linen',1.12,.598);
  }
  return slot(k,opening(k,'crawl',.323,.188,1.41,-1.41),0,.323,.59,.263,.094,-1.213,1.213,-.084,.59);
}

// A rotted-out shell, not a capped cylinder. The splintered end grain joins
// the ridges to a narrower, charred bore; daylight reaches through both ends.
function hollow(k) {
  const shell=(u,t,outer)=>{
    const a=u*Math.PI,curve=Math.sin(a),knob=.043*Math.sin(19*a+t*.7)+.026*Math.cos(39*a-2*t);
    const split=(.108*Math.cos(31*a)+.047*Math.sin(77*a)+.075*Math.sin(7*a+t))*t**6;
    const r=outer?.83+knob:.437+.38*knob;
    return [-Math.cos(a)*r+.059*Math.sin(3*t),-.104+curve*(1.276*r+.087*Math.sin(5*a+t)+.175),t*(1.872+split)-.087*curve];
  };
  k.drape(0xd6c6a4,88,17,(u,v)=>shell(u,2*v-1,true),'bark',2.37,2.87);
  k.drape(0x513825,12,72,(u,v)=>shell(v,2*u-1,false),'oak',3.91,2);
  for(const s of sides) {
    k.drape(0xaf8050,72,1,(u,v)=>shell(s>0?u:1-u,s,!v),'oak',2.4,.414);
    k.block(s*.616,.384,0,.408,.911,3.62);
  }
  k.block(0,.435,0,1.665,1.06,3.73,false);
  k.block(0,.877,0,1.12,.545,3.59);
  for(let j=1;j<19;j++) {
    const u=(j+.34)/20,line=[];
    for(let i=0;i<=8;i++)line.push(shell(u,.239*i-.97,true));
    k.line('oak',j%3?wet:heart,line,.025+k.rand()*.026);
    const p=shell(u,1,true);
    k.beam('oak',pine,...p,p[0]*.94,p[1]-.028,p[2]+k.rand()*.206,.017);
  }
  k.line('oak',heart,[[.545,.58,-.602],[.857,.932,-.626],[1.053,1.246,-.788]],.144);
  k.beam('oak',wet,.869,.919,-.63,1.22,1.116,-.551,.047);
  for(let i=0;i<13;i++) {
    const p=shell(.128+k.rand()*.091,.14+k.rand()*.73,true);
    k.ball('oak',i%2?0xc49662:0xd2b68a,p[0]-.053,p[1],p[2],.266,.056,.229);
  }
  // Hanging roots just inside the mouth break up the opening in silhouette.
  for(let j=0;j<12;j++) {
    const u=j<6?.2+.027*j:.658+.026*(j-6),p=shell(u,.936,false);
    k.line('oak',heart,[p,[p[0]*.98,p[1]-.105,p[2]-.013],[p[0]*.878,p[1]-.157-k.rand()*.105,p[2]+.019]],.005+k.rand()*.008);
  }
  // The dark, matted undersides of two old root balls plug the bore. A
  // split in the nearer ball is held apart by a branch and hanging fibres.
  for(const s of sides) {
    k.drape(0x54432a,23,9,(u,v)=>{
      const x=u-.5, lip=.072+.018*Math.sin(23*x)+.48*Math.min(1,(x/.266)**6);
      return [x,.337+s*(lip+v*(.66-lip)),1.702+.027*Math.sin(42*x+4*v)+.05*v];
    },'straw',1,.52);
    k.drape(0x664630,13,8,(u,v)=>[s*(.211+.28*u+.022*Math.sin(18*v)),.062+.547*v,
      1.684+.046*Math.sin(v*11+6*u)],'straw',.34,.55);
    for(let i=0;i<9;i++) {
      const x=s*(.105+.028*i),y=.419+.087*Math.sin(i*.47);
      const tip=i<2?.393-.038*i:y-.12;
      k.line('oak',i%3?heart:pine,[[x+.09*s,.643,1.76],[x,y+.026,1.632],
        [x-.037*s,y,1.61],[x-.061*s,tip,1.639]],.004+i*.0012);
      k.beam('oak',0x8b714d,x-.037*s,y,1.61,x-.089*s,tip-.031,1.604,.0021);
    }
  }
  k.line('oak',wet,[[-.39,.165,1.738],[-.227,.235,1.598],[-.033,.214,1.605],[.171,.248,1.646],[.391,.184,1.77]],.041);
  k.drape(0x624b32,14,4,(u,v)=>[.94*(u-.5),.201+.024*Math.cos(17*u)-v*.31,1.625+.049*Math.sin(11*u+v)],'straw',.94,.314);
  k.drape(0x51412f,17,7,(u,v)=>[u-.5,.726-.82*v,-1.521+.127*Math.sin(16*u+3*v)],'straw',1,.82);
  stop(k,0,.3,-1.515,.98,.81,.119);
  return slot(k,opening(k,'crawl',.337,1.193,2.553,-2.52),0,.337,1.698,.322,.122,-.45,.45,-.1,.693,.043);
}

// A raised laying house, with chicken wire in the gables and a lifted
// dropping tray. The black gap below the nesting boxes is the hiding place.
function coop(k) {
  k.block(0,.82,0,2.5,1.72,1.5,false);
  k.block(0,1.15,0,2.52,1.209,1.489);
  for(const s of sides) {
    for(const t of sides)k.box('oak',heart,s*1.168,.774,t*.63,.114,1.982,.114);
    plank(k,heart,s*.952,.234,0,.585,.812,1.456);
    k.box('trim',0xa24733,0,1.179,s*.682,2.454,1.17,.068);
    for(let j=-5;j<=5;j++)k.box('trim',0xba6249,j*.22,1.168,s*.724,.045,1.136,.044);
    for(const y of [.594,1.72])k.box('oak',pine,0,y,s*.752,2.547,.104,.086);
    k.box('oak',heart,s*1.206,1.18,0,.057,1.134,1.328);
    k.box('tin',0x948878,0,1.938,s*.483,2.887,.062,1.119,s*.451);
    for(let i=-3;i<=3;i++) {
      const z=i*.163,h=.398-Math.abs(z)*.47;
      k.box('oak',pine,s*1.211,1.759+h/2,z,.045,h,.148);
    }
    // Half-height hatch doors with diagonal braces and old strap hinges.
    k.box('trim',0x743e32,s*.77,1.17,.755,.787,.909,.048);
    k.box('trim',pine,s*.77,1.17,.789,.071,1.066,.041,0,0,-s*.687);
    for(const y of [.863,1.473]) {
      k.box('iron',rust,s*1.128,y,.824,.281,.064,.025);
      nail(k,s*1.047,y,.843);
    }
  }
  k.box('oak',heart,0,2.193,0,2.96,.077,.091);
  k.box('oak',wet,0,1.171,.754,.61,.869,.05);
  for(let i=-8;i<=8;i++)for(const s of sides) {
    const a=Math.max(-.314,i*.087-.439),b=Math.min(.314,i*.087+.439);
    k.beam('iron',0xc3b29a,a,1.171+s*(a-i*.087),.799,b,1.171+s*(b-i*.087),.799,.004);
  }
  for(const s of sides)k.box('oak',pine,s*.327,1.17,.789,.065,.962,.057);
  plank(k,wet,0,.23,-.688,1.357,.68,.081);
  k.box('oak',heart,0,.506,.223,2.367,.061,1.012);
  k.box('iron',rust,0,.476,.743,1.574,.058,.019);
  k.box('iron',rust,-.221,.432,.731,.047,.15,.029,0,0,-.212);
  nail(k,-.231,.47,.757);
  // A broken sloping ramp and a half-board at the mouth of the crawlspace.
  plank(k,heart,-.433,.281,.652,.446,.491,.052);
  k.box('oak',pine,.956,.241,1.219,.535,.063,1.257,.566);
  k.block(.956,.215,1.219,.535,.596,1.094);
  for(let i=0;i<6;i++)k.box('oak',heart,.956,.529-i*.102,.839+i*.16,.507,.039,.048,.566);
  for(let j=0;j<36;j++) {
    const x=.364+.269*k.rand(),z=.196+.445*k.rand();
    k.beam('oak',pine,x,.117,z,x-.215*k.rand(),.134+.108*k.rand(),z-.151*k.rand(),.006);
  }
  k.box('oak',heart,0,.041,0,1.331,.127,1.45);
  for(let j=0;j<3;j++)k.ball('oak',0xf0dcbb,.39+j*.077,.153,.333+.087*(j%2),.071,.092,.073);
  // Old packing slats below the tray; only the centre of one is missing.
  for(const s of sides) {
    k.box('oak',s<0?heart:pine,s*.404,.307,.59,.525,.154,.055,0,0,s*.02);
    nail(k,s*.17,.299,.56);
  }
  k.eased('oak',heart,0,.181,.603,1.337,.154,.071,.008,0,0,.009);
  k.eased('oak',wet,0,.438,.594,1.337,.137,.068,.006,0,0,-.018);
  for(let j=0;j<19;j++) {
    const x=.279*Math.sin(12*j),y=.179+.083*Math.cos(j*3.4);
    k.beam('oak',j%3?pine:heart,x-.063,y,.52,x+.046,.25+.041*Math.sin(7*j),.566,.0015);
  }
  return slot(k,opening(k,'crawl',.314,.203,1.369),0,.314,.594,.283,.112,-.667,.667,.097,.505,.049);
}

// A duck blind left in the brush beside the east trail. Curled canvas
// flaps are hitched to the frame, leaving a narrow irregular vertical seam.
function blind(k) {
  k.block(0,.922,0,2.217,1.954,1.641,false);
  for(const s of sides) {
    for(const t of sides) {
      k.cyl('oak',heart,s*1.045,.874,t*.749,.066,2.322,.74,8);
      for(let j=0;j<4;j++)k.cyl('oak',pine,s*1.045,1.746+j*.023,t*.749,.086,.021,1,8);
    }
    k.block(s*1.016,.852,0,.148,1.78,1.532);
    k.drape(0x77674f,21,5,(u,v)=>[s*(.976+.029*Math.sin(29*u+2*v)),1.831-1.806*v,1.489*u-.744],'linen',1.489,1.81);
    for(let i=0;i<10;i++)k.box('oak',i%2?0x827455:heart,s*1.029,.071+i*.168,0,.058,.157,1.474,0,0,.026);
    k.box('oak',pine,0,1.831,s*.772,2.39,.099,.121);
    k.box('tin',0x8a8063,s*.604,1.939,0,1.242,.052,2.079,0,0,-s*.189);
    for(const t of sides) {
      k.drape(0x756340,22,7,(u,v)=>[t*(1.041*(1-u)+u*(s>0?.086+.009*Math.sin(v*15):-.042)),
        1.848-v*1.9,s*(.576+.024*Math.sin(31*u+1.2*v)-.026*u*v)],'linen',1,1.9);
      k.drape(t>0?0x65614b:0x998660,24,8,(u,v)=>{
        const gap=.059+.126*v+.049*Math.sin(v*5.2+t*.92);
        return [t*(1.092*(1-u)+u*gap),1.837-v*(1.764+.116*Math.sin(3*u+t)+.039*Math.cos(26*u)),
          s*(.749+.064*Math.sin(31*u+1.2*v)+.043*Math.sin(13*u-2.7*v)-.152*u*v)];
      });
      for(let j=0;j<6;j++) {
        const x=t*(.157+.169*j);
        k.line('oak',pine,[[x,1.746,s*.653],[x,1.912,s*.687],[x,1.909,s*.847],[x,1.761,s*.794]],.009);
      }
    }
    k.box('oak',pine,0,.716,s*.746,2.09,.1,.066);
    k.block(0,.716,s*.746,2.09,.1,.066);
  }
  // Cane bundled with baling wire, sticking out past the broken roof edge.
  for(let j=0;j<24;j++) {
    const x=(j%2?1:-1)*(.6+k.rand()*.522),h=1.34+k.rand()*.902;
    k.line('oak',j%2?0xaca16a:pine,[[x,-.115,.788],[x*.954,.853,.829],[x+(k.rand()-.5)*.43,h,.904]],.012);
  }
  for(const s of sides)k.beam('iron',rust,s*.474,.873,.879,s*1.112,.873,.84,.008);
  stop(k,0,.899,-.569,2.078,1.851,.034);
  hem(k,0x6a6b4b,.765,.713,(u,v)=>[(u-.5)*.765,1.854-v*(.714+.009*Math.cos(15*u)),.594+.025*Math.cos(23*u+v)]);
  k.drape(0x796846,17,8,(u,v)=>[(u-.5)*.765,1.017+.01*Math.sin(7*u)-1.06*v,
    .581+.03*Math.cos(27*u+v)],'linen',.765,1.06);
  for(const s of sides) {
    const x=s*.105;
    k.line('oak',pine,[[x,.852,.537],[x,1.074,.532],[x*1.37,1.318,.552]],.004);
    k.ball('oak',heart,x,1.072,.533,.026,.048,.023);
  }
  return slot(k,opening(k,'screen',1.079,.351,1.426,-1.44),0,1.079,.579,.161,.119,-1.04,1.04,0,1.848);
}

export function makeRefuges(scene,space,mats) {
  const k=new Workshop(scene,space,mats);
  function site(id,name,build,x,z,yaw,y=space.ground(x,z)) {
    k.base=y;
    k.at(x,y,z,yaw,()=>k.cluster(id,0,()=>{
      space.hides.push({id,name,...build(k)});
    }));
  }
  site('oak.lookout','Shutter fort',lookout,144.446,137.55,-half,6);
  site('oak.logs','Under the woodpile',woodpile,141.6,135,0);
  site('orchard.bin','Picking crates',orchard,92,119.2,-half);
  site('backwater.skiff','Overturned skiff',skiff,62,75,half);
  site('woods.hollow','Hollow log',hollow,224.75,111.75,-half);
  site('pen.coop','Under the henhouse',coop,131,35,0);
  site('woods.blind','Hunting blind',blind,217.5,81.6,half);
  fieldCover(k);
  landing(k);
  trough(k);
}
