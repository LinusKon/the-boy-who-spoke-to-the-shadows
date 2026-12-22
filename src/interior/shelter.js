import {folded,rag} from './belongings.js';
import {stack} from './haystack.js';
import {barnDetails} from './stable.js';
import {slidingDoors} from './shutters.js';
import {hem,slot,stop} from './cover.js';
import {creases,crumple,drift,gather} from './form.js';
import {smooth} from '../rules.js';

const pi=Math.PI, brass=0xbd9054, walnut=0x764929, honey=0xb68653;

function refuge(k,id,name,kind,x,eyeY,eyeZ,entryZ,lean=0,turn=0) {
  const entry=k.point(x,0,entryZ), eye=k.point(x+lean,eyeY,eyeZ);
  const yaw=Math.atan2(-k.frame.elements[8],-k.frame.elements[10])+turn;
  const hide={id:`${k.house}.${id}`,name,kind,entry,eye,yaw};
  k.space.hides.push(hide);
  return hide;
}

// Both the dining room cabinet and the sliding wardrobes share the carcass.
export function wardrobe(k,id,south,china=false) {
  const w=1.82,d=.724,h=2.21,x=w/2,wood=china?0xbfa77b:walnut;
  k.at(south?w:0,0,south?d:0,south?pi:0,()=>{
    k.shade(x,.42,2.89,1.52);
    k.block(x,h/2,d/2,w,h,d,false);
    for(const s of [-1,1]) {
      for(const z of [.089,d-.09]) {
        k.cyl('oak',wood,x+s*.779,.103,z,.052,.202,1.47,8);
        k.ball('oak',wood,x+s*.779,.073,z,.153,.119,.153);
      }
      k.box('oak',wood,x+s*(x-.04),h/2+.062,d/2,.089,h-.13,d);
      k.block(x+s*(x-.04),h/2,d/2,.089,h,d);
    }
    k.box('oak',0x533a24,x,h/2+.05,.036,w-.134,h-.1,.062);
    k.block(x,h/2,.036,w,h,.068);
    for(const y of [.207,h-.054,h+.023]) k.box('oak',wood,x,y,d/2,w+.113,.088,d+.104);
    for(const y of [.261,h-.128,h+.082]) k.box('oak',honey,x,y,d/2,w+.045,.033,d+.047);
    if(china)for(const s of [-1,1]) {
      const leaf=x+s*.449;
      for(const y of [.304,1.001,h-.203]) k.box('oak',wood,leaf,y,d,.773,.094,.057);
      for(const a of [-1,1])k.box('oak',wood,leaf+a*.346,1.151,d,.078,1.781,.064);
      for(const [y,height] of [[.642,.568],[1.506,.908]]) {
        if(y>1) k.panel('glass',0x937f4a,leaf,y,d,.645,height);
        else {
          k.box('oak',wood,leaf,y,d-.008,.627,height,.028);
          k.box('oak',0xd4b686,leaf,y,d+.006,.547,height-.085,.027);
        }
        for(const a of [-1,1]) {
          k.box('oak',honey,leaf+a*.306,y,d+.036,.018,height,.019);
          k.box('oak',honey,leaf,y+a*(height/2-.007),d+.036,.613,.016,.02);
        }
      }
      k.block(leaf,1.11,d,.77,.87,.047);
      k.box('iron',0x724f2f,x+s*.097,1.033,d+.049,.072,.199,.021);
      k.ball('iron',brass,x+s*.097,1.053,d+.082,.065);
      k.ball('iron',0x231911,x+s*.097,.981,d+.064,.014,.021,.011);
    }
    if(china) {
      for(let i=0;i<3;i++) {
        const y=1.051+i*.302;
        k.box('oak',honey,x,y,.354,w-.16,.033,.618);
        for(let j=0;j<6;j++) {
          const a=.286+.242*j;
          if(i===0) for(let t=0;t<4;t++) k.cyl('enamel',0xe9e1c9,a,y+.039+t*.026,.52,.094,.034,1.17);
          else {
            k.cyl('enamel',j%2?0xe7d9bc:0x627e7e,a,y+.09,.461,.067,.155,1.17);
            k.cyl('enamel',0xc39a43,a,y+.15,.461,.079,.012);
          }
        }
      }
    } else {
      k.beam('iron',brass,.12,1.888,.31,w-.12,1.888,.31,.024);
      for(let i=0;i<6;i++) {
        const a=i<3?.184+i*.143:w-.184-(i-3)*.143;
        k.line('iron',brass,[[a,1.88,.31],[a,1.76,.31],[a,1.62,.126],[a,1.62,.556],[a,1.76,.31]],.009);
        k.drape([0x394345,0x826b4a,0xc1a586][i%3],12,9,(u,v)=>[a+.036*Math.sin(u*18+v),1.702-v*(1.266-i%3*.087)-.205*Math.abs(u-.5),.113+u*.448]);
      }
      // Look past the jamb towards the bedroom threshold, not into the facing wall.
      const look=k.house==='mill'?-.405:south?-.259:id==='linen.cupboard1'?-.18:0;
      const hide=refuge(k,id,'Wardrobe','closet',x,1.337,d-.177,d+.59,-.177*Math.tan(look),look);
      k.detail(()=>slidingDoors(k,hide,x,d));
    }
  });
}

