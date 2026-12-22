import * as T from 'three';
import {clamp,smooth} from './rules.js';

const pi=Math.PI,half=pi/2,hemp=0xe6c68b,iron=0x534e46,steel=0xbfbcaa,brass=0xd39b51,oak=0xc68a51,red=0xac3924;
const sides=[-1,1];

function hammer({put,box,wire,turn}){
  // Two hewn cheeks clamped into a single iron-bound maul. The straps
  // overhang the timber; their lower edges take the weight when it lands.
  for(const s of sides){
    box(0,s*.054,0,.846,.11,.204,.014,s>0?oak:0x9c633a);
    for(let i=0;i<13;i++){
      const x=.145*Math.sin(i*17),y=s*(.012+.0068*i);
      put(new T.BoxGeometry(.063+.12*Math.cos(i)**2,.002+(i%3)*.001,.002),x,y,.102,i%3?0x784225:0xedb572,0,0,0,.039*Math.sin(i));
    }
    const x=s*.324;
    box(x,0,0,.092,.237,.223,.012,iron,1);
    for(const a of sides){
      box(x+.038*a,0,0,.01,.24,.227,.005,0x91816c,1);
      for(const f of sides)turn(x,a*.073,f*.112,.014,.014,.016,brass,1,half);
    }
    for(let i=-1;i<=1;i++){
      const u=s*.219+i*.014;
      wire([[u,.1,-.058],[u,.11,.072],[u,.092,.104],[u,-.091,.104],[u,-.11,.074],
        [u,-.11,-.074],[u,-.091,-.104],[u,.091,-.104],[u,.11,-.047]],.0078,i?hemp:0x9d9b5a);
    }
    for(const y of [-.05,.053])put(new T.BoxGeometry(.024,.115,.208),s*(.068-y*.42),y,0,red,0,0,0,s*.4);
  }
  box(0,-.104,0,.357,.024,.178,.005,iron,1);
  for(let i=-2;i<=2;i++)box(i*.069,-.115,0,.039,.014,.139,.003,0x877d6d,1);
}

function catchPlate({box,turn}){
  box(0,.374,-.184,.36,.084,.042,.008,iron,1);
  for(const s of sides){
    turn(s*.143,.374,-.159,.014,.014,.02,brass,1,half);
    box(s*.07,.366,-.075,.051,.061,.196,.005,0x775134);
    turn(s*.07,.366,.021,.021,.021,.087,iron,1,half);
    turn(s*.07,.366,.07,.013,.013,.012,brass,1,half);
  }
}

function fork({box,wire,put,turn}){
  box(-.028,-.045,.036,.078,.115,.034,.005,oak);
  box(-.028,-.084,.036,.081,.023,.036,.003,red);
  put(new T.BoxGeometry(.125,.023,.03),.024,-.112,.036,iron,1,0,0,-.45);
  turn(.069,-.135,.036,.013,.013,.045,brass,1,half);
  for(const s of sides)wire([[.069,-.135,.036],[.114,-.188,s*.038],[.148,-.248,s*.062]],.008,hemp);
}

// One brief spray can be live at a time: the hunter is pinned until well
// after the last chip lands. Reuse its batch and the equipment's oak shader.
function splinters(build){
  const count=29,shards=build(({put})=>{
    for(let i=0;i<count;i++){
      const chip=new T.TetrahedronGeometry().scale(.006,.012,.024+.049*Math.cos(17*i)**2);
      put(chip,0,0,0,i%3?0xf6c882:0xa26635,0,i,i*3,i*7);
    }
  });
  const mesh=shards.children[0],geometry=mesh.geometry,p=geometry.attributes.position;
  mesh.castShadow=false;geometry.boundingSphere=new T.Sphere(new T.Vector3(),2.2);
  p.setUsage(T.DynamicDrawUsage);
  const source=p.clone(),size=p.count/count;
  return (parent,age,height)=>{
    if(age<0||age>.83){if(shards.parent===parent)shards.removeFromParent();return;}
    if(shards.parent!==parent)parent.add(shards);
    for(let i=0;i<count;i++){
      const side=Math.sin(2.4*i),speed=.54+Math.cos(7*i)**2;
      const x=side*(.19+age*speed),z=.095+age*(.4+1.28*Math.cos(i)**2);
      const y=.93+age*(.74+1.84*side*side-5.4*age);
      const r=clamp(y*7,0,1);
      for(let k=i*size;k<(i+1)*size;k++)p.setXYZ(k,x+r*source.getX(k),y-height+r*source.getY(k),z+r*source.getZ(k));
    }
    p.needsUpdate=true;
  };
}

