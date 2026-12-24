import * as T from 'three';
import {clamp,smooth} from './rules.js';
import {makePanel,menuOptions} from './xr-panel.js';

const Y=new T.Vector3(0,1,0);
const USE=1,LIGHT=2,CALL=4,MENU=8,CAN=16,FLASH=32,RECORD=64,FOCUS=128;
const deadzone=.18;
const axis=v=>Math.sign(v)*Math.max(0,(Math.abs(v)-deadzone)/(1-deadzone));
const panStep=v=>Math.abs(v)>.38 ? .32*Math.sign(v) : 0;
const press=(pad,i)=>pad.buttons[i].pressed||pad.buttons[i].value>.48;
// XR controllers need not be listed as connected desktop gamepads. Check
// membership in session.inputSources here and a live pose before use below.
const controller=s=>!s.hand&&s.targetRayMode==='tracked-pointer'&&s.gamepad?.buttons.length>=4&&s.gamepad.axes.length>=2;

function buttons(left,right,sticks){
  const focus=press(right,0)?FOCUS:0;
  if(sticks)return focus|(press(right,1)?USE:0)|(press(right,3)?LIGHT:0)|(press(left,3)?MENU:0);
  return focus|(press(right,4)?USE:0)|(press(right,5)?LIGHT:0)|(press(left,4)?CALL:0)|(press(left,5)?MENU:0)|
    (press(left,3)?CAN:0)|(press(right,3)?FLASH:0)|(press(right,1)?RECORD:0);
}

