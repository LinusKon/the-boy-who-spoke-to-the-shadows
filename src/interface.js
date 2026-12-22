import build from '../package.json' with {type:'json'};
import {places} from './atlas.js';
import {clock,NIGHT,PREP,recordings,recipes,trapKeys,partsList,materials,facing,deltaYaw} from './rules.js';
import {clues,lead} from './heron.js';

const line={
  phones:'M4 14v-3a8 8 0 1 1 16 0v3M4 14h3v7H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM17 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3Z',
  vr:'M4 5h16q2 0 2 2v9q0 2-2 2h-5l-3-3-3 3H4q-2 0-2-2V7q0-2 2-2Zm2 6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0m9 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  sliders:'M2 7h6m4 0h10M8 5h4v4H8ZM2 16h12m4 0h4M14 14h4v4h-4Z',
  book:'M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1Zm0 0v14M5 8l4 1m6 0 4-1M5 12l4 1',
  tape:'M2 5h20v14H2zM6 10a2 2 0 1 0 4 0 2 2 0 1 0-4 0m8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 19l2-4h8l2 4',
  flash:'M21 9V3h-6M3 13V3h6M8 21H3v-4m18-4v8h-7M14 5l-7 9h5l-2 6 7-10h-5z',
  can:'M3 4q10 3 18 0M8 5l-1 7M15 6l2 3M3 12l7 1-1 8-7-1zm11-2 6-2 2 8-6 2Zm-10 6 4 .5m8-3 4-1',
  trap:'M6 6l12 12M6 18 18 6',
  drop:'M2 5V3h20v2M6 4v5m12-5v5M3 9h18v6H3zm4 0v6m10-6v6m-5 2v5l3-3m-3 3-3-3',
  lure:'M5 3v18H3V3h2Zm1 13 5-9 4 2-4 8Zm3 .7L8 20m8-14q4 5 0 10m3-12q5 7 0 14',
  shell:'M9 3h6v15H9zm-.7 15h7.4v3H8zm1-12h5.5',
  snare:'M20 7c-2-4-18-1-18 8s15 5 17-2c2-6-12-7-15 2m10-7 2-5m1 5 2-6m-1 8 5-4',
  flour:'M7 3l2 5q-5 4-5 11 0 3 3 2h10q3 1 3-2 0-7-5-11l2-5q-4 2-6 0L9 4Zm1 5h8m-4 4v7m0-3-2-3m2 5 2-3',
  brace:'M5 19V3h14v15M8 6v9m6-3 2-.2M3 22h19M2 21l11-4v5m3-1 5-3v4',
  refuge:'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0',
  player:'M12 2 4 21l8-5 8 5Z',
  back:'M4 4 20 20M4 20 20 4'
};
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${line[name]}"/></svg>`;
const btn=(id,label,classes='')=>`<button type="button" data-do="${id}" class="${classes}">${label}</button>`;
const kbd=key=>`<kbd>${key}</kbd>`;
const feedback=`<a class="feedback" target="_blank" rel="noopener noreferrer" href="https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/issues/new?body=Game%20version%3A%20${build.version}%0ABrowser%20%2F%20headset%3A%20%0A%0A">Send feedback on GitHub · v${build.version}</a>`;
const select=items=>`<nav class="choices">${items.map(([id,label],i)=>btn(id,label,i?'':'on')).join('')}</nav>`;
export const modes={
  story:['Survive the night','Hold out until dawn, or find a way to kill it.'],
  explore:['Explore at sunset','The sun won’t set until you let it.'],
  endless:['Endless night','Night falls right away. How long can you last?']
};
export const options=Object.entries(modes).map(([id,[title]])=>[id,title]);
export const quickguide=[
  ['W A S D','Walk'],['Mouse','Look around'],['Shift / C','Sprint forward / Crouch'],['Hold Z','Look back while running'],['E','Pick up, open, hide or climb'],['Shift + E','Use the other exit'],['Space','Hold breath in hiding'],['F','Flashlight / Dive or surface'],['Hold left click / V','Focus the beam'],['1–7','Choose a trap'],['E / Right click','Set trap / Cancel'],['G / H','Draw or sling / Swap shotgun'],['Right / Left click','Aim / Fire'],['R','Reload or leave recorder'],['T / Q','Play a tape / Call out'],['M / Tab','Map, inventory & clues'],['Esc','Pause']
];
export function vrguide(sticks){
  return [
    ['Left stick / Right stick','Walk / Snap turn'],
    ['Look at an object','Aim to take, use or set a trap'],
    ['Left hand / Right hand','Hold note / Aim light or shotgun'],
    ['Right stick up / down','Draw or sling / Reload'],
    ['Left grip + right stick up','Swap shotguns'],
    ['Left grip','Run / Hold with Use for other exit'],
    ['Left trigger','Crouch / Hold breath'],
    [sticks?'Right grip':'A','Use / Confirm'],
    [sticks?'Right stick click':'B','Light / Dive / Cancel / Back'],
    ['Right trigger','Focus beam / Fire / Confirm'],
    [sticks?'Left stick click':'Y','Pause · Map, traps & settings'],
    ...(sticks?[['Pause','Call out'],['Map & inventory','Tapes / Leave recorder']]:
      [['Left / Right stick click','Tin tripwire / Flash trap'],['X / Right grip','Call out / Leave recorder']])
  ];
}
function keys(list){return `<dl class="controls">${list.map(([k,v])=>`<dt>${kbd(k)}</dt><dd>${v}</dd>`).join('')}</dl>`}

