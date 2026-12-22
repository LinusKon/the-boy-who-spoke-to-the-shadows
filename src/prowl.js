import {Euler, Matrix4, Quaternion, Vector3, MathUtils} from 'three'
import {struggle} from './struggle.js'

const {clamp, damp, lerp, smoothstep} = MathUtils
const tau = 2 * Math.PI
const wrapped = a => Math.atan2(Math.sin(a), Math.cos(a))
const up = new Vector3(0, 1, 0)
const axisX = new Vector3(1, 0, 0)

// Work in the sculpt's axes, before the narrow-passage scale. The Blender
// rig has different lengths on the two sides; never mirror a solved limb.
function chain(named, id, walkBeat, runBeat) {
  const hind = id[0] === 'H', side = id[1], sign = side === 'L' ? -1 : 1
  const bone = name => named[name + '.' + side]
  const upper = bone(hind ? 'Oberschenkel' : 'Oberarm')
  const lower = bone(hind ? 'Schienbein' : 'Unterarm')
  const heel = hind ? bone('Lauf') : null
  const foot = bone(hind ? 'Fessel' : 'Karpus')
  const a = lower.position, b = (heel || foot).position
  // Offset from the wrist/ankle to claw 03 in the planted pose, including
  // the outward cant of the palm. The audio and flour mark use this tip.
  const tip = hind ? new Vector3(sign*.2656, -.075, -.321)
    : new Vector3(-sign*.0294, -.48192, sign < 0 ? -.45 : -.4434)
  return {id, hind, sign, walkBeat, runBeat, upper, lower, heel, foot, tip, socket: upper.position.clone(),
    aLen: a.length(), bLen: b.length(), u: a.clone().normalize(), v: b.clone().normalize(),
    ankle: hind ? foot.position.clone().normalize() : null, heelLen: foot.position.length(), plant: new Vector3(),
    digits: foot.children.flatMap(d => [d, d.children[0], d.children[0].children[0]])}
}

