import * as T from 'three'

// A single folded sheet, measured in half-spans. Each mirrored wing shares a
// fixed shoulder crease with the body. The lead crane and the flock share it.
const hinge=.102
const ivory=0xfff2d9, silk=0xffe5b8, amber=0xe99836, blush=0xfac99c
const gold=0xffca55, red=0xda2030, vermilion=0xff4741
function foldedSheet(distant,pattern){
  const points=[], tint=[], hems=[], paper=[]
  for(const side of [-1,1]){
    const at=(x,y,z)=>new T.Vector3(side*x,y,z)
    const creases=new Map()
    function mark(point,x,z,part='body'){
      if(pattern)creases.set(point,[x,z,part,side])
    }
    function face(a,b,c,dye,wing=false) {
      const corners=side<0?[a,b,c]:[c,b,a]
      const area=b.clone().sub(a).cross(c.clone().sub(a)).length()
      for(let i=0;i<3;i++){
        if(pattern)pattern.push(creases.get(corners[i]))
        const v=corners[i].clone()
        if(distant && wing){
          const r=v.x-side*hinge
          v.x=side*hinge+.89*r
          v.y+=Math.abs(r)*.45
        }
        points.push(v.x,v.y,v.z)
        const rgb=[(dye>>16)/255,((dye>>8)&255)/255,(dye&255)/255]
        if(distant) tint.push(1,.46+.53*rgb[1],.115+.67*rgb[2])
        else {
          tint.push(...rgb)
          const edge=[0,0,0]
          edge[i]=area/corners[(i+1)%3].distanceTo(corners[(i+2)%3])
          hems.push(...edge)
          paper.push(Math.abs(v.x),v.z,wing?1:0)
        }
      }
    }
    // The high diamond above the shoulder is the last puff of the folded base.
    const front=at(0,.016,-.337),rear=at(0,.018,.332)
    const nape=at(0,.108,-.225),rump=at(0,.098,.206)
    const peak=at(0,.203,-.013),breast=at(0,-.103,-.11),keel=at(0,-.074,.138)
    const leading=at(hinge,.038,-.19),trailing=at(hinge,.038,.212)
    const bow=at(.115,-.032,-.079),aft=at(.114,-.024,.101)
    mark(front,0,-1);mark(rear,0,1)
    mark(nape,0,-.55);mark(rump,0,.6)
    mark(peak,0,0);mark(breast,0,-.27);mark(keel,0,.29)
    mark(leading,0,-1);mark(trailing,0,1)
    mark(bow,0,-.17);mark(aft,0,.16)
    face(front,nape,leading,silk)
    face(nape,peak,leading,ivory)
    face(leading,peak,trailing,silk)
    face(trailing,peak,rump,ivory)
    face(rump,rear,trailing,blush)
    face(front,leading,bow,ivory)
    face(front,bow,breast,silk)
    face(bow,leading,trailing,blush)
    face(bow,trailing,aft,amber)
    face(bow,aft,breast,silk)
    face(aft,breast,keel,blush)
    face(aft,rear,keel,ivory)
    face(aft,trailing,rear,silk)

    // Reverse folds. The pointed beak dips below the crimson crown.
    const chin=at(0,.438,-.654), skull=at(0,.548,-.663)
    const eye=at(.038,.481,-.653), cheek=at(.044,.429,-.588)
    const ridge=at(.055,.188,-.342),gullet=at(0,.483,-.578)
    const beak=at(0,.368,-.875),cap=at(.022,.509,-.707)
    for(const point of [chin,skull,eye,cheek,gullet,cap,ridge,beak]){
      mark(point,0,point===beak?-1:point.z*1.17,'neck')
    }
    face(front,leading,ridge,silk)
    face(leading,nape,ridge,gold)
    face(front,ridge,chin,ivory)
    face(chin,ridge,cheek,silk)
    face(ridge,nape,gullet,blush)
    face(cheek,ridge,gullet,ivory)
    face(eye,chin,cheek,blush)
    face(gullet,cheek,eye,silk)
    face(gullet,eye,skull,red)
    face(skull,eye,cap,vermilion)
    face(cap,eye,chin,gold)
    face(cap,chin,beak,amber)
    face(skull,cap,beak,gold)
    const tip=at(0,.434,.905),crease=at(.057,.117,.368)
    mark(tip,0,1,'tail');mark(crease,0,.72,'tail')
    face(rear,trailing,crease,ivory)
    face(trailing,rump,crease,amber)
    face(rear,crease,tip,silk)
    face(crease,rump,tip,ivory)

    // A fan of ridges converging on the wingtips. The varying camber
    // gives the gold leaf several independent glints on the downstroke.
    const tipWing=at(1.063,.035,.213)
    const corner=at(.437,.073,-.128),fan=at(.416,.017,.321)
    const spine=at(.324,.109,.079),fold=at(.413,.035,-.041)
    const under=at(.41,.071,.216)
    mark(tipWing,1,0,'wing')
    mark(corner,.4,-.6,'wing');mark(fan,.4,.6,'wing')
    mark(spine,.27,0,'wing');mark(fold,.38,-.25,'wing')
    mark(under,.39,.23,'wing')
    face(leading,corner,fold,silk,true)
    face(fold,corner,tipWing,ivory,true)
    face(leading,fold,spine,ivory,true)
    face(fold,tipWing,spine,silk,true)
    face(leading,spine,trailing,ivory,true)
    face(spine,tipWing,under,ivory,true)
    face(spine,under,trailing,silk,true)
    face(under,tipWing,fan,silk,true)
    face(trailing,under,fan,blush,true)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(tint,3))
  if(!distant){
    geo.setAttribute('hem',new T.Float32BufferAttribute(hems,3))
    geo.setAttribute('paper',new T.Float32BufferAttribute(paper,3))
  }
  return geo
}

