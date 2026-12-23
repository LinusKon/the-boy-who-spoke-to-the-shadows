import {Group,Vector2,Vector3,Quaternion,CylinderGeometry,TorusGeometry,LatheGeometry,MeshStandardMaterial,DoubleSide} from 'three';
import {Batch,point,radial,random,tau} from './land/mesh.js';
import {contactHeight} from './flour.js';
import {layFooting} from './footing.js';
import {shingle} from './shingle.js';

// Split at the dry knot. Each half retains its own bark and pale broken end.
function limb(build,side,i){
  return build(({put})=>{
    const twig=(from,to,a,b)=>{
      const start=new Vector3(...from),end=new Vector3(...to),axis=end.clone().sub(start);
      const shape=new CylinderGeometry(b,a,axis.length()+.002,7);
      shape.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis.normalize()));
      const p=start.lerp(end,.5);
      put(shape,p.x,p.y,p.z,a>.012?0xdcb48a:0xa68057,2);
      if(b<.006)return;
      const cap=new CylinderGeometry(a*.81,a*.83,.002,7);
      cap.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,1,0),axis));
      put(cap,from[0]-axis.x*.0015,from[1],from[2]-axis.z*.0015,0xe6d19c);
    };
    const bend=[side*(.14+i*.012),.038,-side*.031],fork=[side*.231,.022,side*.014];
    twig([0,.061,0],bend,.018,.013);twig(bend,fork,.014,.011);
    twig(fork,[side*(.32+i*.042),.009,.034],.011,.006);
    if(side<0&&i!==1)return;
    const end=[side*.207,.023,.09];
    twig(bend,end,.011,.006);
    twig(end,[side*.31,.013,.141],.006,.002);
    twig(end,[side*.179,.01,.185],.005,.001);
  });
}

// Alternating links lie in a shallow S. Heavy terminal ring and the remains
// of a gate pin are in the same iron batch as the twelve links.
function chain({put,ring,turn}){
  for(let i=0;i<12;i++){
    const a=i*.54,tilt=i%2?.23:1.36;
    const link=new TorusGeometry(.029,.0085,8,16).scale(1.5,1,1);
    put(link,(i-5.5)*.062,i%2?.037:.019,.045*Math.sin(a),
      i%4===2?0x95674a:i%2?0xc1c7c9:0x778189,1,tilt,-.38*Math.cos(a));
  }
  ring(-.408,.013,-.025,.046,.009,0xc1c4c3,1);
  turn(-.418,.019,-.028,.015,.012,.033,0x825d47,1,0,8);
  turn(-.418,.039,-.028,.022,.022,.01,0xcdc6ae,1,0,6);
}

// The loose end is split lengthwise. The dark undersides separate from
// the floor as the grain lifts; two nails still hold at the other end.
function plank({box,turn}){
  box(-.112,.013,0,.596,.026,.161,.003,0xe2b37c,2);
  for(const [end,z,w,shade] of [[.385,-.053,.055,0xe6ba89],[.445,-.009,.03,0xd9ab74],
    [.348,.029,.041,0xe4b883],[.418,.065,.029,0xd9ab74]]){
    box((.185+end)/2,.013,z,end-.185,.026,w,.0015,shade,2);
  }
  box(.261,.026,-.026,.174,.001,.004,0,0x704628);
  box(.134,.026,.05,.295,.001,.002,0,0x996944);
  for(const z of [-.052,.045]){
    turn(-.342,.026,z,.011,.012,.002,0x57331e,0,0,9);
    turn(-.342,.028,z,.007,.008,.003,0x98826a,1,0,8);
  }
}

// Bottle neck turned on its side, torn off at the shoulder. Thick green
// lips and pale fracture faces catch the beam even on a dark tiled floor.
function bottle({put}){
  const neck=new LatheGeometry([[.034,0],[.016,.031],[.014,.078],[.018,.08],[.018,.092],
    [.011,.092],[.011,.032],[.03,0],[.034,0]].map(([x,y])=>new Vector2(x,y)),16);
  const p=neck.attributes.position;
  for(let i=0;i<p.count;i++)if(p.getY(i)===0)p.setY(i,.012*Math.sin(Math.floor(i/9)*9));
  neck.computeVertexNormals();
  put(neck,.028,.034,0,0x588e76,1,0,0,-1.745);
  put(new TorusGeometry(.015,.0028,6,16),.114,.019,0,0xc7e7cf,1,0,Math.PI/2,-.174);
  for(let i=0;i<15;i++){
    const a=i*2.4,d=.072+.069*Math.sin(1.78*i)+.06,size=.022+.017*Math.cos(i*7)**2;
    const shard=new CylinderGeometry(size*.84,size,.006,i%2?3:4).scale(1.42,1,.65);
    put(shard,d*Math.cos(a),.006+size*.12,d*Math.sin(a),
      i%4===1?0xb7ddc9:i%3?0x78ac97:0x3e705c,1,.28*Math.sin(i*4),a+.49,.19*Math.cos(i));
  }
}

