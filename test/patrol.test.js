import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {Space} from '../src/space.js';
import {Game} from '../src/game.js';

const at=(x,z,y=0)=>new Vector3(x,y,z);
function night(level='hard',build=()=>{}){
  const s=new Space(),events=[];
  s.limits={x0:0,z0:0,x1:45,z1:45};build(s);
  const g=new Game(s,{reset(){},emit(cue){events.push(cue)}},()=>.72,{x:39,y:0,z:39,yaw:0,pitch:0});
  g.begin('story',level);g.phase='night';g.evening=0;g.night=1;
  const h=g.hunter;
  h.feet.set(20,0,12);h.yaw=Math.PI;h.setMuzzle();h.follow(g.spawn,'roam');
  return {g,h,s,events};
}

function walk(g,seconds){
  for(let i=0;i<Math.round(seconds*40);i++){g.time+=.025;g.hunter.approach(.025);}
}

const closet=()=>({kind:'closet',entry:at(20,20),eye:at(20,21,1.42),slit:at(20,20.8,1.42),yaw:0});

test('A lost sighting anchors a finite widening search, independent of the unseen turn',()=>{
  for(const [level,stops,radius] of [['easy',1,8],['normal',2,12],['hard',3,16]]){
    const paths=[];
    for(const x of [2,42]){
      const {g,h}=night(level);
      g.player.set(20,0,20);g.pose(0,{});h.sense(.8);
      assert.ok(h.visible);const mark=g.player.clone();
      g.player.set(x,0,38);g.crouching=true;g.pose(0,{});g.time+=.1;h.sense(.1);
      assert.ok(!h.visible&&h.target.equals(mark));
      const path=[];h.feet.copy(mark);
      for(let i=0;i<stops;i++){
        g.time+=3;h.chooseTrail();assert.equal(h.mode,'search');
        assert.ok(h.target.distanceTo(mark)<=radius&&h.target.distanceTo(h.feet)>3);
        path.push(h.target.clone());h.feet.copy(h.target);
      }
      h.chooseTrail();assert.equal(h.mode,'roam');paths.push(path);
    }
    assert.deepEqual(paths[0],paths[1]);
  }
});

test('A fresh decoy replaces the search centre; expiry is measured from hearing it, not arrival',()=>{
  const {g,h}=night();
  h.sighting(at(7,8));g.time=2;
  const noise=at(26,24),mark=noise.clone();h.hear(noise,90,3);noise.set(1,0,1);
  assert.equal(h.mode,'listen');assert.ok(h.target.equals(mark));
  h.feet.copy(mark);g.time=33;h.chooseTrail();
  assert.equal(h.mode,'search');assert.ok(h.target.distanceTo(mark)<=16);
  g.time=34;h.approach(.025);assert.equal(h.mode,'roam');
});

test('Only Hard returns to repeated visual contacts; one chase, a lure, old evidence and a flash do not teach it',()=>{
  for(const kind of ['easy','normal','hard','chase','lure','old','flash']){
    const {g,h}=night(kind==='easy'||kind==='normal'?kind:'hard');
    const spot=at(14,22);
    for(const time of kind==='chase'?[1,6,11]:[1,11]){
      g.time=time;
      if(kind==='lure')h.hear(spot,90,3);else h.sighting(spot);
    }
    if(kind==='flash')h.disable(6.5,true);
    g.time=kind==='old'?162:46;h.chooseTrail();
    assert.equal(h.mode,'roam');assert.equal(h.target.equals(spot),kind==='hard',kind);
    if(kind==='hard'){h.chooseTrail();assert.ok(!h.target.equals(spot));}
  }
});

test('A continuous chase back across the same path is not a second sighting',()=>{
  const {g,h}=night(),spot=at(14,22);
  for(let i=0;i<=100;i++){
    g.time=i*.25;h.sighting(at(14+Math.min(i,100-i)*.58,22));
  }
  g.time=65;h.chooseTrail();assert.ok(!h.target.equals(spot));
  g.time=68;h.sighting(spot);
  g.time=103;h.chooseTrail();assert.ok(h.target.equals(spot));
});

