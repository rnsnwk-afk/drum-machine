// Звуки без записей: каждый удар собирается из колебаний и шума прямо в браузере.
const SETS = {
  classic: { kick: [150, 44, 0.09, 0.75, 0.25], snare: [185, 0.13, 0.2, 1400], clap: [1150, 0.17], hat: [1, 0.045], open: 0.42, tom: [165, 82, 0.36], perc: 'bell', bass: ['sine', 32.7, 0.85, 240], drive: 1.5 },
  house: { kick: [210, 50, 0.055, 0.42, 0.8], snare: [210, 0.1, 0.17, 2000], clap: [1400, 0.22], hat: [1.15, 0.055], open: 0.3, tom: [190, 95, 0.26], perc: 'rim', bass: ['sawtooth', 43.65, 0.2, 760], drive: 1.8 },
  dusty: { kick: [120, 52, 0.05, 0.28, 0.9], snare: [165, 0.12, 0.15, 900], clap: [900, 0.13], hat: [0.72, 0.035], open: 0.22, tom: [140, 78, 0.24], perc: 'block', bass: ['triangle', 41.2, 0.34, 340], drive: 2.6, dull: 6200 },
  metal: { kick: [320, 42, 0.05, 0.36, 1.1], snare: [260, 0.07, 0.24, 2600], clap: [1900, 0.15], hat: [1.45, 0.03], open: 0.24, tom: [250, 70, 0.3], perc: 'zap', bass: ['square', 36.7, 0.13, 520], drive: 4.2 },
  toy: { kick: [420, 60, 0.07, 0.16, 0], snare: [330, 0.05, 0.1, 3200], clap: [2400, 0.09], hat: [1.7, 0.02], open: 0.12, tom: [520, 130, 0.17], perc: 'coin', bass: ['square', 65.4, 0.11, 3000], drive: 1.1, chip: true },
};
const RATIOS = [2, 3, 4.16, 5.43, 6.79, 8.21];

