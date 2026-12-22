import * as T from 'three';

const pi=Math.PI, tau=pi*2, hemp=0xc7a46c, tar=0x6a492a, brass=0xb88c4c;

// Printed twice around the bag, with the seam on the narrow side.
function millPrint(ctx){
  const red='#903d2c',navy='#263f4e';
  ctx.fillStyle='#efdeb4';ctx.fillRect(0,0,512,512);
  ctx.textAlign='center';
  function line(name,y,size,color){
    ctx.fillStyle=color;ctx.font=`bold ${size}px Georgia,serif`;ctx.fillText(name,256,y,285);
  }
  for(const y of [133,436]){
    ctx.fillStyle=red;ctx.fillRect(0,y,512,8);ctx.fillRect(0,y+12,512,2);
  }
  line('BAYOU',210,75,navy);
  line('ROLLER MILLS',233,21,red);
  // Wheat ears either side of the mill wheel.
  for(const s of [-1,1]){
    ctx.save();ctx.translate(256+s*58,301);ctx.rotate(.63*s);
    ctx.fillStyle=red;ctx.fillRect(-1,-69,3,85);
    for(let i=0;i<6;i++)for(const a of [-1,1]){
      ctx.beginPath();ctx.ellipse(a*8,-62+i*12,5,12,-a*.65,0,tau);ctx.fill();
    }
    ctx.restore();
  }
  ctx.save();ctx.translate(256,278);ctx.strokeStyle=navy;ctx.lineWidth=5;
  for(const r of [7,29,35]){ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.stroke();}
  for(let i=0;i<10;i++){ctx.rotate(tau/10);ctx.fillStyle=navy;ctx.fillRect(-2,7,4,27);}
  ctx.restore();
  line('FLOUR',376,77,red);line('ALL PURPOSE',405,27,navy);line('NET WT.  5 LB',427,16,navy);
  for(let i=0;i<512;i+=3){
    ctx.fillStyle='#70533316';ctx.fillRect(i,0,1,512);ctx.fillRect(0,i,512,1);
  }
  for(let i=0;i<9000;i++){
    ctx.fillStyle=i%4?'#805c3422':'#fff3c582';ctx.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*3,1.4);
  }
  const dirt=ctx.createLinearGradient(0,0,0,512);
  dirt.addColorStop(0,'#77411b36');dirt.addColorStop(.35,'#58321500');dirt.addColorStop(.8,'#58321500');dirt.addColorStop(1,'#63311989');
  ctx.fillStyle=dirt;ctx.fillRect(0,0,512,512);
}

function sack(build,sheet){
  const profile=[[.341,.058,.041],[.316,.045,.033],[.292,.023,.018],[.28,.025,.019],
    [.253,.075,.049],[.233,.099,.064],[.195,.103,.073],[.131,.11,.078],
    [.073,.113,.08],[.041,.111,.078],[.014,.104,.072],[0,.086,.061],[0,0,0]];
  const sides=40,cloth=new T.CylinderGeometry(1,1,1,sides,profile.length-1,true,-pi/2);
  const {position,uv}=cloth.attributes;
  profile.forEach(([y,w,d],j)=>{
    for(let i=0;i<=sides;i++){
      const a=tau*i/sides-pi/2,k=j*(sides+1)+i;
      const ripple=Math.cos(11*a+y*17)+.53*Math.sin(16*a-y*26);
      const pinch=1+ripple*(y>.273?.16:y>.23?.049:.016);
      const u=Math.sin(a),v=Math.cos(a);
      position.setXYZ(k,w*Math.sign(u)*Math.abs(u)**.72*pinch-.018*y*y*9,
        y+(j===0?.01:Math.min(y*.14,.003))*Math.sin(5*a+j),d*Math.sign(v)*Math.abs(v)**.72*pinch);
      uv.setXY(k,2*i/sides,y/.341);
    }
  });
  cloth.computeVertexNormals();
  const print=sheet(512,512,millPrint);print.wrapS=T.RepeatWrapping;
  const bag=new T.Mesh(cloth,new T.MeshStandardMaterial({map:print,side:T.DoubleSide,roughness:.97,bumpMap:print,bumpScale:.00038}));
  bag.castShadow=bag.receiveShadow=true;
  const ties=build(({wire,turn,ring})=>{
    turn(-.014,.297,0,.025,.019,.008,tar);
    for(let i=0;i<3;i++)ring(-.014,.28+i*.006,0,.025,.0036,i===1?tar:hemp);
    for(const s of [-1,1]){
      wire([[-.014,.285,.026],[s*.036-.014,.308,.036],[s*.049-.014,.286,.041],[-.014,.285,.026],
        [s*.039-.014,.253,.054],[s*.044-.014,.199,.075]],.0028,hemp);
    }
  });
  ties.add(bag);return ties;
}

