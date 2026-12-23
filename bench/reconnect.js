import assert from 'node:assert/strict'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {mkdtemp,rm,readFile,writeFile} from 'node:fs/promises'
import {rules} from '../sim/standings.js'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import WebSocket from 'ws'
import {PROTOCOL,FrameReader} from '../replication.js'
import {Scene} from '../client/scene.js'

const dir=await mkdtemp(join(tmpdir(),'pinewatch-test-'))
let server,address
const clients=new Set()
async function start(){
  server=spawn(process.execPath,['server.js'],{env:{...process.env,PORT:'0',WORLD_DIR:dir},stdio:['ignore','pipe','inherit']})
  const [line]=await once(server.stdout,'data',{signal:AbortSignal.timeout(10000)})
  address=line.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0]
}
async function stop(){
  for(const socket of clients)socket.terminate()
  clients.clear()
  if(server?.exitCode===null){
    const done=once(server,'exit',{signal:AbortSignal.timeout(10000)})
    server.kill('SIGTERM')
    await done
  }
}

async function connect(key,focus){
  const socket=new WebSocket(address.replace('http','ws')+'/live')
  clients.add(socket)
  socket.binaryType='arraybuffer'
  const queue=[]
  let wake
  socket.on('message',(packet,binary)=>{
    queue.push(binary?packet:JSON.parse(packet.toString()))
    wake?.()
  })
  await once(socket,'open',{signal:AbortSignal.timeout(4000)})
  const send=(type,body={})=>socket.send(JSON.stringify({type,...body}))
  send('hello',{protocol:PROTOCOL,key,focus})
  const read=async()=>{
    if(!queue.length)await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('等待消息超时')),4000)
      wake=()=>{clearTimeout(timeout);wake=null;resolve()}
    })
    return queue.shift()
  }
  const reader=new FrameReader()
  const frame=async()=>{
    const packet=await read()
    assert.ok(packet instanceof ArrayBuffer)
    return reader.decode(packet)
  }
  return {socket,send,read,reader,frame}
}

function snapshot(frame,owner){
  assert.ok(frame.full)
  assert.equal(frame.focus.own,owner)
  assert.equal(frame.stats.tick,frame.tick)
  assert.equal(frame.add.length,frame.stats.count+frame.stats.buildings)
  assert.ok(frame.roster.list.length>=20&&frame.roster.mines.length>=20)
  assert.ok(frame.roster.list.every(row=>Number.isFinite(row[2])&&Number.isFinite(row[3])))
  assert.ok(frame.land.length>0)
  const scene=Object.create(Scene.prototype)
  scene.diff(frame)
  scene.upload(frame.positions)
  assert.equal(new Set(scene.entities.filter(Boolean).map(item=>item.id)).size,frame.add.length)
  if(owner){
    assert.ok(frame.focus.editable)
    assert.equal(frame.stats.focus.id,owner)
    assert.ok(frame.stats.focus.log.length)
    assert.ok(frame.add.some(row=>row[2]===owner))
  }else{
    assert.ok(!frame.focus.editable)
    assert.equal(frame.stats.focus?.log,undefined)
  }
}

try{
  await start()
  const first=await connect()
  snapshot(await first.frame(),0)
  first.send('join',{name:'断线演练',flag:'青龙'})
  let welcome
  do{
    welcome=await first.read()
    if(welcome instanceof ArrayBuffer)first.reader.decode(welcome)
  }while(welcome.type!=='welcome')
  const {own,key}=welcome
  assert.ok(own&&key)
  let joined
  do{joined=await first.frame()}while(joined.focus?.own!==own)
  assert.ok(joined.focus.editable)
  first.socket.terminate()
  const viewer=await connect(null,own)
  const viewed=await viewer.frame()
  snapshot(viewed,0)
  assert.equal(viewed.focus.id,own)
  assert.ok(!JSON.stringify(viewed).includes(key))
  await viewer.frame()
  const resumed=await connect(key)
  const restored=await resumed.frame()
  snapshot(restored,own)
  assert.ok(restored.tick>joined.tick)
  await resumed.read()
  await assert.rejects(resumed.frame(),/序列/)
  resumed.send('resync')
  let replacement
  for(let attempt=0;attempt<10;attempt++){
    const packet=await resumed.read()
    try{replacement=resumed.reader.decode(packet);break}
    catch(error){assert.match(error.message,/序列/)}
  }
  snapshot(replacement,own)
  assert.ok(replacement.tick>restored.tick)
  assert.ok(!(await resumed.frame()).full)
  await stop()
  await start()
  const reloaded=await connect(key)
  const latest=await reloaded.frame()
  snapshot(latest,own)
  assert.ok(latest.tick>replacement.tick)
  assert.deepEqual(latest.focus.spawn,restored.focus.spawn)
  await stop()
  const file=join(dir,'realms.json')
  const saved=JSON.parse(await readFile(file,'utf8'))
  saved.teams[own-1].kills=17
  saved.teams[own-1].round.peak=230
  saved.era.start=saved.tick-rules.duration+1
  await writeFile(file,JSON.stringify(saved))
  for(const attempt of [1,2]){
    await start()
    const client=await connect(key)
    const firstFrame=await client.frame()
    assert.equal(firstFrame.focus.own,own)
    client.send('standings')
    let response
    do{response=await client.read()}while(response instanceof ArrayBuffer)
    assert.equal(response.type,'standings')
    assert.equal(response.era,2)
    assert.equal(response.history.length,1)
    assert.equal(response.results.length,1)
    const profile=response.overall.find(row=>row.id===own)
    assert.equal(profile.games,2)
    assert.equal(profile.allKills,17)
    assert.equal(profile.total,230+profile.peak)
    assert.ok(!JSON.stringify(response).includes(key))
    await stop()
  }
  console.log('跨局总榜与玩家身份连续重启两次，结算无重复')
  console.log('WebSocket 入局、断线恢复、旁观权限、缺帧重同步、存档重启通过')
}finally{
  await stop()
  await rm(dir,{recursive:true,force:true})
}
