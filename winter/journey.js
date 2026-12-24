import * as T from 'three'
import {turn, v, mix, step, bound, polar, object, blend, buffer, dice, embers} from './util.js'
import {path} from './valley.js'
import {heartFlight} from './heart.js'
import {makeCrane, flockShape} from './crane.js'

export const end=24, rooted=8, lit=14, still=17.5
function sample(keys,t){
  let i=0
  while(i<keys.length-2&&keys[i+1][0]<t)i++
  const a=keys[i],b=keys[i+1],l=keys[i-1]||a,r=keys[i+2]||b
  const h=b[0]-a[0],u=bound((t-a[0])/h)
  return a.map((val,j)=>{
    const m=(b[j]-l[j])/(b[0]-l[0]), n=(r[j]-val)/(r[0]-a[0])
    return mix(val,b[j],u*u*(3-2*u))+u*(1-u)*h*((1-u)*m-u*n)
  })
}
// The crane leads the viewer over a pass and banks down to the water.
const trip=[
  [-3.5,141,16.3,1.2],[-2.45,131.8,15.6,.75],[-1.6,125.5,13.9,-.24],
  [-.94,120.4,8.9,-.46],[-.38,115.44,4.01,-.1],[0,112,2.8,0],[1.9,91,1.95,.18],[3.21,72,3.65,.62],
  [4.5,54,6.1,-.67],[5.68,37,2.1,-2.5],[6.59,22,.83,2.59],
  [7.28,11,1.48,3.18],[7.99,0,.83,0],[8.4,-1,1.,-.4]
]
export function position(t){
  if(t<8){
    const [,z,h,offset]=sample(trip,t)
    return v(path(z)*step(z,32,62)+offset,h+.089*Math.sin(5.88*t),z)
  }
  const u=bound((t-8)/6)
  const r=(4.77*(1-u)**.88+.46)*step(u,0,.116)*(1-step(u,.932,1))
  const a=-2.21+turn*4.75*u
  return polar(a,r,mix(.83,1.55,step(u,0,.13))+10.7*u+.22*Math.cos(a*3+.67)*step(u,0,.13)+1.23*step(u,.885,1))
}
// seconds, yaw, dolly distance, elevation, focus, horizontal tilt
const turns=[
  [6.7,.085,31.6,3.45,1.,.062],[7.76,.332,19.5,2.76,1.32,.006],
  [8.43,.62,14.24,2.05,1.89,-.048],[9.78,.96,12.62,3.48,3.21,-.069],
  [11.2,.36,12.12,5.78,6.4,-.018],[12.7,-.518,10.51,8.4,9.31,.065],
  [13.95,-.89,8.74,10.52,12.62,.047],[14.57,-.719,10.7,11.48,12.03,.016],
  [15.84,-.21,17.34,7.65,8.41,-.02],[17.74,.027,22.6,3.78,6.15,.014],
  [19.62,.07,23.68,3.22,6.01,.002],[22.15,.026,23.58,3.35,6.05,0],[25,0,23.46,3.65,6.04,0]
]
const chase=[
  [-3,3.42,-2.01,1.71,-.03],[-2.12,3.12,-1.51,1.47,-.086],
  [-1.57,2.96,.02,1.44,-.08],[-.97,2.18,1.68,1.69,.015],
  [-.48,1.57,2.11,1.84,.088],[0,1.73,1.46,1.84,.047],[.89,1.22,1.18,2.41,-.012],[1.88,-.19,.64,3.26,-.11],
  [2.94,-1.66,1.36,4.57,-.04],[4.23,.35,1.1,5.7,.085],[5.22,2.73,3.58,6.3,.09],
  [6.46,-.84,1.26,6.4,-.076],[7.4,-.58,1.63,8.1,.022],[8.6,2,1.3,10,0]
]
export function film(camera,t,p,drag){
  const width=camera.aspect
  const phone=1-step(width,.5,1.26)
  const reveal=step(t,14.28,18.31)
  const [,a,z,height,focus,bank]=sample(turns,t)
  const angle=a+drag+step(t,23,26)*.025*Math.sin(t*.27)
  const landscape=width>=1.2
  const portrait=landscape?0:1
  const room=mix(1+.42*phone,landscape?1.035:Math.max(1.306,.654/width),reveal)
  const eye=polar(angle,z*room,height+reveal*(.45*phone+.16*Math.sin(t*.5)))
  const target=v(0,focus+reveal*(1.92*portrait+.32+.08*Math.sin(t*.61)),0)
  const [,dx,dy,dz,roll]=sample(chase,t)
  const scale=Math.max(1,1.04/width)
  const following=p.clone().add(v(dx,dy,dz).multiplyScalar(scale))
  const aim=p.clone().add(v(0,.057,.08-.31*step(t,1.,3.)))
  const approach=step(t,6.34,8.03)
  camera.position.copy(following.lerp(eye,approach))
  camera.lookAt(aim.lerp(target,approach))
  camera.rotateZ(mix(roll,bank,approach))
  camera.fov=45+5.8*step(t,1,4.57)*(1-step(t,5.48,8.24))
  camera.updateProjectionMatrix()
  camera.projectionMatrix.elements[8]=-.34*(landscape?1:0)*step(t,15.22,18.57)
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  camera.updateMatrixWorld()
}

