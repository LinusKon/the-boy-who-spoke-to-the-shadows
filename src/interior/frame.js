import {woodfall} from './woodfall.js';
import {wallDepth} from './kit.js';

const pi=Math.PI;
const milk=0xf1e4c7, dark=0x5e3924, pine=0xb48457, bronze=0xa67946, steel=0x665446;
const paint={farm:0xfff8eb, white:0xd6e4db, mill:0xb0c3be, barn:0xb69c79};
// From top to bottom: limewash, painted dado and the moulding on its lip.
const interior={
  farm:[0xd7c9ad,0x8fa99a,0x9eaf9e], upper:[0xb2c0b9,0x8e9b97,0x9ea59b],
  white:[0xcad3c6,0xa3b8b5,0xb1c5bf], mill:[0xa1b9bd,0x677f85,0x7a908e],
};

export function flooring(k, plan, upper, rise) {
  const {space,house,base}=k, {rooms,stair}=plan;
  const barn=house==='barn';
  for(const r of rooms) {
    const {x,z,w,d,id,name}=r, nw=k.point(x,0,z);
    space.rooms.push({id:`${house}.${id}`,name,house,x0:nw.x,y0:base,z0:nw.z,x1:nw.x+w,y1:base+rise,z1:nw.z+d});
    const tile=id==='bath'||id==='wash';
    const earth=barn&&!upper;
    const surface=tile?'tile':earth?'hay':'wood';
    function slab(a,b,u,v) {
      const corner=k.point(a,0,b);
      space.floor(corner.x,corner.z,corner.x+u,corner.z+v,base,surface);
      k.box(tile?'tile':earth?'earth':'boards',tile?0xa0beb5:0xfff7ea,a+u/2,-.074,b+v/2,u,.148,v);
      for(const s of [-1,1]) {
        k.shade(a+u/2,b+v/2+s*v/2,u*1.48,.86,.005);
        k.shade(a+u/2+s*u/2,b+v/2,.86,v*1.48,.005);
      }
    }
    if (upper && stair.room===id) {
      const a=stair.x,b=stair.z,c=a+stair.w,e=b+stair.d;
      slab(x,z,a-x,d);slab(c,z,x+w-c,d);slab(a,z,stair.w,b-z);slab(a,e,stair.w,z+d-e);
    } else slab(x,z,w,d);
    if(!barn && (upper||!stair)) {
      k.detail(()=>k.box('trim',0xcbbfa9,x+w/2,rise-.056,z+d/2,w,.105,d));
      for(let a=1;a<w;a+=1.48) k.box('oak',0x91806a,x+a,rise-.125,z+d/2,.095,.13,d);
    }
    if (barn && !upper) {
      for(let i=0;i<150;i++) {
        const a=x+.1+k.rand()*(w-.2),b=z+.1+k.rand()*(d-.2);
        k.panel('straw',i%3?0xd7b674:0x875d31,a,.006+k.rand()*.004,b,.07+k.rand()*.19,.008,k.rand()*pi,-pi/2);
      }
    }
  }
}

const baluster=[[.025,0],[.025,.106],[.019,.12],[.014,.28],[.023,.375],[.024,.405],
  [.015,.431],[.017,.579],[.025,.591],[.021,.634],[.014,.69],[.022,.736]];
