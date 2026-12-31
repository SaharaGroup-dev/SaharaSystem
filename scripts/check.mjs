import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const read=p=>readFileSync(p,'utf8')
const skill=read('.agents/skills/engineering-workflows/references/baseline.md')
assert.deepEqual([...skill.matchAll(/^### (\d+)\./gm)].map(m=>+m[1]),Array.from({length:26},(_,i)=>i+1))
for(const p of [
  'AGENTS.md','CLAUDE.md','GEMINI.md','.github/copilot-instructions.md',
  'scripts/log.mjs','scripts/watch.mjs','.vscode/tasks.json',
  '.env.example','.node-version','.npmrc','package.json','pnpm-workspace.yaml','pnpm-lock.yaml','tsconfig.base.json',
  'apps/web/package.json','apps/api/package.json','apps/api/prisma/schema.prisma',
  'design-procedure/design.md','design-procedure/aturan/halaman.md','design-procedure/riwayat/keputusan.md',
  'design-procedure/qa/pemeriksaan.md',
  ...['AGENTS','CLAUDE','GEMINI','copilot-instructions','README','PROMPT-SETUP','PRD','desain'].map(x=>'.agents/'+x+'.md'),
  ...['core/produk','core/peran','core/arsitektur','core/keputusan','self-learning/bisnis','self-learning/teknis','self-learning/ux','progress/SEKARANG','progress/JURNAL','progress/VERIFIKASI','progress/BACKLOG','progress/PERUBAHAN','README'].map(x=>'.agents/second-brain/'+x+'.md'),
])assert(existsSync(p),p)
for (const p of ['AGENTS.md','.agents/AGENTS.md','.agents/PRD.md']) {
  assert(read(p).includes('3.2') && read(p).includes('V11'),p)
}
assert.equal([...read('apps/api/prisma/schema.prisma').matchAll(/^model \w+Record \{/gm)].length,115)
for (const p of ['packages/core/src/domain.ts','packages/core/src/commands.ts','apps/api/src/app.ts','api/index.js','vercel.json',...['server.ts','main.tsx','shop.tsx','office.tsx','people.tsx','home.tsx'].map(x=>'apps/web/src/'+x)]) assert(existsSync(p),p)
const policy=/export const policy = \[([\s\S]*?)\]/.exec(read('apps/api/src/app.ts'))[1].match(/"[^"]+"/g).map(x=>x.slice(1,-1)).join('; ')
assert(read('vercel.json').includes(policy),'Kebijakan keamanan di vercel.json harus sama dengan apps/api/src/app.ts')
JSON.parse(read('.vscode/tasks.json'))
console.log('SaharaSystem · V11 · 115 entitas · 26 workflow · Node',process.version)
