import * as T from 'three'
import {makeCrane} from './crane.js'
import {film,heading,position,streamers} from './journey.js'
import {v,step,mix} from './util.js'

// On devices without WebGL, project the very same folded triangles on canvas.
function inkRenderer(canvas,shell,cam){
  const ctx=canvas.getContext('2d')
  const {position,color,paper}=shell.geometry.attributes
  return (time,strips)=>{
    const flex=shell.material.uniforms.flying.value
    const beat=time*5.88+.38*Math.sin(time*1.62)
    const faces=[]
    shell.updateWorldMatrix(true,false)
    for(let i=0;i<position.count;i+=3){
      const vertices=[]
      let depth=0
      for(let j=i;j<i+3;j++){
        const p=v().fromBufferAttribute(position,j)
        if(flex>0&&paper.getZ(j)>.5){
          const angle=mix(1.41,.28+.65*Math.sin(beat-.32),flex)
          const span=Math.max(0,Math.abs(p.x)-.102)
          p.x=Math.sign(p.x)*(.102+span*Math.cos(angle))
          p.y+=span*Math.sin(angle)
        }
        p.applyMatrix4(shell.matrixWorld).project(cam)
        depth+=p.z
        vertices.push([(p.x+1)*canvas.width*.5,(1-p.y)*canvas.height*.5])
      }
      const rgb=v().fromBufferAttribute(color,i).multiplyScalar(255)
      faces.push({depth,vertices,color:'rgb('+rgb.toArray().join(',')+')'})
    }
    ctx.clearRect(0,0,canvas.width,canvas.height)
    if(strips)for(const start of [0,strips.count/2]){
      ctx.beginPath()
      for(let j=start;j<start+strips.count/2;j+=2){
        const point=v().fromBufferAttribute(strips,j).project(cam)
        ctx.lineTo((point.x+1)*canvas.width*.5,(1-point.y)*canvas.height*.5)
      }
      ctx.strokeStyle='#ffc465';ctx.lineWidth=Math.min(canvas.width,canvas.height)*.017;ctx.stroke()
      ctx.strokeStyle='#c61b32';ctx.lineWidth*=.68;ctx.stroke()
    }
    ctx.lineWidth=1
    ctx.strokeStyle='#efb758'
    for(const face of faces.sort((a,b)=>b.depth-a.depth)){
      ctx.beginPath()
      for(const p of face.vertices)ctx.lineTo(...p)
      ctx.closePath()
      ctx.fillStyle=face.color
      ctx.fill()
      ctx.stroke()
    }
  }
}

// The top and bottom points of the diamond are the two wingtips.
// Rotate the camera around the same paper until it faces down the valley.
// Seconds from folding to the original film, the live camera handoff,
// and the extra footage at the beginning of each fallback video.
export const pass=5.4, transfer=-1.8, prelude=2.4
export function makeCourier(canvas){
  const {bird,flap,shape}=makeCrane(true)
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.085,402)
  scene.add(bird)
  const ribbons=streamers(scene,{})
  const aimed=new T.Quaternion(),profile=new T.Quaternion()
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true})
  let renderer,render
  if(gl){
    renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
    render=()=>renderer.render(scene,cam)
  }else{
    render=inkRenderer(canvas,bird.children[0],cam)
  }
  let w,h
  function size(width,height){
    w=width;h=height
    const d=Math.min(devicePixelRatio,2.3,Math.sqrt(2120000/(w*h)))
    if(renderer)renderer.setSize(Math.ceil(w*d),Math.ceil(h*d),false)
    else {canvas.width=Math.ceil(w*d);canvas.height=Math.ceil(h*d)}
    cam.aspect=w/h
  }
  return function pose(t,{w:width,h:height,x,y,angle,span}){
    if(width!==w||height!==h)size(width,height)
    const clock=t-pass
    const p=position(clock)
    film(cam,clock,p,0)
    heading(bird,clock)
    aimed.copy(bird.quaternion)
    const turn=step(t,2.64,pass+transfer)
    const open=step(t,1.17,2.17),lift=step(t,2.3,3.12)
    shape(t)
    flap(clock)
    // Local +Y faces the viewer while the note is flat. Bring the near
    // wing towards the camera as the long creases rise off the page.
    profile.setFromEuler(new T.Euler(mix(Math.PI*.5,.29,open),
      -Math.PI*.5+open*(.52-.38*lift),-angle-.19*open+.16*lift,'ZXY'))
    bird.quaternion.copy(cam.quaternion).multiply(profile).slerp(aimed,turn)
    const focal=h*cam.projectionMatrix.elements[5]*.5
    const depth=focal*2/span
    bird.position.set((x-w*.5)*depth/focal,(h*.5-y)*depth/focal,-depth)
      .applyMatrix4(cam.matrixWorld).lerp(p,turn)
    const silk=step(t,1.94,2.88)
    const strips=ribbons(bird,clock,{camera:cam,lift,turn,silk})
    render(clock,strips)
    if(gl?.isContextLost())throw new Error('Paper crane context lost')
    const tail=bird.localToWorld(v(0,.061,.23)).project(cam)
    return {tailX:(tail.x+1)*w*.5,tailY:(1-tail.y)*h*.5}
  }
}
