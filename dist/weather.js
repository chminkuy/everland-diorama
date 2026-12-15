import * as T from './assets/three.module.min.js'

export const WEATHER_PRESETS = ['clear', 'rain', 'mist', 'firstsnow']

// Wind-advected petals (Spring), maple leaves (Fall), snowflakes (Winter / First Snow),
// plus atmospheric presets: after-rain wet plaza reflections, misty valley morning, and first-snow frost.
export function weather(scene, mobile, heightAt) {
  const count = mobile ? 2800 : 5400
  const seeds = new Float32Array(count * 4)
  let r = 202612
  for (let i = 0; i < seeds.length; i++) seeds[i] = (r = Math.imul(r, 1664525) + 1013904223 >>> 0) / 4294967296

  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  geo.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  geo.instanceCount = count

  const uniforms = {
    age: { value: 0 },
    season: { value: 0 },
    day: { value: 1 },
    center: { value: new T.Vector3() },
    strength: { value: 1 },
    floorY: { value: 0 },
    slowSnow: { value: 0 }
  }

  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec4 seed;
      uniform float age,season,strength,floorY,slowSnow;
      uniform vec3 center;
      varying vec2 v; varying float alpha; varying float tone;
      void main(){
        v=uv*2.-1.;
        float snow=max(step(2.5,season), slowSnow);
        float leaf=step(1.5,season)*(1.-snow);
        float a=seed.w*6.283;
        float speedMul=mix(1., .46, slowSnow);
        float t=age*(.85+.34*seed.w)*speedMul;
        vec3 box=mix(vec3(46.,24.,46.),vec3(56.,36.,56.),snow);
        float wind=.66+.22*sin(t*.56)+.18*sin(t*.37+a);
        vec3 drift=vec3(t*.63+wind*sin(t*1.3+a),-t*(.78+.6*seed.x+snow*.58)+cos(a+t*2.)*.13,
                         t*.29+sin(t*.94+a)*.85);
        vec3 offset=mod((seed.xyz+.5)*box+drift-center,box)-box*.5;
        vec3 pos=center+offset;
        float distanceToEye=length(offset);
        vec3 edge=abs(offset)/box;
        alpha=(1.-smoothstep(.38,.50,max(max(edge.x,edge.y),edge.z)))*smoothstep(.4,2.1,distanceToEye);
        alpha*=mix(strength,1.,snow)*smoothstep(floorY-1.5,floorY+1.2,pos.y);
        float sz=(.06+seed.z*.066)*(1.+leaf*.86-snow*.32+slowSnow*.18);
        float angle=t*(.84+seed.x)+a;
        vec2 q=v*sz*.5;
        q.x*=mix(.26+.68*abs(cos(t*3.6+a)),1.,snow);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        mv.xy+=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*q;
        gl_Position=projectionMatrix*mv;
        tone=seed.x;
      }`,
    fragmentShader: `
      uniform float day,season,slowSnow;
      varying vec2 v; varying float alpha,tone;
      void main(){
        vec3 color;
        float a=alpha;
        if(season>2.5 || slowSnow>0.5){
          color=vec3(.94,.98,1.);
          a*=1.-smoothstep(.22,1.,length(v));
        }else if(season>1.5){
          color=mix(vec3(.86,.11,.02),vec3(1.,.66,.03),tone);
          float lobes=cos(5.*atan(v.y,v.x)+1.5);
          a*=1.-smoothstep(.68,.75,length(v)-lobes*.19);
        }else{
          vec2 p=vec2(v.x*(1.19-.4*v.y),v.y);
          float cleft=.26*max(0.,1.-abs(v.x)*4.)*max(0.,v.y);
          color=mix(vec3(1.,.28,.52),vec3(1.,.88,.95),clamp((v.y+1.)*.46+tone*.3,0.,1.));
          a*=1.-smoothstep(.78,.98,length(p)+cleft);
        }
        if(a<.01)discard;
        gl_FragColor=vec4(color*mix(.36,1.08,day),a*.94);
        #include <colorspace_fragment>
      }`
  })

  const field = new T.Mesh(geo, mat)
  field.frustumCulled = false
  field.renderOrder = 6
  field.name = '계곡 바람에 흩날리는 꽃잎·단풍·눈'
  scene.add(field)

  // --- 1. After-Rain Wet Ground Puddle Reflection Overlay ---
  const wetUniforms = {
    time: { value: 0 },
    night: { value: 0 },
    strength: { value: 0 }
  }
  const wetGroup = new T.Group()
  wetGroup.name = '비 온 뒤 젖은 바닥 반사'
  wetGroup.visible = false
  const wetMat = new T.ShaderMaterial({
    uniforms: wetUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    vertexShader: `
      varying vec3 vWorld;
      varying vec2 vUv;
      void main(){
        vUv=uv;
        vec4 wp=modelMatrix*vec4(position,1.);
        vWorld=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      uniform float time, night, strength;
      varying vec3 vWorld;
      varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
      }
      void main(){
        float edge=smoothstep(0.,.18,min(min(vUv.x,1.-vUv.x),min(vUv.y,1.-vUv.y)));
        float puddle=noise(vWorld.xz*.075)*0.65+noise(vWorld.xz*.22)*0.35;
        float mask=smoothstep(.42,.68,puddle)*edge;
        if(mask<.02)discard;
        vec3 viewDir=normalize(cameraPosition-vWorld);
        float fresnel=pow(1.-clamp(viewDir.y,0.,1.), 2.4);
        float ripple=sin(vWorld.x*1.4+time*1.6)*cos(vWorld.z*1.4-time*1.3)*.06;
        vec3 dayRef=mix(vec3(.56,.74,.92), vec3(.88,.94,1.), fresnel);
        vec3 nightRef=mix(vec3(.12,.18,.34), vec3(1.,.74,.38), clamp(fresnel*.9+ripple,0.,1.));
        vec3 col=mix(dayRef, nightRef, night);
        float alpha=mask*(.26+.52*fresnel)*strength;
        gl_FragColor=vec4(col, alpha);
        #include <colorspace_fragment>
      }`
  })
  // Place terrain-conforming wet patches over main plazas (Four Seasons, Global Fair, Rose Garden)
  const wetZones = [
    { cx: -302, cz: 116, w: 148, d: 108 },
    { cx: -18, cz: -210, w: 120, d: 130 },
    { cx: -198, cz: 122, w: 92, d: 88 }
  ]
  for (const z of wetZones) {
    const g = new T.PlaneGeometry(z.w, z.d, 18, 18)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const wx = z.cx + pos.getX(i), wz = z.cz + pos.getZ(i)
      pos.setY(i, (heightAt ? heightAt(wx, wz) : 0) + 0.14)
    }
    const m = new T.Mesh(g, wetMat)
    m.position.set(z.cx, 0, z.cz)
    m.renderOrder = 3
    wetGroup.add(m)
  }
  scene.add(wetGroup)

  // --- 2. Misty Valley Morning Layered Sea-of-Mist ---
  const mistUniforms = {
    time: { value: 0 },
    night: { value: 0 },
    strength: { value: 0 }
  }
  const mistGroup = new T.Group()
  mistGroup.name = '계곡 아침 운해 안개'
  mistGroup.visible = false
  const mistMat = new T.ShaderMaterial({
    uniforms: mistUniforms,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main(){
        vUv=uv;
        vec4 wp=modelMatrix*vec4(position,1.);
        vWorld=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      uniform float time, night, strength;
      varying vec2 vUv;
      varying vec3 vWorld;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float noise(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
      }
      void main(){
        vec2 c=vUv*2.-1.;
        float radial=1.-smoothstep(.35,1.,length(c));
        float n=noise(vWorld.xz*.007+vec2(time*.018,-time*.011))*.62+noise(vWorld.xz*.022-vec2(time*.025,time*.014))*.38;
        float a=radial*smoothstep(.28,.82,n)*strength*.34;
        if(a<.01)discard;
        vec3 col=mix(vec3(.97,.92,.86), vec3(.22,.28,.42), night);
        gl_FragColor=vec4(col,a);
        #include <colorspace_fragment>
      }`
  })
  const baseY = heightAt ? heightAt(-180, 80) : 0
  for (let i = 0; i < 3; i++) {
    const mg = new T.PlaneGeometry(1400, 1400, 1, 1)
    mg.rotateX(-Math.PI / 2)
    const mm = new T.Mesh(mg, mistMat)
    mm.position.set(-80, baseY + 6 + i * 9, 40)
    mm.renderOrder = 5
    mistGroup.add(mm)
  }
  scene.add(mistGroup)

  // --- 3. First Snow Light Frost Dusting Overlay ---
  const frostUniforms = {
    night: { value: 0 },
    strength: { value: 0 }
  }
  const frostGroup = new T.Group()
  frostGroup.name = '첫눈 서리 광택'
  frostGroup.visible = false
  const frostMat = new T.ShaderMaterial({
    uniforms: frostUniforms,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorld;
      void main(){
        vUv=uv;
        vec4 wp=modelMatrix*vec4(position,1.);
        vWorld=wp.xyz;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader: `
      uniform float night, strength;
      varying vec2 vUv;
      varying vec3 vWorld;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){
        vec2 c=vUv*2.-1.;
        float radial=1.-smoothstep(.45,1.,length(c));
        float sparkle=step(.92, hash(floor(vWorld.xz*2.5)));
        vec3 col=mix(vec3(.94,.97,1.), vec3(.45,.54,.72), night);
        float a=radial*(.24+.18*sparkle)*strength;
        if(a<.01)discard;
        gl_FragColor=vec4(col, a);
        #include <colorspace_fragment>
      }`
  })
  for (const z of wetZones) {
    const g = new T.PlaneGeometry(z.w * 1.25, z.d * 1.25, 16, 16)
    g.rotateX(-Math.PI / 2)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const wx = z.cx + pos.getX(i), wz = z.cz + pos.getZ(i)
      pos.setY(i, (heightAt ? heightAt(wx, wz) : 0) + 0.12)
    }
    const m = new T.Mesh(g, frostMat)
    m.position.set(z.cx, 0, z.cz)
    m.renderOrder = 3
    frostGroup.add(m)
  }
  scene.add(frostGroup)

  let preset = 'clear'
  let rainMix = 0, mistMix = 0, frostMix = 0

  function setPreset(mode) {
    preset = WEATHER_PRESETS.includes(mode) ? mode : 'clear'
    return preset
  }

  return {
    field,
    setPreset,
    getPreset: () => preset,
    update(t, camera, season, night, quality, enabled, fog) {
      const targetRain = preset === 'rain' ? 1 : 0
      const targetMist = preset === 'mist' ? 1 : 0
      const targetFrost = preset === 'firstsnow' ? 1 : 0
      rainMix += (targetRain - rainMix) * 0.12
      mistMix += (targetMist - mistMix) * 0.12
      frostMix += (targetFrost - frostMix) * 0.12

      wetGroup.visible = rainMix > 0.01
      if (wetGroup.visible) {
        wetUniforms.time.value = t
        wetUniforms.night.value = night
        wetUniforms.strength.value = rainMix
      }

      mistGroup.visible = mistMix > 0.01
      if (mistGroup.visible) {
        mistUniforms.time.value = t
        mistUniforms.night.value = night
        mistUniforms.strength.value = mistMix
      }

      frostGroup.visible = frostMix > 0.01
      if (frostGroup.visible) {
        frostUniforms.night.value = night
        frostUniforms.strength.value = frostMix
      }

      if (fog && typeof fog.density === 'number') {
        if (mistMix > 0.01) fog.density = Math.max(fog.density, 0.00055 + mistMix * 0.00115)
        else if (rainMix > 0.01) fog.density = Math.max(fog.density, 0.00048 + rainMix * 0.00035)
      }

      const isFirstSnow = preset === 'firstsnow'
      field.visible = enabled && (season !== 1 || isFirstSnow)
      if (!field.visible) return
      const { x, y, z } = camera.position
      const groundY = heightAt ? heightAt(x, z) : 0
      uniforms.center.value.copy(camera.position)
      uniforms.floorY.value = groundY
      uniforms.age.value = t
      uniforms.season.value = season
      uniforms.day.value = 1 - night
      uniforms.slowSnow.value = isFirstSnow ? 1 : 0
      const agl = Math.max(0, y - groundY)
      const high = T.MathUtils.smoothstep(agl, 18, 68)
      const inPark = 1 - T.MathUtils.smoothstep(Math.hypot(x * .7, z), 480, 780)
      uniforms.strength.value = .34 + .66 * inPark * (1 - high)
      const amount = (season === 3 || isFirstSnow) ? (isFirstSnow ? 0.72 : 1) : (.58 - .42 * high) * (.62 + .38 * inPark)
      geo.instanceCount = Math.round(count * amount * [.42, .74, 1, 1][quality])
    }
  }
}

export const fallenGLSL = `
float seed2(vec2 v){
 vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1071,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
vec3 fallen(vec3 base,vec2 coords,float season,float density){
 float fade=1.-smoothstep(.014,.096,max(fwidth(coords.x),fwidth(coords.y)));
 if(fade<.001||season==1.||season>2.5)return base;
 vec2 cell=coords*(season==0.?5.:3.);
 vec2 i=floor(cell);
 float r=seed2(i);
 vec2 f=fract(cell)-.5+(vec2(r,seed2(i+17.))-.5)*.55;
 float a=r*6.28;
 vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*f;
 float radius=length(p*vec2(1.38,1.));
 float distanceToEdge=radius;
 if(season>1.5)distanceToEdge+=.042*cos(atan(p.y,p.x)*5.);
 float pattern=(1.-smoothstep(.13,.19,distanceToEdge))*step(1.-density,seed2(i+311.));
 vec3 color=season==0.?mix(vec3(1.,.24,.43),vec3(1.,.87,.92),r):mix(vec3(.68,.08,.015),vec3(1.,.59,.02),r);
 return mix(base,color,fade*pattern);
}`
