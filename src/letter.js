import {DoubleSide,Euler,Mesh,MeshStandardMaterial,PlaneGeometry,Quaternion,Vector3} from 'three';
import {smooth} from './rules.js';
import {lastLines} from './thoughts.js';
import {paperHand} from './armory/hands.js';

const leaf=new PlaneGeometry(.3,.4,32,42),p=leaf.attributes.position;
for(let i=0;i<p.count;i++){
  // The two sharp ridges coincide with the broken fibres in the pigment.
  const u=p.getX(i)/.15,v=p.getY(i)/.2;
  p.setZ(i,.0025*(Math.abs(u-.047)+Math.abs(v)) + .0023*Math.cos(4*u+v)
    + .002*Math.sin(6*v-u)*u + .009*(u*v)**6);
}
leaf.computeVertexNormals();

export async function makeLetter(scene,space,load){
  const [map,grain,strip]=await Promise.all([load('/interior/letter.webp',true,false,8),
    load('/interior/letter-grain.webp',false,false,4,2),load('/interior/letter-bleed.webp',true,false,8)]);
  const page=new MeshStandardMaterial({map,roughnessMap:grain,bumpMap:grain,bumpScale:.00021,
    side:DoubleSide,alphaTest:.43,emissive:0xffe2be,emissiveIntensity:0});
  // A little pigment soaks through, rather than a second full-strength
  // copy of the warning printed backwards on the underside.
  const bend={value:0},spill={value:0},nib={value:0};
  page.onBeforeCompile=shader=>{
    shader.uniforms.bend=bend;shader.uniforms.spill=spill;
    shader.uniforms.nib=nib;shader.uniforms.strip={value:strip};
    shader.vertexShader='uniform float bend;\n'+shader.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec2 freeEdge=position.xy+vec2(.125,.113);
        objectNormal.xy-=2.*bend*freeEdge*vec2(.41,-.22);`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        transformed.z+=bend*dot(freeEdge*freeEdge,vec2(.41,-.22));`);
    shader.fragmentShader='uniform float spill,nib;uniform sampler2D strip;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        vec2 lineUV=(vMapUv*vec2(1200.,1600.)-vec2(96.,16.))/vec2(1024.,320.);
        float paper=0.,wet=0.;
        if(all(lessThan(abs(lineUV-.5),vec2(.5)))&&nib<6.){
          vec4 blank=texture2D(strip,lineUV);
          float dt=nib-blank.a;
          paper=1.-smoothstep(-.011,.012,dt);
          wet=saturate(blank.g-diffuseColor.g)*(1.-paper)*(1.-smoothstep(.46,4.6,dt));
          diffuseColor.rgb=mix(diffuseColor.rgb,blank.rgb,paper)+vec3(.134,.0004,.001)*wet;
        }
        if(!gl_FrontFacing)diffuseColor.rgb=mix(vec3(.68,.57,.41),diffuseColor.rgb,.23);`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=normalize(mix(normal,nonPerturbedNormal,paper));
        roughnessFactor=max(.495,mix(roughnessFactor,.92,paper)-wet*.153);`)
      // A fresh stroke has a skin of water, not a layer of polished glass.
      // Avoid a flat white glint that makes the warning vanish as it tilts.
      .replace('#include <aomap_fragment>',`#include <aomap_fragment>
        reflectedLight.directSpecular*=.251;
        reflectedLight.indirectSpecular*=.39;`)
      // The lamp in the other hand grazes the near edge of the sheet.
      .replace('#include <emissivemap_fragment>',`
      totalEmissiveRadiance*=diffuseColor.rgb;
      vec2 beside=vMapUv-vec2(1.08,.21);
      totalEmissiveRadiance+=spill*vec3(1.,.95,.86)*diffuseColor.rgb*exp(-.94*dot(beside,beside));`);
  };
  const note=new Mesh(leaf,page);
  note.name='The warning';note.receiveShadow=true;
  const home=space.letter=new Vector3(81.961,1.094,79.061);
  const flat=new Quaternion().setFromEuler(new Euler(-Math.PI/2,-1.47,0,'YXZ'));
  const hand=new Vector3(),turn=new Quaternion(),tilt=new Euler();
  note.position.copy(home);note.quaternion.copy(flat);scene.add(note);
  // Bring the sheet to reading distance once, even if sitting with the
  // controllers in the lap. From there it pivots at the left palm, not
  // the headset. A physical step or a glance doesn't drag the page along.
  const wrist=new Quaternion(),bias=new Vector3(),corner=new Vector3();
  let lift=0,grip,calibrated=false;
  function hold(dt,view,rotation,g,reader){
    nib.value=g.writeAt<0?0:(g.time-g.writeAt)/lastLines[1];
    if(!g.reading||!reader||reader.rebase)calibrated=false;
    if(!lift&&!g.reading)return;
    if(g.reading)lift=Math.min(1,lift+dt*1.64);
    else lift=g.readAt<0?0:Math.max(0,lift-dt*2.8);
    const t=smooth(0,1,lift),breath=Math.cos(view.time*2.73);
    const age=g.time-g.readAt;
    // He jerks back as the wet line runs on by itself, then holds it to the light.
    const examine=view.xr?0:smooth(19.6,20.9,age)*smooth(23.6,22.7,age);
    const startle=view.xr?0:smooth(15.7,15.95,age)*smooth(17.9,16.2,age);
    if(reader?.grip&&g.reading){
      const {position,orientation}=reader.grip;
      if(!calibrated){
        // Leave the subtitles below the last handwritten line in both eyes.
        bias.set(-.178,-.073,-.543).applyQuaternion(reader.head).add(reader.position).sub(position);
        wrist.copy(orientation).invert().multiply(reader.head);
        calibrated=true;
      }
      turn.copy(orientation).multiply(wrist).premultiply(reader.base);
      hand.copy(position).add(bias).sub(reader.position).applyQuaternion(reader.base).add(view.eye)
        .add(corner.set(.169,.156,-.012).applyQuaternion(turn));
    }else if(!reader){
      // Read down the page, then hold the handwriting up to the light.
      hand.set(-.009,.018+.002*breath+.013*examine,-.467+.027*examine-.028*startle)
        .applyQuaternion(rotation).add(view.eye);
      turn.setFromEuler(tilt.set(-.079-.15*examine+.123*startle,.054+.026*breath+.17*examine,-.027+.009*breath+.061*examine))
        .premultiply(rotation);
    }
    // A missing XR sample leaves both the grip calibration and pose intact.
    bend.value=t*(.74+.08*breath+.26*startle);
    grip.visible=t>.31;
    if(grip.visible){
      const reach=1-smooth(.28,.91,t);
      grip.position.set(-.20*reach,-.38*reach,.16*reach);
    }
    note.position.lerpVectors(home,hand,t);note.position.y+=.49*t*(1-t);
    if(t>0&&t<1){
      // Facing away from the table, a direct return pulls the sheet through
      // the face. Lower it past the left hip before returning it out of view.
      const back=corner.set(0,0,1).applyQuaternion(rotation);
      const behind=back.dot(home)-back.dot(view.eye);
      if(behind>0){
        const hip=corner.set(-.24,-.72,-.39).applyQuaternion(rotation).add(view.eye);
        if(t>.2)hip.lerp(hand,(t-.2)/.8);
        else hip.lerp(home,1-t/.2);
        note.position.lerp(hip,smooth(0,.3,behind));
      }
    }
    note.quaternion.slerpQuaternions(flat,turn,t);
    // Thin paper catches transmitted room light, even with the bulb behind it.
    page.emissiveIntensity=t*(.061-.046*g.night);
    spill.value=g.lamp?.074*t*g.night:0;
  }
  return materials=>{
    grip=paperHand(materials);note.add(grip);return hold;
  };
}
