import test from 'node:test';
import assert from 'node:assert/strict';
import {Space} from '../src/space.js';
import {Game} from '../src/game.js';
import {facing} from '../src/rules.js';
import {straight} from '../src/navigation.js';
import {footprint} from '../src/footing.js';
import {prompt,guide,batteryStatus,collected,status,lastMistake} from '../src/interface.js';
import {menuOptions} from '../src/xr-panel.js';
import {senses,recordRun,times} from '../src/night.js';

const pos=(x,z,y=0)=>({x,y,z});
const difficulties=['easy','normal','hard'];
function setup(world=()=>{},observe){
  const space=new Space();space.limits={x0:0,z0:0,x1:40,z1:40};
  world(space);
  const heard=[];
  const g=new Game(space,{reset(){heard.length=0},emit(cue,point,options){heard.push(cue);observe?.(cue,point,options)}},()=>.72,{...pos(17,18),yaw:0,pitch:0});
  g.begin('story');
  return {g,space,h:g.hunter,heard};
}
function chargedLamp(g){
  g.hasLamp=true;g.cell=g.difficulty.cell;
}
function atNight(g,x,z){
  const h=g.hunter;g.evening=0;g.phase='night';g.night=1;
  h.feet.set(x,0,z);h.yaw=facing(h.feet,g.player);h.setMuzzle();h.follow(g.player,'hunt');
}
const closet={id:'a',kind:'closet',entry:pos(17,18),eye:pos(17,19,1.42),yaw:0};

test('Flackern unterbricht den echten Strahl. Aus und leer verbrauchen nichts.',()=>{
  const {g}=setup();
  for(const level of ['easy','normal','hard']){
    g.begin('story',level);chargedLamp(g);const start=g.cell;
    g.advance(2);assert.equal(g.cell,start);
    g.changeLamp();g.advance(1);g.advance(.5,{focus:true});
    assert.ok(Math.abs(g.cell-start+2)<1e-6);
    const light=()=>g.hitsWithLight(pos(17,12,1.53),10,.9);
    g.cell=6.42;assert.ok(light());g.advance(.8);assert.ok(!light()&&g.lamp);
    g.advance(.69);assert.ok(light());g.cells=0;g.advance(6);
    g.changeLamp();g.advance(.5,{focus:true});assert.ok(!light()&&!g.focus&&g.cell===0);
  }
});

test('Eine Fundzelle reicht für genau einen Wechsel. Gehen geht, Rennen und Schiessen nicht.',()=>{
  const {g}=setup(s=>s.cells.push({...pos(17,17,1.4),kind:'cell'}));
  g.interact();g.interact();assert.equal(g.cells,1);
  g.hasLamp=true;g.changeLamp();g.advance(.45,{forward:1,run:true,focus:true});
  assert.ok(!g.beam&&g.cells===1&&!g.run&&g.player.z<17&&g.gun.busy());
  g.changeCell();g.advance(4.35);assert.ok(g.cellTime<0&&g.beam&&g.cells===0);
  g.changeLamp();assert.equal(g.beam,0);
});

test('Das tote Telefon lockt erst nach der Antwort, dreimal, an seine eigene Position.',()=>{
  const {g,h,heard}=setup(s=>{s.exchange={...pos(17,17,1.5),yaw:0};});
  g.interact();g.interact();assert.ok(g.lineFound&&g.lineAt<0);
  atNight(g,37,37);g.interact();g.player.x=4;
  for(const age of [4.9,5,10,15,30]){g.time=g.lineAt+age;g.deadLine();}
  assert.equal(heard.filter(s=>s==='deadLine').length,3);
  assert.ok(h.target.x===17&&h.mode==='listen');
  g.begin('story');assert.ok(!g.lineFound&&g.lineAt<0);
});

test('Am Steg ist es still. Wer den Brief verpasst, hört die Warnung kurz vor der Nacht.',()=>{
  const {g,h,heard}=setup();
  assert.ok(!heard.includes('warning'));
  g.advance(g.difficulty.prep-1);assert.equal(g.phase,'sunset');assert.ok(g.night>.8&&heard.includes('warning'));
  g.advance(1.1);assert.equal(g.phase,'night');assert.notEqual(h.mode,'away');
  g.begin('explore');g.advance(g.difficulty.prep+5);assert.equal(g.night,0);
  g.skipEvening();g.advance(9.1);assert.equal(g.phase,'night');
});

test('Die Schritte beginnen nur beim Hinsehen, nie hinter einer geschlossenen Tür. Sie folgen nicht dem Spieler.',()=>{
  const {g,space,heard}=setup(s=>{s.limits.x1=100;s.limits.z1=112;});
  const d=space.door({id:'screen',box:space.block(49,0,91.49,51,2,91.53),pose(){}});
  const watch=()=>{g.player.set(50.26,0,92.19);g.yaw=0;g.pitch=-.953;};
  const steps=()=>heard.filter(k=>k==='unseen').length;
  watch();g.advance(.64);assert.equal(steps(),0);
  d.open=true;space.poseDoor(d,d.amount=1);
  g.pitch=0;g.advance(.54);assert.equal(steps(),0);
  watch();g.advance(.43);assert.equal(steps(),1);
  g.pitch=0;g.advance(.72);assert.equal(steps(),2);
  g.advance(1.26);assert.equal(steps(),3);
  watch();g.advance(3);assert.equal(steps(),3);
  assert.equal(heard.filter(k=>k==='wader').length,1);
  g.begin('explore');d.open=true;space.poseDoor(d,d.amount=1);
  watch();g.advance(.52);assert.equal(steps(),1);
});

test('Ein bezeugter Einstieg ist auch bei angehaltenem Atem nicht sicher',()=>{
  const {g,h}=setup(s=>s.hides.push(closet));
  atNight(g,17,9);g.interact();assert.equal(g.hidden,closet);assert.equal(h.proof,closet);
  g.advance(6,{hold:true});assert.equal(g.phase,'lost');assert.equal(g.caughtIn,closet);
  g.begin('story');assert.equal(g.hunter.mode,'away');assert.equal(g.hidden,null);
});

test('Wenn er den Einstieg nicht sieht, kann er vorbeigehen oder den Jungen atmen hören',()=>{
  for(const hold of [true,false]){
    const {g,space}=setup(s=>s.hides.push({...closet,kind:'hay'}));
    g.interact();assert.equal(g.hidden,space.hides[0]);atNight(g,17,10);
    g.advance(8,{hold});assert.equal(g.phase,hold?'night':'lost');
  }
});

test('Licht durchs Versteck lockt, verrät aber weder die Tür noch ihre Belegung.',()=>{
  for(const closed of [true,false]){
    const {g,h}=setup(s=>{
      s.hides.push(closet);
      if(closed)s.block(15,0,16,19,1.6,16.12);
    });
    chargedLamp(g);g.interact();atNight(g,17,6);h.follow(pos(17,2),'roam');h.dwell=5;
    g.changeLamp();g.advance(.4,{hold:true});assert.ok(g.beam&&!h.proof&&!h.blind);
    assert.equal(h.mode,closed?'roam':'listen');
    g.advance(2.3,{hold:true});
    assert.equal(h.proof,null);assert.ok(h.lastSeen<0);
    if(!closed)assert.ok(h.feet.distanceTo(closet.entry)<4.5);
    g.changeLamp();g.emerge();assert.equal(g.beam,0);
  }
});

test('Dunkler Einstieg, echter Schalter und kein mitgenommener Fokus beim Ausstieg.',()=>{
  const {g,heard}=setup(s=>s.hides.push(closet));
  chargedLamp(g);g.advance(.2,{focus:true});assert.ok(g.beam&&g.focus);
  g.interact();g.advance(.6,{focus:true});
  assert.ok(!g.beam&&!g.lamp&&!g.focus&&batteryStatus(g));
  g.cell=6.42;g.changeLamp();g.advance(.8,{focus:true});
  assert.ok(g.beam>.5&&!g.focus&&!heard.includes('flicker'));
  assert.ok(Math.abs(g.cell-5.62)<1e-6);
  g.changeLamp();const charge=g.cell;g.advance(.42,{focus:true});assert.equal(g.cell,charge);
  g.interact();g.advance(.15,{focus:true});assert.ok(!g.hidden&&!g.beam&&!g.focus);
  g.advance(.08);g.advance(.7,{focus:true});assert.ok(g.focus&&g.beam);
  g.changeLamp();g.advance(.14,{focus:true});assert.ok(!g.focus&&!g.lamp);
  g.interact();g.changeLamp();g.interact();assert.ok(g.lamp&&g.beam);
});

test('Im Dunkeln wechselt B nur die Zelle, F schaltet nach dem Wechsel ein. Im Schilf taucht F.',()=>{
  const {g,heard}=setup(s=>s.hides.push(closet));
  g.hasLamp=true;g.cells=2;g.interact();g.changeCell();g.advance(4.8);
  assert.ok(!g.beam&&!g.lamp&&g.cell&&g.cells===1);
  g.cell=.1;g.changeLamp();g.advance(.2);assert.ok(!g.lamp&&!g.cell);
  for(const [vr,sticks,key] of [[false,false,'F'],[true,false,'B'],[true,true,'Right stick click']])
    assert.equal(guide(g,vr,sticks),`${key}   Change battery`);
  g.changeLamp();g.advance(1);g.changeLamp();g.advance(3.8);
  assert.ok(g.beam&&g.lamp&&!g.cells);
  g.emerge();g.hide({...closet,kind:'reed'});assert.equal(batteryStatus(g),'');
  g.changeLamp();g.advance(.7,{focus:true});
  assert.ok(g.under&&!g.beam&&!g.lamp&&heard.includes('dive'));
  for(const [vr,sticks,key] of [[false,false,'F'],[true,false,'B'],[true,true,'Right stick click']])
    assert.deepEqual(prompt(g,vr,sticks)[0],[key,'Surface']);
  g.changeLamp();g.advance(.8,{focus:true});assert.ok(!g.under&&!g.beam);
});

