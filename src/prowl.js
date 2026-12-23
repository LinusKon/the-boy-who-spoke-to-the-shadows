import {Euler, Matrix4, Quaternion, Vector3, MathUtils} from 'three'
import {joints, limb, nail} from './limbs.js'
import {lurk} from './lurk.js'
import {stature as rising} from './stature.js'
import {struggle} from './struggle.js'
import {grasp} from './grip.js'

const {clamp, damp, lerp, smoothstep} = MathUtils
const tau = 2 * Math.PI
const wrapped = a => Math.atan2(Math.sin(a), Math.cos(a))
const up = new Vector3(0, 1, 0)
const axisX = new Vector3(1, 0, 0)

// Distance per stride, not a timer. A full bound at 8 m/s takes about
// half a second, with room for a gathered and an extended suspension.
const cadence = (speed, run) => lerp(1.09 + .072*speed, Math.min(4.62, 1.36 + .381*speed), run)

export function prowl(root, frame, named, clips, play, fit, claws) {
  // Diagonal crawl to a rotary gallop: the two palms catch the fall,
  // then the hind pair launches him. Deliberately never mirror a stride.
  const legs = [limb(named, 'VL', 0, 0, claws), limb(named, 'VR', .48, .126, claws),
    limb(named, 'HL', .71, .569, claws), limb(named, 'HR', .21, .436, claws)]
  const {Becken: hips, Brust: chest, Nacken: neck, Maske: mask} = named
  const neckRest = neck.position.clone()
  const face = [named.Kiefer, named['Blick.L'], named['Blick.R']]
  const mane = Object.values(named).filter(b => b.name.startsWith('Fellrücken.')).map(bone => ({
    bone, rest: bone.position.clone().sub(hips.position).sub(chest.position)
  }))
  const previous = new Vector3(), local = new Matrix4(), angles = new Euler(0, 0, 0, 'YXZ')
  const hip = new Quaternion(), shoulder = new Quaternion(), inverse = new Quaternion()
  const torso = new Vector3(), anchor = new Vector3(), end = new Vector3(), tip = new Vector3()
  const pole = new Vector3(), temp = new Vector3(), print = new Vector3()
  const proximal = new Quaternion(), ankle = new Quaternion(), hold = new Quaternion()
  const door = new Vector3(), prey = new Vector3(), snout = new Vector3()
  const cant = new Quaternion(), sight = new Quaternion(), palm = new Quaternion()
  const close = new Vector3(), slit = new Vector3(), hook = new Vector3()
  const gaunt = new Vector3(), waist = new Vector3(), famine = new Vector3(.84, .84, 1)
  const hurt = struggle(root), stature = rising(), bend = joints()
  const grip = grasp(), contactPoint = new Vector3()
  const peer = lurk(root, chest.position.clone().add(neck.position).normalize(), neckRest)
  let lastYaw, speed, bank, follow, launch, brake, cycle, length, pivot, yawStride, travel, calm
  // Root-space momentum that the unpinned ends of the coat inherit.
  const driftCoat = new Vector3()
  let check, springBack, slip
  let rise, stand, peek, lead, pull, punch, release, strikeY, recoil, fall, roll, sag
  let scent, rear, dip, reach, flinch, listen, liftOff, probe, nose, scrape, viewerZ
  let bite, load, push, spring, snap
  let pry, pin, slam, tear, split, seize, contact, clasp, sniffed, pain, settleSide
  let breath, throat, drag, balance, sway, loose, clench, ripple, crane, thread

  for (const leg of legs) {
    play(clips.run, clips.run.contacts[leg.id][0], 1, leg.digits)
    nail(leg, 2, leg.tip)
  }

  function reset() {
    previous.copy(root.position)
    lastYaw = root.rotation.y
    speed = bank = follow = launch = brake = cycle = frame.rotation.x = pivot = yawStride = 0
    length = travel = 1.34
    rise = 0
    throat = drag = sway = thread = 0
    check = springBack = slip = 0
    driftCoat.setScalar(0)
    sniffed = false
    peek = -1
    stature.reset()
    peer.reset()
    for (const leg of legs) {
      leg.beat = leg.walkBeat
      leg.phase = (1-leg.beat) % 1
      leg.lock = leg.held = leg.aloft = false
      leg.slack.setScalar(0)
      leg.twist = 0
      leg.ease = 1
    }
  }

  // A stare, a blow and a collapse all start from the pose the player
  // actually saw. Keep solving the joints through the change of supports.
  function intent(dt, pose) {
    const age = pose.death ?? -1, hit = pose.hit ?? Infinity
    const brace = pose.door?.brace
    const watching = pose.watch && !pose.upright && !stature.tall || brace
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
    const action = Math.max(rise, recoil*(1-stature.tall), smoothstep(age, 0, .074))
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
      push = smoothstep(pose.attack, .5, .8)
      spring = smoothstep(pose.attack, .57, .86)
      snap = smoothstep(pose.attack, .84, 1)
    }
    stand = action
    pain = hurt.weight
    return Math.max(action, scent, bite, pain, peer.weight)
  }

  // Short intake, a catch, then a long leak. The scapulae ride up over
  // the ribs before the throat follows. Neither side is the metronome
  // for the gait, or for the slow transfer from hock to hock.
  function breathe(dt, clock, run, pose) {
    const phase = (clock*.37 + .066*Math.sin(clock*.83) + .028*Math.sin(clock*1.76)) % 1
    const fill = smoothstep(phase, .02, .345) - smoothstep(phase, .393, .939)
    breath = (fill-.42)*(.86 + .14*Math.sin(clock*.73))
    throat = damp(throat, breath, 7, dt)
    drag = damp(drag, throat, 5, dt)
    balance = Math.tanh(1.6*Math.sin(clock*.91 + .52*Math.sin(clock*.54)))
    sway = damp(sway, balance, 3.7, dt)
    clench = clock*2.24 + .89*Math.sin(clock*1.39)
    // A held listen, a much shorter recoil, then weight on the other side.
    // The head leads; the ribs see its filtered motion. Not every listen
    // ends in a snap. Keep this independent of foot placements and AI time.
    const span = clock + .51*Math.sin(.71*clock) + .29*Math.sin(1.32*clock)
    const t = span % 6.22, round = Math.floor(span/6.22)
    const side = round%2 ? -1 : 1, sharp = .5+.5*Math.cos(2.3*round)
    crane = side*((.54+.46*sharp)*(smoothstep(t,.12,1.46)-smoothstep(t,1.84,2.09))
      - (.95-.25*sharp)*(smoothstep(t,1.85,2.39-.38*sharp)-smoothstep(t,3.96,5.27))
      + .28*sharp*(smoothstep(t,2.44,2.56)-smoothstep(t,2.65,2.91)))
    thread = damp(thread,crane,3.43,dt)
    loose = (1-Math.max(scent, bite, pain, peer.weight, recoil, fall, pose.stunned, pose.low || 0))
      * (pose.door?.brace ? 0 : 1) * (1-.58*run)
    ripple = clock && loose ? 1-Math.exp(-19*dt) : 1
  }

  function spine(g, run, motion, pose, clock) {
    const {tall, jolt} = stature
    const wave = Math.sin(g), snake = motion, drift = bank - follow
    // The gaze leads a corner. Sink over the planted palm before the
    // trailing hip swings around.
    const loadHand = pivot*(1-run)*wave
    // The chest folds between the hands on impact. As the hips drive
    // it back up, the skull hangs low for another fraction of a stride.
    const catchHand = (1-run)*motion*Math.cos(2*g-.6)
    const bound = run*motion*(1 - .75*slip)
    const gather = bound*Math.cos(g-1.54), thrust = bound*Math.sin(g-1.54)
    // A bad shoulder buckles under the second catch. Vary its give,
    // never the phase or the planted prints, from one landing to the next.
    const buckle = gather>0 ? gather*gather*(.52+.48*Math.sin(clock*3.72)) : 0
    // A stopped palm stops before the mass above it. The nose dives,
    // then comes back past level once. Conversely the fall into a sprint
    // starts on one shoulder; a curving sprint loads its inside hand.
    const tuck = check - .52*springBack, bendIn = bank*bound
    const leadIn = launch*(.48+.52*Math.cos(g))
    hip.setFromEuler(angles.set(lerp(.1, -.411, run) - .413*gather + .1*tuck,
      snake*lerp(.17, .109, run)*Math.cos(g-.75) - (.55-.19*run)*bank + .19*drift - .37*bendIn,
      -snake*.1*Math.sin(g-.4) + .14*follow))
    shoulder.setFromEuler(angles.set(lerp(.016-.08*motion, -.012, run) - .194*gather - .24*tuck - .12*launch,
      -snake*.16*Math.cos(g-.1) + (.31*run-.166)*bank + .117*drift,
      snake*.16*Math.sin(g+.1) + .305*bank + .137*buckle - .082*thrust + .21*bendIn + .235*leadIn))
    torso.set(-snake*.06*Math.cos(g-.9) - .12*bank - .078*loadHand - .067*drift - .07*bendIn - .061*leadIn,
      lerp(.87-.07*motion, .823, run) - .021*catchHand - .213*gather - .073*launch
        - .069*Math.abs(loadHand) - .104*tuck - .082*Math.abs(bendIn) - .4*jolt*(1-jolt),
      .16 + .104*thrust - .08*launch - .114*tuck)
    gaunt.set(.88, lerp(.83, .806, run), 1)
    mask.position.set(-.1*bank - .14*drift - .14*bendIn - .057*buckle - (.029+.065*run)*motion*Math.cos(g-1.25),
      lerp(1-.1*motion, 1.034, run) - .302*gather - .101*thrust - .054*buckle
        - .159*tuck - .074*launch - .28*jolt*(1-jolt) - .017*motion*Math.cos(2*g-1.18),
      lerp(-.775-.065*motion, -.921, run) + .196*thrust + .067*gather - .158*buckle - .186*tuck - .093*launch + .024*catchHand)
    mask.quaternion.setFromEuler(angles.set(.066*(1-run) - .027*catchHand - .09*tuck, .155*bank + .41*bendIn,
      .04*snake*wave + .13*gather + .212*buckle - .049*thrust + .1*bank + .175*leadIn))
    if (slip) {
      // Cross the strip of light with the ribs almost level. The skull
      // leads low, while the shoulders stay over the prints.
      torso.y -= .183*slip
      mask.position.y -= .29*slip
      mask.position.z -= .067*slip
    }
    if (tall) upright(g, tall, motion)
    if (hurt.limp) {
      const load = hurt.load, side = pose.trapSide
      torso.x -= side*.099*load
      torso.y -= .087*load
      shoulder.multiply(proximal.setFromEuler(angles.set(-.069*load, .134*side*load, .212*side*load)))
    }
    const drive = punch + release
    const lean = (pose.door?.brace ? .168*peek : 0) - .12*bank
    if (stand) {
      const wind = lead*(.27*pull - .27*(punch-release))
      hip.slerp(proximal.setFromEuler(angles.set(.49-.34*fall, -.085-wind*.58-.41*bank, -.74*settleSide*roll)), stand)
      shoulder.slerp(proximal.setFromEuler(angles.set(.182 + .22*pull + .33*recoil - .35*drive - .27*fall,
        .109 + wind - .33*recoil, lerp(lean + .235*recoil, -1.17*settleSide, roll))), stand)
      torso.lerp(temp.set(lerp(lean*.54, .092*settleSide, fall),
        lerp(1.187 + .068*pull - .134*drive + .13*recoil, .355 - .069*sag, fall),
        lerp(.107 + .137*pull - .262*drive + .23*recoil, .17, fall)), stand)
    }
    // The first close wound on Hard throws it onto one shoulder. Hold a
    // readable pose through the reload window. The skull still goes through
    // the usual clearance fit before its eyes become the gun's target.
    const dodge = pose.dodge && pose.hit < 2.1
      ? pose.dodge*smoothstep(pose.hit, .08, .47)*(1-smoothstep(pose.hit, 1.86, 2.1)) : 0
    if (dodge) {
      torso.x += .094*dodge
      torso.y += .084*Math.abs(dodge)
      shoulder.multiply(proximal.setFromEuler(angles.set(0, -.12*dodge, -.19*dodge)))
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
    if (pose.caughtIn) {
      grip.body(pose, local, named.Wurzel.position.y, torso, hip, shoulder, snout, cant)
    } else if (bite) {
      // The hindquarters compress first. Throw the rib cage forward, then
      // uncoil the neck in the last fifth of a second. Register the open
      // mouth, not the eyes, to the actual viewer even when crouching.
      prey.copy(pose.eye).applyMatrix4(local)
      const whip = smoothstep(pose.transition || 0,.2,.396)
      cant.setFromEuler(angles.set(.13 + .106*load - .236*spring - .06*snap,
        .12*(1-spring), -.292+.554*whip-.139*snap))
      snout.set(0, .17, (pose.xr ? 1.12 : .68) + .21*(1-snap)).applyQuaternion(cant)
        .add(prey)
      snout.y -= named.Wurzel.position.y
      snout.lerp(temp.set(.046-.099*load, 1.198-.237*load, -.752+.187*load), 1-spring)
      const thrust = push*(1-.28*snap)
      hip.slerp(proximal.setFromEuler(angles.set(.36 - .26*load + .23*thrust, .19*load-.33*push, .078*thrust)), bite)
      shoulder.slerp(proximal.setFromEuler(angles.set(.137 - .153*load + .189*thrust,
        -.217*load + .251*spring, .124 - .32*load + .328*spring)), bite)
      // Hind legs drive up first. The ribs pass between the spread
      // hands, then the head catches up as the fingers close.
      torso.lerp(temp.set(.031 - .123*load + .14*spring,
        lerp(1.051-.25*load, Math.max(.68, snout.y-.29+.103*thrust), spring) + .45*(push-spring),
        lerp(.167+.171*load, snout.z+.819, spring) - .36*(push-spring)), bite)
    }
    const rough = 1 - Math.max(stand, scent, bite, pain)
    gaunt.lerp(temp.set(.9, .88, 1), 1-rough)
    if (peer.weight) {
      const w = smoothstep(peer.weight, 0, 1)
      hip.slerp(peer.ribs, w)
      shoulder.slerp(peer.ribs, w)
      torso.lerp(peer.torso, w)
      gaunt.lerp(temp.set(.44, .68, 1), w)
    }
    const rest = loose*(1-motion)
    const draw = loose*breath
    torso.x += rest*(.059*balance - .086*thread)
    torso.y += .074*draw - rest*(.022*balance*balance+.102*crane*crane)
    torso.z -= .042*draw + .125*rest*thread*thread
    hip.multiply(proximal.setFromEuler(angles.set(.028*draw, rest*(.044*balance+.096*thread), -.033*rest*balance)))
    shoulder.multiply(proximal.setFromEuler(angles.set(.08*draw - .085*rest*thread*thread,
      -rest*(.072*sway+.188*thread), rest*(.034*sway-.112*thread))))
    gaunt.x += .069*draw
    gaunt.y += .044*draw
    hips.position.copy(chest.position).applyQuaternion(hip).negate().add(torso)
    hips.quaternion.copy(hip)
    chest.quaternion.copy(hip).invert().multiply(shoulder)
    // Starved: draw the flanks and the belly in without shrinking what
    // hangs from them, and the waist more than the ribs.
    waist.copy(gaunt).multiply(famine)
    waist.x -= .043*draw
    waist.y -= .037*draw
    starve(chest, gaunt)
    starve(hips, waist)
    for (let i = 0; i < mane.length; i++) {
      const {bone, rest} = mane[i]
      const along = i/(mane.length-1)
      proximal.slerpQuaternions(shoulder, hip, along)
      bone.quaternion.slerp(proximal, ripple)
      bone.scale.lerpVectors(gaunt, waist, along)
      bone.position.copy(rest).multiply(bone.scale).applyQuaternion(bone.quaternion).add(torso)
    }
    inverse.copy(shoulder).invert()
    neck.position.copy(neckRest).add(temp.set(.009*rest*sway, .022*loose*throat, -.031*loose*throat).applyQuaternion(inverse))
    if (stand) {
      mask.position.lerp(temp.set(lerp(lean*1.31 - .17*recoil, .226*settleSide, fall),
        lerp(1.338 - .25*drive + .14*pull + .218*recoil, .241 - .123*sag, fall),
        lerp(-.728 - .183*drive + .128*pull + .225*recoil, -.826 + .071*sag, fall)), stand)
      mask.quaternion.slerp(proximal.setFromEuler(angles.set(-.057 + .46*recoil + .12*fall,
        -.46*recoil - .24*settleSide*roll, lerp(-lean*1.54 + .337*recoil, (-1.38-.11*sag)*settleSide, roll))), stand)
    }
    if (dodge) {
      mask.position.x += .38*dodge
      mask.position.y += .21*Math.abs(dodge) + .12*dodge
      mask.position.z += .079*Math.abs(dodge)
      mask.rotateZ(-.26*dodge)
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
    if (peer.weight) {
      const w = smoothstep(peer.weight, 0, 1)
      mask.position.lerp(peer.head, w)
      mask.quaternion.slerp(peer.skull, w)
    }
    // Head goes first. It returns to level between the two listens.
    mask.position.x += rest*(.031*sway + .143*crane-.062*thread)
    mask.position.y += loose*(.047*throat - .013*drag)-.141*rest*crane*crane
    mask.position.z -= .067*loose*drag + rest*(.129+.137*tall)*Math.abs(crane)
    mask.rotateZ(rest*(.227*crane - .139*thread + .036*sway))
    mask.rotateX(.043*loose*throat)
    mask.position.sub(torso).applyQuaternion(inverse).sub(neck.position)
    mask.quaternion.premultiply(inverse)
  }

  function starve(bone, by) {
    bone.scale.copy(by)
    bone.girdle.scale.set(1/by.x, 1/by.y, 1)
  }

  // The rib cage stacks over the pelvis at rest. Pitch forward from the
  // hips to run; the arms arrive half a step late.
  function upright(g, tall, motion) {
    const pace = smoothstep(speed, .2, 3.4), step = g - 2.1, jerk = .3*recoil
    hip.slerp(proximal.setFromEuler(angles.set(lerp(1.1, .66, pace), .24*motion*Math.cos(g-.9) - .3*bank,
      -.07*motion*Math.cos(step) + .1*follow)), tall)
    shoulder.slerp(proximal.setFromEuler(angles.set(lerp(1.1, .5, pace) + jerk, -.2*motion*Math.cos(g-1.25) + .1*bank,
      .06*motion*Math.cos(step) + .2*bank)), tall)
    torso.lerp(temp.set(.05*motion*Math.cos(step) - .1*bank,
      lerp(1.68, 1.35, pace) + .047*motion*Math.cos(2*step) - .2*jerk, lerp(-.02, -.12, pace) + .5*jerk), tall)
    gaunt.lerp(temp.set(.66, .62, 1), tall)
    mask.position.lerp(temp.set(.024*motion*Math.cos(step-.5) - .1*bank,
      lerp(2.25, 1.85, pace) - .3*jerk + .026*motion*Math.cos(2*step-.6), lerp(-.31, -1.02, pace) + jerk), tall)
    mask.quaternion.slerp(proximal.setFromEuler(angles.set(jerk, .1*bank, .1*bank - .027*motion*Math.cos(step))), tall)
  }

  // A wrist can already be on a stair while the pelvis is still on the
  // landing. Only bridge to a reachable surface, never to another storey.
  function relief(space, p) {
    const delta = space.level(p.x, p.z, p.y + .71) - p.y
    return Math.abs(delta) < 1.09 ? delta : 0
  }

  function stride(leg, pose, run, motion, advance, dt, footfall) {
    const {hind, sign, foot, heel, upper, id, digits} = leg
    const {tall} = stature, aloft = hind ? 0 : smoothstep(tall, .13, .6)
    // Timing and spacing change with speed without overtaking a contact,
    // even if the tracker accelerates in one tick.
    const span = lerp(.757, hind ? 1.031 : 1.16, run)
    const share = Math.min(.62, span/length)*(1-.24*Math.abs(yawStride))
    const start = leg.phase, offbeat = lerp(leg.walkBeat, leg.runBeat, run) - leg.beat
    const change = clamp(offbeat - Math.round(offbeat), -.34*advance, .34*advance)
    let step = advance - change
    // Out of breath or out of sight, no paw stays in the air: put it down
    // where it hangs, and shuffle one that is badly placed for standing.
    if (!advance) step = start > share ? Math.min(1-start, 1.9*dt) : 0
    leg.beat += advance - step
    const phase = leg.phase = (start + step) % 1
    const q = Math.max(0, (phase-share)/(1-share)), swing = smoothstep(q, 0, 1)
    const p = Math.min(1, phase/share), arc = Math.sin(Math.PI*swing)
    let x = sign*(hind ? lerp(.55, .409, run) : lerp(.5, .531, run))
    let z = hind ? lerp(.246-.072*sign, .367+.038*sign, run) : lerp(-.878+.052*sign, -1.061-.026*sign, run)
    let rest = hind ? .73-.08*sign : -.6+.06*sign
    if (hind && tall) {
      x = lerp(x, sign*.17, tall)
      z = lerp(z, .33-.5*span, tall)
      rest = lerp(rest, .2-.07*sign, tall)
    }
    z = lerp(z + (length-travel)*share*.5, rest, calm)
    const yaw = root.rotation.y, splay = -sign*(hind ? .14 : .037)
    // A pivot has arc length even if the nav capsule didn't translate.
    // Aim the incoming pad half a stance into the bend, then keep the
    // entire palm in its world-space print until the elbow lifts.
    const toeIn = yawStride*share*.5
    // Turning still needs purchase even while one arm is lifted to listen.
    const pivotFoot = pivot*(1-roll)*(hind || (sign !== peek && !pose.door?.brace) ? 1 : 0)
    const brace = stand*(1-pivotFoot)
    const inspect = scent ? scent*(1-pivot*(1-pin)*(hind ? 1 : 1-rear)) : 0
    const snared = !hind && sign === pose.trapSide ? hurt.limp : 0
    const straining = pain ? hurt.limb(leg) : null
    const grasp = !hind && inspect && pose.refuge?.grip ? contact : 0
    const claw = grasp && sign < 0 ? smoothstep(pry, .667, .818) : 0
    const lean = smoothstep(peer.weight, 0, 1)
    const gesture = Math.max(brace, inspect, bite, pain, lean)

    // Pose the hand before its wrist: the print holds the claws, and the
    // wrist rolls up and over them until they let go.
    const oldSupport = (hind ? 5 : 4)/14
    const time = oldSupport + (1-oldSupport)*q
    play(clips.run, (clips.run.contacts[id][0] + time*(1-gesture)) % 1, 1, digits)
    tip.copy(leg.tip).applyAxisAngle(up, splay)
    print.set(x + tip.x, 0, z + tip.z)
    const contacting = start + step >= 1
    if (contacting && !aloft) {
      const t = (1 - start) / step
      const heading = lastYaw + wrapped(yaw - lastYaw)*t
      leg.yaw = heading + toeIn
      leg.plant.copy(print).applyAxisAngle(up, toeIn).applyMatrix4(frame.matrix)
        .applyAxisAngle(up, heading).add(temp.lerpVectors(previous, root.position, t))
      if (pose.space) leg.plant.y += relief(pose.space, leg.plant)
      leg.lock = true
      land(leg, pose, gesture, footfall)
    }
    // Ground velocity is zero both at takeoff and touchdown. In a turn
    // retain the world-space print until release, then fold the inside arm.
    const drift = (phase-swing)*(1-calm)
    let turn = toeIn - yawStride*drift, ground = 0
    print.z += travel*drift
    print.applyAxisAngle(up, turn)
    if (pose.space) ground = clamp(relief(pose.space, temp.copy(print).applyMatrix4(frame.matrixWorld)), -.4, .57)
    if (aloft) leg.lock = false
    else if (!leg.lock && phase < .7*share) {
      // Both palms slap down as the weight tips over them.
      leg.yaw = yaw + turn + leg.twist
      leg.plant.copy(print).add(leg.slack).setY(ground).applyMatrix4(frame.matrixWorld)
      leg.lock = true
      if (leg.aloft) land(leg, pose, gesture, footfall)
    }
    // The print, not the cycle, decides where a planted paw is. Whatever
    // separates the two at liftoff is worked off over the whole swing.
    if (leg.lock || leg.held) {
      leg.slack.copy(leg.plant).applyMatrix4(local).sub(print)
      leg.slack.y -= ground
      leg.twist = clamp(wrapped(leg.yaw - yaw), -1.1, 1.1) - turn
      leg.ease = 1
    }
    leg.held = leg.lock && !q
    if (leg.held) {
      const off = Math.hypot(leg.slack.x, leg.slack.z)
      // A stance that no longer carries the body is given up early.
      const poor = calm < 1 || advance ? .4 : tall ? .16 : .31
      if (off > 2.2) {
        leg.slack.setScalar(0)
        leg.lock = leg.held = false
      } else if (off > poor && !gesture && legs.every(l => l.hind !== hind || l === leg || l.lock || off > .85)) {
        leg.phase = share + .001
        leg.beat -= leg.phase - phase
      }
    } else {
      leg.lock = false
      if (!q || aloft) {
        // Bake in what is left before it fades with time instead.
        const fade = leg.ease*Math.exp(-11*dt)
        leg.slack.multiplyScalar(fade)
        leg.twist *= fade
        leg.ease = 1
      } else leg.ease = Math.min(leg.ease, 1-smoothstep(swing, 0, .92))
    }
    leg.aloft = aloft > 0
    print.addScaledVector(leg.slack, leg.ease)
    turn += leg.twist*leg.ease
    ground += leg.slack.y*leg.ease
    const vigour = lerp(.42, 1, run)*lerp(1, .6, tall)
    // Fold the wrist behind the elbow, then shoot it past the mask as
    // the back feet kick free. Clear the ground even in the long reach.
    const lift = Math.sin(Math.PI*lerp(lerp(q, swing, q), q+.059*Math.sin(tau*q), run))
    print.x += sign*arc*(.05 + (hind ? -.027 : .071)*run)*(1-.8*tall)
    print.y = ground + lift*(1-.28*slip)*(hind ? .12 + .387*run : .135 + (.433 - .051*sign)*run)
    // The folding hock is directly behind the wrist. Hold it back
    // until the claws have come forward past it, on either lead.
    print.z += run*(hind ? .483*q : -.512*(1-q))*Math.sin(Math.PI*q)**2
    if (snared) {
      print.z += (.143 + .093*arc)*snared
      print.y += (.045 + .123*arc)*snared
    }
    const over = hind
      ? q ? -.78*(1-smoothstep(q, .1, .62)) + .2*smoothstep(q, .4, .75)*(1-smoothstep(q, .78, 1)) : -.78*smoothstep(p, .5, 1)
      : q ? -.6 - .55*Math.sin(Math.PI*Math.min(1, q/.62)) + .86*smoothstep(q, .32, .84)
        : .26*(1-smoothstep(p, .16, .5)) + .15*smoothstep(p, 0, .1)*(1-smoothstep(p, .1, .32)) - .6*smoothstep(p, .5, 1)
    hold.setFromEuler(angles.set(vigour*(1-calm*(q ? 0 : 1))*over, turn + splay - sign*.13*arc*vigour,
      -sign*arc*(hind ? .06 : .24)*vigour))
    end.copy(print).sub(nail(leg, 2, temp).applyQuaternion(hold))
    end.y -= named.Wurzel.position.y
    const floor = ground - named.Wurzel.position.y
    // The shoulder blade slides forward over the ribs in the air and
    // stands up under the load, higher than the spine between the two.
    const parent = hind ? hip : shoulder
    const free = 1-gesture
    upper.position.copy(leg.socket)
    upper.position.x *= (hind ? waist : gaunt).x
    if (!hind) {
      const slide = q ? Math.cos(Math.PI*q) : -Math.cos(Math.PI*p)
      upper.position.y += free*(.06*arc + motion*lerp(.03, .085, run)*(q ? 0 : Math.sin(Math.PI*p)))*(1-aloft)
      upper.position.z += free*motion*slide*lerp(.05, .156, run)*(1-aloft)
        - (bite ? .076*spring*bite : 0) - .136*grasp*(1-bite)
      if (inspect) upper.position.y += .083*sign*listen*inspect
      const heave = loose*(sign > 0 ? throat : breath)
      upper.position.x += sign*.036*heave
      upper.position.y += .029*heave*(1-tall)
      upper.position.z -= .044*heave*tall
    }
    anchor.copy(upper.position).applyQuaternion(parent).add(hind ? hips.position : torso)
    if (aloft) {
      dangle(leg, aloft)
      // Half risen, the long fingers would trail through the ground.
      end.y = Math.max(end.y, floor + .03 - nail(leg, 2, temp).applyQuaternion(hold).y)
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
        if (off) {
          temp.y += .077*loose*drag
          temp.z -= .034*loose*sway
        }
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
    if (pose.caughtIn && !hind) {
      grip.wrist(leg, end, hold)
    } else if (bite) {
      if (hind) temp.set(sign*.532, .075, .74-sign*.203)
      else {
        const rake = sign < 0 ? push : spring
        const spread = 4*rake*(1-rake)
        temp.set(sign*(.59+.17*load+.165*spread-.328*spring),
          lerp(.482+.29*(1-load), Math.max(.575, prey.y-.097*sign), rake) + .072*spread,
          lerp(-.623+.209*load, prey.z+(pose.xr ? 1.29 : .764)+.092*sign, rake))
      }
      temp.y -= named.Wurzel.position.y
      end.lerp(temp, bite)
    }
    if (lean) crouch(leg, lean, floor)
    // As the body drops into a run, a lifted wrist can overtake its own
    // shoulder. Fold it forwards, not through the bend axis (which would
    // whip the elbow back into the knee). Never move a weight-bearing hand.
    if (!hind && run && q) {
      const high = smoothstep(end.y-anchor.y, -.439, -.116)
      const fold = run*free*(1-aloft)*high*smoothstep(q, 0, .124)*(1-smoothstep(q, .8, 1))
      end.z -= fold*Math.max(0, end.z-anchor.z+.262)
    }
    temp.subVectors(end, anchor)
    if (!hind) {
      // Before the claws would lose purchase, let the shoulder blade slide
      // a little farther over the ribs.
      const excess = temp.length() - (leg.aLen+leg.bLen-.012)
      if (excess > 0) {
        temp.setLength(Math.min(.165, excess))
        anchor.add(temp)
        upper.position.add(temp.applyQuaternion(inverse.copy(parent).invert()))
      }
    }
    if (hind) {
      // The frog-like hind leg has an extra long folding metatarsal.
      const stretch = smoothstep(end.z - anchor.z, -.3, .5)
      const freeLeg = (1-tall)*(1-stand)*(1-pain)*(1-lean)
      temp.set(-sign*.236*(1-.6*tall), .55 + .69*stretch, .68 - .91*stretch + .38*arc*freeLeg).normalize()
      if (tall) temp.lerp(tip.set(-sign*.1, .87, lerp(.42, .5 - 1.1*stretch, smoothstep(speed, .2, 3))), tall).normalize()
      end.addScaledVector(temp, leg.heelLen)
      // At a gallop the folded knee passes along the flank, not over it.
      pole.set(sign, .49 - .66*roll, -.39 - .115*stretch)
      pole.lerp(tip.set(sign*.343, -.118, -1.007), run*freeLeg)
      pole.lerp(tip.set(sign*.3, .25, -1), Math.max(tall, lean))
      ankle.setFromUnitVectors(leg.ankle, temp.negate())
      bend(leg, anchor, end, pole, parent, inverse)
      heel.quaternion.copy(inverse).multiply(ankle)
      inverse.copy(ankle).invert()
    } else {
      pole.set(sign*(.62+.24*arc*(1-stand)*(1-pain) + .35*stand + .23*grasp),
        -.14 - .31*roll + .45*hurt.down - .47*grasp, .96)
      // Trail the elbow along the ribs. On recovery the hand passes
      // outside the folded knee instead of flapping above the shoulders.
      const folded = smoothstep(end.z-anchor.z, .159, .671)
      pole.lerp(tip.set(sign*.943, .041+.29*folded, 1.07-.522*folded), run*free*(1-aloft))
      if (aloft) pole.lerp(tip.set(sign*.85, .06, .78), aloft*free)
      if (lean) pole.lerp(tip.set(sign*(sign === peer.side ? -.7 : .1), -.95, .7), lean)
      bend(leg, anchor, end, pole, parent, inverse)
    }
    foot.quaternion.copy(hold)
    if (snared) foot.rotateX(.17*snared)
    if (brace) {
      const angle = lerp(-.281*off + .23*draw + .317*recoil, .807, force)
      foot.quaternion.slerp(proximal.setFromEuler(angles.set(hind ? 0 : lerp(angle, .43, fall),
        -sign*(hind ? .14 : .087), hind ? 0 : lerp(-.315*sign*off, -.72*settleSide, roll))), brace)
    }
    if (pain) foot.quaternion.slerp(straining.rotation, pain)
    if (inspect && !pose.caughtIn) {
      const curl = sign > 0 ? 1 : 0
      foot.quaternion.slerp(proximal.setFromEuler(angles.set(
        hind ? 0 : (.097-.553*curl)*rear + curl*(.864*probe-.48*liftOff),
        -sign*(hind ? .14 : .037+.114*rear), hind ? 0 : -.41*curl*(rear + probe))), inspect)
      if (grasp) foot.quaternion.slerp(palm, grasp)
      if (seize && !hind && !claw) foot.quaternion.slerp(proximal.setFromEuler(
        angles.set(.846, sign*.046, -.156*sign)), seize)
    }
    if (bite && !pose.caughtIn) foot.quaternion.slerp(proximal.setFromEuler(angles.set(hind ? 0 : .27*(1-load)+.934*spring,
      -sign*(hind ? .14 : .04+.168*spring), hind ? 0 : -sign*.436*spring)), bite)
    if (lean) foot.quaternion.slerp(!hind && sign === peer.side ? peer.palm
      : proximal.setFromEuler(angles.set(hind ? 0 : -.75, splay, 0)), lean)
    foot.quaternion.premultiply(inverse)
    if (!hind) {
      if (pose.caughtIn && sign > 0) {
        foot.updateWorldMatrix(true, false)
        nail(leg, 2, contactPoint).applyMatrix4(foot.matrixWorld)
      } else if (gesture || aloft) fingers(leg, brace, inspect, grasp, claw, force, off, draw, straining, aloft, lean)
      const planted = calm*loose*(1-aloft)*(1-Math.max(gesture, pivot, snared, arc))
      if (planted) {
        // Keep the two load-bearing nails still. The shorter outside
        // hook and the thumb can rake inwards without moving the print.
        const flex = planted*smoothstep(Math.sin(.57*clench + .86*sign), -.32, .94)
        digits[0].rotateY(-sign*.26*flex)
        digits[1].rotateX(-.31*flex)
        digits[12].rotateY(sign*.27*flex)
        digits[13].rotateX(-.22*flex)
        digits[14].rotateX(-.14*flex)
      }
    }
  }

  function land(leg, pose, gesture, footfall) {
    if (!footfall || pose.attack > .12 || pose.stunned > .3 || gesture >= .5) return
    const hit = leg.plant.clone()
    fit.point(hit)
    footfall(hit, leg.id, pose.speed)
  }

  // While upright it tests the air, one hand gathering up an invisible
  // thread and the other delayed by the weight of its claws. As it folds,
  // send the fingertips *outside* the knee solved on this very step.
  function dangle({sign}, aloft) {
    const pace = smoothstep(speed, .2, 3.4), reaching = stature.fall*(1-stature.tall)
    const swing = Math.cos(cycle*tau - tau*((sign > 0 ? .655 : .14) + .15))*pace
    const late = Math.cos(cycle*tau - tau*((sign > 0 ? .655 : .14) + .31))*pace
    const hang = loose*(1-pace), lift = hang*smoothstep(sign*thread, -.38, 1.06)
    temp.set(sign*(.355+.096*hang*sway*sign-.174*lift),
      -.88 + .081*swing + .28*reaching + .637*lift + .069*hang*(drag-breath),
      -.34 - .262*swing - .48*reaching - .398*lift - .086*hang*sway*sign).add(anchor)
    const knee = legs[sign>0 ? 3 : 2].knee
    const clear = 1-smoothstep(temp.y-knee.y, .9, 1.19)
    temp.x += sign*clear*Math.max(0,.404 + .112*lift + sign*(knee.x-temp.x))
    end.lerp(temp, aloft)
    hold.slerp(proximal.setFromEuler(angles.set(-.79 + .33*late + .55*reaching + .857*lift,
      sign*(-.18+.06*hang*drag+.58*lift), sign*(.372+.29*lift+.064*hang*sway))), aloft)
  }

  // Behind the cover: folded legs under the hips, one arm around the edge.
  function crouch({hind, sign}, lean, floor) {
    if (hind) temp.set(peer.hips.x + sign*.15, .075+floor, peer.hips.z - .25 - .05*sign)
    else temp.copy(sign === peer.side ? peer.wrist : peer.far)
    end.lerp(temp, lean)
  }

  // Retain the sculpted finger curl and toe spread from the rig Action.
  function fingers(leg, brace, inspect, grasp, claw, force, off, draw, straining, aloft, lean) {
    const {sign, digits} = leg
    const search = inspect && sign > 0 ? .519*rear + .436*liftOff + .192*flinch + .117*listen : 0
    const flex = (1-pain)*brace*(.346*off*(1-force)*(1-fall) + .19*draw + .63*sag)
      + (pain ? pain*straining.curl : 0)
      + inspect*(1-bite)*lerp(lerp(search, clasp, grasp), .346, seize)
      + (bite ? bite*(.38*(1-load) + .68*snap) : 0)
      + aloft*(1-Math.max(brace, inspect, bite, pain, lean))*(.29 + .34*Math.max(0, thread*sign))
    const free = loose*(aloft*(1-brace) + off*brace)
    for (let i = 1; i < digits.length; i += 3) {
      const hook = free ? free*(.13*drag + .29*smoothstep(Math.sin(clench - .12*i + sign*1.3), .23, .98)) : 0
      const curl = lerp(flex + hook, .168+.009*i+.29*seize, claw*(1-bite))
      digits[i].rotateX(-curl)
      digits[i+1].rotateX(-.63*curl)
    }
    if (!lean || sign !== peer.side) return
    // Half open in the air, each finger then lies down where the surface is.
    for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) {
      const open = 1-peer.fold[k], bend = peer.flex[3*k+j] + open*(j ? .2 : k ? -.82 : -.3)
      digits[3*k+j].quaternion.slerp(proximal.setFromAxisAngle(axisX, -bend), lean)
    }
  }

  function update(dt, pose, run, motion, clock, footfall) {
    // An animal changing cover doesn't open out into a gallop. Shorten
    // the reach and stagger the contacts; distance still drives the feet.
    slip = damp(slip, pose.slip ? 1 : 0, 28, dt)
    if (slip < .001) slip = 0
    run *= 1 - .37*slip
    const yaw = root.rotation.y, pos = root.position
    const turn = dt ? wrapped(yaw - lastYaw) : 0
    const rate = dt ? turn/dt : 0
    bank = damp(bank, clamp(rate*.145, -1, 1), 18, dt)
    follow = damp(follow, bank, 7.8, dt)
    pivot = damp(pivot, smoothstep(Math.abs(rate), .08, .75)*(1-run), 21, dt)
    if (pivot < .001) pivot = 0
    launch = damp(launch, clamp((pose.speed - speed)*.42, 0, 1), 22, dt)
    brake = damp(brake, clamp((speed - pose.speed)*.34, 0, 1), 19, dt)
    check = damp(check, brake, 19, dt)
    springBack = damp(springBack, check, 6, dt)
    speed = damp(speed, pose.speed, 10, dt)
    calm = 1 - smoothstep(speed, .05, .7)
    const living = 1 - smoothstep(pose.death ?? -1, 0, .3)
    stature.update(dt, (pose.upright || 0)*(1-(pose.low || 0))*(pose.lean || hurt.active ? 0 : living), pose.space, pos, yaw, pose.speed)
    // Sample both sides of the centre on the same nav surface, never the
    // floor below a landing. The frame follows the incline, not each tread.
    let incline = 0
    if (pose.space && !pose.lean && !pose.caughtIn) {
      const dx = Math.sin(yaw), dz = Math.cos(yaw)
      const front = relief(pose.space, temp.set(pos.x-dx, pos.y, pos.z-dz))
      const back = relief(pose.space, temp.set(pos.x+dx*.68, pos.y, pos.z+dz*.68))
      incline = Math.atan2(front-back, 1.68)*(1-stature.tall)
    }
    frame.rotation.x = pose.caughtIn ? 0 : damp(frame.rotation.x, incline, 30, dt)
    frame.updateWorldMatrix(false, false)
    local.copy(frame.matrixWorld).invert()
    peer.update(dt, pose, local, legs, clock)
    const blend = intent(dt, pose)
    // Freeze the current extension when blocked. Rescaling the stride to
    // walking length on the stop frame would snap both wrists backwards.
    if (pose.distance > 0) length = damp(length, cadence(pose.speed, run)*(1 - .117*Math.abs(bank)), 15, dt)
    const advance = Math.hypot(pose.distance / length, Math.abs(rate) < .02 ? 0 : turn / (1.05 + 1.15*run))
    if (advance) {
      // A nav corner can change curvature in one tick. Redirect the
      // airborne claws over a few frames without moving planted ones.
      yawStride = damp(yawStride, turn / advance, 21, dt)
      travel = damp(travel, pose.distance / advance, 21, dt)
    }
    cycle = (cycle + advance) % 1
    breathe(dt, clock, run, pose)
    const beat = cycle*tau
    driftCoat.set(.124*follow + .052*(thread-crane)*loose*(1-motion),
      run*motion*.054*Math.sin(beat-.8) - .025*drag*loose,
      .084*launch - .128*check + .044*springBack + run*motion*(.068+.038*Math.sin(beat+.77)))
    spine(beat, run, motion, pose, clock)
    if (run < 1) play(clips.walk, cycle, 1, face)
    play(clips.run, cycle, run, face)
    for (let i=0;i<4;i++) stride(legs[(i+2)&3], pose, run, motion, advance, dt, footfall)
    previous.copy(pos)
    lastYaw = yaw
    return blend
  }
  return {reset, update, hurt, stature, peer, legs, driftCoat, contactPoint, get pin() { return pin }, get cycle() { return cycle }}
}
