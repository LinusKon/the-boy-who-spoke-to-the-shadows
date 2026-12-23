import {assetURL} from './assets.js';
import {makeMenuAudio} from './menu-audio.js';
import {makeInterface, modes} from './interface.js';
import {makeInput} from './input.js';
import {levels} from './rules.js';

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

const save=loadSettings(),prints={},dest=[];
function print(id){
  if(!prints[id]){
    const img=prints[id]=new Image();
    img.src=assetURL(`/ui/${id}.webp`);
    document.body.style.setProperty(`--${id}`,`url("${img.src}")`);
  }
}

const app={save,prints,inRun:false,front:true,immersive:false,
  show(page){
    const prior=this.page;this.page=page;
    if(page==='play'){
      dest.length=0;
      if(!this.renderer.xr.isPresenting)input.lock();
    }else input.unlock();
    if(page==='settings')print('morning');
    this.onPage?.(page,prior);
    ui.show(page);this.menuAudio.sync();
  },
  pause(){
    if(this.page==='loading')this.interrupted=true;
    if(this.page==='play'){dest.length=0;this.show('pause');}
  },
  change(key,value){
    save[key]=value;persist(save);
    if(key==='volume'||key==='music')this.menuAudio.sync();
    this.onSetting?.(key,value);
  },
  async command(cmd){
    const page=this.page;
    if(page==='loading'||this.offline)return;
    if(cmd.startsWith('level:')){
      const choices=Object.keys(levels);
      this.change('level',cmd==='level:next'?choices[(choices.indexOf(save.level)+1)%choices.length]:cmd.slice(6));
      this.show(page);return;
    }
    if(cmd==='fullscreen'){
      if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
      this.show(page);return;
    }
    if(cmd==='back'){
      if(page==='title')return;
      const back=dest.pop()||(page==='pause'?'play':this.inRun?'pause':'title');
      if(back==='title'&&!this.front)this.command('title');else this.show(back);
      return;
    }
    if(!this.game&&(Object.hasOwn(modes,cmd)||cmd==='enterVR')){
      await loadFarm(cmd).catch(showError);return;
    }
    if(this.game)return this.runCommand(cmd);
    dest.push(page);this.show(cmd);
  }
};
for(const id of ['cover','title','marks','rules','rake'])print(id);
const ui=makeInterface(app),input=makeInput(app,document.getElementById('world'));
app.menuAudio=makeMenuAudio(app);
app.show('title');

if(navigator.xr){
  async function check(){
    let supported=false;
    try{supported=await navigator.xr.isSessionSupported('immersive-vr');}
    catch(error){console.warn('Headset detection unavailable:',error.name);}
    if(supported===app.immersive)return;
    app.immersive=supported;
    if(!app.renderer?.xr.isPresenting&&(app.page==='title'||app.page==='pause'))ui.show(app.page);
  }
  navigator.xr.addEventListener('devicechange',check);
  check();
}

// Keep the desktop gesture for mouse capture. A headset session needs a
// fresh gesture *after* loading if this is the first visit to the farm.
export async function loadFarm(mode){
  app.show('loading');
  if(mode&&mode!=='enterVR')input.lock();
  for(const id of ['boy','water','morning','threshold','corner','reach','wounds','paper'])print(id);
  const {buildFarm}=await import('./farm.js');
  await buildFarm(app,ui,input,dest,persist);
  if(!mode||app.interrupted||document.hidden)app.show('title');
  else if(mode==='enterVR')app.show('vrReady');
  else app.begin(mode);
  return app;
}

function showError(error){
  input.unlock();
  const label=document.getElementById('loading');
  if(label){
    label.textContent=/WebGL|Graphics/i.test(error.message)?
      'The farm needs WebGL 2. Turn on hardware acceleration in a current browser and try again.':
      'The farm didn’t finish loading. Check your connection or close other tabs, then try again.';
    document.querySelector('progress').hidden=document.getElementById('patience').hidden=true;
    const retry=document.getElementById('retry');retry.hidden=false;retry.onclick=()=>location.reload();
  }
  console.error(error);
}
