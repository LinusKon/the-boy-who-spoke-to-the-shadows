import {mould, drip, handrail} from './joinery.js';

const pi=Math.PI, ivory=0xf9efce, beam=0x957457;
const pillar=[[.084,0],[.085,.031],[.066,.06],[.058,.106],[.072,.126],[.078,.166],[.074,.19],
  [.057,.215],[.05,.363],[.048,.638],[.058,.765],[.074,.786],[.075,.815],[.057,.854],[.059,.89],[.079,.945],[.079,1]];
const gutter=[[.066,-.074],[-.052,-.074],[-.072,-.04],[-.072,.026],[-.045,.057],
  [.028,.07],[.045,.084],[.063,.082],[.066,.061],[-.047,.039],[-.064,-.055],[.066,-.066]];
const strap=[[-.08,-.087],[-.08,.033],[-.052,.066],[.069,.09],[.069,.057]];
const bead=[[-.032,-.079],[-.027,.047],[-.016,.063],[.006,.064],[.018,.055],[.028,.037],[.028,-.079]];
const acorn=[[.048,0],[.051,.015],[.033,.031],[.046,.057],[.047,.093],[.024,.125],[0,.136]];

function canopyTrim(k,w,run,eave,angle) {
  const mill=k.house==='mill',farm=k.house==='farm', metal=mill?0x836653:0x938876;
  const y=eave+run*.09,length=run/Math.cos(angle);
  // Decking behind the rafter tails, flashings at the wall and folded seams
  // on top. A few rusting replacement sheets on the cabin's lean-to.
  k.box('oak',farm?0xb99876:beam,w/2,y-.061,run/2,w+.299,.033,length-.015,angle);
  k.box('iron',metal,w/2,y*2-eave+.089,.033,w+.285,.145,.041);
  for(let i=.1;i<w;i+=.81) {
    k.box('iron',metal,i,y+.063,run/2,.024,.041,length+.017,angle);
    if(mill&&i>2.2&&i<3.5) k.box('tin',0xab8468,i+.404,y+.055,run/2,.799,.014,length-.012,angle);
  }
  for(const side of [-1,1]) {
    const x=w/2+side*(w/2+.148);
    k.box('trim',mill?beam:ivory,x,y-.065,run/2,.085,.205,length,angle);
    k.box('iron',metal,x,y+.045,run/2,.101,.038,length+.061,angle);
    k.box('iron',0x716450,x,eave-.034,run+.101,.031,.141,.148);
  }
  mould(k,gutter,'iron',metal,w/2,eave-.022,run+.112,w+.297);
  mould(k,drip,'trim',mill?0x9f8967:ivory,w/2,eave-.115,run+.013,w+.362);
  if(farm) mould(k,bead,'trim',0xe6d5b8,w/2,eave-.182,run-.045,w+.347);
}

function porchPost(k,x,z,canopy) {
  const mill=k.house==='mill',farm=k.house==='farm', turned=canopy&&!mill;
  const paint=mill?0x869797:farm?ivory:0xb0c5c0;
  const h=turned?1.037:canopy?2.43:1.14;
  k.box('trim',paint,x,h/2-.014,z,.148,h,.148);
  k.box('trim',mill?0x6b6960:0xcdbd99,x,.329,z,.201,.621,.191);
  for(const y of [.051,.599,.652]) k.box('trim',paint,x,y,z,.222,.045,.218);
  for(const y of [.17,.28,1.001]) k.box('oak',mill?beam:0xe6d2a8,x,y,z,.177,.058,.177);
  k.detail(()=>{
    if(turned) {
      k.turned('trim',paint,x,1.02,z,pillar,farm?1:1.08,1.043,8);
      k.box('trim',paint,x,2.204,z,.152,.347,.152);
      k.box('trim',paint,x,2.309,z,.253,.048,.248);
      for(const y of [1.048,1.842]) k.box('trim',paint,x,y,z,.163,.026,.164);
    }
    if(!canopy) {
      k.box('trim',paint,x,1.112,z,.182,.041,.182);
      k.box('trim',mill?beam:0xd9c093,x,1.144,z,.157,.026,.157);
    }
    if(mill) {
      for(const y of [.637,1]) {
        k.box('iron',0x695446,x,y,z,.204,.049,.203);
        k.ball('iron',0xae7746,x,y,z+.103,.021);
      }
    }
    k.shade(x,z,.582,.536,.004);
  });
}

