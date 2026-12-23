import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {Space} from '../src/space.js';
import {footprint} from '../src/footing.js';
import {shingle} from '../src/shingle.js';
import {Group,Matrix4} from 'three';

function crossing(kind,yaw=0){
  const space=new Space(),events=[];
  space.limits={x0:0,z0:0,x1:63,z1:24};
  const patch=footprint(kind,12,0,10,yaw);
  space.rattles.push(patch);
  const g=new Game(space,{
    reset(){events.length=0;},
    emit(cue,point,options){if(cue===kind)events.push({point,weight:options.weight});}
  },()=>.7,{x:12,y:0,z:11,yaw:0,pitch:0});
  const h=g.hunter;
  function cross(distance,controls,seconds,offset=0){
    g.begin('explore');g.player.x+=offset;
    h.feet.set(12+distance,0,10);h.setMuzzle();h.follow(h.feet,'roam');
    g.advance(seconds,{forward:1,...controls});
    return h.mode==='listen';
  }
  return {g,patch,events,cross};
}

const kinds=['twig','dryGrass','looseStone','looseChain','looseGlass','looseBoard'];
test('Ausweichen bleibt leise. Schleichend hört es den Fehltritt nah, gehend weiter, laufend am weitesten.',()=>{
  for(const kind of kinds){
    const {events,cross,patch}=crossing(kind);
    assert.equal(cross(7,{crouch:true},1.45,.64),false,kind);
    assert.equal(events.length,0);
    assert.ok(cross(7,{crouch:true},1.45),kind);
    assert.equal(events.length,1);assert.equal(events[0].point,patch);
    const quiet=events[0].weight;
    assert.ok(!cross(21,{crouch:true},1.45),kind);
    assert.ok(cross(21,{},.6),kind);
    assert.equal(events.length,1);
    const walk=events[0].weight;
    assert.equal(cross(33,{},.6),kind==='looseChain'||kind==='twig',kind);
    assert.equal(cross(33,{run:true},.23),kind!=='dryGrass',kind);
    if(kind==='dryGrass')assert.ok(cross(29,{run:true},.23));
    assert.equal(events.length,1);
    assert.ok(quiet>0&&walk>quiet&&events[0].weight>walk,kind);
  }
});

test('Gras raschelt erst beim erneuten Durchqueren wieder. Gebrochene Zweige und verstreuter Kies bleiben still.',()=>{
  for(const kind of ['dryGrass','twig','looseStone']){
    const {g,patch,events}=crossing(kind);
    g.begin('explore');
    g.rustle(patch,false);
    assert.deepEqual(events,[]);
    g.advance(.34,{forward:1});
    assert.equal(events.length,1,kind);
    g.advance(.4,{forward:1});
    assert.equal(events.length,1,kind);
    g.advance(.72,{forward:-1});
    assert.equal(events.length,kind==='dryGrass'?2:1,kind);
  }
});

test('Neben dem schrägen Brett oder der Kette ist Platz. Der Jäger löst keinen Bodenalarm aus.',()=>{
  for(const kind of ['looseBoard','looseChain']){
    const {g,events,patch}=crossing(kind,Math.PI/4);
    g.rustle(patch,false);
    g.rustle({x:12,y:.75,z:10},true);
    g.rustle({x:12.21,y:0,z:10.21},true);
    assert.equal(events.length,0);
    g.rustle({x:12.21,y:0,z:9.79},true);
    g.rustle(patch,true);assert.equal(events.length,1);
    g.rustle({x:12.21,y:0,z:10.21},true);
    g.rustle(patch,true);assert.equal(events.length,2);
  }
});

test('Die Steine springen auseinander und bleiben still bis zur nächsten Runde.',()=>{
  const {g,events,patch,cross}=crossing('looseStone');
  const scene=new Group(),update=shingle(scene,g.space,[patch]);
  const pebble=()=>{update(g);const m=new Matrix4();scene.children[0].getMatrixAt(0,m);return m;};
  const start=pebble();cross(8,{},.6);g.advance(.4);
  const settled=pebble();assert.ok(settled.elements[12]>start.elements[12]+.1);
  g.advance(.74,{forward:-1});assert.equal(events.length,1);assert.ok(pebble().equals(settled));
  g.begin('explore');assert.ok(pebble().equals(start));
  g.advance(.23,{run:true,forward:1});assert.equal(events.length,1);
});
