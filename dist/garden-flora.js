import * as T from './assets/three.module.min.js'

const { sin, cos, PI, min, max, floor } = Math
const tau = PI * 2

function seq(seed) {
  return () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
}

// 1024x1024 2x2 seasonal botanical flower atlas:
// Tile 0 (top-left): Spring Tulips (cupped petals + broad leaves)
// Tile 1 (top-right): Summer Roses (layered spiral rosette petals + compound leaves)
// Tile 2 (bottom-left): Fall Chrysanthemums & Cosmos (radial ray petals + feathery leaves)
// Tile 3 (bottom-right): Winter Frosted Sprigs & Glowing Crystal Blossoms
// Stems/leaves are painted green; flower petals are painted neutral shaded ivory so
// the shader tints ONLY petals with per-bed instanceColor!
function createFlowerAtlas(mobile) {
  const S = mobile ? 768 : 1024
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = S
  const c = canvas.getContext('2d')
  c.scale(S / 1024, S / 1024)
  c.lineCap = 'round'; c.lineJoin = 'round'

  function drawTulip(x, y, sz, tilt, r) {
    c.save(); c.translate(x, y); c.rotate(tilt); c.scale(sz, sz)
    // Back petal
    c.fillStyle = '#dcd9df'
    c.beginPath(); c.ellipse(0, -.52, .30, .52, 0, 0, tau); c.fill()
    // Left & right cupped tulip petals
    for (const s of [-1, 1]) {
      c.fillStyle = s < 0 ? '#f4f2f6' : '#ffffff'
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(s * .54, -.08, s * .56, -.78, s * .14, -1.04)
      c.bezierCurveTo(s * -.04, -.72, 0, -.32, 0, 0)
      c.fill()
    }
    // Center highlight petal
    c.fillStyle = '#faf9fc'
    c.beginPath()
    c.moveTo(0, .02)
    c.bezierCurveTo(-.26, -.22, -.24, -.86, 0, -1.08)
    c.bezierCurveTo(.24, -.86, .26, -.22, 0, .02)
    c.fill()
    c.restore()
  }

  function drawRose(x, y, sz, r) {
    c.save(); c.translate(x, y); c.scale(sz, sz)
    // Outer to inner spiral rose petals
    for (let ring = 3; ring >= 0; ring--) {
      const cnt = ring === 0 ? 4 : 5 + ring
      const rad = .24 + ring * .22
      const shade = Math.round(212 + (3 - ring) * 14)
      for (let i = 0; i < cnt; i++) {
        const a = i * tau / cnt + ring * .55 + r() * .2
        c.save(); c.rotate(a)
        c.fillStyle = `rgb(${shade},${shade},${shade - 3})`
        c.beginPath()
        c.arc(0, -rad * .58, rad * .56, 0, tau)
        c.fill()
        c.strokeStyle = 'rgba(150,140,145,0.38)'; c.lineWidth = .045; c.stroke()
        c.restore()
      }
    }
    c.fillStyle = '#ffe27a'
    c.beginPath(); c.arc(0, 0, .14, 0, tau); c.fill()
    c.restore()
  }

  function drawMum(x, y, sz, r) {
    c.save(); c.translate(x, y); c.scale(sz, sz)
    const petals = 18
    for (let ring = 1; ring >= 0; ring--) {
      const len = ring ? .98 : .68
      const tone = ring ? '#eceaef' : '#ffffff'
      for (let i = 0; i < petals; i++) {
        c.save(); c.rotate(i * tau / petals + ring * .17)
        c.fillStyle = tone
        c.beginPath()
        c.ellipse(0, -len * .55, .13, len * .48, 0, 0, tau)
        c.fill()
        c.restore()
      }
    }
    c.fillStyle = '#f2a824'
    c.beginPath(); c.arc(0, 0, .24, 0, tau); c.fill()
    c.restore()
  }

  function drawCrystalFlower(x, y, sz) {
    c.save(); c.translate(x, y); c.scale(sz, sz)
    for (let i = 0; i < 6; i++) {
      c.save(); c.rotate(i * tau / 6)
      c.fillStyle = '#f6f8ff'
      c.beginPath()
      c.ellipse(0, -.52, .20, .48, 0, 0, tau)
      c.fill()
      c.restore()
    }
    c.fillStyle = '#fff5b8'
    c.beginPath(); c.arc(0, 0, .24, 0, tau); c.fill()
    c.restore()
  }

  for (let tile = 0; tile < 4; tile++) {
    const r = seq(4401 + tile * 97)
    const ox = (tile % 2) * 512, oy = floor(tile / 2) * 512
    c.save()
    c.beginPath(); c.rect(ox, oy, 512, 512); c.clip()
    c.translate(ox, oy)

    const winter = tile === 3
    // Lush stems & leaves rising from bottom (y = 504)
    const stems = 11
    const tips = []
    for (let i = 0; i < stems; i++) {
      const bx = 76 + (i / (stems - 1)) * 360 + (r() - .5) * 22
      const tx = bx + (r() - .5) * 68
      const ty = 92 + r() * 175
      tips.push([tx, ty, (tx - bx) * .004])

      // Broad leaves
      for (const s of [-1, 1]) {
        const ly = 504 - r() * 90
        const lx = bx + s * (32 + r() * 42), lTop = ly - 125 - r() * 115
        c.fillStyle = winter ? '#9ab6b8' : (r() < .5 ? '#48963c' : '#5cad46')
        c.beginPath()
        c.moveTo(bx - 6, 506)
        c.quadraticCurveTo(bx + s * 14, (506 + lTop) * .5, lx, lTop)
        c.quadraticCurveTo(bx + s * 28, (506 + lTop) * .55, bx + 6, 506)
        c.fill()
      }

      // Main flower stem
      c.strokeStyle = winter ? '#8aa6a8' : '#3f8a36'
      c.lineWidth = 10
      c.beginPath()
      c.moveTo(bx, 506)
      c.quadraticCurveTo((bx + tx) * .5 + (r() - .5) * 18, (506 + ty) * .5, tx, ty)
      c.stroke()
    }

    // Blossoms at stem tips
    for (const [tx, ty, tilt] of tips) {
      const sz = 44 + r() * 18
      if (tile === 0) drawTulip(tx, ty + 14, sz * 1.12, tilt, r)
      else if (tile === 1) drawRose(tx, ty, sz * 1.05, r)
      else if (tile === 2) drawMum(tx, ty, sz * 1.05, r)
      else drawCrystalFlower(tx, ty, sz * 1.02)
    }
    c.restore()
  }

  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function createBouquetGeometry() {
  const geo = new T.BufferGeometry()
  const pos = [], norm = [], uvs = [], idx = []
  // 3 intersecting tilted botanical cards forming a lush 3D flower clump
  for (let k = 0; k < 3; k++) {
    const a = k * PI / 3, lean = .18
    const ca = cos(a), sa = sin(a)
    const w = .62, h = .82
    const base = pos.length / 3
    const corners = [
      [-w, 0, 0, 0, 0],
      [w, 0, 0, 1, 0],
      [w, h, lean, 1, 1],
      [-w, h, lean, 0, 1]
    ]
    for (const [lx, ly, lz, u, v] of corners) {
      pos.push(lx * ca - lz * sa, ly, lx * sa + lz * ca)
      norm.push(0, 1, 0)
      uvs.push(u, v)
    }
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setIndex(idx)
  geo.userData.baseUV = uvs.slice()
  return geo
}

function setAtlasTile(geo, tile) {
  const base = geo.userData.baseUV
  const uv = geo.attributes.uv
  const tx = (tile % 2) * .5, ty = (1 - floor(tile / 2)) * .5
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, tx + .01 + base[i * 2] * .48, ty + .01 + base[i * 2 + 1] * .48)
  }
  uv.needsUpdate = true
}

