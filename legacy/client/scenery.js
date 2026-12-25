import * as Three from 'three'
import {terrain,tile} from '../../atlas.js'
import {generator} from '../../common.js'
import {vegetation} from './geometry.js'

export class Scenery {
  constructor(scene,land,motion){
    const random=generator(78231)
    this.groves=[]
    this.meshes={}
    this.matrix=new Three.Matrix4()
    for(const kind of ['pine','maple','tree','grass','rock']){
      const mesh=new Three.InstancedMesh(vegetation(kind),motion.plants,12000)
      mesh.customDepthMaterial=motion.depth
      mesh.count=0
      mesh.castShadow=kind!=='grass'
      mesh.receiveShadow=true
      mesh.frustumCulled=false
      this.meshes[kind]=mesh
      scene.add(mesh)
    }
    for(let index=0;index<5400;index++){
      const east=random()*1024,south=random()*752
      if(!land.height(east,south))continue
      const variant=random()
      const tree=variant<.19?'maple':variant<.52?'pine':'tree'
      const grove={east,south,items:[]}
      for(let stem=0;stem<7;stem++){
        const posX=east+random()*14-7,posZ=south+random()*14-7
        const height=land.height(posX,posZ)
        const sample=Math.floor(posX/2)+Math.floor(posZ/2)*513
        if(!height||land.river[sample]<4.3)continue
        const form=terrain[tile({x:posX,z:posZ})]
        if(form==='bridge'||form==='river')continue
        const upland=form==='mountain'||form==='hill'
        const choice=random(),size=random()
        if(upland&&stem>3)continue
        const kind=form==='forest'?tree:choice<(upland?.61:.19)?'rock':'grass'
        grove.items.push({kind,x:posX,z:posZ,height,scale:upland?.57+size*.84:.55+size*.83})
      }
      if(grove.items.length)this.groves.push(grove)
    }
  }
  update(bounds,bulky,mines,span){
    const visibleKey=[Math.floor(bounds.x/10),Math.floor(bounds.z/10),Math.ceil(bounds.width/10),Math.ceil(bounds.height/10),Math.ceil(span/10),mines.length,...bulky.map(item=>item.id)].join('/')
    if(visibleKey===this.previous)return
    this.previous=visibleKey
    const blocked=[]
    for(const item of [...bulky,...mines])blocked.push({x:item.x,z:item.z,radius:item.kind==='hq'?81:item.kind==='ore'?17:43})
    for(const mesh of Object.values(this.meshes))mesh.count=0
    for(const grove of this.groves){
      if(Math.abs(bounds.x-grove.east)>bounds.width*.5+36||Math.abs(bounds.z-grove.south)>bounds.height*.5+36)continue
      for(const item of grove.items){
        if(item.kind==='grass'&&span>140)continue
        if(span>360&&item.scale<.83)continue
        if(blocked.some(other=>(item.x-other.x)**2+(item.z-other.z)**2<other.radius))continue
        const mesh=this.meshes[item.kind]
        if(mesh.count>=mesh.instanceMatrix.count)continue
        this.matrix.makeScale(item.scale,item.scale,item.scale)
        this.matrix.setPosition(item.x,item.height-.13,item.z)
        mesh.setMatrixAt(mesh.count++,this.matrix)
      }
    }
    for(const mesh of Object.values(this.meshes)){
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0,mesh.count*16)
      mesh.instanceMatrix.needsUpdate=true
    }
  }
}

export class Ink {
  constructor(){
    this.target=new Three.WebGLRenderTarget(1,1,{depthTexture:new Three.DepthTexture(1,1,Three.UnsignedIntType)})
    this.uniforms={
      image:{value:this.target.texture},depth:{value:this.target.depthTexture},
      spacing:{value:new Three.Vector2()},scale:{value:1},contrast:{value:1},depthLimit:{value:1}
    }
    this.scene=new Three.Scene()
    this.camera=new Three.OrthographicCamera(-1,1,1,-1,0,1)
    const shader=new Three.ShaderMaterial({
      uniforms:this.uniforms,depthTest:false,depthWrite:false,
      vertexShader:`
        varying vec2 point;
        void main(){
          point=uv;
          gl_Position=vec4(position.xy,0.,1.);
        }`,
      fragmentShader:`
        varying vec2 point;
        uniform sampler2D image;
        uniform sampler2D depth;
        uniform vec2 spacing;
        uniform float scale;
        uniform float depthLimit;
        uniform float contrast;
        void main(){
          vec3 shade=texture2D(image,point).rgb;
          float center=texture2D(depth,point).r;
          vec2 across=vec2(spacing.x,0.);
          vec2 along=vec2(0.,spacing.y);
          float left=texture2D(depth,point-across).r;
          float right=texture2D(depth,point+across).r;
          float top=texture2D(depth,point+along).r;
          float bottom=texture2D(depth,point-along).r;
          float ridge=max(abs(left+right-2.*center),abs(top+bottom-2.*center))*scale/(depthLimit-center);
          float ink=smoothstep(1.1,3.65,ridge)*contrast;
          float value=dot(shade,vec3(.2126,.7152,.0722));
          shade=mix(vec3(value),shade,1.09);
          shade=mix(shade,vec3(.024,.029,.028),ink);
          gl_FragColor=vec4(shade,1.);
          #include <colorspace_fragment>
        }`
    })
    this.scene.add(new Three.Mesh(new Three.PlaneGeometry(2,2),shader))
  }
  draw(renderer,scene,camera,span){
    const width=renderer.domElement.width,height=renderer.domElement.height
    if(width!==this.target.width||height!==this.target.height)this.target.setSize(width,height)
    const size=renderer.getPixelRatio()
    this.uniforms.spacing.value.set(size/width,size/height)
    this.uniforms.depthLimit.value=camera.far/(camera.far-camera.near)
    this.uniforms.scale.value=camera.projectionMatrix.elements[5]*height/(2*size)
    this.uniforms.contrast.value=.21+.46*Math.min(1,78/span)
    renderer.setRenderTarget(this.target)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    renderer.render(this.scene,this.camera)
  }
}