// Channels store the gold engraving, vermilion lacquer and ivory stamens.
// UVs are attached to the flat paper before the wing rotates.
function plumBranch(){
  const sheet=document.createElement('canvas')
  sheet.width=1280
  sheet.height=640
  const c=sheet.getContext('2d')
  c.scale(1.12,1.12)
  c.translate(0,223)
  const foil='#f00', lacquer='#0f0', white='#00f'
  c.lineJoin=c.lineCap='round'
  function dot(x,y,r,colour){
    c.fillStyle=colour
    c.beginPath()
    c.arc(x,y,r,0,Math.PI*2)
    c.fill()
  }
  function line(path,width,colour=foil){
    c.strokeStyle=colour
    c.lineWidth=width
    c.stroke(new Path2D(path))
  }
  function blossom(x,y,r,angle,fill){
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(r,r)
    for(let i=0;i<5;i++){
      c.rotate(Math.PI*2/5)
      c.beginPath()
      c.moveTo(0,-.08)
      c.bezierCurveTo(-1,-.72,-.24,-1.15,0,-.93)
      c.bezierCurveTo(.23,-1.1,.98,-.75,0,-.08)
      c.fillStyle=fill
      c.fill()
    }
    dot(0,0,.19,fill===foil?white:foil)
    for(let i=0;i<10;i++){
      c.rotate(Math.PI/5)
      dot(0,.32,.042,white)
    }
    c.restore()
  }
  function gleam(x,y,r){
    c.save()
    c.translate(x,y)
    c.scale(r,.35+r*1.34)
    c.fillStyle=foil
    c.fill(new Path2D('M0,-1 Q.08,-.11 1,0 Q.07,.12 0,1 Q-.09,.12 -1,0 Q-.07,-.15 0,-1'))
    c.restore()
  }
  // Swept, crooked stems and a scattering of buds.
  line('M101,196 Q206,154 252,163 L318,144 Q404,204 533,123 Q615,56 753,134',6)
  line('M104,199 L251,176 Q432,258 607,198 Q774,153 1028,207',2.8)
  line('M344,255 Q432,297 536,238 Q671,180 946,209',2)
  line('M133,195 Q205,144 275,152 Q376,123 430,8 M520,133 L578,128 L649,95',4.7)
  line('M456,162 L487,109 Q502,56 548,44 M276,155 Q167,28 199,-73 M187,26 L153,-5',3.5)
  line('M170,-162 L432,-112 L923,158 M156,-143 L405,-98 Q506,-79 716,84',3.5)
  line('M139,210 L417,299 L919,225 M140,198 L414,271 Q628,229 923,224',3)
  c.setLineDash([.05,12])
  line('M147,-130 Q392,-107 566,3 M401,281 L722,232',4)
  c.setLineDash([])
  for(const [x,y,r,a] of [[263,140,41,.4],[395,64,51,-.03],[485,144,37,.7],[617,102,28,.25],[176,-12,30,.4]]){
    blossom(x,y,r*1.11,a,foil)
    blossom(x,y,r,a,lacquer)
  }
  for(const [x,y,r,a] of [[198,68,30,.06],[335,109,23,.38],[448,20,18,.74],[529,56,25,.5],[571,139,13,.27],[304,201,12,.59]]){
    blossom(x,y,r,a,foil)
  }
  for(const [x,y,r] of [[225,129,7],[295,86,6],[681,118,5],[711,120,5],[542,171,9],[518,62,5],[197,-52,9],[312,-43,6],[475,225,7],[319,203,5],[216,-19,7],[376,222,6],[485,70,5]])dot(x,y,r,foil)
  for(const [x,y,r] of [[335,-35,22],[271,-9,11],[658,156,14],[768,177,10],[454,229,11],[419,222,7],[260,22,7],[545,191,6]])gleam(x,y,r)
  const map=new T.CanvasTexture(sheet)
  map.anisotropy=4
  return map
}

