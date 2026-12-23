import {MathUtils, Vector3} from 'three'

const {smoothstep} = MathUtils
const furred = {Oberarm: 1, Unterarm: 1, Oberschenkel: 1, Schienbein: 1}

// The crawl turns the inside of every upper arm and thigh to the light, and
// the short tufts there were sown on skin three times paler than the hair:
// under the lamp they read as flakes. Dye the hide beneath them, comb the
// tufts long enough to overlap, and sow the bare sides with spare strips
// from deep inside the mane. All of it once, in the neutral sculpt.
export function pelt(body, hair, bones) {
  const pivots = []
  for (const [, parent, x, y, z] of bones) {
    const p = new Vector3(x, y, z)
    pivots.push(parent < 0 ? p : p.add(pivots[parent]))
  }
  const cover = bones.map(([name]) => furred[name.split('.')[0]] || 0)
  const chest = bones.findIndex(([name]) => name === 'Brust')
  // Down each limb, from its joint to the next.
  const along = bones.map(([], i) => {
    const child = cover[i] && bones.findIndex(b => b[1] === i)
    return child > 0 ? new Vector3().subVectors(pivots[child], pivots[i]).normalize() : null
  })
  const bare = (x, y, z) => smoothstep(-z, .42, .66)*(1-smoothstep(y, .4, .6))

  const {position, color, normal, skinIndex, skinWeight} = body.attributes
  const coat = new Float32Array(position.count)
  for (let i = 0; i < position.count; i++) {
    for (let k = 0; k < 4; k++) coat[i] += cover[skinIndex.getComponent(i, k)]*skinWeight.getComponent(i, k)
    coat[i] *= 1-bare(position.getX(i), position.getY(i), position.getZ(i))
    const dye = 1-.33*coat[i]
    color.setXYZ(i, color.getX(i)*dye, color.getY(i)*dye, color.getZ(i)*dye)
  }

  const h = hair.attributes, strips = [], spare = []
  for (let i = 0; i < h.position.count;) {
    let end = i
    while (end+3 < h.position.count && h.uv.getY(end+2) < h.uv.getY(end)-1e-4) end += 2
    const bone = h.skinIndex.getX(i)
    if (cover[bone]) strips.push(i, end)
    else if (bone === chest) spare.push(i, end)
    i = end+2
  }
  const root = new Vector3(), p = new Vector3(), n = new Vector3(), side = new Vector3(), way = new Vector3()
  const middle = (i, out) => out.fromBufferAttribute(h.position, i).add(side.fromBufferAttribute(h.position, i+1)).multiplyScalar(.5)
  const taken = new Set(), cell = .039
  const key = q => Math.round(q.x/cell) + 90*Math.round(q.y/cell) + 8100*Math.round(q.z/cell)
  for (let s = 0; s < strips.length; s += 2) {
    const from = strips[s], to = strips[s+1]
    middle(from, root)
    n.fromBufferAttribute(h.normal, from)
    taken.add(key(root))
    for (let i = from+2; i <= to; i += 2) {
      middle(i, p)
      way.subVectors(p, root)
      const rise = way.dot(n)
      way.addScaledVector(n, -rise).multiplyScalar(.45).addScaledVector(n, -.68*rise)
      for (let k = i; k < i+2; k++) h.position.setXYZ(k,
        h.position.getX(k)+way.x, h.position.getY(k)+way.y, h.position.getZ(k)+way.z)
    }
  }

  // Every second strip of the mane is covered by its neighbours.
  // Visit the hide in a scattered order, so no limb is served last.
  const index = body.index.array, faces = index.length/3
  let donor = 0
  for (let k = 0; k < faces && donor < spare.length-2; k++) {
    const f = 7919*k % faces, v = index[3*f]
    if (coat[v] < .5) continue
    root.fromBufferAttribute(position, v)
    if (taken.has(key(root))) continue
    taken.add(key(root))
    const axis = along[skinIndex.getX(v)]
    if (!axis) continue
    n.fromBufferAttribute(normal, v).normalize()
    way.copy(axis).addScaledVector(n, -axis.dot(n)).normalize()
    const turn = Math.sin(f*1.7)*.34
    side.crossVectors(way, n).normalize()
    way.addScaledVector(side, turn).normalize()
    side.crossVectors(way, n).normalize()
    const from = spare[donor], to = spare[donor+1], length = .1+.025*Math.sin(f)
    donor += 4
    for (let i = from; i <= to; i += 2) {
      const u = (i-from)/(to-from), width = .0105*(1-.7*u*u)
      p.copy(root).addScaledVector(way, length*u).addScaledVector(n, -.005 + .013*u*(1.3-u))
      for (let k = 0; k < 2; k++) {
        const w = k ? width : -width
        h.position.setXYZ(i+k, p.x+w*side.x, p.y+w*side.y, p.z+w*side.z)
        h.normal.setXYZ(i+k, n.x, n.y, n.z)
        h.skinIndex.copyAt(i+k, skinIndex, v)
        h.skinWeight.copyAt(i+k, skinWeight, v)
      }
    }
  }
  // Reuse the two scratch lists. No extra geometry or shadow pass.
  strips.length = spare.length = 0
  brush(h, cover, bones, strips, spare)
  fringe(h, strips, spare)
}

