// Ride queue lines, stanchions, and articulated guests queuing, boarding,
// and roaming Everland's plazas & attraction stations (inspired by jamsil/ride-guests.js).

export function createRideGuests(T, scene, heightAt) {
  const { sin, cos, PI, min, max, abs, atan2 } = Math
  const group = new T.Group()
  group.name = '어트랙션 대기열 · 관람객'
  scene.add(group)

  const mat = new T.MeshLambertMaterial()
  const body = new T.InstancedMesh(new T.BoxGeometry(), mat, 5200)
  const round = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), mat, 2200)
  const layers = [body, round]
  const M = T.Matrix4, basis = new M(), pose = new M()
  const col = new T.Color(), v = new T.Vector3(), part = new T.Object3D()
  let density = 1, detail = true, elapsed = 0
  const startColors = new Map()
  const shirts = [0xf2c147, 0xd95561, 0xf9efd7, 0x6ab4eb, 0xa27ecd, 0x4f78b8, 0xe89249, 0x62b898, 0xf082a8, 0x3b8c7a]
  const pants = [0x46639b, 0x334054, 0xa78168, 0x41516b, 0x4e475b]
  const hair = [0x281e28, 0x3a2729, 0x63372b, 0x1f2130, 0x251d1b, 0x342729]
  const skin = [0xe3a47b, 0xffcc99, 0xffdab4, 0xd7906f, 0xebbb99]

  for (const layer of layers) {
    layer.frustumCulled = false
    layer.receiveShadow = true
    layer.instanceMatrix.setUsage(T.DynamicDrawUsage)
    layer.count = 0
    group.add(layer)
  }

  // Static zig-zag queue stanchions & handrails at the 6 attraction stations!
  const queues = [
    { name: '티익스프레스 대기줄', x: -42, z: 185, rows: 3, span: 18, dir: 0, col: 0x8a5c38 },
    { name: '썬더폴스 대기줄', x: -431, z: -176, rows: 3, span: 12, dir: PI / 2, col: 0x7c5234 },
    { name: '콜럼버스 대기줄', x: -216, z: -84, rows: 3, span: 13, dir: .42, col: 0x3b4d5e },
    { name: '우주관람차 대기줄', x: -361, z: -58, rows: 2, span: 12, dir: .38, col: 0x2e6496 },
    { name: '로얄 캐로셀 대기줄', x: -339, z: 32, rows: 2, span: 10, dir: -.2, col: 0xc9963b },
    { name: '스카이크루즈 대기줄', x: -100, z: -164, rows: 2, span: 11, dir: -.7, col: 0x2a699e }
  ]

  const railParts = []
  const queuePaths = []
  for (const q of queues) {
    const ca = cos(q.dir), sa = sin(q.dir)
    const toWorld = (lx, lz) => {
      const wx = q.x + lx * ca + lz * sa, wz = q.z - lx * sa + lz * ca
      return [wx, heightAt(wx, wz), wz]
    }
    const pts = []
    for (let r = 0; r <= q.rows; r++) {
      const lz = r * 1.45
      // Rail posts & horizontal bars
      const steps = Math.max(3, Math.round(q.span / 2.2))
      for (let s = 0; s <= steps; s++) {
        const lx = (s / steps - .5) * q.span
        const [wx, wy, wz] = toWorld(lx, lz)
        railParts.push([wx, wy + .48, wz, .08, .96, .08, q.dir, q.col])
      }
      const [cx, cy, cz] = toWorld(0, lz)
      railParts.push([cx, cy + .92, cz, q.span, .07, .07, q.dir, 0xf5efe2])
      railParts.push([cx, cy + .52, cz, q.span, .05, .05, q.dir, q.col])
      if (r < q.rows) {
        const lMid = lz + .725
        const a = toWorld((r % 2 ? .46 : -.46) * q.span, lMid)
        const b = toWorld((r % 2 ? -.46 : .46) * q.span, lMid)
        pts.push(new T.Vector3(...a), new T.Vector3(...b))
      }
    }
    const curve = new T.CatmullRomCurve3(pts)
    queuePaths.push({ curve, length: curve.getLength(), dir: q.dir, center: new T.Vector3(q.x, heightAt(q.x, q.z), q.z) })
  }

  const railMesh = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshLambertMaterial(), railParts.length)
  railParts.forEach(([x, y, z, w, h, d, a, c], i) => {
    part.position.set(x, y, z); part.scale.set(w, h, d); part.rotation.set(0, a, 0)
    part.updateMatrix()
    railMesh.setMatrixAt(i, part.matrix)
    railMesh.setColorAt(i, col.setHex(c))
  })
  railMesh.castShadow = false; railMesh.receiveShadow = true
  group.add(railMesh)

  // Scenic plaza & garden roaming paths (Four Seasons parterres, Holland Village, Magic Tree, Zootopia)
  const plazaRoutes = [
    [[-364, 116], [-342, 116], [-321, 116]],
    [[-283, 116], [-262, 116], [-240, 116]],
    [[-302, 69], [-302, 84], [-302, 100]],
    [[-302, 133], [-302, 148], [-302, 162]],
    [[-342, 163], [-322, 163], [-302, 164], [-278, 163]],
    [[-216, 122], [-204, 122], [-192, 122], [-180, 122]],
    [[-28, -220], [-18, -222], [-8, -218], [-8, -200], [-24, -198]],
    [[-78, -148], [-70, -142], [-62, -138], [-55, -132]],
    [[242, 82], [250, 88], [262, 92], [270, 84]]
  ].map(pts => {
    const curve = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, heightAt(x, z), z)))
    return { curve, length: curve.getLength() }
  })

  function limb(layer, c, x, y, z, w, h, d, ax = 0, az = 0) {
    if (layer.count >= layer.instanceMatrix.count) return
    part.position.set(x, y, z); part.scale.set(w, h, d); part.rotation.set(ax, 0, az)
    part.updateMatrix(); pose.multiplyMatrices(basis, part.matrix)
    layer.setMatrixAt(layer.count, pose)
    if (!startColors.has(c)) startColors.set(c, col.setHex(c).clone())
    layer.setColorAt(layer.count++, startColors.get(c))
  }

  function person(id, x, y, z, angle, size, gait, kid = false) {
    const shirt = shirts[(id * 7) % shirts.length], trouser = pants[(id * 13) % 5], head = skin[id % 5]
    const walk = sin(elapsed * 7.2 + id * .54) * gait
    const nod = .014 * sin(elapsed * 2.3 + id)
    const hipY = y + (.82 + abs(walk) * .035) * size
    basis.makeRotationY(angle).scale(v.setScalar(size)).setPosition(x, hipY, z)
    limb(body, shirt, 0, .30, 0, .41, .59, .30)
    limb(round, head, 0, .78 + nod, .025, .19, .22, .19)
    limb(round, hair[id % 6], 0, .88 + nod, -.03, .21, .17, .20)
    // Cute theme-park ears or sun hat!
    if (detail && id % 4 === 1) {
      limb(round, 0x202228, -.13, 1.0 + nod, 0, .06, .06, .04)
      limb(round, 0x202228, .13, 1.0 + nod, 0, .06, .06, .04)
    } else if (detail && id % 5 === 2) {
      limb(round, shirt, 0, .98 + nod, .03, .23, .11, .25)
    }
    if (detail && id % 4 === 0) limb(body, 0x6c4956, 0, .31, -.20, .29, .41, .18)
    for (const sign of [-1, 1]) {
      const step = sign * walk * .52, dx = sign * .107
      const thigh = -step, bend = step * .65
      const kz = -sin(thigh) * .385, ky = -cos(thigh) * .385
      const fz = kz + sin(bend) * .385, fy = ky - cos(bend) * .385
      if (detail) {
        limb(body, trouser, dx, ky * .5, kz * .5, .17, .42, .20, thigh)
        limb(body, trouser, dx, (fy + ky) * .5, (fz + kz) * .5, .15, .39, .17, -bend)
        limb(body, 0xf3efe6, dx, fy + .015, fz + .045, .17, .12, .26)
      } else {
        limb(body, trouser, dx, fy * .5, fz * .5, .17, .79, .19, thigh)
      }
      const arm = step * .85
      const handY = .53 - .54 * cos(arm), handZ = -.54 * sin(arm)
      limb(body, shirt, sign * .25, (.53 + handY) * .5, handZ * .5, .135, .53, .155, arm)
    }
    if (kid && detail && id % 3 === 0) {
      const sway = .08 * sin(elapsed * 1.9 + id)
      limb(body, 0xfcefda, .38, 1.32, 0, .018, 1.65, .018, 0, -sway)
      limb(round, id % 2 ? 0xff5c82 : 0xffc940, .38 + sway, 2.18, 0, .27, .34, .27)
    }
  }

  const pTmp = new T.Vector3(), tTmp = new T.Vector3()
  function update(seconds, camera, quality = 1, hour = 14) {
    elapsed = seconds
    const eye = camera.position
    const maxRange = [420, 880, 1420, 1850][quality] || 900
    const agl = eye.y - heightAt(eye.x, eye.z)
    const active = agl < maxRange * .72
    group.visible = active
    if (!active) return

    const openRamp = .12 + .88 * T.MathUtils.smoothstep(hour, 8.5, 10.15)
    const closeFade = 1 - .86 * T.MathUtils.smoothstep(hour, 21.45, 22.2)
    density = hour < 6 ? .10 : openRamp * closeFade
    body.count = round.count = 0

    // 1. Guests shuffling forward along each attraction's zig-zag queue line!
    queuePaths.forEach((q, qi) => {
      const dist = eye.distanceTo(q.center)
      if (dist > maxRange * .65) return
      detail = dist < [95, 190, 290, 420][quality]
      const count = Math.round(18 * density)
      for (let i = 0; i < count; i++) {
        // Stop-and-go queue shuffle wave!
        const raw = (i / count + seconds * .018) % 1
        const creep = raw + .008 * sin(seconds * 1.8 - i * .7)
        const u = min(.995, max(.005, creep))
        q.curve.getPointAt(u, pTmp)
        q.curve.getTangentAt(u, tTmp)
        const gait = max(0, cos(seconds * 1.8 - i * .7)) * .45
        const wy = heightAt(pTmp.x, pTmp.z)
        person(100 + qi * 50 + i, pTmp.x, wy, pTmp.z, atan2(tTmp.x, tTmp.z), i % 5 === 3 ? .68 : .96, gait, i % 5 === 3)
      }
    })

    // 2. Families & couples strolling through Four Seasons parterres, Rose Garden & Magic Tree plaza!
    const roamGroups = Math.floor([24, 42, 58, 68][quality] * density)
    for (let i = 0; i < roamGroups; i++) {
      const { curve, length } = plazaRoutes[i % plazaRoutes.length]
      const speed = .92 + ((i * 11) % 7) * .06
      const uRaw = (seconds * speed / length + i * .61803) % 2
      const rev = uRaw >= 1, u = rev ? 2 - uRaw : uRaw
      curve.getPointAt(u, pTmp)
      const dist = eye.distanceTo(pTmp)
      if (dist > maxRange) continue
      detail = dist < [95, 190, 290, 420][quality]
      curve.getTangentAt(u, tTmp)
      const a = atan2(tTmp.x, tTmp.z) + (rev ? PI : 0)
      const family = i % 3 === 0, members = family ? 3 : 2
      for (let j = 0; j < members; j++) {
        const side = (j - (members - 1) * .5) * .68
        const wx = pTmp.x + cos(a) * side, wz = pTmp.z - sin(a) * side
        const child = family && j === 1
        person(600 + i * 3 + j, wx, heightAt(wx, wz), wz, a, child ? .67 : .95 + .04 * j, .85, child)
      }
    }

    for (const layer of layers) {
      layer.visible = layer.count > 0
      if (!layer.visible) continue
      layer.instanceMatrix.clearUpdateRanges()
      layer.instanceMatrix.addUpdateRange(0, layer.count * 16)
      layer.instanceColor.clearUpdateRanges()
      layer.instanceColor.addUpdateRange(0, layer.count * 3)
      layer.instanceMatrix.needsUpdate = layer.instanceColor.needsUpdate = true
    }
  }

  return { group, update }
}
