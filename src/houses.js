import { places, plans } from './atlas.js';
import { materials, Workshop } from './interior/kit.js';
import { flooring, frame } from './interior/frame.js';
import { outside } from './interior/outside.js';
import { bed, wardrobe, hay } from './interior/shelter.js';
import { lamp, pendant, portrait, bench, chest, boots, coat, chair, books, sofa, rug, radio, writing } from './interior/family.js';
import { table, stove, pots, basin, bottles, tub, wc, towel } from './interior/domestic.js';
import { basket, lantern, bucket, fork, net, tack, rope, trough, barnDetails } from './interior/stable.js';
import { clock, shelf, train, harness, porchLife } from './interior/accents.js';
import { porchLamps, refugeLamps } from './interior/lanterns.js';
import { livedIn } from './interior/belongings.js';
import { dispenser } from './interior/baths.js';
import { roomSight } from './interior/sight.js';
import { settled } from './interior/sweep.js';

const pi=Math.PI;
function furnish(k,r,kind,x,z,index) {
  const id=r.id, south=z>r.d/2;
  const hideId=`${id}.${kind}${index}`;
  if(kind==='coat') return k.wall(r,'north',id==='stairs'?4.124:3.55,0,()=>coat(k),.038);
  if(kind==='towel') return k.wall(r,'south',id==='bath'?3.621:x+.827,0,()=>towel(k));
  k.at(x,0,z,0,()=>{
    switch(kind) {
      case 'lamp': return k.house==='barn'?lantern(k):lamp(k);
      case 'cupboard': return wardrobe(k,hideId,south,id==='dining');
      case 'single': case 'bed': return bed(k,hideId,kind==='single');
      case 'hay': return hay(k,hideId,(id==='box2'&&index===0)||(id==='hay'&&index===2)||(id==='loft'&&index===5)||(id==='gallery'&&index===1));
      case 'bench':return bench(k,id);
      case 'chest':return chest(k,id);
      case 'boots':return boots(k);
      case 'chair':return chair(k,.361,.342,id==='sew'?-.064:id==='living'?-.863:.45,true);
      case 'books':return books(k);
      case 'sofa':return sofa(k);
      case 'radio':return radio(k);
      case 'rug':return rug(k);
      case 'desk':return writing(k,id==='child');
      case 'table':return table(k,id==='dining');
      case 'stove':return k.at(south?1.38:0,0,south?.89:0,south?pi:0,()=>stove(k));
      case 'pots':return pots(k,south?r.d-z:-z);
      case 'basin':case 'counter':return k.at(south?1.85:0,0,south?.72:0,south?pi:0,()=>basin(k,kind==='counter',id,z));
      case 'bottles':return bottles(k);
      case 'tub':return k.at(south?2:0,0,south?.91:0,south?pi:0,()=>tub(k,id==='wash'));
      case 'wc':return k.at(south?.63:0,0,south?.82:0,south?pi:0,()=>wc(k));
      case 'basket':return basket(k,id!=='sew');
      case 'bucket':return bucket(k,id==='aisle');
      case 'fork':return fork(k);
      case 'tack':return tack(k,index===1);
      case 'rope':return rope(k);
      case 'trough':return trough(k);
    }
  });
}

