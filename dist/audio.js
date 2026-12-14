// Pure procedural spatial Web Audio soundscape for Everland Diorama.
// Zero external audio assets; OFF by default; AudioContext created only on user gesture.

const { min, max, hypot, sin, pow } = Math

const EMITTERS = {
  fountain: [[-302, 2, 116]],
  coaster: [[-108, 30, 240], [-202, 18, -138], [-478, 30, -182]],
  safariSavanna: [[430, 0, 118]],
  pandaGrove: [[-69, 36, -128]],
  parade: [[-302, 2, 145]],
  carousel: [[-352, 8, 30]],
  fireworks: [[-302, 85, 206]]
}

// Warm music-box / carousel pentatonic chime notes (F major / D minor pentatonic, Hz)
const CHIME_NOTES = [523.25, 587.33, 698.46, 783.99, 880.0, 1046.5, 880.0, 698.46, 587.33, 783.99, 1174.66, 880.0]

function distToNearest(pos, list) {
  let best = Infinity
  for (let i = 0; i < list.length; i++) {
    const [x, y, z] = list[i]
    const d = hypot(pos.x - x, pos.y - y, pos.z - z)
    if (d < best) best = d
  }
  return best
}

function attenuate(dist, ref, cutoff) {
  if (dist >= cutoff) return 0
  const fade = 1 - dist / cutoff
  return (ref / (ref + dist * 0.82)) * fade * fade
}