test('A search checks an empty nearby wardrobe once, then moves on',()=>{
  const den=closet(),{g,h,events}=night('hard',s=>s.hides.push(den));
  h.feet.set(14,0,20);h.hear(h.feet,30);walk(g,3);
  assert.equal(h.blind,den);assert.equal(h.mode,'search');
  walk(g,23);assert.equal(events.filter(s=>s==='sniff').length,2);
  assert.equal(h.proof,null);assert.ok(h.feet.distanceTo(den.entry)>3);
});

test('With no evidence the patrol crosses the woodland junctions instead of looping in the yard',()=>{
  const {g,h}=night('hard',s=>{
    s.limits.x1=205;
    const trail=Array.from({length:151},(_,i)=>[42+i,12]);
    s.woodsPaths=[trail,trail.slice(54,109).reverse()];
  });
  h.chooseTrail();
  let farthest=h.feet.x;
  for(let i=0;i<80;i++){walk(g,1);farthest=Math.max(farthest,h.feet.x);}
  assert.ok(farthest>150);
});

function circuit(level='hard'){
  const den=closet();
  den.entry=at(189,58);den.eye=at(189,59,1.42);
  const world=night(level,s=>{
    s.limits.x1=215;s.limits.z1=72;s.hides.push(den);
    s.block(65,0,12,66,3,50);
  });
  const {g,h}=world;
  h.feet.set(16,0,32);
  g.routes=[at(31,32),at(84,31),at(144,32),at(175,21),at(164,49),den.entry];
  g.player.set(130,0,4);g.pose(0,{});
  return world;
}

test('Cold patrols lean towards a sector after sustained quiet, never on the prep clock',()=>{
  for(const [level,quiet,long] of [['easy',90,210],['normal',60,150],['hard',35,95]]){
    for(const age of [0,quiet,long]){
      const {g,h}=circuit(level);
      g.time=210+age;g.survived=age;
      // A shorter leg west competes with a farther stop in the cold area.
      h.feet.set(75,0,32);g.routes=[at(31,32),at(144,32)];
      h.chooseTrail();
      assert.equal(h.mode,'roam');
      assert.ok(h.target.equals(g.routes[age===long?1:0]),`${level}: ${age}s`);
      assert.ok(!h.proof&&!h.visible);
    }
  }
});

test('A real lead or flash displaces late-night sector pressure',()=>{
  for(const cue of ['sound','sight','light','flash']){
    const {g,h}=circuit();g.time=480;g.survived=420;
    const origin=at(29,20);
    if(cue==='flash')h.disable(6.5,true);
    else if(cue==='sight')h.sighting(origin);
    else if(cue==='light')h.patrol.mark(g,origin);
    else{
      h.hear(origin,90,3);
      assert.ok(h.mode==='listen'&&h.target.equals(origin));
    }
    g.time+=33;g.survived+=33;h.chooseTrail();
    assert.ok(h.mode==='roam'&&h.target.equals(g.routes[0]),cue);
  }
});

test('Same sector, same footsteps: height, an occupied hide and unobserved movement give no steering',()=>{
  const paths=[];
  for(const hidden of [false,true]){
    const {g,h,s}=circuit();
    if(hidden){
      h.mode='away';g.hide(s.hides[0]);
    }else g.player.y=4;
    g.time=300;g.survived=240;h.chooseTrail();
    const samples=[],first=h.target.clone();
    for(let i=0;i<80;i++){
      // With no new observations, compare real navigation around a wall.
      if(!hidden)g.player.x=130+(i*5)%59;
      walk(g,1);
      samples.push([h.mode,h.feet.clone(),h.target.clone(),h.yaw]);
    }
    assert.ok(samples.some(([,p])=>p.z<12||p.z>50));
    assert.ok(samples.some(([,p])=>p.distanceTo(first)<1));
    assert.ok(samples.some(([,p])=>p.x>160));
    paths.push(samples);
  }
  assert.deepEqual(paths[0],paths[1]);
});

