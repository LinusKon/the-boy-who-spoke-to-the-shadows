import {Vector3} from 'three';
import {Workshop} from '../interior/kit.js';
import {chain,strap} from '../interior/sweep.js';
import {burning} from '../interior/lanterns.js';
import {lamps} from './carpentry.js';
import {random,tau} from './mesh.js';

const pi=Math.PI, wood=0x7d6a55, rust=0x6f4a35;

// Everything left standing about the grounds: scan, place, bearing, then what a
// body bumps into (width, depth, height). `worn` is how far the grass stays away
// from that body: negative lets it grow in under the edges.
const things={
  pickup:{scan:'pickup',x:110.9,z:85.6,yaw:-1.17,body:[1.8,4.6,1.95],worn:-.62},
  tractor:{scan:'tractor',x:133.4,z:89.6,yaw:1.2,body:[1.5,2.9,1.5],worn:-.4},
  fuel:{x:131.7,z:91.3,yaw:2.1,body:[.76,.64,.62],worn:-.15},
  well:{scan:'well',x:107.4,z:98.7,yaw:.42,body:[2.5,2.2,2.1],worn:.1},
  trough:{scan:'water-trough',x:113.9,z:67.62,yaw:pi/2+.03,body:[.7,2.2,.6],worn:.1},
  pump:{scan:'pump',x:114.25,z:66.76,yaw:-pi/2,body:[.95,.8,1.3],worn:.1},
  post:{scan:'mail-box',x:75.35,z:80.15,yaw:-2.2,body:[.16,.3,1.1],worn:-.05},
  barrow:{scan:'wheelbarrow',x:72.5,z:75.5,yaw:.5,body:[1.4,.8,.8],worn:-.35},
  kennel:{scan:'dog-house',x:73.3,z:82.1,yaw:-2.5,body:[.74,.98,.75],worn:.12},
  barrel:{scan:'barrel',x:76.78,z:74.87,yaw:.7,body:[.7,.7,.88],worn:-.1},
  block:{scan:'chopping-block',x:91.7,z:67.6,yaw:2.2,body:[.56,.56,.6],worn:.2},
  plough:{scan:'plough',x:129.7,z:66.95,yaw:.35,body:[1.7,.5,1.1],worn:-.3},
  oil:{scan:'drum',x:129.42,z:65.62,yaw:.4,body:[.62,.62,.76],worn:0},
  wheel:{x:118.78,z:65.3,yaw:0,body:[1.1,.3,1.15],worn:0},
  grindstone:{scan:'grindstone',x:131.2,z:66.1,yaw:-.5,body:[.8,.66,.95],worn:.1}
};
// Fallen trunks and stumps along the loop, one to a clearing.
const timber=[
  ['fallen-log',67.1,138,.6],['fallen-log',106.3,143.6,1.9],['fallen-log',158.8,152,.2],['fallen-log',207.1,142.2,2.6],
  ['fallen-log',224.6,49.8,1.2],['fallen-log',226.7,96.7,-.4],['fallen-log',111.9,23.2,.1],
  ['stump',54.5,121.9,1],['stump',125.2,152,2.4],['stump',209.2,127.5,4],['stump',221.1,41.4,.3],['stump',148.3,26.7,5.1]
];
const girth={'fallen-log':[.62,2.1,.6],stump:[.74,.78,.62]};
const knees=[[58.7,86.1,.4,.9],[63.1,90.6,2,1.05],[59.4,95.1,3.7,.8],[60.6,63.2,5,1],[64.9,103.2,1.2,.86]];
// Where the truck went through. The scan leans already; the last numbers push
// it further over: forward, sideways.
const posts=[[100.7,89.1,1,.09,.1],[103.1,87.8,4.3,.04,0],[105.5,86.6,2.6,.12,.05],[107.6,85.7,.45,-.2,.17],[114.2,82.4,3.6,-.05,.08]];
const wire=[.34,.66,.98];
const plots=[[75.3,135.05,.1,1],[76.2,135.3,-.06,.86],[77,135.5,.16,.7]];

