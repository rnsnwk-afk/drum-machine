// Ритмы: восемь дорожек по шестнадцать шагов, четыре части. Без звука и экрана.
import { random } from './rng.js';

export const TRACKS = [
  { id: 'kick', name: 'Бочка', color: '#ff4b2b' }, { id: 'snare', name: 'Малый', color: '#ffd02f' }, { id: 'clap', name: 'Хлопок', color: '#ff7ac0' }, { id: 'hat', name: 'Хэт', color: '#43e0bd' },
  { id: 'open', name: 'Открытый', color: '#43a8ff' }, { id: 'tom', name: 'Том', color: '#ff9440' }, { id: 'perc', name: 'Перкуссия', color: '#b9f04c' }, { id: 'bass', name: 'Бас', color: '#ad90ff' },
];
export const STEPS = 16, PARTS = 'ABCD';
export const KITS = { classic: 'Классика', house: 'Клуб', dusty: 'Пыльный винил', metal: 'Железо', toy: 'Игрушка' };

export const blank = () => TRACKS.map(() => new Array(STEPS).fill(0));
/** Строки вида «x...X...»: точка — тишина, x — удар, X — сильный удар. */
export const read = (rows) => TRACKS.map(({ id }) => { const s = (rows[id] || '').replace(/\s/g, ''); return Array.from({ length: STEPS }, (_, i) => (s[i % (s.length || 1)] === 'X' ? 2 : s[i % (s.length || 1)] === 'x' ? 1 : 0)); });
export const isEmpty = (part) => part.every((row) => row.every((v) => !v));

export const GROOVES = {
  house: { name: 'Хаус', kit: 'house', tempo: 122, swing: 12, parts: [
    { kick: 'X...x...X...x...', clap: '....X.......X...', hat: 'x.x.x.x.x.x.x.xx', open: '..x...x...x...x.', perc: '.......x..x.....', bass: '..x..x....x..X..' },
    { kick: 'X...x...X...x.x.', clap: '....X.......X..x', hat: 'xxx.xxx.xxx.xxxx', open: '..x...x...x...x.', perc: '...x..x....x..x.', bass: '..x..x..x.x..X.x', tom: '..............xx' }] },
  boombap: { name: 'Бум-бэп', kit: 'dusty', tempo: 90, swing: 38, parts: [
    { kick: 'X......x..X.....', snare: '....X.......X...', hat: 'x.x.x.x.x.x.x.x.', perc: '...........x....', bass: 'x......x..x.....' },
    { kick: 'X..x...x..X..x..', snare: '....X..x....X..x', hat: 'x.x.x.x.x.x.x.x.', open: '..............x.', bass: 'x..x...x..X.....' }] },
  trap: { name: 'Трэп', kit: 'classic', tempo: 142, swing: 0, parts: [
    { kick: 'X.....x...x.....', clap: '........X.......', snare: '........x.......', hat: 'X.x.x.xxX.x.x.x.', open: '..............x.', bass: 'X.....x...x...X.' },
    { kick: 'X..x......x..x..', clap: '........X.......', snare: '........x.....x.', hat: 'X.xxX.x.XxxxX.xx', perc: '....x.......x...', bass: 'X..x......X..x..' }] },
  techno: { name: 'Техно', kit: 'metal', tempo: 134, swing: 0, parts: [
    { kick: 'X...X...X...X...', hat: 'xxXxxxXxxxXxxxXx', open: '..x...x...x...x.', perc: 'x..x..x..x..x...', bass: '.xx..xx..xx..xx.' },
    { kick: 'X...X...X...X.x.', clap: '....x.......x...', hat: 'xxXxxxXxxxXxxxXx', open: '..x...x...x...x.', perc: 'x..x..x..x..x.xx', tom: '..........x..x..', bass: '.xx..xX..xx..xX.' }] },
  breaks: { name: 'Брейкбит', kit: 'dusty', tempo: 168, swing: 8, parts: [
    { kick: 'X.x.......xx....', snare: '....X..x.x..X..x', hat: 'x.x.x.x.x.x.x.x.', open: '..........x.....', bass: 'X.........x.....' },
    { kick: 'X.x.......x.....', snare: '....X..x.x....X.', hat: 'x.x.x.x.x.x.x.x.', open: '..........x...x.', tom: '.............x.x', bass: 'X..x......x...X.' }] },
  disco: { name: 'Диско', kit: 'house', tempo: 116, swing: 6, parts: [
    { kick: 'X...x...X...x...', snare: '....X.......X...', hat: 'x.xxx.xxx.xxx.xx', open: '..X...X...X...X.', perc: 'x..x..x.x..x..x.', bass: 'x.X.x.X.x.X.x.X.' },
    { kick: 'X...x...X...x...', snare: '....X.......X.xx', clap: '....x.......x...', hat: 'x.xxx.xxx.xxx...', open: '..X...X...X.....', tom: '............xxxx', bass: 'x.X.x.X.x.xXx.X.' }] },
  dembow: { name: 'Реггетон', kit: 'classic', tempo: 96, swing: 0, parts: [
    { kick: 'X...x...X...x...', snare: '...x..x....x..x.', hat: 'x.x.x.x.x.x.x.x.', perc: '...X..X....X..X.', bass: 'X.....x.X.....x.' },
    { kick: 'X...x...X...x...', snare: '...x..x....x..xx', clap: '...x..x....x..x.', hat: 'xxx.xxx.xxx.xxxx', tom: '.............xx.', bass: 'X..x..x.X..x..X.' }] },
  bossa: { name: 'Босса-нова', kit: 'dusty', tempo: 132, swing: 0, parts: [
    { kick: 'X..xx..xX..xx..x', perc: 'x..x..x...x..x..', hat: 'x.xxx.xxx.xxx.xx', bass: 'X..xx..XX..xx..X' },
    { kick: 'X..xx..xX..xx..x', perc: 'x..x..x...x..x..', hat: 'xxxxxxxxxxxxxxxx', tom: '..........x...x.', open: '..............x.', bass: 'X..xx..XX..xX..X' }] },
  chip: { name: 'Аркада', kit: 'toy', tempo: 150, swing: 0, parts: [
    { kick: 'X...X...X...X...', snare: '....X.......X...', hat: '..x...x...x...x.', perc: 'x.x...x.x.x...x.', bass: 'x.xXx.xXx.xXx.xX' },
    { kick: 'X...X.x.X...X.xx', snare: '....X.......X.x.', hat: '..x...x...x...x.', tom: '........x.x.x.x.', perc: 'x.xxx.x.x.xxx.x.', bass: 'xXxXx.xXxXxXx.XX' }] },
};

