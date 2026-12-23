import { $, $$, load, store, toast, icons, icon, calm, copy, give } from './kit.js';
import { group, slider, choice, toggle, button, row, note, onFrame, quiet, film } from './studio.js';
import { seed } from './rng.js';
import { TRACKS, STEPS, PARTS, KITS, GROOVES, blank, read, roll, clean, fresh, toLink, fromLink, isEmpty } from './pattern.js';
import { createPlayer } from './player.js';
import { createStage } from './stage.js';

const KEY = 'bochka', canvas = $('canvas'), view = $('.view'), saved = load(KEY, {}), linked = fromLink(location.hash.slice(1));
const song = linked || (saved.song ? clean(saved.song) : groove('house'));
const player = createPlayer(song), draw = createStage(canvas, calm);
let part = linked ? 0 : Math.min(3, Math.max(0, saved.part | 0)), track = Math.min(7, Math.max(0, saved.track | 0)), record = false, sweep = 0, past = [];
player.part = part;
player.linked = saved.linked ?? true;
const save = () => { clearTimeout(save.t); save.t = setTimeout(() => store(KEY, { song, part, track, linked: player.linked }), 300); };

function groove(key) { const g = GROOVES[key], s = fresh(); return { ...s, kit: g.kit, tempo: g.tempo, swing: g.swing, parts: [read(g.parts[0]), read(g.parts[1]), blank(), blank()] }; }
const remember = () => { past.push(JSON.stringify(song)); if (past.length > 100) past.shift(); $('#undo').disabled = false; };
function use(next) { Object.assign(song, next); player.apply(); sync(); save(); }

// --- дорожки: площадка и шестнадцать шагов ---
const rows = TRACKS.map(({ name, color }, t) => {
  const el = document.createElement('div');
  el.className = 'track';
  el.style.setProperty('--c', color);
  el.innerHTML = `<button type="button" class="pad" data-track="${t}"><b>${name}</b><span aria-hidden="true">${'<i></i>'.repeat(STEPS)}</span></button><div class="steps" role="group" aria-label="${name}, шаги">${Array.from({ length: STEPS }, (_, s) => `<button type="button" data-track="${t}" data-step="${s}"></button>`).join('')}</div>`;
  $('.tracks').append(el);
  return { el, pad: $('.pad', el), steps: $$('.steps button', el), marks: $$('i', el) };
});
const WORDS = ['пусто', 'удар', 'сильный удар'];
function paintCell(t, s) {
  const v = song.parts[part][t][s], cell = rows[t].steps[s];
  cell.dataset.v = v;
  cell.setAttribute('aria-label', `${TRACKS[t].name}, шаг ${s + 1}: ${WORDS[v]}`);
  rows[t].marks[s].dataset.v = v;
}
function set(t, s, v) { if (song.parts[part][t][s] === v) return; song.parts[part][t][s] = v; paintCell(t, s); save(); }

