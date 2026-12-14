// Six synchronized animated attractions of Everland:
// 1. 티익스프레스 (T Express wooden roller coaster + 1st-person POV)
// 2. 썬더폴스 (Thunder Falls flume ride + 20m drop & water splash)
// 3. 콜럼버스 대탐험 (Columbus Adventure giant Viking galleon)
// 4. 아마존 익스프레스 (Amazon Express circular rapids rafts)
// 5. 우주관람차 (Space Wheel 54m giant Ferris wheel with self-leveling cabins)
// 6. 스카이크루즈 (Sky Cruise aerial valley gondola + cabin tour view)

export function createEverlandRides(T, map, heightAt) {
  const { sin, cos, PI, atan2, hypot, min, max, abs, sqrt } = Math
  const tau = PI * 2, V = T.Vector3
  const group = new T.Group()
  group.name = '에버랜드 어트랙션'
  const rides = [], night = { value: 0 }
  const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t)

  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = s => {
    s.uniforms.rideNight = night
    s.vertexShader = 'attribute float bulb;varying float lit;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlit=bulb;')
    s.fragmentShader = 'uniform float rideNight;varying float lit;\n' +
      s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ntotalEmissiveRadiance+=lit*rideNight*vColor.rgb;')
  }
  material.customProgramCacheKey = () => 'everland-rides-v1'

  const cube = new T.BoxGeometry(), gem = new T.IcosahedronGeometry(1, 0)
  const cache = new Map(), mat = new T.Matrix4(), nmat = new T.Matrix3(), quat = new T.Quaternion()
  const tint = new T.Color(), tmp = new V(), scale = new V(), up = new V(0, 1, 0)

  function node(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g
  }

  function builder(parent, detail = false) {
    const positions = [], normals = [], colors = [], indices = [], glow = []
    function add(geo, c, x, y, z, w, h, d, rotation = 0, light = 0) {
      const n = positions.length / 3, { position: p, normal: a } = geo.attributes, idx = geo.index
      tint.set(c)
      mat.compose(tmp.set(x, y, z), typeof rotation === 'number' ? quat.setFromAxisAngle(up, rotation) : rotation, scale.set(w, h, d))
      nmat.getNormalMatrix(mat)
      for (let i = 0; i < p.count; i++) {
        tmp.fromBufferAttribute(p, i).applyMatrix4(mat)
        positions.push(tmp.x, tmp.y, tmp.z)
        tmp.fromBufferAttribute(a, i).applyMatrix3(nmat).normalize()
        normals.push(tmp.x, tmp.y, tmp.z)
        colors.push(tint.r, tint.g, tint.b); glow.push(light)
      }
      for (let i = 0; i < (idx ? idx.count : p.count); i++) indices.push(n + (idx ? idx.array[i] : i))
    }
    function box(c, x, y, z, w, h, d, rot = 0, light = 0) { add(cube, c, x, y, z, w, h, d, rot, light) }
    function ball(c, x, y, z, r, light = 0, h = r, d = r) { add(gem, c, x, y, z, r, h, d, 0, light) }
    function tube(c, x, y, z, r, h, r2 = r, s = 14, light = 0) {
      const key = 'c' + s + '/' + (r2 / max(.001, r)).toFixed(3)
      if (!cache.has(key)) cache.set(key, new T.CylinderGeometry(r2 / max(.001, r), 1, 1, s))
      add(cache.get(key), c, x, y, z, r, h, r, 0, light)
    }
    function beam(c, start, end, width, depth = width, light = 0) {
      const [x, y, z] = start, [X, Y, Z] = end, len = tmp.set(X - x, Y - y, Z - z).length()
      if (len < .001) return
      quat.setFromUnitVectors(up, tmp.normalize())
      box(c, (x + X) / 2, (y + Y) / 2, (z + Z) / 2, width, len + .04, depth, quat, light)
    }
    function hoop(c, x, y, z, r, width, light = 0, count = 36, rotZ = false) {
      const key = 'r' + r.toFixed(2) + '/' + width.toFixed(3) + '/' + count + '/' + (rotZ ? 1 : 0)
      if (!cache.has(key)) {
        const g = new T.TorusGeometry(r, width, 6, count)
        if (!rotZ) g.rotateX(PI / 2)
        cache.set(key, g)
      }
      add(cache.get(key), c, x, y, z, 1, 1, 1, 0, light)
    }
    function rider(x, y, z, shirtCol, rot = 0, handsUp = false) {
      box(shirtCol, x, y + .34, z, .38, .48, .28, rot)
      ball(0xf2be98, x, y + .72, z, .16)
      ball(0x2a2126, x, y + .8, z - .02, .165, 0, .12, .165)
      if (handsUp) {
        for (const s of [-1, 1]) beam(shirtCol, [x + cos(rot) * s * .2, y + .5, z - sin(rot) * s * .2], [x + cos(rot) * s * .28, y + .96, z - sin(rot) * s * .28], .11)
      }
    }
    function build() {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.setAttribute('bulb', new T.Float32BufferAttribute(glow, 1))
      geo.setIndex(indices); geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo, material)
      mesh.receiveShadow = true; mesh.castShadow = !detail
      parent.add(mesh)
      return mesh
    }
    return { box, ball, tube, beam, hoop, rider, build }
  }

  function register(name, obj, anchor, view) {
    obj.name = name
    rides.push({ name, objects: [obj], anchor, view })
  }

  const wood = 0x9b6b45, darkWood = 0x734b2e, railSteel = 0xcfd6de,
    ivory = 0xfffaf0, cream = 0xf8ecd6, gold = 0xf5b536, amber = 0xffdc64,
    red = 0xe3453d, blue = 0x2674c4, royal = 0x266ab2, teal = 0x268e91, navy = 0x1c3a63, iron = 0x4e5b6b
  const shirts = [0xf24e5e, 0x3b8de6, 0xf7be38, 0x4db876, 0xa46de0, 0xf5843b]

  // =========================================================================
  // 1. 티익스프레스 (T EXPRESS — Wooden Roller Coaster on South Mountain Slope)
  // =========================================================================
  const tExpressGroup = node(group)
  const tBaseY = heightAt(-42, 196)
  // Authentic closed wooden coaster circuit matching real OSM footprint (-215..+32, +192..+295)
  const tControl = [
    // Station & dispatch (-42, 196) -> (-8, 198)
    [-56, tBaseY + 4.2, 196, 0],
    [-26, tBaseY + 4.2, 195, 0],
    [4, tBaseY + 5.0, 200, -.12],
    // Turn onto steep south-west Chain Lift Hill up the mountain!
    [-12, tBaseY + 14.0, 214, 0],
    [-64, tBaseY + 31.0, 238, 0],
    [-124, tBaseY + 48.5, 263, 0],
    // Lift Summit Crest (+56m above station!)
    [-162, tBaseY + 56.2, 278, .08],
    [-182, tBaseY + 53.5, 275, .18],
    // 77° First Drop into wooden valley!
    [-198, tBaseY + 14.5, 254, .36],
    [-184, tBaseY + 11.2, 234, .42],
    // Giant Airtime Camelback Hill #1 (+42m)
    [-138, tBaseY + 42.0, 238, .06],
    [-92, tBaseY + 14.8, 244, -.28],
    // High-speed Camelback #2 & East Banked Turnaround (+26, 250)
    [-36, tBaseY + 35.5, 252, .12],
    [18, tBaseY + 21.0, 254, -.58],
    [28, tBaseY + 17.5, 232, -.68],
    [-2, tBaseY + 26.5, 218, -.22],
    // Mid-course Figure-8 weave & bunny-hop airtime hills!
    [-58, tBaseY + 13.5, 224, .38],
    [-112, tBaseY + 27.0, 222, -.15],
    [-156, tBaseY + 13.0, 216, -.52],
    [-142, tBaseY + 20.5, 202, -.35],
    [-104, tBaseY + 10.8, 204, .08],
    // Final brake run back into Alpine Station
    [-78, tBaseY + 5.2, 198, 0]
  ]
  const tCurve = new T.CatmullRomCurve3(tControl.map(p => new V(p[0], p[1], p[2])), true, 'catmullrom', .42)
  tCurve.arcLengthDivisions = 2400
  const tBanks = tControl.map(p => p[3])

  function sampleBank(u) {
    const f = ((u % 1) + 1) % 1 * tBanks.length
    const i = Math.floor(f), k = smooth(f - i)
    return tBanks[i % tBanks.length] * (1 - k) + tBanks[(i + 1) % tBanks.length] * k
  }

  // Precompute realistic gravity-driven speed table s -> u so coaster climbs slowly & rockets down drops!
  const T_PERIOD = 58.0 // seconds per complete coaster cycle
  const T_STEPS = 720
  const tTimeMarks = [0]
  const pSample = new V()
  const maxTrackY = tBaseY + 57.5
  for (let i = 1; i <= T_STEPS; i++) {
    const u = (i - .5) / T_STEPS
    tCurve.getPointAt(u, pSample)
    let speed
    if (u < .055 || u > .955) speed = 3.2 // Station & brake creep
    else if (u >= .055 && u < .285) speed = 6.2 // Steady chain lift climb!
    else speed = max(9.5, sqrt(max(16, 2 * 9.81 * (maxTrackY - pSample.y))) * .92)
    tTimeMarks.push(tTimeMarks[i - 1] + 1 / speed)
  }
  const tTotalRaw = tTimeMarks[T_STEPS]
  for (let i = 0; i <= T_STEPS; i++) tTimeMarks[i] /= tTotalRaw

  function tExpressU(seconds) {
    const cycleT = (seconds % T_PERIOD) / T_PERIOD
    // First 11% of period = station boarding dwell at u = 0
    if (cycleT < .11) return 0
    const run = (cycleT - .11) / .89
    let lo = 0, hi = T_STEPS
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (tTimeMarks[mid] <= run) lo = mid; else hi = mid
    }
    const span = max(1e-6, tTimeMarks[hi] - tTimeMarks[lo])
    return (lo + (run - tTimeMarks[lo]) / span) / T_STEPS
  }

  const tCars = []
  {
    const tb = builder(tExpressGroup)
    // Alpine Timber Boarding Station (-42, 196)
    const sx = -42, sz = 196, sy = heightAt(sx, sz)
    tb.box(0xd9c2a3, sx, sy + 2.4, sz, 34, 4.8, 13.5)
    tb.box(darkWood, sx, sy + 6.4, sz, 35.5, 3.2, 14.8)
    tb.beam(darkWood, [sx - 17.5, sy + 9.2, sz], [sx + 17.5, sy + 9.2, sz], 4.5, 15.2)
    for (let i = -3; i <= 3; i++) tb.ball(amber, sx + i * 4.8, sy + 5.1, sz - 6.9, .26, 2.2)

    // Dense Wooden Coaster Truss Structure & Laminated Track Rails!
    const N_SAMPLES = 210
    const pts = tCurve.getPoints(N_SAMPLES)
    const right = new V(), tan = new V(), normal = new V()
    for (let i = 0; i < N_SAMPLES; i++) {
      const p1 = pts[i], p2 = pts[(i + 1) % N_SAMPLES]
      tan.subVectors(p2, p1).normalize()
      const bank = sampleBank(i / N_SAMPLES)
      right.crossVectors(tan, up).normalize()
      normal.copy(up).applyAxisAngle(tan, bank)
      right.applyAxisAngle(tan, bank)

      // Twin wooden track rails + steel running strips
      for (const s of [-.68, .68]) {
        tb.beam(wood, [p1.x + right.x * s, p1.y + right.y * s, p1.z + right.z * s],
          [p2.x + right.x * s, p2.y + right.y * s, p2.z + right.z * s], .28, .34)
        tb.beam(railSteel, [p1.x + right.x * s, p1.y + right.y * s + .18, p1.z + right.z * s],
          [p2.x + right.x * s, p2.y + right.y * s + .18, p2.z + right.z * s], .12, .12)
      }
      // Cross ties + lift-hill steel chain trough & wooden safety catwalk handrails!
      tb.beam(darkWood, [p1.x - right.x * .95, p1.y - .12, p1.z - right.z * .95],
        [p1.x + right.x * .95, p1.y - .12, p1.z + right.z * .95], .22, .18)
      const uSample = i / N_SAMPLES
      if (uSample >= .04 && uSample <= .32) {
        tb.beam(iron, [p1.x, p1.y + .02, p1.z], [p2.x, p2.y + .02, p2.z], .18, .12)
        // Side wooden maintenance catwalk & handrail posts
        const cw = 1.22
        tb.beam(wood, [p1.x + right.x * cw, p1.y - .08, p1.z + right.z * cw],
          [p2.x + right.x * cw, p2.y - .08, p2.z + right.z * cw], .48, .08)
        tb.beam(ivory, [p1.x + right.x * (cw + .24) + normal.x * .86, p1.y + normal.y * .86, p1.z + right.z * (cw + .24) + normal.z * .86],
          [p2.x + right.x * (cw + .24) + normal.x * .86, p2.y + normal.y * .86, p2.z + right.z * (cw + .24) + normal.z * .86], .06, .06)
        tb.beam(wood, [p1.x + right.x * (cw + .24), p1.y - .05, p1.z + right.z * (cw + .24)],
          [p1.x + right.x * (cw + .24) + normal.x * .88, p1.y + normal.y * .88, p1.z + right.z * (cw + .24) + normal.z * .88], .07, .07)
      }

      // Vertical & battered wooden bents + X-bracing down to 3D mountain terrain!
      const gy = heightAt(p1.x, p1.z)
      const h = p1.y - gy
      if (h > 2.5 && (i % 2 === 0 || h > 28)) {
        const rx = right.x, rz = right.z
        const spreadTop = 1.05, spreadBot = 1.25 + min(4.8, h * .078)
        const L0 = [p1.x - rx * spreadBot, gy - 1.2, p1.z - rz * spreadBot]
        const R0 = [p1.x + rx * spreadBot, gy - 1.2, p1.z + rz * spreadBot]
        const L1 = [p1.x - rx * spreadTop, p1.y - .22, p1.z - rz * spreadTop]
        const R1 = [p1.x + rx * spreadTop, p1.y - .22, p1.z + rz * spreadTop]
        tb.beam(wood, L0, L1, .34)
        tb.beam(wood, R0, R1, .34)
        // Horizontal ledgers & diagonal X-braces every 7.5m
        const tiers = max(1, Math.floor(h / 7.5))
        for (let t = 1; t <= tiers; t++) {
          const f0 = (t - 1) / tiers, f1 = t / tiers
          const aL = [L0[0] + (L1[0] - L0[0]) * f0, L0[1] + (L1[1] - L0[1]) * f0, L0[2] + (L1[2] - L0[2]) * f0]
          const aR = [R0[0] + (R1[0] - R0[0]) * f0, R0[1] + (R1[1] - R0[1]) * f0, R0[2] + (R1[2] - R0[2]) * f0]
          const bL = [L0[0] + (L1[0] - L0[0]) * f1, L0[1] + (L1[1] - L0[1]) * f1, L0[2] + (L1[2] - L0[2]) * f1]
          const bR = [R0[0] + (R1[0] - R0[0]) * f1, R0[1] + (R1[1] - R0[1]) * f1, R0[2] + (R1[2] - R0[2]) * f1]
          tb.beam(darkWood, bL, bR, .22)
          if (t % 2 === 1 || h > 24) {
            tb.beam(darkWood, aL, bR, .16)
            tb.beam(darkWood, aR, bL, .16)
          }
        }
        // Longitudinal stringers tying adjacent bents into a dense lattice wall!
        if (i >= 2) {
          const prevP = pts[i - 2], pgy = heightAt(prevP.x, prevP.z)
          for (let ly = gy + 8; ly < min(p1.y, prevP.y) - 3; ly += 9.5) {
            if (ly > pgy + 2) tb.beam(darkWood, [prevP.x, ly, prevP.z], [p1.x, ly, p1.z], .17)
          }
        }
        // Warm night architectural uplights on tall wooden crest bents
        if (i % 8 === 0 && h > 16) {
          tb.ball(amber, p1.x, p1.y + .45, p1.z, .24, 2.3)
        }
      }
    }
    tb.build()

    // 6-car articulated T Express Train with seated riders
    for (let c = 0; c < 6; c++) {
      const car = node(tExpressGroup)
      const cb = builder(car)
      cb.box(c === 0 ? red : 0xd9622b, 0, .52, 0, 1.48, .78, 2.35)
      cb.box(gold, 0, .72, 0, 1.54, .18, 2.4, 0, .45)
      if (c === 0) {
        cb.box(amber, -.42, .48, 1.2, .24, .2, .12, 0, 2.4)
        cb.box(amber, .42, .48, 1.2, .24, .2, .12, 0, 2.4)
      }
      for (const rz of [-.55, .45]) {
        for (const rx of [-.36, .36]) {
          cb.rider(rx, .55, rz, shirts[(c * 2 + (rx > 0 ? 1 : 0)) % shirts.length], 0, c < 4)
        }
      }
      cb.build()
      tCars.push(car)
    }
    register('티익스프레스', tExpressGroup, [-108, tBaseY + 46, 246], [-105, tBaseY + 24, 238, 178, 2.92, .25])
  }

  // =========================================================================
  // 2. 썬더폴스 (THUNDER FALLS — Flume Waterway, 20m Drop & Dynamic Splash!)
  // =========================================================================
  const flumeGroup = node(group)
  const flumeBaseY = heightAt(-464, -182)
  const flumePts = [
    [-442, flumeBaseY + .6, -182],
    [-456, flumeBaseY + .6, -196],
    [-486, flumeBaseY + .8, -198],
    // Conveyor Lift up the splash mountain!
    [-514, flumeBaseY + 11.5, -192],
    [-532, flumeBaseY + 21.5, -184],
    [-522, flumeBaseY + 21.8, -176],
    // 20m Steep Main Drop into Splash Basin!
    [-492, flumeBaseY + 11.0, -178],
    [-472, flumeBaseY + .55, -180],
    [-452, flumeBaseY + .55, -178],
    [-438, flumeBaseY + .6, -172]
  ]
  const flumeCurve = new T.CatmullRomCurve3(flumePts.map(p => new V(...p)), true)
  const flumeBoats = []
  const splashPlume = node(flumeGroup, -470, flumeBaseY + .5, -180)
  {
    const fb = builder(flumeGroup)
    // Rustic Timber Mill Station & Rocky Splash Mountain Peak (-526, -184)
    fb.box(wood, -438, flumeBaseY + 2.8, -178, 14, 5.2, 18, .1)
    fb.beam(darkWood, [-438, flumeBaseY + 6.4, -186], [-438, flumeBaseY + 6.4, -170], 15, 2.5)
    fb.ball(0x8d8274, -526, flumeBaseY + 10.5, -184, 15.5, 0, 22.5, 14.5)
    fb.ball(0x786e62, -514, flumeBaseY + 7.5, -190, 11.5, 0, 14.5, 11.0)

    const fSamples = flumeCurve.getPoints(110)
    const rVec = new V(), tVec = new V()
    for (let i = 0; i < fSamples.length; i++) {
      const p1 = fSamples[i], p2 = fSamples[(i + 1) % fSamples.length]
      tVec.subVectors(p2, p1).normalize()
      rVec.crossVectors(tVec, up).normalize()
      // Turquoise water chute + twin side walls
      fb.beam(0x2bb3c9, [p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z], 2.3, .25, .2)
      for (const s of [-1.2, 1.2]) {
        fb.beam(wood, [p1.x + rVec.x * s, p1.y + .42, p1.z + rVec.z * s],
          [p2.x + rVec.x * s, p2.y + .42, p2.z + rVec.z * s], .26, .85)
      }
      const gy = heightAt(p1.x, p1.z)
      if (p1.y - gy > 1.8 && i % 4 === 0) {
        fb.beam(darkWood, [p1.x - .9, gy - .6, p1.z], [p1.x - .9, p1.y, p1.z], .32)
        fb.beam(darkWood, [p1.x + .9, gy - .6, p1.z], [p1.x + .9, p1.y, p1.z], .32)
      }
    }
    fb.build()

    // V-shaped Splash Plume Mesh
    const sb = builder(splashPlume, true)
    for (let i = 0; i < 14; i++) {
      const side = i % 2 ? 1 : -1, k = (i >> 1) / 7
      sb.beam(0xeaf9ff, [0, 0, -1 + k * 5], [side * (2.6 + k * 3.5), 3.4 + (1 - abs(k - .4)) * 3.2, 1 + k * 6.5], .55, .55, .4)
    }
    sb.build()

    for (let i = 0; i < 4; i++) {
      const boat = node(flumeGroup)
      const bb = builder(boat)
      bb.box(i % 2 ? red : gold, 0, .42, 0, 1.65, .75, 3.6)
      bb.box(ivory, 0, .62, 0, 1.32, .45, 2.9)
      for (let r = 0; r < 3; r++) bb.rider(0, .48, -1.0 + r * .95, shirts[(i + r) % shirts.length], 0, true)
      bb.build()
      flumeBoats.push(boat)
    }
    register('썬더폴스', flumeGroup, [-488, flumeBaseY + 18, -182], [-486, flumeBaseY + 8, -182, 96, .52, .34])
  }

  // =========================================================================
  // 3. 콜럼버스 대탐험 (COLUMBUS ADVENTURE — 33m Giant Viking Galleon)
  // =========================================================================
  const vikingBase = node(group, -226, heightAt(-226, -88), -88)
  vikingBase.rotation.y = .42
  const vikingPivot = node(vikingBase, 0, 26.5, 0)
  {
    const vb = builder(vikingBase)
    // Raised nautical boarding dock
    vb.box(0x8c6449, 0, .9, 0, 16, 1.8, 24)
    vb.box(0xd9c3a5, 0, 1.86, 0, 15.2, .16, 23.2)
    // Twin Steel A-Frame Supports up to 26.5m axle
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        vb.beam(0xd96b38, [sx * 8.6, .6, sz * 8.2], [sx * 2.4, 26.5, 0], .92)
      }
      vb.beam(iron, [sx * 6.0, 11.5, -4.8], [sx * 6.0, 11.5, 4.8], .45)
    }
    vb.tube(gold, 0, 26.5, 0, .95, 5.8, .95, 12, .5)
    vb.build()

    // Swinging Spanish Galleon Hull + Mast + 24 Riders
    const sb = builder(vikingPivot)
    for (const sz of [-4.2, 4.2]) sb.beam(ivory, [0, 0, 0], [0, -21.8, sz], .38, .38, .35)
    // Curved wooden galleon hull at y = -22.2
    sb.box(darkWood, 0, -22.4, 0, 3.6, 1.8, 14.8)
    sb.beam(wood, [0, -22.1, 6.8], [0, -19.2, 10.6], 2.2, 1.4)
    sb.beam(wood, [0, -22.1, -6.8], [0, -19.2, -10.6], 2.2, 1.4)
    sb.ball(gold, 0, -18.8, 10.9, .62, 1.8)
    sb.ball(gold, 0, -18.8, -10.9, .62, 1.8)
    // Central Tall Mast & Illuminated Garland Lights
    sb.tube(wood, 0, -13.5, 0, .34, 17.5, .18, 10)
    sb.tube(gold, 0, -7.5, 0, 1.05, .8, .85, 10, .8)
    for (let k = -5; k <= 5; k++) {
      const z = k * 1.32, y = -22.2 + (k * k) * .065
      sb.ball(amber, -1.88, y + .65, z, .16, 2.2)
      sb.ball(amber, 1.88, y + .65, z, .16, 2.2)
      if (abs(k) <= 4) {
        for (const rx of [-.95, -.32, .32, .95]) {
          sb.rider(rx, -21.55 + (k * k) * .05, z, shirts[(abs(k) + (rx > 0 ? 2 : 0)) % shirts.length], k > 0 ? PI : 0, abs(k) >= 2)
        }
      }
    }
    sb.build()
    const vy = heightAt(-226, -88)
    register('콜럼버스 대탐험', vikingBase, [-226, vy + 24, -88], [-226, vy + 13, -88, 76, .65, .28])
  }

  // =========================================================================
  // 4. 아마존 익스프레스 (AMAZON EXPRESS — Circular River Rapids Rafts)
  // =========================================================================
  const amazonGroup = node(group)
  const amazonRiverY = -7.15
  const amazonCurve = new T.CatmullRomCurve3(
    map.tracks.amazon.slice(0, -1).map(([x, z]) => new V(x, amazonRiverY, z)), true
  )
  const amazonRafts = []
  {
    const ab = builder(amazonGroup)
    // Circular Jungle Thatch Boarding Turntable Station (258, 83)
    const sx = 258, sz = 83, sy = heightAt(sx, sz)
    ab.tube(wood, sx, sy + .8, sz, 11.5, 1.6, 11.2, 20)
    ab.tube(0xc99c5e, sx, sy + 6.2, sz, 12.2, 3.8, .6, 20)
    for (let i = 0; i < 10; i++) {
      const a = i * tau / 10
      ab.tube(darkWood, sx + sin(a) * 9.8, sy + 3.1, sz + cos(a) * 9.8, .28, 3.8, .26, 8)
      ab.ball(amber, sx + sin(a) * 10.2, sy + 4.4, sz + cos(a) * 10.2, .24, 2.1)
    }
    // Jungle rapids boulders & wooden splash totems along river banks
    const rPts = amazonCurve.getPoints(48)
    rPts.forEach((p, i) => {
      if (i % 3 === 0) {
        const side = i % 2 ? 4.8 : -4.8
        ab.ball(0x7c7568, p.x + side, p.y + .9, p.z + side * .4, 2.1, 0, 1.6, 1.9)
      }
    })
    ab.build()

    // 7 Spinning Circular 8-Seat River Rafts!
    for (let i = 0; i < 7; i++) {
      const raft = node(amazonGroup)
      const rb = builder(raft)
      rb.hoop(0x282d34, 0, .38, 0, 2.35, .58, 0, 20)
      rb.tube(i % 2 ? 0xf5a623 : 0xeb5e38, 0, .42, 0, 2.05, .36, 2.05, 18)
      rb.hoop(ivory, 0, .92, 0, .72, .08, .3, 14)
      for (let s = 0; s < 7; s++) {
        const a = s * tau / 7
        rb.rider(sin(a) * 1.38, .48, cos(a) * 1.38, shirts[(i + s) % shirts.length], a + PI, s % 3 === 0)
      }
      rb.build()
      amazonRafts.push(raft)
    }
    register('아마존 익스프레스', amazonGroup, [232, amazonRiverY + 12, 76], [232, amazonRiverY + 5, 76, 112, .35, .42])
  }

  // =========================================================================
  // 5. 우주관람차 (SPACE WHEEL — 54m Giant Ferris Wheel with Self-Leveling Cabins)
  // =========================================================================
  const wheelBaseY = heightAt(-372, -64)
  const wheelGroup = node(group, -372, wheelBaseY, -64)
  wheelGroup.rotation.y = .38
  const wheelHub = node(wheelGroup, 0, 30.5, 0)
  const wheelCabins = []
  {
    const wb = builder(wheelGroup)
    wb.box(cream, 0, .85, 0, 22, 1.7, 14)
    for (const sz of [-3.4, 3.4]) {
      for (const sx of [-11.5, 11.5]) {
        wb.beam(ivory, [sx, 1.2, sz * 1.45], [0, 30.5, sz], .92)
      }
    }
    wb.tube(gold, 0, 30.5, 0, 2.2, 8.2, 2.2, 16, .8)
    wb.build()

    // Rotating 50m diameter wheel rim + illuminated starburst spokes
    const WHEEL_R = 24.5, N_CABINS = 24
    const rb = builder(wheelHub)
    for (const zOff of [-2.1, 2.1]) {
      rb.hoop(ivory, 0, 0, zOff, WHEEL_R, .38, .55, 48, true)
      rb.hoop(gold, 0, 0, zOff, WHEEL_R * .62, .22, 1.35, 36, true)
      rb.hoop(0x6ad6ff, 0, 0, zOff, WHEEL_R * .28, .18, 1.85, 24, true)
    }
    for (let i = 0; i < N_CABINS; i++) {
      const a = i * tau / N_CABINS, cx = cos(a) * WHEEL_R, cy = sin(a) * WHEEL_R
      for (const zOff of [-2.1, 2.1]) {
        rb.beam(ivory, [0, 0, zOff], [cx, cy, zOff], .18, .18, .4)
        rb.ball(i % 2 ? amber : 0x7ae2ff, cos(a) * WHEEL_R * .62, sin(a) * WHEEL_R * .62, zOff, .24, 2.4)
        rb.ball(i % 3 === 0 ? 0xff7ca8 : amber, cx, cy, zOff, .28, 2.5)
      }
      rb.beam(iron, [cx, cy, -2.2], [cx, cy, 2.2], .16)

      // Self-leveling gondola cabin hanging from rim pin (cx, cy, 0)
      const cab = node(wheelHub, cx, cy, 0)
      const cb = builder(cab)
      const cabColor = [red, blue, gold, teal, 0xd9629f, 0x4ca866][i % 6]
      cb.beam(iron, [0, 0, 0], [0, -1.1, 0], .14)
      cb.box(cabColor, 0, -2.1, 0, 2.1, 1.15, 1.85)
      cb.box(0xdff3ff, 0, -1.35, 0, 2.02, .85, 1.78, 0, .75)
      cb.box(cabColor, 0, -.85, 0, 2.25, .24, 1.98)
      cb.ball(amber, 0, -2.72, 0, .18, 2.1)
      cb.build()
      wheelCabins.push(cab)
    }
    rb.build()
    register('우주관람차', wheelGroup, [-372, wheelBaseY + 48, -64], [-372, wheelBaseY + 26, -64, 96, .48, .22])
  }

  // =========================================================================
  // 6. 스카이크루즈 (SKY CRUISE — Gondola Crossing the Valley!)
  // =========================================================================
  const skyGroup = node(group)
  const skyStart = [-107.6, heightAt(-107.6, -157.9) + 6.8, -157.9] // Global Fair Upper
  const skyEnd = [-286.3, heightAt(-286.3, 4.3) + 6.8, 4.3]         // Four Seasons Lower
  const skyCabins = []
  function skyCablePos(u, side = 1) {
    const x = skyStart[0] + (skyEnd[0] - skyStart[0]) * u
    const z = skyStart[2] + (skyEnd[2] - skyStart[2]) * u
    const sag = -3.2 * sin(u * PI)
    const y = skyStart[1] + (skyEnd[1] - skyStart[1]) * u + sag
    const dx = skyEnd[0] - skyStart[0], dz = skyEnd[2] - skyStart[2], len = hypot(dx, dz)
    const nx = -dz / len * 2.3 * side, nz = dx / len * 2.3 * side
    return [x + nx, y, z + nz]
  }
  {
    const sb = builder(skyGroup)
    const ang = atan2(skyEnd[0] - skyStart[0], skyEnd[2] - skyStart[2])
    // Upper & Lower Terminal Canopy Pavilions
    for (const [tx, ty, tz] of [skyStart, skyEnd]) {
      const gy = heightAt(tx, tz)
      sb.box(cream, tx, gy + 3.2, tz, 13, 6.4, 18, ang)
      sb.box(royal, tx, gy + 7.4, tz, 14.5, 1.8, 19.5, ang)
      sb.hoop(gold, tx, ty + .3, tz, 2.3, .18, .9, 24)
    }
    // 3 Tall Lattice Support Pylons across the valley
    for (const u of [.24, .52, .78]) {
      const [cx, cy, cz] = skyCablePos(u, 0)
      const gy = heightAt(cx, cz)
      sb.tube(0xe4edf5, cx, (cy + 1.2 + gy) / 2, cz, .95, cy + 1.2 - gy, .55, 10)
      const dx = skyEnd[0] - skyStart[0], dz = skyEnd[2] - skyStart[2], len = hypot(dx, dz)
      const nx = -dz / len * 3.1, nz = dx / len * 3.1
      sb.beam(iron, [cx - nx, cy + .6, cz - nz], [cx + nx, cy + .6, cz + nz], .45)
      sb.ball(red, cx, cy + 1.6, cz, .26, 2.5)
    }
    // Dual Steel Haul Cables
    for (const side of [-1, 1]) {
      for (let i = 0; i < 24; i++) {
        sb.beam(iron, skyCablePos(i / 24, side), skyCablePos((i + 1) / 24, side), .085)
      }
    }
    sb.build()

    // 14 Colorful Gondola Cabins circulating smoothly round-trip!
    for (let i = 0; i < 14; i++) {
      const cab = node(skyGroup)
      const cb = builder(cab)
      const col = [red, royal, gold, teal, 0xe86b35, 0x56a862][i % 6]
      cb.beam(iron, [0, 0, 0], [0, -1.55, 0], .1)
      cb.box(col, 0, -2.55, 0, 1.75, 1.35, 2.05)
      cb.box(0xdff3ff, 0, -2.15, 0, 1.68, .75, 1.98, 0, .7)
      cb.ball(amber, 0, -1.75, 0, .15, 1.9)
      cb.build()
      skyCabins.push(cab)
    }
    const mid = skyCablePos(.48, 0)
    register('스카이크루즈', skyGroup, [mid[0], mid[1] + 6, mid[2]], [mid[0], mid[1] - 2, mid[2], 115, .58, .26])
  }

  // =========================================================================
  // FRAME UPDATE & 1ST-PERSON POV CAMERAS
  // =========================================================================
  const pA = new V(), tA = new V(), rA = new V(), nA = new V(), mRot = new T.Matrix4()

  function placeCoasterCar(car, u) {
    const uu = ((u % 1) + 1) % 1
    tCurve.getPointAt(uu, pA)
    tCurve.getTangentAt(uu, tA)
    const bank = sampleBank(uu)
    rA.crossVectors(tA, up).normalize().applyAxisAngle(tA, bank)
    nA.crossVectors(rA, tA).normalize()
    mRot.makeBasis(rA, nA, tA)
    car.position.copy(pA)
    car.quaternion.setFromRotationMatrix(mRot)
  }

  function update(t) {
    // 1. T Express 6-car train
    const headU = tExpressU(t)
    for (let c = 0; c < tCars.length; c++) {
      placeCoasterCar(tCars[c], headU - c * .0027)
    }

    // 2. Thunder Falls boats & dynamic splash wave at main drop bottom (u ~ 0.72..0.82)
    let splashAmt = 0
    flumeBoats.forEach((boat, i) => {
      const u = (t * .026 + i / flumeBoats.length) % 1
      flumeCurve.getPointAt(u, pA)
      flumeCurve.getTangentAt(u, tA)
      boat.position.copy(pA)
      boat.lookAt(pA.x + tA.x, pA.y + tA.y, pA.z + tA.z)
      if (u > .69 && u < .81) {
        splashAmt = max(splashAmt, sin((u - .69) / .12 * PI))
      }
    })
    splashPlume.visible = splashAmt > .04
    if (splashPlume.visible) {
      splashPlume.scale.set(.5 + splashAmt * .85, .3 + splashAmt * 1.15, .6 + splashAmt * .8)
    }

    // 3. Columbus Adventure Viking pendulum cycle (46s period)
    const vCycle = (t % 46)
    const vEnv = smooth((vCycle - 7) / 8) * (1 - smooth((vCycle - 34) / 9))
    vikingPivot.rotation.x = sin((vCycle - 7) * 1.18) * 1.32 * vEnv

    // 4. Amazon Express spinning river rafts
    amazonRafts.forEach((raft, i) => {
      const u = (t * .021 + i / amazonRafts.length) % 1
      amazonCurve.getPointAt(u, pA)
      raft.position.set(pA.x, pA.y + .09 * sin(t * 3.8 + i * 2), pA.z)
      raft.rotation.y = t * (.85 + (i % 3) * .28) * (i % 2 ? 1 : -1) + i
      raft.rotation.z = .06 * sin(t * 3.1 + i)
    })

    // 5. Space Wheel rotation + gravity self-leveling cabins!
    const wheelAngle = t * .095
    wheelHub.rotation.z = wheelAngle
    for (const cab of wheelCabins) cab.rotation.z = -wheelAngle

    // 6. Sky Cruise round-trip gondolas
    const skyAng = atan2(skyEnd[0] - skyStart[0], skyEnd[2] - skyStart[2])
    skyCabins.forEach((cab, i) => {
      const loopU = (t * .022 + i / skyCabins.length) % 1
      const goingDown = loopU < .5
      const u = goingDown ? loopU * 2 : (1 - loopU) * 2
      const pos = skyCablePos(u, goingDown ? 1 : -1)
      cab.position.set(pos[0], pos[1], pos[2])
      cab.rotation.y = goingDown ? skyAng : skyAng + PI
      cab.rotation.z = .035 * sin(t * 1.7 + i)
    })
  }

  // 1st-Person Front-Car POV on T Express (requested in '1모두'!)
  function applyTExpressPOV(camera, t) {
    const u = tExpressU(t)
    tCurve.getPointAt(u, pA)
    tCurve.getTangentAt(u, tA)
    const bank = sampleBank(u)
    rA.crossVectors(tA, up).normalize().applyAxisAngle(tA, bank)
    nA.crossVectors(rA, tA).normalize()
    // Seat eye height = 1.45m above wooden rails in car 0
    camera.position.copy(pA).addScaledVector(nA, 1.48).addScaledVector(tA, .6)
    camera.up.copy(nA)
    tCurve.getPointAt((u + .014) % 1, tmp)
    camera.lookAt(tmp.x + nA.x * 1.15, tmp.y + nA.y * 1.15, tmp.z + nA.z * 1.15)
    camera.updateMatrixWorld()

    if (u === 0) return '알파인 스테이션 출발 대기 중'
    if (u < .28) return '체인 리프트 상승 중 · 최고 높이 56 m'
    if (u < .39) return '77° 첫 낙하 · 최고 시속 104 km!'
    if (u < .64) return '에어타임 카멜백 언덕 통과 중'
    if (u < .92) return '목재 트러스 뱅크 턴 · 버니합 구간'
    return '브레이크 구간 · 스테이션 진입'
  }

  // Scenic Sky Cruise Gondola Orbit View across the Everland valley
  function getSkyCruiseOrbit(t) {
    const loopU = (t * .024) % 1
    const goingDown = loopU < .5
    const u = goingDown ? loopU * 2 : (1 - loopU) * 2
    const pos = skyCablePos(u, goingDown ? 1 : -1)
    const skyAng = atan2(skyEnd[0] - skyStart[0], skyEnd[2] - skyStart[2]) + (goingDown ? PI : 0) + .32
    return { x: pos[0], y: pos[1] - 3.2, z: pos[2], d: 22, angle: skyAng, tilt: .18 }
  }

  return {
    group,
    rides,
    setNight(n) { night.value = n },
    update,
    applyTExpressPOV,
    getSkyCruiseOrbit
  }
}
