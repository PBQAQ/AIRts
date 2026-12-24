import {active,country,fallNations,members,chronicle} from './nations.js'
import {STEP} from '../common.js'

const second=1000/STEP
export const rules={
  exile:120*second, shield:45*second, ruins:180*second,
  offlineMs:24*60*60*1000,
  hold:60*second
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
  if(team.eliminated)return team.round.entered?team.revive?'待重生':'待投奔':'候补'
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
    return {id,name,flag,bot,life,nation:country(world,team.nation)?.name,status:status(team,world.tick),entered:round.entered,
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
  fallNations(world)
  const nations=active(world)
  if(nations.length>=2)era.contested=true
  const winner=nations.length===1?nations[0]:null
  const leader=era.contested&&winner?winner.id:0
  if(era.leader!==leader){
    era.leader=leader
    era.since=tick
    chronicle(world,leader?winner.name+'国独领天下，守住 60 秒即可统一':'天下再起纷争，统一中断')
  }
  if(nations.length&&(!leader||tick-era.since<rules.hold))return false
  if(!nations.length&&!era.nations.length)return false
  const reason=winner?'一统天下':'同归于尽'
  const victors=winner?members(world,winner.id):[]
  const qualified=team=>team.nation===leader&&!team.inactive&&team.round.since<era.since&&
    (!team.round.changed||era.since-team.round.since>=rules.hold)
  const sum=value=>victors.reduce((total,team)=>total+value(team),0)
  const contenders=world.teams.filter(team=>team.round.entered)
  const best=value=>contenders.slice().sort((left,right)=>value(right)-value(left))[0]
  const honors={}
  for(const [title,value] of [['征战天下',killsOf],['开疆拓土',team=>team.round.peak],['中流砥柱',team=>team.round.defenses??0]]){
    const top=best(value)
    if(top&&value(top))honors[title]=top.name
  }
  if(winner){
    const founder=world.teams[winner.founder-1]
    if(founder&&qualified(founder))honors[winner.restored?'复国名将':winner.independent?'乱世枭雄':'开国功臣']=founder.name
    if(winner.king)honors['一代君主']=world.teams[winner.king-1].name
  }
  chronicle(world,winner?winner.name+'国一统天下':reason)
  world.results.unshift({era:era.number,duration:tick-era.start,winner:winner?.name??null,reason,
    peak:sum(team=>team.round.peak),linked:sum(team=>team.linked),kills:sum(killsOf),
    score:sum(scoreOf),honors,events:era.events})
  world.results.length=Math.min(world.results.length,50)
  for(const team of contenders){
    const {round,career}=team
    const won=winner&&qualified(team)
    if(!team.eliminated)recordLife(world,team,won?reason:'纪元结束')
    if(won)career.wins++
    career.games++
    career.land+=round.peak
    career.best=Math.max(career.best,round.peak)
    career.kills+=killsOf(team)
  }
  return true
}