export function prowl(root, frame, named, clips, play, fit) {
  const legs = [chain(named, 'VL', 0, 0), chain(named, 'VR', .48, .265),
    chain(named, 'HL', .71, .635), chain(named, 'HR', .21, .416)]
  const {Becken: hips, Brust: chest, Nacken: neck, Maske: mask} = named
  const neckRest = neck.position.clone()
  const face = [named.Kiefer, named['Blick.L'], named['Blick.R']]
  const mane = Object.values(named).filter(b => b.name.startsWith('Fellrücken.')).map(bone => ({
    bone, rest: bone.position.clone().sub(hips.position).sub(chest.position)
  }))
  const previous = new Vector3(), local = new Matrix4(), angles = new Euler(0, 0, 0, 'YXZ')
  const hip = new Quaternion(), shoulder = new Quaternion(), inverse = new Quaternion()
  const torso = new Vector3(), anchor = new Vector3(), end = new Vector3(), tip = new Vector3()
  const ray = new Vector3(), pole = new Vector3(), elbow = new Vector3(), temp = new Vector3()
  const distal = new Quaternion(), proximal = new Quaternion(), ankle = new Quaternion()
  const door = new Vector3(), prey = new Vector3(), snout = new Vector3()
  const cant = new Quaternion(), sight = new Quaternion(), palm = new Quaternion()
  const close = new Vector3(), slit = new Vector3(), hook = new Vector3()
  const hurt = struggle(root)
  let lastYaw, speed, bank, follow, launch, brake, cycle, length, pivot, yawStride, travel
  let rise, stand, peek, lead, pull, punch, release, strikeY, recoil, fall, roll, sag
  let scent, rear, dip, reach, flinch, listen, liftOff, probe, nose, scrape, viewerZ
  let bite, load, spring, snap
  let pry, pin, slam, tear, split, seize, contact, clasp, sniffed, pain, settleSide

  function reset() {
    previous.copy(root.position)
    lastYaw = root.rotation.y
    speed = bank = follow = launch = brake = cycle = frame.rotation.x = pivot = yawStride = 0
    length = travel = 1.44
    rise = 0
    sniffed = false
    peek = -1
    for (const leg of legs) {
      leg.beat = leg.walkBeat
      leg.phase = (1 - leg.beat) % 1
      leg.lock = false
    }
  }

  // Two rigid links to the wrist or hock. Solve in frame space first, then
  // convert to local joint rotations. Keep a little bend even at full reach.
  function bend(leg, parent) {
    const {aLen, bLen, u, v, upper, lower} = leg
    ray.subVectors(end, anchor)
    const d = clamp(ray.length(), Math.abs(aLen-bLen)+.01, aLen+bLen-.012)
    ray.normalize()
    pole.addScaledVector(ray, -pole.dot(ray)).normalize()
    const along = (aLen*aLen + d*d - bLen*bLen) / (2*d)
    elbow.copy(ray).multiplyScalar(along).addScaledVector(pole, Math.sqrt(aLen*aLen - along*along))
    proximal.setFromUnitVectors(u, temp.copy(elbow).normalize())
    distal.setFromUnitVectors(v, ray.multiplyScalar(d).sub(elbow).normalize())
    upper.quaternion.copy(parent).invert().multiply(proximal)
    lower.quaternion.copy(proximal).invert().multiply(distal)
    inverse.copy(distal).invert()
  }

  // A stare, a blow and a collapse all start from the pose the player
  // actually saw. Keep solving the joints through the change of supports.
  function intent(dt, pose, weight) {
    const age = pose.death ?? -1, hit = pose.hit ?? Infinity
    const brace = pose.door?.brace
    const watching = pose.watch || brace
    if (!rise && watching) peek = bank > 0 ? -1 : 1
    rise = damp(rise, watching ? 1 - (pose.low || 0) : 0, brace ? 34 : 9, dt)
    if (rise < .001) rise = 0
    else if (rise > .999) rise = 1
    lead = peek
    pull = punch = release = 0
    if (brace) {
      // The counter increments on contact. Keep the previous fist against
      // the plank for the first instant of the opposite arm's wind-up.
      lead = brace.blow % 2 ? 1 : -1
      const beat = pose.strike
      punch = smoothstep(beat, .68, .987)
      release = brace.blow ? 1 - smoothstep(beat, .015, .29) : 0
      pull = smoothstep(beat, .08, .6)*(1-punch)
      const {box} = pose.door
      root.worldToLocal(door.copy(pose.door))
      // Split the panels at the height of the raw wood. The low stable
      // leaves would otherwise be missed entirely by an overhand blow.
      strikeY = door.y + (box.y1 - box.y0 < 1.5 ? .63 : 1.315)
    }
    recoil = smoothstep(hit, 0, .046)*(1-smoothstep(hit, .08, .48))
    fall = smoothstep(age, .135, .76)
    roll = smoothstep(age, .29, 1.03)
    sag = smoothstep(age, .64, 1.52)
    const action = Math.max(rise, recoil, smoothstep(age, 0, .074))
    settleSide = hurt.down > .46 ? pose.trapSide : 1
    pry = pose.pry ?? -1
    const t = pry >= 0 ? 4.32 : pose.sniff ?? -1
    if (pry < 0) sniffed = t > 3.28 && t < 5.28
    pin = pry < 0 ? 0 : sniffed ? 1 : smoothstep(pry, 0, .131)
    contact = smoothstep(pry, .146, .28)
    slam = smoothstep(pry, .197, .28)*(1-smoothstep(pry, .28, .383))
    tear = smoothstep(pry, .435, .61)*(1-smoothstep(pry, .626, .823))
    split = smoothstep(pry, .581, .799)
    seize = smoothstep(pry, .832, .993)
    clasp = .19 + .31*smoothstep(pry, .28, .452)
    scent = (pry >= 0 ? pin : smoothstep(t, 0, .22)*(1-smoothstep(t, 5.33, 5.8)))
      *(1-pose.stunned)*(1-action)
    if (scent) {
      // The pads brace before the pelvis unfolds. The first intake is high;
      // go still, then bring one ear down to the crack for the second.
      const high = 1-(pose.low || 0)
      dip = smoothstep(t, .01, .22)*(1-smoothstep(t, .25, .61))
      liftOff = smoothstep(t, .16, .51)*(1-smoothstep(t, .53, .93))*high
      rear = smoothstep(t, .28, 1.19)*(1-smoothstep(t, 1.9, 2.86))*high
      listen = smoothstep(t, 1.77, 2.29)*(1-smoothstep(t, 4.76, 5.28))
      // Test the gap with one nail before committing the nose. Leave
      // the fingers there as the head lifts and drops away again.
      probe = smoothstep(t, 2.06, 2.98)*(1-smoothstep(t, 5.02, 5.57))
      reach = smoothstep(t, 2.54, 3.61)*(1-smoothstep(t, 4.71, 5.47))
      nose = smoothstep(t, 3.39, 3.75)*(1-smoothstep(t, 4.59, 4.97))*high
      scrape = smoothstep(t, 3.77, 4.25)*high
      const beat = t < 2.7 ? t-1.65 : t-3.75
      flinch = smoothstep(beat, -.19, 0)*(1-smoothstep(beat, .035, .25))
        + .44*smoothstep(beat, .19, .29)*(1-smoothstep(beat, .29, .42))
    }
    bite = smoothstep(pose.attack, 0, .25)
    if (bite) {
      load = smoothstep(pose.attack, .19, .57)
      spring = smoothstep(pose.attack, .57, .86)
      snap = smoothstep(pose.attack, .84, 1)
    }
    const blend = Math.max(weight, action, scent, bite, hurt.weight)
    if (blend) {
      stand = action/blend
      pain = hurt.weight/blend
      scent /= blend
      bite /= blend
    }
    return blend
  }

  function spine(g, run, clock, pose) {
    // Load the leading shoulder, then drive the opposite hip through. The
    // withers roll under a gaze which does not follow the shoulder arc.
    const wave = Math.sin(g), twist = (.176 + .128*run)*Math.cos(g+.39)
    const coil = Math.sin(g+.72)*run
    const bound = run*Math.sin(g-.47)
    // The gaze leads a corner. Sink over the planted palm before the
    // trailing hip swings around; keep a gallop high over its forelegs.
    const loadHand = pivot*(1-run)*wave
    // The hips finish the old turn after the shoulders have entered the
    // new one. Arrest the chest over the palms on a sudden loss of speed.
    const drift = bank - follow
    hip.setFromEuler(angles.set(.09 + .251*coil - .125*brake, twist - (.55-.19*run)*bank + .19*drift,
      -.104*wave + .14*follow))
    shoulder.setFromEuler(angles.set(-.087 - .09*coil - .105*brake,
      -twist + (.31*run-.166)*bank + .117*drift, .171*wave + .305*bank))
    torso.set(-.39*twist - .12*bank - .078*loadHand - .067*drift,
      .844 - .029*run - .026*wave - .064*launch + .082*bound - .069*Math.abs(loadHand) - .112*brake,
      .151 + .085*coil - .08*launch - .113*brake)
    if (hurt.limp) {
      const load = hurt.load, side = pose.trapSide
      torso.x -= side*.099*load
      torso.y -= .087*load
      shoulder.multiply(proximal.setFromEuler(angles.set(-.069*load, .134*side*load, .212*side*load)))
    }
    const drive = punch + release
    const lean = .168*peek + .047*Math.sin(clock*1.17) - .12*bank
    if (stand) {
      const wind = lead*(.27*pull - .27*(punch-release))
      hip.slerp(proximal.setFromEuler(angles.set(.49-.34*fall, -.085-wind*.58-.41*bank, -.74*settleSide*roll)), stand)
      shoulder.slerp(proximal.setFromEuler(angles.set(.182 + .22*pull + .33*recoil - .35*drive - .27*fall,
        .109 + wind - .33*recoil, lerp(lean + .235*recoil, -1.17*settleSide, roll))), stand)
      torso.lerp(temp.set(lerp(lean*.54, .092*settleSide, fall),
        lerp(1.187 + .068*pull - .134*drive + .13*recoil, .355 - .069*sag, fall),
        lerp(.107 + .137*pull - .262*drive + .23*recoil, .17, fall)), stand)
    }
    if (pain) {
      hip.slerp(hurt.pelvis, pain)
      shoulder.slerp(hurt.ribs, pain)
      torso.lerp(hurt.body, pain)
    }
    if (scent) {
      const low = pose.low || 0
      const keel = .077*rear - .111*listen + .043*flinch - .074*liftOff
      hip.slerp(proximal.setFromEuler(angles.set(.09 + .68*rear + .19*reach + .276*dip, -.11*rear, -.68*keel)), scent)
      shoulder.slerp(proximal.setFromEuler(angles.set(-.04 + .412*rear + .048*flinch,
        -.11*rear + .165*listen, keel*1.72 - .084*reach)), scent)
      torso.lerp(temp.set(keel, .886 + .349*rear - .136*dip + .082*reach + .026*flinch,
        .159 + .135*dip + .114*rear - (.245-.14*low)*reach - .033*flinch), scent)
      // Keep the eye on the slit, not perpendicular to the rising rib cage.
      if (pose.target) prey.copy(pose.target).applyMatrix4(local)
      else prey.set(0, 1.22, -2.37)
      // The second catch of breath moves the ribs beneath a still skull.
      const draw = lerp(flinch, nose, listen*(1-low))
      snout.set(.157*rear - .186*listen + .044*draw,
        .991 + .699*rear - .11*dip + (.145-.115*low)*reach + .058*draw + .092*nose,
        -.805 + .101*dip + .226*rear - (.373-.19*low)*reach - .112*draw)
      // A headset may lean closer than the remembered scent. Preserve
      // room for both the protruding muzzle and the longer hooked digit.
      viewerZ = -Infinity
      if (pose.xr || pose.caught || pin) {
        temp.copy(pose.eye).applyMatrix4(local)
        if (temp.z < -.5 && Math.abs(temp.x*frame.scale.x) < 1.1) viewerZ = temp.z
        snout.z = Math.max(snout.z, viewerZ + 1.15)
      }
      const gap = Math.max(.27, snout.z - prey.z)
      const pitch = clamp(Math.atan2(prey.y - snout.y - named.Wurzel.position.y, gap), -.46, .26)
      cant.setFromEuler(angles.set(pitch*(1-low) + .09*draw + .184*nose + .065*rear,
        Math.atan2(snout.x - prey.x, gap) + .115*rear - .085*listen,
        -.28*rear + .346*listen - .092*draw))
      // Bring a single pupil, not the midpoint between the eyes, into the
      // line through the slit. The skull is rigid even in a narrow hall:
      // convert its offset back through the passage scale exactly once.
      const hatch = pose.refuge
      if (hatch?.slit && nose) {
        slit.copy(hatch.slit).applyMatrix4(local)
        const wind = smoothstep(pry, .048, .188)*(1-slam)*(1-smoothstep(pry, .28, .31))
        const yank = .132*wind - .034*slam + .109*tear + .431*split - .129*seize
        const z = Math.max(viewerZ + (pose.xr ? 1.15 : .953), slit.z + .559 + yank, -1.72)
        temp.copy(hatch.eye).applyMatrix4(local)
        const yaw = clamp(Math.atan2((slit.x-temp.x)*frame.scale.x, slit.z-temp.z), -.49, .49)
        sight.setFromEuler(angles.set(.036 + .04*wind - .095*slam + .053*tear, yaw,
          .299 - .143*pin + .106*wind - .26*tear - .17*seize))
        temp.copy(named['Blick.R'].position).multiplyScalar(mask.scale.x).applyQuaternion(sight)
        // Near an oblique opening, look down the player's sightline.
        const depth = z + temp.z - slit.z
        close.set(slit.x + (Math.tan(yaw)*depth - temp.x*(1-split))/frame.scale.x,
          slit.y - named.Wurzel.position.y - temp.y + .028*flinch + .104*split, z)
        close.x = clamp(close.x, -.49, .49)
        snout.lerp(close, nose)
        cant.slerp(sight, nose)
        torso.z += nose*(.56*(Math.min(z, slit.z+.603)+1.29) - .081*slam + .074*tear)
        torso.x += nose*.53*close.x
        torso.y += nose*(.062*pin - .071*slam + .085*tear)
        shoulder.multiply(proximal.setFromEuler(angles.set(.131*nose*(wind-slam),
          -.194*pin, nose*(.175*tear-.094*slam))))
      }
      close.copy(snout)
      sight.copy(cant)
    }
    if (bite) {
      // The hindquarters compress first. Throw the rib cage forward, then
      // uncoil the neck in the last fifth of a second. Register the open
      // mouth, not the eyes, to the actual viewer even when crouching.
      prey.copy(pose.eye).applyMatrix4(local)
      cant.setFromEuler(angles.set(.13 + .106*load - .236*spring - .06*snap,
        .12*(1-spring), -.25 + .55*load - .51*spring + .15*snap))
      snout.set(0, .17, (pose.xr ? 1.12 : .68) + .21*(1-snap)).applyQuaternion(cant)
        .add(prey)
      snout.y -= named.Wurzel.position.y
      snout.lerp(temp.set(.079-.21*load, 1.198-.237*load, -.752+.187*load), 1-spring)
      const push = spring*(1-.28*snap)
      hip.slerp(proximal.setFromEuler(angles.set(.36 - .26*load + .23*push, .19*load-.33*spring, .078*push)), bite)
      shoulder.slerp(proximal.setFromEuler(angles.set(.137 - .153*load + .189*push,
        -.217*load + .251*spring, .124 - .32*load + .328*spring)), bite)
      torso.lerp(temp.set(.031 - .123*load + .14*spring,
        lerp(1.051-.25*load, Math.max(.68, snout.y-.29+.103*push), spring),
        lerp(.167+.171*load, snout.z+.819, spring)), bite)
    }
    hips.position.copy(chest.position).applyQuaternion(hip).negate().add(torso)
    hips.quaternion.copy(hip)
    chest.quaternion.copy(hip).invert().multiply(shoulder)
    for (let i = 0; i < mane.length; i++) {
      const {bone, rest} = mane[i]
      bone.quaternion.copy(shoulder).slerp(hip, i/(mane.length-1))
      bone.position.copy(rest).applyQuaternion(bone.quaternion).add(torso)
    }
    inverse.copy(shoulder).invert()
    neck.position.copy(neckRest)
    mask.position.set(.043*wave - .174*bank - .062*drift, .888 + .041*run - .012*wave - .051*launch
      + .052*bound - .086*brake, -.837 - .126*run - .054*launch - .048*coil - .07*brake)
    mask.quaternion.setFromEuler(angles.set(.066, .155*bank, -.042 + (.052+.057*run)*wave + .14*bank))
    if (stand) {
      mask.position.lerp(temp.set(lerp(lean*1.31 - .17*recoil, .226*settleSide, fall),
        lerp(1.338 - .25*drive + .14*pull + .218*recoil, .241 - .123*sag, fall),
        lerp(-.728 - .183*drive + .128*pull + .225*recoil, -.826 + .071*sag, fall)), stand)
      mask.quaternion.slerp(proximal.setFromEuler(angles.set(-.057 + .46*recoil + .12*fall,
        -.46*recoil - .24*settleSide*roll, lerp(-lean*1.54 + .337*recoil, (-1.38-.11*sag)*settleSide, roll))), stand)
    }
    if (hurt.limp) mask.position.y -= .094*hurt.load
    if (pain) {
      mask.position.lerp(hurt.head, pain)
      mask.quaternion.slerp(hurt.skull, pain)
      mask.rotateX(.17*pain*recoil)
    }
    if (scent) {
      mask.position.lerp(close, scent)
      mask.quaternion.slerp(sight, scent)
    }
    if (bite) {
      mask.position.lerp(snout, bite)
      mask.quaternion.slerp(cant, bite)
    }
    mask.position.sub(torso).applyQuaternion(inverse).sub(neck.position)
    mask.quaternion.premultiply(inverse)
  }

  // A wrist can already be on a stair while the pelvis is still on the
  // landing. Only bridge to a reachable surface, never to another storey.
  function relief(space, p) {
    const delta = space.level(p.x, p.z, p.y + .71) - p.y
    return Math.abs(delta) < 1.09 ? delta : 0
  }

  function stride(leg, pose, run, advance, footfall) {
    const {hind, sign, foot, heel, upper, id} = leg
    // Morph the timing from a stalking walk to a rotary gallop without
    // overtaking a contact, even if the tracker accelerates in one tick.
    const start = leg.phase
    const change = clamp(lerp(leg.walkBeat, leg.runBeat, run) - leg.beat, -.34*advance, .34*advance)
    leg.beat += change
    const step = advance - change, phase = (start + step) % 1
    leg.phase = phase
    const stance = Math.min(.61, (.757 + (hind ? .374 : .324)*run) / length)*(1-.24*Math.abs(yawStride))
    const swing = smoothstep(phase, stance, 1)
    const arc = Math.sin(Math.PI*swing)
    const x = sign*(hind ? .562 - .091*run : .502 - .036*run)
    const z = (hind ? .246 - sign*.072 : -.878 - .092*run + sign*.052) + (length-travel)*stance*.5
    const yaw = root.rotation.y
    // A pivot has arc length even if the nav capsule didn't translate.
    // Aim the incoming pad half a stance into the bend, then keep the
    // entire palm in its world-space print until the elbow lifts.
    const toeIn = yawStride*stance*.5
    // Turning still needs purchase even while one arm is lifted to listen.
    const pivotFoot = pivot*(1-roll)*(hind || (sign !== peek && !pose.door?.brace) ? 1 : 0)
    const brace = stand*(1-pivotFoot)
    const inspect = scent ? scent*(1-pivot*(1-pin)*(hind ? 1 : 1-rear)) : 0
    const snared = !hind && sign === pose.trapSide ? hurt.limp : 0
    const straining = pain ? hurt.limb(leg) : null
    const grasp = !hind && inspect && pose.refuge?.grip ? contact : 0
    const claw = grasp && sign < 0 ? smoothstep(pry, .667, .818) : 0
    if (start + step >= 1) {
      const t = (1 - start) / step
      const heading = lastYaw + wrapped(yaw - lastYaw)*t
      leg.yaw = heading + toeIn
      leg.plant.set(x + leg.tip.x, 0, z + leg.tip.z).applyAxisAngle(up, toeIn).applyMatrix4(frame.matrix)
        .applyAxisAngle(up, heading).add(temp.lerpVectors(previous, root.position, t))
      if (pose.space) leg.plant.y += relief(pose.space, leg.plant)
      leg.lock = true
      if (footfall && pose.attack <= .12 && pose.stunned <= .3 && Math.max(brace,inspect,pain) < .5) {
        const hit = leg.plant.clone()
        fit.point(hit)
        footfall(hit, id, pose.speed)
      }
    }
    // Ground velocity is zero both at takeoff and touchdown. In a turn
    // retain the world-space print until release, then fold the inside arm.
    const drift = phase-swing
    let turn = toeIn - yawStride*drift
    end.set(x, 0, z + travel*drift).applyAxisAngle(up, turn)
    const hold = leg.lock ? 1 - smoothstep(swing, 0, .28) : 0
    if (hold) {
      turn = lerp(turn, clamp(wrapped(leg.yaw - yaw), -.71, .71), hold)
      tip.copy(leg.tip).applyAxisAngle(up, turn)
      temp.copy(leg.plant).applyMatrix4(local).sub(tip)
      end.x += clamp(temp.x - end.x, -.49, .49)*hold
      end.y = clamp(temp.y + leg.tip.y, -.4, .57)*hold
      end.z += clamp(temp.z - end.z, -.54, .54)*hold
    } else leg.lock = false
    end.x += sign*arc*(.072 + (hind ? .084 : .164)*run)
    if (pose.space && hold < 1) {
      temp.set(end.x + leg.tip.x, 0, end.z + leg.tip.z).applyMatrix4(frame.matrixWorld)
      end.y += (1-hold)*clamp(relief(pose.space, temp), -.4, .57)
    }
    const floor = end.y - named.Wurzel.position.y
    end.y = floor - leg.tip.y + arc*(hind ? .128 + .152*run : .144 + (.227 - .064*sign)*run)
    if (snared) {
      end.z += (.143 + .093*arc)*snared
      end.y += (.045 + .123*arc)*snared
    }
    const force = sign === lead ? punch : release
    const draw = sign === lead ? pull : 0
    const off = sign === peek ? 1 : 0
    if (brace) {
      // One palm still bears weight in the half-rise. The other curls by
      // the chin. Strike a point on the real leaf, not a fixed radius.
      if (hind) {
        temp.set(sign*.445, .075, .699 - sign*.194)
      } else {
        temp.set(sign*(.43 + .19*draw), .482 + .451*off + .694*draw + .357*recoil,
          -.63 + .316*draw + .38*recoil)
        if (force) temp.lerp(tip.set(clamp((door.x + .185*sign)/frame.scale.x, -.47, .47),
          strikeY + .098*sign, Math.min(-.34, door.z + .524)), force)
        temp.lerp(tip.set(sign*.567 + .224*settleSide, .4 - .0165*sign*settleSide - .048*sag,
          -.93 - .316*sign*settleSide + .165*sag), fall)
      }
      temp.y -= named.Wurzel.position.y
      end.lerp(temp, brace)
    }
    if (pain) {
      temp.copy(straining.position)
      temp.y += floor
      end.lerp(temp, pain)
    }
    if (inspect) {
      if (hind) temp.set(sign*.57, .075, .645 - sign*.073)
      else if (sign > 0) {
        temp.set(.513 + .122*rear, .482 + .751*rear + .072*flinch + .219*liftOff,
          -.51 + .084*rear + .219*liftOff)
        // Register the hook just under the sight line, not across the eyes.
        if (probe) temp.lerp(tip.set(.322 + clamp(prey.x,-.16,.16) + .132*scrape,
          clamp(prey.y-.164-.238*scrape,.605,1.24),
          Math.max(pose.xr ? viewerZ+1.28 : -Infinity, clamp(prey.z+.836,-1.555,-.75))), probe)
      } else {
        const releasePalm = rear*rear
        temp.set(-.513 - .122*releasePalm, .482 + .31*releasePalm + .364*listen*(1-listen),
          -.51 + .324*releasePalm - .24*listen)
      }
      if (!hind && pin) {
        // Catch each moving ring with digit 03. The animal is facing the
        // player, so its right hand goes to the player's screen left.
        if (grasp) {
          pose.refuge.grip(-sign, hook)
          hook.applyMatrix4(local)
          palm.setFromEuler(angles.set(1.12 + .254*clasp, sign*(.389-.346*split), -.103*sign))
          // Middle finger after the second and distal knuckles have curled.
          tip.set(-.012*sign, -.17, -.054).applyAxisAngle(axisX, -.63*clasp)
            .add(leg.digits[8].position).applyAxisAngle(axisX, -clasp)
            .add(leg.digits[7].position).add(leg.digits[6].position).applyQuaternion(palm)
          // A measured fingertip can come much closer than a loose paw.
          hook.z = Math.max(hook.z, viewerZ + .207)
          hook.sub(tip)
          temp.lerp(hook, grasp)
        }
        // Once the catch tears free, the right hand finishes the pull.
        // Lift the opposite elbow. Turn that palm over and reach down
        // through the opening. Its wrist follows the leaf, not body yaw.
        if (claw) {
          const axis = pose.refuge.yaw - Math.PI
          tip.set(-.465+.092*seize, .354-.183*seize, .869-.083*seize)
            .applyAxisAngle(up,axis).add(pose.refuge.slit).applyMatrix4(local)
          tip.z = Math.max(tip.z, viewerZ+.712)
          temp.lerp(tip,claw)
          palm.slerp(proximal.setFromEuler(angles.set(.125+.365*seize,
            wrapped(axis-yaw)-.234-.131*seize,.103+.167*seize)),claw)
        } else if (seize) {
          temp.lerp(tip.set(sign*(.629-.114*seize)/Math.sqrt(frame.scale.x), 1.128+.057*sign,
            Math.max(viewerZ+1.224, slit.z+.924-.143*seize)), seize)
        }
      }
      temp.y -= named.Wurzel.position.y
      end.lerp(temp, inspect)
    }
    if (bite) {
      if (hind) temp.set(sign*.532, .075, .74-sign*.203)
      else {
        const rake = sign < 0 ? spring : smoothstep(pose.attack, .65, .94)
        temp.set(sign*(.59+.17*load-.328*rake),
          lerp(.482+.29*(1-load), Math.max(.575, prey.y-.097*sign), rake),
          lerp(-.623+.209*load, prey.z+(pose.xr ? 1.29 : .764)+.092*sign, rake))
      }
      temp.y -= named.Wurzel.position.y
      end.lerp(temp, bite)
    }
    // Let the scapula slide over the ribs before the paw clears the floor.
    if (!hind) {
      const lift = arc*(1-brace)*(1-inspect)*(1-bite)*(1-pain)
      upper.position.copy(leg.socket)
      upper.position.y += (.056+.046*run)*lift + (inspect ? .083*sign*listen*inspect : 0)
      upper.position.z += (.052+.088*run)*lift*(1-2*swing) - (bite ? .076*spring*bite : 0)
      upper.position.z -= .136*grasp*(1-bite)
    }
    const parent = hind ? hip : shoulder
    anchor.copy(upper.position).applyQuaternion(parent).add(hind ? hips.position : torso)
    if (grasp && seize < 1) {
      // On the outside of an oblique split let the shoulder blade slide
      // a little farther over the ribs before the fingers lose purchase.
      temp.subVectors(end, anchor)
      const excess = temp.length() - (leg.aLen+leg.bLen-.012)
      if (excess > 0) {
        temp.setLength(Math.min(.165, excess)*grasp*(1-seize))
        anchor.add(temp)
        upper.position.add(temp.applyQuaternion(inverse.copy(parent).invert()))
      }
    }
    if (hind) {
      // The frog-like hind leg has an extra long folding metatarsal.
      const stretch = smoothstep(end.z - anchor.z, -.042, .711)
      temp.set(-sign*.236, .55 + .69*stretch, .68 - .91*stretch + .38*arc*(1-stand)*(1-pain)).normalize()
      end.addScaledVector(temp, leg.heelLen)
      pole.set(sign, .49 - .66*roll, -.39 - .115*stretch)
      ankle.setFromUnitVectors(leg.ankle, temp.negate())
      bend(leg, parent)
      heel.quaternion.copy(inverse).multiply(ankle)
      inverse.copy(ankle).invert()
    } else {
      pole.set(sign*(.62+.24*arc*(1-stand)*(1-pain) + .35*stand + .23*grasp),
        -.14 - .31*roll + .45*hurt.down - .47*grasp, .96)
      bend(leg, parent)
    }
    const rake = !hind && run ? run*smoothstep(swing, .37, .76)*(1-smoothstep(swing, .76, 1)) : 0
    const pitch = hind ? -(.19+.27*run)*(1-swing) : (.28+.57*run)*(swing-.23)
    foot.quaternion.setFromEuler(angles.set(arc*pitch + (.48-.08*sign)*rake,
      turn - sign*((hind ? .14 : .037) + .13*arc), -sign*arc*(hind ? .06 : .21)))
    if (snared) foot.rotateX(.17*snared)
    if (brace) {
      const angle = lerp(-.281*off + .23*draw + .317*recoil, .807, force)
      foot.quaternion.slerp(proximal.setFromEuler(angles.set(hind ? 0 : lerp(angle, .43, fall),
        -sign*(hind ? .14 : .087), hind ? 0 : lerp(-.315*sign*off, -.72*settleSide, roll))), brace)
    }
    if (pain) foot.quaternion.slerp(straining.rotation, pain)
    if (inspect) {
      const curl = sign > 0 ? 1 : 0
      foot.quaternion.slerp(proximal.setFromEuler(angles.set(
        hind ? 0 : (.097-.553*curl)*rear + curl*(.864*probe-.48*liftOff),
        -sign*(hind ? .14 : .037+.114*rear), hind ? 0 : -.41*curl*(rear + probe))), inspect)
      if (grasp) foot.quaternion.slerp(palm, grasp)
      if (seize && !hind && !claw) foot.quaternion.slerp(proximal.setFromEuler(
        angles.set(.846, sign*.046, -.156*sign)), seize)
    }
    if (bite) foot.quaternion.slerp(proximal.setFromEuler(angles.set(hind ? 0 : .27*(1-load)+.934*spring,
      -sign*(hind ? .14 : .04+.168*spring), hind ? 0 : -sign*.436*spring)), bite)
    foot.quaternion.premultiply(inverse)
    // Retain the sculpted finger curl and toe spread from the rig Action.
    // Its swing begins at liftoff, not at the new cycle's phase zero.
    const oldSupport = (hind ? 5 : 4)/14
    const time = oldSupport + (1-oldSupport)*Math.max(0, (phase-stance)/(1-stance))
    const gesture = Math.max(brace, inspect, bite, pain)
    play(clips.run, (clips.run.contacts[id][0] + time*(1-gesture)) % 1, 1, leg.digits)
    if (!hind && gesture) {
      const search = inspect && sign > 0 ? .519*rear + .436*liftOff + .192*flinch + .117*listen : 0
      const flex = (1-pain)*brace*(.346*off*(1-force)*(1-fall) + .19*draw + .63*sag)
        + (pain ? pain*straining.curl : 0)
        + inspect*(1-bite)*lerp(lerp(search, clasp, grasp), .346, seize)
        + (bite ? bite*(.38*(1-spring) + .68*snap) : 0)
      for (let i = 1; i < leg.digits.length; i += 3) {
        const curl = lerp(flex,.168+.009*i+.29*seize,claw*(1-bite))
        leg.digits[i].rotateX(-curl)
        leg.digits[i+1].rotateX(-.63*curl)
      }
    }
  }

  function update(dt, pose, run, weight, clock, footfall) {
    const yaw = root.rotation.y, pos = root.position
    const turn = dt ? wrapped(yaw - lastYaw) : 0
    const rate = dt ? turn/dt : 0
    bank = damp(bank, clamp(rate*.145, -1, 1), 18, dt)
    follow = damp(follow, bank, 7.8, dt)
    pivot = damp(pivot, smoothstep(Math.abs(rate), .08, .75), 21, dt)
    if (pivot < .001) pivot = 0
    launch = damp(launch, clamp((pose.speed - speed)*.42, 0, 1), 22, dt)
    brake = damp(brake, clamp((speed - pose.speed)*.34, 0, 1), 19, dt)
    speed = damp(speed, pose.speed, 10, dt)
    const blend = intent(dt, pose, Math.max(weight, pivot*(1-pose.stunned)))
    // Sample both sides of the centre on the same nav surface, never the
    // floor below a landing. The frame follows the incline, not each tread.
    let incline = 0
    if (pose.space) {
      const dx = Math.sin(yaw), dz = Math.cos(yaw)
      const front = relief(pose.space, temp.set(pos.x-dx, pos.y, pos.z-dz))
      const back = relief(pose.space, temp.set(pos.x+dx*.68, pos.y, pos.z+dz*.68))
      incline = Math.atan2(front-back, 1.68)
    }
    frame.rotation.x = damp(frame.rotation.x, incline, 30, dt)
    if (blend > 0) {
      frame.updateWorldMatrix(false, false)
      local.copy(frame.matrixWorld).invert()
      // Freeze the current extension when blocked. Rescaling the stride to
      // walking length on the stop frame would snap both wrists backwards.
      if (pose.distance > 0) {
        const wanted = (1.03 + .343*pose.speed)*(1 - .117*Math.abs(bank))
        length = damp(length, wanted, 15, dt)
      }
      const advance = Math.hypot(pose.distance / length, turn / 1.28)
      if (advance) {
        // A nav corner can change curvature in one tick. Redirect the
        // airborne claws over a few frames without moving planted ones.
        yawStride = damp(yawStride, turn / advance, 21, dt)
        travel = damp(travel, pose.distance / advance, 21, dt)
      }
      cycle = (cycle + advance) % 1
      spine(cycle*tau, run, clock, pose)
      if (run < 1) play(clips.walk, cycle, 1, face)
      play(clips.run, cycle, run, face)
      for (const leg of legs) stride(leg, pose, run, advance, footfall)
    } else {
      for (const leg of legs) leg.lock = false
    }
    previous.copy(pos)
    lastYaw = yaw
    return blend
  }
  return {reset, update, hurt, get pin() { return pin }, get cycle() { return cycle }}
}