// Local +z points out of the house. Walkable decks stop at the low step to the grass.
function veranda(k,w,depth,gaps,canopy=true) {
  const deck=k.point(w/2,0,depth/2), axis=k.frame.elements;
  const halfX=(Math.abs(axis[0])*w+Math.abs(axis[8])*depth)*.5;
  const halfZ=(Math.abs(axis[2])*w+Math.abs(axis[10])*depth)*.5;
  k.space.floor(deck.x-halfX,deck.z-halfZ,deck.x+halfX,deck.z+halfZ,k.base);
  // Keep the planting bed off the full platform, even on unroofed stoops.
  k.space.decks.push({x0:deck.x-halfX,z0:deck.z-halfZ,x1:deck.x+halfX,z1:deck.z+halfZ});
  k.box('deck',0xfff6e8,w/2,-.059,depth/2,w,.118,depth);
  const pitch=1.93/14;
  for(let row=pitch/2;row<depth;row+=pitch) {
    k.box('oak',0x433322,w/2,.0007,row,w,.002,.005);
    for(let x=.113;x<w;x+=2.41) k.box('iron',0x594735,x,.002,row-.028,.012,.004,.012);
  }
  k.box('oak',beam,w/2,-.132,depth-.04,w,.189,.11);
  k.detail(()=>{
    const c=k.house==='mill'?0x98a6a2:0xe3d4ae;
    k.box('trim',c,w/2,-.105,depth+.024,w+.038,.173,.037);
    k.box('oak',0xb2926c,w/2,-.029,depth+.049,w+.06,.052,.045);
    for(const x of [0,w]) k.box('trim',c,x,-.124,depth/2,.08,.222,depth+.025);
    for(let x=.421;x<w;x+=.903) {
      k.box('oak',beam,x,-.175,depth/2,.106,.155,depth-.083);
      k.box('iron',0x6d503c,x,-.112,depth+.044,.022,.022,.01);
    }
  });
  const eave=2.52,edge=depth-.082;
  const posts=[];
  if(canopy) {
    k.space.porches.push({house:k.house,deck,halfX,halfZ,posts,opening:k.point(w/2,1.59,edge),alongZ:Math.abs(axis[2])>.5});
    const run=depth+.38, angle=.175;
    k.box('tin',0xdbc6ab,w/2,eave+run*.09,run/2,w+.36,.105,run/Math.cos(angle),angle);
    k.box('trim',ivory,w/2,eave-.093,edge,w+.17,.188,.166);
    k.box('trim',ivory,w/2,eave-.046,run,w+.36,.139,.082);
    k.box('trim',0xc3b38d,w/2,eave-.138,run,w+.36,.061,.112);
    k.detail(()=>canopyTrim(k,w,run,eave,angle));
    for(let x=.115;x<w;x+=.626) mould(k,strap,'iron',0x665749,x,eave-.022,run+.112,.037);
    for(let x=.06;x<w;x+=.68) k.box('oak',beam,x,eave+run*.09-.105,run/2,.078,.139,run/Math.cos(angle),angle);
  }
  const ends = [0,...gaps.flat(),w];
  for(let i=0;i<ends.length;i+=2) {
    const start=ends[i]+.087, stop=ends[i+1]-.087;
    const count=Math.ceil((stop-start)/2.51);
    if(count<1)continue;
    for(let j=0;j<=count;j++) {
      const x=start+(stop-start)*j/count;
      k.box('brick',0xe0c8ab,x,-.184,edge,.31,.3,.31);
      porchPost(k,x,edge,canopy);
      k.block(x,1.1,edge,.135,canopy?2.35:1.08,.135);
      if(!canopy) continue;
      posts.push(k.point(x,0,edge));
      for(const y of [2.08,2.294]) k.box('oak',ivory,x,y,edge,.192,.088,.192);
      for(const dir of [-1,1]) {
        if((j===0&&dir===-1)||(j===count&&dir===1)) continue;
        const mill=k.house==='mill',paint=mill?0x9f8a67:ivory;
        k.beam('trim',paint,x,1.903,edge,x+dir*.58,2.419,edge,.103,true);
        k.beam('trim',paint,x,1.796,edge,x+dir*.61,2.413,edge,mill?.081:.04,true);
        if(mill) {
          for(const u of [.05,.528]) k.ball('iron',0x6c5040,x+dir*u,1.9+.871*u,edge+.052,.033);
        } else for(let a=0;a<3;a++) {
          const u=.146+a*.104;
          k.cyl('trim',ivory,x+dir*u,2.181+.044*a,edge,.034,.331-.088*a,.72,6);
          k.cyl('trim',0xd7c5a2,x+dir*u,2.186+.044*a,edge,.04,.046,1,6,true);
        }
      }
    }
    const length=stop-start;
    k.block(start+length/2,.537,edge,length,.974,.096,false);
    for(const y of [.152,.923]) k.box('trim',ivory,start+length/2,y,edge,length,.08,.102);
    mould(k,handrail,'trim',0xd9c298,start+length/2,.976,edge,length);
    for(let x=start+.167;x<stop-.059;x+=.17) {
      const wear=Math.sin(x*15.17+stop);
      k.box('trim',wear<-.9?0xc9b48d:0xe4d5b4,x,.534,edge,.048,.729,.045,0,0,wear<-.975?.035:0);
    }
    k.detail(()=>{
      k.box('trim',0xe4d3b1,start+length/2,.883,edge,length,.032,.076);
      k.box('oak',0xab906b,start+length/2,.124,edge,length,.046,.066);
      if(k.house==='mill') k.beam('trim',0x9b9173,start+.071,.162,edge+.043,stop-.071,.92,edge+.043,.069,true);
    });
  }
  for(const [a,b] of gaps) {
    const x=(a+b)/2;
    k.box('deck',0xf1dcb8,x,-k.base*.56,depth+.183,b-a,.112,.39);
    k.box('trim',0xb8a580,x,-k.base*.647,depth+.383,b-a,.142,.039);
    k.detail(()=>{
      const top=-k.base*.56+.056;
      k.box('oak',0x614331,x,top,depth+.175,b-a,.004,.008);
      k.eased('oak',0xcbab86,x,top-.022,depth+.381,b-a+.036,.047,.079,.01);
      for(const u of [a+.111,b-.11]) for(const dz of [.064,.248,.337]) {
        k.cyl('iron',0x735a41,u,top+.001,depth+dz,.007,.003,1,6);
      }
    });
    for(const s of [-1,1]) {
      const side=x+s*((b-a)/2+.088);
      k.box('trim',ivory,side,.164,depth+.393,.123,.965,.122);
      k.box('trim',ivory,side,.665,depth+.393,.168,.056,.17);
      k.beam('trim',0xe1d0ac,side,.996,edge,side,.627,depth+.394,.087,true);
      k.detail(()=>{
        const mill=k.house==='mill';
        k.box('trim',mill?0x8a9993:0xe2d0ae,side,.611,depth+.393,.136,.027,.141);
        k.box('trim',mill?beam:ivory,side,.69,depth+.393,.139,.033,.141);
        if(!mill) k.turned('trim',ivory,side,.703,depth+.393,acorn,1,1,8);
        mould(k,handrail,'trim',0xe2c695,side,.862,edge+.238,.602,0,-pi/2,-.66);
        for(const y of [.602,.091]) k.ball('iron',0x725538,side,y,depth+.455,.022);
      });
      k.block(side,.373,depth+.381,.117,.699,.118);
    }
    const [x0,z0,x1,z1]=stepBounds(k,x,depth+.183,b-a,.39);
    k.space.floor(x0,z0,x1,z1,k.base*.44+.056);
    k.space.decks.push({x0,z0,x1,z1});
    for(const p of [a+.12,b-.12]) k.box('oak',beam,p,-.238,depth+.122,.109,.229,.448);
    const at=k.point(x,0,depth-.35);
    k.space.rattles.push({...at,kind:'board',radius:.6});
  }
}
function stepBounds(k,x,z,w,d) {
  const a=k.point(x-w/2,0,z-d/2),b=k.point(x+w/2,0,z+d/2);
  return [Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)];
}
const hip=[[1.107,0],[1.123,.069],[.191,.715],[.124,.743],[0,.747]];
const hood=[[.282,0],[.278,.041],[.081,.164],[0,.171]];
const ridge=[[-.06,.201],[.027,.054],[.072,.027],[.068,-.035],[.019,-.057],[-.06,-.201]];
const pendant=[[0,0],[.056,.046],[.057,.101],[.033,.139],[.039,.169],[.072,.21],[.074,.25]];

