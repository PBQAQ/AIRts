import {Scene} from './scene.js'
import {Minimap} from './minimap.js'
import {bindStudio,readStrategy} from './studio.js'
import {bindRanks} from './ranks.js'
import {FrameReader,PROTOCOL} from '../replication.js'
import {STEP} from '../common.js'
import {TITLES,STATS,BLUEPRINT,BUILDINGS,FLAGS,flagColor,TYPES,STOCK,LABELS} from '../common.js'
import {terrain,colors,names,tile} from '../atlas.js'

const ui=id=>document.getElementById(id)
const canvas=ui('field')
const scoreboard=[...document.querySelectorAll('#stats b')]
const key='realms.rts.1'
let scene,minimap,socket,own,focus,stats,studio,ranks,players=[],selectedId=null,hover=null
let openingStrategy
const encoder=new TextEncoder()
let sent=0,traffic=0
let frames=0,bytes=0,since=performance.now(),timer
const mark=(element,text)=>{if(element.textContent!==String(text))element.textContent=text}
function notice(message,hold=false){
  clearTimeout(timer)
  ui('notice').hidden=false
  mark(ui('notice'),message)
  if(!hold)timer=setTimeout(()=>ui('notice').hidden=true,2700)
}
function send(type,body={}){
  if(socket?.readyState!==1)return
  const packet=JSON.stringify({type,...body})
  socket.send(packet)
  sent+=encoder.encode(packet).length
  return true
}
function joinStatus(text='',busy=false){
  ui('joinForm').inert=busy
  ui('enter').disabled=busy||!openingStrategy
  mark(ui('enter'),busy?'正在试运行…':'上传并加入')
  mark(ui('formError'),text)
}
function choose(id){
  hover=null
  ui('studio').hidden=true
  selectedId=null
  send('select',{id})
  if(!id)scene.reset()
  else if(players[id])scene.go({x:players[id][2],z:players[id][3]},65)
}
function info(message){
  if(stats&&stats.era!==message.era)notice((message.previous?.winner?message.previous.winner+' 一统天下':'上一局限时结束')+' · 第 '+message.era+' 纪元开启')
  stats=message
  ranks.update(message,players)
  mark(ui('status'),'第 '+message.era+' 纪元 · '+(message.leader?'统一倒计时 '+Math.ceil((message.victory-message.tick)/10)+' 秒':'全境公开'))
  scene.campFocus=message.focus
  const values=[message.players,message.count,message.buildings,message.totals.trained,message.totals.kills]
  scoreboard.forEach((element,index)=>mark(element,values[index].toLocaleString()))
  ui('battle').disabled=!message.battle
  const team=message.focus
  if(!team||team.id!==focus?.id)return
  STOCK.forEach((kind,index)=>{
    const row=ui('stock').children[index],change=team.flow[kind]??0
    mark(row.children[1],team.stock[index])
    if(kind==='food')row.title='粮仓 '+team.food+' / '+team.population.storage+' · 每 5 秒消耗 '+team.population.upkeep
    mark(row.children[2],(change>=0?'+':'')+change)
    row.children[2].classList.toggle('loss',change<0)
  })
  const pop=team.population
  mark(ui('domain'),'领土 '+team.area+' 格 · 连通 '+team.linked+' 格 · 供能 '+team.power.supply+' / 需求 '+team.power.demand)
  mark(ui('people'),'人口 '+pop.total+' / '+pop.capacity+' · 可征 '+pop.free+' · 税 '+pop.income+' · 饷 '+pop.wages+' · 维护 '+team.maintenance+' / 5 秒')
  mark(ui('alert'),[team.power.low?'局部缺电':'',team.area>team.linked?'部分断供':'',team.hunger?'缺粮停征':'',team.debt?'欠饷减伤':'',team.reason].filter(Boolean).join(' · '))
  const summarize=(kinds,counts)=>kinds.flatMap((kind,index)=>counts[index]?[TITLES[kind]+' '+counts[index]]:[]).join('　')
  mark(ui('army'),summarize(TYPES,team.troops))
  mark(ui('buildings'),summarize(BUILDINGS,team.structures))
  const queues=team.projects.map(([kind,left,queue])=>TITLES[kind]+(left?'施工':'训练')+' '+((left||queue)/10).toFixed(1)+'s')
  mark(ui('production'),team.eliminated?'等待起兵 · 本代击杀 '+team.kills:queues.join(' · ')||'采铁 '+team.mined+' · 击杀 '+team.kills+' · 已训练 '+team.trained)
  const seconds=until=>Math.max(0,Math.ceil((until-message.tick)/10))
  let state=team.life?'第 '+team.life+' 代':'尚未入场'
  if(team.eliminated){
    if(team.waiting!=null)state+=seconds(team.waiting)?' · '+seconds(team.waiting)+' 秒后自动排队起兵':' · 候补中，等待安全的出生地'
    else state+=' · 等待自动起兵'
  }else if(team.exile)state+=' · 流亡剩余 '+seconds(team.exile)+' 秒，需在中立地建成城镇中心'
  else if(team.shield>message.tick)state+=' · 保护剩余 '+seconds(team.shield)+' 秒，出击后解除'
  mark(ui('lifeStatus'),state)
  if(team.id!==own)return
  mark(ui('execution'),team.eliminated?'策略已停止':!team.kind?'等待上传策略 · 工人已就绪':(team.kind==='js'?'QuickJS':'WASM')+' · v'+team.version+' · 已执行 '+team.runs.toLocaleString()+' 轮'+(team.failures?' · 连续异常 '+team.failures+' 次':''))
  ui('log').replaceChildren(...team.log.slice(0,3).map(event=>{
    const row=document.createElement('div')
    row.textContent=new Date(event.ts).toLocaleTimeString('zh-CN',{hour12:false})+'　'+event.message
    return row
  }))
  studio.update(team)
}
function receive(message){
  if(message.type==='standings')return ranks.receive(message)
  if(message.type==='players'){
    players=[]
    ui('players').replaceChildren(new Option('全图观战','0'))
    for(const player of message.list){
      player[7]=flagColor(player[5])
      players[player[0]]=player
      ui('players').add(new Option((player[6]?'已灭 · ':'')+player[1]+' · '+player[5],player[0]))
    }
    ui('players').value=focus?.id??0
    scene.setFactions(message.list)
    scene.mines=message.mines.map(([id,x,z,rich])=>({id,x,z,rich,kind:'ore'}))
  }else if(message.type==='welcome'){
    if(message.key){
      localStorage.setItem(key,message.key)
      ui('identity').close()
      ui('joinForm').reset()
      mark(ui('joinFileName'),'选择文件或拖到这里')
      openingStrategy=null
      joinStatus()
    }
  }else if(message.type==='focus'){
    own=message.own
    mark(ui('join'),own?'我的部队':'加入战局')
    mark(ui('status'),'全境公开 · 模拟 '+1000/STEP+' Hz')
    ui('players').disabled=!!own&&!players[own]?.[6]
    ui('notice').hidden=true
    const changed=focus?.id!==message.id||focus?.life!==message.life
    if(focus?.id===message.id&&changed)selectedId=null
    focus=message
    ui('players').value=message.id
    const mine=message.id&&message.id===own
    studio.setOwner(mine&&message.editable?own:null)
    ui('execution').hidden=ui('log').hidden=!mine
    ui('info').hidden=!message.id
    ui('guide').hidden=!!message.id
    if(message.id){
      mark(ui('name'),players[message.id][1]+' · '+players[message.id][5]+(message.id===own?' · 我':''))
      ui('name').style.color=players[message.id][7]
      if(changed&&selectedId===null&&!players[message.id][6])scene.go(message.spawn,65)
    }
  }else if(message.type==='joinError'){
    joinStatus(message.text)
  }else if(message.type==='feedback')studio.feedback(message)
}
function clearWorld(){
  selectedId=hover=stats=null
  players=[]
  scene.clearReplication()
  scene.clearFactions()
  scene.influence.update({overlay:[]},scene.colors)
  minimap.update(players)
  ui('players').replaceChildren()
  ui('players').disabled=ui('join').disabled=ui('battle').disabled=true
  ui('info').hidden=true
  scoreboard.forEach(element=>mark(element,'—'))
  studio.setOwner(null)
}

