import * as T from 'three';
import {Batch,point,random,tau} from './mesh.js';
import {waterY} from './terrain.js';
import {smooth} from '../rules.js';

// Origin is the centre of the break, +Z towards the boy. Keep the splinters
// continuous across the cut face and down into the dark bore.
function cane() {
  const b=new Batch(),sides=32;
  const rings=[
    [-.535,.015,0x96855a],[-.35,.014,0xb79d5c],[-.244,.014,0x85703d],[-.24,.016,0xdbc37c],
    [-.235,.016,0x948053],[-.23,.014,0x80673a],[-.114,.014,0xbaa35e],[-.083,.0135,0x978457],
    [-.08,.015,0xd7b778],[-.074,.0155,0xebd894],[-.07,.0135,0x977335],[-.043,.0135,0xd7b16e],
    [-.003,.014,0xf7d999,1],[0,.014,0xf5d397,1],[0,.014,0xffedbe,1,1],
    [0,.01,0xffe7a1,1,1],[0,.01,0x754425,1,-1],[-.012,.01,0x291909,1,-1],[-.069,.01,0x130e07,0,-1]
  ];
  for(let i=0;i<=sides;i++) {
    const a=i*tau/sides,c=Math.cos(a),s=Math.sin(a);
    const split=-.021*s+.003*Math.sin(7*a)+.002*Math.cos(13*a)+(i===22?.014:i===27?.009:0);
    const grain=.97+.17*Math.sin(11*a)+.08*Math.cos(5*a)+.06*Math.sin(15*a);
    for(const [y,r,color,cut=0,face=0] of rings) {
      const p=point(c*r+.019*y,y+cut*split,s*r+.061*y);
      const n=face===1?point(0,.55,.84):point(c,0,s).multiplyScalar(face||1);
      const j=b.pos.length/3;
      b.vertex(p,n,i/sides,(y+.55)*2.4,color,face===1?1.85:grain);
      if(i&&j%rings.length)b.quad(j-rings.length-1,j-rings.length,j,j-1);
    }
  }
  // Narrow slivers peel away from the break. They start on the outer
  // wall and follow the tilt of the cut instead of crossing the opening.
  for(const i of [1,4,13,16,19,27]) {
    const a=i*tau/sides,c=Math.cos(a),s=Math.sin(a),y=-.021*s;
    b.twig([point(.013*c,y-.017,.013*s),point(.015*c,y+.002,.015*s),
      point(.019*c,y+.008+.004*c,.018*s)],[.0012,.0009,.00007],3,0xe8c285);
  }
  // Torn sheath, with a fine thread still curling off the node.
  b.twig([point(-.009,-.083,0),point(-.025,-.058,.003),point(-.061,-.036,.005),point(-.09,-.029,.001),point(-.12,-.043,-.01)],
    [.005,.006,.004,.002,.0002],6,0xc8ae63);
  b.twig([point(-.025,-.059,.003),point(-.044,-.041,.01),point(-.064,-.018,.01)],[.002,.002,.0002],4,0xf5d191);
  b.twig([point(.011,-.061,0),point(.021,-.012,.006),point(.019,.011,.008)],[.002,.0015,.0001],5,0xd8a64e);
  return b.geometry();
}

