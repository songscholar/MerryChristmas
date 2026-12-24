import * as T from 'three'
import {dice, v, step, turn, object, buffer, haze, embers} from './util.js'
import ridge from '../assets/range.webp'
import milky from '../assets/stardust.webp'
import forest from '../assets/evergreens.webp'

function horizon(scene, uniforms, load){
  const sky=object(scene,new T.SphereGeometry(355,62,37),{
    side:T.BackSide,depthWrite:false,uniforms:{...uniforms,peaks:load(ridge),stars:load(milky)},
    vertexShader:`
      varying vec3 viewRay;
      void main(){
        viewRay=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      }`,
    fragmentShader:`
      varying vec3 viewRay;
      uniform sampler2D peaks,stars;
      uniform float clock,crown,aspect,orbit;
      ${haze}
      void main(){
        vec3 dir=normalize(viewRay);
        float phi=atan(dir.x,-dir.z),theta=asin(dir.y);
        // Let the much more distant sky travel slowly during a drag.
        float azimuth=phi+orbit-.046*sin(orbit*4.8);
        vec2 dome=vec2(azimuth,theta);
        vec2 st=vec2(.5+phi/6.283185,clamp(.20+theta/.785398,0.,1.));
        vec4 mountains=texture2D(peaks,st);
        vec3 base=texture2D(stars,vec2(.5+azimuth/3.141593+.06,clamp(theta/1.375,0.,1.))).rgb;
        vec3 c=base*vec3(.82,.79,.95);
        vec2 dots=dome*97.;
        vec2 tile=floor(dots);
        float id=hash(tile);
        vec2 g=(fract(dots)-.19-.62*vec2(hash(tile+23.),hash(tile+61.)));
        float w=clamp(fwidth(dots.y),.028,.22);
        float sparkle=bell(length(g)/(.037+w*.41))*(.6+.37*sin(146.*id+clock*(1.4+id)));
        c+=vec3(.97,.81,.64)*sparkle*step(.89,id)*(.57+.43*smoothstep(.19,.85,theta));
        float mx=aspect>=1.2?-.132*aspect:-min(.24,.263*aspect);
        vec2 moon=(dome-vec2(mx,.30))*vec2(.955,1.);
        float r=length(moon);
        // A complete, opaque lunar disk. The halo lies behind the limb.
        float radius=.0252;
        float edge=clamp(.78*fwidth(r),.00024,.0022);
        c+=vec3(1.,.71,.395)*(.102*bell(r*8.)+.208*bell(r*24.)+.16*bell((r-radius)*95.));
        if(r<radius+edge){
          vec2 q=moon/radius;
          float z=sqrt(max(0.,1.-dot(q,q)));
          vec2 surface=q*(1.23-.23*z);
          float detail=value(surface*16.+.12)+.45*value(surface*39.);
          float terrain=.58*value(surface*3.31+7.22)+.27*value(surface*8.8)+.15*detail;
          float sea=smoothstep(.46,.71,terrain+.111*q.y-.05*q.x);
          vec3 disk=vec3(1.,.936,.79)+vec3(.058,.052,.059)*z;
          disk-=vec3(.114,.161,.135)*sea+vec3(.047,.049,.044)*detail;
          disk+=vec3(.101,.103,.125)*bell((1.-z*.03-r/radius)*12.);
          c=mix(c,disk,1.-smoothstep(radius-edge,radius+edge,r));
        }
        c=mix(c,mountains.rgb*vec3(.834,.811,.89),mountains.a);
        c+=vec3(.183,.085,.069)*bell((theta-.058)*17.)*(.67+.33*value(vec2(phi*8.+clock*.07,theta*29.)));
        c+=crown*vec3(.20,.116,.027)*bell(theta*1.35);
        gl_FragColor=vec4(c,1.);
      }`
  },-45)
  sky.material.uniforms.stars.value.wrapS=T.RepeatWrapping
}
export function path(z){
  return Math.sin(z*.099+.57)*2.55+1.44*Math.cos(z*.177)
}
function land(x,z){
  const lane=Math.abs(x-path(z))
  const edge=Math.abs(x)*.055+.67*Math.sin(x*.61)+1.1*Math.cos(x*.29)
  const coast=(1-step(z,2.52+edge,4.8+edge))
  const other=step(z,47+edge,57+edge)
  const width=17+.25*z+3.5*Math.cos(z*.285)
  const west=step(Math.abs(x),width-2,width+6)
  const zero=Math.max(coast,other,west)
  const knoll=.34+.09*Math.sin(x*.92+.36*z)+.073*Math.cos(z*1.15-x*.43)
  const hills=step(lane,2.7,10)*(.46+.3*Math.sin(x+z*.25))
    +step(Math.abs(x)+Math.max(0,-z),13.,45.)*(1.61+.86*Math.sin(x*.32+z*.15))
  return -.46+zero*(.58+knoll+hills)
}

