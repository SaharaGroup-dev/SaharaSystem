import {readdirSync,statSync,appendFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('../',import.meta.url)))
const progress='.agents/second-brain/progress'
const skip=new Set(['node_modules','.git','.ara-local','.pnpm-store','.turbo','dist','build','coverage','playwright-report','test-results','.cache','.vite','secrets','.next','out','uploads','logs'])
const allowed=/\.(?:[cm]?[jt]sx?|css|scss|md|html|json|ya?ml|prisma|sql|svg|vue|toml|sh|ps1|py|txt|docx|png|webp|jpg)$/i
function scan(dir='',files=new Map()){
  for(const item of readdirSync(dir||'.',{withFileTypes:true})){
    const name=item.name,path=dir+name
    if(skip.has(name)||path===progress||path==='apps/api/src/generated'||(name!=='.env.example'&&/^(\.env|~\$)|secret|credential|password|token|private.key/i.test(name))||item.isSymbolicLink())continue
    if(item.isDirectory())scan(path+'/',files)
    else if(item.isFile()&&(allowed.test(name)||['Dockerfile','.gitignore'].includes(name))){
      const s=statSync(path,{throwIfNoEntry:false})
      if(s)files.set(path,s.mtimeMs+'-'+s.size)
    }
  }
  return files
}
let last=scan()
console.log('ARA memantau file. Ctrl+C untuk berhenti.')
setInterval(()=>{
  try {
    const now=scan(),changes=[]
    for(const [p,v] of now)if(last.get(p)!==v) changes.push([last.has(p)?'Diubah':'Dibuat',p])
    for(const p of last.keys())if(!now.has(p)) changes.push(['Dihapus',p])
    if(changes.length)appendFileSync(progress+'/PERUBAHAN.md','\n## '+new Date().toISOString()+'\n\n'+changes.map(([action,p])=>'- '+action+' `'+p.replace(/[`\r\n]/g,'_')+'`').join('\n')+'\n')
    last=now
  }catch(e){console.error('Pemantauan tertunda',e.code)}
},2000)
