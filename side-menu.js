'use strict'
;(()=>{
 const panel=document.createElement('dialog')
 panel.id='sideMenu'
 panel.setAttribute('aria-label','Меню')
 panel.innerHTML=`
  <div class="side-bar">
   <button class="side-close" aria-label="Закрыть" autofocus>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19L19 5"/></svg>
    <span>Закрыть</span>
   </button>
   <button class="side-search" aria-label="Поиск">
    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="8"/><path d="M16 16l7 7"/></svg>
    <span>Поиск</span>
   </button>
   <a class="side-brand" href="#home">Лента</a>
   <select aria-label="Язык">
    <option value="ru">RU</option><option value="be">BE</option><option value="en">EN</option>
   </select>
   <button class="side-likes" aria-label="Избранное">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21L3 12C-3 5 6 -1 12 6C18 -1 27 5 21 12Z"/></svg>
   </button>
   <button class="side-basket" aria-label="Корзина">
    <svg viewBox="0 0 24 26" aria-hidden="true"><path d="M4 8H20L22 24H2ZM8 12V6a4 4 0 0 1 8 0V12"/></svg>
    <span>Корзина</span>
   </button>
  </div>
  <div class="side-content">
   <div class="side-sections">
    <button class="side-section side-products">Продукция</button>
    <button class="side-section" aria-controls="sideUses">По назначению</button>
    <div class="side-list" id="sideUses"></div>
    <button class="side-section side-materials">Цвета и материалы</button>
    <a class="side-section" href="#factory">О фабрике</a>
    <a class="side-section" href="#order">Для оптовиков</a>
    <a class="side-section" href="#custom">Под заказ</a>
   </div>
  </div>`
 document.body.append(panel)
 const find=selector=>panel.querySelector(selector)
 const content=find('.side-content')
 const language=find('select')
 const close=()=>panel.close()
 const follow=action=>()=>{close();action()}
 const flag=document.querySelector('header .brand svg')
 if(flag)find('.side-brand').append(flag.cloneNode(true))
 find('.side-close').onclick=close
 find('.side-materials').onclick=follow(materials)
 find('.side-search').onclick=follow(()=>$('search').focus())
 find('.side-likes').onclick=follow(()=>$('likes').click())
 find('.side-basket').onclick=follow(()=>$('basket').click())
 language.onchange=()=>{
  $('language').value=language.value
  $('language').dispatchEvent(new Event('change',{bubbles:true}))
 }
 for(const link of panel.querySelectorAll('a'))link.onclick=close
 panel.onclick=event=>{
  if(event.target===panel&&event.clientX>=panel.getBoundingClientRect().right)close()
 }
 let openedAt
 addEventListener('hashchange',()=>{
  if(panel.open&&location.hash!==openedAt)close()
 })

 Object.assign(labels,{
  'Категории':['Катэгорыі','Categories'],
  'Готовые изделия':['Гатовыя вырабы','Finished products'],
  'Для спецодежды':['Для спецвопраткі','For workwear'],
  'Веретенные':['Верацённыя','Spindle tapes'],
  'Домашний текстиль':['Хатні тэкстыль','Home textiles'],
  'Отделочные':['Аздабленчыя','Trimming'],
  'Окантовочные':['Акантовачныя','Binding'],
  'Прикладные':['Прыкладныя','Utility'],
  'Ременные':['Рамянёвыя','Webbing'],
  'Обувные':['Абутковыя','For footwear'],
  'Для штор':['Для штор','For curtains'],
  'С орнаментом':['З арнаментам','Patterned'],
  'Для рукоделия':['Для рукадзелля','For crafts']
 })
 // Group the existing types, retaining each item's original category IDs.
 const groups=new Map([
  ['Ленты, тесьма, шнуры',['Ленты','Тесьма','Шнуры','Шнурки','Кружево','Застёжки']],
  ['Домашний текстиль',['Гардинное полотно','Шторы и занавески','Столовый текстиль','Покрывала и накидки','Подушки']],
  ['Готовые изделия',['Ремни и пояса','Шарфы и платки','Подтяжки','Флаги и флажки','Декоративные элементы','Наборы для творчества','Сувенирные наборы','Ритуальные наборы','Стропы','Эспандеры','Сумки','Ошейники','Фильтры']],
  ['Медицинские материалы',['Бинты','Медицинские салфетки','Тупферы','Жгуты','Повязки и фиксаторы','Перевязочные пакеты','Маски']]
 ])
 const groupOf=new Map([...groups].flatMap(([name,types])=>types.map(type=>[type,name])))
 const shortNames={1:'Атласные',2:'Для спецодежды',4:'Декоративные',5:'Отделочные',6:'Эластичные',7:'Окантовочные',
  8:'Прикладные',9:'Ременные',10:'Технические',13:'Обувные',14:'Для штор',38:'Для рукоделия',69:'С орнаментом'}
 const tree=document.createElement('div')
 tree.id='categoryTree'
 tree.setAttribute('role','region')
 tree.setAttribute('aria-label','Категории')
 tree.innerHTML='<button class="category-toggle" aria-controls="categoryList">Категории</button><div class="category-heading">Категории</div><div id="categoryList"></div>'
 $('rail').after(tree)
 const list=$('categoryList'),toggle=tree.querySelector('button')
 const small=matchMedia('(max-width:780px)')
 function expand(open){
  toggle.setAttribute('aria-expanded',open)
  list.hidden=!open
 }
 toggle.onclick=()=>expand(list.hidden)
 small.onchange=()=>expand(!small.matches)
 expand(!small.matches)
 let group='',active='',checked=new Set(),lastView=''
 function update(type='',ids=[]){
  active=type
  checked=new Set(ids)
  $('type').value=type
  $('cat').value=ids.length===1?ids[0]:''
  page=0
  render()
 }
 function addButton(text,action){
  const button=document.createElement('button')
  button.textContent=text
  button.onclick=action
  list.append(button)
  return button
 }
 function draw(available,ids){
  const view=JSON.stringify([group,active,[...available],ids])
  if(view===lastView){
   for(const box of list.querySelectorAll('input'))box.checked=checked.has(box.value)
   return
  }
  lastView=view
  const focused=list.contains(document.activeElement)
  list.replaceChildren()
  if(!group){
   for(const [name,types] of groups){
    const visible=types.filter(type=>available.has(type))
    if(!visible.length)continue
    addButton(name,()=>{
     group=name
     update(visible.length===1?visible[0]:'')
    })
   }
  }else{
   const back=addButton(group,()=>{group='';update()})
   back.className='category-back'
   back.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 16 16"><path d="M11 2 5 8l6 6"/></svg>')
   for(const type of groups.get(group)){
    if(type!==active&&!available.has(type))continue
    const button=addButton(type,()=>update(active===type?'':type))
    button.setAttribute('aria-expanded',type===active)
    if(type!==active)continue
    const options=document.createElement('div')
    options.className='category-options'
    for(const id of ids){
     const label=document.createElement('label')
     const box=document.createElement('input')
     box.type='checkbox'
     box.value=id
     box.checked=checked.has(id)
     box.onchange=()=>{
      if(box.checked)checked.add(id)
      else checked.delete(id)
      update(type,[...checked])
     }
     const name=id==='21'&&type==='Ленты'?'Веретенные':shortNames[id]||paths.get(id).split(' → ').pop()
     label.append(box,name)
     options.append(label)
    }
    list.append(options)
   }
  }
  if(focused)(list.querySelector('[aria-expanded=true]')||list.firstElementChild)?.focus({preventScroll:true})
  tree.scrollTop=0
  list.scrollTop=0
 }
 window.catalogCategories={
  snapshot(){return {group,active,checked:[...checked]}},
  restore(state){group=state.group;active=state.active;checked=new Set(state.checked)},
  reset(){group=active='';checked.clear()},
  filter(type,cat,use,term,code,range){
   // Synchronise with direct collection links, filter chips and the original selects.
   if(type!==active){
    group=groupOf.get(type)||''
    active=type
    checked.clear()
   }
   if(cat)checked=new Set([cat])
   else if(checked.size===1)checked.clear()
   const matches=range.filter(x=>(!use||x.uses.includes(use))&&(!onlyLiked||liked.has(x.id))&&
    (!term||searchRank(index.get(x.id),term,code)))
   const types=new Set(matches.map(x=>x.type))
   const ids=new Set(matches.filter(x=>x.type===type).flatMap(x=>x.cats))
   for(const id of checked)if(type)ids.add(id)
   draw(types,[...ids].sort((a,b)=>a-b))
   if(group&&!type&&range===DATA)$('heading').textContent=group
   if(!group)return range
   return range.filter(x=>groupOf.get(x.type)===group&&
    (checked.size<2||x.cats.some(id=>checked.has(id))))
  }
 }

 const useButton=find('[aria-controls="sideUses"]')
 function showUses(on){
  useButton.setAttribute('aria-expanded',on)
  $('sideUses').hidden=!on
 }
 useButton.onclick=()=>showUses($('sideUses').hidden)
 for(const {value} of $('use').options){
  if(!value)continue
  const option=document.createElement('button')
  option.textContent=value
  option.onclick=follow(()=>browse('',value))
  $('sideUses').append(option)
 }
 function openProducts(){
  close()
  location.hash='stock'
  route()
  expand(true)
  list.firstElementChild?.focus({preventScroll:true})
 }
 find('.side-products').onclick=openProducts
 function openSideMenu(section='main'){
  if(section==='products')return openProducts()
  showUses(section==='uses')
  if(panel.open)return
  openedAt=location.hash
  language.value=$('language').value
  $('suggest').hidden=true
  panel.showModal()
  content.scrollTop=0
 }
 window.openSideMenu=openSideMenu
 const [products,uses]=$('links').children
 products.onclick=openProducts
 for(const [trigger,section] of [[$('menu'),'main'],[uses,'uses']]){
  trigger.setAttribute('aria-haspopup','dialog')
  trigger.setAttribute('aria-controls',panel.id)
  trigger.onclick=()=>{
   trigger.focus({preventScroll:true})
   openSideMenu(section)
  }
 }
 render()
 switchLanguage(document.documentElement.lang)
})()

