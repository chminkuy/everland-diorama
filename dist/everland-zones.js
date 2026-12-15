// Sculpted architectural landmarks, close-up LOD trim, and organic lofted wildlife
// across Everland's 5 themed zones.
import { createWildlifeKit } from './everland-wildlife.js'

export function createZones(T, map, heightAt) {
  const { sin, cos, PI, atan2, max } = Math
  const tau = PI * 2, V = T.Vector3
  const group = new T.Group()
  group.name = '에버랜드 5대 테마 구역'
  const night = { value: 0 }, snow = { value: 0 }
  const wild = createWildlifeKit(T)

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
  material.customProgramCacheKey = () => 'everland-zones-v2'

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
    sand = 0xe4cca8, brick = 0xb55742, slate = 0x4c5d70

  const b = builder(group)
  const trimGroup = node(group)
  const trim = builder(trimGroup, false)

  // =========================================================================
  // 1. GLOBAL FAIR: Main Entrance Gate, Oriental Onion Domes & Magic Tree
  // =========================================================================
  {
    const gx = -8, gz = -348, gy = heightAt(gx, gz)
    for (let i = -3; i <= 3; i++) {
      const px = gx + i * 7.8
      b.box(cream, px, gy + 3.6, gz, 2.2, 7.6, 2.6, 0, -1)
      b.tube(gold, px, gy + 8.3, gz, 1.5, 1.8, .2, 10, -1)
      b.ball(amber, px, gy + 9.4, gz, .36, 1.8)
      // Close-up Moorish arch piers & flags
      trim.box(royal, px, gy + 6.2, gz + 1.35, 1.8, .35, .28)
      trim.box(royal, px, gy + 6.2, gz - 1.35, 1.8, .35, .28)
      trim.beam(gold, [px, gy + 9.4, gz], [px, gy + 11.2, gz], .06)
      trim.box(i % 2 ? terracotta : teal, px + .65, gy + 10.8, gz, 1.2, .58, .06)
    }
    b.box(sand, gx, gy + 7.1, gz, 52, 1.5, 3.2, 0, -1)
    b.box(royal, gx, gy + 8.2, gz, 22, 1.4, 2.6, 0, -1)
    b.tube(cream, gx, gy + 10.2, gz, 5.2, 3.2, 4.8, 16, -1)
    b.ball(teal, gx, gy + 13.2, gz, 4.9, 0, 3.8, 4.9, true)
    b.tube(gold, gx, gy + 17.6, gz, .22, 3.2, .05, 8, .6)
    b.ball(amber, gx, gy + 19.3, gz, .42, 2.2)

    for (const [dx, dz, col, r] of [[28, -252, teal, 5.1], [17, -242, gold, 3.9], [-44, -268, royal, 5.0], [-52, -245, terracotta, 4.0]]) {
      const y = heightAt(dx, dz) + 6.4
      b.tube(cream, dx, y, dz, r * .88, 6.2, r * .84, 14, -1)
      b.ball(col, dx, y + 3.9, dz, r, 0, r * .82, r, true)
      b.tube(gold, dx, y + 3.9 + r * .95, dz, .2, 2.6, .04, 8)
      b.ball(amber, dx, y + 5.1 + r * .95, dz, .33, 2.1)
      for (let k = 0; k < 12; k++) {
        const a = k * tau / 12
        b.ball(amber, dx + sin(a) * r * .92, y + 2.5, dz + cos(a) * r * .92, .17, 1.9)
        trim.box(ivory, dx + sin(a) * r * .86, y + .9, dz + cos(a) * r * .86, .32, 2.2, .22, a)
      }
    }
  }

  // Magic Tree (매직트리) at (-18, -210) + rich close-up root & flower-basket trim!
  const magicTreePos = [-18, heightAt(-18, -210), -210]
  const magicCanopy = node(group, magicTreePos[0], magicTreePos[1], magicTreePos[2])
  let magicLeavesMesh
  {
    const [mx, my, mz] = magicTreePos
    b.tube(sand, mx, my + .55, mz, 9.5, 1.1, 9.2, 24, -1)
    b.hoop(gold, mx, my + 1.15, mz, 9.2, .16, 1.1, 28)
    // Wrought-iron planterposts & flower garlands around Magic Tree base (close-up trim)
    for (let i = 0; i < 24; i++) {
      const a = i * tau / 24, rx = mx + sin(a) * 9.05, rz = mz + cos(a) * 9.05
      trim.box(slate, rx, my + 1.45, rz, .11, .72, .11, a)
      trim.ball(i % 2 ? 0xff6289 : 0xffc93c, mx + sin(a) * 8.2, my + 1.22, mz + cos(a) * 8.2, .45, .3)
    }
    b.tube(0x6e4b3a, mx, my + 4.8, mz, 2.9, 8.6, 1.85, 14)
    // Sculpted bark ridges & winding root buttresses
    for (let i = 0; i < 12; i++) {
      const a = i * tau / 12
      trim.beam(0x583a2b, [mx + sin(a) * 4.8, my + .95, mz + cos(a) * 4.8], [mx + sin(a) * 2.1, my + 4.8, mz + cos(a) * 2.1], .58)
      trim.beam(0x7c5642, [mx + sin(a + .18) * 2.3, my + 2.5, mz + cos(a + .18) * 2.3], [mx + sin(a - .15) * 1.7, my + 8.4, mz + cos(a - .15) * 1.7], .36)
    }
    for (let i = 0; i < 7; i++) {
      const a = i * tau / 7 + .2
      const bx = mx + sin(a) * 6.8, bz = mz + cos(a) * 6.8, by = my + 10.8 + (i % 2) * 1.6
      b.beam(0x6e4b3a, [mx + sin(a) * .9, my + 7.5, mz + cos(a) * .9], [bx, by, bz], .85)
      const lx = bx * .85 + mx * .15, lz = bz * .85 + mz * .15
      b.beam(gold, [lx, by - .4, lz], [lx, by - 2.1, lz], .07)
      b.ball(i % 2 ? 0xff7898 : amber, lx, by - 2.35, lz, .48, 2.4)
      // Hanging floral basket & decorative bracket
      trim.tube(cocoa, lx, by - 2.75, lz, .58, .35, .32, 10)
      for (let f = 0; f < 5; f++) {
        const fa = f * tau / 5
        trim.ball(f % 2 ? 0xff5a8a : 0xffe066, lx + sin(fa) * .46, by - 2.58, lz + cos(fa) * .46, .24, .6)
      }
    }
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
    const tb = builder(magicCanopy, false)
    clusters.forEach(([cx, cy, cz, r], idx) => {
      for (let k = 0; k < 8; k++) {
        const a = k * tau / 8 + idx
        tb.ball(k % 2 ? amber : 0xff9ec4, cx + sin(a) * r * 1.04, cy - .3 + (k % 3) * .5, cz + cos(a) * r * 1.04, .22, 2.5)
      }
    })
    tb.build()
  }

  // =========================================================================
  // 2. EUROPEAN ADVENTURE: Temple, Windmill, Holland Gables, Rose Castle
  // =========================================================================
  const windmillSails = node(group)
  {
    const tx = -302, tz = 178, ty = heightAt(tx, tz)
    b.box(ivory, tx, ty + .8, tz, 64, 1.6, 10, 0, -1)
    for (let i = -7; i <= 7; i++) {
      const a = i * .075, px = tx + sin(a) * 38, pz = tz - (1 - cos(a)) * 18
      b.tube(ivory, px, ty + 5.8, pz, .72, 8.6, .64, 14, -1)
      b.box(cream, px, ty + 10.4, pz, 3.4, .9, 2.2, -a, -1)
      if (i % 2 === 0) b.ball(amber, px, ty + 9.7, pz - 1.1, .26, 2.0)
      // Close-up Corinthian capitals, plinths & rooftop classical urns!
      trim.box(ivory, px, ty + 1.75, pz, 1.75, .42, 1.75, -a)
      trim.tube(gold, px, ty + 9.95, pz, .92, .45, .72, 12)
      if (i % 2 === 0) {
        trim.tube(ivory, px, ty + 11.25, pz - .6, .35, .75, .2, 10)
        trim.ball(gold, px, ty + 11.75, pz - .6, .28, .8)
      }
    }
    b.box(ivory, tx, ty + 6.4, tz + 1.5, 16, 9.8, 7.5, 0, -1)
    // Classical Triangular Pediment & Frieze on Temple front
    trim.beam(cream, [tx - 8.4, ty + 11.3, tz - 2.3], [tx, ty + 14.2, tz - 2.3], .55, .85)
    trim.beam(cream, [tx + 8.4, ty + 11.3, tz - 2.3], [tx, ty + 14.2, tz - 2.3], .55, .85)
    trim.box(gold, tx, ty + 12.2, tz - 2.35, 3.2, 1.1, .3, 0, .9)
    b.tube(cream, tx, ty + 13.2, tz + 1.5, 5.8, 3.6, 5.5, 18, -1)
    b.ball(gold, tx, ty + 16.2, tz + 1.5, 5.4, .35, 3.8, 5.4, true)
    b.ball(amber, tx, ty + 20.5, tz + 1.5, .5, 2.6)

    // Dutch Windmill at (-348, 156) + wooden stage gallery railing & shutters
    const wx = -348, wz = 156, wy = heightAt(wx, wz)
    b.tube(brick, wx, wy + 3.2, wz, 5.4, 6.4, 4.6, 8, -1)
    b.tube(0x7a563c, wx, wy + 9.8, wz, 4.5, 7.2, 3.1, 8, -1)
    b.ball(0x594235, wx, wy + 14.1, wz, 3.3, 0, 2.6, 3.3, true)
    b.hoop(cream, wx, wy + 6.5, wz, 5.3, .26, .6, 16)
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16
      trim.box(ivory, wx + sin(a) * 5.25, wy + 7.1, wz + cos(a) * 5.25, .12, 1.1, .12, a)
      trim.beam(cocoa, [wx + sin(a) * 4.5, wy + 5.2, wz + cos(a) * 4.5], [wx + sin(a) * 5.25, wy + 6.45, wz + cos(a) * 5.25], .14)
    }
    trim.hoop(ivory, wx, wy + 7.6, wz, 5.25, .09, .5, 16)

    windmillSails.position.set(wx, wy + 13.6, wz - 3.35)
    const sb = builder(windmillSails)
    sb.tube(gold, 0, 0, 0, .55, 1.2, .55, 10)
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2, dx = cos(a), dy = sin(a)
      sb.beam(cocoa, [0, 0, 0], [dx * 9.6, dy * 9.6, 0], .34)
      sb.beam(cream, [dx * 2.2 - dy * .9, dy * 2.2 + dx * .9, .05], [dx * 9.3 - dy * .9, dy * 9.3 + dx * .9, .05], .16, .08, .5)
      for (let r = 2.4; r <= 9.2; r += 1.1) {
        sb.beam(ivory, [dx * r, dy * r, .04], [dx * r - dy * 1.35, dy * r + dx * 1.35, .04], .12, .06, .7)
      }
    }
    sb.build()

    // Holland Village Stepped Dutch Gables (-336..-305, 171) + crisp white mullion windows, shutters & flowerboxes!
    const gableColors = [0xd45b43, 0xe8a838, 0x3f7cac, 0xc94a38, 0xf2dfc4]
    for (let i = 0; i < 5; i++) {
      const hx = -335 + i * 7.4, hz = 171, hy = heightAt(hx, hz), col = gableColors[i]
      b.box(col, hx, hy + 4.4, hz, 6.8, 8.8, 8.5, 0, -1)
      for (let step = 0; step < 3; step++) {
        b.box(col, hx, hy + 9.4 + step * 1.15, hz, 5.4 - step * 1.6, 1.2, 8.2, 0, -1)
        b.box(ivory, hx, hy + 10.0 + step * 1.15, hz - 4.15, 5.6 - step * 1.6, .22, .35, 0, .8)
      }
      // Close-up windows, shutters, striped ground-floor awning & flower boxes!
      trim.box(0x284e3a, hx, hy + 1.35, hz - 4.32, 1.6, 2.5, .18)
      trim.box(col === 0x3f7cac ? terracotta : royal, hx, hy + 2.85, hz - 4.85, 5.8, .35, 1.25)
      for (const fl of [4.6, 7.2]) {
        for (const wxOff of [-1.75, 1.75]) {
          trim.box(ivory, hx + wxOff, hy + fl, hz - 4.28, 1.45, 1.85, .14)
          trim.box(0x243b52, hx + wxOff, hy + fl, hz - 4.33, 1.18, 1.56, .08, 0, 1.2)
          trim.box(ivory, hx + wxOff, hy + fl, hz - 4.37, 1.22, .08, .06)
          trim.box(ivory, hx + wxOff, hy + fl, hz - 4.37, .08, 1.6, .06)
          // Flower box under window!
          trim.box(cocoa, hx + wxOff, hy + fl - 1.02, hz - 4.46, 1.48, .28, .36)
          trim.ball(i % 2 ? 0xff4d79 : 0xffc938, hx + wxOff - .35, hy + fl - .82, hz - 4.48, .24)
          trim.ball(0xff7aa2, hx + wxOff + .35, hy + fl - .82, hz - 4.48, .24)
        }
      }
    }

    // Rose Garden Arches & Rose Castle Gazebo (-198, 122) + climbing rose garlands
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
      const ax = rx + k * 11.5, ay = heightAt(ax, rz)
      b.hoop(ivory, ax, ay + 2.2, rz, 2.4, .18, .35, 18, 0, PI / 2)
      for (let p = 0; p <= 10; p++) {
        const pa = -PI / 2 + p / 10 * PI
        const vx = ax, vy = ay + 2.2 + cos(pa) * 2.4, vz = rz + sin(pa) * 2.4
        trim.ball(0x3f8f42, vx, vy, vz, .36)
        trim.ball(p % 2 ? 0xe62e58 : 0xff7fa2, vx + .14, vy + .12, vz, .24, .3)
      }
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
    const cx = -352, cz = 30.5, cy = heightAt(cx, cz)
    b.tube(cream, cx, cy + .55, cz, 11.4, 1.1, 11.1, 28, -1)
    b.tube(ivory, cx, cy + 6.9, cz, 10.8, 1.4, 11.2, 28, .4)
    b.tube(gold, cx, cy + 9.6, cz, 11.0, 4.2, 1.2, 28, -1)
    b.ball(amber, cx, cy + 12.2, cz, .7, 2.5)
    for (let i = 0; i < 20; i++) {
      const a = i * tau / 20
      b.ball(i % 2 ? amber : 0xff7b9c, cx + sin(a) * 11.0, cy + 7.5, cz + cos(a) * 11.0, .26, 2.3)
      trim.box(0xd94e67, cx + sin(a) * 10.9, cy + 6.35, cz + cos(a) * 10.9, 1.4, .55, .18, a, .5)
    }
    const cb = builder(carouselWheel)
    cb.tube(0xdfc08e, 0, 1.15, 0, 9.6, .22, 9.6, 24)
    cb.tube(gold, 0, 3.8, 0, 1.8, 5.2, 1.8, 16, .5)
    for (let i = 0; i < 16; i++) {
      const a = i * tau / 16, r = i % 2 ? 7.6 : 5.4
      const hx = sin(a) * r, hz = cos(a) * r, hy = 2.25 + (i % 2) * .45
      cb.tube(gold, hx, 3.8, hz, .07, 5.1, .07, 6, .8)
      const hCol = i % 3 === 0 ? ivory : i % 3 === 1 ? 0xf3d4a0 : 0xd98c6c
      // Detailed carousel horse (body, arched neck, head, saddle, legs)
      cb.ball(hCol, hx, hy, hz, .34, 0, .32, .74, true)
      cb.box(i % 2 ? royal : terracotta, hx, hy + .22, hz, .38, .18, .42, a + PI / 2)
      const fx = cos(a), fz = -sin(a)
      cb.beam(hCol, [hx + fx * .48, hy + .1, hz + fz * .48], [hx + fx * .74, hy + .62, hz + fz * .74], .22)
      cb.ball(hCol, hx + fx * .86, hy + .64, hz + fz * .86, .16, 0, .16, .28)
      cb.beam(hCol, [hx - fx * .52, hy - .05, hz - fz * .52], [hx - fx * .82, hy - .45, hz - fz * .82], .11)
    }
    cb.build()

    // Rolling X-Train (롤링엑스트레인)
    const rx0 = -202, rz0 = -138, ry0 = heightAt(rx0, rz0)
    const rPts = []
    const segs = 120
    for (let i = 0; i < segs; i++) {
      const u = i / segs, ang = u * tau
      let x = rx0 + cos(ang) * 34, z = rz0 + sin(ang) * 22
      let y = heightAt(x, z) + 3.5
      if (u < .22) y += T.MathUtils.smoothstep(u, .02, .20) * 23
      else if (u < .42) {
        const lu = (u - .22) / .20 * tau * 2
        x = rx0 - 12 - (u - .22) * 95; z = rz0 - 16 + sin(lu) * 1.8; y = ry0 + 13 - cos(lu) * 9.5
      } else if (u < .68) {
        const cu = (u - .42) / .26 * tau * 2
        x = rx0 - 30 + (u - .42) * 210; z = rz0 + 14 + cos(cu) * 5.2; y = ry0 + 9.5 + sin(cu) * 5.2
      } else y += (1 - T.MathUtils.smoothstep(u, .68, .95)) * 5.5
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
  // 4. ZOOTOPIA: Panda World & High-Detail Sculpted Wildlife in Safari/Lost Valley!
  // =========================================================================
  const safariVehicles = [], snowTubes = [], animalMeshes = [], animalSpots = []
  function addTrackedHerd(kind, cardKey, yOff, rad, placements) {
    const m = wild.createHerd(group, kind, placements)
    animalMeshes.push(m)
    for (const [x, y, z, , sc = 1] of placements) {
      animalSpots.push({ key: cardKey, x, y: y + yOff * sc, z, r: rad * sc })
    }
    return m
  }
  const safariCurve = new T.CatmullRomCurve3(map.tracks.safari.map(([x, z]) => new V(x, heightAt(x, z), z)), true)
  {
    const px = -69, pz = -128, py = heightAt(px, pz)
    b.tube(0x74a957, px, py + 7.5, pz, 18.5, 1.4, 15.2, 24, -1)
    b.ball(0xdff2f9, px, py + 8.4, pz, 11.5, .25, 2.8, 9.5, true)

    // High-resolution Lofted Welcome Giant Panda & Outdoor Garden Pandas!
    const welcomePanda = wild.createSingle('pandaSit', 2.45)
    welcomePanda.position.set(-74, heightAt(-74, -148), -148)
    welcomePanda.rotation.y = PI
    group.add(welcomePanda)
    animalMeshes.push(welcomePanda)
    animalSpots.push({ key: 'panda', x: -74, y: heightAt(-74, -148) + 2.1, z: -148, r: 2.8 })

    addTrackedHerd('pandaSit', 'panda', 0.9, 1.8, [
      [-52, heightAt(-52, -124), -124, .6, 1.25, 1],
      [-48, heightAt(-48, -119), -119, -.4, 1.15, 1]
    ])

    for (let i = 0; i < 40; i++) {
      const a = i * tau / 40, r = 21 + (i % 3) * 2.2
      const bx = px + sin(a) * r, bz = pz + cos(a) * r, by = heightAt(bx, bz)
      b.tube(0x5da146, bx, by + 3.4, bz, .16, 6.8, .12, 6)
      b.ball(0x74be56, bx, by + 6.7, bz, 1.25, 0, .9, 1.25)
    }

    // Lost Valley Sandstone Canyon Cliffs & Rock Archway
    const rocks = [
      [352, 68, 12, 14], [364, 54, 10, 11], [505, 88, 15, 16], [522, 102, 13, 14],
      [540, 138, 16, 19], [462, 138, 11, 13], [372, 168, 12, 11], [496, 198, 14, 15]
    ]
    for (const [rx, rz, rw, rh] of rocks) {
      const ry = heightAt(rx, rz)
      b.ball(0xc6986a, rx, ry + rh * .42, rz, rw, -1, rh * .62, rw * .84)
      b.ball(0xb38356, rx + rw * .35, ry + rh * .28, rz - rw * .25, rw * .7, -1, rh * .45, rw * .65)
    }
    const ay = heightAt(356, 74)
    b.beam(0xbf8f61, [348, ay, 69], [351, ay + 10.5, 72], 4.2)
    b.beam(0xbf8f61, [364, ay, 79], [361, ay + 10.5, 76], 4.2)
    b.beam(0xc99c6e, [349, ay + 10.2, 71], [363, ay + 10.2, 77], 3.6)

    for (const [ax, az] of [[392, 108], [418, 124], [442, 96], [482, 128], [426, 174], [376, 142]]) {
      const y = heightAt(ax, az)
      b.tube(0x6e4e38, ax, y + 3.2, az, .42, 6.4, .28, 7)
      b.ball(0x6fa446, ax, y + 6.6, az, 4.8, 0, 1.15, 4.6)
    }

    // High-detail Hermite-lofted Safari & Lost Valley Wildlife Herds!
    addTrackedHerd('giraffe', 'giraffe', 2.4, 2.5, [
      [395, heightAt(395, 112), 112, .45, 1.25, 1],
      [404, heightAt(404, 119), 119, 1.25, 1.18, .98],
      [414, heightAt(414, 111), 111, -.75, 1.22, 1.02],
      [423, heightAt(423, 127), 127, 2.1, 1.12, .96],
      [388, heightAt(388, 126), 126, -.2, .86, 1],
      [434, heightAt(434, 103), 103, .9, 1.16, .99]
    ])
    addTrackedHerd('zebra', 'zebra', 1.15, 1.8, [
      [408, heightAt(408, 136), 136, .6, 1.35, 1],
      [415, heightAt(415, 140), 140, .35, 1.28, 1],
      [419, heightAt(419, 134), 134, -.4, 1.22, .97],
      [402, heightAt(402, 142), 142, 1.1, 1.3, 1]
    ])
    addTrackedHerd('elephant', 'elephant', 1.7, 2.4, [
      [456, max(heightAt(456, 152), -8.35), 152, .62, 1.25, 1],
      [465, max(heightAt(465, 158), -8.35), 158, -.42, 1.18, .97],
      [473, max(heightAt(473, 149), -8.35), 149, 1.5, 1.22, 1],
      [461, max(heightAt(461, 163), -8.35), 163, .15, .84, .95]
    ])
    addTrackedHerd('lionMale', 'lion', 0.95, 1.9, [
      [501, heightAt(501, 91) + 5.8, 91, -.6, 1.35, 1],
      [486, heightAt(486, 98), 98, .8, 1.28, .98]
    ])
    addTrackedHerd('lioness', 'lion', 0.9, 1.85, [
      [505, heightAt(505, 94) + 5.2, 94, -.3, 1.28, 1],
      [490, heightAt(490, 103), 103, 1.2, 1.24, .98],
      [494, heightAt(494, 96), 96, -.8, 1.22, 1]
    ])
    addTrackedHerd('tiger', 'tiger', 0.9, 1.9, [
      [373, heightAt(373, 166) + 4.4, 166, .4, 1.35, 1],
      [378, heightAt(378, 169) + 3.6, 169, -.5, 1.28, 1],
      [383, heightAt(383, 161), 161, 1.1, 1.25, .98]
    ])
    addTrackedHerd('rhino', 'rhino', 1.1, 2.1, [
      [444, heightAt(444, 178), 178, -.5, 1.3, 1],
      [452, heightAt(452, 183), 183, -.2, 1.18, .96]
    ])
    const flamingos = []
    for (let i = 0; i < 16; i++) {
      const fx = 438 + (i % 6) * 2.6, fz = 142 + Math.floor(i / 6) * 2.8
      flamingos.push([fx, max(heightAt(fx, fz), -8.55), fz, i * 1.7, 1.35, 1])
    }
    addTrackedHerd('flamingo', 'flamingo', 0.95, 1.5, flamingos)

    // 5 Detailed Amphibious Lost Valley & Safari Buses
    for (let i = 0; i < 5; i++) {
      const vNode = node(group)
      const vb = builder(vNode)
      const bodyCol = i % 2 === 0 ? 0xf2c249 : 0x5ea365
      vb.box(bodyCol, 0, 1.35, 0, 2.55, 1.35, 6.2)
      vb.box(0x283340, 0, 1.65, 2.65, 2.38, .72, .85) // windshield
      vb.box(ivory, 0, 2.78, -.15, 2.64, .22, 5.7)
      // Open-air window pillars & seated safari passengers
      for (const sx of [-1.16, 1.16]) for (const sz of [-2.4, -.8, .8, 2.1]) vb.beam(slate, [sx, 1.9, sz], [sx, 2.72, sz], .1)
      for (let r = -1.8; r <= 1.2; r += 1.0) {
        for (const sx of [-.65, .65]) {
          vb.ball(0xf2be98, sx, 2.08, r, .17)
          vb.box(r > 0 ? 0xe85a68 : 0x3b84c4, sx, 1.72, r, .38, .42, .32)
        }
      }
      vb.ball(amber, -.85, 1.15, 3.12, .22, 2.2)
      vb.ball(amber, .85, 1.15, 3.12, .22, 2.2)
      for (const sx of [-1.25, 1.25]) for (const sz of [-1.85, 1.85]) {
        vb.tube(0x23272e, sx, .58, sz, .56, .36, .56, 12)
        vb.tube(0xcfd6de, sx * 1.04, .58, sz, .3, .38, .3, 10)
      }
      vb.build()
      safariVehicles.push(vNode)
    }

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
  trim.build()

  let currentSeason = 0
  const magicSeasonColors = [0xff94b8, 0x5db64c, 0xf08c2e, 0xeaf3fc]
  magicLeavesMesh.material.color.setHex(magicSeasonColors[0])

  const pTmp = new V(), tTmp = new V()
  function update(t, camera, quality = 2) {
    wild.update(t)
    windmillSails.rotation.z = -t * .52
    carouselWheel.rotation.y = t * .42

    // Close-up architectural trim gated by camera range (zero aerial cost!)
    if (camera) {
      const trimRange = [140, 240, 340, 480][quality] || 260
      const agl = camera.position.y - heightAt(camera.position.x, camera.position.z)
      trimGroup.visible = agl < trimRange
    }

    const ru = (t * .058) % 1
    rollingCurve.getPointAt(ru, pTmp)
    rollingCurve.getTangentAt(ru, tTmp)
    rollingTrain.position.copy(pTmp)
    rollingTrain.lookAt(pTmp.x + tTmp.x, pTmp.y + tTmp.y, pTmp.z + tTmp.z)

    safariVehicles.forEach((veh, i) => {
      const u = (t * .018 + i / safariVehicles.length) % 1
      safariCurve.getPointAt(u, pTmp)
      safariCurve.getTangentAt(u, tTmp)
      const wy = max(heightAt(pTmp.x, pTmp.z), -8.65)
      veh.position.set(pTmp.x, wy, pTmp.z)
      veh.rotation.y = atan2(tTmp.x, tTmp.z)
    })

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
    animalMeshes,
    animalSpots,
    setNight(n) { night.value = n },
    setSeason(s) {
      currentSeason = s
      snow.value = s === 3 ? 1 : 0
      magicLeavesMesh.material.color.setHex(magicSeasonColors[s])
    },
    update
  }
}
