import * as T from 'three';
import {smooth,mix} from './rules.js';
import {shapes} from './armory/shapes.js';
import {glove,sleeve,thumb} from './armory/tailor.js';

// Left hand, worn side towards +Z. The knuckles and phalanges are shared
// between the tailored glove and its much cheaper articulated depth mesh.
const fingers=[
  [[28,86,0,10,12],[34,100,1,10,10],[43,119,2,9,9],[49,137,-1,8,8],[52,148,-5,7.7,7.5]],
  [[9,89,2,10,12],[10,105,3,10,10],[12,128,4,9,9],[13,149,1,8.6,8],[13,160,-3,8,8]],
  [[-10,86,1,10,12],[-14,101,2,9.6,10],[-20,122,2,9,9],[-26,140,-2,8,8],[-28,150,-8,7.6,7.6]],
  [[-28,78,-2,9,11],[-35,89,-2,8.6,9],[-46,104,-4,8,8],[-54,116,-8,7.5,7.5],[-57,123,-13,7,7]]
];
const thenar=[[13,13,-7,13,13],[23,23,-11,19,16],[37,36,-13,17,14],[52,47,-14,13,12],
  [66,53,-13,11,11],[77,57,-14,10,10]];
function spread(gear){
  const hand=shapes(gear,({put})=>{
    const axis=[-1,0,0],wrist=sleeve(put,[0,0,0],[-.48,-.79,.39],axis,276);
    const palm=glove(put,wrist,axis,[[3,16,-2,34,21],[3,37,-1,39,18],[1,56,0,40,16],[0,75,0,38,14]],fingers);
    thumb(put,thenar,[0,1,0],-.53,palm);
  });
  hand.scale.setScalar(.001);hand.visible=false;
  return hand;
}

