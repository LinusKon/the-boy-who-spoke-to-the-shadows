// Fixed sites, not a roll on each stride. The two wheel ruts take turns;
// a footpath gets a clear shoulder, never a line across its whole width.
const stones=[
  // Jetty approaches, river bend and the short way home.
  [65,80.1],[69.9,79.3],[75.3,78.5],[65,90.4],[73.6,93.3],[78.4,92.2],
  [86.5,92.5],[92.7,90.4],[102,86.4],[108.3,81.6],[114.8,78.9],
  [67,74],[68.3,60],[73.6,49.1],[84.1,41.3],[69.8,96.8],[86.8,98.4],
  // Farm lane, stables, northern footpath and the washhouse turn.
  [99.2,79],[105.7,76.7],[113.4,76.8],[119.7,74.1],[125.5,68.8],
  [89,62.1],[97.9,64.9],[110.1,63.1],[86.5,49],[98.2,39],[111.8,38.2],[123,42.7],
  [133,39.8],[145.4,42],[139.8,56.3],[137.9,66.1],[131.8,71.7],[140.5,70.6],
  [150,70.9],[155,72.4],[162.4,70.9],[168.8,63.5],[174.3,67.7],[185.5,63.2],
  // Orchard, picking alleys, south road and ladder approach.
  [78.2,100.3],[93,97.1],[106.1,95.1],[71.9,111.7],[89.6,114.2],[89.2,127.4],
  [117.4,89.7],[116.4,97.4],[119.8,106.1],[112.3,116],[118,129.7],[130,132.8],
  [129,112.7],[138.1,118.3],[151.7,121.1],[170.4,123.9],[185.9,125.4],[201.2,124.9],
  [144.7,95.5],[156.2,90.4],[169.6,97.8],[190,99.5],
  // Fisher's track, outer rim and the wooded bends behind the houses.
  [196,57.4],[216.2,44.9],[202,65.1],[213,64.8],[220.9,78.8],[231.3,75.9],
  [107.2,31.4],[123.1,27],[141,28.5],[155,33.5],[174.1,28.3],[177.6,37.2],
  [191,25.6],[211,27],[70,136.4],[91.4,140.2],[114,148.3],[141,147.4],
  [161.2,149.4],[185.9,147.4],[201,141.5],
  // Dry portions of the far loop and its four shortcuts. Leave the ford bare.
  [236.1,62.7],[241,63.4],[251.8,59.4],[259.2,49.3],[269.4,43],[266,34.3],
  [281.2,23.1],[294.4,32.2],[312.1,31.5],[323.2,23.1],[338.1,29.3],[326.3,51],
  [319.7,61],[334.8,75.8],[347,83],[351.1,99.2],[338.8,118],[334,138.4],
  [324.3,143.1],[312.3,136.3],[303.1,146.2],[289,151.7],[273.4,144.1],[264.2,122.3],
  [240,128.8],[232.2,126.1],[239.2,81.9],[248,79.7],[269.2,75.9],[275,84],
  [314.8,91],[324.4,91.2],[333.1,97],[279.8,51.2],[306.1,60.1],[260.3,86],
  [266.05,103.1],[315.9,123.6],[312.1,111.1]
];

const twigs=[
  [223.4,35],[229.4,48],[231.4,56],[229.7,64],[219.5,71],[232.1,82.7],
  [222.6,88],[229.1,98],[227.4,101],[222.1,110.1],[217.9,115],[220.6,119],[206.4,123],
  [218.6,127],[206.6,130],[214.4,133],[193.1,124],[162.8,124],[144.2,119],[137.4,136],
  [270.1,26],[304,36.2],[344.1,45],[326.2,73],[351.9,92],[340,129.1],
  [273.1,129],[251,127.8],[259,73],[344.1,107],[294,61.9],[318,103.1],
  [66.8,68],[69.8,56.1],[78.9,44],[88.4,57.4],[92,39.6],[104,64.1],
  [68.4,82.9],[84,99.1],[98.6,88],[109.9,77.4],[115.4,38.9],
  [67,108.4],[81.5,111.8],[89.6,121.4],[102,95.4],[114.2,111.1],[113.6,126.1],
  [125.1,111.2],[157.6,83.8],[151.4,96.1],[153.3,103.5],[181.1,98.9],
  [132.1,27.4],[148.2,36.4],[144,48.8],[160.9,30.6],[172.6,46],[179.9,64.5],
  [196.1,64.4],[201.3,25.2],[195.8,143.9],[173.9,150],[130.8,147.5],[84.1,142.1],
  [58.6,126.1],[286,55.8],[261,94],[262.1,112.2]
];

