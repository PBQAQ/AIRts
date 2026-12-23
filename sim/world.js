import {randomBytes} from 'node:crypto'
import {STATS,BLUEPRINT,TYPES,generator,square,STOCK} from '../common.js'
import {tile,terrain,nearby,centers,walk} from '../atlas.js'
import {Grid,Routes,randomHome} from './terrain.js'
import {validateIdentity} from './players.js'
import {Domain} from './domain.js'
import {census,economy,validateSite} from './economy.js'
import {march,combat} from './combat.js'

export function record(team,message){
  team.log.unshift({ts:Date.now(),message})
  if(team.log.length>12)team.log.pop()
}
const byDistance=point=>(first,second)=>square(point,first)-square(point,second)
const harvesters=['farm','lumber','quarry','depot','fish','watermill']

export class World {
  constructor(save={}){
    this.tick=save.tick??0
    this.seed=save.seed??randomBytes(4).readUInt32LE()
    this.next=save.next??1
    this.teams=save.teams??[]
    this.mines=save.mines??[]
    this.stats={trained:0,kills:0,built:0,razed:0,ore:0,food:0,...save.stats}
    this.revision=0
    this.routes=new Routes()
    this.grid=new Grid()
    this.domain=new Domain()
    this.shots=[]
    this.projectiles=save.projectiles??[]
    this.random=generator(this.seed+this.tick)
    this.reindex()
    this.refresh()
  }
  record=record
  serialize(){
    const {tick,seed,next,mines,stats,projectiles}=this
    const teams=this.teams.map(({domain,border,siteCache,power,...team})=>team)
    return {tick,seed,next,teams,mines,stats,projectiles}
  }
  reindex(){
    this.grid.cells.clear()
    this.entities=[]
    this.buildings=[]
    for(const team of this.teams){
      this.buildings.push(...team.buildings)
      this.entities.push(...team.units,...team.buildings)
    }
    for(const item of this.entities)this.grid.add(item)
  }
  refresh(){
    this.domain.update(this)
    for(const team of this.teams){
      team.siteCache=null
    }
    this.dirty=false
  }
  join(identity,bot=false){
    const id=this.teams.length+1
    const profile=validateIdentity(identity,this.teams)
    const spawn=randomHome(this.random,this.teams,this.mines,this.domain.owner)
    const team={id,key:bot?null:randomBytes(24).toString('hex'),bot,...profile,spawn,
      units:[],buildings:[],log:[],memory:{},program:null,versions:[],failures:0,version:0,
      food:72,wood:105,stone:16,ore:8,coin:65,population:10,hunger:0,debt:false,flow:{},
      harvested:0,mined:0,kills:0,trained:0,runs:0,lastTick:null,eliminated:false}
    this.revision++
    const sites=nearby(spawn,18).filter(key=>walk[key]&&square(centers[key],spawn)>81&&terrain[key]!=='bridge'&&!this.mines.some(mine=>tile(mine)===key))
    this.mines.push({id:this.mines.length+1,...centers[sites[Math.floor(this.random()*sites.length)]],rich:false})
    const hq={id:this.next++,owner:id,kind:'hq',...spawn,hp:BLUEPRINT.hq.hp,left:0,queue:0,ready:0}
    team.buildings.push(hq)
    this.teams.push(team)
    this.recruit(team,'worker',hq)
    this.recruit(team,'worker',hq)
    this.reindex()
    this.refresh()
    record(team,'大本营已建立，工人等待指令')
    return team
  }
  scatterOre(){
    for(const team of this.teams){
      const sites=nearby(team.spawn,58).filter(key=>walk[key]&&terrain[key]!=='bridge'&&square(centers[key],team.spawn)>38**2&&
        this.mines.every(mine=>square(mine,centers[key])>21**2)&&this.teams.every(other=>square(other.spawn,centers[key])>34**2))
      if(sites.length)this.mines.push({id:this.mines.length+1,...centers[sites[Math.floor(this.random()*sites.length)]],rich:true})
    }
    this.refresh()
  }
  recruit(team,kind,origin){
    const id=this.next++
    team.units.push({id,owner:team.id,kind,hp:STATS[kind].hp,ready:0,task:0,x:origin.x+Math.cos(id)*2,z:origin.z+Math.sin(id)*2})
  }
  sites(team){
    if(team.siteCache)return team.siteCache
    const busy=new Set([...this.buildings,...this.mines].map(tile))
    const available=key=>walk[key]&&!busy.has(key)&&terrain[key]!=='bridge'
    const sites=[]
    for(const key of team.domain){
      if(!available(key)||!this.domain.connected(team,key))continue
      const point=centers[key]
      const site={...point,land:terrain[key]}
      for(const kind of harvesters){
        const output=this.domain.yieldAt(this,team,{...point,kind})
        if(output)site[kind]=output
      }
      sites.push(site)
    }
    const frontier=Array.from(team.border).filter(available).map(key=>({...centers[key],land:terrain[key]}))
    team.siteCache={sites,frontier}
    return team.siteCache
  }
  observation(team){
    const army=Object.fromEntries(TYPES.map(kind=>[kind,0]))
    for(const unit of team.units)army[unit.kind]++
    const anchor=team.buildings.find(item=>BLUEPRINT[item.kind].root)??team.units[0]??team.spawn
    const rivals=[],enemies=[]
    let threats=0
    for(const other of this.teams){
      if(other===team||other.eliminated)continue
      const target=other.buildings[0]??other.units[0]
      if(!target)continue
      const fighters=other.units.filter(item=>STATS[item.kind].damage)
      threats+=fighters.filter(item=>square(item,anchor)<=38**2).length
      rivals.push({id:other.id,x:target.x,z:target.z,distance:Math.round(Math.sqrt(square(anchor,target))),
        towers:other.buildings.filter(item=>BLUEPRINT[item.kind].damage).length,hq:target.kind==='hq',army:fighters.length})
      for(const item of [...other.buildings,...other.units])enemies.push({id:item.id,owner:item.owner,kind:item.kind,x:item.x,z:item.z,hp:item.hp,abandoned:item.abandoned})
    }
    const mines=this.mines.slice().sort(byDistance(anchor))
    const population=census(team)
    const {sites,frontier}=team.buildings.some(item=>item.left)?{sites:[],frontier:[]}:this.sites(team)
    return {tick:this.tick,id:team.id,spawn:team.spawn,army,units:team.units,buildings:team.buildings,
      ...Object.fromEntries(STOCK.map(key=>[key,team[key]])),flow:team.flow,power:team.power,threats,
      population:{...population,total:team.population},capacity:population.capacity,hunger:team.hunger,debt:team.debt,
      land:team.area,linked:team.linked,sites:sites.slice(0,128),frontier:frontier.slice(0,72),scout:[{x:anchor.x,z:anchor.z}],
      mines,rivals:rivals.sort((first,last)=>first.distance-last.distance),enemies,
      memory:team.memory,trained:team.trained,kills:team.kills,last:team.last}
  }
  validateSite(team,point){return validateSite(this,team,point)}
  async step(strategies){
    const plans=new Map(),pending=[]
    for(const team of this.teams){
      if(team.eliminated||!team.program)continue
      pending.push(strategies.decide(team,this.observation(team)).then(plan=>plans.set(team,plan)))
    }
    if(pending.length)await Promise.all(pending)
    for(let index=0;index<this.teams.length;index++){
      const team=this.teams[(index+this.tick)%this.teams.length]
      if(team.eliminated||!team.program)continue
      const plan=plans.get(team)??{}
      economy(this,team,plan)
      march(this,team,plan)
    }
    this.reindex()
    combat(this)
    this.tick++
    this.reindex()
    if(this.dirty||this.tick%5===0)this.refresh()
  }
}
