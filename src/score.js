import {NIGHT, PREP, station, songTime, smooth} from './rules.js';

const rand=(lo,hi)=>lo+(hi-lo)*Math.random();
// An open C and its fifth in Dry Rot. The neighbouring strings move in
// contrary motion, sometimes meeting at unison, sometimes missing it.
const pedal=[65.41,65.41,98,69.3,65.41,92.5,98,61.74];
const lean=[1.05946,1.0293,.94387,1.4142,.9828];

function strings(ctx,out){
  const bridge=ctx.createGain();
  bridge.gain.value=0;
  bridge.connect(out);
  // Two registrations of the same bow. Weight the bridge resonances much
  // more than the fundamental on the harmonic that floats above the bass.
  const wave=partials=>ctx.createPeriodicWave(new Float32Array(partials.length),new Float32Array(partials));
  const gut=wave([0,1,.58,.32,.46,.25,.17,.22,.09,.12,.08,.11,.14,.06,.09,.1,.04,.03,.025,.054]);
  const glass=wave([0,.56,.24,.85,.19,.45,.09,.13,.05,.1,.037,.07,.03]);
  let lowAt=0,highAt=0,step=0,lastHunt=false,marked=false,ringUntil=0;

  function bow(at,hz,end,duration,peak,side,high){
    const voice=ctx.createOscillator(),pressure=ctx.createGain(),pan=ctx.createStereoPanner();
    voice.setPeriodicWave(high?glass:gut);
    voice.frequency.setValueAtTime(hz,at);
    voice.frequency.exponentialRampToValueAtTime(end,at+duration);
    // Uneven finger vibrato and a brief loss of pressure at each change
    // of bow. Especially audible in the long exposed notes between rushes.
    const bend=rand(6,high?22:14);
    let direction=1;
    voice.detune.setValueAtTime(0,at);
    for(let t=rand(.05,.13);t<duration;t+=rand(.072,.132)){
      voice.detune.linearRampToValueAtTime(direction*bend*rand(.38,1),at+t);
      direction=-direction;
    }
    pan.pan.setValueAtTime(side,at);
    pan.pan.linearRampToValueAtTime(high?-side:side*.65,at+duration);
    const amp=pressure.gain;
    amp.setValueAtTime(0,at);
    amp.linearRampToValueAtTime(peak,at+duration*(high?.37:.14));
    amp.linearRampToValueAtTime(peak*rand(.35,.68),at+duration*.56);
    amp.linearRampToValueAtTime(peak*.83,at+duration*.69);
    amp.linearRampToValueAtTime(0,at+duration);
    voice.connect(pressure).connect(pan).connect(bridge);
    voice.start(at);voice.stop(at+duration);
  }

  return (s,danger,hunt)=>{
    const now=ctx.currentTime,g=s.game,night=g.phase==='night';
    const late=night?smooth(0,NIGHT,g.survived):0;
    const letter=g.recognized&&!marked;
    if(letter)ringUntil=now+7;
    marked=g.recognized;
    // Let the last struck chord decay completely, even after reading.
    const warning=g.frozen?0:Math.max(marked?.43:0,.81*smooth(91,13,g.evening));
    const dusk=g.phase==='sunset'?
      Math.max(warning,.76*smooth(0,4,ringUntil-now))*smooth(5,12,g.evening):0;
    const drive=night?Math.max(danger,hunt?.86:0,late*.43):0;
    const strain=night?.48+.29*late+.6*drive:dusk;
    bridge.gain.setTargetAtTime(strain,now,hunt?.04:.32);
    if(!strain||s.hide){
      lastHunt=false;
      return;
    }
    if((hunt&&!lastHunt)||letter)highAt=lowAt=now;
    lastHunt=hunt;
    if(now>=lowAt){
      const hz=pedal[step],gap=hunt?rand(.19,.34):night?rand(.62,1.62)-.39*drive:rand(3.8,7);
      const length=hunt?gap*1.55:gap*rand(.74,1.46);
      const level=(step%3===0?.212:.15)*(night?1:.63);
      bow(now,hz*rand(.94,1.04),hz*.989,length,level,-.26,false);
      bow(now+.019,hz*2.016,hz*rand(1.83,2.07),length*.89,level*.54,.39,false);
      step=(step+1)%pedal.length;
      lowAt=now+gap*(hunt&&step===4?1.62:1);
    }
    if(now>=highAt){
      const hz=pedal[step]*(hunt?8:4),ratio=lean[Math.floor(rand(0,lean.length))];
      const length=hunt?rand(.64,1.66):letter?5.8:rand(2.3,5.6);
      const side=rand(.34,.79)*(step%2?-1:1);
      const level=night?.031+.031*drive:letter?.047:.031;
      bow(now,hz,hz*ratio,length,level,side,true);
      bow(now+length*.11,hz*ratio*1.018,hz*.993,length*.91,level*.89,-side,true);
      highAt=now+length*(hunt?rand(.72,1.36):night?rand(1.06,2.44)-.45*drive:rand(2,3.3));
    }
  };
}

