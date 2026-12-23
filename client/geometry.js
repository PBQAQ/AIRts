import * as Three from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {Part} from './motion.js'
import {joint} from './soldiers.js'

export function workshop({unit=false,defaultPart=null}={}){
  const parts=[]
  function add(shape,color,east,height,south,angle=0,part=defaultPart){
    const geo=shape.index?shape.toNonIndexed():shape
    geo.rotateZ(angle)
    geo.translate(east,height,south)
    geo.deleteAttribute('uv')
    const shade=new Three.Color(color)
    const colors=new Float32Array(geo.attributes.position.count*3)
    for(let offset=0;offset<colors.length;offset+=3)shade.toArray(colors,offset)
    geo.setAttribute('color',new Three.BufferAttribute(colors,3))
    if(unit){
      geo.setAttribute('limb',new Three.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(part??0),1))
    }else{
      const motion=new Float32Array(colors.length)
      if(part)for(let offset=0;offset<motion.length;offset+=3)motion.set(part,offset)
      geo.setAttribute('motion',new Three.BufferAttribute(motion,3))
    }
    parts.push(geo)
  }
  const box=(color,east,height,south,width,tall,depth,roll=0,part)=>add(new Three.BoxGeometry(width,tall,depth),color,east,height,south,roll,part)
  const cone=(color,east,height,south,top,base,tall,sides=7)=>add(new Three.CylinderGeometry(top,base,tall,sides),color,east,height,south)
  return {box,cone,add,finish:()=>mergeGeometries(parts)}
}