function applyFrame(frame){
  if(frame.full)clearWorld()
  if(frame.roster)receive({type:'players',...frame.roster})
  if(frame.focus)receive({type:'focus',...frame.focus})
  if(frame.full||frame.land.length){
    scene.influence.update(frame.full?{overlay:frame.land}:{changes:frame.land},scene.colors)
    minimap.update(players)
  }
  scene.diff(frame)
  scene.upload(frame.positions)
  if(hover?.slot!=null&&scene.entities[hover.slot]!==hover)hover=null
  if(frame.stats)info(frame.stats)
  ui('join').disabled=false
}

function connect(){
  const local=location.protocol==='file:'
  const host=local?'127.0.0.1:3000':location.host
  ui('sdk').href=local?'http://'+host+'/team.rs':'/team.rs'
  const connection=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+host+'/live')
  socket=connection
  let receiver=new FrameReader(),recovering=false,watchdog
  const arm=()=>{
    clearTimeout(watchdog)
    watchdog=setTimeout(()=>connection.close(),8000)
  }
  arm()
  connection.binaryType='arraybuffer'
  connection.onopen=()=>send('hello',{protocol:PROTOCOL,key:localStorage.getItem(key),focus:focus?.id})
  connection.onmessage=event=>{
    if(socket!==connection)return
    const payload=event.data
    if(typeof payload==='string'){
      bytes+=encoder.encode(payload).length
      receive(JSON.parse(payload))
      return
    }
    bytes+=payload.byteLength
    try{
      const frame=receiver.decode(payload)
      applyFrame(frame)
      recovering=false
      arm()
    }catch(error){
      if(recovering)return
      console.warn('重新同步战场',error)
      recovering=true
      receiver=new FrameReader()
      clearWorld()
      mark(ui('status'),'同步中')
      notice('正在重新同步战场…',true)
      send('resync')
    }
  }
  connection.onclose=event=>{
    clearTimeout(watchdog)
    if(socket!==connection)return
    if(ui('joinForm').inert)joinStatus('连接中断，请在重连后重试')
    clearWorld()
    mark(ui('status'),'连接中断')
    if(event.code===4001)return notice('战场协议已更新，请刷新页面',true)
    notice('正在重新连接战场…',true)
    setTimeout(connect,1500)
  }
}
function bind(){
  ranks=bindRanks(ui,send)
  studio=bindStudio(ui,send,notice)
  for(const kind of STOCK){
    const row=document.createElement('div')
    row.innerHTML='<small>'+LABELS[kind]+'</small><b>0</b><span>+0</span>'
    ui('stock').append(row)
  }
  for(const [kind,color] of Object.entries(colors)){
    const row=document.createElement('span')
    row.innerHTML='<i style="background:'+color+'"></i>'+names[kind]
    ui('swatches').append(row)
  }
  for(const [kind,spec] of Object.entries({...BLUEPRINT,...STATS})){
    if(!spec.cost)continue
    const line=document.createElement('p')
    line.textContent=TITLES[kind]+' '+kind+' · '+Object.entries(spec.cost).map(([key,amount])=>amount+LABELS[key]).join(' ')+(spec.trains?' · '+spec.trains.map(key=>TITLES[key]).join('、'):'')
    ui('catalog').append(line)
  }
  ui('resources').onclick=()=>{
    hover=null
    const layer=scene.influence
    layer.resources=!layer.resources
    ui('resources').setAttribute('aria-pressed',String(layer.resources))
    ui('legend').hidden=!layer.resources
  }
  ui('players').onchange=event=>choose(Number(event.target.value))
  ui('join').onclick=()=>{
    selectedId=null
    if(own)choose(own)
    else ui('identity').showModal()
  }
  for(const flag of FLAGS){
    const choice=document.createElement('label')
    const input=document.createElement('input')
    input.type='radio'
    input.name='flag'
    input.required=true
    input.value=flag.name
    const symbol=document.createElement('b')
    symbol.textContent=flag.name.at(-1)
    choice.style.setProperty('--tint',flag.color)
    choice.append(input,symbol,flag.name)
    ui('flags').append(choice)
  }
  ui('cancel').onclick=()=>ui('identity').close()
  ui('identity').oncancel=event=>{if(ui('joinForm').inert)event.preventDefault()}
  ui('joinFile').onchange=async event=>{
    const picker=event.currentTarget
    const file=picker.files[0]
    openingStrategy=null
    mark(ui('joinFileName'),file?.name??'选择文件或拖到这里')
    joinStatus(file?'正在读取文件…':'')
    if(!file)return
    try{
      const strategy=await readStrategy(file)
      if(picker.files[0]!==file)return
      openingStrategy=strategy
      joinStatus()
    }catch(error){
      if(picker.files[0]!==file)return
      picker.value=''
      mark(ui('joinFileName'),'重新选择文件或拖到这里')
      joinStatus(error.message)
    }
  }
  ui('joinForm').onsubmit=event=>{
    event.preventDefault()
    if(event.currentTarget.inert||!openingStrategy)return
    const flag=new FormData(event.currentTarget).get('flag')
    if(!send('join',{name:ui('nickname').value,flag,...openingStrategy}))return joinStatus('正在连接服务器，请稍后重试')
    joinStatus('',true)
  }
  ui('influence').onclick=()=>{
    hover=null
    const layer=scene.influence
    layer.visible=!layer.visible
    ui('influence').setAttribute('aria-pressed',String(layer.visible))
  }
  ui('all').onclick=()=>own?scene.reset():choose(0)
  ui('battle').onclick=()=>{if(stats?.battle){selectedId=null;scene.go(stats.battle,61)}}
  ui('more').onclick=()=>scene.zoom(.72)
  ui('less').onclick=()=>scene.zoom(1.38)
  canvas.oncontextmenu=event=>event.preventDefault()
  canvas.onwheel=event=>{event.preventDefault();hover=null;scene.zoom(Math.exp(event.deltaY*.0013),event.clientX,event.clientY)}
  let drag
  canvas.onpointerdown=event=>{
    if(event.button!==0)return
    hover=null
    drag={left:event.clientX,top:event.clientY,distance:0,anchor:scene.screen(event.clientX,event.clientY)}
    canvas.setPointerCapture(event.pointerId)
  }
  canvas.onpointermove=event=>{
    if(!drag){
      hover=scene.pick(event.clientX,event.clientY)
      return
    }
    const deltaX=event.clientX-drag.left,deltaY=event.clientY-drag.top
    drag.distance+=Math.abs(deltaX)+Math.abs(deltaY)
    scene.pan(drag.anchor,event.clientX,event.clientY)
    drag.left=event.clientX;drag.top=event.clientY
  }
  canvas.onpointerleave=()=>hover=null
  canvas.onpointercancel=()=>drag=null
  canvas.onpointerup=event=>{
    if(drag&&drag.distance<5){
      const item=scene.pick(event.clientX,event.clientY)
      hover=null
      selectedId=item?.id&&item.owner?item.id:null
      if(item?.owner&&!own)send('select',{id:item.owner})
      if(item&&scene.span>155)scene.go(item,82)
    }
    drag=null
  }
  addEventListener('keydown',event=>{
    if(ui('copyHelp').open||ui('identity').open||ui('career').open)return
    if(event.key==='Escape')ui('studio').hidden=true
    if(!ui('studio').hidden||event.target.matches('button,input,select,textarea'))return
    if(event.code==='Space'){event.preventDefault();ui('all').click()}
  })
}

