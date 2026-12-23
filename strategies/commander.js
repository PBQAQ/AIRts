function tick(state) {
  const style = 0
  const {tick,army,spawn,buildings,units,enemies,population,sites,frontier,food,wood,stone,ore,coin,power,threats}=state
  const memory=state.memory||{}
  const plan={train:[],groups:[],memory}
  if(state.exile){
    if(sites.length)plan.build={kind:'town',x:sites[0].x,z:sites[0].z}
    return plan
  }
  const count=kind=>buildings.filter(item=>item.kind===kind).length
  const distance=(first,last)=>Math.hypot(first.x-last.x,first.z-last.z)
  const home=buildings.find(item=>item.kind==='hq'||item.kind==='town')||spawn
  const best=(list,score)=>list.reduce((winner,item)=>!winner||score(item)>score(winner)?item:winner,null)
  const mine=state.mines.find(item=>item.rich)
  const deposit=mine||state.mines[0]||home
  const crew=units.filter(unit=>unit.kind==='worker')
  const armed=units.filter(unit=>unit.kind!=='worker')
  const fields=buildings.filter(item=>item.output&&item.kind!=='watermill')
  const project=buildings.some(item=>item.left)
  const target=enemies.find(item=>item.kind==='hq')||enemies.find(item=>item.kind==='town')||enemies[0]
  if(target)memory.enemy={x:target.x,z:target.z,until:tick+380}
  if(memory.enemy&&memory.enemy.until<tick)delete memory.enemy
  const front=memory.enemy||deposit
  if(!project&&crew.length){
    const place=(kind,score,list=sites)=>{
      if(plan.build)return
      const point=best(list,score)
      if(point)plan.build={kind,x:point.x,z:point.z}
    }
    const economic=kind=>place(kind,point=>10*point[kind]-distance(point,crew[0])*.18,sites.filter(point=>point[kind]))
    const core=kind=>place(kind,point=>-distance(point,home))
    const forward=kind=>place(kind,point=>-distance(point,front))
    const expand=()=>place('outpost',point=>-distance(point,deposit),frontier)
    const farmland=()=>economic(sites.some(point=>point.farm)?'farm':'fish')
    if(!count('lumber'))economic('lumber')
    if(!count('farm')&&!count('fish'))farmland()
    if(!count('barracks'))core('barracks')
    if(!count('quarry'))economic('quarry')
    if(!count('depot'))economic('depot')
    if(!count('outpost')&&style===3)expand()
    if(!count('tower')&&stone>=8)forward('tower')
    if(!count('range')&&style!==4)core('range')
    if(population.capacity-population.used<=3&&population.capacity<76){
      core(stone>=16&&coin>=24?'court':stone>=4?'house':'hut')
    }
    if((state.flow.food<0||food<35)&&fields.length<17)farmland()
    if(!count('outpost'))expand()
    if(!count('stable')&&stone>=6&&(style===4||armed.length>=5))core('stable')
    if(power.low||!count('mill'))place('mill',point=>(point.land==='hill'?14:0)-distance(point,buildings.find(item=>item.offline)||home))
    if(!count('arsenal')&&stone>=12)core('arsenal')
    if(!count('range'))core('range')
    if(count('depot')<2&&mine)economic('depot')
    if(count('lumber')<2&&wood<60)economic('lumber')
    if(!count('fort')&&stone>=36&&ore>=12)forward('fort')
    if(style===2&&count('stonewall')<2&&stone>=14)forward('stonewall')
    if(style===2&&!count('gate')&&stone>=6)forward('gate')
    if(!count('ballista')&&stone>=20&&ore>=16)forward('ballista')
    if(style===3&&!count('town')&&wood>=65&&coin>=65&&stone>=24)forward('town')
    if(count('outpost')<(style===3?8:4)&&wood>=22)expand()
    if(armed.length>=12&&count('barracks')<2&&wood>=36)core('barracks')
    if(wood>70&&count('tower')<3&&stone>=12)forward('tower')
  }
  if(crew.length<Math.min(19,Math.max(4,fields.length+1)))plan.train.push('worker')
  if(coin>=9&&state.hunger===0){
    if(army.siege<1+Math.floor(armed.length/10)&&ore>=14&&wood>=15&&armed.length>=4)plan.train.push('siege')
    if(style===4||army.rider<3)plan.train.push('rider')
    if(army.engineer<1&&armed.length>=5)plan.train.push('engineer')
    if(style===1||army.archer<army.guard)plan.train.push(ore>=8&&army.crossbow<army.archer?'crossbow':'archer')
    plan.train.push(army.heavy<army.guard/2&&ore>=9?'heavy':army.pike<army.guard/2?'pike':'guard')
    if(wood>=40)plan.train.push('guard','archer')
  }
  const order=(list,mode,point)=>{if(list.length&&point)plan.groups.push({ids:list.map(unit=>unit.id),mode,x:point.x,z:point.z,target:point.id})}
  const pickScout=()=>state.scout[(state.id*7+Math.floor(tick/190)*11)%state.scout.length]
  if(!memory.patrol||tick%190===0)memory.patrol=pickScout()
  const raid=enemies.find(item=>['farm','mill','depot','worker'].includes(item.kind))
  const cavalry=armed.filter(unit=>unit.kind==='rider')
  const engineers=armed.filter(unit=>unit.kind==='engineer')
  const abandoned=enemies.find(item=>item.abandoned)
  const main=armed.filter(unit=>!['rider','engineer'].includes(unit.kind))
  const defense=buildings.find(item=>item.kind==='tower')||home
  const force=style===4?4:style===2?10:7
  if(threats>=3){
    order(main,'attack',best(enemies,item=>-distance(item,home)))
  }else{
    const reserve=main.length>=force?(style===2?4:2):Math.max(0,main.length-1)
    order(main.slice(0,reserve),'hold',defense)
    const column=main.slice(reserve)
    const destination=target||memory.enemy||memory.patrol
    order(column.filter(item=>item.kind!=='siege'),'attack',destination)
    order(column.filter(item=>item.kind==='siege'),'attack',enemies.find(item=>['tower','fort','wall','hq'].includes(item.kind))||destination)
  }
  order(cavalry,'raid',raid||target||memory.patrol)
  order(engineers,abandoned?'capture':'repair',abandoned||{x:defense.x,z:defense.z})
  return plan
}