let brush = null;
$('.tracks').addEventListener('pointerdown', (e) => {
  const cell = e.target.closest('[data-step]'), pad = e.target.closest('.pad');
  if (e.button) return;
  if (pad) { e.preventDefault(); pad.focus({ preventScroll: true }); return tap(+pad.dataset.track); }
  if (!cell) return;
  e.preventDefault();
  if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId);
  const t = +cell.dataset.track, s = +cell.dataset.step, v = (song.parts[part][t][s] + 1) % 3;
  remember();
  brush = { v, id: e.pointerId, t };
  set(t, s, v);
  if (v && !player.playing) player.strike(t, v);
});
addEventListener('pointermove', (e) => { if (brush?.id !== e.pointerId) return; const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-step]'); if (cell && +cell.dataset.track === brush.t) set(brush.t, +cell.dataset.step, brush.v); });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, (e) => { if (brush?.id === e.pointerId) brush = null; });
// с клавиатуры приходит click без координат
$('.tracks').addEventListener('click', (e) => { if (e.detail) return; const b = e.target.closest('button'); if (!b) return; const t = +b.dataset.track; if (b.dataset.step === undefined) return tap(t); remember(); set(t, +b.dataset.step, (song.parts[part][t][+b.dataset.step] + 1) % 3); });

function tap(t) {
  select(t);
  const at = player.strike(t, 2);
  navigator.vibrate?.(9);
  rows[t].pad.animate?.([{ filter: 'brightness(1.7)', transform: 'scale(.96)' }, { filter: 'none', transform: 'none' }], { duration: 200 });
  if (record && at >= 0) { remember(); song.parts[player.part][t][at] = Math.max(1, song.parts[player.part][t][at]); if (player.part === part) paintCell(t, at); save(); }
}
function select(t) {
  if (t !== track || !rows[t].el.classList.contains('on')) { rows[track].el.classList.remove('on'); track = t; rows[t].el.classList.add('on'); knobs(); save(); }
}

// --- нижняя строка ---
function run(on) {
  on ? player.start() : player.stop();
  const b = $('#play');
  b.innerHTML = icon(on ? 'stop' : 'play', 28);
  b.setAttribute('aria-label', on ? 'Стоп' : 'Пуск');
  if (on) hint(false);
}
$('#play').onclick = () => run(!player.playing);
const letters = $$('.parts button');
letters.forEach((b, i) => { b.onclick = () => { part = i; if (!player.linked || !player.playing) player.part = i; sync(); save(); }; });
$('#chain').onclick = () => { player.linked = !player.linked; if (!player.linked) player.part = part; toast(player.linked ? 'Части играют по очереди' : `Играет только часть ${PARTS[part]}`); sync(); save(); };
$('#rec').onclick = () => { record = !record; $('#rec').setAttribute('aria-pressed', record); toast(record ? 'Запись: стучите по площадкам, удары лягут в ритм' : 'Запись выключена'); if (record && !player.playing) run(true); };

// --- настройки ---
const ui = {};
group('Ритмы', 'music',
  ui.groove = choice('Готовые', Object.fromEntries(Object.entries(GROOVES).map(([k, g]) => [k, g.name])), { value: '', on: (k) => { remember(); part = 0; player.part = 0; use({ ...groove(k), mix: song.mix, room: song.room }); if (!player.playing) run(true); } }),
  row(button('Случайный', 'dice', random, 'main'), button('Очистить часть', 'trash', () => { if (isEmpty(song.parts[part])) return; remember(); song.parts[part] = blank(); sync(); save(); toast(`Часть ${PARTS[part]} пуста`, { label: 'Вернуть', run: undo }); })),
  row(button('Копировать в следующую часть', 'copy', () => { const to = (part + 1) % 4; remember(); song.parts[to] = structuredClone(song.parts[part]); part = to; if (!player.linked) player.part = to; sync(); save(); toast(`Скопировано в часть ${PARTS[to]}`); })));
const knobBox = document.createElement('div');
knobBox.className = 'pick';
group('Звук', 'sliders', ui.kit = choice('Набор', KITS, { value: song.kit, on: (v) => { song.kit = v; player.apply(); save(); if (!player.playing) player.strike(track); } }), knobBox, ui.room = slider('Эхо зала', { value: song.room, text: (v) => v || 'нет', on: (v) => { song.room = v; player.apply(); save(); } }));
function knobs() {
  const m = song.mix[track], put = (key) => (v) => { m[key] = v; save(); }, listen = () => { if (!player.playing) player.strike(track); };
  const title = document.createElement('span');
  title.textContent = TRACKS[track].name;
  const list = [slider('Громкость', { value: m.volume, on: put('volume') }), slider('Высота', { min: -12, max: 12, value: m.tune, text: (v) => (v > 0 ? `+${v}` : `${v}`.replace('-', '−')), on: put('tune') }), slider('Длина', { min: 30, max: 200, value: m.decay, text: (v) => `${v}%`, on: put('decay') })];
  list.forEach((s) => $('input', s).addEventListener('change', listen));
  knobBox.replaceChildren(title, ...list, toggle('Выключить дорожку', { value: m.mute, on: (v) => { m.mute = v; sync(); save(); } }));
  knobBox.style.setProperty('--accent', TRACKS[track].color);
}
let taps = [];
group('Темп', 'spin',
  ui.tempo = slider('Темп', { min: 50, max: 220, value: song.tempo, text: (v) => `${v} уд/мин`, on: (v) => { song.tempo = v; save(); } }),
  ui.swing = slider('Качание', { max: 60, value: song.swing, text: (v) => (v ? `${v}%` : 'ровно'), on: (v) => { song.swing = v; save(); } }),
  row(button('Настучать темп', 'heart', () => { const now = performance.now(); taps = [...taps.filter((t) => now - t < 5000), now].slice(-6); if (taps.length < 3) return toast('Стучите в ритм, ещё немного'); const v = Math.round(60000 / ((taps.at(-1) - taps[0]) / (taps.length - 1))); song.tempo = Math.min(220, Math.max(50, v)); ui.tempo.set(song.tempo); save(); toast(`${song.tempo} ударов в минуту`); })));
const name = (ext) => `ritm-${song.tempo}${ext}`;
let busy = false;
group('Сохранить', 'download',
  row(button('Звук WAV', 'music', async () => {
    if (busy) return;
    if (song.parts.every(isEmpty)) return toast('Сначала соберите ритм');
    busy = true;
    try { await give(await player.render(player.linked ? 2 : 4, player.linked), name('.wav')); toast('Звук сохранён'); } catch { toast('Не получилось записать звук'); } finally { busy = false; }
  }, 'main'), button('Видео, 10 секунд', 'video', () => { if (!player.playing) run(true); quiet(false); film(canvas, name(''), { seconds: 10, audio: player.stream() }); }),
  button('Ссылка на ритм', 'link', () => copy(`${location.href.split('#')[0]}#${toLink(song)}`, 'Ссылка на ритм скопирована'))),
  note('WAV подходит для любой музыкальной программы: петля ровно в такт.'));

function random() { remember(); song.parts[part] = roll(seed()); sync(); save(); if (!player.playing) run(true); }
function undo() { const old = past.pop(); if (!old) return; use(JSON.parse(old)); $('#undo').disabled = !past.length; }
function sync() {
  TRACKS.forEach((_, t) => { for (let s = 0; s < STEPS; s++) paintCell(t, s); rows[t].el.classList.toggle('mute', song.mix[t].mute); });
  letters.forEach((b, i) => { b.setAttribute('aria-pressed', i === part); b.classList.toggle('full', !isEmpty(song.parts[i])); });
  $('#chain').setAttribute('aria-pressed', player.linked);
  ui.kit.set(song.kit); ui.room.set(song.room); ui.tempo.set(song.tempo); ui.swing.set(song.swing);
  const match = Object.keys(GROOVES).find((k) => JSON.stringify(read(GROOVES[k].parts[0])) === JSON.stringify(song.parts[0]));
  ui.groove.set(match || '');
  knobs();
}
function hint(on) { $('.hint').classList.toggle('on', on); }

// --- круг: касание центра пускает ритм, движение в стороны крутит фильтр ---
let hand = null;
canvas.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch {} hand = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; });
canvas.addEventListener('pointermove', (e) => { if (hand?.id !== e.pointerId) return; hand.far = Math.max(hand.far, Math.hypot(e.clientX - hand.x, e.clientY - hand.y)); if (hand.far > 10) { const v = (e.clientX - hand.x) / Math.min(260, canvas.clientWidth * 0.45); sweep = Math.max(-1, Math.min(1, v)); player.sweep(sweep); } });
const lift = (e) => { if (hand?.id !== e.pointerId) return; const k = canvas.width / canvas.clientWidth, b = canvas.getBoundingClientRect(), near = place && Math.hypot((hand.x - b.left) * k - place.x, (hand.y - b.top) * k - place.y) < place.radius * 0.45; if (hand.far < 10 && document.body.classList.contains('quiet')) quiet(false); else if (hand.far < 10 && near && e.type === 'pointerup') run(!player.playing); hand = null; sweep = 0; player.sweep(0); };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);