/** Собирает студию в любом звуковом контексте: живом или в том, что пишет файл. */
export function createStudio(ctx) {
  const rate = ctx.sampleRate, hiss = ctx.createBuffer(1, rate * 2, rate), data = hiss.getChannelData(0);
  let s = 1;
  for (let i = 0; i < data.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; data[i] = (s / 0x3fffffff) - 1; }

  const input = ctx.createGain(), drive = ctx.createWaveShaper(), tone = ctx.createBiquadFilter(), low = ctx.createBiquadFilter(), high = ctx.createBiquadFilter(), glue = ctx.createDynamicsCompressor(), send = ctx.createGain(), hall = ctx.createConvolver(), out = ctx.createGain(), guard = ctx.createDynamicsCompressor();
  tone.type = low.type = 'lowpass'; high.type = 'highpass';
  tone.frequency.value = low.frequency.value = 20000; high.frequency.value = 10;
  glue.threshold.value = -16; glue.ratio.value = 3; glue.attack.value = 0.006; glue.release.value = 0.12;
  guard.threshold.value = -2; guard.ratio.value = 20; guard.knee.value = 0; guard.attack.value = 0.001; guard.release.value = 0.06;
  out.gain.value = 0.82;
  // короткий зал: затухающий шум
  const room = ctx.createBuffer(2, rate * 1.3, rate);
  for (let c = 0; c < 2; c++) { const q = room.getChannelData(c); for (let i = 0; i < q.length; i++) { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; q[i] = (s / 0x3fffffff - 1) * (1 - i / q.length) ** 3.2 * (i < rate * 0.008 ? 0 : 1) * 0.5; } }
  hall.buffer = room;
  input.connect(drive).connect(tone).connect(glue);
  tone.connect(send).connect(hall).connect(glue);
  glue.connect(low).connect(high).connect(out).connect(guard);
  drive.oversample = '2x';

  let kit = SETS.house, ringing = null;
  const curve = (k) => { const c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; };
  const env = (t, peak, long, attack = 0.001) => { const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + attack + long); return g; };
  const osc = (type, f, t, long) => { const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(t + long + 0.05); return o; };
  const noise = (t, long) => { const n = ctx.createBufferSource(); n.buffer = hiss; n.loop = true; n.start(t, (t * 7.13) % 1.7); n.stop(t + long + 0.05); return n; };
  const filter = (type, f, q = 0.8) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = Math.min(f, rate * 0.45); b.Q.value = q; return b; };

  const play = {
    kick(t, v, k, d, to) { const [a, b, fall, long, click] = kit.kick, o = osc(kit.chip ? 'square' : 'sine', a * k, t, long * d), g = env(t, (kit.chip ? 0.4 : 1.05) * v, long * d, 0.002); o.frequency.exponentialRampToValueAtTime(b * k, t + fall); o.connect(g).connect(to); if (click) noise(t, 0.012).connect(filter('highpass', 1800)).connect(env(t, 0.5 * click * v, 0.012)).connect(to); },
    snare(t, v, k, d, to) { const [f, body, tail, high_] = kit.snare; for (const [m, p] of [[1, 0.55], [1.83, 0.3]]) { const o = osc('triangle', f * m * k * 1.35, t, body * d); o.frequency.exponentialRampToValueAtTime(f * m * k, t + 0.03); o.connect(env(t, p * v, body * d)).connect(to); } noise(t, tail * d).connect(filter('highpass', high_)).connect(env(t, 0.62 * v, tail * d)).connect(to); },
    clap(t, v, k, d, to) { const [f, tail] = kit.clap, b = filter('bandpass', f * k, 1.3); b.connect(to); for (const [q, p, long] of [[0, 0.7, 0.012], [0.011, 0.6, 0.012], [0.022, 0.7, 0.012], [0.032, 1.1, tail * d]]) noise(t + q, long).connect(env(t + q, p * 1.5 * v, long)).connect(b); },
    metal(t, v, k, long, to) { const [m] = kit.hat, b = filter('bandpass', 9800 * k, 0.7), h = filter('highpass', 6800 * k, 0.7), g = env(t, 0.42 * v, long); RATIOS.forEach((r) => osc('square', 40 * r * m * k * 1.06, t, long).connect(b)); if (kit.chip) noise(t, long).connect(b); b.connect(h).connect(g).connect(to); return g; },
    hat(t, v, k, d, to) { hush(t); play.metal(t, v, k, kit.hat[1] * d, to); },
    open(t, v, k, d, to) { hush(t); ringing = play.metal(t, v * 0.92, k, kit.open * d, to); },
    tom(t, v, k, d, to) { const [a, b, long] = kit.tom, o = osc(kit.chip ? 'triangle' : 'sine', a * k * 1.25, t, long * d); o.frequency.exponentialRampToValueAtTime(b * k, t + long * d * 0.7); o.connect(env(t, 0.85 * v, long * d, 0.002)).connect(to); noise(t, 0.02).connect(filter('bandpass', 700, 1)).connect(env(t, 0.35 * v, 0.02)).connect(to); },
    perc(t, v, k, d, to) {
      if (kit.perc === 'bell') { const b = filter('bandpass', 860 * k, 1.6), g = env(t, 0.55 * v, 0.28 * d); for (const f of [540, 800]) osc('square', f * k, t, 0.28 * d).connect(b); b.connect(g).connect(to); }
      else if (kit.perc === 'rim') { osc('triangle', 1720 * k, t, 0.03 * d).connect(env(t, 0.7 * v, 0.03 * d)).connect(to); osc('sine', 480 * k, t, 0.035 * d).connect(env(t, 0.5 * v, 0.035 * d)).connect(to); }
      else if (kit.perc === 'block') { const o = osc('sine', 1050 * k, t, 0.07 * d); o.frequency.exponentialRampToValueAtTime(820 * k, t + 0.05); o.connect(env(t, 0.75 * v, 0.07 * d)).connect(to); }
      else if (kit.perc === 'zap') { const o = osc('sawtooth', 3800 * k, t, 0.1 * d); o.frequency.exponentialRampToValueAtTime(130 * k, t + 0.09); o.connect(filter('lowpass', 5200, 5)).connect(env(t, 0.36 * v, 0.1 * d)).connect(to); }
      else { const o = osc('square', 988 * k, t, 0.17 * d); o.frequency.setValueAtTime(1319 * k, t + 0.05); o.connect(env(t, 0.24 * v, 0.17 * d)).connect(to); }
    },
    // сильный шаг поднимает бас на октаву
    bass(t, v, k, d, to) { const [type, f, long, cut] = kit.bass, up = v > 0.9 ? 2 : 1, b = filter('lowpass', cut * 2.4, type === 'sine' ? 0.5 : 5), g = env(t, (type === 'square' ? 0.34 : type === 'sawtooth' ? 0.5 : 0.8), long * d, 0.004); b.frequency.setValueAtTime(cut * 3.2, t); b.frequency.exponentialRampToValueAtTime(cut * 0.7, t + long * d); osc(type, f * k * up, t, long * d).connect(b); osc('sine', f * k * up, t, long * d).connect(b); b.connect(g).connect(to); },
  };
  const hush = (t) => { if (!ringing) return; ringing.gain.cancelScheduledValues(t); ringing.gain.setTargetAtTime(0.0001, t, 0.012); ringing = null; };

  return {
    output: guard,
    setKit(name) { kit = SETS[name] || SETS.house; drive.curve = curve(kit.drive); tone.frequency.value = Math.min(kit.dull || 20000, rate * 0.45); },
    setRoom(v) { send.gain.value = (v / 100) ** 1.4 * 1.5; },
    /** Фильтр ди-джея: влево убирает верх, вправо низ, ноль не трогает. */
    setSweep(v) { const t = ctx.currentTime; low.frequency.setTargetAtTime(v < 0 ? 20000 * 0.012 ** -v : Math.min(20000, rate * 0.45), t, 0.02); high.frequency.setTargetAtTime(v > 0 ? 10 * 320 ** v : 10, t, 0.02); low.Q.value = high.Q.value = 0.8 + Math.abs(v) * 5; },
    /** Удар: дорожка, время, сила 1 или 2, настройки дорожки. */
    hit(id, t, power, { volume, tune, decay }) {
      if (!volume) return;
      const g = ctx.createGain();
      g.gain.value = (volume / 80) ** 1.6;
      g.connect(input);
      play[id](t, power === 2 ? 1 : 0.66, 2 ** (tune / 12), decay / 100, g);
    },
  };
}