test('Ohne Rohr zwingt Luftnot zur Oberfläche. Mit Rohr kann man unter Wasser bleiben.',()=>{
  const hide={...closet,kind:'reed',eye:pos(17,21,-.545),exit:pos(20,24),reed:pos(17.55,20.96,-.535)};
  const {g,heard}=setup(s=>s.hides.push(hide));g.interact();
  g.advance(.6,{hold:true});assert.equal(g.dip,0);
  g.changeLamp();g.advance(2);assert.ok(g.eye.y<-.8&&!g.reedReady());
  g.advance(10);assert.ok(g.gasp&&!g.under&&g.eye.y>-.62);
  g.advance(6);g.changeLamp();g.advance(1);
  g.yaw=-Math.PI/2;g.pitch=.32;g.pose(0,{});
  assert.equal(prompt(g,true,true)[0][0],'Right grip');
  g.interact();assert.ok(heard.includes('reed')&&g.hidden===hide);
  g.advance(18);assert.ok(g.under&&g.air>.9);
  g.changeLamp();g.advance(1);assert.ok(g.eye.y>-.62&&g.tube);
  g.interact(true);assert.equal(g.player.z,24);assert.ok(!g.hidden&&!g.tube&&!g.under);
});

test('Ein- und Ausstieg markieren nur den Ort. Material, Wände, Ducken und Schwierigkeit zählen.',()=>{
  const cases=[['closet',5.5,false,false,true],['closet',5.5,true,false,false],['closet',5.5,false,true,false],
    ['closet',4,false,true,true],['bed',5.5,false,false,false],['hay',5.5,false,false,true],
    ['crawl',7,false,false,false],['screen',7,false,false,true],['reed',11,false,false,true]];
  for(const level of difficulties)for(const enter of [true,false])for(const [kind,dist,crouch,wall,audible] of cases){
    const den={...closet,kind};
    const {g,h,heard,space}=setup(s=>s.hides.push(den));g.begin('story',level);
    if(!enter)g.hide(den);
    g.advance(.1,{crouch});
    const gap=dist*g.difficulty.hearing;
    if(wall)space.block(16,0,18-gap/2,18,2.1,18-gap/2+.08);
    atNight(g,17,18-gap);h.yaw=0;h.setMuzzle();h.follow(h.feet,'roam');
    g.interact();
    assert.equal(h.mode,audible?'listen':'roam',`${level} ${kind} ${enter?'in':'out'} ${gap}`);
    assert.equal(h.proof,null);assert.ok(!heard.includes('recognize'));
    if(audible)assert.equal(h.listenAt.distanceTo(den.entry),0);
  }
});

test('Ein zweiter Laut an derselben Öffnung ist kein fortlaufender Köder.',()=>{
  const {g,h,heard}=setup(s=>s.hides.push(closet));
  atNight(g,17,10);h.yaw=0;h.setMuzzle();g.interact();
  assert.equal(h.blind,closet);const entry=h.lastSound;
  g.advance(.25,{hold:true});g.interact();
  assert.ok(h.lastSound>entry&&h.mode==='listen'&&!h.proof&&!heard.includes('recognize'));
});

test('Nach einem beobachteten Einstieg gibt der Junge am zweiten Ausgang keine Entwarnung.',()=>{
  for(const witnessed of [false,true]){
    const den={...closet,kind:'crawl',exit:pos(17,21)};
    const {g,h}=setup(s=>{s.hides.push(den);s.block(12,0,19,22,3,20);});
    g.interact();atNight(g,17,11);h.yaw=0;h.follow(h.feet,'roam');h.dwell=12;
    g.advance(4,{hold:true});assert.ok(g.thoughts.said.has('still'));
    g.interact();h.yaw=witnessed?Math.PI:0;h.setMuzzle();g.interact();
    assert.equal(h.proof,witnessed?den:null);
    g.interact(true);g.advance(2,{crouch:true});
    assert.equal(g.thoughts.said.has('quiet'),!witnessed);
  }
});

test('Den zweiten Ausgang muss es hören oder sehen. Direkt vor der Nase folgt der Griff ohne Vorschrei.',()=>{
  const den={...closet,kind:'crawl',exit:pos(17,21)};
  for(const level of difficulties){
    const {g,h,heard}=setup(s=>{s.hides.push(den);s.block(12,0,19,22,3,20);});
    g.begin('story',level);atNight(g,17,6);g.interact();assert.equal(h.proof,den);
    g.advance(.22,{hold:true,crouch:true});g.interact(true);assert.equal(g.player.z,21);
    g.advance(3,{forward:-1,crouch:true});
    assert.ok(g.phase==='night'&&!h.proof&&!h.visible&&h.target.z<19&&g.player.z>24);
    g.begin('story',level);g.interact();atNight(g,17,16.7);g.interact();
    g.advance(.08);assert.ok(g.phase==='caught'&&!g.caughtIn&&!heard.includes('recognize'));
    assert.match(lastMistake(g),/came out/);
  }
});

test('Patrouille und blinde Prüfung sind auch ohne Jungen gleich. Atemanhalten schützt vor der Nase.',()=>{
  const den={...closet,kind:'hay'};
  for(const level of difficulties)for(const empty of [false,true]){
    const {g,h,heard}=setup(s=>s.hides.push(den));g.begin('story',level);
    if(empty){g.player.set(39,0,39);g.yaw=Math.PI;}else g.interact();
    g.pose(0,{});atNight(g,17,10);h.chooseTrail();
    assert.equal(h.mode,'roam');assert.equal(h.blind,den);
    g.advance(10,{hold:true});
    assert.ok(!h.proof&&g.phase==='night'&&!heard.includes('recognize'));
    assert.equal(heard.filter(k=>k==='sniff').length,2);
    if(!empty){
      g.begin('story',level);g.interact();atNight(g,17,10);h.chooseTrail();g.advance(10);
      assert.ok(g.caughtIn===den&&!heard.includes('recognize'));
      assert.match(lastMistake(g),/breathe/);
    }
  }
});

test('Warten und leise Runden lösen auch nach langer Zeit keine unfreiwillige Stimme aus.',()=>{
  for(const level of difficulties){
    const {g,h,heard}=setup(s=>s.block(27,0,0,28,6,40));
    g.begin('story',level);atNight(g,38,2);h.follow(h.feet,'roam');h.dwell=265;
    g.advance(110);
    for(let i=0;i<10;i++){g.yaw=i%2?Math.PI:0;g.advance(11,{forward:1,crouch:true});}
    assert.ok(g.survived>=219&&!h.visible&&h.lastSound<0);
    assert.ok(!heard.some(cue=>['answer','call','shadow'].includes(cue)));
  }
});

test('Im Dunkeln um die Ecke schleichen: keine laufende Ortung, ein Schrei je neuer Sicht.',()=>{
  for(const level of difficulties){
    const {g,h,space,heard}=setup();g.begin('story',level);atNight(g,17,1);h.slowUntil=10;
    const cries=()=>heard.filter(k=>k==='recognize').length;
    g.advance(1.2);assert.ok(h.visible&&!g.beam);assert.equal(cries(),1);
    const old=h.lastPlace.clone(),wall=space.block(12,0,14,22,3,14.2);
    g.advance(1.25,{crouch:true,side:1});
    assert.ok(!h.visible&&h.lastPlace.equals(old)&&g.player.x>old.x+1.4);assert.equal(cries(),1);
    wall.enabled=false;g.advance(.85);
    assert.ok(h.visible&&h.lastPlace.equals(g.player));assert.equal(cries(),2);
  }
});

test('Ein Fenster erlaubt Sicht, aber keinen Fang durch Glas',()=>{
  const {g,h}=setup(s=>s.block(0,0,17,39,2.7,17.18,{opaque:false}));
  atNight(g,17,16.25);assert.ok(h.sees());g.advance(.5);assert.equal(g.phase,'night');
});

test('Beim Passieren des Torpfostens darf die Wegabkürzung nicht zurück in die Ecke schneiden',()=>{
  const {space}=setup(s=>s.block(12.926,0,16.8,13.074,1.51,21.2));
  const from=pos(13.2881,16.6655);
  assert.equal(straight(space,from,pos(11.88,14.95)),false);
  assert.equal(straight(space,from,pos(13.2,16.1)),true);
});

test('Der Jäger umgeht eine zu tiefe Stelle zwischen zwei begehbaren Uferpunkten',()=>{
  const {g,h,space}=setup(s=>{
    s.ground=(x,z)=>Math.hypot(x-17.296,z-8.065)<.3?-Infinity:0;
  });
  atNight(g,17,8);
  for(let i=0;i<100&&h.feet.z<15;i++){
    const before=h.feet.clone();h.approach(.025);
    assert.equal(space.ground(h.feet.x,h.feet.z),0);
    assert.ok(before.distanceTo(h.feet)<.25);
  }
  assert.ok(h.feet.z>=15);
});

test('Ein zu langer Umweg scheidet fürs Versteckspiel aus, bleibt aber für die Jagd offen',()=>{
  const {g}=setup(s=>s.block(18,0,0,18.2,3,30));
  const to=pos(20,18);
  assert.deepEqual(g.nav.path(g.player,to,14),[]);
  assert.equal(g.nav.path(g.player,to).at(-1),to);
});

test('Der Jäger öffnet die Tür, nimmt die Treppe und erreicht das Obergeschoss',()=>{
  const {g,space,h}=setup(s=>{
    s.block(0,-.1,15,16.35,3,15.14);s.block(17.65,-.1,15,40,3,15.14);
    s.door({id:'door',box:s.block(16.35,0,15,17.65,2.45,15.14),pose(){}});
    s.ramp(17,20,18.1,24,0,3.1);s.floor(14,24,23,30,3.1);
  });
  g.player.set(22,3.1,28);g.pose(0,{});atNight(g,13,10);
  g.advance(16);assert.ok(space.doors[0].open);assert.ok(h.feet.y>3);assert.equal(g.phase,'lost');
});

