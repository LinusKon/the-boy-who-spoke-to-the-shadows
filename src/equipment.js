import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {recordings, smooth, station, songTime} from './rules.js';
import {fieldcraft, snag} from './fieldcraft.js';
import {contactHeight, powder} from './flour.js';
import {land, strikes} from './tins.js';
import {mechanisms} from './ambush-art.js';
import {paint} from './armory/finishes.js';
import {torchHand} from './armory/hands.js';

const HALF=Math.PI/2, TAU=Math.PI*2;
function sheet(width,height,draw){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// One sheet for everything that isn't metal, so that wood, cord and enamel
// still share a draw. Timber above, scuffed paint, then three-ply twine that
// wraps along its length.
const bay=.9;
function stock(ctx,rand,oak){
  ctx.drawImage(oak,210,130,966,483,0,0,1024,512);
  ctx.fillStyle='#ddd';ctx.fillRect(0,512,1024,256);
  for(let i=0;i<9000;i++){
    ctx.fillStyle=i%2?'#615b521e':'#fffffe44';
    ctx.fillRect(1024*rand(),512+255*rand(),rand()**10*31+1,1.3);
  }
  ctx.save();ctx.beginPath();ctx.rect(0,768,1024,256);ctx.clip();
  ctx.fillStyle='#d6d0c4';ctx.fillRect(0,768,1024,256);
  const lay=1024/48;
  function strand(x,y,length,color,width){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();
    ctx.moveTo(x+(y-768)/4,y);ctx.lineTo(x+(y+length-768)/4,y+length);ctx.stroke();
  }
  for(let i=-4;i<50;i++)for(const [color,width,shift] of [['#6b5b4766',13,0],['#33271cd9',5,0],['#fffaf09c',4,-9]])
    strand(i*lay+shift,768,256,color,width);
  for(let i=0;i<5200;i++)strand(rand()*1100-70,768+rand()*250,12+rand()*50,i%3?'#5a472f3d':'#fffbee6e',.8);
  ctx.restore();
}
function toolbox(finishes){
  const sheet=paint(1024,1024,(ctx,rand)=>stock(ctx,rand,finishes.oak.map.image));
  sheet.wrapS=T.RepeatWrapping;
  const m=[new T.MeshStandardMaterial({map:sheet,bumpMap:sheet,bumpScale:.0011,vertexColors:true,roughness:.79}),finishes.scrap];
  const size=new T.Vector3(),tint=new T.Color(),bright=new T.Color(0xbdb8ab);
  let piece=0;
  // Grain follows the longest side of each stick and closes across the ends.
  function saw(g,shade){
    g.computeBoundingBox();g.boundingBox.getSize(size);
    const low=g.boundingBox.min.toArray(),extent=size.toArray(),{position:p,normal:n,uv}=g.attributes;
    const length=extent.indexOf(Math.max(...extent)),start=piece*.618%1*Math.max(0,1-extent[length]/bay);
    const lift=piece*.382%1*Math.max(0,1-2*Math.max(...extent.filter((_,i)=>i!==length))/bay);
    const at=(i,axis)=>(p.array[i*3+axis]-low[axis])/bay;
    for(let i=0;i<p.count;i+=3){
      const face=[0,1,2].map(k=>Math.abs(n.array[i*3+k]+n.array[i*3+3+k]+n.array[i*3+6+k]));
      const across=face.indexOf(Math.max(...face)),end=across===length;
      const run=end?(length+1)%3:length,over=3-across-run;
      for(let j=i;j<i+3;j++){
        uv.setXY(j,start+at(j,run),.506+.488*(lift+2*at(j,over)));
        if(end)shade[j]*=.62;
      }
    }
  }
  return function build(draw){
    const parts=[[],[]];
    // finish: 0 paint, 1 metal, 2 timber, 3 cord
    const put=(g,x,y,z,color,finish=0,rx=0,ry=0,rz=0)=>{
      const rounded=g instanceof RoundedBoxGeometry,shape=g.parameters;
      // Index-less geometry lets a rounded case and a turned metal axle share a batch.
      if(g.index)g=g.toNonIndexed();
      const {position:{count},normal,uv}=g.attributes,shade=new Float32Array(count).fill(1),v=new Float32Array(count*3);
      piece++;
      if(finish===2)saw(g,shade);
      else if(finish===3){
        const long=shape.path?shape.path.getLength():TAU*shape.radius,thick=shape.path?shape.radius:shape.tube;
        for(let i=0;i<count;i++)uv.setXY(i,uv.getX(i)*long/(thick*112)+piece*.37,.005+.24*uv.getY(i));
      }else if(!finish)for(let i=0;i<count;i++)uv.setXY(i,(piece%4+.01+.98*uv.getX(i))/4,.255+.24*uv.getY(i));
      for(let i=0;i<count;i++){
        tint.set(color).multiplyScalar(shade[i]);
        if(rounded){
          // Handling rubs the arris bright before it touches the face.
          const edge=2.36*(1-Math.max(Math.abs(normal.getX(i)),Math.abs(normal.getY(i)),Math.abs(normal.getZ(i))));
          if(finish===1)tint.lerp(bright,.4*edge);else tint.multiplyScalar(1+.42*edge);
        }
        tint.toArray(v,i*3);
      }
      g.setAttribute('color',new T.BufferAttribute(v,3));
      g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
      parts[finish===1?1:0].push(g);
    };
    const box=(x,y,z,w,h,d,r,col,finish=0)=>put(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),x,y,z,col,finish);
    const ring=(x,y,z,r,t,col,finish,axis=HALF,steps=28)=>put(new T.TorusGeometry(r,t,steps>28?8:5,steps),x,y,z,col,finish||3,axis);
    const turn=(x,y,z,a,b,h,col,finish,rot=0,steps=24)=>put(new T.CylinderGeometry(a,b,h,steps),x,y,z,col,finish,rot);
    const wire=(pts,r,col,finish)=>put(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v))),Math.max(8,pts.length*4),r,6),0,0,0,col,finish||3);
    const group=new T.Group(); draw({put,box,turn,ring,wire});
    parts.forEach((list,i)=>{
      if(!list.length)return;
      const mesh=new T.Mesh(mergeGeometries(list),draw===flashlight?finishes.housing:m[i]);
      mesh.receiveShadow=true;mesh.castShadow=draw!==flashlight;group.add(mesh);
    });
    return group;
  };
}

