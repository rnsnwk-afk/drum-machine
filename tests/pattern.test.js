import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, STEPS, GROOVES, KITS, blank, read, roll, clean, fresh, toLink, fromLink, stepTime, swingShift, chain, wav, isEmpty } from '../pattern.js';

test('строка ритма превращается в шаги, пробелы не мешают', () => {
  const p = read({ kick: 'X... x... X... x...' });
  assert.deepEqual(p[0], [2, 0, 0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0]);
  assert.ok(p.slice(1).every((row) => row.every((v) => v === 0)));
});

test('готовые ритмы заполнены правильно', () => {
  for (const [key, g] of Object.entries(GROOVES)) {
    assert.ok(KITS[g.kit] && g.tempo >= 50 && g.tempo <= 220, key);
    for (const part of g.parts) for (const [id, row] of Object.entries(part)) {
      assert.ok(TRACKS.some((t) => t.id === id), `${key}: ${id}`);
      assert.equal(row.length, STEPS, `${key}: ${id} длиной ${row.length}`);
      assert.match(row, /^[xX.]+$/);
    }
  }
});

test('случайный ритм держит опору: бочка на первую долю, удар на пятый шаг', () => {
  assert.deepEqual(roll('а'), roll('а'));
  for (let i = 0; i < 300; i++) {
    const p = roll(`р${i}`);
    assert.equal(p[0][0], 2);
    assert.ok(p[1][4] || p[2][4]);
    assert.ok(p.flat().every((v) => v === 0 || v === 1 || v === 2));
    assert.ok(p[7].some(Boolean), 'бас молчит');
  }
});

test('песня целиком помещается в ссылку и возвращается без потерь', () => {
  const song = clean({ kit: 'metal', tempo: 133, swing: 21, room: 44, parts: [roll(1), roll(2), blank(), roll(4)], mix: TRACKS.map((_, i) => ({ volume: 100 - i * 9, tune: i - 4, decay: 60 + i * 15, mute: i === 3 })) });
  assert.deepEqual(fromLink(toLink(song)), song);
  assert.deepEqual(fromLink(`#${toLink(song)}`), song);
  assert.ok(toLink(song).length < 420);
});

test('чужая и испорченная ссылка не ломает страницу', () => {
  for (const bad of ['', '#', '9.120.0.0.AAA.', '1.120', 'а.б.в.г.д.е', '1.120.0.0.%%%.', `1.120.0.0.${'A'.repeat(999)}.`]) assert.equal(fromLink(bad), null, bad);
  const s = clean({ tempo: 9999, swing: -5, kit: 'нет', parts: [[['x', 7, -1]]], mix: [{ volume: 'громко', tune: 99 }] });
  assert.equal(s.tempo, 220);
  assert.equal(s.swing, 0);
  assert.deepEqual(s.parts[0][0].slice(0, 3), [0, 2, 0]);
  assert.equal(s.mix[0].volume, 80);
  assert.equal(s.mix[0].tune, 12);
  assert.deepEqual(clean(null), fresh());
});

test('длина такта верная, качание сдвигает только чётные шаги', () => {
  assert.equal(stepTime(120) * 16, 2);
  assert.equal(swingShift(2, 120, 50), 0);
  assert.ok(swingShift(3, 120, 50) > 0 && swingShift(3, 120, 60) < stepTime(120));
});

test('по кругу идут только непустые части', () => {
  assert.deepEqual(chain([roll(1), blank(), roll(2), blank()]), [0, 2]);
  assert.deepEqual(chain([blank(), blank(), blank(), blank()]), [0]);
  assert.ok(isEmpty(blank()));
});

test('WAV: заголовок и громкость без перегруза', () => {
  const v = new DataView(wav([new Float32Array([0, 1, -1, 2]), new Float32Array([0, 0.5, -0.5, -9])], 44100)), text = (a, n) => String.fromCharCode(...Array.from({ length: n }, (_, i) => v.getUint8(a + i)));
  assert.equal(text(0, 4) + text(8, 8) + text(36, 4), 'RIFFWAVEfmt data');
  assert.equal(v.byteLength, 44 + 16);
  assert.equal(v.getUint32(24, true), 44100);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map((i) => v.getInt16(44 + i * 2, true)), [0, 0, 32767, 16383, -32768, -16384, 32767, -32768]);
});