// A single depth draw. Sections are in millimetres, in each bone's rest
// frame. Only positions have to travel to the GPU, and only on a pose change.
function pattern(){
  const rest=[],indices=[],folded=[];
  function part(draw){
    const first=rest.length;
    draw();
    const end=rest.length;
    return (matrix,curl=0)=>{
      const m=matrix.elements,out=positions.array;
      for(let i=first;i<end;i+=3){
        let x=rest[i],y=rest[i+1],z=rest[i+2];
        if(curl){x=mix(x,folded[i],curl);y=mix(y,folded[i+1],curl);z=mix(z,folded[i+2],curl);}
        out[i]=m[0]*x+m[4]*y+m[8]*z+m[12];
        out[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];
        out[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      }
    };
  }
  function loft(rows,sides=10,bent,tilt=0){
    const c=Math.cos(tilt),s=Math.sin(tilt);
    for(let i=0;i<rows.length;i++){
      const [x,y,z,w,d]=rows[i];
      for(let j=0;j<sides;j++){
        const a=j*2*Math.PI/sides,u=w*Math.sin(a)*.001,v=d*Math.cos(a)*.001,k=rest.length/3;
        rest.push(x*.001+u*c,y*.001-u*s,z*.001+v);
        if(bent){
          const [X,Y,Z,phi]=bent[i];
          folded.push(X*.001+u*c,Y*.001+v*Math.sin(phi)-u*s,Z*.001+v*Math.cos(phi));
        }else folded.push(x*.001+u,y*.001,z*.001+v);
        if(!i)continue;
        const n=j===sides-1?k+1-sides:k+1;
        indices.push(k-sides,n-sides,n,n,k,k-sides);
      }
    }
  }
  // Head and coat profiles: height, half-width, projection towards the
  // nose, projection towards the nape. The boy faces local -Z.
  const profile=(rows,n)=>loft(rows.map(([y,w,f,b])=>[0,y,(b-f)/2,w,(b+f)/2]),n);
  const skull=part(()=>{
    profile([[-82,0,34,-34],[-67,46,80,37],[-45,69,95,79],[-24,81,98,99],[-4,82,94,111],
      [7,81,97,115],[16,80,104,116],[40,78,101,112],[69,70,94,97],[98,54,76,80],[122,0,0,0]],20);
    // Bridge, upturned tip, philtrum and the dip above the upper lip.
    profile([[-57,0,85,-85],[-51,17,109,-65],[-47,20,112,-70],[-40,17,104,-67],[-34,12,104,-67],
      [-29,13,119,-70],[-24,12,124,-70],[-19,11,123,-70],[-16,10,117,-70],[1,9,101,-72],[15,15,100,-75]]);
    for(const s of [-1,1])loft([[s*77,-46,5,0,0],[s*83,-34,8,10,13],[s*87,-8,10,13,18],[s*86,4,11,10,14],[s*82,10,11,0,0]]);
    profile([[-84,0,-69,69],[-60,70,-35,105],[-34,85,-6,123],[8,96,46,131],[45,99,94,124],
      [76,95,109,117],[108,83,97,104],[132,59,64,76],[145,32,35,39],[150,0,0,0]],18);
    // Uneven cowlicks, split fringe, flattened hair behind the ears.
    const lock=(x,y,z,X,Y,Z,w,d,arc=0)=>loft([[x,y,z,w,d],
      [mix(x,X,.48),mix(y,Y,.48),mix(z,Z,.48)+arc,w*.74,d*.64],
      [mix(x,X,.8),mix(y,Y,.8),mix(z,Z,.8)+arc*.63,w*.32,d*.25],[X,Y,Z,0,0]],7);
    lock(14,99,-61,-12,38,-112,48,42,-17);
    lock(42,85,-73,43,18,-88,35,38,-16);
    lock(-26,92,-62,-43,51,-128,41,36,-22);
    lock(-5,75,-80,-26,12,-128,22,23,-20);
    lock(-18,87,-82,-48,49,-158,34,31,-13);
    lock(-64,67,-53,-83,-18,-64,30,39,-12);
    lock(-12,110,-44,-38,85,-151,47,47,-10);
    lock(13,103,-34,4,132,-122,47,49,4);
    lock(-14,116,2,-51,167,-41,45,43,16);
    lock(-25,119,12,-53,154,83,41,36,-12);
    lock(-11,116,12,-17,161,29,27,26,-9);
    lock(20,92,41,-9,118,129,43,42,9);
    lock(-15,72,83,-39,52,146,32,37,6);
    lock(26,52,86,3,14,158,38,43,12);
    lock(7,24,96,-7,-36,145,40,36,8);
    lock(-13,-14,85,-30,-70,129,38,37,10);
    lock(-20,4,93,-52,-37,151,29,31,3);
    lock(32,-33,68,41,-102,87,31,33,7);
    for(const s of [-1,1]){
      lock(s*64,81,15,s*119,64,27,32,55);
      lock(s*73,71,-3,s*107,6,-36,32,46);
      lock(s*67,3,56,s*94,-74,71,29,38);
      lock(s*39,98,-6,s*100,134,-46,35,42);
    }
  });
  const jaw=part(()=>profile([[-107,0,65,-65],[-104,25,91,-43],[-98,33,101,-22],[-88,40,103,2],
    [-73,50,99,19],[-65,55,106,24],[-60,40,108,18],[-55,22,103,2],[-46,0,63,-63]],14));
  const coat=part(()=>{
    profile([[-80,94,70,82],[-48,153,106,110],[47,154,117,97],[64,161,121,101],[76,150,109,94],
      [126,166,122,105],[176,151,115,96],[285,160,133,108],[353,180,127,121],[415,195,96,118],
      [456,171,85,112],[482,108,65,88],[501,53,56,62]],14);
    profile([[428,168,81,95],[465,172,91,97],[491,127,82,98],[512,86,78,97],[545,59,48,83]]);
    profile([[487,81,80,100],[517,80,72,104],[551,77,52,92],[559,75,46,87]]);
    for(const s of [-1,1])loft([[s*109,84,-63,17,13],[s*108,324,-93,18,13],[s*129,457,-58,19,21],
      [s*125,488,7,20,31],[s*116,485,62,18,29],[s*101,353,94,17,16]],7);
  });
  const bone=rows=>part(()=>loft(rows.map(([y,w,d=w,z=0])=>[0,y,z,w,d])));
  const neck=bone([[-40,44],[200,49],[800,55],[1050,51]]);
  const side=()=>({
    thigh:bone([[-115,53],[0,86],[310,84],[625,71],[785,75],[901,65],[1000,65],[1120,43]]),
    calf:bone([[-130,34],[0,66],[173,72],[309,63],[485,67],[786,49],[808,57],[860,54],[1000,45]]),
    shoe:part(()=>profile([[-79,54,151,57],[-64,61,162,67],[-41,59,161,66],[-23,55,149,66],
      [-8,53,89,66],[16,53,58,60],[66,55,58,58],[73,58,61,63]])),
    sleeve:bone([[-220,26],[-135,54],[0,67],[208,70],[485,66],[638,60],[709,67],[792,59],[896,63],[1005,60],[1126,34]]),
    cuff:bone([[-133,35],[0,57],[170,56],[480,47],[608,52],[684,44],[751,46],[773,37],[871,38],[886,30],[1040,27]]),
    glove:part(()=>{
      profile([[-31,29,21,22],[4,30,22,21],[33,38,20,19],[63,40,17,16],[78,38,15,13],[85,29,12,9]]);
      for(const digit of fingers){
        const [x,y]=digit[0],last=digit.at(-1);
        const rows=[...digit,[last[0],last[1]+8,last[2],0,0]];
        loft(rows,8,rows.map(([a,b],i)=>{
          const bend=i*.38,length=(b-y)*.82;
          return [mix(x,a,.13),y+length*Math.cos(.49*bend),-length*Math.sin(.49*bend),bend];
        }));
      }
      const rows=[...thenar,[83,60,-15,7,7],[86,61,-15,0,0]];
      loft(rows,8,rows.map(([x,y,z],i)=>[x*.67,y+i*5,z-i*5,0]),1.04);
    })
  });
  const left=side(),right=side(),geometry=new T.BufferGeometry();
  const bare=indices.length,lamp=bone([[-111,26],[46,26],[62,38],[104,44],[119,44]]);
  const positions=new T.BufferAttribute(new Float32Array(rest.length),3).setUsage(T.DynamicDrawUsage);
  geometry.setAttribute('position',positions);geometry.setIndex(indices);
  geometry.boundingSphere=new T.Sphere(new T.Vector3(0,.98,0),1.4);
  return {geometry,skull,jaw,coat,neck,left,right,lamp,bare};
}

export function boyRig(scene,gear){
  const rig=pattern(),body=new T.Mesh(rig.geometry,new T.MeshDepthMaterial({colorWrite:false,side:T.DoubleSide}));
  const hand=spread(gear);scene.add(hand);
  const m=new T.Matrix4(),head=new T.Matrix4(),q=new T.Quaternion(),euler=new T.Euler();
  const axis=new T.Vector3(),up=new T.Vector3(0,1,0),scale=new T.Vector3(),p=new T.Vector3();
  function span(draw,x,y,z,X,Y,Z,length=1){
    const d=axis.set(X-x,Y-y,Z-z).length();
    q.setFromUnitVectors(up,axis.divideScalar(d));
    draw(m.compose(p.set(x,y,z),q,scale.set(1,d/length,1)));
  }
  function wrist(g,y,raise,cup,reach,stride){
    const wave=Math.sin(Math.PI*raise),angle=1-raise;
    p.set(mix(-.565*Math.sin(reach)+.052*angle,-.127,cup),y-.136-.397*angle-.038*cup,
      mix(-.565*Math.cos(reach)+.049*angle-.025*wave,-.23,cup));
    q.setFromEuler(euler.set(.4*angle,mix(reach+.12,1.73,cup),-.12*angle+.58*cup,'YXZ'));
    const blend=smooth(0,.43,raise);
    if(blend<1){
      p.x=mix(-.208,p.x,blend);p.y=mix(y-.681+.26*stride,p.y,blend);
      p.z=mix(-.081-.152*stride+.23*Math.sin(g.bob)*stride,p.z,blend);
      q.slerp(idle,1-blend);
    }
    return blend;
  }
  function show(g,raise,reach,stride){
    hand.visible=raise>0;
    if(!hand.visible)return;
    wrist(g,g.stance,raise,0,reach,stride);
    hand.position.copy(p).applyQuaternion(body.quaternion).add(g.player);
    hand.quaternion.multiplyQuaternions(body.quaternion,q);
  }
  function pose(g,stride,raise,cup,speech,reach){
    const y=Math.max(.76,g.stance),bend=smooth(1.5,.90,y),shoulder=y-.211,hip=Math.max(.32,shoulder-.482+.22*bend);
    const back=.075+.15*bend;
    span(rig.coat,0,hip,back,0,shoulder,.069,.48);
    span(rig.neck,0,shoulder,.073,0,y-.047,.026);
    head.makeRotationFromEuler(euler.set(-.18*bend+.106*cup-.037*raise+.045*speech,
      (.89-reach)*raise*.84,0,'YXZ')).setPosition(0,y,.005-.015*cup);
    rig.skull(head);rig.jaw(m.copy(head).multiply(mouth.makeTranslation(0,-.013*speech,.004*speech)));
    for(let side=-1;side<=1;side+=2){
      const arm=side===-1?rig.left:rig.right,swing=side*Math.sin(g.bob)*stride,lift=Math.max(0,-side*Math.cos(g.bob))*stride;
      const knee=hip*.56+.08*lift,kz=-.31*bend+.22*swing,foot=.079+.27*lift,fz=.51*swing+.21*lift+.11*bend;
      span(arm.thigh,side*.087,hip,back,side*.104,knee,kz);
      span(arm.calf,side*.104,knee,kz,side*.103,foot,fz);
      arm.shoe(m.makeRotationY(-side*.11).setPosition(side*.103,foot,fz));
      const gesture=side===-1?raise:0,lit=side===1&&g.lamp?1:0;
      const ex=side*(.204+.135*gesture-.056*cup*gesture),ey=shoulder-.275+.124*gesture-.073*gesture*cup,
        ez=mix(.038-.151*swing,-.303+.113*gesture*Math.sin(reach),gesture);
      span(arm.sleeve,side*.15,shoulder,.069,ex,ey,ez);
      if(gesture){
        const blend=wrist(g,y,gesture,cup,reach,stride);
        arm.glove(m.makeRotationFromQuaternion(q).setPosition(p),Math.max(cup,1-blend));
      }else{
        p.set(side*.208,shoulder-.47+.26*stride+.31*lit,-.081-.196*lit-.152*stride-.23*swing);
        arm.glove(m.makeRotationX(lit?-1.58:-2.92+.48*stride).setPosition(p),1);
      }
      if(lit)rig.lamp(m.makeRotationX(-Math.PI/2).setPosition(p));
      span(arm.cuff,ex,ey,ez,p.x,p.y,p.z);
    }
    rig.geometry.setDrawRange(0,g.lamp?Infinity:rig.bare);
    rig.geometry.attributes.position.needsUpdate=true;
  }
  const mouth=new T.Matrix4(),idle=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-2.92);
  return {body,pose,show};
}