// How each of them left the bed. lip: head end of the covers, how far they are
// thrown back, and from which side to which. hang: length left and right.
// Pulls: [x0,z0,x1,z1,height,radius] in metres, see creases().
const dressing={
  // Someone got up on the lamp side and never came back.
  farm:{quilt:0xb1a28b,sheet:0xe9dcc0,lip:[.63,.27,.3,.95],band:.2,hang:[.53,.45],seed:3.1,
    rumpled:1,pulls:[[1.72,.98,.86,1.56,.046,.045],[1.8,1.16,1.12,2.02,.041,.05],[1.79,1.43,1.21,1.71,.029,-.04],[.05,1.94,.79,1.52,.033,-.05],[1.79,1.9,1.31,1.38,.027,.045]],
    slept:[[1.33,.62,1.24,1.14,.014,.04],[1.7,.42,1.05,.84,.012,.035],[1.05,.71,1.62,1.02,.011,-.04]],
    stripes:[[1.93,.028,0xe3d8ba],[1.986,.074,0xe3d8ba]],
    pillows:[{x:.46,z:.372,yaw:.07,w:.76,d:.47,h:.172,dent:[-.12,.08,.024],trim:0xb9a680},
      {x:1.345,z:.425,yaw:-.21,w:.75,d:.46,h:.158,dent:[.09,.02,.083],trim:0xb9a680}]},
  // Made by habit, corners and all, with the spare blankets left on top.
  white:{quilt:0xc29883,sheet:0xeee3ca,lip:[.69,.022,1,0],band:.235,hang:[.47,.5],seed:11.7,
    rumpled:.34,pulls:[[.02,1.31,.74,1.09,.017,.045],[1.82,1.89,1.31,1.77,.021,-.045],[.5,2.09,.83,1.78,.019,.04],[1.81,1.12,1.52,1.72,.014,.04]],
    slept:[],stripes:[[1.955,.088,0xe3d8ba]],
    pillows:[{x:.47,z:.29,yaw:-.03,w:.74,d:.47,h:.165,lean:.52,up:.105,dent:[.1,.12,.018],flange:0x9daba3},
      {x:1.38,z:.345,yaw:.13,w:.73,d:.46,h:.176,lean:.21,up:.036,dent:[-.05,-.1,.034],flange:0x9daba3}]},
  // One man, one pillow in use, a heavy blanket hauled across to the wall side.
  mill:{quilt:0x767d64,sheet:0xcfc6ad,lip:[.67,.3,.62,.04],band:.115,hang:[.38,.57],seed:23.4,
    rumpled:1.2,pulls:[[.06,1.15,1.03,1.45,.049,.05],[.13,1.42,1.14,1.79,.045,-.055],[.92,.92,1.52,1.21,.027,.045],[1.78,1.31,1.02,1.98,.035,.055],[.04,1.87,.63,2.0,.029,.045]],
    slept:[[.51,.63,.72,1.09,.015,.045],[.14,.47,.8,.86,.013,.04]],
    stripes:[[1.8,.022,0x33413b],[1.846,.022,0x33413b],[1.892,.05,0xb79a61]],
    pillows:[{x:.61,z:.41,yaw:.29,w:.71,d:.45,h:.139,dent:[-.04,.05,.072],mat:'ticking',color:0xe2d6bd},
      {x:1.42,z:.34,yaw:-.09,w:.74,d:.44,h:.168,lean:.11,up:.012,dent:[.2,-.1,.022],trim:0x7c7355}]},
  // The covers are flung open towards the room. The hollow is still there.
  child:{quilt:0x657e86,sheet:0xe6dcc5,lip:[.64,.38,.72,.03],band:.17,hang:[.35,.5],seed:37.9,
    rumpled:1.05,pulls:[[.05,1.42,.71,1.64,.042,.045],[.04,1.56,.52,2.02,.036,-.045],[.99,1.29,.44,1.86,.027,.04],[.98,.83,.72,1.27,.021,.035]],
    slept:[[.54,.63,.41,1.17,.014,.04],[.24,.55,.62,.93,.012,-.035]],
    stripes:[[1.95,.021,0xe3d8ba],[2.0,.05,0x9a5443]],
    pillows:[{x:.505,z:.405,yaw:.16,w:.7,d:.44,h:.151,dent:[.03,.06,.088],trim:0x9a5443}]},
};

