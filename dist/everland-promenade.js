import * as T from './assets/three.module.min.js'
import { fallenGLSL } from './weather.js'

// 3D terrain-conformant promenade ribbon with fwidth-antialiased world-space
// cobblestone & timber deck joints, fallen petals/leaves, lamp ground glow,
// wrought-iron benches, double-globe lamp posts, flower baskets & wayfinding signs.

function deckMaterial(season, night, spacing) {
  const mat = new T.MeshStandardMaterial({
    color: 0xffffff, roughness: .88,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
  })
  mat.onBeforeCompile = s => {
    s.uniforms.month = season; s.uniforms.dusk = night; s.uniforms.lampGap = { value: spacing }
    s.vertexShader = 'varying vec2 pathUV;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\npathUV=uv;')
    s.fragmentShader = 'varying vec2 pathUV;uniform float month,dusk,lampGap;\n' + fallenGLSL + '\n' +
      s.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 p = pathUV;
        float side = abs(p.x);
        float footprint = max(fwidth(p.x), fwidth(p.y));
        float fade = 1. - smoothstep(.045, .22, footprint);
        bool board = mod(p.y - 64., 290.) < 74.;
        vec3 ground = board ? vec3(.48, .28, .16) : vec3(.78, .67, .54);
        if(fade > 0.){
          vec2 tile = board ? vec2(2.8, .19) : vec2(.44, .24);
          vec2 unit = p / tile;
          unit.x += board ? 0. : mod(floor(unit.y), 2.) * .5;
          vec2 id = floor(unit);
          vec2 edges = (.5 - abs(fract(unit) - .5)) * tile;
          float r = seed2(id);
          float joint = 1. - smoothstep(.001, .005 + footprint * .48, min(edges.x, edges.y));
          float grain = seed2(floor(p * 54.));
          float light = .88 + .24 * r + .10 * (grain - .5);
          if(board){
            float fibres = p.y * 280. + 20. * r + 1.6 * sin(p.x * 1.7 + r * 80.);
            light += .04 * sin(fibres);
            float stud = 1. - smoothstep(.011, .016 + footprint * .32, distance(edges, vec2(.07, .055)));
            light *= 1. - .52 * stud;
          } else {
            // Subtle warm terracotta/cream stone variation
            ground = mix(ground, vec3(.72, .54, .44), step(.66, r) * .38);
          }
          ground *= mix(1., light * (1. - joint * .52 * min(1., .014 / (.0001 + footprint))), fade);
        }
        // Limestone curb stones along both edges
        if(side > 2.82) ground = vec3(.86, .81, .72);
        if(month > 2.5){
          float snow = smoothstep(1.65, 2.7, side + .18 * sin(p.y * 2.8) + .2 * seed2(floor(p * 8.)));
          ground = mix(ground, vec3(.93, .96, 1.), .42 + .55 * snow);
        }
        ground *= 1. - smoothstep(2.3, 3.0, side) * .12;
        diffuseColor.rgb = fallen(ground, p, month, .16 + .72 * smoothstep(1.1, 2.8, side));
        float lampDelta = mod(p.y + lampGap * 4., lampGap * 8.) - lampGap * 4.;
        vec2 offset = vec2(2.75 - abs(p.x), lampDelta);
        totalEmissiveRadiance += ground * vec3(.58, .38, .14) * dusk * exp(-dot(offset, offset) * .055);
      `)
  }
  return mat
}

function makeDirectionSign(kind) {
  const sheet = document.createElement('canvas'); sheet.width = 800; sheet.height = 320
  const ctx = sheet.getContext('2d')
  const themes = [
    ['#194c38', '#f5d17a', '포시즌스 가든 · 풍차', '티익스프레스 ↑'],
    ['#1c3f63', '#f5d17a', '글로벌페어 · 매직트리', '스카이크루즈 ↑'],
    ['#54381e', '#f7d588', '주토피아 · 판다월드', '로스트밸리 →']
  ][kind % 3]
  ctx.fillStyle = themes[0]; ctx.fillRect(0, 0, 800, 320)
  ctx.lineWidth = 6; ctx.strokeStyle = themes[1]; ctx.strokeRect(16, 16, 768, 288)
  ctx.fillStyle = themes[1]
  ctx.font = '700 54px EverlandDiorama,"Apple SD Gothic Neo",sans-serif'
  ctx.fillText(themes[2], 48, 108)
  ctx.fillStyle = '#ffffff'
  ctx.font = '700 88px EverlandDiorama,"Apple SD Gothic Neo",sans-serif'
  ctx.fillText(themes[3], 48, 236)
  const texture = new T.CanvasTexture(sheet); texture.colorSpace = T.SRGBColorSpace
  return new T.MeshLambertMaterial({ map: texture, side: T.DoubleSide })
}

export function createPromenade(scene, terrain) {
  const { heightAt, loop } = terrain
  const group = new T.Group()
  group.name = '에버랜드 산책로 · 벤치 · 클래식 가로등'
  const season = { value: 0 }, night = { value: 0 }

  const trim = [], bulbs = [], snowCaps = [], flowers = []
  const wood = '#9e6840', iron = '#2c3d4a', brass = '#cfa354', stone = '#d8cebc'
  const pos = [], uv = [], index = []
  const count = 840, length = loop.getLength()
  const signs = [makeDirectionSign(0), makeDirectionSign(1), makeDirectionSign(2)]
  const signFace = new T.PlaneGeometry(1.48, .59)
  const dummy = new T.Object3D(), color = new T.Color()

  function batch(items, mat, geo = new T.BoxGeometry(), shadows = false) {
    if (!items.length) return null
    const mesh = new T.InstancedMesh(geo, mat, items.length)
    items.forEach(([x, y, z, w, h, d, a, k, lean], i) => {
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.rotation.set(lean || 0, -a, 0, 'YXZ')
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, color.set(k))
    })
    mesh.castShadow = shadows; mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }

  const extras = [], baseMat = new T.MeshLambertMaterial()
  let detail = []
  const HALF_W = 3.05

  for (let i = 0; i <= count; i++) {
    const u = i / count
    const p = loop.getPointAt(u), tan = loop.getTangentAt(u)
    const tl = Math.hypot(tan.x, tan.z) || 1, tx = tan.x / tl, tz = tan.z / tl
    for (const side of [-HALF_W, HALF_W]) {
      const wx = p.x - tz * side, wz = p.z + tx * side
      pos.push(wx, heightAt(wx, wz) + .065, wz)
      uv.push(side, i * length / count)
    }
    if (i === count) break
    if (i % 40 === 0 && detail.length) { extras.push(batch(detail, baseMat)); detail = [] }

    const mid = (i + .5) / count
    const mp = loop.getPointAt(mid), mt = loop.getTangentAt(mid)
    const ml = Math.hypot(mt.x, mt.z) || 1, c = mt.x / ml, s = mt.z / ml
    const angle = Math.atan2(s, c)
    const k = i * 2
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)

    const add = (lat, yOff, w, dy, d, col, list = trim, dx = 0, lean = 0) => {
      const wx = mp.x - s * lat + c * dx, wz = mp.z + c * lat + s * dx
      list.push([wx, heightAt(wx, wz) + yOff, wz, w, dy, d, angle, col, lean])
    }

    // Curb stone segments on both sides
    for (const edge of [-2.96, 2.96]) {
      add(edge, .09, length / count + .04, .18, .20, stone)
    }

    // Sloped valley guardrail along steeper sections
    const slope = Math.abs(heightAt(mp.x - s * 3.5, mp.z + c * 3.5) - heightAt(mp.x + s * 3.5, mp.z - c * 3.5))
    if (slope > .65) {
      add(-2.82, .52, .09, .96, .09, iron)
      add(-2.82, .98, length / count + .03, .08, .12, wood)
      add(-2.82, .62, length / count + .03, .04, .05, brass, detail)
      add(-2.82, 1.04, length / count + .02, .035, .11, '#f8fbff', snowCaps)
    }

    // Slatted Wrought-Iron & Timber Park Benches every 14 segments
    if (i % 14 === 5) {
      const bLat = 2.48
      for (const side of [-.84, .84]) {
        add(bLat, .24, .07, .42, .48, iron, trim, side)
        add(bLat, .46, .08, .05, .62, iron, detail, side)
        add(bLat + .24, .74, .07, .68, .06, iron, trim, side, .14)
        add(bLat, .66, .06, .04, .46, brass, detail, side)
      }
      for (let j = 0; j < 4; j++) add(bLat - .18 + j * .12, .48, 1.96, .055, .10, j % 2 ? '#ab6d42' : wood)
      for (let j = 0; j < 3; j++) add(bLat + .18 + j * .02, .70 + j * .14, 1.96, .11, .05, j % 2 ? '#ab6d42' : wood, trim, 0, .14)
      add(bLat + .22, 1.04, 1.96, .04, .08, '#fafcff', snowCaps)
    } else if (i % 8 === 0) {
      // Classic Double-Globe Theme-Park Lamp Post with Hanging Flower Baskets!
      const lLat = (i % 16 === 0 ? 1 : -1) * 2.78
      add(lLat, 2.05, .13, 3.9, .13, iron)
      add(lLat, .38, .26, .72, .26, iron)
      add(lLat, .78, .19, .06, .19, brass, detail)
      add(lLat, 3.85, .19, .06, .19, brass, detail)
      // Twin scrolled cross-arm & two warm glowing globes!
      add(lLat, 3.92, .10, .09, 1.16, iron)
      for (const arm of [-.52, .52]) {
        add(lLat + arm, 4.18, .36, .46, .36, '#fff3c8', bulbs)
        add(lLat + arm, 4.44, .44, .08, .44, iron, detail)
        add(lLat + arm, 4.50, .26, .045, .26, '#f6faff', snowCaps)
        // Hanging floral basket at y = 3.25!
        add(lLat + arm * .82, 3.35, .05, .36, .05, iron, detail)
        add(lLat + arm * .82, 3.16, .42, .26, .42, i % 24 === 0 ? '#ff5484' : '#ffbe3b', flowers)
      }
    } else if (i % 46 === 2) {
      // Theme-Park Wayfinding Directional Signpost
      const sLat = 2.62
      const wx = mp.x - s * sLat, wz = mp.z + c * sLat, wy = heightAt(wx, wz)
      add(sLat, 1.35, .11, 2.65, .11, iron)
      add(sLat, 2.52, .12, .66, 1.56, brass)
      const signMesh = new T.Mesh(signFace, signs[(i / 46 | 0) % 3])
      signMesh.position.set(wx - c * .07, wy + 2.52, wz - s * .07)
      signMesh.rotation.y = Math.atan2(-c, -s)
      group.add(signMesh)
    }
  }

  if (detail.length) extras.push(batch(detail, baseMat))
  for (const item of extras) {
    if (!item) continue
    item.computeBoundingSphere()
    item.visible = false
  }

  const lane = new T.BufferGeometry()
  lane.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  lane.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  lane.setIndex(index)
  lane.computeVertexNormals()
  const pathMesh = new T.Mesh(lane, deckMaterial(season, night, length / count))
  pathMesh.receiveShadow = true
  group.add(pathMesh)

  const lampMat = new T.MeshLambertMaterial({ emissive: '#ffbe62', emissiveIntensity: 0 })
  batch(trim, baseMat, new T.BoxGeometry(), true)
  batch(bulbs, lampMat, new T.IcosahedronGeometry(.55, 1))
  const flowerBaskets = batch(flowers, baseMat, new T.IcosahedronGeometry(.55, 0))
  const caps = batch(snowCaps, baseMat)
  if (caps) caps.visible = false

  const dots = new T.BufferGeometry().setFromPoints(bulbs.map(([x, y, z]) => new T.Vector3(x, y, z)))
  const glow = new T.PointsMaterial({
    color: '#ffd07c', size: 6.5, transparent: true, opacity: 0,
    depthWrite: false, blending: T.AdditiveBlending
  })
  glow.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize=min(gl_PointSize,96.);\n#include <logdepthbuf_vertex>')
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= pow(1.-clamp(distance(gl_PointCoord, vec2(.5))*2.,0.,1.),2.);\n#include <opaque_fragment>')
  }
  group.add(new T.Points(dots, glow))
  scene.add(group)

  return {
    setNight(f) { night.value = f; lampMat.emissiveIntensity = 1.65 * f; glow.opacity = f * .76 },
    setSeason(i) {
      season.value = i
      if (caps) caps.visible = i === 3
      if (flowerBaskets) flowerBaskets.visible = i !== 3
    },
    update(camera, quality = 1) {
      const radius = [75, 135, 210, 310][quality] || 150
      for (const m of extras) {
        if (m) m.visible = m.boundingSphere.distanceToPoint(camera.position) < radius
      }
    }
  }
}