// At the scale of a guard hair the original four-row cuttings change
// direction abruptly. Comb nearby roots along a common whorl, preserving
// a few long, thin, independent ends. The stitched temple curls already
// have their own paths and a separate trailing bone.
function brush(h, cover, bones, anchors, free) {
  const root = new Vector3(), p = new Vector3(), edge = new Vector3(), n = new Vector3()
  const tip = new Vector3(), way = new Vector3(), path = new Vector3()
  const read = i => {
    p.fromBufferAttribute(h.position, i)
    edge.fromBufferAttribute(h.position, i+1).sub(p).multiplyScalar(.5)
    return p.add(edge)
  }
  for (let i = 0; i < h.position.count;) {
    let end = i
    while (end+3 < h.position.count && h.uv.getY(end+2) < h.uv.getY(end)-1e-4) end += 2
    root.copy(read(i))
    tip.copy(read(end)).sub(root)
    n.fromBufferAttribute(h.normal, i)
    const limb = cover[h.skinIndex.getX(i)]
    const joined = h.uv.getY(i)<.99 || h.uv.getY(end)>.01
    const seed = joined ? Math.sin(h.uv.getX(i)*729.3)*.5+.5 : (i*.569841)%1
    const length = tip.length(), coarse = smoothstep(seed,.46,.99)
    const {x,y,z} = root
    if (y<.672 && z<-.23 && (limb || bones[h.skinIndex.getX(i)][0].startsWith('Karpus'))) {
      free.push(i,end)
      i=end+2
      continue
    }
    if (!joined && y>1.434 && z>-.934 && z<-.52) anchors.push(i)
    const wave = Math.sin(x*33+z*17+1.3*Math.sin(y*14))
    const crest = smoothstep(n.y,.12,.87)*smoothstep(y,1.18,1.45)
    const cheek = (1-smoothstep(z,-.96,-.61))*(1-crest)
    const shoulder = limb && z < 0 ? smoothstep(y,.96,1.23) : 0
    const groom = joined || limb ? 0 : .7-.38*coarse
    if (groom) {
      way.set(.22*wave+.34*n.x, -.93+.99*crest, .47+.59*crest-.41*cheek)
      way.normalize().multiplyScalar(length*(.96+.27*coarse))
      tip.lerp(way,groom)
    }
    // Use the old colour buffer for layer, gloss and compliance. Loose
    // wet ends swing furthest. Keep them clear of both eyes and the paws.
    const loose = limb || joined ? 0 : smoothstep(length,.062,.29)*smoothstep(z,-1.05,-.76)
    // Sparse wrist hairs narrow to wisps instead of showing a chopped
    // ribbon on the bare palm. Keep the long, overlapping thigh coat.
    const wrist = limb ? smoothstep(-z,.39,.72)*(1-smoothstep(y,.42,.69)) : 0
    const width = joined ? 1 : ((limb ? .66 : 1.02)-.408*coarse)*(1-.79*wrist)
    const crown = groom && end-i<=10 ? smoothstep(y,1.325,1.483) : 0
    for (let k = i; k <= end; k += 2) {
      const t = 1-h.uv.getY(k), arc = t*(1-t)
      read(k)
      if (groom) {
        path.copy(root).addScaledVector(tip,t).addScaledVector(n,arc*length*(.33+.34*coarse))
        path.x += arc*length*.27*wave
        // Lay the bend over the mantle, not through it. At the crown
        // the original volume casts the shadow under these longer locks.
        p.lerp(path,.81)
        p.addScaledVector(n,(.046*t+.055*arc)*(.68+.42*coarse))
        p.y -= crown*.62*Math.max(0,p.y-root.y)
      } else if (shoulder) {
        // The longer ruff runs off the deltoid onto the bare forearm.
        // Sweep it out first so the fringe is free when the arm bends.
        p.addScaledVector(n,shoulder*(.038*t+.102*arc))
        p.x += shoulder*(.033*Math.sign(x)*t+.016*wave*arc)
        p.y -= shoulder*t*t*(.072+.105*seed)
      }
      edge.multiplyScalar(width*(1-.57*t*t-.21*crown*t))
      for (let j = k; j <= k+1; j++) {
        const sign = j === k ? -1 : 1
        h.position.setXYZ(j,p.x+sign*edge.x,p.y+sign*edge.y,p.z+sign*edge.z)
        const layer = Math.min(1,(limb || joined ? .44 : .32)+6.58*h.color.getX(j)+.18*coarse)
        h.color.setXYZ(j,layer,coarse,t*t*loose*(.75+.25*coarse))
      }
    }
    i = end+2
  }
}