export const flockShape=()=>foldedSheet(true)

// The front and back tips stay at the ends of the original diagonal.
// The central creases pinch inward as the two broad panels hinge up.
function foldPaper(shell,pattern,uniforms){
  const geometry=shell.geometry
  const flat=geometry.attributes.position
  const finish=flat.array.slice()
  const vertex=new T.Vector3()
  const clamp=T.MathUtils.smoothstep, mix=T.MathUtils.lerp
  let done=false
  return t=>{
    if(t>=2.49&&done)return
    done=t>=2.49
    const close=clamp(t,1.09,1.95)
    const pinch=clamp(t,1.12,1.73)
    const neck=clamp(t,1.51,2.13)
    const tail=clamp(t,1.33,1.98)
    const flex=clamp(t,2.03,2.49)
    const arch=1.41*close
    uniforms.flying.value=flex
    uniforms.printed.value=clamp(t,1.08,1.73)
    for(let j=0;j<flat.count;j++){
      const [u,z,part,s]=pattern[j]
      vertex.fromArray(finish,j*3)
      const progress=part==='neck'?neck:part==='tail'?tail:pinch
      const x=mix(u,Math.abs(vertex.x),part==='neck'||part==='tail'?pinch:progress)
      const y=mix(0,vertex.y,progress)
      const depth=mix(z,vertex.z,progress)
      let rise=y,reach=x
      if(part==='wing'&&flex===0){
        const base=.102*pinch
        const span=x-base
        const tuck=Math.sin(pinch*Math.PI)*(1-u)*Math.abs(z)
        const fold=arch*(1-.18*span*(1-close))
        reach=base+span*Math.cos(fold)-(y-.038*pinch)*Math.sin(fold)
        rise=.038*pinch+span*Math.sin(fold)+(y-.038*pinch)*Math.cos(fold)+.25*tuck
      }else if(part==='neck'){
        // Reverse-fold the beak a fraction after the neck straightens.
        if(vertex.z<-.8)rise+=.185*Math.sin(Math.PI*neck)
        else rise+=.074*(pinch-neck)*Math.abs(z)
      }
      flat.setXYZ(j,s*reach,rise,depth)
    }
    flat.needsUpdate=true
  }
}

