import assert from 'node:assert/strict'
import {Locomotion} from '../legacy/client/locomotion.js'
import {Scene} from '../legacy/client/scene.js'
import {soldier} from '../legacy/client/geometry.js'
import {joint} from '../legacy/client/soldiers.js'

const unit=(kind='guard')=>({id:1,owner:1,slot:0,kind})
const coordinates=(east,south=356)=>Uint16Array.of(Math.round(east*32),Math.round(south*32))
const wrapped=angle=>Math.atan2(Math.sin(angle),Math.cos(angle))

function march(fps,jitter){
  const motion=new Locomotion(),guard=unit()
  let next=0,lastTime=-Infinity,minimum=Infinity,maximum=0
  for(let frame=0;frame<=fps*9;frame++){
    const now=frame*1000/fps
    const arrival=next*200+(next%2)*jitter
    if(now>=arrival){
      motion.push(next*2,coordinates(455+next*1.2),[guard],arrival)
      next++
    }
    const previous=guard.x,heading=guard.heading
    motion.advance(now)
    motion.sample(guard)
    assert.ok(motion.time>=lastTime)
    lastTime=motion.time
    assert.ok(Math.abs(wrapped(guard.heading-heading))<=12/fps)
    if(now>1000){
      const speed=(guard.x-previous)*fps
      maximum=Math.max(maximum,speed)
      minimum=Math.min(minimum,speed)
    }
  }
  assert.ok(minimum>5.3&&maximum<6.7,JSON.stringify({minimum,maximum}))
  assert.ok(Math.abs(guard.heading-Math.PI/2)<.01)
  assert.equal(motion.frames.length,6)
  return guard
}
for(const fps of [30,60,120]){
  const steady=march(fps,0),jitter=march(fps,40)
  assert.ok(Math.abs(steady.x-jitter.x)<.07)
  assert.ok(Math.abs(wrapped(steady.phase-jitter.phase))<.22)
}

const motion=new Locomotion(),guard=unit()
let maximumTurn=0
for(let frame=0;frame<=240;frame++){
  const now=frame*1000/60
  if(frame%12===0&&frame<=180){
    const offset=frame<=60?frame/10:frame<=120?12-frame/10:frame%24?.03125:0
    motion.push(frame/6,coordinates(455+offset),[guard],now)
  }
  const last=guard.heading
  motion.advance(now)
  motion.sample(guard)
  maximumTurn=Math.max(maximumTurn,Math.abs(wrapped(guard.heading-last)))
  if(frame===68)assert.ok(guard.heading>1.5)
  if(frame>=140)assert.ok(Math.abs(wrapped(guard.heading+Math.PI/2))<.1)
}
assert.ok(maximumTurn<.2)
assert.ok(Math.abs(guard.x-455)<.04&&guard.weight<.01)

const delayed=new Locomotion(),rider=unit('rider')
delayed.push(0,coordinates(455),[rider],0)
delayed.push(2,coordinates(457),[rider],200)
for(let now=200;now<1600;now+=16){
  delayed.advance(now)
  delayed.sample(rider)
}
assert.equal(delayed.time,300)
assert.ok(rider.x>457&&rider.x<=457.55&&rider.weight<.001)
delayed.push(16,coordinates(520),[rider],1600)
delayed.advance(1616)
delayed.sample(rider)
assert.equal(rider.x,520)
assert.equal(rider.weight,0)

const scene=Object.create(Scene.prototype)
const change={tick:30,capacity:2,add:[[0,1,1,'archer',55,0],[1,2,2,'heavy',100,0]],remove:[],shots:[],update:[]}
const positions=Uint16Array.of(455*32,356*32,461*32,356*32)
scene.diff(change)
scene.upload(positions,0)
scene.diff({...change,tick:32,capacity:0,add:[],shots:[0,1]})
scene.upload(positions,200)
const archer=scene.entities[0]
for(let now=0;now<=500;now+=10){
  scene.locomotion.advance(now)
  scene.advanceCombat(now)
  scene.locomotion.sample(archer)
  if(now===350)assert.equal(archer.attack.end.id,2)
  if(now===420)assert.equal(archer.attack.expires,0)
}
assert.ok(archer.attack.expires>500&&archer.heading>1.4)
scene.diff({...change,tick:34,capacity:0,remove:[1],add:[[1,3,2,'guard',112,0]]})
scene.upload(Uint16Array.of(455*32,356*32,500*32,356*32),510)
scene.locomotion.advance(530)
scene.advanceCombat(530)
scene.locomotion.sample(scene.entities[1])
assert.equal(scene.entities[1].x,500)
assert.equal(archer.attack,null)
assert.equal(scene.beams.length,0)
scene.clearReplication()
assert.equal(scene.locomotion.frames.length,0)
for(const [kind,part] of [['rider',joint.rider],['siege',joint.wheel],['guard',joint.blade],['archer',joint.string]]){
  const model=soldier(kind)
  assert.ok(model.attributes.limb.array.includes(part))
  model.dispose()
}
console.log('行军、抖动、掉头、断包、攻击时序与槽位复用通过')
