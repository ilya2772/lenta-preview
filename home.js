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
  'Коллекция 2027':['Калекцыя 2027','Collection 2027'],
  'Весна и лето':['Вясна і лета','Spring and summer'],
  'Смотреть коллекцию':['Глядзець калекцыю','View collection'],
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
  ink.querySelector('.wordmark').className='ink-logo'
  ink.querySelectorAll('input,select,.ink-logo svg').forEach(el=>el.remove())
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

 const campaign=$('campaign')
 const strip=campaign.querySelector('.season-photos')
 // A copy of the opening frame fills the viewport across the loop boundary.
 strip.append(strip.firstElementChild.cloneNode())
 const photoButtons=[...campaign.querySelectorAll('[aria-pressed]')]
 const rotateSeason=$('rotateSeason')
 const captions=campaign.querySelectorAll('.season-copy>*,.season-controls')
 const count=photoButtons.length
 const frameDuration=35000/count
 let offset=0,active=0,previousTime,animation,seasonPaused=false,seasonVisible=false
 // Sample broad areas once per layout, so the weave doesn't flicker inside letters.
 const copy=campaign.querySelector('.season-copy')
 const frames=[...strip.children]
 let inkWidth=0
 const inkLines=[...copy.children]
 function measureInk(){
  for(const line of inkLines){
   line.style.setProperty('--ink-x',-line.offsetLeft+'px')
   line.style.setProperty('--ink-y',-line.offsetTop+'px')
  }
 }
 function alignInk(){
  if(!inkWidth)return
  if(header.classList.contains('over-season'))negative.style.maskPosition=(-offset*inkWidth)+'px '+(-scrollY)+'px'
  copy.style.setProperty('--ink-offset',-offset*inkWidth+'px')
 }
 function prepareInk(){
  const width=campaign.clientWidth,height=campaign.clientHeight
  if(!width||!frames.every(img=>img.naturalWidth))return
  const canvas=document.createElement('canvas')
  const cols=64,rows=Math.round(cols*height/width)
  canvas.width=cols*frames.length
  canvas.height=rows
  const ctx=canvas.getContext('2d')
  const [x,y]=getComputedStyle(frames[0]).objectPosition.split(' ').map(value=>parseFloat(value)/100)
  frames.forEach((img,i)=>{
   const scale=Math.max(width/img.naturalWidth,height/img.naturalHeight)
   const w=width/scale,h=height/scale
   ctx.drawImage(img,(img.naturalWidth-w)*x,(img.naturalHeight-h)*y,w,h,i*cols,0,cols,rows)
  })
  // Local file previews can restrict pixel reads. Keep the CSS fallback there.
  let pixels
  try{pixels=ctx.getImageData(0,0,canvas.width,rows)}
  catch(error){if(error.name==='SecurityError')return;throw error}
  const data=pixels.data
  for(let i=0;i<data.length;i+=4){
   const dark=.213*data[i]+.715*data[i+1]+.072*data[i+2]<126
   data[i]=dark?255:6
   data[i+1]=dark?255:23
   data[i+2]=dark?255:47
  }
  ctx.putImageData(pixels,0,0)
  inkWidth=width
  copy.style.setProperty('--ink','url('+canvas.toDataURL()+')')
  copy.style.setProperty('--ink-size',width*frames.length+'px '+height+'px')
  negative.style.setProperty('--season-mask',copy.style.getPropertyValue('--ink'))
  negative.style.setProperty('--season-size',copy.style.getPropertyValue('--ink-size'))
  copy.classList.add('adaptive')
  measureInk()
  alignInk()
  updateHeader()
 }
 new ResizeObserver(prepareInk).observe(campaign)
 const inkLayout=new ResizeObserver(measureInk)
 for(const line of inkLines)inkLayout.observe(line)
 Promise.all(frames.map(img=>img.decode())).then(prepareInk,()=>{})
 function renderSeason(){
  alignInk()
  strip.style.transform='translate3d('+(-100*offset)+'%,0,0)'
  const nearest=Math.round(offset)%count
  if(nearest!==active){
   photoButtons[active].setAttribute('aria-pressed','false')
   photoButtons[nearest].setAttribute('aria-pressed','true')
   active=nearest
  }
 }
 function advanceSeason(time){
  if(previousTime!==undefined)offset=(offset+(time-previousTime)/frameDuration)%count
  previousTime=time
  renderSeason()
  animation=requestAnimationFrame(advanceSeason)
 }
 function scheduleSeason(){
  cancelAnimationFrame(animation)
  previousTime=undefined
  if(reduced.matches){
   offset=active
   renderSeason()
  }else if(seasonVisible&&!seasonPaused&&!document.hidden){
   animation=requestAnimationFrame(advanceSeason)
  }
 }
 photoButtons.forEach((button,i)=>button.onclick=()=>{
  offset=i
  renderSeason()
  scheduleSeason()
 })
 rotateSeason.onclick=()=>{
  seasonPaused=!seasonPaused
  rotateSeason.classList.toggle('paused',seasonPaused)
  rotateSeason.setAttribute('aria-label',seasonPaused?'Продолжить показ':'Приостановить показ')
  scheduleSeason()
 }
 new IntersectionObserver(([entry])=>{
  seasonVisible=entry.isIntersecting
  scheduleSeason()
 }).observe(campaign)
 reduced.addEventListener('change',scheduleSeason)
 document.addEventListener('visibilitychange',scheduleSeason)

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

 let pairsVisible=false
 new IntersectionObserver(([entry])=>{
  pairsVisible=entry.intersectionRatio>=.45
  schedule()
 },{threshold:.45}).observe(hero)

 function schedule(delay=interval){
  clearTimeout(timer)
  if(!pairsVisible||paused||reduced.matches||document.hidden||$('landing').hidden)return
  timer=setTimeout(()=>{
   if(document.querySelector('dialog[open]')||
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

 // Sample only the narrow band behind the fixed navigation. White ink is
 // masked independently, so controls spanning a photo edge keep both colours.
 const media=[...document.querySelectorAll('.pair-row img,.story-photos img,#loom')]
 const poster=new Image()
 poster.src=loom.poster
 const sample=document.createElement('canvas')
 const brush=sample.getContext('2d',{willReadFrequently:true})
 let refreshVideo,restricted=false
 function paintMedia(width,height){
  clearTimeout(refreshVideo)
  const visible=media.map(el=>[el,el.getBoundingClientRect()])
   .filter(([,r])=>r.top<height&&r.bottom>0&&r.width)
  if(!visible.length)return false
  if(restricted){
   header.classList.add('local-contrast')
   return false
  }
  sample.width=Math.ceil(width/4)
  sample.height=Math.ceil(height/4)
  brush.scale(sample.width/width,sample.height/height)
  for(const [el,r] of visible){
   const source=el===loom&&loom.readyState<2?poster:el
   const w=source.videoWidth||source.naturalWidth,h=source.videoHeight||source.naturalHeight
   if(!w||!h)continue
   const scale=Math.max(r.width/w,r.height/h)
   const sw=r.width/scale,sh=r.height/scale
   brush.drawImage(source,(w-sw)/2,(h-sh)/2,sw,sh,r.x,r.y,r.width,r.height)
   if(el===loom&&!loom.paused&&!document.hidden)refreshVideo=setTimeout(updateHeader,100)
  }
  try{
   const pixels=brush.getImageData(0,0,sample.width,sample.height)
   const data=pixels.data
   for(let i=0;i<data.length;i+=4){
    if(.213*data[i]+.715*data[i+1]+.072*data[i+2]>=126)data[i+3]=0
   }
   brush.putImageData(pixels,0,0)
   negative.style.mask='url('+sample.toDataURL()+') 0 0 / 100% 100% no-repeat'
   return true
  }catch(error){
   if(error.name!=='SecurityError')throw error
   restricted=true
   header.classList.add('local-contrast')
  }
  return false
 }
 for(const img of [...media,poster])img.addEventListener('load',updateHeader)
 for(const event of ['playing','pause','seeked','loadeddata'])loom.addEventListener(event,updateHeader)
 function updateHeader(){
  const home=!$('landing').hidden
  const progress=home?Math.min(1,Math.max(0,scrollY/280)):0
  const travel=reduced.matches?Math.round(progress):progress
  header.classList.toggle('collapsed',travel===1)
  header.style.setProperty('--travel',travel)
  const seasonBottom=home?campaign.getBoundingClientRect().bottom:0
  header.classList.toggle('over-season',seasonBottom>0)
  header.classList.toggle('local-contrast',home&&seasonBottom>0&&!inkWidth&&location.protocol==='file:')
  if(!home){
   header.dataset.brandScene=''
   return
  }
  const rect=hero.getBoundingClientRect()
  const height=header.offsetHeight
  if(seasonBottom>0){
   alignInk()
   for(const caption of captions){
    const opacity=Math.min(1,Math.max(0,(caption.getBoundingClientRect().top-height)/60))
    caption.style.opacity=opacity
    caption.style.visibility=opacity?'visible':'hidden'
   }
  }
  const scene=hero.dataset.current
  const onPair=rect.top<=height/2&&rect.bottom>height/2
  header.dataset.brandScene=onPair?scene:''
  hero.classList.toggle('past-title',rect.top+rect.height/2<height)
  if(seasonBottom>0&&inkWidth){
   negative.style.maskImage='var(--season-mask)'
   negative.style.maskSize='var(--season-size)'
   negative.style.maskRepeat='no-repeat'
   negative.style.maskMode='luminance'
   negative.style.clipPath='none'
   return
  }
  if(paintMedia(header.clientWidth,height)){
   negative.style.clipPath='none'
   return
  }
  negative.style.mask='none'
  const top=Math.max(0,rect.top)
  const bottom=Math.max(0,rect.bottom)
  const edge=scene==='cord'?'50%':'100%'
  negative.style.clipPath=scene==='lace'||top>=height||bottom===0?'inset(100%)':
   `polygon(0 ${top}px,${edge} ${top}px,${edge} ${bottom}px,0 ${bottom}px)`
 }
 addEventListener('scroll',updateHeader,{passive:true})
 addEventListener('resize',updateHeader)
 addEventListener('hashchange',settle)
 document.addEventListener('visibilitychange',settle)
 reduced.addEventListener('change',settle)
 settle()
})()