const ink=0x282721, steel=0xa9ab9d, brass=0xa38140, linen=0xd0bc8a;
function tape({box,turn,put}){
  box(0,.011,0,.193,.022,.128,.006,0x2b2b25);
  box(0,.022,-.008,.167,.002,.086,0,0x824531);
  box(0,.023,.003,.113,.002,.032,0,ink);
  box(0,.024,.045,.127,.005,.031,.003,0x302f2d);
  for(let side of [-1,1]){
    const x=side*.043;
    put(new T.TorusGeometry(.012,.002,5,28),x,.025,.002,linen,0,HALF);
    turn(x,.025,.002,.009,.009,.003,0x1a1615,1);
    for(let j=0;j<6;j++)box(x+Math.sin(j*TAU/6)*.009,.027,.002+Math.cos(j*TAU/6)*.009,.003,.001,.003,0,linen);
    for(let z of [-.053,.053])turn(side*.084,.023,z,.003,.003,.001,steel,1);
  }
}
function label(name){
  const tex=sheet(384,68,ctx=>{
    ctx.fillStyle='#dac591';ctx.fillRect(0,0,384,68);ctx.fillStyle='#715537';ctx.fillRect(0,56,384,2);
    ctx.fillStyle='#31291e';ctx.font='italic 40px Georgia,serif';ctx.translate(18,45);ctx.rotate(-.02);ctx.fillText(name,0,0,352);
  });
  const sticker=new T.Mesh(new T.PlaneGeometry(.159,.028),new T.MeshStandardMaterial({map:tex}));
  sticker.rotation.x=-HALF; sticker.position.set(0,.024,-.035);
  return sticker;
}
function deck({box,turn}){
  box(0,.029,0,.24,.058,.285,.012,0x24211f);
  box(0,.057,0,.233,.006,.266,.005,0x8e8879,1);
  box(0,.063,.014,.202,.014,.130,.006,0x323a3c,1);
  box(0,.07,.009,.16,.002,.056,.003,0x191819);
  for(const x of [-.048,.048])turn(x,.072,.009,.018,.018,.006,0x7e724e,1);
  for(let i=0;i<14;i++)box(0,.0603,-.118+i*.004,.141,.001,.002,0,ink);
  for(let i=-2;i<=2;i++)box(i*.039,.068,.11,.036,i?.019:.006,.034,.002,i===-2?0x94301c:0xdacba6);
}
function shortwave(scene,build){
  const set=build(({box,turn,ring,put})=>{
    box(0,.097,0,.318,.194,.091,.009,0x392822);
    box(0,.099,.038,.307,.180,.024,.003,steel,1);
    box(0,.101,.051,.294,.165,.008,.002,ink);
    for(const x of [-.118,.118]){
      box(x,.212,-.006,.011,.055,.012,.002,steel,1);
    }
    box(0,.238,-.006,.247,.013,.02,.003,ink);
    for(const [y,r] of [[.105,.031],[.046,.018]]){
      turn(.103,y,.060,r,r,.018,ink,0,HALF);
      ring(.103,y,.067,r,.0017,brass,1,0);
      turn(.103,y,.07,.86*r,.86*r,.004,steel,1,HALF);
      box(.104,y+r*.6,.073,.002,r*.37,.001,0,ink);
    }
    for(let i=0;i<3;i++){
      const r=.00364-i*.00089,a=.38,t=.055+i*.11;
      put(new T.CylinderGeometry(r,r,.113,10),.141+Math.sin(a)*t,.189+Math.cos(a)*t,-.026,steel,1,0,0,-a);
    }
  });
  const grille=sheet(512,320,ctx=>{
    ctx.fillStyle='#978b75';ctx.fillRect(0,0,512,320);
    for(let cy=8;cy<314;cy+=8)for(let cx=7+cy%16/2;cx<506;cx+=9){
      const rim=Math.hypot(cx-256,cy-160)/150;
      ctx.fillStyle=rim>1?'#463e34':rim>.79?'#2b231b':'#120f0f';
      ctx.beginPath();ctx.arc(cx,cy,3.55,0,TAU);ctx.fill();
    }
  });
  const label=sheet(864,104,ctx=>{
    ctx.fillStyle='#443c31';ctx.fillRect(0,0,864,104);
    ctx.fillStyle='#fff2bb';ctx.font='23px sans-serif';ctx.fillText('FM',22,31);ctx.fillText('MHz',790,31);
    ctx.fillStyle='#ebdbaa';
    for(let i=0;i<=100;i++){
      const x=i*6.5+94;
      ctx.fillRect(x,39,2,i%10?7:15);
      if(i%10===0)ctx.fillText(88+i/5,x-15,31);
    }
    ctx.fillStyle='#e5a35c';ctx.font='18px sans-serif';ctx.fillText('MW',24,86);
    for(let i=0;i<10;i++)ctx.fillText(540+120*i,83+i*72,86);
  });
  const speaker=new T.Mesh(new T.PlaneGeometry(.194,.115),new T.MeshStandardMaterial({map:grille,bumpMap:grille,bumpScale:.0009,roughness:.53,metalness:.34}));
  const dial=new T.Mesh(new T.PlaneGeometry(.278,.033),new T.MeshStandardMaterial({map:label,emissiveMap:label,emissive:0xffbc54,roughness:.22}));
  const cursor=new T.Mesh(new T.PlaneGeometry(.0026,.029),new T.MeshStandardMaterial({color:0xb81d13,emissive:0xff371c}));
  speaker.position.set(-.043,.082,.056);dial.position.set(0,.161,.056);cursor.position.set(0,.161,.0565);
  set.add(speaker,dial,cursor);set.position.copy(station);set.rotation.y=1.42;scene.add(set);
  return game=>{
    set.visible=game.eye.distanceToSquared(set.position)<37**2;
    if(!set.visible)return;
    const t=songTime(game),drift=smooth(station.lost,station.off,t);
    cursor.position.x=-.037+.129*drift+.006*drift*(1-drift)*Math.sin(63*t);
    dial.material.emissiveIntensity=cursor.material.emissiveIntensity=(1-drift)*1.9;
  };
}
function spool({turn,ring,wire}){
  turn(0,.069,0,.069,.066,.114,linen);
  for(const y of [.009,.124]){
    turn(0,y,0,.079,.079,.013,0xb0906e,2);
  }
  for(let i=0;i<18;i++)ring(0,.019+i*.0053,0,.067+i*.00013,.0028,i%3?0xbe9d65:linen,0,HALF+Math.cos(i)*.027);
  turn(0,.13,0,.026,.026,.015,0x8e7356,2);turn(0,.139,0,.01,.01,.001,ink);
  wire([[.068,.063,.018],[.087,.03,.065],[.09,.004,.102],[.039,.003,.105],[-.065,.003,.080]],.0028,linen);
}
function tin({put,turn,ring},s,half){
  // Hollow drawn steel; the ridges are pressed into a slightly dented shell.
  const top=2*half,skin=[new T.Vector2(.049,.003)];
  for(let h=.039;h<.102;h+=.013){
    skin.push(new T.Vector2(.049,h-.002),new T.Vector2(.051,h),new T.Vector2(.049,h+.002));
  }
  skin.push(new T.Vector2(.049,top));
  const outer=new T.LatheGeometry(skin,36),p=outer.attributes.position;
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i));
    const dent=1-.047*Math.sin(Math.PI*p.getY(i)/top)*Math.max(0,Math.sin(a+.47*s))**19;
    p.setXYZ(i,p.getX(i)*dent,p.getY(i),p.getZ(i)*dent);
  }
  outer.computeVertexNormals();put(outer,0,-half,0,s>0?0xe4dfd6:0xc9bda8,1);
  put(new T.LatheGeometry([new T.Vector2(.047,top),new T.Vector2(.045,.006)],36),0,-half,0,0x75664b,1);
  turn(0,.003-half,0,.047,.047,.005,0x4c4031,1);
  for(const k of [.004,top])ring(0,k-half,0,.048,.0026,steel,1);
}