for(const kind of ['can','flash'])test(`Material sammeln, ${kind} zurücknehmen und beim Kreuzen auslösen`,()=>{
  const {g,h,heard}=setup(s=>{
    s.loot.push({kind:'cord',...pos(17,17,.85)},{kind,...pos(16.8,17,.8)});
  });
  g.build(kind);assert.equal(g.building,null);
  g.interact();g.interact();assert.ok(g.available(kind));
  g.build(kind);assert.equal(g.building,null);
  g.bench.pattern(kind);assert.equal(g.bench.craft(),false);
  g.space.bench=pos(18,18,1);look(g,g.space.bench);
  assert.equal(g.interact(),'bench');assert.ok(g.bench.craft());assert.equal(g.available(kind),false);
  g.yaw=0;g.pitch=-1;g.pose(0,{});g.build(kind);g.interact();assert.equal(g.kits[kind],0);
  g.interact();assert.equal(g.traps.length,0);assert.equal(g.kits[kind],1);
  g.build(kind);g.interact();g.advance(1,{forward:-1});
  atNight(g,17,9);g.advance(1.9);
  assert.equal(g.traps.length,0);assert.ok(h.stun>1);assert.equal(heard.filter(t=>t===kind).length,1);
  assert.equal(h.lastSeen<0,kind==='flash');
});

test('An der eigenen Leine klimpert es einmal. Ducken ist leise. Nur die Kreatur reisst sie ab.',()=>{
  const {g,heard}=setup();g.kits.can=1;g.pitch=-1;g.pose(0,{});
  g.build('can');g.interact();const [t]=g.traps;g.advance(.78);
  g.advance(.58,{forward:1});assert.equal(heard.filter(x=>x==='brush').length,1);
  g.advance(1.42,{forward:-1,crouch:true});assert.equal(heard.filter(x=>x==='brush').length,1);
  assert.equal(g.traps[0],t);assert.equal(g.stats.sprung,0);
  g.advance(1.6,{forward:-1});atNight(g,17,12);g.advance(2);
  assert.equal(g.traps.length,0);assert.ok(t.fallen>t.rang);assert.equal(heard.filter(x=>x==='can').length,1);
});

test('Ohne Messer braucht die Schlinge zwei Schnüre und verlangsamt, löscht aber nicht die Spur',()=>{
  const {g,h}=setup(s=>{s.bench=pos(18,18,1);});look(g,g.space.bench);
  g.bag.cord=1;g.bench.pattern('snare');assert.ok(!g.bench.craft());assert.equal(g.bag.cord,1);
  g.bag.cord=2;assert.ok(g.bench.craft());g.yaw=0;g.pitch=-1;g.pose(0,{});g.build('snare');g.interact();
  g.interact();assert.equal(g.bag.cord,0);assert.equal(g.kits.snare,1);
  g.build('snare');g.interact();g.advance(2,{forward:-1});
  atNight(g,17,10);
  for(let t=0;t<150&&!g.stats.sprung;t++)g.advance(1/30);
  assert.equal(g.stats.sprung,1);
  const caught=h.feet.clone();g.advance(1.3,{forward:-1});
  assert.ok(h.stun>0&&h.feet.equals(caught));
  g.advance(.9,{forward:-1});assert.equal(g.phase,'night');assert.equal(h.mode,'hunt');
  assert.ok(h.speed>1 && h.speed<2.3);assert.equal(h.stun,0);
});

test('Messer und Schnur müssen nebeneinander liegen. Nur die gewählte Anordnung zählt.',()=>{
  const {g,space}=setup(s=>{s.bench=pos(18,18,1);});
  look(g,space.bench);
  const b=g.bench,blocked=()=>menuOptions({game:g,page:'bench'}).find(([cmd])=>cmd==='work:pack')[2];
  g.bag.cord=2;
  b.command('work:cell:0:knife');b.command('work:cell:1:cord');
  assert.ok(blocked()&&!b.craft());assert.equal(g.bag.cord,2);
  g.bag.knife=1;
  b.command('work:move:1:2');assert.ok(!b.craft());
  b.command('work:move:2:3');assert.ok(!b.craft());
  b.command('work:move:0:2');assert.ok(!blocked()&&b.craft());
  assert.equal(g.bag.cord,1);assert.equal(g.bag.knife,1);assert.equal(g.kits.snare,1);
  b.command('work:cell:2:cord');
  assert.ok(g.available('snare')&&blocked()&&!b.craft());
  b.command('work:cell:3:knife');
  assert.ok(!blocked()&&b.craft());assert.ok(!b.craft());
  assert.equal(g.bag.cord,0);assert.equal(g.bag.knife,1);assert.equal(g.kits.snare,2);
  g.bag.cord=3;b.command('work:pattern:snare');assert.ok(b.craft());
  assert.equal(g.bag.cord,2);
  b.command('work:cell:0:cord');b.command('work:cell:1:cord');assert.ok(b.craft());
  assert.equal(g.bag.cord,0);assert.equal(g.bag.knife,1);assert.equal(g.kits.snare,4);
});

test('Mehl verdeckt auch den Lichtkegel. Geräusche bleiben ortbar und der Staub legt sich.',()=>{
  const {g,h}=setup();
  g.kits.flour=1;g.build('flour');g.interact();g.advance(1,{forward:-1});
  atNight(g,17,14.48);g.advance(.94);
  assert.equal(g.stats.sprung,1);assert.ok(h.whiteUntil>g.time);assert.equal(h.sees(),false);
  chargedLamp(g);g.changeLamp();g.pitch=0;g.pose(0,{});assert.equal(g.hitsWithLight(h.muzzle,30,.8),false);
  g.call();assert.ok(h.target.distanceTo(g.player)<.1);
  h.disable(8,false);g.advance(8.2);
  assert.ok(h.sees());assert.ok(g.hitsWithLight(h.muzzle,30,.8));
});

test('Keile brauchen eine geschlossene Tür. Beim Rammen lassen sie sich nicht duplizieren.',()=>{
  const {g,h,space,heard}=setup(s=>{
    s.block(0,0,16.93,16.4,3,17.07);s.block(17.6,0,16.93,40,3,17.07);
    s.door({id:'door',box:s.block(16.4,0,16.93,17.6,2,17.07),pose(){}});
  });
  const [d]=space.doors;g.kits.brace=1;
  g.build('brace');g.interact();assert.equal(g.kits.brace,0);
  g.interact();g.advance(.5);assert.ok(d.open);assert.ok(g.kits.brace===1);
  g.build('brace');g.interact();assert.equal(g.traps.length,0);
  g.build(null);g.interact();g.advance(.6);g.build('brace');g.interact();
  g.advance(.32,{forward:1,run:true});assert.ok(d.brace&&!d.open);
  atNight(g,17,10);g.thoughts.said.add('asked');g.advance(3.5);
  assert.ok(heard.includes('pound'));assert.ok(!d.open&&h.feet.z+1.43<d.box.z0);
  g.interact();assert.equal(g.kits.brace,0);g.advance(6.7);
  assert.ok(d.open&&d.broken&&!d.box.enabled);assert.equal(g.stats.sprung,1);assert.equal(heard.filter(x=>x==='splinter').length,1);
  g.setDoor(d,false);assert.ok(d.open);assert.equal(g.kits.brace,0);
  g.begin('story');assert.ok(!d.open&&!d.broken&&d.box.enabled);
});

test('Bei Sonnenaufgang lässt sich auch eine gerade gerammte Tür wieder öffnen',()=>{
  const {g,space}=setup(s=>s.door({id:'d',box:s.block(16,0,16.95,18,2.1,17.05),pose(){}}));
  const [d]=space.doors;
  g.kits.brace=1;g.build('brace');g.interact();
  atNight(g,17,11);g.thoughts.said.add('asked');g.advance(2.4);
  assert.ok(d.brace.wear>0);
  g.survived=g.difficulty.night-.01;g.advance(7.12);assert.equal(g.phase,'won');
  g.exploreDawn();g.interact();assert.ok(d.open);
});

test('Der Junge liest sofort. Weglaufen verdeckt nicht den Blick; Handschrift erst am Ende, kein Echo beim Wiederaufnehmen.',()=>{
  const {g,heard}=setup(s=>{s.letter=pos(17,17,.8);});
  g.interact();assert.equal(g.thoughts.caption,'Oh shit.');
  g.advance(.12,{physicalX:.3,headY:1.48});assert.ok(g.reading);
  g.advance(4);assert.match(g.thoughts.caption,/shadow/);g.advance(12);assert.match(g.thoughts.caption,/at the door/);assert.ok(!g.recognized);
  g.interact();g.interact();g.advance(.4,{forward:-1,run:true});
  assert.ok(!g.reading);g.advance(6);assert.ok(g.recognized);assert.match(g.thoughts.caption,/handwriting/);
  assert.equal(heard.filter(kind=>kind==='thought').length,1);
  g.begin('story');g.interact();g.advance(2);g.call();g.advance(19);
  assert.ok(!g.recognized);g.interact();g.interact();g.advance(22);assert.ok(g.recognized);
});

