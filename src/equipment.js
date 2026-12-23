import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {smooth,trapKeys} from './rules.js';
import {settingTins} from './setting-tins.js';
import {underfoot} from './underfoot.js';
import {fieldcraft, snag} from './fieldcraft.js';
import {contactHeight, powder} from './flour.js';
import {land, strikes} from './tins.js';
import {mechanisms} from './ambush-art.js';
import {paint} from './armory/finishes.js';
import {makeTorch} from './armory/torch.js';
import {matter} from './analog/matter.js';
import {laid} from './analog/cord.js';
import {whittled} from './analog/timber.js';

import {spoolBand,tin} from './analog/sundries.js';
import {prints,tapes} from './analog/prints.js';
import {makeWireless} from './analog/wireless.js';
import {keepsake} from './analog/cassette.js';
import {makeRecorder} from './analog/recorder.js';

const HALF=Math.PI/2, TAU=Math.PI*2;
function sheet(width,height,draw){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'));
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  return tex;
}

// One sheet for everything that isn't metal, so that wood, cord and enamel
// still share a draw. Timber above, scuffed paint, then jute.
const bay=.9;
function stock(ctx,rand,oak){
  ctx.drawImage(oak,210,130,966,483,0,0,1024,512);
  ctx.fillStyle='#ddd';ctx.fillRect(0,512,1024,256);
  for(let i=0;i<9000;i++){
    ctx.fillStyle=i%2?'#615b521e':'#fffffe44';
    ctx.fillRect(1024*rand(),512+255*rand(),rand()**10*31+1,1.3);
  }
  // Plain jute. The lay and its fibres are resolved in the shader.
  ctx.fillStyle='#d8cdb6';ctx.fillRect(0,768,1024,256);
  for(let i=0;i<5200;i++){ctx.fillStyle=i%3?'#7d684a22':'#fffbee3a';ctx.fillRect(rand()*1024,768+rand()*256,2+rand()*9,1);}
}
function toolbox(finishes,micro){
  const sheet=paint(1024,1024,(ctx,rand)=>stock(ctx,rand,finishes.oak.map.image));
  sheet.wrapS=T.RepeatWrapping;
  const m=[laid(new T.MeshStandardMaterial({map:sheet,bumpMap:sheet,bumpScale:.0011,vertexColors:true,roughness:.79}),micro),finishes.scrap];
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
      const mesh=new T.Mesh(mergeGeometries(list),m[i]);
      mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);
    });
    return group;
  };
}

const linen=0xd0bc8a;
// The ball of twine is a scan. Only its unravelling end and paper band are separate.
function spool({wire}){
  const end=TAU*23.1,r=.0722,x=r*Math.sin(end),z=r*Math.cos(end);
  wire([[x-.012,.0408,z+.0004],[x,.0403,z],[x+.029,.034,z-.001],[.079,.021,.052],[.0885,.0085,.074],[.083,.0031,.098],[.047,.003,.108],[.006,.003,.101],[-.031,.0031,.108],[-.058,.003,.098]],.0028,linen);
  // Unlaid at the cut, one ply shorter than the others.
  for(const [dx,dz,dy] of [[-.021,-.006,.004],[-.017,.006,.001],[-.012,-.001,.009]])
    wire([[-.056,.003,.0985],[-.056+dx*.45,.003+dy*.3,.098+dz*.35],[-.056+dx,.0022+dy,.098+dz]],.0012,0xe0cd9f);
  for(let i=0;i<9;i++){
    const a=i*2.4,l=.006+.005*Math.sin(i*5)**2;
    wire([[-.066,.004,.099],[-.069-l*.5,.005+l*.2*Math.sin(a),.099+l*.3*Math.cos(a)],[-.071-l,.0045+l*.5*Math.abs(Math.sin(a)),.099+l*.7*Math.cos(a)]],.00016,0xd9c597);
  }
}


