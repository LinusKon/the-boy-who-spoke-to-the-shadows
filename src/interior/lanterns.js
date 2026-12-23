import {ShaderMaterial} from 'three';
import {light} from './family.js';

const tin=0x544531, wood=0x916845;

// The scan's chimney is as opaque as the frame. This skin lies on it, under
// the guard wires, and finds the flame in the axis of the glass from any side.
const chimney=[[.0235,.0635],[.0362,.0765],[.0435,.089],[.0498,.101],[.0526,.113],[.0532,.125],[.0527,.137],[.0501,.149],[.0468,.161],[.0422,.173],[.0328,.185]];
const lit=wick=>new ShaderMaterial({uniforms:{wick:{value:wick.color}},
  vertexShader:`
    varying vec3 vOut,vEye;varying float vRise;
    void main(){
      vRise=uv.y/.135;vOut=normalize(mat3(modelMatrix)*normal);
      vec4 p=modelMatrix*vec4(position,1.);
      vEye=cameraPosition-p.xyz;gl_Position=projectionMatrix*viewMatrix*p;
    }`,
  fragmentShader:`
    uniform vec3 wick;varying vec3 vOut,vEye;varying float vRise;
    void main(){
      vec3 eye=normalize(vEye),out_=normalize(vOut);
      vec2 across=normalize(vec2(eye.z,-eye.x)+1e-5);
      float side=dot(out_.xz,across),face=max(0.,dot(out_,eye));
      // Height at which this ray crosses the axis, in units of the glass.
      float rise=vRise-.3*face*eye.y;
      float body=smoothstep(.13,.27,rise)*(1.-smoothstep(.45,.83,rise));
      float flame=body*exp(-pow(side/(.1+.13*body),2.));
      float soot=smoothstep(1.03,.52,vRise)*smoothstep(-.06,.13,vRise);
      vec3 glass=vec3(.055,.0165,.0032)*(.34+.9*face*face)*soot;
      gl_FragColor=vec4(wick*(glass+flame*vec3(.94,.55,.2)),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});

const tins=[0xc9b79e,0xb8a58f,0xd6c8b4];
export function burning(k,x,y,z,turn,size,tone) {
  k.mats.chimney??=lit(k.mats.wick);
  k.at(x,y,z,turn,()=>{
    k.scan('lantern',0,0,0,0,{scale:size,tint:tins[tone%3]});
    // It sits three millimetres out of true.
    k.turned('chimney',0xffffff,.001*size,0,.0034*size,chimney,size,size,28);
  });
}

// The same hurricane lamp is used at the gate, in the bedrooms and on the gallery.
// The flame and the point source share the axis of the chimney.
export function hurricane(k,x,y,z,power,range,always=false) {
  k.at(x,y,z,always?Math.PI/2:0,()=>{
    burning(k,0,0,0,2.4*Math.round(3*x+5*z+7*power),1.36,Math.round(4*power));
    light(k,0,.239,0,power,range,always);
    k.space.lights.at(-1).oil=true;
  });
}

export function porchLamps(k) {
  for(const z of [6.908,8.711]) {
    k.beam('iron',tin,-1.237,2.838,z,-1.237,2.115,z,.007);
    hurricane(k,-1.237,1.633,z,13.7,6.37,true);
  }
}

// Position the *actual* lamp in the view cone of each hide instead of adding fill lights.
export function refugeLamps(k,id) {
  function sconce(x,z,y,angle,freestanding=false) {
    k.at(x,0,z,angle,()=>{
      if(freestanding) {
        k.box('oak',wood,0,1.705,0,.113,3.41,.128);
        k.block(0,1.705,0,.113,3.41,.128);
      }
      k.box('oak',wood,0,y+.298,.083,.126,.925,.049);
      k.box('oak',wood,0,y-.023,.221,.393,.046,.357);
      k.beam('iron',tin,0,y-.26,.118,0,y-.046,.371,.022,true);
      k.beam('iron',tin,0,y+.716,.091,0,y+.716,.337,.017);
      k.beam('iron',tin,0,y+.716,.255,0,y+.458,.255,.007);
      hurricane(k,0,y,.255,4.7,5.55);
    });
  }
  function stool(x,z) {
    k.at(x,0,z,.108,()=>{
      k.block(0,.368,0,.331,.751,.337,false);
      k.shade(0,0,.82,.78);
      k.cyl('oak',wood,0,.327,0,.184,.049,1,14);
      for(let j=0;j<3;j++) {
        const a=j*Math.PI*2/3;
        k.beam('oak',wood,.149*Math.sin(a),0,.149*Math.cos(a),.099*Math.sin(a),.331,.099*Math.cos(a),.022);
      }
      hurricane(k,0,.352,0,4.15,4.98);
    });
  }
  switch(id) {
    case 'linen': sconce(.961,4.973,1.043,Math.PI);sconce(4.321,4.971,1.162,Math.PI);break;
    case 'bed':
      if(k.house==='farm') stool(3.29,6.471);
      else if(k.house==='white') stool(2.914,3.608);
      else stool(3.722,3.62);
      break;
    case 'aisle': sconce(-.463,18.032,1.823,0);break;
    case 'box2': sconce(1.584,5.97,1.025,Math.PI);break;
    case 'hay': sconce(4.98,4.959,.877,-Math.PI/2);break;
    case 'loft': sconce(8.49,5.667,.943,Math.PI,true);break;
    case 'gallery': sconce(4.68,5.189,.86,Math.PI,true);break;
  }
}