test('Nach dem Brief antwortet es nur hinter der geschlossenen Tür. Kein Gegner und keine erzwungene Drehung.',()=>{
  const {g,h,space,heard}=setup(s=>{
    s.letter=pos(17,17,.8);
    s.door({id:'farm.kitchen.@Veranda',box:s.block(14,0,17,14.16,2.2,19),open:true,pose(){}});
  });
  const d=space.doors[0];
  g.interact();g.advance(21.5);
  assert.ok(g.recognized&&!d.open&&!heard.includes('knuckle'));
  g.advance(2.2);assert.ok(heard.includes('knuckle')&&!heard.includes('mimic'));
  g.advance(1.1);assert.equal(heard.filter(k=>k==='mimic').length,1);
  assert.equal(h.mode,'away');assert.equal(g.yaw,0);
  assert.match(g.thoughts.caption,/only me/);
  g.advance(3.4);assert.match(g.thoughts.caption,/I need to get out/);
  g.begin('story');g.interact();g.advance(23.7);g.setDoor(d,true);g.advance(5);
  assert.ok(heard.includes('knuckle')&&!heard.includes('mimic')&&!g.thoughts.said.has('flee'));
});

test('Garn nach der Lesung und ein Blick auf den Schrank. Die Gedanken locken es nicht an.',()=>{
  const {g,h,space}=setup(s=>{s.letter=pos(17,17,.8);});
  g.interact();g.advance(24);g.interact();
  space.loot.push({...pos(18,18,1.1),kind:'cord'});g.yaw=-Math.PI/2;g.pose(0,{});g.interact();
  assert.match(g.thoughts.caption,/clothesline/);
  g.note('Shine the light on its shadow!',1.6);assert.match(guide(g,true),/Shine/);
  g.advance(5.2);space.hides.push(closet);g.yaw=Math.PI;g.pose(0,{});g.advance(.6);
  assert.ok(!g.hidden&&g.shelters.has(closet));assert.match(g.thoughts.caption,/hide in there/);
  assert.ok(h.lastSound<0);g.advance(3);g.interact();assert.ok(g.hidden&&!g.thoughts.line);
});
test('Die Antwort der Schatten bleibt hörbar, selbst wenn gleich danach neues Material auftaucht.',()=>{
  const {g,h,space}=setup();atNight(g,17,7);h.disable(20,true);
  g.call();g.advance(g.replyAt-g.time-.2);
  space.loot.push({...pos(17,17,1.1),kind:'cord'});g.interact();g.advance(1.5);
  assert.match(g.thoughts.caption,/Who… are… you/);g.advance(1.4);assert.match(g.thoughts.caption,/clothesline/);
  g.advance(6);g.call();assert.match(g.message,/want from me/);g.advance(g.replyAt-g.time+.1);assert.match(g.thoughts.caption,/My voice/);
});

const look=(g,p)=>{
  const d=Math.hypot(p.x-g.eye.x,p.z-g.eye.z);
  g.yaw=facing(g.eye,p);g.pitch=Math.atan2(p.y-g.eye.y,d);g.pose(0,{});
};
test('Ohne Taschenlampe helfen weder Ersatzbatterie noch Fokus noch ein Blick aus dem Schrank.',()=>{
  const {g}=setup(s=>s.hides.push(closet));
  for(const mode of ['story','explore']){
    g.begin(mode,'easy');g.changeLamp();
    assert.match(g.message,/farmhouse kitchen table/);
    g.changeCell();g.advance(.6,{focus:true});
    assert.ok(!g.hasLamp&&!g.lamp&&!g.beam&&!g.focus&&g.cellTime<0);
    assert.equal(g.cells,1);assert.equal(batteryStatus(g),'');
    assert.ok(!menuOptions({game:g,page:'map'}).some(([cmd])=>cmd==='cell'));
    g.interact();g.changeLamp();g.advance(.1,{focus:true});
    assert.ok(g.hidden&&!g.lamp&&!g.beam);
    assert.equal(batteryStatus(g),'');
  }
});

test('Küchentisch: Notiz, Batterie und Lampe sind einzeln erreichbar, auch hinter dem näheren Fund.',()=>{
  const {g,space}=setup(s=>{
    // Open end of the kitchen table, with the lamp closer than the page.
    s.letter=pos(17.941,18.401,.797);
    s.flashlight=pos(17.93,18.10,.826);
    s.cells.push({...pos(17.781,18.636,.787),kind:'cell'});
    s.loot.push({...pos(18.73,17.952,.787),kind:'cord'});
  });
  const cell=space.cells[0];
  for(const first of [true,false]){
    g.begin(first?'story':'explore');
    look(g,space.letter);g.interact();assert.ok(g.reading&&!g.hasLamp&&!g.cells);
    g.interact();
    if(first){
      look(g,cell);g.interact();g.changeCell();
      assert.ok(!g.hasLamp&&g.cells===1&&g.cellTime<0);
    }
    look(g,space.flashlight);
    assert.deepEqual(prompt(g,false),[['E','Take old flashlight']]);
    assert.equal(prompt(g,true,true)[0][0],'Right grip');
    g.interact();assert.ok(g.hasLamp&&g.beam&&g.lamp);
    assert.notEqual(g.interaction()?.type,'flashlight');
    assert.match(batteryStatus(g),/Low .*%/);
    if(!first){look(g,cell);g.interact();}
    assert.equal(g.cells,1);
    look(g,space.loot[0]);g.interact();assert.equal(g.bag.cord,1);
    g.advance(2.2);assert.ok(!g.beam&&g.lamp);
    g.advance(.6);assert.ok(g.beam);
    g.advance(8);assert.match(guide(g),/B .*Change battery/);
    assert.match(guide(g,true),/Map & inventory .*Change battery/);
    g.advance(3.2);assert.ok(!g.beam&&!g.lamp);
    assert.match(batteryStatus(g),/Empty · 1 spare/);
    g.advance(2.8); // Let the dead-light notice clear while the poem plays.
    assert.match(guide(g),/B .*Change battery/);
    assert.match(guide(g,true,true),/Right stick click .*Change battery/);
    assert.ok(menuOptions({game:g,page:'map'}).some(([cmd])=>cmd==='cell'));
    g.changeCell();g.advance(4.8);
    assert.ok(g.beam&&!g.cells);assert.equal(g.cell,g.difficulty.cell);
    look(g,space.letter);g.interact();assert.ok(g.reading);
  }
});

test('Der Blick am Küchentisch trennt Messer, Schnur, Lampe, Brief und Zelle. Neustart legt das Messer zurück.',()=>{
  // Relative to the standing player at (81.02, 78.66) on the kitchen floor.
  const knife={kind:'knife',...pos(18.62,17.85,.787)},cord={kind:'cord',...pos(18.73,17.952,.787)};
  const {g,space}=setup(s=>{
    s.loot.push(cord,knife);
    s.letter=pos(17.941,18.401,.797);s.flashlight=pos(17.93,18.10,.826);
    s.cells.push({...pos(17.781,18.636,.787),kind:'cell'});
  });
  for(const item of [space.flashlight,space.letter,space.cells[0],cord,knife]){
    look(g,item);assert.equal(g.interaction()?.v,item);
  }
  assert.deepEqual(prompt(g,false),[['E','Take kitchen knife']]);
  assert.equal(prompt(g,true)[0][0],'A');
  g.interact();assert.ok(g.taken.has(knife));assert.equal(g.bag.knife,1);
  assert.match(collected(g),/Kitchen knife/);assert.match(g.message,/snare/);
  assert.ok(!g.thoughts.next);assert.notEqual(g.interaction()?.v,knife);
  look(g,cord);g.interact();assert.ok(g.available('snare'));
  g.begin('explore');look(g,knife);
  assert.equal(g.bag.knife,0);assert.equal(g.interaction()?.v,knife);
  g.player.x-=.4;look(g,knife);assert.notEqual(g.interaction()?.v,knife);
  g.player.x+=.4;g.pitch=0;g.pose(0,{});assert.notEqual(g.interaction()?.v,knife);
  space.block(17.5,0,17,17.6,2,19);look(g,knife);assert.notEqual(g.interaction()?.v,knife);
});

test('Endlose Nacht: Das schwache Licht hält bis zum Einschalten. Neustart legt es zurück.',()=>{
  const {g}=setup(s=>{s.flashlight=pos(17,17,1.3);});
  g.begin('endless');assert.ok(g.hasLamp&&!g.interaction());
  assert.match(guide(g),/farmhouse kitchen table/);
  g.advance(8);g.changeLamp();assert.ok(g.beam&&g.cell>=12&&g.cell<=16);
  g.begin('story');assert.ok(!g.hasLamp&&!g.beam);
  assert.equal(g.interaction().type,'flashlight');
});

test('Nebeneinander, darunter, vertauscht, diagonal. Nur an der Werkbank wird etwas verbraucht.',()=>{
  const {g,space}=setup(s=>{s.bench=pos(18,18,1);});
  g.bag.cord=g.bag.can=2;
  const b=g.bench;look(g,space.bench);
  b.command('work:cell:0:cord');b.command('work:cell:3:can');
  assert.ok(!b.craft());b.command('work:move:3:1');assert.equal(b.recipe,'can');
  b.command('work:move:0:1');assert.equal(b.recipe,'can');
  b.command('work:move:0:3');assert.equal(b.recipe,'bell');
  b.command('work:cell:1:cord');assert.equal(b.recipe,'bell');
  g.player.x-=3;g.pose(0,{});assert.ok(!b.craft());
  g.player.x+=3;look(g,space.bench);
  const wall=space.block(17.55,0,17.6,17.62,2.2,18.6);
  assert.ok(!b.craft());wall.enabled=false;
  assert.ok(b.craft());assert.equal(g.kits.bell,1);
  b.command('work:move:3:1');assert.ok(!b.craft());
  b.command('work:cell:0:cord');assert.ok(!b.craft());
  assert.equal(g.bag.can,1);assert.equal(g.bag.cord,1);
  b.pattern('drop');assert.equal(b.recipe,'drop');b.command('work:move:2:1');assert.equal(b.recipe,'brace');
});

test('Die Schelle markiert den Hinterlauf und betäubt den Jäger nicht',()=>{
  const {g,h,heard}=setup();g.kits.bell=1;g.build('bell');g.interact();g.advance(.83);
  atNight(g,17,9);g.advance(1.08,{forward:-1});
  assert.equal(g.kits.bell,0);assert.equal(g.traps.length,0);assert.ok(heard.includes('bell'));
  assert.ok(h.bellUntil>g.time+22&&h.stun===0&&h.speed>0);
});

