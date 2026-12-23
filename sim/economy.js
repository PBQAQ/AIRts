import {BLUEPRINT,STATS,TITLES,STOCK,LABELS,LIMIT,CYCLE,square} from '../common.js'
import {centers,terrain,tile,occupied} from '../atlas.js'

const affordable=(team,cost)=>Object.keys(cost).every(key=>team[key]>=cost[key])
function spend(team,cost){
  for(const key in cost)team[key]-=cost[key]
}
export function census(team){
  let beds=0,tax=0,wages=0
  for(const item of team.buildings){
    const spec=BLUEPRINT[item.kind]
    if(!item.left&&item.connected&&spec.beds){beds+=spec.beds;tax+=spec.tax}
  }
  for(const unit of team.units)wages+=unit.kind==='worker'?0:STATS[unit.kind].wage??1
  const used=team.units.length+team.buildings.filter(item=>item.queue).length
  const capacity=Math.min(LIMIT,beds)
  team.population=Math.max(used,Math.min(team.population,capacity))
  const free=Math.max(0,Math.min(capacity,team.population)-used)
  const civilians=Math.max(0,team.population-team.units.filter(unit=>unit.kind!=='worker').length)
  const income=Math.floor(tax*civilians/Math.max(1,beds))
  const storage=36+capacity*4
  return {used,free,capacity,income,wages,storage,upkeep:Math.ceil(team.population/2)}
}
function administration(team){
  const roots=team.buildings.filter(item=>!item.left&&BLUEPRINT[item.kind].root)
  const frontier=[]
  let cost=Math.max(0,team.linked-60)/60
  for(const item of team.buildings){
    if(!item.connected||item.left)continue
    if(item.kind==='town')cost+=2
    if(!BLUEPRINT[item.kind].reach||BLUEPRINT[item.kind].root)continue
    const distance=Math.sqrt(Math.min(...roots.map(root=>square(item,root))))
    cost+=Math.max(0,distance-48)/72
    frontier.push({item,distance})
  }
  team.maintenance=Math.floor(cost)
  return frontier
}
function account(world,team){
  const gross={food:0,wood:0,stone:0,ore:0,coin:0}
  const {capacity,upkeep,income,wages,storage}=census(team)
  const frontier=administration(team)
  gross.coin=income
  for(const item of team.buildings){
    const resource=BLUEPRINT[item.kind].resource
    if(resource&&item.staffed&&item.connected&&item.output){
      gross[resource]+=team.hunger>=2?Math.ceil(item.output/2):item.output
    }
  }
  team.harvested+=gross.food
  team.mined+=gross.ore
  world.stats.food+=gross.food
  world.stats.ore+=gross.ore
  team.flow={...gross,food:gross.food-upkeep,coin:income-wages-team.maintenance}
  for(const key of STOCK)team[key]=Math.min(key==='food'?storage:9999,team[key]+team.flow[key])
  team.hunger=team.food<0?team.hunger+1:0
  team.debt=team.coin<0
  team.arrears=team.debt&&team.maintenance?team.arrears+1:0
  if(team.arrears>=6&&frontier.length){
    const {item}=frontier.sort((first,last)=>last.distance-first.distance)[0]
    team.buildings=team.buildings.filter(other=>other!==item)
    world.abandon(item)
    team.arrears=0
    world.record(team,'连续欠费，边疆的'+TITLES[item.kind]+'已失守')
  }
  team.food=Math.max(0,team.food)
  team.coin=Math.max(0,team.coin)
  if(!team.hunger&&team.population<capacity)team.population=Math.min(capacity,team.population+3)
  if(team.hunger===1)world.record(team,'缺粮，停止征兵与人口增长')
  if(team.hunger===2)world.record(team,'持续缺粮，采集产量减半')
}
export function validateSite(world,team,point){
  const spec=BLUEPRINT[point.kind]
  if(!spec?.cost||!occupied(point)||terrain[tile(point)]==='bridge')return '地形不可建设'
  if(!team.units.some(unit=>['worker','engineer'].includes(unit.kind)))return '没有施工人员'
  if(team.buildings.length>=256)return '已达建筑安全上限'
  if(team.buildings.some(item=>item.left))return '工地尚未完工'
  if(!world.domain.legal(team,point))return '需要连通领土，只有哨站可向相邻中立地扩张'
  if(world.buildings.some(item=>tile(item)===tile(point))||world.mines.some(mine=>tile(mine)===tile(point)))return '地块已占用'
  if((spec.resource||point.kind==='watermill')&&!world.domain.yieldAt(world,team,point))return '没有可利用的资源地块'
  const missing=Object.keys(spec.cost).find(key=>team[key]<spec.cost[key])
  return missing?LABELS[missing]+'不足':''
}

