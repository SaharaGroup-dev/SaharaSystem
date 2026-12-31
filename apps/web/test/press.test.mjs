import assert from 'node:assert/strict'
import test from 'node:test'
import { depth } from '../src/press.ts'

test('tombol kecil mengecil jelas, kartu lebar tidak melompat', () => {
  assert.equal(depth(100, 44, 50, 22), 0.94)
  const card = depth(600, 200, 300, 100)
  assert.ok(card > 0.98 && card < 1)
})

test('titik yang ditekan selalu tetap di dalam tombol', () => {
  for (const [w, h] of [[44, 44], [120, 44], [360, 52], [700, 220]])
    for (let x = 0; x <= w; x += w / 40)
      for (let y = 0; y <= h; y += h / 40) {
        const s = depth(w, h, x, y)
        assert.ok(s <= 1 && s >= 0.94)
        assert.ok(Math.abs(x - w / 2) <= (s * w) / 2 + 1e-9)
        assert.ok(Math.abs(y - h / 2) <= (s * h) / 2 + 1e-9)
      }
})