// The original scalp has only three spans per tuft: enough for the coat,
// but the silhouette reads as a row of acute angles against the sky. Use
// the short strips from the bare wrist in pairs or threes, joined at their
// end rows. Each new arc follows a real scalp root, all the way to the tip.
function fringe(h, anchors, strips) {
  const {position,normal,skinIndex,skinWeight,uv,color} = h
  const root = new Vector3(), edge = new Vector3()
  for (let i = 0; i < strips.length;) {
    const pieces = strips.length-i === 8 ? 2 : Math.min(3,(strips.length-i)/2)
    const index = anchors[Math.floor((i*.754878 % 1)*anchors.length)]
    root.fromBufferAttribute(position,index).add(edge.fromBufferAttribute(position,index+1)).multiplyScalar(.5)
    const seed = i*.479267 % 1, phase = i*2.39996
    const twist = Math.sin(root.x*23+9*root.z)+.41*Math.cos(phase)
    const reach = .17+.205*seed, lift = .027+.051*(i*.34137 % 1)
    const rake = .36*twist+2.42*root.x, w = .0013+.0036*(1-seed)
    for (let piece = 0; piece < pieces; piece++) {
      const first = strips[i++], last = strips[i++]
      for (let k = first; k <= last; k+=2) {
        const t = (piece+(k-first)/(last-first))/pieces, arch = 4*t*(1-t)
        const x = root.x+t*reach*rake+arch*.025*twist
        const y = root.y-.015+arch*lift+t*t*(.054-.34*Math.abs(root.x))
        const z = root.z+reach*t
        edge.set(1,.13*Math.sin(phase+5*t),-rake).normalize().multiplyScalar(w*(1-.96*t*t))
        for (let j = 0; j < 2; j++) {
          const sign = 2*j-1, v = k+j
          position.setXYZ(v,x+sign*edge.x,y+sign*edge.y,z+sign*edge.z)
          normal.copyAt(v,normal,index)
          skinIndex.copyAt(v,skinIndex,index)
          skinWeight.copyAt(v,skinWeight,index)
          uv.setXY(v,uv.getX(index+j),1-t)
          color.setXYZ(v,.61+.39*seed,.51+.49*seed,t*t*(.41+.39*seed))
        }
      }
    }
  }
}
