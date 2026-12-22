import {padlock} from './lock.js';
import {hurricane} from '../interior/lanterns.js';
import {pinned} from './print.js';

const walnut=0x985d3b,dark=0x623825,honey=0xc28755,brass=0xd8a25c,iron=0x45392c;

// Bath sheets, pillow slips and one odd tea towel, never two the same. Each
// row: cloth, colour, layers, middle, width, height, depth, angle.
const laundry=[
  [['linen',0xcdbd9c,3,.612,.392,.083,.243,-.021],['ticking',0xb3b2a2,2,.634,.341,.049,.226,.064]],
  [['linen',0xd8ccb0,4,.768,.401,.094,.246,.012],['linen',0xa9b1a4,2,.781,.374,.052,.231,-.038],
    ['ticking',0xbdb297,3,.762,.388,.071,.24,.041],['linen',0xb99b88,2,.79,.305,.038,.198,-.107]],
  [['ticking',0xa7afae,2,.655,.364,.058,.235,.03],['linen',0xdccfae,3,.641,.327,.067,.219,-.052],
    ['linen',0xc2ab8c,1,.676,.246,.024,.184,.151]],
];
function folded(k,y,cloth,color,layers,x,w,h,d,turn){
  for(let i=0;i<layers;i++){
    // The open edges step back. The lowest fold is flattened by the rest.
    const step=i/layers,skew=.011*Math.sin(i*2.3+w*40);
    k.soft(cloth,color,x+skew,y+h*(i+.5)/layers,.179-.006*step,w*(1-.024*step),h/layers*1.09,d*(1-.03*step),0,turn+skew*.8);
  }
  return y+h;
}

function carcass(k){
  k.shade(.35,.18,2.1,.95);
  for(const x of [-.312,1.012])for(const z of [.051,.299]){
    k.cyl('varnish',dark,x,.077,z,.042,.146,1.3);
    k.ball('varnish',walnut,x,.065,z,.113,.089,.113);
  }
  k.box('varnish',dark,.35,1.14,.018,1.419,2.05,.036);
  k.box('linen',0x93a68e,0,1.228,.038,.656,1.45,.021);
  for(const x of [-.35,.35,1.05]){
    k.box('varnish',walnut,x,1.143,.171,.044,2.03,.32);
    k.box('varnish',honey,x,1.143,.324,.055,2.03,.019);
  }
  for(const y of [.159,.49,1.959,2.139]){
    k.box('varnish',dark,.35,y,.184,1.474,.065,.368);
    k.soft('varnish',walnut,.35,y,.365,1.476,.054,.045);
    k.box('metal',brass,.35,y+.016,.39,1.47,.004,.005);
  }
  k.box('varnish',dark,.35,2.195,.189,1.499,.052,.394);
  k.soft('varnish',honey,.35,2.228,.197,1.53,.029,.408);
  k.box('varnish',walnut,.35,2.048,.315,1.386,.126,.058);
  for(const x of [0,.7]){
    k.box('varnish',walnut,x,.323,.317,.658,.243,.04);
    k.soft('varnish',honey,x,.323,.344,.618,.207,.02);
    k.box('varnish',dark,x,.323,.354,.594,.18,.008);
    k.soft('varnish',walnut,x,.323,.364,.563,.152,.022);
    for(const s of [-1,1]){
      k.ball('metal',brass,x+.148*s,.323,.391,.048,.048,.035);
      k.ball('metal',iron,x+.148*s,.323,.375,.067,.067,.012);
    }
    k.at(x,2.049,.349,0,()=>{
      k.ball('varnish',dark,0,0,0,.226,.121,.024);
      k.panel('emblem',0xffd488,0,0,.014,.145,.123);
      for(const s of [-1,1]){
        k.box('metal',brass,s*.197,0,0,.151,.004,.005);
        k.box('metal',brass,s*.288,0,0,.02,.02,.005,0,0,.785);
      }
    });
  }
  // The glass runs across the shallow linen shelves, not into the room.
  for(let i=0;i<3;i++){
    const y=.863+i*.365;
    k.box('varnish',honey,.7,y,.17,.657,.031,.297);
    let top=y+.017;
    for(const fold of laundry[i])top=folded(k,top,...fold);
  }
  for(const x of [.521,.776]){
    k.cyl('enamel',0xbbceb9,x,.65,.17,.095,.252,.87,24);
    k.cyl('iron',iron,x,.789,.17,.088,.03);
    k.ball('iron',brass,x,.812,.17,.037);
  }
  for(const y of [.525,1.927])k.box('metal',iron,.35,y,.353,1.42,.024,.043);
  // Leather-lined toe rest and the little fork that keeps the barrel upright.
  k.soft('varnish',honey,-.189,.566,.168,.254,.057,.167);
  k.box('leather',iron,-.189,.597,.168,.212,.009,.118);
  k.box('varnish',walnut,-.04,1.582,.103,.149,.05,.121);
  for(const s of [-1,1]){
    k.beam('metal',brass,-.04+s*.032,1.581,.139,-.04+s*.032,1.581,.222,.012);
    k.ball('metal',brass,-.04+s*.032,1.581,.222,.026);
  }
}

