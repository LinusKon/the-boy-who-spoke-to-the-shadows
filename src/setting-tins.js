import * as T from 'three';
import {smooth} from './rules.js';
import {shapes} from './armory/shapes.js';
import {glove,pivot,sleeve,thumb} from './armory/tailor.js';

// Left hand (the lamp stays in his right). The origin is the twine between
// the pads. Both moving fingers turn inside the leather of a knuckle.
export function pinch(finishes){
  const hand=shapes(finishes,({put})=>{
    const axis=[0,0,-1],wrist=sleeve(put,[-121,57,19],[-.48,.09,.87],axis,1030);
    const palm=glove(put,wrist,axis,[[-109,55,6,31,21],[-91,53,-7,36,20],[-68,51,-18,40,17],[-50,49,-26,38,15]],[
      [[-47,48,0,10,12],[-36,47,-1,10.5,11],[-30,45,-2,10,10]],
      [[-43,49,-19,10,13],[-23,46,-20,10,10.6],[-10,34,-23,9.8,9.4],[-13,19,-24,8.8,8.8],[-27,15,-23,8.4,8]],
      [[-46,47,-38,9.6,12],[-29,42,-41,9.6,10],[-20,29,-43,9.1,9],[-26,17,-43,8.4,8.2],[-39,17,-41,8,7.8]],
      [[-54,43,-56,8.6,11],[-40,38,-59,8.6,9.2],[-34,25,-60,8.2,8.2],[-40,17,-58,7.8,7.6],[-51,19,-55,7.4,7.1]]
    ]);
    thumb(put,[[-111,53,17,13,13],[-94,44,22,20,18],[-75,32,25,20,18],[-62,24,26,16,15],[-52,20,25,14,13]],axis,-.52,palm);
  });
  const index=shapes(finishes,({put})=>pivot(put,[[-9,2,1,10,10],[0,0,0,10.5,10.5],[15,-5,-4,10,10],
    [27,-17,-10,9.5,9],[33,-32,-12,9,8.7],[31,-45,-10,8.8,8.3]],[0,0,-1]));
  const pad=shapes(finishes,({put})=>pivot(put,[[-11,5,0,14,13],[0,0,0,14.8,14],[15,-8,-1,13,12],
    [32,-16,-5,11.8,11.4],[48,-21,-13,11,10.7]],[0,0,1],-.54));
  index.position.set(-30,45,-2);pad.position.set(-52,20,25);
  hand.add(index,pad);hand.scale.setScalar(.001);
  return {hand,index,pad};
}

const height=.201,stop=-.23,axis=new T.Vector3(1,0,0),delta=new T.Vector3();
const post=new T.Vector3(),previous=new T.Vector3(),next=new T.Vector3();
function span(piece,a,b){
  piece.position.lerpVectors(a,b,.5);
  piece.scale.x=(delta.subVectors(b,a).length()+.001)/.14;
  piece.quaternion.setFromUnitVectors(axis,delta.normalize());
}