// The first cue contains the tuned station, the breaking carrier and the
// song. Follow active game time, not wall time: even in a slow VR session
// the final decay belongs to the moment the house lights fail.
export function makeScore(ctx, buffers, out){
  const stereo=ctx.createStereoPanner();
  stereo.connect(out);
  const ensemble=strings(ctx,out);
  let cue=null;

  function end(){
    if(!cue)return;
    const now=ctx.currentTime;
    cue.level.gain.setTargetAtTime(0,now,.026);
    cue.src.stop(now+.15);cue=null;
  }
  function play(name,offset){
    const buffer=buffers.get(name);
    if(!buffer)return false;
    end();
    const now=ctx.currentTime,src=ctx.createBufferSource(),level=ctx.createGain();
    level.gain.value=0;src.buffer=buffer;src.loop=name==='dry-rot';
    src.connect(level);level.connect(src.loop?out:stereo);
    src.onended=()=>{src.disconnect();level.disconnect();};
    src.start(now,offset);cue={name,zero:now-offset,src,level};
    return true;
  }

  function sundown(s,t){
    const now=ctx.currentTime;
    if(!cue||cue.name!=='sundown'||Math.abs(now-cue.zero-t)>.28){
      if(!play('sundown',t))return;
    }
    // Mono in a wooden box across the jetty, stereo in your head as the
    // carrier slips. Off the jetty the last notes seem to follow you home.
    const radio=1-smooth(station.lost,station.off,t);
    let side=0,gain=.33;
    if(s.game.recognized)gain-=.08*smooth(5,13,s.game.evening);
    if(radio){
      const {eye,forward,up}=s;
      const x=station.x-eye.x,y=station.y+.103-eye.y,z=station.z-eye.z;
      const r=Math.hypot(x,y,z);
      side=(x*(forward.y*up.z-forward.z*up.y)+y*(forward.z*up.x-forward.x*up.z)+z*(forward.x*up.y-forward.y*up.x))/Math.max(r,.35);
      gain+=radio*(.22+.21/(1+r*.27)-gain);
      gain*=.45+.55*smooth(3.9,5.1,t);
    }
    stereo.pan.setTargetAtTime(side*radio*.66,now,.07);
    cue.level.gain.setTargetAtTime(gain,now,.035);
  }

  function night(g,danger,hunt){
    const time=g.survived;
    if(!cue||cue.name!=='dry-rot'){
      if(!play('dry-rot',time%92))return;
    }
    // Let the performance run through cover and pursuit. No replayed sting
    // when sight is lost at a door or regained a second later.
    const floor=.195+.18*smooth(0,NIGHT,time);
    const strength=Math.max(.34*(1-smooth(2,7,time)),floor+.29*danger,hunt?.66:0);
    cue.level.gain.setTargetAtTime(strength,ctx.currentTime,hunt?.056:.41);
  }

  return {
    update(s,danger,hunt){
      const g=s.game;
      if(g.phase==='sunset'&&songTime(g)<PREP)sundown(s,songTime(g));
      else if(g.phase==='night')night(g,danger,hunt);
      else end();
      ensemble(s,danger,hunt);
    },
    reset(){end();stereo.disconnect();out.disconnect();}
  };
}