$('#undo').onclick = undo;
$('#dice').onclick = random;
$('#full').onclick = () => { quiet(true); toast('Коснитесь экрана, чтобы вернуть кнопки'); };
const PADS = ['KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM', 'Comma'];
addEventListener('keydown', (e) => {
  if (e.target.closest?.('input,textarea')) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') { e.preventDefault(); return undo(); }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const n = PADS.indexOf(e.code), digit = +e.key;
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) run(!player.playing); }
  else if (e.repeat) return;
  else if (n >= 0) tap(n);
  else if (digit >= 1 && digit <= 8) tap(digit - 1);
  else if (e.code === 'KeyR') $('#rec').click();
  else if (e.code === 'KeyG') random();
  else if (e.code === 'KeyH' || e.code === 'Escape') quiet(e.code === 'KeyH' && !document.body.classList.contains('quiet'));
});
addEventListener('hashchange', () => { const next = fromLink(location.hash.slice(1)); if (next) { remember(); part = 0; player.part = 0; use(next); } });
icons();

let place = null, lastStep = -2;
onFrame((a) => { view.style.setProperty('--low', `${a.bottom}px`); });
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) return;
  const k = Math.min(2, devicePixelRatio || 1), box = canvas.getBoundingClientRect(), gap = $('.gap').getBoundingClientRect(), hidden = document.body.classList.contains('quiet');
  const w = Math.round(box.width * k), h = Math.round(box.height * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const free = hidden ? { x: 0, y: 0, w: box.width, h: box.height } : { x: gap.left - box.left, y: gap.top - box.top, w: gap.width, h: gap.height };
  const want = { x: (free.x + free.w / 2) * k, y: (free.y + free.h / 2) * k, radius: Math.max(30, Math.min(free.w * 0.4, free.h * 0.42)) * k };
  if (!place || calm) place = want; else for (const q in want) place[q] += (want[q] - place[q]) * 0.18;
  // подсветка текущего шага в сетке
  const last = player.playing ? [...player.log].reverse().find((e) => e.step >= 0 && e.at <= player.time) : null, step = last ? last.step : -1;
  if (step !== lastStep) {
    $$('.now').forEach((el) => el.classList.remove('now'));
    if (last) { if (last.part === part) rows.forEach((r) => r.steps[step].classList.add('now')); last.hits.forEach(([t]) => rows[t].pad.animate?.([{ filter: 'brightness(1.55)' }, { filter: 'none' }], { duration: 170 })); letters[last.part].classList.add('now'); }
    lastStep = step;
  }
  draw({ song, part: last ? last.part : part, player, place, sweep, now: now / 1000 });
}
rows[track].el.classList.add('on');
sync();
run(false);
hint(true);
requestAnimationFrame(tick);
