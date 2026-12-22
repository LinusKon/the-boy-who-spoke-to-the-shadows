import * as T from 'three';
import {hurricane} from '../interior/lanterns.js';
import {pinned} from './print.js';
import {key} from './key.js';

const walnut=0x985d3b,dark=0x623825,honey=0xc28755,brass=0xd8a25c,iron=0x45392c;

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
    const n=i===1?4:2;
    for(let j=0;j<n;j++){
      const x=i===1?.775:.621;
      k.soft(j%2?'ticking':'linen',j%2?0xbab39a:0xd6c49d,x,y+.053+.066*j,.18,.386,.072,.241,0,.045*j);
    }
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
  k.panel('glass',0xb3ccbf,0,middle,.356,.645,1.36);
  k.panel('streaks',0x8e816d,0,1.774,.358,.59,.247);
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
  k.at(.112,1.397,.39,0,()=>{
    k.box('varnish',dark,.086,.068,-.012,.19,.028,.022);
    k.panel('shade',0,0,-.007,-.003,.437,.254);
    pinned(k,'washNote',.327,.155);
  },0,-.083);
  // Keeper on the left stile. The loose lock travels with the shutter.
  k.box('metal',iron,-.31,1.199,.39,.078,.186,.019);
  k.soft('metal',brass,-.31,1.204,.401,.054,.129,.008);
  for(const y of [1.12,1.279])k.ball('metal',brass,-.31,y,.399,.011);
  k.beam('metal',iron,-.31,1.225,.399,-.31,1.225,.448,.011);
  const arc=[];
  for(let i=0;i<11;i++)arc.push([-.31+.036*Math.cos(i*.314),1.199+.036*Math.sin(i*.314),.428]);
  k.line('metal',0xc6b6a0,arc,.009);
  for(const x of [-.346,-.274])k.cyl('metal',0xc6b6a0,x,1.178,.428,.009,.044);
  k.soft('metal',brass,-.31,1.119,.428,.119,.097,.051);
  for(const y of [1.084,1.154])k.box('metal',0x89602d,-.31,y,.454,.106,.005,.004);
  k.ball('metal',iron,-.31,1.119,.454,.034,.038,.005);
  k.box('metal',0x211810,-.31,1.112,.458,.008,.023,.005);
}

// A print on the *inside* of the glass. The first knock throws a hand
// against the pane; its reflection, the pinned slip and the brass keeper
// stay in front of it. When the shadow follows the boy the pane clears.
function silvering(door){
  const pane=document.createElement('canvas');pane.width=300;pane.height=640;
  const c=pane.getContext('2d');
  c.fillStyle='black';c.fillRect(0,0,300,640);
  const hand=new Path2D(`M134 646 C135 531 106 455 89 419 C71 403 60 397 55 356
    L31 275 Q27 251 37 259 L53 301 Q57 305 59 317 Q66 332 67 320
    L52 259 L50 218 Q50 196 60 205 L66 221 L72 257 L86 303 Q92 320 91 294
    L89 241 L94 186 Q99 163 106 178 L108 202 Q105 223 111 245 L110 300 Q113 312 119 301
    L129 263 Q132 257 137 251 L149 212 Q157 199 162 213 L156 248 L145 280
    Q130 341 141 343 Q147 345 158 335 L185 314 Q206 305 204 316 L183 338
    Q158 356 148 378 Q132 395 134 414 L216 646 Z`);
  c.fillStyle='white';c.shadowColor='white';c.shadowBlur=10;c.fill(hand);
  const mat=new T.MeshStandardMaterial({map:new T.CanvasTexture(pane),color:0x716d5e,roughness:.5});
  const press={value:0};
  mat.onBeforeCompile=sh=>{
    sh.uniforms.press=press;
    sh.fragmentShader='uniform float press;\n'+sh.fragmentShader.replace('#include <map_fragment>',`
      vec2 uv=vMapUv;
      vec2 d=(uv-vec2(.4,.49))*vec2(2.,3.);
      float grey=mix(.094,.73,press)*exp(-.64*dot(d,d));
      float hand=textureLod(map,uv+vec2(-.014,.106)*(1.-press),mix(4.9,1.18,press)).r;
      float trace=1.-.97*hand;
      diffuseColor.rgb*=grey*trace;
      totalEmissiveRadiance+=vec3(.042,.053,.057)*grey*trace;
    `);
  };
  const back=new T.Mesh(new T.PlaneGeometry(.635,1.329),mat);
  back.position.set(0,1.226,.349);door.add(back);
  return (gun,time)=>{
    back.visible=gun.clearAt<0;
    if(!back.visible||gun.touched<0){press.value=0;return;}
    const t=time-gun.touched;
    press.value=T.MathUtils.smoothstep(t,.106,.244)*(1.-.73*T.MathUtils.smoothstep(t,1.3,5.4));
  };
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
  const lockKey=k.cluster('heron.in-lock',0,()=>key(k),true);
  lockKey.position.set(-.31,1.119,.573);lockKey.rotation.set(Math.PI/2,0,0);
  door.add(lockKey);
  const closed=door.position.x,cast=silvering(door);
  return (gun,time)=>{
    const opened=gun.unlocked>=0;
    const slide=opened?T.MathUtils.smoothstep(time-gun.unlocked,.09,.74):0;
    door.position.x=closed-.695*slide;
    lockKey.visible=opened;
    cast(gun,time);
    model.visible=gun.clearAt>=0&&!gun.taken;
  };
}
