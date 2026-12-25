import {refugeSites} from './dynasty.js'
import {BLUEPRINT,STATS,TITLES,STOCK,LABELS,LIMIT,CYCLE,square} from '../common.js'
import {centers,terrain,tile,occupied} from '../atlas.js'
import {harvestStage} from './domain.js'
import {coreDelay} from './nations.js'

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
  let defenses=0
  for(const item of team.buildings){
    if(!item.connected||item.left)continue
    if(item.kind==='town')cost+=2
    if(BLUEPRINT[item.kind].damage||BLUEPRINT[item.kind].barrier||item.kind==='stakes')defenses++
    if(!BLUEPRINT[item.kind].reach||BLUEPRINT[item.kind].root)continue
    const distance=Math.sqrt(Math.min(...roots.map(root=>square(item,root))))
    cost+=Math.max(0,distance-48)/72
    frontier.push({item,distance})
  }
  const extra=Math.max(0,defenses-4)
  team.defenseCost=Math.ceil(extra/3)+Math.floor(extra/12)
  team.maintenance=Math.floor(cost)+team.defenseCost
  return frontier
}
function starve(world,team,deficit,upkeep){
  team.starved=0
  if(deficit<=0)return
  const troops=team.units.filter(unit=>unit.kind!=='worker'&&unit.kind!=='engineer')
  if(!troops.length)return
  const losses=Math.ceil(troops.length*deficit/(10*upkeep))
  troops.sort((first,last)=>first.hp/STATS[first.kind].hp-last.hp/STATS[last.kind].hp)
  for(const unit of troops.slice(0,losses))unit.hp=0
  team.units=team.units.filter(unit=>unit.hp)
  team.population-=losses
  team.starved=losses
  world.stats.starved+=losses
  if(team.hunger===1||team.hunger%12===0)world.record(team,'缺粮 '+deficit+'，饿死 '+losses+' 名士兵')
}
export function regenerate(world){
  if((world.tick+1)%(CYCLE*12))return
  let changed=false
  for(const key in world.wear){
    if(!world.harvested.has(Number(key))){
      world.wear[key]=Math.max(0,world.wear[key]-12)
      if(!world.wear[key])delete world.wear[key]
      changed=true
    }
  }
  world.harvested.clear()
  if(changed){
    for(const team of world.teams)delete team.siteCache
    world.dirty=true
  }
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
      for(const key of world.domain.sources.get(item)??[]){
        const count=world.wear[key]??0
        world.wear[key]=count+1
        world.harvested.add(key)
        if((count+1)%(world.v4?15:harvestStage)===0){
          team.siteCache=null
          if(world.v4)world.revision++
        }
      }
    }
  }
  for(const point of world.front.points){
    if(point.owner!==team.id||point.contested)continue
    gross.food+=18
    gross.ore+=6
  }
  team.harvested+=gross.food
  team.mined+=gross.ore
  world.stats.food+=gross.food
  world.stats.ore+=gross.ore
  team.flow={...gross,food:gross.food-upkeep,coin:income-wages-team.maintenance}
  for(const key of STOCK)team[key]=Math.min(key==='food'?storage:9999,team[key]+team.flow[key])
  team.hunger=team.food<0?team.hunger+1:0
  starve(world,team,-team.food,upkeep)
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
  if(team.buildings.filter(item=>item.left).length>=(world.v4?3:1))return '工地尚未完工'
  if(!world.domain.legal(team,point))return '需要连通领土，只有哨站可向相邻中立地扩张'
  if(world.buildings.some(item=>tile(item)===tile(point))||world.mines.some(mine=>tile(mine)===tile(point)))return '地块已占用'
  if((spec.resource||point.kind==='watermill')&&!world.domain.yieldAt(world,team,point))return '没有可利用的资源地块'
  const missing=Object.keys(spec.cost).find(key=>team[key]<spec.cost[key])
  return missing?LABELS[missing]+'不足':''
}

