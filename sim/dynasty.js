import {BLUEPRINT,STOCK,square} from '../common.js'
import {centers,nearby,terrain,tile,walk} from '../atlas.js'
import {randomHome} from './terrain.js'
import {recordLife,rules} from './standings.js'

export function resetArmy(team,tick){
  Object.assign(team,{units:[],buildings:[],memory:{},failures:0,lastTick:null,last:'',
    food:0,wood:0,stone:0,ore:0,coin:0,population:0,hunger:0,debt:false,flow:{},
    harvested:0,mined:0,kills:0,trained:0,runs:0,eliminated:true,maintenance:0,
    exileUntil:0,shieldUntil:0,peak:0,born:tick,arrears:0})
  delete team.lastHitBy
  delete team.eliminatedBy
  delete team.destroyedAt
  delete team.waiting
}

export function deploy(world,team){
  const choice=randomHome(world,!team.round.entered)
  if(!choice)return false
  const {home,mine}=choice
  if(mine)world.mines.push({id:world.mines.length+1,...mine,rich:false})
  team.round.kills+=team.kills
  resetArmy(team,world.tick)
  Object.assign(team,{spawn:home,food:72,wood:105,stone:16,ore:8,coin:65,population:10,
    eliminated:false,shieldUntil:world.tick+rules.shield})
  team.round.entered=true
  team.life++
  const hq={id:world.next++,owner:team.id,kind:'hq',...home,hp:BLUEPRINT.hq.hp,left:0,queue:0,ready:0}
  team.buildings.push(hq)
  world.recruit(team,'worker',hq)
  world.recruit(team,'worker',hq)
  world.reindex()
  world.refresh()
  world.revision++
  world.record(team,'第 '+world.era.number+' 纪元 · 第 '+team.life+' 代立国')
  return true
}

export function login(world,team,now=Date.now()){
  team.lastSeenAt=now
  if(!team.inactive)return
  delete team.inactive
  team.waiting=Math.max(world.tick,(team.destroyedAt??-rules.cooldown)+rules.cooldown)
  world.record(team,'已重新登录，等待自动起兵')
  world.revision++
}

export function expirePlayers(world,now=Date.now()){
  let changed=false
  for(const team of world.teams){
    if(team.bot||team.inactive||now-team.lastSeenAt<=rules.offlineMs)continue
    if(!team.eliminated){
      recordLife(world,team,'离线退场')
      team.round.kills+=team.kills
      resetArmy(team,world.tick)
      world.projectiles=world.projectiles.filter(shot=>shot.owner!==team.id)
    }
    delete team.waiting
    team.inactive=true
    world.record(team,'离线超过 24 小时，已退出战局')
    world.revision++
    changed=true
  }
  return changed
}

function eliminate(world,team){
  recordLife(world,team,team.exileUntil?'流亡失败':'全军覆没')
  team.eliminated=true
  team.eliminatedBy=team.lastHitBy
  team.destroyedAt=world.tick
  team.shieldUntil=team.exileUntil=0
  for(const item of team.buildings)world.abandon(item)
  team.buildings=[]
  team.units=[]
  team.memory={}
  team.flow={}
  team.population=team.maintenance=0
  team.debt=false
  team.hunger=0
  team.last=''
  for(const key of STOCK)team[key]=0
  world.projectiles=world.projectiles.filter(shot=>shot.owner!==team.id)
  team.waiting=world.tick+rules.cooldown
  world.record(team,'势力灭亡，战绩已保留，冷却后自动起兵')
  world.revision++
  world.dirty=true
}

export function refugeSites(world,team){
  const crew=team.units.find(unit=>unit.kind==='worker'||unit.kind==='engineer')
  if(!crew)return []
  const busy=new Set([...world.buildings,...world.mines].map(tile))
  const candidates=nearby(crew,110).filter(key=>walk[key]&&terrain[key]!=='bridge'&&!busy.has(key)&&
    !world.domain.owner[key]&&!world.domain.claims[key])
  candidates.sort((first,last)=>square(centers[first],crew)-square(centers[last],crew))
  const result=[]
  const reachable=world.routes.field(crew,team.id)
  for(const key of candidates){
    const point=centers[key]
    if(reachable?.[key])result.push({...point,land:terrain[key]})
    if(result.length===8)break
  }
  return result
}

export function advanceLives(world){
  const {tick}=world
  const ruins=world.ruins.filter(item=>item.hp&&item.expires>tick)
  if(ruins.length!==world.ruins.length){
    world.ruins=ruins
    world.dirty=true
  }
  for(const team of world.teams){
    if(team.eliminated)continue
    const root=team.buildings.find(item=>!item.left&&BLUEPRINT[item.kind].root)
    if(root){
      if(team.exileUntil){
        team.exileUntil=0
        team.spawn={x:root.x,z:root.z}
        world.record(team,'城镇中心落成，成功复国')
        world.revision++
      }
    }else if(!team.units.length||team.exileUntil&&tick>=team.exileUntil){
      eliminate(world,team)
    }else if(!team.exileUntil){
      team.exileUntil=tick+rules.exile
      team.shieldUntil=0
      world.record(team,'失去全部补给中心，限时 120 秒复国')
      world.revision++
    }
  }
}

export function nextInLine(world){
  const queue=world.teams.filter(team=>team.eliminated&&team.waiting<=world.tick)
    .sort((first,last)=>first.waiting-last.waiting||first.id-last.id)
  if(queue.length&&!deploy(world,queue[0])&&queue[0].round.entered){
    const newcomer=queue.find(team=>!team.round.entered)
    if(newcomer)deploy(world,newcomer)
  }
}

export function newEra(world){
  const {tick}=world
  world.era={number:world.era.number+1,start:tick,leader:0}
  world.ruins=[]
  world.mines=[]
  world.shots=[]
  world.projectiles=[]
  world.battle=null
  for(const key of Object.keys(world.stats))world.stats[key]=0
  const order=world.teams.slice().sort((first,last)=>(first.waiting??Infinity)-(last.waiting??Infinity))
  for(const team of order){
    resetArmy(team,tick)
    team.round={entered:false,peak:0,kills:0}
    if(!team.inactive)team.waiting=tick
  }
  world.reindex()
  world.refresh()
  for(const team of order)if(!team.inactive)deploy(world,team)
  world.scatterOre()
  world.revision++
}
