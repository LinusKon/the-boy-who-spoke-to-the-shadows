import {fetchAsset} from './assets.js';



// Pausing the farm suspends its audio clock, including the spoken thought
// and the cassette mid-syllable. Run the menu on its own small graph.
export function makeMenuAudio(app){
  const settings=app.save;
  let ctx,master,score,filter,click,loading=false,stop,step=0;
  let voice,last;
  const clips={};
  const visible=()=>!document.hidden&&(!app.renderer?.xr.isPresenting||app.renderer.xr.getSession()?.visibilityState==='visible');
  const wanted=()=>app.page!=='play'&&visible()&&settings.volume>0;

  async function startLoop(){
    loading=true;
    const response=await fetchAsset('/sounds/threshold.mp3');
    if(!response.ok)throw Error(`Menu music: ${response.status}`);
    const source=ctx.createBufferSource();
    source.buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    source.loop=true;source.loopStart=1;source.loopEnd=49;
    source.connect(filter);source.start(0,1);
  }
  function status(){
    document.body.classList.toggle('needs-sound',settings.volume>0&&ctx?.state!=='running');
  }
  function open(){
    ctx=new AudioContext({latencyHint:'interactive'});
    master=ctx.createGain();master.gain.value=settings.volume;master.connect(ctx.destination);
    score=ctx.createGain();score.gain.value=0;score.connect(master);
    filter=ctx.createBiquadFilter();filter.Q.value=-4;filter.connect(score);
    fetchAsset('/sounds/catch.mp3').then(r=>r.arrayBuffer()).then(x=>ctx.decodeAudioData(x)).then(x=>{click=x;});
    ctx.addEventListener('statechange',status);
  }
  function sync(){
    clearTimeout(stop);
    if(app.page!=='bench'&&voice){voice.stop();voice=null;}
    if(app.page==='map'&&last==='play')foley('unfold',.5);
    last=app.page;
    if(wanted()){
      if(!ctx)open();
      // A previous suspend() can still be queued even while state is running.
      if(navigator.userActivation?.hasBeenActive)ctx.resume();
      const t=ctx.currentTime;
      master.gain.setTargetAtTime(settings.volume,t,.015);
      filter.frequency.setTargetAtTime(app.inRun?1140:14500,t,.14);
      score.gain.setTargetAtTime(settings.music*(app.inRun?.24:.67),t,.11);
      if(!loading&&settings.music>0)startLoop().catch(error=>{loading=false;console.error(error)});
    }else if(ctx){
      master.gain.setTargetAtTime(0,ctx.currentTime,.023);
      if(visible())stop=setTimeout(()=>ctx.suspend(),160);
      else ctx.suspend();
    }
    status();
  }
  function tick(){
    if(!click||!wanted()||ctx.state!=='running')return;
    const hit=ctx.createBufferSource();
    hit.buffer=click;hit.playbackRate.value=[1,.965,1.027,.993][step++%4];
    hit.connect(master);hit.start();
  }
  function clip(name){
    return clips[name]??=fetchAsset(`/sounds/${name}.mp3`).then(file=>file.arrayBuffer()).then(data=>ctx.decodeAudioData(data));
  }
  async function verse(){
    if(!ctx||!wanted())return;
    const buffer=await clip('workbench');
    if(app.page!=='bench')return;
    voice?.stop();voice=ctx.createBufferSource();voice.buffer=buffer;voice.connect(master);voice.start();
  }
  async function foley(name,level){
    if(!wanted())return;
    if(!ctx)open();
    const page=app.page,buffer=await clip(name);
    if(app.page!==page)return;
    const source=ctx.createBufferSource(),out=ctx.createGain();
    source.buffer=buffer;out.gain.value=level;source.connect(out).connect(master);source.start();
  }
  const pack=()=>foley('assemble',.6);
  // A hover isn't a user activation. When autoplay is denied, the first
  // real gesture anywhere in the menu unlocks it (including Enter VR).
  function unlock(e){
    if(!e.isTrusted||!ctx||!wanted()||ctx.state==='running')return;
    if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
    ctx.resume();
  }
  for(const kind of ['pointerdown','keydown','click'])document.addEventListener(kind,unlock,true);
  document.addEventListener('visibilitychange',sync);
  return {sync,tick,verse,pack};
}
