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

 // На сенсорном экране :active может появиться только после отпускания.
 for(const link of document.querySelectorAll('#news a')){
  link.addEventListener('pointerdown',event=>{
   if(event.pointerType==='touch'&&event.isPrimary)link.classList.add('touching')
  })
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
   link.addEventListener(type,()=>link.classList.remove('touching'))
  }
 }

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
  ink.querySelectorAll('input,select,.wordmark').forEach(el=>el.remove())
  ink.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'))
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
 const loom=$('loom'),loomToggle=$('loomToggle')
 let loomVisible=false,loomEnabled=!reduced.matches
 function syncLoom(){
  if(loomEnabled&&loomVisible&&!document.hidden)loom.play().catch(()=>{})
  else loom.pause()
 }
 function loomState(){
  loomToggle.classList.toggle('playing',!loom.paused)
  loomToggle.setAttribute('aria-label',loom.paused?'Продолжить движение':'Приостановить движение')
 }
 loom.onplay=loom.onpause=loomState
 loomToggle.onclick=()=>{
  loomEnabled=loom.paused
  syncLoom()
 }
 new IntersectionObserver(([entry])=>{
  loomVisible=entry.isIntersecting
  syncLoom()
 }).observe(loom)
 reduced.addEventListener('change',()=>{
  loomEnabled=!reduced.matches
  syncLoom()
 })
 document.addEventListener('visibilitychange',syncLoom)

 const hero=$('hero')
 const scenes=[...hero.querySelectorAll('.scene')]
 const controls=[...hero.querySelectorAll('[aria-controls]')]
 const pause=$('rotatePairs')
 const interval=3000,turnTime=900
 let turnStarted=0
 hero.style.setProperty('--turn-time',turnTime+'ms')
 let current=0,requested=0,timer,contrastTimer,paused=false
 const ready=scenes.map(scene=>Promise.all([...scene.querySelectorAll('img')].map(img=>img.decode()))
  .then(()=>true,()=>false))

 function schedule(delay=interval){
  clearTimeout(timer)
  if(paused||reduced.matches||document.hidden||$('landing').hidden)return
  timer=setTimeout(()=>{
   if(scrollY>0||document.querySelector('dialog[open]')||
      hero.querySelector('.collection:focus,.pair-picker :focus-visible'))schedule()
   else selectPair((current+1)%scenes.length)
  },delay)
 }
 function settle(){
  clearTimeout(contrastTimer)
  scenes.forEach((scene,i)=>{
   scene.hidden=i!==current
   scene.classList.remove('incoming')
  })
  hero.classList.remove('turning')
  hero.dataset.current=scenes[current].id
  updateHeader()
  if(requested!==current)selectPair(requested)
  else schedule(turnStarted?Math.max(0,interval-(performance.now()-turnStarted)):interval)
  turnStarted=0
 }
 async function selectPair(index){
  requested=index
  clearTimeout(timer)
  if(hero.classList.contains('turning'))return
  if(index===current){schedule();return}
  const loaded=await ready[index]
  if(index!==requested||index===current)return
  if(!loaded){requested=current;schedule();return}
  current=index
  controls.forEach((button,i)=>button.setAttribute('aria-pressed',i===index))
  if(reduced.matches||document.hidden||$('landing').hidden){settle();return}
  const next=scenes[index]
  turnStarted=performance.now()
  next.hidden=false
  next.classList.add('incoming')
  hero.classList.add('turning')
  contrastTimer=setTimeout(()=>{
   hero.dataset.current=next.id
   updateHeader()
  },turnTime*.22)
 }
 hero.addEventListener('animationend',event=>{
  if(event.animationName==='open-pair')settle()
 })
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
  header.style.setProperty('--travel',travel)
  const rect=hero.getBoundingClientRect()
  // The wordmark changes as a whole, independently of the two navigation halves.
  header.dataset.brandScene=home&&rect.bottom>header.offsetHeight/2?hero.dataset.current:''
  if(!home)return
  hero.classList.toggle('past-title',rect.top+rect.height/2<header.offsetHeight)
  header.style.setProperty('--paper-start',Math.max(0,rect.bottom)+'px')
  const scene=hero.dataset.current
  const edge=scene==='cord'?'50%':'100%'
  negative.style.clipPath=scene==='lace'?'inset(100%)':
   `polygon(0 0,${edge} 0,${edge} var(--paper-start),0 var(--paper-start))`
 }
 addEventListener('scroll',updateHeader,{passive:true})
 addEventListener('resize',updateHeader)
 addEventListener('hashchange',settle)
 document.addEventListener('visibilitychange',settle)
 reduced.addEventListener('change',settle)
 settle()
})()
