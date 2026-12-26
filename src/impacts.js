// The gun's moving parts come from filmed takes, everything around it from single recordings.

export function impact(kind, point, options, rate, play) {
  switch (kind) {
    case 'slam':
      play(point, 1.6, [['bang', 1, rate]], {spatial:true, scare:true});
      break;
    case 'pound': {
      const split = Math.min(1, options.blow/8);
      const layers = [['batter', 1, rate*(1.07-.17*split)]];
      if (split > .4) layers.push(['crackle', .62*split, 1.05-.12*split, .05+.1*split]);
      play(point, 1.2+.5*split, layers, {spatial:true, scare:true});
      break;
    }
    case 'splinter':
      play(point, 2, [['giveway']], {spatial:true, scare:true});
      break;
    case 'key':
      play(null, .55, [['take.key', 1, rate]], {side:.3, dry:true});
      break;
    case 'cabinet':
      play(point, 1.15, [['strongbox', 1, rate]], {spatial:true});
      break;
    case 'reload':
      play(null,.71,[['take',.6,1.1*rate],['lever',.76,rate,.175],['breech',.7,rate,.17]],{side:.13});
      break;
    case 'eject':
      play(null,.77,[['eject',.89,rate]],{side:.1});
      play(null,.48,[['husk',1.3,rate,.538]],{side:.66});
      if(options.both)play(null,.46,[['husk',1.3,rate*.95,.594]],{side:-.48});
      break;
    case 'chamber':
      play(null,.89,[['insert',1,rate]],{side:.05});
      break;
    case 'latch':
      play(null,.97,[['lock',1,rate],['snaplock',.7,rate]],{side:.12});
      break;
    case 'click':
      play(null,.51,[['dryfire',.83,rate]],{side:.14,dry:true});
      break;
    case 'fire': {
      // The exterior report already contains the slow echo off the trees. Four walls answer at once.
      const shot=options.short?1.04:.92;
      play(null,1.65,options.inside?[['report',.8,shot],['indoors',.8,shot]]:[['report',1,shot]],{dry:true,...options.inside&&{duration:1.7,release:.6}});
      break;
    }
    case 'pellets':
      play(point, 1.75, [['pellets', 1, rate]], {spatial:true, scare:true});
      break;
  }
}