// Punched-out fan over the attic louvres. The spokes are bedded in a
// half-round rim just under the projecting bargeboards.
function fan(k) {
  const r=.68;
  for(let j=0;j<16;j++) {
    const a=j*pi/16,b=(j+1)*pi/16;
    const x=r*Math.cos(a),y=r*.774*Math.sin(a);
    k.beam('trim',ivory,x,y,0,r*Math.cos(b),r*.774*Math.sin(b),0,.074,true);
    if(j%2===0 && j) k.beam('trim',0xdcbe91,0,0,0,x,y,0,.046,true);
  }
  k.ball('trim',0xe3cca0,0,.027,.023,.25,.222,.091);
}

function rake(k,w,height,slope,barn) {
  const farm=k.house==='farm', mill=k.house==='mill',x=w/2,peak=height+x*slope;
  const c=barn?0x936042:mill?0x9cb0a8:ivory;
  k.box('oak',c,x,height-.034,.119,w+.21,.165,.136);
  mould(k,drip,'oak',c,x,height+.067,.161,w+.235);
  if(farm) {
    k.at(x,height+(peak-height)*.41+.51,.221,0,()=>fan(k));
    k.box('trim',0xe6d0a5,x,peak-.198,.509,.159,.79,.183);
    k.turned('trim',ivory,x,peak-.826,.509,pendant,1,1,8);
  }
  for(const s of [-1,1]) {
    const edge=x+s*x;
    if(!mill) {
      k.beam('oak',c,edge-s*.137,height+.01,.245,edge-s*1.388,height+.427,.245,.108,true);
      k.box('oak',c,edge-s*.169,height+.081,.266,.18,.193,.505);
    }
    if(barn) {
      k.beam('oak',beam,x+s*.936,height+.054,.173,x+s*3.566,height+1.682,.173,.107,true);
      for(let i=1;i<=5;i++) {
        const d=i*.996,h=(x-d)*slope-.145;
        k.box('oak',0x97694a,x+s*d,height+h/2,.092,.087,h,.065);
      }
    } else if(farm) {
      for(let i=0;i<3;i++) {
        const d=1.133+.678*i,h=(x-d)*slope-.221;
        k.box('trim',0xe6cda8,x+s*d,peak-d*slope-.187,.427,.113,.269,.263);
        if(!i) k.box('trim',c,x+s*d,height+h/2,.112,.131,h,.105);
      }
    } else if(!mill) {
      k.beam('trim',0x73948c,x+s*.827,height+.068,.151,x+s*2.974,height+1.032,.151,.107,true);
    }
  }
}

