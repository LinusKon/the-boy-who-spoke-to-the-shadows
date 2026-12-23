import { places } from './atlas.js';
import { fetchAsset } from './assets.js';
import { makeScore, pressure } from './score.js';
import { strikes } from './tins.js';
import { impact } from './impacts.js';
import { station, smooth } from './rules.js';

const rand = (a, b) => a + Math.random() * (b - a);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const shores = [places.jetty, places.water, places.reed];
const beds = ['day', 'night', 'morning'];
// The first contact is the moving cover, the second its loose edge settling.
const cover = {
  closet: ['board', 'steel'], bed: ['cloth', 'flex'], crawl: ['gravel', 'cloth'],
  sheets: ['cloth', 'seam'], screen: ['flex', 'knock'], hay: ['hay', 'leaf'],
  corn: ['corn', 'leaf'], reed: ['water', 'corn']
};
const target = (param, value, time, glide = .065) => param.setTargetAtTime(value, time, glide);

function position(node, p) {
  node.positionX.value = p.x;
  node.positionY.value = p.y;
  node.positionZ.value = p.z;
}

async function file(name) {
  const response = await fetchAsset(`/sounds/${name}`);
  if (!response.ok) throw new Error(`Sound ${name}: ${response.status}`);
  return response;
}

// Very short, asymmetric wood-wall returns. Keep the direct signal intact for localization.
function reflections(ctx) {
  const ir = ctx.createBuffer(2, Math.ceil(.16 * ctx.sampleRate), ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);

    for (const ms of [9, 17, 26, 39, 53, 82, 108, 147]) {
      data[Math.round((ms + rand(0, 3)) * ctx.sampleRate / 1000)] += .32 * Math.exp(-ms / 74);
    }
  }
  return ir;
}

// The same thoughts are gasped on the run, said aloud, or barely breathed.
const shouted=new Set(['run','second','rush','trip','lookback','coming','gone','scared']);
const whispered=new Set(['still','noticed','scratched','deadwire','weak','thatwas']);