export function status(g){
  if(g.phase==='sunset')return g.frozen?['Sunset','',1]:['Nightfall in',clock(Math.ceil(g.evening)),g.evening/PREP];
  if(g.phase==='night')return g.mode==='endless'?['Survived',clock(g.survived),1]:['Dawn in',clock(Math.ceil(NIGHT-g.survived)),1-g.survived/NIGHT];
  if(g.phase==='caught')return ['Caught',clock(g.survived),0];
  if(g.phase==='slain')return ['Silence','',0];
  return ['Dawn','',1];
}
export function recordLine(g){
  const n=g.stats.sprung;
  const tapes=`${Math.min(6,g.found.size)} / 6 tapes${g.found.has('secret')?' + tape 00':''}`;
  return `${clock(g.survived)} survived   ·   ${n} ${n===1?'trap':'traps'} sprung   ·   ${tapes}`;
}
export function prompt(g,xr,sticks=false){
  const use=sticks?'Right grip':xr?'A':'E',breath=xr?'Left trigger':'Space';
  if(g.phase==='dawn'||g.phase==='caught'||g.phase==='slain'||g.gun.loading)return [];
  if(g.reading)return [[use,'Put it down']];
  if(g.preview)return [[use,g.preview.valid?`Set ${recipes[g.preview.kind].name.toLowerCase()}`:g.preview.reason||'No room for the line'],[sticks?'Right stick click':xr?'B':'Right click','Cancel']];
  if(g.hidden){
    const leave=`Get out`;
    const second=g.hidden.exit?`${xr?'Left grip':'Shift'} + ${use}  ${g.hidden.kind==='reed'?'Far bank':'Other side'}`:'';
    const dangerous=g.hunter.proof===g.hidden;
    if(dangerous){
      if(g.hunter.pry>=0)return g.hunter.pry<.28?[['','Wait for the pull…']]:[[use,'Shove it back!']];
      return [[use,'It knows where I am. Get out!'],...(second?[['',second]]:[])];
    }
    if(g.hidden.kind==='reed'){
      const depth=sticks?'Right stick click':xr?'B':'F';
      const dive=g.under?'Surface':g.tube?'Dive with reed':'Dive without air';
      if(g.reedReady())return [[use,'Take hollow reed'],[depth,dive]];
      const first=g.hunter.breathEvidence>.1&&!g.holding?[breath,'Quiet! Hold your breath']:[depth,dive];
      return [first,[use,leave+(second?`  ·  ${second}`:'')]];
    }
    if(g.holding)return [[use,leave+(second?`  ·  ${second}`:'')]];
    const warning=g.hunter.breathEvidence>.1?'Quiet! Hold your breath':'Hold breath';
    return [[breath,warning],[use,leave+(second?`  ·  ${second}`:'')]];
  }
  const target=g.interaction();
  if(!target)return [];
  const {type,v}=target;
  switch(type){
    case 'door': return [[use,v.brace?'Unwedge & open':v.open?'Close door':'Open door']];
    case 'letter': return [[use,'Read note']];
    case 'key': return [[use,'Untie heron key']];
    case 'copper': return [[use,'Untie brass fish']];
    case 'shells': return [[use,'Take shells & read note']];
    case 'cabinet':case 'case':{
      const label=g.gun.label(type);
      return label?[[use,label]]:[];
    }
    case 'tape': return [[use,`Take tape ${recordings[v.id].no}`]];
    case 'hide': return v.torn?[['','Wardrobe · Broken latch']]:[[use,v.kind==='reed'?`Slip into the water · ${v.name}`:`Hide · ${v.name}`]];
    case 'link': return [[use,`${v.link.name} · ${v.to.y>v.from.y?'Climb up':'Climb down'}`]];
    case 'material': return [[use,`Take ${materials[v.kind].toLowerCase()}`]];
    case 'trap': return [[use,`Recover ${recipes[v.kind].name.toLowerCase()}`]];
    case 'recorder': return [[use,'Take recorder']];
  }
}

