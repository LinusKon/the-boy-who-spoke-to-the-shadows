import { places } from './atlas.js';
import { fetchAsset } from './assets.js';
import { makeScore, pressure } from './score.js';
import { impact } from './impacts.js';
import { mains, station, smooth } from './rules.js';

const rand = (a, b) => a + Math.random() * (b - a);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const shores = [places.jetty, places.water, places.reed];
// Swamp, meadow and two kinds of crickets, each a long recording. See weave().
const beds = ['air.marsh', 'air.field', 'air.crickets', 'air.dusk'];
const OVERLAP = 1.6, HUM = 1.3;
const rise = Float32Array.from({length:33}, (_, i) => Math.sin(Math.PI*i/64));
const fall = rise.toReversed();
// The way in, the way out.
const cover = {
  closet: ['wardrobe', 'emerge'], bed: ['blanket', 'blanket'], crawl: ['dirtin', 'dirtout'],
  sheets: ['laundry', 'laundry'], screen: ['panels', 'panels'], hay: ['strawin', 'strawout'],
  corn: ['cornin', 'cornout'], reed: ['reedin', 'reedout']
};
// The reels keep the recorded difference between gaits. One level each for his soles and its paws.
const SOLE = .78, PAW = 1.15;
// One recording each: key, level, how it carries.
const things = {
  sheet: ['laundry', .5, {spatial:true}], pump: ['windpump', .4, {spatial:true}], pail: ['bucket', .9, {spatial:true}],
  swing: ['ropeswing', .8, {spatial:true}], branch: ['bough', .9, {spatial:true}], chain: ['links', .8, {spatial:true}],
  board: ['tread', 1.05, {spatial:true}], brush: ['canstouch', 1.1, {spatial:true, ground:true, scare:false}],
  can: ['cansfall', 1.75, {spatial:true, ground:true, scare:true}], bell: ['jingle', 1.6, {spatial:true}],
  mouse: ['tinmouse', 1.2, {spatial:true, ground:true}], flash: ['flashcube', 1.75, {spatial:true}]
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

// Asymmetric returns from wooden walls, then the short, darkening tail of a furnished room. The recordings
// themselves are dry. The direct signal stays intact for localization.
function reflections(ctx) {
  const rate = ctx.sampleRate, ir = ctx.createBuffer(2, Math.ceil(.44 * rate), rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = ir.getChannelData(ch);
    let dark = 0;
    for (let i = Math.round(.011 * rate); i < data.length; i++) {
      const t = i / rate;
      dark += (.46 - .82 * t) * (rand(-1, 1) - dark);
      data[i] = .021 * dark * Math.exp(-t / .068);
    }
    for (const ms of [9, 17, 26, 39, 53, 82, 108, 147]) {
      data[Math.round((ms + rand(0, 3)) * rate / 1000)] += .32 * Math.exp(-ms / 74);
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
  let woven = [], motors = [], morning, powered = 0, ear = null, paused = true, volume = 1, revision = 0, reel = null;
  let speechUntil = 0, tapeId = 0, innerId = 0, nextBreath, nextThroat, nextWind, nextBank, nextBird, nextFar, nextCreak, held, foot, mixTick;
  let huntedUntil, nextPass, lastRange, lastMix, hush, wasUnder, nextPulse, lastLook, lastShock, nextStalk;

  // Only opening cues compete with graphics at startup. The rest follows the
  // first gesture; leave cassette audio until first play.
  await Promise.all(['voice', 'sundown', 'steps', 'house'].map(async key => {
    bytes.set(key, await (await file(`${key}.mp3`)).arrayBuffer());
  }));

  function decode(key) {
    if (buffers.has(key)) return Promise.resolve(buffers.get(key));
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
    woven = beds.map(key => ({key, bus: gain(0, outdoor), until: 0}));
    decode('morning').then(buffer => {
      if (revision !== current) return;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true; src.loopStart = 1; src.loopEnd = 19;
      const bus = gain(0, score);
      src.connect(bus);
      src.start(0, 1);
      morning = {src, level: bus.gain};
      mixTick = 0;
    });
    // The refrigerators hang on the same circuit as the lamps.
    decode('air').then(buffer => {
      if (revision !== current) return;
      const [offset, length] = cuts['air.icebox'][1][0];
      motors = space.motors.map(point => {
        const bus = gain(0), pan = ctx.createPanner(), filter = lowpass(pan), src = ctx.createBufferSource();
        pan.refDistance = 1.1; pan.rolloffFactor = .8;
        pan.connect(world);
        bus.connect(filter);
        src.buffer = buffer;
        src.loop = true; src.loopStart = offset/1000; src.loopEnd = (offset+length)/1000;
        src.connect(bus);
        src.start(0, rand(offset, offset+length)/1000);
        position(pan, point);
        const voice = {bus, pan, filter, point, level: 0, sources: [src], speed: src.playbackRate};
        active.add(voice);
        return voice;
      });
    });
  }

  // No loop to recognize: every bed is a chain of overlapping stretches from random places in its recording.
  function weave() {
    if (!buffers.has('air')) return;
    const now = ctx.currentTime;
    for (const bed of woven) {
      if (now + .4 < bed.until - OVERLAP) continue;
      const [offset, length] = cuts[bed.key][1][0].map(ms => ms/1000);
      const span = Math.min(length, rand(6, 9.5)), start = Math.max(now, bed.until - OVERLAP);
      const src = ctx.createBufferSource(), fade = gain(0, bed.bus);
      src.buffer = buffers.get('air');
      src.connect(fade);
      fade.gain.setValueCurveAtTime(rise, start, OVERLAP);
      fade.gain.setValueCurveAtTime(fall, start+span-OVERLAP, OVERLAP);
      src.start(start, offset+rand(0, length-span), span);
      src.onended = () => fade.disconnect();
      bed.until = start+span;
    }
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
      decode('steps');
      decode('memories');
      for(const name of ['house','hands','traps','throat','brush','wild','paws','floor','detail','sundown'])decode(name);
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
    held = nextPass = nextStalk = huntedUntil = 0;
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
    nextCreak = 9;
    nextFar = 34;
    last.clear();
    if (!ctx) return;
    for (const voice of active) {
      voice.bus.disconnect();
      for (const src of voice.sources) src.stop();
    }
    active.clear();
    morning?.src.stop();
    morning = null;
    powered = 0;
    motors = [];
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
    if (v.speed && d > 26) return void target(v.bus.gain, 0, ctx.currentTime);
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
    const voice = {bus, level, sources: [], follow: opts.follow, brush: opts.brush, answer: opts.answer, breath: opts.breath, carry: opts.carry, hand:opts.hand, pen:opts.pen};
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

  // One take per contact: a gait on a ground, never the same take twice running. The
  // game sends a contact only after actual travel; water and corn slow a run to 4.3 m/s.
  function feet(point, {surface = 'grass', speed = 1, limb, crouch}, hunter) {
    const rate = rand(.96, 1.04);
    if (!hunter) {
      foot *= -1;
      const gait = crouch ? 'sneak' : speed > 3.6 ? 'run' : 'walk';
      play(null, SOLE*rand(.88, 1.1), [[`${gait}-${surface}`, 1, rate]], {side:foot*rand(.06, .145)});
      return;
    }
    if (ear && distance(ear.eye, point) > 68) return;
    const gait = speed < 4 ? 'prowl' : 'bound';
    play(point, PAW*rand(.92, 1.08)*(hush ? .71 : 1), [[`${gait}-${surface}-${limb[0]}`, 1, rate]],
      {ground:true, spatial:true});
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
        play(point,.8,[['wingbeats'],['squawk',.8,rate,.12]],{spatial:true,nature:true});
        break;
      case 'unseen':
        play(point,.76,[['prowl-wood-H',1,rate*.93],['drop',.24,.85,.21],['exhale',.4,rate,.38]],{spatial:true,ground:true});
        break;
      case 'step': case 'claw':
        feet(point, options, kind === 'claw');
        break;
      case 'flush':
        play(point, 1.55, [[kind, 1, rate]], {spatial:true, scare:true});
        break;
      case 'door':
        // As loud as the noise he makes with it: eased, opened, thrown.
        play(point, (options.open ? 1.35 : .92)*Math.sqrt((options.range ?? 18)/18), [[options.open ? 'unlatch' : 'shut', 1, rate]], {spatial:true});
        break;
      case 'flicker': case 'burnout':
        play(null,kind==='burnout'?.60:.48,[[kind,1,rate]],{dry:true,side:.18});break;
      case 'change':
        play(null,.38,[['recell']],{dry:true,hand:true,side:-.12});break;
      case 'telephone':
        play(point,1.4,[['ringing']],{spatial:true,carry:true});break;
      case 'deadLine':
        play(point,.96,[['deadLine']],{carry:true,spatial:true});break;
      case 'torch':
        play(null, .31, [['switch', 1, rate]], {dry:true});
        break;
      case 'hide': {
        mixTick = 0;
        // The entry determines the material even at a second exit, or
        // when caught before the listener's first update after a reset.
        if (options.enter) shelter = options.hide === 'hay' && space.material(point.x, point.z) === 'corn'
          ? cover.corn : cover[options.hide];
        const [into, out] = shelter ?? cover[options.hide];
        if (!options.enter) shelter = null;
        play(null, 1.02*Math.sqrt(options.weight), [[options.enter ? into : out, 1, rate]], {side:options.enter ? -.21 : .21});
        break;
      }
      case 'pickup': case 'place': {
        const set = kind === 'place' ? 'set' : 'take', what = `${set}.${point?.kind ?? options.item}`;
        play(point, point ? .9 : 1.1, [[what in cuts ? what : set, 1, rate]], point ? {spatial:true, ground:true} : {side:.12});
        break;
      }
      case 'drop':
        play(point, 1.9, [['deadfall', 1, rate]], {spatial:true, scare:true});
        break;
      case 'reed':
        play(null, .9, [['gather', 1, rate]], {side:.34});
        break;
      case 'dive':
        mixTick = 0;
        play(null, .78, [[options.under ? 'plunge' : 'surface', 1, rate]]);
        break;
      case 'paper':
        for (const voice of active) if (voice.pen) silence(voice);
        play(null,.6,[['leaflet',1,rate]],{dry:true});
        break;
      case 'write':
        play(null,.85,[['scratching']],{dry:true, pen:true, side:.09});
        break;
      case 'snare':
        play(point,1.75,[['snared',1,rate]],{spatial:true});
        break;
      case 'flour':
        play(point,1.8,[['flourfall',1,rate]],{spatial:true});
        break;
      case 'slam': case 'pound': case 'splinter':
      case 'key': case 'cabinet': case 'reload': case 'eject': case 'chamber':
      case 'latch': case 'click': case 'fire': case 'pellets':
        impact(kind, point, options, rate, play);
        break;
      case 'looseStone': case 'looseBoard': case 'looseGlass': case 'looseChain': {
        // Grit compresses with the sole, then a loose chip skips away.
        const steps = kind==='looseStone' ? [['run-gravel',1.6,.94*rate],['stone',.61,rate,.018],
          ['walk-gravel',1.3,1.05*rate,.078],['stone',.33,1.22*rate,.168]] :
          kind==='looseBoard' ? [['plank',.8,rate],['creak',1.2,rate,.03]] : [kind==='looseGlass'?['grind',1.3,rate]:['chain',1,rate]];
        play(point,.91*options.weight,steps,{spatial:true,ground:true});
        break;
      }
      case 'dryGrass':
        // The ankle brushes dry blades before the stalks sweep back.
        play(point,.86*options.weight,[['run-corn',1.6,rate],['walk-forest',1.2,.91*rate,.043]],{spatial:true,ground:true});
        break;
      case 'twig':
        play(point,1.5*options.weight,[['twig',1,rate]],{spatial:true,ground:true});
        break;
      case 'looseTin':
        play(point,options.weight<.9?1.4:1.7,[[options.weight<.5?'tin-creep':options.weight<.9?'tin-walk':'tin-run',1,rate]],
          {spatial:true,ground:true});
        break;
      case 'sheet': case 'pump': case 'pail': case 'swing': case 'branch': case 'chain': case 'board':
      case 'brush': case 'can': case 'bell': case 'mouse': case 'flash': {
        const [key, level, opts] = things[kind];
        play(point, level, [[key, 1, rate]], opts);
        break;
      }
      case 'lure': {
        // Six strokes of a spring-driven mallet, locked to the visible escapement.
        const layers = [];
        for (let i = 0; i < 6; i++) {
          layers.push(['mallet', i%2 ? .8 : 1, (i%2 ? .93 : .87)*rate, .17*i]);
          if (i < 5) layers.push(['escapement', .22, rate, .17*i+.095]);
        }
        play(point, 1.5, layers, {spatial:true, scare:true});
        break;
      }
      case 'shadow':
        play(point, .74, [['shadow', 1, rate]], {spatial:true});
        break;
      case 'arrival':
        // Keep the brush at the point of entry when the animal moves on.
        nextPass = ctx.currentTime + 2.6;
        nextThroat = 1.56;
        mixTick = 0;
        play(point, 1.19, [['thicket', 1, .92*rate], ['thud', .5, .9, .17], ['gnarl', .5, .84*rate, .5]],
          {spatial:true, carry:true, ground:true});
        break;
      case 'padlock':
        play(point,.85,[['hasp',1,rate],['hasp',.7,1.04*rate,.36]],{spatial:true});
        break;
      case 'knuckle':
        // Too slow for a visitor.
        play(point,.58,[['rapping',1,.97],['rapping',.8,.95,.34],['rapping',.9,.93,.83]],{spatial:true});
        break;
      case 'pry':
        play(point,1.4,[['pryloose',1,rate]],{spatial:true,scare:true});
        break;
      case 'rip':
        play(point,1.5,[['rend',1,rate]],{spatial:true,scare:true});
        break;
      case 'body': {
        const s=options.surface,hard=s==='wood'||s==='rug'||s==='tile';
        play(point,1.8,hard?[['crash',1,rate]]:[['thud',1,rate],[`bound-${s}-V`,1.3,.93,.01],[`bound-${s}-H`,1.1,.9,.09]],
          {spatial:true,carry:true,ground:true});
        nextThroat=1.76;
        play(point,.7,[['snort',1,1.08,.05]],{spatial:true,follow:true});
        break;
      }
      case 'bite':
        for(const voice of active)if(voice.follow||voice.breath)silence(voice);
        play(null,1.11,options.under
          ? [['sink',1.43,.83],['plunge',1.2,.9,.005],['lips',.96,.61,.043]]
          : [['jaws',2,rate],['lips',.6,.62,.053]],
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
          play(point, 1.3, [['yelp', .9, .9], ['dying', 1, 1, .92]], {spatial:true, carry:true});
          play(point, 1.55, [['thud', 1, .9, .808], ['scrape', .3, .8, 1.02], ['resting', .5, .8, 1.5]],
            {spatial:true, ground:true, carry:true});
          break;
        }
        if (kind === 'wound') {
          nextThroat=4.41;
          play(point,1.6,[['yelp',1,rate,.16]],{spatial:true,carry:true});
          break;
        }
        if (kind === 'sniff') {
          nextThroat = 2.72;
          // Two short ones at the gap. Then all the air it can hold, and out through the nose.
          const layers=options.second?[['inhaling',1,rate],['snort',.8,.96,1.42/rate]]:
            [['nostrils',1,rate],['nostrils',.85,1.05*rate,.56]];
          if(!options.second&&ear?.game.hunter.blind?.kind==='closet')
            play(ear.game.hunter.blind.entry,.3,[['scrape',1,.87,1.1]],{spatial:true});
          play(point,1.8,layers,{follow:true,spatial:true});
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
            play(null,1.32,[['surface',1.1,1.06],['plunge',.8,.93,.05]],{dry:true});
            play(null,1.06,[['grab'],['plunge',.6,.87,.058]],{dry:true,low:1180,duration:.76});
          } else {
            const layers = [['grab'],['sink',1,1,.405]];
            if (options.kind) layers.push([(shelter ?? cover[options.kind])[1],1.15,.93]);
            play(null,1.04,layers,{dry:true});
          }
          if(music)play(null,1.32*music,[['highBow'],['lowBow',1.08,1,.405]],{dry:true});
          play(null,1.12,[['bellow',1,1.06]],{dry:true,side:.16,duration:1.47,release:.3});
          play(null,.62,[['lunge',.7,1.16],['cry',.4,.62,.32],['chatter',.3,.72,.05]],
            {dry:true,side:.16,rasp:true,duration:1.47});
          break;
        }
        // Only the tracker establishes a new identification. A search, a
        // blind inspection and the instant before a grab never enter here.
        const far = ear && distance(ear.eye, point) > 20;
        const duration = far ? 2.54 : 1.84;
        nextThroat = duration + .22;
        play(point,1.65,[['bellow',1,(far?.92:1)*rate]],{follow:true,spatial:true,carry:true,duration,release:.47});
        break;
      }
      case 'dawn':
        play(null, .4, [['breeze', .8, .9], ['songbird', .7, 1.02, .24], ['songbird', .5, .96, 3.86]]);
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
        play(point,2,[['nail',.9,.9],['nail',.75,.97,.104],['nail',.8,.87,.217],['nail',.6,1.03,.291],
          ['scrape',.34,.86,.46]],{spatial:true});
        break;
      case 'tape':
        play(options.handheld ? null : point, .4, [['playkey', 1, rate]], {spatial:true});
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
        play(s.game.hunter.feet, strength, [['thicket', 1, rand(.9, 1.06)]], {ground:true, spatial:true, carry:true});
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
    // Swamp and meadow in the evening; at night the crickets, and less of everything.
    const dark = s.night;
    [.34-.23*dark, .16-.06*dark, .11*dark, .07*(1-dark)].forEach((level, i) => target(woven[i].bus.gain, level*duck*insulate, now, .72));
    if (morning) target(morning.level, returning ? .116*(1-dark) : 0, now, .88);
    // The current goes and the compressors wind down with the lamps.
    const power = mains(g);
    if (powered && !power) for (const {point} of motors) play(point, .6, [['shudder']], {spatial:true});
    powered = power;
    for (const v of motors) {
      v.level = HUM*power*Math.sqrt(duck);
      target(v.speed, .42+.58*power, now, power > .9 ? .5 : .28);
    }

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
        play(p, .4, [['lapping', 1, rand(.92, 1.07)]], {nature:true});
      }
      nextBank = rand(2.41, 4.3);
    }
    // Coyotes, somewhere behind the last trees.
    if (s.night > .9) nextFar -= dt;
    if (nextFar <= 0) {
      const angle = rand(0, 2*Math.PI);
      play({x:eye.x+130*Math.cos(angle), y:9, z:eye.z+130*Math.sin(angle)}, 1, [['coyotes', 1, rand(.98, 1.03)]], {nature:true, carry:true});
      nextFar = rand(110, 240);
    }
    nextBird -= dt;
    nextWind -= dt;
    if (nextBird > 0 && nextWind > 0) return;
    // Songbirds until the light goes, then an owl or a nightjar now and then, from further back in the trees.
    const wind = nextWind <= 0, any = Math.random();
    let key = wind ? 'breeze' : s.night < .5 ? any < .6 ? 'songbird' : 'peep' : any < .4 ? 'owl' : any < .65 ? 'nightjar' : 'peep';
    const deep = key === 'owl' || key === 'nightjar';
    const angle = rand(0, 2*Math.PI), radius = deep ? rand(34, 62) : key === 'songbird' ? rand(14, 34) : rand(9, 22);
    let p = {x:eye.x+radius*Math.cos(angle), y:deep ? 9 : wind ? 6 : 4, z:eye.z+radius*Math.sin(angle)};
    if (!wind && Math.random() < .3+.45*s.night) {
      // Frogs keep to the water.
      const place = shores.reduce((a, b) => Math.hypot(a.x-eye.x, a.z-eye.z) < Math.hypot(b.x-eye.x, b.z-eye.z) ? a : b);
      if (Math.hypot(place.x-eye.x, place.z-eye.z) < 85) {
        key = 'croak'; p = {x:place.x+rand(-7,7), y:.2, z:place.z+rand(-7,7)};
      }
    }
    play(p, (wind ? .3 : .34) * (reel ? .42 : 1), [[key, 1, rand(.95, 1.05)]], {nature:true, carry:key === 'croak' || radius > 30});
    if (wind) nextWind = rand(4.78, 10.61);
    else nextBird = key === 'owl' || key === 'nightjar' ? rand(15, 32) : rand(5.4, 13);
  }

  // The frame of an old house gives a little when it cools. Always overhead, where nothing walks.
  function settle(dt, s) {
    nextCreak -= dt;
    if (nextCreak > 0) return;
    nextCreak = rand(17, 46);
    if (!s.room || hush || s.game.phase !== 'sunset' && s.game.phase !== 'night') return;
    play({x:s.eye.x+rand(-3, 3), y:s.eye.y+1.7, z:s.eye.z+rand(-3, 3)}, rand(.1, .19), [['timber', 1, rand(.86, 1)]], {spatial:true});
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
          play(s.monster,.8+.5*smooth(.5,6,h.speed),[['stalks',1,rand(.9,1.06)]],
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
        const key = growl ? 'gnarl' : charging ? 'pursuit' : 'resting';
        const level = (hush ? .38 : .62 + .23*s.alert) * (ctx.currentTime < speechUntil ? .52 : 1);
        // Searching, it breathes like the big animal it is.
        play(s.monster, (key === 'resting' ? 2.7 : 1.9)*level, [[key, 1, rand(.87, 1.03)]], {follow:true, spatial:true, carry:moving});
        nextThroat = growl ? 2.47 : charging ? rand(.87, 1.29) : hush ? rand(3.1, 5.2) : rand(2.4, 3.91);
      }
    }
    nature(dt, s);
    settle(dt, s);
    weave();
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