export function building(kind){
  const {box,cone,add,finish}=workshop()
  const flag=(east,height,south,width,tall)=>add(new Three.BoxGeometry(width,tall,.065,7),'#ffffff',east+width/2,height,south,0,[Part.flag,east,width])
  const wood='#63312a',red='#c44230',gold='#f7bc5b',roof=kind==='range'?'#2f7167':kind==='hq'?'#294c69':'#345769'
  const tall=['tower','beacon','ballista'].includes(kind)
  const width=kind==='hq'||kind==='town'?7.1:tall||kind==='hut'?3.5:5.35
  if(['wall','stonewall','gate','stakes'].includes(kind)){
    const paint=kind==='wall'?wood:'#707777'
    if(kind==='stakes'){
      for(let post=-3;post<=3;post++)box(wood,post,1,0,.32,2.9,.4,post%2?.58:-.58)
    }else{
      for(const side of [-1,1])box(paint,side*3,1,0,2,5,2)
      if(kind!=='gate')box(paint,0,.9,0,4.1,4,1.8)
      box(kind==='gate'?red:'#a49679',0,3.45,0,8,.5,2.25)
      for(let tooth=-3;tooth<=3;tooth+=2)box('#ffffff',tooth,3.9,0,1,.65,1.8)
    }
    return finish()
  }
  if(kind==='farm'||kind==='ripe'){
    box('#80542f',0,-.58,0,5.6,1.8,5.1)
    for(const side of [-1,1]){
      box('#af8755',0,.43,side*2.42,5.5,.26,.24)
      box('#af8755',side*2.65,.43,0,.25,.25,5)
    }
    for(let row=-2;row<=2;row++){
      box('#524129',row,.36,0,.74,.16,4.6)
      for(let stalk=-3;stalk<=3;stalk++){
        const size=kind==='ripe'?.85:.38
        const crop=[Part.crop,.42,.19]
        box('#74943a',row,.42+size*.5,stalk*.62,.42,size,.36,0,crop)
        box(kind==='ripe'?'#ffd052':'#b7d253',row+.07,.44+size,stalk*.62,.47,.26,.39,-.2,crop)
      }
    }
    box(wood,-2.56,1.5,2.32,.13,2.5,.13)
    flag(-2.56,2.4,2.32,1.05,.56)
    return finish()
  }
  if(kind==='mill'){
    cone('#8b7961',0,-.4,0,2.15,2.65,2.3,8)
    cone('#edd39c',0,2.35,0,1.36,2.1,4.4,8)
    cone(roof,0,5.2,0,.17,2.12,1.8,8)
    box(wood,0,1.19,1.77,1,1.7,.44)
    const sail=[Part.sail,0,3.97]
    for(let blade=0;blade<4;blade++){
      const angle=blade*Math.PI/2+.54
      box(wood,1.58*Math.cos(angle),3.97+1.58*Math.sin(angle),2.21,3.26,.16,.17,angle,sail)
      box('#fff0c4',1.95*Math.cos(angle)-.38*Math.sin(angle),3.97+1.95*Math.sin(angle)+.38*Math.cos(angle),2.21,2.34,.63,.11,angle,sail)
    }
    box('#ffffff',0,3.97,2.42,.72,.72,.46,.54,sail)
    return finish()
  }
  function eaves(level,span,depth){
    const vertices=[]
    const ring=(ratio,height)=>{
      const half=span*ratio/2
      const reach=depth*ratio/2
      const rise=ratio>.97?.41:0
      return [[-half,level+height+rise,-reach],[0,level+height,-reach],[half,level+height+rise,-reach],
        [half,level+height,0],[half,level+height+rise,reach],[0,level+height,reach],[-half,level+height+rise,reach],[-half,level+height,0]]
    }
    const rings=[ring(1,0),ring(.84,.18),ring(.53,.64),ring(.12,1.44)]
    for(let layer=0;layer<3;layer++)for(let side=0;side<8;side++){
      const next=(side+1)%8,lower=rings[layer],upper=rings[layer+1]
      vertices.push(...lower[side],...upper[side],...lower[next],...upper[side],...upper[next],...lower[next])
    }
    const mesh=new Three.BufferGeometry()
    mesh.setAttribute('position',new Three.Float32BufferAttribute(vertices,3))
    mesh.computeVertexNormals()
    add(mesh,roof,0,0,0)
    for(const face of [-1,1]){
      for(let row=0;row<3;row++){
        const length=span*(.82-row*.185)
        box(row%2?'#496b78':'#507389',0,level+.21+row*.32,face*depth*(.43-row*.115),length,.105,.21)
      }
    }
    box(gold,0,level+1.45,0,span*.46,.15,.58)
    for(const side of [-1,1]){
      box(roof,side*span*.25,level+1.55,0,.52,.17,.35,side*.52)
      for(const face of [-1,1]){
        box(gold,side*span*.47,level+.38,face*depth*.48,.58,.14,.18,side*.5)
        const lantern=[Part.lantern,side*span*.39,level+.06]
        box(wood,side*span*.39,level-.15,face*depth*.41,.08,.42,.08,0,lantern)
        box('#ff4b2b',side*span*.39,level-.49,face*depth*.41,.34,.46,.34,0,lantern)
        box(gold,side*span*.39,level-.75,face*depth*.41,.18,.11,.18,0,lantern)
      }
    }
  }
  box('#696759',0,-.68,0,width,1.98,width*.84)
  box('#aaa07e',0,.36,0,width+.23,.27,width*.84+.23)
  for(const face of [-1,1]){
    for(let brick=0;brick<5;brick++)box(brick%2?'#918c76':'#837f6e',(brick-2)*width*.2,.095,face*width*.42,width*.188,.32,.12)
  }
  box('#c2ae80',0,.55,0,width+.12,.14,width*.86)
  if(kind==='site'){
    for(const side of [-1,1])for(const face of [-1,1]){
      box(wood,side*2,1.42,face*1.6,.2,2.84,.2)
      box(gold,0,1.45+side*.7,face*1.6,4.4,.17,.17)
    }
    return finish()
  }
  const levels=tall?3:['barracks','hq','town','court','fort','outpost'].includes(kind)?2:1
  for(let layer=0;layer<levels;layer++){
    const level=.62+layer*2.16,span=width-layer*.62
    box(kind==='tower'?wood:'#f2d398',0,level+1.05,0,span*.8,2.1,span*.64)
    for(const side of [-1,1])for(const face of [-1,1]){
      box(red,side*span*.39,level+1.16,face*span*.325,.27,2.3,.27)
      box('#392d2b',side*span*.22,level+1.28,face*span*.324,.6,.7,.14)
      box(gold,side*span*.22,level+1.28,face*span*.35,.41,.48,.1)
    }
    box('#572a23',0,level+1,span*.34,1.25,1.96,.25)
    for(const side of [-1,1]){
      box('#9a3829',side*.28,level+.96,span*.34+.13,.51,1.75,.12)
      box(gold,side*.13,level+.96,span*.34+.21,.074,.16,.05)
    }
    box('#244349',0,level+1.97,span*.34+.16,1.62,.35,.19)
    for(const offset of [-.43,0,.43])box(gold,offset,level+1.97,span*.34+.27,.16,.16,.05)
    box(red,0,level+2.08,0,span+.17,.28,span*.84)
    eaves(level+2.22,span+1.3,span+1.13)
  }
  if(kind==='range'){
    box(wood,1.9,1.1,2.08,.22,2.2,.24)
    for(let band=0;band<3;band++){
      const target=new Three.CylinderGeometry(.7-band*.22,.7-band*.22,.12,10)
      target.rotateX(Math.PI/2)
      add(target,band===1?'#f6dead':red,1.9,1.78,2.24+band*.12)
    }
  }
  if(kind==='depot')for(let index=0;index<3;index++){
    box('#a57436',-1.87+index*.84,.87,2.15,.77,.81,.75)
    box(gold,-1.87+index*.84,1.3,2.15,.8,.11,.77)
  }
  if(kind==='arsenal'){
    box('#57463c',1.83,2.68,-1.57,.85,5.55,.85)
    box('#9b8360',1.83,5.48,-1.57,1.13,.4,1.13)
    for(const side of [-1,1]){
      box('#383942',side*1.45,1.2,1.85,1.12,1.23,.46)
      box('#ff8937',side*1.45,1.13,2.09,.78,.74,.12)
      box(gold,side*1.45,1.02,2.17,.42,.54,.11)
    }
  }
  if(kind==='hq'){
    for(let step=0;step<4;step++)box('#c3ad87',0,.53-step*.12,2.85+step*.36,3.3,.23,.45)
    for(const side of [-1,1]){
      box(red,side*2.85,1.8,2.55,.39,3.1,.39)
      cone(gold,side*2.85,3.35,2.55,.08,.39,.76)
    }
  }
  if(kind==='fort')for(const side of [-1,1])for(const front of [-1,1]){
    box('#535e64',side*2.8,1,front*2.3,1.2,5,1.2)
    box('#b5ad87',side*2.8,3.5,front*2.3,1.5,.45,1.5)
  }
  if(kind==='lumber')for(let log=0;log<3;log++)box('#b37736',0,.64+log*.49,2.8,4.3,.46,.56)
  if(kind==='quarry')for(let rock=-1;rock<=1;rock++)add(new Three.DodecahedronGeometry(.82),'#9d9a88',rock*1.4,.7,2.72)
  if(kind==='stable')for(let post=-3;post<=3;post++)box(wood,post,.88,2.91,.2,1.9,.2)
  if(kind==='watermill'){
    const wheel=[Part.wheel,0,1.53]
    add(new Three.TorusGeometry(1.56,.21,5,12),wood,0,1.53,3.58,0,wheel)
    for(let spoke=0;spoke<4;spoke++)box(gold,0,1.53,3.58,.15,3.3,.4,spoke*Math.PI/4,wheel)
    for(let paddle=0;paddle<8;paddle++){
      const angle=paddle*Math.PI/4
      box('#ae6631',1.68*Math.cos(angle),1.53+1.68*Math.sin(angle),3.58,.31,.48,.66,angle,wheel)
    }
    box(wood,0,1.53,2.84,.42,.42,2.25,0,wheel)
  }
  if(kind==='fish')for(let pole=-2;pole<=2;pole++)box('#dbc79d',pole,1.25,2.68,.12,2.3,.13,.1)
  if(kind==='beacon'){
    cone(wood,0,8.56,0,.92,.62,.46,8)
    add(new Three.ConeGeometry(.77,2.15,7),'#ff782e',0,9.84,0,0,[Part.flame,8.77,0])
    add(new Three.ConeGeometry(.46,1.34,7),'#ffcc4b',-.22,9.44,.34,0,[Part.flame,8.77,0])
    flag(-1.12,6.12,1.14,1.12,.67)
    return finish()
  }
  if(kind==='ballista')box(gold,0,6.7,1.4,4,.32,.27)
  const peak=levels*2.16+2
  box(wood,0,peak+.9,0,.095,2.45,.095)
  flag(0,peak+1.42,0,1.58,.89)
  cone(gold,0,peak+2.18,0,0,.16,.29)
  return finish()
}