export async function makeSound(space) {
  const cuts = await (await file('cuts.json')).json();
  const bytes = new Map();
  const buffers = new Map();
  const loading = new Map();
  const active = new Set();
  const last = new Map();
  let mouth, rasp, ambience, lungs, shelter;
  const waveform = new Float32Array(1024);
  let ctx, master, limiter, ir, world, air, outdoor, reflection, roomSend, score, cues, music = 1;
  let loops = [], ear = null, paused = true, volume = 1, revision = 0, reel = null;
  let speechUntil = 0, tapeId = 0, innerId = 0, nextBreath, nextThroat, nextWind, nextBank, nextBird, held, foot, nextFlex, mixTick;
  let huntedUntil, nextPass, lastRange, lastMix, hush, wasUnder, nextPulse, lastLook, lastShock, nextStalk;

  // Only opening cues compete with graphics at startup. Decode at the first
  // gesture, then fetch night & dawn; leave cassette audio until first play.
  await Promise.all(['voice', 'sundown', 'contact', 'detail', 'day'].map(async key => {
    bytes.set(key, await (await file(`${key}.mp3`)).arrayBuffer());
  }));

  function decode(key) {
    if (buffers.has(key)) return buffers.get(key);
    if (!loading.has(key)) {
      const raw = bytes.get(key) || file(`${key}.mp3`).then(r => r.arrayBuffer());
      bytes.delete(key);
      loading.set(key, Promise.resolve(raw).then(b => ctx.decodeAudioData(b)).then(buffer => {
        buffers.set(key, buffer);
        loading.delete(key);
        return buffer;
      }));
    }
    return loading.get(key);
  }

  function gain(amount, out) {
    const node = ctx.createGain();
    node.gain.value = amount;
    if (out) node.connect(out);
    return node;
  }

  function lowpass(out) {
    const node = ctx.createBiquadFilter();
    node.type = 'lowpass';
    node.frequency.value = 19000;
    node.Q.value = -3;
    node.connect(out);
    return node;
  }

  function buses() {
    air = lowpass(limiter);
    world = gain(1, air);
    roomSend = gain(0, air);
    reflection = ctx.createConvolver();
    reflection.normalize = false;
    reflection.buffer = ir;
    reflection.connect(roomSend);
    world.connect(reflection);
    ambience = gain(1, air);
    outdoor = lowpass(ambience);
    score = gain(music, air);
    cues = makeScore(ctx, buffers, score);
  }

  function startBeds() {
    const current = revision;
    beds.forEach(async (key,i) => {
      const buffer = await decode(key);
      if (revision !== current) return;
      const src = ctx.createBufferSource();
      src.loop = true;
      src.buffer = buffer;
      const bus = gain(0, i < 2 ? outdoor : score);
      src.connect(bus);
      if(i===2){src.loopStart=1;src.loopEnd=19;}
      src.start(0,i===2?1:0);
      loops[i] = {src, level: bus.gain};
      mixTick = 0;
    });
  }

  function resume() {
    if (!ctx) {
      ctx = new AudioContext({latencyHint: 'interactive'});
      master = gain(volume, ctx.destination);
      limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -10;
      limiter.knee.value = 12;
      limiter.ratio.value = 6;
      limiter.attack.value = .003;
      limiter.release.value = .22;
      // Web Audio's compressor adds makeup gain and can overshoot on a
      // close snarl + simultaneous wooden impacts. Keep a clean linear
      // range, then ease into a bounded ceiling even at full volume.
      const ceiling = ctx.createWaveShaper();
      ceiling.curve = Float32Array.from({length:513}, (_, i) => {
        const x = i/256-1, over = Math.max(0, Math.abs(x)-.72);
        return x - Math.sign(x)*over*over/.56;
      });
      limiter.connect(gain(.8, ceiling));
      ceiling.connect(master);
      ir = reflections(ctx);
      lungs = gain(1, limiter);

      rasp = Float32Array.from({length:513}, (_, i) => Math.tanh(2.55*(i/256-1))*.81);
      mouth = ctx.createAnalyser();
      mouth.fftSize = waveform.length;
      buses();
      decode('voice');
      decode('memories');
      decode('contact');
      decode('detail');
      decode('sundown');
      for(const name of ['lintel','wire','nails'])decode(name);
      startBeds();
    }
    paused = false;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(volume, ctx.currentTime);
    return ctx.resume();
  }

  function pause() {
    paused = true;
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(0, ctx.currentTime);
    return ctx.suspend();
  }

  function reset() {
    revision++;
    tapeId++;
    ear = reel = shelter = null;
    speechUntil = 0;
    held = nextFlex = nextPass = nextStalk = huntedUntil = 0;
    lastLook = lastShock = -Infinity;
    lastRange = lastMix = 0;
    hush = wasUnder = false;
    foot = 1;
    mixTick = 0;
    nextBreath = .5;
    nextThroat = .1;
    nextPulse=0;
    nextWind = 2;
    nextBird = .6;
    nextBank = .2;
    last.clear();
    if (!ctx) return;
    for (const voice of active) {
      voice.bus.disconnect();
      for (const src of voice.sources) src.stop();
    }
    active.clear();
    loops.forEach(({src}) => src.stop());
    loops = [];
    // Discard tails too. A catch must never echo into a fresh run.
    reflection.disconnect();
    cues.reset();
    buses();
    startBeds();
  }

  function vary(key) {
    const spans = cuts[key][1];
    if (spans.length === 1) return spans[0];
    const previous = last.get(key);
    let i = Math.floor(Math.random() * (spans.length - (previous === undefined ? 0 : 1)));
    if (i >= previous) i++;
    last.set(key, i);
    return spans[i];
  }

  function acoustics(v, initial) {
    const p = (v.follow || v.brush) && ear?.monster || v.point;
    if (v.follow || v.brush || initial) position(v.pan, p);
    if (!ear) return;
    const d = distance(ear.eye, p);
    const hit = d > .7 ? space.ray(ear.eye, p) : 1;
    const muffled = hit < 1 && (1 - hit) * d > .1;
    const hz = muffled ? (v.answer ? 2300 : v.carry ? 1660 : 1040) : Math.max(2700, 18000 / (1 + .046*d));
    const amplitude = v.level * (muffled ? v.carry ? .72 : .49 : 1);
    if (initial) {
      v.bus.gain.value = amplitude;
      v.filter.frequency.value = hz;
    } else {
      target(v.bus.gain, amplitude, ctx.currentTime);
      target(v.filter.frequency, hz, ctx.currentTime);
    }
  }

  // The dry performance stays intact. Its thin double drifts behind it by
  // a few cents, passing the listener's other ear. A dropped recorder or
  // distant reply keeps both voices at the physical source.
  function double(bus, out, spatial, amount) {
    const now = ctx.currentTime;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = rand(1080, 1570);
    band.Q.value = .59;
    const delay = ctx.createDelay(.17);
    const lag = rand(.028, .056);
    delay.delayTime.setValueAtTime(lag, now);
    delay.delayTime.linearRampToValueAtTime(lag+.053, now+1.46);
    delay.delayTime.linearRampToValueAtTime(lag-.014, now+3.81);
    delay.delayTime.linearRampToValueAtTime(lag+.079, now+8.8);
    bus.connect(band).connect(delay);
    const wet = gain(amount, out);
    if (spatial) delay.connect(wet);
    else {
      const pan = ctx.createStereoPanner();
      const side = Math.random() < .5 ? -.82 : .82;
      pan.pan.setValueAtTime(side, now);
      pan.pan.linearRampToValueAtTime(-side, now+2.7);
      pan.pan.linearRampToValueAtTime(side, now+7.3);
      delay.connect(pan).connect(wet);
    }
  }

  // All layers of one physical event share a panner, obstruction and spreading
  // loss, but have independent recordings, rate and contact time.
  function play(point, level, layers, opts = {}) {
    let pending;
    for (const [key] of layers) {
      const bank = cuts[key][0];
      if (!buffers.has(bank)) (pending ??= new Set()).add(decode(bank));
    }
    if (pending) {
      const current = revision;
      const at = ctx.currentTime;
      if (point && !opts.follow) point = {x: point.x, y: point.y, z: point.z};
      Promise.all(pending).then(() => {
        if (current !== revision || (opts.tape && opts.tape !== tapeId) || (opts.inner && opts.inner !== innerId)) return;
        if (!opts.tape && !opts.speech && ctx.currentTime - at > .24) return;
        play(point, level, layers, opts);
      });
      return;
    }
    const bus = gain(level);
    const voice = {bus, level, sources: [], follow: opts.follow, brush: opts.brush, answer: opts.answer, breath: opts.breath, carry: opts.carry, hand:opts.hand};
    let travel = 0, output = opts.breath ? lungs : opts.dry ? limiter : world;
    if (point) {
      voice.point = {x: point.x, y: point.y + (opts.ground ? .09 : 0), z: point.z};
      const pan = voice.pan = ctx.createPanner();
      pan.panningModel = opts.spatial ? 'HRTF' : 'equalpower';
      pan.distanceModel = 'inverse';
      pan.refDistance = opts.carry ? 4 : opts.answer || opts.scare ? 3 : 1.65;
      pan.rolloffFactor = opts.answer || opts.carry ? .105 : .32;
      pan.connect(opts.nature ? ambience : world);
      output = voice.filter = lowpass(pan);
      acoustics(voice, true);
      if (ear) travel = Math.min(.37, distance(ear.eye, point)/343);
    } else if (opts.side) {
      const pan = ctx.createStereoPanner();
      pan.pan.value = opts.side;
      pan.connect(output);
      output = pan;
    }
    if (opts.low) {
      output = lowpass(output);
      output.frequency.value = opts.low;
    }
    if (opts.rasp) {
      const grit = ctx.createWaveShaper();
      grit.curve = rasp;
      bus.connect(grit).connect(output);
    } else {
      bus.connect(output);
    }
    if (opts.double) double(bus, output, !!point, opts.double);
    if (opts.tape) reel = voice;
    if (opts.inner) voice.inner = true;
    if (opts.follow) bus.connect(mouth);
    active.add(voice);
    const start = ctx.currentTime + travel;
    let input = bus;
    if (opts.duration) {
      input = gain(1, bus);
      if (opts.rise) {
        input.gain.setValueAtTime(.13, start);
        input.gain.linearRampToValueAtTime(1, start + opts.rise);
      }
      input.gain.setValueAtTime(1, start + opts.duration - (opts.release ?? .075));
      input.gain.linearRampToValueAtTime(0, start + opts.duration);
    }
    let remaining = layers.length;
    for (const [key, strength = 1, rate = 1, delay = 0] of layers) {
      const [offset, length] = opts.breath || vary(key);
      const src = ctx.createBufferSource();
      voice.sources.push(src);
      src.buffer = buffers.get(cuts[key][0]);
      src.playbackRate.value = rate;
      src.connect(strength === 1 ? input : gain(strength, input));
      src.onended = () => {
        if (--remaining) return;
        active.delete(voice);
        if (reel === voice) reel = null;
        bus.disconnect();
      };
      if(opts.speech){
        speechUntil = Math.max(speechUntil,start+delay+length/(1000*rate)+.1);
        mixTick = 0;
      }
      src.start(start + delay, offset / 1000, length / 1000);
      if (opts.duration) src.stop(start + opts.duration);
    }
  }

  function silence(voice) {
    active.delete(voice);
    const now = ctx.currentTime;
    voice.bus.gain.cancelScheduledValues(now);
    target(voice.bus.gain, 0, now, .009);
    for (const src of voice.sources) src.stop(now + .047);
  }

  function feet(point, {surface = 'grass', speed = 1, limb, crouch}, hunter) {
    const soft = surface === 'rug' || surface === 'hay';
    if (!hunter) {
      // No running loop: the game sends a contact only after actual travel.
      // The sole has one attack. High leaf friction trails it as the foot rolls.
      const pace = Math.min(1,speed/8.02);
      foot *= -1;
      const side = foot*rand(.06,.145);
      const weight = (crouch ? .097+.048*pace : .17+.235*pace)*rand(.82,1.12);
      const rate = rand(.88,1.025) + .075*pace;
      const step = surface === 'corn' ? 'grass' : surface === 'wood' && crouch ? 'tip' : surface;
      const layers = [[step,1,rate]];
      if (surface === 'forest') {
        layers.push(['leaf', rand(.19,.47), rand(.73,1.05), rand(.011,.057)*(1-.52*pace)]);
      }
      if (surface === 'wood' && ctx.currentTime >= nextFlex) {
        layers.push(['flex',rand(.168,.31),rand(.77,1.09),rand(.093,.26)]);
        nextFlex = ctx.currentTime + rand(1.58,3.41);
      }
      if (surface === 'corn' && Math.random() < .38+.24*pace) {
        play(null, weight*.42, [['corn',1,rand(.81,1.18)]], {side:-foot*rand(.41,.72)});
      }
      const strength = surface === 'rug' ? .68 : soft || surface === 'corn' ? .84 :
        surface === 'wood' || surface === 'water' ? 1.13 : 1;
      play(null, weight*strength, layers, {side});
      return;
    }
    if (ear && distance(ear.eye, point) > 68) return;
    const hard = surface === 'wood' || surface === 'tile';
    const pace = Math.min(1, speed / 5.7);
    const rear = limb.startsWith('H');
    const catchWeight = limb==='VR'?.58+.49*smooth(4,7,speed):.58;
    // The foreclaws meet the ground before the palm. The trailing pads carry
    // the load, scraping backwards at lift. One panner per animated paw.
    const layers = [[surface === 'corn' ? 'grass' : surface, hard ? .53 : .74, rand(.72, .91)],
      ['pad', rear ? 1 : catchWeight, rand(.78, 1.04), rear ? .003 : .022]];
    if (hard || surface === 'gravel') {
      layers.push(['talon', rear ? .38 : .67, rand(.8, 1.12)],
        [hard?'skitter':'talon', hard?.54+.22*pace:rear?.29:.51, rand(.8, 1.02), rand(.014, .028)]);
      if (rear && Math.random() < .49) layers.push(['drag', .37, rand(1, 1.42), .19 - .1*pace]);
    } else if (surface === 'forest' || surface === 'grass') {
      layers.push(['leaf', .31, rand(.71, .94), .047]);
    }
    play(point, (.54 + .33*pace) * (soft ? .74 : 1) * (hush ? .71 : 1), layers, {ground:true, spatial:true});
  }

  function tins(kind, point, rate) {
    if(kind==='bell'||kind==='mouse'){
      const layers=kind==='bell'?[['rim',.81,1.57],['rim',.42,1.64,.048],['rim',.34,1.57,.097]]:
        [['torch',.9,1.34],['rim',.62,.92,.024],['deck',.6,1.28,.21],['torch',.88,1.42,.34],['rim',.39,1.14,.46]];
      play(point,kind==='mouse'?.92:1,layers,{spatial:true,ground:kind!=='bell'});return;
    }
    if (kind === 'lure') {
      // A spring-driven wooden hammer, not the little bright loose rims
      // of the tripwire. Six strokes locked to the visible escapement.
      const layers = [];
      for (let i = 0; i < 6; i++) {
        const t = i*.17, pitch = rate*(i%2 ? .56 : .49);
        layers.push(['knock', .87, pitch*1.28, t], ['rim', .47, pitch, t+.006]);
        if (i < 5) layers.push(['torch', .31, 1.38*rate, t+.105]);
      }
      play(point, 1.02, layers, {spatial:true, scare:true, duration:.98});
      return;
    }
    const broken = kind === 'can';
    const layers = strikes[kind].map(([time, strength, pitch]) => ['rim', strength, rate * pitch, time]);
    if (broken) {
      layers.push(['chain', .43, rate], ['can', .75, rate, .074], ['pail', .32, 1.28, .23]);
    } else if (kind === 'place') {
      layers.push(['cloth', .48, .94], ['knock', .16, rate, .18]);
    }
    play(point, broken ? 1.12 : kind === 'brush' ? .61 : .43, layers, {ground:true, spatial:true, scare:broken});
  }

  function emit(kind, point, options = {}) {
    if (kind === 'stopTape' || kind === 'tape') {
      tapeId++;
      if (reel) silence(reel);
      reel = null;
    }
    if (kind==='quiet'||kind==='thought'||kind==='warning'||kind==='attack'||kind==='call'||kind==='tape') {
      // A deliberate action wins over the boy's thoughts, even if a
      // previous recording was still being decoded at the first gesture.
      innerId++;
      for(const voice of active)if(voice.inner)silence(voice);
      speechUntil=0; mixTick=0;
    }
    if (!ctx || paused || kind === 'stopTape' || kind === 'quiet') return;
    const rate = rand(.92, 1.07);
    switch (kind) {
      case 'wader':
        play(point,.58,[['water',.59,1.13,.45],['cloth',.87,.65,.53],
          ['cloth',.61,.71,1.13],['cloth',.32,.66,1.74]],{spatial:true,nature:true});
        break;
      case 'unseen':
        play(point,.64,[['wood',.57,rate*.93],['knock',.35,.76],['pad',.61,rate,.04],
          ['drop',.24,.85,.21],['lips',.16,.78,.327]],{spatial:true,ground:true});
        break;
      case 'step': case 'claw':
        feet(point, options, kind === 'claw');
        break;
      case 'flush':
        play(point, 1.55, [[kind, 1, rate]], {spatial:true, scare:true});
        break;
      case 'door':
        play(point, .77, [[options.open ? 'open' : 'close', 1, rate]], {spatial:true});
        break;
      case 'flicker': case 'burnout':
        play(null,kind==='burnout'?.60:.48,[[kind,1,rate]],{dry:true,side:.18});break;
      case 'change':
        play(null,.65,[['change']],{dry:true,hand:true,side:-.12});break;
      case 'telephone':
        play(point,.61,[['telephone']],{spatial:true});break;
      case 'deadLine':
        play(point,.96,[['deadLine']],{carry:true,spatial:true});break;
      case 'torch':
        play(null, .31, [['torch', 1, rate]], {dry:true});
        break;
      case 'hide': {
        mixTick = 0;
        // The entry determines the material even at a second exit, or
        // when caught before the listener's first update after a reset.
        if (options.enter) shelter = options.hide === 'hay' && space.material(point.x, point.z) === 'corn'
          ? cover.corn : cover[options.hide];
        const [contact, edge] = shelter ?? cover[options.hide];
        const slow = options.enter;
        if (!slow) shelter = null;
        play(null, .48*Math.sqrt(options.weight), [
          [contact, 1, rate*(slow ? .79 : 1.09)],
          [edge, .49, rate, slow ? .17 : .073]
        ], {side:slow ? -.21 : .21});
        break;
      }
      case 'sheet':
        play(point, .46, [['cloth', 1, .72*rate], ['cloth', .54, 1.1, .085]], {spatial:true});
        break;
      case 'pump':
        play(point, .49, [['swing', .89, .62*rate], ['chain', .38, .78, .66]], {spatial:true});
        break;
      case 'pail': case 'swing': case 'glass': case 'board': case 'branch': case 'chain':
        play(point, .71, [[kind, 1, rate]], {spatial:true});
        break;
      case 'pickup':
        play(null, .36, [['cloth', .74, rate], ['deck', .45, 1.26, .044]]);
        break;
      case 'place':
        if (point.kind === 'can') tins(kind, point, rate);
        else if (point.kind === 'drop') {
          play(point, .66, [['board', .67, .68*rate], ['chain', 1.2, .92, .09],
            ['knock', 1, .61, .46], ['flex', .47, .73, .52]], {spatial:true});
        } else if (point.kind === 'lure') {
          play(point, .58, [['swing', .58, 1.42], ['torch', .66, 1.32, .07], ['torch', .71, 1.18, .19],
            ['torch', .74, rate, .33], ['knock', .67, 1.31, .49]], {spatial:true});
        } else play(point, .43, [['cloth', .8, .94], ['knock', .55, rate, .18], ['torch', .68, .83, .29]]);
        break;
      case 'drop':
        play(point, 1.27, [['chain', 1.45, 1.27*rate], ['drag', .58, 1.24, .054],
          ['knock', 1, .52*rate, .30], ['slam', .91, .79, .303], ['pad', .86, .59, .31],
          ['branch', .63, .84, .347], ['chain', 1.43, .83, .42]], {spatial:true, scare:true});
        break;
      case 'reed':
        play(null, .63, [['corn', .72, rate], ['branch', .88, 1.46, .127],
          ['knock', .46, 1.56, .22], ['cloth', .42, .83, .35]], {side:.34});
        break;
      case 'dive':
        mixTick = 0;
        play(null, .58, options.under
          ? [['water', 1, .74], ['lap', .47, 1.73], ['drop', .64, .65, .096]]
          : [['water', .78, 1.18], ['drop', .52, rate, .14], ['drop', .33, 1.43, .37]]);
        break;
      case 'paper':
        play(null,.43,[['paper',1,rate]],{dry:true});
        break;
      case 'snare':
        play(point,.98,[['cloth',.82,rate],['branch',.63,.86,.11],['drag',.55,1.07,.16],
          ['seam',.56,1.17,.52],['talon',.61,.77,.65],['flex',.69,.77,1.09],
          ['branch',.85,.68,1.55],['skitter',.74,.89,1.62]],{spatial:true});
        break;
      case 'flour':
        play(point,1.38,[['pad',.84,.59],['cloth',.57,.88,.08],['hay',.9,.58,.13],['gust',.32,1.91,.14]],{spatial:true});
        break;
      case 'slam': case 'pound': case 'splinter':
      case 'key': case 'cabinet': case 'reload': case 'eject': case 'chamber':
      case 'latch': case 'click': case 'fire': case 'pellets':
        impact(kind, point, options, rate, play);
        break;
      case 'looseStone': case 'looseBoard': case 'looseGlass': case 'looseChain': {
        // Grit compresses with the sole, then a loose chip skips away.
        const steps = kind==='looseStone' ? [['gravel',.84,.86*rate],['stone',.76,rate,.018],
          ['gravel',.47,1.19*rate,.078],['stone',.41,1.22*rate,.168]] :
          kind==='looseBoard' ? [['board',1,rate],['flex',.58,.79,.168]] :
          kind==='looseGlass' ? [['shard',1,rate],['shard',.41,1.07,.164]] :
          [['chain',1,rate],['chain',.32,1.38,.37]];
        play(point,.91*options.weight,steps,{spatial:true,ground:true});
        break;
      }
      case 'dryGrass':
        // The ankle brushes dry blades before the stalks sweep back.
        play(point,.86*options.weight,[['leaf',.54,rate],['corn',.94,.91*rate,.023],
          ['leaf',.37,.82*rate,.239]],{spatial:true,ground:true});
        break;
      case 'twig':
        play(point,.84*options.weight,[['branch',1,rate],['knock',.29,1.75,.04]],{spatial:true,ground:true});
        break;
      case 'looseTin':
        play(point,.84*options.weight,
          [['rim',.92,.87],['can',.31,rate],['rim',.52,.84,.173],['rim',.33,.86,.342]],
          {spatial:true,ground:true});
        break;
      case 'brush': case 'can': case 'lure': case 'bell': case 'mouse':
        tins(kind, point, rate);
        break;
      case 'flash':
        play(point, 1.3, [['flash', 1, rate], ['knock', .8, .51]], {spatial:true});
        break;
      case 'shadow':
        play(point, .74, [['shadow', 1, rate]], {spatial:true});
        break;
      case 'arrival':
        // Keep the brush at the point of entry when the animal moves on.
        nextPass = ctx.currentTime + 2.6;
        nextThroat = 1.56;
        mixTick = 0;
        play(point, 1.19, [['corn', .79, .62], ['branch', .84, .73*rate, .112],
          ['shadow', .91, .68*rate, .19], ['drag', .6, .51, .58]], {spatial:true, carry:true, ground:true});
        break;
      case 'padlock':
        play(point,.78,[['chain',.79,1.61],['steel',.81,.64,.083],['panel',.54,1.52,.091],
          ['torch',.56,.93,.23],['steel',.67,.72,.308],['chain',.86,1.29,.35]],{spatial:true});
        break;
      case 'knuckle':
        play(point,.54,[['knock',.78,.79],['knock',.55,.72,.15],['knock',.6,.88,.46]],{spatial:true});
        break;
      case 'pry':
        play(point,1,[['panel',1.07,rate],['talon',.72,.79,.032],['steel',.72,.57,.111],
          ['flex',.88,.91,.18],['seam',.63,.73,.28]],{spatial:true,scare:true});
        break;
      case 'rip':
        play(point,1.08,[['steel',.81,1.32],['branch',.67,1.11,.008],['glass',.28,.52,.045],
          ['drag',.76,1.42,.099],['slam',.76,1.01,.425],['panel',.6,.81,.43]],{spatial:true,scare:true});
        break;
      case 'body': {
        const s=options.surface,hard=s==='wood'||s==='rug'||s==='tile';
        const bed=hard?'board':s==='corn'?'grass':s;
        play(point,1.04,[['panel',hard?.94:.71,hard?.65:.78],['pad',1,.61,.008],
          [bed,.86,.69,.014],['drag',.51,1.15,.04],[hard?'talon':'gravel',.47,rate,.16]],
          {spatial:true,carry:true,ground:true});
        nextThroat=1.76;
        play(point,.63,[['lips',.67,.78],['gasp',.95,.61,.04]],{spatial:true,follow:true,rasp:true});
        break;
      }
      case 'bite':
        for(const voice of active)if(voice.follow||voice.breath)silence(voice);
        play(null,1.11,options.under
          ? [['sink',1.43,.83],['water',1.31,.74,.005],['lips',.96,.61,.043],['drop',.64,.77,.13]]
          : [['knock',1.08,1.4],['branch',.71,1.24,.007],['panel',1.44,.69,.01],['lips',.82,.62,.053],['drag',.39,.76,.06]],
          {dry:true,duration:.55,low:options.under?1730:0});
        break;
      case 'wound': case 'kill': case 'recognize': case 'attack': case 'sniff': {
        // The tracker can notice us mid-inhale. One throat, not a chorus;
        // the child's distant answer is a separate, intelligible cue.
        for (const voice of active) if (voice.follow && !voice.answer) silence(voice);
        if (kind === 'kill') {
          mixTick = 0;
          // Freeze the final intake at the fallen body. The tracker can
          // withdraw its moving head immediately after the killing shot.
          play(point, .87, [['lips', .72, .66, .093], ['breath', .93, .69, .24],
            ['chatter', .43, .58, .59], ['relief', .42, .57, 1.14]], {spatial:true, carry:true, rasp:true});
          play(point, .97, [['drag', .55, .72, .36], ['pad', .94, .64, .808],
            ['panel', .88, .78, .85], ['cloth', .84, .64, .874], ['talon', .48, .63, 1.03]],
            {spatial:true, ground:true, carry:true});
          break;
        }
        if (kind === 'wound') {
          nextThroat=4.41;
          play(point,1.26,[['chatter',.42,.83,.259],['wail',1,.97,.634]],
            {spatial:true,carry:true,rasp:true});
          break;
        }
        if (kind === 'sniff') {
          nextThroat = 2.72;
          const layers=options.second?[['lips',.64,.78],['breath',.95,.75,.09],['chatter',.31,.86,1.44]]:
            [['breath',1,1.12],['drag',.12,.71,.068]];
          if(!options.second&&ear?.game.hunter.blind?.kind==='closet')
            play(ear.game.hunter.blind.entry,.43,[['seam',1,.87,.56]],{spatial:true});
          play(point,.89,layers,{follow:true,spatial:true,rasp:true,duration:options.second?1.94:1.26});
          break;
        }
        if(kind==='attack'){
          // A caught player's ears are already inside the strike. Never let
          // panner flight time, occlusion or the chase score blunt the cut.
          for(const v of active)if(v.breath||v.hand)silence(v);
          target(score.gain,0,ctx.currentTime,.006);
          target(world.gain,.07,ctx.currentTime,.012);
          // At the surface the splash breaks first; the submerged ear
          // hears the following pull through water, not a wooden door.
          if (options.under) {
            play(null,1.32,[['water',1.26,1.11],['water',.89,.67,.052],['drop',.76,.61,.17]],{dry:true});
            play(null,1.06,[['grab'],['lap',.73,1.57,.058]],{dry:true,low:1180,duration:.76});
          } else {
            const layers = [['grab'],['sink',1,1,.405]];
            if (options.kind) {
              const [contact, edge] = shelter ?? cover[options.kind];
              layers.push([contact,1.15,.89],[edge,.84,.71,.047]);
            }
            play(null,1.04,layers,{dry:true});
          }
          if(music)play(null,1.32*music,[['highBow'],['lowBow',1.08,1,.405]],{dry:true});
          play(null,1.12,[['lunge',.87,1.16],['lips',.48,.71],['cry',.49,.87,.32],['chatter',.34,.72,.05]],
            {dry:true,side:.16,rasp:true,duration:1.47});
          break;
        }
        // Only the tracker establishes a new identification. A search, a
        // blind inspection and the instant before a grab never enter here.
        const far = ear && distance(ear.eye, point) > 20;
        const duration = far ? 2.54 : 1.53;
        nextThroat = duration + .22;
        play(point,1.18,[['wail',1,rate*(far?.93:1.08)]],
          {follow:true,spatial:true,carry:true,rasp:true,duration,rise:far?.49:.31,release:.47});
        break;
      }
      case 'dawn':
        play(null, .53, [['gust', .58, .9], ['chirp', .78, 1.02, .24], ['chirp', .55, .96, 3.86]]);
        break;
      case 'thought':{
        const id=options.id;
        const urgent=shouted.has(id),whisper=whispered.has(id)||id.startsWith('hint_');
        play(null,whisper?.63:urgent?.98:.87,[['mind.'+id]],
          {inner:innerId,dry:true,speech:true,double:id==='letter'?.155:urgent?.21:.062});
        break;
      }
      case 'warning':
        play(null, .85, [['warning']], {inner:innerId,dry:true, speech:true, double:.14});
        break;
      case 'call':
        play(null, .95, [[options.line]], {inner:innerId,dry:true, speech:true, double:.24});
        break;
      // His own voice, from the other side of a door.
      case 'mimic':
        play(point,1.12,[[options.line],[options.line,.3,.84,.046]],
          {follow:options.line==='out',spatial:true,answer:true,speech:true,double:.43});
        break;
      case 'answer': {
        const near=ear&&distance(ear.eye,point)<9.5;
        play(point, near?.86:1.35, [[options.line||(near?'near':'answer')]], {follow:options.follow !== false, spatial:true, answer:true, speech:true, double:.33});
        break;
      }
      // Four nails find an edge, one after another, and settle on it.
      case 'nails':
        play(point,.62,[['talon',.8,.86],['talon',.64,.95,.104],['talon',.7,.82,.217],['talon',.5,1.03,.291],
          ['drag',.3,.62,.42],['lips',.2,.66,.71]],{spatial:true});
        break;
      case 'tape':
        play(options.handheld ? null : point, .74, [[options.id]], {tape:tapeId, spatial:true, double:.26});
        mixTick = 0;
        break;
    }
  }

  // A real closing distance matters even before the tracker has a line of
  // sight. The displaced brush stays put; the next sound is further along.
  function approach(s, now) {
    const {eye, monster, forward} = s;
    const range = distance(eye, monster);
    const closing = lastRange && now > lastMix ? (lastRange-range)/(now-lastMix) : 0;
    lastRange = range;
    lastMix = now;
    const near = smooth(44, 5, range);
    const coming = smooth(.45, 5.8, closing) * smooth(.2, 2.9, s.speed);
    if (!s.hide && now >= nextPass && near && range > 5 && coming > .06) {
      const feet = s.game.hunter.feet;
      const ground = space.surface(feet.x, feet.y, feet.z);
      const dot = (monster.x-eye.x)*forward.x+(monster.z-eye.z)*forward.z;
      if ((ground === 'forest' || ground === 'grass') && (dot < .73*range || space.ray(eye, monster) < 1)) {
        const strength = .54 + .47*near + .21*coming;
        play(s.game.hunter.feet, strength, [['hay', .76, rand(.64, .96)],
          ['branch', .79, rand(.63, .89), rand(.04, .18)], ['drag', .58, .61, .19]],
          {ground:true, spatial:true, carry:true});
        nextPass = now + rand(3.7, 6.2);
      }
    }
    return Math.max(s.tension, near*(.52+.48*coming));
  }

  function mix(s) {
    const now = ctx.currentTime;
    const g = s.game;
    const water = g.under;
    const hidden = s.hide === 'closet' || s.hide === 'hay' || s.hide === 'crawl';
    const talking = now < speechUntil;
    const duck = talking ? .29 : reel ? .38 : 1;
    // A spoken line can begin halfway through an exhalation.
    target(lungs.gain, duck, now, duck<1?.035:.31);
    const insulate = s.room ? .43 : 1;
    const returning = g.phase === 'morning' || g.phase === 'dawn' || g.frozen && g.time > station.end + 4;
    const sunset = g.phase === 'sunset' && !g.frozen;
    const still = sunset ? smooth(3.6,1.3,g.evening) : 0;
    const night = g.phase === 'night';
    const danger = night && s.monster ? approach(s, now) : 0;
    const hunt = night && g.hunter.mode === 'hunt' && !g.hunter.stun;
    if (hunt || danger > .56) huntedUntil = now+5.7;
    const quiet = night && !!s.hide;
    const ending = g.phase === 'caught' || g.phase === 'slain';
    const drop = quiet && (now < huntedUntil || s.holding);
    // Auditory exclusion at the end of a chase. It is never a proximity
    // warning for an unseen stalker behind a wall. Claws remain positioned;
    // dry pulse, breath and both strikes bypass the narrowing world mix.
    const clear=night&&s.monster&&lastRange<42&&space.ray(s.eye,s.monster)>.992;
    const near=pressure(g.hunter,lastRange,clear);
    const close=hunt&&!quiet&&clear?smooth(5.4,2.18,lastRange):0;
    // A bow speaks on a sudden visual encounter, never on a hidden approach.
    // An uninterrupted chase or wiggling a door cannot retrigger the sting.
    if(clear&&near&&!quiet&&
      (s.monster.x-s.eye.x)*s.forward.x+(s.monster.z-s.eye.z)*s.forward.z+
      (s.monster.y-s.eye.y)*s.forward.y>.87*lastRange){
      if(music&&hunt&&lastRange>=2.8&&lastRange<8.2&&now-lastLook>2.5&&now-lastShock>15){
        lastShock=now;
        play(null,.69*music,[['highBow',1,.964]],{dry:true,duration:.81});
      }
      lastLook=now;
    }
    target(world.gain,g.phase==='caught'?.07:1-.88*close,now,close?.046:.153);
    if ((quiet && !hush) || ending) {
      for (const v of active) if (v.breath) silence(v);
      nextBreath = 1.86;
    }
    hush = quiet;
    target(air.frequency, water ? 780-1200*g.dip : hidden ? 3270 : 19000, now, water?.026:.062);
    target(outdoor.frequency, s.room ? 1360 : 17400, now, .23);
    target(roomSend.gain, s.room ? .62 : .063, now, .14);
    // In cover, take away only the beds and the child’s breath. At the bottom
    // the dip a claw or a sniff on the other side of the door is still real.
    target(ambience.gain, ending ? .03 : drop ? .043 : quiet ? .21 : (1-still)*(1-.82*close), now, quiet||ending?.045:.21);
    const bed = ending ? 0 : drop ? .014 : quiet ? .093 : water ? .33 : hidden ? .68 : 1-.985*close;
    target(score.gain, music*duck*bed, now, quiet||ending?.029:talking||hunt?.048:.23);
    cues.update(s,near,hunt);
    if (loops[0]) target(loops[0].level, (1-s.night)*.44*duck*insulate, now, .72);
    if (loops[1]) target(loops[1].level, s.night*.22*duck*insulate, now, .72);
    if (loops[2]) target(loops[2].level, returning ? .116*(1-s.night) : 0, now, .88);

    for (const v of active) if (v.pan) acoustics(v, false);
  }

  function nature(dt, s) {
    const {eye} = s;
    if (hush || s.game.phase === 'caught' || s.game.phase === 'slain' || s.game.evening > 0 && s.game.evening < 4) return;
    nextBank -= dt;
    if (nextBank <= 0) {
      let nearest = null, range = 30;
      for (const place of shores) {
        const d = Math.hypot(place.x-eye.x, place.z-eye.z);
        if (d < range) { nearest = place; range = d; }
      }
      if (nearest) {
        const p = {x:nearest.x+rand(-4,4), y:.28, z:nearest.z+rand(-4,4)};
        play(p, .49, [['lap', 1, rand(.86, 1.16)]], {nature:true});
      }
      nextBank = rand(2.41, 4.3);
    }
    nextBird -= dt;
    nextWind -= dt;
    if (nextBird > 0 && nextWind > 0) return;
    const wind = nextWind <= 0;
    const angle = rand(0, 2*Math.PI), radius = rand(7, 18);
    const p = {x:eye.x+radius*Math.cos(angle), y:wind ? 6 : 3, z:eye.z+radius*Math.sin(angle)};
    const key = wind ? 'gust' : Math.random() < s.night ? 'frogs' : 'chirp';
    play(p, (wind ? .36 : .45) * (reel ? .42 : 1), [[key, 1, rand(.89, 1.08)]], {nature:true});
    if (wind) nextWind = rand(4.78, 10.61);
    else nextBird = rand(6.8, 15.2);
  }

  function breathing(dt, s) {
    const g = s.game;
    if (g.phase !== 'sunset' && g.phase !== 'night') return;
    const tube = g.under && g.tube;
    // Not another set of footsteps. It comes through as he stops to
    // listen and, unlike his lungs, he cannot hold it still.
    nextPulse -= dt;
    if (g.night > .78 && g.speed < 4 && nextPulse <= 0) {
      const effort = Math.max(smooth(.55,.94,s.exertion), .6*smooth(.69,1,s.tension));
      if (effort > .03) {
        play(null, .25*(1-smooth(.5,4,g.speed))*effort,
          [['pulse',1,.97+.13*effort]], {dry:true});
        nextPulse = (.76-.35*effort)*rand(.96,1.04);
      }
    }
    if (s.holding || g.under && !tube) {
      if (!held) for (const voice of active) if (voice.breath) silence(voice);
      held += dt;
      return;
    }
    if (!buffers.has('voice')) return;
    const need = tube ? 0 : Math.min(1,held/8);
    if (held) { nextBreath = need > .12 ? 0 : .35; held = 0; }
    nextBreath -= dt;
    if (nextBreath > 0) return;

    const sprint = g.run && g.speed > 2.3;
    const load = s.exertion, fear = s.tension;
    let key, level, rest = 0;
    if (need > .12) {
      key = need > .46 ? 'inhale' : 'recover'; level = .08+.36*need;
    } else if (hush || tube) {
      key = 'settled'; level = tube ? .074 : .045+.048*load;
      rest = rand(.4,1.36);
    } else if (sprint && load > .36) {
      key = load+.14*fear > .72 ? 'pant' : 'winded'; level = .026+.116*load+.089*fear;
      rest = rand(.07,.31);
    } else if (!sprint && load > .27) {
      key = 'recover'; level = .057+.184*load+.05*fear;
    } else if (fear > .24 || load > .1 && !sprint) {
      key = fear > .74 ? 'winded' : 'settled'; level = .036+.102*fear+.077*load;
    } else return;

    // The pause belongs to this performance, not the first take in the
    // bank. Keep an intake and its release together, in the centre.
    const span = vary(key), rate = rand(.981,1.019);
    play(null, level, [[key,1,rate]], {breath:span});
    nextBreath = span[1]/(1000*rate) + rest;
  }

  function update(dt, s) {
    if (!ctx || paused) return;
    ear = s;
    const listener = ctx.listener, { eye, forward, up } = s;
    if (listener.positionX) {
      position(listener, eye);
      listener.forwardX.value = forward.x;
      listener.forwardY.value = forward.y;
      listener.forwardZ.value = forward.z;
      listener.upX.value = up.x;
      listener.upY.value = up.y;
      listener.upZ.value = up.z;
    } else {
      // Firefox exposes AudioParams on panners, but methods on the listener.
      listener.setPosition(eye.x, eye.y, eye.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
    mixTick -= dt;
    if (mixTick <= 0 || wasUnder !== s.game.under || hush !== (s.game.phase === 'night' && !!s.hide)) {
      mix(s);
      wasUnder = s.game.under;
      mixTick = .075;
    }
    breathing(dt, s);
    // A shoulder parts stalks even between paw plants. Advance by actual
    // travel, not animation speed; its panner follows the body, not the jaw bus.
    const h = s.game.hunter;
    if (s.monster && s.game.phase === 'night' && h.moved > 0 && !h.ambush && h.mode !== 'slip') {
      nextStalk -= h.moved;
      if (nextStalk <= 0) {
        const p = h.feet;
        if (space.material(p.x,p.z) === 'corn' && distance(s.eye,p) < 44) {
          play(s.monster,.54+.37*smooth(.5,6,h.speed),[['corn',1,rand(.71,1.06)]],
            {brush:true,spatial:true});
          nextStalk = rand(1.24,2.04);
        } else nextStalk = .31;
      }
    }
    nextThroat -= dt;
    if (s.game.phase === 'night' && s.monster && s.game.hunter.sniff<0 && nextThroat <= 0) {
      const range = distance(s.eye, s.monster);
      const moving = !hush && s.speed > 3.5;
      const charging = moving && s.game.hunter.mode === 'hunt';
      if (range < (hush ? 10 : moving ? 41 : 29)) {
        const growl = !hush && s.alert > .62 && Math.random() < .21;
        const key = growl ? 'snarl' : charging ? 'chase' : 'breath';
        const level = (hush ? .38 : .62 + .23*s.alert) * (ctx.currentTime < speechUntil ? .52 : 1);
        play(s.monster, level, [[key, 1, rand(.81, 1.03)]],
          {follow:true, spatial:true, carry:moving, rasp:true});
        nextThroat = growl ? 2.47 : charging ? rand(.87, 1.29) : hush ? rand(3.1, 5.2) : rand(2.4, 3.91);
      }
    }
    nature(dt, s);
  }

  reset();
  // Dry mouth bus only: neither distance nor volume changes the animation.
  // Contact sounds, footsteps and the listener’s own voice never enter it.
  function jaw() {
    if (!mouth) return 0;
    mouth.getFloatTimeDomainData(waveform);
    let energy = 0;
    for (let i = 0; i < waveform.length; i += 4) energy += waveform[i] * waveform[i];
    return Math.min(1, Math.sqrt(energy / (waveform.length / 4)) * 8.5);
  }

  return {resume, pause, reset, update, emit, jaw, get lungs(){return lungs;}, music(value) {
    music = value;
    mixTick = 0;
    if (ctx && paused) score.gain.setValueAtTime(value, ctx.currentTime);
  }, volume(value) {
    volume = Math.min(1, Math.max(0, value));
    if (ctx && !paused) target(master.gain, volume, ctx.currentTime, .024);
  }};
}
