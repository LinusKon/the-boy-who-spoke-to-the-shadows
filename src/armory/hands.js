import * as T from 'three';
import {shapes} from './shapes.js';
import {glove,pivot,sleeve,thumb} from './tailor.js';

// Each pattern runs from the wrist through the four knuckles. Finger rows
// describe successive centres and the two radii of the leather at that point.
function support({put}){
  const axis=[0,0,1],wrist=sleeve(put,[-64,-94,63],[-.51,-.57,.69],axis);
  const fingers=[];
  for(let i=0;i<4;i++){
    const z=-33+i*18.8,h=[0,4,-2,-12][i],r=[10.1,10.2,9.5,8.6][i],short=i===3?4:0;
    fingers.push([[9-short,-51,z,r,12],[22,-44-short,z-3,r,10.2],[28,-25-short,z-6,r*.96,r],
      [25,-10-h,z-10,r*.86,r*.83],[19,1+h,z-13,r*.86,r*.8]]);
  }
  const palm=glove(put,wrist,axis,[[-51,-75,43,32,22],[-32,-60,19,38,20],[-13,-54,5,40,16],[2,-51,-2,39,14]],fingers);
  thumb(put,[[-56,-79,44,14,14],[-47,-65,34,21,19],[-38,-44,18,20,17],[-33,-28,4,15,14],
    [-30,-17,-10,13,12],[-28,-9,-26,11,11],[-24,-3,-42,10.7,10]],[-1,0,0],undefined,palm);
}
function firing({put}){
  const axis=[0,1,0],wrist=sleeve(put,[56,-59,220],[.47,-.38,.79],axis);
  const fingers=[];
  for(let i=2;i>=0;i--){
    const z=113+i*11,y=-48-i*16,r=10-i*.63;
    fingers.push([[29,y,z+15,r,12],[18,y-4,z,r,r],[-1,y-4,z-3,r*.91,r*.96],
      [-17,y,z+3,r*.86,r*.84],[-24,y+7,z+17,r*.84,r*.84]]);
  }
  // The forefinger rotates on its own pivot inside this knuckle.
  fingers.push([[32,-29,119,10,13],[32,-29,111,10,11],[31,-30,105,9.6,9]]);
  const palm=glove(put,wrist,axis,[[45,-50,198,32,21],[37,-46,179,39,21],[33,-46,156,41,19],[32,-49,136,38,16]],fingers);
  thumb(put,[[40,-39,195,11,10],[33,-22,174,17,17],[24,-13,157,18,18],[14,-6,147,16,15.5],
    [3,-1,138,14,13],[-4,0,134,12,11]],axis,-.48,palm);
}
function loading({put}){
  const axis=[0,1,0],wrist=sleeve(put,[-74,-26,79],[-.3,-.81,.51],axis,480);
  // The index presses the brass head. The opposing thumb bears on the lip,
  // not the red paper, so neither finger has to enter the chamber to seat it.
  const palm=glove(put,wrist,axis,[[-63,-19,69,31,22],[-52,-12,60,34,20],[-36,-7,53,38,19],[-20,-4,47,38,16]],[
    [[-22,-30,50,9,12],[-9,-27,46,8.6,9.3],[-1,-23,39,8.3,8.1],[-1,-22,30,7.9,7.7],[-11,-21,24,7.4,7.2]],
    [[-17,-13,51,9.6,13.5],[-2,-11,47,9.3,10.7],[9,-8,39,9,9.1],[10,-8,27,8.4,8.6],[2,-10,20,8.2,8.1]],
    [[-16,5,48,10,14],[-1,7,44,9.8,11],[14,8,37,9.3,9.5],[17,7,25,8.7,8.5],[10,5,16,8.3,8.2]],
    [[-22,22,37,10,12],[-6,26,30,9.8,10.1],[6,25,17,9.7,9.7],[10,17,6,8.9,9.2],[7,6.4,-2.4,8.8,8.5]]
  ]);
  thumb(put,[[-67,-24,69,12,12],[-53,-21,54,19,17],[-40,-19,40,17,16],[-29,-15,29,13,13],
    [-19,-11,21,11.7,11.3],[-9,-7,18,10.6,10.1]],[0,1,0],undefined,palm);
}

// Right hand, lens towards -Z. The fingertips curl around the far cheek
// of the 58 mm case and the thumb pad settles onto the ridged rocker.
export function torchHand(mats){
  const grip=shapes(mats,({put})=>{
    const axis=[0,0,-1],wrist=sleeve(put,[55,-47,55],[.48,-.87,.15],axis,370,3.45);
    const fingers=[];
    for(let i=0;i<4;i++){
      const z=40-19*i,r=[8.8,9.6,10.1,9.8][i],rise=[-6,2,6,3][i];
      fingers.push([[13,-39,z,r,11.8],[-8,-38,z-1,r,10.3],[-28,-27,z-2,r*.96,9.6],
        [-38,-8+rise*.34,z-4,r*.9,9.1],[-36,9+rise,z-6,r*.88,8.6]]);
    }
    const palm=glove(put,wrist,axis,[[49,-32,39,32,23],[39,-28,23,38,23],[28,-32,16,39,17],[16,-39,11,38,13]],fingers);
    thumb(put,[[51,-43,48,13,12],[46,-29,33,21,20],[46,-6,18,27,19],[43,16,1,20,16],
      [31,34,-18,14.8,13.4],[15,45,-34,12.8,12],[1,47,-46,11.4,10.9]],[0,1,1],.59,palm);
  });
  // Roll the thumb off the switch without opening the fist. A relative
  // target keeps the folded seam welded to the palm at the saddle.
  const skin=grip.children[1],geo=skin.geometry,p=geo.attributes.position;
  const lift=new T.BufferAttribute(new Float32Array(p.count*3),3);
  for(let i=0;i<p.count;i++){
    if(p.getX(i)<-20)continue;
    const u=T.MathUtils.smoothstep(p.getY(i),10,45);
    lift.setXYZ(i,5*u,9*u,12*u);
  }
  geo.morphTargetsRelative=true;geo.morphAttributes.position=[lift];
  skin.updateMorphTargets();
  grip.scale.setScalar(.001);return grip;
}

