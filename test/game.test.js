import test from 'node:test';
import assert from 'node:assert/strict';
import {Space} from '../src/space.js';
import {Game} from '../src/game.js';
import {NIGHT, PREP, facing} from '../src/rules.js';
import {straight} from '../src/navigation.js';
import {prompt,guide} from '../src/interface.js';

const pos=(x,z,y=0)=>({x,y,z});
function setup(world=()=>{}){
  const space=new Space();space.limits={x0:0,z0:0,x1:40,z1:40};
  world(space);
  const heard=[];
  const g=new Game(space,{reset(){heard.length=0},emit(cue){heard.push(cue)}},()=>.72,{...pos(17,18),yaw:0,pitch:0});
  g.begin('story');
  return {g,space,h:g.hunter,heard};
}
function atNight(g,x,z){
  const h=g.hunter;g.evening=0;g.phase='night';g.night=1;
  h.feet.set(x,0,z);h.yaw=facing(h.feet,g.player);h.setMuzzle();h.follow(g.player,'hunt');
}
const closet={id:'a',kind:'closet',entry:pos(17,18),eye:pos(17,19,1.42),yaw:0};

test('Die Warnung kommt am Steg, nur im freien Abend steht die Uhr',()=>{
  const {g,h,heard}=setup();
  assert.ok(heard.includes('warning'));
  g.advance(PREP-1);assert.equal(g.phase,'sunset');assert.ok(g.night>.8);
  g.advance(1.1);assert.equal(g.phase,'night');assert.notEqual(h.mode,'away');
  g.begin('explore');g.advance(PREP+5);assert.equal(g.night,0);
  g.skipEvening();g.advance(9.1);assert.equal(g.phase,'night');
});

test('Ein bezeugter Einstieg ist auch bei angehaltenem Atem nicht sicher',()=>{
  const {g,h}=setup(s=>s.hides.push(closet));
  atNight(g,17,9);g.interact();assert.equal(g.hidden,closet);assert.equal(h.proof,closet);
  g.advance(6,{hold:true});assert.equal(g.phase,'lost');assert.equal(g.wasHidden,true);
  g.begin('story');assert.equal(g.hunter.mode,'away');assert.equal(g.hidden,null);
});

test('Wenn er den Einstieg nicht sieht, kann er vorbeigehen oder den Jungen atmen hören',()=>{
  for(const hold of [true,false]){
    const {g,space}=setup(s=>s.hides.push({...closet,kind:'hay'}));
    g.interact();assert.equal(g.hidden,space.hides[0]);atNight(g,17,10);
    g.advance(8,{hold});assert.equal(g.phase,hold?'night':'lost');
  }
});

test('Ein Lichtblick aus einem Versteck ist sicher, ein langes Licht nur hinter einer Wand',()=>{
  for(const closed of [true,false]){
    const {g,h}=setup(s=>{
      s.hides.push(closet);
      if(closed)s.block(15,0,16,19,1.6,16.12);
    });
    g.interact();atNight(g,17,10);h.dwell=2;
    g.changeLamp();g.advance(.4,{hold:true});assert.equal(g.peek,0);assert.ok(!h.proof);
    g.advance(.99,{hold:true,focus:true});
    assert.equal(h.proof, closed?null:closet);
    g.emerge();assert.equal(g.peek,0);
  }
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
  g.pitch=-1;g.pose(0,{});g.build(kind);g.interact();assert.equal(g.available(kind),false);
  g.interact();assert.equal(g.traps.length,0);assert.ok(g.available(kind));
  g.build(kind);g.interact();g.advance(1,{forward:-1});
  atNight(g,17,9);g.advance(1.9);
  assert.equal(g.traps.length,0);assert.ok(h.stun>1);assert.equal(heard.filter(t=>t===kind).length,1);
  assert.equal(h.lastSeen<0,kind==='flash');
});

test('An der eigenen Leine klimpert es einmal. Ducken ist leise. Nur die Kreatur reisst sie ab.',()=>{
  const {g,heard}=setup();g.bag.cord=g.bag.can=1;g.pitch=-1;g.pose(0,{});
  g.build('can');g.interact();const [t]=g.traps;g.advance(.78);
  g.advance(.58,{forward:1});assert.equal(heard.filter(x=>x==='brush').length,1);
  g.advance(1.42,{forward:-1,crouch:true});assert.equal(heard.filter(x=>x==='brush').length,1);
  assert.equal(g.traps[0],t);assert.equal(g.stats.sprung,0);
  g.advance(1.6,{forward:-1});atNight(g,17,12);g.advance(2);
  assert.equal(g.traps.length,0);assert.ok(t.fallen>t.rang);assert.equal(heard.filter(x=>x==='can').length,1);
});