test('Leaving the old region does not redirect the next leg immediately',()=>{
  const {g,h}=circuit();g.time=320;g.survived=260;
  h.chooseTrail();const east=h.target.clone();
  g.player.set(10,0,30);
  walk(g,1);
  assert.ok(h.target.equals(east)&&h.feet.x>16);
  h.feet.copy(east);
  g.time+=28;h.chooseTrail();assert.ok(h.target.x>128);
  g.time+=44;h.chooseTrail();assert.ok(h.target.x<128);
});

test('Cold routes alternate approaches and keep an escape from the sector',()=>{
  const {g,h}=circuit();g.time=380;g.survived=320;
  h.feet.set(130,0,32);
  const stops=[];
  for(let i=0;i<6;i++){
    h.chooseTrail();stops.push(h.target.clone());
    h.feet.copy(h.target);g.time+=18;g.survived+=18;
  }
  assert.ok(stops.some(p=>p.x>128&&p.z<26)&&stops.some(p=>p.x>128&&p.z>44));
  assert.ok(stops.some(p=>p.x<128));
  for(let i=1;i<stops.length;i++)assert.ok(stops[i].distanceTo(stops[i-1])>6);
});

test('An unreachable stop and a new obstruction on a planned path both give way to another route',()=>{
  const divide=s=>s.block(14,0,0,14.2,3,45);
  for(const dynamic of [false,true]){
    const {g,h,s}=night('normal',dynamic?undefined:divide);
    h.feet.set(13,0,18);const blocked=at(20,18),free=at(3,23);
    g.routes=[blocked,free];h.chooseTrail();assert.ok(h.target.equals(blocked));
    walk(g,.1);if(dynamic)divide(s);
    walk(g,5);assert.ok(h.target.equals(free)&&h.feet.x<12);
  }
});

test('Changing direction behind cover cannot move an ambush or its gaze',()=>{
  const poses=[];
  for(const x of [3,36]){
    const den={...closet(),entry:at(x,36),eye:at(x,37,1.42)};
    const {g,h}=night('normal',s=>{
      s.hides.push(den);
      for(const z of [22,28,34])for(const u of [13,21])s.block(u-.4,0,z-.4,u+.4,8,z+.4).round=.42;
    });
    h.mode='away';g.hide(den);h.feet.set(17,0,25);h.setMuzzle();
    h.lastPlace.set(17,0,29);h.lastSeen=1;h.follow(h.lastPlace,'hunt');
    g.time=8;h.unwatched=1.3;h.sense(.1);assert.equal(h.mode,'slip');
    for(let i=0;i<160&&h.mode==='slip';i++)walk(g,.025);
    assert.equal(h.mode,'lurk');const before=h.stareAt.clone();
    for(let i=0;i<80;i++){g.time+=.025;h.lurk(.025);}
    assert.ok(!h.observed&&h.stareAt.equals(before));assert.equal(h.lastSeen,1);
    poses.push([h.feet,h.ambush.edge,h.stareAt,h.yaw]);
  }
  assert.deepEqual(poses[0],poses[1]);
});

test('The actual breakthrough supplies the hiding report and a flash or restart clears it',()=>{
  for(const reason of ['entry','breath','crack']){
    const den=closet(),{g,h}=night('normal',s=>s.hides.push(den));
    g.player.copy(den.entry);g.pose(0,{});
    if(reason!=='entry')h.mode='away';
    g.hide(den);
    if(reason!=='entry'){
      h.follow(g.spawn,'roam');h.hear(den.entry,31,3);
      if(reason==='breath')g.yaw+=1;
      for(let i=0;i<420&&!h.proof;i++)g.advance(.025,{hold:reason!=='breath'});
    }
    assert.equal(h.proof,den);assert.equal(h.proofReason,reason);
    if(reason==='entry')g.emerge();else if(reason==='crack')g.begin('story');else h.disable(6.5,true);
    assert.equal(h.proof,null);assert.equal(h.proofReason,null);
  }
});