export function soldier(kind){
  const {box,add,finish}=workshop({unit:true})
  const dark='#283439',trim='#e9b251',skin='#ffd8a1'
  if(kind==='rider'){
    for(const side of [-1,1])for(const end of [-1,1])box('#643928',.32*side,.46,.59*end,.24,1.08,.25,0,side*end*(end>0?joint.foreleg:joint.hindleg))
    box('#905236',0,1.2,0,1.05,.95,2.21)
    box('#4f3029',0,1.62,-.06,1.09,.2,.86)
    box('#905236',0,1.8,1,.64,1.13,.72)
    box('#cf8854',0,2.29,1.29,.68,.61,1.02)
    box('#ffffff',0,2.13,-.23,.86,.95,.57,0,joint.rider)
    box(skin,0,2.9,-.23,.8,.68,.7,0,joint.rider)
    box(dark,0,3.26,-.23,1.01,.31,.83,0,joint.rider)
    box(trim,.61,2.51,.3,.09,2.83,.13,-.19,joint.lance)
    return finish()
  }
  if(kind==='siege'){
    box('#884b2d',0,.73,0,1.94,.41,2.85)
    for(const side of [-1,1]){
      for(const end of [-1,1]){
        const wheel=new Three.CylinderGeometry(.58,.58,.26,9)
        add(wheel.rotateZ(Math.PI/2),dark,side*1.02,.58,end*.93,0,end*joint.wheel)
        box(trim,side*1.18,.58,end*.93,.13,.37,.37,0,end*joint.wheel)
        box('#a57846',side*1.16,.58,end*.93,.08,.97,.1,0,end*joint.wheel)
      }
      box('#ffffff',side*.74,1.41,0,.23,1.26,.36)
    }
    box(trim,0,2.01,0,1.97,.15,.29)
    add(new Three.BoxGeometry(.28,.26,3.25).rotateX(.77),'#632f21',0,2.04,0,0,joint.arm)
    box('#a57846',0,3.19,-1.17,1,.22,.88,0,joint.arm)
    add(new Three.DodecahedronGeometry(.44),dark,0,3.53,-1.17,0,joint.arm)
    return finish()
  }
  for(const side of [-1,1]){
    box(dark,side*.195,.17,0,.31,.34,.45,0,side)
    box('#56382a',side*.195,.105,.105,.32,.18,.39,0,side)
    const arm=kind==='archer'||kind==='crossbow'?joint.draw:2
    box('#ffffff',side*.48,.91,0,.27,.55,.44,0,-side*arm)
    box(skin,side*.5,.64,.13,.24,.26,.25,0,-side*arm)
    if(kind!=='worker')box('#455962',side*.49,1.15,0,.35,.23,.51)
  }
  box('#ffffff',0,.79,0,.78,.98,.54)
  box(dark,0,.72,0,.86,.145,.63)
  box(trim,0,.72,.341,.16,.12,.06)
  box('#fff1c9',0,1.13,.283,.58,.12,.06)
  box(skin,0,1.59,0,.97,.81,.78)
  box(dark,0,1.91,-.08,1.03,.36,.91)
  box(dark,0,1.57,-.355,.98,.52,.21)
  for(const side of [-1,1]){
    box(dark,side*.219,1.56,.409,.091,.169,.046)
    box(dark,side*.225,1.707,.409,.21,.055,.052,side*.16)
    box('#e78057',side*.321,1.439,.407,.157,.064,.03)
    box(dark,side*.468,1.715,.212,.1,.34,.37)
  }
  if(kind==='engineer'){
    box('#e3aa51',0,2.05,0,1.24,.31,.96)
    box('#b37539',.7,1.3,.29,.15,1.52,.16,-.19)
    box(dark,.83,2.01,.3,.77,.43,.35,-.19)
  }else if(kind==='pike'){
    box('#ffffff',0,1.98,0,1.09,.31,.95)
    box('#674125',.72,1.59,.29,.12,3.33,.14,-.13,joint.pike)
    add(new Three.ConeGeometry(.18,.77,5),'#a8b9ba',.95,3.46,.29,0,joint.pike)
  }else if(kind==='crossbow'){
    box('#946034',0,1.11,.71,1.5,.16,.18,0,joint.crossbow)
    box(dark,0,1.19,.72,.16,.14,1.6,0,joint.crossbow)
    box('#ffffff',0,2.14,0,.97,.22,.75)
  }else if(kind==='worker'){
    box('#c9893e',0,2.03,0,1.46,.13,1.21)
    box('#efb853',0,2.157,0,1.1,.17,.93)
    box('#f5ce70',0,2.283,0,.63,.12,.56)
    box('#8f542d',0,.94,-.415,.78,.66,.34)
    box('#d28f42',0,1.22,-.423,.83,.1,.38)
    box('#986138',.71,1.12,.19,.09,1.39,.12,-.22)
    box('#798b92',.87,1.77,.19,.69,.15,.18,-.22)
  }else if(kind==='guard'||kind==='heavy'){
    if(kind==='heavy'){
      box('#596778',0,1.12,0,1.18,.62,.66)
      box('#394b5b',-.7,1.02,.57,.85,1.26,.27)
    }
    box('#394f58',0,1.98,0,1.12,.38,.99)
    box(trim,0,1.85,0,1.17,.08,1.02)
    box('#ffffff',0,2.31,-.06,.28,.37,.34)
    box('#e3eff1',.84,1.29,.29,.17,1.18,.13,-.29,joint.blade)
    box('#ebb14b',.66,.799,.29,.47,.11,.18,-.29,joint.blade)
    box('#754b34',-.62,.91,.32,.57,.79,.18)
    box(trim,-.62,.91,.43,.22,.21,.05)
  }else{
    box(dark,0,2.21,-.13,.37,.27,.34)
    box('#ffffff',0,1.87,0,1.08,.17,.94)
    for(const side of [-1,1]){
      box('#8c5030',.76,1.1+side*.39,0,.13,.91,.14,side*.5,joint.bow)
      box('#efe4c4',.554,1.1+side*.39,0,.025,.8,.02,0,joint.string)
      box('#f4d484',side*.17,1.26,-.48,.09,1.35,.09)
    }
    box('#85502e',0,.91,-.45,.57,.91,.29)
  }
  return finish()
}