// The foreground and forest use one ribbon centreline and one flight clock.
function streamerPoint(t,f,side,off,r){
  const lag=f*(.334+side*.049)*(1.-.21*step(t,8,9))
  const at=position(t-lag).add(off)
  const twist=f*7.-t*3.7+side*.83
  at.x+=side*f*.29*r+.23*f*Math.sin(twist)
  at.y+=f*(.186*Math.sin(f*12.4-6.15*t+side)-.49)
  return at
}
export function streamers(scene,U){
  const vertices=[],data=[],index=[],sides=[-1,1]
  const n=88
  for(const side of sides){
    for(let i=0;i<=n;i++){
      const k=vertices.length/3
      for(const e of sides){
        vertices.push(0,0,0)
        data.push(i/n,e,side)
      }
      if(i<n)index.push(k,k+1,k+2,k+2,k+1,k+3)
    }
  }
  const ribbon=object(scene,buffer({position:[vertices,3],cloth:[data,3]},index),{
    uniforms:U,side:T.DoubleSide,
    vertexShader:`
      attribute vec3 cloth;
      varying vec3 tag;
      void main(){tag=cloth;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 tag;
      void main(){
        float l=.5+.5*sin(tag.x*17.+tag.z*1.7);
        vec3 cloth=mix(vec3(.47,.007,.095),vec3(1.,.135,.186),l);
        float trim=smoothstep(.68,.91,abs(tag.y));
        gl_FragColor=vec4(mix(cloth,vec3(1.,.76,.29),trim),1.);
      }`
  })
  return (bird,t,approach=null)=>{
    ribbon.visible=bird.visible&&t<13.92&&(!approach||approach.silk>0)
    if(!ribbon.visible)return
    const d=ribbon.geometry.attributes.position
    const r=bird.scale.x
    const off=v(0,.061,.23).applyQuaternion(bird.quaternion).multiplyScalar(r)
    const root=bird.position.clone().add(off)
    const delta=approach?bird.position.clone().sub(position(t)):null
    let j=0
    for(const side of sides){
      for(let i=0;i<=n;i++){
        const f=i/n*(approach?.silk??1)
        const at=streamerPoint(t,f,side,off,r)
        const twist=f*7.-t*3.7+side*.83
        // Until the crane turns away, the silk falls behind its shoulders
        // in camera space. From there it follows the actual flight path.
        if(approach){
          const {camera,turn,lift}=approach
          const fall=.81+.21*side+.39*lift+.15*Math.sin(t*5.5-f*7+side)
          const local=v(-f*(1.53+.31*lift+.18*side),-f*fall,-.16*f)
          local.applyQuaternion(camera.quaternion).add(root)
          at.add(delta).lerp(local,1-turn)
        }
        for(const e of sides){
          const h=e*.044*r*(1-f*.51)*(1-step(t,13.56,13.92))*(approach?.silk??1)
          const edge=v(h*Math.cos(twist),h*Math.sin(twist),0)
          if(approach){
            const hem=v(-h*.48,h*(.8+.18*Math.sin(twist)),0).applyQuaternion(approach.camera.quaternion)
            edge.lerp(hem,1-approach.turn)
          }
          d.setXYZ(j++,at.x+edge.x,at.y+edge.y,at.z+edge.z)
        }
      }
    }
    d.needsUpdate=true
    return d
  }
}

