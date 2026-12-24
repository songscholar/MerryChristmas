import * as T from 'three'
import {blend,buffer,dice,mix,object,step,turn,v} from './util.js'

// Both the cranes and the moving tips of their trails use this curve.
// Its two halves run from the point of the heart to its cleft.
const start=15.21, span=1.39, release=18.7
function halfHeart(f,side){
  const upper=f>.53
  const b=upper?(f-.53)/.47:f/.53, a=1-b
  const cubic=(w,x,y,z)=>a*a*a*w+3*a*b*(a*x+b*y)+b*b*b*z
  const x=upper?cubic(1,1,.358,0):cubic(0,.279,1,1)
  const y=upper?cubic(.369,1.023,1.102,.561):cubic(-.92,-.64,-.107,.369)
  return v(side*x,y,.051*side*Math.sin(f*turn))
}

function trail(scene,U){
  const positions=[],seeds=[],rand=dice(140225)
  for(const side of [-1,1]){
    for(let j=0;j<1850;j++){
      const f=j<510?j/510:rand(),p=halfHeart(f,side)
      const a=turn*rand(),k=rand()
      const spread=j<510?.004:.008+.144*k**3
      p.x+=Math.cos(a)*spread
      p.y+=Math.sin(a)*spread
      p.z+=spread*(rand()-.5)*2
      positions.push(...p.toArray())
      seeds.push(f,rand(),rand(),j<510?0:.35+k)
    }
  }
  const clock={value:0}
  const particles=object(scene,buffer({position:[positions,3],seed:[seeds,4]}),{
    ...blend,uniforms:{elapsed:clock, focal:U.focal},
    vertexShader:`
      attribute vec4 seed;
      uniform float elapsed, focal;
      varying vec3 glow;
      varying float flare;
      void main(){
        float t=elapsed-seed.x*${span};
        float dim=smoothstep(2.57,3.18,elapsed+seed.z*.17);
        float ink=step(seed.w,.01);
        vec3 p=position;
        float age=clamp(t,0.,3.);
        p.xy+=vec2(.037*sin(age*3.+seed.y*52.),-.062*age)*age*seed.w*seed.y;
        p.y+=.013*sin(9.*seed.x+6.*age)*age;
        float dissolve=(1.-ink)*smoothstep(2.18,2.9,elapsed);
        p.xy+=vec2(cos(seed.z*23.),sin(seed.z*23.))*seed.y*dissolve*.74;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float flash=pow(.5+.5*cos(10.*elapsed+seed.z*93.),6.);
        float big=pow(seed.y,6.);
        float glint=big*flash;
        float r=mix(.043+.083*big+.269*glint,.031,ink);
        float px=r*length(modelMatrix[0].xyz)*focal/max(.1,-mv.z);
        gl_PointSize=clamp(px,1.4,138.);
        float show=smoothstep(-.04,.016,t)*(1.-dim);
        float tip=exp(-t*t*320.);
        float pulse=exp(-pow(abs(elapsed-1.44-.28*(1.-seed.x))*8.,2.));
        vec3 c=mix(vec3(1.,.213,.081),vec3(1.,.771,.345),seed.z);
        float strength=mix(.22+1.31*big+.3*flash,.47,ink);
        glow=c*show*strength*(.78+1.87*tip+.52*pulse)*min(1.,px*.65);
        flare=glint*1.16;
      }`,
    fragmentShader:`
      varying vec3 glow;
      varying float flare;
      void main(){
        vec2 q=abs(gl_PointCoord*2.-1.);
        float r=dot(q,q);
        float shine=exp(-min(q.x,q.y)*57.)*max(0.,1.-r);
        gl_FragColor=vec4(glow*(1.45*exp(-36.*r)+.146*exp(-5.4*r)+flare*shine),1.);
      }`
  },8,T.Points)
  return (time,cam,origin,radius)=>{
    particles.visible=time>-.05&&time<3.16
    if(!particles.visible)return
    clock.value=time
    particles.position.copy(origin)
    particles.quaternion.copy(cam.quaternion)
    particles.scale.setScalar(radius)
  }
}

// Make the shape legible through the dolly move. All points are in the
// scene, so the water camera sees the same cranes and stardust.
export function heartFlight(scene,U){
  const sparkle=trail(scene,U)
  const centre=v()
  let scale=1
  function update(t,cam,mark){
    const encore=U.again.value>=19
    const age=t-(encore?U.again.value+.33:start)
    if(t<14.19||(t>=release&&age>3.18)){
      sparkle(age,cam,centre,scale)
      return
    }
    const wide=cam.aspect>=1.2
    const gather=encore?0:step(age,2.24,3.04)
    const depth=encore?38:mix(16,23,step(t,14.46,16.9))
    const h=2*depth/cam.projectionMatrix.elements[5]
    const x=encore?(wide?.67:.5):(wide?.27:.5)
    const y=encore?(wide?.493:.52):mix(wide?.169:.147,mark,gather)
    const r=encore?(wide?.366:Math.min(.269,cam.aspect*.43)):(wide?.139:.118)
    const pulse=1+.043*Math.exp(-((age-1.57)**2)*63)
    scale=h*r*pulse*(1-.943*gather)
    centre.set(((x-.5)*cam.aspect+.5*cam.aspect*cam.projectionMatrix.elements[8])*h,(.5-y)*h,-depth)
    centre.applyQuaternion(cam.quaternion).add(cam.position)
    sparkle(age,cam,centre,scale)
  }
  function trace(t,side,cam,bird){
    if(t>=release)return
    const f=(t-start)/span
    const point=u=>halfHeart(u,-side).multiplyScalar(scale).applyQuaternion(cam.quaternion).add(centre)
    const enter=step(t,14.43,start)
    const leave=step(t,start+span,release)
    const path=point(Math.min(1,Math.max(0,f)))
    if(f<0){
      path.lerp(v(0,13.59,0),1-enter)
      path.x+=side*1.09*Math.sin(Math.PI*enter)
    }else if(f>=1){
      const drop=(t-start-span)/(release-start-span)
      path.add(v(side*5.8,-3.9,1.7).multiplyScalar(drop).applyQuaternion(cam.quaternion))
    }
    bird.position.lerp(path,1-leave)
    const k=step(t,14.3,15.12)*(1-step(t,16.67,17.93))
    bird.scale.setScalar(mix(bird.scale.x,.173*scale,k))
    if(k>0){
      const u=Math.max(0,Math.min(1,f))
      const tangent=point(u+.012).sub(point(u-.012)).normalize()
      const bank=Math.atan2(tangent.y,Math.abs(tangent.x))
      bird.rotation.set(mix(bird.rotation.x,bank*.68,k),
        mix(bird.rotation.y,side*(Math.PI*.49-.23*Math.cos(Math.PI*u)),k),
        mix(bird.rotation.z,side*.45*Math.sin(u*turn),k))
    }
  }
  return {update,trace}
}
