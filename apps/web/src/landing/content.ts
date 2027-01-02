import type { Key, Mood } from './canvas'

export const lines: Record<
  Mood,
  { name: string; kind: string; intro: string; handle: string; link: string; keys: Key[]; face: Key }
> = {
  ARASS: {
    name: 'ARASS & Co',
    kind: 'Fragrance & Lifestyle',
    intro:
      'Lini produk wewangian premium dengan kualitas tinggi, aroma khas, dan elegan untuk mendukung penampilan, meningkatkan rasa percaya diri, dan menjadi bagian dari gaya hidup berkualitas.',
    handle: '@arassnco',
    link: 'https://www.instagram.com/arassnco/',
    keys: ['MATARA', 'MAJES', 'SEVRA'],
    face: 'MATARA',
  },
  XANARA: {
    name: 'XANARA',
    kind: 'Beauty & Personal Care',
    intro:
      'Rangkaian produk perawatan kecantikan dan perawatan diri yang diformulasikan dengan bahan berkualitas untuk menjaga kesehatan, kecantikan, dan penampilan yang lebih percaya diri.',
    handle: '@xanaraofficialid',
    link: 'https://www.instagram.com/xanaraofficialid/',
    keys: ['SERUM', 'SOAP', 'SUNSCREEN', 'MIST'],
    face: 'MIST',
  },
}
/** Ukuran asli gambar botol, teks gantinya, dan satu kalimat pendek untuk daftar. Cerita lengkapnya dari katalog. */
export const bottles: Record<Key, { w: number; small: number; h: number; alt: string; brief?: string }> = {
  MATARA: { w: 740, small: 414, h: 1108, alt: 'Botol parfum MATARA berwarna amber', brief: 'Ylang ylang, peony, mawar, lalu musk dan sandalwood.' },
  MAJES: { w: 743, small: 414, h: 1112, alt: 'Botol parfum MAJES berwarna hitam', brief: 'Saffron, bergamot, oud, mawar, lalu amber dan caramel.' },
  SEVRA: { w: 741, small: 413, h: 1112, alt: 'Botol parfum SEVRA berwarna merah muda', brief: 'Bergamot, green tea, mawar, melati, lalu musk dan vetiver.' },
  SERUM: { w: 445, small: 223, h: 1240, alt: 'Botol serum XANARA' },
  SOAP: { w: 430, small: 215, h: 1240, alt: 'Botol face and body soap XANARA' },
  SUNSCREEN: { w: 522, small: 261, h: 1240, alt: 'Tube sunscreen XANARA' },
  MIST: { w: 332, small: 166, h: 1240, alt: 'Botol face mist XANARA' },
}
/** Letak produk di pembuka. mc dan mh untuk HP, x dan h untuk layar lebar, d seberapa jauh ikut kursor.
    Ketiga parfum sama tinggi di semua tempat atas permintaan klien. */
export const stand: Record<Mood, { key: Key; mc: number; mh: number; a: number; x: number; h: number; z: number; d: number }[]> = {
  ARASS: [
    { key: 'MAJES', mc: 14, mh: 72, a: 0.668, x: 0, h: 90, z: 1, d: 0.7 },
    { key: 'SEVRA', mc: 86, mh: 72, a: 0.667, x: 62.4, h: 90, z: 1, d: 0.7 },
    { key: 'MATARA', mc: 50, mh: 72, a: 0.668, x: 31.2, h: 90, z: 2, d: 1.25 },
  ],
  XANARA: [
    { key: 'SERUM', mc: 19, mh: 78, a: 0.359, x: 4.1, h: 90, z: 2, d: 1.1 },
    { key: 'SOAP', mc: 91, mh: 66, a: 0.347, x: 27.7, h: 91, z: 1, d: 0.8 },
    { key: 'SUNSCREEN', mc: 50, mh: 100, a: 0.421, x: 50.8, h: 95, z: 1, d: 0.8 },
    { key: 'MIST', mc: 77, mh: 82, a: 0.268, x: 79.1, h: 100, z: 2, d: 1.1 },
  ],
}

