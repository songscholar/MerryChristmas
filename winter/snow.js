import * as T from 'three'
import {dice,buffer,object,blend,turn} from './util.js'

export function snowfall(scene,uniforms){
  const rand=dice(91225),p=[],data=[]
  for(let i=0;i<7800;i++){
    const near=i<2600
    p.push((rand()-.5)*(near?22:82),rand()*26,rand()*(near?150:91)-20)
    data.push(rand(),rand()**3,rand()*turn)
  }
  object(scene,buffer({position:[p,3],life:[data,3]}),{
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec3 life;
      uniform float clock,focal,crown,again;
      varying float fog,alpha;
      void main(){
        vec3 p=position;
        float dt=clock-again;
        float gust=sin(dt*1.44)*exp(-dt*.69);
        p.y=mod(p.y-clock*(.5+life.x*.72)+gust*4.3,26.);
        p.x+=sin(p.y*.43+life.z)+.56*sin(clock*.89+life.z*7.)+gust*3.16;
        p.z+=.76*cos(p.x*.5+clock*.46+life.z);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float z=-mv.z;
        fog=1.-smoothstep(1.5,6.6,z);
        alpha=(.39+life.x*.55)*smoothstep(.53,1.72,z)*(1.-smoothstep(26.,51.,z))
             *(1.-.6*fog)*smoothstep(.21,1.53,p.y)*(1.-smoothstep(23.,26.,p.y));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((.018+.074*life.y)*focal/max(.1,z)*(1.+fog*1.64),1.54,122.);
      }`,
    fragmentShader:`
      varying float alpha,fog;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float mask=1.-smoothstep(.27-.25*fog,.9,length(q));
        gl_FragColor=vec4(.96,.963,1.,alpha*mask);
      }`
  },10,T.Points)
  // A few flakes cross the lens in the near field.
  const motes=[]
  for(let i=0;i<156;i++)motes.push(rand(),rand(),rand()**4)
  object(scene,buffer({position:[motes,3]}),{
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      uniform float clock,focal,aspect;
      varying float intensity,focus;
      void main(){
        float k=position.z;
        float f=clock*(.027+.064*k+.022*position.x);
        float drift=.072*sin(1.12*clock+position.y*81.)+.038*cos(2.04*clock+position.x*6.);
        vec2 pos=fract(position.xy+vec2(.014*clock+drift*.65,-f));
        float fly=1.-smoothstep(3.,7.,clock);
        pos=(pos-.5)*2.14;
        gl_Position=vec4(pos,0.,1.);
        gl_PointSize=max(1.3,focal*(.0025+.014*k)*(.87+fly*.39));
        intensity=(.33+.27*position.x)*(1.-.65*k)*smoothstep(.05,.3,position.x);
        focus=k;
      }`,
    fragmentShader:`
      varying float intensity,focus;
      void main(){
        float d=length(gl_PointCoord*2.-1.);
        float a=1.-smoothstep(.45-.33*focus,1.,d);
        gl_FragColor=vec4(1.,.974,.91,a*intensity);
      }`
  },12,T.Points)
  const rays=[],key=[]
  for(let j=0;j<3328;j++){
    const a=rand()*turn,r=3.1+rand()*6.3
    rays.push(r*Math.cos(a),r*(rand()-.49)*1.56,r*Math.sin(a))
    key.push(rand(),rand()**3,rand())
  }
  const scatter=object(scene,buffer({position:[rays,3],key:[key,3]}),{
    uniforms,...blend,vertexShader:`
      attribute vec3 key;
      uniform float clock,focal,again;
      varying vec3 gold;
      void main(){
        float t=max(0.,clock-max(14.,again)-key.x*.37);
        vec3 p=position*(1.-exp(-1.27*t));
        p.y+=13.+t*1.35-.79*t*t;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((.064+key.y*.27)*focal/max(.05,-mv.z),1.6,44.);
        gold=mix(vec3(1.,.33,.079),vec3(1.,.91,.64),key.z)*smoothstep(0.,.21,t)*
          (1.-smoothstep(.63,3.1+key.y,t))*(.68+.42*sin(8.*t+key.x*42.));
      }`,fragmentShader:`
      varying vec3 gold;
      void main(){
        vec2 p=gl_PointCoord*2.-1.;
        gl_FragColor=vec4(gold*(1.42*exp(-44.*dot(p,p))+.28*exp(-9.*dot(p,p))),1.);
      }`
  },8,T.Points)
  return t=>{
    const since=t-Math.max(14,uniforms.again.value)
    scatter.visible=since>=0&&since<4.51
  }
}
