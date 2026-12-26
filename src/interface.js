import build from '../package.json' with {type:'json'};
import {places} from './atlas.js';
import {MapView,paperWidth,paperHeight} from './map-view.js';
import {clock,levels,recordings,recipes,trapKeys,partsList,materials,flat,facing,deltaYaw} from './rules.js';
import {senses,times,splitTime} from './night.js';
import {signalHTML} from './signals.js';
import {verse,knifeTip} from './workbench.js';
import {cellLabel,canChangeCell,chargePercent} from './cell.js';
import {clues,lead} from './heron.js';

const line={
  phones:'M4 14v-3a8 8 0 1 1 16 0v3M4 14h3v7H4a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2ZM17 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-3Z',
  vr:'M4 5h16q2 0 2 2v9q0 2-2 2h-5l-3-3-3 3H4q-2 0-2-2V7q0-2 2-2Zm2 6a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0m9 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0',
  save:'M12 3v12M6.5 10 12 15.5 17.5 10M3 15.5V21h18v-5.5',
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
// One engraved sheet (assets/ui/prints.py), eight marks to a row.
const sheet=['knife','cell','tape','shell','heron','fish','gun','torch','lantern','house','moon','book','dial','phones','door','watch',
  'can','flash','snare','flour','brace','drop','lure','claw','reel','tins','cube','sack','wedges','bell','mouse','reed'];
export const goods={cord:'reel',can:'tins',flash:'cube',flour:'sack',wedge:'wedges',knife:'knife'};
const trinkets={torch:'Old flashlight',cell:'D cell',shell:'Shells',heron:'Heron key',fish:'Fish key'};
export function collected(g){
  const k=g.picked;
  if(k==='tape')return 'Tape '+recordings[g.tape].no;
  if(k==='gun')return g.gun.spec.name;
  return (materials[k]||trinkets[k])+(g.quantity?' ×'+g.quantity:'');
}
export const mark=name=>{
  const i=sheet.indexOf(name);
  return `<i class="mark" style="--c:${i%8};--r:${i>>3}" aria-hidden="true"></i>`;
};
const rule=(i,classes='')=>`<div class="rule ${classes}" style="--n:${i}" role="presentation"></div>`;
const signs={story:'moon',explore:'house',endless:'watch',play:'torch',map:'lantern',night:'moon',guide:'book',settings:'dial',
  enterVR:'phones',leave:'door',title:'door',again:'torch',morning:'house',back:'back',records:'watch','level:next':'claw'};
// The same engraving on a canvas, for the panel in the headset.
export function drawMark(ctx,{marks},id,x,y,size,alpha){
  const i=sheet.indexOf(id.startsWith('make:')?id.slice(5):id.startsWith('work:pattern:')?id.slice(13):
    {clues:'gun',listen:'tape',nextTape:'tape',record:'tape',call:'claw',night:'moon'}[id]||signs[id]||id);
  if(i<0)return;
  const w=marks.width/8,h=marks.height/4;
  ctx.globalAlpha=alpha;ctx.drawImage(marks,i%8*w,(i>>3)*h,w,h,x,y,size,size);ctx.globalAlpha=1;
}
const icon=name=>`<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${line[name]}"/></svg>`;
const btn=(id,label,classes='')=>`<button type="button" data-do="${id}" class="${classes}">${label}</button>`;
const kbd=key=>`<kbd>${key}</kbd>`;
const feedback=`<a class="feedback" target="_blank" rel="noopener noreferrer" href="https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/issues/new?body=Game%20version%3A%20${build.version}%0ABrowser%20%2F%20headset%3A%20%0A%0A">Send feedback on GitHub · v${build.version}</a>`;
// Each version offers the offline copy of itself.
const offline=`<a download href="https://github.com/LinusKon/the-boy-who-spoke-to-the-shadows/releases/download/v${build.version}/Backwater.html" title="The whole game in one HTML file. Open it in Chrome or Edge. It doesn’t need a connection.">${icon('save')}Download <small>215 MB</small></a>`;
const select=items=>`<nav class="choices">${items.map(([id,label],i)=>btn(id,`${signs[id]&&signs[id]!=='back'?mark(signs[id]):'<i class="mark none"></i>'}<span>${label}</span>`,i?'':'on')).join('')}</nav>`;
export const modes={
  story:['Survive the night'],
  explore:['Explore at sunset','The sun won’t set until you let it.'],
  endless:['Endless night','Night falls right away. How long can you last?']
};
export const options=Object.entries(modes).map(([id,[title]])=>[id,title]);
export function modeHint(item,level){
  const d=levels[level];
  if(item==='story')return `${d.prep/60} min to prepare · ${d.night/60} min of night`;
  if(item==='level')return `${d.name}: ${d.prep/60} min of light, ${d.night/60} min of night. ${d.hint}`;
  return modes[item]?.[1]||'';
}
const causes={entry:'It saw me go in.',breath:'It heard me breathe.',
  crack:'I looked back through the crack.',exit:'I came out right in front of it.',
  tired:'I was still in sight when I ran out of breath.',sight:'I couldn’t get out of sight.'};
export const lastMistake=g=>causes[g.caughtBy];
export const quickguide=[
  ['W A S D','Walk'],['Mouse','Look around'],['Shift / C','Sprint forward / Crouch'],['Hold Z','Look back while running'],['E','Pick up, open, hide or climb'],['Shift + E','Use the other exit'],['Space','Hold breath in hiding'],['F','Light on/off · In reeds: dive/surface'],['B','Change battery'],['Hold left click / V','Focus outside cover'],['1–9','Choose a packed trap'],['E / Right click','Set trap / Cancel'],['G / H','Draw or sling / Swap shotgun'],['Right / Left click','Aim / Fire'],['R','Reload or leave recorder'],['T / Q','Play a tape / Call out'],['M / Tab','Map, inventory & clues'],['? / F1','Explain the display'],['Esc','Pause']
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
    [sticks?'Right stick click':'B','Light on/off / Dive or surface / Cancel / Back'],
    ['Right trigger','Focus outside cover / Fire / Confirm'],
    [sticks?'Left stick click':'Y','Pause · Map, traps & settings'],
    ...(sticks?[['Pause','Call out'],['Map & inventory','Tapes / Leave recorder']]:
      [['Left / Right stick click','Tin tripwire / Flash trap'],['X / Right grip','Call out / Leave recorder']])
  ];
}
export const lessons=[
  ['house','Before dark','Stay alive until dawn or stop it with two close shots. Read the note on the farmhouse kitchen table. Take the flashlight, spare D cell and knife separately. In Endless night you already carry the light. There is no dawn.'],
  ['mouse','At the stable stairs',`Make traps at the workbench. Set two parts side by side or one below the other. ${knifeTip} Pack traps, then set them wherever they fit. You can take them back until they spring.`],
  ['door','Out of sight','Break its line of sight. Crouch to slip in and out quietly. Your light starts off in cover. Leave it off and hold your breath when it sniffs. If it pulls at the closet door, shove it back and run.'],
  ['waves','Underfoot','Ripples show how loud you are, not whether it heard you. Step around twigs, gravel and dry grass. Crouching softens the noise. If it hears a snap or a rustle, it checks that spot.'],
  ['eye','In its sight','A slit means you’re close to its view. An open eye means you’re exposed. Three lashes mean it knows. On Hard there’s no slit warning. Run out of sight, change course, then creep away.'],
  ['moon','Across the field','If it stops to stare, look away. If your beam hits it, it’ll come towards the light. Swing away or switch off and change course. Up close, focus on its eyes to dazzle it.'],
  ['cell','When the light falters','The first battery lasts seconds. Switch off to save it. Focus uses twice the power. Change the battery in your inventory. Low with no spares? The map marks a D cell nearby.'],
  ['heron','Two locks','Each lock has a clue. The Heron reaches 12 metres, the Fisher 7. They share shells. On Hard, get extra shells from the stables and aim for the face on your second hit.'],
  ['reed','In the reeds','Take the broken stalk before you dive. Without it you’ll come up gasping. Even through a reed it can hear you breathe.'],
  ['tape','Six nights','Six tapes tell what happened here. You don’t need them to win. Leave the recorder playing somewhere to draw it away.']
];
function keys(list){return `<dl class="controls">${list.map(([k,v])=>`<dt>${kbd(k)}</dt><dd>${v}</dd>`).join('')}</dl>`}

