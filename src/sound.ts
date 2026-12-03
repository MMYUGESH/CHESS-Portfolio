// All sounds are synthesized with WebAudio, so there are no audio files to ship.
let ctx: AudioContext | null = null
let muted = false
let buf: AudioBuffer | null = null

const ac = () => {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    ctx = new C()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(f0: number, f1: number, dur: number, type: OscillatorType = 'sine', vol = .2, delay = 0) {
  if (muted) return
  const c = ac(), t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  o.connect(g).connect(c.destination)
  o.start(t); o.stop(t + dur + .02)
}

function noise(dur: number, vol: number, freq: number, type: BiquadFilterType = 'lowpass', sweepTo?: number, delay = 0) {
  if (muted) return
  const c = ac(), t = c.currentTime + delay
  if (!buf) {
    buf = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain()
  s.buffer = buf; f.type = type
  f.frequency.setValueAtTime(freq, t)
  if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(.0001, t + dur)
  s.connect(f).connect(g).connect(c.destination)
  s.start(t); s.stop(t + dur)
}

export const sfx = {
  setMuted: (m: boolean) => { muted = m },
  resume: () => { try { ac() } catch { /* audio unavailable */ } },
  select: () => tone(660, 880, .06, 'triangle', .08),
  move: () => { noise(.05, .35, 1800); tone(180, 90, .08, 'sine', .25) },
  whoosh: () => noise(.35, .12, 400, 'bandpass', 3200),
  charge: () => tone(200, 520, .2, 'sawtooth', .06),
  hit: (type: string) => {
    noise(.12, .4, 1500); tone(220, 70, .14, 'square', .2)
    if (type === 'q') { noise(.28, .35, 5000, 'highpass', 900); tone(900, 180, .22, 'sawtooth', .16) }
    if (type === 'r') { tone(90, 32, .55, 'sine', .6); noise(.35, .45, 500) }
    if (type === 'b') { tone(1300, 400, .16, 'square', .12); tone(1900, 700, .1, 'triangle', .1, .05) }
    if (type === 'n') { tone(150, 55, .16, 'sine', .45, .1); noise(.1, .3, 900, 'lowpass', undefined, .1) }
  },
  check: () => { tone(880, 880, .12, 'triangle', .14); tone(1175, 1175, .22, 'triangle', .14, .13) },
  unlock: () => [660, 880, 1320].forEach((f, i) => tone(f, f, .25, 'sine', .12, i * .08)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f, .4, 'triangle', .16, i * .14)),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .96, .5, 'sawtooth', .08, i * .22)),
}