test('Schlinge gibt zwei Schnüre zurück und verlangsamt, löscht aber nicht die Spur',()=>{
  const {g,h}=setup();
  g.bag.cord=1;g.build('snare');assert.equal(g.building,null);
  g.bag.cord=2;g.pitch=-1;g.pose(0,{});g.build('snare');g.interact();
  assert.equal(g.bag.cord,0);g.interact();assert.equal(g.bag.cord,2);
  g.build('snare');g.interact();g.advance(2,{forward:-1});
  atNight(g,17,10);
  for(let t=0;t<150&&!g.stats.sprung;t++)g.advance(1/30);
  assert.equal(g.stats.sprung,1);
  const caught=h.feet.clone();g.advance(1.3,{forward:-1});
  assert.ok(h.stun>0&&h.feet.equals(caught));
  g.advance(.9,{forward:-1});assert.equal(g.phase,'night');assert.equal(h.mode,'hunt');
  assert.ok(h.speed>1 && h.speed<2.3);assert.equal(h.stun,0);
});

test('Mehl verdeckt auch den Lichtkegel. Geräusche bleiben ortbar und der Staub legt sich.',()=>{
  const {g,h}=setup();
  g.bag.cord=g.bag.flour=1;g.build('flour');g.interact();g.advance(1,{forward:-1});
  atNight(g,17,14.48);g.advance(.94);
  assert.equal(g.stats.sprung,1);assert.ok(h.whiteUntil>g.time);assert.equal(h.sees(),false);
  g.lamp=true;g.pitch=0;g.pose(0,{});assert.equal(g.hitsWithLight(h.muzzle,30,.8),false);
  g.call();assert.ok(h.target.distanceTo(g.player)<.1);
  h.disable(8,false);g.advance(8.2);
  assert.ok(h.sees());assert.ok(g.hitsWithLight(h.muzzle,30,.8));
});

test('Keile brauchen eine geschlossene Tür. Beim Rammen lassen sie sich nicht duplizieren.',()=>{
  const {g,h,space,heard}=setup(s=>{
    s.block(0,0,16.93,16.4,3,17.07);s.block(17.6,0,16.93,40,3,17.07);
    s.door({id:'door',box:s.block(16.4,0,16.93,17.6,2,17.07),pose(){}});
  });
  const [d]=space.doors;g.bag.cord=g.bag.wedge=1;
  g.build('brace');g.interact();assert.equal(g.bag.wedge,0);
  g.interact();g.advance(.5);assert.ok(d.open);assert.ok(g.available('brace'));
  g.build('brace');g.interact();assert.equal(g.traps.length,0);
  g.build(null);g.interact();g.advance(.6);g.build('brace');g.interact();
  g.advance(.32,{forward:1,run:true});assert.ok(d.brace&&!d.open);
  atNight(g,17,10);g.advance(3.5);
  assert.ok(heard.includes('pound'));assert.ok(!d.open&&h.feet.z+1.43<d.box.z0);
  g.interact();assert.equal(g.bag.wedge,0);g.advance(6.7);
  assert.ok(d.open&&d.broken&&!d.box.enabled);assert.equal(g.stats.sprung,1);assert.equal(heard.filter(x=>x==='splinter').length,1);
  g.setDoor(d,false);assert.ok(d.open);assert.equal(g.bag.wedge,0);
  g.begin('story');assert.ok(!d.open&&!d.broken&&d.box.enabled);
});

test('Bei Sonnenaufgang lässt sich auch eine gerade gerammte Tür wieder öffnen',()=>{
  const {g,space}=setup(s=>s.door({id:'d',box:s.block(16,0,16.95,18,2.1,17.05),pose(){}}));
  const [d]=space.doors;
  g.bag.cord=g.bag.wedge=1;g.build('brace');g.interact();
  atNight(g,17,11);g.advance(2.4);
  assert.ok(d.brace.wear>0);
  g.survived=NIGHT-.01;g.advance(7.12);assert.equal(g.phase,'won');
  g.exploreDawn();g.interact();assert.ok(d.open);
});

test('Der Junge liest sofort. Weglaufen verdeckt nicht den Blick; Handschrift erst am Ende, kein Echo beim Wiederaufnehmen.',()=>{
  const {g,heard}=setup(s=>{s.letter=pos(17,17,.8);});
  g.interact();assert.equal(g.thoughts.caption,'Oh shit.');
  g.advance(.12,{physicalX:.3,headY:1.48});assert.ok(g.reading);
  g.advance(6);assert.match(g.thoughts.caption,/shadows/);assert.ok(!g.recognized);
  g.interact();g.interact();g.advance(.4,{forward:-1,run:true});
  assert.ok(!g.reading);g.advance(6);assert.ok(g.recognized);assert.match(g.thoughts.caption,/handwriting/);
  assert.equal(heard.filter(kind=>kind==='thought').length,1);
  g.begin('story');g.interact();g.advance(2);g.call();g.advance(12);
  assert.ok(!g.recognized);g.interact();g.interact();g.advance(12);assert.ok(g.recognized);
});

