import {decorate} from './heirlooms.js';

// Small, non-interactive traces. Positions are local to the room or work surface.
const pi=Math.PI, brass=0xbc904d, wire=0x40342b, faded=0xe8dbc0;

export function mark(k,tile,x,y,z,w,d=w,yaw=0) {
  k.panel('residue',0xffffff,x,y,z,w,d,yaw,-pi/2,tile);
}

function steps(k,x,z,yaw,count) {
  k.at(x,0,z,yaw,()=>{
    for(let i=0;i<count;i++) {
      const s=i%2?1:-1;
      mark(k,8+i%4,.126*s,.005,-i*.472,.262,.412,s*.124+k.rand()*.096);
    }
  });
}

// The high and low folds share a hem. The drape ends on the floor, not in it.
export function rag(k,x,y,z,width,depth,drop,color,fabric='linen') {
  const cloth=(u,v)=>{
    const f=Math.min(1,v*2),t=Math.max(0,2*v-1),a=19*u+1.7*v;
    const wave=.014*Math.sin(a)+.009*Math.sin(32*u-v*4)+.012*Math.cos(7*u+v*2);
    const fold=.004+(.038+wave)*(.12+.65*f*f*f);
    return [x+u*width+.026*Math.cos(4*v+u),y+fold*(1-t)-t*(drop+.038*Math.cos(u*7)),z+(f-1)*depth+.015+wave*t+.028*t];
  };
  k.drape(color,24,14,cloth,fabric,width,depth+drop);
  for(const t of [.911,.946]) k.drape(0x754833,26,1,(u,v)=>{
    const p=cloth(u,t+v*.014);p[2]+=.002;return p;
  },fabric,width,.008);
}

export function folded(k,x,y,z,w,d,color) {
  k.soft('linen',color,x,y+.027,z,w,.057,d,0,.028);
  k.drape(color,17,9,(u,v)=>[x+(u-.5)*w+.006*Math.sin(9*v),y+.061+.007*Math.sin(18*u+v*3)+.005*Math.cos(v*14),z+(v-.5)*d+.006*Math.cos(13*u)],'linen',w,d);
  k.drape(color,17,4,(u,v)=>[x+(u-.5)*w,y+.061-.043*v+.005*Math.cos(21*u),z+d*.5+.008*Math.sin(u*19+v)],'linen',w,.046);
}

function keys(k,x,y,z) {
  k.at(x,y,z,.397,()=>{
    const loop=[];
    for(let j=0;j<=14;j++) loop.push([.042*Math.cos(j*pi/7),.004,.043*Math.sin(j*pi/7)]);
    k.line('iron',brass,loop,.003);
    for(let j=0;j<3;j++) k.at(-.028+j*.029,.005,.029,.78*(j-1),()=>{
      const c=j===0?0xa8a297:brass;
      k.ball('iron',c,0,0,.011,.034,.007,.034);
      k.beam('iron',c,0,0,.021,0,0,.098,.009,true);
      for(const a of [.077,.091]) k.box('iron',c,.007,0,a,.019,.006,.007);
    });
  });
}

export function tin(k,x,y,z,r,h,color,art,yaw=0) {
  k.cyl('iron',color,x,y+h*.5,z,r,h,1,17);
  for(const t of [.007,h-.006]) k.cyl('iron',brass,x,y+t,z,r+.002,.011,1,17,true);
  k.cyl('iron',wire,x,y+h+.001,z,r*.862,.004,1,16);
  k.cyl('iron',color,x,y+h+.004,z,r*.831,.004,1,16);
  if(art!=null) k.label(faded,x,y+h*.5,z,r+.002,h*.724,art,yaw);
  k.shade(x,z,r*3.52,r*3.54,y+.002);
}

function mending(k,x,y,z) {
  k.at(x,y,z,-.344,()=>{
    for(let i=0;i<3;i++) {
      const a=i*.083,h=.084+.016*i;
      k.cyl('linen',[0x674022,0x446966,0xb89063][i],a,h*.5,0,.031,h,1,11);
      for(const b of [.006,h]) k.cyl('oak',0xc29456,a,b,0,.037,.009,1,12);
      k.cyl('oak',wire,a,h+.005,0,.009,.002,1,8);
    }
    k.ball('linen',0x9c4a3b,.179,.051,.141,.184,.092,.134);
    for(let i=0;i<7;i++) {
      const a=.128+k.rand()*.091,b=.102+k.rand()*.078;
      k.beam('iron',brass,.17,.064,.137,a,.135,b,.0015);
      k.ball('enamel',i%2?0xd99e48:0xffedd2,a,.135,b,.009);
    }
    k.line('linen',0x528375,[[.094,.04,0],[.071,.003,.064],[.087,.003,.115],[.047,.003,.206],[-.026,.003,.174],[-.081,.003,.188]],.002);
  });
}

