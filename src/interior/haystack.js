import {DoubleSide, Euler, MeshStandardMaterial, PlaneGeometry, Quaternion} from 'three';
import {random} from '../land/mesh.js';

const pi=Math.PI, spin=new Quaternion(), axes=new Euler();
const cutouts=[];

// The upper bands have a continuous root. The four islands below them are
// broken handfuls and loose bedding, with transparent edges all around.
export function chaff(k,tile,c,x,y,z,w,h,yaw=0,tilt=0,turn=0) {
  let card=cutouts[tile];
  if(!card) {
    card=cutouts[tile]=new PlaneGeometry(1,1);
    const uv=card.attributes.uv, half=tile>=2;
    const u=half?.5*(tile%2):0, v=tile===0?.75:tile===1?.5:tile<=3?.25:0;
    for(let i=0;i<4;i++) uv.setXY(i,u+uv.getX(i)*(half?.5:1),v+.003+.244*uv.getY(i));
  }
  k.stamp(card,'chaff',c,x,y,z,w,h,1,spin.setFromEuler(axes.set(tilt,yaw,turn,'YXZ')));
}

export function litter(k,x,z,r,n) {
  for(let i=0;i<n;i++) {
    const a=k.rand()*pi*2, d=Math.sqrt(k.rand())*r, w=.21+.55*k.rand();
    chaff(k,2+i%4,i%3?0xf9dfbd:0xb9a176,x+d*Math.cos(a),.011+.009*k.rand(),z+d*Math.sin(a),w,w*.49,k.rand()*pi,-pi/2);
  }
}

// Six patches share one deformation field; the cord follows the same surface.
// Geometry is scratch space only. Workshop copies it into the level's PBR batch.
const faces=[new PlaneGeometry(1,1,12,5),new PlaneGeometry(1,1,12,6),new PlaneGeometry(1,1,6,5)];
const tones=[0xffefd9,0xddcea9,0xf8e7b9,0xbcad8d,0xe4d7b7];

// Baler teeth shear the ends in uneven flakes. Each handful has a dark
// compressed root, several split stems and a torn tuft at the shoulder.
// Keep this independent of the room's bale-count / hide placement stream.
function brokenEnds(k,surface,rand) {
  for(const side of [-1,1]) {
    for(let i=0;i<5;i++) {
      const y=-1.83+i*.89+rand(-.16,.16),z=rand(-2,2),fall=rand(-.43,.43);
      const cut=rand(.043,.097);
      k.drape(i%2?0xd3b487:0xf4d995,4,1,(u,v)=>{
        const t=side*(u-.5);
        const [x,h,d]=surface(side*6,y+fall*t+.59*(v-.5),z*.39+3.99*t);
        return [x+side*(cut*v*(.59+.31*Math.sin(u*19+z))-.024),
          h+.024*Math.sin(u*13+i)*v,d];
      },'straw',.736,.145);
      const [x,h,d]=surface(side*6,y,z);
      chaff(k,2+i%4,0xf2d6a8,x+side*.029,h,d,.42,.194,side*(pi*.5+rand(-.23,.23)),rand(-.28,.36),fall);
      for(let j=0;j<2;j++) {
        const dy=rand(-.086,.079),dz=rand(-.225,.225),tip=rand(.046,.093);
        k.drape(j?0xa27a42:0xf2cf87,1,2,(u,v)=>[
          x+side*(v*tip-.015),h+dy*v+.009*(u-.5)*(1-.8*v)+.022*Math.sin(v*pi),d+v*dz+.007*u
        ],'linen',.008,.19);
      }
    }
    for(let j=0;j<5;j++) {
      const x=rand(-5.1,5.1),y=rand(-1.8,1.79);
      const [a,b,c]=surface(x,y,side*3);
      // A few creased lengths caught under the twine break the smooth
      // silhouette without filling the air with crossing alpha cards.
      const dx=rand(.111,.242)*Math.sign(x),dy=rand(-.061,.086);
      k.drape(j%2?0xc28b4a:0xeecd85,1,2,(u,v)=>[
        a+dx*v,b+dy*v+.007*u*side*Math.sign(x)*(1-v*.83),c+side*(.049*Math.sin(pi*v)+.038*v-.021+.005*u)
      ],'linen',.008,.22);
    }
  }
}