// Recenter about the tracked head, not the room origin. Physical steps and
// stick travel both go through Game.move, including door collisions.
export function makeXR(app,renderer,scene,rig){
  const xr=renderer.xr,g=app.game;
  const pos=new T.Vector3(),old=new T.Vector3(),delta=new T.Vector3(),dir=new T.Vector3();
  const hand=new T.Quaternion(),head=new T.Quaternion(),localHead=new T.Quaternion(),turnQ=new T.Quaternion();
  const eye=new T.Vector3(),euler=new T.Euler(0,0,0,'YXZ'),handOffset=new T.Vector3();
  const reader={position:pos,head:localHead,base:turnQ,grip:null,rebase:false};
  const u={lightDir:new T.Vector3(),lightOffset:new T.Vector3()};
  let panel,yaw=0,rebase=true,recenter=true,neutralHeight=null,prevHide=null,lean=0,hasHand=false,fade=0;
  let left,right,sticks=false,oldButtons=0,scroll=false,snap=false,blocked=false,focusBlocked=false,rayLoss=0;
  let lift=false,torso=null;
  let choices=[],selection=0,dirty=true,notice='',centered=false;
  xr.enabled=true;

  function changed(){
    if(!xr.isPresenting)return;
    if(app.page!=='play')choices=menuOptions(app);
    selection=0;dirty=true;centered=false;
  }
  function adjust(key,step){
    const value=app.save[key];
    let next;
    if(key==='volume'||key==='music')next=clamp(Math.round(100*value+5*step)/100,0,1);
    else if(key==='xrHigh'||key==='cues')next=!value;
    else return;
    if(next===value)return;
    app.change(key,next);
    choices=menuOptions(app);dirty=true;
  }
  function menuButtons(pressed,x,y){
    const magnitude=Math.max(Math.abs(x),Math.abs(y));
    if(!scroll&&magnitude>.55){
      scroll=true;
      if(Math.abs(y)>=Math.abs(x)){
        selection=(selection+Math.sign(y)+choices.length)%choices.length;dirty=true;centered=false;
        if(choices.length>1&&!choices[selection][2])app.menuAudio.tick();
      }else if(app.page==='map'){
        app.chart.magnify(app.chart.zoom*(x>0?2:.5));dirty=true;
      }else if(app.page==='settings')adjust(choices[selection][0],Math.sign(x));
      else if(app.page==='bench'&&choices[selection][0].startsWith('work:cycle:')){
        const index=selection;app.command(`${choices[index][0]}:${Math.sign(x)}`);selection=index;
      }
    }else if(magnitude<.32)scroll=false;
    if(pressed&(LIGHT|MENU)){app.command('back');return;}
    if(!(pressed&(USE|FOCUS)))return;
    const [key,,disabled]=choices[selection];
    if(disabled)return;
    if(key==='route'){
      app.chart.marked=!app.chart.marked;dirty=true;
    }else if(key==='recenter'){
      neutralHeight=pos.y;rebase=true;centered=true;dirty=true;
    }else if(app.page==='settings'&&key!=='back')adjust(key,1);
    else if(key==='call'||key==='other'||key==='cancel'){
      app.show('play');app.act(key==='other'?'use':key,key==='other');
    }else{
      const index=selection;
      app.command(key);
      if(key==='nextTape'||key==='level:next'||key.startsWith('work:cycle:'))selection=index;
    }
  }

  // An interrupted session stays on its current menu or enters Pause. Never
  // interpret a held trigger on a replacement controller as a fresh press.
  function interrupt(){
    app.pause();blocked=true;rebase=true;rayLoss=0;hasHand=false;fade=0;
  }
  function resetOrigin(){neutralHeight=null;interrupt();}
  function visibility(event){
    if(event.target.visibilityState!=='visible')resetOrigin();
    app.menuAudio.sync();
  }
  function background(){if(document.hidden)interrupt();}
  function sourcesChanged(event){
    if(event.removed.includes(left)||event.removed.includes(right))interrupt();
  }
  xr.addEventListener('sessionend',()=>{
    window.removeEventListener('blur',interrupt);document.removeEventListener('visibilitychange',background);
    left=right=null;hasHand=false;
    panel.face.visible=panel.veil.visible=false;rig.rotation.y=0;rig.position.set(0,0,0);
    app.desktop();
  });

  function orient(){
    if(rebase){yaw=g.yaw-euler.y;old.copy(pos);rebase=false;recenter=true;lean=0;torso=null;}
    if(prevHide!==g.hidden){
      if(g.hidden)yaw=g.yaw-euler.y;
      lean=0;prevHide=g.hidden;old.copy(pos);
    }
    turnQ.setFromAxisAngle(Y,yaw);head.multiplyQuaternions(turnQ,localHead);
  }
  // Bound both asymmetric lenses in head space, including canted displays.
  // The horizontal sector also encloses a rolled head and a reflection in
  // the water. Looking through the zenith or nadir admits every bearing.
  const inverse=new T.Quaternion(),relative=new T.Quaternion();
  function bounds(views){
    const v=app.view;
    inverse.copy(localHead).invert();
    let x=0,y=0;
    for(const eye of views){
      const m=eye.projectionMatrix;
      relative.copy(eye.transform.orientation).premultiply(inverse);
      for(let i=0;i<4;i++){
        dir.set(((i&1?1:-1)+m[8])/m[0],((i&2?1:-1)+m[9])/m[5],-1).applyQuaternion(relative);
        if(dir.z>=0){v.fov=180;v.aspect=1;v.xrSpread=Math.PI;return;}
        x=Math.max(x,Math.abs(dir.x/dir.z));y=Math.max(y,Math.abs(dir.y/dir.z));
      }
    }
    v.fov=Math.atan(y)*360/Math.PI;v.aspect=x/y;
    const diagonal=Math.hypot(x,y),span=diagonal/Math.sqrt(1+diagonal*diagonal)/Math.cos(euler.x);
    v.xrSpread=span<1?Math.asin(span):Math.PI;
  }
  function aim(ray){
    hasHand=!!ray;
    if(ray){
      hand.copy(ray.transform.orientation).premultiply(turnQ);
      handOffset.copy(ray.transform.position).sub(pos).applyQuaternion(turnQ);
    }else{hand.copy(head);handOffset.set(0,0,0);}
    u.lightDir.set(0,0,-1).applyQuaternion(hand);
    u.lightOffset.copy(handOffset).addScaledVector(u.lightDir,.19);
  }
  return {
    changed,hand,handOffset,head,eye,reader,
    get hasHand(){return hasHand},
    reset(){rebase=true;},
    async enter(){
      const session=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
      panel??=makePanel(scene);
      // Only relative height matters, including on seated/local-only runtimes.
      xr.setReferenceSpaceType(session.enabledFeatures?.includes('local-floor')?'local-floor':'local');
      try{await xr.setSession(session);}
      catch(error){await session.end();throw error;}
      neutralHeight=null;prevHide=null;rebase=true;oldButtons=0;scroll=snap=focusBlocked=false;
      blocked=true;rayLoss=fade=0;notice='';sticks=false;
      const reference=xr.getReferenceSpace();
      reference.addEventListener('reset',resetOrigin);
      xr.setFoveation(.84);
      session.addEventListener('visibilitychange',visibility);
      session.addEventListener('inputsourceschange',sourcesChanged);
      session.addEventListener('end',()=>{
        reference.removeEventListener('reset',resetOrigin);
        session.removeEventListener('visibilitychange',visibility);
        session.removeEventListener('inputsourceschange',sourcesChanged);
      },{once:true});
      window.addEventListener('blur',interrupt);document.addEventListener('visibilitychange',background);
      app.show(app.inRun?'pause':'title');
    },
    end(){return xr.getSession()?.end()},
    input(frame,dt){
      const reference=xr.getReferenceSpace(),session=frame.session;
      const pose=session.visibilityState==='visible'&&frame.getViewerPose(reference);
      if(!pose){resetOrigin();return null;}
      pos.copy(pose.transform.position);localHead.copy(pose.transform.orientation);
      euler.setFromQuaternion(localHead,'YXZ');bounds(pose.views);
      neutralHeight??=pos.y;
      let l,r;
      for(const s of session.inputSources){
        if(!controller(s))continue;
        if(s.handedness==='left')l=s;
        if(s.handedness==='right')r=s;
      }
      if(l!==left||r!==right){
        interrupt();left=l;right=r;
        if(l&&r){sticks=l.gamepad.buttons.length<6||r.gamepad.buttons.length<6;changed();}
      }
      const ray=r?.targetRaySpace&&frame.getPose(r.targetRaySpace,reference);
      const tracked=ray&&l?.targetRaySpace&&frame.getPose(l.targetRaySpace,reference);
      let message='';
      if(!l||!r)message='Connect a left and right controller with clickable sticks.';
      else if(!tracked){
        // A missed sample is common near the edge of the tracking volume.
        // Never aim an interaction with stale data; pause on sustained loss.
        rayLoss+=dt;
        if(rayLoss>=.15||blocked)message='Bring both controllers into view and wake them.';
      }else rayLoss=0;
      if(message&&!blocked)interrupt();
      let held=0,pressed=0,x=0,y=0,twist=0,stock=0;
      u.crouch=u.hold=u.run=false;
      if(tracked){
        const a=l.gamepad,b=r.gamepad,li=a.axes.length>=4?2:0,ri=b.axes.length>=4?2:0;
        x=axis(a.axes[li]);y=axis(a.axes[li+1]);twist=axis(b.axes[ri]);
        stock=axis(b.axes[ri+1]);
        held=buttons(a,b,sticks);
        u.crouch=u.hold=press(a,0);u.run=press(a,1);
        if(blocked){
          blocked=!!(held||u.crouch||u.run||Math.max(Math.abs(x),Math.abs(y),Math.abs(twist),Math.abs(stock))>.32);
          if(blocked)message='Both controllers connected.';
        }else pressed=held&~oldButtons;
        oldButtons=held;
      }
      if(message!==notice){notice=message;dirty=true;}
      fade=Math.max(0,fade-dt);
      const playing=app.page==='play';
      if(!playing){
        if(!blocked&&tracked){
          menuButtons(pressed,x,y);
          if(app.page==='map'&&app.chart.zoom>1&&!snap&&!lift&&Math.max(Math.abs(twist),Math.abs(stock))>.38){
            app.chart.pan(panStep(twist),panStep(stock));dirty=true;
          }
        }
        focusBlocked=!!(held&FOCUS);snap=Math.abs(twist)>.38;lift=Math.abs(stock)>.38;
        // Do not carry a menu selection or confirmation into the world.
        x=y=0;u.crouch=u.hold=u.run=false;
      }else if(pressed&MENU){scroll=true;app.pause();}
      if(!tracked)focusBlocked=true;
      else if(!(held&FOCUS))focusBlocked=false;
      u.focus=!focusBlocked&&!!(held&FOCUS);
      if(Math.abs(twist)<.38)snap=false;
      if(Math.abs(stock)<.38)lift=false;
      // The panel must always share the rig's yaw. No snap between
      // freezing the room and showing the win/loss menu.
      if(app.page==='play'&&g.phase!=='caught'&&g.phase!=='dawn'&&!lift&&!snap&&Math.abs(twist)>.63){
        yaw-=Math.sign(twist)*Math.PI/6;snap=true;fade=.12;
      }
      reader.grip=tracked?.transform;
      reader.rebase=rebase;
      orient();aim(ray);
      u.headY=clamp(1.57+pos.y-neutralHeight,.45,1.86);
      if(app.page==='play'){
        g.pitch=euler.x;g.yaw=yaw+euler.y;
        if(playing){
          if(pressed&USE){
            // Game.interaction uses look and eye, normally updated later in step.
            g.pose(0,u);
            app.act('use',u.run);
            if(prevHide!==g.hidden){orient();aim(ray);}
          }
          if((pressed&LIGHT)&&!(pressed&USE))app.act(g.building?'cancel':'light');
          if(pressed&CALL)app.act('call');
          if(pressed&CAN)app.act('can');
          if(pressed&FLASH)app.act('flash');
          if(pressed&RECORD)app.act('record');
          if(!lift&&!snap&&Math.abs(stock)>.73&&Math.abs(twist)<.37){
            lift=true;app.act(stock>0?'reload':u.run&&g.gun.heron&&g.gun.fisher?'swap':'gun');
          }
          if(g.gun.out&&u.focus&&(pressed&FOCUS)&&!(pressed&USE)){
            const fired=g.gun.fireAt;
            g.pose(0,u);app.act('fire');
            if(fired!==g.gun.fireAt)r.gamepad.hapticActuators?.[0]?.pulse(.88,94);
          }
        }
      }
      delta.subVectors(pos,old).applyQuaternion(turnQ);old.copy(pos);
      if(scroll&&Math.max(Math.abs(x),Math.abs(y))<.32&&playing)scroll=false;
      u.side=scroll?0:x;u.forward=scroll?0:-y;
      // Hold the grip and run in the direction you set out. Look behind
      // you freely. A snap turn rotates both the head frame and the torso.
      if(u.run&&u.forward>.1&&!g.hidden)torso??=euler.y;else torso=null;
      u.runYaw=torso===null?undefined:yaw+torso;
      if(g.hidden&&playing)lean=clamp(lean+delta.x*Math.cos(g.hidden.yaw)-delta.z*Math.sin(g.hidden.yaw),-.049,.049);
      u.lean=clamp(lean+u.side*.048,-.052,.052);
      const rate=playing&&dt>0?1/dt:0;
      u.physicalX=clamp(delta.x*rate,-4,4);u.physicalZ=clamp(delta.z*rate,-4,4);
      return u;
    },
    draw(dt,g){
      const playing=app.page==='play';
      const inMotion=playing&&(g.phase!=='caught'&&g.phase!=='dawn'||g.transition<.12);
      // During menus and the grip, freeze the room transform, not the head.
      if(inMotion||recenter){
        rig.quaternion.copy(turnQ);
        rig.position.copy(pos).applyQuaternion(turnQ).multiplyScalar(-1).add(g.eye);
        rig.updateMatrixWorld();recenter=false;
      }
      eye.copy(pos).applyMatrix4(rig.matrixWorld);
      const {face,veil}=panel;
      dir.set(0,0,-1).applyQuaternion(head);
      face.position.copy(eye).addScaledVector(dir,1.44);face.quaternion.copy(head);face.visible=true;
      veil.position.copy(eye).addScaledVector(dir,.38);veil.quaternion.copy(head);
      // Freeze the creature, never the headset pose. Ease the tint in VR;
      // no bright flash, forced look direction or frame locked to the eyes.
      const impact=g.phase==='caught'&&g.impactAt>=0;
      veil.material.color.setHex(impact?0x610917:0x030507);
      const fadeOut=g.phase==='lost'?1:impact?.58*smooth(0,.11,g.time-g.impactAt):0;
      veil.material.opacity=Math.max(fadeOut,fade/.12,smooth(0,.22,g.cut),g.travel?smooth(0,.24,Math.min(g.travel.t,1-g.travel.t))*.97:0,g.dip*.5);
      veil.visible=veil.material.opacity>.005;
      if(playing)panel.hud(app,sticks,dt,dirty);
      else if(dirty)panel.menu(app,choices,selection,sticks,notice,centered);
      dirty=false;
    }
  };
}
