// Sculpted architectural landmarks and wildlife across Everland's 5 themed zones:
// Global Fair (Magic Tree, Main Gate, Onion Domes), European Adventure (Temple,
// Holland Windmill, Rose Castle, Snow Buster), Magic Land & American Adventure
// (Royal Jubilee Carousel, Rolling X-Train), and Zootopia (Panda World, Safari & Lost Valley).

export function createZones(T, map, heightAt) {
  const { sin, cos, PI, atan2, hypot, max, min } = Math
  const tau = PI * 2, V = T.Vector3
  const group = new T.Group()
  group.name = '에버랜드 5대 테마 구역'
  const night = { value: 0 }, snow = { value: 0 }

  const material = new T.MeshLambertMaterial({ vertexColors: true })
  material.onBeforeCompile = s => {
    s.uniforms.zoneNight = night
    s.uniforms.zoneSnow = snow
    s.vertexShader = 'attribute float bulb;varying float lit;varying float upN;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlit=bulb;upN=normal.y;')
    s.fragmentShader = 'uniform float zoneNight,zoneSnow;varying float lit;varying float upN;\n' +
      s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\nif(lit<-.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,1.),zoneSnow*smoothstep(.2,.65,upN)*.82);\ntotalEmissiveRadiance+=max(0.,lit)*zoneNight*vColor.rgb;')
  }
  material.customProgramCacheKey = () => 'everland-zones-v1'

  const cube = new T.BoxGeometry(), gem = new T.IcosahedronGeometry(1, 0), sphere = new T.IcosahedronGeometry(1, 1)
  const cache = new Map(), mat = new T.Matrix4(), nmat = new T.Matrix3(), quat = new T.Quaternion()
  const tint = new T.Color(), tmp = new V(), scale = new V(), up = new V(0, 1, 0)

  function node(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g
  }

  function builder(parent, cast = true) {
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
    function ball(c, x, y, z, r, light = 0, h = r, d = r, smoothBall = false) { add(smoothBall ? sphere : gem, c, x, y, z, r, h, d, 0, light) }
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
    function hoop(c, x, y, z, r, width, light = 0, count = 28, tiltX = PI / 2, rotY = 0) {
      const key = 'h' + r.toFixed(2) + '/' + width.toFixed(3) + '/' + count + '/' + tiltX.toFixed(2)
      if (!cache.has(key)) {
        const g = new T.TorusGeometry(r, width, 6, count)
        if (tiltX) g.rotateX(tiltX)
        cache.set(key, g)
      }
      add(cache.get(key), c, x, y, z, 1, 1, 1, rotY, light)
    }
    function build() {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
      geo.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      geo.setAttribute('bulb', new T.Float32BufferAttribute(glow, 1))
      geo.setIndex(indices); geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo, material)
      mesh.receiveShadow = true; mesh.castShadow = cast
      parent.add(mesh)
      return mesh
    }
    return { box, ball, tube, beam, hoop, build }
  }

  const cream = 0xfaf0dc, ivory = 0xfffaf0, gold = 0xf5b841, amber = 0xffdc6b,
    terracotta = 0xc9583e, teal = 0x2c8a88, royal = 0x2a69ac, cocoa = 0x614334,
    sand = 0xe4cca8, brick = 0xb55742, slate = 0x4c5d70, emerald = 0x4e9c54

  const b = builder(group)

  // =========================================================================
  // 1. GLOBAL FAIR: Main Entrance Gate, Oriental Onion Domes & Magic Tree
  // =========================================================================
  {
    const gx = -8, gz = -348, gy = heightAt(gx, gz)
    // Grand Entrance Colonnade & Twin Gate Towers
    for (let i = -3; i <= 3; i++) {
      const px = gx + i * 7.8
      b.box(cream, px, gy + 3.6, gz, 2.2, 7.6, 2.6, 0, -1)
      b.tube(gold, px, gy + 8.3, gz, 1.5, 1.8, .2, 10, -1)
      b.ball(amber, px, gy + 9.4, gz, .36, 1.8)
    }
    b.box(sand, gx, gy + 7.1, gz, 52, 1.5, 3.2, 0, -1)
    b.box(royal, gx, gy + 8.2, gz, 22, 1.4, 2.6, 0, -1)
    // Central Entrance Dome
    b.tube(cream, gx, gy + 10.2, gz, 5.2, 3.2, 4.8, 16, -1)
    b.ball(teal, gx, gy + 13.2, gz, 4.9, 0, 3.8, 4.9, true)
    b.tube(gold, gx, gy + 17.6, gz, .22, 3.2, .05, 8, .6)
    b.ball(amber, gx, gy + 19.3, gz, .42, 2.2)

    // Global Fair Oriental & Victorian Domes flanking Main Street
    for (const [dx, dz, col, r] of [[28, -252, teal, 5.6], [36, -228, gold, 4.2], [-44, -268, royal, 5.4], [-52, -238, terracotta, 4.4]]) {
      const y = heightAt(dx, dz) + 11.5
      b.tube(cream, dx, y, dz, r * .88, 5.5, r * .84, 14, -1)
      b.ball(col, dx, y + 3.8, dz, r, 0, r * .82, r, true)
      b.tube(gold, dx, y + 3.8 + r * .95, dz, .2, 2.8, .04, 8)
      b.ball(amber, dx, y + 5.2 + r * .95, dz, .35, 2.1)
      for (let k = 0; k < 10; k++) {
        const a = k * tau / 10
        b.ball(amber, dx + sin(a) * r * .92, y + 2.4, dz + cos(a) * r * .92, .18, 1.9)
      }
    }
  }

  // Magic Tree (매직트리) at (-18, -210) — seasonal canopy & warm night lanterns
  const magicTreePos = [-18, heightAt(-18, -210), -210]
  const magicCanopy = node(group, magicTreePos[0], magicTreePos[1], magicTreePos[2])
  let magicLeavesMesh
  {
    const [mx, my, mz] = magicTreePos
    // Circular stone planter bed
    b.tube(sand, mx, my + .55, mz, 9.5, 1.1, 9.2, 24, -1)
    b.hoop(gold, mx, my + 1.15, mz, 9.2, .16, 1.1, 28)
    // Sculpted gnarled fantasy trunk & spreading limbs
    b.tube(0x6e4b3a, mx, my + 4.8, mz, 2.9, 8.6, 1.85, 12)
    for (let i = 0; i < 7; i++) {
      const a = i * tau / 7 + .2
      b.beam(0x634233, [mx + sin(a) * 3.8, my + .8, mz + cos(a) * 3.8], [mx + sin(a) * 1.4, my + 4.4, mz + cos(a) * 1.4], .95)
      const bx = mx + sin(a) * 6.8, bz = mz + cos(a) * 6.8, by = my + 10.8 + (i % 2) * 1.6
      b.beam(0x6e4b3a, [mx + sin(a) * .9, my + 7.5, mz + cos(a) * .9], [bx, by, bz], .85)
      // Hanging glowing lanterns under each bough!
      b.beam(gold, [bx * .85 + mx * .15, by - .4, bz * .85 + mz * .15], [bx * .85 + mx * .15, by - 2.1, bz * .85 + mz * .15], .07)
      b.ball(i % 2 ? 0xff7898 : amber, bx * .85 + mx * .15, by - 2.35, bz * .85 + mz * .15, .48, 2.4)
    }
    // Separate mesh for Magic Tree foliage clusters so season colors swap dynamically!
    const leafGeo = new T.IcosahedronGeometry(1, 1)
    const clusters = [
      [0, 14.6, 0, 5.6], [-5.8, 12.2, -3.2, 4.1], [6.1, 12.4, -2.6, 4.2],
      [-4.2, 12.6, 5.4, 4.0], [4.9, 12.0, 5.1, 4.1], [0, 11.8, -6.5, 3.8],
      [-6.8, 11.4, 1.8, 3.6], [6.7, 11.6, 1.9, 3.6]
    ]
    magicLeavesMesh = new T.InstancedMesh(leafGeo, new T.MeshLambertMaterial({ color: 0x72be59 }), clusters.length)
    magicLeavesMesh.castShadow = magicLeavesMesh.receiveShadow = true
    clusters.forEach(([cx, cy, cz, r], idx) => {
      mat.compose(tmp.set(cx, cy, cz), quat.identity(), scale.set(r * 1.15, r * .82, r * 1.15))
      magicLeavesMesh.setMatrixAt(idx, mat)
    })
    magicCanopy.add(magicLeavesMesh)
    // Twinkling fairy bulbs across Magic Tree crown
    const tb = builder(magicCanopy, false)
    clusters.forEach(([cx, cy, cz, r], idx) => {
      for (let k = 0; k < 6; k++) {
        const a = k * tau / 6 + idx
        tb.ball(k % 2 ? amber : 0xff9ec4, cx + sin(a) * r * 1.04, cy - .3 + (k % 3) * .5, cz + cos(a) * r * 1.04, .24, 2.5)
      }
    })
    tb.build()
  }

  // =========================================================================
  // 2. EUROPEAN ADVENTURE: Classical Temple, Windmill, Holland Gables, Rose Castle
  // =========================================================================
  const windmillSails = node(group)
  {
    // Four Seasons Garden Classical Temple Colonnade (-302, 178)
    const tx = -302, tz = 178, ty = heightAt(tx, tz)
    b.box(ivory, tx, ty + .8, tz, 64, 1.6, 10, 0, -1)
    for (let i = -7; i <= 7; i++) {
      const a = i * .075, px = tx + sin(a) * 38, pz = tz - (1 - cos(a)) * 18
      b.tube(ivory, px, ty + 5.8, pz, .72, 8.6, .64, 12, -1)
      b.box(cream, px, ty + 10.4, pz, 3.4, .9, 2.2, -a, -1)
      if (i % 2 === 0) b.ball(amber, px, ty + 9.7, pz - 1.1, .26, 2.0)
    }
    // Central Temple Pediment & Rotunda Dome
    b.box(ivory, tx, ty + 6.4, tz + 1.5, 16, 9.8, 7.5, 0, -1)
    b.tube(cream, tx, ty + 13.2, tz + 1.5, 5.8, 3.6, 5.5, 16, -1)
    b.ball(gold, tx, ty + 16.2, tz + 1.5, 5.4, .35, 3.8, 5.4, true)
    b.ball(amber, tx, ty + 20.5, tz + 1.5, .5, 2.6)

    // Dutch Windmill at (-348, 156) with rotating wooden lattice sails!
    const wx = -348, wz = 156, wy = heightAt(wx, wz)
    b.tube(brick, wx, wy + 3.2, wz, 5.4, 6.4, 4.6, 8, -1)
    b.tube(0x5c4334, wx, wy + 9.8, wz, 4.5, 7.2, 3.1, 8, -1)
    b.ball(0x3f332c, wx, wy + 14.1, wz, 3.3, 0, 2.6, 3.3, true)
    b.hoop(cream, wx, wy + 6.5, wz, 4.9, .22, .6, 16)
    windmillSails.position.set(wx, wy + 13.6, wz - 3.35)
    const sb = builder(windmillSails)
    sb.tube(gold, 0, 0, 0, .55, 1.2, .55, 10)
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2
      const dx = cos(a), dy = sin(a)
      sb.beam(cocoa, [0, 0, 0], [dx * 9.6, dy * 9.6, 0], .34)
      sb.beam(cream, [dx * 2.2 - dy * .9, dy * 2.2 + dx * .9, .05], [dx * 9.3 - dy * .9, dy * 9.3 + dx * .9, .05], .16, .08, .5)
      for (let r = 2.6; r <= 9.2; r += 1.3) {
        sb.beam(ivory, [dx * r, dy * r, .04], [dx * r - dy * 1.35, dy * r + dx * 1.35, .04], .12, .06, .7)
      }
    }
    sb.build()

    // Holland Village Stepped Dutch Gable Facades (-336..-318, 168)
    const gableColors = [0xd45b43, 0xe8a838, 0x3f7cac, 0xc94a38, 0xf2dfc4]
    for (let i = 0; i < 5; i++) {
      const hx = -335 + i * 7.4, hz = 171, hy = heightAt(hx, hz), col = gableColors[i]
      b.box(col, hx, hy + 4.4, hz, 6.8, 8.8, 8.5, 0, -1)
      for (let step = 0; step < 3; step++) {
        b.box(col, hx, hy + 9.4 + step * 1.15, hz, 5.4 - step * 1.6, 1.2, 8.2, 0, -1)
        b.box(ivory, hx, hy + 10.0 + step * 1.15, hz - 4.15, 5.6 - step * 1.6, .22, .35, 0, .8)
      }
    }

    // Rose Garden Arches & Rose Castle Gazebo (-198, 122)
    const rx = -198, rz = 122, ry = heightAt(rx, rz)
    b.tube(ivory, rx, ry + .5, rz, 6.4, 1.0, 6.2, 16, -1)
    for (let i = 0; i < 8; i++) {
      const a = i * tau / 8
      b.tube(ivory, rx + sin(a) * 4.8, ry + 3.4, rz + cos(a) * 4.8, .32, 4.8, .28, 10)
    }
    b.hoop(ivory, rx, ry + 5.9, rz, 4.8, .32, .8, 24)
    b.ball(0xd9486f, rx, ry + 7.2, rz, 4.7, .3, 2.8, 4.7, true)
    b.ball(amber, rx, ry + 10.2, rz, .38, 2.2)
    for (let k = -3; k <= 3; k++) {
      if (!k) continue
      const ax = rx + k * 11.5
      b.hoop(0xd93b63, ax, heightAt(ax, rz) + 2.2, rz, 2.4, .34, .35, 16, 0, PI / 2)
    }

    // Alpine Chalet at Snow Buster top (52, 218)
    const ax = 52, az = 218, ay = heightAt(ax, az)
    b.box(0xead6b8, ax, ay + 3.8, az, 18, 7.6, 11, -.6, -1)
    b.beam(0x6e4736, [ax - 9, ay + 10.5, az - 6], [ax + 9, ay + 10.5, az + 6], 13, 3.2, -1)
  }

  // =========================================================================
  // 3. MAGIC LAND & AMERICAN ADVENTURE: Royal Jubilee Carousel & Rolling X-Train
  // =========================================================================
  const carouselWheel = node(group, -352, heightAt(-352, 30.5), 30.5)
  const rollingTrain = node(group)
  let rollingCurve
  {
    // Royal Jubilee Carousel Pavilion (-352, 30.5)
    const cx = -352, cz = 30.5, cy = heightAt(cx, cz)
    b.tube(cream, cx, cy + .55, cz, 11.4, 1.1, 11.1, 28, -1)
    b.tube(ivory, cx, cy + 6.9, cz, 10.8, 1.4, 11.2, 28, .4)
    b.tube(gold, cx, cy + 9.6, cz, 11.0, 4.2, 1.2, 28, -1)
    b.ball(amber, cx, cy + 12.2, cz, .7, 2.5)
    for (let i = 0; i < 20; i++) {
      const a = i * tau / 20
      b.ball(i % 2 ? amber : 0xff7b9c, cx + sin(a) * 11.0, cy + 7.5, cz + cos(a) * 11.0, .26, 2.3)
    }
    const cb = builder(carouselWheel)
    cb.tube(0xdfc08e, 0, 1.15, 0, 9.6, .22, 9.6, 24)
    cb.tube(gold, 0, 3.8, 0, 1.8, 5.2, 1.8, 16, .5)
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16, r = i % 2 ? 7.6 : 5.4
      const hx = sin(a) * r, hz = cos(a) * r
      cb.tube(gold, hx, 3.8, hz, .07, 5.1, .07, 6, .8)
      cb.box(i % 3 === 0 ? ivory : i % 3 === 1 ? 0xf3d4a0 : 0xd98c6c, hx, 2.3 + (i % 2) * .45, hz, .55, .65, 1.35, a + PI / 2)
      cb.box(gold, hx + cos(a) * .4, 2.8 + (i % 2) * .45, hz - sin(a) * .4, .36, .6, .42, a + PI / 2)
    }
    cb.build()

    // Rolling X-Train (롤링엑스트레인) iconic red double-loop & corkscrew coaster at (-202, -138)
    const rx0 = -202, rz0 = -138, ry0 = heightAt(rx0, rz0)
    const rPts = []
    // Closed circuit with lift hill, twin vertical loops, and double corkscrew!
    const segs = 120
    for (let i = 0; i < segs; i++) {
      const u = i / segs, ang = u * tau
      let x = rx0 + cos(ang) * 34, z = rz0 + sin(ang) * 22
      let y = heightAt(x, z) + 3.5
      if (u < .22) {
        // Lift hill rising to +25m
        y += T.MathUtils.smoothstep(u, .02, .20) * 23
      } else if (u < .42) {
        // Twin vertical loops!
        const lu = (u - .22) / .20 * tau * 2
        x = rx0 - 12 - (u - .22) * 95
        z = rz0 - 16 + sin(lu) * 1.8
        y = ry0 + 13 - cos(lu) * 9.5
      } else if (u < .68) {
        // Banked turnaround + double corkscrew helix
        const cu = (u - .42) / .26 * tau * 2
        x = rx0 - 30 + (u - .42) * 210
        z = rz0 + 14 + cos(cu) * 5.2
        y = ry0 + 9.5 + sin(cu) * 5.2
      } else {
        y += (1 - T.MathUtils.smoothstep(u, .68, .95)) * 5.5
      }
      rPts.push(new V(x, y, z))
    }
    rollingCurve = new T.CatmullRomCurve3(rPts, true)
    const samples = rollingCurve.getPoints(180)
    for (let i = 0; i < samples.length - 1; i++) {
      const p1 = samples[i], p2 = samples[i + 1]
      b.beam(0xe03a3c, [p1.x, p1.y, p1.z], [p2.x, p2.y, p2.z], .68, .52)
      if (i % 5 === 0) {
        const gy = heightAt(p1.x, p1.z)
        if (p1.y - gy < 20 || i % 10 === 0) {
          b.beam(0xf2b938, [p1.x - 1.2, gy - .5, p1.z], [p1.x, p1.y - .3, p1.z], .36)
          b.beam(0xf2b938, [p1.x + 1.2, gy - .5, p1.z], [p1.x, p1.y - .3, p1.z], .36)
        }
      }
    }
    const rtb = builder(rollingTrain)
    for (let c = 0; c < 4; c++) {
      rtb.box(c === 0 ? 0x2978c9 : ivory, 0, .5, -c * 2.5, 1.55, 1.0, 2.15)
      rtb.box(0xe03a3c, 0, .28, -c * 2.5, 1.66, .32, 2.22, 0, .4)
    }
    rtb.build()
  }

  // =========================================================================
  // 4. ZOOTOPIA: Panda World Canopy, Lost Valley Canyon, Wildlife & Safari Trams
  // =========================================================================
  const giraffes = [], elephants = [], safariVehicles = []
  const safariCurve = new T.CatmullRomCurve3(map.tracks.safari.map(([x, z]) => new V(x, heightAt(x, z), z)), true)
  const snowTubes = []
  {
    // Panda World curved atrium dome & giant welcome panda sculpture (-69, -128)
    const px = -69, pz = -128, py = heightAt(px, pz)
    b.tube(0x74a957, px, py + 11.8, pz, 18.5, 1.6, 15.2, 24, -1)
    b.ball(0xdff2f9, px, py + 12.8, pz, 11.5, .25, 3.2, 9.5, true)
    // Welcome Giant Panda statue at Panda World entrance (-74, -148)
    const sx = -74, sz = -148, sy = heightAt(sx, sz)
    b.ball(ivory, sx, sy + 1.8, sz, 1.65, 0, 1.85, 1.55, true)
    b.ball(0x1f2228, sx, sy + 2.6, sz, 1.7, 0, .65, 1.6, true)
    b.ball(ivory, sx, sy + 3.65, sz, 1.25, 0, 1.15, 1.2, true)
    for (const s of [-1, 1]) {
      b.ball(0x1f2228, sx + s * .92, sy + 4.55, sz, .44, 0, .44, .32, true)
      b.ball(0x1f2228, sx + s * .46, sy + 3.78, sz + 1.02, .28, 0, .24, .18)
      b.tube(0x1f2228, sx + s * .95, sy + .7, sz + .3, .46, 1.4, .44, 10)
    }
    // Bamboo stalks around Panda World
    for (let i = 0; i < 36; i++) {
      const a = i * tau / 36, r = 21 + (i % 3) * 2.2
      const bx = px + sin(a) * r, bz = pz + cos(a) * r, by = heightAt(bx, bz)
      b.tube(0x5da146, bx, by + 3.4, bz, .16, 6.8, .12, 6)
      b.ball(0x74be56, bx, by + 6.7, bz, 1.25, 0, .9, 1.25)
    }

    // Lost Valley Sandstone Canyon Cliffs & Rock Archway (345..555, 42..215)
    const rocks = [
      [352, 68, 12, 14], [364, 54, 10, 11], [505, 88, 15, 16], [522, 102, 13, 14],
      [540, 138, 16, 19], [462, 138, 11, 13], [372, 168, 12, 11], [496, 198, 14, 15]
    ]
    for (const [rx, rz, rw, rh] of rocks) {
      const ry = heightAt(rx, rz)
      b.ball(0xc6986a, rx, ry + rh * .42, rz, rw, -1, rh * .62, rw * .84)
      b.ball(0xb38356, rx + rw * .35, ry + rh * .28, rz - rw * .25, rw * .7, -1, rh * .45, rw * .65)
    }
    // Twin Canyon Gateway Arch over the Safari track at (356, 74)
    const ay = heightAt(356, 74)
    b.beam(0xbf8f61, [348, ay, 69], [351, ay + 10.5, 72], 4.2)
    b.beam(0xbf8f61, [364, ay, 79], [361, ay + 10.5, 76], 4.2)
    b.beam(0xc99c6e, [349, ay + 10.2, 71], [363, ay + 10.2, 77], 3.6)

    // Flat-topped Savannah Acacia trees
    for (const [ax, az] of [[392, 108], [418, 124], [442, 96], [482, 128], [426, 174]]) {
      const y = heightAt(ax, az)
      b.tube(0x6e4e38, ax, y + 3.2, az, .42, 6.4, .28, 7)
      b.ball(0x6fa446, ax, y + 6.6, az, 4.8, 0, 1.15, 4.6)
    }

    // Lions on Pride Rock (502, 92) & White Tigers (374, 166)
    for (const [lx, lz, col] of [[501, 91, 0xd89f4e], [504, 94, 0xdfb068], [373, 166, 0xf4f2ec], [376, 168, 0xf4f2ec]]) {
      const ly = heightAt(lx, lz) + 6.5
      b.box(col, lx, ly + .7, lz, .8, .85, 1.85, .4)
      b.ball(col === 0xd89f4e ? 0x8f5626 : col, lx + .3, ly + 1.25, lz + .85, .58)
    }

    // Animated Giraffes (기린 5마리) with articulated necks
    for (const [gx, gz, rot] of [[396, 114, .4], [404, 119, 1.2], [414, 112, -.7], [422, 127, 2.1], [389, 125, -.2]]) {
      const gy = heightAt(gx, gz)
      const gNode = node(group, gx, gy, gz); gNode.rotation.y = rot
      const gb = builder(gNode)
      gb.box(0xe6a845, 0, 2.35, 0, .95, 1.15, 2.1)
      for (const sx of [-.34, .34]) for (const sz of [-.75, .75]) gb.tube(0xd9993b, sx, 1.05, sz, .14, 2.1, .11, 6)
      gb.build()
      const neck = node(gNode, 0, 2.75, .85)
      const nb = builder(neck)
      nb.beam(0xe6a845, [0, 0, 0], [0, 2.65, .72], .38)
      nb.box(0xd48b32, 0, 2.75, .95, .42, .44, .82)
      nb.build()
      giraffes.push(neck)
    }

    // Animated Elephants (코끼리 4마리) near Lost Valley river
    for (const [ex, ez, rot] of [[456, 152, .6], [465, 158, -.4], [472, 149, 1.5], [460, 164, .1]]) {
      const ey = max(heightAt(ex, ez), -8.3)
      const eNode = node(group, ex, ey, ez); eNode.rotation.y = rot
      const eb = builder(eNode)
      eb.ball(0x8b9098, 0, 2.0, 0, 1.45, 0, 1.45, 2.05, true)
      eb.ball(0x8b9098, 0, 2.35, 1.65, .98, 0, .95, .95, true)
      for (const s of [-1, 1]) eb.box(0x7e838b, s * 1.08, 2.35, 1.45, .16, 1.25, .95, s * .25)
      for (const sx of [-.65, .65]) for (const sz of [-.95, .95]) eb.tube(0x7d828a, sx, .9, sz, .34, 1.8, .32, 8)
      eb.build()
      const trunk = node(eNode, 0, 2.05, 2.45)
      const tb = builder(trunk)
      tb.beam(0x8b9098, [0, 0, 0], [0, -1.45, .45], .28)
      for (const s of [-.38, .38]) tb.beam(ivory, [s, .05, -.1], [s * 1.1, -.45, .55], .11)
      tb.build()
      elephants.push(trunk)
    }

    // 5 Animated Amphibious Lost Valley & Safari Buses along safariCurve
    for (let i = 0; i < 5; i++) {
      const vNode = node(group)
      const vb = builder(vNode)
      const bodyCol = i % 2 === 0 ? 0xf2c249 : 0x5ea365
      vb.box(bodyCol, 0, 1.35, 0, 2.55, 1.45, 6.2)
      vb.box(ivory, 0, 2.75, -.15, 2.62, .24, 5.6)
      for (const sx of [-1.15, 1.15]) for (const sz of [-2.4, 0, 2.2]) vb.beam(slate, [sx, 1.9, sz], [sx, 2.7, sz], .12)
      vb.ball(amber, -.85, 1.2, 3.12, .22, 2.2)
      vb.ball(amber, .85, 1.2, 3.12, .22, 2.2)
      for (const sx of [-1.25, 1.25]) for (const sz of [-1.85, 1.85]) vb.tube(0x23272e, sx, .58, sz, .56, .35, .56, 10)
      vb.build()
      safariVehicles.push(vNode)
    }

    // Winter Snow Buster animated snow tubes (visible in Winter!)
    for (let i = 0; i < 8; i++) {
      const st = node(group)
      const stb = builder(st)
      const col = [0xe84d5b, 0x3288d9, 0xf5b335, 0x45b576][i % 4]
      stb.hoop(col, 0, .34, 0, .95, .32, 0, 16)
      stb.ball(0x2e3b4e, 0, .82, 0, .42)
      stb.ball(ivory, 0, 1.32, 0, .26)
      stb.build()
      snowTubes.push(st)
    }
  }

  b.build()

  let currentSeason = 0
  const magicSeasonColors = [0xff94b8, 0x5db64c, 0xf08c2e, 0xeaf3fc]
  magicLeavesMesh.material.color.setHex(magicSeasonColors[0])

  const pTmp = new V(), tTmp = new V()
  function update(t) {
    windmillSails.rotation.z = -t * .52
    carouselWheel.rotation.y = t * .42

    // Rolling X-Train coaster car
    const ru = (t * .058) % 1
    rollingCurve.getPointAt(ru, pTmp)
    rollingCurve.getTangentAt(ru, tTmp)
    rollingTrain.position.copy(pTmp)
    rollingTrain.lookAt(pTmp.x + tTmp.x, pTmp.y + tTmp.y, pTmp.z + tTmp.z)

    // Giraffes browsing & Elephants swinging trunks
    giraffes.forEach((g, i) => { g.rotation.x = .18 * sin(t * 1.1 + i * 1.7) })
    elephants.forEach((e, i) => { e.rotation.x = .28 * sin(t * 1.6 + i * 2.1) })

    // Lost Valley & Safari amphibious vehicles
    safariVehicles.forEach((veh, i) => {
      const u = (t * .018 + i / safariVehicles.length) % 1
      safariCurve.getPointAt(u, pTmp)
      safariCurve.getTangentAt(u, tTmp)
      const wy = max(heightAt(pTmp.x, pTmp.z), -8.65)
      veh.position.set(pTmp.x, wy, pTmp.z)
      veh.rotation.y = atan2(tTmp.x, tTmp.z)
    })

    // Winter Snow Buster tubing riders sliding down from Alpine Chalet!
    const winterActive = currentSeason === 3
    snowTubes.forEach((tubeNode, i) => {
      tubeNode.visible = winterActive
      if (!winterActive) return
      const prog = ((t * .16 + i * .125) % 1)
      const lane = (i % 4 - 1.5) * 10.5
      const sx = 46 - prog * 112 + cos(.62) * lane * .3
      const sz = 208 - prog * 88 - sin(.62) * lane * .5
      tubeNode.position.set(sx, heightAt(sx, sz) + .08, sz)
      tubeNode.rotation.y = prog * 4.5 + i
    })
  }

  return {
    group,
    safariCurve,
    setNight(n) { night.value = n },
    setSeason(s) {
      currentSeason = s
      snow.value = s === 3 ? 1 : 0
      magicLeavesMesh.material.color.setHex(magicSeasonColors[s])
    },
    update
  }
}