// Two panels meet at a seam a third of the way up. The corners stay flat and
// pucker, the feathers have moved away from where a head was.
function pillow(k,seed,{x,z,yaw,w,d,h,dent,lean=0,up=0,mat='linen',color=0xf4e8d0,trim,flange}) {
  k.at(x,.667+up,z,yaw,()=>{
    const [da,db,deep]=dent;
    // The seam rests on the sheet at the empty corners and rides up between them.
    const sit=(a,b)=>h*(.06+.2*(1-Math.abs(a*b)**1.7));
    const ear=(a,b)=>[w/2*a*(1-.075*(1-b*b)-.016*drift(b*1.7,seed)),d/2*b*(1-.1*(1-a*a)-.022*drift(a*1.9,seed+5))];
    const loft=(a,b)=>Math.max(0,(1-a**4)*(1-b**4))**.52;
    const radial=(a,b)=>{
      const i=a<0?-1:1,j=b<0?-1:1,p=i-a,q=j-b,r=Math.hypot(p,q);
      return Math.sin(11*Math.atan2(Math.abs(q),Math.abs(p))+seed*i+j)*Math.exp(-2.3*r)*Math.min(1,3*r);
    };
    const top=(u,v)=>{
      const a=2*u-1,b=2*v-1,full=loft(a,b),[px,pz]=ear(a,b);
      const head=Math.exp(-4.6*(a-da)**2-5.4*(b-db)**2);
      const seam=gather(a*2.7+seed,seed)*b**6+gather(b*1.9-seed,seed)*a**6;
      const slack=creases(a*w/2,b*d/2,[[da*w,db*d,.31*w,.36*d,.011,.03],[da*w,db*d,-.38*w,.27*d,.013,-.034],[da*w,db*d,-.24*w,-.42*d,.009,.03],[da*w,db*d,.41*w,-.23*d,.01,-.028]]);
      const seat=sit(a,b),y=seat+(h-seat)*full*(1+.13*drift(a*1.6+seed,b*1.8))-deep*head*full+(.017*radial(a,b)+.006*seam)*Math.min(1,full*3)+slack*full;
      return [px,y,pz,.7+.3*smooth(0,.55,full)-2.1*deep*head+.1*radial(a,b)];
    };
    k.drape(color,38,26,top,mat,w,d);
    k.drape(color,14,10,(u,v)=>{
      const a=1-2*u,b=2*v-1,[px,pz]=ear(a,b);
      return [px,sit(a,b)*(1-loft(a,b)),pz,.6];
    },mat,w,d);
    const round=(t,out=0)=>{
      const side=Math.floor(t*4)%4,s=2*(t*4%1)-1;
      const [a,b]=[[s,1],[1,-s],[-s,-1],[-1,s]][side], p=top((a+1)/2,(b+1)/2);
      return [p[0]*(1+out*2/w),p[1]-.18*out+.09*out*Math.sin(29*t*(1+.1*side)+seed),p[2]*(1+out*2/d)];
    };
    if(trim) for(let i=0;i<4;i++) {
      const line=[];
      for(let j=0;j<=9;j++) line.push(round((i+Math.min(.9999,j/9))/4));
      k.line('linen',trim,line,.0042);
    }
    // A flat Oxford border, or the open end of a plain slip with its wide hem.
    if(flange) {
      k.drape(color,64,2,(u,v)=>round(Math.min(.9999,u),.034*v),mat,2.4,.034);
      k.drape(flange,64,1,(u,v)=>{const p=round(Math.min(.9999,u),.006+.004*v);p[1]+=.0022;return p;},mat,2.4,.004);
    } else {
      const end=da>0?-1:1;
      const cuff=(u,v)=>{
        const b=Math.cos(2*pi*u),s=end*Math.sin(2*pi*u),p=top((end+1)/2,(b+1)/2);
        return [p[0]+end*(v*.058-.004),p[1]+s*(.004+.017*v)*(1+.4*drift(b*2.1,seed))-.013*v,p[2]*(1+.02*v),s<0?.62:1];
      };
      k.drape(color,22,3,cuff,mat,.9,.058);
      k.drape(trim??0x73644f,22,1,(u,v)=>{const p=cuff(u,.2+.07*v);p[1]+=end*Math.sin(2*pi*u)*.0018;return p;},'linen',.9,.004);
    }
  },lean);
}

