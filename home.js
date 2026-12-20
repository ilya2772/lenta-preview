'use strict'
;(()=>{
 Object.assign(labels,{
  'Коллекции':['Калекцыі','Collections'],
  'Приостановить показ':['Прыпыніць паказ','Pause slideshow'],
  'Продолжить показ':['Працягнуць паказ','Resume slideshow'],
  'Цвета':['Колеры','Colours'],
  'Оптовикам':['Аптавікам','Wholesale'],
  'Атласные ленты':['Атласныя стужкі','Satin ribbons'],
  'Для одежды':['Для адзення','For clothing'],
  'Найдите свою ленту':['Знайдзіце сваю стужку','Find your ribbon'],
  'Выберите цвет, материал или назначение.':['Выберыце колер, матэрыял або прызначэнне.','Choose a colour, material or use.'],
  'Подобрать изделие':['Падабраць выраб','Find a product'],
  'Приостановить движение':['Прыпыніць рух','Pause motion'],
  'Продолжить движение':['Аднавіць рух','Resume motion'],
  '«Лента» — лауреат Interfabric Award 2026':['«Лента» — лаўрэат Interfabric Award 2026','Lenta wins the Interfabric Award 2026'],
  'Производство флагов Беларуси':['Вытворчасць сцягоў Беларусі','Making the flags of Belarus']
 })

 // Row boundaries and individual swatch edges in the 926 × 576 photo sheet.
 const grid=$('swatchGrid')
 const swatches=[
  [0,212,[0,218,404,579,756,926]],
  [212,392,[0,218,389,565,748,926]],
  [392,576,[0,188,394,581,734,926]]
 ]
 for(const [top,bottom,edges] of swatches){
  for(let i=1;i<edges.length;i++){
   const left=edges[i-1],w=edges[i]-left,h=bottom-top
   const tile=document.createElement('span')
   Object.assign(tile.style,{
    left:left/926*100+'%',top:top/576*100+'%',
    width:w/926*100+'%',height:h/576*100+'%',
    backgroundSize:92600/w+'% '+57600/h+'%',
    backgroundPosition:left/(926-w)*100+'% '+top/(576-h)*100+'%',
    animationDelay:-(grid.childElementCount*2.7%9)+'s'
   })
   grid.append(tile)
  }
 }
 $('pause').onclick=()=>{
  const paused=grid.classList.toggle('paused')
  $('pause').setAttribute('aria-label',paused?'Продолжить движение':'Приостановить движение')
 }

 const header=document.querySelector('header')
 const nav=header.querySelector('nav')
 const negative=document.createElement('div')
 negative.className='mast negative'
 negative.inert=true
 negative.setAttribute('aria-hidden','true')
 negative.setAttribute('translate','no')
 header.append(negative)

 // Only paint the white ink over dark parts of the photograph. The controls,
 // focus outlines, search field and popover exist once, on the real nav.
 function copyInk(){
  const ink=nav.cloneNode(true)
  ink.querySelectorAll('input,select').forEach(el=>el.remove())
  ink.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
  ink.querySelector('.brand').classList.remove('brand')
  for(const control of ink.querySelectorAll('a,button,label')){
   const span=document.createElement('span')
   span.className=control.className
   span.hidden=control.hidden
   span.append(...control.childNodes)
   control.replaceWith(span)
  }
  negative.replaceChildren(...ink.childNodes)
 }
 new MutationObserver(copyInk).observe(nav,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden','data-count']})
 copyInk()

 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const hero=$('hero')
 const scenes=[...hero.querySelectorAll('.scene')]
 const controls=[...hero.querySelectorAll('[aria-controls]')]
 const pause=$('rotatePairs')
 const caption=document.createElement('span')
 caption.className='turn-caption'
 caption.setAttribute('aria-hidden','true')
 let current=0,frame=0,timer,paused=false

 function schedule(){
  clearTimeout(timer)
  if(paused||reduced.matches||document.hidden||$('landing').hidden)return
  timer=setTimeout(()=>{
   if(scrollY>0||document.querySelector('dialog[open]')||
      hero.querySelector('.collection:focus,.pair-picker :focus-visible'))schedule()
   else selectPair((current+1)%scenes.length)
  },6000)
 }
 function settle(){
  cancelAnimationFrame(frame)
  frame=0
  scenes.forEach((scene,i)=>{
   scene.hidden=i!==current
   scene.style.removeProperty('transform')
  })
  hero.classList.remove('turning')
  hero.dataset.current=scenes[current].id
  caption.remove()
  updateHeader()
  schedule()
 }
 function selectPair(index){
  if(frame)settle()
  if(index===current){schedule();return}
  const previous=scenes[current],next=scenes[index]
  const forward=index===(current+1)%scenes.length
  current=index
  controls.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
  if(reduced.matches){settle();return}
  clearTimeout(timer)
  next.hidden=false
  previous.style.transformOrigin=forward?'top':'bottom'
  next.style.transformOrigin=forward?'bottom':'top'
  caption.textContent=next.querySelector('h1,h2').textContent
  hero.append(caption)
  hero.classList.add('turning')
  const start=performance.now()
  function advance(now){
   const t=Math.max(0,Math.min(1,(now-start)/510))
   if(t===1){settle();return}
   const part=1-(1-t)**3
   previous.style.transform='scaleY('+(1-part)+')'
   next.style.transform='scaleY('+part+')'
   hero.dataset.current=part<.5?previous.id:next.id
   updateHeader()
   frame=requestAnimationFrame(advance)
  }
  advance(start)
 }
 controls.forEach((button,i)=>button.onclick=()=>selectPair(i))
 pause.onclick=()=>{
  paused=!paused
  pause.classList.toggle('paused',paused)
  pause.setAttribute('aria-label',paused?'Продолжить показ':'Приостановить показ')
  schedule()
 }

 function updateHeader(){
  const home=!$('landing').hidden
  const progress=home?Math.min(1,Math.max(0,scrollY/280)):0
  const travel=reduced.matches?Math.round(progress):progress
  header.classList.toggle('collapsed',travel===1)
  header.classList.toggle('morphing',travel>.72&&travel<1)
  header.style.setProperty('--travel',travel)
  header.style.setProperty('--crossfade',Math.max(0,(travel-.72)/.28))
  if(!home)return
  const rect=hero.getBoundingClientRect()
  hero.classList.toggle('past-title',rect.top+rect.height/2<header.offsetHeight)
  header.style.setProperty('--paper-start',Math.max(0,rect.bottom)+'px')
  // During a change both dark regions can intersect the navigation.
  const regions=['0 0']
  for(const scene of scenes){
   if(scene.hidden||scene.id==='lace')continue
   const {top,bottom}=scene.getBoundingClientRect()
   const edge=scene.id==='cord'?'50%':'100%'
   regions.push('0 '+top+'px',edge+' '+top+'px',edge+' '+bottom+'px','0 '+bottom+'px')
  }
  negative.style.clipPath=regions.length===1?'inset(100%)':'polygon('+regions.join(',')+')'
 }
 addEventListener('scroll',updateHeader,{passive:true})
 addEventListener('resize',updateHeader)
 addEventListener('hashchange',settle)
 document.addEventListener('visibilitychange',settle)
 reduced.addEventListener('change',settle)
 settle()
})()
