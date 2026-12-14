// Dynamic close-up theme-park architectural layer inspired by jamsil-facades.js.
// Indexes Everland buildings into 80m tiles (zero extra draw cost in aerial view)
// and populates nearby visible walls with illuminated souvenir/café shop windows,
// striped awnings, Korean shop signs, European half-timbering, shutters,
// flower-box balconies, cornice brackets, and brick chimneys!

import { prepareBuildings } from './terrain.js'

export function createFacades(T, scene, map, heightAt) {
  const { abs, PI, max, min, round, hypot, floor } = Math
  const night = { value: 0 }, snow = { value: 0 }
  const group = new T.Group()
  group.name = '에버랜드 테마 상점가 · 파사드 세부'
  scene.add(group)

  const footprints = prepareBuildings(map)
  const cellSize = 80, grid = new Map(), cellKey = (i, j) => i * 1000 + j
  for (const b of footprints) {
    if (b.area < 26 || b.span < 4.5) continue
    const baseY = heightAt(b.cx, b.cz)
    const cell = cellKey(floor(b.cx / cellSize), floor(b.cz / cellSize))
    if (!grid.has(cell)) grid.set(cell, [])
    grid.get(cell).push({
      id: b.id, h: b.h, maxH: b.maxH, zone: b.zone, baseY, topY: baseY + b.maxH,
      p: b.p, edges: b.edges, x: b.cx, z: b.cz, r: b.r, span: b.span, seed: b.seed
    })
  }

  // 32 Zone-matched Korean theme-park shop, café, bakery & attraction signs (tiles 0..31)
  // Format: [name, bg, fg, borderOrAccent, boardStyle(0..4)]
  const zoneSignRanges = [[0, 7], [7, 6], [13, 6], [19, 7], [26, 6]]
  const shops = [
    // Zone 0: Global Fair (0..6)
    ['그랜드 엠포리엄', '#1c4768', '#fbe9c2', '#e5be6b', 0],
    ['라시언 메모리엄', '#682b39', '#fff3d6', '#eab965', 1],
    ['오리엔탈 티하우스', '#1d5b54', '#f9efd8', '#d9a94e', 2],
    ['빅토리아 부티크', '#f6efe2', '#33284a', '#9c7844', 3],
    ['포롱포롱 캔디숍', '#8c3758', '#fff4f8', '#ffd37a', 1],
    ['글로벌 사진관', '#2c3d55', '#f5e7cb', '#cfa258', 0],
    ['벨에포크 카페', '#efe3cc', '#4f2f24', '#8f5d3c', 3],
    // Zone 1: American Adventure (7..12)
    ['버거카페 아메리카', '#9b2f28', '#fff5df', '#ffd15c', 4],
    ['루트66 다이너', '#1f3f66', '#ffd96a', '#f25c48', 4],
    ['콜럼버스 기프트', '#5c3c28', '#f9ead2', '#d4a15a', 2],
    ['뉴욕 센트럴 스낵', '#2b3542', '#ffdf88', '#e5e0d5', 1],
    ['락스빌 레코드샵', '#752a38', '#fff0d4', '#58c4c6', 4],
    ['골드러시 바비큐', '#4e3324', '#ffe5a3', '#c76d3a', 2],
    // Zone 2: Magic Land (13..18)
    ['매직 캔디샵', '#8f335c', '#fff2f7', '#ffcf6e', 1],
    ['이솝 빌리지 마켓', '#2c6858', '#fff8e2', '#e0b354', 2],
    ['피터팬 토이샵', '#26538c', '#ffe885', '#f5f0e6', 0],
    ['동화 마을 베이커리', '#fbf0dc', '#6b3b2a', '#c97b4b', 3],
    ['우주관람차 스낵', '#3b3c6e', '#ffe999', '#ff7e79', 4],
    ['요정의 화원', '#3f6e52', '#fff7e8', '#f2a6be', 1],
    // Zone 3: European Adventure (19..25)
    ['홀랜드 비어 가든', '#204e3b', '#f8e6bd', '#d9a443', 0],
    ['로즈 가든 베이커리', '#8c2d46', '#fff2f5', '#f0c478', 1],
    ['쿠치나 마리오', '#7a3326', '#fff3db', '#4a7c59', 2],
    ['알파인 브로이', '#2c4462', '#f7e9cb', '#d6a856', 0],
    ['스트라스부르 초콜릿', '#4a2e26', '#fbe8cc', '#d8a25e', 3],
    ['포시즌스 플라워샵', '#f4ece0', '#27543e', '#d6687e', 3],
    ['풍차 마을 와플', '#9e472a', '#fff5e0', '#f0be59', 2],
    // Zone 4: Zootopia (26..31)
    ['판다월드 바오하우스', '#1c5739', '#efffe8', '#a8d97c', 2],
    ['로스트밸리 탐험상점', '#5e4226', '#fbe8c4', '#c9934b', 2],
    ['아마존 리버 스낵', '#2e5e36', '#ffe999', '#d4843e', 4],
    ['사파리 베이스캠프', '#6b4726', '#fff3d8', '#dfc08a', 0],
    ['주토피아 주스바', '#c96428', '#fff8e4', '#5ca84e', 4],
    ['정글 캠프 기프트', '#3d4f2f', '#f7ebd2', '#cfa052', 2]
  ]

  // 5 distinct shutter palettes (tiles 48..52)
  const shutterColors = [
    ['#2d624c', '#1c4232', '#e8decb'], // Forest green
    ['#7c342b', '#521f19', '#efe2cf'], // Burgundy terracotta
    ['#2d4e73', '#1c334d', '#eae4d7'], // Slate navy
    ['#6b4c35', '#473020', '#e5d4bc'], // Walnut timber
    ['#d8c3a5', '#9e876a', '#f7f1e6']  // Sandstone cream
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
    if (id < 32) {
      // 5 distinct signboard styles & frame proportions
      const [name, bg, fg, acc, st] = shops[id]
      rect(0, 0, 256, 64, bg)
      if (st === 0) {
        // Classic gold-filigree plaque with corner studs
        ctx.strokeStyle = acc; ctx.lineWidth = 4; ctx.strokeRect(5, 5, 246, 54)
        for (const [cx, cy] of [[11, 11], [245, 11], [11, 53], [245, 53]]) circle(cx, cy, 3.2, acc)
        drawText(name, 128, 33, 33, fg, 218)
      } else if (st === 1) {
        // Double-pinstripe Victorian / Boutique ribbon frame
        ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.strokeRect(4, 4, 248, 56)
        ctx.lineWidth = 1.5; ctx.strokeRect(10, 10, 236, 44)
        circle(18, 32, 3.5, acc); circle(238, 32, 3.5, acc)
        drawText(name, 128, 33, 31, fg, 198)
      } else if (st === 2) {
        // Rustic carved timber plank sign with end bands
        rect(0, 0, 14, 64, acc); rect(242, 0, 14, 64, acc)
        rect(14, 4, 228, 3, acc); rect(14, 57, 228, 3, acc)
        drawText(name, 128, 33, 32, fg, 206)
      } else if (st === 3) {
        // Light parchment café board with dark inner border
        rect(4, 4, 248, 56, bg)
        ctx.strokeStyle = acc; ctx.lineWidth = 4.5; ctx.strokeRect(6, 6, 244, 52)
        rect(14, 14, 228, 2, acc)
        drawText(name, 128, 35, 31, fg, 212)
      } else {
        // Marquee / Diner two-tone header badge sign
        rect(0, 0, 256, 11, acc); rect(0, 53, 256, 11, acc)
        for (let d = 14; d < 248; d += 22) { circle(d, 5.5, 2.3, '#fff9d6'); circle(d, 58.5, 2.3, '#fff9d6') }
        drawText(name, 128, 33, 31, fg, 224)
      }
    } else if (id < 48) {
      // 16 Varied warm illuminated souvenir, bakery, flower & café window interiors!
      const b = id - 32
      const themes = [
        ['#362722', '#9b6e46', '#2d211d'],
        ['#2c3340', '#7e6a56', '#232830'],
        ['#3d2428', '#a66b56', '#2b191c'],
        ['#26382e', '#7e8c62', '#1d2b23']
      ][b & 3]
      const grad = ctx.createLinearGradient(0, 0, 0, 64)
      grad.addColorStop(0, themes[0]); grad.addColorStop(.74, themes[1]); grad.addColorStop(1, themes[2])
      rect(0, 0, 256, 64, grad)
      const cols = 3 + (b % 3) // 3, 4, or 5 pane rhythm!
      const step = 256 / cols
      for (let k = 0; k < cols; k++) {
        const x = (k + .5) * step
        rect(x - .7, 0, 1.5, 9, '#2a1f1a'); circle(x, 11, 4.0, '#fff3b8')
        for (let sh = 0; sh < 2; sh++) {
          const sy = 29 + sh * 15
          rect(x - step * .36, sy + 7, step * .72, 2.5, '#dfc092')
          const items = 3 + (b % 3)
          for (let item = 0; item < items; item++) {
            const ix = x - step * .28 + item * (step * .56 / max(1, items - 1))
            const col = ['#f7f5f0', '#f07894', '#ffd25a', '#6ec49c', '#74b6e8', '#e58c52'][(b + item + sh) % 6]
            if ((b + sh) % 2 === 0) circle(ix, sy + 3.5, 3.2, col)
            else rect(ix - 2.6, sy + .5, 5.2, 6, col)
          }
        }
      }
      rect(0, 8, 256, 56, 'rgba(56,116,148,0.16)')
      ctx.fillStyle = 'rgba(235,250,255,0.20)'
      ctx.beginPath()
      ctx.moveTo(20 + b * 8, 0); ctx.lineTo(58 + b * 8, 0); ctx.lineTo(26 + b * 8, 64); ctx.lineTo(b * 8 - 10, 64)
      ctx.fill()
      const mullionCol = b % 3 === 0 ? '#f0e8d8' : '#3a2b22'
      for (let k = 0; k <= cols; k++) rect(min(252.5, k * step), 0, 3.4, 64, mullionCol)
    } else if (id < 53) {
      // 5 Distinct Louvered Wooden Shutter Palettes (tiles 48..52)
      const [base, slat, trimC] = shutterColors[id - 48]
      rect(0, 0, 256, 64, base)
      for (let y = 6; y < 58; y += 6) rect(14, y, 228, 2.6, slat)
      ctx.strokeStyle = trimC; ctx.lineWidth = 5; ctx.strokeRect(6, 4, 244, 56)
    } else if (id === 53) {
      // Style 0: Dark wrought-iron scrollwork balcony railing
      rect(0, 0, 256, 64, '#5a6875')
      rect(0, 49, 256, 15, '#d9cfc0')
      for (let j = 0; j < 20; j++) rect(5 + j * 12.6, 5, 2.8, 44, '#242f3a')
      rect(0, 3, 256, 5, '#1d2630')
    } else if (id === 54) {
      // Style 1: Crisp white Victorian baluster railing
      rect(0, 0, 256, 64, '#667582')
      rect(0, 48, 256, 16, '#e8dfd0')
      for (let j = 0; j < 16; j++) rect(6 + j * 15.8, 6, 4.6, 42, '#faf5ea')
      rect(0, 3, 256, 6, '#ffffff')
    } else if (id === 55) {
      // Style 2: Warm Alpine carved timber chalet balcony railing
      rect(0, 0, 256, 64, '#523b2c')
      rect(0, 48, 256, 16, '#c7a47e')
      for (let j = 0; j < 14; j++) rect(6 + j * 18, 6, 7.5, 42, '#8c5d3c')
      rect(0, 3, 256, 6, '#6e472d')
    } else if (id < 60) {
      // Tiles 56..59: Decorative vintage festival poster / mural plaques for blind bays
      const pIdx = id - 56
      const pBg = ['#fbf2df', '#e8f1f5', '#faece8', '#eef5e8'][pIdx]
      const pAcc = ['#c94b3b', '#2b6694', '#8f385a', '#3b7854'][pIdx]
      rect(0, 0, 256, 64, '#4e392b')
      rect(8, 5, 240, 54, pBg)
      rect(16, 10, 224, 12, pAcc)
      circle(68, 38, 13, pAcc); circle(128, 38, 13, '#e8a938'); circle(188, 38, 13, '#4c9678')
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

  const CAP = 9600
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
  const rounds = makePool(new T.CylinderGeometry(.5, .5, 1, 10), 640)
  const bushes = makePool(new T.IcosahedronGeometry(.5, 0), 1200)
  const pools = [blocks, rounds, bushes]

  const timber = 0x5c3e2b, ivory = 0xf7f2e6, stone = 0xe5dac7, brass = 0xd9a84e, brick = 0xa84f3b, iron = 0x323f4b
  // 12 varied awning palettes: [primaryColor, secondaryStripeOrTrimColor]
  const awningPalettes = [
    [0xc43b3b, 0xfaf3e6], [0x246b56, 0xf7f1df], [0x26598f, 0xf2f6fb], [0xd47a2a, 0xfff5e0],
    [0x8f3458, 0xfff0f5], [0x6e4730, 0xf5ead4], [0x2f7d78, 0xfaf4dc], [0xa84a32, 0xf5e2c4],
    [0x3c4d6e, 0xf7e6b5], [0x58733c, 0xf6f2e4], [0xb87b28, 0xfff8e8], [0x7a3b2e, 0xeed9b8]
  ]
  const doorColors = [0x3a5246, 0x6b3a2c, 0x2c4663, 0x5a4232, 0x7a3238]
  const flowerPalette = [0xf24679, 0xffc636, 0xe84258, 0xa25ee8]
  function mixHash(s) {
    let x = Math.imul(s ^ 0x9e3779b9, 1664525) + 1013904223 >>> 0
    x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b) >>> 0
    return (x ^ (x >>> 13)) >>> 0
  }
  const color = new T.Color(), colors = new Map(), matrix = new T.Matrix4()
  const target = new T.Vector3(), last = new T.Vector3(1e6, 0, 0), lastDir = new T.Vector3(), lastAim = new T.Vector3(1e6, 0, 0)
  let baseX = 0, baseY = 0, baseZ = 0, xx = 0, xz = 1, nx = 1, nz = 0
  let budget = 0, previous = -1, lastOcc = false

  // Segment-to-segment / point-to-segment XZ distance check for camera->aim occlusion culling
  function ptSeg2D(px, pz, ax, az, bx, bz) {
    const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1
    const t = max(0, min(1, ((px - ax) * vx + (pz - az) * vz) / l2))
    return { d: hypot(px - (ax + vx * t), pz - (az + vz * t)), t }
  }
  function segCross2D(ax, az, bx, bz, cx, cz, dx, dz) {
    const rx = bx - ax, rz = bz - az, sx = dx - cx, sz = dz - cz
    const den = rx * sz - rz * sx
    if (abs(den) < 1e-7) return -1
    const u = ((cx - ax) * rz - (cz - az) * rx) / den
    const t = ((cx - ax) * sz - (cz - az) * sx) / den
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : -1
  }
  function edgeOccludesRay(sx, sz, dx, dz, l, topY, occlude) {
    if (!occlude || occlude.active.value <= .05) return false
    const cam = occlude.cameraPos, aim = occlude.aimPos
    const segLen = cam.distanceTo(aim)
    if (segLen <= 7) return false
    const maxF = (segLen - 5.5) / segLen
    const bx = cam.x + (aim.x - cam.x) * maxF, bz = cam.z + (aim.z - cam.z) * maxF, by = cam.y + (aim.y - cam.y) * maxF
    const hl = l * .5, x1 = sx - dx * hl, z1 = sz - dz * hl, x2 = sx + dx * hl, z2 = sz + dz * hl
    const tc = segCross2D(cam.x, cam.z, bx, bz, x1, z1, x2, z2)
    if (tc >= 0) {
      const ry = cam.y + (by - cam.y) * tc
      if (ry <= topY + 3.8) return true
    }
    const rOuter = min(15.5, max(8.5, segLen * .16))
    for (const [px, pz] of [[sx, sz], [x1, z1], [x2, z2]]) {
      const { d, t } = ptSeg2D(px, pz, cam.x, cam.z, bx, bz)
      if (d < rOuter && cam.y + (by - cam.y) * t <= topY + 3.5) return true
    }
    return false
  }
  function rowRoofOccludesRay(row, occlude) {
    if (!occlude || occlude.active.value <= .05) return false
    const cam = occlude.cameraPos, aim = occlude.aimPos
    const segLen = cam.distanceTo(aim)
    if (segLen <= 7) return false
    const maxF = (segLen - 5.5) / segLen
    const bx = cam.x + (aim.x - cam.x) * maxF, bz = cam.z + (aim.z - cam.z) * maxF, by = cam.y + (aim.y - cam.y) * maxF
    const { d, t } = ptSeg2D(row.x, row.z, cam.x, cam.z, bx, bz)
    return d < row.r + 8 && cam.y + (by - cam.y) * t <= row.topY + 4
  }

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

  function addRoofTrim(row, visibleEdges, rich) {
    const { x, z, h, id, baseY: bY } = row
    // Per-bay cornice coping following stepped bay heights + selective storybook brick chimneys!
    for (const { edge } of visibleEdges) {
      const dx = -edge.ux, dz = -edge.uz
      for (const bay of edge.bays) {
        frame(bay.sx, bY, bay.sz, dx, dz)
        add(stone, 0, bay.bayH + .12, .13, bay.bw + .2, .22, .34, -1, -.75)
        if (rich && bay.bw > 5.5 && bay.roofKind !== 0) {
          const brackets = max(2, floor(bay.bw / 2.3))
          for (let k = 0; k <= brackets; k++) {
            add(timber, bay.bw * (k / brackets - .5), bay.bayH - .14, .2, .12, .26, .3)
          }
        }
      }
    }
    if (row.span > 9 && (mixHash(row.seed + 7) % 3 !== 0)) {
      const e = visibleEdges[0].edge
      frame(x, bY, z, -e.ux, -e.uz)
      const cx = (id % 2 ? 1 : -1) * min(3.0, row.r * .3)
      add(brick, cx, h + .85, 0, .82, 1.75, .82, -1, -.4)
      add(stone, cx, h + 1.78, 0, .98, .18, .98, -1, -.85)
      add(0xc96b4b, cx - .18, h + 2.04, 0, .24, .38, .24, -1, 0, rounds)
      add(0xc96b4b, cx + .18, h + 2.04, 0, .24, .38, .24, -1, 0, rounds)
    }
  }

  function bayStorefront(row, bay, fh, rich) {
    const { zone } = row
    const { bw, seed } = bay
    const h1 = mixHash(seed + 101), h2 = mixHash(seed + 211), h3 = mixHash(seed + 307)
    const doorH = min(2.35, fh * .74)
    const width = min(9.2, bw * (.74 + (h1 % 18) * .01))
    if (width < 3.6) return

    const [sBase, sCount] = zoneSignRanges[zone] || zoneSignRanges[0]
    const shopTile = sBase + (h1 % sCount)
    const windowTile = 32 + (h2 % 16)
    const [primary, stripeCol] = awningPalettes[(h1 + zone * 3) % awningPalettes.length]
    const awningMode = h2 % 5 // 0,1: two-tone striped, 2: solid boutique valance, 3: compact window hood, 4: masonry lintel (no awning)
    const doorSide = (h3 % 3) - 1 // -1 left, 0 center-right, 1 right
    const doorX = doorSide === 0 ? width * .27 : doorSide * width * .31
    const winX = doorSide === 0 ? -width * .15 : -doorSide * width * .16
    const winW = width * (.52 + (h3 % 12) * .01)
    const casingCol = (h1 & 1) ? timber : (zone === 0 || zone === 3 ? stone : iron)

    // Recessed shopfront casing & illuminated interior display window
    add(casingCol, winX, doorH * .5, .13, winW + .28, doorH, .26)
    add(0xffffff, winX, doorH * .5, .27, winW, doorH - .22, .05, windowTile, .98)

    // Shop entrance door with varied wood/paint finish, brass handle & stone step
    const dCol = doorColors[h2 % doorColors.length]
    add(stone, doorX, .08, .52, 1.65, .16, .82)
    add(dCol, doorX, doorH * .49, .33, 1.28, doorH - .08, .12, -1, .28)
    for (const s of [-1, 1]) add(ivory, doorX + s * .65, doorH * .5, .41, .07, doorH, .13)
    add(brass, doorX - (doorSide < 0 ? -.36 : .36), 1.04, .48, .05, .42, .09)

    // Varied Korean signboard proportions & mounting styles!
    const signW = min(width * .92, 2.5 + (h3 % 27) * .1) // 2.5m - 5.1m varied board width
    const signH = .46 + (h2 % 9) * .045                   // 0.46m - 0.82m varied board height
    const signY = doorH + min(.58, max(.34, (fh - doorH) * .54))
    const signX = (h1 % 4 === 0) ? winX * .5 : 0
    const frameCol = (h2 & 1) ? timber : iron
    add(frameCol, signX, signY, .24, signW + .22, signH + .14, .34)
    add(0xffffff, signX, signY, .43, signW, signH, .06, shopTile, .88)

    // Occasional projecting wrought-iron hanging tavern/boutique blade sign!
    if (rich && (h3 % 4 === 0) && bw > 6.4) {
      const bx = (doorSide >= 0 ? -1 : 1) * (width * .46)
      add(iron, bx, doorH + .42, .62, .08, .08, 1.08)
      add(0xffffff, bx, doorH + .14, .82, .07, .46, .74, shopTile, .82)
    } else if (rich && (h1 % 3 !== 0)) {
      const lampSpan = min(1.35, signW * .34)
      for (const sx of [-lampSpan, lampSpan]) {
        add(brass, signX + sx, signY + signH * .56, .60, .10, .10, .34)
        add(0xffe699, signX + sx, signY + signH * .48, .76, .20, .15, .20, -1, 1.8, bushes)
      }
    }

    // Diverse Awning Styles (two-tone stripes, solid boutique canopy, compact window hood, or stone lintel)
    if (awningMode < 4) {
      const awW = awningMode === 3 ? winW + .35 : width * (.78 + (h2 % 18) * .01)
      const awX = awningMode === 3 ? winX : 0
      const awProj = 1.05 + (h3 % 5) * .10
      add(primary, awX, doorH + .05, awProj * .56, awW, .13, awProj, -1, -.65)
      add(primary, awX, doorH - .06, awProj + .04, awW, .21, .08)
      if (rich && awningMode < 2) {
        const stripes = max(3, floor(awW * (awningMode === 0 ? .95 : .72)))
        for (let j = 0; j < stripes; j += 2) {
          const sx = awX + awW * ((j + .5) / stripes - .5)
          add(stripeCol, sx, doorH + .07, awProj * .56, awW / stripes * .88, .12, awProj + .01, -1, -.65)
          add(stripeCol, sx, doorH - .06, awProj + .05, awW / stripes * .88, .20, .07)
        }
      } else if (rich && awningMode === 2) {
        // Contrasting valance trim bar on solid boutique awning
        add(stripeCol, awX, doorH - .13, awProj + .06, awW, .07, .07)
      }
    } else {
      // Carved stone lintel cornice over awning-free shopfront
      add(stone, winX, doorH + .10, .24, winW + .46, .20, .36, -1, -.6)
    }

    if (rich) {
      if (h2 % 3 !== 0) planter(-width * .45, .88, .01, .62, h1)
      if (h3 % 3 === 0) {
        add(timber, width * .46, .52, .96, .58, 1.02, .14)
        add(0x1f3632, width * .46, .54, 1.04, .46, .80, .05)
      }
    }
  }

  function buildWallDetails(row, q, camera, occlude) {
    const { zone, id, edges, x, z, baseY: bY, topY } = row
    const eye = camera.position
    const visibleEdges = []
    for (const edge of edges) {
      const sx = (edge.x1 + edge.x2) * .5, sz = (edge.z1 + edge.z2) * .5
      const dx = -edge.ux, dz = -edge.uz
      const vx = eye.x - sx, vz = eye.z - sz
      const across = abs(-dz * vx + dx * vz), along = max(0, abs(dx * vx + dz * vz) - edge.l * .5)
      const dist = hypot(across, along, max(0, abs(eye.y - (bY + row.h * .5)) - row.h * .5))
      visibleEdges.push({ edge, sx, sz, dx, dz, dist, front: (-dz * vx + dx * vz) > -.6 })
    }
    if (!visibleEdges.length) return

    const roofDist = hypot(max(0, hypot(x - eye.x, z - eye.z) - row.r), max(0, eye.y - topY))
    if (eye.y > bY + row.h - 4 && roofDist < [140, 220, 320, 440][q] && !rowRoofOccludesRay(row, occlude)) {
      addRoofTrim(row, visibleEdges, roofDist < [45, 85, 130, 180][q])
    }

    visibleEdges.sort((a, b) => a.dist - b.dist)
    for (const { edge, sx, sz, dx, dz, dist, front } of visibleEdges) {
      if (!front || edge.l < 4.2 || blocks.count >= budget) continue
      if (edgeOccludesRay(sx, sz, dx, dz, edge.l, topY, occlude)) continue
      const rich = dist < [42, 78, 118, 165][q]
      const mid = dist < [78, 135, 195, 265][q]

      for (const bay of edge.bays) {
        if (blocks.count >= budget) return
        if (edge.bays.length > 1 && edgeOccludesRay(bay.sx, bay.sz, dx, dz, bay.bw, bY + bay.bayH, occlude)) continue
        const { bw, bayH, floors, cols, seed } = bay
        const fh = bayH / floors
        const bHash = mixHash(seed + 503)
        frame(bay.sx, bY, bay.sz, dx, dz)

        // Dividing party-wall pilasters / quoins framing each 7–12m village shopfront bay!
        const pilasterCol = (zone === 3 || zone === 4 || (bHash & 1)) ? timber : stone
        add(pilasterCol, -bw * .5 + .14, bayH * .5, .11, .26, bayH, .22)
        add(pilasterCol, bw * .5 - .14, bayH * .5, .11, .26, bayH, .22)

        // Ground-floor village shopfront on primary / street-sized bays
        if (bw >= 4.8 && (edge.bays.length > 1 || edge.l >= row.span * .38)) {
          bayStorefront(row, bay, fh, rich)
        } else if (rich && bw >= 3.6 && (bHash % 3 === 0)) {
          // Occasional vintage park poster plaque on side alley walls
          add(0xffffff, 0, min(1.85, bayH * .42), .08, min(2.1, bw * .55), .85, .05, 56 + (bHash & 3), .35)
        }
        if (!mid || floors < 2) continue

        // Upper story (2nd floor of 1.5–2.5 story village houses): varied shutters, selective balconies & flower boxes!
        const cw = bw / cols
        const halfTimber = (zone === 3 || zone === 2) && (bHash % 3 === 0)
        const shutterMode = bHash % 7 // 0..4 => 5 distinct shutter palettes (tiles 48..52); 5,6 => shutterless!
        const shutterTile = shutterMode < 5 ? 48 + shutterMode : -1
        // Selective balcony mode per bay: ~55% none, ~28% single focal center/end balcony, ~17% paired
        const balRoll = (bHash >>> 4) % 20
        const balStyleTile = 53 + ((bHash >>> 9) % 3) // 53 iron, 54 white Victorian, 55 Alpine timber
        const y = fh
        add(halfTimber ? timber : stone, 0, y, .12, bw, .16, .24, -1, -.45)

        for (let k = 0; k < cols; k++) {
          if (blocks.count >= budget) return
          const wx = (cols * .5 - k - .5) * cw
          const cellRoll = mixHash(seed + k * 71 + 19)
          if (halfTimber) {
            add(timber, wx - cw * .48, y + fh * .5, .08, .12, fh, .15)
          }
          // Skip blind/plaster-niche upper bays occasionally (~14%) or place a decorative plaque
          if ((cellRoll % 100) < 13 && cols >= 3) {
            if (rich && (cellRoll & 1)) {
              add(0xffffff, wx, y + fh * .50, .08, min(1.35, cw * .48), min(.68, fh * .32), .05, 56 + ((cellRoll >>> 3) & 3), .2)
            }
            continue
          }

          add(stone, wx, y + fh * .19, .13, cw * .58, .11, .26, -1, -.7)

          const wantBalcony = cw > 2.45 && (zone === 0 || zone === 3 || zone === 2) && (
            (balRoll < 5 && k === floor(cols * .5)) ||
            (balRoll >= 5 && balRoll < 8 && (cellRoll % 5 === 0))
          )

          if (wantBalcony) {
            add(stone, wx, y + .11, .48, cw * .78, .14, .96, -1, -.65)
            add(0xffffff, wx, y + .56, .92, cw * .76, .78, .07, balStyleTile)
            if (rich) {
              add(flowerPalette[(id + k) & 3], wx - cw * .17, y + .96, .92, .38, .32, .34, -1, .15, bushes)
              add(flowerPalette[(id + k + 2) & 3], wx + cw * .17, y + .96, .92, .38, .32, .34, -1, .15, bushes)
            }
          } else if (rich) {
            if (shutterTile >= 0 && cw > 2.2) {
              for (const s of [-1, 1]) {
                add(0xffffff, wx + s * cw * .30, y + fh * .50, .08, cw * .16, fh * .52, .06, shutterTile)
              }
            } else {
              // Crisp stone window lintel hood on shutterless bays
              add(stone, wx, y + fh * .79, .13, cw * .62, .10, .24, -1, -.55)
            }
            if ((cellRoll % 3) === 0) {
              add(timber, wx, y + fh * .26, .20, cw * .50, .18, .25)
              add(flowerPalette[(cellRoll >>> 2) & 3], wx, y + fh * .40, .22, cw * .44, .25, .26, -1, .12, bushes)
            }
          }
        }
      }
    }
  }

  function update(seconds, camera, q = 1, occlude = null) {
    const eye = camera.position
    const range = [155, 240, 345, 475][q]
    const agl = eye.y - heightAt(eye.x, eye.z)
    if (agl > range + 110) { group.visible = false; previous = -1; return }
    camera.getWorldDirection(target)
    const occOn = !!(occlude && occlude.active.value > .05)
    const shift = occOn ? 1.5 : [6, 5, 4, 3][q]
    const aimSame = !occOn || occlude.aimPos.distanceToSquared(lastAim) < 2.25
    if (q === previous && occOn === lastOcc && aimSame && eye.distanceToSquared(last) < shift * shift && target.dot(lastDir) > .978) return
    last.copy(eye); lastDir.copy(target); previous = q; lastOcc = occOn
    if (occlude) lastAim.copy(occlude.aimPos)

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
      buildWallDetails(row, q, camera, occlude)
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