export function ore(){
  const {box,finish}=workshop()
  box('#807568',0,-.35,0,3.4,1.35,2.6)
  for(let index=0;index<6;index++){
    const east=(index%3-1)*1.02,south=index<3?-.57:.54
    const height=index===1?3.18:index%2?1.16:1.86
    box('#a37d46',east,height*.48,south,.99,height,1.05)
    box(index%2?'#ef9b32':'#f4bc46',east,height-.18,south,.93,.69,.98)
    box('#ffe18a',east-.1,height+.23,south-.09,.72,.21,.78)
  }
  return finish()
}

export function vegetation(kind){
  const defaultPart=kind==='rock'?null:kind==='grass'?[Part.grass,0,.38]:[Part.tree,0,0]
  const {box,finish}=workshop({defaultPart})
  if(kind==='rock'){
    box('#848479',0,.4,0,1.8,1.35,1.68)
    box('#acac91',.23,1.17,-.21,1.3,.71,1.32)
    box('#929578',-.9,.22,.61,.91,.68,.69)
  }else if(kind==='grass'){
    for(let index=0;index<4;index++)box(index===0?'#f4df95':'#729849',index*.16,.18,.12*(index%2),.11,.24+.13*(index%3),.13,.3-index*.21)
  }else{
    const pine=kind==='pine'
    const colors=pine?['#336451','#428258','#65a45f']:kind==='maple'?['#bc4c25','#df7432','#f1a13b']:['#537e3e','#78a349','#94b94e']
    box('#7b4b32',0,.92,0,.49,2.45,.49)
    box(colors[0],0,1.55,0,2.5,.91,2.6)
    box(colors[1],-.12,2.29,0,2.18,.87,2.08)
    box(colors[2],0,3.03,-.12,pine?1.22:1.75,.78,1.54)
    if(pine)box(colors[2],0,3.62,0,.64,.64,.66)
    else box(colors[1],.84,2.15,.66,1.29,1.1,1.06)
  }
  return finish()
}
