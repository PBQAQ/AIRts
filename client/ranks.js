import {flagColor,STEP} from '../common.js'

export function eraClock({era,ends,tick,leader,victory,restarting}){
  const early=leader&&victory<ends&&!restarting
  const seconds=Math.ceil(Math.max(0,(early?victory:ends)-tick)*STEP/1000)
  const label=restarting?'重启':early?'统一':'剩余'
  return '第 '+era+' 纪元 · '+label+' '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')
}

function duration(ticks){
  const seconds=Math.ceil(Math.max(0,ticks)*STEP/1000)
  const hours=Math.floor(seconds/3600)
  const minutes=Math.floor(seconds/60)%60
  return (hours?hours+'时':'')+(minutes?minutes+'分':'')+seconds%60+'秒'
}

export function bindRanks(ui,send){
  const panel=ui('career')
  const tabs=Array.from(ui('rankTabs').children)
  let view='all',data,interval
  function row(parent,values,header=false){
    const line=parent.insertRow()
    for(const value of values){
      const cell=document.createElement(header?'th':'td')
      cell.textContent=typeof value==='number'?value.toLocaleString():value
      line.append(cell)
    }
    return line
  }
  function render(){
    if(!data)return
    const {overall,current,results,history,own}=data
    const header=ui('rankHead'),body=ui('rankBody')
    header.replaceChildren()
    body.replaceChildren()
    let summary,hint,empty='暂无参战记录'
    if(view==='results'){
      summary='历届战果 · 最近 50 局'
      row(header,['纪元','胜者','结局','用时','总分','连通','峰值','击杀','策略'],true)
      for(const result of results)row(body,[result.era,result.winner??'—',result.reason??(result.winner?'一统天下':'限时结束'),
        duration(result.duration),result.score??'—',result.linked??'—',result.peak||'—',result.kills??'—',result.version?'v'+result.version:'—'])
      hint='最后存活的一方获胜。连续 30 分钟控制 80% 可通行土地也可提前统一。满 1 小时按总分、连通领土、峰值、击杀依次判胜。'
      empty='首个纪元尚未结束'
    }else if(view==='history'){
      summary='我的历代战绩 · 最近 30 代'
      row(header,['世代','结局','纪元','存续','峰值','击杀','策略'],true)
      for(const life of history)row(body,[life.life,life.reason,life.era,duration(life.duration),life.peak,life.kills,'v'+life.version])
      hint='每一代在灭亡、离线退场或纪元结束时记入。复国成功会延续当前世代。'
      empty=own?'尚无结束的世代':'加入战局后可查看个人记录'
    }else{
      const all=view==='all'
      const byId=new Map(overall.map(entry=>[entry.id,entry]))
      const entries=all?overall:current.map(id=>byId.get(id))
      const rank=entries.findIndex(entry=>entry.id===own)+1
      summary=entries.length+' 方参战'+(own?(rank?'　我的排名 · 第 '+rank+' 名':'　等待参战'):'')
      row(header,all?['排名','玩家','胜场','局数','峰值和','最高','击杀']:['排名','玩家','状态','总分','据点','灭敌势力','连通','峰值','击杀'],true)
      entries.forEach((entry,index)=>{
        const line=row(body,[index+1,entry.name+(entry.id===own?' · 我':''),
          ...(all?[entry.wins,entry.games,entry.total,entry.best,entry.allKills]:[entry.status,entry.score,entry.points,entry.conquests,entry.linked,entry.peak,entry.kills])])
        line.classList.toggle('mine',entry.id===own)
        line.classList.toggle('medal',index<3)
        const flag=document.createElement('i')
        flag.style.background=flagColor(entry.flag)
        flag.title=entry.flag
        line.cells[1].prepend(flag)
        if(entry.bot){
          const badge=document.createElement('small')
          badge.className='aiLabel'
          badge.textContent='AI'
          line.cells[1].append(badge)
        }
      })
      hint=all?'按胜场、历局连通领土峰值之和、总击杀依次排名。含本局。':
        '总分为连通格数加据点积分，每消灭一方另得 30 分。独占粮仓半径 18 内 10 秒后，每 5 秒得 18 粮、6 铁和 1 分。后半场积分翻倍。'
    }
    ui('rankSummary').textContent=summary
    ui('rankHint').textContent=hint
    ui('rankEmpty').hidden=!!body.rows.length
    ui('rankEmpty').textContent=empty
  }
  for(const tab of tabs)tab.onclick=()=>{
    view=tab.dataset.view
    for(const other of tabs)other.setAttribute('aria-pressed',String(tab===other))
    ui('rankScroll').scrollTo(0,0)
    render()
  }
  ui('ranks').onclick=()=>{
    panel.showModal()
    send('standings')
    interval=setInterval(()=>send('standings'),4000)
  }
  ui('rankClose').onclick=()=>panel.close()
  panel.onclose=()=>clearInterval(interval)
  return {
    receive(message){data=message;render()},
    update(stats,players){
      const {era,ends,leader,tick,victory}=stats
      ui('eraClock').textContent=eraClock(stats)+(leader&&victory<ends&&!stats.restarting?' · '+players[leader]?.[1]+' 即将统一':'')
      if(panel.open&&data&&era!==data.era)send('standings')
    }
  }
}
