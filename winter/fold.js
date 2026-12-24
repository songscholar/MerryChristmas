import {step,mix} from './util.js'
import './fold.css'

function layer(parent,name){
  const el=document.createElement('div')
  el.className=name
  parent.append(el)
  return el
}

// Build the four hinges in square coordinates, then map the whole model to
// the aspect ratio of the reading page. Each triangle retains its own print.
function makeSheet(post){
  const sheet=layer(post,'fold-sheet')
  sheet.setAttribute('aria-hidden','true')
  const print=post.querySelector('#note').cloneNode(true)
  print.className='fold-copy'
  print.removeAttribute('id')
  print.removeAttribute('tabindex')
  print.removeAttribute('aria-labelledby')
  for(const el of print.querySelectorAll('[id]'))el.removeAttribute('id')

  const center=layer(sheet,'fold-center')
  center.append(print)
  const sides=[
    // Clockwise from top left. Start with the lower tips and let the top
    // ones follow as the letter rises.
    [0,.265,'#fff0cb'],[90,.347,'#f8dca7'],
    [180,.098,'#f3ce92'],[270,0,'#ffe6ba']
  ].map(([rotation,delay,tint])=>{
    const quadrant=layer(sheet,'fold-quadrant')
    quadrant.style.transform='rotate('+rotation+'deg)'
    const shadow=layer(center,'fold-cast')
    shadow.style.transform=quadrant.style.transform
    const flap=layer(quadrant,'fold-corner')
    flap.style.setProperty('--tint',tint)
    const face=layer(flap,'fold-face')
    const upright=layer(face,'fold-upright')
    upright.style.transform='rotate('+(-rotation)+'deg)'
    upright.append(print.cloneNode(true))
    layer(flap,'fold-back')
    return {delay,shadow,flap}
  })
  return {sheet,sides,print}
}

export function makeFold(post){
  let paper
  function reset(){
    paper?.sheet.remove()
    paper=null
  }
  function draw(t,{noteW,noteH,x,y,span,angle}){
    if(!paper)paper=makeSheet(post)
    const {sheet,sides,print}=paper
    const sx=span/noteW,sy=sx*mix(noteH/noteW,1,step(t,0,.88))
    sheet.style.width=sheet.style.height=noteW+'px'
    sheet.style.setProperty('--reflow',noteW/noteH)
    sheet.style.setProperty('--flat',1-step(t,.01,.216))
    sheet.style.transform='translate3d('+x+'px,'+y+'px,0) translate(-50%,-50%) rotate('+angle+'rad) scale('+sx+','+sy+')'

    for(const {delay,shadow,flap} of sides){
      const turn=step(t,delay,delay+.612)
      const pitch=turn*Math.PI
      const lift=Math.sin(pitch)
      // The line from (0, .5) to (.5, 0) is the hinge. All corners meet
      // exactly at (.5, .5) without sliding their edges along the crease.
      flap.style.transform='perspective('+(noteW*2.5)+'px) rotate3d(-1,1,0,'+pitch+'rad)'
      flap.classList.toggle('turned',turn>=.5)
      flap.style.setProperty('--shade',lift)
      shadow.style.opacity=lift
    }
    // Keep ink from bleeding through the subpixel joins at the final seam.
    print.style.opacity=1-step(t,.84,.945)
  }
  return {draw,reset}
}
