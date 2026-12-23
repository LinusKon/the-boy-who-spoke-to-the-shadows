import {Matrix4, Quaternion, Vector3, MathUtils} from 'three'

const {clamp, lerp, smoothstep} = MathUtils
const up = new Vector3(0, 1, 0)
const spineLength = 1.236

// Peering around a corner: the long fingers first, one after the other,
// then the tilted face, and everything else of it behind the cover. Every
// shape is a function of `amount`, so it can stop or withdraw at any point.
//
// The cover is either a flat board that ends at the edge, or a trunk whose
// silhouette is the edge. The hand is solved in the horizontal plane through
// that edge: p runs along the front into the cover, q towards the viewer.
export function lurk(root, spine, neckRest) {
  const edge = new Vector3(), last = new Vector3(), board = new Vector3()
  const across = new Vector3(), toward = new Vector3(), open = new Vector3(), normal = new Vector3()
  const brim = new Vector3(), x = new Vector3(), y = new Vector3(), z = new Vector3(), hidden = new Vector3()
  const basis = new Matrix4(), turn = new Quaternion()
  const flex = new Float32Array(15), fold = new Float32Array(5)
  const state = {weight: 0, seen: 0, out: 0, held: 0, side: 1, flex, fold, reset, update,
    head: new Vector3(), skull: new Quaternion(), torso: new Vector3(), ribs: new Quaternion(),
    hips: new Vector3(), wrist: new Vector3(), palm: new Quaternion(), far: new Vector3()}
  let radius = 0, tilt = 0, engaged = false

  // Which way the boards run at a wall corner. The viewer may look along
  // them at a shallow angle; the fingers still have to lie flat on them.
  function face(space) {
    board.copy(across)
    if (radius || !space) return
    let best = -Infinity
    for (let i = 0; i < 4; i++) {
      const ax = (i === 0) - (i === 1), az = (i === 2) - (i === 3)
      const side = ax*toward.z - az*toward.x > 0 ? 1 : -1
      const nx = -az*side, nz = ax*side, facing = nx*toward.x + nz*toward.z
      if (ax*across.x + az*across.z < 0 || facing <= best) continue
      const px = edge.x-.17*ax, pz = edge.z-.17*az, py = edge.y+1.2
      if (!space.obstacle(px-.14*nx, py, pz-.14*nz, .02, .2) || space.obstacle(px+.14*nx, py, pz+.14*nz, .02, .2)) continue
      best = facing
      board.set(ax, 0, az)
    }
  }

  // Lay each joint a finger's thickness over the surface, the claw on it.
  function grip(legs) {
    tilt = radius ? -.34 : -.1
    const wristP = radius ? -.1 : -.075, s = Math.sin(tilt), c = Math.cos(tilt)
    const {digits, nails} = legs.find(l => !l.hind && l.sign === state.side)
    for (let k = 0; k < 5; k++) {
      const a = digits[3*k].position
      let p = wristP - a.y*c - a.z*s, q = -.13 + a.y*s - a.z*c, turned = tilt
      for (let j = 0; j < 3; j++) {
        const link = j === 2 ? nails[k] : digits[3*k+j+1].position
        const length = Math.hypot(link.y, link.z), over = (j === 2 ? .001 : .036 - .006*j) + (radius && .012)
        let dp, dq
        if (radius) {
          const rho = radius + over, d = Math.hypot(p-radius, q)
          const from = Math.atan2(q, radius-p), swing = Math.acos(clamp((d*d + rho*rho - length*length)/(2*d*rho), -1, 1))
          dp = radius - rho*Math.cos(from+swing) - p
          dq = rho*Math.sin(from+swing) - q
        } else {
          dq = clamp(over-q, -length, length)
          dp = Math.sqrt(length*length - dq*dq)
        }
        const natural = Math.atan2(-link.y, -link.z), bend = Math.atan2(dp, dq) - natural - turned
        flex[3*k+j] = bend
        turned += bend
        p += length*Math.sin(natural+turned)
        q += length*Math.cos(natural+turned)
      }
    }
  }

  function reset() {
    state.weight = state.seen = state.out = state.held = 0
    engaged = false
  }

  function update(dt, pose, local, legs, clock) {
    const {lean} = pose
    if (!lean) {
      engaged = false
      state.weight = Math.max(0, state.weight - dt/.32)
      state.seen = Math.min(state.seen, state.weight)
      state.held = 0
      return
    }
    edge.copy(lean.edge)
    radius = lean.radius || 0
    toward.copy(lean.toward).setY(0).normalize()
    across.copy(lean.out).setY(0)
    across.addScaledVector(toward, -across.dot(toward)).normalize()
    if (!engaged || edge.distanceToSquared(last) > .0004) {
      // Nobody can see it take up its place; do not blend a run into it.
      if (!engaged && lean.amount < .05) state.weight = 1
      engaged = true
      last.copy(edge)
      state.side = Math.cos(root.rotation.y)*across.x - Math.sin(root.rotation.y)*across.z > 0 ? 1 : -1
      face(pose.space)
      grip(legs)
    }
    state.weight = Math.min(1, state.weight + dt/.3)
    open.copy(radius ? across : board)
    normal.copy(toward).addScaledVector(open, -toward.dot(open)).normalize()

    const {side} = state, amount = clamp(lean.amount, 0, 1)
    const out = state.out = smoothstep(amount, .38, 1)
    state.seen = smoothstep(out, .3, .72)
    state.held = amount > .93 ? state.held + dt : 0
    brim.copy(edge).applyMatrix4(local)
    for (const v of [across, toward, open, normal]) v.transformDirection(local)
    const round = clamp(radius, .2, .95)
    // Depth behind the edge at which a body of this girth clears the cover.
    const behind = (girth, offset) => Math.sqrt(Math.max(0, (round+girth)**2 - (round+offset)**2))
    const breath = .007*Math.sin(clock*2.05)

    // A trunk hides a head only exactly behind it; a wall hides it anywhere.
    const start = radius ? -clamp(radius, .22, .5) : -.5
    const slide = lerp(start, .385, out), height = lerp(1.38, 1.575, out), depth = behind(.23, -.2)
    state.head.copy(brim).addScaledVector(across, slide)
      .addScaledVector(toward, -Math.max(depth-.32, behind(.34, slide) + .16*(1-out)))
    // Freeze behind the edge, then tip one ear. Nothing translates back
    // through the bark; the exposed eye refocuses before the skull follows.
    const pin = smoothstep(state.held,.31,.49)*(1-smoothstep(state.held,.63,1.34))
    state.head.y += height + breath - .044*pin
    turn.setFromAxisAngle(z.set(0, 0, 1), -side*(lerp(.22, .69, smoothstep(out, .08, .9)) + .13*pin + .022*Math.sin(clock*.71)))
    state.skull.setFromAxisAngle(up, Math.atan2(-toward.x, -toward.z) - side*.34*(1-smoothstep(out, .22, .8))).multiply(turn)

    // The neck stays behind the cover; only its fur crosses the edge.
    const stem = x.copy(brim).addScaledVector(across, lerp(-.33, -.2, out)).addScaledVector(toward, -depth)
    stem.y += height - .2 + 1.4*breath
    // Squat straight behind the cover, between the root and the edge.
    y.set(-stem.x, 0, -stem.z)
    const aside = clamp(y.dot(across), -.17, .17)
    const back = clamp(.3-y.dot(toward), .76, .92), reach = Math.hypot(aside, back)
    state.hips.copy(stem).addScaledVector(across, aside).addScaledVector(toward, -back)
    state.hips.y = stem.y - Math.sqrt(spineLength**2 - reach*reach)
    state.ribs.setFromUnitVectors(spine, z.subVectors(stem, state.hips).normalize())
    state.torso.copy(neckRest).applyQuaternion(state.ribs).negate().add(stem)
    state.far.copy(state.torso)
    state.far.x -= side*.1
    state.far.y -= .62

    // The hand comes past the edge half open, then the fingers go down.
    const come = smoothstep(amount, 0, .235)
    const wristP = radius ? .1 : .075
    const tuck = Math.max(start, -.42)
    hidden.copy(brim).addScaledVector(across, tuck).addScaledVector(toward, -behind(.36, tuck) - .16)
    hidden.y += 1.05
    z.copy(brim).addScaledVector(across, .36).addScaledVector(toward, -.6)
    z.y += 1.37
    y.copy(brim).addScaledVector(open, wristP).addScaledVector(normal, -.13)
    y.y += 1.34 + .4*breath
    state.wrist.copy(hidden).multiplyScalar((1-come)**2).addScaledVector(z, 2*come*(1-come)).addScaledVector(y, come*come)
    x.crossVectors(normal, open)
    y.copy(normal).multiplyScalar(Math.sin(tilt)).addScaledVector(open, Math.cos(tilt))
    z.crossVectors(x, y)
    state.palm.setFromRotationMatrix(basis.makeBasis(x, y, z))
      .premultiply(turn.setFromAxisAngle(normal, side*lerp(.98, -.05, smoothstep(amount, .05, .25))))
    for (let k = 0; k < 5; k++) {
      const start = k ? .115+.04*k : .13
      fold[k] = smoothstep(amount, start, start+.105)
    }
  }
  return state
}
