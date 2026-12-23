import {BLUEPRINT,generator,square} from '../common.js'
import {occupied} from '../atlas.js'

const roles=['seller','buyer','porter','farmer','buyer','smith','child','child','neighbor','neighbor','cart','seated']
const directions=[[0,4],[4,0],[-4,0],[0,-4]]
const at=(base,east,south)=>({x:base.x+east,z:base.z+south})
const key=point=>point.x+point.z*1025
const active=building=>!(building.flags&(1|32|64))
const priority=building=>building.kind==='hq'?0:building.kind==='town'?1:BLUEPRINT[building.kind].beds?2:3

export function residentsFor(population){
  if(population<=30)return Math.ceil(population/2)
  if(population<=60)return 15+Math.ceil((population-30)/3)
  if(population<=120)return 25+Math.ceil((population-60)/4)
  return Math.min(60,40+Math.ceil((population-120)/6))
}

function streets(hub,obstacles,land){
  const nodes=new Map()
  const blocked=new Set(obstacles.map(key))
  for(let east=-28;east<=28;east+=4)for(let south=-28;south<=28;south+=4){
    const point=at(hub,east,south)
    if(blocked.has(key(point))||!occupied(point))continue
    const height=land.height(point.x,point.z)
    if(!height)continue
    nodes.set(key(point),{...point,height,links:[]})
  }
  for(const node of nodes.values())for(const [east,south] of directions){
    const other=nodes.get(key(at(node,east,south)))
    if(other&&Math.abs(node.height-other.height)<3&&occupied(at(node,east/2,south/2)))node.links.push(other)
  }
  const start=nodes.get(key(at(hub,0,4)))??[...nodes.values()].sort((first,last)=>square(first,hub)-square(last,hub))[0]
  if(!start)return []
  const reachable=new Set([start])
  for(const node of reachable)for(const other of node.links)reachable.add(other)
  return [...reachable]
}

function route(start,goal){
  const queue=[start],previous=new Map([[start,null]])
  for(const node of queue){
    if(node===goal)break
    for(const next of node.links)if(!previous.has(next)){
      previous.set(next,node)
      queue.push(next)
    }
  }
  const steps=[]
  for(let node=goal;node!==start;node=previous.get(node))steps.push(node)
  return steps
}

const nearest=(nodes,point)=>nodes.reduce((best,node)=>square(node,point)<square(best,point)?node:best)