// Open slats on all four sides, a flared skirt bedded over the ridge and
// a low pyramidal tin cap. Turn the four-sided sheet onto its flats.
function cupola(k) {
  k.box('barn',0x956340,0,.083,0,1.367,.927,1.367);
  k.box('iron',0x795443,0,.513,0,1.535,.118,1.535);
  k.box('oak',0x30261d,0,1.027,0,1.057,1.033,1.057);
  for(let i=0;i<4;i++) k.at(0,0,0,i*pi/2,()=>{
    k.box('oak',0xc29a71,.589,1.028,.589,.124,1.023,.124);
    for(let j=0;j<6;j++) k.box('oak',0x98694b,0,.635+j*.145,.572,1.119,.131,.093,.449);
    k.box('trim',0xab8158,0,1.484,.61,1.449,.148,.173);
  });
  k.at(0,1.536,0,pi/4,()=>k.turned('tin',0xac836a,0,0,0,hip,1,1,4));
  k.cyl('iron',0x5b4436,0,2.391,0,.033,.328,1,6);
  k.ball('iron',0xb98750,0,2.506,0,.152);
}

function flue(k,x,y,z,angle,peak) {
  const metal=0x746452, mill=k.house==='mill';
  k.box('iron',metal,x,y+.059,z,mill?.639:1.218,.071,mill?.615:.987,0,0,-angle);
  if(mill) {
    k.cyl('iron',0x594f45,x,y+.891,z,.122,2.085,1,10);
    k.cyl('iron',0x816d57,x,y+.203,z,.222,.342,.587,10);
    for(const h of [.387,1.105,1.854]) k.cyl('iron',metal,x,y+h,z,.144,.065,1,10,true);
    for(const s of [-1,1]) {
      k.beam('iron',metal,x,y+1.037,z,x,y+.088,z+s*.824,.019);
      k.box('iron',metal,x+s*.106,y+1.972,z,.026,.222,.027);
    }
    k.turned('iron',0x917c64,x,y+2.065,z,hood,1,1,10);
    return;
  }
  const top=peak+.691;
  k.box('brick',0xeacdb5,x,(top+y-.334)/2,z,.856,top-y+.334,.734);
  for(const h of [-.343,-.207]) k.box('brick',0xccab8e,x,top+h,z,.943,.091,.816);
  k.box('brick',0xab866e,x,top-.063,z,1.037,.141,.894);
  k.box('iron',metal,x,top+.009,z,1.069,.025,.933);
  for(const s of [-1,1]) {
    k.cyl('brick',0xbb8051,x+s*.209,top+.192,z,.161,.38,.897,10,true);
    k.cyl('brick',0xe0ab7b,x+s*.209,top+.349,z,.174,.079,1,10,true);
  }
}

