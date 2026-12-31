import { encodeQr } from '../src/qris.ts'

/** QRIS statis buatan untuk uji. Bukan merchant sungguhan. */
export const sample = encodeQr(
  new Map([
    [0, '01'],
    [1, '11'],
    [26, '0012ID.DEMO.TEST010812345678'],
    [52, '5411'],
    [53, '360'],
    [58, 'ID'],
    [59, 'ARASS & CO DEMO'],
    [60, 'BANDUNG'],
  ]),
)