function outskirts(scene,uniforms,load){
  const rand=dice(90983)
  const pins=[],data=[],uv=[],index=[]
  const lights=embers(scene,uniforms)
  function pine(x,z,size,lit=false){
    const y=land(x,z)
    if(y<.1)return
    const w=size*(.446+rand()*.154), k=Math.floor(rand()*4)
    const base=uv.length/2
    const variation=rand()
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      pins.push(x,y-.27,z)
      data.push((a-.5)*w,b*size,variation)
      uv.push((k+.006+a*.988)/4,b)
    }
    index.push(base,base+1,base+2,base,base+2,base+3)
    if(lit){
      const phase=rand()*turn
      for(let i=0;i<30;i++){
        const f=.12+i*.024, a=f*20+phase
        lights.put(v(x+Math.sin(a)*w*.275*(1-f),y+f*size,z+Math.cos(a)*.28+.14),.18+rand()*.74,rand()<.6?0xff933c:0xffcf76,.47+rand(),.73)
      }
    }
  }
  for(const side of [-1,1]){
    for(let i=0;i<210;i++){
      const z=52+rand()*80, dx=4.65+rand()**1.42*24
      pine(path(z)+side*dx,z,(2.6+rand()*8.6)*Math.min(dx/6,1),dx<8.7&&i%3===0)
    }
    for(let i=0;i<95;i++)pine(side*(19+rand()*21),-19+rand()*70,2+rand()*7)
    for(let i=0;i<48;i++){
      const x=side*(6.7+rand()*17),z=-5.3-rand()*15
      pine(x,z,(1.3+rand()*6.5)*step(Math.abs(x),1.2,11.2),i%7===0)
    }
    for(const [x,z,h] of [[6.92,-.73,3.74],[8.77,-1.5,5.85],[9.92,1.8,2.56],[12.61,1.7,7.11],[14.6,.39,4.8],[5.24,-3.16,1.87],[16,4.,7.2]]){
      pine(side*(x+.75*rand()),z+.7*rand(),h*(.86+.27*rand()),h>3.3)
    }
    for(let i=0;i<98;i++){
      const x=side*(4.+rand()*43.),z=-14-rand()*19
      pine(x,z,1+rand()*4.3)
      if(i%3===0)lights.put(v(x,land(x,z)+.51,z),1.58,0xffcd76,1.,.2)
    }
    for(let i=0;i<230;i++){
      const z=51+rand()*66.,x=path(z)+side*(1.66+rand()*4.)
      lights.put(v(x,land(x,z)+rand()**2*.81,z),.15+rand()**3*.69,i%5?0xffb653:0xff6e43,.95+rand()*.53,rand()*.9)
    }
  }
  object(scene,buffer({position:[pins,3],pine:[data,3],uv:[uv,2]},index),{
    side:T.DoubleSide,uniforms:{...uniforms,trees:load(forest)},
    vertexShader:`
      attribute vec3 pine;
      varying vec2 st;
      varying vec3 details;
      void main(){
        vec2 view=cameraPosition.xz-position.xz;
        vec2 right=normalize(vec2(view.y,-view.x));
        vec3 p=position+vec3(right.x*pine.x,pine.y,right.y*pine.x);
        st=uv;
        details=vec3(length(view),pine.z,position.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying vec3 details;
      uniform sampler2D trees;
      void main(){
        vec4 leaf=texture2D(trees,st);
        if(leaf.a<.42)discard;
        vec3 c=leaf.rgb*(.58+.4*details.y);
        float d=details.x;
        float fog=1.-exp(-max(0.,d-6.)*.013);
        vec3 mist=mix(vec3(.20,.231,.406),vec3(.58,.395,.53),smoothstep(39.,104.,d));
        c=mix(c,mist,fog*.76);
        c*=.65+.35*smoothstep(0.,.45,st.y);
        gl_FragColor=vec4(c,1.);
      }`
  })
  lights.build()
}

