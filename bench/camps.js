import assert from 'node:assert/strict'
import {CampLife,residentsFor} from '../legacy/client/camps.js'
import {occupied,size,tile} from '../atlas.js'
import {columns} from '../land.js'
import {Scene} from '../legacy/client/scene.js'

assert.deepEqual([0,10,30,60,120,240].map(residentsFor),[0,10,30,50,80,120])
const buildings=['hq','farm','arsenal','house','lumber'].map((kind,index)=>({
  kind,id:index+1,owner:1,flags:0,x:524+(index%3)*8,z:380+Math.floor(index/3)*8
}))
const life=new CampLife()
const seen=new Set()
const scene={
  entities:buildings,mines:[],beams:[],span:65,center:buildings[0],
  land:{height:()=>8},campFocus:{id:1,population:{total:30}},
  draw(kind,east,south,scale,owner,bounce,heading,stride,opacity){
    assert.ok(Number.isFinite(east)&&Number.isFinite(south))
    assert.ok(opacity>0&&opacity<=1)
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
advance(1)
const camp=life.camps.get(1)
assert.equal(camp.people.length,1)
assert.ok(camp.people[0].presence>0&&camp.people[0].presence<1)
advance(299)
assert.equal(camp.people.length,30)
for(const kind of ['buyer','basket','stall','seller','cart','porter','farmer','smith','spark','child','seated','neighbor'])assert.ok(seen.has(kind),kind)
assert.ok(camp.streets.every(occupied))
assert.ok(camp.streets.every(point=>buildings.every(item=>point.x!==item.x||point.z!==item.z)))
scene.beams=[{start:buildings[0],end:buildings[1],expires:now+16000}]
advance(150)
assert.ok(camp.people.every(person=>person.retreat&&person.node===person.home))
advance(80)
assert.ok(camp.people.every(person=>!person.retreat))
const original=camp.people.slice()
const buyer=original[1]
const checkPosition=()=>{
  for(const person of original){
    assert.equal(camp.people.find(item=>item.index===person.index),person)
    assert.equal(person.presence,1)
  }
}
const previous={x:buyer.x,z:buyer.z}
const destination=buyer.job
const phase=buyer.phase
life.scan(scene,[...buildings].reverse().map(item=>({...item})))
assert.equal(life.camps.get(1),camp)
checkPosition()
const newHouse={id:99,kind:'house',x:548,z:380,flags:0,owner:1}
life.scan(scene,[...buildings,newHouse])
assert.equal(life.camps.get(1),camp)
assert.equal(buyer.job,destination)
assert.equal(buyer.phase,phase)
assert.deepEqual({x:buyer.x,z:buyer.z},previous)
checkPosition()
const replica={campLife:life}
Scene.prototype.clearReplication.call(replica)
assert.equal(replica.campLife,life)
scene.campFocus=null
advance(5)
assert.equal(camp.people.length,30)
assert.ok(camp.people.some(person=>person.leaving))
for(let frame=0;frame<240;frame++){
  const previousCount=camp.people.length
  advance(1)
  assert.ok(Math.abs(previousCount-camp.people.length)<=1)
}
assert.equal(camp.people.length,residentsFor(20))
scene.span=110
advance(20)
assert.equal(camp.people.filter(person=>person.detail>0).length,10)
scene.span=140
advance(20)
seen.clear()
advance(10)
assert.equal(seen.size,0)
scene.span=65
advance(25)
for(const person of camp.people){
  assert.equal(person,original[person.index])
  assert.equal(person.detail,1)
}
scene.campFocus={id:1,population:{total:240}}
for(let frame=0;frame<400;frame++){
  const previousCount=camp.people.length
  advance(1)
  assert.ok(camp.people.length-previousCount<=1)
}
assert.equal(camp.people.length,120)
scene.span=140
advance(1)
assert.ok(camp.people.every(person=>person.detail>.7))
assert.equal(JSON.stringify(buildings),snapshot)
const owners=new Int32Array(size)
for(let row=36;row<40;row++)for(let column=36;column<52;column++)owners[row*columns+column]=1
const settlements=['hq','farm','lumber'].map((kind,index)=>({kind,id:index+1,owner:1,flags:0,x:300+32*index,z:300}))
const territory=new CampLife()
const view={...scene,influence:{owners},entities:settlements,span:65,center:{x:348,z:300},campFocus:{id:1,population:{total:30}}}
for(let frame=0;frame<200;frame++)territory.update(view,settlements,frame*100)
const areas=[...territory.camps.values()]
assert.equal(areas.length,4)
assert.ok(areas.every(area=>area.people.length>=2))
assert.ok(areas.some(area=>area.hub.x>=384&&area.people.some(person=>person.x>=384)))
assert.ok(areas.some(area=>area.hub.kind==='farm'&&area.people.some(person=>person.role==='farmer')))
assert.ok(areas.every(area=>area.streets.every(point=>owners[tile(point)]===1)))
assert.ok(areas.reduce((sum,area)=>sum+area.people.length,0)>residentsFor(30))
console.log('跨区居民分布',areas.map(area=>area.people.length))
console.log('营地人口、赶集、劳作、避战、逐人过渡、重建与缩放连续性通过')
