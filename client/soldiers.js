import * as Three from 'three'

export const joint={foreleg:4,hindleg:5,wheel:6,arm:7,rider:8,lance:9,bow:10,string:11,draw:12,crossbow:13,blade:14,pike:15}

const poseShader=`
attribute float limb;
attribute vec4 pose;
mat2 rotation2D(float angle){
  float cosine=cos(angle),sine=sin(angle);
  return mat2(cosine,sine,-sine,cosine);
}
void animateSoldier(inout vec3 point,inout vec3 facing){
  float part=abs(limb),stride=pose.x,attack=pose.w;
  float angle=0.;
  vec2 pivot=vec2(0.);
  if(part==${joint.wheel}.){
    pivot=vec2(.58,sign(limb)*.93);
    angle=stride;
  }else if(part==${joint.arm}.){
    pivot=vec2(2.04,0.);
    angle=attack*1.22;
  }else if(part==${joint.foreleg}.||part==${joint.hindleg}.){
    pivot=vec2(.99,part==${joint.foreleg}. ? .59 : -.59);
    angle=stride*sign(limb)*.58;
  }else if(part==${joint.rider}.||part==${joint.lance}.){
    pivot=vec2(1.67,-.12);
    angle=.055*stride+.14*attack;
    if(part==${joint.lance}.)angle+=.85*attack;
  }else if(part==1.){
    pivot=vec2(.4,0.);
    angle=stride*sign(limb)*.76;
  }else if(part==2.||part==${joint.blade}.||part==${joint.pike}.){
    pivot=vec2(1.16,0.);
    angle=(part==2. ? sign(limb) : -1.)*stride*.31;
    if(limb==-2.)angle-=attack*.75;
    if(part==${joint.blade}.)angle+=attack*1.12;
    if(part==${joint.pike}.)angle+=attack*.76;
  }else if(part==${joint.bow}.||part==${joint.string}.||part==${joint.draw}.||part==${joint.crossbow}.){
    float draw=max(0.,-attack);
    if(part==${joint.draw}.){
      pivot=vec2(1.16,0.);
      angle=sign(limb)*stride*.25-draw*(limb<0. ? 1.38 : .63);
    }else{
      point.z+=draw*.36-max(0.,attack)*.14;
      point.y+=draw*.17;
      if(part==${joint.string}.)point.z-=draw*.48*max(0.,1.-abs(point.y-1.27)*1.3);
    }
  }
  if(angle!=0.){
    mat2 spin=rotation2D(angle);
    point.yz=pivot+spin*(point.yz-pivot);
    facing.yz=spin*facing.yz;
  }
  if(pose.y!=0.){
    mat2 lean=rotation2D(pose.y);
    point.yz=lean*point.yz;
    facing.yz=lean*facing.yz;
  }
  if(pose.z!=0.){
    mat2 bank=rotation2D(-pose.z);
    point.xy=bank*point.xy;
    facing.xy=bank*facing.xy;
  }
}
`

export function armyMaterials(){
  const material=new Three.MeshLambertMaterial({vertexColors:true,side:Three.DoubleSide})
  const depth=new Three.MeshDepthMaterial({depthPacking:Three.RGBADepthPacking})
  material.onBeforeCompile=depth.onBeforeCompile=shader=>{
    shader.vertexShader=poseShader+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\nvec3 moved=position, facing=normal;\nanimateSoldier(moved,facing);')
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=facing;')
      .replace('#include <begin_vertex>','vec3 transformed=moved;')
      .replace('#include <color_vertex>','#include <color_vertex>\nif(color.b<.97){vColor.rgb=color.rgb;}')
  }
  return {material,depth}
}

function swing(age){
  if(age<=-200||age>=260)return 0
  if(age<-65)return -Math.sin((age+200)*Math.PI/270)
  if(age<45)return -Math.cos((age+65)*Math.PI/110)
  return .5+.5*Math.cos((age-45)*Math.PI/215)
}

export function drawSoldier(scene,item,scale,now){
  const {kind,phase,weight,attack}=item
  const mesh=scene.models[kind]
  if(mesh.count>=mesh.instanceMatrix.count)return
  const detail=1-Three.MathUtils.smoothstep(scene.span,95,210)
  const gait=1-Three.MathUtils.smoothstep(scene.span,210,390)
  const siege=kind==='siege',rider=kind==='rider'
  const stride=siege?phase:gait?Math.sin(phase)*weight*gait:0
  const action=attack?detail*swing(scene.locomotion.time-attack.from):0
  const lean=siege?0:detail*(weight*(rider?.032:.063)+action*.084)
  const bank=siege?0:detail*item.bank*weight*(rider?.125:.043)
  const breathing=detail&&!siege?Math.sin(now*.0027+item.id)*.014*(1-weight):0
  const bounce=siege?0:Math.abs(stride)*(rider?.104:kind==='heavy'?.041:.066)+breathing
  mesh.geometry.attributes.pose.setXYZW(mesh.count,stride,lean,bank,action)
  scene.draw(kind,item.x,item.z,scale,item.owner,bounce,item.heading)
}
