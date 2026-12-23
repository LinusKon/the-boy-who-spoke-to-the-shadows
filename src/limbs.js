import {Quaternion, Vector3, MathUtils} from 'three'

const {clamp} = MathUtils

// Work in the sculpt's axes, before the narrow-passage scale. The Blender
// rig has different lengths on the two sides; never mirror a solved limb.
export function limb(named, id, walkBeat, runBeat, claws) {
  const hind = id[0] === 'H', side = id[1], sign = side === 'L' ? -1 : 1
  const bone = name => named[name + '.' + side]
  const upper = bone(hind ? 'Oberschenkel' : 'Oberarm')
  const lower = bone(hind ? 'Schienbein' : 'Unterarm')
  const heel = hind ? bone('Lauf') : null
  const foot = bone(hind ? 'Fessel' : 'Karpus')
  const a = lower.position, b = (heel || foot).position
  const digits = foot.children.flatMap(d => [d, d.children[0], d.children[0].children[0]])
  return {id, hind, sign, walkBeat, runBeat, upper, lower, heel, foot, digits,
    // Points of the claws, each in the frame of its last joint.
    nails: digits.filter((_, i) => i % 3 === 2).map(d => claws.get(d.name)),
    socket: upper.position.clone(), aLen: a.length(), bLen: b.length(),
    u: a.clone().normalize(), v: b.clone().normalize(),
    ankle: hind ? foot.position.clone().normalize() : null, heelLen: foot.position.length(),
    knee: hind ? new Vector3() : null,
    // The middle claw in a planted print. The sound and the flour use it.
    tip: new Vector3(), plant: new Vector3(), slack: new Vector3()}
}

// From the wrist or ankle to the point of one claw, through its knuckles.
export function nail({digits, nails}, k, out) {
  const a = digits[3*k], b = digits[3*k+1], c = digits[3*k+2]
  return out.copy(nails[k]).applyQuaternion(c.quaternion).add(c.position)
    .applyQuaternion(b.quaternion).add(b.position).applyQuaternion(a.quaternion).add(a.position)
}

// Two rigid links to the wrist or hock. Solve in frame space first, then
// convert to local joint rotations. Keep a little bend even at full reach.
export function joints() {
  const ray = new Vector3(), elbow = new Vector3(), temp = new Vector3()
  const distal = new Quaternion(), proximal = new Quaternion()
  return (leg, anchor, end, pole, parent, inverse) => {
    const {aLen, bLen, u, v, upper, lower} = leg
    ray.subVectors(end, anchor)
    const d = clamp(ray.length(), Math.abs(aLen-bLen)+.01, aLen+bLen-.012)
    ray.normalize()
    pole.addScaledVector(ray, -pole.dot(ray)).normalize()
    const along = (aLen*aLen + d*d - bLen*bLen) / (2*d)
    elbow.copy(ray).multiplyScalar(along).addScaledVector(pole, Math.sqrt(aLen*aLen - along*along))
    if (leg.hind) leg.knee.copy(anchor).add(elbow)
    proximal.setFromUnitVectors(u, temp.copy(elbow).normalize())
    distal.setFromUnitVectors(v, ray.multiplyScalar(d).sub(elbow).normalize())
    upper.quaternion.copy(parent).invert().multiply(proximal)
    lower.quaternion.copy(proximal).invert().multiply(distal)
    return inverse.copy(distal).invert()
  }
}