function fibres(mat) {
  const material=new T.MeshStandardMaterial({map:mat.wood.map,roughness:.32,vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 pos=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float wet=1.-smoothstep(${waterY},${waterY+.027},pos.y);
      vec3 n=(vec4(normal,0.)*viewMatrix).xyz;
      float sky=.44+.56*max(0.,dot(n,vec3(-.61,.69,.39)));
      vec3 fibre=vColor.rgb*(.32+.68*diffuseColor.rgb);
      float ridges=sin(188.5*vMapUv.x+.47*sin(vMapUv.y*25.));
      float grain=1.-smoothstep(.004,.024,fwidth(vMapUv.x));
      outgoingLight+=fibre*sky*.55;
      outgoingLight*=1.+grain*(.12*ridges+.08*sin(339.3*vMapUv.x));
      outgoingLight*=mix(vec3(1.),vec3(.51,.79,.86),wet);
      outgoingLight+=wet*vec3(.029,.056,.067)*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      #include <opaque_fragment>`);
  };
  return material;
}

// Snags of waterlogged roots, seen in silhouette against the surface from below.
function roots(group,hides,material) {
  const b=new Batch(),r=random(362);
  for(const h of hides) {
    const base=h.reed.clone().add(point(-.01,-.535,-.033).applyAxisAngle(point(0,1,0),h.angle));
    b.twig([point(base.x+.035,waterY-.81,base.z),base],[.022,.015],7,0x614c29);
    // Two submerged crowns and their clotted runners sit beyond the cane,
    // never between the player and the break, even during a full dive.
    const local=(x,y,z)=>point(h.x,waterY+y,h.z).addScaledVector(h.right,x).addScaledVector(h.forward,z);
    for(const side of [-1,1]) {
      const foot=local(.265*side,-.51,.638),fork=local(.211*side,-.028,.579);
      b.twig([foot,local(.237*side,-.16,.621),fork,local(.163*side,.039,.56),local(.034*side,.009,.552)],
        [.044,.057,.047,.023,.004],8,0x62452d,.17);
      for(let i=0;i<13;i++) {
        const x=side*r(.151,.351),z=r(.52,.657),y=r(-.041,.014);
        const root=local(x,y,z),tip=local(x*1.13,y-r(.071,.234),z-.034);
        b.twig([fork,root,local(x*.9,y-.053,z-.031),tip],[.012,.007,.003,.0004],5,i%2?0x685732:0x8d7442);
        if(i%3)continue;
        const height=h.id==='jetty.reed'?r(.26,.542):r(.453,.871);
        b.twig([root,local(x,.119,z),local(x*1.32,height,z+.085)],
          [.014,.009,.002],6,0x82723e);
      }
    }
    for(const side of [-1,1])for(let j=0;j<4;j++) {
      const a=h.yaw-side*r(.64,1.24),d=r(.71,.99);
      const start=point(h.x-Math.sin(a)*d,waterY+.006,h.z-Math.cos(a)*d);
      const end=start.clone().add(point(r(-.11,.11),r(-.24,-.086),r(-.05,.05)));
      const leaf=start.clone().add(point(.033,.016,-.048));
      b.twig([leaf.clone().add(point(.099,-.04,.026)),leaf,start,end],[.0003,.006,.009,.003],5,0x62502e);
      for(let k=0;k<7;k++) {
        const path=[start.clone().lerp(end,r())];
        for(let i=1;i<6;i++)path.push(path[i-1].clone().add(point(r(-.024,.018),r(-.052,-.008),r(-.025,.025))));
        b.twig(path,[.0021,.0019,.0016,.0012,.0008,.0001],3,k%3?0x584830:0x88714a);
      }
    }
  }
  b.add(group,material,false);
}

// A patch of capillary highlights seen from below, in world space for both eyes.
// Only the underside is drawn. Depth testing cuts out stems and dangling roots.
function surface(group,weather) {
  const wake={value:new T.Vector2()};
  const material=new T.ShaderMaterial({
    uniforms:{time:weather.time,night:weather.night,wake},transparent:true,depthWrite:false,
    vertexShader:`varying vec2 p;
      void main(){
        p=vec2(position.x,position.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 p;
      uniform float time,night;
      uniform vec2 wake;
      void main(){
        vec2 q=p+.036*sin(8.*p.yx+vec2(.81,-.67)*time);
        float d=length(p-wake);
        float eddy=sin(27.*q.y-7.*q.x+2.1*time)+.6*sin(33.*q.x+19.*q.y-1.8*time);
        float wind=.52+.23*sin(12.*q.x+1.37*time)+.25*sin(7.*q.y-.73*time);
        float light=smoothstep(.1,1.5,eddy)*wind;
        float chop=sin(dot(q,vec2(49.,53.))-2.5*time)+sin(dot(q,vec2(77.,-63.))+3.1*time);
        float crest=cos(93.*d-time*5.+eddy*1.8+chop*.69);
        float ripple=smoothstep(.34,1.,crest)*exp(-7.*d)*smoothstep(-.5,1.6,chop+.7*eddy);
        float lip=1.-smoothstep(.014,.032+.006*chop,d);
        float alpha=(.26*light+.44*ripple+.23*lip)*(1.-smoothstep(.69,1.18,length(p)));
        gl_FragColor=vec4(mix(vec3(.27,.53,.48),vec3(.041,.12,.16),night),alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const skin=new T.Mesh(new T.PlaneGeometry(2.36,2.36),material);
  skin.rotation.x=Math.PI/2;skin.renderOrder=1;
  skin.visible=false;
  group.add(skin);
  return (h,centre)=>{
    skin.visible=!!h;
    if(!h)return;
    skin.position.set(h.x,waterY-.002,h.z);
    wake.value.set(centre.x-h.x,centre.z-h.z);
  };
}

function suspended(group,weather) {
  const ripple=surface(group,weather);
  const foam=new T.MeshPhongMaterial({color:0x94bfc4,transparent:true,depthWrite:false,shininess:88});
  foam.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),1.72);
      float glint=pow(max(0.,dot(normal,vec3(-.36,.74,.566))),20.);
      diffuseColor.a=.08+rim*.83+glint*.81;
      outgoingLight+=vec3(.09,.17,.21)*rim+vec3(.7,.83,.94)*glint;
      #include <opaque_fragment>`);
  };
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,10,8),foam,32);
  const silt=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:0x91ac98,transparent:true,opacity:.51,depthWrite:false}),216);
  const r=random(718),m=new T.Matrix4(),dust=[];
  for(let i=0;i<silt.count;i++) {
    const a=r(-1.48,1.48),d=r(.48,1.83);
    dust.push({x:d*Math.sin(a),z:-d*Math.cos(a),y:r(-.59,-.04),size:r(.0006,.0026)});
  }
  group.add(bubbles,silt);
  bubbles.frustumCulled=silt.frustumCulled=false;
  bubbles.visible=silt.visible=false;
  let last=0,air=0,depth=0;
  return (h,view,centre,pulse)=>{
    const time=view.time;
    const dt=Math.max(0,time-last);last=time;
    const plunge=view.dip>depth&&view.dip<.27?smooth(.08,.16,view.dip):0;
    depth=view.dip;
    silt.visible=!!h&&depth>.095;
    ripple(silt.visible?h:null,centre);
    air=(!h||depth<.05)?0:Math.max(plunge,pulse,air-dt*1.7);
    bubbles.visible=air>0;
    if(silt.visible) {
      silt.material.opacity=.51*smooth(.095,.15,depth);
      silt.position.set(h.x,waterY,h.z);silt.rotation.y=h.yaw;
      for(let i=0;i<dust.length;i++) {
        const {x,y,z,size}=dust[i];
        m.makeScale(size*1.6,size*.76,size).setPosition(x+.115*Math.sin(time*.34+z*5),y+.027*Math.sin(i+time*.91),z);
        silt.setMatrixAt(i,m);
      }
      silt.instanceMatrix.needsUpdate=true;
    }
    if(!bubbles.visible)return;
    bubbles.position.copy(centre);
    bubbles.rotation.y=h.stem.rotation.y;
    for(let i=0;i<bubbles.count;i++) {
      const f=(time*(.72+.15*Math.sin(i))+i*.133)%1;
      const s=(.0032+.002*Math.sin(i*5+.7)+.0016*f*f)*air*smooth(0,.16,f)*smooth(1,.93,f);
      const spread=.044+f*.086;
      m.makeScale(s,s*.86,s).setPosition(Math.sin(i*4.49+f*1.81)*spread,(f-1)*.375-.007,.8*spread*Math.cos(i+f*4));
      bubbles.setMatrixAt(i,m);
    }
    bubbles.instanceMatrix.needsUpdate=true;
  };
}

