import {readFileSync} from 'node:fs'
import {commanderCode,commanderFor,commanderView} from './commanders.js'
import {Strategies,publish} from '../sim/program.js'
import {sanitize} from '../sim/players.js'

export const example={kind:'rules',code:readFileSync(new URL('../legacy/strategy.json',import.meta.url),'utf8')}
export class BenchStrategies extends Strategies {
  commander=commanderFor
  commanderView=commanderView
  decideCommander(team,state,command){
    const output=command(state)
    team.runs++
    team.lastTick=state.tick
    team.memory=output.memory
    return sanitize(output)
  }
}

const roster=[
  ['苍松行者','青龙',0],['西风游侠','玄武',1],['飞鹤明月','白鹤',2],
  ['东篱踏雪','苍狼',3],['青云独舟','朱雀',4],['寒江长歌','雪豹',1],
  ['白鹿破阵','白鹿',3],['长林听雨','金乌',2],['星野逐鹿','黑熊',0],['北辰追风','赤狐',4],
  ['云中折戟','紫麟',4],['关山渡月','龙骧',2],['锦水扬帆','金鲤',1],
  ['孤城暮鼓','云豹',0],['鸣泉照影','鸣蝉',3],['大漠横刀','海东青',0],
  ['沧海听潮','墨蛟',3],['朔雪回锋','银狼',4],['丹霞照野','丹凤',2],['青霄归羽','青鸾',1]
]
export const doctrines=['均衡推进','弓阵压制','纵深防御','抢矿扩张','轻兵突袭']
export async function seedWorld(world){
  if(world.teams.length)throw Error('只允许在空世界初始化')
  for(const [name,flag,style] of roster)world.join({name,flag},true).doctrine=doctrines[style]
  world.scatterOre()
  world.reindex()
  for(const [index,team] of world.teams.entries()){
    publish(team,{kind:'js',code:commanderCode(roster[index][2])})
  }
}
