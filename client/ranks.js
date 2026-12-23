import {flagColor,STEP} from '../common.js'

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
      summary='历届统一者 · 最近 50 局'
      row(header,['纪元','统一者','用时','巅峰领土','策略'],true)
      for(const result of results)row(body,[result.era,result.winner??'限时结束',duration(result.duration),
        result.peak||'—',result.version?'v'+result.version:'—'])
      hint='连续 30 分钟控制 80% 可通行土地即可统一。每局最多 24 小时，到时仍未统一则无人获胜。'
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
      row(header,all?['排名','玩家','统一','局数','峰值和','最高','击杀']:['排名','玩家','状态','连通','峰值','击杀'],true)
      entries.forEach((entry,index)=>{
        const line=row(body,[index+1,entry.name+(entry.id===own?' · 我':''),
          ...(all?[entry.wins,entry.games,entry.total,entry.best,entry.allKills]:[entry.status,entry.linked,entry.peak,entry.kills])])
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
      hint=all?'按统一次数、历局连通领土峰值之和、总击杀依次排名。含本局，同一局多次起兵只计一次峰值。':
        '按当前连通格数、本局连通峰值、本局击杀依次排名。灭亡和重新起兵均保留本局战绩。'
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
      ui('eraClock').textContent='第 '+era+' 纪元 · '+(leader?players[leader]?.[1]+' 距统一 '+duration(victory-tick):'剩余 '+duration(ends-tick))
      if(panel.open&&data&&era!==data.era)send('standings')
    }
  }
}
