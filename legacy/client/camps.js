import {BLUEPRINT,generator,square} from '../../common.js'
import {centers,occupied,tile,walk} from '../../atlas.js'

const roles=['seller','buyer','porter','farmer','buyer','smith','child','child','neighbor','neighbor','cart','seated']
const fieldRoles=['farmer','porter','cart','neighbor','neighbor','farmer','porter','child','child']
const roadRoles=['porter','neighbor','cart','neighbor','seated','porter','child','child']
const directions=[[0,4],[4,0],[-4,0],[0,-4]]
const at=(base,east,south)=>({x:base.x+east,z:base.z+south})
const key=point=>point.x+point.z*1025
const active=building=>!(building.flags&(1|32|64))
const priority=building=>building.kind==='hq'?0:building.kind==='town'?1:BLUEPRINT[building.kind].beds?2:3
const ease=value=>value*value*(3-2*value)
const approach=(value,target,step)=>value+Math.max(-step,Math.min(step,target-value))

export function residentsFor(population){
  if(population<=30)return population
  if(population<=60)return 30+Math.ceil((population-30)*2/3)
  if(population<=120)return 50+Math.ceil((population-60)/2)
  return Math.min(120,80+Math.ceil((population-120)/3))
}

function streets(hub,obstacles,land,previous,cells){
  const existing=new Map(previous.map(node=>[key(node),node]))
  const nodes=new Map()
  const blocked=new Set(obstacles.map(key))
  for(let east=-28;east<=28;east+=4)for(let south=-28;south<=28;south+=4){
    const point=at(hub,east,south)
    if(blocked.has(key(point))||!occupied(point))continue
    if(cells&&!cells.has(tile(point)))continue
    const height=land.height(point.x,point.z)
    if(!height)continue
    const node=existing.get(key(point))??{...point,height,links:[]}
    node.east=point.x+(cells&&!cells.has(tile(at(point,-1,0)))?1.15:0)
    node.south=point.z+(cells&&!cells.has(tile(at(point,0,-1)))?1.15:0)
    node.links.length=0
    nodes.set(key(point),node)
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
  if(!previous.has(goal))return []
  const steps=[]
  for(let node=goal;node!==start;node=previous.get(node))steps.push(node)
  return steps
}

const nearest=(nodes,point)=>nodes.reduce((best,node)=>square(node,point)<square(best,point)?node:best)

class Camp {
  constructor(hub){
    this.hub=hub
    this.people=[]
    this.random=generator(hub.id*9137)
    this.alertUntil=0
    this.changeIn=0
    this.shown=0
    this.streets=[]
    this.markets=[]
  }
  rebuild(hub,buildings,obstacles,land,cells){
    this.hub=hub
    this.streets=streets(hub,obstacles,land,this.streets,cells)
    if(!this.streets.length)return
    this.lanes=cells?this.streets:this.streets.filter(point=>square(point,hub)<=225)
    if(!this.lanes.length)this.lanes=[this.streets[0]]
    const entrance=building=>nearest(this.streets,at(building,0,4))
    this.homes=buildings.filter(item=>BLUEPRINT[item.kind].beds).map(entrance)
    this.residential=this.homes.length>0
    if(!this.residential)this.homes=this.lanes
    this.fields=buildings.filter(item=>item.kind==='farm').map(entrance)
    this.depots=buildings.filter(item=>['depot','lumber','quarry','mill','fish','watermill'].includes(item.kind)).map(entrance)
    const forge=buildings.find(item=>item.kind==='arsenal')
    this.forge=forge?entrance(forge):null
    const plaza=at(hub,0,8)
    const score=point=>square(point,plaza)+obstacles.reduce((cost,item)=>{
      const distance=square(point,item)
      return cost+(distance<28?95:distance<52?24:0)
    },0)
    const sites=this.lanes.filter(point=>point.links.length>=2).sort((first,last)=>score(first)-score(last))
    this.markets=this.markets.filter(site=>sites.includes(site))
    for(const site of sites)if(this.markets.every(other=>square(site,other)>=36))this.markets.push(site)
    if(!this.markets.length)this.markets=[nearest(this.lanes,plaza)]
    this.square=this.lanes.filter(point=>square(point,this.markets[0])<=100&&point!==this.markets[0])
    if(!this.square.length)this.square=this.lanes
    const reachable=new Set(this.streets)
    for(const person of this.people){
      if(!this.homes.includes(person.home))person.home=nearest(this.homes,person)
      const {role,job}=person
      person.replace=role!==this.roleFor(person.index)||!reachable.has(job)||
        (role==='seller'||role==='buyer')&&!this.markets.includes(job)||
        role==='smith'&&job!==this.forge||role==='farmer'&&!this.fields.includes(job)||
        role==='porter'&&this.depots.length>0&&!this.depots.includes(job)
      if(person.replace)continue
      const goal=person.steps[0]
      if(!reachable.has(person.node)||person.steps.some(step=>!reachable.has(step))){
        person.node=nearest(this.streets,person)
        const target=reachable.has(goal)?goal:person.away?person.job:person.home
        this.travel(person,target)
      }
    }
  }
  roleFor(index){
    if(!this.residential){
      if(index===0&&this.forge)return 'smith'
      const jobs=this.fields.length?fieldRoles:roadRoles
      return jobs[index%jobs.length]
    }
    let role=roles[index%roles.length]
    if(role==='seller'&&index>=this.markets.length*roles.length)role='buyer'
    if(role==='smith'&&(!this.forge||index>=roles.length))role='porter'
    if(role==='farmer'&&!this.fields.length)role='neighbor'
    return role
  }
  spawn(index){
    const role=this.roleFor(index)
    const market=this.markets[Math.floor(index/roles.length)%this.markets.length]
    const choose=list=>list[Math.floor(this.random()*list.length)]
    const home=this.residential?this.homes[index%this.homes.length]:choose(this.lanes)
    const job=role==='seller'||role==='buyer'?market:role==='smith'?this.forge:
      role==='farmer'?this.fields[index%this.fields.length]:role==='porter'||role==='cart'?choose(this.depots.length?this.depots:this.lanes):
      role==='child'?this.square[0]:role==='neighbor'?this.square[Math.floor(index/roles.length)%this.square.length]:choose(this.square)
    const side=index%2?1:-1
    const offset=role==='seller'?[0,-.64]:role==='buyer'?[.53*side,.99]:
      role==='neighbor'?[.65*side,0]:role==='seated'?[.69,.4]:[this.random()*.58-.29,0]
    const stationary=role==='seller'||role==='seated'||role==='smith'
    const node=home
    const phase=this.random()*6.28
    const person={index,role,home,job,node,offset,stationary,phase,side,away:true,
      x:node.east+offset[0],z:node.south+offset[1],heading:0,steps:[],wait:0,
      presence:0,visibility:1,detail:1,leaving:false,replace:false,retreat:false,delay:this.random()*1.7,
      speed:(role==='child'?4.6:role==='cart'?1.65:2.4)+this.random()*.9}
    this.travel(person,job)
    this.people.push(person)
  }
  travel(person,goal){
    person.steps=route(person.node,goal)
    if(Math.hypot(person.x-person.node.east-person.offset[0],person.z-person.node.south-person.offset[1])>.01)person.steps.push(person.node)
    person.wait=0
  }
  move(person,dt,alert){
    if(!person.steps.length){
      if(alert||person.stationary||person.leaving||person.replace)return false
      person.wait-=dt
      if(person.wait>0)return false
      person.away=!person.away
      let goal=person.away?person.job:person.home
      if(person.role==='child'){
        const leader=this.people.find(other=>other.index===person.index-1&&other.role==='child'&&!other.replace)
        goal=leader?.node??this.square[Math.floor(this.random()*this.square.length)]
      }
      else if(!person.away&&(!this.residential||person.job===person.home))goal=this.lanes[Math.floor(this.random()*this.lanes.length)]
      this.travel(person,goal)
      if(!person.steps.length){person.wait=.7;return false}
    }
    const next=person.steps.at(-1)
    const east=next.east+person.offset[0]-person.x,south=next.south+person.offset[1]-person.z
    const distance=Math.hypot(east,south)
    const amount=Math.min(1,dt*(alert?5.8:person.speed)/Math.max(.001,distance))
    person.facing=Math.atan2(east,south)
    person.x+=east*amount
    person.z+=south*amount
    if(amount===1){
      person.node=person.steps.pop()
      person.wait=person.role==='child'?.18:1.3+this.random()*2.8
    }
    return true
  }
  reconcile(dt,limit,alert){
    this.changeIn-=dt
    if(this.changeIn>0)return
    const returning=this.people.find(person=>person.leaving&&!person.replace&&person.index<this.count)
    const departing=this.people.find(person=>!person.leaving&&(person.replace||person.index>=this.count))
    if(returning){
      returning.leaving=false
      if(!alert){
        returning.away=true
        this.travel(returning,returning.job)
      }
    }else if(departing){
      departing.leaving=true
      const destination=departing.steps[0]??departing.node
      if(!this.streets.includes(departing.home)||!this.streets.includes(destination))departing.steps=[]
      else if(departing.steps.some(step=>!this.streets.includes(step)))this.travel(departing,departing.home)
      else if(destination!==departing.home){
        departing.returnAt=destination
        departing.steps.unshift(...route(destination,departing.home))
      }
    }else{
      if(alert||!limit||this.people.length>=this.count)return
      const taken=new Set(this.people.map(person=>person.index))
      let index=0
      while(index<limit&&taken.has(index))index++
      if(index===limit)return
      this.spawn(index)
    }
    this.changeIn=.14+this.random()*.15
  }
  draw(scene,now,dt,density){
    const limit=Math.ceil(this.count*density)
    const detailLimit=density===1?Math.max(this.shown,limit):limit
    this.shown=approach(this.shown,detailLimit,dt*Math.max(7,this.count*1.4))
    this.visible=false
    const danger=scene.beams.some(({start,end,expires})=>expires>now&&(square(start,this.hub)<484||square(end,this.hub)<484))
    if(danger)this.alertUntil=now+5000
    this.reconcile(dt,limit,now<this.alertUntil)
    const owner=this.hub.owner
    const time=now*.001
    for(const person of this.people){
      const {role,job,phase}=person
      person.detail=approach(person.detail,this.shown>person.index?1:0,dt/.48)
      const zoom=ease(person.detail)
      if(zoom)this.visible=true
      const alert=this.alertUntil>0&&now<this.alertUntil+person.delay*1000
      if(!person.leaving&&person.retreat!==alert){
        person.retreat=alert
        person.away=!alert
        this.travel(person,alert?person.home:job)
      }
      if(!zoom&&!person.leaving)continue
      const walking=this.move(person,dt,alert)
      if(person.leaving&&person.node===person.returnAt)person.away=false
      const exiting=person.leaving&&(!walking||!zoom)
      person.presence=approach(person.presence,exiting?0:1,dt/.72)
      person.visibility=approach(person.visibility,alert&&!walking?0:1,dt/.55)
      const opacity=ease(person.presence)*zoom
      if(!opacity)continue
      if(role==='seller')scene.draw('stall',job.east,job.south,1,owner,0,0,0,opacity)
      if(role==='smith')scene.draw('anvil',job.east,job.south+.86,.85,owner,0,0,0,opacity)
      const visible=opacity*ease(person.visibility)
      if(!visible)continue
      const working=!walking&&person.node===job
      if(working)person.facing=role==='buyer'||role==='farmer'?Math.PI:role==='neighbor'?-person.side*Math.PI/2:0
      const turn=(person.facing??person.heading)-person.heading
      person.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-13*dt))
      const swing=Math.sin(time*(role==='smith'?6:3.6)+phase)
      const stride=walking?Math.sin(time*(alert?18:person.speed*3.7)+phase):working?2.5+.5*swing:0
      const bounce=walking?Math.abs(stride)*.055:Math.sin(time*2.7+phase)*.017
      const model=role==='buyer'&&!person.away&&!alert?'basket':role==='seated'&&walking?'neighbor':role
      const scale=role==='child'?.62:.84+.035*Math.sin(phase)
      scene.draw(model,person.x,person.z,scale,owner,bounce,person.heading,stride,visible)
      if(working&&role==='smith'&&swing<-.55){
        for(const side of [-1,1])scene.draw('spark',job.east+side*(1+swing),job.south+.83,.85,owner,.78+2*(1+swing),0,0,visible)
      }
    }
    const gone=this.people.findIndex(person=>person.leaving&&person.presence===0)
    if(gone>=0)this.people.splice(gone,1)
  }
}

