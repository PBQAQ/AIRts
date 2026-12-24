import {walk} from '../atlas.js'
import {STEP} from '../common.js'

const second=1000/STEP
export const rules={
  exile:120*second, shield:45*second, ruins:180*second,
  offlineMs:24*60*60*1000,
  hold:30*60*second, duration:60*60*second, restart:10*second,
  required:Math.ceil(walk.reduce((total,value)=>total+value,0)*.8)
}

export function initRecord(team,entered=true){
  delete team.auto
  delete team.autoQueued
  delete team.destroyedAt
  if(!team.bot)team.lastSeenAt??=Date.now()
  team.career??={wins:0,games:0,land:0,kills:0,best:0}
  team.round??={entered,peak:0,kills:0}
  team.history??=[]
  team.life??=entered?1:0
  team.born??=0
  team.peak??=0
  team.shieldUntil??=0
  team.arrears??=0
  if(team.round.entered||team.inactive)delete team.waiting
  else if(team.eliminated)team.waiting??=0
}

export function recordLife(world,team,reason){
  const {life,born,peak,kills,version}=team
  team.history.unshift({era:world.era.number,life,duration:world.tick-born,peak,kills,version,reason})
  team.history.length=Math.min(30,team.history.length)
}

export function status(team,tick){
  if(team.inactive)return '离线退场'
  if(team.eliminated)return team.round.entered?'已灭':'候补'
  if(team.exileUntil)return '流亡'
  if(team.shieldUntil>tick)return '保护'
  return '在战'
}

const killsOf=team=>team.round.kills+team.kills
export const scoreOf=team=>team.linked+(team.round.points??0)+30*(team.round.conquests??0)
const byRank=(first,last)=>scoreOf(last)-scoreOf(first)||last.linked-first.linked||last.round.peak-first.round.peak||
  killsOf(last)-killsOf(first)||first.id-last.id

export function standings(world,owner){
  const rows=world.teams.map(team=>{
    const {id,name,flag,bot,round,career,life}=team
    const kills=killsOf(team)
    return {id,name,flag,bot,life,status:status(team,world.tick),entered:round.entered,
      linked:team.linked,score:scoreOf(team),points:round.points??0,conquests:round.conquests??0,
      peak:round.peak,kills,wins:career.wins,games:career.games+Number(round.entered),
      total:career.land+round.peak,best:Math.max(career.best,round.peak),allKills:career.kills+kills}
  })
  const overall=rows.filter(row=>row.games).sort((first,last)=>last.wins-first.wins||
    last.total-first.total||last.allKills-first.allKills||first.id-last.id)
  const current=world.teams.filter(team=>team.round.entered&&!team.inactive).sort(byRank)
  return {era:world.era.number,overall,current:current.map(row=>row.id),results:world.results,
    own:owner?.id,history:owner?.history??[]}
}

export function checkVictory(world){
  const {tick,era}=world
  const live=world.teams.filter(team=>team.round.entered&&!team.eliminated)
  const leader=live.find(team=>team.linked>=rules.required&&
    world.domain.controlled(team)>=rules.required)
  if(era.leader!==(leader?.id??0)){
    era.leader=leader?.id??0
    era.since=tick
    world.revision++
  }
  const deadline=era.start+rules.duration
  if(!era.restart&&live.length<=1&&world.teams.filter(team=>team.round.entered).length>=2){
    era.restart=Math.min(deadline,tick+rules.restart)
    world.revision++
  }
  const unified=leader&&tick-era.since>=rules.hold
  if(era.restart?tick<era.restart:!unified&&tick<deadline)return false
  const winner=era.restart?live[0]:unified?leader:live.sort(byRank)[0]
  const reason=!winner?'同归于尽':era.restart?'征服全境':unified?'一统天下':'限时胜利'
  const result={era:era.number,duration:tick-era.start,winner:winner?.name??null,reason,
    version:winner?.version??null,peak:winner?.round.peak??0,linked:winner?.linked??0,kills:winner?killsOf(winner):0,
    score:winner?scoreOf(winner):0}
  world.results.unshift(result)
  world.results.length=Math.min(world.results.length,50)
  for(const team of world.teams){
    const {round,career}=team
    if(!round.entered)continue
    if(!team.eliminated)recordLife(world,team,team===winner?reason:'纪元结束')
    if(team===winner)career.wins++
    career.games++
    career.land+=round.peak
    career.best=Math.max(career.best,round.peak)
    career.kills+=round.kills+team.kills
  }
  return true
}
