import {clamp,trapKeys} from './rules.js';

const actions={KeyF:'light',KeyB:'cell',KeyE:'use',KeyQ:'call',KeyT:'listen',KeyG:'gun',KeyH:'swap',KeyX:'fire'};
trapKeys.forEach((kind,i)=>actions['Digit'+(i+1)]=kind);

export function makeInput(app,canvas){
  const down=new Set(),input={};
  let vx=0,vy=0,mouse=false,ads=false,locked=false,drag=0;
  function clear(){vx=vy=0;down.clear();ads=mouse=false;drag=0;}
  function keyboard(ev){
    if(app.renderer?.xr.isPresenting||ev.metaKey||ev.altKey)return;
    const code=ev.code,help=ev.key==='?'||code==='Slash'||code==='F1';
    if(app.page==='loading'){
      if(code==='Escape'){app.pause();if(locked)document.exitPointerLock();}
      return;
    }
    if(app.page==='play'){
      ev.preventDefault();down.add(code);
      if(ev.repeat)return;
      if(code==='Escape')app.pause();
      else if(help)app.command('help');
      else if(code==='KeyM'||code==='Tab')app.command('map');
      else if(code==='KeyR')app.act(app.game.gun.out?'reload':'record');
      else if(actions[code])app.act(actions[code],ev.shiftKey);
    }else if(!ev.repeat){
      if(code==='KeyB'&&app.page==='map'){document.querySelector('[data-do=cell]')?.click();return;}
      if(code==='Escape'||app.page==='help'&&help||app.page==='map'&&(code==='Tab'||code==='KeyM')){
        ev.preventDefault();app.command('back');return;
      }
      const items=[...document.querySelectorAll('.choices button')];
      if(!items.length)return;
      let i=items.findIndex(b=>b.classList.contains('on'));
      if(['ArrowDown','ArrowUp'].includes(code)){
        ev.preventDefault();items[(i+items.length+(code==='ArrowUp'?-1:1))%items.length].focus();
      }else if((code==='Enter'||code==='Space')&&!ev.target.closest('a,button,input,select')){
        ev.preventDefault();items[i].click();
      }
    }
  }
  document.addEventListener('keydown',keyboard);
  document.addEventListener('keyup',e=>down.delete(e.code));
  const onLeave=()=>{clear();if(!app.renderer?.xr.isPresenting)app.pause();};
  window.addEventListener('blur',onLeave);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)onLeave()});
  document.addEventListener('pointerlockchange',()=>{
    const had=locked;locked=document.pointerLockElement===canvas;
    if(had&&!locked&&!app.renderer?.xr.isPresenting)app.pause();
    if(locked&&app.page!=='loading'&&app.page!=='play')document.exitPointerLock();
  });
  canvas.addEventListener('mousedown',event=>{
    if(app.page!=='play'||app.renderer?.xr.isPresenting)return;
    if(!locked){
      if(event.button===2)ads=true;
      drag=1;lock();return;
    }
    if(event.button===2){
      if(app.game.building){app.act('cancel');return;}
      ads=true;
    }
    if(event.button===0){
      if(app.game.building){app.act('use');return;}
      if(app.game.gun.out&&!app.game.hidden)app.act('fire');
      else mouse=true;
    }
    drag=1;
  });
  document.addEventListener('mouseup',e=>{drag=0;if(e.button===0)mouse=false;if(e.button===2)ads=false;});
  document.addEventListener('mousemove',ev=>{
    if((!locked&&!drag)||app.page!=='play')return;
    vx+=ev.movementX;vy+=ev.movementY;
  });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  const has=k=>down.has(k);
  function lock(){
    if(locked)return;
    canvas.focus();
    // Escape can delay recapture. Click to retry, drag to look in the meantime.
    canvas.requestPointerLock?.()?.catch(()=>{locked=false});
  }
  return {
    clear, lock,
    unlock(){clear();locked=false;if(document.pointerLockElement===canvas)document.exitPointerLock();},
    sample(dt,g){
      const k=.00218*app.save.sensitivity*(1-.22*g.gun.ads);
      g.yaw+=-vx*k+2*dt*(has('ArrowLeft')-has('ArrowRight'));
      g.pitch=clamp(g.pitch-vy*k+1.44*dt*(has('ArrowUp')-has('ArrowDown')),-1.505,1.505);
      vx=vy=0;
      input.forward=has('KeyW')-has('KeyS');input.side=has('KeyD')-has('KeyA');
      input.crouch=has('KeyC');input.hold=has('Space');
      input.run=has('ShiftLeft')||has('ShiftRight');input.focus=mouse||has('KeyV');
      input.rear=has('KeyZ');input.aim=ads;
      return input;
    }
  };
}
