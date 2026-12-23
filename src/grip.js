import {Euler, MathUtils, Quaternion, Vector3} from 'three'
import {nail} from './limbs.js'
import {bite} from './night.js'

const {smoothstep, lerp} = MathUtils

// A committed reach through the actual opening, not the navigation hull
// around the whole piece of furniture. The tracker stays where it stopped.
// In particular the bed's gap is oblique, not on the entry-to-eye line.
export function lineUp(root, den) {
  const {eye, slit, entry, yaw} = den
  const angle = slit && den.kind !== 'reed' ? Math.atan2(slit.x-eye.x, slit.z-eye.z) : yaw + Math.PI
  root.rotation.y = angle
  root.position.set(eye.x + 1.84*Math.sin(angle), entry.y, eye.z + 1.84*Math.cos(angle))
}

// All targets are in the unscaled skeleton frame. Solve from the point
// of the middle nail back through its *posed* knuckles to the wrist. This
// keeps the contact at the waterline even as the spread fingers close.
export function grasp() {
  const angles = new Euler(0, 0, 0, 'YXZ'), rotation = new Quaternion()
  const point = new Vector3(), direction = new Vector3(), offset = new Vector3()
  const centre = new Vector3(), slit = new Vector3()
  const axis = new Vector3(), parent = new Quaternion()
  let low, wet, wide, wardrobe, rake, depth, hook, recoil, drive, squeeze, clearance, plunge
  return {body, wrist}

  function body(pose, local, base, torso, hip, shoulder, snout, cant) {
    const den = pose.caughtIn, t = pose.transition
    low = den.kind === 'bed' || den.kind === 'crawl'
    wet = pose.caughtUnder
    wardrobe = den.kind === 'closet'
    rake = den.kind === 'hay' || den.kind === 'screen' ? .21-.35*hook+.18*recoil+.135*drive : 0
    wide = wardrobe || den.kind === 'reed' || den.kind === 'hay'
    centre.copy(pose.eye).applyMatrix4(local)
    centre.y -= base
    slit.copy(den.slit || den.eye).applyMatrix4(local)
    slit.y -= base
    clearance = pose.xr ? .23 : 0
    depth = pose.depth
    plunge = smoothstep(t, 0, .131)
    hook = smoothstep(t, .015, .172)
    recoil = smoothstep(t, .16, .32) * (1-smoothstep(t, .32, .46))
    drive = smoothstep(t, .32, .48)
    squeeze = smoothstep(t, .525, bite)
    // Duck sideways to get a cheek to the floor. At a narrow upright
    // opening look past one shoulder; the other arm rakes across the gap.
    // Over water the head hangs above the wrist and follows it down.
    const roll = low ? -1.08 + .23*recoil - .17*drive : wet ? -.28 + .37*drive : .23 - .39*drive - 1.91*rake
    const pitch = wet ? -1.02 + .17*recoil - .15*drive : low ? -.08 : wide ? -.11 : -.18 + .13*drive
    const back = .18*recoil - .064*drive - .035*squeeze
    const gap = wet ? .36 : wide ? .81 + clearance : slit.z-centre.z + .66
    const high = wet ? .91 - .11*hook + .11*recoil - .065*drive : low ? .11 : wide ? .21 : .133
    snout.set(centre.x + (wet ? .136 : low ? -.176 : wide ? .042 : -.148)*(1-.64*drive) - .57*rake,
      centre.y + high, centre.z + gap + back)
    cant.setFromEuler(angles.set(pitch, -.124 + .148*drive, roll))
    torso.set(-.104+.083*drive, centre.y + (wet ? .75 : low ? .26 : -.116) + .079*recoil,
      centre.z + 1.41 + .11*recoil - .091*drive)
    hip.setFromEuler(angles.set(low ? -.29 : wet ? -.21 : .25, .12-.2*drive, .12))
    shoulder.setFromEuler(angles.set(wet ? -.42 : -.13, -.37+.19*recoil-.13*drive, low ? -.51 : -.24))
  }

  function wrist(leg, end, palm) {
    const {sign, digits} = leg
    if (sign < 0) {
      // The other hand bears the weight. On the wardrobe keep its fingers
      // around the edge of the torn leaf rather than through the cheek.
      if (wardrobe) end.set(-.46, centre.y-.18, slit.z+.54+.05*recoil)
      else end.set(-.56, low ? .246 : .415, -.69-.19*drive)
      palm.setFromEuler(angles.set(wardrobe ? .97 : low ? .72 : .08, -.1, .18))
      return
    }
    if (!wide) {
      // A hand cannot fit through a rifle slit or between two logs. Keep
      // four hooks curled outside and unfold just one through the opening.
      const withdrawal = .113*recoil + .056*(1-hook) - .043*squeeze
      const gap = slit.z-centre.z
      const tipDepth = Math.max(.131, gap-.332) + withdrawal + clearance
      direction.set((low ? -.106 : -.39) + .178*hook - .119*drive + rake,
        (low ? .026 : -.062) - .086*squeeze, -1).normalize()
      point.copy(slit).addScaledVector(direction, (gap-tipDepth)/-direction.z)
      // The third digit is not straight in bind space. Set each link's
      // absolute angle, then remove the previous rotation at the joint.
      palm.setFromUnitVectors(axis.copy(digits[6].position).normalize(), direction)
      parent.copy(palm)
      for (let i = 6; i <= 8; i++) {
        const link = i === 8 ? leg.nails[2] : digits[i+1].position
        rotation.setFromUnitVectors(axis.copy(link).normalize(), direction)
        digits[i].quaternion.copy(parent).invert().multiply(rotation)
        parent.copy(rotation)
      }
      for (let i = 0; i < digits.length; i += 3) {
        if (i === 6) continue
        digits[i].rotateX(-1.31-.24*hook)
        digits[i+1].rotateX(-.84)
        digits[i+2].rotateX(-.57)
      }
      end.copy(point).sub(nail(leg, 2, offset).applyQuaternion(palm))
      return
    }
    if (wet) {
      // The tips arrive first, then the metacarpals. Water cannot follow
      // the withdrawing claws fast enough; the second stroke travels in it.
      point.set(centre.x + .116 - .11*hook + .099*recoil - .032*drive,
        centre.y + lerp(depth+.044, Math.min(.012,depth-.074), plunge) + .066*recoil - .038*squeeze,
        centre.z + .314 - .104*hook + .105*recoil - .074*drive - .043*squeeze + clearance)
    } else {
      point.set(centre.x + .064*(1-2*hook) + .053*recoil + .053*drive + .71*rake,
        centre.y + .037 + .03*recoil - .049*squeeze,
        centre.z + .17 - .04*hook + .122*recoil - .042*squeeze + clearance)
    }
    const close = .072 + .24*hook - .17*recoil + .39*squeeze
    for (let i = 0; i < digits.length; i += 3) {
      const curl = close * (.84 + i*.022)
      digits[i].rotateZ((6-i)*.022*(1-squeeze))
      digits[i+1].rotateX(-curl)
      digits[i+2].rotateX(-.63*curl)
    }
    direction.set(-.17, wet ? -1 : -.075, wet ? -.56+.32*hook-.26*drive : -1).normalize()
    nail(leg, 2, offset)
    const length = offset.length()
    palm.setFromUnitVectors(offset.normalize(), direction)
    palm.premultiply(rotation.setFromAxisAngle(direction, wet ? .43-.48*drive : .24+.63*hook+2.31*rake))
    end.copy(point).addScaledVector(direction, -length)
  }
}