const finial=[[.062,0],[.065,.017],[.042,.035],[.038,.048],[.052,.068],[.063,.1],[.051,.136],[.027,.154],[0,.159]];
function flight(k,s,rise) {
  const {x,z,w,d}=s, a=k.point(x,0,z), barn=k.house==='barn';
  const count=barn?18:15, run=d/count, step=rise/count;
  k.space.ramp(a.x,a.z,a.x+w,a.z+d,k.base+rise,k.base,'wood');
  for(let i=0;i<count;i++) {
    const y=rise-step*i, b=z+i*run;
    k.box('oak',pine,x+w/2,y-.026,b+run/2,w,.052,run+.028);
    if(barn) k.box('oak',dark,x+w/2,y-.031,b+run+.011,w,.063,.024);
    else {
      k.eased('oak',i%4===1?0xb58458:0x99653d,x+w/2,y-.028,b+run+.011,w,.056,.047,.012);
      k.box('oak',i%5===3?0xcdbea6:0xf1e2c3,x+w/2,y-step/2,b+run-.019,w,step,.042);
      k.detail(()=>{
        k.box('oak',0x815438,x+w/2,y-.065,b+run-.004,w,.029,.034);
        for(const side of [-1,1]) {
          const peg=x+w/2+side*(w/2-.107);
          k.cyl('iron',steel,peg,y+.001,b+run-.023,.006,.004,1,5);
          k.shade(peg,b+run*.44,.342,run*1.36,y+.002);
        }
      });
    }
    k.shade(x+w/2,b+run*.38,w*.88,run*.86,y+.003);
  }
  for(const side of [-1,1]) {
    const x0=x+w/2+side*(w/2+.012);
    k.block(x0,rise*.54,z+d/2,.077,rise*1.08,d);
    k.beam('oak',dark,x0,rise-.105,z,x0,-.105,z+d,.157,true);
    for(let i=0;i<=count;i++) {
      const y=rise-step*i,b=z+run*i;
      const end=i===0||i===count;
      if(barn) {
        k.box('oak',end?dark:pine,x0,y+.41,b,end?.114:.042,1.12,end?.114:.042);
        if(end) k.ball('oak',pine,x0,y+1.03,b,.137);
      } else if(end) {
        k.eased('oak',0x8c5a3c,x0,y+.41,b,.126,1.12,.126,.008);
        k.turned('oak',pine,x0,y+.972,b,finial,1,1,12);
        k.detail(()=>{
          for(const h of [.181,.814,.958]) k.box('oak',0xc38c56,x0,y+h,b,.149,.037,.149);
          k.box('oak',0x75462f,x0,y+.89,b,.141,.098,.141);
        });
      } else {
        k.box('oak',milk,x0,y+.079,b,.049,.401,.049);
        k.turned('oak',i%6?milk:0xd3c5a8,x0,y+.235,b,baluster,1,1,6);
      }
      if(i%3===0) k.box('oak',pine,x0,rise+.454,b,.072,.94,.072);
    }
    if(barn) k.beam('oak',pine,x0,rise+.96,z,x0,.96,z+d,.092,true);
    else k.eased('oak',0xab754e,x0,rise*.5+.96,z+d/2,.088,.081,Math.hypot(rise,d),.021,Math.atan2(rise,d));
    k.box('oak',pine,x0,rise+.94,z+d/2,.086,.09,d+.09);
    k.box('oak',dark,x0,rise+.16,z+d/2,.062,.07,d);
    k.block(x0,rise+.475,z+d/2,.075,.95,d,false);
  }
  for(const h of [.16,.94]) k.box('oak',pine,x+w/2,rise+h,z+d,w,.079,.078);
  for(let i=0;i<=6;i++) k.box('oak',dark,x+w*i/6,rise+.48,z+d,.045,.9,.045);
  k.block(x+w/2,rise+.47,z+d,w,.94,.06,false);
  k.space.rattles.push({x:a.x+w/2,y:a.y+step*2.5,z:a.z+d-run*2.5,radius:.57,kind:'board'});
}

function leaf(k,width,height,side,screen) {
  const barn=k.house==='barn', color=barn?pine:screen?milk:0xb39970;
  const mid=side*width/2, finish=barn?'oak':'trim';
  for(const i of [.065,width-.065]) k.box(finish,color,side*i,height/2,0,.123,height,.063);
  for(const y of [.086,.86,height-.067]) k.box(finish,color,mid,y,0,width-.16,.131,.068);
  if (screen) {
    k.panel('glass',0x677264,mid,height/2,0,width-.21,height-.21);
    for(let i=.14;i<width-.12;i+=.032) k.box('iron',steel,side*i,height/2,0,.0015,height-.19,.0015);
    for(let i=.14;i<height-.12;i+=.032) k.box('iron',steel,mid,i,0,width-.18,.0013,.0015);
    k.box('trim',milk,mid,.481,0,width-.16,.052,.06);
  } else if(barn) {
    k.box('barn',0xfbf4dc,mid,height/2,0,width-.18,height-.15,.05);
    for(const sign of [-1,1]) {
      k.beam('oak',pine,side*.094,.17,.06*sign,side*(width-.094),height-.12,.06*sign,.082,true);
      for(const y of [.18,height-.18]) {
        k.box('iron',steel,side*.25,y,.05*sign,.49,.07,.023);
        for(let j=1;j<5;j++) k.ball('iron',bronze,side*.1*j,y,.068*sign,.031);
      }
    }
  } else {
    for(const [bottom,top] of [[.14,.81],[.913,height-.11]]) {
      const h=top-bottom;
      k.box(finish,0x705239,mid,bottom+h/2,0,width-.2,h,.032);
      for(const sign of [-1,1]) {
        const a=mid+sign*width*.19;
        k.box(finish,color,a,bottom+h/2,0,width*.31,h-.11,.044);
        k.box(finish,color,mid,bottom+h/2,0,.067,h,.054);
        for(const s of [-1,1]) {
          k.box(finish,pine,a+s*width*.157,bottom+h/2,0,.014,h-.084,.059);
          k.box(finish,pine,a,bottom+h/2+s*(h/2-.044),0,width*.318,.016,.059);
        }
      }
    }
  }
  latch(k,width,side);
  hinges(k,height,side);
}