function bale(k,w,h,d,tied) {
  const seed=k.rand()*49, tint=tones[Math.floor(k.rand()*tones.length)];
  function surface(x,y,z) {
    const u=x/6,v=y/2.5,t=z/3;
    const end=u**8, top=v**8, front=t**8;
    const dent=tied?.039*Math.max(0,1-Math.abs(Math.abs(x)-3)):0;
    const fold=.019*Math.sin(x*2.13+v+t+seed)+.014*Math.sin(y*3.1-z*4.7+x+seed);
    const split=.025*Math.sin(y*3.16+z*.76+seed)*end;
    return [u*(w*.5-.04*(top+front)+fold*.75+split)+.017*v*Math.sin(seed),
      v*(h*.5-.039*(end+front)-dent+fold)+.017*Math.sin(seed+u*3)*t,
      t*(d*.5-.043*(end+top)-dent+fold)+.025*v*Math.cos(seed*4)];
  }
  for(let face=0;face<3;face++) for(const sign of [-1,1]) {
    const g=faces[face],{position,uv}=g.attributes;
    const nx=face===2?6:12, ny=face===1?6:5;
    const du=k.rand(),dv=k.rand();
    for(let j=0,i=0;j<=ny;j++) for(let l=0;l<=nx;l++,i++) {
      const a=l-nx/2,b=ny/2-j;
      const p=face===0?surface(a*sign,b,sign*3):face===1?surface(a,sign*2.5,-b*sign):surface(sign*6,b,-a*sign);
      position.setXYZ(i,...p);
      uv.setXY(i,du+(face===2?-p[2]:p[0])*.96+.021*Math.sin(seed+b*1.48),
        dv+(face===1?-p[2]:p[1])*1.53+.043*Math.sin(a*1.4+seed+b*.31));
    }
    g.computeVertexNormals();
    // Duplicate edge vertices keep independent UVs on the sheared end grain,
    // but share their shoulder normal to avoid a hard crease at every seam.
    for(let j=0,i=0;j<=ny;j++) for(let l=0;l<=nx;l++,i++) {
      if(l&&j&&l<nx&&j<ny) continue;
      const a=l===0?-1:l===nx?1:0, b=j===0?1:j===ny?-1:0;
      const normal=g.attributes.normal;
      if(face===0) normal.setXYZ(i,a*sign,b,sign);
      else if(face===1) normal.setXYZ(i,a,sign,-b*sign);
      else normal.setXYZ(i,sign,b,-a*sign);
    }
    k.stamp(g,'straw',face===1&&sign<0?0x85755f:tint,0,0,0,1,1,1,spin.identity());
  }
  if(tied) brokenEnds(k,surface,random(k.seed));
  for(const side of [-1,1]) {
    const n=tied?7:3;
    for(let i=0;i<n;i++) {
      const x=(i+k.rand())/n-.5, y=i%2?-.5:.5;
      // Tangles grow out from the turned shoulders, not a fringe of vertical spikes.
      const length=.3+.29*k.rand(), c=i%2?0xe0c89d:0xf7deba;
      const p=surface(x*10,y*5,side*3);
      chaff(k,2+i%4,c,...p,length,.156,.16*k.rand(),-side*y*1.47,.35*k.rand()-.16);
      chaff(k,2+i%2,c,...surface(x*11,(k.rand()-.5)*4,side*3),.44,.148,.39*k.rand()-.19,.12,.49*k.rand()-.18);
      chaff(k,2+i%2,c,...surface(side*6,(k.rand()-.5)*4,x*5),.37,.161,side*pi*.5,.15*k.rand(),k.rand()*.6-.27);
      if(tied) chaff(k,2+i%4,c,...surface(x*10,2.5,side*(.29+1.82*k.rand())),.485,.239,k.rand()*pi,-1.14-.31*k.rand());
    }
    if(!tied) continue;
    for(let j=0;j<3;j++) {
      const [x,y,z]=surface((j-1)*3.7,2.5,side*2.7);
      chaff(k,j%2,0xddbc8e,x,y-.029,z,.63,.133,.063*k.rand(),side*(.35+k.rand()*.55),.11*k.rand()-.05);
    }
    const cord=[];
    for(let j=0;j<=5;j++) cord.push(surface(side*3,j-2.5,3));
    for(let j=1;j<=6;j++) cord.push(surface(side*3,2.5,3-j));
    for(let j=1;j<=5;j++) cord.push(surface(side*3,2.5-j,-3));
    for(let j=1;j<=6;j++) cord.push(surface(side*3,-2.5,j-3));
    for(const p of cord) {p[1]*=1.018;p[2]*=1.016;}
    const twine=side<0?0x806344:0xa98654;
    k.line('linen',twine,cord,.0075);
    const [x,y,z]=cord[4];
    k.ball('linen',0xa07d4a,x,y,z+.006,.027,.041,.026);
    k.line('linen',0xd4a36c,[[x-.016,y+.007,z+.002],[x+.004,y-.003,z+.024],[x+.014,y-.005,z+.003]],.005);
    for(let j=0;j<2;j++) {
      const dx=.035*(j?1:-1);
      k.line('linen',twine,[[x,y,z+.007],[x+dx*.6,y-.019,z+.037],[x+dx,y-.065,z+.045],[x+dx*1.32,y-.092-k.rand()*.039,z+.052]],.0035);
    }
  }
}

