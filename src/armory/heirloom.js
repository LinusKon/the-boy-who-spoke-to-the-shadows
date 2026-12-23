import * as T from 'three';
import {shapes} from './shapes.js';

const blue=0x565b63,caseBlue=0x85857f,pewter=0xcfccc0,brass=0xe3b266,shadow=0x1d1d1f;
const half=Math.PI/2;
const hingeY=-29,hingeZ=-56;
const heron={stock,latch,front,brackets,muzzle:-700,centre:110,bore:0,chamber:0};

function stock({loft,box,disk,ring,wire,sweep}){
  // Layered recoil pad and breech remain independent of the carved stock.
  loft('steel',[[456,18,-131,-26],[459,18,-132,-26,pewter],[461,18,-131,-26,pewter],
    [463,18,-131,-26],[476,18,-130,-27],[480,16,-128,-29],[480.3,0,-78,-78]],0x392a26,.77);
  loft('steel',[[89,17,-36,9],[104,17,-38,8],[105,17.3,-38,8,pewter],[107,17,-38,8]],blue,.56);
  loft('lock',[[0,17,-34,13],[4,18,-35,14],[14,18.3,-36,14],[63,18.3,-36,13.5],[82,18.2,-36,12],[98,17,-36,9.5]],0xffffff,.51,48);
  // Revealed breech plate when open.
  box(0,-10,2,32,45,5,2,caseBlue);
  disk(0,0,-.5,11,.8,pewter);disk(0,0,-1,10,.5,blue);disk(0,0,-1.4,1.7,.4,shadow);
  box(0,-31,-28,27,10,70,4,blue);
  for(const side of [-1,1]){
    const x=side*14.6;
    wire([[x,-22,4],[x,-25,-15],[x,-24,-43],[x,-25,-60]],3.8,caseBlue);
    wire([[x,-31,12],[x,-33,-31],[x,-33,-59]],.76,pewter);
    for(const [z,y,r,d] of [[hingeZ,hingeY,7.8,16],[13,-10,4.7,18],[86,-12,4,18]]){
      disk(side*(d+.4),y,z,r,1.8,shadow,half);ring(side*(d+1.1),y,z,r,.55,pewter,half);
      disk(side*(d+1.25),y,z,r*.78,.84,pewter,half);
      box(side*(d+1.8),y,z,.53,.96,r*1.44,0,shadow,z*.04);
    }
    // Tiny chased line around the bevel, visible in the down-the-stock view.
    wire([[side*11,12.9,2],[side*12,12.9,35],[side*12,12.4,61],[side*11,11.2,83],[side*10,9.2,97]],.56,pewter);
  }
  sweep('steel',[[0,-33,27,6,3],[0,-50,31,5,2.4],[0,-62,46,5,2],[0,-64,76,5,2],
    [0,-53,102,5,2],[0,-41,118,6,2],[0,-45,136,5,2]],blue,[1,0,0]);
  wire([[0,-37,64],[0,-50,66],[0,-56,59],[0,-56,54]],2.45,brass);
  box(0,10,89,16,4,30,2,caseBlue,.122);
  for(let i=0;i<5;i++)box(0,12.7-i*.34,82+i*2.7,12,1.3,1,0,i===0?pewter:blue);
}
function latch({loft,box,disk,put}){
  put(new T.CylinderGeometry(6,7,3,24),'steel',pewter,0,14,0);
  loft('steel',[[0,5,13,15],[6,4,12,15.7],[21,4,11,15],[29,6.4,11,16],[40,6.8,10,15],[44,4,10,14],[45,0,12,12]],caseBlue,.62);
  for(let j=0;j<7;j++)box(0,15.94-.15*j,29+j*2.1,11,.75,.78,0,j===6?pewter:shadow);
  disk(0,14,44,1.4,2,brass);
}
function front({loft,box,ring,disk,wire,put}){
  // A continuous rolled lip and shaded return at each end of a single tube.
  const profile=[[-700,10.4,pewter],[-699.5,11.6,pewter],[-698,11.65],[-670,11.65],[-440,12.15],
    [-259,12.9],[-184,13.6],[-124,14.9],[-92,16.4],[-55,16.9],[-19,17],[-4,16.9],[-2,16.7,pewter],[-1,16.2,pewter]];
  loft('steel',profile.map(([z,r,col])=>[z,r,-r,r,col]),blue,1,48);
  loft('steel',[[-1,16,-16,16,pewter],[-1.1,12.6,-12.6,12.6,pewter],[-2,12,-12,12,shadow],
    [-16,11.6,-11.6,11.6],[-90,10.6,-10.6,10.6],[-130,0,0,0]],0x121318);
  loft('steel',[[-639,0,0,0],[-650,9,-9,9],[-699,9.2,-9.2,9.2],[-700,10.4,-10.4,10.4,caseBlue]],shadow);
  for(const z of [-90,-86,-16,-13,-8])ring(0,0,z,z<-80?16.6:16.96,z===-16?.67:.46,z===-13?brass:z===-90?pewter:shadow);
  // Milled sighting flat narrows toward the brass bead.
  loft('steel',[[-693,2.5,10,12.4],[-662,3,10,13],[-360,3.2,10,13.6],[-160,3.5,12,15],[-62,4,14,17.3],[-4,4,14,17.5]],caseBlue,.38,12);
  for(const side of [-1,1])wire([[side*2.5,12.5,-686],[side*3,12.9,-450],[side*3,13.8,-219],
    [side*3.65,16.9,-77],[side*3.7,17.3,-5]],.35,pewter);
  box(0,14,-682,3.4,5,6,1,blue);
  put(new T.SphereGeometry(2.8,18,12),'steel',0xffdf78,0,17.8,-682);
  loft('walnut',[[-349,0,-13,-13],[-347,8,-22,-9],[-343,13,-30,-7],[-335,17,-36,-6],[-320,18,-39,-5],[-292,18,-40,-5],
    [-231,19,-41,-5],[-142,19.4,-42,-5],[-108,19,-42,-5],[-95,18,-41,-5],[-92,17,-40,-6,0x966853]],0xffffff,.72);
  loft('steel',[[-96,17.2,-41,-5],[-93,18.5,-41,-5,pewter],[-91,18.6,-41,-5],[-88,18.6,-41,-5],[-69,18,-39,-4],
    [-54,16,-32,-4],[-48,0,-15,-15]],blue,.71);
  box(0,-38,-282,13,5,50,2.4,blue);
  for(const z of [-267,-296])disk(0,-37,z,4,2,pewter);
}
function torch({disk,ring}){
  // A little battered two-cell penlight strapped under the muzzle.
  disk(0,-28,-451,12,154,caseBlue);disk(0,-28,-520,15.3,25,shadow);
  disk(0,-28,-533,13,2,pewter);
  for(let i=0;i<5;i++)ring(0,-28,-528+i*4.5,15.35,.94,i===0?pewter:blue);
  ring(0,-28,-377,12.3,1.4,pewter);
}
function brackets({ring,wire,box}){
  for(const z of [-487,-405]){
    for(let i=-3;i<=3;i++){
      ring(0,0,z+i*1.56,13.3,1.2,shadow);ring(0,-28,z+i*1.56,12,1.2,shadow);
    }
    box(0,-14,z,17,12,13,1.5,blue);
    wire([[-10,-9,z],[-12,-16,z],[-10,-22,z]],1.8,brass);
  }
}
function cartridge({loft,ring,disk},spent=false){
  if(spent){
    // Soot inside the unfurled paper mouth, and a struck primer.
    loft('paper',[[-70,9.8,-9.8,9.8,shadow],[-69,10.4,-10.4,10.4,0x836058],
      [-62,10.4,-10.4,10.4],[-12,10.5,-10.5,10.5]]);
    loft('steel',[[-20,0,0,0],[-65,9.4,-9.4,9.4],[-70,9.8,-9.8,9.8]],shadow);
    disk(0,0,.91,1.44,.28,shadow);
  }else loft('paper',[[-64,0,0,0],[-63.5,9,-9,9],[-62,10.4,-10.4,10.4],[-12,10.5,-10.5,10.5]]);
  disk(0,0,-8,10.8,15,brass);disk(0,0,-1,11.95,2,brass);
  ring(0,0,-15,10.6,.39,pewter);ring(0,0,-2,11.6,.52,pewter);
  ring(0,0,-.1,9.8,.42,blue);disk(0,0,.25,3.9,.6,caseBlue);disk(0,0,.72,3.3,.35,pewter);
}
// The walnut scans are in metres, front towards -X. Register the wrist
// with the lock and the heel with the recoil pad before instancing a gun.
function walnut(scans,single){
  const name=single?'heron-wood':'fisher-wood';
  const wood=scans.scans.object(name,scans),[width,height]=scans.scans.box(name);
  const p=wood.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
    const t=p.getX(i)/width+.5;
    const z=single?90+t*370:81+t*327;
    const y=single?8-.72*(height-p.getY(i))*1000-12*t:9-.72*(height-p.getY(i))*1000-16*t;
    const x=single?(.72+.149*t)*(p.getZ(i)*1000-2.3*t):.714*(p.getZ(i)*1000+1.1*t);
    p.setXYZ(i,z*.001,y*.001,x*.001);
  }
  wood.geometry.computeBoundingSphere();wood.rotation.y=-Math.PI/2;
  wood.castShadow=false;wood.scale.setScalar(1000);
  return wood;
}

