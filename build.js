import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const local=process.argv.includes('--local')
const output=local?'index.local.html':'index.html'
const bundle=await build({
  entryPoints:['client/game.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true,
  define:{LIVE_URL:JSON.stringify(local?'':'wss://airts.seannashome.top/live')}
})
const html=await readFile('client/shell.html','utf8')
const sdk=await readFile('sdk/team.rs')
const script=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
await writeFile(output,html.replace('SDK_BASE64',sdk.toString('base64')).replace('/*BUNDLE*/',()=>script))
console.log('单文件客户端已构建 · '+output)
