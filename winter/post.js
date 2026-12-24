import {dice,mix,step,turn} from './util.js'
import {makeFold} from './fold.js'
import {makeCourier,pass,transfer,prelude} from './courier.js'

const easeOut=t=>1-(1-t)**3
const node=id=>document.getElementById(id)
const post=node('post'),paper=node('note'),packet=node('packet')
const mast=post.querySelector('.mast'),night=post.querySelector('.night')
const fold=post.querySelector('.fold'),seal=post.querySelector('.wax'),sprig=post.querySelector('.botanical')
const open=node('unseal'),light=node('light'),carrier=node('carrier'),sky=node('flakes')

// The glitter is drawn separately so it can pass behind the envelope, then
// follow the tail all the way through the camera handoff.
function snowfall(){
  const ctx=sky.getContext('2d')
  const r=dice(25122026)
  const snow=Array.from({length:225},()=>[r(),r(),.19+r()**3,r()*turn])
  const sparks=Array.from({length:55},()=>[r()*turn,.2+r(),r(),r()])
  const glint=document.createElement('canvas')
  glint.width=glint.height=80
  const c=glint.getContext('2d'),glow=c.createRadialGradient(40,40,0,40,40,40)
  for(const [at,tone] of [[0,'#fffdeb'],[.065,'#ffe6a4'],[.2,'#ffb54d67'],[1,'#ff972300']])glow.addColorStop(at,tone)
  c.fillStyle=glow;c.fillRect(0,0,80,80)
  c.fillStyle='#fff6df'
  c.fill(new Path2D('M40 15Q41 39 56 40Q41 41 40 65Q39 41 24 40Q39 39 40 15'))
  let w,h
  function star(x,y,s,a){
    ctx.globalAlpha=Math.max(0,Math.min(1,a))
    ctx.drawImage(glint,x-s/2,y-s/2,s,s)
  }
  function draw(wide,high,base,time,strength){
    if(w!==wide||h!==high){
      w=wide;h=high
      const d=Math.min(devicePixelRatio,1.8,Math.sqrt(2770000/(w*h)))
      sky.width=Math.ceil(w*d);sky.height=Math.ceil(h*d)
      ctx.setTransform(d,0,0,d,0,0)
    }
    ctx.clearRect(0,0,w,h)
    ctx.fillStyle='#fff8e9'
    for(const [a,b,z,p] of snow){
      const x=a*w+Math.sin(time*.6+p)*z*22
      const y=((b*(h+8)+time*(6+17*z))%(h+8))-4
      ctx.globalAlpha=strength*(.28+.31*z+.136*Math.sin(time*1.8+p))
      ctx.beginPath()
      ctx.arc(x,y,.19+z*Math.min(1.66,w/290),0,turn)
      ctx.fill()
    }
    for(let i=0;i<sparks.length;i++){
      const [a,b,f,q]=sparks[i]
      const close=i<28
      const x=close?w/2+Math.cos(a)*base*(.51+.21*f):w*q
      const y=close?h*.52+Math.sin(a)*base*(.32+.1*f)-Math.sin(time*.62+a)*5:h*f
      const flicker=.5+.5*Math.sin(time*(.65+q)+a*2.6)
      star(x,y,(5+28*b*flicker**3)*Math.min(1.24,w/380),strength*(.28+.64*flicker))
    }
  }
  function burst(x,y,amount,radius){
    if(amount<=0||amount>=1)return
    const u=easeOut(amount)
    for(const [a,b,f,q] of sparks){
      const distance=u*radius*b
      star(x+Math.cos(a)*distance,y+Math.sin(a)*distance+amount**2*radius*.64,
        9+q*32,(1-amount)**.8*(.58+.5*Math.sin(amount*12+f*7)))
    }
  }
  function tail(bird,t,base){
    const {tailX,tailY}=bird
    const alpha=step(t,1.94,2.63)*(1-step(t,2.98,3.6))
    const len=base*(.36+.45*step(t,2.35,3.15))
    for(const [a,b,f,q] of sparks){
      star(tailX-len*b,tailY+len*b*(.58+.23*Math.sin(a+t*2)),
        5+q*23,alpha*(.15+.42*f))
    }
    star(tailX,tailY,base*.31,alpha*.7)
  }
  return {draw,burst,tail}
}