// The meadow lies flat around a noise site. A few pale oat heads above
// the curled straw distinguish these clumps, even in the flashlight.
function tussock(){
  const plant=new Batch(),r=random(3821),group=new Group(),up=point(0,1,0),base=point(0,-.035,0);
  for(let i=0;i<68;i++){
    const a=r(0,tau),root=radial(base,a,r(.01,.14)),h=r(.19,.4),d=r(.11,.235);
    const tint=i%3===0?0xb37b39:i%3===1?0xecc276:0xc99a4e;
    const start=plant.pos.length/3;
    for(let j=0;j<3;j++){
      const t=j/3,w=.014*(1-t*t),y=h*t-.14*t**5;
      const mid=radial(root,a,t*t*d,y),angle=a+1.57+t*.7;
      for(let side=-1;side<=1;side+=2)plant.vertex(radial(mid,angle,w*side),up,side,t,tint,.35+.8*t);
      const v=start+2*j;
      if(j)plant.quad(v-2,v-1,v+1,v);
    }
    plant.vertex(radial(root,a,d,h-.14),up,0,1,tint);
    plant.index.push(start+4,start+5,start+6);
  }
  for(let i=0;i<11;i++){
    const a=i*2.4,root=radial(base,a,r(.01,.12));
    const neck=radial(root,a,r(.06,.14),r(.32,.51));
    const head=radial(neck,a,.035,.065);
    plant.twig([root,neck,head],[.004,.0028,.002],3,0xce9b54);
    plant.twig([neck,head,radial(head,a,.043,.053)],[.006,.015,.001],4,0xffdf97,.23);
  }
  const mesh=plant.add(group,new MeshStandardMaterial({vertexColors:true,side:DoubleSide,roughness:.95}),false);
  mesh.geometry.computeVertexNormals();
  return group;
}

function ground(space,x,z){return contactHeight(space,x,z,space.ground(x,z));}

export function underfoot(scene,space,build,tins){
  const props=[],stones=[],sticks=Array.from({length:3},(_,i)=>[-1,1].map(side=>limb(build,side,i)));
  const models={looseChain:build(chain),looseBoard:build(plank),looseGlass:build(bottle),dryGrass:tussock()};
  models.looseChain.children[0].material=new MeshStandardMaterial({vertexColors:true,roughness:.32,metalness:.48});
  models.looseGlass.children[0].material=new MeshStandardMaterial({vertexColors:true,roughness:.14,metalness:.24});
  const first=space.rattles.length;
  layFooting(space);
  for(let i=first;i<space.rattles.length;i++){
    const r=space.rattles[i],{kind,x,y,z,yaw}=r;
    if(kind==='looseStone'){stones.push(r);continue;}
    const root=new Group();
    root.position.set(x,contactHeight(space,x,z,y),z);root.rotation.set(0,yaw,0,'YXZ');
    if(y===space.ground(x,z)){
      const dx=.3*Math.cos(yaw),dz=-.3*Math.sin(yaw);
      root.rotation.z=Math.atan2(ground(space,x+dx,z+dz)-ground(space,x-dx,z-dz),.6);
      root.rotation.x=Math.atan2(ground(space,x+dz,z-dx)-ground(space,x-dz,z+dx),.6);
    }
    if(kind==='twig'){
      root.position.y+=.007;
      for(const piece of sticks[props.length%3])root.add(piece.clone());
    }else if(kind==='looseTin'){
      const tin=tins.children[(props.length+1)%2].clone();
      tin.position.set(0,.052,0);tin.rotation.z=Math.PI/2;root.add(tin);
    }else root.add(models[kind].clone());
    scene.add(root);props.push({root,r});
  }
  const scatter=shingle(scene,space,stones);
  return game=>{
    scatter(game);
    for(let j=0;j<props.length;j++){
      const {root,r}=props[j];
      root.visible=game.eye.distanceToSquared(r)<20**2;
      if(!root.visible)continue;
      const age=game.time-r.at,hit=r.at>=0,piece=root.children[0];
      if(r.kind==='twig'){
        if(root.userData.hit===hit)continue;
        root.userData.hit=hit;
        for(let i=0;i<2;i++){
          const p=root.children[i],s=2*i-1;
          p.position.set(hit?s*.012:0,hit?-.039:0,hit?-s*.016:0);
          p.rotation.z=hit?s*.112:0;
        }
      }else if(r.kind==='dryGrass'){
        const bend=hit&&age<.84?Math.sin(13*age)*Math.exp(-4.6*age):0;
        piece.scale.y=1-.52*Math.abs(bend);piece.rotation.z=.43*bend;
      }else if(r.kind==='looseTin'){
        const roll=hit&&age<1.7?1.85*Math.sin(12*age)*Math.exp(-2.6*age):0;
        piece.rotation.x=roll;piece.position.z=.051*roll;
      }else if(r.kind==='looseBoard'){
        const tilt=hit&&age<.74?.041*(1-Math.sin(27*age)*Math.exp(-5*age)): .041;
        piece.rotation.z=tilt;piece.position.y=.409*tilt;
      }else{
        const kick=hit&&age<.6?Math.sin(34*age)*Math.exp(-7*age):0;
        piece.position.y=.014*Math.abs(kick);piece.rotation.y=.09*kick;
      }
    }
  };
}