test('Die Blechmaus wartet im Licht, rollt von mir fort und lockt von der Wand aus weiter',()=>{
  const {g,h,heard}=setup(s=>s.block(3,0,10,31,2,10.2));
  g.kits.mouse=1;g.pitch=-1;g.pose(0,{});g.build('mouse');g.interact();g.advance(.83);
  const [t]=g.traps;g.advance(.55,{forward:1});assert.ok(!heard.includes('mouse'));
  atNight(g,17,3);h.yaw=0;h.setMuzzle();h.follow(h.feet,'roam');h.dwell=15;
  g.advance(1.3,{forward:-1,crouch:true});assert.ok(!heard.includes('mouse'));
  g.advance(.62,{forward:1});assert.ok(heard.includes('mouse'));
  g.advance(2.6,{forward:-1,crouch:true});
  assert.ok(t.stopped&&t.z>10.2&&t.z<10.52);assert.ok(h.target.distanceTo(t)<.1);
  assert.ok(h.target.distanceTo(g.player)>7);g.advance(3);assert.equal(g.mice.length,0);
});

test('Waldboden: Antritt, Tempo und Stop steuern dieselben Kontakte und Hörweiten.',()=>{
  const steps=[];
  const {g,h}=setup(s=>{s.material=()=>'forest';},(cue,point,info)=>{if(cue==='step')steps.push(info);});
  const move=(forward,run,crouch)=>{
    steps.length=0;g.begin('explore');h.feet.set(29,0,18);h.follow(h.feet,'roam');h.setMuzzle();
    g.advance(.18,{forward,run,crouch});if(forward===1&&run)assert.equal(steps.length,1);
    g.advance(1.1,{forward,run,crouch});const count=steps.length;
    assert.ok(count&&steps.every(s=>s.surface==='forest'&&s.crouch===crouch));
    g.advance(.65);assert.equal(steps.length,count);
    return {count,heard:h.mode==='listen',speed:steps[0].speed};
  };
  const creep=move(1,false,true),walk=move(1,false,false),run=move(1,true,false),stick=move(.2,true,false);
  assert.ok(creep.count<walk.count&&walk.count<run.count);
  assert.ok(creep.speed<walk.speed&&walk.speed<run.speed);
  assert.ok(!creep.heard&&!walk.heard&&run.heard&&!stick.heard);
});

test('Ein astfreier Schritt bleibt selbst auf Hard ungehört. Treten und stehen löst nur einen Knacks aus.',()=>{
  for(const level of ['easy','normal','hard']){
    const {g,h,heard}=setup(s=>s.rattles.push({...pos(17,16.8),kind:'twig',radius:.32,underfoot:true}));
    g.begin('story',level);atNight(g,10,16.8);h.follow(h.feet,'roam');h.yaw=Math.PI/2;h.setMuzzle();h.dwell=15;
    g.advance(.52,{crouch:true,forward:1});assert.equal(senses(g)&3,1);assert.ok(h.lastSound<0);
    g.advance(.34,{crouch:true,forward:1});assert.ok(h.lastSound>0);assert.equal(senses(g)&3,2);
    g.advance(.1);assert.equal(heard.filter(c=>c==='twig').length,1);
    g.advance(.4,{forward:1});g.advance(.5,{forward:-1});assert.equal(heard.filter(c=>c==='twig').length,1);
  }
});

test('Blickrand warnt ohne Ortung, Hard erst bei Sichtkontakt. Ducken und Deckung verhindern die Jagd.',()=>{
  for(const level of ['easy','normal','hard']){
    const {g,h,space}=setup();g.begin('story',level);g.player.z=35;g.yaw=Math.PI;g.pose(0,{});
    atNight(g,17,35-24*g.difficulty.sight);h.follow(h.feet,'roam');h.sense(.1);
    assert.equal(senses(g)>>2,level==='hard'?0:1);
    h.feet.z=35-14;h.setMuzzle();h.sense(.08);assert.equal(senses(g)>>2,2);
    g.crouching=true;h.sense(.08);assert.equal(senses(g)>>2,0);
    g.crouching=false;g.yaw=0;g.pose(0,{});h.sense(.8);assert.equal(senses(g)>>2,3);
    space.block(16,0,30,19,3,30.15);h.sense(.08);assert.equal(senses(g)>>2,0);
    const seen=h.lastPlace.clone();g.advance(1,{side:1,crouch:true});assert.ok(h.lastPlace.equals(seen));
  }
});

test('Schnellster Abschuss und längste Nacht sind unabhängig. Andere Modi und Stufen zählen separat.',()=>{
  const save={records:{}},{g}=setup();g.survived=129;g.gun.hits=2;recordRun(save,g);
  g.survived=300;g.gun.hits=0;recordRun(save,g);
  g.survived=35.07;g.gun.hits=2;recordRun(save,g);
  g.begin('endless','normal');g.survived=414;recordRun(save,g);
  g.begin('story','hard');g.survived=90;recordRun(save,g);
  assert.deepEqual(times(save,'story','normal'),['Normal','5:00.0','0:35.1']);
  assert.deepEqual(times(save,'story','hard'),['Hard','1:30.0','—']);
  assert.deepEqual(times(save,'endless','normal'),['Normal','6:54.0','—']);
});
function trees(s){
  s.limits.z1=190;
  for(let z=22;z<180;z+=6)for(const x of [13,21])s.block(x-.4,0,z-.4,x+.4,8,z+.4).round=.42;
}
function chased(){
  const o=setup(trees),{g,h}=o;atNight(g,17,8);g.yaw=Math.PI;h.nextAmbush=5.2;h.vanishedAt=0;
  for(let i=0;i<300&&!h.ambush;i++)g.advance(.05,{run:true,forward:1});
  for(let i=0;i<120&&h.mode==='slip';i++)g.advance(.05,{forward:.2});
  return o;
}
test('Wer nicht zurückschaut, verliert es. Erst beim Hinsehen kommt ein Gesicht um den Stamm und zieht sich wieder zurück.',()=>{
  const {g,h,space,heard}=chased();
  assert.equal(g.phase,'night');assert.equal(h.mode,'lurk');assert.ok(!h.visible&&!h.ambush.amount);
  assert.ok(space.ray(g.eye,{x:h.feet.x,y:h.feet.y+1.1,z:h.feet.z})<1);
  const {face,edge,radius}=h.ambush;
  assert.ok(space.ray(g.eye,face)===1&&radius===.42&&Math.abs(Math.hypot(face.x-edge.x,face.z-edge.z)-.36)<.001);
  g.advance(1.2);assert.ok(!h.ambush.amount&&!heard.includes('nails'));
  look(g,face);g.advance(1.6);assert.ok(heard.includes('nails')&&h.ambush.amount>.4);
  const first=h.ambush;g.advance(1.1);assert.ok(first.seen>.4);g.advance(2);assert.ok(first.amount<.1);
});
test('Beim Verschwinden zählt nur die letzte tatsächlich gesehene Position',()=>{
  for(const seen of [false,true]){
    const {g,h}=setup(trees);g.player.set(17,0,36);g.yaw=Math.PI;g.pose(0,{});
    atNight(g,17,25);if(!seen)h.yaw=0;h.setMuzzle();
    g.time=8;h.lastSeen=1;h.lastPlace.set(17,0,29);h.unwatched=1.3;
    h.sense(.44);
    assert.equal(h.mode,'slip');assert.equal(h.lastSeen,seen?8:1);
    assert.equal(h.lastPlace.z,seen?36:29);
  }
});

test('Zu nahe an der Ecke springt es heraus. Schritte allein holen es dort nicht weg, ein Rekorder schon.',()=>{
  for(const lured of [false,true]){
    const {g,h}=chased(),at=pos(17,h.feet.z);
    h.hear(at,136,1,true);assert.equal(h.mode,'lurk');
    if(lured){h.hear(at,136,3);assert.ok(h.mode==='listen'&&!h.ambush);continue;}
    look(g,h.ambush.face);h.ambush.delay=0;g.advance(.9);
    g.player.set(h.ambush.face.x+(17-h.ambush.face.x)*.5,0,h.ambush.face.z+3.4);look(g,h.ambush.face);g.advance(.1);
    assert.ok(h.mode==='hunt'&&!h.ambush&&h.nextAmbush>g.time+20);
  }
});
test('Vor der ersten verkeilten Tür bittet es mit der Stimme des Jungen. Danach schlägt es nur noch.',()=>{
  const {g,h,space,heard}=setup(s=>{
    s.block(0,0,16.93,16.4,3,17.07);s.block(17.6,0,16.93,40,3,17.07);
    s.door({id:'door',box:s.block(16.4,0,16.93,17.6,2,17.07),pose(){}});
  });
  const [d]=space.doors;g.kits.brace=1;g.build('brace');g.interact();
  atNight(g,17,12);g.advance(2.4);
  assert.ok(heard.includes('mimic')&&!heard.includes('pound')&&d.brace.wear<0);assert.match(g.message,/only me/);
  g.advance(3.2);assert.ok(heard.includes('pound')&&d.brace);
  assert.equal(heard.filter(k=>k==='mimic').length,1);
});

test('Ein blockierter Bauplatz verbraucht kein Material',()=>{
  const {g}=setup(s=>s.block(12,0,17.35,20,3,17.48));
  g.kits.can=1;g.build('can');g.interact();
  assert.ok(g.kits.can===1);assert.equal(g.preview.valid,false);
});

