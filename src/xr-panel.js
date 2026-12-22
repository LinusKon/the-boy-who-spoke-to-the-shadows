import * as T from 'three';
import {status,prompt,guide,options,modes,vrguide,drawMap,recordLine,inventoryKeys,archive} from './interface.js';
import {clock,recordings,trapKeys,recipes,partsList} from './rules.js';
import {lead} from './heron.js';

const exit=['endVR','Exit VR'],back=['back','Back'],resume=['play','Resume'];
const help=[['guide','Controls'],['settings','Settings']];
const titles={title:'The Boy Who Spoke to the Shadows',pause:'Pause',leave:'Leave the farm?',loss:'It caught me.',win:'The sun came up.',guide:'Controls',map:'Backwater Farm',settings:'Settings'};

export function menuOptions({game:g,page,save},sticks){
  switch(page){
    case 'title':return [...options,...help,exit];
    case 'pause':{
      const items=[resume];
      if(g.phase!=='caught'&&g.phase!=='dawn'&&g.phase!=='slain'){
        items.push(['map','Map & inventory']);
        if(g.phase==='sunset')items.push(['night','Let night fall']);
        if(!g.hidden)items.push(['call','Call out',g.time<g.nextCall]);
        else if(g.canKnock)items.push(['call','Knock on the marks',g.time<g.nextCall]);
        if(g.hidden?.exit)items.push(['other',g.hidden.kind==='reed'?'Exit on the far bank':'Exit on the other side']);
        if(g.building)items.push(['cancel','Cancel trap']);
      }
      return [...items,...help,['leave','Main menu'],exit];
    }
    case 'guide':return [back];
    case 'clues':{
      const a=g.gun,items=[back];
      if(a.taken&&!a.busy()){
        items.push(['gun',`${a.out?'Sling':'Draw'} ${a.spec.name}`]);
        if(a.canReload)items.push(['reload','Reload']);
        if(a.heron&&a.fisher)items.push(['swap','Swap shotguns']);
      }
      return items;
    }
    case 'settings':return [
      ['volume',`Master volume     ${Math.round(100*save.volume)}%`],
      ['music',`Music     ${Math.round(100*save.music)}%`],
      ['snap',`Snap turn     ${save.snap}°`],
      ['xrHigh',`Detail     ${save.xrHigh?'High':'Balanced'}`],
      ['stickOnly',`Controls     ${save.stickOnly?'Sticks & grips':sticks?'Auto · Sticks & grips':'Auto · A/B/X/Y'}`],
      ['recenter','Recenter view & height'],back
    ];
    case 'map':{
      const items=[resume];
      if(!g.hidden&&!g.travel)for(const k of trapKeys)items.push([`make:${k}`,recipes[k].name,!g.available(k)]);
      if(g.tape&&!g.recorder){
        if(g.found.size>1)items.push(['nextTape','Next tape']);
        items.push(['listen',`${g.playingUntil>g.time?'Stop':'Play'} tape ${recordings[g.tape].no}`]);
        if(!g.hidden&&!g.travel)items.push(['record','Leave recorder',g.space.surface(g.player.x,g.player.y,g.player.z)==='water']);
      }
      items.push(['clues','Keys & shotguns']);
      return items;
    }
    case 'loss':return [['again','Play again'],['title','Main menu'],exit];
    case 'win':return [['morning','Explore at dawn'],['again','Play again'],['title','Main menu'],exit];
    case 'leave':return [back,['title','End this run']];
  }
}

