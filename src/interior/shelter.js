import {folded,rag} from './belongings.js';
import {stack} from './haystack.js';
import {barnDetails} from './stable.js';

const pi=Math.PI, brass=0xbd9054, walnut=0x764929, honey=0xb68653;

function refuge(k,id,name,kind,x,eyeY,eyeZ,entryZ,lean=0,turn=0) {
  const entry=k.point(x,0,entryZ), eye=k.point(x+lean,eyeY,eyeZ);
  const yaw=Math.atan2(-k.frame.elements[8],-k.frame.elements[10])+turn;
  k.space.hides.push({id:`${k.house}.${id}`,name,kind,entry,eye,yaw});
}

// Both halves of the door have thickness. The human-height vertical crack widens
// towards the inside, so a slight lateral lean changes the visible part of the room.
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
    for(const s of [-1,1]) {
      const leaf=x+s*.449;
      for(const y of [.304,1.001,h-.203]) k.box('oak',wood,leaf,y,d,.773,.094,.057);
      for(const a of [-1,1]) {
        // Round over the two meeting stiles. Leave the outer gap unchanged,
        // but don't let a square inner corner cut off the oblique eye.
        if(a===-s&&!china) k.eased('oak',wood,leaf+a*.346,1.151,d,.078,1.781,.045,.012);
        else k.box('oak',wood,leaf+a*.346,1.151,d,.078,1.781,.064);
      }
      for(const [y,height] of [[.642,.568],[1.506,.908]]) {
        if(china&&y>1) k.panel('glass',0x937f4a,leaf,y,d,.645,height);
        else {
          k.box('oak',wood,leaf,y,d-.008,.627,height,.028);
          k.box('oak',china?0xd4b686:0x845737,leaf,y,d+.006,.547,height-.085,.027);
        }
        for(const a of [-1,1]) {
          k.box('oak',honey,leaf+a*.306,y,d+.036,.018,height,.019);
          k.box('oak',honey,leaf,y+a*(height/2-.007),d+.036,.613,.016,.02);
        }
      }
      k.block(leaf,1.11,d,.77,china?.87:1.96,.047);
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
      // Recessed keeper and slotted fasteners on the inside stile. Keep
      // the entire sight slit clear, even when leaning against the edge.
      k.detail(()=>{
        k.eased('iron',0x87623b,x-.108,1.284,d-.024,.037,.176,.005,.002);
        for(const y of [1.21,1.323,1.357]) {
          k.ball('iron',brass,x-.108,y,d-.027,.011,.011,.005);
          k.box('iron',0x2b1a10,x-.108,y,d-.0295,.008,.0011,.001,0,0,y*16);
        }
      });
      k.beam('iron',brass,.12,1.888,.31,w-.12,1.888,.31,.024);
      for(let i=0;i<6;i++) {
        const a=i<3?.184+i*.143:w-.184-(i-3)*.143;
        k.line('iron',brass,[[a,1.88,.31],[a,1.76,.31],[a,1.62,.126],[a,1.62,.556],[a,1.76,.31]],.009);
        k.drape([0x394345,0x826b4a,0xc1a586][i%3],12,9,(u,v)=>[a+.036*Math.sin(u*18+v),1.702-v*(1.266-i%3*.087)-.205*Math.abs(u-.5),.113+u*.448]);
      }
      // Look past the jamb towards the bedroom threshold, not into the facing wall.
      const look=k.house==='mill'?-.405:south?-.259:id==='linen.cupboard1'?-.18:0;
      refuge(k,id,'Wardrobe','closet',x,1.337,d-.177,d+.59,-.177*Math.tan(look),look);
    }
  });
}

