import * as T from 'three'
import {v, turn, bound, step, mix, polar, dice, buffer, color, object, embers, blend} from './util.js'

// Individual sprays are painted at full scale. The stiff centre and softer
// branchlets share a spine, even as their supporting bough bends and unfurls.
function needles(){
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')
  canvas.width=1024
  canvas.height=512
  const rand=dice(815)
  function stroke(x,y,X,Y,col,w){
    c.strokeStyle=col
    c.lineWidth=w
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(X,Y)
    c.stroke()
  }
  c.lineCap='round'
  stroke(2,253,941,259,'#362833',13)
  for(let a=0;a<3;a++){
    for(let j=0;j<32;j++){
      const side=j%2?-1:1,f=(j+rand())/33
      const x=6+f*824,y=256+7*Math.sin(f*13.)
      const dx=149+60*rand()-41*f
      const dy=side*((245-150*f)*(.72+.24*rand())/(1+a*.57))
      const shade=rand()
      const iced=side<0&&rand()>.42
      stroke(x,y,x+dx,y+dy,'#2e4249',5)
      for(let i=0;i<118;i++){
        const k=rand(),angle=Math.atan2(dy,dx)+(.29+rand()*.89)*(rand()<.5?-1:1)
        const t=12+(1-k*.45)*rand()*47
        const u=x+dx*k,h=y+dy*k
        const value=.56*rand()+.34*k+.36*shade+a*.11
        const base=iced&&rand()<.6&&k>.22?[147,181,202]:[18+18*rand(),95,97]
        const color='rgb('+base.map(q=>Math.round(q*value)).join(',')+')'
        stroke(u,h,u+t*Math.cos(angle),h+t*Math.sin(angle),color,1.35+rand()*3.55)
      }
      if(iced){
        for(let i=0;i<92;i++){
          const f=.27+rand()*.76
          const brightness=rand()*37+139
          c.fillStyle='rgba('+brightness+','+(brightness+20)+','+(brightness+36)+',.48)'
          c.beginPath();c.ellipse(x+dx*f+rand()*23,y+dy*f+14*rand()-14,7+rand()*14,4+rand()*6,-.31,0,turn);c.fill()
        }
      }
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}
const radius=f=>4.39*(1-f)**.89+.08
function canopy(group,U,bulbs,fruit,rand){
  const p=[],uv=[],seed=[],tri=[]
  for(let i=0;i<24;i++){
    const u=i/24,h=1.33+u*11.1
    const count=Math.round(17.8-u*10.)
    for(let j=0;j<count;j++){
      const a=turn*((j+rand()*.27)/count+i*.071)
      const R=radius(u)*(.88+rand()*.136)
      const height=h+rand()*.31
      const start=7.97+5.16*u+.17*Math.cos(3*a+u*13)+rand()*.17
      const curve=rand()*.21-.105
      const root=v(0,height+.24,0)
      function stem(f){
        return polar(a+f*curve,f*R,height+(.48+.43*u)*(1-f)-.355*Math.sin(f*3.8)+u*f*.28)
      }
      function spray(base,tip,angle,width,roll,drop,birth,lit){
        const offset=polar(angle+Math.PI*.5,width*Math.cos(roll),width*Math.sin(roll))
        const first=p.length/3
        for(let n=0;n<=3;n++){
          const f=n/3
          for(const side of [-1,1]){
            const e=base.clone().lerp(tip,f).addScaledVector(offset,side*(1.-.34*f))
            e.y-=drop*4*f*(1-f)
            p.push(...e.toArray())
            uv.push(f,side<0?1:0)
            seed.push(birth+f*.17,lit,root.y)
          }
          const k=first+n*2
          if(n<3)tri.push(k,k+1,k+2,k+2,k+1,k+3)
        }
      }
      const shade=.68+.29*rand()
      const w=.43+.25*(1-u)
      spray(root,stem(1.03),a,w,.9,.38,start,shade)
      spray(root,stem(1.025),a,w,-.79,.33,start,shade)
      const subs=5+Math.floor(6*(1-u))
      for(let k=0;k<subs;k++){
        const f=.12+.75*k/subs
        const ang=a+(k%2?.88:-.88)*(.82+rand()*.31)
        const branch=stem(f)
        const limb=mix(.35,1.39,1-u)*(.62+rand()*.41)*(1-.33*f)
        const end=branch.clone().add(polar(ang,limb,(rand()-.29)*.66+.26*u))
        const roll=(rand()-.5)*2.82
        spray(branch,end,ang,w*(.67+rand()*.31),roll,.09+.12*rand(),start+f*.19,shade*(.72+rand()*.62))
        if(rand()<.6){
          const dot=end.clone().add(v(0,.042,.04))
          const k=.44+rand()*.8
          bulbs.put(dot,k,rand()<.7?0xff992e:0xffdb91,.74+rand()*.9,rand()<.21?1.45:.14,start+.52+rand()*.66)
        }
      }
      if(rand()<.64){
        const pos=stem(.865+rand()*.086)
        const r=(.093+rand()**2*.164)*(1-.4*u)
        const picks=[0xe52536,0xa90424,0xdb1722,0xffad35,0xffdc84,0xf6e3c9]
        fruit.push({pos:pos.add(polar(a,r*.5,-r*.92)),r,c:picks[Math.floor(rand()*6)],t:start+.63+rand()*.33})
      }
    }
  }
  object(group,buffer({position:[p,3],uv:[uv,2],spray:[seed,3]},tri),{
    side:T.DoubleSide,uniforms:{...U,textureMap:{value:needles()}},
    vertexShader:`
      uniform float clock;
      attribute vec3 spray;
      varying vec2 st;
      varying vec3 world;
      varying float tint,fresh;
      void main(){
        float open=smoothstep(spray.x,spray.x+.85,clock);
        vec3 p=position;
        float a=.39*(1.-open);
        p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz*open;
        p.y=mix(max(.46,spray.z-1.41),p.y,open)+.165*sin(3.14159*open);
        p.x+=.029*sin(p.y*2.56+clock*1.7+p.z)*uv.x;
        st=uv;tint=spray.y;fresh=1.-open;world=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform sampler2D textureMap;
      uniform vec3 flyer;
      uniform float crown;
      varying vec2 st;
      varying vec3 world;
      varying float tint,fresh;
      void main(){
        vec4 tex=texture2D(textureMap,st);
        if(tex.a<.33)discard;
        float u=length(world.xz)/max(.21,4.67-world.y*.338);
        float sun=clamp((-.48*world.x+.35*world.z)/max(.6,length(world.xz)),0.,1.);
        float shadow=.29+.84*smoothstep(.36,1.,u);
        vec3 c=tex.rgb*shadow*tint*(.52+.47*sun+.34*st.x)*vec3(.86,.913,.96);
        c+=vec3(.116,.052,.009)*pow(st.x,2.)*u;
        c+=vec3(1.,.69,.33)*(.137*crown+.19*fresh+.48*exp(-length(world-flyer)*1.3));
        c+=vec3(1.,.789,.452)*(.42+tex.r*.84)*smoothstep(.06,.33,fresh);
        gl_FragColor=vec4(c,1.);
      }`
  })
}

function velvet(group,U,bulbs,fruit){
  const p=[],coords=[],tri=[]
  const count=744
  for(let j=0;j<=count;j++){
    const f=j/count, a=f*turn*4.75-2.21
    const y=1.55+10.7*f+.22*Math.cos(a*3.+.67)
    const r=(radius(f*.96)*.963+.17*Math.sin(4*a+.5)+.046)*step(f,-.026,.051)*(.42+.58*step(f,0,.119))
    const on=8.317+5.63*f
    const width=.188-.106*f
    for(let k=-2;k<=2;k++){
      const u=k*.5,pt=polar(a,r+.068*Math.cos(1.32*u)+.51*width*u*Math.sin(3.16*a),y+width*u)
      p.push(...pt.toArray())
      coords.push(u,a,on)
      if(j<count&&k<2){
        const i=p.length/3-1
        tri.push(i,i+5,i+1,i+5,i+6,i+1)
      }
    }
    const cord=polar(a,r+.12,y+width+.095)
    const second=polar(a-.045,r+.064,y-.18-.44*(.5+.5*Math.sin(4.*a)))
    if(j%2===0){
      bulbs.put(cord,.48,0xffb34c,1.06,.36,on+.07)
      if(j%4===0)bulbs.put(second,.61,0xffd977,1.23,.43,on+.16)
    }
    if(j%11===0){
      bulbs.put(cord,1.03,0xffeac0,1.22,1.34,on+.15)
      fruit.push({pos:second,r:.054,c:0xffcf67,t:on+.15})
    }
  }
  object(group,buffer({position:[p,3],tape:[coords,3]},tri),{
    side:T.DoubleSide,uniforms:U,
    vertexShader:`
      attribute vec3 tape;
      varying vec3 st;
      void main(){st=tape;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:`
      varying vec3 st;
      uniform float clock;
      void main(){
        float k=smoothstep(st.z-.05,st.z+.19,clock);
        if(k<abs(st.x)||k<.005)discard;
        float w=abs(st.x);
        float fold=.56+.18*sin(3.73*st.y)+.13*cos(9.*st.y+st.x*.66)+.13*st.x;
        float shine=pow(max(0.,cos(st.y*4.3+st.x*.6)),9.);
        vec3 satin=mix(vec3(.27,.007,.071),vec3(.99,.074,.156),fold);
        satin+=vec3(.35,.23,.14)*shine;
        float trim=smoothstep(.82,.94,w)+.64*exp(-pow(abs(w-.71)*36.,2.));
        vec2 flower=vec2((fract(st.y*1.116)-.5)*mix(18.,5.,st.y/28.),st.x);
        float d=length(flower);
        float petal=cos(atan(flower.y,flower.x)*5.+st.y);
        float blossom=1.-smoothstep(.31,.43,d-.109*petal);
        float gilt=trim+.82*blossom*(.43+.57*smoothstep(.11,.16,d));
        vec3 c=mix(satin,vec3(1.,.75,.34)*(.57+fold),gilt);
        gl_FragColor=vec4(c+vec3(1.,.52,.1)*(1.-k),1.);
      }`
  })
}

function baubles(group,uniforms,fruit){
  const metal=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      attribute float birth;
      uniform float clock;
      varying vec3 V,N,paint;
      void main(){
        float k=smoothstep(birth,birth+.37,clock);
        vec4 p=modelViewMatrix*instanceMatrix*vec4(position*(k+.16*sin(k*3.14159)),1.);
        V=-p.xyz;
        N=normalMatrix*normal;
        paint=instanceColor;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 V,N,paint;
      void main(){
        vec3 n=normalize(N),eye=normalize(V),r=reflect(-eye,n);
        float edge=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        vec3 sky=mix(vec3(.44,.39,.36),vec3(1.,1.,1.),smoothstep(-.05,.58,r.y));
        vec3 c=paint*sky*(.75+.26*cos(5.*r.x+2.*r.y)+.28*edge);
        c+=vec3(.94,.57,.17)*pow(max(0.,-r.y),5.)*.61;
        c+=vec3(1.,.84,.57)*(1.22*pow(max(0.,dot(r,normalize(vec3(-.6,.68,.37)))),28.)+.44*edge);
        c+=vec3(.73,.81,1.)*.62*pow(max(0.,dot(r,normalize(vec3(.68,.37,-.52)))),24.);
        gl_FragColor=vec4(c,1.);
      }`
  })
  const pieces=[]
  for(const g of fruit){
    pieces.push(g)
    if(g.r>.06)pieces.push({pos:g.pos.clone().add(v(0,g.r,0)),r:g.r*.29,c:0xfac04f,t:g.t})
  }
  const mesh=new T.InstancedMesh(new T.SphereGeometry(1,17,11),metal,pieces.length)
  mesh.geometry.setAttribute('birth',new T.InstancedBufferAttribute(Float32Array.from(pieces,x=>x.t),1))
  pieces.forEach(({pos,r,c},i)=>{
    mesh.setMatrixAt(i,new T.Matrix4().makeScale(r,r,r).setPosition(pos))
    mesh.setColorAt(i,new T.Color(...color(c)))
  })
  group.add(mesh)
}

function northStar(group,U){
  const p=[],shade=[]
  const star=new T.Group()
  star.position.y=13.59
  group.add(star)
  function point(j){
    const a=turn*j/16
    const r=j%2?.238:j%4?.61:j%8?.92:1.15
    return v(r*Math.sin(a),r*Math.cos(a),0)
  }
  for(let j=0;j<16;j++){
    p.push(0,0,.27,...point(j).toArray(),...point(j+1).toArray())
    shade.push(1.,1.,.95,...color(j%2?0xffb530:0xfff7b2),...color(j%2?0xff9320:0xffde66))
  }
  object(star,buffer({position:[p,3],tint:[shade,3]}),{
    uniforms:U,side:T.DoubleSide,
    vertexShader:`attribute vec3 tint;varying vec3 col;void main(){col=tint;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 col;void main(){gl_FragColor=vec4(col,1.);}`
  })
  const halo=embers(star,U)
  halo.put(v(0,0,.34),11,0xff7429,.53,.016,13.86)
  halo.put(v(0,0,.34),6.8,0xffc662,.64,.88,13.89)
  halo.put(v(0,0,.34),2.5,0xfff9b3,.58,.61,13.87)
  for(let j=0;j<29;j++)halo.put(polar(j*turn/29,.54,0).applyAxisAngle(v(1,0,0),Math.PI*.5),.193,0xffd890,1.07,.1,14+j*.01)
  halo.build()
  return (t,cam)=>{
    star.visible=t>13.75
    const k=step(t,13.75,14.21)
    star.quaternion.copy(cam.quaternion)
    star.rotateZ((k-1)*1.56+.053*Math.sin(1.42*t))
    star.scale.setScalar(k+.18*U.crown.value)
  }
}
export function makeSpruce(scene,U){
  const group=new T.Group()
  scene.add(group)
  const lights=embers(group,U,6348),fruit=[]
  canopy(group,U,lights,fruit,dice(454))
  velvet(group,U,lights,fruit)
  baubles(group,U,fruit)
  lights.build()
  const top=northStar(group,U)
  const bark=new T.Mesh(new T.CylinderGeometry(.057,.315,12.16,21),new T.MeshBasicMaterial({color:0x3d1f22}))
  group.add(bark)
  return (t,cam)=>{
    group.visible=t>7.73
    bark.scale.y=bound((t-7.82)/5.82)
    bark.position.y=.33+6.08*bark.scale.y
    top(t,cam)
  }
}
