import {centers,terrain,colors,isSpawnTarget,spawnRadius} from '../../atlas.js'
import {columns,rows,step,keyOf} from '../../land.js'
import {drawIslands} from './chart.js'

function label(key){
  const point=centers[key]
  return point?point.x+' / '+point.z+' 附近':'全图随机'
}

function drawMap(canvas,key){
  const context=canvas.getContext('2d')
  context.fillStyle='#123339'
  context.fillRect(0,0,canvas.width,canvas.height)
  const cell=canvas.width/columns
  for(const [index,land] of terrain.entries()){
    if(land==='sea')continue
    context.fillStyle=colors[land]
    context.fillRect(index%columns*cell,Math.floor(index/columns)*cell,cell,cell)
  }
  drawIslands(context)
  const point=centers[key]
  if(!point)return
  context.save()
  context.translate(point.x*cell/step,point.z*cell/step)
  context.beginPath()
  context.arc(0,0,spawnRadius*cell/step,0,Math.PI*2)
  context.fillStyle='#a9201899'
  context.fill()
  context.lineWidth=5
  context.strokeStyle='#421a12'
  context.stroke()
  context.lineWidth=2.5
  context.strokeStyle='#fff2bd'
  context.stroke()
  context.beginPath()
  context.arc(0,0,5,0,Math.PI*2)
  context.fillStyle='#bb3321'
  context.fill()
  context.stroke()
  context.restore()
}

export function bindSpawn(ui,send,notice){
  const dialog=ui('spawnPicker'),canvas=ui('spawnMap'),save=ui('saveSpawn')
  const selection=ui('spawnSelection'),random=ui('randomSpawn'),cancel=ui('cancelSpawn')
  let joining=null,owner=null,editing=false,draft=null
  function select(key){
    if(save.disabled)return
    if(key!==null&&!isSpawnTarget(key)){
      selection.textContent='请在陆地上选点，仍为'+label(draft)
      return
    }
    draft=key
    drawMap(canvas,key)
    selection.textContent=label(key)
    random.disabled=key===null
  }
  function open(edit){
    editing=edit
    save.disabled=cancel.disabled=false
    save.textContent=edit?'保存偏好':'确定'
    ui('spawnWhen').textContent=edit?'下次入场生效，当前大本营不会移动。':'加入后可在「我的部队」中随时修改。'
    select(edit?owner.spawnPreference:joining)
    dialog.showModal()
    canvas.focus()
  }
  ui('joinSpawn').onclick=()=>open(false)
  ui('editSpawn').onclick=()=>open(true)
  cancel.onclick=()=>dialog.close()
  dialog.oncancel=event=>{if(save.disabled)event.preventDefault()}
  random.onclick=()=>select(null)
  canvas.onclick=event=>{
    const bounds=canvas.getBoundingClientRect()
    select(keyOf((event.clientX-bounds.left)*columns*step/bounds.width,
      (event.clientY-bounds.top)*rows*step/bounds.height))
  }
  canvas.onkeydown=event=>{
    const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[event.key]
    if(!delta)return
    event.preventDefault()
    const next=(draft??keyOf(columns*step/2,rows*step/2))+delta
    if(isSpawnTarget(next))select(next)
  }
  save.onclick=()=>{
    if(!editing){
      joining=draft
      ui('joinSpawn').textContent=label(joining)+(joining===null?' · 选点':' · 修改')
      dialog.close()
    }else if(send('setSpawnPreference',{id:owner.id,spawnPreference:draft})){
      save.disabled=cancel.disabled=true
      selection.textContent='正在保存…'
    }else selection.textContent='连接中断，请重连后再试'
  }
  return {
    get preference(){return joining},
    update(team){
      owner=team
      ui('mySpawn').hidden=!owner
      if(owner){
        const text=label(owner.spawnPreference)+' · 修改'
        if(ui('editSpawn').textContent!==text)ui('editSpawn').textContent=text
      }else if(editing)dialog.close()
    },
    feedback(message){
      save.disabled=cancel.disabled=false
      if(message.error){
        selection.textContent=message.error
        return
      }
      if(!owner)return
      this.update({...owner,spawnPreference:message.spawnPreference})
      dialog.close()
      notice('出生地偏好已保存，下次入场生效')
    }
  }
}
