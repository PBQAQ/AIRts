import assert from 'node:assert/strict'
import {World} from '../sim/world.js'
import {advanceDiplomacy,autoPolicy,courtView,politics} from '../sim/diplomacy.js'
import {active,cores,country,friendly,members,nationName,noticeTime,loyaltyTime,treatyTime} from '../sim/nations.js'
import {checkVictory,rules} from '../sim/standings.js'
import {combat,march} from '../sim/combat.js'
import {regenerate} from '../sim/economy.js'
import {generator,square} from '../common.js'

const names=new Set(),random=generator(305)
for(let index=0;index<4000;index++){
  const name=nationName(random,names)
  assert.doesNotMatch(name,/[魏蜀吴]/)
  names.add(name)
}
assert.equal(names.size,4000)
const start=count=>{
  const world=new World({seed:1334})
  for(let index=1;index<=count;index++)world.join({name:'诸侯'+index,flag:'青龙'},true)
  world.tick=500
  return world
}
const reload=world=>new World(JSON.parse(JSON.stringify(world.serialize())))
function destroy(team){
  team.units=[]
  team.buildings=[]
}
function mature(team){
  team.buildings[0].kind='town'
}
const game=start(6)
const [first,second,third]=game.teams
assert.equal(active(game).length,3)
assert.equal(first.nation,third.nation)
assert.ok(friendly(game,first.id,third.id))
assert.ok(!friendly(game,first.id,second.id))
assert.ok(square(first.spawn,third.spawn)<180**2)
assert.deepEqual(reload(game).era,game.era)
const soldiers=third.units[0]
Object.assign(soldiers,{kind:'guard',...first.spawn})
const victim=first.units[0]
const hp=victim.hp
game.reindex()
soldiers.windup={id:victim.id,at:0}
game.projectiles.push({...victim,owner:third.id,at:0,damage:100,splash:true})
combat(game)
assert.equal(victim.hp,hp)
march(game,third,{attack:first.id})
assert.ok(!soldiers.target)
politics(game,first,'ally',second.nation)
for(const team of members(game,second.nation))politics(game,team,'ally',first.nation)
assert.ok(!friendly(game,first.id,second.id))
politics(game,third,'ally',second.nation)
assert.ok(friendly(game,first.id,second.id))
const truce=reload(game)
truce.tick+=treatyTime
advanceDiplomacy(truce)
assert.ok(!friendly(truce,first.id,second.id))
for(const team of members(game,first.nation))politics(game,team,'break',second.nation)
assert.ok(!friendly(game,first.id,second.id))
mature(third)
autoPolicy(game,third,'claim')
assert.ok(!third.support)
politics(game,third,'auto')
autoPolicy(game,third,'claim')
politics(game,first,'support',third.id)
assert.equal(country(game,third.nation).king,third.id)
first.kills=9
destroy(first)
game.step({})
assert.equal(first.life,2)
assert.equal(first.round.kills,9)
assert.equal(first.kills,0)
assert.equal(first.shieldUntil,game.tick+rules.shield)
assert.equal(cores(game,first.nation).length,1)
assert.equal(first.history[0].kills,9)
assert.equal(first.nation,third.nation)
assert.ok(!first.eliminated)
assert.equal(first.buildings[0].camp,true)
const blocked=reload(game)
const waiting=blocked.teams[0],protector=blocked.teams[2]
blocked.recruit(blocked.teams[1],'guard',protector.spawn)
destroy(waiting)
blocked.step({})
assert.ok(waiting.revive&&waiting.eliminated)
blocked.teams[1].units.pop()
blocked.tick=549
blocked.step({})
assert.equal(waiting.life,3)
assert.equal(waiting.round.kills,9)

const duel=start(2)
const [left,right]=duel.teams
const fallen=left.nation
destroy(left)
duel.step({})
assert.equal(duel.era.leader,right.nation)
assert.ok(country(duel,fallen).fallen)
politics(duel,left,'join',right.nation)
assert.equal(left.life,2)
assert.equal(left.nation,right.nation)
assert.throws(()=>politics(duel,left,'restore',fallen))
mature(right)
politics(duel,right,'independent')
duel.tick+=noticeTime
advanceDiplomacy(duel)
assert.equal(checkVictory(duel),false)
assert.equal(duel.era.leader,0)
assert.equal(active(duel).length,2)
assert.throws(()=>politics(duel,right,'defect',left.nation))
const merged=start(4)
for(const team of merged.teams)politics(merged,team,'merge',team.nation===1?2:1)
assert.equal(active(merged).length,1)
assert.equal(checkVictory(merged),false)
const united=reload(merged)
united.tick+=rules.hold
assert.equal(checkVictory(united),true)
assert.equal(united.teams[0].career.wins,1)
assert.equal(united.teams[2].career.wins,1)
assert.equal(united.teams[1].career.wins,0)
assert.ok(united.results[0].events.length)
const rebel=merged.teams[1]
merged.tick+=loyaltyTime
mature(rebel)
politics(merged,rebel,'restore',2)
politics(merged,merged.teams[2],'follow',rebel.id)
merged.tick+=noticeTime
advanceDiplomacy(merged)
assert.equal(rebel.nation,2)
assert.equal(merged.teams[2].nation,2)
assert.equal(country(merged,2).fallen,false)
assert.equal(active(merged).length,2)
assert.equal(courtView(merged,rebel).nations.length,2)
const defector=merged.teams[0],origin=defector.spawn
politics(merged,defector,'defect',2)
merged.tick+=noticeTime-1
advanceDiplomacy(merged)
assert.equal(defector.nation,1)
merged.tick++
advanceDiplomacy(merged)
assert.equal(defector.nation,2)
assert.equal(defector.spawn,origin)
assert.ok(defector.shieldUntil<merged.tick)
merged.wear={10:480,20:120}
merged.harvested.add(20)
merged.tick=5999
regenerate(merged)
assert.deepEqual(merged.wear,{10:468,20:120})
const single=start(1)
single.tick=100000
assert.equal(checkVictory(single),false)
console.log('国名去重、友军、重生、结盟、拥立、分裂复国、叛变、统一中断与资源休养通过')