export function makePanel(scene){
  const canvas=document.createElement('canvas');canvas.width=1280;canvas.height=840;
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter;
  const ctx=canvas.getContext('2d');
  function overlay(width,height,material,order){
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({...material,transparent:true,fog:false,depthTest:false,depthWrite:false,toneMapped:false}));
    mesh.renderOrder=order;mesh.frustumCulled=false;mesh.visible=false;
    // Both eye layers, but never reflect the interface in the water.
    mesh.layers.set(1);mesh.layers.enable(2);scene.add(mesh);
    return mesh;
  }
  const face=overlay(1.8,1.8*840/1280,{map:texture},3000),veil=overlay(10,10,{color:0x030507},2900);
  const gold='#ffe09a',ivory='#fff3dc';
  function text(label,x,y,size=31,color=ivory,font='Garamond',align='center',max=1180){
    if(!label)return;
    ctx.font=`${size}px ${font}`;ctx.textAlign=align;ctx.fillStyle=color;
    ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.lineJoin='round';
    ctx.lineWidth=3;ctx.strokeStyle='#0c101399';ctx.strokeText(label,x,y,max);ctx.fillText(label,x,y,max);ctx.shadowBlur=0;
  }
  // Poll for gaze and meter changes at a modest rate. Only upload a canvas
  // when a visible label, reticle or quantised meter has actually changed.
  let lastHud='',poll=0;
  function hud(g,sticks,dt,dirty){
    poll-=dt;
    if(!dirty&&poll>0)return;
    poll=.1;
    const caught=g.phase==='caught'||g.phase==='slain';
    const [label,time]=status(g),subtitle=g.thoughts.caption;
    const hint=prompt(g,true,sticks),tip=guide(g,true,sticks);
    const meter=Math.round(50*(g.hidden?g.air:g.focus?g.boost:g.stamina));
    const reticle=g.hidden?!!g.hidden.reed&&!g.tube:!g.reading&&!g.gun.out;
    const ammo=g.gun.taken&&!g.hidden?`${g.gun.spec.name}   ${g.gun.loaded} in   ·   ${g.gun.reserve} spare`:'';
    const key=caught?'caught':`${label}${time}|${subtitle}|${hint}|${tip}|${meter}|${reticle}|${ammo}`;
    if(!dirty&&key===lastHud)return;
    lastHud=key;ctx.clearRect(0,0,1280,840);texture.needsUpdate=true;
    if(caught)return;
    text(`${label}  ${time}`,240,88,32);
    text(ammo,995,88,32);
    text(subtitle,640,688,34,ivory,'Garamond','center',1110);
    if(reticle)text('·',640,427,34);
    hint.forEach(([action,name],i)=>text(`${action}   ${name}`,640,(g.reading?755:g.hidden?572:490)+i*42,29,gold,'sans-serif'));
    text(tip,640,g.reading?626:755,27,ivory,'sans-serif');
    if(meter<50){ctx.fillStyle='#27282e';ctx.fillRect(540,777,200,7);ctx.fillStyle=gold;ctx.fillRect(540,777,4*meter,7);}
  }
  function inventory(app,item,missing){
    const g=app.game;
    drawMap(ctx,app.map,g,36,160,735);
    text(`Twine × ${g.bag.cord}   Tins × ${g.bag.can}   Flash × ${g.bag.flash}`,1002,158,29);
    text(`Flour × ${g.bag.flour}   Oak wedges × ${g.bag.wedge}`,1002,195,29);
    text(`${Math.min(6,g.found.size)} / 6 tapes${g.found.has('secret')?' + 00':''}   ·   ${g.shelters.size} / ${g.space.hides.length} shelters`,1002,232,28);
    let tip='Start at the farmhouse table. Shelters you find are circled on the map.';
    if(item.startsWith('make:')){
      const kind=item.slice(5);
      tip=`${missing?'Need '+partsList(kind,g.bag):partsList(kind)}   ·   ${recipes[kind].hint}`;
    }else if(item==='clues')tip=lead(g.gun);
    else if(g.recorder)tip='Your recorder is marked on the map. Pick it up to play tapes again.';
    else if(item==='record')tip=missing?'I need dry ground to set it down.':'Play the tape here to draw it away. Pick up the recorder to use it again.';
    else if(g.found.size===6&&item==='play')tip='Go to the jetty and call into the shadows.';
    else if(g.tape)tip=`${recordings[g.tape].no}   ·   ${recordings[g.tape].text}`;
    text(tip,640,726,32);
  }
  function menu(app,items,index,sticks,notice,centered){
    const {game:g,page}=app;
    ctx.clearRect(0,0,1280,840);texture.needsUpdate=true;
    ctx.fillStyle='#0c1417f5';ctx.fillRect(0,0,1280,840);
    if(notice){
      text('Controller tracking',640,300,53);
      text(notice,640,404,35,gold,'sans-serif');
      text('Release buttons and center both sticks before continuing.',640,479,30,'#ede3d1','sans-serif');
      text('Use the headset system menu to exit VR.',640,665,30);return;
    }
    if(page!=='title'){
      const title=page==='clues'?'Keys & shotguns':page==='win'&&g.gun.hits===2?'I killed it.':page==='loss'&&g.wasHidden?'It found me.':titles[page];
      text(title,640,99,56);
    }
    const [item,,missing]=items[index];
    let x=640,y=202,spacing=70,size=42,tip='';
    if(page==='map'){
      inventory(app,item,missing);x=1002;y=276;spacing=Math.min(46,395/Math.max(1,items.length-1));size=Math.min(34,spacing-3);
    }else if(page==='clues'){
      const a=g.gun,active=lead(a);
      text(active,640,181,37,gold);
      archive(a,active).forEach((v,i)=>text(v,640,248+i*45,31));
      text(inventoryKeys(a).join('   ·   '),640,414,32);
      y=488;spacing=50;size=35;
      if(a.box||a.taken)tip='Two hits. Heron: 12 metres. Fisher: 7 metres. Right stick down to reload.';
    }else if(page==='guide'){
      vrguide(sticks).forEach(([name,control],i)=>{
        text(name,546,149+i*38,29,gold,'sans-serif','right',486);
        text(control,602,149+i*38,29,ivory,'sans-serif','left',630);
      });
      text('Break its line of sight before hiding. It can hear your steps and your breath.',640,660,30);y=727;
    }else if(page==='settings'){
      y=186;spacing=68;
      tip=item==='recenter'?(centered?'Recentered.':'Sit or stand upright, look forward and confirm.'):
        item==='stickOnly'?'Use sticks & grips without face buttons. Auto detects your controllers.':
        item==='back'?'Settings are saved automatically.':'Move the left stick left or right to adjust.';
    }else if(page==='title'){
      ctx.drawImage(app.prints.title,52,173,592,384);x=934;y=192;spacing=75;tip=modes[item]?.[1]||'';
    }else if(page==='pause'){
      y=168;spacing=60;size=39;
      if(missing)tip='Wait a few seconds in play before calling again.';
    }else if(page==='leave')tip='You’ll lose everything you found on this run.';
    else if(page==='win'||page==='loss'){
      text(recordLine(g),640,194,34);
      if(g.mode==='endless')text(`Record ${clock(app.save.best)}`,640,240,30);
      y=342;
    }
    items.forEach(([,label,disabled],i)=>{
      const selected=i===index;
      text((selected?'›   ':'')+label,x,y+i*spacing,size,disabled?'#aaa593':selected?gold:ivory);
    });
    text(tip,640,706,32);
    const confirm=sticks?'Right grip or trigger':'A or right trigger';
    text(`Left stick   Select      ${confirm}   Confirm${page==='title'?'':`      ${sticks?'Right stick click':'B'}   Back`}`,640,796,27,'#e8dcc1','sans-serif');
  }
  return {face,veil,hud,menu};
}