export function reeds(group,mat,hides) {
  const geometry=cane(),material=fibres(mat),drift=suspended(group,mat.weather);
  function rest(h) {
    h.stem.position.copy(h.reed);
    h.stem.rotation.set(0,h.angle,0,'YXZ');
  }
  for(const h of hides) {
    h.angle=h.yaw-h.side*.702;
    h.stem=new T.Mesh(geometry,material);
    h.stem.receiveShadow=true;
    rest(h);group.add(h.stem);
  }
  roots(group,hides,material);
  let active=null,picked=null;
  const held=point(),centre=point();
  return view=>{
    const h=hides.find(o=>o.id===view.hide);
    if(active!==h||!view.tube) {
      if(active&&picked!==null)rest(active);
      active=h;picked=null;
    }
    if(!h){drift(null,view,null,0);return}
    const {time,dip,tube,holding}=view;
    const {stem,side}=h;
    let pull=0;
    if(tube) {
      if(picked===null)picked=time;
      pull=smooth(0,.57,time-picked);
      const arc=Math.sin(pull*Math.PI),sway=holding?0:Math.sin(time*2.63);
      const angle=h.yaw-side*(.31+.16*dip+.02*sway);
      held.set(-.394*Math.sin(angle),.046+.82*dip+.005*sway,-.394*Math.cos(angle)).add(view.eye);
      stem.position.lerpVectors(h.reed,held,pull);
      stem.position.y+=.078*arc;
      stem.rotation.set(-.115*pull-.16*arc,h.angle+(angle-h.angle)*pull,side*(.053*pull+.22*arc),'YXZ');
    }
    const breath=holding?0:(tube?.68:.32)*smooth(.095,.21,dip);
    // Intersect the tilted shaft with the surface, not the air intake above it.
    centre.set(.019,1,.061).applyQuaternion(stem.quaternion);
    centre.multiplyScalar((waterY-stem.position.y)/centre.y).add(stem.position);
    drift(h,view,centre,Math.max(breath,4*pull*(1-pull)));
    return tube?centre:null;
  };
}