function tinPair(build){
  const loose=new T.Group();
  const pair=[-1,1].map(s=>{
    const half=s<0?.062:.07,height=s<0?.07:.1;
    const shell=build(draw=>tin(draw,s,half));
    shell.position.set(s*.051,half,s*.024);loose.add(shell);
    const tie=build(({wire})=>wire([[0,0,0],[.007,-.02,s*.02],[0,height+half-.201,s*.024+.048]],.002,linen));
    return {shell,tie,s,half,height};
  });
  function hang(body){
    return pair.map(({shell,tie,s,half,height})=>{
      const pivot=new T.Group(),can=shell.clone(),knot=tie.clone();
      pivot.position.set(s*.051,.201,0);can.position.set(0,height-.201,s*.024);
      pivot.add(knot,can);body.add(pivot);
      return {pivot,can,knot,s,half,height};
    });
  }
  return {loose,hang};
}

function swing(model,t,time){
  const brush=t.rang!==undefined,age=time-(brush?t.rang:t.armed-.75);
  if(age>1&&model.still)return;
  model.still=age>1;
  let kick=0;
  if(!model.still)for(const [when,strength] of brush?strikes.brush:strikes.place){
    const dt=age-when;
    if(dt<0)break;
    kick+=strength*Math.exp(-5*dt)*Math.sin(23*dt);
  }
  for(const {pivot,s} of model.tins){
    pivot.rotation.x=kick*(brush?.48:.25)*(1+s*.24);
    pivot.rotation.z=s*Math.abs(kick)*.15;
  }
}

