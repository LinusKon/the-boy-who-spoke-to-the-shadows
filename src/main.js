import * as T from 'three';
import {Space} from './space.js';
import {Game} from './game.js';
import {makeHouses} from './houses.js';
import {reflectRooms} from './interior/silver.js';
import {surfaces} from './surfaces.js';
import {assetURL} from './assets.js';
import {makeLetter} from './letter.js';
import {traces} from './land/pigment.js';
import {makeRefuges} from './refuges.js';
import {keepsakes} from './land/keepsakes.js';
import {readShoes} from './land/shoes.js';
import {makeLandscape} from './landscape.js';
import {makeCreature} from './creature.js';
import {makeSound} from './sound.js';
import {makeMenuAudio} from './menu-audio.js';
import {makeEquipment} from './equipment.js';
import {makeShadows} from './shadows.js';
import {makeSky} from './sky.js';
import {skyline} from './skyline.js';
import {makeGrade} from './grade.js';
import {lightField} from './light-field.js';
import {makeInterface} from './interface.js';
import {makeInput} from './input.js';
import {makeXR} from './xr.js';
import {clamp,damp,deltaYaw,levels,recipes,smooth} from './rules.js';
import {recordRun} from './night.js';
import {striking} from './traps.js';
import {makeGun} from './gun-view.js';
import {finishes} from './armory/finishes.js';
import {makeRelics} from './relics.js';
import {readScans} from './interior/scans.js';
import {clues} from './heron.js';

const stored='altwasser-v1';
function loadSettings(){
  const defaults={quality:'auto',sensitivity:1,blur:!matchMedia('(prefers-reduced-motion: reduce)').matches,
    volume:.82,music:.86,level:'normal',records:{},cues:true,xrHigh:false};
  try{
    const settings=Object.assign(defaults,JSON.parse(localStorage.getItem(stored)));
    if(settings.best)settings.records['endless:normal']??={longest:settings.best};
    delete settings.best;
    return settings;
  }
  catch{return defaults;}
}
function persist(settings){
  try{localStorage.setItem(stored,JSON.stringify(settings));}
  catch{console.warn('This session’s record and settings could not be saved locally.');}
}