export function settingTins(finishes,build){
  const strand=build(({wire})=>wire([[-.07,0,0],[.07,0,0]],.0032,0xe8d9b4));
  // A rolling hitch. The short end stays on the taut line when he lets go.
  const hitch=build(({put,wire})=>{
    for(let i=-1;i<=1;i++)put(new T.TorusGeometry(.0053,.0024,6,16),i*.0045,0,0,0xe0ce9e,3,0,Math.PI/2,.16);
    wire([[.008,0,-.005],[.01,.006,.002],[0,.005,.007],[-.006,-.003,.006],[-.003,-.015,.008],[.003,-.032,.006]],.0024,0xd9c494);
  });
  let grip;
  function fit(model){
    model.hitch=hitch.clone();model.body.add(model.hitch);
    model.slack=new T.Group();
    for(let i=0;i<9;i++)model.slack.add(strand.clone());
    model.body.add(model.slack);
  }
  function letGo(model){
    if(grip?.hand.parent===model.body)grip.hand.removeFromParent();
    model.away=true;
  }
  function tighten(model){
    model.slack.removeFromParent();model.slack=null;model.span.visible=true;
    for(const {pivot,s} of model.tins)pivot.position.set(s*.051,height,0);
    model.hitch.position.set(stop,height,0);
  }
  function clear(model){
    if(model.slack)tighten(model);
    letGo(model);model.hitch.visible=false;
  }
  function set(model,t,g,xr){
    const age=g.time-t.armed+.75;
    if(age>=.75){
      if(model.slack)tighten(model);
      if(!model.away)letGo(model);
      return;
    }
    const draw=smooth(.012,.29,age),loose=1-draw,heave=4*draw*loose;
    const lock=Math.max(0,age-.29),quiver=Math.sin(lock*38)*Math.exp(-11*lock);
    const point=model.hitch.position;
    if(loose){
      point.set(stop+.133*loose-.009*heave,height-.067*loose+.048*heave,.125*loose);
      const [left,right]=model.tins,line=model.slack.children;
      for(const {pivot,s} of model.tins){
        pivot.position.set(s*(.051-.006*loose)+.025*loose,height-.006*loose+.024*heave,.05*loose);
      }
      // Only the free side of the slipknot sags. Beyond his fingers the
      // weight of the cans keeps each of the three short runs straight.
      model.span.visible=false;
      post.set(-t.width,height,0);previous.copy(post);
      for(let i=0;i<6;i++){
        const u=(i+1)/6;
        next.lerpVectors(post,point,u);next.y-=.15*loose*u*(1-u);
        span(line[i],previous,next);previous.copy(next);
      }
      span(line[6],point,left.pivot.position);
      span(line[7],left.pivot.position,right.pivot.position);
      span(line[8],right.pivot.position,post.set(t.width,height,0));
    }else if(model.slack)tighten(model);
    for(const {pivot,s} of model.tins){
      pivot.rotation.x-=(.25+.09*s)*heave+(.17+.05*s)*quiver;
      pivot.rotation.z+=(.12*s-.13)*heave+.085*quiver;
    }

    // If he steps away or turns, the sleeve follows the shoulder out of
    // frame. Walking back to the trap must never bring the hand back.
    if(model.away)return;
    const dx=g.eye.x-t.x,dz=g.eye.z-t.z,dy=g.eye.y-t.y-height;
    const depth=dx*Math.sin(t.yaw)+dz*Math.cos(t.yaw),range=dx*dx+dy*dy+dz*dz;
    const turn=g.yaw+g.shoulder-t.yaw;
    if(xr||g.hidden||g.gun.out||g.look.y>-.03||model.withdraw===undefined&&range>1.05)return letGo(model);
    model.withdraw=Math.max(model.withdraw??0,smooth(.41,.21,depth),smooth(1.05,1.31,range),smooth(.84,.39,Math.cos(turn)));
    if(model.withdraw===1)return letGo(model);
    grip??=pinch(finishes);
    const {hand,index,pad}=grip;
    if(hand.parent!==model.body)model.body.add(hand);
    const away=Math.max(model.withdraw,1-smooth(-.25,-.027,age)+smooth(.39,.705,age));
    const open=Math.max(model.withdraw,1-smooth(-.12,.003,age)+smooth(.33,.443,age));
    index.rotation.set(.49*open,0,.17*open);
    pad.rotation.set(-.32*open,-.41*open,-.14*open);
    const reach=Math.sin(turn)*smooth(.18,.5,dy);
    hand.position.set(point.x-(.32-.35*reach)*away,point.y+.24*away+.018*open,point.z+.48*away);
    hand.rotation.set(-.46*Math.atan2(dy,depth)+.12*heave-.13*away,.68*reach,0,'YXZ');
  }
  return {fit,set,clear};
}
