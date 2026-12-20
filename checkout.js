// Цены фиксируем в десятитысячных долях BYN, до копеек округляем строку.
let orderFields={}, activeOrder=null
function price(r){
 const n=decimal(real(r)?.price||'')
 return n>0?Math.round(n*10000):null
}
// НБРБ, 20.12.2026. Только отображение, в расчётах и экспорте остаются BYN.
const exchangeRates={BYN:1,USD:3.0421,RUB:3.6622/100}
function currencyText(byn,format){
 const value=(byn/exchangeRates[currency]).toLocaleString('ru',{minimumFractionDigits:2,maximumFractionDigits:format==='unit'?4:2})
 return (currency==='BYN'?'':'≈ ')+value+(format==='number'?'':' '+currency)
}
function money(n,format='amount'){
 const byn=n/100
 return `<span data-byn="${byn}" data-format="${format}">${currencyText(byn,format)}</span>`
}
const cents=r=>r.rate?Math.round(r.rate*r.n/100):null
const snap=()=>cart.map(r=>({...r,rate:price(r)}))
const packs=rows=>rows.reduce((n,r)=>n+r.n,0)
function meterLabel(length){
 return length>0?'<span class="packMeters">'+length.toLocaleString('ru')+' м</span>':''
}
function amount(rows,showMeters=false){
 const known=rows.filter(r=>r.rate)
 const length=showMeters?meterLabel(rows.reduce((sum,r)=>sum+meters(r),0)):''
 return '<div class="sum"><span>'+(known.length===rows.length?'Итого':known.length?'По известным ценам':'Стоимость')+'</span>'+length+'<b>'+(known.length?money(known.reduce((n,r)=>n+cents(r),0)):'По запросу')+'</b></div>'+
 (known.length!==rows.length?'<p>Без цены · '+(rows.length-known.length)+'. Уточнит менеджер.</p>':'')
}
function meters(r){
 const m=real(r)?.pack.replace(/\s/g,'').match(/^(\d+(?:[,.]\d+)?)м\.?$/i)
 return m?decimal(m[1])*r.n:0
}
function describe(r){
 const v=real(r)
 if(r.v===-1)return 'Уточнить параметры и условия поставки'
 if(!v)return variants[r.v]
 return labelVariant(v)+(meters(r)?' · всего '+meters(r).toLocaleString('ru')+' м':'')
}
function groupRows(rows,edit=false){
 const groups=new Map()
 rows.forEach((r,i)=>{
  const key=r.id+(r.v===-1?'?':'')
  if(!groups.has(key))groups.set(key,[])
  groups.get(key).push([r,i])
 })
 return [...groups.values()].sort((a,b)=>Number(a[0][0].v===-1)-Number(b[0][0].v===-1)).map(group=>{
  const {id,v}=group[0][0],x=lookup.get(id)
  return `<div class="orderGroup">
  <a class="orderPhoto" href="#product/${id}" onclick="modal.close()">${photo(x)}</a>
  <div class="orderInfo">
   ${edit?'<button class="heartMark" aria-label="Избранное" aria-pressed="'+liked.has(id)+'" data-like="'+id+'"></button>':''}
   ${v===-1?'<small>Требует уточнения</small>':''}
   <a href="#product/${id}" onclick="modal.close()">${info(x)}</a>
   <span class="meta">${esc(sizeText(x))}</span>
   ${edit?'<a class="addVariant" onclick="modal.close()" href="#product/'+id+'">'+(v===-1?'Подробнее о товаре':'Добавить вариант')+'</a>':''}
  </div>
  <div class="orderVariants">${group.map(([r,i])=>{
   const option=real(r)
   return `<div class="row">
   <div class="variantName">${option?colorSample(option):''}<span>${esc(describe(r))}</span></div>
   ${r.rate?'<p>'+money(r.rate/100)+' <span>/ уп.</span>'+(meters(r)?' · '+money(r.rate*r.n/100/meters(r))+' / м':'')+'</p>':''}
   <div class="orderFlex">${r.v===-1?'':edit?'<div class="step"><button aria-label="Уменьшить" data-step="-1">−</button>'+qty(r.n)+'<button aria-label="Увеличить" data-step="1">+</button></div>':'<span>'+r.n+' уп.</span>'}
   <b data-cost="${i}">${r.rate?money(cents(r)):'По запросу'}</b></div>
   ${edit?'<div class="minor">'+(r.v!==-1?'<button data-variant="'+i+'">Изменить вариант</button>':'')+'<button data-index="'+i+'">Удалить</button></div>':''}</div>`
  }).join('')}</div>
  </div>`
 }).join('')
}
function summary(){
 return '<div class="packCount"><span>Позиций · '+cart.length+'</span><span>Упаковок · '+packs(cart)+'</span></div>'+amount(snap())+'<p>Предварительно, без доставки. Наличие и цены требуют подтверждения.</p>'
}
function shoppingHeading(favorites){
 const count=favorites?liked.size:cart.length
 return `<div class="shoppingHeading">
 <a href="#catalog" class="continueShopping"${favorites?'':' id="back"'}>Продолжить покупки</a>
 <h2 tabindex="-1">${favorites?'Избранное':'Корзина'}${count?'<sup>'+count+'</sup>':''}</h2>
 <a href="${favorites?'#cart':'#cart/favorites'}" class="${favorites?'bagMark':'heartMark'}">${favorites?'Корзина':'Избранное'}</a>
 </div>`
}
function shoppingEmpty(favorites){
 return `<div class="shoppingEmpty">
 <i class="${favorites?'heartMark':'bagMark'}" aria-hidden="true"></i>
 <h3>${favorites?'В избранном пока ничего нет':'Корзина пока пуста'}</h3>
 <p>${favorites?'Нажмите на сердце рядом с изделием, чтобы сохранить его здесь.':'Выберите изделие в каталоге и добавьте его в корзину.'}</p>
 <a class="primary" href="#catalog" onclick="modal.close()">Перейти в каталог</a></div>`
}
function empty(mini){
 const ids=[...new Set([...liked,...readPref('viewed',[])])].filter(i=>lookup.has(i)).slice(0,4)
 return shoppingEmpty(false)+
 (mini?'<button id="fullCart" class="shopLink">Перейти в корзину</button>':'')+
 (ids.length?'<h3>Избранное и недавние</h3><div class="strip">'+ids.map(i=>'<a onclick="modal.close()" href="#product/'+i+'">'+photo(lookup.get(i))+info(lookup.get(i))+'</a>').join('')+'</div>':'')
}
function openCart(){
 modal.close()
 if(location.hash==='#cart')window.scrollTo(0,0)
 else location.hash='cart'
}
function basket(event){
 // Быстрый просмотр и оптовый список вызывают basket() после сохранения.
 if(event)return openCart()
 modal.close()
}
function shoppingDialog(html){
 modal.setAttribute('aria-labelledby','shoppingTitle')
 show(html)
}
function paintCart(mini){
 const root=mini?$('body'):$('orders')
 const refresh=focus=>{
  const name=$('nickname')?.value,top=modal.scrollTop
  sync();paintCart(mini)
  if(name&&$('nickname'))$('nickname').value=name
  if(mini)modal.scrollTop=top
  const next=root.querySelector(focus)||root.querySelector('[data-index],.shoppingEmpty a')
  next?.focus({preventScroll:true})
 }
 const actions=`<div class="bill">
 ${mini?'':'<h3>Ваш заказ</h3>'}
 <div id="totals" aria-live="polite">${summary()}</div>
 <p role="status" id="warning"></p>
 <button class="primary" id="checkout">Оформить заказ</button>
 ${mini?'<button id="fullCart">Перейти в корзину</button>':''}
 <button id="proposal">Запросить предложение</button>
 ${mini?'':'<label>Название черновика<input id="nickname" maxlength="64" placeholder="Например, закупка на март"></label>'}
 <button id="make">Сохранить черновик</button>
 ${mini?'<button id="back">Продолжить покупки</button>':''}</div>`
 const heading=mini?'<h2 id="shoppingTitle">Корзина'+(cart.length?'<sup>'+cart.length+'</sup>':'')+'</h2>':shoppingHeading(false)
 const html=heading+(cart.length?'<div class="orderLayout"><div class="cartItems">'+groupRows(snap(),true)+'</div>'+actions+'</div>':empty(mini))
 if(mini){
  shoppingDialog(html);modal.classList.add('drawer','miniCart')
  $('close').focus({preventScroll:true})
 }else root.innerHTML=html
 const go=h=>{modal.close();if(h===location.hash)route();else location.hash=h}
 if(mini)$('fullCart').onclick=()=>go('#cart')
 if(!cart.length)return
 if(mini)$('back').onclick=()=>modal.close()
 $('checkout').onclick=()=>go('#checkout')
 $('proposal').onclick=()=>go('#quote')
 $('make').onclick=()=>{if(storeOrder('Черновик',root.querySelector('#nickname')?.value))draft()}
 root.querySelectorAll('[data-like]').forEach(btn=>btn.onclick=()=>{
  const id=btn.dataset.like
  toggleLike(id)
  root.querySelectorAll('[data-like]').forEach(b=>b.setAttribute('aria-pressed',liked.has(b.dataset.like)))
 })
 root.querySelectorAll('[data-index]').forEach(btn=>{
  const i=+btn.dataset.index,r=cart[i],line=btn.closest('.row')
  btn.onclick=()=>{cart.splice(i,1);refresh('[data-index="'+Math.min(i,cart.length-1)+'"]')}
  const input=line.querySelector('input')
  if(!input)return
  line.querySelector('[data-variant]').onclick=()=>{
   const select=document.createElement('select')
   select.setAttribute('aria-label','Изменить вариант')
   const choices=real(r)?Object.entries(DETAILS[r.id].variants).map(([v,obj])=>[v,labelVariant(obj)]):variants.map((v,k)=>[k,v])
   for(const [key,name] of choices)select.add(new Option(name,key,false,key===r.v))
   select.onchange=()=>{
    const v=choices[select.selectedIndex][0],other=cart.find(y=>y!==r&&y.id===r.id&&y.v===v)
    if(other){
     if(!valid(other.n+r.n)){select.value=r.v;$('warning').textContent=error;return}
     other.n+=r.n;cart.splice(i,1)
    }else r.v=v
    refresh('[data-variant="'+cart.indexOf(other||r)+'"]')
   }
   line.querySelector('[data-variant]').replaceWith(select);select.focus()
  }
  input.oninput=()=>{
   const bad=[...root.querySelectorAll('.step input')].some(el=>!valid(el.valueAsNumber))
   for(const b of root.querySelectorAll('.bill button:not(#back)'))b.disabled=bad
   root.querySelector('#warning').textContent=bad?error:''
   input.setAttribute('aria-invalid',!valid(input.valueAsNumber))
   if(valid(input.valueAsNumber)){
    r.n=input.valueAsNumber;sync()
    root.querySelector('#totals').innerHTML=summary()
    if(price(r))line.querySelector('[data-cost]').innerHTML=money(cents(snap()[i]))
    if(meters(r))line.querySelector('.variantName span').textContent=describe(r)
   }
  }
  line.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>{input.value=Math.max(1,Math.min(99999,r.n+Number(b.dataset.step)));input.oninput()})
 })
}
function orders(){
 const rows=readPref('orders',[]).filter(o=>restorable(o.items))
 if(saved&&!rows.some(o=>o.number===saved.number))rows.unshift({...saved,name:'Прежний черновик',kind:'Черновик'})
 return rows
}
function storeOrder(kind,name=''){
 const items=snap(),title=name.trim()||kind,previous=orders()
 const meta=kind==='Черновик'?'':[orderFields.buyer,orderFields.delivery,orderFields.payment].join(' · ')
 const existing=previous.find(o=>o.name===title&&o.kind===kind&&o.meta===meta&&JSON.stringify(o.items)===JSON.stringify(items))
 activeOrder=existing||{number:Date.now(),name:title,kind,items,meta}
 try{localStorage.setItem('catalog.orders',JSON.stringify([activeOrder,...previous.filter(o=>o.number!==activeOrder.number)]))}
 catch{alert(translate('Не удалось сохранить заявку. Проверьте доступное место в браузере.'));return false}
 saved=activeOrder;sync();return true
}
function draft(){
 const list=orders()
 if(!list.length)return
 activeOrder=list.find(o=>o.number===activeOrder?.number)||list[0]
 const o=activeOrder
 shoppingDialog('<small>LT-'+o.number+'</small><h2 id="shoppingTitle">Мои заявки</h2><select id="archive" aria-label="Мои заявки">'+list.map(a=>'<option value="'+a.number+'">'+esc(a.name)+' · '+new Date(a.number).toLocaleString('ru')+'</option>').join('')+'</select><p>Черновик не отправлен</p>'+groupRows(o.items)+amount(o.items)+exportsHTML()+
 '<label><input id="missing" type="checkbox"> Вариант недоступен</label><p>Повтор заменит текущую корзину.</p><button id="repeat" class="primary">Повторить подбор</button> <button id="edit">К корзине</button>')
 $('archive').value=o.number
 modal.onclose=()=>{modal.onclose=null;if(location.hash.startsWith('#done'))orderRoute()}
 $('archive').onchange=()=>{activeOrder=list.find(a=>a.number===+$('archive').value);draft()}
 $('edit').onclick=openCart
 $('repeat').onclick=()=>{
  if($('missing').checked){$('msg').textContent='Недоступен вариант. Корзина не изменена.';return}
  if(o.items.some(r=>r.rate!==price(r))&&!confirm(translate('Цены изменились. Обновить корзину по текущим данным?')))return
  cart=o.items.map(({id,v,n})=>({id,v,n}));sync()
  if(location.hash==='#cart'){modal.close();route()}else openCart()
 }
}
function orderRoute(){
 const root=$('orders'),hash=location.hash.split('/')[0]
 if(location.hash==='#cart/favorites'){window.showFavorites?.();return}
 document.title=({'#cart':'Корзина','#done':'Заявка','#quote':'Коммерческое предложение','#checkout':'Оформление заказа'})[hash]+' — Лента'
 if(hash==='#done'){
  const o=orders().find(row=>row.number===Number(location.hash.split('/')[1]))||activeOrder||orders()[0]
  if(!o){location.replace('#cart');return}
  activeOrder=o
  root.innerHTML='<div class="success"><small>LT-'+o.number+'</small><h2>Заявка сформирована</h2><p>Сохранена в этом браузере. Ничего не отправлено и не оплачено.</p><p>'+esc(o.kind)+' · '+esc(o.meta||'')+' · '+packs(o.items)+' уп.</p>'+amount(o.items)+exportsHTML()+'<button onclick="draft()">Все заявки</button> <a class="primary" href="#catalog">Продолжить покупки ↗</a></div><details open><summary>Состав заявки</summary>'+groupRows(o.items)+'</details>'
  return
 }
 if(hash==='#cart'||!cart.length){paintCart(false);return}
 const kind=hash==='#quote'?'Коммерческое предложение':'Заказ'
 const input=(key,title,type='text')=>'<label>'+title+'<input autocomplete="off" type="'+type+'" data-field="'+key+'" required maxlength="120"></label>'
 const choice=(key,values)=>'<select data-field="'+key+'" aria-label="'+values[0]+'">'+values.map(v=>'<option>'+v+'</option>').join('')+'</select>'
 root.innerHTML=`<a href="#cart">← Корзина</a><h2>${hash==='#quote'?'Запрос предложения':'Оформление заказа'}</h2>
 <form id="request" class="orderLayout" autocomplete="off"><div>
 <p>Проверка оформления. Используйте вымышленные контакты. Контакты, адрес и комментарий остаются только в памяти вкладки до завершения заявки.</p>
 <h3>01　Покупатель</h3>${choice('buyer',['Частное лицо','Организация / ИП'])}
 <div id="company">${input('company','Организация или ИП')}${input('unp','УНП')}</div>
 ${input('person','Контактное лицо')}${input('phone','Телефон','tel')}${input('email','Электронная почта','email')}
 <h3>02　Получение</h3>${choice('delivery',['Самовывоз','Доставка'])}<div id="address">${input('address','Адрес получения')}</div>
 <h3>03　Оплата</h3>${choice('payment',['По счёту','Онлайн','Согласовать с менеджером'])}
 <p>Доставка не оформляется, деньги не списываются.</p>
 <h3>04　Комментарий</h3><textarea data-field="comment" aria-label="Комментарий" placeholder="Например, уточнить сроки поставки"></textarea></div>
 <div class="bill"><h3>Ваш заказ</h3><details><summary>Состав заявки</summary>${groupRows(snap())}</details>${summary()}<button class="primary" type="submit">Сформировать заявку</button><p>Без отправки и оплаты</p></div></form>`
 const form=$('request')
 function toggle(){
  for(const [id,visible] of [['company',orderFields.buyer==='Организация / ИП'],['address',orderFields.delivery==='Доставка']]){
   $(id).hidden=!visible
   $(id).querySelectorAll('input').forEach(el=>el.disabled=!visible)
  }
 }
 for(const el of form.querySelectorAll('[data-field]')){
  const k=el.dataset.field
  if(k in orderFields)el.value=orderFields[k]
  orderFields[k]=el.value
  el.oninput=()=>{orderFields[k]=el.value;toggle()}
 }
 toggle()
 const before=JSON.stringify(snap())
 form.onsubmit=e=>{
  e.preventDefault()
  if(before!==JSON.stringify(snap())){alert(translate('Состав корзины изменился. Проверьте заявку.'));orderRoute();return}
  if(!storeOrder(kind))return
  form.querySelector('button[type=submit]').disabled=true
  orderFields={};cart=[];sync();location.hash='done/'+activeOrder.number
 }
}
function exportsHTML(){
 return '<div class="exports"><button onclick="excel()">Excel</button><button onclick="printOrder()">Печать / PDF</button><button onclick="copyArts(this)">Копировать артикулы</button></div>'
}
async function copyArts(btn){
 const s=[...new Set(activeOrder.items.map(r=>lookup.get(r.id).art))].join('\n')
 try{await navigator.clipboard.writeText(s);btn.textContent='Скопировано'}catch{prompt(translate('Скопируйте артикулы'),s)}
}
function excel(){
 const o=activeOrder
 const rows=[['Лента','LT-'+o.number,o.name,o.meta||'','Не отправлено'],['Артикул','Изделие','Рисунок','Вариант','Упаковок','Метры','Сумма BYN','GoodID','ID варианта'],...o.items.map(r=>{
  const x=lookup.get(r.id)
  return [x.art,x.name,x.fig,describe(r),r.n||'',meters(r)||'',r.rate?cents(r)/100:'По запросу',r.id,String(r.v)]
 })]
 function exportValue(value,row,col){
  if(typeof value!=='string')return value
  if(row===0&&col===2&&o.name!==o.kind)return value
  if(row<2)return translate(value)
  if(col===1)return translate(title(value))
  return col===3||col===6?translate(value):value
 }
 const xml='<?xml version="1.0" encoding="UTF-8"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="'+translate('Лента')+'"><Table>'+[115,235,130,390,90,90,110,190,170].map(n=>'<Column ss:Width="'+n+'"/>').join('')+rows.map((row,i)=>'<Row>'+row.map((v,j)=>'<Cell><Data ss:Type="'+(typeof v==='number'?'Number':'String')+'">'+esc(exportValue(v,i,j))+'</Data></Cell>').join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>'
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([xml],{type:'application/vnd.ms-excel'}))
 a.download='LT-'+o.number+'.xml';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)
}
function printOrder(){
 const o=activeOrder, paper=document.createElement('div')
 paper.id='paper'
 paper.innerHTML='<h2>Лента · LT-'+o.number+'</h2>'+esc(o.name)+' · Черновик без отправки<p>'+esc(o.meta||'')+'</p>'+groupRows(o.items)+amount(o.items)
 const wasOpen=modal.open
 modal.close();document.body.append(paper);localizeNode(paper);window.print();paper.remove()
 if(wasOpen)modal.showModal()
}