function latch(k,width,side) {
  for(const sign of [-1,1]) {
    const end=side*(width-.075);
    k.box('iron',steel,end,.926,.041*sign,.076,.207,.017);
    k.ball('iron',0xc39356,end,.973,.099*sign,.078,.072,.087);
    k.ball('iron',bronze,end,.973,.059*sign,.067,.067,.029);
    k.ball('iron',0x1c160e,end,.878,.051*sign,.014,.033,.011);
  }
}

function hinges(k,height,side) {
  for(const sign of [-1,1]) {
    for(const y of [.215,height-.22]) {
      k.cyl('iron',steel,side*.014,y,.043*sign,.016,.134,1,8);
      k.box('iron',steel,side*.047,y,.037*sign,.083,.114,.009);
      for(const h of [-.031,.031]) k.ball('iron',bronze,side*.062,y+h,.044*sign,.013);
      for(const h of [-.06,.06]) k.cyl('iron',bronze,side*.014,y+h,.043*sign,.019,.014,1,8);
    }
  }
}

function door(k,d,rise) {
  const barn=k.house==='barn', gate=d.width>=3, stall=d.a.startsWith('box');
  const external=d.b.startsWith('@'), screen=external&&k.house==='farm'&&d.a==='kitchen';
  const pivot=external||stall||['bath','linen','bed','child','net','wash'].includes(d.b)||d.a==='bath';
  const height=gate?rise-.18:stall?1.28:2.25;
  const backDoor=external&&((k.house==='white'&&d.a==='kitchen')||d.a==='net');
  const open=gate||screen||backDoor||d.b==='net'||d.a==='bath'||d.b==='bed'||d.a==='box1';
  const id=`${k.house}.${d.a}.${d.b}`;
  const w=d.width, color=barn?pine:milk;
  for(const x of [-.047,w+.047]) {
    k.box(barn?'oak':'trim',color,x,height/2,0,.094,height,.235);
    if(!barn) {
      k.box('trim',0xe3d6b8,x,height/2,0,.062,height,.259);
      k.box('trim',milk,x,.177,0,.119,.353,.275);
      k.box('trim',milk,x,height+.041,0,.124,.126,.28);
    }
  }
  if(!stall) k.box(barn?'oak':'trim',color,w/2,height+.054,0,w+.28,.106,.247);
  if(!barn) {
    k.box('trim',milk,w/2,height+.13,0,w+.376,.039,.301);
    const switchSide=d.axis==='x'?d.sign:-d.sign;
    k.at(w+.244,1.207,switchSide*.117,switchSide<0?pi:0,()=>{
      k.box('iron',0x554333,0,0,0,.097,.16,.036);
      k.box('enamel',0xdbc7a7,0,0,.023,.083,.143,.017);
      k.box('iron',0x574432,0,0,.037,.033,.069,.015);
      k.box('enamel',milk,0,.007,.052,.019,.041,.036,-.46);
      for(const h of [-.052,.052]) k.ball('iron',bronze,0,h,.034,.011);
    });
  }
  k.box('oak',pine,w/2,.011,0,w,.022,.24);
  if(!pivot) return;
  const box=k.block(w/2,height/2,0,w,height,.105,!screen);
  const parts=[],width=w/(gate?2:1)-.008,h=height-.036;
  // Swing the master bedroom door away from the bedside lamp.
  for(const side of gate?[1,-1]:[d.a==='landing'?-1:1]) {
    k.at(side===1?0:w,.023,0,0,()=>{
      const moving=k.cluster(id,gate?96:external?70:19,()=>leaf(k,width,h,side,screen),true);
      parts.push({moving,side,initial:moving.rotation.y});
    });
  }
  const swing=-d.sign*(d.axis==='x'?1:-1)*pi*.5;
  k.space.door({id,box,open,parts,pose(amount){
    const blow=this.brace?.blow||0, broken=this.broken;
    for(const part of parts) {
      part.moving.rotation.y=part.initial+(broken?0:swing*part.side*amount);
      if(blow||broken) part.damage??=woodfall(k,part,{w:width,h,barn,screen,gate,hinges,latch});
      part.damage?.(this,amount);
    }
  }});
}

