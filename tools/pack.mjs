// Embed the production build for file:// use, preserving third-party licenses.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const dist = 'dist'
const assets = join(dist, 'assets')
const read = file => readFileSync(file, 'utf8')
const names = readdirSync(assets)
function single(extension) {
  const match = names.filter(n => n.endsWith(extension))
  if (match.length !== 1) throw new Error('Expected a single '+extension+' bundle')
  return read(join(assets, match[0]))
}

let page = read(join(dist, 'index.html'))
let script = single('.js')
let css = single('.css')
const types = { svg:'image/svg+xml', m4a:'audio/mp4', mp4:'video/mp4', webp:'image/webp', woff:'font/woff', woff2:'font/woff2' }
for (const name of names) {
  const type=types[name.split('.').at(-1)]
  if (!type) continue
  const data='data:'+type+';base64,'+readFileSync(join(assets,name)).toString('base64')
  page=page.replaceAll('./assets/'+name,data)
  css=css.replaceAll('./'+name,data)
  script=script.replaceAll('"'+name+'"','"'+data+'"')
}
page=page.replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css+'</style>')
  .replace(/<script type="module"[^>]+><\/script>/,()=>'<script type="module">'+script.replaceAll('</script','<\\/script')+'</script>')
  .replace('</body>',()=>'<script type="text/plain" id="licenses">'+read(join(dist,'LICENSES.txt'))+'</script></body>')
if (page.includes('./assets/') || names.some(name=>page.includes(name))) throw new Error('Unresolved external assets')
writeFileSync('雪落时，与你.html',page)