test('Ein niedriges Stallgatter lässt sich auch im Stehen von beiden Seiten bedienen',()=>{
  const {g,space}=setup(s=>s.door({id:'stall',box:s.block(16.2,0,16.91,17.8,1.28,17.09),pose(){}}));
  g.interact();g.advance(.4);g.advance(.62,{forward:1});
  assert.ok(g.player.z<16.4);
  g.yaw=Math.PI;g.pose(0,{});g.interact();
  assert.equal(space.doors[0].open,false);
});
test('Der Türflügel klemmt niemanden ein, auch beim Hineinlaufen oder wenn der Jäger aufstösst',()=>{
  const {g,h,space,heard}=setup(s=>{
    const moving={position:{x:17,z:17},rotation:{y:0}};
    s.door({id:'hinge',box:s.block(17,0,16.95,18.4,2.4,17.05),parts:[{moving,side:1}],
      pose(t){moving.rotation.y=-t*Math.PI/2;}});
  });
  const [d]=space.doors;
  g.setDoor(d,true);assert.ok(!d.open&&!heard.includes('door'));
  g.move(.5,0);g.setDoor(d,true);g.move(-.25,0);g.advance(.4);
  assert.ok(d.open&&g.player.x>17.31);
  g.setDoor(d,false);g.advance(.5);g.move(-.5,0);
  assert.equal(g.player.x,17);
  atNight(g,17.7,15);h.pushDoor(d);g.advance(5);
  assert.ok(d.broken&&heard.includes('splinter'));assert.equal(g.phase,'lost');
});

test('Sprint öffnet Türen und kostet Ausdauer; Schleichen vermeidet den Eimer',()=>{
  const {g,space,heard}=setup(s=>{
    s.door({id:'one',box:s.block(16.3,0,16,17.7,2,16.12),pose(){}});
    s.rattles.push({...pos(17,17),kind:'pail',radius:.25});
  });
  g.advance(.85,{forward:1,crouch:true});assert.ok(!heard.includes('pail'));
  g.begin('story');g.advance(.95,{forward:1,run:true});assert.ok(heard.includes('pail'));
  assert.ok(space.doors[0].open&&g.player.z<15&&g.stamina<1);
});

// The crouched player is well outside the hunter's sight range. Unless a
// physical hit or noise reaches it, this animal keeps walking north.
function lampTrail(level='normal',z=33){
  const farm=setup(),{g,h}=farm;
  g.begin('story',level);chargedLamp(g);g.changeLamp();
  g.player.set(17,0,z);g.pose(0,{});atNight(g,17,6);h.yaw=0;h.setMuzzle();
  h.follow(pos(17,2),'roam');return farm;
}

test('Ein Treffer von hinten lockt in eine Richtung, auch mit unabhängig geführter VR-Lampe.',()=>{
  for(const level of difficulties)for(const cut of ['off','turn']){
    const {g,h}=lampTrail(level),beam=h.feet.clone().set(0,0,-1);
    g.yaw=Math.PI/2;g.advance(.12,{crouch:true,lightDir:beam});
    const mark=h.target.clone();
    assert.ok(h.mode==='listen'&&!h.visible&&!h.proof&&h.lastSeen<0&&h.lastSound<0);
    assert.ok(mark.z>h.feet.z+5&&mark.z<g.player.z-5);
    if(cut==='off')g.changeLamp();
    g.advance(1.2,{crouch:true,forward:1,lightDir:cut==='off'?beam:undefined});
    assert.ok(g.player.x<16&&h.feet.z>6&&h.target.equals(mark)&&!h.visible);
  }
});

test('Wand, Böschung, gesenkte Lampe und der dunkle Rand des Fokus werfen keine Spur.',()=>{
  for(const mode of ['wall','bank','corn','away','out','wide','focused','arm']){
    const {g,h,space}=lampTrail();
    if(mode==='wall')space.block(13,0,16,21,5,16.2);
    if(mode==='bank')space.ground=(x,z)=>z>12&&z<14?2:0;
    if(mode==='corn')space.material=(x,z)=>z>12&&z<19?'corn':'grass';
    if(mode==='away')g.pitch=-1.2;
    if(mode==='out')g.cell=5.62;
    if(mode==='wide'||mode==='focused')g.yaw=.41;
    if(mode==='arm')space.block(13,0,32.4,21,4,32.5);
    g.advance(.05,{crouch:true,focus:mode==='focused',lightOffset:mode==='arm'?pos(0,-.8):undefined});
    assert.equal(h.mode==='listen',mode==='wide',mode);
    if(mode!=='wide')assert.ok(h.target.z<6&&!h.proof&&!h.visible,mode);
  }
});

test('Der Lichtkegel liefert keine Entfernung und löscht keine laufende Jagd.',()=>{
  const marks=[];
  for(const z of [23,33]){
    const {g,h}=lampTrail('hard',z);
    g.advance(.1,{crouch:true});marks.push(h.target.toArray());
    h.follow(pos(16,28),'hunt');g.advance(.9,{crouch:true});
    assert.equal(h.mode,'hunt');assert.equal(h.target.z,28);
  }
  assert.deepEqual(marks[0],marks[1]);
});

test('Ast, Kies und Gras ersetzen die Lichtschätzung nur bei einem hörbaren Fehltritt.',()=>{
  for(const kind of ['twig','looseStone','dryGrass'])for(const cross of [false,true]){
    const {g,h,space,heard}=lampTrail('hard',20.4);
    const patch=footprint(kind,17.1,0,19.88,0);space.rattles.push(patch);
    g.advance(.08,{crouch:true});assert.equal(h.mode,'listen');
    const estimate=h.target.clone();
    g.advance(.5,cross?{crouch:true,forward:1}:{crouch:true,side:-1});
    if(!cross)g.changeLamp();
    g.advance(.32,{crouch:true});
    assert.equal(heard.includes(kind),cross,kind);assert.equal(h.lastSound>=0,cross,kind);
    assert.ok(h.target.distanceTo(cross?patch:estimate)<.001&&!h.visible&&!h.proof,kind);
  }
});

test('Gebündeltes Licht trifft die Augen nur im Kegel und stösst den Schatten zurück',()=>{
  const {g,h}=setup();chargedLamp(g);atNight(g,17,10);g.advance(.21);assert.ok(g.shadow>0);
  g.pitch=-.105;g.advance(.77,{focus:true});assert.ok(h.stun>1);assert.equal(g.shadow,0);assert.ok(g.boost<1);
  g.advance(.18);assert.ok(!g.focus&&g.lamp);
});

test('Am Steg wird die Aufnahme erst beim Anhören untertitelt',()=>{
  const {g,heard}=setup(s=>s.tapes.push({...pos(17,17,.55),id:'jetty'}));
  const prior=g.message;
  g.interact();assert.equal(g.tape,'jetty');assert.equal(g.message,prior);
  assert.ok(!heard.includes('tape'));
  g.playTape();assert.ok(heard.includes('tape'));assert.match(g.message,/shadow/i);
});

test('Abgelegter Rekorder lockt zu sich, nicht zum abgewanderten Jungen',()=>{
  const {g,h}=setup(s=>{s.tapes.push({...pos(17,17,.55),id:'jetty'});s.block(10,0,13,19,2.6,13.12)});
  g.interact();g.playTape(true);assert.ok(g.recorder);
  g.advance(1,{side:-1});atNight(g,17,8);g.advance(.2);
  assert.equal(h.visible,false);assert.equal(h.mode,'listen');assert.equal(h.target.x,g.recorder.x);
  assert.notEqual(h.target.x,g.player.x);
});

test('Ein Blick übers Feld: stehen bleiben, wegsehen, decken oder wirklich fliehen',()=>{
  for(const reaction of ['stare','turn','cover','torch','duck']){
    const {g,h,space,heard}=setup();
    g.player.z=35;g.pose(0,{});atNight(g,17,3);h.follow(g.player,'roam');
    g.advance(.95);
    assert.equal(h.mode,'watch');assert.ok(g.tension>0);assert.equal(h.feet.z,3);
    if(reaction==='turn')g.yaw=Math.PI;
    if(reaction==='cover')space.block(12,0,20,22,3,21);
    if(reaction==='torch'){chargedLamp(g);g.changeLamp();g.yaw=Math.PI;}
    g.advance(3.3,{crouch:reaction==='duck'});
    if(reaction==='stare'){
      assert.equal(h.mode,'hunt');assert.ok(h.feet.z>5&&h.feet.z<g.player.z);
      assert.equal(heard.filter(k=>k==='recognize').length,1);
    }else{
      assert.equal(h.feet.z,3);assert.equal(h.gaze,0);assert.ok(!h.visible);
    }
  }
});

test('Rückwärts wird man eingeholt. Über die Schulter schauen ändert die Laufrichtung nicht.',()=>{
  const {g,h}=setup();atNight(g,17,10);
  g.advance(1.85,{forward:-1,run:true});assert.equal(g.phase,'caught');
  g.begin('story');atNight(g,17,10);g.yaw=Math.PI;
  g.advance(1.85,{forward:1,run:true,rear:true});
  assert.ok(g.look.z<-.9&&g.player.z>30&&g.player.z-h.feet.z>3);
  assert.ok(g.phase==='night'&&h.mode==='hunt');
});

test('Kein offenes Auftauchen im Sichtfeld, selbst an einem breiten Feldrand',()=>{
  const {g,h}=setup();g.player.set(17,0,33);g.space.block(12,0,24,28,4,28);
  g.pose(0,{});g.skipEvening();g.advance(9.02);
  assert.notEqual(h.mode,'away');
  for(const dx of [-1,0,1]){
    const p=pos(h.feet.x+dx,h.feet.z,1.46);
    assert.ok(p.z>g.player.z||g.space.ray(g.eye,p)<1);
  }
  const last=h.feet.clone();g.advance(.1);
  assert.ok(last.distanceTo(h.feet)<1);
});