function sash(k,w,low,high,out,barn,curtains) {
  const h=high-low,cy=low+h/2, color=barn?pine:milk;
  k.block(w/2,cy,0,w,h,.135,false);
  k.panel('glass',0xbfd4ce,w/2,cy,0,w,h);
  const trim=barn?'oak':'trim';
  for (const x of [0,w]) k.box(trim,color,x,cy,0,.093,h+.12,.219);
  for (const y of [low,high]) k.box(trim,color,w/2,y,0,w+.225,.094,.266);
  k.box(trim,color,w/2,low-.078,0,w+.043,.078,.212);
  k.box(trim,color,w/2,low-.024,.079*out,w+.283,.045,.245,-.077*out);
  k.box('iron',barn?pine:0xc7b899,w/2,high+.072,.027*out,w+.239,.019,.249);
  k.panel('streaks',0xb9a984,w/2,low-.389,.091*out,w+.112,.587,out<0?pi:0);
  if(barn) {
    for(let i=1;i<5;i++) k.box('iron',dark,w*i/5,cy,0,.023,h,.026);
    return;
  }
  k.box('oak',color,w/2,cy,0,w,.046,.092);
  for(const pos of [1/3,2/3]) k.box('oak',color,w*pos,cy,0,.024,h,.048);
  for(const pos of [.25,.75]) k.box('oak',color,w/2,low+h*pos,0,w,.025,.05);
  for(const side of [-1,1]) {
    const x=w/2+side*(w/2+.33);
    k.box('trim',0x334239,x,cy,.127*out,.47,h+.11,.053);
    for(let i=0;i<14;i++) k.box('trim',0x758979,x,low+.065+i*h/14,.167*out,.387,.11,.035,-out*.436);
    for(const s of [-1,1]) {
      k.box('trim',0x526c5b,x+s*.211,cy,.162*out,.045,h+.102,.046);
      k.box('trim',0x536d58,x,cy+s*h*.482,.164*out,.424,.121,.044);
      k.box('iron',0x504b39,x-side*.178,cy+s*h*.368,.207*out,.139,.047,.016);
      k.cyl('iron',dark,x-side*.231,cy+s*h*.368,.203*out,.019,.122);
    }
    if(curtains) {
      const knot=.571+.084*side, fall=h+.396+side*.061, spread=.51+.055*side;
      const cloth=(u,v)=>{
        const gather=Math.exp(-33*(v-knot)**2), fold=u*26.8+v*1.73+side*.95;
        return [w/2+side*(w/2+.126-u*(spread-.284*gather)+.068*Math.sin(v*3.12)+.029*Math.sin(v*6+3*u)),
          high+.092-v*fall+v*(.053*Math.sin(u*9.2+side)-.061*Math.sin(pi*u))+.015*Math.sin(fold),
          -out*(.247+(.056*Math.cos(fold)+.017*Math.cos(1.7*fold))*(1-.484*gather)+.022*Math.sin(v*6.6+side))];
      };
      const fabric=k.house==='white'?0xbccac7:k.house==='mill'?0xc2ad81:0xf6ebd5;
      k.drape(fabric,29,14,cloth,'linen',.672,fall);
      k.drape(fabric,29,2,(u,v)=>{const a=cloth(u,.948+.052*v);a[2]-=out*.004;return a;},'linen',.672,.085);
      k.drape(k.house==='mill'?0x73523a:0x9d8664,29,1,(u,v)=>{const a=cloth(u,knot+.029*v);a[2]=-out*(.291+.031*Math.sin(pi*u));return a;},'linen',.269,.057);
      for(let i=0;i<6;i++) k.cyl('iron',bronze,w/2+side*(w/2+.11-i*spread*.193),high+.094,-out*.218,.013,.071);
    }
  }
  if(curtains) {
    k.beam('iron',bronze,-.22,high+.104,-out*.211,w+.22,high+.104,-out*.211,.018);
    for(const x of [-.216,w+.216]) k.ball('varnish',pine,x,high+.104,-out*.211,.073);
    if(k.house==='white') k.drape(0xf3e7cf,37,7,(u,v)=>[-.126+u*(w+.252),high+.097-v*(.163+.047*Math.sin(u*pi)**2)+.013*Math.sin(41*u),
      -out*(.328+.036*Math.sin(u*54+v*.42))],'reticella',2,1);
  }
}

