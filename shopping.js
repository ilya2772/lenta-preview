;(()=>{
 'use strict'
 Object.assign(labels,{
  '/ уп.':['/ уп.','/ pack'],
  '1 уп.':['1 уп.','1 pack'],
  'Добавить вариант':['Дадаць варыянт','Add option'],
  'В избранном пока ничего нет':['У абраным пакуль нічога няма','No favourites yet'],
  'Нажмите на сердце рядом с изделием, чтобы сохранить его здесь.':['Націсніце на сэрца побач з вырабам, каб захаваць яго тут.','Select the heart next to a product to save it here.'],
  'Выберите изделие в каталоге и добавьте его в корзину.':['Выберыце выраб у каталогу і дадайце яго ў кошык.','Choose a product from the catalogue and add it to your basket.'],
  'Выбрать вариант':['Выбраць варыянт','Choose option'],
  'Удалить из избранного':['Выдаліць з абранага','Remove from favourites'],
  'Цвет и фасовка':['Колер і фасоўка','Colour and pack size'],
  'Цена за упаковку':['Цана за ўпакоўку','Price per pack'],
  'Добавить вопрос в корзину':['Дадаць пытанне ў кошык','Add enquiry to basket'],
  'Удалить из корзины':['Выдаліць з кошыка','Remove from basket'],
  'Показать в каталоге':['Паказаць у каталогу','Show in catalogue']
 })

 function syncLikes(){
  const count=String(liked.size||'')
  if($('likes').dataset.count===count)return
  $('likes').dataset.count=count
  $('likes').setAttribute('aria-label','Избранное'+(count?' · '+count:''))
 }
 // В каталоге и в карточке один набор избранных. render() обновляет кнопку фильтра.
 new MutationObserver(syncLikes).observe($('favorites'),{childList:true})
 syncLikes()
 // sync() обновляет текст кнопки после каждого изменения корзины.
 // Повторная покупка увеличивает число упаковок, но не число строк.
 const bag=$('basket')
 const inCartHint=document.createElement('span')
 inCartHint.id='inCartHint'
 inCartHint.hidden=true
 inCartHint.textContent='В корзине'
 $('list').before(inCartHint)
 const inCart=new Set()
 function markBag(button){
  const present=inCart.has(button.dataset.goodId)
  const action=present?'Удалить из корзины':button.dataset.action
  button.title=action
  button.setAttribute('aria-label',action)
  if(present)button.setAttribute('aria-describedby',inCartHint.id)
  else button.removeAttribute('aria-describedby')
 }
 function syncBasketCount(){
  inCart.clear()
  for(const row of cart)inCart.add(row.id)
  $('list').querySelectorAll('.quickBag').forEach(markBag)
  const count=cart.reduce((sum,row)=>sum+(row.v===-1?1:row.n),0)
  bag.dataset.count=count||''
  bag.setAttribute('aria-label','Корзина · '+count)
 }
 new MutationObserver(syncBasketCount).observe(bag,{childList:true})
 bag.setAttribute('aria-live','polite')
 syncBasketCount()
 modal.addEventListener('close',()=>{
  if(!modal.open)modal.removeAttribute('aria-labelledby')
 })
 $('basket').onclick=openCart
 // У одинаковых артикулов бывают разные GoodID. Передаём ключ вместе
 // с образцом, даже если у изделия нет фотографии.
 const sample=photo
 photo=x=>sample(x).replace('class="sample"','class="sample" data-good-id="'+x.id+'"')
 const list=$('list'),choices=new Map()
 function quickActions(){
  for(const heart of list.querySelectorAll('.heart')){
   const card=heart.parentElement
   if(card.querySelector('.quickBag'))continue
   const id=card.querySelector('[data-good-id]')?.dataset.goodId
   if(!lookup.has(id))continue
   const options=catalogRange==='#custom'?[]:productOptions(lookup.get(id))
   const action=options.length?'Добавить в корзину':'Добавить вопрос в корзину'
   const button=document.createElement('button')
   button.className='quickBag bagMark'
   button.dataset.goodId=id
   button.dataset.action=action
   markBag(button)
   const line=document.createElement('div')
   line.className='quickChoice'
   if(options.length){
    const select=document.createElement('select')
    select.setAttribute('aria-label','Цвет и фасовка')
    for(const [key,v] of options){
     const rate=price({id,v:key})
     const option=new Option(labelVariant(v)+' · '+(rate?currencyText(rate/10000):'По запросу'),key)
     if(rate){
      option.dataset.byn=rate/10000
      option.dataset.variantLabel=labelVariant(v)
     }
     select.add(option)
    }
    if(choices.has(id))select.value=choices.get(id)
    const update=()=>{
     choices.set(id,select.value)
     const variant=DETAILS[id].variants[select.value]
     line.querySelector('.quickLabel').innerHTML=colorSample(variant)+'<span>'+esc(variant.ColorName||variant.ColorID)+' · '+esc(variant.pack)+'</span>'
    }
    line.innerHTML='<span class="quickLabel" aria-hidden="true"></span>'
    line.append(select)
    select.onchange=update
    update()
   }else{
    button.classList.add('inquiry')
    line.textContent=inStock.has(id)?'В наличии':'Под заказ'
   }
   button.onclick=()=>{
    if(cart.some(row=>row.id===id)){
     cart=cart.filter(row=>row.id!==id)
     sync()
     return
    }
    const entry=options.length?[choices.get(id),1]:[-1,0]
    if(!addOptions(id,[entry])){
     const warning=document.createElement('span')
     warning.setAttribute('role','alert')
     warning.textContent=error
     card.querySelector('[role=alert]')?.remove()
     card.append(warning)
    }
   }
   card.append(button,line)
  }
 }
 new MutationObserver(quickActions).observe(list,{childList:true})
 render()
 $('likes').onclick=()=>{
  if(location.hash!=='#cart/favorites')location.hash='cart/favorites'
  else window.scrollTo(0,0)
 }

 function chooseOption(x){
  const options=productOptions(x)
  if(!options.length){addOptions(x.id,[[-1,0]]);return}
  shoppingDialog(`<div id="optionPicker">
   <h2 id="shoppingTitle">Выбрать вариант</h2>
   <a class="chosenProduct" href="#product/${x.id}">${photo(x)}<div>${info(x)}<p>${esc(sizeText(x))}</p></div></a>
   <fieldset><legend><span>Цвет и фасовка</span><span>Цена за упаковку</span></legend>
   ${options.map(([key,v],i)=>{
    const rate=price({id:x.id,v:key})
    return `<label>
    <input type="radio" name="variant" value="${key}" ${i?'':'checked'}>
    ${colorSample(v)}
    <span>${esc(v.ColorName||v.ColorID)}<span class="meta">${esc(packLabel(v))}</span></span>
    <b>${rate?money(rate/100):'По запросу'}</b>
    </label>`
   }).join('')}</fieldset>
   <div class="pickerActions">
    <label>Количество упаковок ${qty()}</label>
    <p role="alert"></p>
    <button class="primary">Добавить в корзину</button>
    <button class="shopLink">Задать вопрос</button>
   </div></div>`)
  modal.classList.add('drawer')
  const picker=$('optionPicker'),input=picker.querySelector('input[type=number]')
  picker.oninput=()=>{picker.querySelector('[role=alert]').textContent=''}
  picker.querySelector('.primary').onclick=()=>{
   if(!addOptions(x.id,[[picker.querySelector(':checked').value,input.valueAsNumber]])){
    picker.querySelector('[role=alert]').textContent=error
    input.focus()
   }
  }
  picker.querySelector('.shopLink').onclick=()=>addOptions(x.id,[[-1,0]])
 }

 function favoriteItem(x){
  const options=productOptions(x)
  const rates=options.map(([v])=>price({id:x.id,v})).filter(Boolean)
  const low=Math.min(...rates),high=Math.max(...rates)
  const cost=rates.length?(low===high?'':money(low/100,'number')+'–')+money(high/100)+' <span>/ уп.</span>':'Цена по запросу'
  return `<li>
   <a href="#product/${x.id}">${photo(x)}${info(x)}<span class="meta">${esc(sizeText(x))}</span></a>
   <button class="heartMark" aria-label="Удалить из избранного" aria-pressed="true" data-unlike="${x.id}"></button>
   <p>${cost}</p>
   <button class="chooseOption" data-choose="${x.id}">${options.length?'Выбрать вариант':'Добавить в заявку'}</button>
  </li>`
 }
 window.showFavorites=()=>{
  const root=$('orders')
  const rows=[...liked].reverse().map(id=>lookup.get(id)).filter(Boolean)
  document.title='Избранное — Лента'
  root.innerHTML=shoppingHeading(true)+(rows.length?
   '<ul class="wishList">'+rows.map(favoriteItem).join('')+'</ul><button class="shopLink" id="filterLiked">Показать в каталоге</button>':
   shoppingEmpty(true))
  if(!rows.length)return
  $('filterLiked').onclick=()=>{browse();if(!onlyLiked)$('favorites').click()}
  const list=root.querySelector('.wishList')
  list.onclick=e=>{
   const button=e.target.closest('button')
   if(!button)return
   if(button.dataset.choose){chooseOption(lookup.get(button.dataset.choose));return}
   const position=[...list.children].indexOf(button.parentElement)
   toggleLike(button.dataset.unlike)
   const remaining=root.querySelectorAll('[data-unlike]')
   ;(remaining[Math.min(position,remaining.length-1)]||root.querySelector('.shoppingEmpty a')).focus()
  }
 }
 if(location.hash==='#cart/favorites')window.showFavorites()
 switchLanguage(document.documentElement.lang)
})()