export function bed(k,id,single) {
  const w=single?1.04:1.83,x=w/2;
  const quilt=single?0x657e86:k.house==='white'?0xc29883:k.house==='mill'?0x767d64:0xb1a28b;
  k.shade(x,1.08,w+1.045,3.12);
  k.block(x,.335,1.08,w,.67,2.16,false);
  k.block(x,.531,1.08,w,.321,2.16);
  for(const side of [-1,1]) {
    const px=x+side*(x-.051);
    for(const z of [.075,2.075]) {
      const h=z<1?1.14:.578;
      k.box('oak',walnut,px,h/2,z,.084,h,.084);
      k.ball('oak',honey,px,h,z,.119);
    }
    k.box('oak',walnut,px,.416,1.08,.081,.144,2.034);
  }
  k.box('oak',walnut,x,.696,.078,w-.135,.614,.083);
  k.box('oak',honey,x,.74,.128,w-.265,.431,.035);
  k.box('oak',walnut,x,.398,2.078,w-.127,.133,.091);
  k.soft('linen',0xd6c9a9,x,.54,1.09,w-.057,.223,1.914);
  k.soft('linen',quilt,x,.634,1.355,w-.017,.079,1.423);
  // Sample the very same hem vertices for the side drops and foot. The
  // corner falls lower than the sides where the folded weight gathers.
  const top=(u,v)=>[-.038+u*(w+.076),.714+.015*Math.sin(16*u+v*5)+.008*Math.cos(42*u-3*v)
    +.014*Math.cos(v*30+u*7)+.018*Math.sin(u*pi)*Math.sin(v*pi),.655+1.506*v];
  k.drape(quilt,46,36,top,'linen',w,1.506);
  for(const edge of [0,1]) k.drape(quilt,36,10,(u,v)=>{
    const p=top(edge,u),fall=.466+.092*u**6+.036*Math.sin(4*pi*u);
    p[0]+=(edge*2-1)*v*(.065+.017*Math.sin(27*u+v)+.021*Math.cos(41*u-3*v))*(1-u**8);
    p[1]-=v*fall;
    p[2]+=.059*v*u**8;
    return p;
  },'linen',1.506,.51);
  k.drape(0xf2e4cb,32,8,(u,v)=>[u*w,.752+.023*Math.sin(17*u+v)+.025*Math.sin(v*pi),.592+.232*v+.055*Math.sin(4*u)],'linen',w,.242);
  k.drape(0xe3d8ba,46,3,(u,v)=>{const p=top(u,(33+3*v)/36);p[1]+=.003;return p;},'linen',w,.125);
  for(let i=0;i<(single?1:2);i++) {
    const a=single?x:x-.423+.852*i;
    k.at(a,.714,.399,.123-i*.18,()=>{
      k.soft('linen',0xe0d3b3,0,0,0,.757,.152,.426);
      k.drape(0xfff0d2,31,16,(u,v)=>[(u-.5)*.801,.027+.114*Math.sin(u*pi)*Math.sin(v*pi)+.012*Math.cos(31*u+v*3)-.055*(v-.5),(v-.5)*.486],'linen',.794,.487);
    },.041,i?.036:-.027);
  }
  k.drape(quilt,46,10,(u,v)=>{
    const [x0,y0,z0]=top(u,1);
    return [x0,y0-v*(.383+.175*(2*u-1)**4),z0+.059*v+.026*v*Math.sin(9*pi*u)];
  },'linen',w,.46);
  if(single) {
    k.at(.442,.787,1.279,-.244,()=>{
      for(const s of [-1,1]) {
        k.box('linen',0x643629,s*.1,0,0,.207,.023,.271,0,0,s*.139);
        k.at(s*.098,.017,0,0,()=>k.panel('print',0xeee0bb,0,0,0,.191,.249,0,-pi/2,s===1?7:6),0,s*.139);
      }
    });
  } else {
    if(k.house==='mill') {
      k.at(1.84,.737,1.749,pi/2,()=>rag(k,0,0,0,.583,.735,.479,0x657877));
      k.soft('leather',0x724438,.651,.785,.986,.306,.104,.297,0,-.171);
      k.cyl('leather',0x573421,.651,.828,.986,.157,.097,.799,17);
      k.cyl('leather',0x463628,.651,.797,.986,.241,.033,1,24);
    } else if(k.house==='white') {
      for(let i=0;i<3;i++) folded(k,1.159+i*.023,.746+i*.064,1.392,.619,.514,[0x9e9276,0xc8c7b3,0xb18371][i]);
      rag(k,.157,.743,2.184,.549,.491,.471,0xc0cdce);
    } else {
      k.soft('linen',0x75644f,.518,.767,1.512,.528,.128,.345,0,.417);
      k.drape(0x88705b,24,19,(u,v)=>[.211+.596*u+.038*Math.cos(6*v),.798+.037*Math.sin(13*u+v*3)+.019*Math.cos(23*u-4*v)+.034*Math.sin(v*pi),1.271+v*.54+.144*u],'linen',.591,.555);
      k.panel('print',0xf8e8c4,1.246,.758,1.193,.21,.284,-.389,-pi/2,6);
    }
    k.soft('linen',0x492f21,.343,.072,1.38,.111,.136,.294,0,-.29);
    refuge(k,id,'Under the bed','bed',x,.176,1.814,2.676,0,k.house==='farm'?.572:.834);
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
  refuge(k,id,'Haystack','hay',x,.851,.812,1.64);
}
