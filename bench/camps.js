import assert from 'node:assert/strict'
import {CampLife,residentsFor} from '../client/camps.js'
import {occupied} from '../atlas.js'

assert.deepEqual([0,10,30,60,120,240].map(residentsFor),[0,5,15,25,40,60])
const buildings=['hq','farm','arsenal','house','lumber'].map((kind,index)=>({
  kind,id:index+1,owner:1,flags:0,x:524+(index%3)*8,z:380+Math.floor(index/3)*8
}))
const life=new CampLife()
const seen=new Set()
const scene={
  entities:buildings,mines:[],beams:[],span:65,center:buildings[0],
  land:{height:()=>8},campFocus:{id:1,population:{total:30}},
  draw(kind,east,south){
    assert.ok(Number.isFinite(east)&&Number.isFinite(south))
    seen.add(kind)
  }
}
const snapshot=JSON.stringify(buildings)
let now=0
function advance(frames){
  for(let frame=0;frame<frames;frame++){
    now+=100
    life.update(scene,buildings,now)
  }
}
advance(300)
const camp=life.camps.get(1)
assert.equal(camp.people.length,15)
for(const kind of ['buyer','basket','stall','seller','cart','porter','farmer','smith','spark','child','seated','neighbor'])assert.ok(seen.has(kind),kind)
assert.ok(camp.streets.every(occupied))
assert.ok(camp.streets.every(point=>buildings.every(item=>point.x!==item.x||point.z!==item.z)))
scene.beams=[{start:buildings[0],end:buildings[1],expires:now+16000}]
advance(150)
assert.ok(camp.people.every(person=>person.retreat&&person.node===person.home))
advance(65)
assert.ok(camp.people.every(person=>!person.retreat))
scene.campFocus=null
advance(5)
assert.equal(camp.people.length,residentsFor(20))
scene.span=110
advance(1)
assert.equal(camp.people.length,5)
scene.span=140
seen.clear()
advance(10)
assert.equal(seen.size,0)
assert.equal(JSON.stringify(buildings),snapshot)
console.log('营地人口、赶集、劳作、避战和远景停播通过')
