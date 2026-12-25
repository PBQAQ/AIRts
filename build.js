import {readFile,writeFile} from 'node:fs/promises'
import {build} from 'esbuild'
import {stampClient} from './release.js'

async function bundle(entry,define={}){
  const result=await build({
    entryPoints:['client/'+entry],loader:{'.webp':'dataurl'},bundle:true,write:false,format:'iife',target:'es2022',
    charset:'utf8',minify:true,define
  })
  return result.outputFiles[0].text.replace(/[ \t]+$/gm,spaces=>spaces.replaceAll(' ','\\x20').replaceAll('\t','\\t'))
}

const template=(await readFile('client/shell.html','utf8')).replaceAll('\r\n','\n')
const strategy=(await readFile('sdk/strategy.json','utf8')).replaceAll('\r\n','\n')
const bgm=Buffer.from(await readFile('public/audio/Before_the_Final_Charge.mp3')).toString('base64')
const paper=JSON.parse(await readFile('client/render/paper.json','utf8'))
async function makePage(multiplayer){
  const worker=multiplayer?'':await bundle('worker.js')
  const client=await bundle('game.js',{MULTIPLAYER:String(multiplayer),OFFLINE_WORKER:JSON.stringify(worker)})
  let html=template.replaceAll('SDK_BASE64',Buffer.from(strategy).toString('base64'))
    .replaceAll('PAPER_DATA',paper)
    .replace('BGM_BASE64',multiplayer?'':bgm)
    .replace('OFFLINE_BUNDLE',()=>client.replaceAll(/<\/script/gi,'<\\/script'))
  if(multiplayer){
    html=html.replace('data-client-version="4-offline"','data-client-version=""')
      .replace('离线战场</title>','多人战场</title>')
      .replace("connect-src 'none'","connect-src 'self' ws: wss:")
      .replace('准备离线战场','正在连接服务器')
      .replace('本机单人战局 · 对战 14 个电脑势力','多人联机 · 由本机服务器同步战场')
      .replace(/<nav id="offline".*?<\/nav>/,'')
      .replace(/<audio id="bgm"[^>]*><\/audio>/,'')
      .replace("; media-src data: blob:",'')
      .replace('连续离线超过 24 小时将退场。','断开连接后，已发布的策略继续运行。')
    html=stampClient(html)
  }else if(/wss?:\/\/|new WebSocket|<script[^>]*\bsrc=/.test(html))throw Error('离线包包含外部连接或脚本')
  const file=multiplayer?'index.server.html':'index.html'
  await writeFile(file,html)
  console.log('v4 '+(multiplayer?'多人':'离线')+'战场已构建 · '+file)
}

if(!process.argv.includes('--server'))await makePage(false)
if(!process.argv.includes('--offline'))await makePage(true)