function construct(world,team,plan){
  if(plan.build){
    const point={...centers[tile(plan.build)],kind:plan.build.kind}
    team.last=occupied(plan.build)?validateSite(world,team,point):'不在陆地范围'
    if(!team.last){
      const spec=BLUEPRINT[point.kind]
      const project={id:world.next++,owner:team.id,...point,hp:spec.hp,left:spec.build,queue:0,ready:0}
      spend(team,spec.cost)
      team.buildings.push(project)
      world.buildings.push(project)
      world.occupiedSites?.add(tile(project))
      team.siteCache=null
    }
  }
  const site=team.buildings.find(item=>item.left)
  if(!site)return
  if(!world.domain.legal(team,site)){
    site.stalled=(site.stalled??0)+1
    if(site.stalled>=50){site.hp=0;world.record(team,'失去施工地，撤销工地')}
    return
  }
  site.stalled=0
  const crew=team.units.filter(unit=>['worker','engineer'].includes(unit.kind))
  const builder=crew.find(unit=>unit.id===site.builder)??crew.sort((first,last)=>square(site,first)-square(site,last))[0]
  if(!builder)return
  site.builder=builder.id
  builder.task=3
  if(square(builder,site)>9)world.routes.move(builder,site,STATS[builder.kind].speed/10)
  else{
    site.left=Math.max(0,site.left-(builder.kind==='engineer'?2:1))
    if(!site.left){
      world.stats.built++
      world.dirty=true
      world.record(team,TITLES[site.kind]+' 完工')
    }
  }
}
function production(world,team,plan){
  const workers=team.units.filter(unit=>unit.kind==='worker'&&unit.task!==3)
  const available=new Set(workers)
  let farms=plan.farm??Infinity
  const needs=team.buildings.filter(item=>!item.left&&item.connected&&item.output&&BLUEPRINT[item.kind].resource)
  for(const item of team.buildings)if(item.staffed)item.staffed=false
  if(plan.jobs){
    const order=new Map(plan.jobs.map((id,index)=>[id,index]))
    needs.sort((first,last)=>(order.get(first.id)??Infinity)-(order.get(last.id)??Infinity))
  }
  if(plan.mine){
    const mine=world.mines[plan.mine-1]
    if(mine)needs.sort((first,last)=>Number(last.kind==='depot'&&square(last,mine)<=256)-Number(first.kind==='depot'&&square(first,mine)<=256))
  }
  for(const item of needs){
    if(item.kind==='farm'&&farms--<=0)continue
    let worker=workers.find(unit=>unit.job===item.id&&available.has(unit))
    if(!worker)for(const candidate of available)if(!worker||square(candidate,item)<square(worker,item))worker=candidate
    if(!worker)break
    available.delete(worker)
    worker.job=item.id
    worker.task=item.kind==='farm'?6:1
    if(square(worker,item)>10)world.routes.move(worker,item,.64)
    else item.staffed=true
  }
  if(world.tick%CYCLE===CYCLE-1)account(world,team)
}
function train(world,team,plan){
  let {free}=census(team)
  for(const kind of plan.train??[]){
    const spec=STATS[kind]
    if(!free||team.hunger||team.debt||!affordable(team,spec.cost))continue
    const producer=team.buildings.find(item=>!item.left&&item.connected&&!item.queue&&BLUEPRINT[item.kind].trains?.includes(kind))
    if(!producer)continue
    spend(team,spec.cost)
    free--
    producer.queue=spec.train
    producer.training=kind
  }
  for(const item of team.buildings){
    if(!item.queue||!item.connected||team.hunger||team.debt||(item.offline&&world.tick%2))continue
    if(--item.queue===0){
      world.recruit(team,item.training,item)
      world.stats.trained++
      team.trained++
      delete item.training
    }
  }
}
export function economy(world,team,plan){
  for(const unit of team.units)unit.task=0
  construct(world,team,plan)
  if(team.exileUntil)return
  production(world,team,plan)
  train(world,team,plan)
}