function character(k,r,rise) {
  const {w,d,id}=r;
  if(k.house==='barn') {
    if(id==='tack') {
      k.at(1.578,0,6.126,0,()=>harness(k));
      k.at(3.259,0,6.121,0,()=>fork(k));
      k.at(1.827,0,6.328,0,()=>rope(k));
    }
    if(id==='loft') {
      k.box('boards',0xac845e,6.88,.015,4.52,2.04,.03,2.31);
      for(const a of [6.214,7.549]) k.box('iron',0x534434,a,.036,4.52,.076,.019,2.268);
      k.space.rattles.push({...k.point(6.88,0,4.52),radius:1.048,kind:'board'});
    }
    if(id==='aisle') {
      k.detail(()=>barnDetails(k,id));
      k.at(.114,0,13.756,pi/2,()=>harness(k,true));
      k.at(.114,0,5.861,pi/2,()=>harness(k,true));
      k.at(3.892,0,10.941,-pi/2,()=>harness(k));
      k.at(2.281,0,2.043,0,()=>hay(k,null,false));
      k.at(2.248,0,6.512,0,()=>hay(k,null,false));
      for(let i=0;i<10;i++) {
        const z=.813+1.808*i;
        k.box('oak',0x795536,2,rise-.28,z,4.377,.294,.185);
        for(const s of [-1,1]) k.beam('oak',0x875836,2+s*1.911,rise-.923,z,2+s*1.234,rise-.287,z,.119,true);
      }
    }
    if(id==='aisle'||id==='gallery'||id==='tack') pendant(k,w/2,2.43,d*.35,rise,id==='aisle'?9:4);
    return;
  }
  livedIn(k,r);
  if(id==='kitchen') {
    pendant(k,k.house==='farm'?2.49:w*.566,2.137,k.house==='farm'?3.89:d*.463,rise,11.4,true);
    portrait(k,r,'east',k.house==='farm'?6.412:d-.994,1.594,2,.725);
    // The hutch stands there now. The hay was laid out after the shelf that hung in its place.
    if(k.house==='farm') settled(k,61,()=>{});
    else if(k.house==='white') k.wall(r,'north',5.434,1.469,()=>shelf(k,true));
    else k.wall(r,'south',3.317,1.408,()=>shelf(k,true));
  } else if(id==='stairs') {
    pendant(k,3.02,2.34,3.697,rise,8.9);
  } else if(id==='landing') {
    pendant(k,4.56,2.118,3.364,rise,9.3);
  } else if(['dining','hall','upper','wash','sew','child','living'].includes(id)) {
    const power={hall:12.4,upper:7.8,dining:6.9};
    pendant(k,w*.51,2.249,d*.42,rise,power[id]??5.23);
  }
  switch(id) {
    case 'net':k.wall(r,'south',w,0,()=>net(k));break;
    case 'hall':
      portrait(k,r,'west',3.96,1.626,3,.711);
      k.wall(r,'south',3.668,1.852,()=>clock(k),-.006);
      break;
    case 'stairs':portrait(k,r,'west',3.184,1.531,1,.541);break;
    case 'bed':portrait(k,r,'east',.953,1.819,k.house==='mill'?1:k.house==='white'?3:0,.927);break;
    case 'upper':k.at(.84,0,1.62,0,()=>rug(k,3.33,1.311));break;
    case 'dining':
      portrait(k,r,'north',3.123,1.791,1,1.192);
      portrait(k,r,'north',4.211,2.043,0,.543);
      portrait(k,r,'north',4.234,1.393,3,.471);
      break;
    case 'living':
      portrait(k,r,'north',3.007,1.591,2,1.073);
      k.wall(r,'east',5.313,1.421,()=>shelf(k,false));
      break;
    case 'child':
      k.wall(r,'west',2.395,1.118,()=>shelf(k,false));
      k.at(1.661,0,4.333,.277,()=>train(k));
      k.wall(r,'north',1.504,1.364,()=>{
        for(let i=0;i<4;i++) k.panel('print',0xffeac6,.384*i,i%2*.105,.003,.368,.486,0,0,[5,2,6,7][i]);
      });
      break;
    case 'bath':
      k.detail(()=>dispenser(k,r));
      if(k.house==='white') k.wall(r,'north',1.774,0,()=>towel(k));
      break;
    case 'linen':
      k.wall(r,'south',2.524,0,()=>coat(k),.038);
      break;
  }
}

export async function makeHouses(scene,space,load,scanning) {
  const scans=await scanning;
  const k=new Workshop(scene,space,await materials(load,scans));
  for(const [id,levels] of Object.entries(plans)) {
    const place=places[id], barn=id==='barn', furniture=new Map();
    const base=barn?.041:.297, rise=barn?3.435:2.983;
    k.house=id;
    k.base=base;
    k.at(place.x,base,place.z,0,()=>{
      k.cluster(`${id}.exterior`,0,()=>{
        outside(k,place,rise*levels.length);
        if(id==='farm') porchLamps(k);
      });
      if(!barn) k.cluster(`${id}.porch`,33,()=>porchLife(k));
      levels.forEach((plan,upper)=>k.at(0,upper*rise,0,0,()=>{
        k.base=base+upper*rise;
        k.cluster(`${id}.${upper}`,0,()=>{
          flooring(k,plan,upper,rise);
          frame(k,plan,place,upper,rise);
          for(const r of plan.rooms) k.at(r.x,0,r.z,0,()=>refugeLamps(k,r.id));
        });
        function arrange(r){
          k.at(r.x,0,r.z,0,()=>{
            r.items.split(';').forEach((item,index)=>{
              const [kind,x,z]=item.split(' ');
              furnish(k,r,kind,+x,+z,index);
            });
            character(k,r,rise);
          });
        }
        const name=`${id}.${upper}.furniture`;
        if(barn)k.cluster(name,19,()=>plan.rooms.forEach(arrange));
        else for(const r of plan.rooms){
          const first=scene.children.length,meshes=[];
          k.cluster(name+'.'+r.id,19,()=>arrange(r));
          for(let j=first;j<scene.children.length;j++)
            scene.children[j].traverse(o=>{if(o.isMesh)meshes.push(o);});
          furniture.set(id+'.'+r.id,meshes);
        }
      }));
    });
    if(!barn)k.motion.push(roomSight(place,levels,space,furniture));
  }
  return {mats:k.mats,update:(dt,view)=>k.update(dt,view)};
}
