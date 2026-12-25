import {World} from './world.js'
import {STATS,BLUEPRINT,FLAGS,STOCK,square} from '../common.js'
import {advanceFront} from './front.js'
import {program,selectPlan} from './execute.js'
import {census,economy,regenerate} from './economy.js'
import {march,combat} from './combat.js'
import {recordLife,standings} from './standings.js'
import {chronicle} from './nations.js'
import example from '../sdk/strategy.json' with {type:'json'}

const sample={kind:'rules',code:JSON.stringify(example)}
const orders={
  draft:{name:'募兵令',wood:36,coin:65,ore:12},
  march:{name:'神行令',wood:18,coin:35,ore:12},
  siege:{name:'攻城令',wood:18,coin:35,ore:12}
}

export function score(team){
  return team.linked+(team.round.points??0)+5*team.kills+150*(team.round.conquests??0)
}

function grant(team,reward,bounty=false){
  const prior=team.coin
  for(const key of STOCK){
    if(!reward[key])continue
    const capacity=key==='food'?census(team).storage:9999
    team[key]=Math.min(capacity,team[key]+reward[key])
  }
  if(bounty)team.round.bounty=(team.round.bounty??0)+team.coin-prior
}

export class Match extends World {
  score=score
  constructor(save={},previous=null,multiplayer=false){
    super(save,true)
    this.multiplayer=multiplayer
    if(!this.teams.length&&(!multiplayer||previous)){
      this.era.number=(previous?.era.number??0)+1
      this.results=previous?.results??[]
      for(const old of previous?.teams??[]){
        const team=this.place(old,old.program,old.bot)
        Object.assign(team,{key:old.key,history:old.history,life:old.life+1,career:old.career,
          version:old.version,versions:old.versions,lastSeenAt:old.lastSeenAt})
      }
      if(!previous)this.place({name:'我的势力',flag:FLAGS[0].name},sample,false)
      this.fill()
    }
  }
  place(identity,input,bot){
    const compiled=program(input,true)
    const team=this.join(identity,bot)
    if(team.eliminated){
      this.teams.pop()
      throw Error('暂时没有安全的出生点')
    }
    team.program=compiled
    team.version=1
    return team
  }
  fill(){
    while(this.teams.length<15){
      const flag=FLAGS[this.teams.length].name
      let name=flag+'军'
      while(this.teams.some(team=>team.name===name))name+='团'
      this.place({name,flag},sample,true)
    }
    this.scatterOre()
    this.era.contested=true
    this.nextOrder(300)
  }
  enter(message){
    const team=this.place(message,message,false)
    if(this.teams.length===1)this.fill()
    this.era.leader=0
    return team
  }
  nextOrder(start){
    const bag=this.era.bag?.length?this.era.bag:Object.keys(orders)
    const [kind]=bag.splice(Math.floor(this.random()*bag.length),1)
    this.era.bag=bag
    this.era.supply={kind,start,end:start+350}
  }
  advanceOrder(){
    const {supply}=this.era
    this.order=null
    if(this.tick>=supply.end){
      this.nextOrder(supply.start+600)
      return
    }
    if(this.tick<supply.start)return
    this.order=supply.kind
    if(this.tick===supply.start){
      const reward=orders[this.order]
      for(const team of this.teams)if(!team.eliminated)grant(team,reward)
      chronicle(this,'军需抵达 · '+reward.name+'生效 35 秒')
    }
  }
  rewardKill(winner,victim){
    grant(winner,{coin:40,wood:20,ore:8},true)
    winner.siegeUntil=this.tick+200
    for(const unit of winner.units){
      const spec=STATS[unit.kind]
      if(unit.hp&&spec.damage&&square(unit,victim)<=16**2)unit.hp=Math.min(spec.hp,unit.hp+20)
    }
  }
  eliminate(){
    for(const team of this.teams){
      if(team.eliminated||team.buildings.some(item=>item.hp&&!item.left&&BLUEPRINT[item.kind].root))continue
      const winner=this.teams[team.lastHitBy-1]
      if(winner){
        winner.round.conquests=(winner.round.conquests??0)+1
        grant(winner,{coin:400,wood:200,ore:80,food:200,stone:80},true)
      }
      const reason=winner?'被'+winner.name+'淘汰':'失去补给中心'
      chronicle(this,team.name+reason)
      recordLife(this,team,reason)
      team.eliminated=true
      team.units=[]
      team.buildings=[]
      this.projectiles=this.projectiles.filter(shot=>shot.owner!==team.id)
      this.dirty=true
    }
  }
  settle(){
    const alive=this.teams.filter(team=>!team.eliminated)
    if(alive.length>1)return false
    const winner=alive[0]
    if(winner&&this.era.leader!==winner.id){
      this.era.leader=winner.id
      this.era.since=this.tick
      chronicle(this,winner.name+'独领天下，守住 60 秒即可统一')
    }
    if(winner&&this.tick-this.era.since<600)return false
    const reason=winner?'一统天下':'同归于尽'
    if(winner){
      winner.career.wins++
      recordLife(this,winner,reason)
    }
    this.results.unshift({era:this.era.number,duration:this.tick,winner:winner?.name,reason,
      score:winner?score(winner):0,linked:winner?.linked,peak:winner?.peak,kills:winner?.kills,
      version:winner?.version,events:this.era.events,honors:winner?{'一统天下':winner.name}:{}})
    this.results.length=Math.min(50,this.results.length)
    for(const team of this.teams){
      team.career.games++
      team.career.land+=team.round.peak
      team.career.best=Math.max(team.career.best,team.round.peak)
      team.career.kills+=team.kills
    }
    return true
  }
  rankings(owner=this.multiplayer?null:this.teams[0]){
    const table=standings(this,owner)
    for(const row of table.overall){
      const team=this.teams[row.id-1]
      row.score=score(team)
      row.bounty=team.round.bounty??0
      if(team.eliminated)row.status='已淘汰'
    }
    table.current=table.overall.slice().sort((first,last)=>last.score-first.score||last.linked-first.linked||first.id-last.id).map(row=>row.id)
    return table
  }
  step(){
    if(!this.teams.length)return false
    this.advanceOrder()
    advanceFront(this)
    for(let index=0;index<this.teams.length;index++){
      const team=this.teams[(index+this.tick)%this.teams.length]
      if(team.eliminated)continue
      const plan=selectPlan(team.program,team,this.tick)
      team.runs++
      team.lastTick=this.tick
      economy(this,team,plan)
      march(this,team,plan)
    }
    this.reindex()
    regenerate(this)
    const casualties=combat(this)
    this.tick++
    this.eliminate()
    if(casualties||this.dirty)this.reindex()
    if(this.dirty||this.tick%5===0)this.refresh()
    return this.settle()
  }
}
