// Ambil ayat dan hadis dari sumbernya, tanpa mengubah satu huruf pun.
// QuranEnc.com dan HadeethEnc.com mengizinkan penerbitan ulang dengan menyebut sumber dan versi serta tanpa mengubah isi.
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const edition = 'indonesian_affairs'
const verses = [
  '2:153', '2:188', '2:261', '2:274', '2:280', '3:92', '3:139', '3:200', '4:29', '8:27', '9:105', '9:119', '11:115',
  '13:28', '14:7', '16:90', '16:128', '17:35', '17:36', '25:67', '28:77', '29:69', '33:70', '35:29', '41:34',
  '49:10', '53:39', '55:9', '57:7', '59:18', '62:10', '65:3', '67:15', '94:5', '94:6', '99:7',
]
const hadiths = [
  3716, 8958, 3628, 4195, 5504, 4560, 4555, 5493, 5351, 5354, 5348, 5437, 5439, 5796, 5866, 3777, 4717, 5512, 5372, 5346,
  5545, 4939, 4308, 10101, 5800, 5332, 5862, 4706,
]
const suras = {
  2: 'Al-Baqarah', 3: 'Ali Imran', 4: 'An-Nisa', 8: 'Al-Anfal', 9: 'At-Taubah', 11: 'Hud', 13: 'Ar-Ra‘d', 14: 'Ibrahim',
  16: 'An-Nahl', 17: 'Al-Isra', 25: 'Al-Furqan', 28: 'Al-Qasas', 29: 'Al-‘Ankabut', 33: 'Al-Ahzab', 35: 'Fatir',
  41: 'Fussilat', 49: 'Al-Hujurat', 53: 'An-Najm', 55: 'Ar-Rahman', 57: 'Al-Hadid', 59: 'Al-Hasyr', 62: 'Al-Jumu‘ah',
  65: 'At-Talaq', 67: 'Al-Mulk', 94: 'Al-Insyirah', 99: 'Az-Zalzalah',
}
const get = async (url) => {
  const answer = await fetch(url, { signal: AbortSignal.timeout(30_000) })
  if (!answer.ok) throw new Error(url + ' ' + answer.status)
  return answer.json()
}
/** Beberapa sekaligus saja, supaya tidak membebani situsnya. */
async function each(list, work) {
  const out = []
  for (let i = 0; i < list.length; i += 6) out.push(...(await Promise.all(list.slice(i, i + 6).map(work))))
  return out
}
const { translations } = await get('https://quranenc.com/api/v1/translations/list/id')
const { version } = translations.find((x) => x.key === edition)
const day = new Date().toISOString().slice(0, 10)
const quran = await each(verses, async (at) => {
  const [sura, aya] = at.split(':'),
    { result } = await get(`https://quranenc.com/api/v1/translation/aya/${edition}/${sura}/${aya}`)
  if (result.sura !== sura || result.aya !== aya || !result.translation || !result.arabic_text || /\[\d+\]/.test(result.translation)) throw new Error('Ayat ' + at)
  return {
    kind: 'Al-Qur’an', reference: `QS. ${suras[sura]} (${sura}): ${aya}`, text: result.translation, arabic: result.arabic_text,
    source: `QuranEnc.com, terjemahan Kementerian Agama RI v${version}`,
    url: `https://quranenc.com/id/browse/${edition}/${sura}/${aya}`, grade: null,
  }
})
const hadith = await each(hadiths, async (id) => {
  const x = await get(`https://hadeethenc.com/api/v1/hadeeths/one/?language=id&id=${id}`)
  if (!/bukhari|muslim|muttafaq/i.test(x.attribution) || !/sahih/i.test(x.grade) || !x.hadeeth_ar) {
    console.error('Dilewati', id, x.grade, x.attribution)
    return
  }
  return {
    kind: 'Hadis', reference: `${x.attribution} (HadeethEnc ${id})`, text: x.hadeeth, arabic: x.hadeeth_ar,
    source: 'HadeethEnc.com, diambil ' + day.split('-').reverse().join('/'), url: 'https://hadeethenc.com/id/browse/hadith/' + id, grade: x.grade,
  }
})
const all = [...quran, ...hadith.filter(Boolean)]
writeFileSync(
  fileURLToPath(new URL('../apps/api/src/server/kutipan.ts', import.meta.url)),
  `// Dibuat oleh scripts/ambil-kutipan.mjs. Jangan ubah isinya dengan tangan.\nexport type Quote = {\n  kind: string\n  reference: string\n  text: string\n  arabic: string\n  source: string\n  url: string\n  grade: string | null\n}\nexport const quotes: Quote[] = ${JSON.stringify(all, null, 2)}\n`,
)
console.log(quran.length + ' ayat, ' + (all.length - quran.length) + ' hadis')
