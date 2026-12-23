import * as Three from 'three'
import {workshop} from './geometry.js'

export const residentModels=['stall','seller','buyer','basket','farmer','porter','cart','smith','anvil','spark','child','neighbor','seated']

export function residentModel(kind){
  const {box,add,cone,finish}=workshop({unit:true})
  const timber='#824828',bamboo='#dea651',hair='#352825',skin='#ffce97',cream='#fff0c9',ink='#323136'
  const produce=['#79b543','#f15d32','#ffd64a']
  if(kind==='stall'){
    for(const side of [-1,1]){
      box(timber,side*1.16,1.02,-.33,.11,2.22,.11)
      box(timber,side*.99,.36,.16,.16,.85,.5)
    }
    box(timber,0,.65,.12,2.47,.29,.81)
    box(bamboo,0,.82,.12,2.59,.09,.91)
    for(let stripe=-3;stripe<=3;stripe++){
      const color=stripe%2?cream:'#db4b34'
      add(new Three.BoxGeometry(.4,.11,1.6).rotateX(.19),color,stripe*.4,2.13,-.16)
      box(color,stripe*.4,1.9,.61,.4,.22,.07)
    }
    for(let bin=0;bin<3;bin++){
      const east=(bin-1)*.8
      box('#a66538',east,.91,.12,.74,.15,.7)
      for(const side of [-1,1])for(const row of [-1,1]){
        box(produce[bin],east+.155*side,1.06,.12+.155*row,.28,.23,.28,.16*row)
      }
      box(produce[bin],east,1.23,.12,.24,.19,.26)
    }
    return finish()
  }
  if(kind==='spark'){
    box('#ffb437',0,0,0,.1,.1,.1)
    return finish()
  }
  if(kind==='anvil'){
    box(timber,0,.3,0,.54,.72,.52)
    box(ink,0,.72,0,.84,.19,.42)
    box('#fb692e',0,.86,0,.42,.1,.12)
    return finish()
  }
  const robes={seller:'#cc5637',buyer:'#5a9e90',basket:'#5a9e90',farmer:'#c78948',porter:'#54778a',cart:'#9d4f35',smith:'#514754',child:'#efa432',neighbor:'#98567a',seated:'#667651'}
  const coat=robes[kind],sitting=kind==='seated'
  const working=['seller','smith','farmer','neighbor','buyer'].includes(kind)
  for(const side of [-1,1]){
    const leg=sitting?0:side
    box(ink,.16*side,.24,sitting?.28:0,.23,.46,.28,0,leg)
    box(timber,.16*side,.075,sitting?.36:.07,.24,.15,.34,0,leg)
    const limb=working&&side===1?3:kind==='cart'||kind==='porter'||sitting?0:-side*2
    box(coat,.4*side,.89,.07,.23,.49,.34,side*.12,limb)
    box(skin,.42*side,.68,.17,.19,.21,.21,0,limb)
  }
  box(coat,0,.8,0,.66,.87,.54)
  box(cream,0,1.09,.28,.12,.32,.05,.65)
  box('#ffffff',0,.67,0,.69,.13,.57)
  box(skin,0,1.51,.02,.76,.63,.64)
  box(hair,0,1.8,-.05,.82,.26,.72)
  box(hair,0,1.51,-.29,.78,.46,.22)
  for(const side of [-1,1])box(ink,.17*side,1.54,.35,.075,.13,.035)
  if(kind==='farmer'||kind==='porter'){
    cone(bamboo,0,1.99,0,.15,.83,.37,9)
  }else{
    box(kind==='seller'||sitting?cream:hair,0,1.99,-.17,.38,.29,.35)
    box(coat,0,1.74,0,.84,.09,.76)
  }
  if(kind==='basket'){
    box(bamboo,.51,.55,.43,.54,.36,.44)
    for(let index=0;index<3;index++)box(produce[index],.35+index*.16,.78,.45,.16,.25,.27,.3-index*.3)
  }
  if(kind==='farmer'||kind==='smith'){
    const hoe=kind==='farmer'
    const length=hoe?1.75:.94
    add(new Three.BoxGeometry(.103,.1,length).rotateX(.27),timber,.44,.64,.39,0,3)
    box(hoe?'#857b63':'#393746',.44,hoe?.35:.51,.38+length*.46,.36,hoe?.36:.28,.2,0,3)
  }
  if(kind==='porter'){
    for(let layer=0;layer<3;layer++)box(timber,0,.87+layer*.22,-.46,1.18,.21,.24)
    for(const side of [-1,1])box(bamboo,side*.33,1.09,-.46,.07,.72,.28)
  }
  if(kind==='cart'){
    for(const side of [-1,1]){
      box(timber,side*.42,.7,.88,.09,.1,1.58)
      add(new Three.CylinderGeometry(.39,.39,.13,9).rotateZ(Math.PI/2),ink,side*.57,.39,1.29)
      box(bamboo,side*.64,.39,1.29,.1,.18,.18)
    }
    box(timber,0,.69,1.29,1.17,.26,.98)
    for(const side of [-1,1])box(bamboo,side*.26,1,1.27,.49,.49,.78)
  }
  if(sitting)box(timber,0,.21,-.12,.71,.46,.52)
  return finish()
}
