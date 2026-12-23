import {JS_MAX_BYTES,WASM_MAX_BYTES} from '../common.js'
import {strategyPrompt} from './prompt.js'

export async function readStrategy(file){
  const extension=file.name.split('.').pop().toLowerCase()
  if(!file.name.includes('.')||!['js','wasm'].includes(extension))throw Error('请选择 .js 或 .wasm 文件')
  if(!file.size)throw Error('文件是空的，请重新选择')
  if(extension==='js'&&file.size>JS_MAX_BYTES)throw Error('JavaScript 文件不能超过 16 KiB')
  if(extension==='wasm'&&file.size>WASM_MAX_BYTES)throw Error('WASM 文件不能超过 1 MiB')
  const buffer=await file.arrayBuffer()
  if(extension==='js'){
    let code
    try{code=new TextDecoder('utf-8',{fatal:true}).decode(buffer)}
    catch{throw Error('请将 .js 文件保存为 UTF-8 编码')}
    if(!code.trim())throw Error('文件中没有策略代码')
    if(code.trimStart().startsWith('```'))throw Error('请只保存代码，去掉 AI 回复中的 Markdown 代码围栏')
    return {kind:'js',code}
  }
  if(buffer.byteLength<8||new DataView(buffer).getUint32(0,true)!==0x6d736100)throw Error('请选择有效的 .wasm 文件')
  const bytes=new Uint8Array(buffer)
  let chars=''
  for(let offset=0;offset<bytes.length;offset+=8192)chars+=String.fromCharCode(...bytes.subarray(offset,offset+8192))
  return {kind:'wasm',binary:btoa(chars)}
}

export function bindStudio(ui,send,notice){
  const panel=ui('studio'),picker=ui('file'),drop=ui('chooseFile'),feedback=ui('feedback')
  const emptyName=ui('fileName').textContent,limits=ui('fileSize').textContent
  let owner,selected,candidate,busy=false,canUndo=false

  async function copy(button,preference){
    const prompt=strategyPrompt(preference)
    try{
      await navigator.clipboard.writeText(prompt)
      button.textContent='已复制，去和 AI 聊聊打法'
      clearTimeout(button.resetTimer)
      button.resetTimer=setTimeout(()=>button.textContent='复制 AI 提示词',2600)
    }catch{
      const text=ui('promptText')
      text.value=prompt
      ui('copyHelp').showModal()
      text.focus()
      text.select()
    }
  }
  ui('guideCopy').onclick=event=>copy(event.currentTarget,'')
  ui('joinCopy').onclick=event=>copy(event.currentTarget,'')
  ui('copyPrompt').onclick=event=>copy(event.currentTarget,ui('request').value.trim())
  ui('edit').onclick=()=>{if(owner)panel.hidden=false}
  ui('close').onclick=()=>panel.hidden=true

  function controls(){
    drop.disabled=busy
    ui('try').disabled=ui('publish').disabled=busy||!candidate
    ui('undo').disabled=busy||!canUndo
  }
  function clearFile(){
    selected=candidate=null
    picker.value=''
    drop.classList.remove('ready','dragging')
    ui('fileName').textContent=emptyName
    ui('fileSize').textContent=limits
    feedback.textContent=''
    controls()
  }
  async function choose(files){
    if(!owner||busy||!files.length)return
    const file=files[0]
    const count=files.length
    clearFile()
    if(count!==1){feedback.textContent='请一次选择一个策略文件';return}
    selected=file
    feedback.textContent='正在读取文件…'
    try{
      const program=await readStrategy(file)
      if(selected!==file)return
      candidate=program
      drop.classList.add('ready')
      ui('fileName').textContent=file.name
      ui('fileSize').textContent=(file.size<1024?file.size+' B':(file.size/1024).toFixed(1)+' KiB')+' · 点击更换文件'
      feedback.textContent=''
      controls()
    }catch(error){
      if(selected===file)feedback.textContent=error.message
    }
  }
  drop.onclick=()=>picker.click()
  picker.onchange=()=>choose(picker.files)
  drop.ondragover=event=>{event.preventDefault();if(!busy)drop.classList.add('dragging')}
  drop.ondragleave=()=>drop.classList.remove('dragging')
  drop.ondrop=event=>{
    event.preventDefault()
    drop.classList.remove('dragging')
    choose(event.dataTransfer.files)
  }

  function submit(type){
    if(!owner||busy||(type==='undo'?!canUndo:!candidate))return
    if(!send(type,{id:owner,...(type==='undo'?{}:candidate)})){
      feedback.textContent='正在重连战场，请稍后重试'
      return
    }
    busy=true
    controls()
    feedback.textContent=type==='undo'?'正在回滚…':'正在验证策略…'
  }
  ui('try').onclick=()=>submit('preview')
  ui('publish').onclick=()=>submit('publish')
  ui('undo').onclick=()=>submit('undo')

  return {
    setOwner(id){
      if(owner===id)return
      owner=id
      busy=canUndo=false
      ui('edit').hidden=!owner
      panel.hidden=true
      ui('request').value=''
      ui('current').textContent=''
      clearFile()
    },
    update(team){
      if(team.id!==owner)return
      canUndo=team.undo
      controls()
      ui('current').textContent=team.kind?(team.eliminated?team.waiting!=null?'候补中':'等待下一纪元':'运行中')+' · '+team.kind.toUpperCase()+' · v'+team.version:'尚未发布策略'
    },
    feedback(message){
      busy=false
      if(message.published){
        clearFile()
        panel.hidden=true
      }else{
        feedback.textContent=message.text
        controls()
      }
      if(panel.hidden)notice(message.text)
    }
  }
}