export function guide(g,xr=false,sticks=false){
  const short=sticks?'Left stick click':xr?'Y':'M',light=sticks?'Right stick click':xr?'B':'F';
  if(g.hidden?.kind==='closet'){
    if(g.hunter.pry>=0)return '';
    if(g.hunter.blind===g.hidden&&g.hunter.sniff>3.05)return 'Look away from the crack.';
    if(g.canKnock&&g.time>=g.nextCall)return `${sticks?'Pause':xr?'X':'Q'}   Knock on the marks`;
  }
  // The spoken line owns the subtitle. Keep warnings and trap status
  // visible in the help line instead of letting their timers run unseen.
  if(g.thoughts.line&&!g.inscription&&g.time<g.messageUntil&&g.message)return g.message;
  if(g.reading||g.phase==='slain'||g.phase==='dawn')return '';
  if(g.building){
    if(g.building==='brace')return 'Face a closed door.';
    if(g.building==='drop')return 'Hang it over a doorway.';
    if(g.building==='lure')return 'Mount at eye level. It starts after dark.';
    return 'Look down to bring the line closer.';
  }
  if(g.hidden?.kind==='reed'){
    if(!g.tube&&g.hidden.reed&&!g.reedReady()){
      const angle=deltaYaw(g.yaw,facing(g.eye,g.hidden.reed));
      const dir=Math.abs(angle)>.16?(angle>0?'left':'right'):g.pitch>.14?'down':'up';
      return `Look ${dir} for a broken reed.`;
    }
    const hold=xr?'Left trigger':'Space';
    return `${g.holding?'Holding breath':`${hold}   Hold breath`}${g.under?`   ·   ${light}   Surface`:''}`;
  }
  if(g.hidden)return g.hunter.beamEvidence>.19?'Put out the light!':`${light}   Glimpse`;
  if(g.gun.out){
    if(g.gun.loading)return 'Reloading…';
    if(!g.gun.loaded&&g.gun.reserve)return xr?'Right stick down   Reload':'R   Reload';
    if(!g.gun.loaded&&g.gun.racks[g.gun.other].loaded)return `${xr?'Left grip + right stick up':'H'}   Swap shotguns`;
    if(!g.gun.loaded)return `${xr?'Right stick up':'G'}   Sling shotgun`;
    return xr?'Aim with right hand   ·   Right trigger   Fire':'Right click  Aim  ·  Left click / X  Fire  ·  G  Sling';
  }
  if(g.hunter.gaze>.24)return 'Look away. Put out the light.';
  if(g.phase==='night'&&g.hunter.alert>.7)return xr?'Hold left grip & run forward.':'Shift + W   Run    ·    Hold Z   Look back';
  if(g.time<5.4&&g.mode!=='endless')return xr?'Left stick · Walk':'WASD  Walk   ·   Mouse  Look around';
  if(g.time<16)return `${short}   ${xr?'Pause · ':''}Map & inventory`;
  if(g.time<21)return xr?`Left grip  Run   ·   ${sticks?'Right grip':'A'}  Take`:'Shift  Run   ·   E  Take';
  if(g.phase==='night'&&g.survived<9)return xr?`${light}  Light   ·   Right trigger  Focus`:'F  Light   ·   Left click  Focus';
  return `${short}   ${xr?'Pause · ':''}Map${g.frozen?' & nightfall':''}`;
}
export function placeName(g){
  const p=g.player,room=g.space.room(p.x,p.y,p.z);
  if(room)return `${places[room.house].name} · ${room.name}`;
  let nearest=places.water,metric=Infinity;
  for(const a of Object.values(places)){
    const m=(a.x+.5*(a.w||0)-p.x)**2+(a.z+.5*(a.d||0)-p.z)**2;
    if(m<metric){metric=m;nearest=a;}
  }
  return nearest.name;
}

