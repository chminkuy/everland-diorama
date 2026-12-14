import * as T from './assets/three.module.min.js'

// Four Seasons Garden seasonal 3D floral parterres, animated Musical Fountain,
// Festa Garden Train, Moonlight Parade illuminated floats, and Night Fireworks!
export function createFestival(scene, map, terrain, mobile) {
  const { sin, cos, PI, atan2, max } = Math
  const tau = PI * 2, V = T.Vector3
  const { heightAt, paradeLoop } = terrain
  const group = new T.Group()
  group.name = '포시즌스 가든 · 퍼레이드 · 불꽃쇼'
  scene.add(group)

  const night = { value: 0 }

  // 1. Seasonal 3D Flowerbeds & Topiaries in Four Seasons Garden & Rose Garden
  const flowerSpots = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bx = -302 + sx * 34, bz = 116 + sz * 25
      for (let ix = -18; ix <= 18; ix += 3.6) {
        for (let iz = -10; iz <= 10; iz += 3.4) {
          const x = bx + ix, z = bz + iz
          const band = Math.abs(Math.round((ix + 18) / 7.2) + (sx > 0 ? 1 : 0) + (sz > 0 ? 2 : 0)) % 4
          flowerSpots.push({ x, y: heightAt(x, z), z, band, scale: .55 + ((ix * 7 + iz * 13) & 7) * .045 })
        }
      }
    }
  }
  // Rose Garden concentric rings (-198, 122)
  for (const r of [9, 16, 23]) {
    const cnt = Math.round(r * 1.9)
    for (let i = 0; i < cnt; i++) {
      const a = i * tau / cnt, x = -198 + cos(a) * r, z = 122 + sin(a) * r
      flowerSpots.push({ x, y: heightAt(x, z), z, band: (i + r) % 4, scale: .68 })
    }
  }

  const bloomMat = new T.MeshLambertMaterial()
  bloomMat.onBeforeCompile = s => {
    s.uniforms.festNight = night
    s.uniforms.winterGlow = { value: 0 }
    bloomMat.userData.winterGlow = s.uniforms.winterGlow
    s.fragmentShader = 'uniform float festNight,winterGlow;\n' + s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(festNight*(.18+.85*winterGlow));'
    )
  }
  const bloomMesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), bloomMat, flowerSpots.length)
  bloomMesh.castShadow = false; bloomMesh.receiveShadow = true
  const dummy = new T.Object3D(), col = new T.Color()
  flowerSpots.forEach((f, i) => {
    dummy.position.set(f.x, f.y + f.scale * .35, f.z)
    dummy.scale.set(f.scale * 1.15, f.scale * .62, f.scale * 1.15)
    dummy.rotation.set(0, i * 1.1, 0)
    dummy.updateMatrix()
    bloomMesh.setMatrixAt(i, dummy.matrix)
  })
  group.add(bloomMesh)

  const seasonPalettes = [
    [0xf4437c, 0xffc22e, 0xe82e46, 0x9b52e6], // Spring Tulips
    [0xd92546, 0xff6b8b, 0x48a84c, 0xf7d148], // Summer Roses & Greenery
    [0xe86d1f, 0xf4b627, 0xc93b24, 0xd98f2b], // Fall Chrysanthemums & Pumpkins
    [0xffe082, 0xb8e6ff, 0xfff3c4, 0xffb2d1]  // Winter Romantic LED Illumination
  ]
  function colorFlowers(s) {
    const pal = seasonPalettes[s]
    flowerSpots.forEach((f, i) => {
      bloomMesh.setColorAt(i, col.setHex(pal[f.band]))
    })
    bloomMesh.instanceColor.needsUpdate = true
    if (bloomMat.userData.winterGlow) bloomMat.userData.winterGlow.value = s === 3 ? 1 : 0
  }
  colorFlowers(0)

  // 2. Animated Musical Fountain at (-302, 116.5)
  const fountainY = 1.75
  const jetSpecs = [[0, 0, 11.5, 0]]
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10
    jetSpecs.push([cos(a) * 4.5, sin(a) * 4.5, 7.2, 1])
  }
  for (let i = 0; i < 16; i++) {
    const a = i * tau / 16
    jetSpecs.push([cos(a) * 8.6, sin(a) * 8.6, 4.6, 2])
  }
  const jetMat = new T.MeshLambertMaterial({ color: 0xdff6ff, transparent: true, opacity: .82 })
  jetMat.onBeforeCompile = s => {
    s.uniforms.fNight = night
    s.fragmentShader = 'uniform float fNight;\n' + s.fragmentShader.replace(
      '#include <color_fragment>',
      '#include <color_fragment>\ntotalEmissiveRadiance+=vec3(.95,.76,.42)*fNight*.85;'
    )
  }
  const jetGeo = new T.CylinderGeometry(.12, .34, 1, 7)
  jetGeo.translate(0, .5, 0)
  const jetsMesh = new T.InstancedMesh(jetGeo, jetMat, jetSpecs.length)
  group.add(jetsMesh)

  // 3. Festa Garden Train & Moonlight Parade Illuminated Floats
  const floatMat = new T.MeshLambertMaterial({ vertexColors: true })
  floatMat.onBeforeCompile = s => {
    s.uniforms.pNight = night
    s.vertexShader = 'attribute float bulb;varying float vLit;\n' +
      s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=bulb;')
    s.fragmentShader = 'uniform float pNight;varying float vLit;\n' +
      s.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\ntotalEmissiveRadiance+=vLit*(.2+.95*pNight)*vColor.rgb;')
  }

  function buildMesh(parts) {
    const pos = [], norm = [], rgb = [], idx = [], glow = []
    const cube = new T.BoxGeometry(), sphere = new T.IcosahedronGeometry(1, 1)
    const m = new T.Matrix4(), nm = new T.Matrix3(), q = new T.Quaternion(), v = new V(), sc = new V(), c = new T.Color()
    for (const [shape, hex, x, y, z, w, h, d, ry = 0, lit = 0] of parts) {
      const geo = shape === 'ball' ? sphere : cube
      const base = pos.length / 3, p = geo.attributes.position, n = geo.attributes.normal, gi = geo.index
      c.setHex(hex)
      m.compose(v.set(x, y, z), q.setFromAxisAngle(new V(0, 1, 0), ry), sc.set(w, h, d))
      nm.getNormalMatrix(m)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); pos.push(v.x, v.y, v.z)
        v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); norm.push(v.x, v.y, v.z)
        rgb.push(c.r, c.g, c.b); glow.push(lit)
      }
      for (let i = 0; i < (gi ? gi.count : p.count); i++) idx.push(base + (gi ? gi.array[i] : i))
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setAttribute('bulb', new T.Float32BufferAttribute(glow, 1))
    g.setIndex(idx)
    const mesh = new T.Mesh(g, floatMat)
    mesh.castShadow = true; mesh.receiveShadow = true
    return mesh
  }

  // Festa Garden Train (locomotive + 3 coaches) looping around Four Seasons Garden
  const trainCurve = new T.CatmullRomCurve3(
    map.tracks.festatrain.slice(0, -1).map(([x, z]) => new V(x, heightAt(x, z), z)), true
  )
  const trainCars = [0, 1, 2, 3].map(c => {
    const parts = c === 0 ? [
      ['box', 0x265b8c, 0, .75, 0, 1.8, 1.1, 3.4],
      ['box', 0xd9443b, 0, 1.65, -.7, 1.7, 1.1, 1.6],
      ['box', 0xf5b838, 0, 1.65, 1.1, .55, .95, .55, 0, .6],
      ['ball', 0xffdf78, 0, 1.05, 1.75, .28, .28, .2, 0, 2.2]
    ] : [
      ['box', [0xe85a68, 0x3a94c9, 0x5ab068][c - 1], 0, .68, 0, 1.75, .85, 3.1],
      ['box', 0xfff8eb, 0, 1.95, 0, 1.85, .18, 3.2, 0, .3]
    ]
    const m = buildMesh(parts); group.add(m); return m
  })

  // 4 Moonlight Parade Floats winding along paradeLoop!
  const floatThemes = [
    [0xffd65c, 0xff70a6, 0xfff4d2], // Golden Crown & Swan Float
    [0x6ce5ff, 0xa874ff, 0xff92c2], // Butterfly & Blossom Float
    [0xff9a3c, 0xffe066, 0xff5c7a], // Royal Music Box Float
    [0x7cf2c2, 0x62b6ff, 0xffe484]  // Magic Castle Finale Float
  ]
  const paradeFloats = floatThemes.map(([c1, c2, c3]) => {
    const parts = [
      ['box', c1, 0, .65, 0, 3.4, .95, 6.8, 0, 1.1],
      ['box', c2, 0, 1.55, -.4, 2.6, 1.1, 4.4, 0, 1.3],
      ['ball', c3, 0, 3.15, -.4, 1.55, 1.85, 1.55, 0, 1.8],
      ['ball', c2, 0, 2.35, 2.1, 1.05, 1.15, 1.15, 0, 1.7]
    ]
    for (let k = -3; k <= 3; k++) {
      parts.push(['ball', k % 2 ? c1 : c3, -1.75, 1.12, k * 1.0, .24, .24, .24, 0, 2.6])
      parts.push(['ball', k % 2 ? c3 : c2, 1.75, 1.12, k * 1.0, .24, .24, .24, 0, 2.6])
    }
    const m = buildMesh(parts); group.add(m); return m
  })

  // 4. Night Multimedia Fireworks above Four Seasons Classical Temple (-302, y, 206)
  const FW_COUNT = mobile ? 900 : 1800
  const fwData = new Float32Array(FW_COUNT * 4) // dir.xyz, shellIndex
  const fwSeed = new Float32Array(FW_COUNT * 3) // speed, hue, twinkle
  let r = 90210
  const rnd = () => (r = Math.imul(r, 1664525) + 1013904223 >>> 0) / 4294967296
  const SHELLS = 7
  for (let i = 0; i < FW_COUNT; i++) {
    const shell = i % SHELLS
    const u = rnd() * 2 - 1, th = rnd() * tau, sr = Math.sqrt(1 - u * u)
    fwData[i * 4] = sr * cos(th)
    fwData[i * 4 + 1] = u
    fwData[i * 4 + 2] = sr * sin(th)
    fwData[i * 4 + 3] = shell
    fwSeed[i * 3] = .45 + .65 * Math.pow(rnd(), .45)
    fwSeed[i * 3 + 1] = rnd()
    fwSeed[i * 3 + 2] = rnd() * tau
  }
  const fwGeo = new T.BufferGeometry()
  fwGeo.setAttribute('position', new T.BufferAttribute(new Float32Array(FW_COUNT * 3), 3))
  fwGeo.setAttribute('burst', new T.BufferAttribute(fwData, 4))
  fwGeo.setAttribute('spark', new T.BufferAttribute(fwSeed, 3))

  const fwUniforms = { time: { value: 0 }, night: { value: 0 } }
  const fwMat = new T.ShaderMaterial({
    uniforms: fwUniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec4 burst;
      attribute vec3 spark;
      uniform float time, night;
      varying vec3 vCol;
      varying float vAlpha;
      vec3 palette(float k, float sub){
        if(k<.5) return mix(vec3(1.,.78,.28), vec3(1.,.42,.68), sub);
        if(k<1.5) return mix(vec3(.35,.88,1.), vec3(.75,.52,1.), sub);
        if(k<2.5) return mix(vec3(1.,.45,.32), vec3(1.,.92,.45), sub);
        if(k<3.5) return mix(vec3(.42,1.,.68), vec3(1.,.84,.36), sub);
        if(k<4.5) return mix(vec3(1.,.52,.86), vec3(.52,.82,1.), sub);
        if(k<5.5) return mix(vec3(1.,.86,.42), vec3(1.,.34,.44), sub);
        return mix(vec3(.68,.58,1.), vec3(1.,.88,.55), sub);
      }
      void main(){
        float id = burst.w;
        float period = 5.4;
        float localT = mod(time + id * 0.83, period);
        float cycle = floor((time + id * 0.83) / period);
        float shiftX = sin(cycle * 3.7 + id * 2.1) * 44.0 + (id - 3.0) * 11.0;
        float apexY = 76.0 + mod(id * 13.0 + cycle * 7.0, 38.0);
        vec3 origin = vec3(-302.0 + shiftX, 14.0, 206.0 + cos(id * 1.9) * 14.0);

        vec3 pos = origin;
        float alpha = 0.0;
        if(localT < 1.15){
          // Rising launch comet
          float u = localT / 1.15;
          if(spark.x > 0.96){
            pos.y = mix(origin.y, apexY, 1.0 - (1.0 - u)*(1.0 - u)) - spark.y * 4.5;
            alpha = night * 0.95;
          }
        } else if(localT < 4.35){
          float bt = localT - 1.15;
          float expand = (1.0 - exp(-bt * 2.15)) * 29.0 * spark.x;
          pos = vec3(origin.x, apexY, origin.z) + burst.xyz * expand;
          pos.y -= 2.45 * bt * bt;
          float twinkle = 0.65 + 0.35 * sin(bt * 22.0 + spark.z);
          alpha = night * (1.0 - smoothstep(1.3, 3.15, bt)) * twinkle;
        }
        vCol = palette(mod(id + cycle, 7.0), step(0.62, spark.y));
        vAlpha = alpha;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(2100.0 / max(20.0, -mv.z), 2.2, 13.5) * step(0.01, alpha);
      }
    `,
    fragmentShader: `
      varying vec3 vCol;
      varying float vAlpha;
      void main(){
        if(vAlpha < 0.01) discard;
        float r = distance(gl_PointCoord, vec2(0.5));
        float a = vAlpha * (pow(max(0.0, 1.0 - r * 2.0), 2.2) + 0.45 * (1.0 - smoothstep(0.05, 0.22, r)));
        if(a < 0.01) discard;
        gl_FragColor = vec4(vCol * 1.45, a);
        #include <colorspace_fragment>
      }
    `
  })
  const fireworks = new T.Points(fwGeo, fwMat)
  fireworks.frustumCulled = false
  fireworks.name = '포시즌스 가든 멀티미디어 불꽃쇼'
  group.add(fireworks)

  const pTmp = new V(), tTmp = new V()
  let currentSeason = 0

  function update(t, hour) {
    // 1. Musical Fountain choreographed water jets (paused only in deep winter freeze < 0? keep gentle glow in winter!)
    const winterScale = currentSeason === 3 ? .42 : 1
    jetSpecs.forEach(([jx, jz, maxH, ring], i) => {
      const wave = .42 + .58 * (.5 + .5 * sin(t * 2.6 - ring * 1.15 + (i % 5) * .35))
      const h = max(.4, maxH * wave * winterScale)
      dummy.position.set(-302 + jx, fountainY, 116.5 + jz)
      dummy.scale.set(1, h, 1)
      dummy.rotation.set(0, 0, 0)
      dummy.updateMatrix()
      jetsMesh.setMatrixAt(i, dummy.matrix)
    })
    jetsMesh.instanceMatrix.needsUpdate = true

    // 2. Festa Garden Train
    const trainHead = (t * .014) % 1
    trainCars.forEach((car, c) => {
      const u = (trainHead - c * .013 + 1) % 1
      trainCurve.getPointAt(u, pTmp)
      trainCurve.getTangentAt(u, tTmp)
      car.position.set(pTmp.x, pTmp.y + .06, pTmp.z)
      car.rotation.y = atan2(tTmp.x, tTmp.z)
    })

    // 3. Moonlight Parade Floats (active evening & night, parked on parade staging otherwise, or continuous festive parade!)
    const paradeActive = night.value > .15 || (hour >= 13.5 && hour <= 15.5)
    paradeFloats.forEach((fl, i) => {
      fl.visible = paradeActive
      if (!paradeActive) return
      const u = (t * .011 + i * .055) % 1
      paradeLoop.getPointAt(u, pTmp)
      paradeLoop.getTangentAt(u, tTmp)
      fl.position.set(pTmp.x, heightAt(pTmp.x, pTmp.z) + .08, pTmp.z)
      fl.rotation.y = atan2(tTmp.x, tTmp.z)
    })

    // 4. Night Fireworks (active whenever dusk/night > 0.45!)
    const fwStrength = T.MathUtils.smoothstep(night.value, .45, .82)
    fireworks.visible = fwStrength > .01
    if (fireworks.visible) {
      fwUniforms.time.value = t
      fwUniforms.night.value = fwStrength
    }
  }

  return {
    group,
    setNight(n) { night.value = n },
    setSeason(s) { currentSeason = s; colorFlowers(s) },
    update
  }
}
