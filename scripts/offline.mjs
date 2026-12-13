import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((d) => d.isFile() && d.name !== 'sw.js')
  .map((d) => (d.parentPath + '/' + d.name).replace(/^dist\//, ''))
  .sort()
const hash = createHash('sha256')
for (const path of files) hash.update(path).update(readFileSync('dist/' + path))
writeFileSync(
  'dist/sw.js',
  `
const name='atlas-abyss-${hash.digest('hex').slice(0, 12)}'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(${JSON.stringify(files.map((f) => './' + f))}))))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('atlas-abyss-')&&k!==name).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
 const key=e.request.mode==='navigate'?new URL('index.html',self.registration.scope).href:e.request
 e.respondWith(caches.open(name).then(c=>c.match(key)).then(hit=>hit||fetch(e.request)))
})
`,
)