function solid(space,x,z,yaw,[w,d,h],each,opaque) {
  // Short cells along the longer side, so that a turned thing keeps its corners.
  const long=Math.max(w,d),short=Math.min(w,d),n=Math.ceil(2.2*long/Math.max(short,.3)-1.2)||1,c=Math.cos(yaw),s=Math.sin(yaw);
  const hw=w>d?.5*long/n:.5*w,hd=w>d?.5*d:.5*long/n;
  const a=Math.abs(c)*hw+Math.abs(s)*hd,b=Math.abs(s)*hw+Math.abs(c)*hd;
  for(let i=0;i<n;i++) {
    const t=((i+.5)/n-.5)*long,X=x+(w>d?t*c:t*s),Z=z+(w>d?-t*s:t*c),y=space.ground(X,Z);
    each(space.block(X-a,y-.2,Z-b,X+a,y+h,Z+b,{opaque}),X,Z,short);
  }
}

// Before the soil is painted: what can be bumped into, where the grass stays
// short and where the ground is dark.
export function footings(space,field) {
  const settle=(x,z,yaw,body,worn,opaque)=>solid(space,x,z,yaw,body,(b,X,Z,short)=>{
    field.flattened.push({body:{x0:b.x0-worn,x1:b.x1+worn,z0:b.z0-worn,z1:b.z1+worn}});
    field.shade(X,Z,short*.95,.8);
  },opaque);
  for(const {x,z,yaw,body,worn} of Object.values(things)) settle(x,z,yaw,body,worn,body[2]>1.4);
  for(const [name,x,z,yaw] of timber) settle(x,z,yaw,girth[name],-.2,false);
  for(const [x,z,yaw,s] of knees) settle(x,z,yaw,[.7*s,.66*s,.7*s],-.2,false);
  for(const [x,z,yaw,s] of plots) {
    settle(x,z,yaw,[.4*s,.12,.66*s],.05,false);
    field.flattened.push({body:{x0:x-.2,x1:x+.2,z0:z+.2,z1:z+1.1*s}});
  }
  // The wire still holds between the first three posts.
  for(const [i,[x,z]] of posts.entries()) {
    solid(space,x,z,0,[.18,.18,1.15],()=>field.shade(x,z,.3,.7),false);
    if(i>1) continue;
    const [X,Z]=posts[i+1];
    solid(space,(x+X)/2,(z+Z)/2,Math.atan2(x-X,z-Z),[.08,Math.hypot(X-x,Z-z),1.05],()=>{},false);
  }
}

