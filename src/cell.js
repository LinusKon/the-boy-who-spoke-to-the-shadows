import {smooth} from './rules.js';

export const lampRange=52;
export const lampAngle=(hidden,focus)=>hidden?.424:.595-.267*focus;
export const swapTime=4.8;
// Remaining seconds under ordinary load. No wall clock or random flashes:
// the light the hunter sees goes out at exactly the same time as the lamp.
const dropouts=[[24,.11],[16.6,.17],[11.8,.34],[7.5,.14],[5.62,.52],[2.94,.36],[1.23,.21]];
export function voltage(left,steady){
  if(left>=26)return 1;
  if(left<=0)return 0;
  if(!steady)for(const [at,span] of dropouts){
    const d=Math.abs(left-at);
    if(d<span)return smooth(span*.72,span,d)*(.55+.45*smooth(0,26,left));
  }
  return .55+.45*smooth(0,26,left);
}

export const chargePercent=g=>Math.ceil(100*g.cell/g.difficulty.cell);

export function cellLabel(g){
  const charge=!g.hasLamp?'Farmhouse kitchen table':g.cellTime>=0?'Changing…':g.cell?
    `${g.cell<24?'Low ':''}${chargePercent(g)}%`:'Empty';
  return `${charge} · ${g.cells} spare${g.cells===1?'':'s'}`;
}

// A dry shelter rules out drawing a gun, not fitting a battery.
function handsBusy(g){
  return g.cellTime>=0||g.gun.loading||g.travel||g.building||g.reading||g.hidden?.kind==='reed';
}

export function canChangeCell(g){
  return g.hasLamp&&g.cells>0&&g.cell<g.difficulty.cell&&!handsBusy(g);
}

export function replaceCell(g,relight=!g.hidden||g.lamp){
  if(g.cellTime>=0)return;
  if(!g.hasLamp){g.remind('My flashlight’s beside the note on the farmhouse kitchen table.',3.4);return;}
  if(!g.cells){g.emit('torch');g.remind('I need a D cell.',3);return;}
  if(handsBusy(g)){g.remind('I need both hands.',1.6);return;}
  if(g.cell===g.difficulty.cell){g.remind('This one’s full.',1.3);return;}
  g.gun.putAway();g.relight=relight;g.lamp=g.focus=false;g.cellTime=0;
  g.emit('change');
}

export function tickLamp(g,dt){
  if(!g.hasLamp)return;
  if(g.cellTime>=0){
    const prev=g.cellTime;
    g.cellTime+=dt;
    if(prev<2.27&&g.cellTime>=2.27)g.noise(g.player,9);
    if(g.cellTime+1e-8>=swapTime){
      g.cells--;g.cell=g.difficulty.cell;g.cellTime=-1;g.lamp=g.relight;
      if(g.lamp)g.emit('torch');
    }
    return;
  }
  if(!g.cell||!g.lamp)return;
  const before=g.cell;
  g.cell=Math.max(0,before-dt*(g.focus?2:1));
  // Fire on the downward crossing of the same contact as voltage(). A
  // voluntary switch, a focus change or pausing inside a gap mustn't repeat it.
  if(!g.hidden&&g.cell<25)for(const [at,span] of dropouts){
    const edge=at+span*.89;
    if(before>edge&&g.cell<=edge){g.emit('flicker');break;}
  }
  if(before>24&&g.cell<=24&&!g.hidden&&g.phase==='night')g.thoughts.once('weak');
  if(g.cell<1e-8){
    g.cell=0;g.lamp=g.focus=false;g.emit('burnout');
    g.remind(g.cells?'Dead. Turn it on again to change the battery.':'Dead. I need a D cell.',2.75);
  }
}
