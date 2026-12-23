import {parentPort} from 'node:worker_threads'
import {getQuickJS} from 'quickjs-emscripten'
const engine=await getQuickJS()
import {sanitize} from './players.js'
import {CONSTRUCTIBLE,TYPES} from '../common.js'
const cache=new Map()

function javascript(code,state){
  const context=engine.newContext()
  try{
    context.runtime.setMemoryLimit(4*1024*1024)
    context.runtime.setMaxStackSize(128*1024)
    const deadline=performance.now()+12
    context.runtime.setInterruptHandler(()=>performance.now()>deadline)
    const input=context.newString(state)
    context.setProp(context.global,'__input',input)
    input.dispose()
    const source='"use strict";\n'+code+'\n;JSON.stringify(tick(JSON.parse(__input)))'
    const result=context.evalCode(source,'team.js')
    if(result.error){
      const problem=result.error.consume(handle=>context.dump(handle))
      throw Error(problem?.message||'无法执行 tick')
    }
    const json=result.value.consume(handle=>context.typeof(handle)==='string'?context.getString(handle):'')
    if(!json||json.length>68000)throw Error('返回值为空或超限')
    return JSON.parse(json)
  }finally{context.dispose()}
}

function wasm(binary,state){
  let module=cache.get(binary)
  if(!module){
    module=new WebAssembly.Module(Buffer.from(binary,'base64'))
    if(WebAssembly.Module.imports(module).some(item=>item.module!=='env'||item.kind!=='function'||!['read','order'].includes(item.name)))throw Error('模块只能导入 read 与 order')
    if(cache.size>=8)cache.delete(cache.keys().next().value)
    cache.set(binary,module)
  }
  const output={train:[]}
  const build=CONSTRUCTIBLE
  const train=TYPES
  function read(field,index){
    return [state.ore,state.army.worker,state.army.guard,state.army.archer,
      state.mines[index]?.id??0,state.rivals[index]?.id??0,Math.round(state.spawn.x*32),
      Math.round(state.spawn.z*32),...build.slice(0,7).map(kind=>state.buildings.filter(item=>item.kind===kind).length),
      state.food,state.power.supply,state.power.demand,state.army.siege,state.mines[index]?(state.mines[index].rich?16:4):0,
      state.wood,state.stone,state.coin,state.population.free,state.population.capacity,state.sites.length,
      Math.round((state.sites[index]?.x??0)*32),Math.round((state.sites[index]?.z??0)*32),
      state.sites[index]?.farm,state.sites[index]?.lumber,state.sites[index]?.quarry,state.sites[index]?.depot,
      state.buildings.filter(item=>item.kind===build[index]).length,state.frontier.length,
      Math.round((state.frontier[index]?.x??0)*32),Math.round((state.frontier[index]?.z??0)*32),
      state.army[train[index]],state.land,state.linked][field]??0
  }
  function order(verb,kind,east,south){
    if(verb===0)output.mine=kind
    if(verb===1)output.build={kind:build[kind],x:east/32,z:south/32}
    if(verb===2&&output.train.length<8)output.train.push(train[kind])
    if(verb===3){output.attack=kind;output.send=east}
    if(verb===4)output.rally={x:east/32,z:south/32}
    if(verb===5)output.farm=kind
  }
  const instance=new WebAssembly.Instance(module,{env:{read,order}})
  if(typeof instance.exports.tick!=='function')throw Error('模块缺少 tick 导出')
  const memory=instance.exports.memory
  if(memory?.buffer.byteLength>8388608)throw Error('初始内存超过 8 MiB')
  instance.exports.tick(state.units.length,state.tick)
  if(memory?.buffer.byteLength>8388608)throw Error('线性内存超限')
  return output
}
parentPort.on('message',({program,state})=>{
  try{
    const output=program.kind==='wasm'?wasm(program.binary,state):javascript(program.code,state)
    const memory=output?.memory??(typeof state==='string'?JSON.parse(state).memory:state.memory)
    if(typeof memory!=='object'||JSON.stringify(memory).length>65536)throw Error('团队记忆超限')
    parentPort.postMessage({actions:sanitize(output),memory})
  }catch(error){parentPort.postMessage({error:String(error.message).slice(0,120)})}
})
parentPort.postMessage('ready')