function gable(k,w,d,height,barn) {
  const slope=barn?.53:.378, peak=w*slope/2, over=.51, angle=Math.atan(slope);
  for(const side of [-1,1]) {
    const length=w/2+over;
    const x=w/2+side*length/2,y=height+peak-length*slope/2;
    k.box('tin',barn?0xb1977a:0xf8efe4,x,y,d/2,length/Math.cos(angle)+.05,.094,d+1.07,0,0,-side*angle);
    k.detail(()=>{
      const rim=w/2+side*length,low=height-over*slope,metal=barn?0x815742:0x958572;
      k.box('iron',metal,rim,low-.023,d/2,.156,.087,d+1.164);
      k.box('oak',barn?beam:0xb6a180,rim-side*.261,low-.118,d/2,.543,.046,d+1.096,0,0,-side*angle);
      mould(k,gutter,'iron',metal,rim+side*.137,low-.073,d/2,d+1.071,0,side*pi/2);
      for(let z=-.39;z<d+.48;z+=1.103) {
        mould(k,strap,'iron',0x684f3f,rim+side*.137,low-.073,z,.051,0,side*pi/2);
        k.box('oak',barn?beam:0xd0bc98,rim-side*.256,low-.127,z,.421,.119,.122,0,0,-side*angle);
      }
      for(const end of [-1,1]) {
        const z=d/2+end*(d/2+.539);
        k.box('iron',metal,x,y+.043,z,length/Math.cos(angle)+.182,.079,.146,0,0,-side*angle);
        mould(k,drip,'oak',barn?0x986d51:ivory,x,y-.074,z+end*.052,length/Math.cos(angle)+.082,0,end>0?0:pi,-side*end*angle);
        k.box('iron',metal,rim+side*.137,low-.074,z,.165,.144,.026);
      }
    });
    k.box('oak',barn?beam:ivory,w/2+side*length,height-over*slope-.105,d/2,.133,.193,d+1.15);
    for(let z=-.41;z<=d+.42;z+=1.1) {
      k.box('oak',beam,x,y-.124,z,length/Math.cos(angle),.157,.087,0,0,-side*angle);
      k.box('iron',0xb2a18c,x,y+.065,z,length/Math.cos(angle),.05,.042,0,0,-side*angle);
      if(barn && z>0 && z<d && z%3<1.2) {
        k.beam('oak',beam,w/2,height+.14,z,x,y-.11,z,.144,true);
        k.box('oak',0x865231,w/2,height+.063,z,w,.155,.133);
      }
    }
    for(const z of [-.5,d+.5]) {
      k.box('oak',barn?beam:ivory,x,y-.087,z,length/Math.cos(angle)+.06,.196,.136,0,0,-side*angle);
      k.box('oak',barn?0x664731:0x9f8a6e,x,y-.187,z,length/Math.cos(angle)+.052,.04,.155,0,0,-side*angle);
    }
    const edge=w/2+side*(length+.098);
    if(!barn) {
      const px=side<0?-.154:w+.154,z=side<0?.219:d-.219;
      k.line('iron',0x837d6b,[[edge,height-over*slope-.105,z],[edge,height-.385,z],
        [px,height-.596,z],[px,.23,z],[px+side*.073,.098,z],[px+side*.315,-.038,z]],.057);
      k.detail(()=>{
        k.cyl('iron',0x76624b,edge,height-.327,z,.068,.132,1.256,8);
        for(let y=.531;y<height-.646;y+=1.504) {
          k.cyl('iron',0x75503a,px,y,z,.063,.048,1,8,true);
          k.box('iron',0x786a56,px-side*.042,y,z,.073,.034,.192);
          k.ball('iron',0x9f774f,px-side*.011,y,z+.078,.021);
        }
        k.beam('iron',0x614b3b,px+side*.28,-.018,z,px+side*.331,-.046,z,.063);
      });
    }
  }
  mould(k,ridge,'iron',0x8c8171,w/2,height+peak+.073,d/2,d+1.242,0,pi/2);
  for(const side of [-1,1]) {
    const z=side===-1?0:d;
    k.detail(()=>k.at(side<0?w:0,0,z,side<0?pi:0,()=>rake(k,w,height,slope,barn)));
    const rows=Math.ceil(peak/.172),unit=peak/rows;
    for(let i=0;i<rows;i++) {
      const span=w*(1-i/rows);
      k.box('oak',barn?0x805337:k.house==='mill'?0xbac0ac:ivory,w/2,height+unit*(i+.5),z,span,unit+.004,.136,.072*side);
      if(!barn) k.siding(k.house==='mill'?0xc4cabb:0xf3dec3,w/2,height+unit*(i+1),z+side*.076,span,unit,side);
    }
    const x=w/2,y=height+peak*.41;
    k.box('oak',0x251e16,x,y,z+side*.082,1.29,1.01,.053);
    for(let i=0;i<8;i++) k.box('oak',barn?beam:0xc1ad88,x,y-.39+i*.113,z+side*.137,1.245,.077,.081,-.34*side);
    for(const s of [-1,1]) {
      k.box('oak',barn?beam:ivory,x+s*.677,y,z+side*.157,.089,1.16,.113);
      k.box('oak',barn?beam:ivory,x,y+s*.536,z+side*.157,1.53,.127,.143);
    }
    if(barn&&side<0) k.beam('oak',beam,x,height+peak-.245,z,x,height+peak-.245,z+side*1.892,.167,true);
  }
  k.detail(()=>{
    if(barn) k.at(w/2,height+peak,d*.834,0,()=>cupola(k));
    else flue(k,w*.69,height+peak*.62,d*.2,angle,height+peak);
  });
}