function spill(space,model,t,time){
  if(model.settled)return;
  const age=time-t.fallen,c=Math.cos(t.yaw),sn=Math.sin(t.yaw);
  for(let i=0;i<model.tins.length;i++){
    const piece=model.tins[i],{pivot,can,knot,s,half,height}=piece;
    if(knot.visible){
      knot.visible=model.span.visible=false;
      const dx=piece.dx=Math.min(.29,t.width-.18),dz=i?.13:.086;
      const x=t.x+s*(c*(.051+dx)+sn*(.024+dz)),z=t.z+s*(-sn*(.051+dx)+c*(.024+dz));
      // Near a ledge or wall, stay on the clear strip under the wire.
      piece.dz=Math.abs(space.walkY(x,z,t.y,.075,.105)-t.y)<.12?dz:-.024;
      piece.spin=-Math.hypot(dx,piece.dz)/.051;
      pivot.rotation.set(0,Math.atan2(-piece.dz,dx)+(i?0:Math.PI),0);
      can.position.set(0,0,0);
    }
    const flight=Math.min(1,age/land[i]),roll=1-(1-Math.min(1,age/(i?.81:.66)))**3;
    const x=s*(.051+piece.dx*roll),z=s*(.024+piece.dz*roll);
    const wx=t.x+c*x+sn*z,wz=t.z-sn*x+c*z;
    const ground=contactHeight(space,wx,wz,space.level(wx,wz,t.y))-t.y;
    const tilt=HALF*flight,bounce=age-land[i];
    // The lowest point moves from the bottom seam to the cylindrical side.
    const radius=half*Math.cos(tilt)+.051*Math.sin(tilt);
    const lift=bounce<0?(height-half)*(1-flight)+.117*flight*(1-flight):
      .035*Math.abs(Math.sin(25*bounce))*Math.exp(-8*bounce);
    pivot.position.set(x,ground+radius+lift,z);
    can.rotation.set(tilt,piece.spin*roll,0);
  }
  model.settled=age>=.81;
}
function flash({box,turn,put}){
  box(0,.027,0,.145,.052,.092,.008,0x97402f);
  box(0,.056,0,.103,.029,.094,.009,0x332f27);
  box(0,.109,0,.086,.095,.086,.009,0xbaab87,1);
  for(let i=0;i<4;i++){
    const a=i*HALF;
    put(new T.CylinderGeometry(.033,.033,.002,24),.043*Math.sin(a),.114,.043*Math.cos(a),0x535968,1,HALF,a);
    const bulb=new T.IcosahedronGeometry(.018,1);bulb.scale(.81,1.32,.39);
    put(bulb,.045*Math.sin(a),.114,.045*Math.cos(a),0xe5e1cc,1,0,a);
  }
  turn(0,.155,0,.024,.024,.01,steel,1);
}

