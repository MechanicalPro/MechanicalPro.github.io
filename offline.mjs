import { build } from 'vite'
import fs from 'node:fs'
import path from 'node:path'

const result=await build({
  plugins:[{name:'offline-media',enforce:'pre',transform(code,id){
    if(!id.endsWith('.tsx') || !id.includes('/src/')) return
    if(id.endsWith('/ModelViewerFrame.tsx')) return code.replace(/src=\{\x60\$\{current.src\}\?embed=1\x60\}/,'srcDoc={window.offlineAsset(current.src)}')
    return code.replace(/\b(src|poster)=\{([^}]+)\}/g,'$1={window.offlineAsset($2)}')
      .replace(/src="(\.\/assets\/[^"]+)"/g,'src={window.offlineAsset("$1")}')
  }}],build:{write:false,copyPublicDir:false}
})
const files=result.output
const js=files.find(f=>f.type==='chunk').code
const css=files.find(f=>f.fileName.endsWith('.css')).source
const data={}
for(const file of fs.readdirSync('public/assets',{recursive:true})){
 const name='public/assets/'+file
 if(!fs.statSync(name).isFile())continue
 data['./assets/'+file.replaceAll('\\','/')]=fs.readFileSync(name).toString('base64')
}
function offline(data){
 const cache=new Map()
 window.offlineAsset=function(key){
  if(cache.has(key))return cache.get(key)
  if(!data[key])return key
  const ext=key.split('.').pop()
  const bytes=Uint8Array.from(atob(data[key]),c=>c.charCodeAt(0))
  const value=ext==='html'?new TextDecoder().decode(bytes).replace(/new URLSearchParams\(location.search\)/g,"new URLSearchParams('embed=1')"):
  URL.createObjectURL(new Blob([bytes],{type:{webp:'image/webp',gif:'image/gif',jpg:'image/jpeg',png:'image/png',mp4:'video/mp4'}[ext]}))
  cache.set(key,value)
  delete data[key]
  return value
 }
}
const html=fs.readFileSync('index.html','utf8').replace('<title>', '<link rel="icon" href="data:,"><title>').replace('</head>',()=>'<style>'+css+'</style></head>').replace(/<script [^>]+><\/script>/,()=>'<script>('+offline.toString()+')('+JSON.stringify(data)+')</script><script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>')
fs.writeFileSync('portfolio.html',html)
