import * as T from 'three';
import {Workshop} from './interior/kit.js';
import {hurricane} from './interior/lanterns.js';
import {cupboard} from './relics/cabinet.js';
import {swingKey,jettyKey} from './relics/key.js';
import {travelCase} from './relics/case.js';
import {finishes,pinned} from './relics/print.js';

const brass=0xeab760,red=0xa62826,paper=0xc49c68;

function shell(k,spent,mark='emblem'){
  k.cyl('metal',brass,0,.012,0,.0138,.022,1,20);
  k.cyl('metal',0xffd88a,0,.0015,0,.015,.003,1,20);
  k.cyl('metal',0x79532a,0,-.0001,0,.006,.0008);
  k.cyl('metal',0xdeb089,0,-.0006,0,.0045,.0007);
  k.cyl('linen',spent?0x803527:red,0,.048,0,.0136,.052,1,20,spent);
  k.cyl('metal',brass,0,.03,0,.0138,.0018,1,20,true);
  k.panel(mark,brass,0,.049,.0138,.019,.019);
  if(spent){
    k.cyl('linen',0x241613,0,.058,0,.013,.004);
    k.cyl('linen',0x583221,0,.066,0,.013,.016,1.045,20,true);
  }else{
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      k.beam('linen',0x4b1111,0,.074,0,.013*Math.cos(a),.074,.013*Math.sin(a),.00085);
    }
  }
}

function carton(k,empty=false){
  const green=0x275045;
  k.shade(0,0,.257,.168,.001);
  k.scan('shell-box',0,0,0,Math.PI/2,{fit:[.097,.063,.164]});
  for(const s of [-1,1]){
    k.box('linen',green,s*.078,.038,0,.004,.076,.098);
    k.box('linen',paper,s*.078,.077,0,.004,.002,.099);
    k.box('linen',green,0,.031,s*.048,.159,.062,.004);
    k.box('linen',paper,0,.063,s*.048,.159,.002,.004);
  }
  k.panel('carton',0xffffff,0,.031,.0502,.158,.062);
  k.at(0,.064,-.048,0,()=>{
    k.box('linen',paper,0,.051,0,.16,.102,.003);
    k.panel('carton',0xfff7eb,0,.054,.0018,.153,.082);
    if(empty)k.at(0,.054,.0022,0,()=>k.panel('address',0xffffff,0,0,0,.146,.049),0,.058);
    k.box('linen',green,0,.106,-.008,.153,.002,.021,.286);
    for(const s of [-1,1])k.box('linen',paper,s*.075,.021,.017,.004,.043,.038,0,-s*.17);
  },-.287);
  // The back row has gone. Keep the folded separators visible in the empty cells.
  for(const x of [-.036,0,.036])k.box('linen',paper,x,.032,0,.0014,.046,.094);
  k.box('linen',paper,0,.032,.005,.151,.046,.002);
  if(empty)return;
  k.box('linen',0x795336,0,.023,.026,.15,.026,.038);
  for(const i of [0,2])k.at(-.054+i*.036,.036,.026,(i-2)*.135,()=>shell(k,false));
}

function ledge(k){
  const wood=0x9b693e,iron=0x624b39;
  k.block(0,1.159,.204,1.226,.673,.414,false);
  k.cluster('barn.0.ledge',21,()=>{
    for(const x of [-.512,.512]){
      k.box('oak',wood,x,1.247,.029,.113,.923,.063);
      k.beam('iron',iron,x,.862,.049,x,1.086,.341,.036,true);
      for(const y of [.88,1.024,1.668])k.ball('iron',iron,x,y,.065,.024,.024,.013);
    }
    for(let j=0;j<2;j++)k.box('oak',j?wood:0x795133,0,1.123,.114+.187*j,1.242,.056,.186);
    k.box('oak',0xa16a42,0,1.125,.399,1.249,.062,.019);
    for(let j=0;j<3;j++)k.box('oak',j%2?0x805533:wood,0,1.247+j*.163,.079,1.211,.161,.049);
    for(const x of [-.51,.51])for(const y of [1.248,1.57])k.ball('iron',iron,x,y,.102,.024,.024,.012);
    k.at(.095,1.429,.106,0,()=>pinned(k,'barnNote',.437,.229),0,-.05);
    k.at(-.405,1.151,.268,.66,()=>hurricane(k,0,0,0,3.35,4.6));
    k.shade(.348,.247,.148,.154,1.152);k.scan('spent-shell',.348,1.151,.247,-.48);
  });
  let box;
  k.at(.077,1.151,.222,-.224,()=>{box=k.cluster('heron.carton',12,()=>carton(k),true);});
  return box;
}

export function makeRelics(scene,space,materials,model,fisherModel,clues){
  const k=new Workshop(scene,space,finishes(materials,clues),materials.scans);
  const quest=space.quest={key:new T.Vector3()};
  let box,slide,open,cord;
  const aisle=space.rooms.find(r=>r.id==='barn.aisle');
  k.at(aisle.x1-.11,aisle.y0,aisle.z0+12.775,-Math.PI/2,()=>{
    box=ledge(k);
    quest.shells=k.point(.077,1.248,.289);
  });
  const wash=space.rooms.find(r=>r.id==='white.wash');
  k.at(wash.x0+1.68,wash.y0,wash.z1-.118,Math.PI,()=>{
    slide=cupboard(k,model,carton);
    quest.cabinet=k.point(-.077,1.304,.46);
  });
  const net=space.rooms.find(r=>r.id==='mill.net');
  k.at(net.x0+3.23,net.y0,net.z1-.61,Math.PI,()=>{
    open=travelCase(k,fisherModel,shell);
  });
  k.at(50.258,.019,91.694,0,()=>{cord=jettyKey(k);});
  const p=space.bench;
  k.at(p.x,p.y,p.z,0,()=>k.cluster('barn.bench',14,()=>{
    k.at(.016,.201,-.319,0,()=>pinned(k,'benchNote',.626,.239),0,.02);
    hurricane(k,-.743,-.048,-.108,2.39,3.9,true);
  }));
  const line=space.exchange;
  k.at(line.x,line.y,line.z,line.yaw,()=>k.cluster('wood.line',43,()=>{
    k.scan('wall-phone',0,-.095,.16);
    k.at(.025,-.373,.016,0,()=>pinned(k,'lineNote',.504,.278),0,-.063);
  }));
  const ribbon=swingKey(k,quest.key);
  ribbon(false);
  return (g,view)=>{
    k.update(0,view);
    if(g.gun.box)box.visible=false;
    slide(g.gun,g.time);
    open(g.gun,g.time,box);
    cord(g.gun.copper);
    ribbon(g.gun.key);
  };
}