function grain(ctx){
  ctx.fillStyle='#ad713e';ctx.fillRect(0,0,512,256);
  for(let i=0;i<680;i++){
    const y=Math.random()*256,x=Math.random()*550-220;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineWidth=.35+Math.random()**4*6;
    ctx.strokeStyle=i%3?'#55290536':'#ffe4ae40';
    const swell=13*Math.sin(y*.054);
    ctx.bezierCurveTo(x+108,y+swell,x+200,y-swell,x+35+Math.random()*440,y+1);ctx.stroke();
  }
  for(let i=0;i<2300;i++){
    ctx.fillStyle=i%2?'#582a1073':'#ebc78152';ctx.fillRect(Math.random()*512,Math.random()*256,1+Math.random()**5*28,1);
  }
  // A chipped vermilion witness stripe at the heel.
  for(let i=0;i<256;i++){
    ctx.fillStyle=i%4?'#91381cc2':'#6a270a98';ctx.fillRect(394+Math.random()**6*34,i,39-Math.random()**8*41,1);
  }
}

function stop(build,sheet){
  const outline=new T.Shape();outline.moveTo(-.115,0);outline.lineTo(.115,0);
  outline.lineTo(.115,.081);outline.lineTo(.089,.081);outline.lineTo(-.115,.005);outline.closePath();
  const oak=new T.ExtrudeGeometry(outline,{depth:.091,bevelSegments:1,bevelThickness:.003,bevelSize:.003});
  oak.translate(0,.003,-.0455);oak.rotateY(-pi/2);
  const {position,normal,uv}=oak.attributes;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const end=Math.abs(normal.getZ(i))>.9,side=Math.abs(normal.getX(i))>.9;
    uv.setXY(i,end?.5+x/.18:.5+z/.24,side||end?.06+y*10:.55+x*8);
  }
  const map=sheet(512,256,grain);
  const cut=new T.Mesh(oak,new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.00044,roughness:.83}));
  cut.castShadow=cut.receiveShadow=true;
  const handle=build(({ring,turn,wire})=>{
    for(const x of [-.026,.026])turn(x,.087,.1,.005,.006,.002,brass,1);
    ring(0,.052,.121,.014,.003,brass,1,0);
    wire([[0,.056,.119],[.019,.069,.134],[.041,.037,.147],[.011,.026,.137],[0,.056,.119]],.004,hemp);
    wire([[-.017,.087,.094],[-.02,.083,.079],[-.011,.076,.062]],.0015,tar);
  });
  handle.add(cut);return handle;
}

// The two strands exchange the top of the loop every half turn, including
// at the seam. Use an elliptical guide rather than stretching round tubing.
function noose({put,wire}){
  for(const s of [-1,1]){
    const path=[];
    for(let i=0;i<160;i++){
      const a=tau*i/160,b=32*a,d=s*.0058*Math.cos(b);
      path.push(new T.Vector3((.48+d)*Math.cos(a),.017+s*.0058*Math.sin(b),(.247+d)*Math.sin(a)+.021*Math.sin(3*a)));
    }
    put(new T.TubeGeometry(new T.CatmullRomCurve3(path,true),160,.0066,5,true),0,0,0,s>0?0xdcc294:0xa98659,3);
  }
  for(let i=0;i<5;i++){
    const z=(i-2)*.009;
    wire([[-.503,.004,z],[-.502,.031,z],[-.478,.042,z],[-.461,.018,z],[-.466,.005,z]],.005,i%2?tar:hemp);
  }
  wire([[-.484,.029,.01],[-.408,.015,.109],[-.306,.012,.129],[-.276,.009,.089]],.005,hemp);
}

