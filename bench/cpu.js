import {parseArgs} from 'node:util'
import {World} from '../sim/world.js'
import {Strategies} from '../sim/program.js'
import {seedWorld} from '../sim/roster.js'
import {Projection} from '../sim/network.js'
import {centers,nearby,walk} from '../atlas.js'
import {LIMIT,STEP} from '../common.js'

const {values}=parseArgs({options:{
  ticks:{type:'string',default:'600'},units:{type:'string',default:'2'},
  clients:{type:'string',default:'1'},players:{type:'string',default:'0'}
}})
const ticks=Number(values.ticks),units=Number(values.units)
const clients=Number(values.clients),players=Number(values.players)
if(![ticks,units,clients,players].every(Number.isSafeInteger)||ticks<1||units<2||units>LIMIT||clients<0||players<0||players>20)
  throw Error('请检查轮数、每方初始单位数、连接数和玩家数')

const world=new World({seed:731})
const strategies=new Strategies()
const warmup=50
const durations=[]
const fixed=value=>Number(value.toFixed(2))
try{
  await seedWorld(world)
  for(const team of world.teams){
    if(team.id<=players)team.bot=false
    if(units===2)continue
    team.shieldUntil=0
    const spawn=nearby(team.spawn,26).filter(key=>walk[key])
    while(team.units.length<units){
      const index=team.units.length
      world.recruit(team,index%3?'guard':'archer',centers[spawn[index%spawn.length]])
    }
  }
  world.reindex()
  world.refresh()
  const sockets=Array.from({length:clients},(_,index)=>{
    const own=index<players?world.teams[index]:null
    return {projection:new Projection(),own,selected:own,send(){}}
  })
  let cpuStart,simulation=0,network=0,errors=0,decisions=0
  for(let round=0;round<warmup+ticks;round++){
    if(round===warmup)cpuStart=process.cpuUsage()
    const before=performance.now()
    await world.step(strategies)
    const simulated=performance.now()
    for(const socket of sockets)socket.projection.frame(world,socket)
    const end=performance.now()
    if(round<warmup)continue
    durations.push(end-before)
    simulation+=simulated-before
    network+=end-simulated
    for(const team of world.teams){
      if(team.lastTick!==world.tick-1)continue
      decisions++
      if(team.failures)errors++
    }
  }
  const cpu=process.cpuUsage(cpuStart)
  durations.sort((first,last)=>first-last)
  const percentile=fraction=>fixed(durations[Math.ceil(ticks*fraction)-1])
  console.log({ticks,units,clients,players,entitiesAtEnd:world.entities.length,decisions,errors,
    cpuMsPerTick:fixed((cpu.user+cpu.system)/1000/ticks),meanMs:fixed((simulation+network)/ticks),
    simulationMs:fixed(simulation/ticks),
    networkMs:fixed(network/ticks),p50:percentile(.5),p95:percentile(.95),p99:percentile(.99),
    max:percentile(1),overBudget:durations.filter(duration=>duration>STEP).length})
}finally{
  await strategies.close()
}