export function drawMap(ctx,img,g,x,y,width){
  ctx.save();ctx.translate(x,y);ctx.scale(width/260,width/260);
  ctx.drawImage(img,0,0,260,176);
  ctx.fillStyle='#1111144a';ctx.fillRect(0,0,260,176);
  ctx.font='6.65px Garamond';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.shadowColor='#080909';ctx.shadowBlur=5;
  const label={jetty:[29,81],reed:[40,125],oak:[143,152],orchard:[94,135],corn:[172,106],woods:[233,112],farm:[87,91],barn:[125,39],white:[171,43],mill:[207,35]};
  for(const [k,[u,v]] of Object.entries(label)){
    const name=places[k].name;
    ctx.strokeStyle='#101514bf';ctx.lineWidth=1;ctx.lineJoin='round';ctx.strokeText(name,u,v);
    ctx.fillStyle='#fff6e2';ctx.fillText(name,u,v);
  }
  ctx.lineWidth=.72;
  for(const {entry,torn} of g.shelters){
    ctx.strokeStyle=torn?'#d48a73':'#f7ecde';
    ctx.beginPath();ctx.arc(entry.x,entry.z,1.92,0,Math.PI*2);
    if(torn){ctx.moveTo(entry.x-1.6,entry.z+1.6);ctx.lineTo(entry.x+1.6,entry.z-1.6);}
    ctx.stroke();
  }
  ctx.strokeStyle='#ffb975';ctx.lineWidth=.94;
  for(const t of g.traps){
    ctx.beginPath();ctx.moveTo(t.x-2.5,t.z-2.5);ctx.lineTo(t.x+2.5,t.z+2.5);
    ctx.moveTo(t.x-2.5,t.z+2.5);ctx.lineTo(t.x+2.5,t.z-2.5);ctx.stroke();
  }
  if(g.recorder){const p=g.recorder;ctx.strokeStyle='#ffecbe';ctx.strokeRect(p.x-3,p.z-2,6,4);}
  ctx.translate(g.player.x,g.player.z);ctx.rotate(-g.yaw);
  ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(3.4,3.6);ctx.lineTo(0,1.9);ctx.lineTo(-3.4,3.6);ctx.closePath();
  ctx.strokeStyle='#261713';ctx.lineWidth=1.7;ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#ffdb85';ctx.fill();
  ctx.restore();
}

function journal(g){
  const selected=recordings[g.tape];
  return `<aside class="journal">
  <div class="kicker eyebrow">Inventory</div>
  <div class="supplies">${Object.entries(g.bag).map(([k,n])=>`<span>${n} &times; ${materials[k]}</span>`).join('')}</div>
  <div class="recipes">${Object.entries(recipes).map(([k,v],i)=>`
    <button class="recipe" data-do="make:${k}" ${g.available(k)&&!g.hidden&&!g.travel?'':'disabled'}>
    ${icon(k)}<strong>${kbd(i+1)} ${v.name}</strong><span class="cost">${partsList(k)}</span><span class="effect">${v.hint}</span></button>`).join('')}</div>
  <div class="kicker eyebrow">Tapes &nbsp;${Math.min(g.found.size,6)} / 6</div>
  ${!selected?`<p>There’s a tape on the jetty, one in the treehouse and one inside each of the four buildings.</p>`:`
    <div class="tapeButtons">${Object.entries(recordings).filter(([id])=>g.found.has(id)).map(([id,v])=>btn('tape:'+id,v.no,id===g.tape?'active':'')).join('')}</div>
    <p class="quote">“${selected.text}”</p>
    ${g.recorder?'<span class="muted">Your recorder is marked on the map.</span>':`<div class="journalActions">${btn('listen',`${kbd('T')} ${g.playingUntil>g.time?'Stop':'Listen'}`,'menuButton')}${g.hidden?'':btn('record',`${g.gun.out?'':kbd('R')} Leave recorder`,'menuButton')}</div>`}`}
  ${g.found.size===6?`<p class="muted">Go to the jetty and call into the shadows.</p>`:''}</aside>`;
}