export function fieldcraft(build,sheet){
  const flour=sack(build,sheet),oak=stop(build,sheet);
  const wedge=build(({wire})=>{
    for(const z of [.009,.019,.029])wire([[-.107,.003,z],[-.109,.043,z],[-.064,.059,z],[.075,.059,z],[.109,.043,z],[.107,.003,z]],.004,hemp);
  });
  for(const s of [-1,1]){
    const block=oak.clone();block.position.set(.056*s,0,-.012);wedge.add(block);
  }
  const brace=build(({wire,box})=>{
    box(0,-.011,.063,.088,.022,.083,.003,0x8b705a,2);
    for(const s of [-1,1]){
      wire([[0,.053,.121],[.066*s,.063,.139],[.091*s,.025,.046],[.074*s,.007,-.042],[.063*s,.006,-.145]],.005,hemp);
    }
  });
  brace.add(oak);
  const upright=build(({box,ring,wire,turn})=>{
    box(0,.378,0,.038,.756,.041,.004,0xae947a,2);
    box(-.077,.738,0,.203,.036,.042,.004,0xc4a988,2);
    for(const y of [.2,.704,.716,.732])ring(0,y,0,.027,.004,hemp);
    for(const x of [-.146,-.135]){
      wire([[x,.626,.005],[x,.744,.029],[x,.765,0],[x,.737,-.03],[x,.63,-.005]],.004,hemp);
    }
    turn(-.139,.624,0,.021,.023,.037,tar);
    wire([[0,.201,0],[-.066,.218,.011],[-.112,.446,.065],[-.166,.626,.021]],.003,hemp);
  });
  const bag=flour.clone();bag.position.set(-.134,.342,0);bag.rotation.z=.066;upright.add(bag);
  const pin=build(({turn,ring})=>{
    turn(0,.048,0,.015,.02,.109,0xae957a,2);
    for(const y of [.023,.034,.045])ring(0,y,0,.019,.004,hemp);
  });
  return {flour,wedge,brace,upright,pin,loop:build(noose)};
}

// The loop hugs the checked forearm. Keep the peg planted until it tears
// out, then drag it on the same tread without inheriting the wrist roll.
export function snag(scene,space,build){
  const left=scene.getObjectByName('Karpus.L'),right=scene.getObjectByName('Karpus.R');
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),peg=new T.Vector3();
  const inverse=new T.Quaternion(),knot=new T.Vector3();
  const rope=new T.Group();
  const cuff=build(({ring,wire})=>{
    for(let i=0;i<3;i++)ring(0,.014*i,0,.097,.009,i%2?tar:hemp,0,pi/2+.081*i);
    wire([[.08,.015,.045],[.121,.038,.093],[.108,-.041,.127],[.084,-.018,.078]],.01,hemp);
    for(let i=-1;i<=1;i++)wire([[.105,-.029,.102],[.108+.015*i,-.058,.131],
      [.13+.042*i,-.104-.01*i,.151+.016*i]],.0029,i===1?tar:hemp);
  });
  const tail=build(({wire,ring,box})=>{
    wire([[0,0,0],[.018,.019,.153],[-.011,.005,.319],[.009,.014,.472],[0,.008,.624]],.011,hemp);
    wire([[0,.01,0],[.018,.028,.153],[-.009,.014,.319],[.037,.016,.372]],.005,tar);
    box(0,.012,.624,.181,.026,.029,.003,0xb69a7b,2);
    for(let i=-1;i<=1;i++)ring(i*.011,.012,.624,.021,.005,hemp,0,0);
  });
  // The moving-shadow tile is bound once, along local +Z. Keep this
  // axis on the taut strand, and turn only the cuff with the forearm.
  cuff.position.set(-.102,0,-.09);
  tail.scale.z=1.64;
  rope.add(cuff,tail);
  rope.visible=false;
  let pinnedAt;
  return {rope,update:ropeUpdate};
  function ropeUpdate(game){
    const h=game.hunter,claw=h.trapSide<0?left:right;
    rope.visible=!!claw&&h.mode!=='away'&&h.trap==='snare'&&h.slowUntil>game.time;
    if(!rope.visible){pinnedAt=undefined;return;}
    const p=claw.getWorldPosition(rope.position);
    axis.setFromMatrixPosition(claw.parent.matrixWorld).sub(p).normalize();
    p.addScaledVector(axis,.038);
    cuff.quaternion.setFromUnitVectors(up,axis);
    knot.set(.102,0,.09).applyQuaternion(cuff.quaternion);
    p.add(knot);
    const age=game.time-h.trapAt;
    if(pinnedAt!==h.trapAt||age>=1.65){
      pinnedAt=h.trapAt;
      const yaw=h.yaw+h.trapSide*.32+.21*Math.sin(8*age);
      const x=p.x+.53*Math.sin(yaw),z=p.z+.53*Math.cos(yaw);
      const floor=space.level(x,z,h.feet.y);
      const kick=age>=1.65&&age<1.91?Math.sin((age-1.65)*pi/.26):0;
      peg.set(x,(Math.abs(floor-h.feet.y)<.49?floor:h.feet.y)+.156*kick,z);
    }
    axis.subVectors(peg,p);
    tail.scale.z=axis.length()/.624;
    rope.rotation.set(Math.atan2(-axis.y,Math.hypot(axis.x,axis.z)),Math.atan2(axis.x,axis.z),0,'YXZ');
    inverse.copy(rope.quaternion).invert();
    cuff.position.copy(knot).negate().applyQuaternion(inverse);
    cuff.quaternion.premultiply(inverse);
  }
}
