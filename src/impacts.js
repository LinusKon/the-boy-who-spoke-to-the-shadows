// Short mono excitations, made once alongside the room impulse. Resonant
// modes carry the material; the contact and detail banks supply the hands,
// hinges, broken fibres and loose hardware around them.
export function prepareImpacts(ctx, buffers, cuts) {
  const sr = ctx.sampleRate;
  function sample(key, duration) {
    const b = ctx.createBuffer(1, Math.ceil(sr*duration), sr);
    buffers.set(key, b);
    cuts[key] = [key, [[0, b.duration*1000]]];
    return b.getChannelData(0);
  }
  function resonate(data, hz, strength, decay) {
    const r = Math.exp(-decay/sr), a = 2*r*Math.cos(2*Math.PI*hz/sr);
    let y = strength*Math.sin(2*Math.PI*hz/sr), z = 0;
    for (let i = 0; i < data.length; i++) {
      data[i] += y;
      const next = a*y-r*r*z;
      z = y; y = next;
    }
  }
  const steel = sample('steel', .225);
  for (const mode of [[1217,.17,46],[2263,.18,33],[3702,.21,39],[5409,.19,55],[7391,.13,72]]) {
    resonate(steel, ...mode);
  }
  const panel = sample('panel', .52);
  for (const mode of [[63,.47,15],[98,.26,19],[172,.28,23],[285,.21,32],[421,.12,47]]) {
    resonate(panel, ...mode);
  }
  // A single discharge: a very short brittle crack over a longer turbulent
  // pressure front. Air loses treble much faster than the low barrel report.
  const blast = sample('blast', .72);
  let white = 0, cloud = 0, body = 0, pressure = 1, edge = 1, blastWave = 1;
  const highLoss = Math.exp(-83/sr), lowLoss = Math.exp(-8.7/sr), frontLoss = Math.exp(-18/sr);
  const mid = 1-Math.exp(-10800/sr), low = 1-Math.exp(-1210/sr);
  for (let i = 0; i < blast.length; i++) {
    const t = i/sr, noise = Math.random()*2-1;
    cloud += mid*(noise-cloud);
    body += low*(cloud-body);
    const snap = (noise-white)*edge;
    if (i < steel.length) steel[i] += snap*.32;
    if (i < panel.length) panel[i] += (.18*noise+.71*cloud)*edge;
    blast[i] = .57*snap + (1.48*noise+2.5*cloud)*blastWave + 5.5*body*pressure;
    if (t < .009) blast[i] += 1.36*(1-t/.009)*(t < .0021 ? 1 : -.57);
    white = noise; pressure *= lowLoss; edge *= highLoss; blastWave *= frontLoss;
  }
  resonate(blast, 81, .46, 15);
  resonate(blast, 142, .31, 24);
  for (let i = 0; i < blast.length; i++) blast[i] = .9*Math.tanh(blast[i]);
}

export function impact(kind, point, options, rate, play) {
  switch (kind) {
    case 'slam':
      play(point, 1.21, [['slam', .96, .91*rate], ['panel', 1.17, rate, .006],
        ['knock', .85, .71, .014], ['steel', .51, .61, .043], ['chain', 1.12, 1.24, .104]],
        {spatial:true, scare:true});
      break;
    case 'pound': {
      const split = Math.min(1, options.blow/8);
      const layers = [['panel', 1, rate*(1.08-.25*split)], ['knock', .88, rate*.64, .009],
        ['steel', .45, rate*.43, .028], ['board', .24+.33*split, 1.14-.43*split, .047]];
      if (split > .4) layers.push(['branch', .52*split, 1.54-.47*split, .07+.18*split]);
      if (split > .7) layers.push(['drag', .34*split, .82, .18]);
      play(point, .86+.36*split, layers, {spatial:true, scare:true});
      break;
    }
    case 'splinter':
      play(point, 1.18, [['panel', 1.17, .79], ['branch', .94, 1.24, .008], ['slam', .92, .78, .016],
        ['branch', .62, .73, .087], ['board', .64, .57, .13], ['drag', .62, .57, .21],
        ['branch', .62, 1.47, .369], ['knock', .62, .76, .44], ['wood', .71, .65, .67],
        ['chain', 1.18, .78, .75], ['knock', .4, 1.34, .87], ['wood', .28, .93, 1.08]],
        {spatial:true, scare:true});
      break;
    case 'key':
      play(null, .91, [['steel', .93, 1.13], ['steel', .57, .87, .056], ['torch', .39, 1.26, .099]], {side:.3, dry:true});
      break;
    case 'cabinet':
      play(point, .82, [['steel', .84, .75], ['chain', 1.04, 1.39, .032], ['deck', .68, 1.42, .121],
        ['steel', .79, .58, .19], ['open', .69, .84, .282], ['board', .46, .79, .55]], {spatial:true});
      break;
    case 'reload':
      play(null, .73, [['torch', .77, .86], ['steel', .73, .63, .036], ['deck', .45, 1.19, .105],
        ['drag', options.spent ? .44 : .27, .88, .23]], {side:.14});
      break;
    case 'eject':
      play(null, .76, [['steel', .92, .86], ['torch', .74, 1.36, .017], ['steel', .45, 1.35, .086]], {side:.09});
      play(null, .42, [['steel', .65, 1.23, .414], ['knock', .26, 1.39, .42],
        ['steel', .45, 1.32, .556], ['steel', .19, 1.26, .62]], {side:.73});
      if(options.both)play(null,.4,[['steel',.66,1.19,.492],['knock',.31,1.28,.497],
        ['steel',.37,1.24,.681],['steel',.23,1.29,.753]],{side:-.38});
      break;
    case 'chamber':
      play(null, .72, [['cloth', .34, 1.52], ['steel', .5, .76, .034], ['deck', .68, 1.35, .096],
        ['steel', .54, .57, .134]], {side:.23});
      break;
    case 'latch':
      play(null, .78, [['knock', .78, 1.06], ['steel', .9, .6, .008], ['deck', .79, 1.36, .015],
        ['steel', .59, 1.14, .058]], {side:.19});
      break;
    case 'click':
      play(null, .81, [['steel', .68, .72], ['torch', .83, 1.38, .009]], {side:.13, dry:true});
      break;
    case 'fire': {
      // At the listener's own shoulder. The two sides of a room come back
      // almost together; outdoors a much darker slap returns from the treeline.
      const inside = options.inside;
      play(null, 1.17, [['blast', 1, rate*(options.short?1.19:1)], ['steel', .57, .76, .014],
        ['panel', options.short?.78:.51, .86, .027]], {dry:true});
      play(null, inside ? .57 : .39, inside
        ? [['blast', 1, .81, .023], ['blast', .37, .68, .108], ['chain', .82, .93, .176]]
        : [['blast', .9, .72, .177], ['blast', .36, .64, .49]], {side:-.62, low:inside ? 2900 : 1320});
      play(null, inside ? .51 : .33, inside
        ? [['blast', 1, .87, .046], ['blast', .41, .63, .167], ['board', .54, .68, .244]]
        : [['blast', 1, .61, .294], ['blast', .32, .53, .686]], {side:.68, low:inside ? 2160 : 920});
      break;
    }
    case 'pellets':
      play(point, 1.01, [['branch', .89, 1.21], ['steel', .82, 1.38, .006], ['talon', .65, 1.41, .037],
        ['gravel', .87, 1.22, .058], ['wood', .56, 1.32, .145], ['gravel', .43, .84, .273]],
        {spatial:true, scare:true});
      break;
  }
}