export function setUpPost(motion,onOpen,onSend,onForest){
  const dust=snowfall(),folding=makeFold(post)
  let time=0,elapsed=0,prev=null,scheduled=false,courier=null,warmed=false
  let state='sealed',w,h,width,height,noteW,noteH,noteX,noteY
  function measure(){
    w=post.clientWidth;h=post.clientHeight
    width=packet.offsetWidth||open.offsetWidth||width
    height=packet.offsetHeight||open.offsetHeight||height
    noteW=paper.offsetWidth;noteH=paper.offsetHeight
    noteX=paper.offsetLeft;noteY=paper.offsetTop
    post.style.setProperty('--note-bottom',(noteY+noteH*.5)+'px')
  }
  function stage(next){
    state=post.dataset.step=next
    elapsed=0
    open.hidden=next!=='sealed'
    light.hidden=next!=='read'&&next!=='depart'
    light.disabled=next!=='read'
    paper.setAttribute('aria-hidden',String(next!=='read'))
    if(next==='read'||next==='sealed'){
      for(const el of [paper,packet,mast,sprig,seal,fold,night,carrier])el.removeAttribute('style')
    }
    if(next==='read')paper.focus({preventScroll:true})
    if(next==='depart'||next==='opening')measure()
  }
  function request(){
    if(!scheduled&&!post.hidden&&!document.hidden&&state!=='chase'){
      scheduled=true
      requestAnimationFrame(frame)
    }
  }
  function unfold(progress){
    const peel=step(progress,.015,.195)
    const lift=step(progress,.155,.53)
    const rise=step(progress,.384,.868)
    const settle=step(progress,.64,1)
    const slip=step(progress,.44,.81)
    const move=step(progress,.18,.735)
    const tilt=Math.sin(Math.PI*rise)
    const cx=w*.5
    const top=mix(packet.offsetTop-height*.5,h*.71,move)
    const y=top+h*.16*settle
    packet.style.transform='translate3d(-50%,'+(y-packet.offsetTop)+'px,0)'
    packet.style.opacity=1-step(progress,.63,.93)
    packet.style.setProperty('--shadow',1-lift)
    fold.style.transform='perspective(1100px) rotateX('+(lift*179)+'deg)'
    // WebKit can paint the clipped back face over the gold print while closed.
    fold.style.setProperty('--show-lining',lift*179>=90?'block':'none')
    seal.style.transform='translateY('+(16*peel)+'%) rotate('+(-22*peel)+'deg) scale('+(1+.15*peel)+')'
    sprig.style.transform='rotate('+(-8*peel)+'deg)'
    seal.style.opacity=sprig.style.opacity=1-peel
    const sx=mix(.87*width/noteW,1,rise)
    const sy=sx
    const py=mix(y+height*.76,noteY,rise)-h*.117*tilt
    const px=mix(cx,noteX,rise)
    paper.style.visibility='visible'
    paper.style.opacity=step(progress,.346,.477)
    paper.style.transform='translate3d('+(px-noteX-noteW/2)+'px,'+(py-noteY-noteH/2)+'px,0) rotate('+(-3.2*tilt)+'deg) scale('+sx+','+sy+')'
    const cut=(y-py)/(sy*noteH)*100+50
    const lip=54*height/(sy*noteH)*(1-slip)
    paper.style.clipPath=rise>=1?'none':'polygon(0 0,100% 0,100% '+Math.max(0,cut)+'%,50% '+Math.max(0,cut+lip)+'%,0 '+Math.max(0,cut)+'%)'
    mast.style.opacity=1-step(progress,0,.34)
    mast.style.transform='translate(-50%,'+(-35*lift)+'%)'
    dust.burst(cx,packet.offsetTop,step(progress,.03,.64),width*.52)
  }
  function frameOfPaper(t){
    const gather=step(t,0,1.2),raised=step(t,1.25,2.08)
    const span=Math.min(w,h*.86)
    const lift=step(t,2.28,3.08)
    const x=mix(noteX,w*.5,gather)+span*(.096*lift-.047*raised)
    const y=mix(noteY,h*.48,gather)-h*.033*Math.sin(Math.PI*gather)
      +span*(.097*raised+.042*Math.sin(step(t,2.01,2.53)*Math.PI))-h*.182*lift
    const size=mix(noteW,span*.756,gather)+span*(.069*raised-.206*lift)
    const angle=-.13*Math.sin(Math.PI*step(t,0,1.92))
    return {w,h,noteW,noteH,noteX,noteY,x,y,span:size,angle}
  }
  function warm(){
    warmed=true
    if(!courier){
      courier=makeCourier(carrier)
      courier(1,frameOfPaper(1))
    }
  }
  function takeOff(t,flat){
    const sheet=frameOfPaper(t)
    if(t<1.11)folding.draw(t,sheet)
    else folding.reset()
    if(t<1.01)return
    const handoff=pass+transfer
    if(t<(flat?pass:handoff)){
      carrier.style.display='block'
      carrier.style.opacity=step(t,1.01,1.10)
      try{
        warm()
        const bird=courier(t,sheet)
        dust.tail(bird,t,width)
      }catch(error){
        console.warn('Switching to the forest flight',error)
        hide()
        if(state!=='chase')onForest()
        return
      }
    }else carrier.style.display='none'
    dust.burst(sheet.x,sheet.y,step(t,1.02,1.87),sheet.span*.72)
    const climb=step(t,2.27,3.72)
    night.style.transform='translateX('+(-3*climb)+'%) scale('+(1+.53*climb)+')'
    if(!flat)night.style.opacity=1-step(t,2.81,3.58)
    if(state==='depart'&&t>=(flat?pass-prelude:2.74)){
      stage('chase')
      onForest(flat?-prelude:t-pass,prev)
    }
  }
  function paint(t,flat){
    dust.draw(w,h,width,time,1-step(t,2.57,3.58))
    takeOff(t,flat)
  }
  function frame(now){
    scheduled=false
    if(document.hidden||post.hidden||state==='chase')return
    const idle=state==='sealed'||state==='read'
    const delta=prev===null?0:Math.min(.09,(now-prev)/1000)
    if(idle&&delta>0&&delta<.031&&!motion.matches){request();return}
    prev=now
    elapsed+=delta
    if(!motion.matches)time+=delta
    if(state==='depart'){
      if(motion.matches){hide();onForest();return}
      paint(elapsed,post.parentElement.classList.contains('flat'))
    }else{
      dust.draw(w,h,width,time,1)
      if(state==='opening'){
        unfold(Math.min(1,elapsed/1.56))
        if(elapsed>=1.56||motion.matches)stage('read')
      }else if(state==='read'&&!warmed&&!motion.matches){
        try{warm()}catch{courier=null}
      }
    }
    if(!motion.matches)request()
  }
  function hide(){
    post.hidden=true
    prev=null
    folding.reset()
  }
  function follow(t,dt){
    if(state!=='chase'||post.hidden)return
    if(t>=transfer||motion.matches){hide();return}
    time+=dt
    paint(t+pass,false)
  }
  function reset(){
    post.hidden=false
    prev=null
    folding.reset()
    stage('sealed')
    measure()
    request()
  }
  open.onclick=()=>{
    if(state!=='sealed')return
    onOpen()
    stage(motion.matches?'read':'opening')
    request()
  }
  light.onclick=()=>{
    if(state!=='read')return
    onSend()
    if(motion.matches){hide();onForest();return}
    stage('depart')
    takeOff(0,false)
    request()
  }
  window.addEventListener('resize',()=>{
    if(post.hidden)return
    measure()
    request()
  })
  document.addEventListener('visibilitychange',()=>{prev=null;request()})
  motion.addEventListener('change',request)
  reset()
  return {follow,reset,hide}
}
