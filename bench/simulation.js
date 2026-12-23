import assert from 'node:assert/strict'
import {World} from '../sim/world.js'
import {validateProgram,wasmInputs} from '../sim/program.js'
import {BenchStrategies,seedWorld} from './roster.js'
import {Projection} from '../sim/network.js'
import {FrameReader} from '../replication.js'
import {CONSTRUCTIBLE,TYPES} from '../common.js'

const world=new World({seed:731})
const strategies=new BenchStrategies()
const clean=value=>JSON.parse(JSON.stringify(value))

function spectator(){
  const projection=new Projection(),reader=new FrameReader(),slots=new Map()
  return {projection,send(packet){
    const frame=reader.decode(packet)
    if(frame.full)slots.clear()
    for(const slot of frame.remove)slots.delete(slot)
    for(const [slot,id] of frame.add)slots.set(slot,id)
    assert.equal(slots.size,world.entities.length)
    for(const [slot,id] of slots){
      const item=world.byId.get(id)
      assert.equal(frame.positions[2*slot],Math.round(item.x*32))
      assert.equal(frame.positions[2*slot+1],Math.round(item.z*32))
    }
    assert.equal(frame.stats?.focus?.log,undefined)
  }}
}

async function compareDecisions(){
  const view=strategies.commanderView(world)
  for(const team of world.teams){
    if(team.eliminated)continue
    const reference=await strategies.run(team.program,world.observation(team),true)
    assert.equal(reference.error,undefined)
    const copy={...team,memory:clean(team.memory)}
    const actions=strategies.decideCommander(copy,world.observation(team,view),strategies.commander(team))
    assert.equal(copy.failures,0)
    assert.deepEqual(clean(actions),clean(reference.actions))
    assert.deepEqual(copy.memory,reference.memory)
  }
}

try{
  await seedWorld(world)
  const first=world.teams[0]
  assert.equal(strategies.commander({...first,bot:false}),undefined)
  assert.equal(strategies.commander({...first,program:{...first.program,code:first.program.code+' '}}),undefined)
  assert.ok(strategies.commander(clean(first)))
  const sockets=[spectator()]
  for(let tick=0;tick<=650;tick++){
    if([0,190,450,650].includes(tick))await compareDecisions()
    if(tick===7||tick===102)sockets.push(spectator())
    if(tick===163)sockets[1].projection.reset()
    if(tick===235||tick===290){
      sockets[2].selected=first
      sockets[2].refresh=true
    }
    for(const socket of sockets)socket.projection.frame(world,socket)
    await world.step(strategies)
    assert.ok(world.teams.every(team=>!team.failures))
  }
  const state=world.observation(first)
  const {fields,count}=wasmInputs(world.observation(first,null,'wasm'))
  assert.equal(count,state.units.length)
  assert.deepEqual(fields[4],state.mines.map(item=>item.id))
  assert.deepEqual(fields[5],state.rivals.map(item=>item.id))
  assert.deepEqual(fields[32],CONSTRUCTIBLE.map(kind=>state.buildings.filter(item=>item.kind===kind).length))
  assert.deepEqual(fields[36],TYPES.map(kind=>state.army[kind]))
  assert.equal(fields[43],state.maintenance)
  const readOre=Buffer.from('0061736d0100000001130360027f7f017f60047f7f7f7f0060027f7f0002180203656e760472656164000003656e76056f72646572000103020102070801047469636b00020a1201100041004100410010004100410010010b','hex')
  const result=await validateProgram(strategies,world,first,{kind:'wasm',binary:readOre.toString('base64')})
  assert.equal(result.actions.mine,state.ore)
  const player={...first,bot:false,memory:{keep:42},program:{kind:'js',code:'function tick(){return {}}'}}
  await strategies.decide(player,{...state,memory:player.memory})
  assert.equal(player.failures,0)
  assert.deepEqual(player.memory,{keep:42})
  console.log('内置决策与沙盒对照、脚本记忆、WASM 字段和错峰同步通过')
}finally{
  await strategies.close()
}