export function bedside(k) {
  k.panel('print',faded,.103,.635,.173,.173,.243,.174,-pi/2,k.house==='mill'?5:3);
  k.panel('print',faded,.119,.637,.176,.131,.168,-.106,-pi/2,k.house==='white'?1:0);
  mark(k,2,.122,.634,.501,.192);
  if(k.house==='farm') {
    keys(k,.487,.634,.387);
    tin(k,.528,.631,.145,.061,.163,0x50644a,10);
  } else if(k.house==='white') mending(k,.354,.631,.086);
  else {
    tin(k,.541,.631,.102,.077,.072,0x645429);
    for(let i=0;i<3;i++) {
      const x=.333+.063*i;
      k.ball('trim',i%2?0xa5341e:0xe1cc92,x,.651,.081,.037,.034,.078);
      k.beam('oak',brass,x,.651,.036,x,.651,.135,.004);
    }
  }
}

export function onBench(k,room) {
  switch(room) {
    case 'hall':
      keys(k,1.193,.501,.286);
      k.at(1.71,0,.49,pi,()=>rag(k,.716,.497,.497,.317,.341,.306,0xc1aa82,'ticking'));
      break;
    case 'upper':
      mending(k,.823,.499,.152);
      folded(k,1.395,.499,.263,.462,.298,0xbeb197);
      break;
    case 'bed':
      folded(k,1.184,.499,.252,.57,.377,0x977257);
      folded(k,1.152,.566,.237,.51,.346,0xc3bea2);
      break;
  }
}

function pegRail(k,r,face,along,colors,pitch=.312) {
  k.wall(r,face,along,0,()=>{
    k.box('oak',0x835434,2*pitch,1.931,0,4*pitch+.129,.128,.064);
    for(let i=0;i<5;i++) {
      const a=i*pitch;
      k.line('iron',wire,[[a,1.927,.026],[a,1.896,.118],[a,1.968,.153]],.014);
      k.ball('iron',brass,a,1.967,.155,.034);
      if(colors[i]==null)continue;
      const h=1.026+.26*Math.cos(i*1.78),c=colors[i];
      k.drape(c,23,14,(u,v)=>[a+(u-.5)*(.037+Math.pow(v,.42)*.391)+.064*Math.sin(v*3),1.93-v*h-.107*v*Math.cos(7*u),.141+.041*Math.sin(29*u+v*4)+.022*Math.sin(14*u-v)+.036*v],i===0?'ticking':'linen',.46,h);
    }
  },.032);
}

function dominoes(k) {
  k.at(2.458,.018,4.027,.194,()=>{
    k.box('oak',0x7e4828,0,.021,.181,.331,.041,.171);
    k.panel('print',faded,0,.043,.186,.272,.141,0,-pi/2,11);
    for(const [x,z,angle,value] of [[-.29,-.12,.22,4],[-.418,.069,1.33,3],[-.296,.135,.178,1],[-.136,-.12,.018,2],[.028,-.118,.086,5],[.132,-.14,pi/2,3],[-.333,-.257,1.682,2],[.294,.169,2.142,4]]) {
      k.at(x,0,z,angle,()=>{
        k.box('enamel',0xe2cfac,0,.009,0,.14,.018,.067);
        k.box('oak',wire,0,.019,0,.002,.002,.06);
        for(const s of [-1,1]) {
          const count=s===1?value:6-value;
          for(let i=0;i<count;i++) {
            const a=i===count-1&&count%2?0:i%2===0?-.017:.017;
            k.cyl('oak',wire,.034*s+a,.019,i<2?a:-a,.005,.002,1,5);
          }
        }
      });
    }
  });
}

function notices(k,r,face,along) {
  k.wall(r,face,along,1.527,()=>{
    k.box('oak',0x986f43,0,0,0,1.218,.723,.029);
    for(const s of [-1,1]) k.box('oak',0x75462a,0,s*.346,.016,1.227,.031,.052);
    for(const [i,a,b,r,w] of [[5,-.327,.011,.102,.399],[4,.239,.042,-.082,.352],[1,-.117,.039,.166,.211],[6,.433,-.092,.102,.226],[0,.031,-.165,-.083,.201]]) {
      k.at(a,b,.02+i*.001,0,()=>{
        k.panel('print',faded,0,0,0,w,w*1.164,0,0,i);
        k.ball('iron',i%2?0xb44132:brass,0,.493*w,.007,.021);
      },0,r);
    }
  },.014);
}

