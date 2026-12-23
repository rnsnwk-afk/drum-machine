// Часы ритма: удары ставятся в очередь заранее, поэтому не сбиваются, когда телефон занят.
import { createStudio } from './sounds.js';
import { TRACKS, STEPS, stepTime, swingShift, chain, wav } from './pattern.js';

export function createPlayer(song) {
  let ctx = null, studio = null, meter = null, tap = null, timer = 0, next = 0, step = 0, part = 0, playing = false, linked = false;
  const log = []; // что и когда прозвучит: по этому списку рисуется картинка
  function wake() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
      studio = createStudio(ctx);
      meter = ctx.createAnalyser();
      meter.fftSize = 1024;
      studio.output.connect(meter).connect(ctx.destination);
      apply();
    }
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  function apply() { studio?.setKit(song.kit); studio?.setRoom(song.room); }
  function plan() {
    const ahead = document.hidden ? 1.4 : 0.13;
    while (next < ctx.currentTime + ahead) {
      const at = next + swingShift(step, song.tempo, song.swing), hits = [];
      TRACKS.forEach(({ id }, t) => { const v = song.parts[part][t][step]; if (!v || song.mix[t].mute) return; studio.hit(id, at, v, song.mix[t]); hits.push([t, v]); });
      log.push({ at, step, part, hits });
      if (log.length > 64) log.shift();
      next += stepTime(song.tempo);
      if (++step === STEPS) { step = 0; if (linked) { const list = chain(song.parts); part = list[(list.indexOf(part) + 1) % list.length]; } }
    }
  }
  return {
    log, wake, apply,
    get time() { return ctx ? ctx.currentTime - (ctx.outputLatency || ctx.baseLatency || 0) : 0; }, get playing() { return playing; }, get part() { return part; }, set part(v) { part = v; }, set linked(v) { linked = v; }, get linked() { return linked; }, get meter() { return meter; },
    start() { wake(); step = 0; if (linked) part = chain(song.parts)[0]; next = ctx.currentTime + 0.06; playing = true; plan(); timer = setInterval(plan, 25); },
    stop() { playing = false; clearInterval(timer); log.length = 0; },
    sweep(v) { studio?.setSweep(v); },
    /** Удар пальцем по площадке. Возвращает ближайший шаг, чтобы записать его в ритм. */
    strike(t, power = 2) {
      wake();
      studio.hit(TRACKS[t].id, ctx.currentTime + 0.002, power, song.mix[t]);
      log.push({ at: ctx.currentTime, step: -1, part, hits: [[t, power]] });
      if (!playing) return -1;
      const long = stepTime(song.tempo), back = (next - ctx.currentTime) / long;
      return (((step - Math.round(back)) % STEPS) + STEPS) % STEPS;
    },
    /** Звук для записи видео. */
    stream() { wake(); if (!tap) { tap = ctx.createMediaStreamDestination(); studio.output.connect(tap); } return tap.stream; },
    /** Рисует звук в файл быстрее, чем он играет. */
    async render(times, linkedParts) {
      const list = linkedParts ? chain(song.parts) : [part], long = stepTime(song.tempo), size = Math.round(long * STEPS * list.length * times * 44100), tail = 66150, off = new OfflineAudioContext(2, size + tail, 44100), room = createStudio(off);
      room.setKit(song.kit);
      room.setRoom(song.room);
      room.output.connect(off.destination);
      for (let n = 0; n < times * list.length; n++) for (let s = 0; s < STEPS; s++) TRACKS.forEach(({ id }, t) => { const v = song.parts[list[n % list.length]][t][s]; if (v && !song.mix[t].mute) room.hit(id, (n * STEPS + s) * long + swingShift(s, song.tempo, song.swing), v, song.mix[t]); });
      const buffer = await off.startRendering();
      // хвост эха переносится в начало: файл длиной ровно в такт и крутится без стыка
      const loop = [0, 1].map((c) => { const d = buffer.getChannelData(c), out = d.slice(0, size); for (let i = 0; i < Math.min(tail, size); i++) out[i] += d[size + i]; return out; });
      return new Blob([wav(loop, 44100)], { type: 'audio/wav' });
    },
  };
}