function drift(scene,uniforms){
  const grid=new T.PlaneGeometry(232,238,288,306)
  grid.rotateX(-Math.PI/2)
  grid.translate(0,0,39)
  const attr=grid.attributes.position
  for(let j=0;j<attr.count;j++)attr.setY(j,land(attr.getX(j),attr.getZ(j)))
  grid.computeVertexNormals()
  object(scene,grid,{
    uniforms,
    vertexShader:`
      varying vec3 p,n;
      void main(){
        p=position;n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p,n;
      uniform float clock,crown;
      uniform vec3 flyer;
      ${haze}
      void main(){
        if(p.y<.006)discard;
        float d=length(cameraPosition-p);
        float h=value(p.xz*1.2)+.47*value(p.xz*3.3);
        float track=abs(p.x-sin(p.z*.099+.57)*2.55-1.44*cos(p.z*.177));
        float corridor=smoothstep(43.,54.,p.z);
        float light=dot(normalize(n),normalize(vec3(-.6,.71,-.63)));
        vec3 c=mix(vec3(.113,.139,.289),vec3(.69,.692,.86),smoothstep(.44,1.12,light+.118*h));
        c+=vec3(.23,.16,.13)*smoothstep(.75,.98,light);
        c*=1.-.58*corridor*smoothstep(1.4,7.,track);
        c+=corridor*vec3(.44,.19,.078)*bell((track-2.67)*.93)*(.5+.5*sin(p.z*1.62));
        c+=vec3(.38,.20,.087)*bell(length(flyer.xz-p.xz)*.61)*exp(-.15*flyer.y);
        float tree=length(p.xz);
        c*=1.-.69*bell(tree*.34);
        c+=vec3(.65,.3,.073)*bell((tree-3.47)*.76)*smoothstep(8.,9.86,clock)*(.47+.39*h);
        c+=vec3(1.,.51,.23)*bell(tree*.29)*bell((clock-8.)*2.54);
        c+=vec3(.8,.51,.27)*bell((tree-(clock-8.)*8.)*2.)*bell((clock-8.6)*1.3);
        c*=.66+.34*smoothstep(.01,.29,p.y);
        c+=.038*(hash(floor(p.xz*110.))-.5);
        float fog=smoothstep(4.,99.,d);
        gl_FragColor=vec4(mix(c,vec3(.206,.24,.396),fog*.84)+vec3(.19,.09,.024)*crown,1.);
      }`
  })
}