function fishingRods(k) {
  for(let i=0;i<3;i++) {
    const x=.193+i*.172;
    k.at(x,0,.248,0,()=>{
      k.cyl('oak',0x986239,0,1.107,0,.018,2.211,.237,8);
      k.cyl('leather',0x694d2e,0,.187,0,.023,.367,1,10);
      k.at(0,.283,.075,0,()=>k.cyl('iron',brass,0,0,0,.069,.082,1,12),0,pi/2);
      k.beam('iron',wire,0,.27,0,0,.27,.083,.012);
      k.beam('linen',0x998252,0,.328,.079,0,2.207,.016,.0016);
      for(let j=0;j<5;j++) k.beam('iron',brass,0,.672+j*.373,0,0,.672+j*.373,.061-.011*j,.006);
    },-.047,-.169+i*.029);
  }
}

function schoolSlate(k,r) {
  k.wall(r,'east',4.577,1.315,()=>{
    k.box('oak',0xa87948,0,0,0,1.815,1.056,.05);
    k.box('linen',0x384540,0,0,.029,1.714,.954,.012);
    k.box('oak',0xb48142,0,-.508,.064,1.8,.053,.132);
    for(let i=0;i<3;i++) k.box('linen',[0xf5e8c7,0xbd7548,0xa8bc99][i],.361+i*.146,-.472,.094,.108,.018,.017,0,.178);
    // One more chalk tally every evening. The last group is unfinished.
    for(let i=0;i<14;i++) {
      const a=-.758+i%4*.05+.266*Math.floor(i/4);
      k.beam('linen',faded,a,.348,.039,a+.019,.166+k.rand()*.045,.039,.006);
      if(i%4===3) k.beam('linen',faded,a-.166,.194,.039,a+.039,.321,.039,.006);
    }
    const pts=[[0,.116],[.101,.079],[.128,.018],[.112,-.12],[.182,-.194],[.057,-.137],[0,-.162],[-.093,-.146],[-.157,-.198],[-.128,-.077],[-.105,.079],[0,.116]];
    for(const [x,y] of [[-.392,-.079],[.262,.046],[.451,-.233]]) {
      k.line('linen',0xc0c6b4,pts.map(([u,v])=>[x+u,y+v,.039]),.005);
      for(const a of [-.04,.04]) k.ball('linen',faded,x+a,y+.033,.042,.023,.038,.009);
    }
    k.panel('print',faded,.621,.226,.042,.297,.364,0,0,2);
    k.ball('iron',0xb23c2c,.651,.379,.049,.027);
  },.025);
}

function umbrella(k,x,z) {
  k.at(x,0,z,.129,()=>{
    k.shade(0,0,.44,.412);
    k.beam('iron',wire,0,.018,0,0,1.154,0,.012);
    k.cyl('linen',0x444945,0,.544,0,.019,.856,4.7,13);
    k.cyl('leather',wire,0,.719,0,.063,.054,1,12,true);
    k.ball('iron',brass,0,.721,.064,.021);
    k.line('oak',0x986639,[[0,1.133,0],[0,1.22,0],[.034,1.254,0],[.089,1.258,0],[.133,1.219,0],[.137,1.166,0]],.019);
    for(let i=0;i<9;i++) {
      const a=2*pi*i/9;
      k.beam('linen',0x222a28,0,.061,0,.089*Math.sin(a),.979,.089*Math.cos(a),.005);
    }
  },-.083,.061);
}

function soapRack(k,r) {
  k.wall(r,'south',3.939,1.589,()=>{
    k.box('oak',0x9a7552,.785,0,.116,1.654,.049,.251);
    for(const x of [.142,1.443]) k.beam('oak',0x7c5a38,x,-.218,.014,x,-.024,.231,.034,true);
    tin(k,.184,.026,.121,.093,.237,0x6c634f,10);
    tin(k,.446,.026,.109,.079,.163,0x65523b,11);
    for(let i=0;i<3;i++) {
      folded(k,1.181,.027+.067*i,.125,.457,.222,i%2?0x9d7159:0xb6bfaa);
      k.soft('enamel',0xd1b784,.744,.052+.055*i,.139,.142,.057,.106,0,.12*i);
    }
    k.beam('iron',wire,.133,-.21,.175,1.435,-.21,.175,.01);
    for(let i=0;i<6;i++) k.box('oak',0xc89656,.782+.109*i,-.239,.182,.022,.113,.036,.091,.135,.263*k.rand());
  });
}