// Clamped to the west rake. The last bent director and a loose loop of
// twin-lead are visible against the sky on the walk up from the jetty.
function aerial(k) {
  const iron=0x81776b, cable=0x393128;
  k.at(-.654,0,4.308,0,()=>{
    for(const y of [6.103,7.063]) {
      k.beam('iron',iron,0,y,0,.618,y,-.166,.024);
      k.beam('iron',iron,0,y,0,.618,y,.166,.024);
      k.cyl('iron',0x875630,0,y,0,.051,.082,1,8);
    }
    k.beam('iron',iron,0,5.871,0,0,9.215,0,.028);
    k.at(0,9.047,0,-.536,()=>{
      k.beam('iron',iron,0,0,-.769,0,0,1.022,.019);
      for(let i=0;i<7;i++) {
        const z=-.727+i*.279,r=.906-.1*i;
        k.beam('iron',0xaeaa97,-r,i===1?-.214:.019,z,r,.019,z,.012);
        k.box('iron',cable,0,.008,z,.077,.061,.047);
      }
    },.076);
    k.line('iron',cable,[[0,9.05,0],[-.026,8.263,.082],[0,7.136,-.035],[.013,6.106,-.043],
      [-.039,5.959,-.109],[-.064,5.815,-.134],[-.021,5.643,-.132],[.062,5.481,-.094],
      [.192,5.39,-.047],[.346,5.365,-.02],[.464,5.396,.032],[.533,5.489,.08],[.556,5.627,.135]],.012);
    k.ball('iron',iron,.551,5.627,.135,.05);
    const lead=[];
    for(let i=0;i<=16;i++) {
      const u=i/16;
      lead.push([.556-.177*Math.sin(pi*u),5.627-1.957*u-.756*Math.sin(pi*u),.135+2.583*u]);
    }
    k.line('iron',cable,lead,.012);
    k.box('iron',iron,.531,3.667,2.718,.083,.156,.115);
  });
}