// Left hand over the tail, +X towards the player. Keep the same cutting
// pattern as the fingers close from the fluted cap onto the narrower cell.
// For the last push the pads clear the rim and the thumb rolls onto the base.
export function changingHand(mats){
  let wrist;
  function pose(radius,press){
    return shapes(mats,({put})=>{
      const axis=[-1,0,0],r=radius,z=press*24;
      wrist??=sleeve(put,[16,-42,93],[-.28,-.7,.65],axis,370,-1.45);
      // Pinch the end, not the whole barrel. The index bears on the crown
      // while the little finger and ring finger fold behind the cap.
      const fingers=[
        [[24,20,48,10.3,13],[21,r+5,33,10.4,11.7],[15,r+10,16+z*.4,9.8,10.2],
          [10,r+8,2+z*.8,9.2,9.5],[6,r+7,-8+z,8.8,8.6]],
        [[5,22,49,10.4,12],[0,r+6,33,10.3,11],[-7,r+9,14+z*.45,9.7,10.4],
          [-11,r+6,2+z*.82,9.4,9.5],[-13,r+4,-8+z,8.7,8.7]],
        [[-14,19,51,9.8,11],[-20,28,35,9.8,10.6],[-26,28,18,9.4,9.6],
          [-31,21,7,8.8,9.3],[-36,12,2,8.2,8.5]],
        [[-31,12,54,8.8,10],[-37,19,38,8.9,9.6],[-41,16,23,8.6,9.2],
          [-43,7,15,8.2,8.4],[-42,-3,13,7.7,7.9]]
      ];
      const palm=glove(put,wrist,axis,[[11,-29,80,33,24],[8,-15,68,37,23],
        [3,0,58,39,20],[-1,12,53,39,15]],fingers);
      thumb(put,[[18,-39,89,14,14],[25,-26,73,22,21],[29,-15,57,24,19],
        [28,-16,40,18,16],[22,-r*.62-7,24,14,13],[14,press?-15:-r-5,press?14:10,12.5,12],
        [6,press?-3:-r-8,press?11:-6,11.5,10.6]],[0,1,0],.61,palm);
    });
  }
  const grip=pose(31,0),poses=[pose(17,0),pose(17,1),pose(40,0)];
  const skin=grip.children[1],morph=skin.geometry.morphAttributes;
  for(const name of ['position','normal']){
    morph[name]=poses.map(hand=>hand.children[0].geometry.attributes[name]);
  }
  skin.updateMorphTargets();
  return {grip,bend:skin.morphTargetInfluences};
}

// The sheet lies in local XY. The thumb flattens on its front face by the
// old fingerprint; the other four pads fan out behind the curled corner.
export function paperHand(mats){
  const grip=shapes(mats,({put})=>{
    const axis=[-.36,.92,0],wrist=sleeve(put,[-209,-215,35],[-.37,-.72,.59],axis);
    const fingers=[];
    for(let i=0;i<4;i++){
      const x=-164-i*5,y=-166+i*17.2,r=[8.1,9.2,9.9,9.5][i],rise=[7,10,13,17][i],end=[-121,-104,-99,-111][i];
      fingers.push([[x,y,-9,r,11],[x+14,y+rise,-10,r,r],[x+34,y+rise+7,-8,r*.93,r*.9],
        [end-10,y+rise+8,-7,r*.87,r*.85],[end,y+rise+6,-6,r*.84,r*.82]]);
    }
    const palm=glove(put,wrist,axis,[[-201,-196,23,30,22],[-191,-175,10,32,20],[-182,-157,-2,36,17],[-174,-143,-8,36,14]],fingers);
    thumb(put,[[-207,-211,30,10,11],[-194,-194,33,17,18],[-181,-174,30,21,17],[-167,-151,24,17,15],
      [-151,-130,18,13.2,12.6],[-136,-118,14,11.7,10.5],[-119,-110,12.5,11.3,10.1]],[-.64,.77,0],.68,palm);
  });
  grip.scale.setScalar(.001);grip.visible=false;return grip;
}
export function hands(mats){
  const left=shapes(mats,support),right=shapes(mats,firing),pinch=shapes(mats,loading);
  const index=shapes(mats,({put})=>pivot(put,[[1,2,13,9,9],[0,0,0,10.3,10.6],[-6,-9,-18,9.9,9.8],
    [-17,-15,-34,9.3,9.5],[-30,-18,-39,8.3,8.4],[-42,-19,-34,8.2,8.3]],[0,1,0]));
  const tip=shapes(mats,({put})=>pivot(put,[[8,-2,8,11,10],[0,0,0,13.3,12.8],[-12,1,-17,12.2,12.5],
    [-17,0,-36,11.6,11.3],[-16,-2,-55,10.8,10.8]],[0,1,0],-.62));
  tip.position.set(-4,1,136);index.position.set(32,-29,100);
  pinch.scale.setScalar(.93);
  right.add(tip,index);
  return {left,right,thumb:tip,index,pinch};
}
