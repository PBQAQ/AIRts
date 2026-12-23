import {randomBytes} from 'node:crypto'
import {STATS,BLUEPRINT,TYPES,generator,square,STOCK} from '../common.js'
import {tile,terrain,nearby,centers,walk} from '../atlas.js'
import {Grid,Routes} from './terrain.js'
import {initRecord,checkVictory,rules} from './standings.js'
import {deploy,resetArmy,advanceLives,newEra,refugeSites,nextInLine,expirePlayers} from './dynasty.js'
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
const emptyArmy=Object.fromEntries(TYPES.map(kind=>[kind,0]))
const sameKeys=(first,last)=>first.length===last.length&&first.every((key,index)=>key===last[index])

export class World {
  constructor(save={}){
    this.tick=save.tick??0
    this.seed=save.seed??randomBytes(4).readUInt32LE()
    this.next=save.next??1
    this.teams=save.teams??[]
    this.era=save.era??{number:1,start:0,leader:0}
    this.results=save.results??[]
    this.ruins=save.ruins??[]
    for(const team of this.teams)initRecord(team)
    this.mines=save.mines??[]
    this.stats={trained:0,kills:0,built:0,razed:0,ore:0,food:0,...save.stats}
    this.revision=0
    this.routes=new Routes()
    this.grid=new Grid()
    this.byId=new Map()
    this.domain=new Domain()
    this.shots=[]
    this.projectiles=save.projectiles??[]
    this.random=generator(this.seed+this.tick)
    expirePlayers(this)
    this.reindex()
    this.refresh()
  }
  record=record
  abandon(item){
    if(item.left)return
    this.ruins.push({id:item.id,kind:item.kind,x:item.x,z:item.z,owner:0,hp:item.hp,
      left:0,queue:0,ready:0,abandoned:true,connected:false,expires:this.tick+rules.ruins})
    this.dirty=true
  }
  serialize(){
    const {tick,seed,next,mines,stats,projectiles,era,results,ruins}=this
    const teams=this.teams.map(({domain,border,siteCache,power,...team})=>team)
    return {tick,seed,next,teams,mines,stats,projectiles,era,results,ruins}
  }
  reindex(){
    this.grid.clear()
    this.byId.clear()
    this.entities=this.ruins.slice()
    this.buildings=this.ruins.slice()
    for(const team of this.teams){
      this.buildings.push(...team.buildings)
      this.entities.push(...team.units,...team.buildings)
    }
    for(const item of this.entities){
      this.grid.add(item)
      this.byId.set(item.id,item)
    }
  }
  refresh(){
    this.domain.update(this)
    this.occupiedSites=null
    for(const team of this.teams){
      if(!team.eliminated){
        team.peak=Math.max(team.peak,team.linked)
        team.round.peak=Math.max(team.round.peak,team.peak)
      }
    }
    this.dirty=false
  }
  join(identity,bot=false){
    const id=this.teams.length+1
    const profile=validateIdentity(identity,this.teams)
    const team={id,key:bot?null:randomBytes(24).toString('hex'),bot,...profile,
      log:[],program:null,versions:[],version:0,spawn:{x:512,z:376}}
    initRecord(team,false)
    resetArmy(team,this.tick)
    this.teams.push(team)
    const queued=this.teams.some(other=>other!==team&&other.waiting<=this.tick)
    if(queued||!deploy(this,team)){
      team.waiting=this.tick
      this.refresh()
      this.revision++
      record(team,'等待安全的出生地')
    }
    return team
  }
  scatterOre(){
    for(const team of this.teams){
      if(team.eliminated)continue
      const sites=nearby(team.spawn,58).filter(key=>walk[key]&&terrain[key]!=='bridge'&&square(centers[key],team.spawn)>38**2&&
        this.mines.every(mine=>square(mine,centers[key])>21**2)&&this.teams.every(other=>other.inactive||square(other.spawn,centers[key])>34**2))
      if(sites.length)this.mines.push({id:this.mines.length+1,...centers[sites[Math.floor(this.random()*sites.length)]],rich:true})
    }
    this.refresh()
  }
  recruit(team,kind,origin){
    const id=this.next++
    team.units.push({id,owner:team.id,kind,hp:STATS[kind].hp,ready:0,task:0,x:origin.x+Math.cos(id)*2,z:origin.z+Math.sin(id)*2})
  }
  sites(team){
    const cached=team.siteCache
    const {version,used}=this.domain
    if(cached?.version===version)return cached
    const busy=this.occupiedSites??=new Set([...this.buildings,...this.mines].map(tile))
    const available=key=>walk[key]&&!busy.has(key)&&terrain[key]!=='bridge'
    const resources=[]
    for(const key of team.domain){
      if(this.domain.connected(team,key))resources.push(key*4+2*Number(used.has(key))+Number(busy.has(key)))
    }
    const border=Array.from(team.border).filter(available)
    if(cached&&cached.mines===this.mines&&cached.mineCount===this.mines.length&&
      sameKeys(cached.resources,resources)&&sameKeys(cached.border,border)){
      cached.version=version
      return cached
    }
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
      if(sites.length===128)break
    }
    const frontier=border.slice(0,72).map(key=>({...centers[key],land:terrain[key]}))
    team.siteCache={sites,frontier,version,resources,border,mines:this.mines,mineCount:this.mines.length}
    return team.siteCache
  }
  observation(team,view,kind='js'){
    const army={...emptyArmy}
    for(const unit of team.units)army[unit.kind]++
    const anchor=team.buildings.find(item=>BLUEPRINT[item.kind].root)??team.units[0]??team.spawn
    const population=census(team)
    const {sites,frontier}=team.buildings.some(item=>item.left)?{sites:[],frontier:[]}:
      team.exileUntil?{sites:refugeSites(this,team),frontier:[]}:this.sites(team)
    if(view)return {tick:this.tick,id:team.id,spawn:team.spawn,army,units:team.units,buildings:team.buildings,
      exile:Math.max(0,(team.exileUntil??0)-this.tick),memory:{...team.memory},population,sites,frontier,
      food:team.food,wood:team.wood,stone:team.stone,ore:team.ore,coin:team.coin,
      flow:team.flow,hunger:team.hunger,power:team.power,scout:[{x:anchor.x,z:anchor.z}],...view(team,anchor)}
    const rivals=[],enemies=[]
    let threats=0
    for(const other of this.teams){
      if(other===team||other.eliminated||other.shieldUntil>this.tick)continue
      const target=other.buildings[0]??other.units[0]
      if(!target)continue
      if(kind==='wasm'){
        rivals.push({id:other.id,distance:Math.round(Math.sqrt(square(anchor,target)))})
        continue
      }
      const fighters=other.units.filter(item=>STATS[item.kind].damage)
      threats+=fighters.filter(item=>square(item,anchor)<=38**2).length
      rivals.push({id:other.id,x:target.x,z:target.z,distance:Math.round(Math.sqrt(square(anchor,target))),
        towers:other.buildings.filter(item=>BLUEPRINT[item.kind].damage).length,hq:target.kind==='hq',army:fighters.length})
      for(const item of [...other.buildings,...other.units])enemies.push({id:item.id,owner:item.owner,kind:item.kind,x:item.x,z:item.z,hp:item.hp,abandoned:item.abandoned})
    }
    if(kind!=='wasm')for(const {id,owner,kind,x,z,hp} of this.ruins)enemies.push({id,owner,kind,x,z,hp,abandoned:true})
    const mines=this.mines.slice().sort(byDistance(anchor))
    return {tick:this.tick,id:team.id,spawn:team.spawn,army,units:team.units,buildings:team.buildings,
      era:this.era.number,life:team.life,exile:Math.max(0,(team.exileUntil??0)-this.tick),
      shield:Math.max(0,team.shieldUntil-this.tick),maintenance:team.maintenance??0,
      ...Object.fromEntries(STOCK.map(key=>[key,team[key]])),flow:team.flow,power:team.power,threats,
      population:{...population,total:team.population},capacity:population.capacity,hunger:team.hunger,debt:team.debt,
      land:team.area,linked:team.linked,sites,frontier,scout:[{x:anchor.x,z:anchor.z}],
      mines,rivals:rivals.sort((first,last)=>first.distance-last.distance),enemies,
      memory:team.memory,trained:team.trained,kills:team.kills,last:team.last}
  }
  validateSite(team,point){return validateSite(this,team,point)}
  async step(strategies,now=Date.now()){
    if(!this.teams.length){
      this.tick++
      this.era.start=this.tick
      return
    }
    if(expirePlayers(this,now)){
      this.reindex()
      this.refresh()
    }
    if(this.era.restart){
      this.shots=[]
      this.tick++
      if(checkVictory(this))newEra(this)
      return
    }
    const plans=[],pending=[]
    let view
    for(const team of this.teams){
      if(team.eliminated||!team.program)continue
      const command=strategies.commander?.(team)
      if(command){
        view??=strategies.commanderView(this)
        plans[team.id]=strategies.decideCommander(team,this.observation(team,view),command)
      }else pending.push(strategies.decide(team,this.observation(team,null,team.program.kind)).then(plan=>{plans[team.id]=plan}))
    }
    if(pending.length)await Promise.all(pending)
    for(let index=0;index<this.teams.length;index++){
      const team=this.teams[(index+this.tick)%this.teams.length]
      if(team.eliminated||!team.program)continue
      const plan=plans[team.id]??{}
      economy(this,team,plan)
      march(this,team,plan)
    }
    this.reindex()
    const casualties=combat(this)
    this.tick++
    const revision=this.revision,ruins=this.ruins.length
    advanceLives(this)
    if(casualties||this.revision!==revision||this.ruins.length!==ruins)this.reindex()
    if(this.dirty||this.tick%5===0)this.refresh()
    if(checkVictory(this))newEra(this)
    else if(!this.era.restart&&this.tick%50===0)nextInLine(this)
  }
}
