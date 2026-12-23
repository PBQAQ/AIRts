import {walk} from '../atlas.js'
import {STEP} from '../common.js'

const second=1000/STEP
export const rules={
  exile:120*second, cooldown:60*second, shield:45*second, ruins:180*second,
  offlineMs:24*60*60*1000,
  hold:30*60*second, duration:24*60*60*second,
  required:Math.ceil(walk.reduce((total,value)=>total+value,0)*.8)
}

export function initRecord(team,entered=true){
  delete team.auto
  delete team.autoQueued
  if(!team.bot)team.lastSeenAt??=Date.now()
  team.career??={wins:0,games:0,land:0,kills:0,best:0}
  team.round??={entered,peak:0,kills:0}
  team.history??=[]
  team.life??=entered?1:0
  team.born??=0
  team.peak??=0
  team.shieldUntil??=0
  team.arrears??=0
  if(team.eliminated&&!team.inactive)team.waiting??=(team.destroyedAt??-rules.cooldown)+rules.cooldown
}

export function recordLife(world,team,reason){
  const {life,born,peak,kills,version}=team
  team.history.unshift({era:world.era.number,life,duration:world.tick-born,peak,kills,version,reason})
  team.history.length=Math.min(30,team.history.length)
}

export function status(team,tick){
  if(team.inactive)return '离线退场'
  if(team.eliminated)return team.waiting==null?'已灭':team.waiting>tick?'冷却':'候补'
  if(team.exileUntil)return '流亡'
  if(team.shieldUntil>tick)return '保护'
  return '在战'
}

export function standings(world,owner){
  const rows=world.teams.map(team=>{
    const {id,name,flag,bot,round,career,life}=team
    const kills=round.kills+team.kills
    return {id,name,flag,bot,life,status:status(team,world.tick),entered:round.entered,
      linked:team.linked,peak:round.peak,kills,wins:career.wins,games:career.games+Number(round.entered),
      total:career.land+round.peak,best:Math.max(career.best,round.peak),allKills:career.kills+kills}
  })
  const overall=rows.filter(row=>row.games).sort((first,last)=>last.wins-first.wins||
    last.total-first.total||last.allKills-first.allKills||first.id-last.id)
  const current=rows.filter(row=>row.entered&&!world.teams[row.id-1].inactive).sort((first,last)=>last.linked-first.linked||
    last.peak-first.peak||last.kills-first.kills||first.id-last.id)
  return {era:world.era.number,overall,current:current.map(row=>row.id),results:world.results,
    own:owner?.id,history:owner?.history??[]}
}

export function checkVictory(world){
  const {tick,era}=world
  const leader=world.teams.find(team=>!team.eliminated&&team.linked>=rules.required&&
    world.domain.controlled(team)>=rules.required)
  if(era.leader!==(leader?.id??0)){
    era.leader=leader?.id??0
    era.since=tick
    world.revision++
  }
  const winner=leader&&tick-era.since>=rules.hold?leader:null
  if(!winner&&tick-era.start<rules.duration)return false
  const result={era:era.number,duration:tick-era.start,winner:winner?.name??null,
    version:winner?.version??null,peak:winner?.round.peak??0}
  world.results.unshift(result)
  world.results.length=Math.min(world.results.length,50)
  for(const team of world.teams){
    const {round,career}=team
    if(!round.entered)continue
    if(!team.eliminated)recordLife(world,team,team===winner?'一统天下':winner?'纪元结束':'限时结束')
    if(team===winner)career.wins++
    career.games++
    career.land+=round.peak
    career.best=Math.max(career.best,round.peak)
    career.kills+=round.kills+team.kills
  }
  return true
}