function districts(scene,structures){
  const owners=scene.influence?.owners
  const groups=new Map()
  const zoneFor=(owner,point)=>{
    if(!groups.has(owner))groups.set(owner,{beds:0,units:0,weight:0,areas:new Map()})
    const group=groups.get(owner)
    const id=owners?owner+'/'+Math.floor(point.x/32)+'/'+Math.floor(point.z/32):owner
    if(!group.areas.has(id))group.areas.set(id,{id,owner,items:[],cells:new Set(),weight:0})
    return group.areas.get(id)
  }
  if(owners)for(let index=0;index<owners.length;index++){
    if(!owners[index]||!walk[index])continue
    zoneFor(Math.abs(owners[index]),centers[index]).cells.add(index)
  }
  for(const item of structures){
    if(!active(item)||owners&&Math.abs(owners[tile(item)])!==item.owner)continue
    const area=zoneFor(item.owner,item)
    area.items.push(item)
    groups.get(item.owner).beds+=BLUEPRINT[item.kind].beds??0
  }
  for(const item of scene.entities){
    if(item&&!BLUEPRINT[item.kind]&&groups.has(item.owner))groups.get(item.owner).units++
  }
  const result=[]
  for(const [owner,group] of groups){
    const population=scene.campFocus?.id===owner?scene.campFocus.population.total:Math.max(group.beds,group.units)
    if(!population)continue
    const budget=residentsFor(population)
    for(const area of group.areas.values()){
      if(area.cells.size<2&&!area.items.length)continue
      area.weight=area.cells.size+area.items.reduce((sum,item)=>sum+(priority(item)<2?5:2),0)
      group.weight+=area.weight
    }
    for(const area of group.areas.values()){
      if(!area.weight)continue
      const {items,cells}=area
      items.sort((first,last)=>priority(first)-priority(last)||first.id-last.id)
      let hub=items[0]
      if(!hub){
        const points=[...cells].map(index=>centers[index])
        const middle=points[Math.floor(points.length/2)]
        hub={...middle,owner,id:tile(middle)}
      }
      area.hub=hub
      const share=budget*area.weight/group.weight
      area.count=cells.size?Math.min(cells.size*3,Math.max(2,Math.round(share+cells.size*.45))):budget
      result.push(area)
    }
  }
  return result
}

