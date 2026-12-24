import * as T from 'three'
export const turn = Math.PI*2
export const v = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const polar = (a,r,h)=>v(Math.sin(a)*r,h,Math.cos(a)*r)
export const mix = T.MathUtils.lerp
export const step = T.MathUtils.smoothstep
export const bound = (x)=>Math.min(1,Math.max(0,x))
export const color = c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255]
export function dice(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
}
export function buffer(props,indices){
  const geo=new T.BufferGeometry()
  for(const [name,[data,width]] of Object.entries(props))
    geo.setAttribute(name,new T.Float32BufferAttribute(data,width))
  if(indices)geo.setIndex(indices)
  return geo
}
export function object(parent,geo,opts,order=0,kind=T.Mesh){
  const m=new kind(geo,new T.ShaderMaterial(opts))
  m.renderOrder=order
  m.frustumCulled=false
  parent.add(m)
  return m
}
export const haze=`
  float sq(float a){return a*a;}
  float bell(float d){return exp(-d*d);}
  float hash(vec2 v){
    vec3 p=fract(v.xyx*.1031);
    p+=dot(p,p.yxz+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float value(vec2 p){
    vec2 s=floor(p),q=fract(p); q=q*q*(3.-2.*q);
    return mix(mix(hash(s),hash(s+vec2(1.,0.)),q.x),mix(hash(s+vec2(0.,1.)),hash(s+1.),q.x),q.y);
  }
`
export const blend={depthWrite:false,transparent:true,blending:T.AdditiveBlending}
export function embers(scene,uniforms,seed=753){
  const pts=[],shade=[],bulbs=[],random=dice(seed)
  function put(p,size,c,bright=1,flash=0,at=-2){
    pts.push(p.x,p.y,p.z)
    shade.push(...color(c).map(q=>q*bright))
    bulbs.push(size,flash,at,random()*100)
  }
  function build(){
    return object(scene,buffer({position:[pts,3],shade:[shade,3],bulb:[bulbs,4]}),{
      ...blend,uniforms,
      vertexShader:`
        attribute vec4 bulb;
        attribute vec3 shade;
        uniform float clock, focal, crown;
        varying vec3 tint;
        varying float spike;
        void main(){
          vec4 mv=modelViewMatrix*vec4(position,1.);
          float on=smoothstep(bulb.z,bulb.z+.32,clock);
          float r=bulb.x*focal/max(.01,-mv.z);
          float pulse=.28*sin(clock*(2.+mod(bulb.w,3.))+bulb.w*4.)+.26*cos(clock*.97+bulb.w);
          float blink=pow(max(0.,sin(bulb.w+clock*2.6)),16.);
          float alpha=smoothstep(.1,1.5,-mv.z);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=clamp(r*(1.+.27*blink),1.8,580.);
          tint=shade*(.98+pulse+blink*.33)*(1.+crown*.58)*on*alpha*min(1.,r*.34);
          spike=bulb.y*(.33+blink*1.1);
        }`,
      fragmentShader:`
        varying vec3 tint;
        varying float spike;
        void main(){
          vec2 q=abs(gl_PointCoord*2.-1.);
          float r=dot(q,q);
          if(r>1.)discard;
          float edge=1.-sqrt(r);
          float core=1.36*exp(-202.*r)+.33*exp(-40.*r)+.115*exp(-8.*r);
          float rays=(exp(-min(q.x,q.y)*93.)+.26*exp(-abs(q.x-q.y)*75.))*edge*edge;
          gl_FragColor=vec4(tint*(core+spike*rays),1.);
        }`},7,T.Points)
  }
  return {put,build}
}