test('Der Wandklopfer wartet auf die Nacht und lockt viermal abseits des Spielers',()=>{
  const {g,h,heard}=setup(s=>s.block(9,0,16.86,31,2.4,17));
  g.kits.lure=1;g.build('lure');g.interact();const t=g.traps[0];
  assert.ok(t.height>1);g.advance(22);assert.ok(!heard.includes('lure'));
  assert.equal(g.interaction()?.v,t);
  g.player.x=34;g.pose(0,{});atNight(g,13,11);h.follow(pos(10,10),'roam');h.dwell=10;
  g.advance(8.1);assert.ok(h.target.distanceTo(t)<.1);
  g.player.x=17;g.pose(0,{});assert.notEqual(g.interaction()?.v,t);
  h.disable(20,false);g.advance(15);
  assert.equal(heard.filter(v=>v==='lure').length,4);assert.equal(g.traps.length,0);
});

function relics(s){
  s.quest={shells:pos(17,17,1),cabinet:pos(18,18,1.3),key:pos(17,19,.52),
    case:pos(16,18,1.1),copper:pos(16.4,17.2,.25)};
}
function take(g,kind){
  const s=g.space.quest[kind];g.yaw=facing(g.eye,s);
  g.pitch=Math.atan2(s.y-g.eye.y,Math.hypot(g.eye.x-s.x,g.eye.z-s.z));g.pose(0,{});
  g.interact();
}

test('Zug am Schloss, vorgelesenes Rätsel, normaler Schlüssel. Freigegeben erst bei offener Tür.',()=>{
  const {g,heard}=setup(relics),a=g.gun;
  take(g,'cabinet');assert.ok(heard.includes('padlock'));assert.match(g.thoughts.caption,/Padlock/);
  g.advance(4);assert.match(g.thoughts.caption,/two ropes.*under my seat/);
  take(g,'key');assert.match(g.thoughts.caption,/washhouse/);
  take(g,'cabinet');g.advance(.45);g.interact();assert.ok(!a.taken);
  g.advance(.45);assert.match(prompt(g,true)[0][1],/Take shotgun/);g.interact();
  assert.ok(a.heron&&!a.fisher&&g.phase==='sunset');
});

test('Der Hinweis kommt erst nach dem Reim und nie, wenn der passende Schlüssel schon gefunden ist.',()=>{
  for(const [lock,key,time] of [['cabinet','key',11.1],['case','copper',8.6]]){
    const {g}=setup(relics);
    take(g,lock);g.advance(time);assert.match(g.thoughts.caption,/It’s a riddle/);
    g.begin('story');take(g,lock);g.advance(time-.39);take(g,key);g.advance(.8);
    assert.ok(g.gun[key]&&!g.thoughts.said.has('solve'));
  }
});

test('Der zweite Schlüssel ist nicht durch die Planke erreichbar und passt nur zum Koffer',()=>{
  const {space,g}=setup(relics);
  space.quest.shells=pos(17,7,1); // stable, not in arm’s reach on the deck
  const b=space.block(16.21,.272,17.08,16.67,.315,17.4);
  take(g,'copper');assert.equal(g.gun.copper,false);
  b.enabled=false;take(g,'copper');assert.ok(g.gun.copper);
  take(g,'cabinet');assert.equal(g.gun.unlocked,-1);
  take(g,'case');g.advance(.91);g.interact();
  assert.ok(g.gun.fisher&&!g.gun.heron&&g.gun.reserve===2);
});

test('Der Junge erkennt auch den zweiten Schlüssel, bevor er ein Schloss gesehen hat',()=>{
  for(const order of [['key','copper'],['copper','key']]){
    const {g}=setup(relics);
    for(const kind of order){take(g,kind);assert.match(g.thoughts.caption,kind==='key'?/white heron/:/fish/);}
    assert.ok(g.gun.copper&&g.gun.key);
  }
});

test('Doppelschuss aus nächster Nähe gewinnt. Kein Doppelfeuer beim selben Tastendruck.',()=>{
  const {g}=setup(relics),a=g.gun;
  take(g,'case');assert.match(g.thoughts.caption,/last board/);
  take(g,'copper');take(g,'case');g.advance(.86);g.interact();a.reload();g.advance(3.9);
  atNight(g,17,12);g.yaw=0;g.pitch=-.115;g.pose(0,{});
  a.fire();a.fire();assert.ok(a.rightShot&&a.hits===1&&a.loaded===1&&a.spent===1);
  g.advance(.55);a.fire();assert.ok(!a.rightShot&&a.spent===3&&a.hits===2);assert.equal(g.phase,'slain');
  g.begin('story');assert.ok(!a.fisher&&!a.copper&&!a.caseRead&&a.caseAt<0);
});

test('Auf Hard muss der letzte Schuss den sichtbaren Kopf erreichen, nicht den näheren Körper.',()=>{
  for(const target of ['body','head','covered','far']){
    const {g,h,space}=setup(relics),a=g.gun;g.begin('story','hard');
    take(g,'copper');take(g,'case');g.advance(.86);g.interact();assert.equal(a.reserve,1);
    take(g,'shells');a.reload();g.advance(3.9);assert.equal(a.reserve,2);
    atNight(g,17,12);g.yaw=0;g.pitch=-.115;g.pose(0,{});
    a.fire();assert.equal(a.hits,1);g.advance(.55);
    // The rendered head is off the resting muzzle axis during recoil.
    g.face=h.muzzle.clone().set(17.58,1.62,target==='far'?10.4:12.3);
    if(target!=='body')g.lightDirection.subVectors(g.face,g.lightOrigin).normalize();
    if(target==='covered')space.block(17.1,1.3,14,18,1.9,14.2);
    a.fire();assert.equal(a.loaded,0);
    if(target==='head')assert.equal(g.phase,'slain');
    else {
      assert.equal(g.phase,'night');assert.equal(a.hits,1);
      if(target==='body')assert.match(g.message,/face/);
      if(target==='far')assert.match(g.message,/Too far/);
    }
  }
});

test('Eine leere Heron verrät kein unentdecktes Waffenschloss.',()=>{
  const {g}=setup(relics),a=g.gun;
  take(g,'key');take(g,'cabinet');g.advance(.9);g.interact();take(g,'shells');
  for(let i=0;i<2;i++){a.reload();g.advance(3);a.fire();}
  assert.equal(a.reserve+a.loaded,0);
  a.reload();assert.doesNotMatch(g.message,/cabin/);
  take(g,'case');a.reload();assert.match(g.message,/cabin/);
});

test('Kurze Reichweite, zwei separat geladene Waffen, abgebrochenes Nachfüllen ohne verlorene Patrone',()=>{
  const {g,h}=setup(relics),a=g.gun;
  take(g,'shells');take(g,'key');take(g,'cabinet');g.advance(.89);g.interact();
  a.reload();g.advance(2.9);take(g,'copper');take(g,'case');g.advance(.89);g.interact();
  a.reload();g.advance(3.9);assert.ok(a.loaded===2&&a.reserve===1);
  atNight(g,17,7.4);g.yaw=0;g.pitch=-.07;g.pose(0,{});
  a.fire();assert.ok(a.wound&&a.hits===0&&a.canReload);
  a.swap();a.fire();assert.equal(a.loaded,1); // switching cannot erase recoil
  h.disable(10,false);a.swap();a.reload();g.advance(2.1);a.toggle();
  assert.ok(a.loaded===1&&a.reserve===1&&a.spent===0);
  a.toggle();a.reload();g.advance(2.8);assert.ok(a.loaded===2&&a.reserve===0);
  a.swap();a.fire();assert.ok(a.hits===1&&!a.loaded);a.swap();assert.equal(a.loaded,2);
});

test('Die gleiche Geräuschspur führt zum selben Spalt, auch wenn das Versteck leer ist.',()=>{
  for(const empty of [false,true]){
    const {g,h,heard}=setup(s=>s.hides.push(closet));
    if(empty)g.player.set(37,0,1);else {g.hide(closet);g.yaw+=.94;}
    g.pose(0,{});atNight(g,17,9);h.yaw=Math.PI;h.hear(closet.entry,31,3);
    g.advance(2.9,{hold:true});const yaw=h.yaw;
    h.hear(closet.entry,31,3);g.advance(4.64,{hold:true});
    assert.equal(heard.filter(k=>k==='sniff').length,2);
    assert.equal(heard.filter(k=>k==='mimic').length,empty?0:1);
    assert.ok(Math.abs(yaw-h.yaw)<.25&&g.phase==='night'&&!h.proof);
  }
});

test('Blickkontakt im Spalt. Trotz angehaltenem Atem kommt er herein; nur rechtzeitiges Gegenstossen hilft.',()=>{
  for(const level of difficulties)for(const resist of [false,true]){
    let opening;
    const door={...closet,slit:pos(17,18.8,1.42),pull(n){opening=n}};
    const {g,h,heard}=setup(s=>s.hides.push(door));
    g.begin('story',level);g.hide(door);atNight(g,17,9);h.yaw=Math.PI;h.hear(door.entry,31,3);
    for(let i=0;i<460&&h.pry<0;i++)g.advance(.025,{hold:true});
    assert.equal(h.proof,door);assert.ok(h.pry>0);assert.match(g.thoughts.caption,/It saw me/);
    g.interact();assert.ok(g.hidden); // he's still holding the leaf
    g.advance(1.27,{hold:true});assert.ok(opening>.61&&heard.includes('pry')&&heard.includes('rip'));
    for(const [xr,sticks,key] of [[false,false,'E'],[true,false,'A'],[true,true,'Right grip']])
      assert.deepEqual(prompt(g,xr,sticks)[0],[key,'Shove it back!']);
    if(resist){
      g.interact();assert.ok(h.stun>1&&!g.hidden);assert.equal(h.mode,'hunt');
      g.interact();assert.ok(!g.hidden);assert.match(prompt(g,false)[0][1],/Broken latch/);
      g.yaw=Math.PI;g.advance(1.8,{run:true,forward:1});assert.ok(g.phase==='night'&&h.feet.distanceTo(g.player)>8);
    }else{
      g.advance(3.7,{hold:true});assert.ok(g.phase==='lost'&&g.caughtIn===door&&heard.includes('bite'));
    }
    assert.equal(opening,1);g.begin('story');assert.equal(opening,0);
    g.interact();assert.equal(g.hidden,door);
  }
});

