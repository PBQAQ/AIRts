import {PositionStream} from '../codec.js'
import {encodeFrame} from '../replication.js'
import {TYPES,BUILDINGS,STOCK} from '../common.js'
import {census} from './economy.js'
import {size} from '../atlas.js'

function flagsFor(item){
  return (item.left?1:0)|(item.queue?2:0)|(item.staffed?4:0)|(item.offline?8:0)|
    (item.task===6?16:0)|(item.connected===false?32:0)|(item.abandoned?64:0)
}

export function send(socket,type,payload={}){
  if(socket.readyState===1)socket.send(JSON.stringify({type,...payload}))
}

export function statistics(world,socket){
  const team=socket.own&&!socket.own.eliminated?socket.own:socket.selected
  return {type:'stats',tick:world.tick,totals:world.stats,players:world.teams.filter(team=>!team.eliminated).length,
    count:world.entities.length-world.buildings.length,buildings:world.buildings.length,
    battle:world.battle??null,
    focus:team&&{id:team.id,spawn:team.spawn,ore:team.ore,food:team.food,power:team.power,
      stock:STOCK.map(key=>team[key]),flow:team.flow,population:{...census({...team}),total:team.population},
      hunger:team.hunger,debt:team.debt,area:team.area,linked:team.linked,
      details:team.buildings.map(item=>[item.id,item.output,item.zone,item.training]),
      harvested:team.harvested,farmers:team.units.filter(unit=>unit.task===6).length,
      troops:TYPES.map(kind=>team.units.filter(item=>item.kind===kind).length),
      structures:BUILDINGS.map(kind=>team.buildings.filter(item=>item.kind===kind).length),
      projects:team.buildings.filter(item=>item.left||item.queue).map(item=>[item.kind,item.left,item.queue]),
      mined:team.mined,kills:team.kills,trained:team.trained,eliminated:team.eliminated,
      ...(team===socket.own&&{log:team.log.slice(0,4),runs:team.runs,failures:team.failures,
        lastTick:team.lastTick,kind:team.program?.kind,version:team.version,undo:team.versions.length>0,reason:team.last})}}
}

export class Projection {
  epoch=0
  constructor(){
    this.reset()
  }
  reset(){
    this.map=new Map()
    this.available=[]
    this.capacity=0
    this.epoch++
    this.writer=new PositionStream(0)
    this.coords=new Uint16Array(0)
    this.land=new Int32Array(size)
    this.landVersion=null
    this.revision=null
    this.lastStats=null
    this.pendingShots=[]
  }
  grow(count){
    const capacity=Math.ceil(count/128)*128
    const coords=new Uint16Array(capacity*2)
    coords.set(this.coords)
    this.coords=coords
    this.writer.grow(capacity)
    for(let slot=capacity-1;slot>=this.capacity;slot--)this.available.push(slot)
    this.capacity=capacity
  }
  frame(world,socket){
    const full=!this.capacity
    for(const shot of world.shots)this.pendingShots.push(shot)
    if(!full&&!socket.refresh&&world.tick%2!==0)return
    const selected=world.entities.filter(item=>item.hp)
    if(full||selected.length>this.capacity)this.grow(Math.max(1,selected.length))
    const alive=new Set(selected.map(item=>item.id))
    const add=[],remove=[],update=[],shots=[]
    for(const [id,entry] of this.map){
      if(alive.has(id))continue
      remove.push(entry.slot)
      this.available.push(entry.slot)
      this.map.delete(id)
    }
    for(const item of selected){
      const flags=flagsFor(item)
      let entry=this.map.get(item.id)
      if(!entry||entry.owner!==item.owner){
        const slot=entry?.slot??this.available.pop()
        entry={slot,hp:item.hp,flags,owner:item.owner}
        this.map.set(item.id,entry)
        add.push([slot,item.id,item.owner,item.kind,item.hp,flags])
      }else if(entry.hp!==item.hp||entry.flags!==flags){
        entry.hp=item.hp
        entry.flags=flags
        update.push(entry.slot,item.hp,flags)
      }
      this.coords[entry.slot*2]=Math.round(item.x*32)
      this.coords[entry.slot*2+1]=Math.round(item.z*32)
    }
    for(const [from,to] of this.pendingShots){
      if(alive.has(from)&&alive.has(to))shots.push(this.map.get(from).slot,this.map.get(to).slot)
    }
    this.pendingShots=[]
    const land=[]
    if(full||this.landVersion!==world.domain.version){
      for(let key=0;key<size;key++){
        const owner=world.domain.owner[key]
        const value=world.domain.supplied[key]?owner:-owner
        if(this.land[key]===value)continue
        land.push(key,value)
        this.land[key]=value
      }
      this.landVersion=world.domain.version
    }
    const changed=full||this.revision!==world.revision
    const roster=changed&&{
      list:world.teams.map(team=>[team.id,team.name,team.spawn.x,team.spawn.z,team.bot,team.flag,team.eliminated]),
      mines:world.mines.map(item=>[item.id,item.x,item.z,item.rich])
    }
    const team=socket.selected
    const focus=(changed||socket.refresh)&&{id:team?.id??0,own:socket.own?.id??0,spawn:team?.spawn,
      editable:!!team&&team===socket.own&&!team.eliminated}
    const refresh=focus||Math.floor(world.tick/5)!==Math.floor(this.lastStats.tick/5)
    const stats=refresh?JSON.parse(JSON.stringify(statistics(world,socket))):null
    const positions=this.writer.encode(this.coords,world.tick)
    socket.send(encodeFrame({epoch:this.epoch,full,roster,focus,previous:this.lastStats,
      stats,land,add,remove,update,shots,positions}))
    if(stats)this.lastStats=stats
    this.revision=world.revision
    socket.refresh=false
  }
}