// One end of the boy's string telephone points at his train. The other
// points into the dark under the bed. The cotton falls over the rug lip.
const receiver=[[0,0],[.058,0],[.059,.009],[.058,.142],[.061,.146],[.061,.153],[.056,.154],[.054,.011],[0,.011]];
function telephone(k) {
  for(const [x,y,z,yaw] of [[2.91,.08,3.704,-.61],[3.93,.062,2.61,pi-.18]]) {
    k.at(x,y,z,yaw,()=>{
      k.shade(0,.064,.228,.313,-.06);
      k.at(0,0,0,0,()=>{
        k.turned('iron',0xb9b6a3,0,0,0,receiver,1,1,18);
        for(const h of [.008,.019,.137,.149]) k.cyl('iron',faded,0,h,0,.061,.006,1,18,true);
        k.label(0xd5a787,0,.078,0,.061,.105,8,2.726);
      },pi/2);
    });
  }
  k.line('linen',0xffdda2,[[2.91,.08,3.704],[2.948,.033,3.653],[3.053,.021,3.586],
    [3.23,.02,3.551],[3.384,.021,3.49],[3.431,.019,3.397],[3.411,.007,3.317],
    [3.343,.006,3.227],[3.335,.006,3.108],[3.41,.006,3.019],[3.608,.006,2.979],
    [3.837,.006,2.917],[3.918,.018,2.789],[3.93,.062,2.61]],.004);
}

export function livedIn(k,r) {
  decorate(k,r);
  switch(r.id) {
    case 'kitchen':
      if(k.house==='farm') {
        notices(k,r,'west',1.037);
        umbrella(k,.224,1.312);
        steps(k,.364,2.461,-pi/2,4);
        mark(k,14,.78,.006,2.511,1.65,1.269);
        k.at(.197,0,.296,.219,()=>{
          for(let i=0;i<5;i++) k.panel('print',faded,.271+i*.038,.009+i*.001,.281+.043*i,.322,.492,.197*i,-pi/2,i%2?4:5);
          tin(k,.251,.02,.281,.112,.21,0x435950,9);
        });
        pegRail(k,r,'east',4.778,[0x9c7e55,null,0x819486],.265);
      } else if(k.house==='mill') {
        steps(k,.441,2.523,-1.426,4);
        notices(k,r,'north',4.224);
      } else {
        steps(k,3.458,4.679,.196,4);
        pegRail(k,r,'east',.371,[0x677974,null,0xb8815a]);
      }
      break;
    case 'living':
      dominoes(k);
      notices(k,r,'east',1.898);
      umbrella(k,4.726,1.406);
      steps(k,4.673,3.413,pi/2,3);
      k.at(3.336,0,5.876,.219,()=>{
        for(let i=0;i<4;i++) k.panel('print',faded,0,.009+i*.002,i*.074,.341,.429,.112*i,-pi/2,i%2?6:4);
        tin(k,0,.02,.214,.094,.137,0x4f3524,9);
      });
      break;
    case 'dining':
      mark(k,15,4.398,.006,.76,1.212,1.436);
      mark(k,12,2.973,.006,5.783,2.764,.939);
      k.at(3.46,0,.684,.279,()=>{
        k.panel('print',faded,0,.01,0,.312,.413,.528,-pi/2,4);
        tin(k,0,.012,0,.098,.271,0x804221,8);
        tin(k,.208,.012,.058,.065,.117,0x4b594a,11);
      });
      break;
    case 'wash':
      pegRail(k,r,'south',5.528,[0xd3b284,0x89896f,null,0xd7c9b7,0x8f5644]);
      soapRack(k,r);
      mark(k,13,1.34,.006,1.416,2.26,.937);
      steps(k,3.546,.331,pi,4);
      break;
    case 'bed':
      if(k.house==='mill') {
        k.at(5.882,0,2.904,-pi/2,()=>fishingRods(k));
        k.panel('print',faded,4.337,.007,1.241,.304,.211,.447,-pi/2,5);
      } else if(k.house==='white') {
        pegRail(k,r,'south',5.71,[0x756954,null,0xd0d7c1],.226);
      } else {
        pegRail(k,r,'east',4.619,[0xbea472,null,0x786450]);
      }
      break;
    case 'net':steps(k,4.665,2.418,pi/2,4);break;
    case 'hall':steps(k,2.453,.361,pi,5);break;
    case 'child':
      telephone(k);
      schoolSlate(k,r);
      notices(k,r,'south',2.107);
      k.wall(r,'west',2.691,2.403,()=>{
        for(const x of [0,2.367]) k.beam('iron',brass,x,x?.027:0,-.008,x,x?.027:0,.036,.009);
        k.line('linen',faded,[[0,0,0],[.56,-.156,0],[1.228,-.212,0],[1.893,-.122,0],[2.367,.027,0]],.005);
        for(let i=0;i<7;i++) {
          const a=.147+.349*i,y=.009-.216*Math.sin(pi*a/2.367);
          k.drape([0x975234,0xb68436,0x476057][i%3],5,3,(u,v)=>[a+(u-.5)*.278*(1-v),y-v*.372,.013+.026*Math.sin(v*4+u*6)],'linen',.28,.37);
        }
      },.02);
      for(let i=0;i<8;i++) {
        const x=3.802+k.rand()*.417,z=3.908+k.rand()*.841;
        k.box('trim',[0x90513b,0x426a6b,0xd0a344][i%3],x,.059,z,.081,.097,.092,0,pi*k.rand());
      }
      break;
  }
}
