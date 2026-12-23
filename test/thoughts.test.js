import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Game} from '../src/game.js';
import {Space} from '../src/space.js';

// Exercise the real locks and hiding action. Only advance the thought clock:
// the distant patrol, warnings and interruptions are controlled by each test.
function hide(finds=[],house){
  const space=new Space(),events=[];
  space.limits={x0:25,x1:75,z0:25,z1:75};
  const entry={x:40,y:0,z:40},eye={...entry,y:1.45};
  const closet={kind:'closet',entry,eye,yaw:0};
  space.hides.push(closet);
  if(house)space.rooms.push({house,x0:38,x1:42,y0:0,y1:3,z0:38,z1:42});
  space.quest={cabinet:eye,case:eye,key:entry,copper:entry,shells:entry};
  const g=new Game(space,{
    reset(){events.length=0;},
    emit(cue,point,options){events.push({cue,point,id:options?.id});}
  },()=>.8,{...entry,yaw:0,pitch:0});
  for(const item of finds){g.gun.found(item);g.time++;}
  g.thoughts.interrupt();g.hide(closet);g.phase='night';g.night=1;
  g.hunter.feet.set(70,0,70);g.hunter.mode='roam';
  events.length=0;
  function tick(seconds){g.time+=seconds;g.survived+=seconds;g.thoughts.tick();}
  return {g,events,tick,closet};
}

const stages=[
  [[], 'stables', /stables.*shells.*gun/i],
  [['shells'], 'box', /wash the sheets.*washhouse/i],
  [['key'], 'bird', /bird.*stables/i],
  [['copper'], 'fish', /fish.*boat/i],
  [['cabinet'], 'ropes', /two ropes.*seat/i],
  [['case'], 'board', /last board.*water/i],
  [['cabinet','key'], 'birdLock', /key.*washhouse/i],
  [['case','copper'], 'fishLock', /fish.*case.*cabin/i],
  [['key','cabinet'], 'birdOpen', /cabinet.*open/i],
  [['copper','case'], 'fishOpen', /case.*open/i]
];

test('Nur bekannte Spuren: Reihenfolge der Funde, echte Sprachaufnahme und kein Laut für den Jäger.',()=>{
  const cuts=JSON.parse(readFileSync(new URL('../public/sounds/cuts.json',import.meta.url)));
  for(const [finds,name,words] of stages){
    const {g,events,tick}=hide(finds),h=g.hunter,id='hint_'+name;
    const heard=h.lastSound;
    tick(17);tick(0);assert.deepEqual(events,[],name);
    tick(2);assert.deepEqual(events,[{cue:'thought',point:null,id}],name);
    assert.match(g.thoughts.caption,words);assert.equal(h.lastSound,heard);
    const [bank,[[,ms]]]=cuts['mind.'+id];
    assert.equal(bank,'memories');assert.ok(ms>0);
    assert.ok(Math.abs(g.thoughts.until-g.time-ms/1000)<.2,`Subtitle duration: ${name}`);
    tick(10);tick(1);tick(90);
    assert.equal(events.length,1,name);assert.equal(g.thoughts.caption,'');
    assert.ok(!g.thoughts.said.has('solve'));
  }
});

test('Eine offene Waffe geht vor dem anderen Rätsel. Am Ziel oder schon bewaffnet bleibt er still.',()=>{
  for(const [finds,id] of [
    [['shells','key','case'],'birdLock'],[['cabinet','copper'],'fish'],
    [['key','cabinet','case','copper'],'birdOpen'],[['cabinet','key','copper','case'],'fishOpen']
  ]){
    const {tick,events}=hide(finds);tick(20);assert.equal(events[0].id,'hint_'+id);
  }
  for(const [finds,house] of [
    [[], 'barn'],[['shells'],'white'],[['key','cabinet'],'white'],[['case','copper'],'mill'],
    [['key','cabinet','cabinet']],[['copper','case','case']]
  ]){
    const {tick,events}=hide(finds,house);tick(20);assert.deepEqual(events,[],finds.join());
  }
});

test('Kein Hinweis bei Gefahr, beim Lauschen, vor einer Antwort oder kurz vor Sonnenaufgang.',()=>{
  for(const block of [
    g=>g.hunter.feet.copy(g.player),g=>g.hunter.visible=true,g=>g.hunter.mode='hunt',
    g=>g.hunter.proof=g.hidden,g=>g.hunter.blind=g.hidden,g=>g.tension=.35,
    g=>g.holding=true,g=>g.gasp=true,g=>g.under=true,
    g=>g.replyAt=24,g=>g.replyUntil=26,g=>g.note('Wait.',25),g=>g.playingUntil=32,
    g=>g.survived=g.difficulty.night-21,g=>g.phase='sunset'
  ]){
    const {g,tick,events}=hide();block(g);tick(20);assert.deepEqual(events,[],String(block));
  }
  const {g,tick,events}=hide();g.mode='endless';g.survived=1900;g.tension=.4;tick(20);
  g.tension=0;tick(1);assert.deepEqual(events,[]);tick(5);assert.equal(events[0].id,'hint_stables');
});

test('Versteck wechseln beginnt von vorn. Nähe, Ausstieg und dringende Gedanken brechen die Erinnerung ab.',()=>{
  for(const interrupt of [g=>g.hunter.feet.copy(g.player),g=>g.emerge(),g=>g.thoughts.once('seen',true)]){
    const {g,events,closet,tick}=hide(['case']);
    tick(16);g.emerge();g.hide(closet);events.length=0;
    tick(4);assert.deepEqual(events,[]);tick(16);assert.equal(events[0].id,'hint_board');
    interrupt(g);tick(.2);assert.ok(events.some(e=>e.cue==='quiet'));
    assert.doesNotMatch(g.thoughts.caption,/last board/i);
    tick(10);assert.ok(!g.thoughts.said.has('solve'));
  }
});

test('Ein neuer Fund umgeht die Sprechpause nicht und verbraucht seinen eigenen ersten Gedanken nicht.',()=>{
  const {g,tick,events,closet}=hide();tick(20);tick(8);g.emerge();
  g.gun.found('shells');assert.match(g.thoughts.caption,/empty shells/i);
  g.hide(closet);events.length=0;tick(20);assert.deepEqual(events,[]);
  tick(55);assert.equal(events[0].id,'hint_box');
  g.begin('story');g.hide(closet);g.phase='night';g.hunter.feet.set(70,0,70);
  tick(20);assert.equal(events.at(-1).id,'hint_stables');
});