test('Garn nach der Lesung und ein Blick auf den Schrank. Die Gedanken locken es nicht an.',()=>{
  const {g,h,space}=setup(s=>{s.letter=pos(17,17,.8);});
  g.interact();g.advance(15);g.interact();
  space.loot.push({...pos(18,18,1.1),kind:'cord'});g.yaw=-Math.PI/2;g.pose(0,{});g.interact();
  assert.match(g.thoughts.caption,/Twine/);
  g.note('Shine the light on its shadow!',1.6);assert.match(guide(g,true),/Shine/);
  g.advance(4);space.hides.push(closet);g.yaw=Math.PI;g.pose(0,{});g.advance(.6);
  assert.ok(!g.hidden&&g.shelters.has(closet));assert.match(g.thoughts.caption,/hide in there/);
  assert.ok(h.lastSound<0);g.advance(3);g.interact();assert.ok(g.hidden&&!g.thoughts.line);
});
test('Die Antwort der Schatten bleibt hörbar, selbst wenn gleich danach neues Material auftaucht.',()=>{
  const {g,h,space}=setup();atNight(g,17,7);h.disable(20,true);
  g.call();g.advance(g.replyAt-g.time-.2);
  space.loot.push({...pos(17,17,1.1),kind:'cord'});g.interact();g.advance(1.5);
  assert.match(g.thoughts.caption,/Here/);g.advance(1);assert.match(g.thoughts.caption,/Twine/);
});

test('Ein blockierter Bauplatz verbraucht kein Material',()=>{
  const {g}=setup(s=>s.block(12,0,17.35,20,3,17.48));
  g.bag.cord=g.bag.can=1;g.build('can');g.interact();
  assert.ok(g.available('can'));assert.equal(g.preview.valid,false);
});

