import {appendFileSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../.agents/second-brain/progress/',import.meta.url)))
const [state,work,test,next,...extra]=process.argv.slice(2)
if (!['mulai','lanjut','selesai','terhambat'].includes(state)||extra.length||![work,test,next].every(x=>x?.trim()&&!/[\r\n]/.test(x))) {
  console.error('node scripts/log.mjs mulai|lanjut|selesai|terhambat "tugas" "bukti uji" "berikutnya"')
  process.exit(1)
}
const date=new Date().toISOString()
const entry='## '+date+' · '+state+'\n\n'+work+'\n\n**Pemeriksaan** '+test+'\n\n**Berikutnya** '+next+'\n'
appendFileSync('JURNAL.md','\n'+entry)
appendFileSync('VERIFIKASI.md','\n## '+date+' · '+state+'\n\n'+work+'\n\n'+test+'\n')
writeFileSync('SEKARANG.md','# Serah terima\n\n'+entry+'\nCocokkan dengan BACKLOG.md, JURNAL.md dan kondisi file sebelum melanjutkan.\n')
console.log('Progres tersimpan',date)