function inView(scene,point){
  if(!scene.viewBox)return square(scene.center,point)<=(scene.span*1.7+38)**2
  const {min,max}=scene.viewBox
  return point.x>=min.x-36&&point.x<=max.x+36&&point.z>=min.z-36&&point.z<=max.z+36
}

export class CampLife {
  camps=new Map()
  nextScan=0
  last=0
  scan(scene,structures){
    for(const camp of this.camps.values())camp.count=0
    const obstacles=structures.concat(scene.mines)
    for(const {id,hub,items,cells,count} of districts(scene,structures)){
      let camp=this.camps.get(id)
      if(!inView(scene,hub)){
        if(camp)camp.count=count
        continue
      }
      const nearby=obstacles.filter(item=>Math.abs(item.x-hub.x)<=32&&Math.abs(item.z-hub.z)<=32)
      const layout=[hub.id,...items.map(item=>item.id),0,...cells,-1,...nearby.map(key).sort((first,last)=>first-last)].join('/')
      if(!camp){
        camp=new Camp(hub)
        this.camps.set(id,camp)
      }
      if(camp.layout!==layout){
        camp.rebuild(hub,items,nearby,scene.land,cells.size?cells:null)
        camp.layout=layout
      }
      if(camp.streets.length)camp.count=count
    }
  }
  update(scene,structures,now){
    const dt=Math.min(.1,(now-this.last)*.001)
    this.last=now
    if(scene.span<140&&now>=this.nextScan){
      this.scan(scene,structures)
      this.nextScan=now+350
    }
    for(const [id,camp] of this.camps){
      const density=inView(scene,camp.hub)?Math.min(1,Math.max(0,(140-scene.span)/60)):0
      if(density||camp.shown||camp.visible||!camp.count)camp.draw(scene,now,dt,density)
      if(!camp.count&&!camp.people.length)this.camps.delete(id)
    }
  }
}
