import * as THREE from 'three'

const {smoothstep, lerp} = THREE.MathUtils

// Socket centres in the fully bared sculpt, millimetres. The arc is not
// symmetric: the muzzle winds left and the lower jaw sits behind the bite.
// x, y, z, width, depth, exposed length, tip lean, hook, edge width, chip.
const upper = [
  [-68,1042,-1198, 22,24,62, -4,17,.13, .06],
  [-54,1020,-1226, 15,16,26,  4, 6,.48,-.18],
  [-39,1011,-1243, 17,15,31,  3, 7,.22, .09],
  [-22,1007,-1253, 18,15,24,  1, 5,.74, .35],
  [ -3,1006,-1258, 20,16,32, -4, 7,.46,-.22],
  [ 16,1008,-1255, 17,15,29, -3, 6,.29, .05],
  [ 32,1012,-1245, 15,14,22, -1, 5,.58,-.39],
  [ 47,1020,-1229, 18,18,35, -6, 9,.21, .08],
  [ 63,1042,-1199, 24,26,67,  7,20,.11,-.04]
]
const lower = [
  [-55, 999,-1209, 22,20,38, -5, 9,.22,-.10],
  [-35, 999,-1217, 17,14,27,  4, 6,.40, .18],
  [-19, 998,-1218, 13,13,19,  4, 4,.68,-.12],
  [ -3,1000,-1216, 17,14,25, -2, 4,.61,-.31],
  [ 15,1000,-1214, 17,15,27,  3, 5,.42, .14],
  [ 38,1000,-1207, 21,19,39,  6, 8,.16,-.04]
]

// The original low-poly crowns are part of the continuous skin. Fold that
// relief back into a scalloped gum ridge in the grin target only. Return a
// tissue weight to remove the old painted enamel, including across UV cuts.
export function gumRidge(delta, i, x, y, z, bottom) {
  if (z > -1.158 || y < .947 || y > 1.069) return 0
  const arch = Math.abs(x)
  const front = 1 - smoothstep(z, -1.178, -1.158)
  const inner = bottom
    ? smoothstep(z, -1.245, -1.227) * (1-smoothstep(arch, .065, .082))
    : smoothstep(z, -1.28 + 6*arch*arch, -1.267 + 6*arch*arch) * (1-smoothstep(arch, .08, .093))
  const ridge = bottom ? 1.001 + .13*(z+1.22) : 1.005 + 4.7*x*x
  const height = bottom ? y - ridge : ridge - y
  const socket = front * inner * smoothstep(height, -.023, -.006)
  const fold = Math.max(0, height) * socket * .96
  if (bottom && socket) {
    // The left socket protrudes past the lip in profile. Roll its edge
    // back into the saddle rather than scaling the entire mouth floor.
    const roll = smoothstep(-x,.041,.061) * smoothstep(height,0,.009) * socket
    delta[3*i+2] += Math.round(roll*.012*262144)/262144
  }
  delta[3*i+1] += Math.round((bottom ? -fold : fold)*262144)/262144
  return socket
}

// A swollen cuff, a recessed neck, then a faceted, worn cutting edge.
// The two near-coplanar rings at the end form the bevel around a fracture.
const rings = [-.34,-.13,-.05,0,.035,.065,.12,.21,.36,.55,.71,.83,.92,.973,1,1.012]
const sides = 24

