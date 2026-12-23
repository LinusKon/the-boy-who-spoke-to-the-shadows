import {BufferAttribute, BufferGeometry, Vector3} from 'three'

// The authored fingertip and its claw are two closed, decimated solids that
// simply pass through each other: up close their cut is a paper-thin zigzag.
// Round the finger skin once, then roll a fleshy nail fold over that cut.
// The hind claws lie on top of their toes, with no closed cut to cover.
// Everything happens in bind space at load; bones, poses and the claw points
// that touch wood stay exactly where they are.

const digits = /^(Finger|Zehe)\./

function influences(geo) {
  const {skinIndex, skinWeight} = geo.attributes
  return (out, i, amount) => {
    for (let k = 0; k < 4; k++) {
      const w = skinWeight.array[4*i+k]*amount
      if (!w) continue
      const bone = skinIndex.array[4*i+k], slot = out.findIndex(e => e[0] === bone)
      if (slot < 0) out.push([bone,w]); else out[slot][1] += w
    }
  }
}

// Four strongest bones, renormalised to exactly 255 so that a new vertex
// never shrinks towards the origin of the rig.
function pack(list, index, weight, i) {
  list.sort((a,b) => b[1]-a[1]).splice(4)
  const sum = list.reduce((s,e) => s+e[1],0)
  let rest = 255
  for (let k = list.length-1; k >= 0; k--) {
    const w = k ? Math.round(255*list[k][1]/sum) : rest
    index[4*i+k] = list[k][0]
    weight[4*i+k] = w
    rest -= w
  }
}

function extend(geo, extra, triangles) {
  const count = geo.attributes.position.count
  for (const [key,a] of Object.entries(geo.attributes)) {
    const array = new a.array.constructor((count+extra)*a.itemSize)
    array.set(a.array)
    geo.setAttribute(key, new BufferAttribute(array, a.itemSize, a.normalized))
  }
  const index = new (count+extra < 65536 ? Uint16Array : Uint32Array)(triangles)
  return {count, index}
}

// One curved split of every edge inside the mask. A neighbouring triangle
// with only one or two split edges is cut to match, so there is no T-joint
// that could open as the finger bends.
function refine(geo, inside) {
  const {position:{array:p}, normal:{array:n}} = geo.attributes
  const old = geo.index.array, middle = new Map(), pairs = []
  const split = (a,b) => {
    if (!inside[a] || !inside[b]) return -1
    const key = a < b ? a*65536+b : b*65536+a
    if (!middle.has(key)) {middle.set(key,p.length/3+pairs.length); pairs.push([a,b])}
    return middle.get(key)
  }
  const faces = []
  for (let i = 0; i < old.length; i += 3) {
    let a = old[i], b = old[i+1], c = old[i+2]
    let ab = split(a,b), bc = split(b,c), ca = split(c,a)
    const cuts = (ab >= 0)+(bc >= 0)+(ca >= 0)
    if (cuts === 3) faces.push(a,ab,ca, ab,b,bc, ca,bc,c, ab,bc,ca)
    else if (!cuts) faces.push(a,b,c)
    else {
      while (cuts === 1 ? ab < 0 : ca >= 0) [a,b,c,ab,bc,ca] = [b,c,a,bc,ca,ab]
      if (cuts === 1) faces.push(a,ab,c, ab,b,c)
      else faces.push(ab,b,bc, a,ab,bc, a,bc,c)
    }
  }
  const blend = influences(geo)
  const {count, index} = extend(geo, pairs.length, faces.length)
  index.set(faces)
  geo.setIndex(new BufferAttribute(index,1))
  const {position, normal, skinIndex, skinWeight, ...rest} = geo.attributes
  pairs.forEach(([a,b],k) => {
    const i = count+k
    let da = 0, db = 0
    for (let c = 0; c < 3; c++) {
      const d = p[3*b+c]-p[3*a+c]
      da += d*n[3*a+c]/127; db += d*n[3*b+c]/127
    }
    for (let c = 0; c < 3; c++) {
      position.array[3*i+c] = .5*(p[3*a+c]+p[3*b+c]) + .125*(db*n[3*b+c]-da*n[3*a+c])/127
    }
    const x = n[3*a]+n[3*b], y = n[3*a+1]+n[3*b+1], z = n[3*a+2]+n[3*b+2]
    const l = 127/(Math.hypot(x,y,z) || 1)
    normal.array.set([x*l,y*l,z*l].map(Math.round),3*i)
    for (const {array,itemSize} of Object.values(rest)) for (let c = 0; c < itemSize; c++) {
      array[itemSize*i+c] = .5*(array[itemSize*a+c]+array[itemSize*b+c])
    }
    const bones = []
    blend(bones,a,1); blend(bones,b,1)
    pack(bones,skinIndex.array,skinWeight.array,i)
  })
}

