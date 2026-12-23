import {square,BLUEPRINT} from '../common.js'
import {columns} from '../land.js'
import {tile,centers,nearby,walk,adjacent,size,terrain,occupied} from '../atlas.js'

const sites=centers.filter((point,index)=>{
  if(!walk[index]||terrain[index]==='bridge'||adjacent[index].length<8)return false
  const tiles=nearby(point,26)
  return tiles.length>=32&&tiles.filter(key=>terrain[key]==='forest').length>=4&&
    tiles.filter(key=>['plain','fertile'].includes(terrain[key])).length>=10&&tiles.filter(key=>terrain[key]==='hill').length>=3
})
export function randomHome(random,teams,mines,owner){
  for(let tries=0;tries<6000;tries++){
    const home=sites[Math.floor(random()*sites.length)]
    const gap=tries<1000?88:tries<3000?70:54
    if(owner[tile(home)]||teams.some(team=>!team.eliminated&&(square(home,team.spawn)<gap*gap||team.buildings.some(item=>square(item,home)<40**2))))continue
    if(mines.some(mine=>square(home,mine)<16**2))continue
    return {...home}
  }
  throw Error('大陆没有足够的出生空间')
}
export const onLand=occupied
export class Routes {
  cache=new Map()
  blocks=new Map()
  reset(buildings){
    const walls=buildings.filter(item=>!item.left&&BLUEPRINT[item.kind].barrier)
    const signature=walls.map(item=>item.id).join(',')
    if(signature===this.signature)return
    this.signature=signature
    this.blocks=new Map(walls.map(item=>[tile(item),item]))
    this.cache.clear()
  }
  blocked(index,owner){
    const wall=this.blocks.get(index)
    return !walk[index]||!!(wall&&(wall.kind!=='gate'||wall.owner!==owner))
  }
  canStep(first,last,owner){
    if(first===last)return true
    if(this.blocked(last,owner))return false
    const delta=last-first
    if(Math.abs(delta)===columns||Math.abs(delta)===1)return true
    const side=Math.sign(delta)
    return !this.blocked(first+side*columns,owner)&&!this.blocked(last-side*columns,owner)
  }
  field(goal,owner){
    const target=tile(goal)
    if(!walk[target])return null
    const cacheKey=owner*size+target
    if(this.cache.has(cacheKey))return this.cache.get(cacheKey)
    const next=new Uint16Array(size)
    const queue=new Uint16Array(size)
    next[target]=target
    queue[0]=target
    let head=0,tail=1
    while(head<tail){
      const current=queue[head++]
      for(const neighbor of adjacent[current]){
        if(next[neighbor]||!this.canStep(current,neighbor,owner))continue
        next[neighbor]=current
        queue[tail++]=neighbor
      }
    }
    if(this.cache.size>=384)this.cache.delete(this.cache.keys().next().value)
    this.cache.set(cacheKey,next)
    return next
  }
  move(unit,goal,speed){
    const origin=tile(unit),target=tile(goal)
    let destination=goal
    if(origin!==target){
      let next=this.field(goal,unit.owner)?.[origin]
      if(!next)next=this.field(goal,0)?.[origin]
      if(!next)next=[...adjacent[origin]].sort((first,last)=>square(centers[first],goal)-square(centers[last],goal))[0]
      if(!next)return
      if(next!==target)destination=centers[next]
    }
    const east=destination.x-unit.x,south=destination.z-unit.z
    const length=Math.hypot(east,south)
    if(length<.01)return
    const ratio=Math.min(1,speed/length)
    const point={x:unit.x+east*ratio,z:unit.z+south*ratio}
    if(this.canStep(origin,tile(point),unit.owner))Object.assign(unit,point)
  }
}
export class Grid {
  cells=new Map()
  add(unit){
    const key=(Math.floor(unit.z/16)<<7)+Math.floor(unit.x/16)
    let list=this.cells.get(key)
    if(!list)this.cells.set(key,list=[])
    list.push(unit)
  }
  visit(point,radius,accept){
    const west=Math.floor((point.x-radius)/16),east=Math.floor((point.x+radius)/16)
    const north=Math.floor((point.z-radius)/16),south=Math.floor((point.z+radius)/16)
    for(let row=north;row<=south;row++)for(let column=west;column<=east;column++){
      const list=this.cells.get((row<<7)+column)
      if(!list)continue
      for(const unit of list){
        const range=square(point,unit)
        if(range<=radius*radius)accept(unit,range)
      }
    }
  }
}
