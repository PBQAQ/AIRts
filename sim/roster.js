import {readFile} from 'node:fs/promises'
import {publish,validateProgram} from './program.js'

const example=await readFile(new URL('../strategies/commander.js',import.meta.url),'utf8')
const roster=[
  ['苍松行者','青龙',0],['西风游侠','玄武',1],['飞鹤明月','白鹤',2],
  ['东篱踏雪','苍狼',3],['青云独舟','朱雀',4],['寒江长歌','雪豹',1],
  ['白鹿破阵','白鹿',3],['长林听雨','金乌',2],['星野逐鹿','黑熊',0],['北辰追风','赤狐',4],
  ['云中折戟','紫麟',4],['关山渡月','龙骧',2],['锦水扬帆','金鲤',1],
  ['孤城暮鼓','云豹',0],['鸣泉照影','鸣蝉',3],['大漠横刀','海东青',0],
  ['沧海听潮','墨蛟',3],['朔雪回锋','银狼',4],['丹霞照野','丹凤',2],['青霄归羽','青鸾',1]
]
export const doctrines=['均衡推进','弓阵压制','纵深防御','抢矿扩张','轻兵突袭']
export async function seedWorld(world,strategies){
  if(world.teams.length)throw Error('只允许在空世界初始化')
  for(const [name,flag,style] of roster)world.join({name,flag},true).doctrine=doctrines[style]
  world.scatterOre()
  world.reindex()
  for(const [index,team] of world.teams.entries()){
    const code=example.replace('const style = 0','const style = '+roster[index][2])
    const {candidate}=await validateProgram(strategies,world,team,{kind:'js',code})
    publish(team,candidate)
  }
}