/** Случайный ритм, который всё равно качает: опорные доли на месте, остальное по вероятности. */
export function roll(seed) {
  const r = random(seed), part = blank(), [kick, snare, clap, hat, open, tom, perc, bass] = part, straight = r.chance(0.55), back = r.chance(0.5) ? snare : clap;
  const dense = r.range(0.25, 0.9);
  for (let i = 0; i < STEPS; i++) {
    kick[i] = straight ? (i % 4 === 0 ? 2 : r.chance(0.07) ? 1 : 0) : i === 0 ? 2 : r.chance([0, 0.1, 0.3, 0.3][i % 4] + (i === 10 ? 0.35 : 0)) && i % 8 !== 4 ? 1 : 0;
    if (i % 8 === 4) back[i] = 2; else if (r.chance(0.06)) back[i] = 1;
    hat[i] = i % 2 === 0 ? (r.chance(0.92) ? 1 + (i % 4 === 2 && r.chance(0.4)) : 0) : r.chance(dense * 0.6) ? 1 : 0;
    if (i % 4 === 2 && r.chance(0.35)) { open[i] = 1; hat[i] = 0; }
    if (r.chance(i % 3 === 0 ? 0.32 : 0.06)) perc[i] = 1;
    if (i > 11 && r.chance(0.16)) tom[i] = 1;
    bass[i] = kick[i] && r.chance(0.6) ? 1 : r.chance(0.14) ? 1 + r.chance(0.4) : 0;
  }
  if (!bass.some(Boolean)) bass[0] = 1;
  return part;
}

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const between = (v, a, b, or) => (Number.isFinite(+v) && v !== '' && v !== null ? Math.min(b, Math.max(a, Math.round(+v))) : or);
export const fresh = () => ({ kit: 'house', tempo: 120, swing: 0, room: 18, parts: [blank(), blank(), blank(), blank()], mix: TRACKS.map(() => ({ volume: 80, tune: 0, decay: 100, mute: false })) });