// Split dry stalks transmit some lantern light. Broad ribs run lengthwise;
// The collar and shaded root stay registered to a stem as either eye moves.
function husk() {
  const m=new MeshStandardMaterial({side:DoubleSide,vertexColors:true,roughness:.62});
  m.defines.USE_UV='';
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float rib=1.-smoothstep(.01,.16,abs(vUv.x-.42));
      float node=1.-smoothstep(.008,.025,abs(vUv.y-.62));
      float fibre=.36+.61*rib+.32*node+.38*vUv.x;
      diffuseColor.rgb*=fibre*(.25+.75*smoothstep(.04,.72,vUv.y));
    `).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      float rim=smoothstep(.68,1.,vUv.x);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.153,.106,.056)*lanternPower*(.73+rib+rim);
    `);
  };
  return m;
}

// One folded, bowed strip with a swollen joint and a torn tip. The template
// is scratch space: all stalks in reach of one hide cost one indexed draw.
const blade=new PlaneGeometry(1,1,2,4), joints=[0,.32,.62,.79,1];
const ochres=[0xc88039,0xf4c26e,0x996238,0xd5a451,0x845537,0xefd99f,0x926528];
function sheaves(k,room) {
  const rand=random(k.seed);
  function stem(x,y,z,X,Y,Z,r,c,bend=rand(-.017,.017),tip=rand(.03,.65)) {
    const dx=X-x,dy=Y-y,len=Math.hypot(dx,dy),u=-dy/len,v=dx/len;
    const {position,uv}=blade.attributes;
    const roll=rand(-.8,.8), twist=rand(-1.4,1.4);
    for(let j=0,i=0;j<5;j++) {
      const t=joints[j], bow=bend*4*t*(1-t), angle=roll+t*twist;
      const width=r*(j===4?tip:j===2?1.18:1-.23*t);
      for(let s=-1;s<=1;s++,i++) {
        const d=bow+s*width*Math.cos(angle);
        const fray=j===4?s*width*1.78:0;
        position.setXYZ(i,x+dx*t+u*d+v*fray,y+dy*t+v*d-u*fray,z+(Z-z)*t+width*(s?s*Math.sin(angle):-.52));
        uv.setXY(i,.5+s*.5,t);
      }
    }
    blade.computeVertexNormals();
    k.stamp(blade,'husk',c,0,0,0,1,1,1,spin.identity());
  }
  // Half-threshed heads: overlapping husks, each with its own fine awn.
  function ear(x,y,z,X,Y,Z) {
    const dx=X-x,dy=Y-y,l=Math.hypot(dx,dy),u=dx/l,v=dy/l;
    stem(x,y,z,X,Y,Z,.0018,0xdcb566,0);
    for(let i=0;i<10;i++) {
      const side=i%2?1:-1,t=1-(10-i)*.0046/l;
      const a=x+dx*t,b=y+dy*t,h=z+(Z-z)*t;
      const m=rand(.003,.005)*side,n=rand(.009,.015);
      const ax=a+u*n-v*m,ay=b+v*n+u*m;
      stem(a,b,h,ax,ay,h-.002,.0031,i%3?0xffde8d:0xe4b454,side*.001,.04);
      stem(ax,ay,h-.002,ax+u*.019-v*m,ay+v*.019+u*m,h-.004,.00062,0xffdc84,0,.1);
    }
  }
  // In eye-relative metres, positive X is screen left. Keep a binocular
  // sightline to the muzzle; break the outer gaps with crossing handfuls.
  const denseSide=room==='loft'||room==='hay'?1:-1;
  for(const side of [-1,1]) {
    for(let j=0;j<9;j++) {
      const x=rand(-.209,.209),y=side*rand(.154,.184);
      const z=rand(.14,.201),run=rand(.065,.183)*(x<0?1:-1);
      const X=x+run,Y=side*(side<0?rand(.035,.091):rand(.085,.128));
      for(let n=0;n<4;n++) {
        stem(x+rand(-.025,.025),y,z+rand(-.02,.02),
          X+rand(-.049,.049),Y+rand(-.017,.017),rand(.193,.294),
          rand(.0009,.0031),ochres[Math.floor(rand()*ochres.length)]);
      }
    }
    for(let j=0;j<8;j++) {
      const y=rand(-.117,.117),Y=y+rand(.04,.132)*Math.sign(-y);
      const reach=side===denseSide?rand(.076,.137):rand(.114,.196);
      for(let n=0;n<4;n++) {
        stem(side*.313,y+rand(-.027,.027),rand(.118,.19),
          side*(reach+rand(-.026,.038)),Y+rand(-.033,.033),rand(.175,.302),
          rand(.001,.0034),ochres[Math.floor(rand()*ochres.length)]);
      }
    }
  }
  if(room==='loft') {
    ear(.166,-.167,.157,.071,.024,.193);
    stem(-.215,-.171,.19,.041,-.058,.255,.0036,0xe9be68);
    stem(.315,.007,.154,.063,.118,.261,.0028,0xe9cf90);
    stem(-.193,-.163,.164,-.085,.077,.214,.0039,0xe4ba62,.011,.09);
    stem(-.193,.164,.148,-.112,-.034,.211,.0022,0xb4793b,-.021,.26);
  } else if(room==='gallery') {
    ear(-.229,.17,.15,-.063,-.021,.206);
    stem(.231,-.166,.183,.077,.11,.239,.0027,0xe5bf6b);
    stem(-.211,-.167,.182,-.011,-.037,.273,.0036,0xba8b49);
    stem(.064,.172,.176,.101,-.16,.213,.0033,0xc49958,-.009,.51);
    stem(.098,.164,.192,.064,-.108,.268,.0017,0xf2c06c,.015,.08);
  } else if(room==='hay') {
    ear(-.199,-.171,.177,-.061,-.013,.208);
    stem(.202,.17,.182,.082,-.162,.19,.0031,0xd69442);
    stem(.231,-.168,.183,.069,.042,.241,.0021,0xf5d189);
    stem(-.134,.16,.154,-.091,-.107,.24,.004,0xe4b068,.029,.13);
    stem(-.316,-.1,.127,-.073,.096,.262,.0023,0xf9e2a3,.01,.28);
  } else {
    ear(.211,.171,.16,.072,.014,.223);
    stem(.211,-.173,.177,-.049,-.042,.215,.0024,0xf1da92);
    stem(-.252,-.171,.155,-.055,.095,.261,.0039,0xdca64c);
    stem(-.079,.161,.152,-.104,-.12,.232,.003,0xe7b266,.015,.22);
    stem(.054,-.163,.192,.094,.041,.283,.0037,0xe9ce88,-.024,.1);
  }
}