export function inventoryKeys(a){
  return [a.key&&'Heron key',a.copper&&'Fish key',a.heron&&`Heron ${a.racks.heron.loaded}/1`,
    a.fisher&&`Fisher ${a.racks.fisher.loaded}/2`,(a.taken||a.box)&&`${a.reserve} spare`].filter(Boolean);
}
export function archive(a,active){
  return [a.box&&clues.shells,a.read&&clues.cabinet,a.caseRead&&clues.case].filter(v=>v&&v!==active);
}
function mystery(g){
  const a=g.gun,active=lead(a),found=inventoryKeys(a),notes=archive(a,active);
  return `<article class="casefile"><div class="kicker eyebrow">Keys &amp; shotguns</div>
  <p class="quote">${active}</p>${found.length?`<p class="muted">${found.join('  ·  ')}</p>`:''}
  ${notes.length?`<details><summary>Notes found</summary>${notes.map(v=>`<p>“${v}”</p>`).join('')}</details>`:''}
  ${a.taken&&!a.busy()?`${btn('gun',`${a.out?'Sling':'Draw'} ${a.spec.name}`,'menuButton')}${a.canReload?btn('reload','Reload','menuButton'):''}${a.heron&&a.fisher?btn('swap',`${kbd('H')} Swap`,'menuButton'):''}`:''}</article>`;
}