/** Приводит чужие данные к правильному виду. */
export function clean(raw) {
  const base = fresh();
  if (!raw || typeof raw !== 'object') return base;
  return {
    kit: KITS[raw.kit] ? raw.kit : base.kit, tempo: between(raw.tempo, 50, 220, 120), swing: between(raw.swing, 0, 60, 0), room: between(raw.room, 0, 100, 18),
    parts: base.parts.map((p, i) => p.map((row, t) => row.map((_, s) => between(raw.parts?.[i]?.[t]?.[s], 0, 2, 0)))),
    mix: base.mix.map((m, t) => ({ volume: between(raw.mix?.[t]?.volume, 0, 100, 80), tune: between(raw.mix?.[t]?.tune, -12, 12, 0), decay: between(raw.mix?.[t]?.decay, 30, 200, 100), mute: raw.mix?.[t]?.mute === true })),
  };
}
/** Песня целиком в адресе страницы: три шага на букву. */
export function toLink(song) {
  const flat = song.parts.flat(2);
  let steps = '';
  for (let i = 0; i < flat.length; i += 3) steps += LETTERS[flat[i] * 16 + (flat[i + 1] || 0) * 4 + (flat[i + 2] || 0)];
  return [Object.keys(KITS).indexOf(song.kit), song.tempo, song.swing, song.room, steps.replace(/A+$/, ''), song.mix.map((m) => [m.volume, m.tune, m.decay, m.mute ? 1 : 0].join(',')).join(';')].join('.');
}
export function fromLink(text) {
  const [kit, tempo, swing, room, steps = '', mix = '', extra] = String(text).replace(/^#/, '').split('.'), size = 4 * TRACKS.length * STEPS;
  if (!/^\d$/.test(kit) || !Object.keys(KITS)[kit] || extra !== undefined || !/^[\w-]+$/.test(steps) || steps.length > Math.ceil(size / 3)) return null;
  const flat = [...steps].flatMap((c) => { const v = LETTERS.indexOf(c); return [v >> 4, (v >> 2) & 3, v & 3]; });
  const at = (p, t, s) => flat[(p * TRACKS.length + t) * STEPS + s] || 0;
  return clean({ kit: Object.keys(KITS)[kit], tempo, swing, room, parts: [0, 1, 2, 3].map((p) => TRACKS.map((_, t) => Array.from({ length: STEPS }, (__, s) => at(p, t, s)))), mix: mix.split(';').map((m) => { const [volume, tune, decay, mute] = m.split(','); return { volume, tune, decay, mute: mute === '1' }; }) });
}

/** Длина шага и сдвиг чётных шестнадцатых: так появляется «качание». */
export const stepTime = (tempo) => 60 / tempo / 4;
export const swingShift = (step, tempo, swing) => (step % 2 ? stepTime(tempo) * (swing / 100) * 0.66 : 0);
/** Какие части играют по кругу: непустые подряд, а если пусты все, то первая. */
export const chain = (parts) => { const list = parts.flatMap((p, i) => (isEmpty(p) ? [] : [i])); return list.length ? list : [0]; };

/** WAV без сжатия, 16 бит. */
export function wav(channels, rate) {
  const n = channels[0].length, c = channels.length, view = new DataView(new ArrayBuffer(44 + n * c * 2)), text = (at, s) => [...s].forEach((q, i) => view.setUint8(at + i, q.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + n * c * 2, true); text(8, 'WAVEfmt '); view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, c, true);
  view.setUint32(24, rate, true); view.setUint32(28, rate * c * 2, true); view.setUint16(32, c * 2, true); view.setUint16(34, 16, true); text(36, 'data'); view.setUint32(40, n * c * 2, true);
  for (let i = 0, at = 44; i < n; i++) for (let q = 0; q < c; q++, at += 2) { const v = Math.max(-1, Math.min(1, channels[q][i])); view.setInt16(at, v < 0 ? v * 32768 : v * 32767, true); }
  return view.buffer;
}