export function keepsakes(scene,space,mats) {
  const k=new Workshop(scene,space,mats),{ground}=space;
  const stand=(id,range,x,z,build)=>{
    k.base=ground(x,z);
    k.cluster('grounds.'+id,range,build);
  };
  // Lies in the plane through the ground under its four sides.
  const rest=(x,z,yaw,w,d,sink,build)=>{
    const c=Math.cos(yaw),s=Math.sin(yaw),at=(u,v)=>ground(x+u*c+v*s,z-u*s+v*c);
    const l=at(-w/2,0),r=at(w/2,0),b=at(0,-d/2),f=at(0,d/2);
    k.at(x,(l+r+b+f)/4-sink,z,yaw,build,-Math.atan2(f-b,d),Math.atan2(r-l,w));
  };
  const put=(id,sink=.015,options,more)=>{
    const {scan,x,z,yaw,body:[w,d]}=things[id];
    rest(x,z,yaw,w,d,sink,()=>{k.scan(scan,0,0,0,0,options);more?.();});
  };
  const crow=(x,y,z,yaw)=>k.scan('crow',x,y,z,yaw);

  stand('pickup',0,110.9,85.6,()=>{
    // Down on its tyres, nose to the farm, the load still in the back.
    put('pickup',.07,{rz:.018},()=>{
      crow(-.3,2.055,.06,2.5);
      k.scan('suitcase',-.36,.955,-.86,.34);
      k.scan('coil',.45,.99,-1.35,2,{tint:0xe8d4b4});
      k.scan('flask',-.79,1.175,1.42,.7);
      // One boot on the running board. The other one is nowhere.
      k.scan('boot',.84,.425,.42,1.9);
    });
  });
  stand('fence',62,105,87,()=>fence(k,ground,crow));

  stand('scarecrow',0,137.5,92.9,()=>{
    const y=ground(137.5,92.9);
    k.beam('oak',wood,137.5,y-.3,92.9,137.52,y+1.4,92.92,.085,true);
    k.at(137.5,y+1.06,92.9,-1.72,()=>{
      k.scan('scarecrow');
      crow(.6,1.535,-.15,-.9);
    },.02,-.045);
  });
  stand('tractor',0,133.4,89.6,()=>{
    put('tractor',.09);
    rest(131.7,91.2,2.1,.56,.8,.03,()=>k.scan('drum',.38,.33,0,0,{scale:.86,rz:pi/2}));
  });

  stand('well',0,107.4,98.7,()=>put('well',.05,{},()=>{
    crow(-.28,2.13,-.06,.4);
    k.scan('pail',.87,.995,-.28,1.3,{scale:.9});
  }));

  stand('stables',90,122,66,()=>{
    put('trough',.03,{},()=>water(k,.25,.99,.45));put('pump',.02,{scale:1.14});
    put('plough',.05);put('oil',.02,{scale:.86});put('grindstone',.01);
    // Leaning where they were put down, against the south wall.
    const wall=65.09;
    k.at(118.78,ground(118.78,65.4)-.02,wall+.31,.04,()=>k.scan('wagon-wheel'),-.2);
    k.at(130.35,0,wall+.5,.05,()=>k.scan('rake',-.073,-.01,-.844,-.606,{scale:.75}),.43);
  });

  stand('lawn',60,74.5,79,()=>{
    put('barrow',.03,{},()=>{
      k.at(.06,.6,.02,-pi/2,()=>k.scan('shovel',0,0,0,.2),1.25);
    });
    put('kennel',.01,{},()=>leash(k));
    // Brim-full for weeks, and black.
    put('barrel',.02,{scale:.96},()=>water(k,.335,.335,.79,2));
    // Mail came by boat. The last letter is still in it.
    put('post',.06,{scale:1.05},()=>k.panel('print',0xfff0d2,.02,.965,.3,.19,.11,.3,-1.35,4));
  });
  stand('woodpile',48,91.7,67.6,()=>put('block',.02));

  stand('graves',52,76.2,135.3,()=>graves(k,rest));
  for(const [i,[name,x,z,yaw]] of timber.entries()) stand('timber'+i,44,x,z,()=>
    rest(x,z,yaw,girth[name][0],girth[name][1],.05,()=>k.scan(name,0,0,0,0,{scale:.92+.05*(i%4),tint:[0xffffff,0xd9d3c4,0xc6cbb8][i%3]})));
  for(const [i,[x,z,yaw,scale]] of knees.entries()) stand('knees'+i,55,x,z,()=>
    k.scan('knees',x,ground(x,z)-.06,z,yaw,{scale,tint:0x8ba5ad}));

  // Dock and lookout. Their lights were placed with the planks.
  for(const [i,[x,y,z]] of lamps.entries()) stand('lamp'+i,0,x,z,()=>{k.base=y;burning(k,x,y,z,2.1*i+.4,1.22,i);});
  return k;
}

// Still, tea-brown, with duckweed blown to one side. `power` 2 is a round rim.
function water(k,w,d,y,power=9) {
  const r=random(Math.round(w*971)),edge=(a,s)=>{
    const c=Math.cos(a),n=Math.sin(a),q=s/(Math.abs(c)**power+Math.abs(n)**power)**(1/power);
    return [c*q*w,n*q*d];
  };
  k.drape(0x14150c,36,5,(u,v)=>{const [x,z]=edge(-tau*u,v);return [x,y+.0014*Math.sin(x*41+z*9)*Math.cos(z*37),z];},'enamel');
  for(let i=0;i<150;i++) {
    const [x,z]=edge(r(0,tau),1-r()**1.6*.8);
    if(x*.6+z<r(-.2,.75)*d) continue;
    k.ball('foliage',i%4?0x72833a:0x9b9a44,x*.97,y+.002,z*.97,.023,.004,.019);
  }
}