export function heirloom(mats,scans,pattern=heron){
  const {stock,latch,front,brackets,hammer,muzzle,centre,bore,chamber}=pattern;
  const model=new T.Group(),body=new T.Group(),barrel=new T.Group();
  body.add(shapes(mats,stock),walnut(scans,pattern===heron));
  const lever=shapes(mats,latch);lever.position.z=23;body.add(lever);
  const hammers=[];
  if(hammer){
    const left=shapes(mats,hammer),right=left.clone();
    left.position.set(-19,2,34);right.position.set(19,2,34);
    hammers.push(left,right);body.add(left,right);
  }
  barrel.position.set(0,hingeY,hingeZ);
  const tube=shapes(mats,front);tube.position.copy(barrel.position).negate();barrel.add(tube);body.add(barrel);
  model.scale.setScalar(.001);model.add(body.clone());model.children[0].position.z=centre;
  model.traverse(o=>{if(o.isMesh)o.castShadow=true;});
  tube.add(shapes(mats,brackets));
  body.scale.setScalar(.001);body.visible=false;
  return {body,tube,barrel,lever,model,hammers,muzzle,bore,chamber};
}

// The same penlight, paper cartridges and pair of gloves follow either gun.
export function fieldKit(mats){
  const light=shapes(mats,torch);
  const lens=new T.Mesh(new T.CircleGeometry(11.9,24),new T.MeshStandardMaterial({color:0xccc7b6,emissive:0xffdda4}));
  lens.rotation.y=Math.PI;lens.position.set(0,-28,-535);light.add(lens);
  const shell=shapes(mats,cartridge),hull=shapes(mats,tools=>cartridge(tools,true));
  return {light,lens,shells:[shell,shell.clone()],hulls:[hull,hull.clone()]};
}