export function dentition(head, jaw) {
  const count = sides*rings.length*(upper.length+lower.length)
  const p = new THREE.BufferAttribute(new Float32Array(count*3),3)
  const shift = new THREE.BufferAttribute(new Float32Array(count*3),3)
  const colour = new THREE.BufferAttribute(new Uint16Array(count*3),3,true)
  const uv = new THREE.BufferAttribute(new Float32Array(count*2),2)
  const fissure = new THREE.BufferAttribute(new Int8Array(count*2),2,true)
  const joints = new THREE.BufferAttribute(new Uint8Array(count*4),4)
  const weights = new THREE.BufferAttribute(new Uint8Array(count*4),4,true)
  const indices = new Uint16Array((upper.length+lower.length)*((rings.length-1)*2*sides+sides-2)*3)
  let vertex = 0, offset = 0
  function crown([x,y,z,width,depth,length,lean,hook,edge,chip], bottom) {
    const sign = bottom ? 1 : -1
    const seed = x*.79 + length
    const angle = x*.012 + .21*Math.sin(seed)
    const ca = Math.cos(angle), sa = Math.sin(angle)
    // Rigid translation from the closed socket. The tooth can never squash
    // along with the lips as they roll across it.
    const dx = bottom ? -10 : x*.06, dy = bottom ? 27 : 20, dz = bottom ? -27 : -57
    const base = vertex
    for (const t of rings) {
      const h = Math.max(t,0)
      const wear = smoothstep(h,.68,1)
      const rim = 1 - smoothstep(h,1,1.012)*.58
      const bulge = 1 + .09*Math.sin(5*h) - .18*(1-smoothstep(h,.03,.29))
      const radius = t < .035 ? 1.04 - 4.3*(t+.065)**2 : bulge*(1-(1-edge)*h**1.7)*rim
      for (let j=0; j<sides; j++,vertex++) {
        const a = j*Math.PI*2/sides
        const u = Math.cos(a), v = Math.sin(a)
        const flute = Math.sin(6*a+seed+.48*h) + .45*Math.cos(9*a-seed)
        const groove = 1 + .036*flute + .04*Math.sin(a+seed)
        const notch = Math.max(0, (Math.sign(chip)*u + .26*v - .29)*1.5)
        // Start a deep spall further down the face so successive rings
        // never fold back on each other on the broken side.
        const cut = smoothstep(h,.24,1)*Math.abs(chip)*notch + wear*(.044*u*Math.sin(seed) + .018*flute)
        const cuff = (1-smoothstep(h,.07,.41))*(.052*Math.sin(2*a+seed) - .036*v*v)
        const lateral = width*.5*radius*groove*u*(1+(.15+edge*.4)*v*v)
        const face = depth*.5*radius*groove*v*(1-.37*wear)*(1+.42*edge*u*u)
        const px = x + ca*lateral - sa*face + lean*h*h
        const py = y + sign*length*(t + cuff - cut)
        const pz = z + sa*lateral + ca*face + hook*h*h - 2.3*Math.sin(Math.PI*h)
        p.setXYZ(vertex, (px-dx)*.001,(py-dy)*.001,(pz-dz)*.001)
        shift.setXYZ(vertex, dx*.001,dy*.001,dz*.001)
        joints.setX(vertex, bottom ? jaw : head)
        weights.setX(vertex, 1)
        uv.setXY(vertex, .031*seed + .052*u + .009*v + .004*h*h, .13*h + .071*seed)
        if (Math.abs(chip) > .19) fissure.setXY(vertex, .67*u - Math.sign(chip)*.19 + .14*(1-h), Math.min(h,1))
        if (t < .035) {
          const wet = t === 0 ? .27 : .64 + .13*flute
          colour.setXYZ(vertex, .118*wet,.026*wet,.033*wet)
        } else {
          const stain = smoothstep(h+.079*flute,.035,.69+.16*Math.sin(seed))
          const edgeLight = .085*wear - .23*wear*notch
          const shade = (.79+.168*Math.sin(seed)+.124*flute)*(.45+.55*stain)
          colour.setXYZ(vertex, shade*(lerp(.31,.79,stain)+edgeLight),
            shade*(lerp(.099,.64,stain)+edgeLight),shade*(lerp(.033,.402,stain)+edgeLight*1.53))
        }
        if (vertex < base+sides) continue
        const next = vertex + (j === sides-1 ? 1-sides : 1)
        const a0 = bottom ? next : vertex, b0 = bottom ? vertex : next
        indices[offset++] = a0-sides; indices[offset++] = b0-sides; indices[offset++] = a0
        indices[offset++] = b0-sides; indices[offset++] = b0; indices[offset++] = a0
      }
    }
    const end = vertex-sides
    for (let j=1;j<sides-1;j++) {
      indices[offset++] = end
      indices[offset++] = end+j+(bottom ? 1 : 0)
      indices[offset++] = end+j+(bottom ? 0 : 1)
    }
  }
  for (const tooth of upper) crown(tooth,false)
  for (const tooth of lower) crown(tooth,true)
  const geo = new THREE.BufferGeometry()
  geo.setIndex(new THREE.BufferAttribute(indices,1))
  geo.setAttribute('position',p)
  geo.setAttribute('color',colour)
  geo.setAttribute('uv',uv)
  geo.setAttribute('fissure',fissure)
  geo.setAttribute('skinIndex',joints)
  geo.setAttribute('skinWeight',weights)
  geo.computeVertexNormals()
  geo.morphTargetsRelative = true
  geo.morphAttributes.position = [shift]
  return geo
}