export function status(g){
  const {prep,night}=g.difficulty;
  if(g.phase==='sunset')return g.frozen?['Sunset','',1]:['Nightfall in',clock(Math.ceil(g.evening)),g.evening/prep];
  if(g.phase==='night')return g.mode==='endless'?['Survived',clock(g.survived),1]:['Dawn in',clock(Math.ceil(night-g.survived)),1-g.survived/night];
  if(g.phase==='caught')return ['Caught',clock(g.survived),0];
  if(g.phase==='slain')return ['Silence','',0];
  return ['Dawn','',1];
}
export function recordLine(g){
  const n=g.stats.sprung;
  const tapes=`${Math.min(6,g.found.size)} / 6 tapes${g.found.has('secret')?' + the seventh':''}`;
  const time=splitTime(g.survived);
  return `${g.gun.hits===2?'Killed in '+time:'Survived '+time}   ·   ${n} ${n===1?'trap':'traps'} sprung   ·   ${tapes}`;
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
    case 'flashlight': return [[use,'Take old flashlight']];
    case 'bench': return [[use,'Make traps at the workbench']];
    case 'cell': return [[use,'Take D cell']];
    case 'line': return [[use,!g.lineFound?'Read note':g.lineAt<0?'Answer':'Lift receiver']];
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

export function batteryStatus(g){
  return g.hasLamp&&g.hidden?.kind!=='reed'?cellLabel(g):'';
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
  if(g.cellTime>=0)return 'Changing battery…';
  if(g.hidden){
    if(!g.hasLamp)return '';
    if(!g.cell)return g.cells?`${light}   Change battery`:'No power. Find a D cell.';
    return g.lamp?'Shining on it draws it closer.':'Crouch to slip out quietly.';
  }
  if(g.gun.out){
    if(g.gun.loading)return 'Reloading…';
    if(!g.gun.loaded&&g.gun.reserve)return xr?'Right stick down   Reload':'R   Reload';
    if(!g.gun.loaded&&g.gun.racks[g.gun.other].loaded)return `${xr?'Left grip + right stick up':'H'}   Swap shotguns`;
    if(!g.gun.loaded)return `${xr?'Right stick up':'G'}   Sling shotgun`;
    if(g.level==='hard')return `${g.gun.spec.range} m   ·   ${g.gun.hits?'Aim for the face':'Second hit: aim for the face'}   ·   ${xr?'Right trigger':'Left click'}   Fire`;
    return xr?'Aim with right hand   ·   Right trigger   Fire':'Right click  Aim  ·  Left click / X  Fire  ·  G  Sling';
  }
  if(g.hunter.gaze>.24)return 'Look away. Put out the light.';
  if(g.phase==='night'&&g.hunter.alert>.7)return xr?'Hold left grip & run forward.':'Shift + W   Run    ·    Hold Z   Look back';
  if(g.time<5.4&&g.mode!=='endless')return xr?'Left stick · Walk':'WASD  Walk   ·   Mouse  Look around';
  if(g.hasLamp&&g.cell<24){
    if(g.mode==='endless'&&g.time<9&&!g.lamp&&g.cell)return `${light}   Light   ·   Spare on farmhouse kitchen table`;
    if(g.cells&&(g.lamp||!g.cell))return `${xr?g.cell?short:light:'B'}   ${xr&&g.cell?'Map & inventory · ':''}Change battery`;
    if(!g.cells&&(g.lamp||!g.cell))return g.space.cells.some(c=>!g.taken.has(c))?
      `${short}   ${xr?'Pause · ':''}Find a D cell on the map`:'No D cells left.';
  }
  if(xr&&g.time<16)return `${short}   Pause · Map & inventory`;
  if(g.time<21)return xr?`Left grip  Run   ·   ${sticks?'Right grip':'A'}  Take`:'Shift  Run   ·   E  Take';
  if(!g.hasLamp)return `${short}   ${xr?'Pause · ':''}Find the flashlight on the map`;
  if(g.phase==='night'&&g.survived<9&&g.cell)return xr?`${light}  Light   ·   Right trigger  Focus`:'F  Light   ·   Left click  Focus';
  return xr?`${short}   Pause · Map${g.frozen?' & nightfall':''}`:(g.frozen?'Esc   Let night fall':'');
}
export function placeName(g){
  const p=g.player,room=g.space.room(p.x,p.y,p.z);
  if(room)return `${places[room.house].name} · ${room.name}`;
  if(p.x>244)return 'Deep woods';
  let nearest=places.water,metric=Infinity;
  for(const a of Object.values(places)){
    const m=(a.x+.5*(a.w||0)-p.x)**2+(a.z+.5*(a.d||0)-p.z)**2;
    if(m<metric){metric=m;nearest=a;}
  }
  return nearest.name;
}

// The aerial photograph as an old print on the folded sheet from the kitchen
// drawer: grey, screened light, multiplied into the paper, bare at the edge.
let printed;
function engrave(photo,space){
  const c=document.createElement('canvas');c.width=5*paperWidth;c.height=5*paperHeight;
  const ctx=c.getContext('2d');
  ctx.drawImage(photo,0,0,1300,880);
  // The back fold. Tree tops from the same print, water and footpaths
  // from the actual terrain. Draw once; pan the sheet, never the marker.
  ctx.save();ctx.scale(5,5);
  for(let i=0;i<5;i++){
    ctx.save();ctx.translate(250+25*i+(i%2?25:0),i%3?0:176);
    ctx.scale(i%2?-1:1,i%3?1:-1);
    ctx.drawImage(photo,237*6,(i*17%26)*6,23*6,(176-i*17%26)*6,0,0,25.3,176);
    ctx.restore();
  }
  ctx.fillStyle='#203b36';
  for(let z=14;z<165;z++)for(let x=245;x<358;x++)
    if(space.material(x,z)==='water')ctx.fillRect(x-.6,z-.6,1.2,1.2);
  ctx.lineCap=ctx.lineJoin='round';
  for(const path of space.woodsPaths){
    ctx.beginPath();for(const [x,z] of path)ctx.lineTo(x,z);
    ctx.lineWidth=2.8;ctx.strokeStyle='#806440';ctx.stroke();
    ctx.lineWidth=1.35;ctx.strokeStyle='#d2b47d';ctx.stroke();
  }
  ctx.restore();
  for(const [mode,color] of [['saturation','#777'],['color-dodge','#747474'],['screen','#4a3e2c'],['multiply','#f3e4c6']]){
    ctx.globalCompositeOperation=mode;ctx.fillStyle=color;ctx.fillRect(0,0,1860,880);
  }
  ctx.globalCompositeOperation='destination-in';
  ctx.filter='blur(26px)';ctx.fillStyle='#000';ctx.fillRect(62,56,1736,768);
  return c;
}
const mapLabels=Object.entries({jetty:[29,81],reed:[40,125],oak:[143,152],orchard:[94,135],corn:[172,96],woods:[227,99],deep:[291,41],farm:[87,91],barn:[125,28],white:[171,43],mill:[207,35]});

export function drawMap(ctx,{map,prints,chart},g,x,y,width){
  printed??=engrave(map,g.space);
  const {zoom}=chart,X=u=>(u-chart.x)*zoom,Z=v=>(v-chart.z)*zoom;
  ctx.save();ctx.translate(x,y);ctx.scale(width/paperWidth,width/paperWidth);
  ctx.beginPath();ctx.rect(0,0,paperWidth,paperHeight);ctx.clip();
  ctx.fillStyle='#e5d4b6';ctx.fillRect(0,0,paperWidth,paperHeight);
  ctx.lineJoin=ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.save();ctx.scale(zoom,zoom);ctx.translate(-chart.x,-chart.z);
  ctx.drawImage(prints.paper,0,0,paperWidth,paperHeight);
  ctx.globalCompositeOperation='multiply';ctx.drawImage(printed,0,0,paperWidth,paperHeight);
  if(chart.marked){
    const line=chart.route();
    ctx.globalCompositeOperation='source-over';ctx.setLineDash([3.4/zoom,2.9/zoom]);
    ctx.strokeStyle='#ffe4afe0';ctx.lineWidth=2.3/zoom;ctx.stroke(line);
    ctx.strokeStyle='#8e211c';ctx.lineWidth=1.35/zoom;ctx.stroke(line);
  }
  ctx.restore();
  // Keep ink and symbols small as the terrain grows: nearby traps separate
  // on the detail view instead of growing on top of each other.
  function lettering(name,u,v,color='#1c100a'){
    ctx.strokeStyle='#f0e2c7e8';ctx.lineWidth=2;ctx.strokeText(name,u,v);
    ctx.fillStyle=color;ctx.fillText(name,u,v);
  }
  ctx.font=`italic ${8.5+zoom*.5}px Garamond`;
  for(const [k,[u,v]] of mapLabels)lettering(k==='deep'?'Deep woods':places[k].name,X(u),Z(v));
  // Red pencil, pressed twice.
  const pencil=(draw,color='#982219')=>{
    ctx.beginPath();draw();
    ctx.lineWidth=2.05;ctx.strokeStyle='#ffe5b9dc';ctx.stroke();
    ctx.lineWidth=1.12;ctx.strokeStyle=color;ctx.stroke();
  };
  for(const {entry,torn} of g.shelters)pencil(()=>{
    const u=X(entry.x),v=Z(entry.z);
    ctx.ellipse(u,v,2.7,2.3,.4,.3,6.9);
    if(torn){ctx.moveTo(u-2.3,v+2.2);ctx.lineTo(u+2.4,v-2.1);}
  },torn?'#4b2a22':'#a3261c');
  for(const t of g.traps)pencil(()=>{
    const u=X(t.x),v=Z(t.z);
    ctx.moveTo(u-2.7,v-2.4);ctx.lineTo(u+2.5,v+2.6);ctx.moveTo(u-2.4,v+2.6);ctx.lineTo(u+2.7,v-2.5);
  });
  if(g.recorder)pencil(()=>ctx.rect(X(g.recorder.x)-3.4,Z(g.recorder.z)-2.3,6.8,4.6),'#23374a');
  if(g.lineFound){
    const u=X(g.space.exchange.x),v=Z(g.space.exchange.z);
    pencil(()=>ctx.arc(u,v,3,0,Math.PI*2),'#253a46');
    lettering('Dead line',u,v+8,'#162532');
  }
  if(g.space.bench){
    const x=X(g.space.bench.x),z=Z(g.space.bench.z);
    if(chart.marked){
      pencil(()=>ctx.ellipse(x,z,9.7,8.9,-.19,1.86,8.6),'#921f18');
      const left=x>paperWidth-42||(x>42&&g.player.x>g.space.bench.x);
      if(x>0&&x<paperWidth)lettering(`${Math.ceil(flat(g.space.bench,g.player))} m`,x+(left?-25:25),z,'#8e211c');
    }
    ctx.strokeStyle='#f9d78a';ctx.lineWidth=.8;ctx.fillStyle='#4b3318';
    for(const u of [-3.5,.4])for(const v of [-3.5,.4]){
      ctx.fillRect(x+u,z+v,3,3);ctx.strokeRect(x+u,z+v,3,3);
    }
  }
  // A single pencil mark: first the kitchen, then the closest unclaimed
  // spare only when the light is failing and his pockets are empty.
  let target=null;
  if(!g.hasLamp)target=g.space.flashlight;
  else if(!g.cells&&g.cell<24){
    let best=Infinity;
    for(const c of g.space.cells)if(!g.taken.has(c)){
      const d=g.player.distanceToSquared(c);
      if(d<best){best=d;target=c;}
    }
  }
  if(target){
    const x=X(target.x),z=Z(target.z),name=g.hasLamp?'D cell':'Flashlight';
    if(x>=0&&x<=paperWidth&&z>=0&&z<=paperHeight){
      const dx=x<46?1:-1,dz=z<34?1:-1;
      pencil(()=>{
        ctx.arc(x,z,4,0,Math.PI*2);
        ctx.moveTo(x+2*dx,z+3.5*dz);ctx.lineTo(x+12*dx,z+21*dz);ctx.lineTo(x+22*dx,z+21*dz);
      });
      lettering(name,x+22*dx,z+27*dz,'#8f1a12');
    }
  }
  const metres=zoom===1?50:zoom===2?25:10,span=metres*zoom;
  ctx.beginPath();ctx.moveTo(9,169);ctx.lineTo(9+span,169);
  for(const u of [9,9+span/2,9+span]){ctx.moveTo(u,167.5);ctx.lineTo(u,170.5);}
  ctx.strokeStyle='#edddbae0';ctx.lineWidth=2.4;ctx.stroke();
  ctx.strokeStyle='#372719';ctx.lineWidth=.85;ctx.stroke();
  ctx.font='8px Garamond';ctx.textAlign='left';lettering(`${metres} m`,13+span,169);
  ctx.translate(X(g.player.x),Z(g.player.z));ctx.rotate(-g.yaw);
  ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(4,4.2);ctx.lineTo(0,2.2);ctx.lineTo(-4,4.2);ctx.closePath();
  ctx.strokeStyle='#efe0c2';ctx.lineWidth=2.2;ctx.stroke();ctx.fillStyle='#8f1a12';ctx.fill();
  ctx.restore();
}

function supplies(g,bench){
  return `<div class="supplies">${Object.entries(g.bag).map(([k,n])=>{
    const contents=`${mark(goods[k])}<b>${n}</b>${materials[k]}`;
    return bench?`<button data-do="work:part:${k}" draggable="true" class="${n?'':'none'}" aria-pressed="${bench.holding===k}">${contents}</button>`:
      `<span class="${n?'':'none'}">${contents}</span>`;
  }).join('')}</div>`;
}
function patterns(g,chosen,bench=false){
  return `<div class="recipes">${trapKeys.map((k,i)=>{
    const n=g.kits[k],ready=bench?g.available(k):n;
    return `<button class="recipe ${ready?'ready':''}" data-do="${bench?'work:pattern':'inspect'}:${k}" aria-pressed="${k===chosen}">
      ${mark(k)}<span>${recipes[k].name}</span>${n?`<b>×${n}</b>`:''}${bench?'':`<small>${i+1}</small>`}</button>`;
  }).join('')}</div>`;
}
function effect(g,k,bench=false){
  if(!k)return `<section class="effect">${mark(goods.knife)}<h3>${materials.knife}</h3><p>${knifeTip}</p>${g.bag.knife?'':'<span>On the farmhouse kitchen table.</span>'}</section>`;
  const v=recipes[k],parts=bench?g.bench.layout.parts:v.parts,n=g.kits[k];
  const need=bench&&partsList(parts,g.bag);
  const pack=bench&&!need,place=!bench&&n&&!g.hidden&&!g.travel&&g.cellTime<0;
  const state=bench?`Missing ${need.toLowerCase()}`:n?'Get out to set it.':'Make this at the stable workbench.';
  const action=pack?btn('work:pack','Make &amp; pack','menuButton active'):place?btn('make:'+k,`${kbd(trapKeys.indexOf(k)+1)} Set trap`,'menuButton active'):`<em>${state}</em>`;
  let cost=partsList(parts);
  if(v.down)cost=cost.replace(' + ',' above ');
  if(v.cut&&!bench)cost+=` or ${partsList(v.cut)}`;
  return `<section class="effect"><h3>${v.name}</h3><span>${cost}</span><p>${v.hint}</p>${action}</section>`;
}
function journal(g,shelf){
  const {tab,pick}=shelf,chosen=pick||g.building||trapKeys.find(k=>g.kits[k])||'can';
  return `<nav class="tabs">${['Traps','Clues','Tapes'].map(name=>btn('tab:'+name,name,tab===name?'selected':'')).join('')}</nav>
    ${tab==='Traps'?supplies(g)+`<p class="workHelp">${knifeTip}</p>`+patterns(g,chosen)+effect(g,chosen):tab==='Tapes'?tapes(g):mystery(g)}`;
}
function benchPage(g){
  const board=g.bench,kind=board.recipe;
  const cells=board.cells.map((part,i)=>`<button data-do="work:cell:${i}" draggable="${!!part}" aria-label="Slot ${i+1}: ${part?materials[part]:'Empty'}">${part?mark(goods[part]):'+'}</button>`).join('');
  return panel('Stable workbench',`<div class="columns workshop"><section>
    ${supplies(g,board)}<div class="woodboard">${cells}</div>
    <p class="workHelp">${board.help}</p>
    <p class="verse">${verse.join('<br>')}</p>
    <div class="tools">${btn('work:read',mark('phones')+'Read note')}${btn('work:clear','Clear board')}</div>
  </section><aside class="journal"><div class="kicker eyebrow">Patterns</div>${patterns(g,kind,true)}${effect(g,kind,true)}</aside></div>`,
  btn('map','Check inventory','menuButton'),{n:3,classes:'wide bench'});
}
function records(save){
  return panel('Personal bests',`<div class="records">${options.map(([mode,label])=>`<table>
    <caption>${mark(signs[mode])}${label}</caption>
    <thead><tr><th>Difficulty</th><th>Longest night</th><th>Fastest kill</th></tr></thead>
    <tbody>${Object.keys(levels).map(level=>`<tr>${times(save,mode,level).map(s=>`<td>${s}</td>`).join('')}</tr>`).join('')}</tbody></table>`).join('')}</div>
    <p class="muted">Time starts at nightfall and stops when you’re caught, land the second hit or reach dawn. Pauses don’t count. Records stay in this browser.</p>`, '',{n:1});
}
function tapes(g){
  const selected=recordings[g.tape];
  return `<div class="kicker eyebrow">Tapes &nbsp;${Math.min(g.found.size,6)} / 6</div>
  ${!selected?`<p>There’s a tape on the jetty, one in the treehouse and one inside each of the four buildings.</p>`:`
    <div class="tapeButtons">${Object.entries(recordings).filter(([id])=>g.found.has(id)).map(([id,v])=>btn('tape:'+id,`${mark('tape')}${v.no}`,id===g.tape?'active':'')).join('')}</div>
    <p class="quote"><small>${selected.title}</small>“${selected.text}”</p>
    ${g.recorder?'<span class="muted">Your recorder is marked on the map.</span>':`<div class="journalActions">${btn('listen',`${kbd('T')} ${g.playingUntil>g.time?'Stop':'Listen'}`,'menuButton')}${g.hidden?'':btn('record',`${g.gun.out?'':kbd('R')} Leave recorder`,'menuButton')}</div>`}`}
  ${g.found.size===6?`<p class="muted">Go to the jetty and call into the shadows.</p>`:''}`;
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
  <p class="quote">${active}</p>${found.length?`<div class="relics">${found.map(item=>`<span>${mark(item==='Heron key'?'heron':item==='Fish key'?'fish':item.endsWith('spare')?'shell':'gun')}${item}</span>`).join('')}</div>`:''}
  ${g.readVerse?`<details><summary>Workbench note</summary><p>${verse.join('<br>')}</p></details>`:''}
  ${g.lineFound?`<details><summary>Dead line · ${g.lineAt<0?'waiting':'silent'}</summary><p>${clues.line}</p></details>`:''}
  ${notes.length?`<details><summary>Notes found</summary>${notes.map(v=>`<p>“${v}”</p>`).join('')}</details>`:''}
  ${a.taken&&!a.busy()?`${btn('gun',`${a.out?'Sling':'Draw'} ${a.spec.name}`,'menuButton')}${a.canReload?btn('reload','Reload','menuButton'):''}${a.heron&&a.fisher?btn('swap',`${kbd('H')} Swap`,'menuButton'):''}`:''}</article>`;
}

function panel(title,content,footer='',{n=1,classes=''}={}){
  return `<section class="popup ${classes}"><i class="moth a"></i><i class="moth b"></i><header><h2>${title}</h2><button data-do="back" aria-label="Close">${icon('back')}</button></header>${rule(n)}${content}<footer>${btn('back','Back','back')}${footer}</footer></section>`;
}
// Read only what the HUD tells the player; no hidden range or alert score.
function legend(app){
  const g=app.game,[name,time]=status(g),cue=app.save.cues?senses(g):0;
  const level=['Quiet','Soft','Loud','Very loud'][cue&3];
  const eye=['No warning','Near its view','Exposed','Spotted'][cue>>2];
  const clock= g.phase==='morning'?'The night is over.':g.mode==='endless'?'Time survived. There is no dawn.':
    g.frozen?'The clock waits. Press M, then choose Let night fall.':g.phase==='sunset'?'Preparation time left.':'Survive until the ring runs out.';
  const actions=prompt(g,false).map(([key,text])=>(key?kbd(key)+' ':'')+text).join('<br>');
  const tile=(glyph,title,text)=>`<article>${glyph}<div><h3>${title}</h3><p>${text}</p></div></article>`;
  const numbers=[['Stamina',g.stamina],['Focus',g.boost],['Breath',g.air]];
  const worn=numbers.filter(([,v])=>v<.996).map(([n,v])=>`${n} ${Math.round(v*100)}%`);
  const packs=trapKeys.flatMap((kind,i)=>g.kits[kind]?[`${kbd(i+1)} ${recipes[kind].name} × ${g.kits[kind]}`]:[]);
  const gun=g.gun.taken?`${g.gun.spec.name}: ${g.gun.loaded} loaded · ${g.gun.reserve} spare. G draws it. R reloads.`:'';
  const lamp=g.hidden?.kind==='reed'?'F dives or surfaces here.':!g.hasLamp?'Look on the farmhouse kitchen table.':
    `${cellLabel(g)}. ${g.cellTime>=0?'Wait for the new cell.':!g.cell?g.cells?'F fits a spare and switches on.':'Find a D cell.':`F switches the light ${g.lamp?'off':'on'}.`} ${g.hidden?'Shining on it draws it closer. Focus is off in cover.':'Off saves power. Focus uses twice as much.'} B replaces the cell.`;
  return panel('On screen',`<div class="readouts">
    ${tile(mark(g.phase==='night'?'moon':'house'),`${name} ${time}`,clock)}
    ${tile(mark('book'),'Map & inventory','M or Tab opens your map, supplies, clues and recordings. A find appears under the clock. The voice you hear is subtitled below.')}
    ${tile(mark('cell'),'Flashlight',lamp)}
    ${tile('<b class="centreMark">·</b>','Reach',actions||'Look at something nearby. The dot lights up if you can use it. E interacts.')}
    ${tile(signalHTML((cue&3)||3),`Noise · ${app.save.cues?level:'Off'}`,'More ripples mean more noise, not that it heard you. Hold C and avoid loose objects.')}
    ${tile(signalHTML((cue&12)||8),`Sight · ${app.save.cues?eye:'Off'}`,'Slit: near its view. Open eye: exposed. Lashes: spotted. On Hard there is no slit warning.')}
    ${tile(mark('watch'),worn.join(' · ')||'Stamina, focus & breath','Bars appear as you use them. Ease off Shift, V or Space to recover.')}
    ${tile(mark(gun?'shell':'can'),'Equipment', [...packs,gun,!g.gun.out&&g.tape&&!g.recorder?'R leaves the recorder as a decoy.':''].filter(Boolean).join('<br>')||'Your packed traps appear here with number keys. M shows the recipes.')}
    </div>`,`${btn('guide','All controls','menuButton')}<span>Paused · Press ? again to return</span>`,{n:3,classes:'hud-guide'});
}

function screen(page,app,shelf){
  const g=app.game,top=app.save;
  switch(page){
    case 'loading':return document.getElementById('loading-screen').innerHTML;
    case 'help':return legend(app);
    case 'vrReady':return panel('Ready for VR',`<p>Put on your headset, then enter VR to choose a night.</p>`,btn('enterVR','Enter VR','menuButton'));
    case 'title':return `<section class="hero">
      <i class="title-scene" aria-hidden="true"></i>
      <div class="cover"><h1><img class="roots" src="${app.prints.title.src}" alt="The Boy Who Spoke to the Shadows"></h1>
      ${select(options)}
      <p class="hint" aria-live="polite">${modeHint('story',top.level)}</p>
      <nav class="difficulty" aria-label="Difficulty">${Object.entries(levels).map(([key,v])=>`<button aria-pressed="${key===top.level}" data-do="level:${key}">${v.name}</button>`).join('')}</nav></div>
      <footer class="bottom">${btn('guide',mark('book')+'How to play')}${btn('settings',mark('dial')+'Settings')}${btn('records',mark('watch')+'Personal bests')}${app.immersive?btn('enterVR',icon('vr')+'Play in VR'):''}${import.meta.env.MODE==='portable'?'':offline}<span class="headphones">${mark('phones')}Headphones recommended</span><button type="button" class="enable-sound">${icon('phones')}Enable sound</button></footer></section>`;
    case 'pause':return `<section class="inner"><span class="eyebrow">${status(g).slice(0,2).join(' ')} &nbsp;·&nbsp; ${g.difficulty.name}</span><h2>Pause</h2>${rule(3,'left')}${select([
      ['play','Resume'],['map','Map & inventory'],...(g.phase==='sunset'?[['night','Let night fall']]:[]),['guide','How to play'],['settings','Settings'],...(app.immersive?[['enterVR','Play in VR']]:[]),['leave','Main menu']
    ])}${feedback}</section>`;
    case 'leave':return `<section class="inner"><h2>Leave the farm?</h2><p>You’ll lose everything you found on this run.</p>${select([['back','Back'],['title','End this run']])}</section>`;
    case 'guide':return panel('Until first light',`<div class="columns lessons"><section>${lessons.map(([sign,title,text])=>
      `<article>${sign==='waves'||sign==='eye'?signalHTML(sign==='waves'?3:12):mark(sign)}<h3>${title}</h3><p>${text}</p></article>`).join('')}</section>${keys(quickguide)}</div>`,'',{n:3,classes:'wide'});
    case 'vrError':return panel('Couldn’t start VR','<article><p>Check your headset connection and allow this site to use WebXR, then try again.</p></article>');
    case 'settings':return panel('Settings',`<section class="settings">
      <label class="setting">Master volume<input data-setting="volume" type="range" min="0" max="1" step=".01" value="${top.volume}"></label>
      <label class="setting">Music<input data-setting="music" type="range" min="0" max="1" step=".01" value="${top.music}"></label>
      <label class="setting">Graphics<select data-setting="quality">${[['auto','Automatic'],['high','High'],['low','Performance']].map(([k,v])=>`<option value="${k}" ${top.quality===k?'selected':''}>${v}</option>`).join('')}</select></label>
      <label class="setting">Mouse sensitivity<input data-setting="sensitivity" type="range" min=".4" max="2.6" step=".05" value="${top.sensitivity}"></label>
      <label class="setting">Head bob & motion blur<input data-setting="blur" type="checkbox" ${top.blur?'checked':''}></label>
      <label class="setting">Noise &amp; sight cues<input data-setting="cues" type="checkbox" ${top.cues?'checked':''}></label>
      <label class="setting">Full screen${btn('fullscreen',document.fullscreenElement?'Exit':'Enter','menuButton')}</label>
    </section>`);
    case 'records':return records(top);
    case 'bench':return benchPage(g);
    case 'map':return panel('Backwater Farm',`<div class="columns atlas"><section>
      <canvas id="atlas" aria-label="Map of Backwater Farm. Plus and minus to zoom, arrow keys to pan, zero for the whole farm." tabindex="0" width="${5*paperWidth}" height="${5*paperHeight}"></canvas>
      <div class="map-tools"><div aria-label="Map zoom" role="group">
        <button data-map="less" aria-label="Zoom out" title="Zoom out (−)">−</button>
        <button data-map="reset" aria-label="Whole farm" title="Whole farm (0)"></button>
        <button data-map="more" aria-label="Zoom in" title="Zoom in (+)">+</button>
      </div><span class="map-hint"></span></div>
      <div class="legend"><span>${icon('player')}${placeName(g)}</span><span>${icon('refuge')}${g.shelters.size} / ${g.space.hides.length} shelters</span><span>${icon('trap')}${g.traps.length} ${g.traps.length===1?'trap':'traps'}</span>${g.recorder?`<span>${icon('tape')}Recorder</span>`:''}</div>
      <div class="route"><span>⊞ &nbsp;Stable workbench · by the loft stairs · ${Math.ceil(flat(g.space.bench,g.player))} m</span><button data-map="route" title="Mark or erase the route (R)"></button></div>
      <div class="charge">${mark(g.hasLamp?'cell':'torch')} <div>Flashlight <small>${cellLabel(g)}</small></div>
      ${canChangeCell(g)?btn('cell',`${kbd('B')} Change battery`,'menuButton'):''}</div></section><aside class="journal">${journal(g,shelf)}</aside></div>`,
      g.phase==='sunset'?btn('night','Let night fall','menuButton'):'',{n:2,classes:'wide map'});
    case 'loss':case 'win':{
      const win=page==='win';
      const killed=win&&g.gun.hits===2;
      const line=killed?'I killed it.':win?'The sun came up.':g.caughtIn?'It found me.':'It caught me.';
      const after=killed?'It knew my name.':win?'So why don’t I have a shadow?':lastMistake(g);
      const [level,longest,fastest]=times(top,g.mode,g.level);
      return `<section class="inner ending"><span class="eyebrow">${modes[g.mode][0]} · ${level}</span><h2>${line}</h2><p class="after">${after}</p>${rule(win?4:1,'left')}<div class="recordline">${recordLine(g)}${g.result?`<strong>New best · ${g.result}</strong>`:''}</div>
      <div class="bests">Longest night &nbsp; ${longest} &nbsp; · &nbsp; Fastest kill &nbsp; ${fastest}</div>
      ${select([...(win?[['morning','Explore at dawn']]:[]),['again','Play again'],['records','Personal bests'],['title','Main menu']])}${feedback}</section>`;
    }
    default:return '';
  }
}

export function makeInterface(app){
  const ui={};
  app.chart=new MapView();
  for(const o of document.querySelectorAll('[id]'))ui[o.id]=o;
  const prior={},shelf={tab:'Traps'};let tick=0;
  function changed(id,value,html=false){
    if(prior[id]===value)return;
    prior[id]=value;if(html)ui[id].innerHTML=value;else ui[id].textContent=value;
  }
  let highlighted=null;
  function hover(e){
    const pick=e.target.closest('button:enabled,a');
    if(highlighted===pick||app.renderer?.xr.isPresenting)return;
    if(highlighted?.matches('.difficulty button')&&!pick?.matches('.difficulty button')&&app.page==='title'){
      const mode=ui.menu.querySelector('.choices .on').dataset.do;
      ui.menu.querySelector('.hint').textContent=modeHint(mode,app.save.level);
    }
    highlighted=pick;
    if(!pick)return;
    app.menuAudio.tick();
    const key=pick.dataset.do;
    if(pick.matches('.difficulty button')){ui.menu.querySelector('.hint').textContent=modeHint('level',key.slice(6));return;}
    if(!pick.matches('.choices button'))return;
    for(const b of pick.parentNode.children)b.classList.toggle('on',b===pick);
    const hint=ui.menu.querySelector('.hint');
    if(hint)hint.textContent=modeHint(key,app.save.level);
  }
  ui.menu.addEventListener('focusin',hover);ui.menu.addEventListener('pointerover',hover);
  ui.menu.addEventListener('pointerleave',hover);
  ui.menu.addEventListener('click',ev=>{
    const cmd=ev.target.closest('[data-do]')?.dataset.do;
    if(!cmd)return;
    if(cmd.startsWith('inspect:')||cmd.startsWith('tab:')){
      if(cmd.startsWith('inspect:'))shelf.pick=cmd.slice(8);else shelf.tab=cmd.slice(4);
      ui.menu.querySelector('.journal').innerHTML=journal(app.game,shelf);
      ui.menu.querySelector(`[data-do="${cmd}"]`)?.focus({preventScroll:true});
      return;
    }
    app.command(cmd);
  });
  ui.hud.addEventListener('click',e=>{
    const action=e.target.closest('[data-hud]')?.dataset.hud;
    if(action==='light')app.act(action);
    else if(action)app.command(action);
  });
  let dragged;
  ui.menu.addEventListener('dragstart',ev=>{
    dragged=ev.target.closest('[draggable=true]')?.dataset.do;
    if(dragged)ev.dataTransfer.setData('text/plain',dragged);
  });
  ui.menu.addEventListener('dragend',()=>{dragged=null;});
  ui.menu.addEventListener('dragover',ev=>{if(dragged&&ev.target.closest('.woodboard button'))ev.preventDefault();});
  ui.menu.addEventListener('drop',ev=>{
    const slot=ev.target.closest('.woodboard button')?.dataset.do;
    if(!slot||!dragged)return;
    ev.preventDefault();
    const [,what,id]=dragged.split(':');dragged=null;
    app.command(what==='cell'?`work:move:${id}:${slot.at(-1)}`:`${slot}:${id}`);
  });
  ui.menu.addEventListener('input',ev=>{
    const o=ev.target,option=o.dataset.setting;
    if(!option)return;
    const value=o.type==='checkbox'?o.checked:o.type==='range'?+o.value:o.value;
    app.change(option,value);
  });
  return {
    show(page){
      const play=page==='play',same=document.body.dataset.page===page;
      if(page==='title'){
        shelf.tab='Traps';shelf.pick=null;
        if(same&&ui.menu.querySelector('.difficulty')&&!!ui.menu.querySelector('[data-do=enterVR]')===app.immersive){
          for(const el of ui.menu.querySelectorAll('.difficulty button'))el.setAttribute('aria-pressed',el.dataset.do===`level:${app.save.level}`);
          ui.menu.querySelector('.hint').textContent=modeHint('level',app.save.level);
          return;
        }
      }
      if(page==='map'&&app.game.bench.note){shelf.pick=app.game.bench.recipe;shelf.tab='Traps';app.game.bench.note='';}
      highlighted=null;
      document.body.dataset.page=page;ui.hud.hidden=!play;ui.menu.hidden=play;
      if(!play){
        const scroll=same?ui.menu.scrollTop:0,focus=same&&document.activeElement?.dataset.do;
        ui.menu.innerHTML=screen(page,app,shelf);ui.menu.scrollTop=scroll;
        if(focus)ui.menu.querySelector(`[data-do="${focus}"]`)?.focus({preventScroll:true});
        if(page==='map'){
          if(!same)app.chart.open(app.game);
          if(!app.renderer.xr.isPresenting){
            const canvas=ui.menu.querySelector('#atlas'),ctx=canvas.getContext('2d');
            app.chart.controls(canvas,()=>drawMap(ctx,app,app.game,0,0,canvas.width));
            if(!same)canvas.focus({preventScroll:true});
          }
        }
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
      const cue=app.save.cues?senses(g):0;
      if(cue!==prior.cue){ui.signals.innerHTML=signalHTML(cue);prior.cue=cue;}
      const item=g.picked&&g.time-g.pickTime<(g.picked==='torch'||g.picked==='tape'?4.5:2.35)?g.picked:null;
      const tip=item==='torch'&&!g.hidden?`<small>${kbd('F')} ${g.lamp?'Switch off to save power':'Switch on'}</small>`:
        item==='tape'&&!g.recorder&&g.time>=g.playingUntil?`<small>${kbd('T')} Listen</small>`:'';
      changed('taken',item?`${mark(goods[item]||item)} <span>${collected(g)}${tip}</span>`:'',true);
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
      ui.caption.classList.toggle('its',!g.thoughts.line&&g.time<g.replyUntil);
      const labels=[['Stamina',g.stamina],['Focus',g.boost],['Breath',g.air]].filter(([,p])=>p<.996);
      const battery=batteryStatus(g);
      if(prior.battery!==battery)ui.lamp.hidden=!battery;
      if(battery){
        const changing=g.cellTime>=0;
        changed('switch-label',changing?'Wait':g.cell?(g.lamp?'Switch off':'Switch on'):g.cells?'Fit cell':'No power');
        const disabled=changing||(!g.cell&&!g.cells);
        if(ui.switch.disabled!==disabled)ui.switch.disabled=disabled;
      }
      if(battery&&prior.battery!==battery){
        ui.battery.classList.toggle('low',g.cell>0&&g.cell<24&&g.cellTime<0);
        ui.battery.style.setProperty('--charge',`${g.cellTime<0?chargePercent(g):0}%`);
      }
      changed('battery',battery);
      changed('bars',labels.map(([tag,p])=>`<span>${tag}<b style="--v:${Math.round(p*100)}%"></b></span>`).join(''),true);
      changed('map-key',!document.pointerLockElement&&g.time<6&&!g.thoughts.line?'Click to look around':guide(g));
      let kits='';
      if(!g.hidden&&!g.travel&&!g.reading){
        trapKeys.forEach((k,i)=>{if(g.kits[k])kits+=`<span title="${recipes[k].name}">${mark(k)}${kbd(i+1)}</span>`;});
        if(g.gun.taken)kits+=`<span class="ammo">${g.gun.out?'':kbd('G')}${g.gun.heron&&g.gun.fisher?g.gun.spec.name:''}${mark('shell').repeat(g.gun.loaded)||mark('shell').replace('mark','mark none')}<b>${g.gun.reserve}</b></span>`;
        if(!g.gun.out&&g.tape&&!g.recorder)kits+=`<span title="Leave the recorder">${mark('tape')}${kbd('R')}</span>`;
      }
      changed('kits',kits,true);
    }
  };
}
