import {station, songTime, smooth} from './rules.js';

// Only a shared line of sight builds pressure. A moving hunter behind a
// wall cannot be tracked by listening to the score. Also sampled by the edit.
export function pressure(h,range,clear){
  if(!clear||h.stun||h.mode==='away'||h.mode==='slip')return 0;
  const reveal=h.mode==='lurk'?smooth(.33,.81,h.ambush.amount):1;
  return reveal*smooth(42,4,range);
}

// Keep ensemble clocks running through broken sightlines. Regaining a few
// metres really does thin the orchestration; peeking through the same door
// again does not replay the start of the song.

// The first cue contains the tuned station, the breaking carrier and the
// song. Follow active game time, not wall time: even in a slow VR session
// the final decay belongs to the moment the house lights fail.
export function makeScore(ctx, buffers, out){
  const stereo=ctx.createStereoPanner();
  stereo.connect(out);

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
    level.gain.value=0;src.buffer=buffer;
    src.connect(level);level.connect(stereo);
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

  const layers=[];
  function layer(index,name,span,time,gain,fade){
    let track=layers[index];
    if(!track){
      const buffer=buffers.get(name);
      if(!buffer)return;
      const src=ctx.createBufferSource(),level=ctx.createGain();
      level.gain.value=0;src.buffer=buffer;src.loop=true;
      src.loopStart=1;src.loopEnd=1+span;
      src.connect(level);level.connect(out);
      src.onended=()=>{src.disconnect();level.disconnect();};
      src.start(ctx.currentTime,1+time%span);
      layers[index]=track={src,level};
    }
    track.level.gain.setTargetAtTime(gain,ctx.currentTime,fade);
  }

  function stop(){
    for(const track of layers){
      if(!track)continue;
      track.level.gain.setTargetAtTime(0,ctx.currentTime,.031);
      track.src.stop(ctx.currentTime+.19);
    }
    layers.length=0;
  }

  return {
    update(s,near,hunt){
      const g=s.game;
      if(g.phase==='sunset'){
        // Keep the radio intact. After it cuts out, align the unpitched
        // song's final chord to nightfall (a quiet interval on Easy).
        const elapsed=songTime(g),radio=elapsed<station.off;
        const offset=radio||g.frozen?elapsed:station.end-g.evening;
        if(offset<station.end&&(radio||offset>=station.off))sundown(s,offset);
        else end();
      }else end();
      if(g.phase!=='night'){if(layers.length)stop();return;}
      const t=g.survived;
      const flight=hunt?near*near:0;
      const floor=.143+.048*smooth(0,g.difficulty.night,t);
      layer(0,'lintel',94,t,(floor+.167*near)*(1-.77*flight),.52);
      layer(1,'wire',16,t,.269*near*(1-.57*flight),near?.34:.43);
      layer(2,'nails',64,t,.59*flight,flight?.114:.218);
    },
    reset(){end();stop();stereo.disconnect();out.disconnect();}
  };
}
