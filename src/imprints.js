// The parallel coordinate advances by a fixed pitch. The other one and the
// angle vary from step to step. The material can address one print directly;
// sound, gaze and the cinema lens refer to these same points in metres.
export const beats=[0,13/24,44/24];
export const perch={x:43.91,y:-.64,z:91.96};
function march(axis,start,pitch,y,first,stride){
  const points=stride.map(([cross,deflect,pressure],i)=>{
    const along=start+pitch*i;
    return axis==='z'?{x:cross,z:along,y,deflect,pressure}:{x:along,z:cross,y,deflect,pressure};
  });
  return {axis,start,pitch,y,first,points};
}
export const tracks=[
  march('z',91.17,-.358,.22,0,[
    [50.26,-.31,1],[50.225,-.23,.86],[49.905,-.58,.95],[49.855,-.36,.55],
    [49.525,-.48,.37],[49.52,-.19,.23],[49.292,-.23,.14]
  ]),
  march('x',77.495,.349,.297,2,[
    [77.72,.075,.46],[77.91,.13,.65],[77.818,.053,.91],
    [77.993,.067,.81],[77.863,-.06,1],[78.035,.12,.74],
    [77.93,.087,.58],[78.063,.093,.43],[77.979,.135,.68],
    [78.211,.344,.63],[78.255,.492,.74],[78.633,.837,.48]
  ])
];

// Looking away doesn't rewind a step. There is no objective, snap turn or
// artificial sound marker in the hunter's navigation grid.
export function witness(g,dt){
  for(let z=0;z<tracks.length;z++){
    const {first,points}=tracks[z];
    const mark=g.trace[z];
    if(mark.count===3)continue;
    if(mark.at<0){
      const p=points[first];
      if(g.hidden||g.reading||g.speed>4||g.eye.distanceToSquared(p)>3.15**2||
          g.scratch.subVectors(p,g.eye).normalize().dot(g.look)<.886){mark.watch=0;continue;}
      mark.watch+=dt;
      if(mark.watch<.36)continue;
      // Someone looking at the other side of a closed door must not spend
      // the encounter. Check the actual, moving leaf when the gaze settles.
      mark.watch=0;
      if(g.space.ray(g.eye,p)<.96)continue;
      mark.at=g.time;
    }
    if(g.time-mark.at>=beats[mark.count]){
      g.emit('unseen',points[first+mark.count]);
      mark.count++;
    }
  }
  if(g.birdAt<0&&(g.trace[0].count===3||g.night>.23||
      (!g.hidden&&!g.crouching&&g.player.distanceToSquared(perch)<(g.run?6.42:5.19)**2))){
    g.birdAt=g.time;
    if(g.eye.distanceToSquared(perch)<18**2)g.emit('wader',perch);
  }
}
