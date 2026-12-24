import {columns,rows,keyOf,center,inside,rivers,step} from './land.js'
import {square,generator} from './common.js'

export const size=columns*rows
export const tile=point=>keyOf(point.x,point.z)
export const names={plain:'平原',fertile:'沃土',forest:'森林',hill:'高地',mountain:'石山',bridge:'渡口',river:'河流',sea:'水域'}
export const colors={plain:'#babc78',fertile:'#ebc64f',forest:'#267555',hill:'#c48b5f',mountain:'#777885',bridge:'#fbe7b0',river:'#3484ae'}
export const terrain=Array(size).fill('sea')
export const spawnRadius=4*step
export const isSpawnTarget=key=>Number.isInteger(key)&&key>=0&&key<size&&terrain[key]!=='sea'
export const walk=new Uint8Array(size)
export const adjacent=Array.from({length:size},()=>[])
export const centers=Array.from({length:size},(_,index)=>center(index))
export function nearby(point,radius){
  const result=[]
  for(let south=point.z-radius;south<=point.z+radius+step;south+=step)
    for(let east=point.x-radius;east<=point.x+radius+step;east+=step){
      if(east<0||south<0||east>=columns*step||south>=rows*step)continue
      const index=keyOf(east,south)
      if(terrain[index]!=='sea'&&square(point,centers[index])<=radius*radius)result.push(index)
    }
  return result
}
const channels=[]
for(const line of rivers){
  let length=0
  for(let index=1;index<line.length;index++){
    const [east,south]=line[index-1], [endX,endZ]=line[index]
    const width=endX-east,height=endZ-south,distance=Math.ceil(Math.hypot(width,height))
    for(let offset=0;offset<distance;offset++){
      channels.push({x:east+width*offset/distance,z:south+height*offset/distance,ford:Math.abs(length%76-38)<9})
      length++
    }
  }
}
const random=generator(8321)
for(const [index,point] of centers.entries()){
  if(!inside(point.x,point.z))continue
  let nearest=20**2,ford=false
  for(const sample of channels){
    const distance=square(sample,point)
    if(distance<nearest){nearest=distance;ford=sample.ford}
  }
  const ridge=Math.sin(point.x/24+point.z/36)+Math.sin(point.z/17-point.x/55)
  const roll=random()
  terrain[index]=nearest<=5.5**2?(ford?'bridge':'river'):nearest<18**2?'fertile':
    ridge>1.66?'mountain':roll<.24?'forest':roll<.39||ridge>1.18?'hill':roll<.45?'fertile':'plain'
  walk[index]=Number(!['mountain','river'].includes(terrain[index]))
}
for(const [index,point] of centers.entries()){
  if(!walk[index])continue
  for(const offset of [1,-1,columns,-columns,columns+1,columns-1,1-columns,-columns-1]){
    if(!walk[index+offset])continue
    const side=Math.sign(offset)
    if(Math.abs(offset)>1&&Math.abs(offset)!==columns&&(!walk[index+side]||!walk[index+side*columns]))continue
    adjacent[index].push(index+offset)
  }
}
export const yieldTable={
  farm:{plain:1,fertile:2},lumber:{forest:3},quarry:{hill:2,mountain:4},
  fish:{river:3,bridge:2},watermill:{river:1,bridge:1}
}
export const occupied=point=>point.x>=0&&point.z>=0&&point.x<1024&&point.z<752&&!!walk[tile(point)]
