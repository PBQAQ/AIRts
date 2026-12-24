import assert from 'node:assert/strict'
import {World} from '../sim/world.js'
import {advanceLives,deploy,login,nextInLine,newEra} from '../sim/dynasty.js'
import {rules,standings,checkVictory} from '../sim/standings.js'
import {eraClock} from '../client/ranks.js'
import {statistics} from '../sim/network.js'
import {publish,program as compile} from '../sim/program.js'
import {combat,march} from '../sim/combat.js'
import {economy} from '../sim/economy.js'
import {tile,walk} from '../atlas.js'

const reload=world=>new World(JSON.parse(JSON.stringify(world.serialize())))
const world=new World({seed:717})
const first=world.join({name:'一方',flag:'青龙'})
const second=world.join({name:'另一方',flag:'白鹤'},true)
const {key}=first
const program=compile({kind:'rules',code:'{"version":1,"plans":{"rest":{}},"rules":[],"default":"rest"}'})
publish(first,program)
first.memory={old:true}
const area=first.linked
assert.ok(area>0)
const guard=second.units[0]
const victim=first.units[0]
Object.assign(guard,{...first.spawn,kind:'guard',windup:{id:victim.id,at:0}})
const health=victim.hp
second.shieldUntil=0
combat(world)
assert.equal(victim.hp,health)
march(world,first,{attack:second.id,send:1})
assert.equal(first.shieldUntil,0)
Object.assign(guard,second.spawn)
first.buildings=[]
first.stone=80
world.refresh()
advanceLives(world)
assert.equal(first.exileUntil,rules.exile)
const site=world.observation(first).sites[0]
assert.ok(site)
const plan={build:{kind:'town',x:site.x,z:site.z}}
for(let count=0;count<95&&first.exileUntil;count++){
  economy(world,first,plan)
  world.tick++
  advanceLives(world)
}
assert.equal(first.exileUntil,0)
assert.equal(first.buildings[0].kind,'town')
assert.equal(first.life,1)
first.kills=8
first.buildings[0].kind='farm'
advanceLives(world)
world.tick=first.exileUntil
advanceLives(world)
world.reindex()
world.refresh()
assert.equal(first.eliminated,true)
assert.equal(world.ruins.length,1)
assert.equal(world.ruins[0].owner,0)
assert.equal(first.history.length,1)
assert.deepEqual(first.memory,{})
publish(first,program)
assert.equal(first.version,2)
assert.equal(first.waiting,undefined)
assert.equal(deploy(world,first),false)
const legacy=structuredClone(world.serialize())
const former=legacy.teams[0]
former.auto=true
former.waiting=world.tick+600
delete former.lastSeenAt
const upgraded=new World(legacy)
assert.equal(former.waiting,undefined)
assert.ok(Number.isFinite(former.lastSeenAt))
assert.ok(!('auto' in former))
await upgraded.step({},former.lastSeenAt+rules.offlineMs+1)
assert.equal(former.waiting,undefined)
assert.equal(former.history.length,1)
assert.equal(reload(upgraded).teams[0].waiting,undefined)
login(upgraded,former)
assert.equal(former.waiting,undefined)
world.tick+=rules.ruins
advanceLives(world)
world.reindex()
world.refresh()
nextInLine(world)
assert.ok(first.eliminated)
assert.equal(first.life,1)
const board=standings(world,first)
const profile=board.overall.find(entry=>entry.id===first.id)
assert.equal(profile.games,1)
assert.equal(profile.allKills,8)
assert.equal(profile.total,Math.max(area,first.linked,first.history[0].peak))
assert.ok(!JSON.stringify(board).includes(key))
assert.ok(!JSON.stringify(board).includes(program.code))
assert.equal(standings(world).history.length,0)
assert.deepEqual(standings(reload(world)).overall,board.overall)
assert.equal(checkVictory(world),false)
assert.equal(eraClock(statistics(world,{})),'第 1 纪元 · 重启 00:10')
const pending=reload(world)
const late=pending.join({name:'候补',flag:'苍狼'})
assert.equal(late.round.entered,false)
for(let count=0;count<rules.restart;count++)await pending.step({})
assert.equal(pending.era.number,2)
assert.equal(pending.results[0].winner,second.name)
assert.equal(pending.results[0].reason,'征服全境')
assert.equal(late.life,1)
assert.equal(late.career.games,0)
world.tick+=rules.restart
assert.equal(checkVictory(world),true)
newEra(world)
assert.equal(eraClock(statistics(world,{})),'第 2 纪元 · 剩余 60:00')
assert.ok(!first.eliminated)
assert.equal(first.life,2)
assert.equal(first.units.length,2)
assert.equal(first.buildings.length,1)
assert.equal(first.kills,0)
first.kills=3
const totalLand=profile.total+first.round.peak