test('Ein niedriges Stallgatter lässt sich auch im Stehen von beiden Seiten bedienen',()=>{
  const {g,space}=setup(s=>s.door({id:'stall',box:s.block(16.2,0,16.91,17.8,1.28,17.09),pose(){}}));
  g.interact();g.advance(.4);g.advance(.62,{forward:1});
  assert.ok(g.player.z<16.4);
  g.yaw=Math.PI;g.pose(0,{});g.interact();
  assert.equal(space.doors[0].open,false);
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

test('Gebündeltes Licht trifft die Augen nur im Kegel und stösst den Schatten zurück',()=>{
  const {g,h}=setup();atNight(g,17,10);g.advance(.18);assert.ok(g.shadow>0);
  g.pitch=-.105;g.advance(.77,{focus:true});assert.ok(h.stun>1);assert.equal(g.shadow,0);assert.ok(g.boost<1);
  g.advance(.18);assert.ok(!g.focus&&g.lamp);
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
    if(reaction==='torch'){g.changeLamp();g.yaw=Math.PI;}
    g.advance(3.3,{crouch:reaction==='duck'});
    if(['stare','torch'].includes(reaction)){
      assert.equal(h.mode,'hunt');assert.ok(h.feet.z>5&&h.feet.z<g.player.z);
      assert.ok(heard.includes('grin'));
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
  g.bag.can=g.bag.wedge=1;g.build('lure');g.interact();const t=g.traps[0];
  assert.ok(t.height>1);g.advance(22);assert.ok(!heard.includes('lure'));
  g.player.x=34;g.pose(0,{});atNight(g,13,11);h.follow(pos(10,10),'roam');h.dwell=10;
  g.advance(8.1);assert.ok(h.target.distanceTo(t)<.1);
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
  g.advance(4);assert.match(g.thoughts.caption,/Two ropes.*Look underneath/);
  take(g,'key');assert.match(g.thoughts.caption,/washhouse/);
  take(g,'cabinet');g.advance(.45);g.interact();assert.ok(!a.taken);
  g.advance(.45);assert.match(prompt(g,true)[0][1],/Take shotgun/);g.interact();
  assert.ok(a.heron&&!a.fisher&&g.phase==='sunset');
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

test('Doppelschuss aus nächster Nähe gewinnt. Kein Doppelfeuer beim selben Tastendruck.',()=>{
  const {g}=setup(relics),a=g.gun;
  take(g,'case');assert.match(g.thoughts.caption,/last board/);
  take(g,'copper');take(g,'case');g.advance(.86);g.interact();a.reload();g.advance(3.9);
  atNight(g,17,12);g.yaw=0;g.pitch=-.115;g.pose(0,{});
  a.fire();a.fire();assert.ok(a.rightShot&&a.hits===1&&a.loaded===1&&a.spent===1);
  g.advance(.55);a.fire();assert.ok(!a.rightShot&&a.spent===3&&a.hits===2);assert.equal(g.phase,'slain');
  g.begin('story');assert.ok(!a.fisher&&!a.copper&&!a.caseRead&&a.caseAt<0);
});

test('Kurze Reichweite, zwei separat geladene Waffen, abgebrochenes Nachfüllen ohne verlorene Patrone',()=>{
  const {g,h}=setup(relics),a=g.gun;
  take(g,'shells');take(g,'key');take(g,'cabinet');g.advance(.89);g.interact();
  a.reload();g.advance(2.9);take(g,'copper');take(g,'case');g.advance(.89);g.interact();
  a.reload();g.advance(3.9);assert.ok(a.loaded===2&&a.reserve===3);
  atNight(g,17,7.4);g.yaw=0;g.pitch=-.07;g.pose(0,{});
  a.fire();assert.ok(a.wound&&a.hits===0&&a.canReload);
  a.swap();a.fire();assert.equal(a.loaded,1); // switching cannot erase recoil
  h.disable(10,false);a.swap();a.reload();g.advance(2.1);a.toggle();
  assert.ok(a.loaded===1&&a.reserve===3&&a.spent===0);
  a.toggle();a.reload();g.advance(2.8);assert.ok(a.loaded===2&&a.reserve===2);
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
    assert.ok(Math.abs(yaw-h.yaw)<.25&&g.phase==='night'&&!h.proof);
  }
});

test('Blickkontakt im Spalt. Trotz angehaltenem Atem kommt er herein; nur rechtzeitiges Gegenstossen hilft.',()=>{
  for(const resist of [false,true]){
    let opening;
    const door={...closet,slit:pos(17,18.8,1.42),pull(n){opening=n}};
    const {g,h,heard}=setup(s=>s.hides.push(door));
    g.hide(door);atNight(g,17,9);h.yaw=Math.PI;h.hear(door.entry,31,3);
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
      g.advance(3.7,{hold:true});assert.ok(g.phase==='lost'&&g.wasHidden&&heard.includes('bite'));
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

test('Griff, dann ein Biss. Das Standbild hält bis zur Niederlage und verschwindet im neuen Spiel.',()=>{
  const {g,heard}=setup();atNight(g,17,16.7);g.advance(.85);
  assert.ok(g.phase==='caught'&&g.impactAt<0&&heard.includes('attack'));
  g.advance(.85);const at=g.impactAt;g.advance(.37);
  assert.ok(at>0&&at===g.impactAt&&g.attack===1&&g.phase==='caught');
  assert.equal(heard.filter(k=>k==='bite').length,1);
  g.advance(.35);assert.equal(g.phase,'lost');g.begin('story');assert.equal(g.impactAt,-1);
});

test('Zwei Nahschüsse, ein echtes Nachladen und ein anderer Morgen. Kein Schlüssel aus dem letzten Lauf.',()=>{
  const {g,h,heard}=setup(relics),a=g.gun;
  take(g,'shells');take(g,'cabinet');assert.equal(a.unlocked,-1);assert.ok(a.read);
  take(g,'key');take(g,'cabinet');g.advance(.9);take(g,'cabinet');assert.ok(a.out);
  a.reload();g.advance(1.8);a.toggle();assert.equal(a.loaded,0);assert.equal(a.reserve,4);
  a.toggle();a.reload();g.advance(2.75);assert.equal(a.reserve,3);
  atNight(g,17,8);g.yaw=0;g.pitch=-.057;g.pose(0,{});a.fire();
  assert.equal(g.phase,'night');assert.equal(a.hits,1);a.fire();assert.ok(heard.includes('click'));
  a.reload();g.advance(2.78);assert.ok(heard.includes('eject'));g.pitch=-.106;g.pose(0,{});a.fire();
  assert.equal(g.phase,'slain');assert.equal(a.reserve,2);g.advance(12);
  assert.equal(g.phase,'won');assert.equal(h.mode,'dead');assert.ok(g.survived<NIGHT);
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
  assert.ok(a.hits===0&&a.wound&&!a.loaded&&a.reserve===2);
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
  for(const mode of ['story','endless']){
    const {g}=setup(s=>s.hides.push(closet));g.begin(mode);g.interact();
    atNight(g,1,2);g.survived=NIGHT-.1;g.advance(.2);
    if(mode==='endless'){assert.equal(g.phase,'night');assert.ok(g.survived>NIGHT);}
    else {g.advance(7);assert.equal(g.phase,'won');assert.equal(g.survived,NIGHT);assert.equal(g.hunter.mode,'away');}
  }
});
