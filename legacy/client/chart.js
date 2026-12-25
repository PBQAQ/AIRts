import {Vector3} from 'three'
import {islands,islets,seaDashes} from '../../land.js'

function drawSouthSea(canvas){
  const context=canvas.getContext('2d')
  context.scale(canvas.width/160,canvas.height/200)
  context.fillStyle='#15393c'
  context.fillRect(0,0,160,200)
  context.strokeStyle='#d7bc82'
  context.strokeRect(3,3,154,194)
  context.fillStyle='#95aa87'
  context.fill(new Path2D('M4 4H69L64 7 52 9 47 10 40 14 39 21 35 23 33 20 34 11 27 12 22 10 13 9 7 7Z M21 34L25 30 32 26 40 24 46 26 43 32 40 37 32 42 24 40Z M141 4L143 6 145 4Z'))
  context.lineWidth=2
  context.stroke(new Path2D('M154 8L147 17M135 35L130 45M126 64L126 75M125 105L120 116M97 145L90 154M64 188L53 191M18 165L17 154M36 112L38 102M33 74L28 63'))
  context.fillStyle='#f3d99b'
  for(const [east,south] of [
    [94,15],[102,17],[50,54],[57,55],[58,61],[60,60],[53,64],[51,62],[49,60],[57,68],
    [74,70],[77,65],[80,69],[84,64],[81,72],[98,62],[112,74],[89,86],
    [82,110],[86,115],[77,116],[92,117],[103,110],[107,115],[111,118],[79,122],[67,126],
    [71,135],[74,137],[58,136],[61,145],[48,140],[40,145],[34,147],[29,152],
    [66,144],[73,151],[84,143],[87,151],[99,136],[101,129],[92,131],
    [67,162],[60,167],[62,174],[55,186],[57,186]
  ]){
    context.beginPath()
    context.arc(east,south,1.65,0,Math.PI*2)
    context.fill()
  }
}

export function drawIslands(context){
  context.save()
  context.scale(.5,.5)
  context.fillStyle='#96a69b'
  for(const shore of islands){
    context.beginPath()
    for(const point of shore)context.lineTo(...point)
    context.fill()
  }
  context.fillStyle=context.strokeStyle='#efce87'
  context.lineWidth=4
  for(const [,east,south] of islets)context.fillRect(east-4,south-4,8,8)
  for(const [start,end] of seaDashes){
    context.beginPath()
    context.moveTo(...start)
    context.lineTo(...end)
    context.stroke()
  }
  context.restore()
}

export class Chart {
  constructor(scene){
    this.scene=scene
    this.inset=document.getElementById('southSea')
    drawSouthSea(this.inset)
    this.dashes=document.getElementById('dashes')
    this.point=new Vector3()
  }
  project([east,south]){
    const point=this.point.set(east,0,south).project(this.scene.camera)
    if(Math.abs(point.z)>1)return null
    return [(1+point.x)*innerWidth/2,(1-point.y)*innerHeight/2]
  }
  draw(minimapHidden){
    const {scene}=this
    const hideInset=!minimapHidden||!scene.wide&&scene.span<740
    if(this.inset.hidden!==hideInset)this.inset.hidden=hideInset
    const {camera}=scene
    const view=[camera.position.x,camera.position.y,camera.position.z,camera.fov,innerWidth,innerHeight].join('/')
    if(view===this.view)return
    this.view=view
    const path=seaDashes.map(segment=>{
      const points=segment.map(point=>this.project(point))
      return points.every(Boolean)?'M'+points.join('L'):''
    })
    this.dashes.setAttribute('d',path.join(''))
  }
}