function draw(now){
  const selected=selectedId===null?null:scene.entities.find(item=>item?.id===selectedId)
  scene.render(now,selected)
  minimap.draw()
  const item=hover??selected
  ui('inspect').hidden=!item
  if(item){
    if(item.owner&&item.kind!=='tile'){
      mark(ui('object'),players[item.owner]?.[1]+' · '+TITLES[item.kind])
      const spec=STATS[item.kind]??BLUEPRINT[item.kind]
      const detail=stats?.focus?.details.find(row=>row[0]===item.id)
      const zone=detail&&stats.focus.power.zones[detail[2]]
      const status=item.flags&1?'施工中':item.flags&64?'失控，可接管':item.flags&32?'断供':item.flags&8?'缺电':item.flags&2?'训练中':spec.resource?(item.flags&4?'生产中':'等待工人'):''
      mark(ui('description'),['耐久 '+item.hp+'/'+spec.hp,status,spec.resource&&detail?'潜在产量 '+(detail[1]??0)+LABELS[spec.resource]+'/5秒':'',zone?'区域供需 '+zone.supply+'/'+zone.demand:'',Math.round(item.x)+' / '+Math.round(item.z)].filter(Boolean).join(' · '))
    }else if(!item.owner&&BLUEPRINT[item.kind]){
      mark(ui('object'),'无主废墟 · '+TITLES[item.kind])
      mark(ui('description'),'工程兵可接管 · 耐久 '+item.hp)
    }else if(item.kind==='tile'){
      const index=tile(item),owner=scene.influence.owners[index]
      mark(ui('object'),names[terrain[index]]+' · '+(players[Math.abs(owner)]?.[1]??'中立'))
      mark(ui('description'),(owner<0?'断供 · ':'')+'坐标 '+Math.round(item.x)+' / '+Math.round(item.z))
    }else{
      mark(ui('object'),(item.rich?'富铁矿 · 16':'铁矿 · 4')+' 铁 / 5 秒')
      mark(ui('description'),'坐标 '+Math.round(item.x)+' / '+Math.round(item.z))
    }
  }
  frames++
  const duration=now-since
  if(duration>=1000){
    traffic+=bytes+sent
    const speed=amount=>(amount*1000/duration/1024).toFixed(2)
    const usage=traffic>1048576?(traffic/1048576).toFixed(2)+' MiB':(traffic/1024).toFixed(1)+' KiB'
    mark(ui('telemetry'),Math.round(frames*1000/duration)+' FPS · ↓ '+speed(bytes)+' ↑ '+speed(sent)+' KiB/s · 合计 '+usage)
    ui('telemetry').title='当前页面的 WebSocket 消息体流量，箭头分别表示下行与上行'
    frames=bytes=sent=0
    since=now
  }
  requestAnimationFrame(draw)
}

try{
  scene=new Scene(canvas)
  minimap=new Minimap(ui('minimap'),scene)
  bind()
  connect()
  requestAnimationFrame(draw)
}catch(error){notice('无法启动 · '+error.message,true);console.error(error)}