function tinPair(build,finish,art){
  const loose=new T.Group();
  const pair=[-1,1].map((s,i)=>{
    const half=s<0?.062:.07,height=s<0?.07:.1;
    const shell=tin(finish,art,i,half);
    shell.position.set(s*.051,half,s*.024);loose.add(shell);
    // Through the nail hole, twice round and finished with a stopper knot.
    const tie=build(({wire})=>{
      const y=height+half-.2125,z=s*.024+.0486;
      wire([[0,0,0],[.007,-.02,s*.02],[.002,y+.026,z+.004],[0,y+.004,z+.0052],[0,y-.0015,z-.004]],.002,linen);
      wire([[-.0045,y+.015,z+.003],[.001,y+.0185,z+.0085],[.005,y+.014,z+.004],[.0005,y+.0105,z+.0085],[-.0045,y+.013,z+.0045],[.004,y+.0195,z+.0065]],.0019,linen);
    });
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


function spike({put,box,ring,wire,turn}){
  whittled(put,0,.13,0,.0135,.247,0xbda384);
  // Foot, its wedge and the two nails that keep it from splitting.
  box(0,.011,0,.082,.022,.056,.003,0x9b7f60,2);
  put(new T.BoxGeometry(.006,.018,.021),.0135,.026,0,0xd8bd98,2,0,0,-.13);
  for(const s of [-1,1])turn(s*.031,.0223,s*.012,.0031,.0034,.0011,0x8c877c,1,0,12);
  for(let i=0;i<3;i++)ring(0,.1905+i*.0054,0,.0148,.0029,linen,3,HALF+.05*Math.cos(i*2));
  wire([[.012,.199,.009],[.0165,.2035,.001],[.0135,.1965,-.0105],[-.002,.1885,-.0165],[-.011,.1765,-.0215],[-.0125,.161,-.0205]],.0026,linen);
}

// The cord is knotted round the shutter and runs out to the trip line.
function boxCamera(build,mats){
  const camera=build(({wire})=>{
    wire([[.036,.061,.0405],[.041,.058,.0445],[.037,.054,.0455],[.032,.057,.0445],[.036,.061,.0405]],.0012,linen);
    wire([[.037,.054,.045],[.04,.041,.048],[.046,.018,.05],[.056,.0018,.046],[.074,.0016,.029],[.093,.0016,.006]],.0012,linen);
  });
  return camera.add(mats.scans.object('flashcamera',mats));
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

// The catchlight belongs on something: a tin rim, the cube, the lid of a case.
const glint={flashlight:[0,.058,-.151],cell:[0,.065,0],tape:[.052,.022,-.055],cord:[.05,.135,.05],can:[.051,.144,.07],flash:[-.011,.116,.013],flour:[0,.24,0],wedge:[0,.105,0],knife:[0,.022,0]};
export function makeEquipment(scene,space,finishes,mats,creature){
  const art=prints(),finish=matter(art.map),build=toolbox(finishes,finish.micro),tune=makeWireless(scene,finish,art);
  const gear=fieldcraft(build,sheet,mats),drag=snag(scene,space,build);
  const flour=powder(scene,space,sheet);
  const pair=tinPair(build,finish,art),mounted=mechanisms(build,mats);
  const ball=mats.scans.object('spool',mats);ball.scale.setScalar(1.386);
  const cord=build(spool).add(ball,spoolBand(finish,art));
  // Pick up a bundle. Two loose tins come out of it when the wire is tied.
  const can=mats.scans.object('tin',mats);can.scale.setScalar(1.2);
  const cell=mats.scans.object('cell',mats),dims=mats.scans.box('cell');
  cell.scale.set(.034/dims[0],.0615/dims[1],.034/dims[2]);
  const prop={cord,can,cell,flash:boxCamera(build,mats),flour:gear.flour,wedge:gear.wedge,knife:mats.scans.object('knife',mats)};
  const spikeMesh=build(spike),tiedWire=build(({put})=>put(new T.TubeGeometry(new T.LineCurve3(new T.Vector3(-.5,.201,0),new T.Vector3(.5,.201,0)),1,.0032,6),0,0,0,0xe8d9b4,3));
  const tying=settingTins(finishes,build),debris=underfoot(scene,space,build,pair.loose);
  const bell=mats.scans.object('bell',mats),mouse=mats.scans.object('mouse',mats);
  mouse.rotation.y=-HALF;
  const ankle=creature.getObjectByName('Fessel.R'),tag=build(({ring})=>{
    for(const y of [.001,-.003])ring(0,y,0,.045,.003,linen);
  });
  const clapper=bell.clone();clapper.position.set(.057,-.064,0);tag.add(clapper);scene.add(tag);
  const arrow=build(({wire})=>wire([[-.074,.018,-.334],[0,.018,-.456],[.074,.018,-.334]],.011,linen));
  const board=new T.Group(),slots=Array(4).fill(null);
  board.name='workboard';board.position.copy(space.bench);scene.add(board);
  function layOut(bench){
    board.visible=bench.open;
    if(!bench.open)return;
    for(let i=0;i<4;i++){
      const kind=bench.cells[i],old=slots[i];
      if(kind===old?.name)continue;
      if(old)board.remove(old);
      slots[i]=null;
      if(!kind)continue;
      const part=(kind==='can'?pair.loose:prop[kind]).clone();slots[i]=part;part.name=kind;
      part.position.set(i%2?.142:-.142,0,i>=2?.142:-.142);
      if(kind==='flour')part.scale.setScalar(.59);
      if(kind==='knife'){part.rotation.y=HALF;part.scale.setScalar(.78);}
      board.add(part);
    }
  }
  const recorder=makeRecorder(finish,art),{torch,resting,update:handle}=makeTorch(finishes,cell);
  const matte=new T.MeshBasicMaterial({transparent:true,opacity:.63,depthWrite:false});
  const glow=glintMap();
  scene.add(recorder.root,torch);
  const tape=mats.scans.object('cassette',mats);
  for(const [x,z] of [[269.75,47.55],[317.85,123.5]])
    space.cells.push({kind:'cell',x,z,y:space.ground(x,z)+.69,yaw:-1.44});
  const spots=[...space.tapes,...space.loot,...space.cells,space.flashlight].map((item,i)=>{
    const model=item===space.flashlight?resting:item.kind?prop[item.kind].clone():keepsake(finish,art,tape,item.id,tapes.indexOf(item.id));
    const mesh=new T.Group().add(model);
    mesh.position.copy(item);mesh.rotation.y=item.yaw||0;
    const spark=new T.Sprite(new T.SpriteMaterial({map:glow,transparent:true,blending:T.AdditiveBlending,depthWrite:false,color:0xffe1a6}));
    spark.position.set(...glint[item.kind||'tape']);
    spark.scale.setScalar(.125);mesh.add(spark);scene.add(mesh);
    return {mesh,item,spark,phase:i*3.612};
  });
  const laid=new Map(),fallen=[],previews={};
  function setup(kind,ghost=false){
    const body=new T.Group(),model={body};
    if(mounted[kind])model.animate=mounted[kind](body);
    else{
      const brace=kind==='brace',snare=kind==='snare'||kind==='bell';
      const post=brace?gear.brace:snare?gear.pin:spikeMesh;
      model.near=post.clone();model.far=(kind==='flour'?gear.upright:post).clone();
      body.add(model.near,model.far);
      if(!brace){model.span=(snare?gear.loop:tiedWire).clone();body.add(model.span);}
      if(kind==='can'){model.tins=pair.hang(body);if(!ghost)tying.fit(model);}
      if(kind==='bell'){const cup=bell.clone();cup.position.z=.12;body.add(cup);}
      if(kind==='mouse'){
        model.mouse=mouse.clone();body.add(model.mouse);
        if(ghost)body.add(arrow.clone());
      }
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
    if((t.kind==='snare'||t.kind==='bell'||t.kind==='flour')&&t.valid){
      const dx=r*Math.cos(t.yaw),dz=-r*Math.sin(t.yaw);
      const left=contactHeight(space,t.x-dx,t.z-dz,space.level(t.x-dx,t.z-dz,t.y));
      const right=contactHeight(space,t.x+dx,t.z+dz,space.level(t.x+dx,t.z+dz,t.y));
      if(Number.isFinite(left+right)){
        body.position.y=(left+right)/2;
        body.rotation.z=Math.atan2(right-left,2*r);
      }
    }
  }
  for(const kind of trapKeys)previews[kind]=setup(kind,true);
  let preview;
  return {torch,handle,rope:drag.rope,mark:flour.mark,
    reset(){
      flour.reset();
      if(preview)preview.body.visible=false;
      for(const model of laid.values())scene.remove(model.body);
      for(const {model} of fallen)scene.remove(model.body);
      fallen.length=0;laid.clear();
    },
    update(game,xr){
      tune(game);flour.update(game);drag.update(game);debris(game);layOut(game.bench);
      const h=game.hunter;
      tag.visible=creature.visible&&h.bellUntil>game.time;
      if(tag.visible){
        ankle.parent.localToWorld(tag.position.copy(ankle.position).multiplyScalar(.74));
        tag.rotation.set(0,h.yaw,0);
        clapper.rotation.x=Math.sin(game.time*12.5)*Math.min(.45,h.speed*.21);
      }
      for(const {mesh,item,spark,phase} of spots){
        const dist=game.eye.distanceToSquared(item);
        mesh.visible=dist<460&&!(item===space.flashlight?game.hasLamp:item.kind?game.taken.has(item):game.found.has(item.id));
        if(!mesh.visible)continue;
        const light=(.07+smooth(.84,1,Math.sin(game.time*2.9+phase)))*smooth(144,4,dist);
        spark.visible=light>.055;spark.material.opacity=light;
        spark.scale.setScalar(.09+Math.sqrt(dist)*.013);
      }
      recorder.update(game);
      for(const [t,model] of laid)if(!game.traps.includes(t)){
        if(model.tins)tying.clear(model);
        if((model.tins||model.animate||model.mouse)&&t.fallen!==undefined){
          if(model.mouse)model.span.visible=model.near.visible=model.far.visible=false;
          fallen.push({model,t});
          if(fallen.length>8)scene.remove(fallen.shift().model.body);
        }else scene.remove(model.body);
        laid.delete(t);
      }
      for(let i=fallen.length-1;i>=0;i--){
        const {model,t}=fallen[i];
        if(model.tins)spill(space,model,t,game.time);
        else if(model.mouse){
          model.body.position.copy(t);
          const rolling=!t.stopped&&game.time-t.fallen<5;
          model.body.rotation.z=rolling?.045*Math.sin(34*game.time):0;
        }else if(!model.settled&&model.animate(t,game.time)){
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
        if(model.tins){swing(model,t,game.time);tying.set(model,t,game,xr);}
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