function panel(title,content,footer=''){
  return `<section class="popup"><header><h2>${title}</h2><button data-do="back" aria-label="Close">${icon('back')}</button></header>${content}<footer>${btn('back','Back','back')}${footer}</footer></section>`;
}
function screen(page,app){
  const g=app.game,top=app.save;
  switch(page){
    case 'title':return `<section class="hero">
      <div class="cover"><h1><img class="roots" src="${app.prints.title.src}" alt="The Boy Who Spoke to the Shadows"><img class="eddies" alt="" src="${app.prints.water.src}"></h1>
      ${select(options)}
      <p class="hint">${modes.story[1]}</p></div>
      <footer class="bottom">${btn('guide',icon('book')+'How to play')}${btn('settings',icon('sliders')+'Settings')}${btn('vr',icon('vr')+'Play in VR')}<span class="headphones">${icon('phones')} Headphones recommended</span><button type="button" class="enable-sound">${icon('phones')}Enable sound</button></footer></section>`;
    case 'pause':return `<section class="inner"><span class="eyebrow">${status(g).slice(0,2).join(' ')}</span><h2>Pause</h2>${select([
      ['play','Resume'],['map','Map & inventory'],...(g.phase==='sunset'?[['night','Let night fall']]:[]),['guide','How to play'],['settings','Settings'],['vr','Play in VR'],['leave','Main menu']
    ])}${feedback}</section>`;
    case 'leave':return `<section class="inner"><h2>Leave the farm?</h2><p>You’ll lose everything you found on this run.</p>${select([['back','Back'],['title','End this run']])}</section>`;
    case 'guide':return panel('Until first light',`<div class="columns"><section>
      <article><h3>Before dark</h3><p>You have 2½ minutes of daylight and a five-minute night. Start at the farmhouse table. Your map lists seven traps. Wedge a door, hang a deadfall or wind a knocker on a wall. Recover any trap that hasn’t gone off.</p></article>
      <article><h3>Two locks</h3><p>Check the stables. A note on each padlock points to its key. You need two close hits. The Heron reaches twelve metres. The Fisher reaches seven, but you get two shots before reloading. They share spare shells. Sling either gun to interrupt a reload and run.</p></article>
      <article><h3>Across the field</h3><p>If it stands still, look away and put out your light. A noise can draw it, even if it wasn’t yours.</p></article>
      <article><h3>When it runs</h3><p>It hears your steps. Run through the sheets or the corn. Sprint to push a door open. Light drives back the reaching shadow. Focus on its eyes to buy a second, then release to recharge.</p></article>
      <article><h3>Out of sight</h3><p>Hold your breath. Tap the flashlight for a glimpse. Don’t leave it on or meet its eye at the crack. If it sees you, it remembers. Shove the closet door when it pulls, then run. Some shelters have a second exit. Linger and the shadows call out in your voice.</p></article>
      <article><h3>In the reeds</h3><p>Find the broken stalk and take it before you dive. Without it you’ll break the surface gasping. Even through a reed it can hear you breathe.</p></article>
      <article><h3>Six tapes</h3><p>You don’t need them to win. Leave the recorder playing to draw it away. Pick the recorder back up to use it again.</p></article>
    </section>${keys(quickguide)}</div>`,btn('vr','VR controls','menuButton'));
    case 'vr':return panel('Virtual Reality',`<div class="columns"><section>
      <article><h3>${app.immersive?'WebXR available':'VR unavailable'}</h3>${app.vrError?`<p>${app.vrError}</p>`:''}<p>Use a WebXR browser and two tracked controllers with clickable sticks, triggers and grips. Open a reachable HTTPS address in the headset. Localhost only works on the machine running the game. On PC, connect the headset and start a compatible XR runtime.</p></article>
      <article><h3>In the headset</h3><p>Look at things to use them. Point your light or gun with your right hand. Sprint forward and look over your shoulder without changing course. Snap turn to change course or let go of the grip and face another way. Recenter sitting or standing in Settings.</p></article>
      <article><h3>No face buttons?</h3><p>The game switches automatically, or choose sticks & grips in Settings. Click the left stick for Pause, the right for light or Back. Use the right grip to interact.</p></article>
    </section>${keys(vrguide(top.stickOnly))}</div>`,app.immersive?btn('enterVR','Enter VR','menuButton active'):btn('checkVR','Check again','menuButton'));
    case 'settings':return panel('Settings',`<section class="settings">
      <label class="setting">Master volume<input data-setting="volume" type="range" min="0" max="1" step=".01" value="${top.volume}"></label>
      <label class="setting">Music<input data-setting="music" type="range" min="0" max="1" step=".01" value="${top.music}"></label>
      <label class="setting">Graphics<select data-setting="quality">${[['auto','Automatic'],['high','High'],['low','Performance']].map(([k,v])=>`<option value="${k}" ${top.quality===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="setting">Mouse sensitivity<input data-setting="sensitivity" type="range" min=".4" max="2.6" step=".05" value="${top.sensitivity}"></label>
      <label class="setting">Head bob & motion blur<input data-setting="blur" type="checkbox" ${top.blur?'checked':''}></label>
      <label class="setting">Full screen${btn('fullscreen',document.fullscreenElement?'Exit':'Enter','menuButton')}</label>
    </section>`);
    case 'map':return panel('Backwater Farm',`<div class="columns"><section><canvas id="atlas" aria-label="Map of Backwater Farm" width="1300" height="880"></canvas>
      <div class="legend"><span>${icon('player')}${placeName(g)}</span><span>${icon('refuge')}${g.shelters.size} / ${g.space.hides.length} shelters</span><span>${icon('trap')}${g.traps.length} ${g.traps.length===1?'trap':'traps'}</span>${g.recorder?`<span>${icon('tape')}Recorder</span>`:''}</div>${mystery(g)}</section>${journal(g)}</div>`,g.phase==='sunset'?btn('night','Let night fall','menuButton'):'');
    case 'loss':case 'win':{
      const win=page==='win';
      const line=win?g.gun.hits===2?'I killed it.':'The sun came up.':g.wasHidden?'It found me.':'It caught me.';
      return `<section class="inner"><span class="eyebrow">${win?'First light':'Backwater Farm'}</span><h2>${line}</h2><div class="recordline">${recordLine(g)}</div>
      ${win?'<p>My shadow moves when I move. Not before.</p>':g.mode==='endless'?`<p>Endless night record: ${clock(top.best)}</p>`:''}
      ${select([...(win?[['morning','Explore at dawn']]:[]),['again','Play again'],['title','Main menu']])}${feedback}</section>`;
    }
    default:return '';
  }
}

export function makeInterface(app){
  const ui={};
  for(const o of document.querySelectorAll('[id]'))ui[o.id]=o;
  const prior={};let tick=0;
  function changed(id,value,html=false){
    if(prior[id]===value)return;
    prior[id]=value;if(html)ui[id].innerHTML=value;else ui[id].textContent=value;
  }
  let highlighted=null;
  function hover(e){
    const pick=e.target.closest('button:enabled,a.feedback');
    if(highlighted===pick||app.renderer.xr.isPresenting)return;
    highlighted=pick;
    if(!pick)return;
    app.menuAudio.tick();
    if(!pick.matches('.choices button'))return;
    const key=pick.dataset.do;
    for(const b of pick.parentNode.children)b.classList.toggle('on',b===pick);
    const hint=ui.menu.querySelector('.hint');
    if(hint)hint.textContent=modes[key][1]+(key==='endless'&&app.save.best?` Record: ${clock(app.save.best)}.`:'');
  }
  ui.menu.addEventListener('focusin',hover);ui.menu.addEventListener('pointerover',hover);
  ui.menu.addEventListener('pointerleave',()=>{highlighted=null;});
  ui.menu.addEventListener('click',ev=>{
    const cmd=ev.target.closest('[data-do]')?.dataset.do;
    if(cmd)app.command(cmd);
  });
  ui.menu.addEventListener('input',ev=>{
    const o=ev.target,option=o.dataset.setting;
    if(!option)return;
    const value=o.type==='checkbox'?o.checked:o.type==='range'?+o.value:o.value;
    app.change(option,value);
  });
  return {
    show(page){
      const play=page==='play';
      highlighted=null;
      document.body.dataset.page=page;ui.hud.hidden=!play;ui.menu.hidden=play;
      if(!play){
        ui.menu.innerHTML=screen(page,app);ui.menu.scrollTop=0;
        if(page==='map')drawMap(document.getElementById('atlas').getContext('2d'),app.map,app.game,0,0,1300);
      }
      tick=0;
    },
    tick(dt,g){
      tick-=dt;if(tick>0)return;tick=.055;
      ui.hud.classList.toggle('caught',g.phase==='caught');
      ui.hud.classList.toggle('hiding',!!g.hidden||g.reading);
      const seeking=!!g.hidden?.reed&&!g.tube&&g.hunter.proof!==g.hidden;
      const pickup=seeking&&g.reedReady();
      ui.hud.classList.toggle('seeking',seeking);
      ui.hud.classList.toggle('pickup',pickup);
      ui.hud.classList.toggle('prying',!!g.hidden&&g.hunter.pry>=0);
      ui.hud.classList.toggle('silent',g.phase==='slain');
      const [title,time,f]=status(g);
      changed('clock-label',title);changed('clock',time);
      ui.ring.style.strokeDashoffset=String(1-f);
      ui.horizon.style.display=g.phase==='night'?'none':'';
      ui.crescent.style.display=g.phase==='night'?'':'none';
      const actions=prompt(g,false);
      ui.reticle.classList.toggle('target',seeking?pickup:!!actions.length);
      ui.reticle.classList.toggle('sights',g.gun.ads>.9);
      ui.action.classList.toggle('fear',!!g.hidden&&(g.hunter.breathEvidence>.1||!!g.hunter.proof));
      changed('action',actions.map(([key,txt])=>`<div>${key?kbd(key):''}${txt}</div>`).join(''),true);
      changed('caption',g.thoughts.caption);
      const labels=[['Stamina',g.stamina],['Focus',g.boost],['Breath',g.air]].filter(([,p])=>p<.996);
      changed('bars',labels.map(([tag,p])=>`<span>${tag}<b style="--v:${Math.round(p*100)}%"></b></span>`).join(''),true);
      changed('map-key',!document.pointerLockElement&&g.time<6&&!g.thoughts.line?'Drag to look   ·   M  Map':guide(g));
      let kits='';
      if(!g.hidden&&!g.travel&&!g.reading){
        trapKeys.forEach((k,i)=>{if(g.available(k))kits+=`<span title="${recipes[k].name}">${kbd(i+1)}${icon(k)}</span>`;});
        if(g.gun.taken)kits+=`<span class="ammo">${g.gun.out?'':kbd('G')}${g.gun.heron&&g.gun.fisher?g.gun.spec.name:''}${icon('shell')}${g.gun.loaded} / ${g.gun.reserve}</span>`;
        if(!g.gun.out&&g.tape&&!g.recorder)kits+=`<span>${kbd('R')}Decoy</span>`;
      }
      changed('kits',kits,true);
    }
  };
}