function sconce(k){
  k.box('oak',dark,0,2.108,.018,.115,.469,.083);
  for(const y of [1.934,2.287])k.ball('metal',brass,0,y,.062,.019);
  k.beam('iron',iron,0,2.201,.047,0,2.201,.777,.025,true);
  k.beam('iron',iron,0,1.996,.053,0,2.197,.402,.021,true);
  k.line('metal',brass,[[0,2.2,.711],[0,1.945,.711],[0,1.919,.69],[0,1.919,.666],[0,1.945,.658]],.008);
  k.at(0,1.268,.687,-.29,()=>hurricane(k,0,0,0,4.7,4.9,true));
}

function shutter(k){
  const middle=1.226;
  k.panel('glass',0xc5d8cf,0,middle,.356,.645,1.36);
  k.panel('streaks',0xafac91,0,1.774,.358,.59,.247);
  for(const s of [-1,1]){
    k.panel('glass',0xe6fffb,s*.263,middle,.357,.007,1.22);
    k.panel('glass',0xd5f1ef,0,middle+s*.605,.357,.531,.009);
  }
  for(const s of [-1,1]){
    const x=s*.307;
    k.box('varnish',walnut,x,middle,.356,.069,1.382,.044);
    k.box('varnish',walnut,0,middle+s*.655,.356,.556,.074,.044);
    k.soft('varnish',honey,s*.273,middle,.377,.017,1.256,.017);
    k.soft('varnish',honey,0,middle+s*.619,.377,.549,.017,.017);
    k.box('metal',brass,s*.284,middle,.379,.003,1.274,.004);
    k.box('metal',brass,0,middle+s*.637,.379,.569,.003,.004);
    for(const y of [.57,1.881]){
      k.box('metal',iron,x,y,.384,.068,.068,.009);
      k.box('metal',brass,x,y,.393,.039,.039,.009,0,0,.785);
      k.ball('metal',iron,x,y,.399,.016);
    }
  }
  k.at(.128,1.408,.39,0,()=>{
    k.box('varnish',dark,.087,.079,-.012,.19,.028,.022);
    k.panel('shade',0,0,-.007,-.003,.437,.254);
    pinned(k,'washNote',.35,.17);
  },0,-.053);
}

export function cupboard(k,model,carton){
  k.block(.35,1.105,.202,1.49,2.21,.39,false);
  k.block(-.584,1.59,.687,.266,.622,.303,false);
  // Hang the lamp over the counter, facing into the display instead of
  // shining through the opaque stile from the far end of the shelves.
  k.cluster('white.0.sconce',22,()=>k.at(-.584,0,0,0,()=>sconce(k)));
  const frame=k.cluster('white.0.linen-press',22,()=>{
    carcass(k);
    k.at(.149,.523,.191,-.166,()=>carton(k,true));
  },true);
  // Show the broad cheek of the stock behind the glass. The lower end is
  // supported, leaving a narrow diagonal of daylight above the muzzle.
  model.position.set(-.068,1.187,.181);
  model.rotation.set(Math.PI/2,Math.PI/2,-.077,'ZYX');
  frame.add(model);
  const door=k.cluster('heron.front',20,()=>shutter(k),true);
  const lock=padlock(k,frame,door,-.322,1.218,.436);
  const closed=door.position.x;
  return (gun,time)=>{
    const slide=lock(gun.unlocked,gun.testedAt,time);
    door.position.x=closed-.695*slide;
    model.visible=!gun.heron;
  };
}