const brim=.045, quarter=brim*pi/2, footEnd=2.118;
// Over the edge of the mattress: distance out, and down, for a length of cloth.
function over(d) {
  if(d<=0) return [0,0,0];
  const a=Math.min(1,d/quarter)*pi/2;
  return [brim*Math.sin(a),brim*(1-Math.cos(a))+Math.max(0,d-quarter),a];
}
const fallen=(t,length)=>t<.34?quarter*t/.34:quarter+(length-quarter)*(t-.34)/.66;

function covers(k,w,look) {
  const {quilt,sheet,lip,band,hang,seed,rumpled,pulls,slept,stripes}=look;
  // Weight drags from the foot corners along both sides, in (z, drop).
  const drag=[[2.06,.03,1.31,.4,.034,.045],[2.02,.02,1.66,.48,.029,-.04],[1.12,.02,1.51,.36,.021,.04]];
  const lipAt=x=>lip[0]+lip[1]*smooth(lip[2],lip[3],x/w)+.013*drift(x*3.1,seed+2);
  // Metres across, the overhang on both sides included. Samples crowd the edge.
  const across=(u,left,right)=>{
    const i=u*108;
    return i<14?-fallen(1-i/14,left):i>94?w+fallen((i-94)/14,right):(i-14)/80*w;
  };
  const lay=(level,folds,body,s,z,lift)=>{
    const side=s<0?-1:1,x=Math.min(w,Math.max(0,s)),d=Math.max(-s,s-w,0);
    const [out,down,turn]=over(d),free=1-smooth(1.9,footEnd,z);
    const slack=smooth(.05,.33,d)*free,pleat=gather(z*3.1,seed+17*side);
    const near=Math.min(x,w-x);
    // Crossing folds share the cloth there is. They don't pile up into a peak.
    const gathered=body*.031*crumple(x*2.6,z*2.4,seed)+creases(x,z,folds);
    const rise=(.043*Math.tanh(gathered/.043)+body*(.012*drift(x*1.9+seed,z*1.7)-.008)-.009*Math.exp(-near/.07))*smooth(2.1,1.97,z);
    return [x+side*(out+lift*Math.sin(turn)+slack*(.024+.031*pleat+.011*drift(z*4.3,d*5+seed)+creases(z,d,drag))),
      level+rise*(1-smooth(0,.12,d))-down+lift*Math.cos(turn),
      z+slack*.05*drift(z*1.6+3,seed+side),
      1-.5*slack*Math.max(0,-pleat)+Math.max(-.2,Math.min(.07,rise*6))*(1-smooth(0,.12,d))];
  };
  const top=(s,z,lift=0)=>lay(.712,pulls,rumpled,s,z,lift);
  const linen=(s,z,lift=0)=>lay(.664,slept,.34,s,z,lift);
  const length=(z,side)=>{
    const own=hang[side<0?0:1]+.045*drift(z*1.9,seed+9*side)+.021*gather(z*3.1,seed+17*side);
    return own+(.53-own)*smooth(1.72,footEnd,z);
  };
  const end=lipAt(lip[2]<lip[3]?w:0)+.14;
  k.drape(sheet,108,30,(u,v)=>{
    const z=.17+(end-.17)*v;
    return linen(across(u,.15+.03*drift(z*3,seed),.15-.03*drift(z*2.6,seed)),z);
  },'linen',w+.3,end-.17);
  const spread=(u,v)=>{
    const rough=across(u,.5,.5),from=lipAt(Math.min(w,Math.max(0,rough))),z=from+(footEnd-from)*v;
    return top(across(u,length(z,-1),length(z,1)),z);
  };
  k.drape(quilt,108,62,spread,'linen',w+1,1.45);
  for(const [z0,wide,color] of stripes) k.drape(color,108,3,(u,v)=>{
    const z=z0+wide*v;return top(across(u,length(z,-1)-.003,length(z,1)-.003),z,.0035);
  },'linen',w+1,wide);
  // Sheet and blanket turned over together, round a soft edge, back onto the bed.
  k.drape(sheet,108,15,(u,v)=>{
    const s=across(u,.21+.03*drift(seed,1),.17),x=Math.min(w,Math.max(0,s)),from=lipAt(x);
    if(v<.34) {
      const a=pi*(v/.34-.5),p=top(s,from+.023-.023*Math.cos(a),-.012+.023*Math.sin(a));
      p[3]*=.55+.45*smooth(-1.5,.4,a);return p;
    }
    const t=(v-.34)/.66,wide=band*(1+.23*drift(x*2.3+seed,4));
    return top(s,from+.023+t*wide,.011-.006*t**3+.007*Math.sin(pi*t)*(1+drift(x*4.1,seed+t)));
  },'linen',w+.4,band+.08);
  // The foot. A full quarter turn at each corner takes up the spare cloth.
  k.drape(quilt,60,14,(u,v)=>{
    const c=.2*u+.8*(.5-.5*Math.cos(pi*u)),x=c*w,t=Math.abs(2*c-1),sign=c<.5?-1:1;
    const [out,down]=over(fallen(v,.53-(.142+.016*drift(x*2.9,seed+31))*(1-t**6)));
    const turn=pi/2*smooth(.11,0,Math.min(x,w-x)),slack=smooth(.05,.36,down),pleat=gather(x*3.2,seed+41);
    const reach=out+slack*((.014+.023*pleat)*Math.cos(turn)+.052*Math.sin(2*turn));
    return [x+sign*reach*Math.sin(turn),.712-down,footEnd+reach*Math.cos(turn),1-.46*slack*Math.max(0,-pleat*Math.cos(turn))];
  },'linen',w+.2,.5);
  return {top,fall:t=>w+fallen(t,.47)};
}