export function makeCrane(letter=false){
  const pattern=letter?[]:null
  const bird=new T.Group()
  const uniforms={clock:{value:0},flying:{value:1},printed:{value:1},filigree:{value:plumBranch()}}
  const shell=new T.Mesh(foldedSheet(false,pattern),new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      uniform float clock,flying;
      attribute vec3 paper,hem;
      varying vec3 col,uvPaper,edges,eye;
      varying vec2 crease;
      void main(){
        crease=position.xz;
        col=color;
        edges=hem;
        uvPaper=paper;
        vec3 p=position;
        float span=max(0.,abs(p.x)-.102);
        float beat=clock*5.88+.38*sin(clock*1.62);
        if(paper.z>.5&&flying>0.){
          // The wrist trails the shoulder, particularly at the turn.
          float root=mix(1.41,.238+.615*sin(beat),flying);
          float wrist=mix(1.41,.177+.67*sin(beat-.68),flying);
          float fold=max(0.,span-.34);
          vec2 xy=vec2(.102,.038)
            + (span-fold)*vec2(cos(root),sin(root))
            + fold*vec2(cos(wrist),sin(wrist))
            + (p.y-.038)*vec2(-sin(root),cos(root));
          p.xy=xy*vec2(sign(p.x),1.);
          p.z+=flying*fold*.132*cos(beat-.35);
        }else if(p.z>.335&&paper.z<.5){
          p.y+=flying*.055*(p.z-.335)*sin(beat-1.2);
        }
        vec4 v=modelViewMatrix*vec4(p,1.);
        eye=-v.xyz;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      varying vec3 col,uvPaper,edges,eye;
      varying vec2 crease;
      uniform sampler2D filigree;
      uniform float printed;
      float fleck(vec2 st){
        vec3 p=fract(st.xyx*vec3(.1031,.103,.0973));
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z)-.5;
      }
      void main(){
        vec3 v=normalize(eye);
        vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
        n=faceforward(n,-v,n);
        vec3 r=reflect(-v,n);
        float key=dot(n,normalize(vec3(-.52,.79,.38)));
        float fill=dot(n,normalize(vec3(.41,.54,-.58)));
        float rim=pow(1.-clamp(dot(n,v),0.,1.),2.);
        vec2 flatP=uvPaper.xy;
        vec2 st=(flatP*1000.+vec2(0.,223.))*vec2(1.12/1280.,1.12/640.);
        vec3 print=texture2D(filigree,vec2(st.x,1.-st.y)).rgb*uvPaper.z;
        float d=min(edges.x,min(edges.y,edges.z));
        float pixel=clamp(fwidth(d),.0003,.032);
        float hair=1.-smoothstep(.001,.0045+pixel*.5,d);
        float fibre=(fleck(floor(flatP*1400.))*.063+fleck(floor(flatP*545.))*.034)
          *(1.-smoothstep(.001,.008,pixel));
        float shine=pow(max(0.,dot(r,normalize(vec3(.46,.82,.7)))),8.);
        float soft=.52+.38*key+.22*fill;
        float blaze=.55+.17*key+.15*sin(12.*r.x+5.*r.y)+.38*rim+.51*shine;
        vec3 leaf=mix(vec3(.69,.32,.055),vec3(1.18,.92,.37),blaze);
        leaf+=vec3(.77,.7,.52)*(.67*pow(max(0.,cos(12.*r.x+6.*r.z)),10.)+.34*rim);
        vec3 dye=col*(.69+.39*soft)+vec3(.155,.086,.024)*rim;
        dye+=vec3(.09,.036,.027)*max(0.,fill)+vec3(.084,.07,.12)*shine;
        // The gilded edge of the page becomes the plum branch.
        print*=smoothstep(.28,.91,printed);
        dye=mix(dye,leaf,print.r);
        dye=mix(dye,vec3(.78,.028,.055)+vec3(.27,.18,.17)*soft,print.g);
        dye=mix(dye,vec3(1.,.95,.78),print.b);
        dye*=1.-.15*exp(-65.*d);
        dye=mix(dye,leaf,hair);
        if(printed<1.){
          vec2 q=abs(crease);
          float border=1.-q.x-q.y;
          float seam=min(min(q.x,q.y),min(abs(border-.054),abs(border-.017)));
          float stroke=1.-smoothstep(.002,.012,seam);
          vec3 ivory=vec3(1.,.89,.705)+vec3(.012,.041,.07)*(1.-step(0.,crease.x))
                     +vec3(.0,.035,.056)*step(0.,crease.y);
          vec3 sheet=mix(ivory,vec3(.76,.51,.19),.7*stroke);
          dye=mix(sheet,dye,printed);
        }
        gl_FragColor=vec4(dye+fibre,1.);
      }`
  }))
  bird.add(shell)
  function flap(t){
    uniforms.clock.value=t
    const beat=t*5.88+.38*Math.sin(1.62*t)
    shell.position.y=-uniforms.flying.value*.034*Math.sin(beat-.42)
    shell.rotation.x=uniforms.flying.value*.031*Math.cos(beat)
  }
  flap(0)
  return {bird,flap,shape:letter?foldPaper(shell,pattern,uniforms):null}
}
