import * as T from 'three';
import {goods,collected,status,prompt,guide,options,modeHint,lastMistake,lessons,vrguide,drawMap,drawMark,recordLine,inventoryKeys,archive,batteryStatus} from './interface.js';
import {levels,recordings,trapKeys,recipes,preferredParts,partsList,materials} from './rules.js';
import {senses,times} from './night.js';
import {cellLabel,canChangeCell} from './cell.js';
import {drawSignals} from './signals.js';
import {verse,knifeTip} from './workbench.js';
import {clues,lead} from './heron.js';

const exit=['endVR','Exit VR'],back=['back','Back'],resume=['play','Resume'];
const help=[['guide','How to play'],['settings','Settings']];
const chapters={preparation:lessons.slice(0,3),pursuit:lessons.slice(3,6),equipment:lessons.slice(6)};
const titles={bench:'Stable workbench',records:'Personal bests',title:'The Boy Who Spoke to the Shadows',pause:'Pause',leave:'Leave the farm?',loss:'It caught me.',win:'The sun came up.',guide:'How to play',controllers:'Controls',preparation:'Until first light',pursuit:'Losing the hunter',equipment:'What you can use',map:'Backwater Farm',settings:'Settings'};
const manual=['controllers',...Object.keys(chapters)].map(id=>[id,titles[id]]);