function flashlight({box,ring,turn}){
  const barrel=0x3b3d3b, collar=0xb5b0a4,fine=64;
  turn(0,0,0,.028,.029,.235,barrel,1,HALF,fine);
  turn(0,0,-.108,.03,.048,.073,barrel,1,HALF,fine);
  turn(0,0,-.161,.047,.048,.043,0x343737,1,HALF,fine);
  turn(0,0,-.184,.042,.042,.003,0xd7dbd2,1,HALF,fine);
  for(let i=0;i<6;i++)ring(0,0,-.143-i*.0076,.047,.0019,i===0||i===5?collar:barrel,1,0,fine);
  for(const z of [.105,.115,-.074,-.080])ring(0,0,z,.030,.0023,collar,1,0,fine);
  for(let i=0;i<24;i++){
    const a=TAU*i/24;
    turn(Math.sin(a)*.027,Math.cos(a)*.027,.026,.002,.002,.15,barrel,1,HALF,8);
  }
  box(0,.029,-.050,.028,.008,.042,.003,0x918874,1);
  box(0,.034,-.048,.016,.005,.026,.002,0x302d26,1);
  for(let k=0;k<6;k++)box(0,.037,-.058+k*.004,.014,.001,.001,0,collar,1);
}

function spike({put,ring}){
  put(new T.CylinderGeometry(.0125,.016,.25,7),0,.128,0,0xb39c80,2);
  for(let i=0;i<3;i++)ring(0,.19+i*.006,0,.016,.003,linen);
}