// Half the length of the contact segment, boot clearance, relative carry.
// Round debris uses a segment of length zero. A board or chain is narrow
// across its grain even when the player is well inside its bounding circle.
const profiles={
  looseTin:[0,.245,1], twig:[.264,.145,1], looseStone:[0,.296,.75],
  looseChain:[.295,.168,1.1], looseBoard:[.357,.195,.85], looseGlass:[0,.302,.94]
};

export function footprint(kind,x,y,z,yaw){
  const [half,width,carry]=profiles[kind];
  const r={kind,x,y,z,yaw,radius:half+width,underfoot:true,carry,at:-1};
  if(half)r.line={half,width,x:Math.cos(yaw),z:-Math.sin(yaw)};
  return r;
}

export function layFooting(space){
  const first=space.rattles.length;
  function add(kind,x,y,z,yaw=(space.rattles.length-first)*2.394){
    space.rattles.push(footprint(kind,x,y,z,yaw));
  }
  function inside(kind,sites){
    for(const [id,a,b,yaw] of sites){
      const room=space.rooms.find(room=>room.id===id);
      const x=room.x0+a,z=room.z0+b;
      add(kind,x,space.level(x,z,room.y0+.05),z,yaw);
    }
  }
  function outside(kind,sites){
    for(const [x,z,yaw] of sites)add(kind,x,space.ground(x,z),z,yaw);
  }
  inside('looseTin',[
    ['farm.hall',2.67,2.16],['farm.kitchen',1.96,1.72],['farm.living',1.2,2.15],
    ['farm.upper',1.36,2.42],['farm.bed',3.53,3.16],['barn.rise',1.42,3.81],
    ['barn.aisle',2.39,8.26],['barn.aisle',1.57,15.61],['barn.loft',7.34,7.91],
    ['white.wash',3.03,1.56],['white.kitchen',2.9,2.6],['mill.net',2.19,2.14]
  ]);
  outside('twig',twigs);
  inside('looseChain',[
    ['barn.tack',2.22,2.52,.52],['barn.aisle',1.66,4.72,.29],['barn.aisle',2,11.1,-.72],
    ['barn.box1',2.92,2.97,-.29],['barn.hay',1.87,4.63,1.26],['mill.kitchen',1.85,2.45,.6]
  ]);
  inside('looseBoard',[
    ['farm.stairs',1.88,2.88,.022],['farm.landing',2.68,2.68,-.019],['farm.sew',2.3,2.35,.03],
    ['farm.linen',2.32,3.14,-.012],['barn.gallery',7.63,2.79,.06],['barn.loft',4.82,5.68,-.13],
    ['white.bed',3.58,2.52,.033],['mill.bed',2.83,2.82,-.016]
  ]);
  inside('looseGlass',[
    ['farm.dining',3.8,3.2],['farm.bath',2.08,3.01],['white.bath',1.74,2.32],
    ['mill.bath',1.9,2.1],['barn.box2',2.86,3.37]
  ]);
  outside('looseChain',[[115.6,62.2,.68],[124.9,44,.23],[199.3,53.5,-.9],[132.7,70.1,.62]]);
  outside('looseGlass',[[73.5,78.9],[99.7,64.5],[102,78.7],[116.25,84.55],[123.3,71.9],
    [146,72],[168.7,67],[191,62.5],[223.4,45.1]]);
  outside('looseTin',[[83.7,93],[106.8,83.8],[116.2,76.4],[126.2,131.8],[167.8,123.7],[207,65.3]]);
  outside('looseStone',stones);
}