function fence(k,ground,crow) {
  const r=random(5177),made=posts.map(([x,z,yaw,rx,rz],i)=>{
    let frame;
    k.at(x,ground(x,z)-.03,z,yaw,()=>{
      frame=k.frame;
      k.scan('fence-post',0,0,0,0,{scale:.94+.03*(i%3),tint:i%2?0xdad0c4:0xffffff});
    },rx,rz);
    return frame;
  });
  // The wire is stapled to the middle of the post, wherever that has gone.
  const at=(i,h)=>new Vector3(-.0675-.194*(h-.4),h,-.025-.206*(h-.4)).applyMatrix4(made[i]).toArray();
  crow(...at(1,1.29),1.9);
  const strand=(points,barbed=true)=>{
    k.line('iron',rust,points,.0027);
    for(let i=1;i<points.length;i++) {
      const [a,b]=[points[i-1],points[i]],l=Math.hypot(...a.map((v,j)=>b[j]-v));
      if(barbed)for(let d=r(.02,.1);d<l;d+=.155) {
        const p=a.map((v,j)=>v+(b[j]-v)*d/l),q=r(0,tau),c=.016*Math.cos(q),s=.016*Math.sin(q);
        k.beam('iron',rust,p[0]-c,p[1]-s,p[2]+c*.6,p[0]+c,p[1]+s,p[2]-c*.6,.0013);
      }
    }
  };
  for(let i=0;i<3;i++)for(const h of wire) {
    const a=at(i,h),b=at(i+1,h),sag=i<2?.03+.03*r():.3*h+.1*r();
    strand(Array.from({length:9},(_,j)=>a.map((v,c)=>v+(b[c]-v)*j/8-(c===1?4*sag*j/8*(1-j/8):0))));
  }
  // The torn ends curl over the ground towards the truck, and back again.
  for(const [i,sx,sz] of [[3,1,-.1],[4,-1,.22]])for(const [n,h] of wire.entries()) {
    const a=at(i,h),l=1.1+.5*n+.4*r(),path=[];
    for(let j=0;j<=9;j++) {
      const t=j/9,curl=.3*t*t*Math.sin(5*t+n),x=a[0]+sx*l*t-sz*curl,z=a[2]+sz*l*t+sx*curl+.18*(n-1)*t;
      path.push([x,Math.max(ground(x,z)+.03+.05*Math.sin(9*t+n)**2,a[1]-h*1.35*Math.sqrt(t)),z]);
    }
    strand(path);
  }
}

// Two metres of chain, pulled straight, and nothing at the end of it.
function leash(k) {
  k.scan('chain',.12,0,.86,.6,{scale:.72});
  chain(k,0x6d5f52,[[.1,.05,.95],[.02,.022,1.25],[-.13,.02,1.62],[-.1,.02,2.05],[.03,.02,2.5],[.05,.02,2.92]],.0042,.052);
  strap(k,0x5b3a28,[[.05,.018,2.93],[.12,.02,3.0],[.13,.022,3.12],[.05,.02,3.2],[-.05,.02,3.17],[-.1,.034,3.08]],.026,[0,1,0],{step:.03});
}

// Three of them, each smaller than the last. The shovel was left for a fourth.
function graves(k,rest) {
  for(const [i,[x,z,yaw,s]] of plots.entries()) rest(x,z,yaw,.5,1,.0,()=>{
    k.scan('grave-marker',0,-.09,0,0,{scale:1.2*s,rz:[-.05,.09,.02][i],rx:-.06*i,tint:[0xffffff,0xd8d4c8,0xe6e0d4][i]});
    k.drape(0xc3a686,10,16,(u,v)=>{
      const a=2*u-1,b=2*v-1,w=.31*s,l=.62*s,edge=1-Math.max(Math.abs(a),Math.abs(b))**4;
      return [a*w*(1+.06*Math.sin(5*b+i)),-.03+(.15*s*(1-a*a)*edge+.018*Math.sin(9*a+i*2)*Math.cos(7*b)*edge),.14+l+b*l,.72+.28*edge];
    },'earth',.6,1.2);
  });
  const [x,z]=plots[2];
  k.scan('daisy-vase',x+.24,k.space.ground(x+.24,z+.2)-.02,z+.22,1,{scale:.8});
  const u=x+1.05,w=z+.5;
  k.at(u,k.space.ground(u,w)-.2,w,2.6,()=>k.scan('shovel'),.13);
}