// Compressed flakes wedge into the opening from both sides. Keep the broken
// cross-sections behind the loose stalks; at eye distance their straw and
// the strands on the lip move against each other as the listener leans.
function flakes(k) {
  for(const s of [-1,1]) {
    const tint=s<0?0xb69a70:0xa2875f;
    k.drape(tint,21,6,(u,v)=>{
      const x=.86*(u-.5),fall=.042+.008*Math.sin(34*u)+.006*Math.sin(77*u);
      return [x,.851+s*(fall+v*.15),1.045+.021*Math.sin(25*u+2*v)+.018*v];
    },'straw',.86,.24);
    k.drape(0x9d8159,8,13,(u,v)=>[
      s*(.076+.31*u+.012*Math.sin(v*16+4*u)),.68+.34*v,
      1.027+.03*Math.cos(23*v+u)+.014*u
    ],'straw',.42,.51);
    // Stagger the broken front edge of each flake. The lowest point
    // of these outer lips is still beyond the clear 84 mm slot.
    for(let j=0;j<7;j++) {
      const a=(j-3)*.114;
      k.drape(j%3?0xe4c599:0xb89066,5,2,(u,v)=>{
        const x=a-s*.185*(u-.5)+s*.031*v;
        const tear=.073+.012*Math.cos(j*13+u*17)+.015*Math.sin(j*7+u*4);
        return [x,.851+s*(tear+.122*v),1.046+.041*Math.sin(v*3.43)+.022*Math.cos(x*36+v*2)+.006*j];
      },'straw',.261,.17);
    }
    for(let j=0;j<5;j++) {
      const y=.851+s*(.104+.004*j),x=.123*(j-2);
      chaff(k,j%2,j%2?0xa38c66:0xffd597,x,y,1.03+.014*j,.286,.11,.14*s,.17,s>0?pi:0);
    }
  }
}