class Camp {
  constructor(hub,buildings,obstacles,land){
    this.hub=hub
    this.people=[]
    this.random=generator(hub.id*9137)
    this.alertUntil=0
    this.streets=streets(hub,obstacles,land)
    if(!this.streets.length)return
    this.lanes=this.streets.filter(point=>square(point,hub)<=225)
    if(!this.lanes.length)this.lanes=[this.streets[0]]
    const entrance=building=>nearest(this.streets,at(building,0,4))
    this.homes=buildings.filter(item=>BLUEPRINT[item.kind].beds).map(entrance)
    if(!this.homes.length)this.homes.push(entrance(hub))
    this.fields=buildings.filter(item=>item.kind==='farm').map(entrance)
    this.depots=buildings.filter(item=>['depot','lumber','quarry','mill','fish','watermill'].includes(item.kind)).map(entrance)
    const forge=buildings.find(item=>item.kind==='arsenal')
    if(forge)this.forge=entrance(forge)
    const plaza=at(hub,0,8)
    const score=point=>square(point,plaza)+obstacles.reduce((cost,item)=>{
      const distance=square(point,item)
      return cost+(distance<28?95:distance<52?24:0)
    },0)
    const sites=this.lanes.filter(point=>point.links.length>=2).sort((first,last)=>score(first)-score(last))
    this.markets=[]
    for(const site of sites)if(this.markets.every(other=>square(site,other)>=36))this.markets.push(site)
    if(!this.markets.length)this.markets=[nearest(this.lanes,plaza)]
    this.square=this.lanes.filter(point=>square(point,this.markets[0])<=100&&point!==this.markets[0])
    if(!this.square.length)this.square=this.lanes
  }
  spawn(index){
    let role=roles[index%roles.length]
    const market=this.markets[Math.floor(index/roles.length)%this.markets.length]
    if(role==='seller'&&index>=this.markets.length*roles.length)role='buyer'
    if(role==='smith'&&(!this.forge||index>=roles.length))role='porter'
    if(role==='farmer'&&!this.fields.length)role='neighbor'
    const home=this.homes[index%this.homes.length]
    const choose=list=>list[Math.floor(this.random()*list.length)]
    const job=role==='seller'||role==='buyer'?market:role==='smith'?this.forge:
      role==='farmer'?choose(this.fields):role==='porter'||role==='cart'?choose(this.depots.length?this.depots:this.lanes):
      role==='child'?this.square[0]:role==='neighbor'?this.square[Math.floor(index/roles.length)%this.square.length]:choose(this.square)
    const side=index%2?1:-1
    const offset=role==='seller'?[0,-.64]:role==='buyer'?[.53*side,.99]:
      role==='neighbor'?[.65*side,0]:role==='seated'?[.69,.4]:[this.random()*.58-.29,0]
    const stationary=role==='seller'||role==='seated'||role==='smith'
    const node=stationary||index%3===1?job:home
    const phase=this.random()*6.28
    const leader=role==='child'&&side===1?this.people[index-1]:null
    this.people.push({role,home,job,node,offset,stationary,phase,side,leader,away:node===job,
      x:node.x+offset[0],z:node.z+offset[1],heading:0,steps:[],wait:this.random()*1.8,
      speed:(role==='child'?4.6:role==='cart'?1.65:2.4)+this.random()*.9})
  }
  travel(person,goal){
    person.steps=route(person.node,goal)
    person.wait=0
  }
  move(person,dt,alert){
    if(!person.steps.length){
      if(alert||person.stationary)return false
      person.wait-=dt
      if(person.wait>0)return false
      person.away=!person.away
      let goal=person.away?person.job:person.home
      if(person.role==='child')goal=person.leader?.node??this.square[Math.floor(this.random()*this.square.length)]
      else if(person.job===person.home&&!person.away)goal=this.lanes[Math.floor(this.random()*this.lanes.length)]
      this.travel(person,goal)
      if(!person.steps.length){person.wait=.7;return false}
    }
    const next=person.steps.at(-1)
    const east=next.x+person.offset[0]-person.x,south=next.z+person.offset[1]-person.z
    const distance=Math.hypot(east,south)
    const amount=Math.min(1,dt*(alert?5.8:person.speed)/Math.max(.001,distance))
    person.heading=Math.atan2(east,south)
    person.x+=east*amount
    person.z+=south*amount
    if(amount===1){
      person.node=person.steps.pop()
      person.wait=person.role==='child'?.18:1.3+this.random()*2.8
    }
    return true
  }
  draw(scene,now,dt,count){
    if(!this.streets.length)return
    this.people.length=Math.min(this.people.length,count)
    while(this.people.length<count)this.spawn(this.people.length)
    const danger=scene.beams.some(({start,end,expires})=>expires>now&&(square(start,this.hub)<484||square(end,this.hub)<484))
    if(danger)this.alertUntil=now+5000
    const alert=now<this.alertUntil
    const owner=this.hub.owner
    const time=now*.001
    for(const person of this.people){
      const {role,job,phase}=person
      if(role==='seller')scene.draw('stall',job.x,job.z,1,owner)
      if(role==='smith')scene.draw('anvil',job.x,job.z+.86,.85,owner)
      if(!!person.retreat!==alert){
        person.retreat=alert
        person.away=!alert
        this.travel(person,alert?person.home:job)
      }
      const walking=this.move(person,dt,alert)
      if(alert&&!walking)continue
      const working=!walking&&person.node===job
      if(working)person.heading=role==='buyer'||role==='farmer'?Math.PI:role==='neighbor'?-person.side*Math.PI/2:0
      const swing=Math.sin(time*(role==='smith'?6:3.6)+phase)
      const stride=walking?Math.sin(time*(alert?18:person.speed*3.7)+phase):working?2.5+.5*swing:0
      const bounce=walking?Math.abs(stride)*.055:Math.sin(time*2.7+phase)*.017
      const model=role==='buyer'&&!person.away&&!alert?'basket':role==='seated'&&walking?'neighbor':role
      const scale=role==='child'?.62:.84+.035*Math.sin(phase)
      scene.draw(model,person.x,person.z,scale,owner,bounce,person.heading,stride)
      if(working&&role==='smith'&&swing<-.55){
        for(const side of [-1,1])scene.draw('spark',job.x+side*(1+swing),job.z+.83,.85,owner,.78+2*(1+swing))
      }
    }
  }
}

export class CampLife {
  camps=new Map()
  nextScan=0
  last=0
  scan(scene,structures){
    const groups=new Map()
    for(const item of structures){
      if(!active(item))continue
      if(!groups.has(item.owner))groups.set(item.owner,[])
      groups.get(item.owner).push(item)
    }
    const units=new Map()
    for(const item of scene.entities)if(item&&!BLUEPRINT[item.kind])units.set(item.owner,(units.get(item.owner)??0)+1)
    const current=new Map()
    const obstacles=structures.concat(scene.mines)
    for(const [owner,items] of groups){
      const hub=items.reduce((best,item)=>priority(item)<priority(best)?item:best)
      if(priority(hub)>2||square(scene.center,hub)>(scene.span*1.7+38)**2)continue
      const beds=items.reduce((total,item)=>total+(BLUEPRINT[item.kind].beds??0),0)
      const population=scene.campFocus?.id===owner?scene.campFocus.population.total:Math.max(beds,units.get(owner)??0)
      const local=items.filter(item=>square(item,hub)<=28**2).sort((first,last)=>first.id-last.id)
      const nearby=obstacles.filter(item=>Math.abs(item.x-hub.x)<=32&&Math.abs(item.z-hub.z)<=32)
      const layout=[hub.id,...local.map(item=>item.id),0,...nearby.map(key)].join('/')
      let camp=this.camps.get(owner)
      if(!camp||camp.layout!==layout){
        camp=new Camp(hub,local,nearby,scene.land)
        camp.layout=layout
      }
      camp.count=residentsFor(population)
      current.set(owner,camp)
    }
    this.camps=current
  }
  update(scene,structures,now){
    if(scene.span>=140)return
    const dt=Math.min(.1,(now-this.last)*.001)
    this.last=now
    if(now>=this.nextScan){
      this.scan(scene,structures)
      this.nextScan=now+350
    }
    for(const camp of this.camps.values()){
      const density=scene.span<=80?1:(140-scene.span)/60
      camp.draw(scene,now,dt,Math.ceil(camp.count*density))
    }
  }
}
