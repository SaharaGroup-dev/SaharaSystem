/* global __ENV, __VU, __ITER */
import http from 'k6/http'
import { check, sleep } from 'k6'

const cookies = JSON.parse(__ENV.COOKIES)
export const options = {
  vus: cookies.length,
  duration: __ENV.SECONDS + 's',
  summaryTrendStats: ['med', 'p(95)', 'max'],
  // Target PRD: 95% permintaan baca di bawah 1 detik dan simpan di bawah 2 detik.
  thresholds: {
    'http_req_duration{jenis:baca}': ['p(95)<1000'],
    'http_req_duration{jenis:simpan}': ['p(95)<2000'],
    checks: ['rate>0.99'],
  },
}
let marks = {}
function post(path, data, jenis) {
  const answer = http.post(__ENV.BASE + '/api/v1/' + path, JSON.stringify({ ...data, tanda: marks }), {
    headers: { 'Content-Type': 'application/json', Origin: __ENV.BASE, 'X-ARA': '1', Cookie: cookies[__VU - 1] },
    tags: { jenis },
  })
  check(answer, { [jenis]: (r) => r.status === 200 })
  if (answer.status === 200) marks = answer.json('tanda') || marks
  else console.error(path, answer.status, String(answer.body).slice(0, 160))
}
const command = (nama, isi, n) => post('perintah', { nama, isi, kunci: `beban-${__VU}-${__ITER}-${n}` }, 'simpan')
export default function () {
  post('data', {}, 'baca')
  sleep(0.5 + Math.random())
  command('cart.set', { items: [{ id: __ITER % 3, qty: 1 }] }, 1)
  sleep(0.5 + Math.random())
  command('order.place', { ship: 'Kirim', redirect: false, save: false, fee: { $rupiah: __ENV.ONGKIR }, to: JSON.parse(__ENV.TUJUAN) }, 2)
  sleep(0.5 + Math.random())
}
