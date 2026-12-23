import * as T from 'three';
import {point,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {partyLine,lineClear} from './party-line.js';
import {stumps,snags,windfall} from './windfall.js';

// Join the old mill and south tracks through gaps between existing trunks.
// The inner path goes straight through the shallow saddle of the slough.
const tracks=[
  [[230,62],[236,62.6],[242,63.5],[249,62],[254,57],[259,49],[268,47],
    [270,42],[266,34],[270,26],[281,23],[289,27],[296,34],[304,36],[311,32],
    [320,24],[326,23],[338,29],[345,37],[344,45],[336,49],[326,51],[320,57],
    [320,64],[326,73],[339,77],[347,83],[352,92],[351,99],[344,107],[339,118],
    [340,129],[337,136],[324,143],[311,136],[303,146],[287,152],[273,144],
    [271,138],[273,129],[264,122],[251,128],[242,129],[237,128],[232,126],[226,124],[220,124]],
  [[232.5,82.4],[238,82],[245,81],[252,77],[259,73],[269,76],[275,84],[282,91],
    [293,94],[306,97],[315,91],[324,91],[333,97],[344,107]],
  [[268,47],[270,50],[280,51],[286,56],[294,62],[306,60],[320,64]],
  [[269,76],[260,86],[261,94],[266,103],[262,112],[264,122]],
  [[311,136],[316,123.5],[312,111],[318,103],[315,91]]
];

// One spline for both drawings: on the paper map, and in the wear channel
// of the ground texture. Stamp the latter in place so the vegetation and
// footstep tests can read the actual frayed edge, not a second path test.
function blaze({data,shadow}) {
  const r=random(438),p=point(),width=shadow.width;
  return tracks.map((line,index)=>{
    const curve=new T.CatmullRomCurve3(line.map(([x,z])=>point(x,0,z)));
    const count=Math.ceil(curve.getLength()*5),way=[];
    for(let j=0;j<=count;j++) {
      const {x,z}=curve.getPointAt(j/count,p);
      if(j%6===0||j===count)way.push([x,z]);
      const u=x*6,v=(z+8)*6,rad=(index<2?7.6:5.7)+.71*Math.sin(j*.084)+.48*Math.cos(j*.24);
      for(let b=Math.ceil(v-rad);b<=v+rad;b++)for(let a=Math.ceil(u-rad);a<=u+rad;a++) {
        const d2=(a-u)**2+(b-v)**2;
        if(d2>=rad*rad)continue;
        const k=4*(a+b*width)+1;
        data[k]=Math.max(data[k],r(159,245)*(1-d2/(rad*rad))**1.7);
      }
    }
    return way;
  });
}

export function bottomland(group,space,field,mat,sites,grow) {
  space.woodsPaths=blaze(field);
  const r=random(4783),wood=new T.Group();
  wood.matrixAutoUpdate=false;wood.name='Dead line';group.add(wood);
  partyLine(wood,space,field,mat);
  windfall(wood,space,field,mat);
  function clear(x,z,margin) {
    if(!lineClear(x,z,margin))return false;
    for(const [a,b,rad] of snags)if((x-a)**2+(z-b)**2<(margin+rad)**2)return false;
    for(const [a,b] of stumps)if((x-a)**2+(z-b)**2<(margin+.63)**2)return false;
    return true;
  }
  // Continue the old backdrop's jittered grid. Keep the emergent trees on
  // the ridges, small oak thickets on the high ground and cypress on the
  // flood shelf. Storm gaps run across several cells, never a regular row.
  for(let z=-53;z<223;z+=4.73)for(let x=314.36;x<423;x+=4.68) {
    sites.push({x:x+r(-1.68,1.68),z:z+r(-1.68,1.68),rad:r(.235,.567),turn:r(0,tau),pick:r(0,4)});
  }
  for(const {x,z,rad,turn,pick} of sites) {
    const y=field.height(x,z),cover=field.woods(x,z);
    // A worn shortcut may be narrower than the root flare. Reserve room
    // either side for a runner's shoulders even at its most eroded bends.
    if(y<waterY-.16||!clear(x,z,2.09)||field.trail(x,z)||field.trail(x-.8,z)||
       field.trail(x+.8,z)||field.trail(x,z-.8)||field.trail(x,z+.8))continue;
    const edge=x>space.limits.x1||z<10||z>165;
    const grove=Math.sin(.24*x+.14*z+Math.sin(.47*z))+.7*Math.cos(.27*z-.12*x);
    if(!edge&&r()>.46*cover+.37+.21*grove)continue;
    const wet=!edge&&(y<-.2||y<.21&&r()<.4);
    const girth=wet?.323+.28*rad:Math.min(.64,rad*(.95+.17*grove));
    // The thin stems vanish behind the first few ranks, but the tallest
    // crowns still break the skyline beyond the limits of the path.
    grow(x,z,girth,pick,turn,wet,68+96*girth);
  }
  // Broken ribbons of cover beside, not across, the footpaths. The root
  // determines whether a colony is wet enough to grow palms rather than fern.
  for(let i=0;i<1100;i++) {
    const x=r(246,366),z=r(4,171),y=field.surface(x,z);
    if(y<waterY-.05||field.trail(x,z)>.12)continue;
    const damp=y<.19||Math.sin(.14*x+.18*z)>.62;
    const plant=i%9===0?'sapling':i%4===0?'shrub':damp?'palmetto':'fern';
    const n=plant==='sapling'?1:Math.floor(r(2,6));
    for(let j=0;j<n;j++) {
      const a=x+r(-1.46,1.46),b=z+r(-1.46,1.46),h=field.surface(a,b);
      if(h<waterY-.1||!clear(a,b,.94)||field.trail(a,b)>.05)continue;
      const kind=(i+j)%(plant==='shrub'||plant==='palmetto'?3:2);
      mat.flora.add(plant+kind,point(a,h-.043,b),r(0,tau),r(.64,1.25),r(-.17,.17));
    }
    field.shade(x,z,n*.38,.43);
  }
  return eye=>{
    wood.visible=eye.x>188;
    if(!wood.visible)return;
    for(const mesh of wood.children) {
      const sphere=mesh.geometry?.boundingSphere;
      const at=sphere?sphere.center:mesh.position;
      mesh.visible=(at.x-eye.x)**2+(at.z-eye.z)**2<(59+(sphere?.radius??1))**2;
    }
  };
}
