import {anchor,rattle} from './family.js';
import {hurricane} from './lanterns.js';
import {chaff,litter,thatch} from './haystack.js';
import {bridle} from './tack.js';
import {rope as line,settled,strap,wire} from './sweep.js';
import {block,coil,hook} from './implements.js';
const pi=Math.PI, leather=0x60351d, brass=0xbb8949, straw=0xc6a164, steel=0x969083, iron=0x473a2c;

function loop(k,m,c,x,y,z,w,h,r,n=16) {
  const pts=[];
  for(let i=0;i<=n;i++) pts.push([x+w*Math.cos(i*2*pi/n),y+h*Math.sin(i*2*pi/n),z]);
  k.line(m,c,pts,r);
}

const manila=[0xf6dfba,0xe2cba6,0xd3c3aa];
export function rope(k) {
  settled(k,7,()=>{
    const p=k.point(0,0,0),n=Math.abs(Math.round(p.x*7+p.z*13+p.y*29));
    k.shade(.379,.365,.86,.84);
    // At the foot of the loft stairs it is the drag chain instead.
    if(k.house==='barn'&&p.x>128&&p.y<1) return k.scan('chain',.379,0,.365,1.1,{scale:1.35});
    k.scan('coil',.379,0,.365,n*1.7,{scale:1.06+.06*(n%4),tint:manila[n%3]});
  });
}

// Local y runs up the handle, head uppermost.
const reach={pitchfork:1.36,shovel:1.42,broom:1.35};
function tool(k,name,turn,tint) {
  k.scan(name,0,reach[name],0,turn,{rx:pi,tint,scale:name==='pitchfork'?.88:1});
  // The stick of the broom was thinner than the camera could see.
  if(name==='broom') k.beam('oak',0x8a7257,0,0,.17,0,.94,.02,.0115);
}

