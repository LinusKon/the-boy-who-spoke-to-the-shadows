import * as T from 'three';

const gold=0xf2bd62,patina=0x8f5728,edge=0xffe399;
const ring=new T.TorusGeometry(.034,.0045,7,28),flat=new T.Quaternion();

// Reuse the same bow, medallion and worn bit when the key is in the escutcheon.
export function key(k){
  k.stamp(ring,'metal',gold,0,0,0,1,1,1,flat);
  for(const s of [-1,1]){
    k.line('metal',patina,[[0,-.035,0],[s*.024,-.036,0],[s*.035,-.021,0],[s*.034,0,0]],.003);
    k.ball('metal',edge,s*.034,0,0,.011);
    k.panel('emblem',0xffdf8e,0,-.006,s*.005,.048,.048,s<0?Math.PI:0);
  }
  k.at(0,-.006,0,0,()=>{
    k.cyl('metal',gold,0,0,0,.027,.008,1,26);
    k.cyl('metal',0x533421,0,0,0,.024,.009,1,26);
  },Math.PI/2);
  k.cyl('metal',gold,0,-.088,0,.006,.105,1,12);
  for(const y of [-.036,-.041,-.052,-.105,-.11,-.139]) k.cyl('metal',y===-.041?patina:edge,0,y,0,.009,.004);
  k.box('metal',gold,.009,-.125,0,.011,.022,.008);
  for(const y of [-.118,-.133])k.box('metal',gold,.019,y,0,.012,.008,.008);
}

function tie(k){
  // A narrow strip of dress fabric wrapped round the west end of the board.
  const red=0xf7312c,lit=0xff5442;
  for(const s of [-1,1]){
    k.drape(red,4,16,(u,v)=>[-.559+.056*u+.004*Math.sin(6*v),s*(.041+.004*Math.sin(u*9)**2),.214-.428*v],'linen',.056,.428);
    k.drape(red,5,4,(u,v)=>[-.559+.056*u,.044-.088*v,s*(.212+.004*Math.sin(u*9)**2)],'linen',.056,.088);
  }
  k.at(-.61,.047,-.032,-Math.PI/2,()=>{
    for(const s of [-1,1]){
      k.drape(s<0?red:lit,6,14,(u,v)=>{
        const t=v*Math.PI;
        return [s*(.012+.117*Math.sin(t)),.014+(.039*Math.cos(t)+.041)*Math.sin(t),
          (.024+.044*Math.sin(t))*(u-.5)+.023*Math.sin(t*2)-.018];
      },'linen',.06,.28);
      const tail=(u,v)=>[s*(.013+v*.11+Math.sin(v*6)*.015)+(u-.5)*.045,
        .009-v*(s>0?.179:.219)-.022*v**8*Math.abs(2*u-1),.078*Math.sin(2.36*v)+.013*Math.sin(6*u+v*9)];
      k.drape(red,5,14,tail,'linen',.045,.21);
      for(const u of [0,1]){
        const selvedge=[];
        for(let i=0;i<=14;i++)selvedge.push(tail(u,i/14));
        k.line('linen',0xffad69,selvedge,.0014);
      }
    }
    k.soft('linen',red,0,.015,-.023,.048,.043,.115,.13,-.03,.13);
    k.at(0,.021,.007,0,()=>{
      k.ball('linen',lit,0,0,0,.061,.058,.077);
      k.drape(red,8,14,(u,v)=>[(u-.5)*.031+.005*Math.sin(7*v),.031*Math.cos(6.28*v),.041*Math.sin(6.28*v)],'linen',.031,.237);
    },.14,-.27);
    k.drape(red,5,18,(u,v)=>[.022*(u-.5),.015-.165*Math.sin(Math.PI*v),-.037+.087*Math.sin(Math.PI*v)+.023*Math.sin(2*Math.PI*v)],'linen',.022,.33);
  });
  k.at(-.66,-.135,-.032,-1.97,()=>key(k),-.24,-.08);
}

export function swingKey(k,anchor){
  const seat=k.space.swingSeat;
  // Author in seat coordinates; the parent owns both the breeze and impacts.
  let ribbon;
  const {x,y,z}=seat.position;
  k.at(x,y-8.53,z,0,()=>{ribbon=k.cluster('heron.ribbon',22,()=>tie(k),true);});
  seat.add(ribbon);
  ribbon.position.set(0,-8.53,0);
  return taken=>{
    if(taken)ribbon.visible=false;
    if(!taken) seat.localToWorld(anchor.set(-.66,-8.67,-.032));
  };
}