// Nearest point on a joint chain, returned as arc length and radial offset.
function along(chain, p, out) {
  let best = Infinity, length = 0, arc = 0
  for (let i = 1; i < chain.length; i++) {
    const a = chain[i-1], b = chain[i]
    const dx = b.x-a.x, dy = b.y-a.y, dz = b.z-a.z, l2 = dx*dx+dy*dy+dz*dz
    const t = Math.min(1,Math.max(0,((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/l2))
    const x = p.x-a.x-t*dx, y = p.y-a.y-t*dy, z = p.z-a.z-t*dz, d2 = x*x+y*y+z*z
    const l = Math.sqrt(l2)
    if (d2 < best) {best = d2; arc = length+t*l; out.set(x,y,z)}
    length += l
  }
  return arc/length
}

const sides = 24, rows = 40, pitch = .0025, low = -5

// Outermost radius of a surface around the claw's axis, on a grid of angle
// and height. Rasterise each triangle rather than cast a ray at all of them.
function contour(geo, faces, frame) {
  const {origin, axis, up, side} = frame
  const index = geo.index.array, p = geo.attributes.position
  const radius = new Float32Array(sides*rows), source = new Array(sides*rows)
  const v = new Vector3(), h = [0,0,0], x = [0,0,0], y = [0,0,0]
  for (const f of faces) {
    for (let k = 0; k < 3; k++) {
      v.fromBufferAttribute(p,index[f+k]).sub(origin)
      h[k] = v.dot(axis)/pitch-low; x[k] = v.dot(up); y[k] = v.dot(side)
    }
    const from = Math.max(0,Math.ceil(Math.min(...h))), to = Math.min(rows-1,Math.floor(Math.max(...h)))
    for (let r = from; r <= to; r++) for (let j = 0; j < sides; j++) {
      const a = j*2*Math.PI/sides, c = Math.cos(a), s = Math.sin(a)
      const q0 = x[0]*s-y[0]*c, q1 = x[1]*s-y[1]*c-q0, q2 = x[2]*s-y[2]*c-q0
      const h1 = h[1]-h[0], h2 = h[2]-h[0], det = h1*q2-h2*q1
      if (!det) continue
      const b1 = ((r-h[0])*q2+h2*q0)/det, b2 = (-h1*q0-(r-h[0])*q1)/det
      if (b1 < -1e-5 || b2 < -1e-5 || b1+b2 > 1.00001) continue
      const b0 = 1-b1-b2
      const d = c*(b0*x[0]+b1*x[1]+b2*x[2])+s*(b0*y[0]+b1*y[1]+b2*y[2])
      if (d <= radius[r*sides+j]) continue
      radius[r*sides+j] = d
      source[r*sides+j] = [f,b0,b1,b2]
    }
  }
  return {radius, source}
}

function soften(ring, passes) {
  while (passes--) {
    const old = ring.slice()
    for (let j = 0; j < sides; j++) ring[j] = .25*old[(j+sides-1)%sides]+.5*old[j]+.25*old[(j+1)%sides]
  }
}

// From buried under the skin, over a swollen crest, round the lip and down
// into the groove. Offsets in metres; [quarter turn, tone] past the crest.
const swell = [[-.0125,-.0012,1],[-.0085,.0002,1],[-.005,.001,1.06],[-.002,.0015,1.1]]
const lip = [[0,1.06],[.38,.9],[.68,.62],[.92,.3],[1.03,.07]]
const loops = swell.length+lip.length

function fold(body, horn, claw, skin, bone, first) {
  const {frame} = claw
  const flesh = contour(body,skin,frame), nail = contour(horn,claw.faces,frame)
  const sample = (grid,j,t) => {
    const r = Math.min(rows-1.001,Math.max(0,t/pitch-low)), k = Math.floor(r), f = r-k
    return grid[k*sides+j]*(1-f)+grid[(k+1)*sides+j]*f
  }
  const cut = new Float32Array(sides)
  for (let j = 0; j < sides; j++) {
    let k = rows-2
    while (k > 0 && !(flesh.radius[k*sides+j] > nail.radius[k*sides+j] && nail.radius[k*sides+j])) k--
    const a = flesh.radius[k*sides+j]-nail.radius[k*sides+j]
    const b = nail.radius[(k+1)*sides+j]-flesh.radius[(k+1)*sides+j]
    cut[j] = (k+low+(flesh.radius[(k+1)*sides+j] ? a/(a+b) : .3))*pitch
  }
  const raw = cut.slice()
  soften(cut,3)
  for (let j = 0; j < sides; j++) cut[j] = Math.max(cut[j],raw[j]-.0012)+.0006
  soften(cut,1)
  claw.cut = cut

  const {position, normal, color, uv, skinIndex, skinWeight} = body.attributes
  const blend = influences(body), index = body.index.array
  const p = new Vector3(), dir = new Vector3(), n = new Vector3()
  const depth = new Float32Array(sides), rim = new Float32Array(sides), donor = []
  for (let l = 0; l < loops; l++) {
    const back = swell[l], tip = lip[l-swell.length]
    for (let j = 0; j < sides; j++) {
      const t = cut[j]+(back ? back[0] : -.001)
      const core = sample(nail.radius,j,t)
      depth[j] = Math.max(0,sample(flesh.radius,j,t)-core)
      const k = Math.min(rows-1,Math.max(0,Math.round(t/pitch)-low))
      donor[j] = flesh.source[k*sides+j] || flesh.source[Math.max(0,k-2)*sides+j] || donor[j]
    }
    if (l <= swell.length) {
      const peak = depth.slice()
      soften(depth,2)
      for (let j = 0; j < sides; j++) rim[j] = Math.max(depth[j],peak[j]-.0008)
      soften(rim,1)
    }
    for (let j = 0; j < sides; j++) {
      const i = first+l*sides+j, a = j*2*Math.PI/sides
      let t = cut[j], r = 0
      if (back) {
        t += back[0]
        r = sample(nail.radius,j,t)+rim[j]+back[1]
      } else {
        const turn = Math.min(1,tip[0])*Math.PI/2
        t += (.0011+.24*rim[j])*Math.sin(turn)+Math.max(0,tip[0]-1)*.02
        r = sample(nail.radius,j,t)+(rim[j]+.0014)*Math.cos(turn)-Math.max(0,tip[0]-1)*.03
      }
      dir.copy(frame.up).multiplyScalar(Math.cos(a)).addScaledVector(frame.side,Math.sin(a))
      p.copy(frame.origin).addScaledVector(frame.axis,t).addScaledVector(dir,r)
      position.setXYZ(i,p.x,p.y,p.z)
      const from = donor[j] || donor.find(Boolean), v = [0,1,2].map(k => index[from[0]+k])
      const mix = (array,size,c) => from[1]*array[size*v[0]+c]+from[2]*array[size*v[1]+c]+from[3]*array[size*v[2]+c]
      for (let c = 0; c < 2; c++) uv.array[2*i+c] = mix(uv.array,2,c)
      const tone = back ? back[2] : tip[1], raw = back ? l/swell.length : 1
      const shade = [tone*(1+.05*raw),tone*(1-.15*raw),tone*(1-.13*raw)]
      for (let c = 0; c < 3; c++) color.array[3*i+c] = Math.min(65535,mix(color.array,3,c)*shade[c])
      if (l) normal.array.set([0,0,0],3*i)
      else {
        n.set(mix(normal.array,3,0),mix(normal.array,3,1),mix(normal.array,3,2)).setLength(127)
        normal.array.set([n.x,n.y,n.z].map(Math.round),3*i)
      }
      const bones = []
      if (l < 2) v.forEach((q,k) => blend(bones,q,Math.max(0,from[k+1])))
      else bones.push([bone,1])
      pack(bones,skinIndex.array,skinWeight.array,i)
    }
  }
}

// Height of the cut at the angle of a point relative to the claw's axis.
function edge(cut, p, {up,side}) {
  const turn = (Math.atan2(p.dot(side),p.dot(up))/(2*Math.PI)+1)*sides, j = Math.floor(turn)
  return cut[j%sides]+(turn-j)*(cut[(j+1)%sides]-cut[j%sides])
}

function ringFaces(first) {
  const out = []
  for (let l = 0; l < loops-1; l++) for (let j = 0; j < sides; j++) {
    const a = first+l*sides+j, b = first+l*sides+(j+1)%sides
    out.push(a,b,a+sides, b,b+sides,a+sides)
  }
  return out
}

export function dressHands(body, horn, bones) {
  const pivots = []
  for (const [,parent,x,y,z] of bones) {
    const p = new Vector3(x,y,z)
    pivots.push(parent < 0 ? p : p.add(pivots[parent]))
  }
  const names = bones.map(b => b[0]), finger = names.map(n => n.startsWith('Finger.')), digit = names.map(n => digits.test(n))
  const share = (geo,set) => {
    const {skinIndex:{array:b}, skinWeight:{array:w}, position:{count}} = geo.attributes
    return Float32Array.from({length:count},(_,i) => {
      let s = 0
      for (let k = 0; k < 4; k++) if (set[b[4*i+k]]) s += w[4*i+k]/255
      return s
    })
  }
  refine(body,share(body,finger).map(w => +(w > .12)))
  refine(horn,share(horn,finger))

  const claws = new Map()
  names.forEach((name,bone) => {if (digits.test(name) && name.includes('.C.')) claws.set(bone,{bone,faces:[],list:[]})})
  const root = horn.attributes.skinIndex.array, p = new Vector3(), q = new Vector3()
  for (let i = 0; i < horn.attributes.position.count; i++) claws.get(root[4*i]).list.push(i)
  horn.index.array.forEach((v,i) => {if (i%3 === 0) claws.get(root[4*v]).faces.push(i)})

  // Exported claw vertices run from root to point. Average short spans of
  // them for the centre line; its last point is the untouched claw tip.
  for (const claw of claws.values()) {
    const ordered = claw.list.slice(0,129), chain = []
    for (let i = 0; i < 128; i += 16) {
      const c = new Vector3()
      for (let k = 0; k < 16; k++) c.add(p.fromBufferAttribute(horn.attributes.position,ordered[i+k]))
      chain.push(c.divideScalar(16))
    }
    chain.push(new Vector3().fromBufferAttribute(horn.attributes.position,ordered[128]))
    const axis = new Vector3().subVectors(chain[2],chain[0]).normalize()
    const up = new Vector3(0,0,-1).addScaledVector(axis,axis.z).normalize()
    claw.chain = chain
    claw.frame = {origin:chain[0].clone(),axis,up,side:new Vector3().crossVectors(axis,up)}
  }

  const nails = [...claws.values()].filter(c => finger[c.bone])
  const near = new Map(nails.map(c => [c.bone,[]]))
  {
    const {skinIndex:{array:b}, skinWeight:{array:w}} = body.attributes, index = body.index.array
    for (let i = 0; i < index.length; i += 3) for (let k = 0; k < 12; k++) {
      const v = 4*index[i+(k>>2)]+(k&3), list = w[v] > 20 && near.get(b[v])
      if (list && list.at(-1) !== i) list.push(i)
    }
  }
  const old = body.index.array, faces = []
  const {count, index} = extend(body,nails.length*loops*sides,old.length+nails.length*(loops-1)*sides*6)
  let first = count
  for (const claw of nails) {
    fold(body,horn,claw,near.get(claw.bone),claw.bone,first)
    faces.push(...ringFaces(first))
    first += loops*sides
  }
  index.set(old); index.set(faces,old.length)
  // Draw corners of the old cut back under the fold that now covers it.
  for (const {bone,frame,cut} of nails) {
    const {position} = body.attributes
    for (const i of new Set(near.get(bone).flatMap(f => [old[f],old[f+1],old[f+2]]))) {
      p.fromBufferAttribute(position,i).sub(frame.origin)
      const over = p.dot(frame.axis)-edge(cut,p,frame)+.0012
      if (over <= 0 || Math.hypot(p.dot(frame.up),p.dot(frame.side)) > .06) continue
      p.addScaledVector(frame.axis,-over).add(frame.origin)
      position.setXYZ(i,p.x,p.y,p.z)
    }
  }
  body.setIndex(new BufferAttribute(index,1))
  smoothFolds(body,faces,count)

  // Height above the joints, plus a back-of-the-hand direction that fades
  // into the palm: enough to crease each knuckle at its own hinge.
  const joints = new Map()
  names.forEach((name,c) => {
    if (!claws.has(c)) return
    const b = bones[c][1], a = bones[b][1], {chain} = claws.get(c)
    const line = [pivots[a],pivots[b],pivots[c],chain[4]]
    const bend = i => new Vector3().subVectors(line[i],line[i-1]).normalize()
      .add(q.subVectors(line[i+1],line[i]).normalize()).normalize()
    const axis = new Vector3().subVectors(line[2],line[0]).normalize()
    const up = new Vector3(0,name[0] === 'Z' ? 1 : 0,name[0] === 'Z' ? 0 : -1)
    up.addScaledVector(axis,-up.dot(axis)).normalize()
    const entry = {line,mid:bend(1),end:bend(2),up,side:new Vector3().crossVectors(axis,up)}
    for (const id of [a,b,c]) joints.set(id,entry)
  })
  const shareAll = share(body,digit), {position,skinIndex,skinWeight} = body.attributes
  const hinge = new BufferAttribute(new Int16Array(4*position.count),4,true)
  for (let i = 0; i < position.count; i++) {
    if (!shareAll[i]) continue
    let best = 0, id = -1
    for (let k = 0; k < 4; k++) {
      const b = skinIndex.array[4*i+k], w = skinWeight.array[4*i+k]
      if (w > best && joints.has(b)) {best = w; id = b}
    }
    const {line,mid,end,up,side} = joints.get(id)
    p.fromBufferAttribute(position,i)
    along(line,p,q)
    const l = Math.hypot(q.dot(up),q.dot(side)) || 1
    const clip = v => Math.max(-1,Math.min(1,v))
    hinge.setXYZW(i,clip(4*(mid.dot(p)-mid.dot(line[1]))),clip(4*(end.dot(p)-end.dot(line[2]))),
      shareAll[i]*q.dot(up)/l,shareAll[i]*q.dot(side)/l)
  }
  body.setAttribute('digit',hinge)

  const horny = new BufferAttribute(new Int16Array(4*horn.attributes.position.count),4,true)
  for (const {list,chain,frame,cut} of claws.values()) for (const i of list) {
    p.fromBufferAttribute(horn.attributes.position,i)
    const t = along(chain,p,q)
    const x = q.dot(frame.up), y = q.dot(frame.side), l = Math.hypot(x,y) || 1
    if (!cut) {
      horny.setXYZW(i,t,x/l,y/l,Math.min(1,1.3*(t-.05)))
      continue
    }
    p.sub(frame.origin)
    const exposed = p.dot(frame.axis)-edge(cut,p,frame)
    horny.setXYZW(i,t,x/l,y/l,Math.max(-1,Math.min(1,exposed*12)))
    // The little finger's root used to break through the skin behind it.
    const sunk = Math.min(1,Math.max(0,-exposed-.003)/.008)*.42
    if (sunk) horn.attributes.position.setXYZ(i,
      ...p.fromBufferAttribute(horn.attributes.position,i).addScaledVector(q,-sunk).toArray())
  }
  horn.setAttribute('claw',horny)

  // The point of every claw, in the frame of its own joint.
  return new Map([...claws.values()].map(({bone,chain}) => [names[bone],chain.at(-1).clone().sub(pivots[bone])]))
}

// Only the new collars need normals; the first loop keeps the normal of the
// skin it leaves, so the join has no lighting seam.
function smoothFolds(body, faces, count) {
  const {position, normal} = body.attributes
  const patch = new BufferGeometry()
  patch.setAttribute('position',new BufferAttribute(position.array.subarray(3*count),3))
  patch.setIndex(faces.map(i => i-count))
  patch.computeVertexNormals()
  const n = patch.attributes.normal
  for (let i = 0; i < n.count; i++) {
    if (i%(loops*sides) < sides) continue
    normal.array.set([n.getX(i),n.getY(i),n.getZ(i)].map(v => Math.round(127*v)),3*(count+i))
  }
}
