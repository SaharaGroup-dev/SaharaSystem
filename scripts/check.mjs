import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const skill=read('.agents/skills/engineering-workflows/SKILL.md')
assert.deepEqual([...skill.matchAll(/^### (\d+)\./gm)].map(m=>+m[1]),Array.from({length:26},(_,i)=>i+1))
for(const p of [
  'AGENTS.md','CLAUDE.md','GEMINI.md','.github/copilot-instructions.md',
  'docs/PRD_Sistem_Penjualan_Mitra_dan_Komisi.docx','scripts/log.mjs','scripts/watch.mjs','.vscode/tasks.json',
  '.env.example','.node-version','.npmrc','package.json','pnpm-workspace.yaml','pnpm-lock.yaml','tsconfig.base.json',
  'apps/web/package.json','apps/api/package.json','apps/api/prisma/schema.prisma',
  ...['AGENTS','CLAUDE','GEMINI','copilot-instructions','README','PROMPT-SETUP','PRD','desain'].map(x=>'.agents/'+x+'.md'),
  '.agents/skills/engineering-workflows/agents/openai.yaml',
  ...['core/produk','core/peran','core/arsitektur','core/keputusan','self-learning/bisnis','self-learning/teknis','self-learning/ux','progress/SEKARANG','progress/JURNAL','progress/VERIFIKASI','progress/BACKLOG','progress/PERUBAHAN','README'].map(x=>'.agents/second-brain/'+x+'.md'),
])assert(existsSync(p),p)
assert(read('docs/referensi/Prototipe-V1.html').includes('<title>Prototipe V1</title>'))
for(const t of ['Suplier','engineering-workflows','hanya sebagai contoh','Node.js 24'])assert(read('.agents/PRD.md').includes(t),t)
JSON.parse(read('.vscode/tasks.json'))
console.log('Paket ARA lengkap · 26 workflow · Node',process.version)
if(process.versions.node.split('.')[0]!=='24')console.warn('Baseline PRD menggunakan Node 24.')