function control(team,count){
  team.domain.clear()
  for(const [index,passable] of walk.entries()){
    if(!passable||team.domain.size===count)continue
    team.domain.add(index)
    world.domain.claims[index]=world.domain.owner[index]=team.id
    world.domain.supplied[index]=1
  }
  team.linked=team.domain.size
}
control(first,rules.required)
assert.equal(checkVictory(world),false)
world.tick+=rules.hold-1
assert.equal(checkVictory(world),false)
control(first,rules.required-1)
assert.equal(checkVictory(world),false)
control(first,rules.required)
assert.equal(checkVictory(world),false)
world.tick+=rules.hold
assert.equal(checkVictory(world),true)
newEra(world)
assert.equal(first.career.wins,1)
assert.equal(first.career.kills,11)
assert.equal(first.career.games,2)
assert.equal(first.career.land,totalLand)
assert.equal(first.key,key)
assert.equal(first.program.code,program.code)
assert.equal(first.versions.length,1)
assert.equal(first.life,3)
assert.equal(world.era.number,3)
assert.equal(world.results[0].winner,first.name)
assert.equal(world.results[0].reason,'一统天下')
const restored=reload(world)
assert.deepEqual(standings(restored).overall,standings(world).overall)
assert.equal(rules.duration,36000)
restored.tick=restored.era.start+rules.duration-1
assert.equal(checkVictory(restored),false)
const expected=restored.teams[standings(restored).current[0]-1]
const wins=expected.career.wins
await restored.step({decide:()=>({})})
assert.equal(restored.era.number,4)
assert.equal(restored.results[0].winner,expected.name)
assert.equal(restored.results[0].reason,'限时胜利')
assert.equal(expected.career.wins,wins+1)
assert.equal(restored.teams[0].career.games,3)
assert.equal(restored.teams[0].career.kills,11)
assert.equal(standings(restored).overall[0].games,4)
assert.equal(restored.teams[0].history.length,3)
for(const [linked,peak,kills,winner] of [[51,60,0,2],[50,61,0,2],[50,60,6,2],[50,60,5,1]]){
  const duel=reload(restored)
  const [left,right]=duel.teams
  Object.assign(left,{linked:50,kills:5})
  Object.assign(right,{linked,kills})
  left.round.peak=60
  right.round.peak=peak
  duel.tick=duel.era.start+rules.duration
  assert.equal(standings(duel).current[0],winner)
  assert.ok(checkVictory(duel))
  assert.equal(duel.results[0].winner,duel.teams[winner-1].name)
}
const old=JSON.parse(JSON.stringify(restored.serialize()))
delete old.era
delete old.results
for(const team of old.teams){
  for(const field of ['round','career','life','history','peak','auto','shieldUntil'])delete team[field]
}
old.teams[0].kills=18
const migrated=new World(old)
assert.equal(migrated.era.number,1)
assert.equal(migrated.teams[0].key,key)
assert.equal(standings(migrated).overall.find(entry=>entry.id===1).allKills,18)
assert.equal(migrated.teams[0].peak,migrated.teams[0].linked)
assert.ok(walk[tile(migrated.teams[0].spawn)])
console.log('单次入场、流亡复国、征服倒计时、换局、统一中断、超时结算和旧档迁移通过')

const session=new World({seed:717})
const player=session.join({name:'玩家',flag:'青龙'})
const bot=session.join({name:'常驻',flag:'白鹤'},true)
publish(player,program)
player.kills=4
bot.lastSeenAt=0
const deadline=player.lastSeenAt+24*60*60*1000
let decisions=0
const strategies={decide:()=>{decisions++;return {}}}
await session.step(strategies,deadline)
assert.equal(decisions,1)
assert.ok(!player.eliminated)
session.projectiles.push({owner:player.id,id:bot.units[0].id,at:session.tick+5})
await session.step(strategies,deadline+1)
assert.equal(decisions,1)
assert.ok(player.inactive&&player.eliminated)
assert.equal(player.waiting,undefined)
assert.equal(player.history[0].reason,'离线退场')
assert.equal(player.linked,0)
assert.equal(session.projectiles.length,0)
assert.ok(!session.entities.some(item=>item.owner===player.id))
assert.ok(!session.domain.owner.includes(player.id))
assert.ok(!bot.eliminated)
assert.deepEqual(standings(session).current,[bot.id])
assert.equal(standings(session).overall.find(row=>row.id===player.id).allKills,4)
const offline=reload(session)
const absent=offline.teams[0]
for(const era of [2,3]){
  offline.tick=offline.era.start+rules.duration-1
  await offline.step(strategies)
  assert.equal(offline.era.number,era)
  assert.equal(absent.life,1)
  assert.equal(absent.career.games,1)
  assert.equal(absent.career.kills,4)
  assert.equal(absent.waiting,undefined)
  assert.equal(offline.teams[1].life,era)
}
login(offline,absent)
assert.equal(absent.waiting,offline.tick)
nextInLine(offline)
assert.ok(!absent.eliminated)
assert.equal(absent.life,2)
assert.equal(absent.key,player.key)
assert.deepEqual(absent.program,program)
await offline.step(strategies)
assert.equal(decisions,2)
console.log('连续离线超过 24 小时退场、跨局停战、重新登录自动起兵通过')