export function createGardenFlora(parent, terrain, night, mobile) {
  const { heightAt } = terrain
  const group = new T.Group()
  group.name = '포시즌스 · 장미원 보태니컬 화단과 토피어리'
  parent.add(group)

  const atlas = createFlowerAtlas(mobile)
  const bouquetGeo = createBouquetGeometry()
  setAtlasTile(bouquetGeo, 0)

  const wind = { value: 0 }, winterGlow = { value: 0 }, camPos = { value: new T.Vector3() }
  const flowerMat = new T.MeshLambertMaterial({
    map: atlas,
    alphaTest: .36,
    side: T.DoubleSide
  })
  flowerMat.customProgramCacheKey = () => 'everland-flora-cutout-v1'
  flowerMat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { floraWind: wind, floraNight: night, floraWinter: winterGlow, floraEye: camPos })
    s.vertexShader = 'uniform float floraWind;uniform vec3 floraEye;\n' +
      s.vertexShader.replace('#include <begin_vertex>', `
        vec3 centre = instanceMatrix[3].xyz;
        float dist = distance(floraEye, centre);
        float expand = 1.0 - smoothstep(165.0, 265.0, dist);
        vec3 transformed = position * vec3(mix(.4, 1., expand), expand, mix(.4, 1., expand));
        float gust = sin(floraWind * 1.85 + centre.x * .35 + centre.z * .27) * .055 * position.y;
        transformed.x += gust * expand;
        transformed.z += gust * .6 * expand;
      `)
    // Preserve green stems/leaves while tinting neutral white petals with per-bed instanceColor!
    s.fragmentShader = 'uniform float floraNight,floraWinter;\n' +
      s.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', `
          vec4 sampledDiffuseColor = texture2D(map, vMapUv);
          float greenness = sampledDiffuseColor.g - max(sampledDiffuseColor.r, sampledDiffuseColor.b);
          float isPetal = 1.0 - smoothstep(.04, .16, greenness);
          vec3 stemRgb = sampledDiffuseColor.rgb;
          #ifdef USE_COLOR
            vec3 petalRgb = sampledDiffuseColor.rgb * vColor.rgb;
          #else
            vec3 petalRgb = sampledDiffuseColor.rgb;
          #endif
          diffuseColor.rgb *= mix(stemRgb, petalRgb, isPetal);
          diffuseColor.a *= sampledDiffuseColor.a;
          totalEmissiveRadiance += diffuseColor.rgb * isPetal * (floraNight * (.16 + .95 * floraWinter));
        `)
        .replace('#include <normal_fragment_begin>',
          T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''))
  }

  // Dense floral plantings across Four Seasons Garden, Rose Garden, Global Fair & Carousel
  const r = seq(202604)
  const spots = []
  function addSpot(x, z, band, sc = 1) {
    spots.push({ x, y: heightAt(x, z), z, band: band & 3, sc, rot: r() * tau })
  }

  // 1) Four Seasons Garden 4 Versailles Parterres (-302 +- 34, 116 +- 25)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bx = -302 + sx * 34, bz = 116 + sz * 25
      for (let ix = -19.5; ix <= 19.5; ix += 1.55) {
        for (let iz = -11.5; iz <= 11.5; iz += 1.55) {
          const x = bx + ix + (r() - .5) * .45, z = bz + iz + (r() - .5) * .45
          const ribbon = Math.abs(Math.floor((ix + 20) / 10.2) + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)) % 4
          addSpot(x, z, ribbon, .82 + r() * .34)
        }
      }
    }
  }
  // 2) Rose Garden concentric floral beds (-198, 122)
  for (const rad of [7.5, 9.2, 14.5, 16.2, 21.5, 23.2]) {
    const cnt = Math.round(rad * 3.4)
    for (let i = 0; i < cnt; i++) {
      const a = i * tau / cnt + (r() - .5) * .04
      addSpot(-198 + cos(a) * rad, 122 + sin(a) * rad, (i + Math.round(rad)) % 4, .88 + r() * .3)
    }
  }
  // 3) Global Fair Magic Tree planter & Main Street flower beds
  for (let i = 0; i < 42; i++) {
    const a = i * tau / 42, rad = 7.4 + (i % 2) * .9
    addSpot(-18 + cos(a) * rad, -210 + sin(a) * rad, i % 4, .92)
  }

  const floraMesh = new T.InstancedMesh(bouquetGeo, flowerMat, spots.length)
  floraMesh.frustumCulled = false
  floraMesh.receiveShadow = true
  const dummy = new T.Object3D(), col = new T.Color()
  spots.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z)
    dummy.rotation.set(0, p.rot, 0)
    dummy.scale.setScalar(p.sc)
    dummy.updateMatrix()
    floraMesh.setMatrixAt(i, dummy.matrix)
  })
  group.add(floraMesh)

  // =========================================================================
  // 3D Garden Architecture: Stone Coping, Trimmed Boxwood Hedges, Peacock & Heart Topiaries!
  // =========================================================================
  const trimMat = new T.MeshLambertMaterial({ vertexColors: true })
  const snowAmt = { value: 0 }
  trimMat.onBeforeCompile = s => {
    s.uniforms.gNight = night; s.uniforms.gSnow = snowAmt
    s.vertexShader = 'attribute float bulb;varying float vBulb;varying float vUp;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBulb=bulb;vUp=normal.y;')
    s.fragmentShader = 'uniform float gNight,gSnow;varying float vBulb;varying float vUp;\n' +
      s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95,.98,1.),gSnow*smoothstep(.25,.7,vUp)*.82);\ntotalEmissiveRadiance+=max(0.,vBulb)*gNight*vColor.rgb;')
  }

  const pos = [], norm = [], rgb = [], idx = [], glow = []
  const boxG = new T.BoxGeometry(), sphG = new T.IcosahedronGeometry(1, 1), cylG = new T.CylinderGeometry(1, 1, 1, 14)
  const m4 = new T.Matrix4(), nm3 = new T.Matrix3(), q4 = new T.Quaternion(), v3 = new T.Vector3(), sc3 = new T.Vector3(), up = new T.Vector3(0, 1, 0)
  function put(geo, hex, x, y, z, w, h, d, ry = 0, lit = 0) {
    const base = pos.length / 3, p = geo.attributes.position, n = geo.attributes.normal, gi = geo.index
    col.setHex(hex)
    m4.compose(v3.set(x, y, z), typeof ry === 'number' ? q4.setFromAxisAngle(up, ry) : ry, sc3.set(w, h, d))
    nm3.getNormalMatrix(m4)
    for (let i = 0; i < p.count; i++) {
      v3.fromBufferAttribute(p, i).applyMatrix4(m4); pos.push(v3.x, v3.y, v3.z)
      v3.fromBufferAttribute(n, i).applyMatrix3(nm3).normalize(); norm.push(v3.x, v3.y, v3.z)
      rgb.push(col.r, col.g, col.b); glow.push(lit)
    }
    for (let i = 0; i < (gi ? gi.count : p.count); i++) idx.push(base + (gi ? gi.array[i] : i))
  }

  const stone = 0xeae1cf, hedge = 0x3b843b, gold = 0xf5bd42, amber = 0xffdf72
  // Stone coping + trimmed boxwood hedges around all 4 Versailles parterres
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bx = -302 + sx * 34, bz = 116 + sz * 25, by = heightAt(bx, bz)
      for (const dz of [-13.2, 13.2]) {
        put(boxG, stone, bx, by + .16, bz + dz, 43.2, .32, .55)
        put(boxG, hedge, bx, by + .45, bz + dz * .93, 41.8, .56, .62)
      }
      for (const dx of [-21.4, 21.4]) {
        put(boxG, stone, bx + dx, by + .16, bz, .55, .32, 26.8)
        put(boxG, hedge, bx + dx * .95, by + .45, bz, .62, .56, 25.2)
      }
      // Corner classical floral urns on stone pedestals!
      for (const cx of [-21.4, 21.4]) for (const cz of [-13.2, 13.2]) {
        put(boxG, stone, bx + cx, by + .55, bz + cz, .95, 1.1, .95)
        put(cylG, 0xf6efe0, bx + cx, by + 1.35, bz + cz, .55, .55, .55)
        put(sphG, 0xf24e7e, bx + cx, by + 1.72, bz + cz, .62, .45, .62, 0, .25)
      }
    }
  }

  // Musical Fountain carved limestone rim & golden nozzle rings (-302, 116.5)
  {
    const fx = -302, fz = 116.5, fy = 1.72
    put(boxG, stone, fx, fy + .28, fz - 12.6, 28.8, .62, .95)
    put(boxG, stone, fx, fy + .28, fz + 12.6, 28.8, .62, .95)
    put(boxG, stone, fx - 14.1, fy + .28, fz, .95, .62, 26.1)
    put(boxG, stone, fx + 14.1, fy + .28, fz, .95, .62, 26.1)
    put(cylG, gold, fx, fy + .15, fz, 1.3, .35, 1.3, 0, .8)
    put(cylG, gold, fx, fy + .08, fz, 4.7, .16, 4.7, 0, .5)
  }

  // Iconic Flower Peacock Topiary (꽃 공작 토피어리) at Four Seasons north entrance (-302, 86)
  {
    const px = -302, pz = 86, py = heightAt(px, pz)
    put(cylG, stone, px, py + .35, pz, 3.6, .7, 3.6)
    put(sphG, 0x2a8858, px, py + 1.55, pz - .4, 1.15, .95, 1.65)
    put(cylG, 0x1e6ea8, px, py + 2.55, pz - 1.35, .32, 1.5, .32)
    put(sphG, 0x1e6ea8, px, py + 3.35, pz - 1.5, .42, .4, .48)
    // Fanned 13-feather floral peacock tail!
    for (let i = -6; i <= 6; i++) {
      const a = i * .21
      const tx = px + sin(a) * 2.9, ty = py + 1.6 + cos(a) * 2.7
      put(boxG, 0x3ea84c, (px + tx) * .5, (py + 1.4 + ty) * .5, pz + .65, .36, 2.5, .18)
      put(sphG, i % 2 ? 0xff4d7e : gold, tx, ty, pz + .65, .38, .38, .22, 0, 1.6)
    }
  }

  // Twin Romantic Heart Topiary Photo Arches (-302, 146) & (-250, 116)
  for (const [hx, hz, rot] of [[-302, 146, 0], [-250, 116, PI / 2]]) {
    const hy = heightAt(hx, hz)
    for (let i = 0; i < 22; i++) {
      const t = i * tau / 22
      // Parametric heart curve!
      const lx = 16 * Math.pow(sin(t), 3) * .12
      const ly = (13 * cos(t) - 5 * cos(2 * t) - 2 * cos(3 * t) - cos(4 * t)) * .11 + 2.35
      if (ly < .25) continue
      const wx = hx + cos(rot) * lx, wz = hz - sin(rot) * lx
      put(sphG, i % 2 ? 0xe82e5c : 0xff7da2, wx, hy + ly, wz, .34, .34, .34, 0, .55)
    }
  }

  const trimGeo = new T.BufferGeometry()
  trimGeo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  trimGeo.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
  trimGeo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  trimGeo.setAttribute('bulb', new T.Float32BufferAttribute(glow, 1))
  trimGeo.setIndex(idx)
  const trimMesh = new T.Mesh(trimGeo, trimMat)
  trimMesh.castShadow = trimMesh.receiveShadow = true
  group.add(trimMesh)

  const palettes = [
    [0xf43b76, 0xffc628, 0xe8283f, 0x9f4ee8], // Spring Tulips
    [0xd91e44, 0xff6e90, 0xf74a68, 0xffd24a], // Summer Roses
    [0xe8681c, 0xf7b824, 0xc93520, 0xdf9228], // Fall Chrysanthemums
    [0xffe082, 0xaee4ff, 0xfff4c8, 0xffaed0]  // Winter LED Blossoms
  ]

  function setSeason(s) {
    setAtlasTile(bouquetGeo, s)
    const pal = palettes[s]
    spots.forEach((p, i) => {
      floraMesh.setColorAt(i, col.setHex(pal[p.band]))
    })
    floraMesh.instanceColor.needsUpdate = true
    winterGlow.value = s === 3 ? 1 : 0
    snowAmt.value = s === 3 ? 1 : 0
  }
  setSeason(0)

  return {
    setSeason,
    update(t, camera) {
      wind.value = t
      if (camera) {
        camPos.value.copy(camera.position)
        const dGarden = Math.hypot(camera.position.x + 260, camera.position.z - 110)
        floraMesh.visible = dGarden < 520 || Math.hypot(camera.position.x + 18, camera.position.z + 210) < 280
      }
    }
  }
}
