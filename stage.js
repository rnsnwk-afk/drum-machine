// Картинка ритма: восемь колец, на каждом шестнадцать шагов. Удары вспыхивают ровно тогда, когда звучат.
import { TRACKS, STEPS, stepTime } from './pattern.js';

const TAU = Math.PI * 2;
export function createStage(canvas, calm) {
  const ctx = canvas.getContext('2d'), sprites = TRACKS.map(({ color }) => { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), g = q.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color); g.addColorStop(0.25, `${color}88`); g.addColorStop(1, `${color}00`); q.fillStyle = g; q.fillRect(0, 0, 128, 128); return c; });
  const beat = TRACKS.map(() => -9), force = TRACKS.map(() => 0), flash = new Map(), bits = [], wave = new Float32Array(1024);
  let seen = 0, head = 0, was = 0;
  const ring = (t, R) => R * (0.4 + 0.082 * t), turn = (s) => -Math.PI / 2 + (s / STEPS) * TAU;

  function burst(t, x, y, a, power, u) {
    if (calm) return;
    const many = [5, 11, 9, 3, 6, 7, 4, 4][t] * power;
    for (let i = 0; i < many && bits.length < 260; i++) { const way = a + (Math.random() - 0.5) * [6.3, 1.1, 2.4, 0.5, 1.3, 6.3, 0.9, 3][t], fast = (0.5 + Math.random()) * [1.1, 2.6, 1.8, 2.8, 2.2, 1.5, 2.4, 0.9][t] * u; bits.push({ t, x, y, vx: Math.cos(way) * fast, vy: Math.sin(way) * fast, life: 1, fade: 1.2 + Math.random() * 1.6, size: (0.5 + Math.random()) * u * [0.04, 0.03, 0.026, 0.016, 0.02, 0.045, 0.028, 0.055][t], spin: Math.random() * 6 }); }
  }
  const shape = { // у каждой дорожки свои осколки
    0: (s) => { ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill(); }, 1: (s) => { ctx.beginPath(); ctx.moveTo(s * 1.6, 0); ctx.lineTo(-s, s * 0.8); ctx.lineTo(-s, -s * 0.8); ctx.fill(); }, 2: (s) => ctx.fillRect(-s * 1.8, -s * 0.35, s * 3.6, s * 0.7),
    3: (s) => { ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.fill(); }, 4: (s) => ctx.fillRect(-s * 2.4, -s * 0.25, s * 4.8, s * 0.5), 5: (s) => { ctx.lineWidth = s * 0.5; ctx.strokeStyle = ctx.fillStyle; ctx.beginPath(); ctx.arc(0, 0, s, 0, TAU); ctx.stroke(); }, 6: (s) => { ctx.rotate(Math.PI / 4); ctx.fillRect(-s, -s, s * 2, s * 2); }, 7: (s) => { ctx.beginPath(); ctx.roundRect(-s * 1.2, -s * 0.6, s * 2.4, s * 1.2, s * 0.6); ctx.fill(); },
  };

  /** place: { x, y, radius } — где кольца, в точках холста. */
  return function draw({ song, part, player, place, sweep, now }) {
    const W = canvas.width, H = canvas.height, { x: cx, y: cy, radius: R } = place, dt = Math.min(0.05, now - was), time = player.time;
    was = now;
    // какие удары прозвучали с прошлого кадра
    for (const e of player.log) {
      if (e.at <= seen || e.at > time) continue;
      for (const [t, v] of e.hits) { beat[t] = now; force[t] = v; const s = e.step < 0 ? head : e.step, a = turn(s), r = ring(t, R); if (e.step >= 0) flash.set(t * 100 + s, now); burst(t, cx + Math.cos(a) * r, cy + Math.sin(a) * r, a, v, R); }
    }
    seen = Math.max(seen, time);
    if (player.playing) { const last = [...player.log].reverse().find((e) => e.step >= 0 && e.at <= time); if (last) head = (last.step + Math.min(1, (time - last.at) / stepTime(song.tempo))) % STEPS; }
    const pulse = (t, k = 7) => (force[t] ? Math.exp(-(now - beat[t]) * k) * (force[t] === 2 ? 1 : 0.7) : 0), kick = pulse(0, 6), snare = Math.max(pulse(1), pulse(2)), low = pulse(7, 4);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#17120e';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    const halo = (t, r, a) => { if (a < 0.01) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(sprites[t], cx - r, cy - r, r * 2, r * 2); };
    halo(0, R * (1.5 + kick), 0.16 + 0.42 * kick);
    halo(7, R * 1.7, 0.2 * low);
    halo(1, R * 1.9, 0.16 * snare);
    if (!calm && kick > 0.5) ctx.translate(Math.sin(now * 90) * kick * R * 0.006, Math.cos(now * 77) * kick * R * 0.006);

    // след стрелки
    if (player.playing) {
      const a = turn(head);
      for (let i = 0; i < 14; i++) { ctx.globalAlpha = 0.055 * (1 - i / 14); ctx.fillStyle = '#ffe9cf'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R * 1.04, a - (i + 1) * 0.05, a - i * 0.05); ctx.fill(); }
      ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffe9cf'; ctx.lineWidth = R * 0.008; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.33, cy + Math.sin(a) * R * 0.33); ctx.lineTo(cx + Math.cos(a) * R * 1.04, cy + Math.sin(a) * R * 1.04); ctx.stroke();
    }
    // шаги
    ctx.globalCompositeOperation = 'source-over';
    for (let t = 0; t < TRACKS.length; t++) {
      const r = ring(t, R), mute = song.mix[t].mute;
      for (let s = 0; s < STEPS; s++) {
        const v = song.parts[part][t][s], a = turn(s), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r, lit = Math.exp(-(now - (flash.get(t * 100 + s) ?? -9)) * 8);
        ctx.fillStyle = v ? (mute ? '#5a5048' : TRACKS[t].color) : '#fff1de';
        ctx.globalAlpha = v ? (mute ? 0.6 : 0.62 + 0.38 * lit + (v === 2 ? 0.2 : 0)) : s % 4 ? 0.07 : 0.17;
        const size = v ? R * (v === 2 ? 0.034 : 0.025) * (1 + 1.1 * lit) : R * 0.008;
        ctx.beginPath(); ctx.arc(x, y, size, 0, TAU); ctx.fill();
        if (lit > 0.05 && v) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = lit * 0.55; const g = R * 0.17 * (0.7 + lit); ctx.drawImage(sprites[t], x - g, y - g, g * 2, g * 2); ctx.globalCompositeOperation = 'source-over'; }
      }
    }
    // осциллограмма по краю
    if (player.meter && player.playing) {
      player.meter.getFloatTimeDomainData(wave);
      ctx.globalAlpha = 0.9; ctx.strokeStyle = '#ffe9cf'; ctx.lineWidth = Math.max(1.5, R * 0.007); ctx.beginPath();
      for (let i = 0; i <= 256; i++) { const k = i / 256, soft = Math.sin(k * Math.PI) ** 0.4, r = R * (1.1 + wave[(i % 256) * 4] * 0.17 * soft), a = k * TAU - Math.PI / 2; ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      ctx.stroke();
    }
    // сердце: бочка раздувает его, малый и хлопок ломают край
    const size = R * (0.255 + 0.075 * kick + 0.02 * low), edge = 0.13 * snare;
    ctx.globalAlpha = 1; ctx.fillStyle = TRACKS[0].color; ctx.beginPath();
    for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, r = size * (1 + edge * (i % 8 < 4 ? 1 : -0.5) + 0.02 * Math.sin(a * 3 + now * 2)); ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    ctx.fill();
    ctx.fillStyle = '#17120e';
    if (player.playing) { ctx.font = `400 ${R * 0.17}px "Dela Gothic One", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(song.tempo, cx, cy + R * 0.012); }
    else { const p = R * 0.1; ctx.beginPath(); ctx.moveTo(cx - p * 0.62, cy - p); ctx.lineTo(cx + p, cy); ctx.lineTo(cx - p * 0.62, cy + p); ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = p * 0.3; ctx.strokeStyle = '#17120e'; ctx.stroke(); ctx.fill(); }
    // осколки
    ctx.globalCompositeOperation = 'lighter';
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt * b.fade; b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= Math.exp(-dt * 2.6); b.vy *= Math.exp(-dt * 2.6); b.spin += dt * 4;
      if (b.life <= 0) { bits.splice(i, 1); continue; }
      ctx.save(); ctx.globalAlpha = Math.min(1, b.life * 1.4); ctx.fillStyle = TRACKS[b.t].color; ctx.translate(b.x, b.y); ctx.rotate(b.t === 1 || b.t === 4 || b.t === 2 ? Math.atan2(b.vy, b.vx) : b.spin); shape[b.t](b.size * (0.4 + 0.6 * b.life)); ctx.restore();
    }
    // положение фильтра
    if (sweep) { ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 0.95; ctx.strokeStyle = sweep < 0 ? '#ff9440' : '#43a8ff'; ctx.lineWidth = R * 0.03; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, cy, R * 1.2, -Math.PI / 2, -Math.PI / 2 + sweep * Math.PI * 0.8, sweep < 0); ctx.stroke(); }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  };
}
