import {build} from 'esbuild'
import {readFile,writeFile} from 'node:fs/promises'
const bundle=await build({entryPoints:['client/game.js'],bundle:true,write:false,format:'iife',target:'es2022',minify:true})
const html=await readFile('client/shell.html','utf8')
const script=bundle.outputFiles[0].text.replaceAll(/<\/script/gi,'<\\/script')
await writeFile('index.html',html.replace('/*BUNDLE*/',()=>script))
console.log('单文件客户端已构建 · index.html')
