import {Euler, MathUtils, Quaternion, Vector3} from 'three'
import {recipes} from './rules.js'

const {clamp, smoothstep} = MathUtils
const pulse = (t, a, b, c, d) => smoothstep(t, a, b)*(1-smoothstep(t, c, d))
export const groundAt = kind => kind === 'drop' ? .59 : kind === 'can' ? .46 : -1
const freeAt = kind => recipes[kind].delay

// Shared with the shot volume. Accelerate into contact; easing into this
// key would make the ribs float over the ground just before the thud.
export function prone(kind, age) {
  if (kind !== 'can' && kind !== 'drop') return 0
  const impact = age - groundAt(kind), remaining = freeAt(kind) - age
  const fall = clamp(1 + impact / (kind === 'drop' ? .29 : .384), 0, 1)
  return fall*fall * (1 - .117*pulse(impact, 0, .08, .08, .22))
    * (.34*smoothstep(remaining, .23, .68) + .66*smoothstep(remaining, .59, 1.22))
}

// These targets are in the sculpt's unscaled frame, like the gait's IK.
// Solve to a wrist (not a fingertip): changing support also changes the
// angle at which the long hooked fingers bear the animal's weight.
function paw() {
  const position = new Vector3(), angle = new Euler(0, 0, 0, 'YXZ')
  return {
    position, rotation: new Quaternion(), curl: 0,
    set(x, y, z, pitch, yaw, roll, curl) {
      position.set(x, y, z)
      this.rotation.setFromEuler(angle.set(pitch, yaw, roll))
      this.curl = curl
    }
  }
}