test('Markierungen im Schrank: eine verzögerte Antwort lockt zum verlassenen Versteck',()=>{
  const marked={...closet,scores:pos(16.79,18.8,1.43)};
  const {g,h,heard}=setup(s=>s.hides.push(marked));g.hide(marked);g.yaw=Math.PI/4;
  g.advance(6);atNight(g,17,1);h.yaw=0;h.follow(pos(17,1),'listen');h.dwell=12;
  assert.match(guide(g,true,true),/Knock/);g.call();g.interact();g.advance(5.5,{crouch:true,side:1});
  assert.ok(heard.includes('knuckle')&&heard.includes('answer')&&!g.hidden&&h.blind===marked);
});

test('Ein Sturz rutscht nur über freien Boden. Der hörbare Schlag kommt erst beim Bodenkontakt.',()=>{
  for(const wall of [false,true]){
    const {g,h,heard}=setup();atNight(g,17,10);
    if(wall)g.space.block(15,0,11.54,19,2,11.6);
    h.speed=5.7;h.recoil('can',3.65);g.advance(.29);assert.ok(!heard.includes('body'));
    g.advance(1.1);assert.equal(heard.filter(v=>v==='body').length,1);
    assert.ok(h.stun>2&&h.speed===0);assert.match(g.thoughts.caption,/few seconds/);
    if(wall)assert.ok(h.feet.z+1.38<11.54);else assert.ok(h.feet.z>10.43);
  }
});

test('Der gestürzte Körper versperrt den direkten Weg. Seitlich vorbeirennen geht.',()=>{
  const {g,h}=setup();atNight(g,17,14);h.recoil('can',3.65);
  g.advance(1.1,{run:true,forward:1});assert.ok(g.player.z>h.feet.z+1.1);
  g.advance(.46,{side:1});g.advance(.83,{run:true,forward:1});
  assert.ok(g.player.z<h.feet.z-1&&h.stun>0);
});

test('Griff in Deckung: kein Ausstieg, keine Versetzung, Tiefe im Kontaktbild statt Tastenzustand.',()=>{
  for(const kind of ['closet','bed','crawl','screen','hay','reed'])for(const under of kind==='reed'?[true,false]:[false]){
    const den={...closet,kind},hits=[];
    if(kind==='reed')Object.assign(den,{waterY:-.64,eye:pos(17,19,-.545),reed:pos(17,18.5,-.545)});
    const {g,h,heard}=setup(s=>s.hides.push(den),(cue,point,options)=>{
      if(cue==='attack'||cue==='bite')hits.push({cue,...options});
    });
    g.interact();if(kind==='reed')g.interact();
    if(under)g.changeLamp();
    atNight(g,17,16.7);h.witnessed(den);
    const feet=h.feet.clone();g.advance(kind==='closet'?1.83:1.25,{hold:true});
    if(kind==='reed')g.changeLamp();
    g.advance(.04,{hold:true});assert.equal(g.phase,'caught');
    assert.equal(g.caughtIn,den);assert.equal(g.caughtUnder,under);assert.ok(feet.equals(h.feet));
    assert.equal(h.yaw,facing(h.feet,g.eye));assert.equal(heard.filter(k=>k==='hide').length,1);
    const eye=g.eye.clone();g.advance(1.6);
    assert.ok(g.phase==='lost'&&g.hidden===den&&g.eye.equals(eye));assert.equal(g.tube,kind==='reed');
    assert.deepEqual(hits,[{cue:'attack',kind,under},{cue:'bite',kind,under}]);
    g.begin('story');assert.ok(!g.caughtIn&&!g.caughtUnder&&!g.tube&&!g.dip);
  }
});

test('Der erste Kontakt ist der Überfall. Ein einziger Biss hält bis zur Niederlage.',()=>{
  const {g,heard}=setup();atNight(g,17,16.7);
  while(g.phase==='night'&&g.survived<1)g.advance(1/60);
  assert.ok(g.phase==='caught'&&g.attack>.89&&g.impactAt<0&&heard.includes('attack'));
  g.advance(.3);assert.ok(g.attack<.82);
  g.advance(.46);const at=g.impactAt;g.advance(.37);
  assert.ok(at>0&&at===g.impactAt&&g.attack===1&&g.phase==='caught');
  assert.equal(heard.filter(k=>k==='bite').length,1);
  g.advance(.4);assert.equal(g.phase,'lost');g.begin('story');assert.equal(g.impactAt,-1);
});

test('Zwei Nahschüsse, ein echtes Nachladen und ein anderer Morgen. Kein Schlüssel aus dem letzten Lauf.',()=>{
  const {g,h,heard}=setup(relics),a=g.gun;
  take(g,'shells');take(g,'cabinet');assert.equal(a.unlocked,-1);assert.ok(a.read);
  take(g,'key');take(g,'cabinet');g.advance(.9);take(g,'cabinet');assert.ok(a.out);
  a.reload();g.advance(1.8);a.toggle();assert.equal(a.loaded,0);assert.equal(a.reserve,2);
  a.toggle();a.reload();g.advance(2.75);assert.equal(a.reserve,1);
  atNight(g,17,8);g.yaw=0;g.pitch=-.057;g.pose(0,{});a.fire();
  assert.equal(g.phase,'night');assert.equal(a.hits,1);a.fire();assert.ok(heard.includes('click'));
  a.reload();g.advance(2.78);assert.ok(heard.includes('eject'));g.pitch=-.106;g.pose(0,{});a.fire();
  assert.equal(g.phase,'slain');assert.equal(a.reserve,0);g.advance(12);
  assert.equal(g.phase,'won');assert.equal(h.mode,'dead');assert.ok(g.survived<g.difficulty.night);
  const exit=h.feet.z;
  g.exploreDawn();g.advance(4,{forward:1,run:true});
  assert.ok(g.player.z<exit-1&&h.mode==='away'&&a.hits===2);
  g.begin('story');take(g,'cabinet');assert.ok(!a.key&&!a.taken&&a.unlocked<0&&a.hits===0);
});

test('Schlüssel zuerst: Ein Schuss durch eine geschlossene Glastür oder aus grosser Entfernung zählt nicht.',()=>{
  const {g,h,space}=setup(s=>{relics(s);s.door({box:s.block(16,0,14,18,2.5,14.15,{opaque:false}),pose(){}})});
  const a=g.gun;
  take(g,'key');take(g,'cabinet');g.advance(.92);assert.equal(g.thoughts.caption,'It fits.');
  take(g,'cabinet');a.reload();assert.equal(a.loading,false);
  take(g,'shells');a.reload();g.advance(3);
  atNight(g,17,10);g.yaw=0;g.pitch=-.09;g.pose(0,{});a.fire();
  assert.ok(a.spent&&a.hits===0&&a.impact.z>=14);
  h.disable(7,false);g.setDoor(space.doors[0],true);a.reload();g.advance(3);
  h.feet.z=2;h.setMuzzle();g.pitch=-.036;g.pose(0,{});a.fire();
  assert.ok(a.hits===0&&a.wound&&!a.loaded&&a.reserve===0);
});
test('Die Krähen verraten ihren Startort, nicht den weiterlaufenden Jungen',()=>{
  const {g,h,heard}=setup();
  g.player.z=36;atNight(g,17,3);h.follow(g.player,'roam');g.mishear.next=0;
  g.advance(.28,{forward:1});
  assert.ok(heard.includes('flush'));assert.equal(h.mode,'listen');
  assert.ok(h.target.distanceTo(g.player)>1.6);
  assert.ok(h.target.distanceTo(g.mishear.point)<.01);
  assert.equal(h.proof,null);
});

test('Die Tür knallt erst beim Aufprall, nie auf den Spieler und bleibt benutzbar',()=>{
  const {g,h,space,heard}=setup(s=>s.door({id:'test',box:s.block(16.4,0,18,17.6,2,18.12),open:true,pose(){}}));
  atNight(g,17,1);h.follow(pos(2,2),'roam');h.yaw=0;g.mishear.next=0;
  const door=space.doors[0];
  g.advance(.1);assert.ok(door.open);
  g.player.z=21;g.advance(.54);
  assert.ok(!heard.includes('slam'));assert.ok(door.amount>0);
  g.advance(.32);assert.ok(heard.includes('slam'));assert.equal(door.amount,0);
  g.player.z=19;g.pose(0,{});g.interact();g.advance(.5);assert.equal(door.amount,1);
});

test('Das erste Licht rettet den Jungen auch im Versteck; im Endlosmodus gibt es keinen Morgen',()=>{
  for(const [level,prep,night] of [['easy',180,300],['normal',120,900],['hard',60,1800]]){
    const {g}=setup(s=>s.hides.push(closet));
    g.begin('story',level);
    assert.equal(status(g)[1],`${prep/60}:00`);
    g.advance(prep-.5);assert.equal(g.phase,'sunset');
    g.advance(.5);assert.equal(g.phase,'night');assert.equal(status(g)[1],`${night/60}:00`);
    for(const mode of ['story','explore','endless']){
      g.begin(mode,level);g.interact();
      atNight(g,1,2);g.survived=night-.1;g.advance(.05);assert.equal(g.phase,'night');
      g.advance(.075);
      if(mode==='endless'){assert.equal(g.phase,'night');assert.ok(g.survived>night);}
      else {g.advance(7.1);assert.equal(g.phase,'won');assert.equal(g.survived,night);assert.ok(!g.gun.taken);assert.equal(g.hunter.mode,'away');}
    }
  }
});
