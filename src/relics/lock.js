import {MathUtils,TorusGeometry,Quaternion} from 'three';
import {key} from './key.js';

const {smoothstep}=MathUtils,half=Math.PI/2;
const steel=0xc3c6b9,brass=0xe6ad4c,edge=0xffdf8c,dull=0x835024,blue=0x433f39,black=0x251c14;
const bend=new TorusGeometry(.033,.007,10,22,Math.PI),flat=new Quaternion();

function screw(k,x,y,z,r=.009){
  k.ball('metal',dull,x,y,z,r*1.34,r*1.34,.002);
  k.ball('metal',edge,x,y,z+.001,r,r,.003);
  k.box('metal',blue,x,y,z+.0024,r*.86,.001,.001,0,0,x*51+y*27);
}

// Horizontal staples. The long leg stays captive in the fixed eye; the
// short leg goes through the sprung tab on the door or luggage flap.
function eye(k,x){
  for(const sign of [-1,1])k.box('metal',blue,x+sign*.015,0,-.013,.009,.013,.056);
  k.eased('metal',steel,x,0,.015,.039,.014,.01,.003);
  k.eased('metal',brass,x,0,-.031,.044,.027,.014,.004);
  k.box('metal',blue,x,0,-.023,.029,.003,.003);
}

function heart(k,mark){
  k.eased('metal',dull,0,-.077,0,.117,.089,.054,.01);
  k.eased('metal',brass,0,-.076,0,.112,.081,.059,.009);
  for(const s of [-1,1]){
    const y=-.077+s*.035;
    k.eased('metal',edge,0,y,0,.116,.005,.06,.002);
    k.box('metal',dull,0,y-s*.005,.029,.106,.002,.002);
    k.cyl('metal',dull,s*.033,-.032,0,.012,.006,1.12);
    k.cyl('metal',black,s*.033,-.028,0,.0085,.003);
    for(const h of [-.055,-.1])screw(k,s*.043,h,.03,.006);
  }
  // Dark inlay on hammered brass, bright lip and a recessed, warded keyway.
  k.panel(mark,0x603420,0,-.061,.0302,.041,.023);
  k.at(0,-.088,.0295,0,()=>{
    k.cyl('metal',dull,0,0,0,.017,.003);
    k.cyl('metal',edge,0,.0018,0,.014,.003);
    k.cyl('metal',blue,0,.003,0,.011,.003);
    k.cyl('metal',black,0,.005,0,.007,.002);
  },half);
  k.box('metal',black,0,-.099,.034,.009,.017,.003);
  k.box('metal',black,.005,-.104,.034,.007,.005,.003);
  for(let i=0;i<12;i++){
    const s=i%2?1:-1;
    k.box('metal',i%3?dull:edge,s*(.047-k.rand()*.02),-.065-k.rand()*.026,.0297,.002+k.rand()*.009,.00065,.0007,0,0,.35+k.rand()*.87);
  }
}

function shackle(k){
  k.stamp(bend,'metal',steel,.033,.004,0,1,1,1,flat);
  for(const x of [0,.066]){
    const end=x?-.043:-.104;
    k.cyl('metal',steel,x,(end+.004)/2,0,.007,.004-end);
    k.cyl('metal',blue,x,end+.006,0,.00715,.003);
    k.cyl('metal',edge,x,end+.002,0,.0072,.001);
  }
}

// frame and leaf share a closed pose; the padlock's origin is midway
// between the two staple holes. Everything is authored in that space.
export function padlock(k,frame,leaf,x,y,z,travel=false){
  const mark=travel?'fish':'emblem';
  function part(parent,name,build){
    const group=k.cluster(name,0,build,true);
    group.position.set(0,0,0);
    group.quaternion.identity();
    parent.add(group);
    return group;
  }
  const back=part(frame,'keeper',()=>{
    k.eased('metal',blue,-.033,0,travel?-.052:-.074,.052,travel?.047:.115,travel?.02:.058,.006);
    if(!travel)for(const h of [-.043,.043])screw(k,-.033,h,-.044);
    eye(k,-.033);
  });
  back.position.set(x,y,z);
  const body=part(back,'padlock',()=>heart(k,mark));
  const bow=part(body,'shackle',()=>shackle(k));
  const bit=part(body,'in-lock',()=>key(k,mark));
  const pivot=part(leaf,'hasp',()=>{
    if(travel){
      k.eased('metal',blue,0,.012,-.011,.051,.038,.019,.004);
      for(const s of [-1,1])screw(k,s*.016,.017,-.001,.007);
    }else{
      k.eased('metal',blue,-.021,0,-.011,.055,.086,.019,.005);
      for(const h of [-.032,.032])screw(k,-.022,h,-.001);
    }
  });
  const px=travel?0:.026,py=travel?.057:0;
  pivot.position.set(x+.033+px,y+py,z-.04);
  const tongue=part(pivot,'spring',()=>{
    k.eased('metal',brass,-px/2,-py/2,0,travel?.042:.061,travel?.076:.042,.009,.004);
    k.at(-px,-py,.04,0,()=>eye(k,0));
    k.at(0,0,.003,0,()=>{
      k.cyl('metal',steel,0,0,0,.007,.058);
      for(const h of [-.021,0,.021])k.cyl('metal',dull,0,h,0,.009,.015);
    },0,travel?half:0);
  });
  let resting;
  return (openAt,testAt,time)=>{
    const t=openAt>=0?time-openAt:-1;
    const age=testAt>=0?time-testAt:-1;
    const tugging=t<0&&age>=0&&age<.57;
    const still=t>=.82?1:t<0&&!tugging?0:null;
    if(still!==null&&still===resting)return still;
    resting=still;
    const tug=tugging?Math.sin(33*age)*(1-smoothstep(age,.08,.57)):0;
    const lift=smoothstep(t,.14,.245),turn=smoothstep(t,.24,.336);
    const release=lift-.91*smoothstep(t,.39,.56);
    bit.visible=t>=0;
    if(bit.visible){
      bit.position.set(0,-.088,.143+.103*(1-smoothstep(t,0,.079)));
      bit.rotation.set(half,0,half*(smoothstep(t,.059,.167)-1),'ZXY');
    }
    body.rotation.x=-.235*tug-.17*lift*(1-smoothstep(t,.45,.66));
    body.position.y=.004*tug-.004*lift;
    bow.position.set(-.033,.063*release,0);
    bow.rotation.y=-1.58*turn;
    const spring=smoothstep(t,.325,.454)+.19*smoothstep(t,.43,.49)*(1-smoothstep(t,.49,.62));
    if(travel)tongue.rotation.x=-1.4*spring-.055*tug;
    else tongue.rotation.y=.73*spring+.059*tug;
    return smoothstep(t,.348,.82)+.005*tug;
  };
}