export function struggle(root) {
  const origin = new Vector3(), angle = new Euler(0, 0, 0, 'YXZ')
  const caught = paw(), free = paw(), back = paw(), kick = paw()
  const body = new Vector3(), head = new Vector3()
  const pelvis = new Quaternion(), ribs = new Quaternion(), skull = new Quaternion()
  let side, previous, lastAge
  const state = {update, limb, pelvis, ribs, skull, body, head}
  return state

  function limb({sign, hind}) {
    if (hind) return sign === side ? kick : back
    return sign === side ? caught : free
  }

  function update(pose, beat) {
    const {trap, death = -1} = pose
    // On a lethal hit hold this exact distribution of weight while the
    // death pose takes over. Never stand the animal up to shoot it.
    const t = pose.trapAge - Math.max(0, death)
    state.weight = state.limp = state.down = state.blink = state.jaw = 0
    state.active = false
    if (trap !== previous || t < lastAge) origin.copy(root.position)
    previous = trap
    lastAge = t
    if (!trap || t >= 11) return
    side = pose.trapSide
    let duration
    if (trap === 'can' || trap === 'drop') {
      duration = freeAt(trap)
      state.down = prone(trap, t)
    } else if (trap === 'snare') {
      // The game releases the root at 1.65. Carry the recoil into the
      // first step so the wrist never goes through a neutral idle pose.
      duration = 1.923
      state.limp = pulse(t, 1.65, 1.91, 10.32, 11)*(1-smoothstep(death, 0, .16))
      if (state.limp) {
        // The bad paw ducks the load on every short stance. The good
        // shoulder has to carry it, not just run the same cycle slower.
        state.load = state.limp*(.5+.5*Math.cos(beat - (side > 0 ? 3.13 : .32)))
      }
    } else duration = trap === 'flash' ? 6.5 : trap === 'shove' ? 1.65 : .76
    state.active = t < duration
    if (!state.active) return
    state.weight = pulse(t, trap === 'drop' ? .22 : 0, trap === 'drop' ? .306 : .097,
      duration - (trap === 'flour' ? .18 : .15), duration)
      * (1-smoothstep(death, .58*state.down, .174 + 1.05*state.down))
    if (!state.weight) return
    if (trap === 'can' || trap === 'drop') tumble(trap, t)
    else if (trap === 'snare') wrench(t)
    else recoil(trap, t)
  }

  function tumble(kind, t) {
    const s = side, down = state.down, drop = kind === 'drop'
    const impact = t - groundAt(kind), remaining = freeAt(kind) - t
    // The forelegs stop first. The pelvis vaults over the checked wrist;
    // on a deadfall both palms fan out under a blow from directly above.
    const vault = drop ? 0 : pulse(t, .045, .285, .291, .58)
    const fold = pulse(impact, -.29, -.034, .021, .27)
    const blow = drop ? pulse(t, .283, .344, .36, .55) : 0
    const buckle = pulse(impact, -.24, .015, .06, .32)
    const brace = pulse(impact, -.18, .014, .08, .52)
    const gasp = pulse(impact, .34, .6, .63, .94)
    const gather = pulse(remaining, .21, .48, .76, 1.04)
    const stand = smoothstep(remaining, .25, .98)
    const slack = smoothstep(impact, -.03, .34)*stand
    const drag = drop ? 0 : Math.min(.58, origin.distanceTo(root.position))
      * (1-smoothstep(impact, .06, .64))
    const kickUp = vault*(1-smoothstep(impact, -.014, .125))
    const heave = .026*gasp + .019*Math.sin(impact*5.61)*slack
    pelvis.setFromEuler(angle.set(.07 - .467*down - .74*vault - .24*fold + .11*gather,
      s*(.152*down + .478*vault), -s*(.26*down + .37*fold - .22*gather)))
    ribs.setFromEuler(angle.set(-.034 - .129*fold - .18*blow + .12*gather,
      s*(.428*vault + .118*down - .235*gather), -s*(.504*down + .272*fold + .22*vault - .181*gather)))
    body.set(s*(.134*down + .098*fold - .132*gather),
      .831 - .574*down + .064*vault - .075*blow - .058*buckle + heave - .066*gather,
      .152 - .182*fold - .105*down + .192*gather)

    // The jaw lands a beat after the ribs. One false start, an intake,
    // then the skull rises and shakes before either elbow straightens.
    const low = smoothstep(impact, -.215, .048)*smoothstep(remaining, 1.39, 2.03)
    const flail = pulse(remaining, .97, 1.23, 1.61, 1.89)
    const shake = Math.sin(remaining*22)*flail
    const lift = pulse(remaining, .51, .84, 1.25, 1.76)
    head.set(s*(.24*down - .138*fold + .084*shake - .15*gather),
      .91 - .312*down - .438*low + .093*gasp + .105*lift + .063*shake
        + .139*pulse(impact, .048, .118, .12, .263) - .157*blow,
      -.827 - .166*down - .12*fold + .203*gather + .082*lift)
    skull.setFromEuler(angle.set(.07 - .28*fold + .09*low + .14*lift - .16*blow,
      s*(-.38*low - .249*gasp + .44*shake + .127*gather),
      -s*(.193*fold + .829*low - .19*shake + .079*down)))
    const pinned = (1-smoothstep(impact, .05, .44))*(drop ? 0 : 1)
    const rake = pulse(remaining, .48, .69, .84, 1.25)
    caught.set(s*(.49 + .224*slack + .11*rake), .49 - .285*slack + .055*rake,
      -.731 + drag + .154*pinned - .178*slack + .245*rake,
      .637*slack - .058*pinned, s*(.193*slack-.067), -s*(.492*slack + .31*pinned), .37*pinned + .17*slack)
    free.set(-s*(.527 + .326*brace + .148*down), .489 + .421*vault - .256*slack + .092*gather,
      -.601 - .47*brace - .532*down + .204*gather,
      .69*slack + .73*vault + .22*brace, s*(.12 + .197*down), s*(.34*slack + .43*vault), .12*slack)
    kick.set(s*(.539 + .181*down), .077 + .68*kickUp + .158*fold + .107*gather,
      .55 + .66*vault + .423*down - .283*gather, -.209*kickUp, -s*.22, -s*.114*vault, 0)
    back.set(-s*(.493 + .226*slack), .078 + .381*vault + .19*buckle,
      .477 + .29*fold + .287*down - .139*gather, -.19*vault, s*.22, 0, 0)
    state.blink = Math.max(blow, pulse(impact, -.071, -.019, .413, .91), .68*flail)
    state.jaw = .211*fold + .138*gasp + .126*lift + .044*shake
  }

  function wrench(t) {
    // Three unequal pulls, each checked at the same anchored wrist.
    const s = side, tug = pulse(t, 0, .163, .184, .41) + .69*pulse(t, .471, .624, .67, .931)
      + pulse(t, .996, 1.49, 1.565, 1.733)
    const rip = smoothstep(t, 1.562, 1.752)
    const twist = Math.sin(t*14.3)*pulse(t, .17, .46, 1.18, 1.45)
    body.set(-s*(.139*tug+.083*twist), .726+.245*tug-.137*rip, .11+.166*tug-.165*rip)
    pelvis.setFromEuler(angle.set(.21*tug-.337*rip, s*(.37*tug-.17*twist), -.17*s*tug))
    ribs.setFromEuler(angle.set(-.036+.092*tug, s*(.298*twist-.279*tug), -s*(.339*tug+.118*twist)))
    head.set(-s*(.191*tug+.099*twist), .716+.387*tug+.117*twist, -.814+.245*tug-.112*rip)
    skull.setFromEuler(angle.set(-.235+.49*tug, -s*(.441-.269*tug), s*(.31*twist+.156*tug)))
    caught.set(s*(.507+.13*rip), .486+.026*tug+.362*rip, -.817+.039*tug+.389*rip,
      .04+.116*tug-.224*rip, .08*s, s*(.28*tug-.446*rip), .313*tug+.575*rip)
    free.set(-s*(.653+.149*tug), .492+.071*twist*twist, -.667-.193*rip, .031, .123*s, .074*s, 0)
    kick.set(s*.592, .078+.13*Math.max(0, twist), .63+.19*tug, 0, -.24*s, 0, 0)
    back.set(-s*.59, .078+.167*Math.max(0, -twist), .47-.29*rip, 0, .154*s, 0, 0)
    state.jaw = .257*tug+.092*rip
    state.blink = tug*.78
  }

  function recoil(kind, t) {
    const s = side, flour = kind === 'flour', flash = kind === 'flash'
    const cough = flour ? pulse(t, .044, .166, .18, .314) + .76*pulse(t, .32, .434, .45, .62) : 0
    const recoil = pulse(t, 0, .136, .152, .56)
    const cover = flour ? 0 : pulse(t, .02, .246, flash ? 1.86 : .407, flash ? 2.58 : .79)
    const blind = flash ? pulse(t, 1.48, 2.55, 5.18, 6.44) : 0
    const sway = blind*Math.sin(3.64*t + Math.cos(t*4.5))
    const shake = flash ? blind*Math.sin(6.73*t) : Math.sin(19*t)*pulse(t, .29, .53, .82, 1.31)
    body.set(-s*(.156*cover+.14*sway), .828+.201*cover-.164*cough-.101*blind, .146+.237*recoil+.091*cover)
    pelvis.setFromEuler(angle.set(.052+.178*cover-.17*cough, -.16*s*sway, -.137*s*cover))
    ribs.setFromEuler(angle.set(-.066+.23*recoil-.17*cough, s*(.174*cover+.197*sway), s*(.17*cover-.15*sway)))
    head.set(-s*(.12*cover+.148*sway), .902+.174*cover+.143*recoil-.267*cough-.107*blind,
      -.829+.217*recoil+.143*cover-.07*cough)
    skull.setFromEuler(angle.set(.274*recoil-.298*cough-.125*blind,
      s*(.194*cover+.469*sway+.23*shake), s*(.317*cover+.323*shake)))
    caught.set(s*(.522-.23*cover), .489+.572*cover+.147*recoil, -.687-.54*cover+.194*recoil,
      .931*cover, s*(1.41*cover-.043), -.267*s*cover, .217*cover + .35*recoil)
    free.set(-s*(.537+.152*cover), .487+.076*Math.abs(sway), -.612-.132*sway, .052, .067*s, 0, 0)
    kick.set(s*.521, .078+.118*recoil, .613+.19*recoil, 0, -.136*s, 0, 0)
    back.set(-s*.508, .078, .47, 0, .141*s, 0, 0)
    state.jaw = .137*recoil + .219*cough + .062*blind
    state.blink = Math.max(recoil, cough, cover, blind*(.61+.34*Math.sin(12.1*t)))
  }
}