// The cavity is 57 cm wide. The outer sheaves stay visible from the aisle;
// the individual stems resolve only within a few steps of this bale.
function blind(k) {
  for(const side of [-1,1]) {
    k.at(side*.538,.855,.722,side*.052,()=>bale(k,.526,.42,.637,false));
    k.drape(0xd6af72,5,7,(u,v)=>{
      if(side>0) u=1-u;
      const rag=.021*Math.sin(17*v+3*u)+.023*Math.sin(32*v+7*u);
      return [side*(.13+.295*u+rag),.675+.367*v,
        1.036+.044*Math.sin(u*3.08)+.025*Math.cos(v*14+u*6)];
    },'straw',.48,.47);
    for(let j=0;j<5;j++) {
      const z=.932+j*.036, x=side*(.254+.044*k.rand());
      chaff(k,4+j%2,j%2?0x7f6648:0xc1a67a,x,.84+.11*(k.rand()-.5),z,.39,.197,side*.54,.26*k.rand(),side*(1.29+.51*k.rand()));
    }
    for(let j=0;j<4;j++) {
      const z=.979+.037*j, turn=side<0?0:pi;
      const x=(k.rand()-.5)*.22, y=.851+side*(.123+k.rand()*.025);
      const c=[0x695338,0x907759,0xbfa27f,0xe2c29a][j];
      chaff(k,j%2,c,x,y,z,.698,.137,.16*k.rand()-.08,side*(.52*k.rand()-.26),turn+.17*k.rand()-.085);
      const end=j%2?1:-1;
      chaff(k,2+(j+1)%4,c,end*(.188+k.rand()*.06),y-side*.022,z+.007,.317,.147,.145*end,.14,-side*end*(.16+k.rand()*.46));
    }
  }
}

export function stack(k,count,room) {
  k.at(.775,0,0,0,()=>{
    if(room) {
      k.at(0,.355,.521,.016,()=>bale(k,1.572,.735,1.096,true));
      k.at(0,1.261,.532,-.019,()=>bale(k,1.57,.58,1.09,true),-.018,.015);
      k.at(0,.863,.207,0,()=>bale(k,1.534,.416,.441,false));
      blind(k);
      flakes(k);
      k.mats.husk??=husk();
      k.at(0,.851,.812,0,()=>k.cluster(`barn.${room}.stems`,3.6,()=>sheaves(k,room)));
    } else {
      for(let i=0;i<count;i++) k.at((k.rand()-.5)*.077,.36+i*.688,.524,.12*k.rand()-.06,()=>bale(k,1.568,.746,1.089,true),.027*k.rand()-.014,.038*k.rand()-.019);
    }
    for(const side of [-1,1]) {
      litter(k,side*.59,1.07,.376,6);
      for(let i=0;i<4;i++) chaff(k,4+i%2,i%2?0xc5a36e:0xfad8a7,side*.746,.061,.126+i*.275,.582,.248,side*pi/2,-1.181,.34*k.rand());
    }
    const rand=random(k.seed);
    for(let j=0;j<5;j++) {
      const x=(j-2)*.312+rand(-.07,.07),reach=rand(.092,.243);
      chaff(k,j%2,0xd3be97,x,.033,1.082,.465,reach,.017,rand(-1.26,-.93),rand(-.13,.13));
      chaff(k,2+j%4,j%2?0xc1a673:0xfedca6,x,.015,1.065+reach*.6,.57,.251,rand(-1,1),-pi/2);
    }
  });
}