function afterglow(scene,U){
  const rand=dice(44507),p=[],s=[]
  for(let i=0;i<13560;i++){
    const birth=i/13560*15-1
    const point=position(birth)
    const radius=.075+.74*rand()**2
    const a=rand()*turn
    point.x+=radius*Math.cos(a)
    point.y+=radius*Math.sin(a)
    p.push(...point.toArray())
    s.push(birth,rand(),rand()**3)
  }
  const glitter=object(scene,buffer({position:[p,3],key:[s,3]}),{
    uniforms:U,...blend,
    vertexShader:`
      attribute vec3 key;
      uniform float focal,clock;
      varying vec3 fire;
      void main(){
        float age=clock-key.x;
        float onscreen=smoothstep(.02,.19,age);
        float dur=.66+1.28*key.y;
        if(age<.01||age>dur){ gl_Position=vec4(3.,3.,3.,1.);return; }
        vec3 p=position;
        p.y-=age*age*(.26+.36*key.z);
        p.x+=.33*sin(key.y*33.+age*2.)*age;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float gain=smoothstep(.36,1.32,-mv.z)*onscreen*(1.-smoothstep(.18,dur,age));
        fire=mix(vec3(1.,.258,.014),vec3(1.,.906,.58),key.z)*gain*(.79+.32*sin(clock*9.+key.y*123.));
        gl_PointSize=clamp((.048+.211*key.z)*focal/max(.05,-mv.z),1.5,130.);
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      varying vec3 fire;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;float r=dot(p,p);
        gl_FragColor=vec4(fire*(1.46*exp(-36.*r)+.23*exp(-6.*r)),1.);
      }`
  },6,T.Points)
  return t=>{glitter.visible=t<16.2}
}

// Two birds peel away from the flight, skim the lake and come to rest
// at beak-to-beak distance. Their reflections use the same animated meshes.
function duet(scene,U){
  const heart=heartFlight(scene,U)
  const pair=[-1,1].map(side=>{
    const {bird,flap}=makeCrane()
    scene.add(bird)
    return {bird,flap,side}
  })
  return (t,cam,mark)=>{
    heart.update(t,cam,mark)
    const wide=U.aspect.value>=1.2
    const centre=wide?-4.25:-1.56
    const depth=wide?8.98:11.3
    U.landing.value.set(centre,depth)
    for(const {bird,flap,side} of pair){
      const elapsed=t-14.19-(side+1)*.158
      bird.visible=elapsed>0
      if(!bird.visible)continue
      const f=bound(elapsed/5.67)
      const ease=1-(1-f)**1.68
      const settle=step(f,.67,1)
      const meet=step(t,20.19,21.78)
      const h=wide?.535:.639
      const berth=centre+side*h*(.877+.81*(1-meet)+.027*Math.sin(t*1.96))
      const x=mix(0,berth,ease)+side*(wide?7:5.7)*Math.sin(Math.PI*ease)
      const y=13.59*(1-step(f,0,.981))+.125*h+.02*Math.cos(2.27*t+.32*side)
      const z=ease*depth+Math.sin(3.14159*f)*2.+side*.034
      bird.position.set(x,y,z)
      bird.scale.setScalar(step(f,0,.139)*h*(.65+.35*ease))
      bird.rotation.set(.036*Math.sin(2.9*t+side)-.31*Math.sin(f*Math.PI),side*(Math.PI*.52+1.93*(1-ease)),side*(1-settle)*.36*Math.cos(t*3.))
      heart.trace(t,side,cam,bird)
      flap(mix(elapsed,5.536+.02*Math.sin(1.43*t+side),settle))
    }
  }
}