// Cut off short over the rain barrel. The clip below the cut still holds a
// stump of rust against the post.
function rainPipe(k) {
  const grey=0x96816b, seam=0x504337;
  k.at(-2.67,0,4.867,0,()=>{
    k.cyl('iron',seam,-.412,2.437,0,.086,.157,1.36,10);
    k.line('iron',grey,[[-.412,2.45,0],[-.414,2.319,0],[-.315,2.194,0],[-.064,2.042,0],
      [0,1.925,0],[0,1.22,0],[-.035,1.09,0],[-.16,.985,.004],[-.33,.92,.006]],.064);
    for(const y of [1.807,1.391]) {
      k.cyl('iron',seam,0,y,0,.067,.036,1,8,true);
      k.box('iron',grey,.079,y,0,.093,.031,.135);
    }
    k.cyl('iron',0x8a5633,-.004,1.16,0,.069,.05,1,8,true);
    k.box('iron',0x7b5236,.079,.79,0,.093,.031,.135);
  });
}

function headstock(k) {
  // A short peaked weather hood shelters the sling; the sheave axle
  // passes through a pair of iron cheek plates under the projecting beam.
  const iron=0x79523a;
  for(const s of [-1,1]) {
    const angle=-s*.256;
    k.box('tin',0x987e61,s*.962,7.312,1.033,2.046,.074,2.142,0,0,angle);
    k.box('oak',0xb48762,s*.963,7.235,2.038,2.04,.112,.107,0,0,angle);
    k.box('oak',beam,s*1.829,6.97,1.054,.137,.145,2.081);
    k.box('oak',beam,s*1.712,6.301,.199,.183,1.616,.186);
    k.beam('oak',beam,s*1.71,5.677,.221,s*1.809,6.936,1.94,.118,true);
    k.beam('oak',beam,s*1.784,6.924,1.805,0,7.408,1.805,.103,true);
    k.box('iron',iron,s*.084,6.718,1.469,.041,.427,.189);
    k.ball('iron',0x997c4f,s*.109,6.6,1.47,.074);
    for(const y of [3.889,6.392]) {
      k.box('iron',iron,s*1.113,y,.272,.598,.067,.026);
      k.cyl('iron',0x524334,s*1.329,y,.285,.037,.231,1,7);
      for(const u of [.873,1.109,1.229]) k.ball('iron',0xb59269,s*u,y,.291,.033);
    }
    k.box('oak',0x9f7352,s*.048,5.134,.193,.075,2.749,.039);
    for(let i=1;i<6;i++) {
      k.box('oak',0x532f1c,s*i*.213,5.146,.163,.01,2.57,.008);
    }
    for(const y of [3.486,6.721]) {
      k.box('iron',iron,s*1.491,y,.25,.109,.259,.261);
      k.ball('iron',0xab8453,s*1.491,y,.381,.058);
    }
  }
  k.box('oak',beam,0,7.104,1.805,.148,.677,.174);
  k.box('iron',iron,0,7.569,1.032,.166,.096,2.204);
  k.box('iron',0x75523d,0,5.076,.217,.412,.069,.029);
  k.box('iron',0x47362a,-.078,5.076,.226,.054,.126,.044);
}

