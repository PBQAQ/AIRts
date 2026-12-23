import {readFile} from 'node:fs/promises'
import {compileFunction} from 'node:vm'
import {STATS,square} from '../common.js'

const source=(await readFile(new URL('../strategies/commander.js',import.meta.url),'utf8')).replaceAll('\r\n','\n')
const original=source.replace(/  if\(state\.exile\)\{[\s\S]*?\n  \}\n/,'')
const withBeacon=original.replace("    if(count('depot')<2","    if(!count('beacon'))forward('beacon')\n    if(count('depot')<2")
const commands=new Map()

export const commanderCode=style=>source.replace('const style = 0','const style = '+style)

for(const template of new Set([source,original,withBeacon])){
  const run=compileFunction('"use strict";\n'+template.replace('const style = 0','const style = doctrine')+
    '\nreturn tick(state)',['state','doctrine'],{filename:'strategies/commander.js'})
  for(let style=0;style<5;style++){
    const code=template.replace('const style = 0','const style = '+style)
    const decide=state=>run(state,style)
    commands.set(code,decide)
    commands.set(code.replaceAll('\n','\r\n'),decide)
  }
}

export function commanderFor(team){
  if(!team.bot||team.program?.kind!=='js')return
  return commands.get(team.program.code)
}

function preferredMine(mines,anchor){
  let nearest=null,distance=Infinity
  for(const mine of mines){
    if(nearest?.rich&&!mine.rich)continue
    const range=square(mine,anchor)
    if(range<distance||mine.rich&&!nearest?.rich){
      nearest=mine
      distance=range
    }
  }
  return nearest?[nearest]:[]
}

const targets=[
  ()=>true,
  item=>item.kind==='hq',
  item=>item.kind==='town',
  item=>item.abandoned,
  item=>['farm','mill','depot','worker'].includes(item.kind),
  item=>['tower','fort','wall','hq'].includes(item.kind)
]

export function commanderView(world){
  const visible=[]
  for(const team of world.teams){
    if(!team.eliminated&&team.shieldUntil<=world.tick)visible.push(...team.buildings,...team.units)
  }
  visible.push(...world.ruins)
  const selected=new Set()
  for(const match of targets){
    const first=visible.find(match)
    if(!first)continue
    selected.add(first)
    const second=visible.find(item=>item.owner!==first.owner&&match(item))
    if(second)selected.add(second)
  }
  const shortlist=visible.filter(item=>selected.has(item))
  return (team,anchor)=>{
    let threats=0
    world.grid.visit(anchor,38,item=>{
      if(item.owner!==team.id&&STATS[item.kind]?.damage&&world.teams[item.owner-1].shieldUntil<=world.tick)threats++
    },team.id)
    const enemies=(threats>=3?visible:shortlist).filter(item=>item.owner!==team.id)
    return {threats,enemies,mines:preferredMine(world.mines,anchor)}
  }
}
