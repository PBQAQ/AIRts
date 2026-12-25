import {FrameReader,PROTOCOL} from '../replication.js'

export function startMultiplayer(applyFrame,receive,notice,clearScene){
  const storage='airts.multiplayer.v4'
  const element=id=>document.getElementById(id)
  const address=new URL('/live',location.href)
  address.protocol=location.protocol==='https:'?'wss:':'ws:'
  let socket,identity=null,selected=0,closing=false
  try{identity=localStorage.getItem(storage)}catch{element('storageHint').hidden=false}
  function send(type,payload={}){
    if(socket?.readyState!==WebSocket.OPEN)return false
    socket.send(JSON.stringify({type,...payload}))
    return true
  }
  function connect(){
    if(closing)return
    const connection=socket=new WebSocket(address)
    let reader=new FrameReader(),recovering=false,watchdog
    function alive(){
      clearTimeout(watchdog)
      watchdog=setTimeout(()=>connection.close(),12000)
    }
    connection.binaryType='arraybuffer'
    connection.onopen=()=>{
      alive()
      send('hello',{protocol:PROTOCOL,clientVersion:document.documentElement.dataset.clientVersion,key:identity,focus:selected})
    }
    connection.onmessage=event=>{
      if(socket!==connection)return
      alive()
      if(typeof event.data==='string'){
        const message=JSON.parse(event.data)
        if(message.type==='welcome'){
          identity=message.key
          try{localStorage.setItem(storage,identity)}catch{element('storageWarning').hidden=false}
        }
        receive(message)
        return
      }
      let frame
      try{frame=reader.decode(event.data)}
      catch(error){
        if(!recovering){
          recovering=true
          reader=new FrameReader()
          notice('正在重新同步战场',true)
          send('resync')
        }
        return
      }
      recovering=false
      if(frame.focus)selected=frame.focus.id
      document.body.dataset.tick=frame.tick
      applyFrame(frame)
    }
    connection.onclose=event=>{
      clearTimeout(watchdog)
      if(closing||socket!==connection)return
      if(element('joinForm').disabled)receive({type:'joinError',text:'连接已断开，请重新加入'})
      clearScene()
      if(event.code===4001){
        element('status').textContent='客户端版本已更新'
        element('updateHint').textContent='本机服务器已更新，请刷新后重新连接。'
        const refresh=element('updateAction')
        refresh.textContent='刷新页面'
        refresh.onclick=()=>location.reload()
        element('update').showModal()
        return
      }
      element('status').textContent='等待服务器'
      notice('连接中断，正在重连',true)
      setTimeout(connect,1500)
    }
  }
  addEventListener('pagehide',()=>{closing=true;socket?.close()})
  addEventListener('pageshow',event=>{if(event.persisted){closing=false;connect()}})
  clearScene()
  connect()
  return send
}
