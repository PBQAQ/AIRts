import assert from 'node:assert/strict'
import {World} from '../sim/world.js'
import {program,publish,Strategies} from '../sim/program.js'
import {seedWorld,example} from './roster.js'

const world=new World({seed:731})
await seedWorld(world)
const strategies=new Strategies()
const teams=world.teams
const rounds=2000,batches=200
const ns=()=>process.hrtime.bigint()

function measure(label,source){
  for(const team of teams){
    team.bot=false
    team.lastSeenAt=Date.now()
    publish(team,program(source))
    team.food=team.id*6
    team.wood=team.id*4
    team.coin=team.id*2
    team.shieldUntil=team.id*50
    while(team.units.length<team.id*12)world.recruit(team,'guard',team.spawn)
  }
  let checksum=0
  const samples=[]
  const initial=strategies.metrics.completed
  for(let batch=-30;batch<batches;batch++){
    const start=ns()
    for(let tick=0;tick<rounds;tick++){
      for(let index=0;index<teams.length;index++){
        const plan=strategies.decide(teams[index],tick)
        checksum+=plan.send??1
      }
    }
    const elapsed=Number(ns()-start)
    if(batch>=0)samples.push(elapsed/(rounds*teams.length))
  }
  assert.equal(strategies.metrics.completed-initial,(batches+30)*rounds*teams.length)
  assert.ok(checksum>0)
  samples.sort((first,last)=>first-last)
  const mean=samples.reduce((sum,time)=>sum+time,0)/samples.length
  const percentile=value=>+samples[Math.ceil(value*batches)-1].toFixed(2)
  console.log({label,node:process.version,decisions:batches*rounds*teams.length,checksum,
    nsPerDecision:+mean.toFixed(2),batchP50:percentile(.5),batchP95:percentile(.95),batchP99:percentile(.99)})
  if(mean>=100)process.exitCode=1
}

measure('示例',example)
const names=['food','wood','stone','ore','coin','units']
const plans=Object.fromEntries(Array.from({length:32},(_,slot)=>['plan'+slot,{send:slot+1,attack:'nearest'}]))
const rules=Array.from({length:64},(_,mask)=>({
  when:Object.fromEntries(names.map((name,index)=>[name,Boolean(mask&(1<<index))])),then:'plan'+(mask%32)
}))
measure('64 规则 32 计划',{kind:'rules',code:JSON.stringify({version:1,plans,rules,default:'plan0'})})
