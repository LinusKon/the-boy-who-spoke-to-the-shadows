// Contact times in seconds from the game event. A loose pair answers the
// first knock; the two cans hit the ground at different times after a break.
export const land = [.139, .197];
export const strikes = {
  place: [[0,.74,1], [.128,.47,.86], [.294,.22,1.03]],
  brush: [[0,.92,.86], [.065,.8,1], [.218,.48,.89], [.423,.23,1.02]],
  can: [[0,1,1], [.019,.87,.84], [.068,.54,1.06],
    [land[0],.76,1.01], [land[1],.7,.85], [.258,.46,.98], [.337,.41,.88],
    [.41,.32,1.05], [.474,.26,.84], [.53,.22,1], [.58,.17,.86], [.623,.1,1.04]]
};

// One reusable mono rim strike. The crimped edge splits the shell modes
// into beating pairs; a short, noisy attack is the metal-on-metal contact.
export function rimStrike(ctx){
  const buffer=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.36),ctx.sampleRate);
  const samples=buffer.getChannelData(0);
  const modes=[[376,.16,36],[712,.18,27],[1073,.23,17],[1091,.15,22],
    [1847,.2,21],[2774,.18,26],[2810,.12,32],[4391,.11,47],[6420,.09,73]];
  for(const [hz,level,decay] of modes){
    const step=Math.PI*2*hz/ctx.sampleRate,loss=Math.exp(-decay/ctx.sampleRate);
    let a=level;
    for(let i=0;i<samples.length;i++,a*=loss)samples[i]+=a*Math.sin(step*i);
  }
  for(let i=0;i<ctx.sampleRate*.022;i++){
    const t=i/ctx.sampleRate;
    samples[i]=(samples[i]+(Math.random()-.5)*.88*Math.exp(-257*t))*Math.min(1,t*3800);
  }
  return buffer;
}