export function outside(k,place,height) {
  const {w,d}=place,barn=k.house==='barn';
  if(barn) {
    gable(k,w,d,height,true);
    // Cantilevered hay sling, head timber and the two doors of the old loading hatch.
    const x=w/2;
    k.detail(()=>k.at(x,0,d,0,()=>headstock(k)));
    k.box('oak',beam,x,3.503,d+.163,4.416,.263,.287);
    k.box('oak',beam,x,6.747,d+.211,3.544,.231,.327);
    k.beam('oak',beam,x,6.809,d,x,6.809,d+1.749,.177,true);
    for(const s of [-1,1]) {
      k.box('barn',0xc78262,x+s*.653,5.149,d+.101,1.275,2.773,.124);
      for(const h of [3.889,6.392]) k.box('oak',beam,x+s*.646,h,d+.211,1.296,.129,.099);
      k.box('oak',beam,x+s*1.341,5.155,d+.177,.116,2.879,.131);
      k.beam('oak',beam,x+s*1.199,6.318,d+.223,x+s*.091,3.969,d+.223,.104,true);
      k.beam('oak',beam,x+s*1.203,6.701,d+.221,x,6.876,d+1.673,.116,true);
      k.beam('oak',beam,x+s*1.593,2.742,d+.127,x+s*2.39,3.471,d+.127,.119,true);
    }
    k.at(x,6.602,d+1.47,0,()=>k.cyl('iron',0x6d5542,0,0,0,.236,.088,1,14),0,pi/2);
    k.line('linen',0xad8450,[[x,6.499,d+1.26],[x,6.738,d+1.494],[x,6.457,d+1.716],[x,4.279,d+1.729]],.018);
    k.line('iron',0x877357,[[x,4.314,d+1.729],[x+.079,4.182,d+1.729],[x-.019,4.107,d+1.729],[x-.096,4.175,d+1.729]],.028);
  } else {
    if(k.house==='farm') {
      k.at(0,0,d,pi/2,()=>gable(k,d,w,height,false));
      k.detail(()=>{aerial(k);rainPipe(k);});
    } else gable(k,w,d,height,false);
    k.box('brick',0xbb9f81,w/2,-.212,d/2,w+.08,.244,d+.08);
    for(const [x,z,dx,dz] of [[w/2,-.048,w,.129],[w/2,d+.048,w,.129],[-.048,d/2,.129,d],[w+.048,d/2,.129,d]]) {
      k.box('oak',beam,x,-.094,z,dx,.171,dz);
    }
  }
  if(k.house==='farm') {
    k.at(0,0,-1,-pi/2,()=>veranda(k,15,2.6,[[7.88,9.93]]));
    k.at(0,0,d,0,()=>veranda(k,w,2,[[11.88,13.87]]));
    k.at(w,0,10.21,pi/2,()=>veranda(k,3.56,1.49,[[.86,2.58]],false));
    k.at(10.25,0,0,pi,()=>veranda(k,3.5,1.68,[[.86,2.64]],false));
  } else if(k.house==='white') {
    k.at(0,0,d,0,()=>veranda(k,w,2.12,[[2.58,4.45]]));
    k.at(w,0,0,pi,()=>veranda(k,5,1.47,[[1.56,3.38]],false));
  } else if(k.house==='mill') {
    k.at(0,0,3.81,-pi/2,()=>veranda(k,5.19,2.13,[[1.84,3.56]]));
    k.at(w,0,4.26,pi/2,()=>veranda(k,3.56,1.43,[[.82,2.76]],false));
  }
}