function chooseSite(world,team,goals){
  if(team.buildings.length>=256||!world.v4&&team.buildings.some(item=>item.left))return
  const counts=Object.create(null)
  for(const item of team.buildings)counts[item.kind]=(counts[item.kind]??0)+1
  for(const {kind,count} of goals){
    const spec=BLUEPRINT[kind]
    if((counts[kind]??0)>=count||!affordable(team,spec.cost))continue
    if(team.exileUntil){
      if(kind!=='town')continue
      const site=refugeSites(world,team)[0]
      if(site)return {kind,x:site.x,z:site.z}
      return
    }
    const {sites,frontier}=world.sites(team)
    const options=kind==='outpost'?frontier:sites
    let best,score=-Infinity
    for(const site of options){
      const yieldAtSite=site[kind]??0
      if((spec.resource||kind==='watermill')&&!yieldAtSite)continue
      const outward=world.v4&&(kind==='town'||kind==='outpost')
      const value=yieldAtSite*1e7+(outward?1:-1)*square(site,team.spawn)
      if(value>score){best=site;score=value}
    }
    if(best)return {kind,x:best.x,z:best.z}
  }
}
function expansion(world,team,plan){
  const fixed=plan.goals??[]
  const build=chooseSite(world,team,fixed)
  if(build||!plan.expand?.length)return build
  const counts=new Map()
  for(const item of team.buildings)counts.set(item.kind,(counts.get(item.kind)??0)+1)
  for(const {kind} of fixed)counts.set(kind,Math.max(0,(counts.get(kind)??0)-1))
  const goals=[]
  for(const kind of plan.expand){
    if(!goals.some(goal=>goal.kind===kind))goals.push({kind,count:Infinity})
  }
  const rank=({kind})=>{
    const slots=plan.expand.flatMap((entry,index)=>entry===kind?[index]:[])
    const total=counts.get(kind)??0
    return Math.floor(total/slots.length)*plan.expand.length+slots[total%slots.length]
  }
  goals.sort((first,last)=>rank(first)-rank(last))
  return chooseSite(world,team,goals)
}
function construct(world,team,plan){
  const pending=team.buildings.filter(item=>item.left)
  const slots=world.v4&&plan.expand?.length?3:1
  let build
  if(pending.length<slots){
    if(world.v4){
      const builders=team.units.filter(unit=>unit.kind==='worker'||unit.kind==='engineer').length
      if(pending.length<Math.max(1,builders-1))build=expansion(world,team,plan)
    }else build=plan.goals?chooseSite(world,team,plan.goals):plan.build
  }
  if(build){
    const point={...centers[tile(build)],kind:build.kind}
    team.last=occupied(build)?validateSite(world,team,point):'不在陆地范围'
    if(!team.last){
      const spec=BLUEPRINT[point.kind]
      const project={id:world.next++,owner:team.id,...point,hp:spec.hp,left:spec.build,queue:0,ready:0}
      spend(team,spec.cost)
      team.buildings.push(project)
      pending.push(project)
      world.buildings.push(project)
      world.occupiedSites?.add(tile(project))
      team.siteCache=null
    }
  }
  for(const site of pending)constructSite(world,team,site)
}
function constructSite(world,team,site){
  if(!world.domain.legal(team,site)){
    site.stalled=(site.stalled??0)+1
    if(site.stalled>=50){site.hp=0;world.record(team,'失去施工地，撤销工地')}
    return
  }
  site.stalled=0
  const crew=team.units.filter(unit=>unit.task!==3&&['worker','engineer'].includes(unit.kind))
  const builder=crew.find(unit=>unit.id===site.builder)??crew.sort((first,last)=>square(site,first)-square(site,last))[0]
  if(!builder)return
  site.builder=builder.id
  builder.task=3
  if(square(builder,site)>9)world.routes.move(builder,site,STATS[builder.kind].speed/10)
  else{
    site.left=Math.max(0,site.left-(builder.kind==='engineer'?2:1))
    if(!site.left){
      if(site.kind==='town')site.coreAt=world.tick+coreDelay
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
  if(world.v4&&(team.hunger||team.food<48))needs.sort((first,last)=>
    Number(BLUEPRINT[last.kind].resource==='food')-Number(BLUEPRINT[first.kind].resource==='food'))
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
  let workers=0
  if(world.v4||plan.workers!==undefined){
    for(const unit of team.units)if(unit.kind==='worker')workers++
    for(const item of team.buildings)if(item.training==='worker')workers++
  }
  const jobs=world.v4?team.buildings.filter(item=>item.connected&&item.output&&BLUEPRINT[item.kind].resource).length:0
  const workerLimit=world.v4?Math.min(plan.workers??LIMIT,jobs+3):plan.workers
  for(const kind of plan.train??[]){
    if(kind==='worker'&&workers>=workerLimit)continue
    const spec=STATS[kind]
    if(world.v4&&kind!=='worker'&&plan.expand?.length&&
      (team.wood-(spec.cost.wood??0)<16||team.coin-spec.cost.coin<team.maintenance+8))continue
    if(!free||team.hunger||team.debt||!affordable(team,spec.cost))continue
    const producer=team.buildings.find(item=>!item.left&&item.connected&&!item.queue&&BLUEPRINT[item.kind].trains?.includes(kind))
    if(!producer)continue
    spend(team,spec.cost)
    free--
    producer.queue=spec.train
    producer.training=kind
    if(kind==='worker')workers++
  }
  for(const item of team.buildings){
    if(!item.queue||!item.connected||team.hunger||team.debt||(item.offline&&world.tick%2))continue
    item.queue=Math.max(0,item.queue-(world.order==='draft'&&item.training!=='worker'?2:1))
    if(!item.queue){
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
