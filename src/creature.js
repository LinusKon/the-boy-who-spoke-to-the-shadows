import * as THREE from 'three'
import { fetchAsset } from './assets.js'
import {bodyFit} from './clearance.js'
import {prowl} from './prowl.js'
import {lineUp} from './grip.js'
import {dentition, gumRidge} from './dentition.js'
import {dressHands} from './claws.js'
import {groom} from './forelock.js'
import {pelt} from './pelt.js'

const { clamp, lerp, smoothstep, damp } = THREE.MathUtils

const path = '/creature/'
const rollAxis = new THREE.Vector3(0, 0, 1)
const neutral = {speed: 0, distance: 0, alert: 0, tight: 0, attack: 0, stunned: 0, target: null}

async function readRig() {
  const reply = await fetchAsset(path + 'jagd.bin')
  if (!reply.ok) throw new Error(`Jagd: ${reply.status}`)
  const data = await new Response(reply.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const length = new DataView(data).getUint32(0, true)
  const json = new TextDecoder().decode(new Uint8Array(data, 4, length))
  const rig = JSON.parse(json)
  rig.view = (type, [offset, count]) => new type(data, 4 + length + offset, count)
  return rig
}

// Shared by the pale face and the bare hands. The stippled third of the pore
// map holds skin, the rest combed hair: fold V back and forth inside it.
const flesh = `
  vec2 grit(sampler2D hide, vec2 p, vec2 dx, vec2 dy, float scale) {
    return textureGrad(hide, vec2(p.x*scale,.03+.34*abs(fract(p.y*scale/.68)*2.-1.)), dx*scale*1.8, dy*scale*1.8).rg - .5;
  }
  // A height in metres. Pores keep their depth as the face fills the view
  // and the mip chain flattens them again with distance. Sample a little
  // blurred: a normal from one pixel quad can't carry single-pixel detail.
  vec3 tactile(vec3 n, float height, float facing) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec3 r1 = cross(py,n), r2 = cross(n,px);
    float det = dot(px,r1)*facing;
    return normalize(abs(det)*n - sign(det)*(dFdx(height)*r1 + dFdy(height)*r2));
  }
  // Blood under thin skin carries a little light past the terminator.
  void RE_Direct_Flesh(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
      const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material,
      inout ReflectedLight reflectedLight) {
    RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
    float nl = dot(geometryNormal,directLight.direction);
    vec3 bleed = vec3(.09,.037,.028)*smoothstep(-.36,.12,nl)*(1.-smoothstep(.06,.64,nl));
    reflectedLight.directDiffuse += directLight.color*material.diffuseContribution*RECIPROCAL_PI*bleed;
  }
  #undef RE_Direct
  #define RE_Direct RE_Direct_Flesh
`

async function materials(load) {
  const channels={relief:2,creases:2,film:1,pores:2,nap:1}
  const texture=(name,albedo=false,repeat=false,gain=4)=>load(path+name+'.webp',albedo,repeat,gain,channels[name])
  const [map, relief, film, hide, pores, horn, locks, nap, iris, creases] = await Promise.all([
    texture('mask',true),texture('relief'),texture('film'),texture('hide',true,true,1),
    texture('pores',false,true,1),texture('horn',false,true,1),texture('locks',true),
    texture('nap',false,true),texture('iris',false,false,1),texture('creases')
  ])
  const skin = options => new THREE.MeshStandardMaterial(options)
  const wet = options => new THREE.MeshPhysicalMaterial(options)
  const fleece = skin({vertexColors: true, map: nap, bumpMap: nap, bumpScale: .00064, roughness: .94})
  fleece.onBeforeCompile = shader => {
    // Nap is a single-channel R8 height map. Modulate all three channels.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      float fur = texture2D(map,vMapUv).r;
      diffuseColor.rgb *= vec3(.71,.59,.42)*(.12+fur*fur*1.79);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.directSpecular *= .125;
      reflectedLight.indirectSpecular *= .105;
      reflectedLight.indirectDiffuse *= .92;
    `)
  }
  const teeth = wet({vertexColors:true, map:horn, bumpMap:horn, bumpScale:.13,
    roughness:.43, ior:1.43, clearcoat:.13, clearcoatRoughness:.3})
  teeth.onBeforeCompile = shader => {
    const varying = 'varying vec2 vFissure;\n'
    shader.vertexShader = varying + 'attribute vec2 fissure;\n' + shader.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vFissure = fissure;')
    shader.fragmentShader = varying + shader.fragmentShader.replace('#include <map_fragment>', `
      float grain = texture2D(map, vMapUv).r - .5;
      float along = vFissure.y;
      float line = abs(vFissure.x + .047*grain + .026*sin(39.*along));
      float footprint = max(.012,fwidth(vFissure.x));
      float crack = smoothstep(.47,.88,along)*(1.-smoothstep(0.,footprint,line))*.012/footprint;
      diffuseColor.rgb *= (1. + .81*grain)*(1.-.83*crack);
    `).replace('#include <lights_physical_fragment>', `
      roughnessFactor += .3*grain;
      #include <lights_physical_fragment>
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse *= 1.48;
      vec3 received = reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.03));
      reflectedLight.directDiffuse /= 1. + .9*max(received.r,max(received.g,received.b));
    `)
  }
  const mask = wet({map, emissiveMap:map, emissive:0xb9d9ec, emissiveIntensity:0,
    bumpMap: relief, bumpScale: .19, roughnessMap: relief, ior: 1.37,
    clearcoatMap: film, clearcoat: .27, clearcoatRoughness: .4})
  const effort = {value:new THREE.Vector4()}
  mask.onBeforeCompile = shader => {
    // The face atlas is split into hundreds of UV islands. Lay continuous
    // fine relief across those cuts in the undeformed sculpt instead.
    shader.uniforms.dermis = {value:pores}
    shader.uniforms.crease = {value:creases}
    shader.uniforms.effort = effort
    const varying = 'uniform vec4 effort; varying vec3 vMouth; varying vec4 vSnout, vCheek;\n'
    shader.vertexShader = varying + 'attribute vec4 grinNormal;\n' + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        vec3 snout = position - vec3(0., 1.18, -.721);
        // Retain the sculpt's smooth normals over the bridge of the nose.
        float cheek = smoothstep(.024,.132,-snout.y) * smoothstep(.03,.112,abs(snout.x));
        float lip = smoothstep(.11,.16,-snout.y) * (1.-smoothstep(.49,.54,-snout.z));
        objectNormal = mix(objectNormal, grinNormal.xyz, morphTargetInfluences[0]*max(cheek,lip));
        vMouth.x = lip * (1.-smoothstep(.224,.26,-snout.y)) * smoothstep(.25,.32,-snout.z);
        // At the back of the arch the enamel paint bleeds over a UV seam
        // onto the web of the cheek. Continue the socket to the hinge.
        float web = smoothstep(.08,.099,abs(snout.x)) * (1.-smoothstep(.124,.15,abs(snout.x)))
          * smoothstep(.105,.131,-snout.y) * (1.-smoothstep(.15,.172,-snout.y))
          * smoothstep(.251,.286,-snout.z) * (1.-smoothstep(.313,.342,-snout.z));
        float exposed = smoothstep(.1,.50,morphTargetInfluences[0]);
        vMouth.y = max(0.,grinNormal.w) - max(web,-grinNormal.w*exposed);
        vMouth.z = (1.-smoothstep(.068,.107,abs(snout.x))) * (1.-smoothstep(.329,.40,-snout.z))
          * smoothstep(.08,.126,-snout.y) * (1.-smoothstep(.17,.21,-snout.y));
        // The membrane behind the last molars stretches with both bones.
        // Never light fragments of its painted cheek as rigid enamel.
        float hinge = (1.-smoothstep(.94,1.,skinWeight.x))*smoothstep(.07,.108,abs(snout.x))
          * smoothstep(.22,.29,-snout.z) * (1.-smoothstep(.32,.39,-snout.z));
        vSnout = vec4(snout,hinge*smoothstep(.15,.94,morphTargetInfluences[0]));
        float socket = distance(vec3(abs(position.x),position.yz),vec3(.11381,1.22378,-1.0354));
        vCheek = vec4(normal,1.-smoothstep(.0465,.0515,socket));
      `).replace('#include <morphtarget_vertex>', `
        #include <morphtarget_vertex>
        // Independently tense the two superficial muscles. Grin still
        // carries the whole dental arch; neither a socket nor its tooth
        // stretches to lift the corner of the lip. Work in the bind pose
        // so UV twins stay welded when the jaw rotates underneath.
        vec3 p = vec3(abs(position.x),position.y,-position.z);
        float side = smoothstep(-.044,.044,position.x)*2.-1.;
        float lift = mix(effort.x,effort.y,.5+.5*side);
        float fold = (1.-smoothstep(.026,.093,abs(p.x-.097)))
          * (1.-smoothstep(.023,.104,abs(p.y-1.024))) * smoothstep(1.07,1.15,p.z);
        float lipLift = fold*lift;
        transformed.xy += vec2(.008*side,.022)*lipLift;
        float ala = (1.-smoothstep(.006,.034,abs(p.x-.044)))
          * (1.-smoothstep(.012,.053,abs(p.y-1.024-.57*p.x))) * smoothstep(1.212,1.258,p.z);
        transformed.xy += vec2(.008*side,.005)*ala*(effort.w+.44*lift);
        float knot = (1.-smoothstep(.008,.063,abs(p.y-1.244-.32*p.x)))
          * (1.-smoothstep(.043,.087,abs(p.x-.091))) * smoothstep(1.035,1.091,p.z);
        transformed += vec3(-.009*side,-.011,-.008)*knot*(effort.z+.19*lift);
      `)
    shader.fragmentShader = varying + 'uniform sampler2D dermis, crease;\n' + shader.fragmentShader
    .replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>' + flesh)
    .replace('#include <normal_fragment_maps>', `
      // The baked relief is a difference per pixel. Hold its slope as the
      // pixels shrink on approach instead of letting the face go smooth.
      vec2 closer = clamp(.00125/max(vec2(length(dFdx(vViewPosition)),length(dFdy(vViewPosition))),1e-5),1.,3.4);
      normal = perturbNormalArb(-vViewPosition,normal,dHdxy_fwd()*closer,faceDirection);
      // Use the stippled toe of the hide map, not its combed hair.
      vec2 skinUv = vec2(vSnout.x + .46*vSnout.z, vSnout.y + .52*(vSnout.z+.46));
      vec2 fleck = texture2D(dermis, vec2(1.9*skinUv.x, .15+.39*skinUv.y)).rg - .5;
      vec2 pore = texture2D(dermis, vec2(4.4*skinUv.x, .155+.137*sin(35.*skinUv.y))).rg - .5;
      float socket = max(0.,-vMouth.y);
      float tongue = max(0.,vMouth.y);
      float gum = max(socket,vMouth.x * (1.-smoothstep(.018,.106,diffuseColor.r)));
      float enamel = vMouth.x * smoothstep(.067,.26,diffuseColor.r) * (1.-socket) * (1.-vSnout.w);
      float tissue = max(max(gum,tongue),vSnout.w);
      float relief = pore.r + .42*fleck.r;
      vec3 sx = dFdx(vSnout.xyz), sy = dFdy(vSnout.xyz);
      vec3 plane = vCheek.xyz*vCheek.xyz; plane *= plane; plane /= plane.x+plane.y+plane.z+1e-4;
      float fine = plane.x*grit(dermis,vSnout.zy,sx.zy,sy.zy,5.3).r + plane.y*grit(dermis,vSnout.xz,sx.xz,sy.xz,5.3).r
        + plane.z*grit(dermis,vSnout.xy,sx.xy,sy.xy,5.3).r;
      // Sunken pores, not a uniform grain: only the low end of the stipple.
      float pit = smoothstep(.03,.24,-fine);
      // Combed lines, turned across the bridge and softened to dry folds.
      float line = texture2D(dermis, vec2(2.9*skinUv.y+.3*fleck.r, .66+.7*skinUv.x), 2.6).r - .5;
      float dry = (1.-tissue)*(1.-enamel)*smoothstep(.02,.15,diffuseColor.r);
      vec2 aged = texture2D(crease,.5+vSnout.xy/vec2(.5,.7)).rg-vec2(.575,.135);
      // Foreshorten the folds off the temples. A camera-space texture
      // would slip off the jaw the moment either corner of the lip lifts.
      aged*=dry*smoothstep(.157,.277,-vSnout.z)*smoothstep(.055,.446,-vCheek.z);
      // The folds deepen over the nose and between the eyes on exertion.
      float strain = effort.z * (1.-smoothstep(.08,.176,abs(vSnout.x)));
      float skinHeight = dry*(.00045*fine - .00024*pit + .00032*line)+(.0033+.0016*strain)*aged.r;
      normal = perturbNormalArb(-vViewPosition,normal, (.32+.25*tissue)*vec2(dFdx(relief),dFdy(relief)),faceDirection);
      normal = tactile(normal,skinHeight,faceDirection);
    `).replace('#include <lights_physical_fragment>', `
      diffuseColor.rgb *= mix(vec3(.88,.85,.81),vec3(.87,.72,.46),enamel);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.056,.012,.015),smoothstep(.03,.8,socket));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.082,.02,.024) + .18*diffuseColor.rgb,vSnout.w);
      float groove = 1.-smoothstep(.001,.006,abs(vSnout.x-.008 + .004*fleck.r));
      diffuseColor.rgb += gum * vec3(.047,.009,.015) + tongue * (1.-.37*groove)*vec3(.17,.035,.05);
      diffuseColor.rgb *= 1. + vec3(.27,.40,.43)*fleck.g + (.41+.27*tissue)*relief;
      diffuseColor.rgb *= 1. - dry*(vec3(.17,.216,.23)*pit - .19*line - .28*fine);
      diffuseColor.rgb *= 1. + (1.+.34*strain)*aged.x;
      diffuseColor.rgb *= 1. - aged.y*vec3(.39,.92,.83);
      // A cold hollow below the orbit and warm, damp tissue along each
      // nostril. Retain the pale, dusty bridge in a head-on torch beam.
      float hollow = 1.-smoothstep(.043,.123,distance(vec3(abs(vSnout.x),vSnout.yz),vec3(.117,.006,-.333)));
      float nostril = 1.-smoothstep(.011,.061,distance(vec3(abs(vSnout.x),vSnout.yz),vec3(.035,-.141,-.542)));
      diffuseColor.rgb *= 1.-hollow*vec3(.36,.5,.44) - nostril*vec3(.072,.229,.253);
      roughnessFactor = mix(roughnessFactor,.31+.18*fleck.r,nostril*.83);
      roughnessFactor -= .147*aged.y;
      // The painted eye left its black pigment on the lid that now moves in
      // front of a real one. Bruised, lightly creased skin tells them apart.
      float lid = vCheek.w*(1.-smoothstep(.02,.1,sampledDiffuseColor.r));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.052,.029,.033)*(1.+1.3*relief),lid);
      roughnessFactor = mix(roughnessFactor,.37,enamel);
      roughnessFactor = mix(roughnessFactor,.315,tissue) + .21*pore.g;
      roughnessFactor = mix(roughnessFactor,.5,lid);
      roughnessFactor = max(roughnessFactor, .62*dry*(1.-nostril));
      #include <lights_physical_fragment>
      material.clearcoat = max(material.clearcoat,.34*enamel + .44*tissue);
      material.clearcoatRoughness = mix(material.clearcoatRoughness,.255+.22*pore.g,tissue);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      // Broad interreflection under the lip; the cavity itself stays dark.
      reflectedLight.indirectDiffuse *= 1. + 1.7*enamel;
      vec3 direct = reflectedLight.directDiffuse;
      // Roll off the light, not the lit colour: stains, folds and pores keep
      // their contrast when the torch is an arm's length away.
      vec3 received = direct/max(diffuseColor.rgb,vec3(.03));
      reflectedLight.directDiffuse /= 1. + .73*max(received.r,max(received.g,received.b));
      reflectedLight.directSpecular *= mix(1.,.62,dry*(1.-nostril));
    `).replace('#include <opaque_fragment>', `
      // The vault blocks the torch and the broad sky reflection on the
      // inside of the hinge. Include the saliva coat in this occlusion.
      float inside = vSnout.w * (1.-smoothstep(.028,.13,sampledDiffuseColor.r));
      outgoingLight *= mix(vec3(1.),vec3(.17,.048,.054),max(inside,vMouth.z));
      // The black mantle casts a soft penumbra on the brow and temples;
      // individual strands are narrower than a shadow-map texel.
      float hairline = max(smoothstep(.15,.29,vSnout.y),
        smoothstep(.113,.198,abs(vSnout.x))*smoothstep(-.23,-.122,vSnout.y));
      outgoingLight *= 1.-.77*hairline;
      #include <opaque_fragment>
    `)
  }
  // Let the sclera pick up the room under the heavy brow, without
  // bleaching out the iris when the player points the torch at it.
  const eyes = skin({vertexColors: true, map: iris, roughness: .43, color: new THREE.Color(4.2, 3.25, 2.91)})
  eyes.onBeforeCompile = shader => {
    // Measure from the optical axis before the eyeball turns. The 24 mm
    // iris has a clear rim; beyond that the sclera recedes into a red socket.
    const eye = 'varying vec2 vEye; varying float pallor;\n'
    shader.vertexShader = eye + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 sphere = vec3(abs(position.x),position.yz) - vec3(.11381,1.22378,-1.0354);
      vEye = .856*(sphere.xy + sphere.z*vec2(.063,.119));
      pallor = position.x>0.?.21:.71;
    `)
    shader.fragmentShader = eye + shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 rim = mix(vec3(1.),vec3(.29,.135,.11),smoothstep(.0205,.0355,length(vEye)));
      reflectedLight.indirectDiffuse *= 2.53*rim;
      reflectedLight.directDiffuse *= rim/(1. + .85*reflectedLight.directDiffuse);
      // The hole behind the iris returns nothing, not even its own gloss.
      float open = smoothstep(.0104,.0117,length(vEye));
      reflectedLight.directDiffuse *= open; reflectedLight.indirectDiffuse *= open;
      reflectedLight.directSpecular *= .3*open; reflectedLight.indirectSpecular *= .5*open;
    `).replace('#include <color_fragment>', `
      // The vertex paint steps from tooth to tooth around the limbus.
      // Repaint it from the optical axis: a dark ring, then a tired white
      // with vessels that thin out as they reach the iris.
      float radius = length(vEye), turn = atan(vEye.y,vEye.x);
      float limbus = smoothstep(.0188,.0214,radius);
      vec3 iris = mix(vec3(.0165,.0082,.0056),vec3(.098,.056,.039),smoothstep(.0106,.0128,radius)*(1.-smoothstep(.0176,.0208,radius)));
      // One lens has clouded. Keep the centre black and a narrow, darker
      // limbus rather than a glowing or uniformly coloured disc.
      iris = mix(iris,vec3(.107,.119,.143),pallor*smoothstep(.0121,.0153,radius)*(1.-smoothstep(.0178,.0205,radius)));
      vec3 white = vec3(.039,.041,.035);
      float reach = (radius-.0205)*420.;
      float vessel = 0., bed = 0.;
      for (int i = 0; i < 3; i++) {
        float k = float(i), w = turn*(3.2+2.3*k) + .9*sin(reach*.8+k*2.6) + .45*sin(reach*1.9+turn*4.+k);
        float d = abs(fract(w)-.5), px = fwidth(w);
        float own = fract(sin(floor(w)*(5.1+k))*3.7+k*.31);
        vessel += (1.-smoothstep(.0,.055+px,d))*.05/(.05+min(px,1.))*smoothstep(own*2.4,own*2.4+1.6,reach)*(.35+.65*own);
        bed += .33*cos(w*3.);
      }
      white = mix(white,vec3(.062,.0075,.006),clamp(.9*vessel+.14*smoothstep(1.,5.,reach)*(1.+.5*bed),0.,.9));
      float strands = sampledDiffuseColor.r/.68;
      iris *= mix(1.,strands*strands,.8);
      diffuseColor.rgb *= mix(iris,white,limbus)*(1.-.72*limbus*(1.-smoothstep(.0205,.0238,radius)));
    `)
  }
  const body = wet({vertexColors: true, map: hide, bumpMap: pores, ior: 1.36})
  body.onBeforeCompile = shader => {
    // One finger spans barely 200 texels of the hide. Lay skin over the bare
    // hands in bind space, and crease every knuckle at its own hinge.
    const varying = 'varying vec4 vDigit; varying vec3 vBind; varying vec3 vFacing;\n'
    shader.vertexShader = varying + 'attribute vec4 digit;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vDigit = digit; vBind = position; vFacing = normal;
    `)
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>' + flesh + `
      // Grooves across a joint, curving back around the side of the finger.
      float folds(float d, float px, float spacing, float width, float bend) {
        float q = d*spacing + bend + .5, footprint = px*spacing;
        float own = fract(sin(floor(q)*12.9)*43.7);
        float groove = 1.-abs(fract(q)-.5)*2.;
        groove *= groove*groove*(.35+.65*own);
        return mix(groove,.17,smoothstep(.3,.9,footprint))*exp(-d*d/(width*width));
      }
      // Cylindrical UVs wind around the tips of the original ellipsoids.
      // Comb the short coat down the length of each limb in bind space
      // instead. Three overlapping planes also cover a bent shoulder.
      float nap(vec2 p,vec2 dx,vec2 dy){
        p.x+=.016*sin(16.*p.y+2.*sin(28.*p.x));
        vec2 st=vec2(p.x*3.3,.47+.48*abs(fract(p.y*2.7)*2.-1.));
        return textureGrad(bumpMap,st,dx*3.3,dy*3.3).r-.39;
      }
    `).replace('#include <map_fragment>', '').replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 bx = dFdx(vBind), by = dFdy(vBind);
      vec2 reach = .25*vDigit.xy, reachPx = .25*fwidth(vDigit.xy);
      float finger = length(vDigit.zw);
      float bare = max(smoothstep(.36,.74,-vBind.z)*(1.-smoothstep(.27,.63,vBind.y)),smoothstep(.1,.7,finger));
      float skinHeight = 0., crease = 0., down = 0., gloss = 0.;
      vec3 w = vFacing*vFacing; w *= w; w /= w.x+w.y+w.z+1e-4;
      vec3 pigment = vec3(1.);
      if (bare < 1.) {
        down = w.x*nap(vBind.zy,bx.zy,by.zy) + w.y*nap(vBind.xz,bx.xz,by.xz) + w.z*nap(vBind.xy,bx.xy,by.xy);
        float napMottle=grit(bumpMap,vBind.xy+.53*vBind.z,bx.xy+.53*bx.z,by.xy+.53*by.z,.38).r;
        pigment = vec3(1.15,1.09,.96)*max(.16,.88+1.43*down+.52*napMottle);
        skinHeight = .00163*down*(1.-bare);
      }
      if (bare > .0) {
        vec2 coarse = w.x*grit(bumpMap,vBind.yz,bx.yz,by.yz,4.6) + w.y*grit(bumpMap,vBind.xz,bx.xz,by.xz,4.6)
          + w.z*grit(bumpMap,vBind.xy,bx.xy,by.xy,4.6);
        vec2 fine = w.x*grit(bumpMap,vBind.zy,bx.zy,by.zy,11.3) + w.y*grit(bumpMap,vBind.zx,bx.zx,by.zx,11.3)
          + w.z*grit(bumpMap,vBind.yx,bx.yx,by.yx,11.3);
        float back = vDigit.z/max(finger,.05);
        float turn = atan(vDigit.w,vDigit.z);
        float bend = .3*sin(3.*turn+90.*vBind.x) + .17*sin(7.*turn-170.*vBind.x) + .45*coarse.r + .6*(1.-back)*(1.-back);
        float top = smoothstep(-.25,.45,back), palm = smoothstep(-.1,-.6,back);
        crease = finger*(.55+1.6*coarse.g)*(top*(folds(reach.x,reachPx.x,158.,.0145,bend) + .7*folds(reach.y,reachPx.y,205.,.010,bend))
          + palm*(folds(reach.x,reachPx.x,125.,.013,bend) + .8*folds(reach.y,reachPx.y,140.,.011,bend)));
        // Fine cross-hatching everywhere else on the back of the finger.
        float weave = folds(.0,reachPx.x,290.,1.,290.*reach.x + 1.4*fine.r + 2.*bend) - .17;
        float pit = smoothstep(.05,.26,-fine.r);
        crease = clamp(crease + .2*finger*weave,0.,1.);
        skinHeight += bare*(.00062*coarse.r + .00016*fine.r - .00014*pit - .0009*crease);
        float raw = finger*top*(exp(-reach.x*reach.x/.00032)+.5*exp(-reach.y*reach.y/.0002));
        diffuseColor.rgb *= 1. + bare*(vec3(.62,.72,.7)*coarse.r + .3*fine.r - .16*pit);
        diffuseColor.rgb *= mix(vec3(1.),vec3(1.06,.91,.89),raw*bare);
        diffuseColor.rgb *= 1. - bare*crease*vec3(.42,.54,.54);
        vec3 stains = mix(texture2D(map,vMapUv).rgb,textureLod(map,vMapUv,4.6).rgb,.69);
        pigment = mix(pigment,vec3(.93,.827,.71)*stains,bare);
        gloss = coarse.g;
        crease *= bare;
      }
      diffuseColor.rgb *= pigment;
    `).replace('#include <roughnessmap_fragment>', `
      float roughnessFactor = mix(.83-.21*down,clamp(.51+.4*gloss+.3*crease,.44,.86),bare);
    `).replace('#include <normal_fragment_maps>', `
      normal = tactile(normal,skinHeight,faceDirection);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.directSpecular *= mix(.25,.82,bare);
      reflectedLight.indirectSpecular *= mix(.22,.78,bare);
    `)
  }
  const claw = wet({vertexColors: true, map: horn, roughness: .5, ior: 1.54, clearcoat: .12, clearcoatRoughness: .33})
  claw.onBeforeCompile = shader => {
    // Follow the curve of each claw instead of projecting the grain through
    // it. Both halves share one fold underneath, where a real claw has one.
    const varying = 'varying vec4 vClaw; varying float vWhich;\n'
    shader.vertexShader = varying + 'attribute vec4 claw;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vClaw = claw; vWhich = skinIndex.x;
    `)
    shader.fragmentShader = varying + shader.fragmentShader
      .replace('#include <clearcoat_pars_fragment>', '#include <clearcoat_pars_fragment>' + flesh)
      .replace('#include <map_fragment>', `
      float around = abs(atan(vClaw.z,vClaw.y))/3.1416, t = vClaw.x;
      vec2 fibre = vec2(.085*around + .137*vWhich, .035*t);
      float ridge = texture2D(map, fibre, .8).r - .5;
      float hair = texture2D(map, fibre*vec2(3.1,1.7)+.31, .8).r - .5;
      // Slow growth leaves rings near the root; use planes them off.
      // All meridians meet at the blunt root; let the grain die out there.
      float grown = smoothstep(.02,.13,t);
      ridge *= grown; hair *= grown;
      float slow = textureLod(map, vec2(.3*around+.21*vWhich,.7*t), 6.).r - .5;
      float ringAt = 19.*t + 9.*slow + .5*around*around;
      float rings = sin(6.2832*ringAt + 1.4*sin(5.*ringAt))*(1.-smoothstep(.25,.8,fwidth(ringAt)))*grown*(1.-smoothstep(.2,.7,t));
      float worn = smoothstep(.52,.98,t);
      float scratch = worn*smoothstep(.13,.3,hair+.4*ridge);
      float seam = vClaw.w/12.;
      float groove = 1.-smoothstep(-.001,.0065,seam + .004*ridge);
      diffuseColor.rgb *= (.58 + 1.15*ridge + .4*hair)*(1.+.1*rings);
      diffuseColor.rgb *= mix(vec3(1.),vec3(1.3,1.21,1.06),worn*.5+scratch*.7);
      diffuseColor.rgb *= mix(vec3(1.),vec3(.23,.15,.13),groove);
      float skinHeight = .00022*ridge + .0002*rings - .0001*scratch;
    `).replace('#include <roughnessmap_fragment>', `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor - .4*ridge + .2*scratch + .3*groove,.3,.9);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      normal = tactile(normal,skinHeight,faceDirection);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.directSpecular /= 1. + .9*reflectedLight.directSpecular;
      clearcoatSpecularDirect *= (1.-groove)/(1. + .4*clearcoatSpecularDirect);
    `)
  }
  // The opaque undercoat casts the silhouette. A single strand is much
  // smaller than a shadow texel; projecting the alpha cards as well gave
  // moving pinholes of light across the forehead and shoulders.
  // Create it last: opaque draws sort by material, so the face and the
  // undercoat then reject most of the 14,000 cards before they are shaded.
  const hair = skin({vertexColors: true, map: locks, alphaTest: .195, alphaToCoverage: true,
    side: THREE.DoubleSide, roughness: .9})
  const ruff = {value:new THREE.Vector4()}
  hair.onBeforeCompile = shader => {
    // R: depth in the coat. G: coarse guard hair over matte down. B:
    // unpinned length. All stored by pelt in the existing vertex paint.
    shader.uniforms.ruff = ruff
    shader.vertexShader = 'uniform vec4 ruff;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float ridge = smoothstep(1.18,1.48,position.y)*(1.-smoothstep(.046,.34,abs(position.x)));
      transformed += color.b * (ruff.xyz + vec3(0.,ruff.w*ridge*(.035+.047*color.g),0.));
    `)
    shader.fragmentShader = shader.fragmentShader.replace('#include <clearcoat_pars_fragment>', `
      vec3 strand;
      float sheen, coat, coarse;
      void RE_Direct_Fibre(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal,
          const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material,
          inout ReflectedLight reflectedLight) {
        if (dot(directLight.color,vec3(1.))<.001) return;
        vec3 l = directLight.direction;
        float nl = dot(geometryNormal,l), tl = dot(strand,l);
        float wrap = saturate(.59*nl+.41);
        float across = sqrt(max(0.,1.-tl*tl));
        reflectedLight.directDiffuse += directLight.color*BRDF_Lambert(material.diffuseContribution)
          *(.38+.62*across)*wrap*(.34+.66*wrap);
        // Two glints at different positions along a lock: reflection from
        // the cuticle, then a wider dyed return through the shaft. Never
        // use a ribbon's face normal as a mirror.
        vec3 h = normalize(l+geometryViewDir);
        float th = dot(strand,h) + .074*dot(geometryNormal,h);
        float tt = th - .235*dot(geometryNormal,h);
        float gloss = (.0051+.011*coarse)*pow(max(0.,1.-th*th),33.+62.*coarse);
        vec3 tint = .35*material.diffuseContribution*pow(max(0.,1.-tt*tt),11.);
        float rim = 1.-abs(dot(geometryNormal,geometryViewDir));
        float amber = rim*rim * pow4(saturate(-dot(l,geometryViewDir)))*across;
        reflectedLight.directSpecular += directLight.color*sheen*(wrap*(gloss+tint)
          + vec3(.021,.017,.011)*amber*(.24+.76*coarse));
      }
      #undef RE_Direct
      #define RE_Direct RE_Direct_Fibre
      #include <clearcoat_pars_fragment>
    `).replace('#include <color_fragment>', `
      float fibre = sqrt(sampledDiffuseColor.g);
      coarse = vColor.g;
      coat = vColor.r * (1.-.46*smoothstep(.22,.94,vMapUv.y));
      // Stragglers gather into thin ropes. Once the pixel is as wide as
      // a rope keep its average only; stable silhouettes during pursuit.
      float across = vMapUv.x*16., row = floor(across);
      float wave = 6.2832*(across*3. + .24*sin(vMapUv.y*7.+row*2.4) + .37*coarse);
      float resolved = 1.-smoothstep(.9,2.8,fwidth(vMapUv.x)*302.);
      float string = resolved*cos(wave);
      // Break a wide highlight into filaments. Its fine structure dies
      // out before a single pixel covers half a period.
      float fine = wave*3.73+.89*sin(25.*vMapUv.y+2.1*row);
      float fineHair = (1.-smoothstep(.84,2.89,fwidth(fine)))*cos(fine);
      string = .64*string+.51*fineHair;
      diffuseColor.a *= 1. - .37*(resolved-string)*(.39+.61*coarse);
      vec3 soot = mix(vec3(.028,.026,.027),vec3(.054,.042,.034),coarse*coarse);
      diffuseColor.rgb = soot*(.062+fibre)*coat*(1.+.57*string);
    `).replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
      {
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
        vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
        // Double-sided cards share one comb direction and one outward
        // shell normal. No change of lighting as a card rolls edge-on.
        normal *= faceDirection;
        strand = (px*uy.x - py*ux.x)*sign(ux.x*uy.y-ux.y*uy.x);
        float l = dot(strand,strand);
        strand = l > 1e-18 ? strand*inversesqrt(l) : vec3(0.,1.,0.);
        vec3 wide = cross(strand,normal);
        strand = normalize(strand + (.093*string+.12*(coarse-.5))*normal + .049*resolved*sin(wave)*wide);
        normal = normalize(normal - .31*resolved*sin(wave)*wide);
        sheen = coat*(.37 + 1.8*fibre)*(1.+.77*string);
      }
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.indirectSpecular *= coat*(.048+.31*coarse*fibre);
      reflectedLight.indirectDiffuse *= 1.49;
      // Compress torch irradiance, not pigment. Otherwise close to the
      // light both deep roots and bright outer hairs reach the same grey.
      vec3 beam = reflectedLight.directDiffuse/max(diffuseColor.rgb,vec3(.00004));
      reflectedLight.directDiffuse /= 1.+.17*max(beam.r,max(beam.g,beam.b));
      reflectedLight.directSpecular /= 1.+5.5*reflectedLight.directSpecular/max(.18,sheen);
    `)
  }
  return {
    mask, eyes, teeth, body, horn: claw,
    // A second, convex reflecting surface over the recessed iris. Add only
    // reflected light, not a white spot glued to the pupil in darkness.
    lens: wet({color: 0x000000, roughness: .1, ior: 1.376, transparent: true,
      blending: THREE.AdditiveBlending, fog: false, depthWrite: false}),
    silk: wet({color: 0xb9b1a8, roughness: .19, transparent: true, opacity: .69, depthWrite: false,
      clearcoat: .84, clearcoatRoughness: .09}),
    fleece, hair, ruff:ruff.value, effort:effort.value
  }
}

// The exported grin moves the cheeks by up to 10 cm but supplies no
// normals. Rebuild its endpoint once, before upload. Both position streams
// are quantised on power-of-two grids, so this round trip is exact.
function sculptGrin(geo, jawIndex) {
  const {normal, position, skinIndex} = geo.attributes
  const delta = geo.morphAttributes.position[0].array
  const p = position.array
  const packed = new THREE.BufferAttribute(new Int8Array(position.count*4), 4, true)
  // Lift the soft centre of the mouth floor as the lips pull back.
  // Store its pigment mask alongside the normals, never on the teeth.
  for (let i = 0; i < position.count; i++) {
    const bottom = skinIndex.getX(i) === jawIndex
    const socket = gumRidge(delta,i,p[3*i]+delta[3*i],p[3*i+1]+delta[3*i+1],p[3*i+2]+delta[3*i+2],bottom)
    if (socket) packed.setW(i, -socket)
    if (!bottom) continue
    const x = position.getX(i)-.008, y = 1.18-position.getY(i), z = position.getZ(i)+1.125
    const r2 = (x/.05)**2 + (z/.067)**2
    if (r2 >= 1 || y <= .175 || y >= .235) continue
    const lift = (1-smoothstep(r2, .08, 1))*smoothstep(y, .175, .2)*(1-smoothstep(y, .216, .235))
      *(.76+.24*smoothstep(Math.abs(x), .001, .012))
    delta[3*i+1] += Math.round(lift*8500)/262144
    packed.setW(i, lift)
  }
  // Weld UV twins for normal accumulation only. Pack their three 16-bit
  // bind coordinates before the morph; atlas vertices retain their UVs.
  const first = new Map(), weld = new Uint16Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const key = (p[3*i]*65536 + p[3*i+1])*65536 + p[3*i+2]
    if (!first.has(key)) first.set(key,i)
    weld[i] = first.get(key)
  }
  for (let i = 0; i < p.length; i++) p[i] += delta[i]
  const index = geo.index
  geo.setIndex(new THREE.BufferAttribute(index.array.map(i => weld[i]),1))
  geo.deleteAttribute('normal')
  geo.computeVertexNormals()
  geo.setIndex(index)
  const end = geo.attributes.normal
  for (let i = 0; i < end.count; i++) {
    const v = weld[i]
    // Thin folds with coincident front/back faces cancel exactly. Keep
    // the authored normal there: a zero tangent frame poisons HDR bloom.
    const x = end.getX(v), y = end.getY(v), z = end.getZ(v)
    if (x || y || z) packed.setXYZ(i,x,y,z)
    else packed.setXYZ(i,normal.getX(i),normal.getY(i),normal.getZ(i))
  }
  geo.setAttribute('grinNormal', packed)
  geo.setAttribute('normal', normal)
  for (let i = 0; i < p.length; i++) p[i] -= delta[i]
}

// The dark throat insert sits in the body draw, rigidly bound to the
// head. Tuck its front behind the tongue rather than letting a solid
// black dome hide the palate in profile. Transform normals inversely.
function recessThroat(geo, head) {
  const {position, normal, skinIndex} = geo.attributes
  const n = new THREE.Vector3()
  for (let i = 0; i < position.count; i++) {
    if (skinIndex.getX(i) !== head || position.getZ(i) > -.95) continue
    position.setXYZ(i, .69*position.getX(i), 1.057+.79*(position.getY(i)-1.057), -.976+.45*(position.getZ(i)+.976))
    n.set(normal.getX(i)/.69,normal.getY(i)/.79,normal.getZ(i)/.45).normalize()
    normal.setXYZ(i,n.x,n.y,n.z)
  }
}

// The bare, scarred fingers are lighter than the furred forearms. Do
// this once in bind space; the pigment follows every knuckle bend.
function handTone({attributes:{position,color}}) {
  for (let i = 0; i < color.count; i++) {
    const t = smoothstep(-position.getZ(i),.36,.74)*(1-smoothstep(position.getY(i),.27,.63))
    if (t) color.setXYZ(i,color.getX(i)*(1+3.8*t),color.getY(i)*(1+3.01*t),color.getZ(i)*(1+2.37*t))
  }
}

function geometry(view, part) {
  const geo = new THREE.BufferGeometry()
  const add = (key, type, size, normalized = false) => {
    geo.setAttribute(key, new THREE.BufferAttribute(view(type, part[key]), size, normalized))
  }
  const unpack = (key, scale) => {
    const packed = view(Int16Array, part[key])
    const out = new Float32Array(packed.length)
    for (let i = 0; i < out.length; i++) out[i] = packed[i] / scale
    return new THREE.BufferAttribute(out, 3)
  }
  const indexType = part.position[1] / 3 < 65536 ? Uint16Array : Uint32Array
  geo.setIndex(new THREE.BufferAttribute(view(indexType, part.index), 1))
  geo.setAttribute('position', unpack('position', 16384))
  add('normal', Int8Array, 3, true)
  add('skinIndex', Uint8Array, 4)
  add('skinWeight', Uint8Array, 4, true)
  if (part.color) add('color', Uint16Array, 3, true)
  if (part.uv) {
    // Reinterpret the packed half-floats, don't convert the unsigned bit patterns.
    const uv = typeof Float16Array !== 'undefined'
      ? view(Float16Array, part.uv)
      : Float32Array.from(view(Uint16Array, part.uv), THREE.DataUtils.fromHalfFloat)
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  }
  if (part.grin) {
    geo.morphTargetsRelative = true
    geo.morphAttributes.position = [unpack('grin', 262144)]
    if (part.blink) geo.morphAttributes.position.push(unpack('blink', 262144))
  }
  return geo
}

function assemble(rig, surfaces) {
  const root = new THREE.Group(), frame = new THREE.Group()
  root.name = 'Verfolger'
  root.add(frame)
  const joints = [], named = {}, meshes = {}
  for (const [name, parent, x, y, z] of rig.bones) {
    const bone = new THREE.Bone()
    bone.name = name
    bone.userData.track = joints.length * 7
    bone.position.set(x, y, z)
    joints.push(bone)
    named[name] = bone
    if (parent < 0) frame.add(bone)
    else joints[parent].add(bone)
  }
  const trail = new THREE.Bone()
  named.Maske.add(trail)
  // The rib cage and the pelvis can grow gaunt on their own: whatever hangs
  // from them sits in a girdle that takes the scale back out.
  for (const bone of [named.Becken, named.Brust]) {
    bone.girdle = new THREE.Group()
    bone.girdle.add(...bone.children)
    bone.add(bone.girdle)
  }
  root.updateMatrixWorld()
  const skeleton = new THREE.Skeleton([...joints, trail])
  const head = joints.indexOf(named.Maske), jaw = joints.indexOf(named.Kiefer)
  function bind(key, geo) {
    const mesh = new THREE.SkinnedMesh(geo, surfaces[key])
    mesh.name = key
    if (key === 'mask') sculptGrin(geo, jaw)
    mesh.bind(skeleton, new THREE.Matrix4())
    mesh.castShadow = !mesh.material.transparent && key !== 'hair'
    mesh.receiveShadow = true
    // Fixed envelope includes the airborne fingertips. Three's automatic
    // skinned bound is computed on the CPU and only for the first pose.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .97, -.3), 2.35)
    meshes[key] = mesh
    root.add(mesh)
  }
  const shapes = {}
  for (const [key, part] of Object.entries(rig.parts)) shapes[key] = geometry(rig.view, part)
  groom(shapes,head,joints.length)
  pelt(shapes.body,shapes.hair,rig.bones)
  recessThroat(shapes.body, head)
  handTone(shapes.body)
  const claws = dressHands(shapes.body, shapes.horn, rig.bones)
  for (const [key, geo] of Object.entries(shapes)) bind(key, geo)
  bind('teeth', dentition(head,jaw))
  rig.bones.forEach(([, , , , , scale], i) => joints[i].scale.setScalar(scale))
  return {root, frame, joints, named, trail, meshes, claws}
}

// Keys are local bone transforms, sampled at 72 Hz from the authored Actions.
// The moving pose retimes individual gesture tracks to each limb's swing.
function player(rig, joints) {
  const stride = joints.length * 7
  const pa = new THREE.Vector3(), pb = new THREE.Vector3()
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion()
  for (const clip of Object.values(rig.clips)) clip.data = rig.view(Int16Array, clip.sample)
  return (clip, phase, amount, tracks = joints) => {
    if (amount === 0) return
    const f = phase * (clip.count - 1)
    const low = Math.floor(f), fraction = f - low
    const first = low * stride, next = Math.min(low + 1, clip.count - 1) * stride
    const keys = clip.data
    for (const bone of tracks) {
      const a = first + bone.userData.track, b = next + bone.userData.track
      pa.fromArray(keys, a).lerp(pb.fromArray(keys, b), fraction).multiplyScalar(1 / 16384)
      qa.fromArray(keys, a + 3).normalize()
      qb.fromArray(keys, b + 3).normalize()
      qa.slerp(qb, fraction)
      if (amount === 1) {
        bone.position.copy(pa)
        bone.quaternion.copy(qa)
      } else {
        bone.position.lerp(pa, amount)
        bone.quaternion.slerp(qa, amount)
      }
    }
  }
}

export async function makeCreature(scene,load) {
  const [rig, surfaces] = await Promise.all([readRig(), materials(load)])
  const {root, frame, joints, named, trail, meshes, claws} = assemble(rig, surfaces)
  const play = player(rig, joints)
  const {attack: leap} = rig.clips
  const mask = named.Maske, jaw = named.Kiefer, neck = named.Nacken
  const fit = bodyFit(root, meshes, mask, jaw)
  const gait = prowl(root, frame, named, rig.clips, play, fit, claws)
  const eyes = [named['Blick.L'], named['Blick.R']]
  const axes = [-1, 1].map(sign => new THREE.Vector3(.063 * sign, .119, -1).normalize())
  const head = new THREE.Vector3(), target = new THREE.Vector3(), offset = new THREE.Vector3()
  const turn = new THREE.Quaternion(), aim = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ')
  const locks = new THREE.Quaternion(), swing = new THREE.Quaternion()
  const bite = new THREE.Vector3(), bearing = new THREE.Quaternion()
  const optical = new THREE.Vector3()
  const face = [jaw, ...eyes]
  // Soft contact shadows for the practical lights. Radius in metres; joint
  // matrices follow the same animation and narrow-aisle scale as the skin.
  const shadows = [
    ['Brust', .56], ['Becken', .38], ['Maske', .38],
    ['Finger.03.C.L', .178], ['Finger.03.C.R', .178],
    ['Zehe.02.A.L', .147], ['Zehe.02.A.R', .147]
  ].map(([joint, radius]) => ({joint: named[joint], radius}))
  let clock, motion, gallop, focus, alarm, shock, narrow, voice, settled, fixed

  function update(dt, pose, footfall) {
    // At reset the mesh can still be at the scene of the previous kill.
    // Place the first prints at the spawn; this is not a long, sharp turn.
    if (!clock) gait.reset()
    clock += dt
    // The mineral face returns a little cold light across open ground.
    // Up close, let the skin, the eyes and their highlights stand on their own.
    const far = smoothstep(pose.range || 0, 11, 34)
    surfaces.mask.emissiveIntensity = .25 * far
    surfaces.lens.emissive.setRGB(.92*far, .74*far, .46*far)
    const age = pose.death ?? -1
    if (settled && age >= 1.55) return
    settled = age >= 1.55
    const living = 1 - smoothstep(age, .045, .58)
    const recoil = 1 - smoothstep(pose.hit ?? Infinity, .018, .37)
    const grip = smoothstep(pose.attack, 0, .25)*living
    const pry = pose.pry ?? -1
    const sniff = pry >= 0 ? 4.32 : pose.sniff ?? -1
    const scent = smoothstep(sniff, 0, .35)*(1-smoothstep(sniff, 5.33, 5.8))*(1-(pose.low || 0))
    const moving = smoothstep(pose.speed, .015, .46)
    const pace = smoothstep(pose.speed, 1.45, 5.8)
    gallop = motion < .001 ? pace : damp(gallop, pace, 13, dt)
    motion = damp(motion, moving, moving > motion ? 18 : 9, dt)
    alarm = damp(alarm, pose.alert, 5.9, dt)
    // The tracker retains the last trap for evidence even after recovery.
    // Don't let it suppress an unrelated dazzle or wound later that night.
    const hurt = gait.hurt
    hurt.update(pose, gait.cycle*2*Math.PI)
    shock = damp(shock, hurt.active ? 0 : pose.stunned, 18, dt)
    narrow = damp(narrow, pose.lean ? 0 : pose.tight, 10, dt)
    focus = damp(focus, pose.target ? 1 : 0, 8.5, dt)
    const runMix = gallop < .001 ? 0 : gallop > .999 ? 1 : gallop
    const going = motion < .001 ? 0 : motion > .999 ? 1 : motion
    if (pose.caughtIn) lineUp(root, pose.caughtIn)
    root.updateWorldMatrix(true, false)
    if (pose.target) root.worldToLocal(target.copy(pose.target))
    const looking = pose.attack > 0 ? 1 : focus * (1-shock)*living*(1-recoil)
    const gap = Math.hypot(target.x, target.z)
    // Leave the snout in front of the near plane even around short corners.
    const {stature, peer} = gait
    frame.position.z = pose.lean ? 0 : Math.max(0, 1.51-gap) * smoothstep(-target.z, 0, .61) * (pose.target ? 1 : looking)
    if (pose.xr) {
      // Headset lean is independent of the tracked target. Protect the
      // viewer immediately, including the first frame of acquisition.
      root.worldToLocal(offset.copy(pose.eye))
      const clear = (1.99-Math.hypot(offset.x,offset.z))*smoothstep(-offset.z,0,.61)
      frame.position.z = Math.max(frame.position.z, clear)
    }
    frame.scale.x = pose.caughtIn ? 1 : 1 - .539*narrow
    const low = (pose.low || 0) * (1 - grip)*living
    frame.scale.y = 1 - .355*low
    const raised = pose.attack || scent || pose.watch || pose.door?.brace || recoil || stature.tall
    // Around the edge of its cover the pose itself keeps clear of the wood.
    fit.prepare(pose.lean || pose.caughtIn ? null : pose.space, grip ? 1 : dt, frame.scale.x, raised ? 1 : 0)
    const bound = runMix*(1-.89*narrow)*(1-low)
    const active = gait.update(dt, pose, bound, going, clock, footfall)
    const pin = gait.pin
    play(leap, pose.attack, grip, face)

    const rest = (1 - Math.max(active, going))*(1 - grip), stoop = rest*(1-stature.tall)
    const peek = smoothstep(peer.weight, 0, 1)
    if (shock) {
      mask.position.y -= .126*stoop*shock
      mask.position.z += .084*shock*living
      mask.rotateZ(.051*stoop*Math.sin(clock*27.6)*shock)
      mask.rotateX(-.38*stoop*shock)
    }
    const loud = pose.voice || 0
    voice = damp(voice, loud, loud>voice ? 48 : 22, dt)
    // The eyes stay on him for half a second before the lips draw back.
    // While searching, the mouth is slack; a sprint or a bite bares it.
    fixed = clamp(fixed + (pose.target ? dt : -1.72*dt),0,1.1)
    const knows = smoothstep(fixed,.575,.963)*smoothstep(alarm,.22,.82)
    jaw.rotateX(-.056*shock*living - .237*recoil - .163*(1-living))
    jaw.rotation.x = lerp(jaw.rotation.x,-.002-.116*knows,.95*rest*living*(1-recoil))
    jaw.rotateX(-.136*voice*(1-grip)*living)
    const chase = runMix*motion
    // Teeth stay bared at arm's length. In the long run the jaw works
    // against the breath rather than carrying the frozen attack face.
    const distant = smoothstep(pose.range ?? 0, 4, 11)
    const strain = .59 + .12*Math.sin(clock*9.2 + Math.sin(clock*3.6))
    let grin = Math.max(lerp(.046+.921*knows, lerp(1, strain, distant), chase), .83*voice, 1-living)
    let sidelong = 0, scrutiny = 0, squint = 0
    if (scent) {
      const intake = 1-smoothstep(Math.abs(sniff-(sniff<2.7 ? 1.65 : 3.75)), .025, .21)
      // Suspicion isn't proof. Listen with narrowed lids, then flick the
      // iris into the crack. Only recognition bares the full row of teeth.
      const open = smoothstep(sniff, 3.78, 4.087)
      scrutiny = scent*smoothstep(sniff, 2.92, 3.41)*(1-smoothstep(sniff, 4.97, 5.54))
      squint = scrutiny*(1-open)*(.707+.23*intake)
      sidelong = scrutiny*(.21*(1-smoothstep(sniff, 3.919, 4.06))-.17*smoothstep(sniff, 4.96, 5.14))
      const smile = pin*smoothstep(pry, .015, .248)
      const gape = smile*(.078 + .094*smoothstep(pry, .545, .781))
      jaw.rotation.x = lerp(jaw.rotation.x, -.009-.044*intake-gape-.104*voice, scent)
      grin = lerp(grin, lerp(.048 + .195*intake + .056*open, 1, smile), scent)
    }
    if (hurt.weight) {
      jaw.rotateX(-hurt.jaw*hurt.weight)
      grin = lerp(grin, .25 + 1.66*hurt.jaw, hurt.weight)
    }
    if (grip) {
      // Draw the lips back just ahead of the chin. Hold the gape, then
      // close in the final 75 ms with the incisors still exposed.
      grin = lerp(grin, pin || lerp(.24+.21*knows, 1, smoothstep(pose.attack, .45, .69)), grip)
      const gape = smoothstep(pose.attack, .54, .78)*(1-smoothstep(pose.attack, .942, 1))
      jaw.rotation.x = lerp(jaw.rotation.x, -.059 - .414*gape, grip)
    }
    // The first sight of prey costs it a breath. One side of the muzzle
    // contracts, then the other. Out at the tree it never gives a full grin.
    // On two legs too: the teeth only come out as it drops to run him down.
    const hush = Math.max(peek, .94*stature.tall*(1-grip)*(1-scent)*(1-recoil)*living)
    // A small working of the jaw beneath closed lips; the lifted cheek
    // takes the lid with it. Don't dilute the rehearsed look at the slit.
    const tension = smoothstep(Math.sin(clock*1.63 + .49*Math.sin(clock*1.23)), -.37, .98)
    const pick = smoothstep(peer.held, .26, .57)*(1-smoothstep(peer.held,.78,1.43))*peek
    jaw.rotation.x = lerp(jaw.rotation.x, -.014*(1-tension)*(1-peek)-.016*pick, hush)
    grin = lerp(grin, .03 + .054*tension*(1-peek) + .123*pick, hush)
    const lids = 1-smoothstep(Math.abs(peer.held-.98), .05, .3)
    const blinkAt = (clock + .71*Math.sin(clock*.72) + .43*Math.sin(clock*.29)) % 5.87
    const close = smoothstep(blinkAt, 3.56, 3.625)*(1-smoothstep(blinkAt, 3.65, 3.795))
    const blink = Math.max((1-scrutiny)*(1-peek)*close, peek*lids, .147*hush*(1-peek)*tension,
      squint, pose.watch ? .63*(1-smoothstep(Math.abs(fixed-.455),.009,.053)) : 0,
      shock*.86, hurt.weight*hurt.blink, recoil, 1-living)
    meshes.mask.morphTargetInfluences[0] = meshes.eyes.morphTargetInfluences[0] = meshes.silk.morphTargetInfluences[0] = grin
    meshes.teeth.morphTargetInfluences[0] = grin
    const notice = looking * (1-grip) * (1-hush) * (1-scent)
      * smoothstep(fixed,.18,.39)*(1-smoothstep(fixed,.48,.83))
    const haul = Math.max(.71*grip,.78*voice,.6*recoil)*living
    const side = peek ? -peer.side : clamp(target.x*1.28-.48,-1,1)
    const peel = (.75*pick + .66*notice + .34*haul)*side
    const pull = .19*grin + .29*haul + .34*(pick+notice)
    const winded = living*(.14+.27*chase)*Math.sin(3.53*clock+.66*Math.sin(1.76*clock))
    surfaces.effort.set(pull-.5*peel,pull+.5*peel,
      Math.min(1,.34*looking + .55*grin + .24*pick + .46*haul),
      Math.min(1,.74*haul + winded + (.75*pick+.47*notice)*(.56+.44*Math.sin(clock*28))))
    meshes.mask.morphTargetInfluences[1] = Math.max(blink,.27*notice,.25*pick)*(1-grip)
    if (voice) jaw.rotateZ(.018*voice*living*(1-grip)*Math.sin(clock*23.8))

    // Never decompose a matrix under the corridor's non-uniform scale.
    // Compose the rotations first; take only the pivot from the scaled rig.
    bearing.identity()
    for (let b = neck; b !== root; b = b.parent) bearing.premultiply(b.quaternion)
    turn.copy(bearing).invert()
    // Fold at the base of the neck rather than lowering the planted feet.
    // Tip the head and slide an eye into the narrow gap under the mattress.
    if (low>.001) {
      offset.set(0, -.338*low/frame.scale.y, .045*low).applyQuaternion(turn)
      neck.position.add(offset)
    }
    neck.updateWorldMatrix(true, false)
    offset.copy(mask.position).applyMatrix4(neck.matrixWorld)
    root.worldToLocal(offset)
    if (pose.target) optical.copy(pose.target)
    const dx = offset.x-target.x, dz = Math.max(.18, offset.z-target.z)
    const yaw = clamp(Math.atan2(dx, dz), -.9, .9)
    const pitch = clamp(Math.atan2(target.y-offset.y-.04, Math.hypot(dx,dz)), -.53, .48)
    // The eyes acquire a target before the skull. A search glances aside,
    // fixes briefly, then returns; don't erase the gait's roll or head bob.
    const sweep = clock*1.31+.71*Math.sin(clock*.67)
    const scan = Math.tanh(2.7*Math.sin(sweep))
    const faceYaw = looking*yaw + (1-looking)*(.26*scan + .065*Math.sin(clock*.8))*(1-alarm*.7)
    bearing.multiply(mask.quaternion)
    angles.setFromQuaternion(bearing, 'YXZ')
    const cant = angles.z + .37*low
    angles.set(lerp(angles.x, pitch, looking), faceYaw, 0)
    aim.setFromEuler(angles).multiply(turn.setFromAxisAngle(rollAxis, cant))
    bearing.slerp(aim, lerp(.55*(1-going),lerp(.88,1,runMix),looking)*lerp(1,peer.seen,peek)*(1-grip)*(1-scent)*living*(1-recoil)*(1-shock)*(1-hurt.weight))
    fit.duck(bearing.premultiply(root.quaternion))
    turn.copy(bearing).invert()
    // Store the previous *fitted* skull in world space. Even a body turn
    // with a steady gaze pulls the wet lengths behind the roots. Bound the
    // swing on sharp turns and cuts; never pull a lock across an eye.
    if (!clock) locks.copy(bearing)
    else locks.slerp(bearing, 1-Math.exp(-9*dt))
    swing.multiplyQuaternions(turn, locks)
    angles.setFromQuaternion(bearing, 'YXZ')
    const plumb = .92*(1-grip)*(1-scent)*living
    trail.quaternion.setFromEuler(angles.set(-angles.x*plumb, 0, -angles.z*plumb, 'ZXY'))
    angles.setFromQuaternion(swing, 'YXZ')
    const wind = gait.driftCoat
    surfaces.ruff.set(wind.x+.17*clamp(angles.y,-.3,.3),wind.y,wind.z-.07*recoil+.11*grip,
      living*Math.max(.65*alarm,notice,pick,voice,grip))
    const beat = 2*Math.PI*gait.cycle
    trail.quaternion.multiply(swing.setFromEuler(angles.set(
      clamp(angles.x,-.105,.105) - .12*runMix*going - .1*grip + .15*recoil + .05*going*Math.sin(2*beat),
      clamp(angles.y,-.17,.17), clamp(angles.z,-.13,.13) + .06*going*Math.sin(beat))))
    head.set(0, 0, 0)
    // The authored walk checks both sides. A blind passer keeps its
    // attention down the path instead; never steer by the viewer's eye.
    const dart = Math.tanh(9*Math.sin(sweep+.24))
    const glance = (1-focus)*(1-shock)*living*(1-grip)*(1-going)*(.19*dart-.12*scan)
    const refix = looking*(1-scrutiny)*(1-grip)*(1-peek)
    const flick = refix ? refix*.012*Math.tanh(6*Math.sin(sweep*.69)) : 0
    if (!pose.target && going) optical.set(.018*dart, -.055-.019*Math.sin(beat), -1).normalize()
    for (let i = 0; i < 2; i++) {
      const eye = eyes[i]
      offset.copy(eye.position).applyMatrix4(mask.matrixWorld)
      head.addScaledVector(offset, .5)
      if (pose.target) {
        offset.subVectors(pin && pose.eye ? pose.eye : optical, offset).normalize().applyQuaternion(turn)
        // At the end of the bite the viewer is at tooth height. Stop
        // the iris at the lower lid rather than rolling it out of sight.
        const edge = .43-.165*scrutiny
        offset.set(clamp(offset.x-sidelong, -edge, edge), clamp(offset.y, -.4+.17*grip+.138*scrutiny, .4),
          Math.min(offset.z, -.82)).normalize()
        eye.quaternion.slerp(aim.setFromUnitVectors(axes[i], offset), Math.min(1,1.87*looking))
      } else if (going) eye.quaternion.slerp(aim.setFromUnitVectors(axes[i], optical), going)
      eye.rotateY(glance + refix*.017*dart)
      if (flick) eye.rotateX(flick)
    }
    // Desktop optical target only. Hearing, pursuit and XR keep the
    // true eye centre. Shift the framing before the final acceleration.
    bite.set(0, -.163, -.49).applyMatrix4(mask.matrixWorld)
    bite.lerp(head, 1-smoothstep(pose.attack, .59, .89))
    if (pose.caughtIn) {
      const den = pose.caughtIn
      if (pose.caughtUnder) {
        // See the mask through the surface first. Follow the closing hand
        // but keep the broken meniscus in frame, not just the nail tip.
        bite.lerpVectors(head, gait.contactPoint, .37+.36*smoothstep(pose.transition, .02, .17))
      } else if (den.kind !== 'closet' && den.kind !== 'reed') {
        bite.lerpVectors(den.slit, gait.contactPoint, .34+.33*smoothstep(pose.transition, .32, .61))
      }
    }
  }

  function reset() {
    clock = motion = gallop = focus = alarm = shock = narrow = voice = fixed = 0
    settled = false
    target.set(0, 1.07, -5)
    update(0, neutral)
  }
  scene.add(root)
  reset()
  return {root, head, bite, contactPoint: gait.contactPoint, shadows, update, reset}
}