export type Part = { kind?: 'emas' | 'awal' | 'awal dua' | 'judul'; text: string }
export type Scene = { kind?: 'judul' | 'tanya' | 'kutip' | 'besar'; parts: Part[] }
/** Disalin apa adanya dari company profile, termasuk tanda bacanya. Jangan diubah. */
export const story: Scene[] = [
  {
    kind: 'judul',
    parts: [
      { kind: 'awal', text: 'COMPANY PROFILE' },
      { kind: 'awal dua', text: 'FOUNDER STORY' },
      { kind: 'judul', text: 'SETIAP BISNIS BESAR LAHIR DARI SEBUAH PERJALANAN' },
    ],
  },
  {
    parts: [
      { kind: 'emas', text: 'ARA Innovation tidak dibangun dalam satu malam.' },
      {
        text: 'Ia lahir dari proses panjang, pencarian, dan pengalaman melihat bagaimana banyak orang ingin berkembang namun tidak memiliki sistem yang tepat untuk bertumbuh.',
      },
    ],
  },
  {
    parts: [
      { kind: 'emas', text: 'Kami melihat begitu banyak individu dengan potensi besar,' },
      {
        text: 'tetapi terhambat oleh keterbatasan akses, arah, dan pendampingan. Banyak yang ingin memulai, namun tidak tahu bagaimana melangkah. Banyak yang sudah berjalan,tetapi tidak pernah benar-benar berkembang.',
      },
    ],
  },
  {
    kind: 'tanya',
    parts: [
      { text: 'Dari situlah muncul satu pertanyaan penting:' },
      { kind: 'emas', text: '“Bagaimana jika ada sebuah sistem yang bisa membantu siapa saja untuk bertumbuh?”' },
    ],
  },
  {
    parts: [
      { kind: 'emas', text: 'ARA Innovation lahir sebagai jawaban.' },
      {
        text: 'Bukan hanya sebagai brand, tetapi sebagai sebuah platform yang dirancang untuk membuka peluang, menciptakan arah, dan menghadirkan sistem yang bisa dijalankan oleh siapa saja.',
      },
    ],
  },
  {
    parts: [
      {
        kind: 'emas',
        text: 'Kami percaya bahwa kesuksesan bukan hanya tentang siapa yang paling cepat, tetapi siapa yang memiliki sistem yang tepat.',
      },
      { text: 'Dan setiap orang berhak memiliki kesempatan untuk bertumbuh.' },
    ],
  },
  {
    parts: [
      { kind: 'emas', text: 'Karena bagi kami, bisnis bukan hanya tentang keuntungan.' },
      {
        text: 'Tapi tentang menciptakan perubahan, membuka jalan, dan membangun sesuatu yang lebih besar dari diri kita sendiri.',
      },
    ],
  },
  {
    kind: 'kutip',
    parts: [
      {
        kind: 'emas',
        text: '“Kami percaya, setiap orang berhak untuk memiliki kesempatan untuk berkembang dan meraih kesuksesan.”',
      },
    ],
  },
]
const words = (x: Scene) => x.parts.flatMap((p) => p.text.split(/\s+/)).length
/** Di HP, adegan yang panjang dibagi dua di akhir kalimat supaya hurufnya tetap besar. Kata dan urutannya tetap. */
export const shortScenes = story.flatMap((scene): Scene[] => {
  const end = scene.parts.at(-1)!,
    sentences = end.text.match(/[^.]+\.\s*/g)
  if (words(scene) < 32 || !sentences || sentences.length < 2) return [scene]
  return [
    { ...scene, parts: [...scene.parts.slice(0, -1), { ...end, text: sentences[0]!.trim() }] },
    { kind: 'besar', parts: [{ text: sentences.slice(1).join('') }] },
  ]
})

export const gallery = [
  [
    ['f1', 'Botol MATARA dipegang tangan di antara cahaya senja'],
    ['f2', 'Tangan menggenggam botol MAJES'],
    ['f3', 'Botol MATARA di dalam kotak berlapis satin tembaga'],
    ['f4', 'Botol SEVRA di balik kain tulle'],
    ['f5', 'Botol MAJES di atas tumpukan batu'],
    ['f7', 'Botol MATARA di atas balok kayu hitam'],
    ['f8', 'Botol MATARA rebah di permukaan gelap'],
  ],
  [
    ['x1', 'Gel bening keemasan dalam wadah kaca dengan daun teh'],
    ['x2', 'Sapuan krim putih di atas batu'],
    ['x3', 'Botol serum di piring batu dengan bunga putih'],
    ['x4', 'Wadah krim terbuka di bawah cahaya matahari'],
    ['x5', 'Botol minum dan matras di dekat bunga putih'],
    ['x6', 'Sapuan krim dan tetes serum keemasan'],
    ['x7', 'Serum menetes dari pipet ke cawan kaca'],
    ['x8', 'Perempuan berhijab menikmati sinar matahari'],
  ],
] as const
/** Urutan dan tinggi produk di penutup bila WebGL tidak ada. */
export const shelf: [Key, number][] = [
  ['SERUM', 74], ['SOAP', 75], ['MAJES', 90], ['MATARA', 90], ['SEVRA', 90], ['SUNSCREEN', 79], ['MIST', 82],
]
