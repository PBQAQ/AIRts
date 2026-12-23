import {PositionStream} from '../codec.js'
import {statistics} from '../sim/network.js'

export class Baseline {
  capacity=0
  map=new Map()
  frame(world,socket){
    const selected=world.entities.filter(item=>item.hp)
    const alive=new Set(selected.map(item=>item.id))
    const add=[],remove=[],update=[],shots=[]
    const resizing=!this.capacity||selected.length>this.capacity||this.capacity>Math.max(128,selected.length*3)
    if(resizing){
      this.map.clear()
      this.available=[]
      this.capacity=Math.max(128,Math.ceil(selected.length*1.15/128)*128)
      this.writer=new PositionStream(this.capacity)
      this.coords=new Uint16Array(this.capacity*2)
      for(let slot=this.capacity-1;slot>=0;slot--)this.available.push(slot)
    }
    for(const [id,entry] of this.map){
      if(alive.has(id))continue
      remove.push(entry.slot)
      this.available.push(entry.slot)
      this.map.delete(id)
    }
    for(const item of selected){
      const flags=(item.left?1:0)|(item.queue?2:0)|(item.staffed?4:0)|(item.offline?8:0)|
        (item.task===6?16:0)|(item.connected===false?32:0)|(item.abandoned?64:0)
      let entry=this.map.get(item.id)
      if(!entry||entry.owner!==item.owner){
        entry={slot:entry?.slot??this.available.pop(),hp:item.hp,flags,owner:item.owner}
        this.map.set(item.id,entry)
        add.push([entry.slot,item.id,item.owner,item.kind,item.hp,flags])
      }else if(entry.hp!==item.hp||entry.flags!==flags){
        entry.hp=item.hp
        entry.flags=flags
        update.push(entry.slot,item.hp,flags)
      }
      this.coords[entry.slot*2]=Math.round(item.x*32)
      this.coords[entry.slot*2+1]=Math.round(item.z*32)
    }
    for(const [from,to] of world.shots){
      if(alive.has(from)&&alive.has(to))shots.push(this.map.get(from).slot,this.map.get(to).slot)
    }
    let bytes=this.writer.encode(this.coords,world.tick).byteLength
    if(resizing||add.length||remove.length||update.length||shots.length)
      bytes+=Buffer.byteLength(JSON.stringify({type:'diff',capacity:resizing?this.capacity:0,add,remove,update,shots}))
    if(resizing||world.tick%5===0){
      const overlay=[]
      for(const faction of world.teams)for(const key of faction.domain){
        overlay.push(key,world.domain.supplied[key]?faction.id:-faction.id)
      }
      const layer=JSON.stringify({type:'land',overlay,vision:null})
      if(this.lastLayer!==layer){bytes+=Buffer.byteLength(layer);this.lastLayer=layer}
      bytes+=Buffer.byteLength(JSON.stringify(statistics(world,socket)))
    }
    return bytes
  }
}