async function boot(){
  const canvas=document.querySelector('#world'),load=document.querySelector('progress');
  const stage=document.getElementById('loading'),recovery=document.getElementById('graphics');
  let offline=false;
  document.getElementById('reload').onclick=()=>location.reload();
  const renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
  renderer.info.autoReset=false;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.032,258),rig=new T.Group();
  scene.userData.hdr=renderer.extensions.has('EXT_color_buffer_float')||renderer.extensions.has('EXT_color_buffer_half_float');
  const space=new Space(),save=loadSettings();
  const buildings=new T.Group();
  scene.matrixAutoUpdate=buildings.matrixAutoUpdate=false;
  scene.add(buildings,rig);rig.add(camera);camera.rotation.order='YXZ';
  const map=new Image();map.src=assetURL('/weiler.webp');
  const prints={};
  for(const k of ['boy','title','water','morning','threshold','marks','rules','rake','corner','reach','wounds','paper']){
    const image=prints[k]=new Image();image.src=assetURL(`/ui/${k}.webp`);
    document.body.style.setProperty(`--${k}`,`url("${image.src}")`);
  }
  stage.textContent='Loading the rooms and grounds…';
  const texture=surfaces(renderer,f=>{load.value=Math.max(load.value,.64*f);});
  const compact=navigator.deviceMemory<=4||/Quest|Android|Mobile/.test(navigator.userAgent);
  const scanning=readScans(renderer,compact);
  const [sound,land,houses,creature,sky,letter,stamp,shoes]=await Promise.all([
    makeSound(space), makeLandscape(scene,space,texture), makeHouses(buildings,space,texture,scanning),
    makeCreature(scene,texture), makeSky(scene,space), makeLetter(scene,space,texture),
    texture('/interior/imprint.webp',false,false,8,2),readShoes(),map.decode(),
    ...Object.values(prints).map(image=>image.decode())
  ]);
  load.value=.69;stage.textContent='Lighting the farm…';
  const landmarks=skyline(scene,space,houses.mats);
  makeRefuges(scene,space,{...houses.mats,bark:land.bark,fruit:land.fruit});
  const grounds=keepsakes(scene,space,houses.mats);
  shoes(scene,houses.mats.paper.map);
  space.sights.push({id:'shoes',x:50.303,y:.28,z:91.461,reach:2.6});
  const gear=finishes(houses.mats);
  const gun=makeGun(scene,space,gear,houses.mats),relics=makeRelics(buildings,space,houses.mats,gun.model,gun.fisherModel,clues);
  const hold=letter(gear),printsOnWood=traces(land.sawn,houses.mats,stamp);
  const equipment=makeEquipment(scene,space,gear,houses.mats,creature.root),game=new Game(space,sound);
  houses.mats.scans.releaseMeshes();
  const shade=makeShadows(scene,space,sky,creature.root,equipment.rope,gear);
  reflectRooms(scene,buildings);
  const field=lightField(scene,space,creature);
  field.capture(renderer,buildings);
  const retry=document.getElementById('reconnect'),notice=recovery.querySelector('p'),waiting=notice.textContent;
  canvas.addEventListener('webglcontextlost',()=>{
    offline=true;app.pause();recovery.hidden=false;retry.hidden=true;notice.textContent=waiting;
    document.getElementById('menu').inert=true;
    // Three installs new buffer caches on restore. Retire the old dispose
    // listeners now, not when a grass tile or mirror leaves view in the new GL context.
    scene.traverse(o=>{
      o.geometry?.dispose();
      if(o.isInstancedMesh)o.dispose();
      o.getRenderTarget?.()?.dispose();
    });
    grade.dropDesktopTargets();
  });
  async function restore(){
    retry.hidden=true;notice.textContent=waiting;
    try{
      await houses.mats.scans.restore();
      field.capture(renderer,buildings);shade.prepare(renderer);await grade.prepare();
      sky.key.shadow.needsUpdate=sky.torch.shadow.needsUpdate=true;previous=null;
      offline=false;recovery.hidden=true;document.getElementById('menu').inert=false;
    }catch(error){
      console.warn(error);retry.hidden=false;
      notice.textContent='The farm couldn’t be restored. Check your connection and try again to keep playing.';
    }
  }
  canvas.addEventListener('webglcontextrestored',restore);retry.onclick=restore;
  const grade=makeGrade(renderer,scene,camera,sky,field.uniforms);
  renderer.xr.addEventListener('sessionstart',grade.dropDesktopTargets);
  const forward=new T.Vector3(),up=new T.Vector3(),aim=new T.Vector3(),origin=new T.Vector3(),tip=new T.Vector3(),q=new T.Quaternion();
  const sweep=new T.Vector2();const heading=new T.Euler(0,0,0,'YXZ');
  const view={gear,time:0,night:0,dawn:0,eye:new T.Vector3(),forward,up,aim,buildings,sun:sky.sun,torch:sky.torch,quality:'high',xr:false,hide:null,speed:0};
  const dest=[],posture={space},ears={eye:view.eye,forward,up,game};
  let front=true,shake=0,walking=0,autoTier=compact?1:0,period=0,frames=0,slow=0,previous=null,menuTime=0;

  const app={game,scene,renderer,grade,creature,space,save,map,prints,sky,camera,view,page:'loading',inRun:false,immersive:false,
    show(page){
      const prior=this.page;this.page=page;
      game.bench.open=page==='bench';
      if(page!=='play'){
        input.unlock();if(prior==='play')sound.pause();
      }else{
        dest.length=0;
        if(!renderer.xr.isPresenting)input.lock();
        sound.resume();
      }
      ui.show(page);xr.changed();this.menuAudio.sync();previous=null;
    },
    begin(mode){
      front=false;this.inRun=true;creature.reset();equipment.reset();
      walking=0;shake=0;sweep.set(0,0);this.show('play');game.begin(mode,save.level);xr.reset();
    },
    desktop(){
      dest.length=0;
      camera.fov=61;camera.near=.032;camera.far=258;resize();
      this.show(this.inRun?'pause':game.phase==='lost'?'loss':game.phase==='won'?'win':'title');
    },
    pause(){if(this.page==='play'){dest.length=0;this.show('pause');}},
    change(key,value){
      save[key]=value;persist(save);
      if(key==='volume')sound.volume(value);
      if(key==='music')sound.music(value);
      if(key==='volume'||key==='music')this.menuAudio.sync();
      if(key==='quality'){autoTier=compact?1:0;frames=period=slow=0;resize();}
    },
    async command(cmd){
      if(offline)return;
      const page=this.page;
      if(cmd==='title'){
        front=true;this.inRun=false;game.reset('story');creature.reset();equipment.reset();xr.reset();dest.length=0;this.show('title');return;
      }
      if(cmd.startsWith('level:')){
        const choices=Object.keys(levels);
        this.change('level',cmd==='level:next'?choices[(choices.indexOf(save.level)+1)%choices.length]:cmd.slice(6));
        this.show(page);return;
      }
      if(cmd==='bench'){
        if(!game.bench.reachable)return;
        dest.push(page);this.show('bench');
        if(!game.readVerse){game.readVerse=true;this.menuAudio.verse();}
        return;
      }
      if(cmd.startsWith('work:')){
        if(page!=='bench')return;
        if(cmd==='work:read'){this.menuAudio.verse();return;}
        if(game.bench.command(cmd))this.menuAudio.pack();
        this.show('bench');return;
      }
      if(cmd==='back'){
        if(page==='title')return;
        const fallback=page==='loss'||page==='win'?'title':page==='pause'?'play':this.inRun?'pause':'title';
        const back=dest.pop()||fallback;
        if(back==='title'&&!front)this.command('title');else this.show(back);
        return;
      }
      if(['story','explore','endless','again'].includes(cmd)){
        this.begin(cmd==='again'?game.mode:cmd);return;
      }
      if(cmd==='morning'){game.exploreDawn();this.inRun=true;this.show('play');return;}
      if(cmd==='night'){game.skipEvening();this.show('play');return;}
      if(cmd==='play'){this.show('play');return;}
      if(cmd.includes('tape:')||cmd==='nextTape'){
        const tapes=Array.from(game.found);game.stopTape();
        game.tape=cmd==='nextTape'?tapes[(tapes.indexOf(game.tape)+1)%tapes.length]:cmd.slice(5);
        this.show('map');return;
      }
      if(cmd.startsWith('make:')){
        const kind=cmd.slice(5);
        this.show('play');if(kind!==game.building)this.act(kind);return;
      }
      if(cmd==='cell'||cmd==='listen'||cmd==='record'||cmd==='gun'||cmd==='swap'||cmd==='reload'){
        this.show('play');this.act(cmd);return;
      }
      if(cmd==='fullscreen'){
        if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
        this.show(page);return;
      }
      if(cmd==='enterVR'){
        if(this.entering||renderer.xr.isPresenting)return;
        this.entering=true;
        // User gesture on the desktop unlocks Web Audio before XR input takes over.
        sound.resume();
        try{await xr.enter();dest.length=0;}
        catch(error){console.warn(error);if(this.page===page){dest.push(page);this.show('vrError');}}
        finally{this.entering=false;if(this.page!=='play')sound.pause();}
        return;
      }
      if(cmd==='endVR'){dest.length=0;await xr.end();return;}
      if(cmd==='map'&&!['sunset','night','morning'].includes(game.phase))return;
      dest.push(page);this.show(cmd);
    },
    act(action,other){
      if(!['sunset','night','morning'].includes(game.phase))return;
      if(recipes[action]){game.build(action);return;}
      switch(action){
        case 'use':if(game.interact(other)==='bench')this.command('bench');break;
        case 'light':game.changeLamp();break;
        case 'cell':game.changeCell();break;
        case 'call':game.call();break;
        case 'gun':game.gun.toggle();break;
        case 'swap':game.gun.swap();break;
        case 'reload':game.gun.reload();break;
        case 'fire':game.gun.fire();nightEnd();break;
        case 'cancel':game.build(null);break;
        case 'listen':game.playTape();break;
        case 'record':game.playTape(true);break;
      }
    }
  };
  app.menuAudio=makeMenuAudio(app);
  const xr=makeXR(app,renderer,scene,rig),ui=makeInterface(app),input=makeInput(app,canvas);
  if(navigator.xr){
    navigator.xr.addEventListener('devicechange',xr.check);
    xr.check();
  }
  sound.volume(save.volume);sound.music(save.music);

  function resize(){
    if(renderer.xr.isPresenting)return;
    const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
    const low=save.quality==='low'||(save.quality==='auto'&&autoTier===2);
    const cap=low?840000:save.quality==='high'?3500000:autoTier?1250000:1870000;
    const scale=Math.min(devicePixelRatio,Math.sqrt(cap/(w*h)),renderer.capabilities.maxTextureSize/Math.max(w,h));
    const W=Math.max(1,Math.round(w*scale)),H=Math.max(1,Math.round(h*scale));
    view.quality=low?'low':'high';
    renderer.setSize(W,H,false);grade.resize(W,H,view.quality);
    if(app.page!=='play')previous=null;
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  resize();window.addEventListener('resize',resize);
  // Do not drop the render tier on a single decoding/compilation hitch.
  function performanceTier(dt){
    if(save.quality!=='auto'||autoTier===2||dt<=0||document.hidden)return;
    period+=dt;frames++;
    if(period<1.5)return;
    const rate=frames/period;
    slow=rate<33?slow+1:0;
    if(slow>=3){
      // For a modest shortfall, keep the full canopy, mirrors and lights.
      // Skip the intermediate step if it would have no effect.
      autoTier=autoTier||rate<24||canvas.width*canvas.height<=1250000?2:1;
      slow=0;resize();
    }
    frames=period=0;
  }
  const fall=(point,limb,speed)=>{
    if(game.time<game.hunter.whiteUntil)equipment.mark(point,limb,game);
    if(limb==='HR'&&game.time<game.hunter.bellUntil)sound.emit('bell',point);
    // It can be silent when it wants to be. That is when to look round.
    if(!game.hunter.ambush)sound.emit('claw',point,{limb,speed,surface:space.surface(point.x,game.hunter.feet.y,point.z)});
  };
  function actor(dt){
    const h=game.hunter;
    creature.root.visible=h.mode!=='away';
    if(!creature.root.visible||game.attack===1&&posture.attack===1)return;
    creature.root.position.copy(h.feet);creature.root.rotation.y=h.yaw;
    posture.speed=h.speed;posture.distance=dt?h.moved:0;posture.tight=h.tight;
    const caught=game.phase==='caught'||game.phase==='lost',search=h.mode==='search'&&h.dwell>0;
    posture.sniff=caught?-1:h.sniff;
    posture.caught=caught;posture.pry=h.pry;posture.refuge=posture.pry>=0?h.proof:h.blind;
    posture.trap=h.trap;posture.trapAge=game.time-h.trapAt;posture.trapSide=h.trapSide;
    posture.alert=posture.sniff>=0?.83:h.alert;posture.stunned=smooth(0,.6,h.stun);posture.attack=game.attack;
    posture.transition=game.transition;
    posture.voice=sound.jaw();posture.low=h.low;posture.xr=view.xr;posture.eye=view.xr?xr.eye:game.eye;
    const lurking=h.mode==='lurk'&&h.ambush;
    posture.target=caught?posture.eye:search||h.mode==='watch'?h.stareAt:h.visible||h.proof||lurking?game.eye:null;
    posture.watch=!caught&&(h.mode==='watch'||h.peering>0);
    posture.upright=caught?0:h.upright;posture.lean=lurking&&lurking.amount>0?lurking:null;

    posture.door=h.door;posture.strike=striking(h);
    posture.hit=game.time-game.gun.hitAt;posture.death=h.mode==='dead'?posture.hit:-1;
    posture.range=game.eye.distanceTo(h.muzzle);
    creature.update(dt,posture,fall);game.face=creature.head;
  }
  function desktopView(dt,animate){
    if(front){
      camera.position.set(49.70,1.60,88.06);
      camera.rotation.set(-.063,-1.05+.015*Math.sin(menuTime*.098),0);
      camera.fov=49;
    }else{
      if(animate){
        const active=game.phase==='caught';
        if(active){
          const to=tip.subVectors(creature.bite,game.eye);
          game.yaw=Math.atan2(-to.x,-to.z);
          game.pitch=Math.atan2(to.y,Math.hypot(to.x,to.z));
        }
        walking=damp(walking,Math.min(1,game.speed/7.2),9,dt);
        shake=damp(shake,save.blur&&!game.hidden?walking:0,9,dt);
      }
      const bob=game.bob,ads=game.gun.ads,move=shake*(1-.92*ads);
      const kick=(save.blur?.136:.102)*game.gun.recoil;
      camera.position.copy(game.eye);camera.position.y+=.042*move*Math.sin(2*bob);
      const hit=game.phase==='caught'||game.phase==='lost';
      const t=game.transition,snap=hit?-.12+.29*smooth(.24,.42,t)-.08*smooth(.57,.65,t):0;
      const recoil=save.blur&&!hit?Math.exp(-5.7*(game.time-game.flinch))*Math.sin((game.time-game.flinch)*21):0;
      camera.rotation.set(game.pitch+.008*move*Math.sin(bob*2)+kick+.089*recoil,game.yaw+game.shoulder,
        Math.cos(bob)*move*.015-.21*kick+.073*recoil+snap);
      camera.fov=61+move*5-14*ads;
    }
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    view.eye.copy(camera.position);q.copy(camera.quaternion);
  }

  function handheld(dt){
    const torch=equipment.torch,armed=game.gun.out&&!game.gun.busy();
    torch.visible=game.hasLamp&&!armed&&!front&&!game.hidden&&game.phase!=='caught'&&game.phase!=='lost'&&(view.xr?xr.hasHand:game.lamp||game.cellTime>=0);
    gun.update(game,view,q,xr);
    if(armed){
      origin.copy(gun.barrelTip);
      aim.copy(gun.forward);
      sky.update(dt,view,game,origin,aim);return;
    }
    if(view.xr){
      torch.position.copy(view.eye).add(xr.handOffset);torch.quaternion.copy(xr.hand);
      aim.set(0,0,-1).applyQuaternion(xr.hand);
    }else{
      const breathe=Math.sin(view.time*2.45)*(.0018+.005*game.exertion);
      const side=Math.sin(game.bob)*(.024*walking),jog=walking*.018*Math.cos(game.bob*2);
      const scale=Math.min(1,camera.aspect);
      torch.position.set((.206+side)*scale,-.157+breathe+jog,-.316).applyQuaternion(q).add(view.eye);
      tip.copy(view.eye).addScaledVector(forward,5.1);
      aim.subVectors(tip,torch.position).normalize();
      // Slight wrist lag lives in the lamp, never in mouse look.
      const targetYaw=Math.atan2(-aim.x,-aim.z)-sweep.x*.58;
      const limp=smooth(.48,.92,walking)*(game.focus?.06:1)*(1-smooth(.2,.8,game.shoulder));
      heading.set(Math.asin(clamp(aim.y,-1,1))+jog*.37+sweep.y*.62-limp*(.16+.048*Math.sin(game.bob)),targetYaw+limp*.055*Math.sin(game.bob),-.17);
      torch.quaternion.setFromEuler(heading);aim.set(0,0,-1).applyQuaternion(torch.quaternion);
    }
    equipment.handle(game,view,q,xr);
    if(game.cellTime>=0)aim.set(0,0,-1).applyQuaternion(torch.quaternion);
    origin.copy(torch.position).addScaledVector(aim,.195);
    const f=space.ray(view.eye,origin);
    // Pull the lamp back before it clips through a wall.
    if(f<1){torch.visible=false;origin.lerp(view.eye,1-f*.8);}
    if(game.hidden){origin.copy(view.eye);aim.copy(game.lightDirection);}
    sky.update(dt,view,game,origin,aim);
  }
  function nightEnd(){
    const p=game.phase,done=p==='lost'||p==='won';
    if(!done&&p!=='slain'&&p!=='caught'&&p!=='dawn')return;
    // The record is final even if the player leaves during the ending.
    if(game.result===null){game.result=recordRun(save,game);if(game.result)persist(save);}
    if(done){app.inRun=false;app.show(p==='lost'?'loss':'win');}
  }
  function renderFrame(now,frame){
    if(offline)return;
    // Draw a frozen desktop scene once per menu/size change. In XR the
    // camera must still follow the headset while the world is paused.
    if(!renderer.xr.isPresenting&&app.page!=='play'&&previous!==null){
      // Spend frames only on a scene that actually moves. The title has a
      // slow breeze and water; menus are still. Never throttle head tracking.
      if(!front||app.page!=='title'||document.hidden||now-previous<32)return;
    }
    const span=previous==null?0:Math.max(0,(now-previous)/1000);previous=now;
    const dt=Math.min(.11,span);
    view.xr=renderer.xr.isPresenting;
    const oldYaw=game.yaw+game.shoulder,oldPitch=game.pitch;
    if(view.xr)view.quality=save.xrHigh?'high':'low';
    let controls=null;
    if(view.xr){controls=xr.input(frame,dt);if(!controls)return;}
    const animate=app.page==='play';
    if(animate){
      if(!view.xr){
        performanceTier(span);
        if(game.phase!=='caught')controls=input.sample(dt,game);
      }
      game.advance(dt,controls||undefined);nightEnd();
    }
    if(front)menuTime+=dt;
    const frozen=game.impactAt>=0;
    const step=animate&&!(frozen&&posture.attack===1)?dt:0;
    if(view.xr)xr.draw(dt,game);
    actor(step);
    view.time=front?menuTime:frozen?game.impactAt:game.time;view.night=game.night;view.dawn=game.dawn;
    view.hide=game.hidden?.id||null;view.speed=game.speed;
    view.tube=game.tube;view.dip=game.dip;view.holding=game.holding;
    view.flight=game.birdAt<0?0:Math.max(0,view.time-game.birdAt);
    view.hunter=creature.root.visible?game.hunter.feet:null;
    if(view.xr){
      view.eye.copy(xr.eye);q.copy(xr.head);
    }else{
      desktopView(dt,animate);
      const scale=animate?.0077/Math.max(.01,dt):0;
      sweep.x=damp(sweep.x,clamp(deltaYaw(oldYaw,game.yaw+game.shoulder)*scale,-.031,.031),21,dt);
      sweep.y=damp(sweep.y,clamp((game.pitch-oldPitch)*scale,-.027,.027),21,dt);
    }
    forward.set(0,0,-1).applyQuaternion(q); up.set(0,1,0).applyQuaternion(q);
    if(!view.xr){view.aspect=camera.aspect;view.fov=camera.fov;}
    const worldDt=front?dt:step;
    equipment.update(game,view.xr);handheld(worldDt);shade.update(game,view.xr);printsOnWood(game);
    hold(worldDt,view,q,game,view.xr?xr.reader:null);
    // The power fails with the last note. Oil lamps and the torch stay lit.
    const sec=game.evening;
    const circuit=game.phase==='sunset'?smooth(0,.32,sec)*(1.-.62*smooth(.24,0,Math.abs(sec-.92))):game.dawn;
    houses.mats.glow.emissiveIntensity=2.8*circuit;
    field.update(view,sky,circuit);
    houses.mats.wick.color.setScalar(18*field.uniforms.lanternPower.value);
    houses.update(worldDt,view);grounds.update(worldDt,view);land.update(worldDt,view);landmarks(view,game);relics(game,view);
    if(animate){
      const h=game.hunter;
      ears.night=game.night;ears.tension=game.tension;ears.holding=game.holding;ears.exertion=game.exertion;
      ears.hide=game.hidden?.kind||null;ears.monster=h.mode==='away'||h.mode==='dead'?null:creature.head;ears.speed=h.speed;
      ears.alert=h.alert;ears.room=!!space.room(game.player.x,game.player.y,game.player.z);
      sound.update(dt,ears);
      if(!view.xr)ui.tick(dt,game);
    }
    renderer.info.reset(); grade.draw(game,view,sweep,save.blur);
  }
  load.value=.78;stage.textContent='Preparing light and shadows…';
  if(renderer.getContext().isContextLost())throw Error('Graphics interrupted during startup');
  shade.prepare(renderer);await grade.prepare();
  load.value=.95;
  renderFrame(0);
  app.show('title');
  renderer.setAnimationLoop(renderFrame);
  return app;
}

export const ready=boot();
ready.catch(error=>{
  const label=document.getElementById('loading');
  if(label){
    label.textContent=/WebGL|Graphics/i.test(error.message)?
      'The farm needs WebGL 2. Turn on hardware acceleration in a current browser and try again.':
      'The farm didn’t finish loading. Check your connection or close other tabs, then try again.';
    document.querySelector('progress').hidden=document.getElementById('patience').hidden=true;
    const retry=document.getElementById('retry');retry.hidden=false;retry.onclick=()=>location.reload();
  }
  console.error(error);
});
