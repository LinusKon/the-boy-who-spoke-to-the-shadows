const pi=Math.PI, ivory=0xf9efce, beam=0x957457;

// Local +z points out of the house. Walkable decks stop at the low step to the grass.
function veranda(k,w,depth,gaps,canopy=true) {
  const deck=k.point(w/2,0,depth/2), axis=k.frame.elements;
  const halfX=(Math.abs(axis[0])*w+Math.abs(axis[8])*depth)*.5;
  const halfZ=(Math.abs(axis[2])*w+Math.abs(axis[10])*depth)*.5;
  k.space.floor(deck.x-halfX,deck.z-halfZ,deck.x+halfX,deck.z+halfZ,k.base);
  k.box('deck',0xfff6e8,w/2,-.059,depth/2,w,.118,depth);
  const pitch=1.93/14;
  for(let row=pitch/2;row<depth;row+=pitch) {
    k.box('oak',0x433322,w/2,.0007,row,w,.002,.005);
    for(let x=.113;x<w;x+=2.41) k.box('iron',0x594735,x,.002,row-.028,.012,.004,.012);
  }
  k.box('oak',beam,w/2,-.132,depth-.04,w,.189,.11);
  const eave=2.52,edge=depth-.082;
  if(canopy) {
    const run=depth+.38, angle=.175;
    k.box('tin',0xdbc6ab,w/2,eave+run*.09,run/2,w+.36,.105,run/Math.cos(angle),angle);
    k.box('trim',ivory,w/2,eave-.093,edge,w+.17,.188,.166);
    k.box('trim',ivory,w/2,eave-.046,run,w+.36,.139,.082);
    k.box('trim',0xc3b38d,w/2,eave-.138,run,w+.36,.061,.112);
    k.beam('iron',0x948c77,-.176,eave-.019,run+.101,w+.175,eave-.019,run+.101,.066);
    for(let x=.115;x<w;x+=.626) k.box('iron',0x6b6253,x,eave-.014,run+.104,.03,.144,.144);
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
      k.box('trim',ivory,x,canopy?1.2:.55,edge,.148,canopy?2.43:1.14,.148);
      k.box('trim',0xcdbd99,x,.329,edge,.201,.621,.191);
      for(const y of [.051,.599,.652]) k.box('trim',ivory,x,y,edge,.222,.045,.218);
      k.block(x,1.1,edge,.135,canopy?2.35:1.08,.135);
      for(const y of [.17,.28,1.001]) k.box('oak',0xe6d2a8,x,y,edge,.177,.058,.177);
      if(!canopy) continue;
      for(const y of [2.08,2.294]) k.box('oak',ivory,x,y,edge,.192,.088,.192);
      for(const dir of [-1,1]) {
        if((j===0&&dir===-1)||(j===count&&dir===1)) continue;
        k.beam('trim',ivory,x,1.903,edge,x+dir*.58,2.419,edge,.103,true);
        k.beam('trim',ivory,x,1.796,edge,x+dir*.61,2.413,edge,.04,true);
        for(let a=0;a<3;a++) {
          k.cyl('trim',ivory,x+dir*(.146+a*.109),2.205+.047*a,edge,.038,.286-.088*a,.781,8);
          k.ball('trim',ivory,x+dir*(.146+a*.109),2.202+.047*a,edge,.085-.008*a);
        }
      }
    }
    const length=stop-start;
    k.block(start+length/2,.537,edge,length,.974,.096,false);
    for(const y of [.152,.923]) k.box('trim',ivory,start+length/2,y,edge,length,.08,.102);
    k.box('trim',0xd9c298,start+length/2,.976,edge,length,.039,.132);
    for(let x=start+.167;x<stop-.059;x+=.17) k.box('trim',0xe4d5b4,x,.534,edge,.044,.729,.045);
  }
  for(const [a,b] of gaps) {
    const x=(a+b)/2;
    k.box('deck',0xf1dcb8,x,-k.base*.56,depth+.183,b-a,.112,.39);
    k.box('trim',0xb8a580,x,-k.base*.647,depth+.383,b-a,.142,.039);
    for(const s of [-1,1]) {
      const side=x+s*((b-a)/2+.088);
      k.box('trim',ivory,side,.164,depth+.393,.123,.965,.122);
      k.box('trim',ivory,side,.665,depth+.393,.168,.056,.17);
      k.beam('trim',0xe1d0ac,side,.996,edge,side,.627,depth+.394,.087,true);
      k.block(side,.373,depth+.381,.117,.699,.118);
    }
    k.space.floor(...stepBounds(k,x,depth+.183,b-a,.39),k.base*.44+.056);
    for(const p of [a+.12,b-.12]) k.box('oak',beam,p,-.238,depth+.122,.109,.229,.448);
    const at=k.point(x,0,depth-.35);
    k.space.rattles.push({...at,kind:'board',radius:.6});
  }
}
function stepBounds(k,x,z,w,d) {
  const a=k.point(x-w/2,0,z-d/2),b=k.point(x+w/2,0,z+d/2);
  return [Math.min(a.x,b.x),Math.min(a.z,b.z),Math.max(a.x,b.x),Math.max(a.z,b.z)];
}
function gable(k,w,d,height,barn) {
  const slope=barn?.53:.378, peak=w*slope/2, over=.51, angle=Math.atan(slope);
  for(const side of [-1,1]) {
    const length=w/2+over;
    const x=w/2+side*length/2,y=height+peak-length*slope/2;
    k.box('tin',barn?0xb1977a:0xf8efe4,x,y,d/2,length/Math.cos(angle)+.05,.094,d+1.07,0,0,-side*angle);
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
    k.beam('iron',0x846f5b,edge,height-over*slope-.075,-.46,edge,height-over*slope-.075,d+.51,.073);
    if(!barn) {
      const px=side<0?-.152:w+.152,z=side<0?.219:d-.219;
      k.line('iron',0x837d6b,[[edge,height-over*slope-.105,z],[px,height-.54,z],[px,.093,z],[px+side*.315,-.09,z]],.062);
    }
  }
  k.box('iron',0x8c8171,w/2,height+peak+.058,d/2,.224,.142,d+1.2);
  for(const side of [-1,1]) {
    const z=side===-1?0:d;
    const rows=Math.ceil(peak/.172),unit=peak/rows;
    for(let i=0;i<rows;i++) {
      const span=w*(1-i/rows);
      k.box('oak',barn?0x805337:ivory,w/2,height+unit*(i+.5),z,span,unit+.004,.136,.046*side);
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
  if (!barn) {
    const x=w*.69, z=d*.2;
    k.box('brick',0xeacdb5,x,height+peak*.598,z,.856,peak*1.19,.734);
    k.box('brick',0xab866e,x,height+peak*1.18,z,.981,.141,.852);
    for(const s of [-1,1]) k.cyl('brick',0xbb8051,x+s*.189,height+peak*1.18+.18,z,.151,.242,.91,10,true);
  }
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

// The lower clip has pulled out of the old post. The final elbow kicks
// clear of the footing rather than discharging straight into the planks.
function rainPipe(k) {
  const grey=0x96816b, seam=0x504337;
  k.at(-2.67,0,4.867,0,()=>{
    k.cyl('iron',seam,-.412,2.437,0,.086,.157,1.36,10);
    k.line('iron',grey,[[-.412,2.45,0],[-.414,2.319,0],[-.315,2.194,0],[-.064,2.042,0],
      [0,1.925,0],[0,.718,0],[-.053,.18,.065],[-.214,.036,.094],[-.444,-.019,.089]],.064);
    for(const y of [1.807,1.391,.841]) {
      k.cyl('iron',seam,0,y,0,.067,.036,1,8,true);
      k.box('iron',grey,.079,y,0,.093,.031,.135);
    }
    k.cyl('iron',0x8a5633,-.049,.195,.063,.068,.073,1,8,true);
  });
}

export function outside(k,place,height) {
  const {w,d}=place,barn=k.house==='barn';
  if(barn) {
    gable(k,w,d,height,true);
    // Cantilevered hay sling, head timber and the two doors of the old loading hatch.
    const x=w/2;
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