export function menuOptions({game:g,page,save}){
  switch(page){
    case 'title':return [...options,['level:next',`Difficulty · ${levels[save.level].name}`],['records','Personal bests'],...help,exit];
    case 'records':return [back];
    case 'bench':{
      const layout=g.bench.layout;
      return [
        ['work:pack','Make & pack',!layout||!g.available(layout.kind,layout.parts)],
        ...trapKeys.map(k=>['work:pattern:'+k,recipes[k].name]),
        ...g.bench.cells.map((part,i)=>['work:cycle:'+i,materials[part]||'Empty']),
        ['work:clear','Clear board'],['work:read','Read note'],back];
    }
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
    case 'guide':return [...manual,back];
    case 'controllers':case 'preparation':case 'pursuit':case 'equipment':return [back];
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
      ['xrHigh',`Detail     ${save.xrHigh?'High':'Balanced'}`],
      ['cues',`Noise & sight cues     ${save.cues?'On':'Off'}`],
      ['recenter','Recenter view & height'],back
    ];
    case 'map':{
      const items=[resume,['route','Workbench route']];
      if(canChangeCell(g))items.push(['cell','Change battery']);
      if(!g.hidden&&!g.travel&&g.cellTime<0)for(const k of trapKeys)if(g.kits[k])items.push([`make:${k}`,`${recipes[k].name} × ${g.kits[k]}`]);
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
  // The same three claws that open the buttons on the page, in rust.
  let claws=null;
  function rake(print){
    if(claws)return claws;
    claws=document.createElement('canvas');claws.width=print.width;claws.height=print.height/2;
    const c=claws.getContext('2d');c.drawImage(print,0,0);
    c.globalCompositeOperation='source-in';c.fillStyle='#b5552c';c.fillRect(0,0,claws.width,claws.height);
    return claws;
  }
  function text(label,x,y,size=31,color=ivory,font='Garamond',align='center',max=1180){
    if(!label)return;
    ctx.font=`${size}px ${font}`;ctx.textAlign=align;ctx.fillStyle=color;
    ctx.shadowColor='#000';ctx.shadowBlur=5;ctx.lineJoin='round';
    ctx.lineWidth=3;ctx.strokeStyle='#0c101399';ctx.strokeText(label,x,y,max);ctx.fillText(label,x,y,max);ctx.shadowBlur=0;
  }
  // Poll for gaze and meter changes at a modest rate. Only upload a canvas
  // when a visible label, reticle or quantised meter has actually changed.
  let lastHud='',poll=0;
  function hud({game:g,save,prints},sticks,dt,dirty){
    poll-=dt;
    if(!dirty&&poll>0)return;
    poll=.1;
    const caught=g.phase==='caught'||g.phase==='slain';
    const [label,time]=status(g),subtitle=g.thoughts.caption;
    const hint=prompt(g,true,sticks),tip=guide(g,true,sticks);
    const meter=Math.round(50*(g.hidden?g.air:g.focus?g.boost:g.stamina));
    const reticle=g.hidden?!!g.hidden.reed&&!g.tube:!g.reading&&!g.gun.out;
    const ammo=g.gun.taken&&!g.hidden?`${g.gun.spec.name}   ${g.gun.loaded} in   ·   ${g.gun.reserve} spare`:'';
    const signals=save.cues?senses(g):0,k=g.time-g.pickTime<2.35?g.picked:null;
    const battery=batteryStatus(g),light=g.cell?g.lamp?'Switch off':'Switch on':g.cells?'Fit cell':'';
    const key=caught?'caught':`${label}${time}|${subtitle}|${hint}|${tip}|${meter}|${reticle}|${ammo}|${battery}|${light}|${signals}|${k&&g.pickTime}`;
    if(!dirty&&key===lastHud)return;
    lastHud=key;ctx.clearRect(0,0,1280,840);texture.needsUpdate=true;
    if(caught)return;
    text(`${label}  ${time}`,240,88,32);
    text(ammo,995,88,32);
    text(`${sticks?'Left stick click':'Y'}   Pause · Map & inventory`,993,128,23,ivory,'sans-serif','center',480);
    if(battery){
      if(light&&g.cellTime<0)text(`${sticks?'Right stick click':'B'}   ${light}`,993,g.hidden?208:537,26,ivory);
      text(battery,993,g.hidden?245:574,26,g.cell<24?gold:ivory);
    }
    drawSignals(ctx,signals,640,353);
    if(k){drawMark(ctx,prints,goods[k]||k,113,106,55,1);text(collected(g),185,144,30,gold,'Garamond','left');}
    text(subtitle,640,688,34,ivory,'Garamond','center',1110);
    if(reticle)text('·',640,427,34);
    hint.forEach(([action,name],i)=>text(`${action}   ${name}`,640,(g.reading?755:g.hidden?572:490)+i*42,29,gold,'sans-serif'));
    text(tip,640,g.reading?626:755,27,ivory,'sans-serif');
    if(meter<50){ctx.fillStyle='#27282e';ctx.fillRect(540,777,200,7);ctx.fillStyle=gold;ctx.fillRect(540,777,4*meter,7);}
  }
  function inventory(app,item,missing){
    const g=app.game;
    drawMap(ctx,app,g,36,160,735);
    text(`Twine × ${g.bag.cord}   Tins × ${g.bag.can}   Flash × ${g.bag.flash}`,1002,158,29);
    text(`Flour × ${g.bag.flour}   Oak wedges × ${g.bag.wedge}   Knife × ${g.bag.knife}`,1002,195,29);
    text(`${Math.min(6,g.found.size)} / 6 tapes${g.found.has('secret')?' + 07':''}   ·   ${g.shelters.size} / ${g.space.hides.length} shelters`,1002,232,28);
    text(`${app.chart.zoom}×     ·     Left stick ← → to zoom     ·     Right stick to pan`,403,553,28,ivory);
    text(`⊞   Stable workbench by the loft stairs     ·     Route ${app.chart.marked?'on':'off'}`,403,602,29,gold);
    text(`Flashlight: ${cellLabel(g)}`,403,651,28,gold);
    let tip='Start at the farmhouse table. Shelters you find are circled on the map.';
    if(item.startsWith('make:')){
      const kind=item.slice(5);
      tip=`${kind==='snare'?knifeTip:partsList(recipes[kind].parts)}   ·   ${recipes[kind].hint}`;
    }else if(item==='route')tip=app.chart.marked?'Erase the route to the workbench.':'Mark the route to the workbench.';
    else if(item==='clues')tip=lead(g.gun);
    else if(item==='cell')tip='Changing a D cell takes both hands. Keep moving.';
    else if(g.recorder)tip='Your recorder is marked on the map. Pick it up to play tapes again.';
    else if(item==='record')tip=missing?'I need dry ground to set it down.':'Play the tape here to draw it away. Pick up the recorder to use it again.';
    else if(g.found.size===6&&item==='play')tip='Go to the jetty and call into the shadows.';
    else if(g.tape)tip=`${recordings[g.tape].no}   ·   ${recordings[g.tape].text}`;
    else if(g.bag.knife)tip=knifeTip;
    text(tip,640,726,32);
  }
  function bench(app,items,index){
    const g=app.game,board=g.bench,layout=board.layout,kind=layout?.kind;
    Object.keys(materials).forEach((k,i)=>{
      const x=100+102*i;
      drawMark(ctx,app.prints,goods[k],x-40,136,61,g.bag[k]?1:.46);text(g.bag[k],x+32,176,29,gold);
    });
    board.cells.forEach((k,i)=>{
      const x=226+i%2*136,y=210+Math.floor(i/2)*125;
      ctx.fillStyle='#34291d';ctx.fillRect(x,y,132,121);
      ctx.lineWidth=3;ctx.strokeStyle=i+10===index?gold:'#807968';ctx.strokeRect(x,y,132,121);
      if(k)drawMark(ctx,app.prints,goods[k],x+19,y+6,90,1);
      text(k?materials[k]:'+',x+66,y+(k?111:69),26,ivory,'Garamond','center',125);
    });
    verse.forEach((line,i)=>text(line,355,505+32*i,29));
    items.forEach(([id,name,off],i)=>{
      if(i>=10&&i<14)return;
      const selected=i===index,k=trapKeys[i-1];
      const w=i>=14?168:399,x=i>=14?188+175*(i-14):931,y=i>=14?655:160+i*53;
      if(selected)ctx.drawImage(rake(app.prints.rake),x-w/2,y-33,w,50);
      if(k)drawMark(ctx,app.prints,k,x-179,y-39,48,selected||g.available(k)?1:.56);
      text(name,x,y,34,off?'#aaa593':selected||k===kind?gold:ivory,'Garamond','center',w-19);
    });
    const choice=trapKeys[index-1],target=choice||kind;
    const parts=choice?preferredParts(choice,g.bag):layout?.parts;
    const message=index>=10&&index<14?'Left and right change this part.':target?
      `${g.available(target,parts)?partsList(parts):'Need '+partsList(parts,g.bag)} · ${recipes[target].hint}`:'Choose a pattern or set two parts on the board.';
    text(knifeTip,640,756,26);
    text(index===0&&board.note||message,640,721,29,gold);
    text('Left stick up or down   Select      Right trigger   Confirm',640,795,27,ivory,'sans-serif');
  }
  function chapter(prints,entries){
    const step=558/entries.length;
    entries.forEach(([icon,title,copy],i)=>{
      let y=162+step*i;
      if(icon==='eye')for(let n=1;n<=3;n++)drawSignals(ctx,n<<2,145,y-7+(n-1)*42);
      else if(icon==='waves')drawSignals(ctx,3,135,y+3);
      else drawMark(ctx,prints,icon,120,y-26,59,.88);
      text(title,204,y,33,gold,'Garamond','left');
      ctx.font='27px Garamond';
      let line='';
      for(const word of copy.split(' ')){
        const next=line?line+' '+word:word;
        if(ctx.measureText(next).width>966){
          text(line,204,y+=31,27,ivory,'Garamond','left');line=word;
        }else line=next;
      }
      text(line,204,y+31,27,ivory,'Garamond','left');
    });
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
      const title=page==='clues'?'Keys & shotguns':page==='win'&&g.gun.hits===2?'I killed it.':page==='loss'&&g.caughtIn?'It found me.':titles[page];
      const n={pause:3,settings:2,loss:4,win:5,leave:4}[page];
      text(title,640,n?84:99,56);
      if(n){ctx.globalAlpha=.8;ctx.drawImage(app.prints.rules,0,150*n,1000,150,430,96,420,63);ctx.globalAlpha=1;}
    }
    for(const side of [1,-1]){
      ctx.save();ctx.translate(side>0?0:1280,0);ctx.scale(side,1);ctx.globalAlpha=.4;
      ctx.drawImage(app.prints.corner,8,8,190,190);ctx.restore();
    }
    if(page==='bench'){bench(app,items,index);return;}
    const [item,,missing]=items[index];
    let x=640,y=226,spacing=70,size=42,tip='';
    if(page==='records'){
      let y0=206;
      text('Difficulty',619,158,31,gold);text('Longest night',840,158,31,gold);text('Fastest kill',1060,158,31,gold);
      for(const [mode,label] of options){
        text(label,180,y0,34,gold,'Garamond','left');
        for(const level of Object.keys(levels)){
          times(app.save,mode,level).forEach((v,i)=>text(v,620+220*i,y0,34));y0+=45;
        }
        y0+=21;
      }
      y=710;
    }else if(page==='map'){
      inventory(app,item,missing);x=1002;y=276;spacing=Math.min(46,395/Math.max(1,items.length-1));size=Math.min(34,spacing-3);
    }else if(page==='clues'){
      const a=g.gun,active=lead(a);
      text(active,640,181,37,gold);
      archive(a,active).forEach((v,i)=>text(v,640,248+i*45,31));
      if(g.lineFound)text(clues.line,640,374,29,gold,'Garamond','center',1090);
      text(inventoryKeys(a).join('   ·   '),640,414,32);
      y=488;spacing=50;size=35;
      if(a.box||a.taken)tip=`Heron: 12 m. Fisher: 7 m. ${g.level==='hard'?'Finish with a shot to the face.':'Two close hits.'} Right stick down to reload.`;
    }else if(page==='guide'){
      tip=modeHint('level',app.save.level);
      y=248;spacing=76;
    }else if(chapters[page]){
      chapter(app.prints,chapters[page]);y=741;
    }else if(page==='controllers'){
      vrguide(sticks).forEach(([name,control],i)=>{
        text(name,546,149+i*38,29,gold,'sans-serif','right',486);
        text(control,602,149+i*38,29,ivory,'sans-serif','left',630);
      });
      text('Flashlight, D cell & knife: farmhouse kitchen table. Change batteries in Map & inventory.',640,644,28);
      text('Ripples: your noise. Open eye: exposed. Three lashes: seen. Duck or get behind cover.',640,680,28);y=741;
    }else if(page==='settings'){
      y=222;spacing=66;
      tip=item==='recenter'?(centered?'Recentered.':'Sit or stand upright, look forward and confirm.'):
        item==='back'?'Settings are saved automatically.':'Move the left stick left or right to adjust.';
    }else if(page==='title'){
      ctx.drawImage(app.prints.title,52,173,592,384);x=934;y=157;spacing=68;
      tip=modeHint(item==='level:next'?'level':item,app.save.level);
    }else if(page==='pause'){
      y=208;spacing=58;size=39;
      if(missing)tip='Wait a few seconds in play before calling again.';
    }else if(page==='leave')tip='You’ll lose everything you found on this run.';
    else if(page==='win'||page==='loss'){
      text(recordLine(g),640,194,34);
      const [level,longest,fastest]=times(app.save,g.mode,g.level);
      text(`${level}   ·   Longest night ${longest}   ·   Fastest kill ${fastest}`,640,244,31,gold);
      if(g.result)text('New best · '+g.result,640,291,29);
      if(page==='loss')text(lastMistake(g),640,347,34,ivory);
      y=page==='loss'?430:366;
    }
    ctx.font=`${size}px Garamond`;
    const limit=page==='map'?416:page==='title'?465:1030;
    let width=0;
    for(const [,label] of items)width=Math.max(width,ctx.measureText(label).width);
    width=Math.min(width,limit-1.5*size);
    const left=x-(width+1.5*size)/2;
    items.forEach(([key,label,disabled],i)=>{
      const selected=i===index,at=y+i*spacing;
      if(selected)ctx.drawImage(rake(app.prints.rake),left-.4*size,at-1.05*size,width+2.5*size,1.5*size);
      const mark=key==='pursuit'?'claw':key==='controllers'?'dial':chapters[key]?.[0][0]||key;
      drawMark(ctx,app.prints,mark,left,at-.95*size,1.2*size,disabled?.35:selected?1:.7);
      text(label,left+1.5*size,at,size,disabled?'#aaa593':selected?gold:ivory,'Garamond','left',width);
    });
    text(tip,640,706,32);
    const confirm=sticks?'Right grip or trigger':'A or right trigger';
    text(`Left stick   Select      ${confirm}   Confirm${page==='title'?'':`      ${sticks?'Right stick click':'B'}   Back`}`,640,796,27,'#e8dcc1','sans-serif');
  }
  return {face,veil,hud,menu};
}