export function createParkAudio() {
  let ctx = null
  let enabled = false
  let noiseBuf = null
  let master = null
  let stems = null

  const gains = { fountain: 0, coaster: 0, safari: 0, parade: 0, fireworks: 0 }
  const shellCycles = new Int32Array(7).fill(-1)
  const shellLaunched = new Int32Array(7).fill(-1)

  let nextDropletAt = 0
  let nextClackAt = 0
  let nextBirdAt = 0
  let nextCallAt = 0
  let nextChimeAt = 0
  let chimeStep = 0
  let fireworkBursts = 0
  let chimeNotes = 0

  function makeNoiseBuffer(context) {
    const rate = context.sampleRate
    const len = rate * 3
    const buf = context.createBuffer(1, len, rate)
    const out = buf.getChannelData(0)
    // Gentle pink-ish noise via Paul Kellet filter so water/breeze/wind sound warm, never harsh
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
    let seed = 2463534242
    const rand = () => {
      seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5
      return ((seed >>> 0) / 2147483648) - 1
    }
    for (let i = 0; i < len; i++) {
      const w = rand()
      b0 = 0.99886 * b0 + w * 0.0555179
      b1 = 0.99332 * b1 + w * 0.0750759
      b2 = 0.96900 * b2 + w * 0.1538520
      b3 = 0.86650 * b3 + w * 0.3104856
      b4 = 0.55000 * b4 + w * 0.5329522
      b5 = -0.7616 * b5 - w * 0.0168980
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045
      b6 = w * 0.115926
    }
    // Crossfade loop seam (last 2048 samples) so 3s loop has zero click
    const fadeN = 2048
    for (let i = 0; i < fadeN; i++) {
      const k = i / fadeN
      out[len - fadeN + i] = out[len - fadeN + i] * (1 - k) + out[i] * k
    }
    return buf
  }

  function loopNoise(offset = 0) {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    src.loop = true
    src.start(0, offset % 3)
    return src
  }

  function initGraph() {
    if (ctx) return
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    ctx = new AudioCtx()
    noiseBuf = makeNoiseBuffer(ctx)

    master = ctx.createGain()
    master.gain.value = 0.0001
    master.connect(ctx.destination)

    // 1. Fountain layer: bandpass stream + high shimmer
    const fSrc = loopNoise(0.1)
    const fBand = ctx.createBiquadFilter()
    fBand.type = 'bandpass'; fBand.frequency.value = 920; fBand.Q.value = 1.15
    const fShelf = ctx.createBiquadFilter()
    fShelf.type = 'highshelf'; fShelf.frequency.value = 2400; fShelf.gain.value = 3.5
    const fGain = ctx.createGain(); fGain.gain.value = 0
    fSrc.connect(fBand); fBand.connect(fShelf); fShelf.connect(fGain); fGain.connect(master)

    // 2. Coaster layer: rushing wind bandpass
    const cSrc = loopNoise(0.9)
    const cBand = ctx.createBiquadFilter()
    cBand.type = 'bandpass'; cBand.frequency.value = 340; cBand.Q.value = 0.9
    const cGain = ctx.createGain(); cGain.gain.value = 0
    cSrc.connect(cBand); cBand.connect(cGain); cGain.connect(master)

    // 3. Safari / Zootopia layer: savanna breeze + bamboo leaf rustle
    const sSrc = loopNoise(1.7)
    const sLow = ctx.createBiquadFilter()
    sLow.type = 'bandpass'; sLow.frequency.value = 410; sLow.Q.value = 0.75
    const sLeaf = ctx.createBiquadFilter()
    sLeaf.type = 'bandpass'; sLeaf.frequency.value = 2250; sLeaf.Q.value = 1.8
    const sLeafGain = ctx.createGain(); sLeafGain.gain.value = 0.42
    const sGain = ctx.createGain(); sGain.gain.value = 0
    sSrc.connect(sLow); sLow.connect(sGain)
    sSrc.connect(sLeaf); sLeaf.connect(sLeafGain); sLeafGain.connect(sGain)
    sGain.connect(master)

    stems = { fBand, fGain, cBand, cGain, sLeaf, sGain }
  }

  function playDroplet(vol) {
    if (!ctx || vol < 0.015) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    const base = 1350 + Math.random() * 850
    osc.type = 'sine'
    osc.frequency.setValueAtTime(base, now)
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.055)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol * 0.032, now + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075)
    osc.connect(g); g.connect(master)
    osc.start(now); osc.stop(now + 0.085)
  }

  function playChainClack(vol) {
    if (!ctx || vol < 0.015) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const bp = ctx.createBiquadFilter()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(1080 + (Math.random() - 0.5) * 140, now)
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.028)
    bp.type = 'bandpass'; bp.frequency.value = 1150; bp.Q.value = 2.4
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol * 0.05, now + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.036)
    osc.connect(bp); bp.connect(g); g.connect(master)
    osc.start(now); osc.stop(now + 0.042)
  }

  function playBirdChirp(vol) {
    if (!ctx || vol < 0.02) return
    const now = ctx.currentTime
    const notes = 2 + (Math.random() > 0.55 ? 1 : 0)
    for (let i = 0; i < notes; i++) {
      const t0 = now + i * 0.11
      const osc = ctx.createOscillator()
      const g = ctx.createGain()
      const f0 = 2100 + Math.random() * 750
      const f1 = f0 * (1.16 + Math.random() * 0.18)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(f0, t0)
      osc.frequency.exponentialRampToValueAtTime(f1, t0 + 0.055)
      osc.frequency.exponentialRampToValueAtTime(f0 * 0.94, t0 + 0.095)
      g.gain.setValueAtTime(0.0001, t0)
      g.gain.linearRampToValueAtTime(vol * 0.036, t0 + 0.014)
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.098)
      osc.connect(g); g.connect(master)
      osc.start(t0); osc.stop(t0 + 0.11)
    }
  }

  function playAnimalCall(vol) {
    if (!ctx || vol < 0.025) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const lp = ctx.createBiquadFilter()
    const g = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(146, now)
    osc.frequency.linearRampToValueAtTime(162, now + 0.22)
    osc.frequency.exponentialRampToValueAtTime(104, now + 0.95)
    lp.type = 'lowpass'; lp.frequency.value = 340; lp.Q.value = 1.6
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol * 0.055, now + 0.2)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.98)
    osc.connect(lp); lp.connect(g); g.connect(master)
    osc.start(now); osc.stop(now + 1.05)
  }

  function playCarouselChime(vol) {
    if (!ctx || vol < 0.018) return
    const now = ctx.currentTime
    const freq = CHIME_NOTES[chimeStep % CHIME_NOTES.length]
    chimeStep++
    chimeNotes++

    const osc = ctx.createOscillator()
    const bell = ctx.createOscillator()
    const bellGain = ctx.createGain()
    const g = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now)
    bell.type = 'triangle'
    bell.frequency.setValueAtTime(freq * 2, now)
    bellGain.gain.value = 0.16

    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol * 0.052, now + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68)

    osc.connect(g)
    bell.connect(bellGain); bellGain.connect(g)
    g.connect(master)
    osc.start(now); bell.start(now)
    osc.stop(now + 0.72); bell.stop(now + 0.72)
  }

  function playFireworkWhistle(vol) {
    if (!ctx || vol < 0.015) return
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    const f0 = 420 + Math.random() * 90
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0, now)
    osc.frequency.exponentialRampToValueAtTime(f0 * 2.15, now + 0.78)
    g.gain.setValueAtTime(0.0001, now)
    g.gain.linearRampToValueAtTime(vol * 0.024, now + 0.14)
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.8)
    osc.connect(g); g.connect(master)
    osc.start(now); osc.stop(now + 0.84)
  }

  function playFireworkBurst(vol) {
    if (!ctx || vol < 0.012) return
    fireworkBursts++
    const now = ctx.currentTime

    // Distant warm low-pass firework thump
    const thump = ctx.createOscillator()
    const tg = ctx.createGain()
    thump.type = 'sine'
    thump.frequency.setValueAtTime(122 + Math.random() * 24, now)
    thump.frequency.exponentialRampToValueAtTime(36, now + 0.42)
    tg.gain.setValueAtTime(0.0001, now)
    tg.gain.linearRampToValueAtTime(vol * 0.13, now + 0.014)
    tg.gain.exponentialRampToValueAtTime(0.0001, now + 0.48)
    thump.connect(tg); tg.connect(master)
    thump.start(now); thump.stop(now + 0.52)

    // Warm air bloom + subtle golden crackle
    const noise = ctx.createBufferSource()
    noise.buffer = noiseBuf
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(360, now)
    lp.frequency.exponentialRampToValueAtTime(120, now + 0.55)
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.0001, now)
    ng.gain.linearRampToValueAtTime(vol * 0.16, now + 0.018)
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.62)
    noise.connect(lp); lp.connect(ng); ng.connect(master)
    noise.start(now, Math.random() * 1.8, 0.7)

    // Subtle sparkle crackles 0.12s after burst
    for (let k = 0; k < 3; k++) {
      const ct = now + 0.11 + k * 0.075 + Math.random() * 0.04
      const cr = ctx.createBufferSource()
      cr.buffer = noiseBuf
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'; bp.frequency.value = 2600 + k * 480; bp.Q.value = 3.2
      const cg = ctx.createGain()
      cg.gain.setValueAtTime(0.0001, ct)
      cg.gain.linearRampToValueAtTime(vol * 0.055, ct + 0.006)
      cg.gain.exponentialRampToValueAtTime(0.0001, ct + 0.06)
      cr.connect(bp); bp.connect(cg); cg.connect(master)
      cr.start(ct, Math.random() * 2.0, 0.08)
    }
  }

  async function toggle(forceState) {
    const next = typeof forceState === 'boolean' ? forceState : !enabled
    if (next) {
      initGraph()
      if (!ctx) return false
      enabled = true
      if (ctx.state === 'suspended') {
        try { await ctx.resume() } catch {}
      }
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setTargetAtTime(0.85, now, 0.12)
    } else {
      enabled = false
      if (ctx && master) {
        const now = ctx.currentTime
        master.gain.cancelScheduledValues(now)
        master.gain.setTargetAtTime(0.0001, now, 0.06)
        const snapCtx = ctx
        setTimeout(() => {
          if (!enabled && snapCtx.state === 'running') snapCtx.suspend().catch(() => {})
        }, 220)
      }
    }
    return enabled
  }

  document.addEventListener('visibilitychange', () => {
    if (!ctx || !master) return
    const now = ctx.currentTime
    if (document.hidden) {
      master.gain.setTargetAtTime(0.0001, now, 0.04)
      if (ctx.state === 'running') ctx.suspend().catch(() => {})
    } else if (enabled) {
      ctx.resume().then(() => {
        master.gain.setTargetAtTime(0.85, ctx.currentTime, 0.12)
      }).catch(() => {})
    }
  })

  function update({ t, hour, night, camera, coasterPOV = false, visitPlace = '', season = 0 }) {
    const pos = camera.position
    const winterWater = season === 3 ? 0.55 : 1

    if (visitPlace === 'panda') {
      gains.fountain = 0.08
      gains.coaster = 0
      gains.safari = 0.78
      gains.parade = 0
      gains.fireworks = 0
    } else if (visitPlace === 'safari') {
      gains.fountain = 0.12
      gains.coaster = 0
      gains.safari = 0.88
      gains.parade = 0
      gains.fireworks = 0
    } else {
      const fDist = distToNearest(pos, EMITTERS.fountain)
      const fHours = hour >= 8.9 && hour < 22 ? 1 : 0.35
      gains.fountain = attenuate(fDist, 48, 360) * winterWater * fHours

      const cDist = distToNearest(pos, EMITTERS.coaster)
      const cHours = coasterPOV || (hour >= 9 && hour < 22) ? 1 : 0.2
      const cBase = coasterPOV ? 0.92 : attenuate(cDist, 88, 500) * cHours
      gains.coaster = min(1, cBase)

      const savGain = attenuate(distToNearest(pos, EMITTERS.safariSavanna), 95, 440)
      const panGain = attenuate(distToNearest(pos, EMITTERS.pandaGrove), 52, 240)
      gains.safari = max(savGain, panGain)

      const paradeActive = (hour >= 13.2 && hour <= 15.4) || (night > 0.15 && hour >= 19.8 && hour <= 21.88)
      const carouselActive = hour >= 9 && hour < 22
      const pGain = paradeActive ? attenuate(distToNearest(pos, EMITTERS.parade), 55, 360) : 0
      const rGain = carouselActive ? attenuate(distToNearest(pos, EMITTERS.carousel), 44, 300) * 0.85 : 0
      gains.parade = max(pGain, rGain)

      const fwWindow = hour >= 19.75 && hour < 21.96 ? min(1, (hour - 19.75) / 0.4, (21.96 - hour) / 0.28) : 0
      const fwStrength = night > 0.45 ? min(1, (night - 0.45) / 0.35) * fwWindow : 0
      gains.fireworks = fwStrength > 0 ? attenuate(distToNearest(pos, EMITTERS.fireworks), 140, 1050) * fwStrength : 0
    }

    if (!enabled || !ctx || !stems || document.hidden) return
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})

    const now = ctx.currentTime
    // Continuous filtered stems
    const fWave = 0.82 + 0.18 * sin(t * 2.6)
    stems.fBand.frequency.setTargetAtTime(860 + 180 * fWave, now, 0.1)
    stems.fGain.gain.setTargetAtTime(gains.fountain * 0.34 * fWave, now, 0.09)

    // Coaster wind rush modulation (swells with ride cycle & boosted in 1st-person POV)
    const rush = coasterPOV ? (0.58 + 0.42 * pow(0.5 + 0.5 * sin(t * 0.42), 1.4)) : (0.45 + 0.35 * (0.5 + 0.5 * sin(t * 0.33)))
    stems.cBand.frequency.setTargetAtTime(240 + rush * (coasterPOV ? 480 : 300), now, 0.08)
    stems.cGain.gain.setTargetAtTime(gains.coaster * (coasterPOV ? 0.46 : 0.28) * rush, now, 0.08)

    // Savanna breeze & rustling bamboo leaves
    const breeze = 0.72 + 0.28 * sin(t * 0.55)
    stems.sLeaf.frequency.setTargetAtTime(visitPlace === 'panda' ? 2450 : 2050, now, 0.15)
    stems.sGain.gain.setTargetAtTime(gains.safari * 0.28 * breeze, now, 0.1)

    // Discrete procedural events
    if (gains.fountain > 0.12 && t >= nextDropletAt) {
      nextDropletAt = t + 0.24 + Math.random() * 0.48
      playDroplet(gains.fountain)
    }
    if (gains.coaster > 0.14 && t >= nextClackAt) {
      const climbPhase = (t * 0.036) % 1
      const onLift = !coasterPOV || (climbPhase > 0.03 && climbPhase < 0.32)
      nextClackAt = t + (coasterPOV ? 0.13 : 0.19)
      if (onLift) playChainClack(gains.coaster * (coasterPOV ? 0.95 : 0.6))
    }
    if (gains.safari > 0.06 && t >= nextBirdAt) {
      nextBirdAt = t + 1.5 + Math.random() * 2.3
      if (night < 0.55 || visitPlace) playBirdChirp(gains.safari)
    }
    if (gains.safari > 0.12 && visitPlace !== 'panda' && t >= nextCallAt) {
      nextCallAt = t + 5.2 + Math.random() * 4.5
      playAnimalCall(gains.safari)
    }
    if (gains.parade > 0.05 && t >= nextChimeAt) {
      nextChimeAt = t + 0.42 + (chimeStep % 3 === 0 ? 0.16 : 0)
      playCarouselChime(gains.parade)
    }

    // Fireworks audio synced to festival.js shader (period = 5.4s, 7 shells offset by id * 0.83)
    if (gains.fireworks > 0.015) {
      const period = 5.4
      for (let id = 0; id < 7; id++) {
        const shifted = t + id * 0.83
        const cycle = Math.floor(shifted / period)
        const localT = shifted - cycle * period
        if (id % 2 === 0 && localT >= 0.02 && localT < 0.35 && shellLaunched[id] !== cycle) {
          shellLaunched[id] = cycle
          playFireworkWhistle(gains.fireworks)
        }
        if (localT >= 1.15 && localT < 1.55 && shellCycles[id] !== cycle) {
          shellCycles[id] = cycle
          playFireworkBurst(gains.fireworks)
        }
      }
    }
  }

  return {
    toggle,
    update,
    get enabled() { return enabled },
    getState() {
      return {
        enabled,
        contextState: ctx ? ctx.state : 'uninitialized',
        gains: { ...gains },
        fireworkBursts,
        chimeNotes
      }
    }
  }
}