// Both filter surfaces use the original catalogue controls as the source of truth.
;(()=>{
 Object.assign(labels,{
  'Все фильтры':['Усе фільтры','All filters'],
  'Размер':['Памер','Size'],
  'Раздел':['Раздзел','Section']
 })
 const catalog=$('catalog'),tools=catalog.querySelector('.tools')
 const fields=catalog.querySelector('aside'),sizeGroup=fields.querySelector('.group')
 const measureTitle=sizeGroup.previousElementSibling
 const sheet=document.createElement('dialog')
 sheet.id='filterSheet'
 sheet.setAttribute('aria-label','Все фильтры')
 sheet.innerHTML='<div class="filter-title">Все фильтры</div><div class="filter-actions"></div>'
 document.body.append(sheet)
 const dismiss=$('hideFilters')
 dismiss.textContent=''
 dismiss.setAttribute('aria-label','Закрыть')
 sheet.firstElementChild.append(dismiss)
 sheet.lastElementChild.append($('clear'),$('apply'))
 fields.querySelector('.filterHead').remove()
 const sorting=document.createElement('label')
 sorting.append('Сортировка',$('sort'))
 fields.prepend(sorting)
 sheet.firstElementChild.after(fields)
 const all=$('filtersBtn')
 all.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 1v3m0 4v7m6-14v7m0 4v3"/><circle cx="5" cy="6" r="2"/><circle cx="11" cy="10" r="2"/></svg>Все фильтры'
 all.setAttribute('aria-haspopup','dialog')
 all.setAttribute('aria-controls',sheet.id)
 all.onclick=()=>{
  closeQuick()
  $('suggest').hidden=true
  sheet.showModal()
  fields.scrollTop=0
 }
 dismiss.onclick=$('apply').onclick=()=>sheet.close()
 sheet.onclick=e=>{
  if(e.target===sheet&&e.clientX<sheet.getBoundingClientRect().left)sheet.close()
 }

 $('total').after($('favorites'),$('bulk'))
 $('bar').append($('tiles'),$('compact'))
 $('tiles').innerHTML='<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 2h5v5H2zm9 0h5v5h-5zM2 11h5v5H2zm9 0h5v5h-5z"/></svg>'
 $('compact').innerHTML='<svg width="16" height="16" fill="none" stroke="currentColor" viewBox="0 0 18 18" aria-hidden="true"><path d="M2 3h14M2 9h14M2 15h14"/></svg>'

 const popup=document.createElement('div')
 popup.id='quickFilter'
 popup.hidden=true
 let trigger
 function closeQuick(restore=false){
  if(!trigger)return
  if(popup.contains(sizeGroup))measureTitle.after(sizeGroup)
  popup.hidden=true
  popup.replaceChildren()
  trigger.setAttribute('aria-expanded','false')
  if(restore)trigger.focus({preventScroll:true})
  trigger=null
 }
 function showQuick(button,id){
  const wasOpen=button===trigger
  closeQuick()
  if(wasOpen)return
  trigger=button
  button.setAttribute('aria-expanded','true')
  button.after(popup)
  popup.hidden=false
  if(id==='size'){
   popup.append(sizeGroup)
  }else{
   const select=$(id)
   for(const option of select.options){
    if(option.hidden)continue
    const row=document.createElement('button')
    row.textContent=option.dataset.original||option.text
    row.setAttribute('aria-pressed',option.selected)
    row.onclick=()=>{
     select.selectedIndex=option.index
     select.dispatchEvent(new Event('input',{bubbles:true}))
     closeQuick(true)
    }
    popup.append(row)
   }
  }
  const rect=button.getBoundingClientRect()
  popup.style.left=Math.min(0,innerWidth-16-rect.left-popup.offsetWidth)+'px'
  const above=rect.top-document.querySelector('header').offsetHeight-18
  const below=innerHeight-rect.bottom-18
  const up=below<250&&above>below
  popup.classList.toggle('above',up)
  popup.style.maxHeight=Math.min(386,Math.max(120,up?above:below))+'px'
  popup.scrollTop=0
  const target=popup.querySelector('[aria-pressed=true],select:not(:disabled)')
  target?.focus({preventScroll:true})
  if(target)popup.scrollTop=Math.max(0,target.offsetTop-70)
 }
 const controls=new Map()
 for(const [id,title] of [['type','Тип изделия'],['use','Назначение'],['size','Размер'],['cat','Раздел'],['sort','Сортировка']]){
  const slot=document.createElement('div')
  slot.className='filter-slot'
  const button=document.createElement('button')
  button.textContent=title
  button.setAttribute('aria-expanded','false')
  button.setAttribute('aria-controls',popup.id)
  button.onclick=()=>showQuick(button,id)
  slot.append(button)
  tools.append(slot)
  controls.set(id,button)
 }
 tools.before(popup)
 function syncFilters(){
  for(const [id,button] of controls){
   const active=id==='size'?!!($('size').value||$('upper').value):$(id).selectedIndex>0
   button.classList.toggle('selected',active)
   if(id==='size')button.disabled=$('axis').disabled
  }
  for(const id of ['favorites','bulk','tiles','compact']){
   $(id).setAttribute('aria-pressed',$(id).classList.contains('on'))
  }
 }
 new MutationObserver(syncFilters).observe($('total'),{childList:true})
 syncFilters()
 function outside(e){
  if(trigger&&!trigger.parentElement.contains(e.target))closeQuick()
 }
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
 tools.addEventListener('keydown',e=>{
  if(!trigger)return
  if(e.key==='Escape'){e.preventDefault();closeQuick(true);return}
  if(!e.target.matches('#quickFilter button'))return
  const next=e.key==='ArrowDown'?e.target.nextElementSibling:e.key==='ArrowUp'?e.target.previousElementSibling:null
  if(next){e.preventDefault();next.focus()}
 })
 addEventListener('hashchange',()=>{closeQuick();sheet.close()})
 addEventListener('resize',()=>closeQuick())
 switchLanguage(document.documentElement.lang)
})()