// Whatever was carried back last stands in the keg, heads up: where the keg
// stands, which way the handles fall and how far they can go to the wall.
const kegs={
  63:[.52,.42,pi/2,.75,['shovel','broom']],65:[.335,.345,pi,.36,['pitchfork','shovel']],56:[.335,.345,-.25,1,['pitchfork']],
  54.5:[.335,.345,-pi/2,.66,['broom','pitchfork']],59.5:[.335,.345,-pi/2,.7,['pitchfork','broom','shovel']]
};
export function fork(k) {
  settled(k,29,()=>{
    const p=k.point(0,0,0),[x,z,turn,wall,tools]=kegs[Math.round(p.z*2)/2];
    k.shade(x,z,.71,.69);
    k.scan('barrel',x,0,z,p.x+p.z,{scale:.5});
    k.cyl('linen',0x2e241a,x,.29,z,.17,.01,1,20);
    tools.forEach((name,i)=>{
      const a=turn+(i-(tools.length-1)/2)*.8+.2*Math.sin(p.x+3*i),lean=Math.asin(Math.min(.35,(wall-.06)/reach[name]));
      k.at(x-.03*Math.sin(a),.09,z-.03*Math.cos(a),a,()=>tool(k,name,p.z+2.3*i,[0xffffff,0xd9cbbb,0xe8dcd0][(i+Math.round(p.z))%3]),lean);
    });
    litter(k,.335,.36,.4,7);
  });
  rattle(k,'chain',.223,.286,.51,.472);
}
// The one that was kicked over still rings.
export function bucket(k,tilted=false) {settled(k,2,()=>pail(k,tilted));}
function pail(k,tilted) {
  let time=0;
  k.shade(.277,.31,.941,.79);
  rattle(k,'pail',tilted?.456:.291,tilted?.266:.184,.319,.765,()=>{time=.87;});
  k.at(.291,tilted?.2:0,.319,0,()=>{
    const g=k.cluster('Pail',23,()=>k.scan('pail',0,0,0,k.point(0,0,0).x*3,{scale:1.2}),true);
    const initial=g.quaternion.clone();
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
export function trough(k) {settled(k,117,()=>feedBox(k));}
function feedBox(k) {
  k.shade(1.15,.36,3.256,1.36);
  k.block(1.15,.395,.36,2.296,.791,.718);
  // Raised on two bearers to the height of a mule's nose.
  for(const x of [.42,1.88]) k.eased('oak',0x6d5540,x,.095,.36,.16,.19,.7,.01,0,.03);
  k.scan('water-trough',1.15,.187,.36,pi/2,{scale:1.04});
  thatch(k,0xd8c594,22,6,(u,v)=>[.2+1.9*u,.53+.09*Math.sin(3*u+1)+.02*Math.sin(23*u+7*v)-.05*(2*v-1)**2,.1+.5*v],'end',1.9,.5);
  for(let i=0;i<6;i++) chaff(k,2+i%3,0xbe9b61,.35+i*.24,.63+.02*(i%2),.36,.34,.16,k.rand()*pi,-1.35);
  k.panel('residue',0x45362a,1.126,.012,.857,2.539,1.121,0,-pi/2);
  litter(k,.819,.747,.72,11);
  k.shade(2.55,.1,.8,.72);k.scan('opensack',2.55,0,.1,-.25);
  k.scan('scoop',2.56,.505,.12,.9,{rx:.1,rz:-.16});
  k.shade(3.05,.03,.78,.68);k.scan('feedsack',3.05,0,.03,.3,{scale:1.05});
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
// On its nail, open end down unless luck has run out.
function shoe(k,x,y,z,turn) {
  k.at(x,y,z,0,()=>k.scan('horseshoe',0,0,0,turn-pi/2,{scale:1.06,tint:0xe9dfd2}),pi/2);
}

function tackRail(k,length) {
  k.eased('oak',0x93603e,0,0,0,length,.163,.065,.006);
  k.panel('streaks',0xb79b78,0,-.277,-.025,length,.733);
  for(const s of [-1,1]) {
    k.box('iron',0x664531,s*(length*.5-.041),0,.034,.047,.165,.015);
    for(const y of [-.053,.053]) k.ball('iron',steel,s*(length*.5-.041),y,.044,.019);
  }
}

function farrier(k) {
  // Cold shoeing station; the anvil stands next to the saddle.
  k.shade(1.2,.44,.92,.9);
  k.scan('anvil',1.22,0,.43,.62,{scale:.77});
  k.shade(2.02,-.12,.9,.6);
  k.block(2.02,.24,-.12,.6,.48,.3,false);
  // The smaller, retired swing board leans behind the anvil, ropes cut short.
  k.at(1.55,.283,-.237,0,()=>k.scan('swing',0,0,0,pi/2,{rz:pi/2}),-.29);
  k.scan('toolbox',2.02,0,-.12,.08);
  k.scan('horseshoe',1.93,.04,-.14,.6,{rz:.5,tint:0xcfc4b6});
  k.scan('hayhook',2.12,.1,-.11,1.3,{rx:.35});
  k.at(1.69,1.935,-.324,0,()=>{
    tackRail(k,1.405);
    for(let i=0;i<4;i++) {
      const x=-.495+.253*i;
      wire(k,'iron',steel,[[x,.004,.024],[x+.001,.007,.08],[x,.03,.118]],t=>.0042-.0012*t,{sides:5});
      if(i!==2) shoe(k,x,-.056,.045,i===3?pi+.2:.14*i-.17);
    }
    bridle(k,.476,0,{turn:.35});
    // The nail tin, rasp and tongs live under a narrow shelf, clear of the aisle.
    k.eased('oak',0x8a6a4a,-.107,-.465,.13,1.053,.041,.283,.006,0,0,.006);
    for(const x of [-.56,.267]) wire(k,'iron',iron,[[x,-.69,.006],[x,-.655,.02],[x,-.53,.2],[x,-.492,.252],[x,-.489,.262]],.0075,{sides:6,step:.04,flat:.5,face:[1,0,0]});
    for(let j=0;j<2;j++) {
      const x=-.461+.216*j;
      k.cyl('iron',j?steel:0x745b41,x,-.376,.109,.082,.132,1,16,true);
      for(const h of [-.432,-.31]) k.cyl('iron',0xa88c64,x,h,.109,.0835,.007,1,16,true);
      k.cyl('iron',iron,x,-.344,.109,.081,.009,1,16);
      for(let i=0;i<14;i++) {
        const a=k.rand()*2*pi,r=.064*Math.sqrt(k.rand()),u=.05*(k.rand()-.5),v=.05*(k.rand()-.5),X=x+r*Math.cos(a),Z=.109+r*Math.sin(a);
        wire(k,'iron',i%3?steel:0x7a6a59,[[X,-.352,Z],[X+u*.5,-.318,Z+v*.5],[X+u,-.292+.02*k.rand(),Z+v]],t=>.0014+.0022*t*t,{sides:4});
      }
    }
    for(const s of [-1,1]) wire(k,'iron',s<0?0x8b8174:0x7b7266,[[s*.008,-.372,.292],[s*.036,-.4,.29],[s*.03,-.46,.292],[0,-.515,.294+s*.006],[-s*.022,-.6,.293],[-s*.034,-.76,.288],[-s*.04,-.93,.284]],
      t=>.0084-.0028*t,{sides:7,step:.04});
    k.ball('iron',brass,0,-.515,.306,.019,.019,.011);
    // Rasp on its thong, tang bound in a scrap of harness leather.
    k.eased('iron',0x857b6e,.21,-.56,.291,.041,.262,.007,.0015,0,0,.05);
    for(let i=0;i<17;i++) k.box('iron',0x5b5147,.21-.05*(-.56+.015*i-.67+.24)*.2,-.68+.0146*i,.295,.037,.0016,.0012,0,0,i%2?.5:-.42);
    wire(k,'iron',iron,[[.2035,-.43,.291],[.202,-.41,.291],[.2,-.383,.291]],t=>.012*(1-.5*t),{sides:4,flat:.4});
    strap(k,0x7d6250,[[.196,-.41,.288],[.19,-.36,.29],[.203,-.335,.283],[.212,-.37,.296],[.206,-.41,.297]],.012,[0,0,1],{step:.016});
  });
  litter(k,1.23,.64,.381,7);
}

export function tack(k,second) {settled(k,second?50:220,()=>saddlery(k,second));}
function saddlery(k,second) {
  k.shade(.657,.36,1.991,1.244);
  k.block(.65,.722,.401,1.315,1.456,.745,false);
  if(!second) k.scan('saddle',.45,0,.37,pi+.07,{scale:1.2});
  else {
    // Too good for the barn once: the old sideboard, now it carries the trunk.
    k.scan('sideboard',.65,0,.27,0,{tint:0x9f9488});
    k.scan('trunk',.6,.95,.31,.06,{fit:[.88,.535,.79],tint:0xcfc3b4});
  }
  if(second) {
    anchor(k,'flash',.686,1.485,.377);
    k.at(1.431,1.954,-.324,0,()=>{
      tackRail(k,1.471);
      bridle(k,-.3,0,{turn:.3});bridle(k,.24,0,{turn:-.6,size:1.27,tint:0xd3c3b5});
    });
  } else farrier(k);
  rattle(k,'chain',.582,.627,.766);
}
function manger(k) {
  // What falls through the rack is caught below.
  k.shade(2.43,5.12,1.7,1.1);
  k.block(2.43,.3,5.12,1.2,.6,.6,false);
  k.scan('manger',2.43,0,5.12,pi/2+.03,{scale:.92});
  k.at(2.452,0,5.494,pi,()=>{
    k.at(0,1.514,0,0,()=>tackRail(k,1.456));
    for(const y of [.634,1.32]) k.box('oak',0x845432,0,y,y*.383-.131,1.293,.08,.073);
    for(const s of [-1,1]) {
      k.beam('oak',0xab7c48,s*.616,.638,.119,s*.616,1.496,.018,.069,true);
      k.beam('iron',steel,s*.616,1.305,.375,s*.616,1.478,.021,.03,true);
      k.beam('iron',steel,s*.616,.641,.11,s*.616,1.315,.376,.029,true);
    }
    // Wall-mounted slatted rack, with clumps escaping through the bars.
    thatch(k,0xf6ecce,28,16,(u,v)=>{
      const t=Math.min(1,(1-v)*4/3),back=Math.max(0,1-4*v);
      const rise=.014*Math.sin(37*u+5*v)+.016*Math.sin(20*u)+.021*Math.cos(9*u);
      return [(u-.5)*1.151,.683+(.702+rise)*t+.024*Math.sin(pi*back),
        .076+.245*t-.027*t**7-.277*back+.009*Math.sin(36*u+v*4)];
    },'fold',1.15,.6,.2);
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
      bridle(k,-.1,0,{turn:.25,size:1.24});
    });
  });
  k.at(.213,1.929,5.494,pi,()=>{
    tackRail(k,.827);bridle(k,.089,0,{turn:-.4,tint:0xd8cabd});
    shoe(k,-.21,-.064,.045,-.18);
  });
  k.panel('residue',0x553019,.861,.009,4.443,2.134,1.408,0,-pi/2);
  litter(k,.831,4.264,.661,13);
  litter(k,1.466,2.393,.96,9);
  // Pulled up to the pail, and left when somebody came in.
  k.shade(1.66,4.86,.6,.6);
  k.block(1.66,.15,4.86,.28,.3,.28,false);
  k.scan('milking-stool',1.66,0,4.86,.7);
}

// Hay gin: a bracket off the lamp post, one double block, a fall of manila
// with its hook, and the bitter end coiled on the floor under it.
function hoist(k) {
  k.eased('oak',0x9d7a55,-.299,2.299,0,.833,.097,.116,.008,0,0,.008);
  wire(k,'oak',0x7f5f42,[[-.01,1.92,0],[-.28,2.085,0],[-.57,2.262,0]],.045,{sides:4});
  for(const s of [-1,1]) {
    k.eased('iron',0x785a42,-.073,2.299,s*.062,.23,.086,.012,.003);
    k.eased('iron',0x6c503b,-.61,2.3,s*.062,.086,.118,.01,.003);
    for(const x of [-.641,-.579,-.152,-.008]) k.at(x,2.3,s*.069,0,()=>{
      k.cyl('iron',steel,0,0,0,.0165,.007,1,6);k.cyl('iron',iron,0,s*.006,0,.008,.008,1,8);
    },pi/2);
  }
  wire(k,'iron',iron,[[-.61,2.26,-.03],[-.61,2.222,-.026],[-.61,2.204,0],[-.61,2.222,.026],[-.61,2.26,.03]],.0085,{sides:7,step:.018});
  block(k,-.61,2.222,0,.115);
  const manila=0xc4a573,y=2.222-1.24*.115,wrap=[];
  // Bearing on the sheave, not strung past it.
  for(let i=0;i<=9;i++) {const a=pi*(1.04-1.02*i/9);wrap.push([-.61+.083*Math.cos(a),y+.083*Math.sin(a),0]);}
  line(k,manila,[[-.694,.93,.004],[-.695,1.5,.001],...wrap,[-.5,1.9,.004],[-.29,1.24,.012],[-.1,.62,.018],[-.032,.43,.024]],.0115,{sides:7,step:.05});
  // Eye-splice round a galvanised thimble.
  line(k,manila,[[-.694,.99,.013],[-.677,.95,.012],[-.673,.915,.008],[-.694,.893,0],[-.715,.915,-.006],[-.711,.95,-.01],[-.696,.99,-.012]],.0105,{step:.018});
  for(let j=0;j<7;j++) k.cyl('linen',j%2?0x5d3f27:0x6d4b2f,-.694,.995+j*.0078,0,.0215-.0009*j,.0074,1,10,true);
  k.at(-.694,.912,0,0,()=>wire(k,'iron',0xa6a095,Array.from({length:13},(_,i)=>[.013*Math.cos(2*pi*i/12),.017*Math.sin(2*pi*i/12),0]),.0045,{sides:6,closed:true}));
  hook(k,-.694,.905,0,.115,.5);
  // Belayed on a cleat bolted to the post, then dropped in a heap.
  wire(k,'iron',0x5f5146,[[-.02,.56,.085],[-.018,.5,.082],[-.018,.42,.082],[-.018,.36,.082],[-.02,.3,.085]],t=>.006+.009*Math.sin(pi*t),{sides:8,step:.03});
  for(const h of [.4,.46]) wire(k,'iron',0x5f5146,[[-.018,h,.04],[-.018,h,.062],[-.018,h,.084]],.0095,{sides:7});
  line(k,manila,[[-.032,.43,.03],[-.05,.35,.075],[-.018,.318,.1],[.015,.36,.075],[-.052,.5,.079],[-.018,.538,.103],[.016,.5,.077],[-.05,.36,.088],[-.016,.325,.112],[.022,.38,.09],[.04,.22,.1],[.05,.075,.12],[.1,.016,.17]],.0115,{sides:7,step:.024});
  coil(k,.24,.28,37,manila);
  litter(k,.219,.223,.482,8);
}

// The middle is swept clear for the cart. Matted bedding gathers under
// the kickboards, with loose straw kicked into the lane at the gates.
function aisle(k) {
  for(const [x,z,width,depth] of [[.12,2.03,.28,1.76],[.12,6.81,.47,3.61],[.12,12.43,.48,3.39],
    [.12,16.83,.36,1.93],[3.88,2.16,.37,3.76],[3.88,8.29,.6,4.27],[3.88,12.38,.42,3.49],[3.88,16.87,.57,2.18]]) {
    k.at(x,0,z,x<2?pi/2:-pi/2,()=>{
      k.shade(0,.095,depth*1.39,width*2.48);
      thatch(k,0xe2d3a9,26,4,(u,v)=>{
        const ridge=.69+.17*Math.sin(19*u+z)+.115*Math.cos(41*u);
        return [(u-.5)*depth,-.014+(.07+.095*ridge)*(1-v)**2*Math.sin(pi*u)+.018*Math.sin(17*u+9*v),
          -.045+v*width*ridge];
      },'fold',depth,width,z);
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
  // It looks down on everyone who takes the stairs.
  k.scan('cow-skull',3.66,2.36,14.87,-pi/2-.85,{rx:.1});
  // Over the bench at the foot of the stairs, in the next room.
  k.at(4,0,10,0,()=>{
    k.at(1.62,1.34,.1,.1,()=>k.scan('animal-trap',0,0,0,.4,{tint:0x8d7f72}),pi/2);
    k.at(.93,1.52,.1,0,()=>k.scan('animal-trap',0,0,0,-1.2,{scale:.86,tint:0x7d6c5e}),pi/2);
  });
  const z=.813+7*1.808;
  k.at(2.96,2.81,z,0,()=>{
    k.eased('iron',iron,0,.372,0,.09,.014,.21,.003);
    for(const s of [-1,1]) k.cyl('iron',steel,.021*s,.364,.071*s,.014,.012,1,6);
    wire(k,'iron',iron,[[0,.37,-.03],[0,.27,-.029],[0,.242,0],[0,.27,.029],[0,.37,.03]],.009,{sides:7,step:.02});
    block(k,0,.262,0,.128);
    wire(k,'iron',iron,[[-1.77,.31,-.02],[-1.77,.2,-.018],[-1.77,.178,0],[-1.77,.2,.018],[-1.77,.31,.02]],.0085,{sides:6,step:.02});
    k.eased('iron',0x6c503b,-1.77,.236,0,.075,.012,.09,.003);
    const y=.262-1.24*.128,over=[];
    for(let i=0;i<=8;i++) {const a=pi*(.86-.8*i/8);over.push([.094*Math.cos(a),y+.094*Math.sin(a),0]);}
    line(k,0xc4a573,[[-1.763,.196,.006],[-1.74,.13,.004],[-1.5,.02,0],[-1.192,-.055,0],[-.76,-.115,0],[-.4,-.062,0],...over,[.24,-.24,.045],[.5,-.77,.17],[.77,-1.33,.31]],.0125,{sides:7,step:.055});
    line(k,0xc4a573,[[-1.763,.13,.012],[-1.79,.185,.016],[-1.782,.215,0],[-1.755,.185,-.012],[-1.755,.12,-.008]],.0115,{step:.02});
    // Two round turns and a hitch on the wall cleat; the tail nearly reaches the floor.
    wire(k,'iron',0x5f5146,[[.86,-1.29,.32],[.848,-1.36,.318],[.846,-1.43,.318],[.848,-1.5,.318],[.86,-1.57,.32]],t=>.0065+.0095*Math.sin(pi*t),{sides:8,step:.03});
    for(const h of [-1.4,-1.46]) wire(k,'iron',0x5f5146,[[.95,h,.318],[.9,h,.318],[.846,h,.318]],.0095,{sides:7});
    line(k,0xc4a573,[[.77,-1.33,.31],[.835,-1.52,.291],[.822,-1.545,.335],[.832,-1.35,.352],[.822,-1.315,.312],[.83,-1.5,.283],[.815,-1.54,.32],[.838,-1.38,.352],[.822,-1.32,.327],[.816,-1.49,.3],[.79,-1.75,.33],[.802,-2.05,.37],[.786,-2.32,.352]],.0125,{sides:7,step:.03,frayed:.07,seed:2});
  });
}

// Furnish the far side as seen *from* the hide. Wall mounts sit on the existing
// studs, and the tackle is secured to the loft's standing lamp posts.
// The old fittings' share of the layout stream. The hay is stacked after them.
const planned={aisle:1127,box2:351,hay:87,loft:42,gallery:42};
export function barnDetails(k,room) {if(planned[room]) settled(k,planned[room],()=>fitOut(k,room));}
function fitOut(k,room) {
  switch(room) {
    case 'aisle': aisle(k);break;
    case 'box2': manger(k);break;
    case 'hay':
      k.at(2.194,1.914,3.86,-pi/2,()=>{
        tackRail(k,1.253);bridle(k,-.489,0,{turn:.4,tint:0xdccbbb});bridle(k,.421,0,{turn:-.2,size:1.25});
        for(const [x,turn] of [[-.09,.12],[.06,-.2]]) k.at(x,-.1,.05,0,()=>k.scan('hayhook',0,0,0,turn),pi/2);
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
  const p=k.point(0,0,0);
  k.shade(.36,.36,1.147,1.131);k.shade(.366,.366,.8,.94,.006);
  k.block(.366,.297,.366,.693,.594,.694,false);
  k.scan('wicker-basket',.366,0,.366,Math.abs(p.x*2.3+p.z*3.9)%6.28,{scale:1.18,tint:linen?0xffffff:0xe6c3ae});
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