function flock(scene,U){
  const shape=flockShape(),rand=dice(3631)
  const pos=[],ink=[],ways=[],keys=[]
  for(let i=0;i<86;i++){
    const a=(i+rand())*turn/86
    const speed=3.1+rand()*6.4
    const rise=rand()*6.75-1.46
    const size=.147+rand()**2*.44, lag=rand()*.54
    const seed=rand()*turn
    for(let j=0;j<shape.attributes.position.count;j++){
      const pt=v().fromBufferAttribute(shape.attributes.position,j)
      const c=v().fromBufferAttribute(shape.attributes.color,j)
      pos.push(...pt.toArray()); ink.push(...c.toArray()); ways.push(a,speed,rise)
      keys.push(size,lag,seed)
    }
  }
  const swarm=object(scene,buffer({position:[pos,3],dye:[ink,3],way:[ways,3],key:[keys,3]}),{
    side:T.DoubleSide,uniforms:U,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 key,dye,way;
      uniform float clock,again;
      varying vec4 pigment;
      void main(){
        float dt=max(0.,clock-max(14.,again)-key.y);
        float a=way.x+.19*dt;
        vec3 p=position;
        float wing=max(0.,abs(p.x)-.13);
        float beat=.92*sin(dt*7.+key.z);
        p.y+=wing*sin(beat); p.x*=cos(beat);
        float growth=smoothstep(0.,.48,dt);
        p*=key.x*growth;
        p.xz=mat2(-cos(a),sin(a),-sin(a),-cos(a))*p.xz;
        p.xz+=vec2(sin(a),cos(a))*way.y*(dt*.71+.65*(1.-exp(-dt*1.67)));
        p.y+=13.+way.z*(.6*dt+.32*(1.-exp(-dt*2.)))+.24*sin(5.*dt+key.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float alpha=(1.-smoothstep(3.4,6.1,dt))*smoothstep(.9,4.2,-mv.z)*growth;
        pigment=vec4(vec3(1.,.52,.135)+dye*vec3(.26,.47,.64),alpha);
        gl_Position=projectionMatrix*mv;
      }`,fragmentShader:`varying vec4 pigment;void main(){gl_FragColor=pigment;}`
  },4)
  return t=>{const age=t-Math.max(14,U.again.value);swarm.visible=age>=0&&age<6.66}
}

export function heading(bird,t){
  const direction=position(t+.085).sub(position(t-.085)).normalize()
  bird.quaternion.setFromUnitVectors(v(0,0,-1),direction)
  bird.rotateZ(.39*Math.cos(2.1*t+1.34)+.23*Math.sin(t*.8))
}

export function journey(scene,U){
  const {bird,flap}=makeCrane()
  scene.add(bird)
  const landing=duet(scene,U)
  const ribbon=streamers(scene,U), shimmer=afterglow(scene,U),gather=flock(scene,U)
  const lamp=embers(scene,U)
  lamp.put(v(),2.39,0xff9230,.74)
  lamp.put(v(),.91,0xffdd90,.85,.47)
  const glow=lamp.build()
  return (t,p,cam,mark,lead=true)=>{
    bird.visible=glow.visible=lead&&t<14.11
    if(bird.visible){
      bird.position.copy(p)
      heading(bird,t)
      bird.scale.setScalar((1+.29*step(t,2.,4.7)-.73*step(t,6.48,7.98))*(1-step(t,13.76,14.06)))
      flap(t)
      glow.position.copy(p)
      glow.scale.setScalar(bird.scale.x)
    }
    ribbon(bird,t);landing(t,cam,mark)
    shimmer(t);gather(t)
  }
}