function deadfall(build){
  const timber=build(hammer),fixed=build(catchPlate),jaw=build(fork),spray=splinters(build);
  return body=>{
    const maul=timber.clone(),catcher=fixed.clone();
    const hooks=sides.map(s=>{
      const part=jaw.clone();part.position.set(.07*s,.366,0);part.scale.x=s;
      catcher.add(part);return part;
    });
    body.add(catcher,maul);
    return (t,time)=>{
      if(t.fallen===undefined)return;
      const age=time-t.fallen;
      const split=1.13*smooth(0,.21,age);
      hooks[0].rotation.z=-split;hooks[1].rotation.z=split;
      const hit=age-.3,fall=clamp(age/.3,0,1),slide=smooth(0,.49,hit),land=hit-.29;
      const tip=1.49*slide,bounce=Math.max(0,land);
      const rest=.122;
      const rise=land<0?(.93-rest)*(1-clamp(hit/.29,0,1)**2):.119*Math.abs(Math.sin(23*bounce))*Math.exp(-8*bounce);
      const roll=.26*Math.sin(pi*fall)+.38*Math.sin(pi*slide);
      // The near end lands first. Follow its corner down before both iron
      // straps settle, instead of sinking half the timber through the floor.
      const y=(t.height-.93)*(1-fall*fall)+rest+rise+.41*Math.sin(roll)*smooth(.07,.29,hit);
      maul.position.set(t.side*.61*slide,y-t.height,.102*fall+.55*Math.sin(tip));
      maul.rotation.set(-.56*Math.sin(pi*fall),t.side*tip,-t.side*roll,'YXZ');
      spray(body,hit,t.height);
      if(age>1.15){maul.position.y=rest-t.height;return true;}
    };
  };
}

function plate({put,box,turn,wire}){
  // Narrow timber shoe bites into a post as well as a broad wall.
  box(0,0,-.114,.089,.34,.082,.007,0x754527);
  box(0,0,-.074,.35,.264,.037,.007,0x446362);
  for(const s of sides){
    turn(0,.15*s,-.072,.009,.009,.019,steel,1,half);
    box(.142*s,0,-.053,.025,.256,.011,.003,iron,1);
    for(const a of sides)turn(.142*s,a*.112,-.047,.007,.007,.009,brass,1,half);
  }
  box(.062,.115,-.01,.071,.035,.101,.004,oak);
  put(new T.CylinderGeometry(.011,.011,.103,12),.062,.105,.035,iron,1,0,0,half);
  // Wound mainspring behind the butterfly key.
  turn(-.103,.064,-.023,.062,.062,.061,iron,1,half);
  const coil=[];
  for(let i=0;i<=82;i++){
    const a=i*.39,r=.01+i*.00057;
    coil.push([-.103+Math.cos(a)*r,.064+Math.sin(a)*r,.011]);
  }
  wire(coil,.0035,brass,1);
  turn(-.103,.064,.043,.013,.013,.102,steel,1,half);
}

function canister({box,turn,ring}){
  for(const s of sides)box(s*.021,-.013,0,.012,.044,.019,.003,brass,1);
  turn(0,-.115,-.019,.094,.094,.127,steel,1,half);
  for(const z of [-.078,-.069,.033,.046])ring(0,-.115,z,.095,.0046,0xdad6c5,1,0);
  turn(0,-.115,-.018,.095,.095,.068,red,0,half);
  for(const r of [.083,.072,.047,.042])ring(0,-.115,.045,r,.0025,0xe2d0a9,1,0);
  turn(0,-.115,.046,.036,.036,.004,0x887960,1,half);
  turn(0,-.115,.05,.015,.015,.008,brass,1,half);
}

function clapper({box,put,turn}){
  // A taper-cut wedge, held by the original red ferrule, strikes the side
  // of the tin, leaving the stamped end free to ring.
  box(0,-.077,0,.023,.163,.022,.004,0x936139);
  const outline=new T.Shape();outline.moveTo(-.06,-.178);outline.lineTo(.051,-.178);
  outline.lineTo(.051,-.121);outline.lineTo(-.06,-.16);outline.closePath();
  put(new T.ExtrudeGeometry(outline,{depth:.073,bevelSegments:1,bevelSize:.002,bevelThickness:.002}),0,0,-.037,oak);
  box(.028,-.153,0,.014,.053,.079,.002,red);
  turn(0,-.16,.037,.007,.007,.006,brass,1,half);
}

function butterfly({box,ring,turn}){
  turn(0,0,0,.017,.017,.014,brass,1,half);
  box(0,0,0,.067,.012,.009,.003,brass,1);
  for(const s of sides)ring(.042*s,0,0,.019,.005,brass,1,0);
}

function knocker(build){
  const fixed=build(plate),shell=build(canister),wedge=build(clapper),wind=build(butterfly);
  return body=>{
    const can=shell.clone(),hammer=wedge.clone(),key=wind.clone();
    can.position.set(.062,.105,.035);hammer.position.set(-.103,.064,.046);key.position.set(-.103,.064,.094);
    hammer.rotation.z=-.19;
    body.add(fixed.clone(),can,hammer,key);
    let wound=false,previous;
    return (t,time)=>{
      if(t.lastRing===undefined){
        if(wound)return;
        const windup=smooth(-.75,0,time-t.armed);
        key.rotation.z=windup*4*pi;hammer.rotation.z=-.19*windup;
        wound=windup===1;return;
      }
      const age=time-t.lastRing,spent=t.fallen!==undefined;
      if(previous===t.lastRing)return spent;
      const strike=Math.min(5,Math.floor(age/.17)),u=age-.17*strike;
      const swing=strike===5?smooth(.16,0,u):Math.abs(1-u/.085)**1.6;
      hammer.rotation.z=-.19+.46*swing;
      can.rotation.x=-.28*Math.sin(39*u)*Math.exp(-13*u);
      can.rotation.z=.20*Math.sin(34*u)*Math.exp(-12*u);
      key.rotation.z=-2*pi*smooth(0,.99,age);
      if(age>1.14){previous=t.lastRing;return spent;}
    };
  };
}

export function mechanisms(build){
  return {drop:deadfall(build),lure:knocker(build)};
}