function glintMap(){
  return sheet(96,96,ctx=>{
    const halo=ctx.createRadialGradient(48,48,0,48,48,46);
    halo.addColorStop(0,'#fff');halo.addColorStop(.13,'#ffd791b4');halo.addColorStop(1,'#ffbe8900');
    ctx.fillStyle=halo;ctx.fillRect(0,0,96,96);ctx.fillStyle='#ffffeee8';
    ctx.beginPath();ctx.moveTo(48,10);ctx.lineTo(50,46);ctx.lineTo(80,48);ctx.lineTo(50,50);
    ctx.lineTo(48,86);ctx.lineTo(46,50);ctx.lineTo(16,48);ctx.lineTo(46,46);ctx.fill();
  });
}

export function makeEquipment(scene,space,finishes){
  const build=toolbox(finishes),tune=shortwave(scene,build);
  const gear=fieldcraft(build,sheet),drag=snag(scene,space,build);
  const flour=powder(scene,space,sheet);
  const pair=tinPair(build),mounted=mechanisms(build);
  const prop={cord:build(spool),can:pair.loose,flash:build(flash),cassette:build(tape),flour:gear.flour,wedge:gear.wedge};
  const spikeMesh=build(spike),tiedWire=build(({put})=>put(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(-.5,.201,0),new T.Vector3(.5,.201,0)),1,.0032,6),0,0,0,0xe8d9b4,3));
  const recorder=build(deck),torch=build(flashlight);
  torch.add(torchHand(finishes));
  const matte=new T.MeshBasicMaterial({transparent:true,opacity:.63,depthWrite:false});
  const glow=glintMap();
  scene.add(recorder,torch);
  const spots=[...space.tapes,...space.loot].map((item,i)=>{
    const mesh=(prop[item.kind]||prop.cassette).clone();
    if(!item.kind)mesh.add(label(recordings[item.id].no+' / '+recordings[item.id].title));
    mesh.position.copy(item);mesh.rotation.y=item.yaw||0;
    const spark=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffe1a6}));
    spark.position.y=item.kind==='flour'?.347:item.kind==='wedge'?.105:item.kind?.16:.039;
    spark.scale.setScalar(.125);mesh.add(spark);scene.add(mesh);
    return {mesh,item,spark,phase:i*3.612};
  });
  const laid=new Map(),fallen=[],previews={};
  function setup(kind,ghost=false){
    const body=new T.Group(),model={body};
    if(mounted[kind])model.animate=mounted[kind](body);
    else{
      const brace=kind==='brace',snare=kind==='snare';
      const post=brace?gear.brace:snare?gear.pin:spikeMesh;
      model.near=post.clone();model.far=(kind==='flour'?gear.upright:post).clone();
      body.add(model.near,model.far);
      if(!brace){model.span=(snare?gear.loop:tiedWire).clone();body.add(model.span);}
      if(kind==='can')model.tins=pair.hang(body);
      if(kind==='flash')body.add(prop.flash.clone());
    }
    if(ghost)body.traverse(o=>{if(o.isMesh){o.material=matte;o.castShadow=false;}});
    body.visible=!ghost;scene.add(body);
    return model;
  }
  function rig({body,near,far,span,animate},t){
    body.position.copy(t);body.rotation.set(0,t.yaw,0,'YXZ');
    if(animate){
      body.visible=!!t.anchor;
      if(body.visible){
        body.position.y+=t.height;
        if(t.kind==='drop')body.scale.x=t.width/.43;
      }
      return;
    }
    const r=Math.max(.24,t.width);
    if(t.kind==='brace'){
      near.position.set(.44*r,.022,-.145);near.rotation.y=Math.PI;
      far.position.set(.44*r,.022,.145);return;
    }
    span.scale.x=r*2;near.position.x=-r;far.position.x=r;
    if((t.kind==='snare'||t.kind==='flour')&&t.valid){
      const dx=r*Math.cos(t.yaw),dz=-r*Math.sin(t.yaw);
      const left=contactHeight(space,t.x-dx,t.z-dz,space.level(t.x-dx,t.z-dz,t.y));
      const right=contactHeight(space,t.x+dx,t.z+dz,space.level(t.x+dx,t.z+dz,t.y));
      if(Number.isFinite(left+right)){
        body.position.y=(left+right)/2;
        body.rotation.z=Math.atan2(right-left,2*r);
      }
    }
  }
  for(const kind of ['can','flash','flour','snare','brace','drop','lure'])previews[kind]=setup(kind,true);
  let preview;
  return {torch,rope:drag.rope,mark:flour.mark,
    reset(){
      flour.reset();
      if(preview)preview.body.visible=false;
      for(const model of laid.values())scene.remove(model.body);
      for(const {model} of fallen)scene.remove(model.body);
      fallen.length=0;laid.clear();
    },
    update(game){
      tune(game);flour.update(game);drag.update(game);
      for(const {mesh,item,spark,phase} of spots){
        const dist=game.eye.distanceToSquared(item);
        mesh.visible=dist<460&&!(item.kind?game.taken.has(item):game.found.has(item.id));
        if(!mesh.visible)continue;
        const light=(.07+smooth(.84,1,Math.sin(game.time*2.9+phase)))*smooth(144,4,dist);
        spark.visible=light>.055;spark.material.opacity=light;
        spark.scale.setScalar(.09+Math.sqrt(dist)*.013);
      }
      recorder.visible=!!game.recorder;
      if(game.recorder){recorder.position.copy(game.recorder);recorder.rotation.y=game.recorder.yaw;}
      for(const [t,model] of laid)if(!game.traps.includes(t)){
        if((model.tins||model.animate)&&t.fallen!==undefined){
          fallen.push({model,t});
          if(fallen.length>8)scene.remove(fallen.shift().model.body);
        }else scene.remove(model.body);
        laid.delete(t);
      }
      for(let i=fallen.length-1;i>=0;i--){
        const {model,t}=fallen[i];
        if(model.tins)spill(space,model,t,game.time);
        else if(!model.settled&&model.animate(t,game.time)){
          model.settled=true;
          if(t.kind==='lure'){scene.remove(model.body);fallen.splice(i,1);}
        }
      }
      for(const t of game.traps){
        let model=laid.get(t);
        if(!model){
          // Refitting a lintel replaces the sprung catch and clears its old timber.
          if(t.kind==='drop'){
            const i=fallen.findIndex(o=>o.t.anchor===t.anchor);
            if(i>=0){scene.remove(fallen[i].model.body);fallen.splice(i,1);}
          }
          model=setup(t.kind);rig(model,t);laid.set(t,model);
        }
        if(model.tins)swing(model,t,game.time);
        else if(model.animate)model.animate(t,game.time);
      }
      if(preview)preview.body.visible=false;
      if(game.preview){
        preview=previews[game.preview.kind];preview.body.visible=true;
        rig(preview,game.preview);matte.color.setHex(game.preview.valid?0xf7d8aa:0xc13521);
      }
    }
  };
}
