// Film and play use the same independent contacts from the gun, lock and door videos.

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
      play(null,.71,[['cloth',.3,1.19],['lever',.76,rate,.175]],{side:.13});
      break;
    case 'eject':
      play(null,.77,[['eject',.89,rate]],{side:.1});
      play(null,.48,[['hull',.71,rate,.538]],{side:.66});
      if(options.both)play(null,.46,[['hull',.7,rate*.95,.594]],{side:-.48});
      break;
    case 'chamber':
      play(null,.89,[['insert',1,rate]],{side:.05});
      break;
    case 'latch':
      play(null,.97,[['lock',1,rate]],{side:.12});
      break;
    case 'click':
      play(null,.51,[['lever',.83,1.22]],{side:.14,dry:true});
      break;
    case 'fire': {
      // The exterior report already contains the slow echo off the trees.
      // Inside, two much earlier returns follow the same muzzle impulse.
      const shot=options.short?1.04:.92;
      play(null,1.65,[['blast',1,shot]],{dry:true});
      if(options.inside){
        play(null,.44,[['blast',1,shot,.027]],{side:-.63,low:2700,duration:.48});
        play(null,.36,[['blast',1,shot,.056]],{side:.58,low:1720,duration:.37});
      }
      break;
    }
    case 'pellets':
      play(point, 1.01, [['branch', .89, 1.21], ['steel', .82, 1.38, .006], ['talon', .65, 1.41, .037],
        ['gravel', .87, 1.22, .058], ['wood', .56, 1.32, .145], ['gravel', .43, .84, .273]],
        {spatial:true, scare:true});
      break;
  }
}