export function makeWorld(scene,U,ready,failed){
  const loader=new T.TextureLoader(new T.LoadingManager(ready,undefined,failed))
  const load=url=>({value:loader.load(url)})
  horizon(scene,U,load)
  drift(scene,U)
  outskirts(scene,U,load)
  const target=new T.WebGLRenderTarget(540,540)
  const mirror=new T.PerspectiveCamera()
  const water=object(scene,new T.PlaneGeometry(136,92).rotateX(-Math.PI/2).translate(0,0,28),{
    uniforms:{...U,reflection:{value:target.texture}},
    vertexShader:`
      varying vec3 p;
      varying vec4 clip;
      void main(){
        p=position;
        clip=gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 p;
      varying vec4 clip;
      uniform sampler2D reflection;
      uniform vec2 landing;
      uniform float clock,aspect;
      ${haze}
      // Distance to two circular lobes joined by tangent flanks.
      float heart(vec2 local,float radius){
        vec2 q=vec2(abs(local.x),local.y)-vec2(.5,.36)*radius;
        if(q.y>=0.||q.x+q.y>=0.)return length(q)-.5*radius;
        if(q.y>q.x)return -length(vec2(local.x,q.y));
        return .707107*(q.x-q.y)-.5*radius;
      }
      void main(){
        vec2 st=.5+.5*clip.xy/clip.w;
        float d=length(cameraPosition-p);
        float u=clock*.43;
        vec2 q=p.xz*vec2(1.36,8.4);
        float wave=value(q+vec2(1.23*u,u))+.55*value(q*2.18-vec2(.64*u,1.24*u))-.75;
        float ring=length(p.xz);
        float skim=clock-6.55;
        float ripple=length(p.xz-vec2(2.49,22.46))-skim*5.34;
        wave+=.65*cos(ripple*10.)*bell(ripple*1.05)*smoothstep(0.,.09,skim)*bell(skim*.74);
        wave+=.68*cos(ring*8.-clock*27.)*bell((ring-(clock-8.)*8.)*.85)*bell((clock-9.)*.71);
        float seat=length((p.xz-landing)*vec2(.75,1.));
        float nearing=smoothstep(18.94,20.06,clock);
        float ripples=cos(seat*14.-clock*4.7)*bell(seat*.46);
        wave*=1.-.77*nearing*bell(seat*.57);
        wave+=.068*ripples*nearing;
        vec3 glints=vec3(0.);
        if(clock>21.55 && seat<6.7){
          // The beaks meet at landing. Stretch the waves along the sightline
          // so both lobes remain visible at a grazing view of the lake.
          vec2 ray=cameraPosition.xz-landing;
          vec2 eye=normalize(ray);
          vec2 dx=p.xz-landing;
          float along=dot(dx,eye);
          vec2 uv=vec2(dot(dx,vec2(eye.y,-eye.x)),-along*.454);
          uv/=1.-along/max(8.,length(ray));
          float age=mod(clock-21.55,5.8);
          float pulse=smoothstep(0.,.52,age)*(1.-smoothstep(2.25,4.5,age));
          float radius=(1.-exp(-3.*age)+.049*age)*(aspect>=1.2?1.34:1.64);
          float edge=heart(uv,radius)+.058*wave;
          float bright=.56+.72*wave+.4*value(q*4.-u);
          wave+=.074*pulse*cos(edge*22.)*bell(edge*4.);
          glints=pulse*bright*(vec3(1.,.766,.406)*bell(edge*26.)
            +vec3(.39,.084,.097)*bell(edge*7.)
            +vec3(.37,.18,.081)*bell((edge+.122)*36.));
        }
        vec2 delta=vec2(.02*wave,.046*wave+.0015*sin(p.z*55.+u))*min(1.,24./d);
        vec2 at=vec2(st.x,1.-st.y)+delta;
        vec3 glass=texture2D(reflection,at).rgb;
        glass+=texture2D(reflection,at+vec2(.003,.001)).rgb*.52+texture2D(reflection,at-vec2(.002,.003)).rgb*.52;
        vec3 c=vec3(.025,.059,.14)+glass*vec3(.32,.34,.37)*(.95+.41*wave);
        float shine=pow(max(0.,wave*1.42),5.);
        c+=vec3(.33,.27,.335)*shine;
        c+=vec3(.7,.24,.046)*smoothstep(8.,12.,clock)*(.21+shine)*bell(p.x*.63);
        c*=mix(.69,1.,smoothstep(4.,25.,d));
        c+=vec3(.52,.29,.09)*nearing*bell((seat-1.21)*.87)*pow(max(0.,ripples),6.);
        c+=vec3(.32,.14,.036)*nearing*bell(seat*1.53);
        gl_FragColor=vec4(c+glints,1.);
      }`
  },1)
  const flip=new T.Matrix4().makeScale(1,-1,1)
  function reflect(renderer,camera){
    water.visible=false
    mirror.projectionMatrix.copy(camera.projectionMatrix)
    mirror.matrixAutoUpdate=false
    mirror.matrix.multiplyMatrices(flip,camera.matrixWorld).multiply(flip)
    mirror.matrixWorldNeedsUpdate=true
    const pixels=U.focal.value
    U.focal.value=pixels*target.height/renderer.domElement.height
    renderer.setRenderTarget(target)
    renderer.render(scene,mirror)
    renderer.setRenderTarget(null)
    water.visible=true
    U.focal.value=pixels
  }
  function resize(w,h){
    const factor=Math.min(.64,956/Math.max(w,h))
    target.setSize(Math.ceil(w*factor),Math.ceil(h*factor))
  }
  return {reflect,resize}
}
