import * as THREE from 'three'
import { fetchAsset } from './assets.js'
import {bodyFit} from './clearance.js'
import {prowl} from './prowl.js'
import {dentition, gumRidge} from './dentition.js'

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

async function materials(load) {
  const channels={relief:2,film:1,pores:2,nap:1}
  const texture=(name,albedo=false,repeat=false,gain=4)=>load(path+name+'.webp',albedo,repeat,gain,channels[name])
  const [map, relief, film, hide, pores, horn, locks, nap, iris] = await Promise.all([
    texture('mask',true),texture('relief'),texture('film'),texture('hide',true,true,1),
    texture('pores',false,true,1),texture('horn',false,true,1),texture('locks',true),
    texture('nap',false,true),texture('iris',false,false,1)
  ])
  const skin = options => new THREE.MeshStandardMaterial(options)
  const wet = options => new THREE.MeshPhysicalMaterial(options)
  // The opaque undercoat casts the silhouette. A single strand is much
  // smaller than a shadow texel; projecting the alpha cards as well gave
  // moving pinholes of light across the forehead and shoulders.
  const hair = skin({vertexColors: true, map: locks, alphaTest: .19, alphaToCoverage: true,
    side: THREE.DoubleSide, roughness: .83})
  const fleece = skin({vertexColors: true, map: nap, bumpMap: nap, bumpScale: .00064, roughness: .94})
  fleece.onBeforeCompile = shader => {
    // Nap is a single-channel R8 height map. Modulate all three channels.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      diffuseColor.rgb *= .47 + 1.35 * texture2D(map, vMapUv).r;
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.directSpecular *= .21;
      reflectedLight.indirectSpecular *= .21;
    `)
  }
  hair.onBeforeCompile = shader => {
    // The normal describes the ribbon, not a flat reflective surface.
    // Keep the light on the fibres rather than on the whole quad.
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float fibre = sqrt(sampledDiffuseColor.g);
      diffuseColor.rgb = vec3(.105 + 1.23*fibre);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      float scatter = .055 + .23*fibre;
      reflectedLight.directSpecular *= scatter;
      reflectedLight.indirectSpecular *= scatter;
      reflectedLight.indirectDiffuse *= 1.46;
      vec3 litFibre = reflectedLight.directDiffuse;
      reflectedLight.directDiffuse /= 1. + 5.*max(litFibre.r,max(litFibre.g,litFibre.b));
    `)
  }
  const teeth = wet({vertexColors:true, map:horn, bumpMap:horn, bumpScale:.13,
    roughness:.36, ior:1.48, clearcoat:.24, clearcoatRoughness:.27})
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
      diffuseColor.rgb *= (1. + 1.34*grain)*(1.-.83*crack);
    `).replace('#include <lights_physical_fragment>', `
      roughnessFactor += .46*grain;
      #include <lights_physical_fragment>
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      reflectedLight.indirectDiffuse *= 2.25;
      vec3 direct = reflectedLight.directDiffuse;
      reflectedLight.directDiffuse /= 1. + .63*max(direct.r,max(direct.g,direct.b));
    `)
  }
  const mask = wet({map, emissiveMap:map, emissive:0xb9d9ec, emissiveIntensity:0,
    bumpMap: relief, bumpScale: .19, roughnessMap: relief, ior: 1.37,
    clearcoatMap: film, clearcoat: .32, clearcoatRoughness: .34})
  mask.onBeforeCompile = shader => {
    // The face atlas is split into hundreds of UV islands. Lay continuous
    // fine relief across those cuts in the undeformed sculpt instead.
    shader.uniforms.dermis = {value:pores}
    const varying = 'varying vec3 vMouth; varying vec4 vSnout;\n'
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
      `)
    shader.fragmentShader = varying + 'uniform sampler2D dermis;\n' + shader.fragmentShader
    .replace('#include <normal_fragment_maps>', `
      #include <normal_fragment_maps>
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
      normal = perturbNormalArb(-vViewPosition,normal, (.32+.25*tissue)*vec2(dFdx(relief),dFdy(relief)),faceDirection);
    `).replace('#include <lights_physical_fragment>', `
      diffuseColor.rgb *= mix(vec3(.95,.897,.87),vec3(1.26,1.09,.82),enamel);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.056,.012,.015),smoothstep(.03,.8,socket));
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.082,.02,.024) + .18*diffuseColor.rgb,vSnout.w);
      float groove = 1.-smoothstep(.001,.006,abs(vSnout.x-.008 + .004*fleck.r));
      diffuseColor.rgb += gum * vec3(.047,.009,.015) + tongue * (1.-.37*groove)*vec3(.17,.035,.05);
      diffuseColor.rgb *= 1. + vec3(.27,.40,.43)*fleck.g + (.41+.27*tissue)*relief;
      roughnessFactor = mix(roughnessFactor,.37,enamel);
      roughnessFactor = mix(roughnessFactor,.315,tissue) + .21*pore.g;
      #include <lights_physical_fragment>
      material.clearcoat = max(material.clearcoat,.34*enamel + .44*tissue);
      material.clearcoatRoughness = mix(material.clearcoatRoughness,.255+.22*pore.g,tissue);
    `).replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      // Broad interreflection under the lip; the cavity itself stays dark.
      reflectedLight.indirectDiffuse *= 1. + 1.7*enamel;
      vec3 direct = reflectedLight.directDiffuse;
      reflectedLight.directDiffuse /= 1. + .52*max(direct.r,max(direct.g,direct.b));
    `).replace('#include <opaque_fragment>', `
      // The vault blocks the torch and the broad sky reflection on the
      // inside of the hinge. Include the saliva coat in this occlusion.
      float inside = vSnout.w * (1.-smoothstep(.028,.13,sampledDiffuseColor.r));
      outgoingLight *= mix(vec3(1.),vec3(.17,.048,.054),max(inside,vMouth.z));
      #include <opaque_fragment>
    `)
  }
  // Let the sclera pick up the room under the heavy brow, without
  // bleaching out the iris when the player points the torch at it.
  const eyes = skin({vertexColors: true, map: iris, roughness: .43, color: new THREE.Color(4.2, 3.25, 2.91)})
  eyes.onBeforeCompile = shader => {
    // Measure from the optical axis before the eyeball turns. The 21 mm
    // iris has a clear rim; beyond that the sclera recedes into a red socket.
    const eye = 'varying vec2 vEye;\n'
    shader.vertexShader = eye + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 sphere = vec3(abs(position.x),position.yz) - vec3(.11381,1.22378,-1.0354);
      vEye = sphere.xy + sphere.z*vec2(.063,.119);
    `)
    shader.fragmentShader = eye + shader.fragmentShader.replace('#include <aomap_fragment>', `
      #include <aomap_fragment>
      vec3 rim = mix(vec3(1.),vec3(.29,.135,.11),smoothstep(.0205,.0355,length(vEye)));
      reflectedLight.indirectDiffuse *= 3.2*rim;
      reflectedLight.directDiffuse *= rim/(1. + .85*reflectedLight.directDiffuse);
    `)
  }
  return {
    mask, eyes, teeth,
    body: wet({vertexColors: true, map: hide, bumpMap: pores, bumpScale: .002, roughnessMap: pores, ior: 1.36}),
    horn: wet({vertexColors: true, map: horn, roughnessMap: horn, roughness: .6,
      bumpMap: horn, bumpScale: .00066, clearcoat: .17, clearcoatRoughness: .24}),
    // A second, convex reflecting surface over the recessed iris. Add only
    // reflected light, not a white spot glued to the pupil in darkness.
    lens: wet({color: 0x000000, roughness: .175, ior: 1.376, transparent: true,
      blending: THREE.AdditiveBlending, fog: false, depthWrite: false}),
    silk: wet({color: 0xb9b1a8, roughness: .19, transparent: true, opacity: .69, depthWrite: false,
      clearcoat: .84, clearcoatRoughness: .09}),
    fleece, hair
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
  root.updateMatrixWorld()
  const skeleton = new THREE.Skeleton([...joints, trail])
  const head = joints.indexOf(named.Maske), jaw = joints.indexOf(named.Kiefer)
  function bind(key, geo) {
    const mesh = new THREE.SkinnedMesh(geo, surfaces[key])
    mesh.name = key
    if (key === 'mask') sculptGrin(geo, jaw)
    if (key === 'body') recessThroat(geo, head)
    mesh.bind(skeleton, new THREE.Matrix4())
    mesh.castShadow = !mesh.material.transparent && key !== 'hair'
    mesh.receiveShadow = true
    // Fixed envelope includes the airborne fingertips. Three's automatic
    // skinned bound is computed on the CPU and only for the first pose.
    mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .97, -.3), 2.35)
    meshes[key] = mesh
    root.add(mesh)
  }
  for (const [key, part] of Object.entries(rig.parts)) bind(key, geometry(rig.view, part))
  bind('teeth', dentition(head,jaw))
  rig.bones.forEach(([, , , , , scale], i) => joints[i].scale.setScalar(scale))
  return {root, frame, joints, named, trail, meshes}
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
  const {root, frame, joints, named, trail, meshes} = assemble(rig, surfaces)
  const play = player(rig, joints)
  const {still, attack: leap} = rig.clips
  const mask = named.Maske, jaw = named.Kiefer, neck = named.Nacken
  const fit = bodyFit(root, meshes, mask, jaw)
  const gait = prowl(root, frame, named, rig.clips, play, fit)
  const eyes = [named['Blick.L'], named['Blick.R']]
  const axes = [-1, 1].map(sign => new THREE.Vector3(.063 * sign, .119, -1).normalize())
  const head = new THREE.Vector3(), target = new THREE.Vector3(), offset = new THREE.Vector3()
  const turn = new THREE.Quaternion(), aim = new THREE.Quaternion(), angles = new THREE.Euler(0, 0, 0, 'YXZ')
  const bite = new THREE.Vector3(), bearing = new THREE.Quaternion()
  const face = [jaw, ...eyes]
  // Soft contact shadows for the practical lights. Radius in metres; joint
  // matrices follow the same animation and narrow-aisle scale as the skin.
  const shadows = [
    ['Brust', .56], ['Becken', .38], ['Maske', .38],
    ['Finger.03.C.L', .178], ['Finger.03.C.R', .178],
    ['Zehe.02.A.L', .147], ['Zehe.02.A.R', .147]
  ].map(([joint, radius]) => ({joint: named[joint], radius}))
  let clock, motion, gallop, focus, alarm, shock, narrow, lag, lastYaw, voice, settled

  function update(dt, pose, footfall) {
    clock += dt
    // The mineral face returns a little cold light across open ground.
    // Up close, let the skin, the eyes and their highlights stand on their own.
    const far = smoothstep(pose.range || 0, 11, 34)
    surfaces.mask.emissiveIntensity = .47 * far
    surfaces.lens.emissive.setRGB(.92*far, .74*far, .46*far)
    const age = pose.death ?? -1
    if (settled && age >= 1.55) return
    settled = age >= 1.55
    const living = 1 - smoothstep(age, .045, .58)
    const recoil = 1 - smoothstep(pose.hit ?? Infinity, .018, .37)
    const grip = smoothstep(pose.attack, 0, .25)*living
    const sniff = pose.sniff ?? -1
    const scent = smoothstep(sniff, 0, .35)*(1-smoothstep(sniff, 5.33, 5.8))*(1-(pose.low || 0))
    const moving = smoothstep(pose.speed, .015, .46)
    const pace = smoothstep(pose.speed, 1.45, 5.8)
    gallop = motion < .001 ? pace : damp(gallop, pace, 13, dt)
    motion = damp(motion, moving, moving > motion ? 18 : 9, dt)
    alarm = damp(alarm, pose.alert, 5.9, dt)
    shock = damp(shock, pose.stunned, 18, dt)
    narrow = damp(narrow, pose.tight, 10, dt)
    focus = damp(focus, pose.target ? 1 : 0, 8.5, dt)
    const runMix = gallop < .001 ? 0 : gallop > .999 ? 1 : gallop
    const weight = (motion < .001 ? 0 : motion > .999 ? 1 : motion) * (1 - shock)
    root.updateWorldMatrix(true, false)
    if (pose.target) root.worldToLocal(target.copy(pose.target))
    const looking = pose.attack > 0 ? 1 : focus * (1-shock)*living*(1-recoil)
    const gap = Math.hypot(target.x, target.z)
    // Leave the snout in front of the near plane even around short corners.
    frame.position.z = Math.max(0, 1.51-gap) * smoothstep(-target.z, 0, .61) * (pose.target ? 1 : looking)
    if (pose.xr) {
      // Headset lean is independent of the tracked target. Protect the
      // viewer immediately, including the first frame of acquisition.
      root.worldToLocal(offset.copy(pose.eye))
      const clear = (1.99-Math.hypot(offset.x,offset.z))*smoothstep(-offset.z,0,.61)
      frame.position.z = Math.max(frame.position.z, clear)
    }
    frame.scale.x = 1 - .539*narrow
    const low = (pose.low || 0) * (1 - grip)*living
    frame.scale.y = 1 - .355*low
    const raised = pose.attack || scent || pose.watch || pose.door?.brace || recoil
    fit.prepare(pose.space, dt, frame.scale.x, raised ? 1 : 0)
    const active = gait.update(dt, pose, runMix, weight, clock, footfall)
    if (grip < 1) play(still, 0, 1 - active)
    play(leap, pose.attack, grip, face)

    const breath = Math.sin(clock*2.47 + .27*Math.sin(clock*.78))
    const twitch = Math.sin(clock*27.6)*shock
    const rest = (1 - active)*(1 - grip)
    // Idle inhales lift the neck, not the feet.
    mask.position.y += rest*(.014*breath - .126*shock)
    mask.position.z += .084*shock*living - .013*rest*breath
    mask.rotateZ(rest*(.126*Math.sin(clock*.83) + .051*twitch))
    mask.rotateX(rest*(.043*breath - .38*shock))
    const loud = pose.voice || 0
    voice = damp(voice, loud, loud>voice ? 48 : 22, dt)
    jaw.rotateX(-.022*breath*rest - (.043 + .069*alarm)*rest - .056*shock*living -
      voice*.129*(1-grip)*living - .237*recoil - .163*(1-living))
    let grin = Math.max(.61 + .39*Math.max(alarm,voice), runMix*motion, 1-living)
    let sidelong = 0, scrutiny = 0
    if (scent) {
      const intake = 1-smoothstep(Math.abs(sniff-(sniff<2.7 ? 1.65 : 3.75)), .025, .21)
      // After the second breath, the eyes flick back to the remembered
      // gap. Let the lips pull back before the jaw hinges. Only a tell:
      // neither the hunter's evidence nor the player's hide changes here.
      const curl = smoothstep(sniff, 3.83, 4.28)*(1-smoothstep(sniff, 4.86, 5.36))
      scrutiny = scent*smoothstep(sniff, 2.92, 3.41)*(1-smoothstep(sniff, 4.97, 5.54))
      sidelong = .204*scrutiny*(1-smoothstep(sniff, 3.74, 3.827))
      jaw.rotation.x = lerp(jaw.rotation.x, -.009-.048*intake-.073*curl*curl, scent)
      grin = lerp(grin, .048 + .39*intake + .94*curl, scent)
    }
    if (grip) {
      // Draw the lips back just ahead of the chin. Hold the gape, then
      // close in the final 75 ms with the incisors still exposed.
      grin = lerp(grin, .17 + .83*smoothstep(pose.attack, .38, .68), grip)
      const gape = smoothstep(pose.attack, .48, .77)*(1-smoothstep(pose.attack, .942, 1))
      jaw.rotation.x = lerp(jaw.rotation.x, -.059 - .414*gape, grip)
    }
    const blink = Math.max((1-scrutiny)*(1-smoothstep(Math.abs((clock % 6.73)-4.151), .012, .093)), shock*.86, recoil, 1-living)
    meshes.mask.morphTargetInfluences[0] = meshes.eyes.morphTargetInfluences[0] = meshes.silk.morphTargetInfluences[0] = grin
    meshes.teeth.morphTargetInfluences[0] = grin
    meshes.mask.morphTargetInfluences[1] = blink*(1-grip)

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
    bearing.slerp(aim, lerp(.55,.88,looking)*(1-grip)*(1-scent)*living*(1-recoil)*(1-shock))
    lag = damp(lag, clamp((lastYaw-faceYaw)*4, -.28, .28), 9, dt)
    lastYaw = faceYaw
    trail.rotation.set(.017*breath - .141*runMix*weight - .20*grip + .29*recoil, .028*Math.sin(clock*2.11),
      lag + .03*Math.sin(clock*2.93) + .077*weight*Math.sin(2*Math.PI*gait.cycle))

    fit.duck(bearing.premultiply(root.quaternion))
    turn.copy(bearing).invert()
    head.set(0, 0, 0)
    const glance = (1-focus)*(1-shock)*living*(1-grip)*(.19*Math.tanh(8*Math.sin(sweep+.24))-.12*scan)
    for (let i = 0; i < 2; i++) {
      const eye = eyes[i]
      offset.copy(eye.position).applyMatrix4(mask.matrixWorld)
      head.addScaledVector(offset, .5)
      if (pose.target) {
        offset.subVectors(pose.target, offset).normalize().applyQuaternion(turn)
        // At the end of the bite the viewer is at tooth height. Stop
        // the iris at the lower lid rather than rolling it out of sight.
        const edge = .43-.165*scrutiny
        offset.set(clamp(offset.x-sidelong, -edge, edge), clamp(offset.y, -.4+.17*grip+.138*scrutiny, .4),
          Math.min(offset.z, -.82)).normalize()
        eye.quaternion.slerp(aim.setFromUnitVectors(axes[i], offset), looking)
      }
      eye.rotateY(glance)
    }
    // Desktop optical target only. Hearing, pursuit and XR keep the
    // true eye centre. Shift the framing before the final acceleration.
    bite.set(0, -.163, -.49).applyMatrix4(mask.matrixWorld)
    bite.lerp(head, 1-smoothstep(pose.attack, .59, .89))
  }

  function reset() {
    clock = motion = gallop = focus = alarm = shock = narrow = lag = lastYaw = voice = 0
    settled = false
    gait.reset()
    target.set(0, 1.07, -5)
    update(0, neutral)
  }
  scene.add(root)
  reset()
  return {root, head, bite, shadows, update, reset}
}