// Collect unique wall runs instead of stamping all four sides of every room. This also
// handles T junctions where bedrooms and kitchens have different dimensions.
export function frame(k,plan,place,upper,rise) {
  const runs=new Map(), barn=k.house==='barn';
  const [lime,hue,lip]=interior[upper?'upper':k.house]??[];
  function add(axis,pos,start,end) {
    const key=axis+pos;
    if(!runs.has(key)) runs.set(key,{axis,pos,start,end});
    const r=runs.get(key);
    r.start=Math.min(start,r.start); r.end=Math.max(end,r.end);
  }
  for(const {x,z,w,d} of plan.rooms) {
    for(const y of [z,z+d]) add('x',y,x,x+w);
    for(const a of [x,x+w]) add('z',a,z,z+d);
  }
  for(const {axis,pos,start,end} of runs.values()) {
    const along=axis==='x', cross=along?'z':'x', outside=pos===0||pos===(along?place.d:place.w);
    const out=(pos===0?-1:1)*(along?1:-1), color=paint[k.house];
    const cuts=plan.doors.filter(d=>d.axis===axis&&d[cross]===pos).map(d=>({a:d[axis],w:d.width,d}));
    for(const [x,z,dir] of plan.windows) {
      if(dir===axis&&(along?z:x)===pos) cuts.push({a:along?x:z,w:1.32});
    }
    cuts.sort((u,v)=>u.a-v.a);
    k.at(along?0:pos,0,along?pos:0,along?0:-pi/2,()=>{
      const stall=barn&&!outside&&!upper&&((pos===5&&!along)||(along&&pos===6));
      const top=stall?1.51:rise;
      function segment(a,b,lo,hi,left=0,right=0) {
        if (b-a<.01||hi-lo<.01) return;
        // A boarded lower wall with an open hay-feeding bay above it.
        if(barn&&!upper&&!along&&pos===9&&lo===0&&a<10) {
          if(b>10) { segment(10,b,lo,hi); b=10; }
          hi=1.13;
          k.box('oak',pine,(a+b)/2,hi,0,b-a,.094,.201);
          k.box('oak',dark,(a+b)/2,rise-.237,0,b-a,.166,.173);
        }
        const x=(a+b)/2,y=(hi+lo)/2,w=b-a,h=hi-lo;
        k.block(x,y,0,w,h,wallDepth);
        if(barn&&outside&&hi===rise&&h>1){
          // Above reach the rough siding parts in places. Leave real slots
          // in both shadow passes so the shafts end on stalls and bundles.
          const seam=Math.max(lo,rise-(upper?2.2:along?.61:.98));
          if(seam>lo)k.box('barn',0xe8d4b8,x,(lo+seam)/2,0,w,seam-lo,wallDepth);
          const boards=Math.ceil(w/.29),step=w/boards;
          for(let j=0;j<boards;j++){
            const u=a+(j+.5)*step,r=.5+.5*Math.sin(u*31.37+pos*.682);
            const gap=j&&r>.68?.025+.068*r*r:0;
            const weather=seam+(.5+.5*Math.sin(j*44.17+a))*(hi-seam)*.49;
            k.box('barn',0xe8d4b8,u+gap/2,(seam+hi)/2,0,step-gap,hi-seam,.077);
            if(gap)k.box('barn',0xcebaa4,u-step/2+gap/2,(weather+seam)/2,0,gap,weather-seam,.075);
          }
        } else if(barn) k.box('barn',0xf3debd,x,y,0,w,h,wallDepth);
        else if(outside) k.box('clapboard',color,x,y,0,w,h,wallDepth);
        else k.plaster(lime,x,y,0,w,h,wallDepth,left,right);
        if(outside&&!barn) {
          // Actual lap shadows: the scanned clapboard has fourteen courses per 2.62 m.
          const pitch=2.62/14;
          for(let row=Math.ceil((lo+.016)/pitch);row*pitch<hi;row++) {
            const y=row*pitch, faded=k.rand();
            k.siding(faded<.16?0xd3c9b0:faded>.84?0xfff7e5:color,x,Math.min(hi,y+pitch),out*.076,w,Math.min(hi-y,pitch),out);
          }
          if(h>.38) {
            const stain=Math.min(h,.61+.457*k.rand());
            k.panel('streaks',0xbdac81,x,hi-stain/2,.095*out,w,stain,out<0?pi:0);
            if(!lo) k.at(x,.326,.095*out,out<0?pi:0,()=>k.panel('streaks',0xabb28b,0,0,0,w,.622),0,pi);
          }
          k.plaster(lime,x,y,-out*.074,w,h,.003,left,right);
        }
        if(!barn&&!lo) {
          const topRail=Math.min(1.014,hi-.102);
          const center=outside?-out*.085:0, depth=outside?.015:.186;
          k.detail(()=>k.box('trim',hue,x,topRail/2,center,w,topRail,depth));
          k.box('trim',0xebe3d1,x,topRail,center,w,.063,depth+.037);
          k.box('varnish',0x997d62,x,topRail-.05,center,w,.027,depth+.019);
          const panels=Math.max(1,Math.round(w/.714)),span=w/panels;
          for(let j=0;j<panels;j++) {
            const a0=a+span*(j+.5);
            if(span>.08) {
              k.box('trim',hue,a0,.116+topRail*.5,center,span-.054,topRail-.381,depth+.009);
            }
            if(span>.337) for(const side of [-1,1]) {
              k.box('trim',lip,a0+side*(span/2-.031),.116+topRail*.5,center,.019,topRail-.39,depth+.016);
              k.box('trim',lip,a0,.116+topRail*.5+side*(topRail-.39)/2,center,span-.056,.017,depth+.017);
            }
          }
        }
        if(!lo) {
          k.box('oak',barn?dark:0x93826b,x,.115,0,w,.209,.197);
          k.box('oak',barn?pine:milk,x,.23,0,w,.034,.209);
        }
        if(hi===top) {
          k.box('oak',barn?dark:milk,x,hi-.111,0,w,.128,.215);
          if(!barn) k.box('oak',0xd7c4a2,x,hi-.19,0,w,.037,.195);
        }
        if (barn && h>1) {
          const post=hi===1.13?rise:h;
          for(let j=a+.13;j<b-.05;j+=1.64) k.box('oak',pine,j,lo+post/2,0,.108,post,.219);
        }
      }
      let edge=start,left=0;
      for(const {a,w,d} of cuts) {
        segment(edge,a,0,top,left,d?-1:1);
        left=d?-1:1;
        const low=d?0:barn?1.16:.8, high=d?(w>=3?rise-.18:d.a.startsWith('box')?top:2.25):2.36;
        segment(a,a+w,0,low);segment(a,a+w,high,top);
        k.at(a,0,0,0,()=>{
          if(d) door(k,d,rise);
          else sash(k,w,low,high,out,barn,(a*10+pos)%3!==0);
        });
        edge=a+w;
      }
      segment(edge,end,0,top,left);
      if(stall) {
        k.box('oak',dark,(start+end)/2,rise-.182,0,end-start,.22,.201);
        for(let x=start+.02;x<end;x+=1.98) {
          if(!cuts.some(c=>x>c.a-.11&&x<c.a+c.w+.11)) k.box('oak',pine,x,(rise+top)/2,0,.125,rise-top,.15);
        }
      }
    });
  }
  for(const x of [0,place.w]) for(const z of [0,place.d]) k.box(barn?'oak':'trim',barn?pine:milk,x,rise/2,z,.225,rise,.225);
  if (plan.stair&&!upper) flight(k,plan.stair,rise);
}
