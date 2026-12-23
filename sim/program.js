import {Worker} from 'node:worker_threads'
import {World,record} from './world.js'
import {commanderFor,commanderView} from './commanders.js'
import {sanitize} from './players.js'
import {CONSTRUCTIBLE,TYPES,JS_MAX_BYTES,WASM_MAX_BYTES} from '../common.js'

export function program(input){
  if(input.kind==='wasm'){
    if(typeof input.binary!=='string')throw Error('请选择 .wasm 文件')
    const bytes=Buffer.from(input.binary,'base64')
    if(bytes.length<8||bytes.length>WASM_MAX_BYTES||bytes.readUInt32LE(0)!==0x6d736100)throw Error('请选择有效的 .wasm 文件，最大 1 MiB')
    return {kind:'wasm',binary:bytes.toString('base64')}
  }
  if(input.kind!=='js'||typeof input.code!=='string'||Buffer.byteLength(input.code)>JS_MAX_BYTES||!input.code.trim())throw Error('请选择非空的 .js 文件，最大 16 KiB')
  return {kind:'js',code:input.code}
}

export async function validateProgram(strategies,world,team,input){
  const candidate=program(input)
  if(!team){
    world=new World(structuredClone(world.serialize()))
    team=world.join(input)
    if(team.eliminated){
      world=new World({seed:world.seed,tick:world.tick,era:world.era})
      team=world.join(input)
    }
  }
  const state=world.observation(team,null,candidate.kind)
  const result=await strategies.run(candidate,{...state,memory:{}},true)
  if(result.error)throw Error(result.error)
  return {candidate,actions:result.actions}
}

export function publish(team,next,rollback=false){
  if(rollback){
    if(!team.versions.length)throw Error('尚无可回滚版本')
    next=team.versions.pop()
  }else if(team.program){
    team.versions.push(team.program)
    if(team.versions.length>3)team.versions.shift()
  }
  team.program=next
  team.memory={}
  team.failures=0
  team.version++
  record(team,(rollback?'回滚生效':'发布成功')+' · v'+team.version)
}

class Lane {
  constructor(){
    this.jobs=[]
    this.boot()
  }
  boot(){
    this.ready=false
    const worker=new Worker(new URL('./execute.js',import.meta.url),{resourceLimits:{maxOldGenerationSizeMb:64},execArgv:[]})
    this.worker=worker
    worker.on('message',result=>{
      if(worker!==this.worker)return
      if(result==='ready')this.ready=true
      else {clearTimeout(this.timer);this.busy.resolve(result);this.busy=null}
      this.run()
    })
    worker.on('error',error=>console.warn('策略进程',error.message))
    worker.on('exit',()=>{
      clearTimeout(this.timer)
      if(this.busy)this.busy.resolve({error:'策略执行超时'})
      this.busy=null
      if(!this.closed)this.boot()
    })
  }
  run(){
    if(!this.ready||this.busy||!this.jobs.length)return
    this.busy=this.jobs.shift()
    const remaining=this.busy.until-performance.now()
    if(remaining<=0){
      this.busy.resolve({error:'策略超过本轮截止时间'})
      this.busy=null
      this.run()
      return
    }
    this.timer=setTimeout(()=>this.worker.terminate(),remaining)
    this.worker.postMessage(this.busy.payload)
  }
  submit(payload,preview){
    if(this.jobs.length>=32)return Promise.resolve({error:'执行队列已满'})
    return new Promise(resolve=>{
      const job={payload,resolve,until:performance.now()+(preview?400:55)}
      this.jobs.push(job)
      this.run()
      if(job!==this.busy){
        const expiry=setTimeout(()=>{
          const position=this.jobs.indexOf(job)
          if(position!==-1){
            this.jobs.splice(position,1)
            resolve({error:'策略执行排队超时'})
          }
        },preview?400:55)
        job.resolve=result=>{clearTimeout(expiry);resolve(result)}
      }
    })
  }
  close(){this.closed=true;return this.worker.terminate()}
}

export function wasmInputs(state){
  const counts=Object.create(null)
  for(const item of state.buildings)counts[item.kind]=(counts[item.kind]??0)+1
  const buildings=CONSTRUCTIBLE.map(kind=>counts[kind]??0)
  const east=point=>Math.round(point.x*32)
  const south=point=>Math.round(point.z*32)
  const ids=items=>items.map(item=>item.id)
  const fields=[
    state.ore,state.army.worker,state.army.guard,state.army.archer,
    ids(state.mines),ids(state.rivals),east(state.spawn),south(state.spawn),...buildings.slice(0,7),
    state.food,state.power.supply,state.power.demand,state.army.siege,state.mines.map(mine=>mine.rich?16:4),
    state.wood,state.stone,state.coin,state.population.free,state.population.capacity,state.sites.length,
    state.sites.map(east),state.sites.map(south),
    ...['farm','lumber','quarry','depot'].map(kind=>state.sites.map(point=>point[kind]??0)),
    buildings,state.frontier.length,state.frontier.map(east),state.frontier.map(south),
    TYPES.map(kind=>state.army[kind]),state.land,state.linked,state.exile,state.shield,state.era,state.life,state.maintenance
  ]
  return {fields,count:state.units.length,tick:state.tick}
}

export class Strategies {
  lanes=[]
  commander=commanderFor
  commanderView=commanderView
  run(program,state,preview=false){
    if(!this.lanes.length)this.lanes=[new Lane(),new Lane()]
    const lane=this.lanes.reduce((first,other)=>first.jobs.length+Number(!!first.busy)<=other.jobs.length+Number(!!other.busy)?first:other)
    return lane.submit({program,state:program.kind==='js'?JSON.stringify(state):wasmInputs(state)},preview)
  }
  async decide(team,state){
    const result=await this.run(team.program,state)
    return this.finish(team,state.tick,result)
  }
  decideCommander(team,state,command){
    let result
    try{
      const output=command(state)
      result={actions:sanitize(output),memory:output.memory}
    }catch(error){result={error:error.message}}
    return this.finish(team,state.tick,result)
  }
  finish(team,tick,result){
    team.runs++
    team.lastTick=tick
    if(result.error){
      team.failures++
      if(team.failures<=3)record(team,'策略异常 · '+result.error)
      if(team.failures>=3&&team.versions.length)publish(team,null,true)
      return {}
    }
    team.failures=0
    if(result.memory!==undefined)team.memory=result.memory
    return result.actions
  }
  close(){return Promise.all(this.lanes.map(lane=>lane.close()))}
}
