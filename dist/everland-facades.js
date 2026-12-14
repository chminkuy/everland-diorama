// Dynamic close-up theme-park architectural layer inspired by jamsil-facades.js.
// Indexes Everland buildings into 80m tiles (zero extra draw cost in aerial view)
// and populates nearby visible walls with illuminated souvenir/café shop windows,
// striped awnings, Korean shop signs, European half-timbering, shutters,
// flower-box balconies, cornice brackets, and brick chimneys!

export function createFacades(T, scene, map, heightAt) {
  const { abs, PI, max, min, round, hypot, floor } = Math
  const night = { value: 0 }, snow = { value: 0 }
  const group = new T.Group()
  group.name = '에버랜드 테마 상점가 · 파사드 세부'
  scene.add(group)

  const cellSize = 80, grid = new Map(), cellKey = (i, j) => i * 1000 + j
  for (let id = 0; id < map.buildings.length; id++) {
    const [h, zone, poly] = map.buildings[id]
    if (h < 3.6 || poly.length < 3) continue
    // Skip T Express corridor buildings filtered in terrain.js
    if (poly.some(([qx, qz]) => qx > -205 && qx < 36 && qz > 186 && qz < 286)) continue
    let cx = 0, cz = 0, r = 0, area = 0, span = 0
    poly.forEach(([a, b], i) => {
      cx += a / poly.length; cz += b / poly.length
      const [c, d] = poly[(i + 1) % poly.length]
      area += a * d - b * c
      span = max(span, hypot(c - a, d - b))
    })
    if (abs(area) < 28 || span < 4.5) continue
    for (const [a, b] of poly) r = max(r, hypot(a - cx, b - cz))
    const baseY = heightAt(cx, cz)
    const cell = cellKey(floor(cx / cellSize), floor(cz / cellSize))
    if (!grid.has(cell)) grid.set(cell, [])
    grid.get(cell).push({
      id, h, zone, baseY, topY: baseY + h,
      p: area < 0 ? poly.slice().reverse() : poly,
      x: cx, z: cz, r, span
    })
  }

  // Zone-matched Korean theme-park shop & restaurant signs (tiles 0..19)
  const shops = [
    // Zone 0: Global Fair
    ['그랜드 엠포리엄', '#1c4768', '#fbe9c2'], ['라시언 메모리엄', '#682b39', '#fff3d6'],
    ['오리엔탈 티하우스', '#1d5b54', '#f9efd8'], ['빅토리아 부티크', '#363259', '#ffe8c8'],
    // Zone 1: American Adventure
    ['버거카페 아메리카', '#9b2f28', '#fff5df'], ['루트66 다이너', '#1f3f66', '#ffd96a'],
    ['콜럼버스 기프트', '#5c3c28', '#f9ead2'], ['뉴욕 센트럴 스낵', '#2b3542', '#ffdf88'],
    // Zone 2: Magic Land
    ['매직 캔디샵', '#8f335c', '#fff2f7'], ['이솝 빌리지 마켓', '#2c6858', '#fff8e2'],
    ['피터팬 토이샵', '#26538c', '#ffe885'], ['동화 베이커리', '#7c4836', '#fff2dc'],
    // Zone 3: European Adventure
    ['홀랜드 비어 가든', '#204e3b', '#f8e6bd'], ['로즈 베이커리', '#8c2d46', '#fff2f5'],
    ['쿠치나 마리오', '#7a3326', '#fff3db'], ['알파인 브로이', '#2c4462', '#f7e9cb'],
    // Zone 4: Zootopia
    ['바오 하우스', '#1c5739', '#efffe8'], ['로스트밸리 상점', '#5e4226', '#fbe8c4'],
    ['아마존 스낵', '#2e5e36', '#ffe999'], ['사파리 기프트', '#6b4726', '#fff3d8']
  ]

  // 1024x1024 Atlas: 4 cols x 16 rows (each tile 256x64)
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 1024
  const ctx = atlas.getContext('2d')
  const rect = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h) }
  const circle = (x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, PI * 2); ctx.fill() }
  function drawText(str, x, y, sz, c, maxW) {
    ctx.fillStyle = c
    ctx.font = `700 ${sz}px EverlandDiorama,"Apple SD Gothic Neo","Malgun Gothic",sans-serif`
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    ctx.fillText(str, x, y, maxW)
  }

  rect(0, 0, 1024, 1024, '#f2ede2')
  for (let id = 0; id < 64; id++) {
    ctx.save()
    ctx.translate((id % 4) * 256, floor(id / 4) * 64)
    if (id < 20) {
      // Framed gold-bordered theme park signboard
      const [name, bg, fg] = shops[id]
      rect(0, 0, 256, 64, bg)
      ctx.strokeStyle = '#e5be6b'; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 246, 54)
      drawText(name, 128, 33, 36, fg, 224)
    } else if (id < 36) {
      // Warm illuminated souvenir & café interior behind glass panes!
      const b = id - 20
      const grad = ctx.createLinearGradient(0, 0, 0, 64)
      grad.addColorStop(0, '#362722'); grad.addColorStop(.75, '#9b6e46'); grad.addColorStop(1, '#2d211d')
      rect(0, 0, 256, 64, grad)
      for (let k = 0; k < 5; k++) {
        const x = k * 48 + 24
        // Warm chandelier / pendant bulb
        rect(x, 0, 1.5, 9, '#2a1f1a'); circle(x, 11, 4.2, '#fff3b8')
        // Display shelves with plush toys, pastries & gift boxes
        for (let sh = 0; sh < 2; sh++) {
          const sy = 29 + sh * 15
          rect(x - 17, sy + 7, 34, 2.5, '#dfc092')
          for (let item = 0; item < 5; item++) {
            const ix = x - 14 + item * 6.8
            const col = ['#f7f5f0', '#f07894', '#ffd25a', '#6ec49c', '#74b6e8'][(b + item + sh) % 5]
            circle(ix, sy + 3.5, 3.2, col)
          }
        }
      }
      // Subtle glass tint, diagonal reflection & timber mullions
      rect(0, 8, 256, 56, 'rgba(56,116,148,0.18)')
      ctx.fillStyle = 'rgba(235,250,255,0.22)'
      ctx.beginPath()
      ctx.moveTo(26 + b * 7, 0); ctx.lineTo(68 + b * 7, 0); ctx.lineTo(34 + b * 7, 64); ctx.lineTo(b * 7 - 8, 64)
      ctx.fill()
      for (let x = 0; x <= 256; x += 51) rect(x, 0, 3.5, 64, '#3a2b22')
    } else if (id === 52) {
      // Wrought-iron balcony railing with scrollwork
      rect(0, 0, 256, 64, '#455462')
      rect(0, 48, 256, 16, '#d9cfc0')
      for (let j = 0; j < 20; j++) rect(4 + j * 12.6, 4, 2.4, 44, '#f4efe6')
      rect(0, 3, 256, 5, '#faf5ea')
    } else if (id === 53) {
      // Louvered wooden window shutter
      rect(0, 0, 256, 64, '#2d624c')
      for (let y = 6; y < 58; y += 6) rect(14, y, 228, 2.6, '#1c4232')
      ctx.strokeStyle = '#e8decb'; ctx.lineWidth = 5; ctx.strokeRect(6, 4, 244, 56)
    }
    ctx.restore()
  }

  const texture = new T.CanvasTexture(atlas)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 2

  const material = new T.MeshLambertMaterial()
  material.customProgramCacheKey = () => 'everland-facade-v1'
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { facadeAtlas: { value: texture }, facadeNight: night, facadeSnow: snow })
    shader.vertexShader = `attribute vec2 detail;
      varying vec2 vDetail;
      varying vec2 vFacadeUV;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vDetail = detail;
      vFacadeUV = uv;
    `)
    shader.fragmentShader = `varying vec2 vDetail;
      varying vec2 vFacadeUV;
      uniform sampler2D facadeAtlas;
      uniform float facadeNight, facadeSnow;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if(vDetail.x > -.5){
        vec2 cell = vec2(mod(floor(vDetail.x + .5), 4.), floor((vDetail.x + .5) / 4.));
        vec2 p = (cell + vec2(.016, .06) + vec2(vFacadeUV.x, 1. - vFacadeUV.y) * vec2(.968, .88)) / vec2(4., 16.);
        diffuseColor.rgb *= texture2D(facadeAtlas, vec2(p.x, 1. - p.y)).rgb;
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .97, 1.), facadeSnow * max(-vDetail.y, 0.));
      totalEmissiveRadiance += diffuseColor.rgb * (.2 + .85 * facadeNight) * facadeNight * max(vDetail.y, 0.) * vec3(1.15, .92, .64);
    `)
  }

  const CAP = 7600
  function makePool(geometry, capacity) {
    const m = new T.InstancedMesh(geometry, material, capacity)
    geometry.setAttribute('detail', new T.InstancedBufferAttribute(new Float32Array(capacity * 2), 2).setUsage(T.DynamicDrawUsage))
    m.setColorAt(0, new T.Color())
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.instanceColor.setUsage(T.DynamicDrawUsage)
    m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.castShadow = false
    group.add(m)
    return m
  }

  const blocks = makePool(new T.BoxGeometry(), CAP)
  const rounds = makePool(new T.CylinderGeometry(.5, .5, 1, 10), 520)
  const bushes = makePool(new T.IcosahedronGeometry(.5, 0), 820)
  const pools = [blocks, rounds, bushes]

  const timber = 0x5c3e2b, ivory = 0xf7f2e6, stone = 0xe5dac7, brass = 0xd9a84e, brick = 0xa84f3b, iron = 0x323f4b
  const awningPalette = [0xc43b3b, 0x246b56, 0x26598f, 0xd47a2a, 0x8f3458]
  const flowerPalette = [0xf24679, 0xffc636, 0xe84258, 0xa25ee8]
  const color = new T.Color(), colors = new Map(), matrix = new T.Matrix4()
  const target = new T.Vector3(), last = new T.Vector3(1e6, 0, 0), lastDir = new T.Vector3()
  let baseX = 0, baseY = 0, baseZ = 0, xx = 0, xz = 1, nx = 1, nz = 0
  let budget = 0, previous = -1

  function frame(x, y, z, c, s) {
    baseX = x; baseY = y; baseZ = z; xx = c; xz = s; nx = -s; nz = c
  }
  function add(c, u, y, v, w, h, d, tile = -1, emission = 0, pool = blocks) {
    const i = pool.count
    if (i >= pool.instanceMatrix.count || (pool === blocks && i >= budget)) return
    matrix.set(
      xx * w, 0, nx * d, baseX + xx * u + nx * v,
      0, h, 0, baseY + y,
      xz * w, 0, nz * d, baseZ + xz * u + nz * v,
      0, 0, 0, 1
    )
    pool.setMatrixAt(i, matrix)
    if (!colors.has(c)) colors.set(c, color.set(c).clone())
    pool.setColorAt(i, colors.get(c))
    pool.geometry.attributes.detail.setXY(i, tile, emission)
    pool.count++
  }

  function planter(u, v, y, sz, seed) {
    add(0x8c593c, u, y + .22, v, sz, .44, sz * .85)
    add(0x4b8f42, u, y + .56, v, sz * 1.25, sz * .85, sz * 1.05, -1, -.8, bushes)
    add(flowerPalette[seed & 3], u - sz * .22, y + .78, v + .06, sz * .55, sz * .55, sz * .55, -1, .15, bushes)
    add(flowerPalette[(seed + 1) & 3], u + sz * .24, y + .76, v - .05, sz * .52, sz * .52, sz * .52, -1, .15, bushes)
  }

  function addRoofTrim(row, sides, rich) {
    const { x, z, h, id, baseY: bY } = row
    // Parapet cornice coping + storybook brick chimneys with terracotta pots!
    for (const edge of sides) {
      const { a, b, dx, dz, l } = edge
      frame(a, bY, b, dx, dz)
      add(stone, 0, h + .14, .14, l + .28, .28, .38, -1, -.75)
      if (rich && l > 6) {
        const brackets = max(2, floor(l / 2.2))
        for (let k = 0; k <= brackets; k++) {
          add(timber, l * (k / brackets - .5), h - .16, .22, .14, .32, .34)
        }
      }
    }
    if (row.span > 8) {
      const e = sides[0]
      frame(x, bY, z, e.dx, e.dz)
      const cx = (id % 2 ? 1 : -1) * min(3.2, row.r * .32)
      add(brick, cx, h + 1.15, 0, .95, 2.3, .95, -1, -.4)
      add(stone, cx, h + 2.35, 0, 1.15, .22, 1.15, -1, -.85)
      add(0xc96b4b, cx - .22, h + 2.68, 0, .28, .48, .28, -1, 0, rounds)
      add(0xc96b4b, cx + .22, h + 2.68, 0, .28, .48, .28, -1, 0, rounds)
    }
  }

  function storefront(row, sideIdx, l, fh, rich) {
    const { id, zone } = row
    const doorH = min(2.45, fh * .72), width = min(10.8, l - .8)
    const doorX = .29 * width
    const signY = doorH + min(.62, (fh - doorH) * .56)
    const signH = min(.88, max(.48, fh - doorH - .18))
    const shopTile = (zone * 4 + (id + sideIdx) % 4) % 20
    const windowTile = 20 + (id * 3 + sideIdx) % 16
    const accent = awningPalette[(id + zone) % awningPalette.length]

    // Recessed shopfront casing & illuminated interior display glass
    add(timber, 0, doorH * .5, .14, width + .22, doorH, .28)
    add(0xffffff, -width * .14, doorH * .5, .29, width * .66, doorH - .22, .05, windowTile, .98)

    // Timber shop door with brass handle & threshold step
    add(stone, doorX, .09, .58, 1.85, .18, .92)
    add(0x3a5246, doorX, doorH * .5, .36, 1.44, doorH - .08, .12, -1, .32)
    for (const s of [-1, 1]) add(ivory, doorX + s * .72, doorH * .5, .44, .08, doorH, .14)
    add(brass, doorX - .42, 1.08, .52, .06, .48, .10)

    // Framed Korean Theme-Park Signboard + Warm Gooseneck Sign Lamps
    add(timber, 0, signY, .26, min(width, 5.4) + .26, signH + .16, .38)
    add(0xffffff, 0, signY, .47, min(width, 5.2), signH, .06, shopTile, .88)
    if (rich) {
      for (const sx of [-1.4, 1.4]) {
        add(brass, sx, signY + signH * .58, .65, .12, .12, .38)
        add(0xffe699, sx, signY + signH * .50, .82, .22, .16, .22, -1, 1.8, bushes)
      }
    }

    // Striped Café / Boutique Awning!
    add(accent, 0, doorH + .06, .84, width + .1, .14, 1.45, -1, -.65)
    add(accent, 0, doorH - .06, 1.54, width + .1, .24, .09)
    if (rich) {
      const stripes = max(3, floor(width * .95))
      for (let j = 0; j < stripes; j += 2) {
        const sx = width * ((j + .5) / stripes - .5)
        add(ivory, sx, doorH + .08, .84, width / stripes * .88, .13, 1.46, -1, -.65)
        add(ivory, sx, doorH - .06, 1.56, width / stripes * .88, .23, .08)
      }
      // Entrance floral planter & A-frame chalkboard menu
      planter(-width * .44, .96, .01, .68, id + sideIdx)
      add(timber, width * .46, .56, 1.05, .64, 1.12, .15)
      add(0x1f3632, width * .46, .58, 1.14, .52, .88, .05)
    }
  }

  function buildWallDetails(row, q, camera) {
    const { h, zone, id, p, x, z, baseY: bY, topY } = row
    const eye = camera.position
    const nf = max(1, round(h / 3.5)), fh = h / nf
    const sides = []
    for (let i = 0; i < p.length; i++) {
      const [a, b] = p[i], [c, d] = p[(i + 1) % p.length], l = hypot(a - c, b - d)
      if (l < .4) continue
      const dx = (a - c) / l, dz = (b - d) / l
      const sx = (a + c) * .5, sz = (b + d) * .5
      const vx = eye.x - sx, vz = eye.z - sz
      const across = abs(-dz * vx + dx * vz), along = max(0, abs(dx * vx + dz * vz) - l * .5)
      const dist = hypot(across, along, max(0, abs(eye.y - (bY + h * .5)) - h * .5))
      sides.push({ a: sx, b: sz, l, dx, dz, i, dist, front: (-dz * vx + dx * vz) > -.6 })
    }
    if (!sides.length) return

    const roofDist = hypot(max(0, hypot(x - eye.x, z - eye.z) - row.r), max(0, eye.y - topY))
    if (eye.y > bY + h - 4 && roofDist < [140, 220, 320, 440][q]) {
      addRoofTrim(row, sides, roofDist < [45, 85, 130, 180][q])
    }

    sides.sort((a, b) => a.dist - b.dist)
    for (const { a, b, l, dx, dz, i, dist, front } of sides) {
      if (!front || l < 4.0 || blocks.count >= budget) continue
      const rich = dist < [42, 78, 118, 165][q]
      const mid = dist < [78, 135, 195, 265][q]
      frame(a, bY, b, dx, dz)

      // Corner stone quoins / timber pilasters
      add(zone === 3 || zone === 4 ? timber : stone, -l * .5 + .18, h * .5, .12, .32, h, .24)
      add(zone === 3 || zone === 4 ? timber : stone, l * .5 - .18, h * .5, .12, .32, h, .24)

      // Ground-floor boutique / café storefront on primary facades
      if (l > 5.2 && l >= row.span * .42) {
        storefront(row, i, l, fh, rich)
      }
      if (!mid) continue

      // Upper floors: European half-timbering, window sills, shutters & flower balconies!
      const cols = max(1, round(l / 3.15)), cw = l / cols
      const halfTimber = (zone === 3 || zone === 2) && id % 2 === 0
      for (let fl = 1; fl < nf; fl++) {
        const y = fl * fh
        // Story divider timber beam / stone belt course
        add(halfTimber ? timber : stone, 0, y, .13, l, .18, .26, -1, -.45)

        for (let k = 0; k < cols; k++) {
          if (blocks.count >= budget) return
          const wx = (cols * .5 - k - .5) * cw
          if (halfTimber) {
            add(timber, wx - cw * .48, y + fh * .5, .09, .13, fh, .16)
          }
          // Projecting window sill
          add(stone, wx, y + fh * .20, .14, cw * .62, .12, .28, -1, -.7)

          // Flower-box balcony every 3rd bay on European / Global Fair facades
          if ((zone === 3 || zone === 0) && (k + fl + id) % 3 === 0 && cw > 2.4) {
            add(stone, wx, y + .12, .54, cw * .82, .16, 1.08, -1, -.65)
            add(0xffffff, wx, y + .62, 1.02, cw * .80, .86, .07, 52)
            if (rich) {
              add(flowerPalette[(id + k) & 3], wx - cw * .18, y + 1.06, 1.02, .42, .36, .38, -1, .15, bushes)
              add(flowerPalette[(id + k + 2) & 3], wx + cw * .18, y + 1.06, 1.02, .42, .36, .38, -1, .15, bushes)
            }
          } else if (rich) {
            // Louvered wooden side shutters & flower box!
            for (const s of [-1, 1]) {
              add(0xffffff, wx + s * cw * .31, y + fh * .50, .09, cw * .17, fh * .54, .07, 53)
            }
            if ((id + k) % 2 === 0) {
              add(timber, wx, y + fh * .28, .22, cw * .54, .20, .28)
              add(flowerPalette[(id + k + fl) & 3], wx, y + fh * .43, .24, cw * .48, .28, .30, -1, .12, bushes)
            }
          }
        }
      }
    }
  }

  function update(seconds, camera, q = 1) {
    const eye = camera.position
    const range = [155, 240, 345, 475][q]
    const agl = eye.y - heightAt(eye.x, eye.z)
    if (agl > range + 110) { group.visible = false; previous = -1; return }
    camera.getWorldDirection(target)
    const shift = [6, 5, 4, 3][q]
    if (q === previous && eye.distanceToSquared(last) < shift * shift && target.dot(lastDir) > .978) return
    last.copy(eye); lastDir.copy(target); previous = q

    const rows = [], far = range + 100
    for (let i = floor((eye.x - far) / cellSize); i <= floor((eye.x + far) / cellSize); i++) {
      for (let j = floor((eye.z - far) / cellSize); j <= floor((eye.z + far) / cellSize); j++) {
        const cell = grid.get(cellKey(i, j))
        if (!cell) continue
        for (const row of cell) {
          const dx = row.x - eye.x, dz = row.z - eye.z, dy = (row.baseY + row.h * .5) - eye.y
          const distance = hypot(max(0, hypot(dx, dz) - row.r), max(0, abs(dy) - row.h * .5))
          if (distance > range) continue
          const dot = target.x * dx + target.z * dz + target.y * dy
          if (dot < -row.r - 16) continue
          row.score = distance - .22 * dot
          rows.push(row)
        }
      }
    }
    rows.sort((a, b) => a.score - b.score)
    budget = [2400, 5100, CAP, CAP][q]
    for (const m of pools) m.count = 0
    for (const row of rows) {
      if (blocks.count >= budget) break
      buildWallDetails(row, q, camera)
    }
    group.visible = blocks.count > 0
    for (const m of pools) {
      m.visible = m.count > 0
      if (!m.visible) continue
      for (const attr of [m.instanceMatrix, m.instanceColor, m.geometry.attributes.detail]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0, attr.itemSize * m.count)
        attr.needsUpdate = true
      }
    }
  }

  group.visible = false
  return {
    group,
    update,
    setNight(n) { night.value = n },
    setSeason(i) { snow.value = i === 3 ? 1 : 0 }
  }
}
