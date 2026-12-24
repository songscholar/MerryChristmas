import * as T from 'three'
import {writeLetter} from './letter.js'
import {setUpPost} from './post.js'
import {transfer,prelude} from './courier.js'
import {v,step} from './util.js'
import {end,rooted,still,lit,film,journey,position} from './journey.js'
import {makeWorld} from './valley.js'
import {snowfall} from './snow.js'
import {makeSpruce} from './spruce.js'
import waltz from '../assets/snowfall.m4a'
import vertical from '../assets/fold-flight.mp4'
import wide from '../assets/fold-flight-wide.mp4'

writeLetter()
const $=s=>document.querySelector(s)
const main=$('main'),canvas=$('#world'),wish=$('#wish'),phrase=$('#wish p')
const reread=$('#reread'),repeat=$('#replay'),music=$('#music')
const media=matchMedia('(prefers-reduced-motion: reduce)')
const score=new Audio(waltz)
let t=0,stillImage=media.matches,silenced=false,resume=false
let launched=false,startFilm,resetFilm,preloadFilm
const post=setUpPost(media,()=>{
  score.volume=.46
  if(!media.matches){
    preloadFilm?.()
    if(score.paused)sing()
  }
},()=>{
  if(!media.matches&&score.paused)sing()
},(leadIn=0,now=null)=>{
  t=leadIn
  launched=true
  canvas.setAttribute('aria-hidden','false')
  if(media.matches)score.pause()
  else if(t>=0){score.volume=.89;sing()}
  startFilm(now)
})
score.volume=.46
reread.onclick=()=>{
  launched=false
  t=0
  resume=false
  score.pause()
  score.volume=.46
  score.currentTime=0
  stillImage=media.matches
  resetFilm()
  phase()
  canvas.setAttribute('aria-hidden','true')
  post.reset()
  $('#unseal').focus({preventScroll:true})
}
function label(){
  music.setAttribute('aria-pressed',String(!score.paused))
  music.title=score.paused?'开启音乐':'关闭音乐'
  music.setAttribute('aria-label',music.title)
}
function sing(){
  if(silenced||document.hidden)return
  if(t>=0)score.currentTime=t>=end?0:t
  score.play().catch(label)
}
score.onplay=score.onpause=score.onended=label
music.onclick=()=>{
  silenced=!score.paused
  if(silenced)score.pause()
  else sing()
  label()
}
function syncMusic(before){
  if(before>=0||stillImage)return
  score.volume=.46+.43*step(t,-2.5,0)
  if(t>=0)sing()
}
function phase(){
  const greeting=step(t,still,19.12)
  wish.style.opacity=greeting
  wish.style.translate='0 '+(1-greeting)*14+'px'
  phrase.style.opacity=step(t,19.71,21.33)

  const name=t<rooted?'forest':t<still?'growing':'wish'
  if(main.dataset.phase!==name){
    main.dataset.phase=name
    wish.setAttribute('aria-hidden',String(name!=='wish'))
  }
  repeat.hidden=reread.hidden=!launched||t<21.4
}
function live(gl){
  const renderer=new T.WebGLRenderer({context:gl,canvas,antialias:true,powerPreference:'high-performance'})
  const listeners=new AbortController()
  const {signal}=listeners
  function failed(){
    if(signal.aborted)return
    listeners.abort()
    renderer.dispose()
    fallback()
  }
  function ready(){
    if(signal.aborted)return
    loaded=true
    invalidate()
    if(launched&&!stillImage&&t>=0)sing()
  }
  const scene=new T.Scene()
  const cam=new T.PerspectiveCamera(45,1,.085,402)
  const U={clock:{value:0},orbit:{value:0},focal:{value:0},crown:{value:0},flyer:{value:v()},landing:{value:new T.Vector2()},aspect:{value:1},again:{value:-18}}
  let loaded=false,pending=false,last=null,twist=0,stop=0,press=null
  function invalidate(){
    if(!loaded||pending||document.hidden||signal.aborted)return
    pending=true
    requestAnimationFrame(draw)
  }
  const world=makeWorld(scene,U,ready,failed)
  const tree=makeSpruce(scene,U)
  const crane=journey(scene,U)
  const snow=snowfall(scene,U)
  let markY=.075
  function size(){
    const w=Math.max(1,main.clientWidth),h=Math.max(1,main.clientHeight)
    const mark=wish.querySelector('.mark').getBoundingClientRect()
    markY=(wish.offsetTop-wish.offsetHeight*.5+mark.top-wish.getBoundingClientRect().top+mark.height*.5)/h
    const ratio=Math.min(2.3,devicePixelRatio,Math.sqrt(2860000/(w*h)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    U.aspect.value=cam.aspect=w/h
    world.resize(canvas.width,canvas.height)
    invalidate()
  }
  size()
  window.addEventListener('resize',size,{signal})
  canvas.addEventListener('webglcontextlost',failed,{signal})
  media.addEventListener('change',()=>{
    stillImage=media.matches
    if(launched&&stillImage){t=end;score.pause()}
    invalidate()
  },{signal})
  startFilm=now=>{last=now;stillImage=media.matches;invalidate()}
  resetFilm=()=>{
    last=null
    twist=stop=0
    press=null
    U.again.value=-18
    invalidate()
  }
  canvas.onpointerdown=e=>{
    if(t<still||e.button!==0||!e.isPrimary)return
    press={x:e.clientX,initial:twist,moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove=e=>{
    if(press&&canvas.hasPointerCapture(e.pointerId)){
      const dx=e.clientX-press.x
      if(Math.abs(dx)>6)press.moved=true
      twist=press.initial-.82*dx/canvas.clientWidth
      invalidate()
    }
  }
  canvas.onpointerup=()=>{
    if(press&&!press.moved&&!stillImage)U.again.value=t
    press=null
    stop=t
  }
  canvas.onlostpointercapture=()=>{press=null}
  repeat.onclick=()=>{
    last=null
    t=twist=0
    stop=0
    press=null
    U.again.value=-18
    stillImage=false
    invalidate()
    sing()
  }
  document.addEventListener('visibilitychange',()=>{
    last=null
    if(document.hidden){resume=!score.paused;score.pause()}
    else{
      invalidate()
      if(resume)score.play().catch(label)
    }
  },{signal})
  function draw(now){
    pending=false
    if(signal.aborted||document.hidden)return
    const dt=last===null?0:Math.max(0,Math.min(.15,(now-last)/1000))
    last=now
    const before=t
    t=launched?(stillImage?end:t+dt):0
    syncMusic(before)
    if(!press&&t>stop+1.53)twist*=Math.exp(-dt*1.28)
    phase()
    U.clock.value=t
    U.orbit.value=twist
    U.crown.value=Math.exp(-((t-Math.max(lit,U.again.value))**2)*5.2)
    const p=U.flyer.value.copy(position(t))
    film(cam,t,p,twist)
    U.focal.value=canvas.height/(2*Math.tan(cam.fov*Math.PI/360))
    crane(t,p,cam,markY,launched&&t>=transfer)
    if(launched)post.follow(t,dt)
    tree(t,cam);snow(t)
    try {
      world.reflect(renderer,cam)
      renderer.render(scene,cam)
    } catch {
      failed()
      return
    }
    main.classList.remove('waiting')
    if(launched&&!stillImage)invalidate()
  }
}
function fallback(){
  main.classList.add('flat')
  if(launched){post.hide();t=Math.max(0,t)}
  const landscape=matchMedia('(min-aspect-ratio: 6/5)')
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  video.preload='auto'
  video.setAttribute('webkit-playsinline','')
  video.setAttribute('aria-label','金色纸鹤点亮湖岸的圣诞树，在夜空画出爱心。')
  main.prepend(video)
  let broken=false,playing=false
  function card(){
    if(!launched)return
    playing=false
    post.hide()
    video.pause()
    main.classList.remove('waiting')
    main.classList.add('still')
    t=end
    phase()
    repeat.hidden=broken
    reread.hidden=false
  }
  function play(){
    if(!launched||broken)return
    playing=true
    main.classList.remove('still')
    video.play().catch(error=>{
      if(error.name==='AbortError'||document.hidden||!playing)return
      score.pause()
      card()
    })
  }
  function load(){
    if(!launched)return
    if(broken){card();return}
    main.classList.add('waiting')
    const offset=t
    video.onloadedmetadata=()=>{
      video.currentTime=Math.max(0,Math.min(offset+prelude,video.duration))
    }
    const file=landscape.matches?wide:vertical
    if(video.getAttribute('src')!==file)video.src=file
    else if(video.readyState>=1)video.onloadedmetadata()
    if(offset>=end||stillImage)card()
    else play()
  }
  video.onplaying=()=>{
    if(!launched||!playing){video.pause();return}
    main.classList.remove('waiting')
    post.hide()
    if(score.paused)sing()
  }
  video.ontimeupdate=()=>{
    if(!launched||main.classList.contains('still'))return
    const before=t
    t=video.currentTime-prelude
    syncMusic(before)
    phase()
  }
  video.onended=card
  video.onerror=()=>{
    broken=true
    card()
  }
  repeat.onclick=()=>{
    t=0
    phase()
    stillImage=false
    if(!video.hasAttribute('src'))load()
    else{video.currentTime=prelude;play()}
    sing()
  }
  media.addEventListener('change',()=>{
    stillImage=media.matches
    if(launched&&stillImage){score.pause();card()}
  })
  landscape.addEventListener('change',load)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){
      video.pause()
      resume=!score.paused
      score.pause()
    }else{
      if(playing)play()
      if(resume)score.play().catch(label)
    }
  })
  preloadFilm=()=>{
    const file=landscape.matches?wide:vertical
    if(!broken&&video.getAttribute('src')!==file)video.src=file
  }
  startFilm=()=>{
    stillImage=media.matches
    if(stillImage||broken)card()
    else load()
  }
  resetFilm=()=>{
    playing=false
    video.pause()
    main.classList.remove('still')
    main.classList.add('waiting')
  }
  if(launched)startFilm()
}
try {
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'high-performance'})
  if(gl)live(gl)
  else fallback()
}catch(error){ console.error(error);fallback() }
