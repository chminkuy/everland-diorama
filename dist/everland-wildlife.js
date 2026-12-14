// High-detail procedural wildlife sculptures inspired by jamsil/marine.js.
// Uses Hermite lofting, curved surface patches, Frenet-frame threads, 4-layer
// glossy eyes, object-space fwidth-antialiased coat patterns (Voronoi giraffe
// reticulation, zebra/tiger stripes, panda saddle markings), and GPU bone motion.

export function createWildlifeKit(T) {
  const { PI, cos, sin, abs, max, min, sqrt } = Math
  const tau = PI * 2, V = T.Vector3, C = T.Color
  const clock = { value: 0 }
  const models = new Map()
  const clamp01 = x => min(1, max(0, x))
  const smooth = x => { const t = clamp01(x); return t * t * (3 - 2 * t) }
  const blend = (a, b, u) => new C(a).lerp(new C(b), clamp01(u))

  function sculpture() {
    const pos = [], colors = [], faces = [], skin = []
    function vertex(p, color, bone = 0) {
      const c = color.isColor ? color : new C(color)
      const j = pos.length / 3
      pos.push(p[0], p[1], p[2])
      colors.push(c.r, c.g, c.b)
      skin.push(bone)
      return j
    }
    function surface(n, m, point, shade, bone = 0, closed = false) {
      const start = pos.length / 3, row = closed ? m : m + 1
      for (let i = 0; i <= n; i++) {
        for (let j = 0; j < row; j++) {
          const u = i / n, v = j / m, p = point(u, v)
          const bVal = typeof bone === 'function' ? bone(u, v, p) : bone
          const sVal = typeof shade === 'function' ? shade(u, v, p) : shade
          vertex(p, sVal, bVal)
          if (!i || (!closed && j === m)) continue
          const a = start + (i - 1) * row + j, b = start + (i - 1) * row + (j + 1) % row
          faces.push(a, b, a + row, b, b + row, a + row)
        }
      }
    }
    function ball(c, x, y, z, rx, ry, rz, n = 14, m = 10, bone = 0, pitch = 0, yaw = 0) {
      const cp = cos(pitch), sp = sin(pitch), cy = cos(yaw), sy = sin(yaw)
      surface(m, n, (u, v) => {
        const a = (u - .5) * PI, b = tau * v
        const lx = rx * cos(a) * sin(b), ly = ry * sin(a), lz = rz * cos(a) * cos(b)
        const y1 = ly * cp - lz * sp, z1 = ly * sp + lz * cp
        const x2 = lx * cy + z1 * sy, z2 = -lx * sy + z1 * cy
        return [x + x2, y + y1, z + z2]
      }, c, bone, true)
    }
    // Hermite loft along +Z (forward) or +Y (upright).
    // Each station: [along, centerY (or centerZ), halfHeight, halfWidth]
    function loft(profile, shade, n = 38, m = 22, upright = false, bone = 9) {
      surface(n, m, (u, v) => {
        const s = u * (profile.length - 1), i = min(profile.length - 2, Math.floor(s)), t = s - i
        function coord(j) {
          const a = profile[max(i - 1, 0)][j], b = profile[i][j]
          const c = profile[i + 1][j], d = profile[min(i + 2, profile.length - 1)][j]
          return b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)))
        }
        const z = coord(0), cy = coord(1)
        const hh = max(.001, coord(2)), hw = max(.001, coord(3))
        const x = hw * sin(tau * v), y = cy + hh * cos(tau * v)
        return upright ? [x, z, y] : [x, y, z]
      }, shade, bone, true)
    }
    function patch(left, right, color, n = 10, m = 5, bone = 0, bulge = 0) {
      const a = new T.CatmullRomCurve3(left.map(p => new V(...p)))
      const b = new T.CatmullRomCurve3(right.map(p => new V(...p)))
      surface(n, m, (u, v) => {
        const pt = a.getPoint(u).lerp(b.getPoint(u), v)
        pt.y += bulge * sin(PI * v) * sin(PI * u)
        return pt.toArray()
      }, color, bone)
    }
    function thread(points, r, c, segments = 14, sides = 8, bone = 0, taper = .35) {
      const path = new T.CatmullRomCurve3(points.map(p => new V(...p)))
      const axes = path.computeFrenetFrames(segments, false)
      surface(segments, sides, (u, v) => {
        const i = min(segments, Math.round(u * segments))
        const rad = (typeof r === 'function' ? r(u) : r * (1 - taper * u))
        return path.getPointAt(u)
          .addScaledVector(axes.normals[i], rad * cos(tau * v))
          .addScaledVector(axes.binormals[i], rad * sin(tau * v)).toArray()
      }, c, bone, true)
    }
    // 4-layer glossy eye facing outward (+X/-X and slightly +Z)
    function eye(x, y, z, r, iris = 0xc8832a, bone = 0) {
      for (const s of [-1, 1]) {
        ball(0x161822, s * x, y, z, r * .55, r, r, 10, 7, bone)
        ball(iris, s * (x + r * .22), y, z + r * .08, r * .44, r * .84, r * .84, 10, 6, bone)
        ball(0x070a10, s * (x + r * .42), y, z + r * .14, r * .32, r * .58, r * .58, 9, 6, bone)
        ball(0xffffff, s * (x + r * .62), y + r * .3, z + r * .32, r * .14, r * .18, r * .18, 6, 4, bone)
      }
    }
    function leg(x0, y0, z0, kneeY, kneeZ, footZ, rTop, rBot, col, hoofCol = 0x26211e, bone = 0) {
      for (const s of [-1, 1]) {
        const bId = typeof bone === 'number' ? bone : (s > 0 ? bone[0] : bone[1])
        thread([
          [s * x0, y0, z0],
          [s * x0 * .96, kneeY, kneeZ],
          [s * x0 * .92, .12, footZ],
          [s * x0 * .92, .01, footZ + .02]
        ], u => rTop * (1 - u * .52) + rBot * u * .52, (u) => u > .9 ? hoofCol : col, 12, 8, bId, 0)
      }
    }
    function done() {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      g.setAttribute('bone', new T.Float32BufferAttribute(skin, 1))
      g.setIndex(faces); g.computeVertexNormals(); g.computeBoundingSphere()
      return g
    }
    return { ball, loft, patch, thread, eye, leg, surface, done }
  }

  // 1. GIRAFFE (기린): Lofted torso + graceful neck + Voronoi reticulated coat
  function makeGiraffe() {
    const b = sculpture(), cream = 0xf4dfb4, tan = 0xe4a747, mane = 0x6b3a19
    b.loft([
      [-1.02, 2.02, .04, .04], [-.92, 2.06, .34, .32], [-.55, 2.12, .48, .42],
      [-.05, 2.22, .56, .46], [.48, 2.34, .62, .48], [.82, 2.46, .45, .36], [.96, 2.54, .12, .12]
    ], (u, v) => cos(tau * v) < -.55 ? cream : tan, 36, 22, false, 9)
    // Sculpted long tapering neck (bone 1 + region 9 for Voronoi reticulated spots -> encoded as bone 11!)
    b.thread([
      [.66, 2.42, .62].map((n, i) => i === 0 ? 0 : n), // dummy replaced below
    ].slice(0, 0).concat([
      [0, 2.38, .66], [0, 3.05, .92], [0, 3.78, 1.18], [0, 4.38, 1.38]
    ]), u => .34 * (1 - u * .48), tan, 22, 14, 11, 0)
    // Chestnut dorsal neck mane
    b.patch([[0, 2.52, .48], [0, 3.4, .88], [0, 4.36, 1.24]],
      [[0, 2.58, .38], [0, 3.46, .77], [0, 4.42, 1.15]], mane, 16, 3, 1)
    // Refined giraffe skull, muzzle, nostrils, ears & ossicones (bone 1)
    b.loft([
      [1.24, 4.42, .05, .05], [1.34, 4.44, .21, .19], [1.54, 4.40, .18, .16],
      [1.76, 4.33, .12, .11], [1.90, 4.29, .08, .085], [1.95, 4.28, .02, .03]
    ], (u) => u > .62 ? cream : tan, 18, 14, false, 1)
    b.eye(.17, 4.46, 1.48, .058, 0x5c3618, 1)
    for (const s of [-1, 1]) {
      // Leaf-shaped ears
      b.thread([[s * .15, 4.52, 1.34], [s * .34, 4.62, 1.28], [s * .44, 4.65, 1.24]], u => .055 * sin(PI * max(.12, u)), tan, 8, 6, 1, 0)
      // Tufted ossicones
      b.thread([[s * .08, 4.58, 1.38], [s * .09, 4.79, 1.36]], .032, tan, 6, 6, 1, .15)
      b.ball(0x2a1c14, s * .09, 4.81, 1.36, .042, .046, .042, 8, 6, 1)
      b.ball(0x2a1c14, s * .045, 4.31, 1.91, .018, .016, .024, 6, 5, 1)
    }
    // 4 slender legs + hooves & swaying tufted tail
    b.leg(.27, 2.02, .64, 1.05, .66, .68, .135, .072, tan, 0x261f1b, [2, 3])
    b.leg(.26, 1.92, -.74, .98, -.78, -.74, .145, .072, tan, 0x261f1b, [3, 2])
    b.thread([[0, 2.08, -.94], [0, 1.55, -1.06], [0, 1.12, -1.04]], .028, tan, 10, 6, 4, .25)
    b.ball(0x2a1c14, 0, 1.04, -1.04, .048, .14, .048, 8, 6, 4)
    return b.done()
  }

  // 2. ELEPHANT (코끼리): Wrinkled grey barrel, flapping fan ears, S-curved trunk & ivory tusks
  function makeElephant() {
    const b = sculpture(), grey = 0x848a92, darkGrey = 0x676d75, ivory = 0xfbf5e4
    b.loft([
      [-1.52, 1.72, .06, .06], [-1.36, 1.82, .56, .52], [-.85, 1.96, .84, .76],
      [-.12, 2.04, .92, .82], [.62, 2.02, .88, .76], [1.12, 1.96, .64, .56], [1.34, 1.92, .22, .22]
    ], (u, v) => blend(darkGrey, grey, .45 + .45 * cos(tau * v)), 38, 24, false, 9)
    // Cranium dome
    b.ball(grey, 0, 2.22, 1.42, .58, .62, .56, 18, 14, 0, .15)
    b.ball(grey, 0, 2.46, 1.48, .48, .38, .42, 14, 10, 0)
    b.eye(.49, 2.24, 1.68, .055, 0x4b3826, 0)
    // Flapping fan-shaped ears (bone 2)
    for (const s of [-1, 1]) {
      b.patch(
        [[s * .48, 2.48, 1.38], [s * .52, 2.05, 1.32], [s * .44, 1.58, 1.36]],
        [[s * 1.12, 2.52, 1.06], [s * 1.24, 1.95, 1.02], [s * .88, 1.44, 1.18]],
        (u, v) => blend(grey, 0x9aa0a8, v * .6), 12, 7, 2, .05
      )
      // Curved ivory tusks
      b.thread([
        [s * .28, 1.82, 1.72], [s * .34, 1.52, 2.06], [s * .32, 1.48, 2.42], [s * .27, 1.64, 2.66]
      ], .068, ivory, 14, 8, 0, .78)
    }
    // Muscular S-curved trunk (bone 1)
    b.thread([
      [0, 2.02, 1.82], [0, 1.62, 2.05], [0, 1.08, 2.12], [0, .62, 2.02], [0, .44, 2.22]
    ], u => .24 * (1 - u * .56), grey, 22, 12, 1, 0)
    // 4 thick pillar legs + toenails
    b.leg(.46, 1.56, .82, .78, .82, .83, .28, .25, grey, 0x747a82, [3, 3])
    b.leg(.45, 1.56, -.88, .78, -.88, -.87, .29, .25, grey, 0x747a82, [3, 3])
    for (const s of [-1, 1]) for (const z of [.83, -.87]) for (let k = -1; k <= 1; k++) {
      b.ball(0xdad4c6, s * .42 + k * .075, .05, z + .23, .04, .045, .03, 6, 5)
    }
    b.thread([[0, 1.82, -1.44], [0, 1.22, -1.58], [0, .86, -1.56]], .035, darkGrey, 10, 6, 4, .3)
    return b.done()
  }

  // 3. GIANT PANDA (자이언트 판다 — sitting bamboo eater & walking explorer)
  function makePanda(sitting) {
    const b = sculpture(), furW = 0xfaf8f2, furB = 0x1a1c22, bamboo = 0x5fb844
    if (sitting) {
      // Plump upright pear-shaped torso (region 9 -> shader anti-aliased saddle band!)
      b.loft([
        [.02, -.05, .04, .04], [.12, -.04, .48, .54], [.44, -.02, .54, .56],
        [.82, .01, .46, .48], [1.08, .04, .34, .36], [1.22, .06, .12, .12]
      ], furW, 34, 24, true, 9)
      // Rounded head, chubby cheeks, muzzle, ears & iconic black eye patches
      b.ball(furW, 0, 1.34, .14, .39, .36, .37, 20, 16, 1)
      b.ball(furW, 0, 1.25, .45, .18, .15, .17, 14, 10, 1)
      b.ball(furB, 0, 1.30, .60, .065, .048, .045, 10, 7, 1)
      for (const s of [-1, 1]) {
        b.ball(furB, s * .29, 1.63, .08, .13, .13, .08, 12, 9, 1)
        b.ball(furB, s * .15, 1.38, .44, .105, .125, .055, 12, 9, 1, .15, s * -.28)
        b.ball(0x111318, s * .15, 1.40, .485, .038, .038, .025, 8, 6, 1)
        b.ball(0xffffff, s * .16, 1.415, .504, .014, .014, .012, 6, 4, 1)
        // Outstretched hind legs + cute paw pads!
        b.thread([[s * .32, .24, .12], [s * .38, .19, .46], [s * .40, .20, .68]], .175, furB, 10, 10, 0, .08)
        b.ball(0x36343a, s * .40, .21, .71, .14, .16, .06, 10, 8)
        b.ball(0x524c52, s * .40, .18, .75, .065, .055, .03, 8, 6)
      }
      // Left resting arm & Right bamboo-munching arm (bone 1)
      b.thread([[-.38, .92, .06], [-.44, .68, .28], [-.32, .56, .46]], .145, furB, 10, 9, 0, .12)
      b.thread([[.38, .94, .06], [.42, .78, .34], [.22, .86, .52]], .145, furB, 10, 9, 1, .12)
      // Held fresh bamboo culm & leafy sprays!
      b.thread([[.06, .62, .46], [.18, .96, .54], [.32, 1.38, .60]], .032, bamboo, 10, 7, 1, .15)
      for (const [ly, side] of [[1.05, 1], [1.22, -1], [1.34, 1]]) {
        b.patch([[.24, ly, .57], [.28, ly + .04, .58]],
          [[.24 + side * .26, ly + .14, .64], [.24 + side * .18, ly - .04, .62]], 0x76cf58, 6, 3, 1, .02)
      }
    } else {
      // Walking four-legged panda
      b.loft([
        [-.66, .58, .05, .05], [-.54, .60, .36, .38], [-.12, .62, .42, .43],
        [.28, .64, .41, .41], [.54, .63, .30, .31], [.66, .62, .10, .10]
      ], furW, 32, 22, false, 9)
      b.ball(furW, 0, .74, .74, .32, .30, .31, 18, 14, 1)
      b.ball(furW, 0, .66, 1.0, .15, .12, .14, 12, 9, 1)
      b.ball(furB, 0, .70, 1.13, .052, .04, .04, 8, 6, 1)
      for (const s of [-1, 1]) {
        b.ball(furB, s * .24, .98, .69, .105, .105, .065, 10, 8, 1)
        b.ball(furB, s * .12, .77, .99, .088, .10, .045, 10, 8, 1, .12, s * -.26)
        b.ball(0xffffff, s * .13, .80, 1.03, .013, .013, .01, 6, 4, 1)
      }
      b.leg(.23, .52, .36, .26, .37, .38, .145, .125, furB, furB, [2, 3])
      b.leg(.23, .50, -.38, .25, -.39, -.38, .145, .125, furB, furB, [3, 2])
    }
    return b.done()
  }

  // 4. RED PANDA (레서판다): Russet coat, white facial mask & ringed fluffy tail
  function makeRedPanda() {
    const b = sculpture(), rust = 0xc94b24, dark = 0x281a16, cream = 0xfaf0e2
    b.loft([
      [-.38, .26, .04, .04], [-.28, .28, .15, .16], [0, .29, .17, .175],
      [.24, .29, .15, .155], [.36, .28, .07, .07]
    ], (u, v) => cos(tau * v) < -.25 ? dark : rust, 26, 18, false, 0)
    b.ball(rust, 0, .36, .40, .15, .14, .15, 16, 12, 1)
    b.ball(cream, 0, .32, .53, .085, .07, .08, 12, 9, 1)
    b.ball(dark, 0, .34, .60, .028, .024, .024, 8, 6, 1)
    for (const s of [-1, 1]) {
      b.ball(cream, s * .08, .37, .51, .048, .055, .025, 8, 6, 1)
      b.ball(dark, s * .065, .38, .535, .022, .022, .016, 8, 6, 1)
      b.patch([[s * .07, .46, .37], [s * .16, .43, .36]], [[s * .14, .55, .37], [s * .19, .51, .36]], cream, 5, 3, 1)
    }
    b.leg(.10, .24, .20, .12, .20, .21, .062, .052, dark, dark, [2, 3])
    b.leg(.10, .24, -.20, .12, -.20, -.20, .062, .052, dark, dark, [3, 2])
    // Fluffy arched ringed tail (bone 4 + region 9 for alternating tail bands -> bone 14)
    b.thread([
      [0, .27, -.35], [0, .31, -.56], [0, .27, -.78], [0, .21, -.96]
    ], u => .095 * sin(PI * (.15 + u * .75)) + .035, rust, 20, 12, 14, 0)
    return b.done()
  }

  // 5. LION & LIONESS (사자): Muscular feline body, layered mahogany mane & tufted tail
  function makeLion(male) {
    const b = sculpture(), tawny = 0xdba24c, belly = 0xf4dfb4, mane = 0x6e3a18, maneGold = 0xa86428
    b.loft([
      [-.86, .76, .04, .04], [-.74, .80, .27, .24], [-.32, .82, .32, .27],
      [.18, .86, .38, .32], [.58, .88, .35, .30], [.76, .88, .16, .16]
    ], (u, v) => cos(tau * v) < -.45 ? belly : tawny, 32, 20, false, 0)
    if (male) {
      b.loft([
        [.32, .88, .38, .35], [.56, .94, .52, .48], [.78, .98, .50, .46], [.94, .98, .32, .30]
      ], (u, v) => blend(mane, maneGold, .35 + .45 * cos(tau * v) + u * .2), 18, 20, false, 1)
    }
    b.ball(tawny, 0, 1.02, .92, .24, .23, .26, 16, 12, 1)
    b.ball(belly, 0, .95, 1.15, .14, .12, .15, 12, 10, 1)
    b.ball(0x3a221c, 0, .99, 1.28, .045, .034, .035, 8, 6, 1)
    b.eye(.14, 1.06, 1.08, .036, 0xd4942a, 1)
    if (!male) {
      for (const s of [-1, 1]) b.ball(tawny, s * .18, 1.20, .86, .075, .08, .04, 8, 6, 1)
    }
    b.leg(.19, .74, .52, .38, .53, .55, .11, .078, tawny, belly, [2, 3])
    b.leg(.19, .72, -.58, .37, -.62, -.58, .115, .078, tawny, belly, [3, 2])
    b.thread([[0, .82, -.82], [0, .54, -1.08], [0, .58, -1.26]], .032, tawny, 12, 6, 4, .2)
    b.ball(mane, 0, .60, -1.28, .052, .052, .075, 8, 6, 4)
    return b.done()
  }

  // 6. WHITE TIGER & ZEBRA (백호 · 얼룩말 — crisp object-space fwidth stripes!)
  function makeTiger() {
    const b = sculpture(), ivory = 0xf7f4ec
    b.loft([
      [-.88, .72, .04, .04], [-.74, .76, .26, .24], [-.28, .80, .33, .28],
      [.24, .82, .36, .31], [.62, .84, .32, .28], [.78, .84, .14, .14]
    ], ivory, 34, 22, false, 9)
    b.ball(ivory, 0, .96, .92, .24, .22, .25, 16, 12, 11)
    b.ball(0xffffff, 0, .90, 1.13, .13, .11, .14, 12, 9, 1)
    b.ball(0xd97c84, 0, .93, 1.26, .042, .032, .03, 8, 6, 1)
    b.eye(.135, 1.0, 1.06, .035, 0x62b8e8, 1)
    for (const s of [-1, 1]) b.ball(0x1f2026, s * .18, 1.13, .86, .075, .075, .04, 8, 6, 1)
    b.leg(.18, .70, .52, .36, .52, .54, .11, .08, ivory, ivory, [2, 3])
    b.leg(.18, .68, -.58, .35, -.61, -.57, .115, .08, ivory, ivory, [3, 2])
    b.thread([[0, .76, -.84], [0, .52, -1.14], [0, .56, -1.36]], .042, ivory, 14, 8, 14, .18)
    return b.done()
  }

  function makeZebra() {
    const b = sculpture(), white = 0xf7f6f2, dark = 0x1e2026
    b.loft([
      [-.78, 1.02, .04, .04], [-.66, 1.06, .30, .27], [-.22, 1.08, .35, .31],
      [.26, 1.10, .36, .31], [.58, 1.12, .28, .25], [.72, 1.14, .12, .12]
    ], white, 34, 22, false, 9)
    // Arched equine neck + upright mohawk mane + dark muzzle
    b.thread([[0, 1.14, .54], [0, 1.46, .74], [0, 1.72, .88]], u => .21 * (1 - u * .35), white, 14, 12, 11, 0)
    b.patch([[0, 1.22, .42], [0, 1.52, .62], [0, 1.78, .79]],
      [[0, 1.28, .34], [0, 1.58, .54], [0, 1.84, .72]], dark, 12, 3, 1)
    b.loft([
      [.78, 1.74, .05, .05], [.88, 1.74, .15, .13], [1.06, 1.66, .12, .10], [1.22, 1.58, .085, .075]
    ], (u) => u > .68 ? dark : white, 14, 12, false, 11)
    b.eye(.11, 1.74, .96, .034, 0x3b2a1e, 1)
    for (const s of [-1, 1]) b.thread([[s * .08, 1.82, .84], [s * .13, 1.96, .82]], .036, white, 6, 6, 1, .6)
    b.leg(.17, .98, .48, .52, .49, .50, .095, .055, white, dark, [2, 3])
    b.leg(.17, .98, -.54, .52, -.57, -.54, .10, .055, white, dark, [3, 2])
    b.thread([[0, 1.08, -.74], [0, .68, -.88]], .028, dark, 8, 6, 4, .3)
    return b.done()
  }

  // 7. WHITE RHINO & PINK FLAMINGO (흰코뿔소 · 홍학)
  function makeRhino() {
    const b = sculpture(), slate = 0x8a8d92, horn = 0xe6dec8
    b.loft([
      [-1.12, 1.02, .06, .06], [-.96, 1.12, .44, .42], [-.38, 1.18, .54, .50],
      [.28, 1.24, .58, .52], [.68, 1.28, .52, .44], [.92, 1.14, .28, .26]
    ], (u, v) => blend(0x6e7176, slate, .4 + .5 * cos(tau * v)), 32, 22, false, 0)
    b.loft([
      [.86, 1.08, .28, .24], [1.14, .96, .24, .21], [1.42, .82, .18, .18], [1.54, .76, .11, .14]
    ], slate, 16, 14, false, 1)
    b.thread([[0, .86, 1.44], [0, 1.16, 1.58], [0, 1.46, 1.56]], .085, horn, 10, 8, 1, .84)
    b.thread([[0, .94, 1.26], [0, 1.14, 1.32]], .06, horn, 7, 7, 1, .8)
    b.eye(.20, 1.02, 1.16, .032, 0x3a2c20, 1)
    b.leg(.28, .92, .56, .46, .56, .57, .18, .15, slate, 0x5c5e63, [2, 3])
    b.leg(.28, .92, -.64, .46, -.64, -.63, .19, .15, slate, 0x5c5e63, [3, 2])
    return b.done()
  }

  function makeFlamingo() {
    const b = sculpture(), coral = 0xff7696, wing = 0xf24973, legCol = 0xe8748c
    b.loft([
      [-.26, .82, .02, .02], [-.16, .86, .14, .12], [.04, .88, .17, .15],
      [.20, .88, .13, .12], [.28, .87, .05, .05]
    ], (u, v) => cos(tau * v) > .2 ? wing : coral, 18, 14, false, 0)
    // Graceful S-curved flamingo neck + hooked black-tipped bill (bone 1)
    b.thread([
      [0, .90, .24], [0, 1.08, .36], [0, 1.32, .26], [0, 1.54, .34], [0, 1.58, .44]
    ], .036, coral, 18, 8, 1, .22)
    b.ball(coral, 0, 1.57, .45, .055, .052, .065, 10, 8, 1)
    b.thread([[0, 1.56, .50], [0, 1.52, .58], [0, 1.44, .60]], .028, (u) => u > .45 ? 0x1a1c22 : 0xfff0ea, 8, 6, 1, .55)
    b.leg(.055, .78, .02, .42, -.02, .02, .022, .018, legCol, legCol, [2, 3])
    return b.done()
  }

  const makers = {
    giraffe: makeGiraffe,
    elephant: makeElephant,
    pandaSit: () => makePanda(true),
    pandaWalk: () => makePanda(false),
    redPanda: makeRedPanda,
    lionMale: () => makeLion(true),
    lioness: () => makeLion(false),
    tiger: makeTiger,
    zebra: makeZebra,
    rhino: makeRhino,
    flamingo: makeFlamingo
  }

  // GPU bone vertex deformation (head/neck browsing, ear flapping, walking stride, tail swish)
  const motions = {
    giraffe: `
      float sw = sin(t * 1.05 + id);
      if(bId == 1. || bId == 11.){
        float k = smoothstep(2.35, 4.5, p.y);
        p.z += sw * .22 * k; p.y -= abs(sw) * .08 * k; p.x += sin(t * .7 + id) * .12 * k;
      }
      if(bId == 4.) p.x += sin(t * 3.1 + id) * .14 * smoothstep(2.1, 1.0, p.y);
    `,
    elephant: `
      if(bId == 1.){
        float k = smoothstep(2.0, .45, p.y);
        p.z += sin(t * 1.65 + id) * .22 * k; p.x += cos(t * 1.2 + id) * .16 * k;
      }
      if(bId == 2.){
        float flap = (.12 + .18 * max(0., sin(t * 2.3 + id))) * smoothstep(.45, 1.25, abs(p.x));
        p.z -= flap * .75; p.x *= 1. - flap * .15;
      }
      if(bId == 4.) p.x += sin(t * 2.6 + id) * .12 * smoothstep(1.8, .85, p.y);
    `,
    pandaSit: `
      if(bId == 1.){
        float chew = sin(t * 3.8 + id);
        if(p.y > 1.12){ p.y += chew * .016; p.x += sin(t * .9 + id) * .035; }
        else { p.y += chew * .045; p.z -= chew * .025; }
      }
      p.y *= 1. + .012 * sin(t * 1.9 + id);
    `,
    walkQuad: `
      float g = sin(t * 2.8 + id);
      if(bId == 2.) p.z += g * .14 * smoothstep(.95, .02, p.y);
      if(bId == 3.) p.z -= g * .14 * smoothstep(.95, .02, p.y);
      if(bId == 1. || bId == 11.) p.x += sin(t * 1.4 + id) * .045;
      if(bId == 4. || bId == 14.) p.x += sin(t * 3.4 + id) * .09;
    `,
    flamingo: `
      if(bId == 1.){
        float k = smoothstep(.88, 1.58, p.y);
        p.z += sin(t * 1.5 + id) * .12 * k; p.y -= max(0., sin(t * 1.5 + id)) * .16 * k;
      }
    `
  }

  // Object-space fwidth-antialiased coat markings — razor sharp at ANY zoom level!
  const patterns = {
    giraffe: `
      if((region > 8.5 && region < 9.5 || region > 10.5 && region < 11.5) && objectCoord.y > 1.72){
        vec3 q = objectCoord * 4.6;
        vec3 cell = floor(q), fr = fract(q);
        float d1 = 8., d2 = 8.;
        for(int xi=-1;xi<=1;xi++)for(int yi=-1;yi<=1;yi++)for(int zi=-1;zi<=1;zi++){
          vec3 o = vec3(float(xi),float(yi),float(zi));
          vec3 h = fract(sin(vec3(
            dot(cell+o,vec3(127.1,311.7,74.7)),
            dot(cell+o,vec3(269.5,183.3,246.1)),
            dot(cell+o,vec3(113.5,271.9,124.6))
          ))*43758.5453);
          float d = length(o + h * .82 - fr);
          if(d < d1){ d2 = d1; d1 = d; } else if(d < d2){ d2 = d; }
        }
        float edge = d2 - d1;
        float aa = clamp(length(fwidth(q)) * .55, .012, .14);
        float spot = smoothstep(.075 - aa, .085 + aa, edge);
        float bellyMask = smoothstep(1.75, 2.02, objectCoord.y);
        diffuseColor.rgb = mix(vec3(.96,.88,.70), mix(vec3(.95,.86,.67), vec3(.61,.32,.12), spot), bellyMask);
      }
    `,
    pandaSit: `
      if(region > 8.5 && region < 9.5){
        float band = 1. - smoothstep(.18 - aa, .19 + aa, abs(objectCoord.y - .86 + abs(objectCoord.x) * .22));
        diffuseColor.rgb = mix(vec3(.97,.96,.93), vec3(.10,.11,.14), band);
      }
    `,
    pandaWalk: `
      if(region > 8.5 && region < 9.5){
        float band = 1. - smoothstep(.18 - aa, .19 + aa, abs(objectCoord.z - .34));
        diffuseColor.rgb = mix(vec3(.97,.96,.93), vec3(.10,.11,.14), band);
      }
    `,
    redPanda: `
      if(region > 13.5){
        float ring = .5 + .5 * sin(objectCoord.z * 34.);
        diffuseColor.rgb = mix(vec3(.18,.11,.09), vec3(.84,.33,.15), smoothstep(.45 - aa*4., .55 + aa*4., ring));
      }
    `,
    tiger: `
      if(region > 8.5){
        float w = sin(objectCoord.z * 21. + sin(objectCoord.y * 10.) * 1.6 + abs(objectCoord.x) * 4.);
        float stripe = smoothstep(.62 - aa*8., .72 + aa*8., w) * smoothstep(.58, .75, objectCoord.y);
        diffuseColor.rgb = mix(vec3(.97,.95,.91), vec3(.13,.13,.16), stripe * .88);
      }
    `,
    zebra: `
      if(region > 8.5){
        float coord = objectCoord.z * 26. + objectCoord.y * 7. + sin(objectCoord.y * 12.) * .8;
        float stripe = .5 + .5 * sin(coord);
        float sMask = smoothstep(.46 - aa*9., .54 + aa*9., stripe);
        diffuseColor.rgb = mix(vec3(.11,.12,.15), vec3(.97,.96,.94), sMask);
      }
    `
  }

  function getModel(kind) {
    if (models.has(kind)) return models.get(kind)
    const g = makers[kind]()
    const motion = kind === 'giraffe' ? motions.giraffe
      : kind === 'elephant' ? motions.elephant
      : kind === 'pandaSit' ? motions.pandaSit
      : kind === 'flamingo' ? motions.flamingo
      : motions.walkQuad
    const mat = new T.MeshLambertMaterial({ vertexColors: true })
    mat.customProgramCacheKey = () => 'everland-wildlife-' + kind
    mat.onBeforeCompile = s => {
      s.uniforms.wildTime = clock
      s.vertexShader = 'uniform float wildTime;attribute float bone;varying vec3 objectCoord;varying float region;\n' +
        s.vertexShader.replace('#include <begin_vertex>', `
          vec3 p = position;
          float t = wildTime;
          float bId = bone;
          #ifdef USE_INSTANCING
            float id = float(gl_InstanceID) * 2.399963;
          #else
            float id = 0.0;
          #endif
          ${motion}
          vec3 transformed = p;
          objectCoord = position;
          region = bone;
        `)
      if (patterns[kind]) {
        s.fragmentShader = 'varying vec3 objectCoord;varying float region;\n' +
          s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
            float aa = clamp(length(fwidth(objectCoord)) * .6, .003, .035);
            ${patterns[kind]}
          `)
      } else {
        s.fragmentShader = 'varying vec3 objectCoord;varying float region;\n' + s.fragmentShader
      }
    }
    const asset = { g, mat }
    models.set(kind, asset)
    return asset
  }

  function createSingle(kind, scale = 1) {
    const { g, mat } = getModel(kind)
    const mesh = new T.Mesh(g, mat)
    mesh.scale.setScalar(scale)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.userData.animalKind = kind
    return mesh
  }

  function createHerd(parent, kind, placements) {
    const { g, mat } = getModel(kind)
    const mesh = new T.InstancedMesh(g, mat, placements.length)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.userData.animalKind = kind
    const dummy = new T.Object3D(), tint = new C()
    placements.forEach(([x, y, z, rot = 0, sc = 1, shade = 1], i) => {
      dummy.position.set(x, y, z)
      dummy.rotation.set(0, rot, 0)
      dummy.scale.setScalar(sc)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, tint.setScalar(shade))
    })
    mesh.computeBoundingSphere()
    parent.add(mesh)
    return mesh
  }

  return {
    createSingle,
    createHerd,
    update(seconds) { clock.value = seconds }
  }
}