const knob=[[.031,0],[.038,.007],[.036,.014],[.027,.022],[.034,.033],[.052,.05],[.059,.071],[.054,.092],[.037,.11],[.015,.118],[0,.119]];
export function bed(k,id,single) {
  const w=single?1.04:1.83,x=w/2, look=dressing[single?'child':k.house], quilt=look.quilt;
  k.shade(x,1.08,w+1.045,3.12);
  k.block(x,.335,1.08,w,.67,2.16,false);
  k.block(x,.531,1.08,w,.321,2.16);
  for(const side of [-1,1]) {
    const px=x+side*(x-.051);
    for(const z of [.075,2.075]) {
      const h=z<1?1.14:.578;
      k.box('oak',walnut,px,h/2,z,.084,h,.084);
      k.turned('oak',honey,px,h,z,knob,1,1,16);
    }
    k.box('oak',walnut,px,.416,1.08,.081,.144,2.034);
  }
  k.box('oak',walnut,x,.696,.078,w-.135,.614,.083);
  k.box('oak',honey,x,.74,.128,w-.265,.431,.035);
  k.box('oak',walnut,x,.398,2.078,w-.127,.133,.091);
  k.soft('linen',0xd6c9a9,x,.54,1.09,w-.057,.223,1.914);
  k.soft('linen',quilt,x,.634,1.64,w-.017,.079,.86);
  const {top,fall}=covers(k,w,look);
  look.pillows.forEach((p,i)=>pillow(k,look.seed+i*5.3,p));
  if(single) {
    k.at(.442,top(.442,1.279)[1]+.032,1.279,-.244,()=>{
      for(const s of [-1,1]) {
        k.box('linen',0x643629,s*.1,0,0,.207,.023,.271,0,0,s*.139);
        k.at(s*.098,.017,0,0,()=>k.panel('print',0xeee0bb,0,0,0,.191,.249,0,-pi/2,s===1?7:6),0,s*.139);
      }
    });
  } else {
    if(k.house==='mill') {
      // A throw slides off the lamp side, taking the shape of what is under it.
      const throwOver=(t,v,lift=0)=>{
        const u=1-t;
        const s=v<.5?w-.71+1.42*v+.05*drift(u*3.3,70)*(1-2*v):fall(2*v-1)+.04*(v-.5)*gather(u*3.4,61);
        const pleat=gather(u*3.4+.5*v,61),p=top(s,1.07+.59*u+.09*v*v+.02*drift(v*4,60+u),.02+lift+.017*(1+pleat)*Math.min(1,.3+v)+.021*crumple(u*2.1,v*2.7,66));
        p[3]*=1-.3*Math.max(0,-pleat);return p;
      };
      k.drape(0x657877,32,44,throwOver,'linen',.59,1.18);
      for(const t of [.925,.957]) k.drape(0xa99568,32,2,(u,v)=>throwOver(u,t+.014*v,.003),'linen',.59,.016);
      k.soft('leather',0x724438,.651,.785,.986,.306,.104,.297,0,-.171);
      k.cyl('leather',0x573421,.651,.828,.986,.157,.097,.799,17);
      k.cyl('leather',0x463628,.651,.797,.986,.241,.033,1,24);
    } else if(k.house==='white') {
      for(const [dx,y,dz,yaw,a,b,c] of [[0,.722,0,.05,.641,.522,0x9e9276],[-.021,.785,.017,-.09,.587,.489,0xc8c7b3],[.034,.848,-.026,.21,.531,.437,0xb18371]])
        k.at(1.159+dx,y,1.392+dz,yaw,()=>folded(k,0,0,0,a,b,c));
      rag(k,.157,.729,2.204,.549,.491,.471,0xc0cdce);
    } else {
      // His cardigan, dropped where he stood. The sleeve trails towards the lamp.
      const heap=[[.1,.1,.52,.41,.044,.027],[.56,.07,.17,.5,.047,-.03],[.31,.02,.36,.55,.033,.024]];
      k.drape(0x9a7f5f,42,38,(u,v)=>{
        const a=2*u-1,b=2*v-1,full=Math.max(0,(1-a**4)*(1-b**4))**.6;
        const px=.23+.57*u+.05*drift(v*3.1,7)+.035*drift(v*7,2),pz=1.29+.55*v+.055*drift(u*2.7,9)+.12*u;
        const ridge=crumple(u*3.4,v*3.1,8.2);
        const rise=.007+full*(.021+.019*drift(u*2.3,v*2.1)+.062*ridge+creases(.6*u,.55*v,heap)),p=top(px,pz);
        return [px,p[1]+rise,pz,.5+.5*smooth(.004,.066,rise-.011)];
      },'linen',.61,.57);
      k.drape(0x9a7f5f,8,24,(u,v)=>{
        const a=1-2*u,t=v*1.7,cx=.69+.41*v+.05*Math.sin(3*t),cz=1.41+.27*v+.11*Math.sin(2.4*v);
        const px=cx-.31*a*.17,pz=cz+a*.062*(1-.22*v),p=top(px,pz);
        return [px,p[1]+.005+(.036+.015*gather(v*5.2,5))*(1-a*a)*(1-.35*v),pz,.7+.3*(1-a*a)];
      },'linen',.15,.55);
      k.panel('print',0xf8e8c4,1.246,top(1.246,1.193)[1]+.011,1.193,.21,.284,-.389,-pi/2,6);
    }
    k.soft('linen',0x492f21,.343,.072,1.38,.111,.136,.294,0,-.29);
    const turn=k.house==='farm'?.572:.834;
    const hide=refuge(k,id,'Under the bed','bed',x,.176,1.814,2.676,0,turn);
    // An inner dust ruffle hangs below the quilt. A tugged-up section reveals
    // the threshold at an angle. The curled rug edge closes the gap below.
    const z=2.123,peek=x+(z-1.814)*Math.tan(turn);
    for(const s of [-1,1]) {
      k.drape(0x87765f,49,5,(u,v)=>[x+s*(x-.024+.016*Math.sin(u*79+v)),.434-v*.421,.043+2.108*u],'linen',2.108,.42);
      stop(k,x+s*(x-.024),.2,1.08,.026,.4,2.08);
    }
    k.drape(0x998266,36,5,(u,v)=>[w*u,.42-v*.409,.082+.022*Math.cos(u*46+v)],'linen',w,.42);
    stop(k,x,.2,.082,w,.4,.023);
    hem(k,quilt,w,.377,(u,v)=>{
      const a=u*w, pinch=1/(1+((a-peek)/.169)**8);
      return [a,.404-v*(.385-.229*pinch+.008*Math.sin(28*a)),z+.017*Math.sin(a*45+1.24*v)-.011*v*pinch];
    });
    k.drape(0x846450,42,9,(u,v)=>{
      const a=v*pi;
      return [w*u,.014+.105*Math.sin(a)+.008*Math.sin(26*u),2.126-.089*Math.cos(a)];
    },'ticking',w,.291);
    slot(k,hide,peek,.176,z,.29,.102,0,w,0,.39);
  }
}

export function hay(k,id,hide) {
  const x=.775;
  k.shade(x,.547,2.62,1.947);
  const count=hide?2:k.rand()>.48?2:1;
  k.block(x,count*.36,.525,1.55,count*.72,1.05,!hide);
  const room=hide?id.split('.')[0]:null;
  stack(k,count,room);
  if(!hide) return;
  barnDetails(k,room);
  k.block(x,.351,.525,1.55,.703,1.05);
  k.block(x,1.239,.525,1.55,.465,1.05);
  const spot=refuge(k,id,'Haystack','hay',x,.851,.812,1.64);
  slot(k,spot,x,.851,1.044,.148,.084,0,1.55,.698,1.01,.034);
  stop(k,x,.851,.369,1.55,.314,.099);
  for(const s of [-1,1])stop(k,x+s*.534,.851,.713,.48,.314,.641);
}
