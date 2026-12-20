'use strict'
// Автофокус в диалогах и возврат фокуса после закрытия наследуют способ ввода.
document.addEventListener('pointerdown',()=>document.documentElement.classList.add('pointer-focus'),true)
document.addEventListener('keydown',e=>{
 if(['Tab','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))
  document.documentElement.classList.remove('pointer-focus')
},true)

const $=id=>document.getElementById(id), modal=document.querySelector('dialog')
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const lookup=new Map(DATA.map(x=>[x.id,x]))
const norm=s=>s.trim().toLowerCase().replaceAll('ё','е')
const decimal=s=>Number(s.replaceAll(' ','').replace(',','.'))
const title=s=>s.charAt(0)+s.slice(1).toLowerCase()
const filters=['search','type','use','cat','size','axis','upper']
const paths=new Map()
for(const x of DATA)x.cats.forEach((c,i)=>paths.set(c,x.paths[i]))
for(const k of ['type','use']){
 const vals=DATA.flatMap(x=>k==='type'?x.type:x.uses)
 for(const v of [...new Set(vals)].filter(Boolean).sort((a,b)=>a.localeCompare(b,'ru')))
  $(k).add(new Option(v,v))
}
for(const [id,path] of [...paths].sort((a,b)=>a[0]-b[0]))
 $('cat').add(new Option(id+' · '+path.split(' → ').pop(),id))
for(const option of document.querySelectorAll('#cat option,#type option,#use option')){
 option.dataset.original=option.textContent
}
let page=0,cart=[],saved=null
const sizeText=x=>x.size||'Размер неизвестен'
const reviewNote=x=>x.review?'<em>Сверить · '+(x.code?'код '+esc(x.code):'ID '+esc(x.id.slice(0,8)))+'</em>':''
const info=x=>'<b>'+esc(title(x.name))+'</b><span class="meta">Арт. '+esc(x.art)+' · Рис. '+esc(x.fig)+'</span>'+reviewNote(x)

function catalogCaption(x){
 const fields=[['Артикул',x.art],['Рисунок',x.fig]]
 // Размеры в данных и фильтрах остаются в сантиметрах.
 const parts=[...x.size.matchAll(/N(\d+)|(Ширина|Длина|Высота|Диаметр): ([\d ,]+) см\./g)]
 if(parts.length&&parts.map(m=>m[0]).join(' ')===x.size){
  for(const [,number,label,raw] of parts){
   if(number)fields.push(['Номер',number])
   else if(label==='Ширина'){
    const mm=Number((decimal(raw)*10).toFixed(2))
    fields.push([label,String(mm).replace('.',',')+' мм'])
   }else fields.push([label,raw.replace(/,00$/,'')+' см'])
  }
 }else fields.push(['Размер',x.size])
 return '<b>'+esc(title(x.name))+'</b><dl class="specs">'+fields.map(([label,value])=>
  '<div><dt>'+label+'</dt><dd>'+esc(value||'—')+'</dd></div>').join('')+'</dl>'+reviewNote(x)
}
const readPref=(k,d)=>{try{return JSON.parse(localStorage.getItem('catalog.'+k))??d}catch{return d}}
const writePref=(k,v)=>{try{localStorage.setItem('catalog.'+k,JSON.stringify(v))}catch{}}
let currency=readPref('currency','BYN')
if(!Object.hasOwn(exchangeRates,currency))currency='BYN'
$('currency').value=currency
$('currencyCode').textContent=currency
$('currency').onchange=()=>{
 currency=$('currency').value
 writePref('currency',currency)
 $('currencyCode').textContent=currency
 for(const el of document.querySelectorAll('[data-byn]')){
  const amount=currencyText(Number(el.dataset.byn),el.dataset.format)
  if(el.tagName==='OPTION')el.textContent=el.dataset.variantLabel+' · '+amount
  else el.textContent=amount
 }
}
let mode=readPref('view','tiles'), onlyLiked=false, recent=readPref('history',[])
const liked=new Set(readPref('likes',[])), selected=new Map()
const palette=Object.fromEntries(Object.entries(DETAILS).map(([id,d])=>[id,Object.values(d.variants).map(v=>({code:v.ColorName+" "+v.ColorID}))])) // GoodID -> verified [{code,group,hex}]
const fold=s=>norm(s).replace(/[\s‐–—-]/g,'').replace(/[abcehkmoptxy]/g,c=>'авсенкмортху'['abcehkmoptxy'.indexOf(c)])
// Keep all languages searchable regardless of the current display language.
const searchText=s=>norm(s.normalize('NFC')).replace(/[’‘ʼ]/g,"'").replace(/[‐–—-]/g,' ').replace(/\s+/g,' ')
const index=new Map(DATA.map(x=>{
 const desc=DETAILS[x.id]?.desc
 const names=[x.name,...(productLabels[title(x.name)]||[])].map(searchText)
 const descriptions=desc?[desc,...(labels[desc]||[])].map(searchText):[]
 const types=[x.type,...(labels[x.type]||[])].map(searchText)
 const codes=[x.art,x.fig,x.code,x.id,...(palette[x.id]||[]).map(c=>c.code)].map(fold)
 return [x.id,{names,descriptions,types,codes}]
}))
function searchRank(entry,query,code){
 const {names,descriptions,types,codes}=entry
 if(code&&codes[0]===code)return 5
 if(names.includes(query))return 4
 if(names.some(name=>name.includes(query)))return 3
 if(types.some(type=>type.includes(query))||(code&&codes.some(field=>field.includes(code))))return 2
 return descriptions.some(text=>text.includes(query))?1:0
}
function measure(x,a){
 const raw=x.size.match(a==='Номер'?/^N([0-9]+)/:new RegExp(a+': *([0-9 ,]+)','i'))?.[1]
 return raw?decimal(raw):NaN
}
function photo(x){
 const file=window.PHOTOS?.[x.id]
 return '<span class="sample">'+(file?'<img loading="lazy" src="photos/'+file+'" alt="'+esc(title(x.name))+'">':'Фото отсутствует')+'</span>'
}
function remember(){
 const q=$('search').value.trim()
 if(q){recent=[q,...recent.filter(v=>v!==q)].slice(0,5);writePref('history',recent)}
}
function suggestions(rows){
 const box=$('suggest'),has=$('search').value.trim()
 box.innerHTML=has?rows.slice(0,4).map(x=>'<button>'+photo(x)+'<span>'+info(x)+'</span></button>').join(''):recent.map(q=>'<button>'+esc(q)+'</button>').join('')
 if(has&&document.documentElement.lang==="ru")for(const el of box.querySelectorAll('b,.meta')){
  const raw=el.textContent,q=$('search').value.trim(),i=norm(raw).indexOf(norm(q))
  if(i>=0)el.innerHTML=esc(raw.slice(0,i))+'<mark>'+esc(raw.slice(i,i+q.length))+'</mark>'+esc(raw.slice(i+q.length))
 }
 box.hidden=!box.childElementCount
 ;[...box.children].forEach((btn,i)=>btn.onclick=()=>{
  box.hidden=true
  if(has){remember();detail(rows[i])}
  else{$('search').value=recent[i];if(!ranges[location.hash]&&!isOrder(location.hash))location.hash='catalog';page=0;render()}
 })
}
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#suggest,.find'))$('suggest').hidden=true})
$('search').onkeydown=e=>{
 if(!['Enter','Escape'].includes(e.key))return
 e.preventDefault()
 if(e.key==='Enter')remember()
 $('suggest').hidden=true
 e.currentTarget.blur()
}
$('search').onfocus=()=>{if(!$('search').value)suggestions([])}
const collator=new Intl.Collator('ru',{numeric:true})
// Наличие по GoodID. Цвета и фасовки в DETAILS не подтверждают остаток.
const checkedAt=Date.parse(window.AVAILABILITY?.checked)
const stockFresh=Date.now()-checkedAt<12*3600000 && checkedAt<=Date.now()
// Только до первой успешной синхронизации, без смешивания с данными фабрики.
const demoStock=window.AVAILABILITY===null
const inStock=new Set(demoStock
 ? DATA.filter(x=>productOptions(x).length).map(x=>x.id)
 : stockFresh?window.AVAILABILITY.ids:[])
const stock=DATA.filter(x=>inStock.has(x.id))
const stamp=document.querySelector('#catalog .top small')
const checkedLabel=checkedAt?new Date(checkedAt).toLocaleString('ru-RU',{
 timeZone:'Europe/Minsk',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'
}):''
const custom=DATA.filter(x=>!inStock.has(x.id))
const ranges={'#stock':stock,'#custom':custom}
let catalogRange=''
const orderTabs=[...document.querySelectorAll('#wholesale nav a')]
const isOrder=hash=>orderTabs.some(link=>link.hash===hash)
let orderHash=''
function wholesaleRows(rows){
 $('heading').textContent='Для оптовиков'
 const available=rows.filter(x=>inStock.has(x.id))
 const counts=[rows.length,available.length,rows.length-available.length]
 orderTabs.forEach((link,i)=>{
  link.querySelector('span').textContent=counts[i]
  if(link.hash===orderHash)link.setAttribute('aria-current','page')
  else link.removeAttribute('aria-current')
 })
 $('stockNote').textContent=demoStock?'Демо-данные. Наличие и количество подтвердит менеджер.':
  stockFresh?'Проверено · '+checkedLabel+' · Количество подтвердит менеджер.':'Наличие не подтверждено. Можно оставить запрос менеджеру.'
 if(orderHash==='#order/stock')return available
 if(orderHash==='#order/custom')return rows.filter(x=>!inStock.has(x.id))
 return rows
}
function availabilityLabel(x){
 const ready=inStock.has(x.id)
 return '<span class="supply'+(ready?' ready':'')+'">'+(ready?'В наличии':'Под заказ')+'</span>'
}
function requestOnly(x){
 return !inStock.has(x.id)&&(!!orderHash||catalogRange==='#custom')
}

const rangeTitles={'#stock':'В наличии','#custom':'Под заказ'}
function setRange(hash){
 if(catalogRange===hash)return
 catalogRange=hash
 const items=ranges[hash]
 for(const [id,field] of [['type','type'],['cat','cats'],['use','uses']]){
  const values=items&&new Set(items.flatMap(x=>x[field]))
  for(const opt of $(id).options)opt.hidden=!!(values&&opt.value&&!values.has(opt.value))
 }
}
function render(hints=false){
 const [q,t,u,c,s,a,upper]=filters.map(k=>$(k).value.trim()),term=searchText(q).trim(),code=fold(q)
 const ranks=new Map()
 $('heading').textContent=q?'Результаты поиска':t||'Все изделия'
 const range=ranges[catalogRange]||DATA
 if(range!==DATA)$('heading').textContent=rangeTitles[catalogRange]
 stamp.hidden=range===DATA||demoStock
 stamp.textContent=stamp.hidden?'':stockFresh?'Проверено · '+checkedLabel:'Наличие не подтверждено'
 const categories=window.catalogCategories?.filter(t,c,u,term,code,range)
 const subset=(categories||range).filter(x=>!t||x.type===t)
 for(const opt of $('axis').options)opt.disabled=!subset.some(x=>Number.isFinite(measure(x,opt.value)))
 const available=[...$('axis').options].find(o=>!o.disabled)
 $('axis').disabled=$('size').disabled=$('upper').disabled=!available
 if($('axis').selectedOptions[0]?.disabled){
  if(available)$('axis').value=available.value
  if(s||upper){$('size').value='';$('upper').value='';return render()}
 }
 let rows=subset.filter(x=>(!onlyLiked||liked.has(x.id))&&(!u||x.uses.includes(u))&&(!c||x.cats.includes(c))&&
 (upper?measure(x,a)>=decimal(s)&&measure(x,a)<=decimal(upper):!s||measure(x,a)===decimal(s))).filter(x=>{
  if(!term)return true
  const rank=searchRank(index.get(x.id),term,code)
  if(rank)ranks.set(x.id,rank)
  return rank>0
 })
 $('wholesale').hidden=!orderHash
 if(orderHash)rows=wholesaleRows(rows)
 const sort=$('sort').selectedIndex
 rows.sort((x,y)=>{
  if(sort===1||sort===2)return collator.compare(sort===1?x.name:x.art,sort===1?y.name:y.art)
  if(sort>=3){const l=measure(x,a),r=measure(y,a);return isNaN(l)||isNaN(r)?Number(isNaN(l))-Number(isNaN(r)):(l-r)*(sort===3?1:-1)}
  return term?ranks.get(y.id)-ranks.get(x.id):0
 })
 if(hints)suggestions(rows)
 $('rail').replaceChildren()
 for(const v of (t==='Ленты'?['','1','4','6','10']:['','Ленты','Тесьма','Шнуры','Гардинное полотно','Шторы и занавески'])){
  const b=document.createElement('button')
  b.textContent=t==='Ленты'?({'1':'Атласные','4':'Декоративные','6':'Эластичные','10':'Технические'}[v]||'Все ленты'):v||'Все изделия'
  b.classList.toggle('on',v===(t==='Ленты'?c:t))
  b.onclick=()=>{if(t==='Ленты')$('cat').value=v;else $('type').value=v;page=0;render()}
  $('rail').append(b)
 }
 $('chips').replaceChildren()
 for(const k of ['type','use','cat','size','upper','search']){
  if(!$(k).value)continue
  const b=document.createElement('button')
  b.textContent=($(k).selectedOptions?.[0]?.dataset.original||(k==='size'?a+(upper?' от ':' '):k==='upper'?'до ':'')+$(k).value)+' ×'
  b.onclick=()=>{$(k).value='';page=0;render()}
  $('chips').append(b)
 }
 for(const k of ['tiles','compact','bulk'])$(k).classList.toggle('on',mode===k)
 $('favorites').textContent='♡ Избранное'+(liked.size?' '+liked.size:'')
 $('favorites').classList.toggle('on',onlyLiked)
 const shown=rows.slice(0,(page+1)*36)
 $('apply').textContent='Показать · '+rows.length
 $('total').textContent='Найдено · '+rows.length
 $('pager').textContent=shown.length+' из '+rows.length
 $('more').hidden=shown.length===rows.length
 $('more').textContent='Показать ещё · '+Math.min(36,rows.length-shown.length)
 const list=$('list')
 list.className=mode
 list.innerHTML=shown.map(x=>'<div class="piece"><a class="product" href="#product/'+x.id+'">'+photo(x)+
 (mode==='compact'?'<span>'+info(x)+'</span><span class="meta">'+esc(sizeText(x))+'</span>':
  mode==='bulk'?'<div class="bulkInfo">'+catalogCaption(x)+availabilityLabel(x)+'</div>':catalogCaption(x))+'</a>'+
 (mode==='bulk'?'<div class="pick"></div>':'<button class="heart" aria-label="Избранное" aria-pressed="'+liked.has(x.id)+'">'+(liked.has(x.id)?'♥':'♡')+'</button>')+'</div>').join('')||
 ((catalogRange==='#stock'||orderHash==='#order/stock')&&!demoStock&&!stockFresh?
 '<div><p>Данные о наличии временно недоступны. Можно посмотреть весь ассортимент или оставить заявку.</p><a class="primary" href="#catalog">Все изделия</a></div>':
 '<h2>Нет изделий</h2><p>'+(c==='68'?'Этот раздел пуст.':'Измените условия поиска или сбросьте фильтры.')+'</p><button id="reset">Показать всё</button>')
 list.querySelectorAll('.piece').forEach((el,i)=>{
  const x=shown[i],heart=el.querySelector('.heart'),pick=el.querySelector('.pick')
  const link=el.querySelector('.product')
  link.onclick=remember
  const alternate=DETAILS[x.id]?.gallery.find(file=>file!==PHOTOS[x.id])
  if(alternate&&PHOTOS[x.id]){
   const sample=link.querySelector('.sample')
   sample.onpointerenter=event=>{
    if(event.pointerType!=='mouse'||sample.querySelector('.alternate'))return
    const img=new Image()
    img.alt=''
    img.className='alternate'
    img.onload=()=>img.classList.add('ready')
    img.src='photos/'+alternate
    sample.append(img)
   }
  }
  if(heart)heart.onclick=()=>{liked.has(x.id)?liked.delete(x.id):liked.add(x.id);writePref('likes',[...liked]);render()}
  if(pick)orderPicker(pick,x)
 })
 if($('reset'))$('reset').onclick=reset
 batch()
}
function orderPicker(pick,x){
 const options=requestOnly(x)?[]:productOptions(x)
 const rows=selected.get(x.id)||[]
 if(!options.length){
  pick.innerHTML='<label><input type="checkbox"> Уточнить у менеджера</label><span class="askPrice">По запросу</span>'
  const ask=pick.querySelector('input')
  ask.checked=rows.length>0
  ask.onchange=()=>{
   if(ask.checked)selected.set(x.id,[{id:x.id,v:-1,n:0}])
   else selected.delete(x.id)
   batch()
  }
  return
 }
 const add=document.createElement('button')
 add.className='morePacks'
 add.textContent='Добавить вариант'
 pick.append(add)
 const lines=[]
 function update(){
  const chosen=lines.filter(line=>line.select.value)
  const used=new Set(chosen.map(line=>line.select.value))
  for(const {select,amount,remove} of lines){
   amount.disabled=!select.value
   remove.hidden=lines.length===1&&!select.value
   for(const option of select.options)option.disabled=!option.selected&&used.has(option.value)
  }
  add.hidden=lines.length!==chosen.length||used.size===options.length
 }
 function save(){
  const entries=lines.filter(line=>line.select.value).map(({select,amount})=>({
   id:x.id,v:select.value,n:amount.valueAsNumber
  }))
  if(entries.length)selected.set(x.id,entries)
  else selected.delete(x.id)
  batch()
 }
 function append(row){
  const line=document.createElement('div')
  line.className='packLine'
  line.innerHTML='<div class="quickChoice"></div>'+qty()+'<button class="removePack" aria-label="Удалить вариант">×</button><div class="packPrice" hidden></div>'
  const select=variantSelect(x.id,options,true)
  const amount=line.querySelector('input'),remove=line.querySelector('button')
  if(row){select.value=row.v;amount.value=row.n}
  const cost=line.querySelector('.packPrice')
  function showCost(){
   const n=amount.valueAsNumber
   cost.hidden=!select.value||!valid(n)
   if(cost.hidden){cost.replaceChildren();return}
   const row={id:x.id,v:select.value,n}
   const rate=price(row)
   const unit=rate?'<span>'+money(rate/100,'unit')+' × '+n+'</span>':''
   const subtotal=rate?money(cents({rate,n})):'По запросу'
   cost.innerHTML=unit+meterLabel(meters(row))+'<b>'+subtotal+'</b>'
  }
  showCost()
  showVariant(line.firstChild,x.id,select)
  pick.insertBefore(line,add)
  const entry={select,amount,remove}
  lines.push(entry)
  const discard=()=>{
   const index=lines.indexOf(entry)
   lines.splice(index,1)
   line.remove()
   if(!lines.length)append()
   update()
   save()
   lines[Math.min(index,lines.length-1)].select.focus()
  }
  remove.onclick=discard
  select.oninput=()=>{
   if(!select.value)return discard()
   showCost()
   update()
   save()
  }
  amount.oninput=()=>{showCost();save()}
  return select
 }
 add.onclick=()=>{
  const select=append()
  update()
  select.focus()
  select.scrollIntoView({block:"nearest"})
 }
 if(rows.length)rows.forEach(append)
 else append()
 update()
}
function batch(){
 $('bulkBar').hidden=mode!=='bulk'
 const entries=[...selected.values()].flat()
 const bad=entries.some(r=>r.v!==-1&&(!real(r)||!valid(r.n)||!valid(r.n+(cart.find(y=>y.id===r.id&&y.v===r.v)?.n||0))))
 const total=$('bulkTotal')
 total.hidden=!entries.length||bad
 total.innerHTML=total.hidden?'':amount(entries.map(r=>({...r,rate:price(r)})),true)
 $('send').disabled=!entries.length||bad
 $('send').textContent=bad?'Проверьте количество упаковок':'Добавить в корзину ('+entries.length+')'
}
$('send').onclick=()=>{
 for(const r of [...selected.values()].flat()){
  const row=cart.find(x=>x.id===r.id&&x.v===r.v)
  if(row)row.n+=r.n;else cart.push(r)
 }
 selected.clear();sync();render();basket()
}
$('more').onclick=()=>{page++;render()}
$('favorites').onclick=()=>{onlyLiked=!onlyLiked;page=0;render()}
$('bulk').onclick=()=>{
 if(!orderHash)location.hash=catalogRange?'#order/'+catalogRange.slice(1):'#order'
}
for(const k of ['tiles','compact'])$(k).onclick=()=>{
 mode=k
 writePref('view',k)
 if(orderHash)location.hash=orderHash==='#order'?'#catalog':'#'+orderHash.split('/')[1]
 else render()
}
function reset(){
 window.catalogCategories?.reset()
 filters.forEach(k=>$(k).value=k==='axis'?'Ширина':'')
 onlyLiked=false;page=0;$('sort').selectedIndex=0;render()
}
$('clear').onclick=reset
for(const k of [...filters,'sort'])$(k).oninput=()=>{page=0;render(k==='search')}
$('filtersBtn').onclick=()=>document.querySelector('aside').classList.add('open')
$('hideFilters').onclick=$('apply').onclick=()=>document.querySelector('aside').classList.remove('open')
function show(html){
 $('suggest').hidden=true
 modal.classList.remove('drawer','miniCart')
 $('body').innerHTML=html
 $('msg').textContent=''
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
$('close').onclick=()=>modal.close()
function sync(){
 $('basket').dataset.count=cart.length||''
 $('basket').textContent='Корзина · '+cart.length
 $('draft').hidden=!saved
 try{localStorage.setItem('lenta.v2',JSON.stringify({cart,saved}))}catch{}
}
function restorable(rows){
 return Array.isArray(rows)&&rows.every(r=>lookup.has(r?.id)&&(r.v===-1&&r.n===0||([0,1].includes(r.v)||real(r))&&!lookup.get(r.id).review&&valid(r.n)))&&new Set(rows.map(r=>r.id+':'+r.v)).size===rows.length
}
try{
 const data=JSON.parse(localStorage.getItem('lenta.v2'))
 if(data){
  if(restorable(data.cart))cart=data.cart
  if(data.saved&&Number.isSafeInteger(data.saved.number)&&restorable(data.saved.items)&&data.saved.items.length)saved=data.saved
  if(cart!==data.cart||saved!==data.saved)$('notice').textContent='Часть прошлого подбора устарела. Проверьте позиции заново.'
 }
}catch{}
// Только для ранее сохранённых черновиков с числовыми ключами.
const variants=['1 шт. в уп.','2 шт. в уп.']
function qty(value=1){return '<input aria-label="Количество упаковок" type="number" step="1" min="1" max="99999" value="'+value+'">'}
function valid(n){return Number.isInteger(n)&&n>=1&&n<=99999}
const error='Введите целое число упаковок от 1 до 99 999.'
function detail(x){
 show(photo(x)+'<small>'+esc(x.type)+'</small><h2>'+esc(title(x.name))+'</h2><p>Арт. '+esc(x.art)+' · Рис. '+esc(x.fig)+'<br>'+esc(sizeText(x))+'<br>GoodID '+esc(x.id)+'</p>'+
 '<details><summary>Исходные разделы · '+x.paths.length+'</summary>'+x.paths.map(p=>'<p>'+esc(p)+'</p>').join('')+'</details>'+
 (catalogRange==='#stock'?(demoStock?'':'<p>В наличии</p>'):requestOnly(x)?'<p>Под заказ</p>':x.review?'<p class="warn">Нужна сверка. Совпадают артикул, рисунок и размер. Код формы заказа '+esc(x.code||'неизвестен')+'.</p>':
 '<div id="previewPack"></div>')+
 '<p><a class="full" href="#product/'+x.id+'">Подробнее о товаре ↗</a></p><div class="actions"><button id="ask">'+(requestOnly(x)?'Добавить в заявку':'Задать вопрос')+'</button><button id="go">В корзину →</button></div>')
 modal.classList.add('drawer')
 const pack=$('previewPack'),options=productOptions(x)
 if(pack&&options.length){
  const select=variantSelect(x.id,options)
  pack.className='pick'
  pack.innerHTML='<div class="quickChoice"></div>'+qty()+'<button class="primary add">Добавить</button>'
  showVariant(pack.firstChild,x.id,select)
  pack.querySelector('button').onclick=()=>{
   if(!addOptions(x.id,[[select.value,pack.querySelector('input').valueAsNumber]]))$('msg').textContent=error
  }
 }else if(pack)pack.textContent='Уточнить у менеджера'
 $('ask').onclick=()=>addOptions(x.id,[[-1,0]])
 $('go').onclick=basket
}
$('basket').onclick=()=>location.hash==='#cart'?route():basket()
$('draft').onclick=draft
sync();render()

const collectionsByHash=new Map(
 Array.from(document.querySelectorAll('#landing a[href^="#catalog/"]'),link=>[link.hash,link.dataset])
)
function route(){
 const hash=location.hash
 $('orders').hidden=true; $('orders').replaceChildren()
 if(['#cart','#checkout','#quote','#done'].includes(hash.split('/')[0])){
  modal.close();$('body').replaceChildren()
  for(const k of ['landing','shop','item','suggest'])$(k).hidden=true
  $('orders').hidden=false
  window.scrollTo(0,0)
  orderRoute()
  return
 }
 const collection=collectionsByHash.get(hash)
 const shop=hash==='#catalog'||isOrder(hash)||!!collection||!!ranges[hash]
 const product=lookup.get(hash.split('#product/')[1])
 const returning=!$('item').hidden
 $('item').hidden=!product
 if(modal.open)modal.close()
 if(product){
  if(!$('shop').hidden)catalogY=scrollY
  $('shop').hidden=$('landing').hidden=$('suggest').hidden=true
  productPage(product)
  window.scrollTo(0,0)
  return
 }
 const enteringFromList=!$('shop').hidden
 $('landing').hidden=shop
 $('shop').hidden=!shop
 document.title=shop?'Лента · Каталог':'Лента · Текстильная фабрика'
 const previousOrder=orderHash
 orderHash=isOrder(hash)?hash:''
 if(previousOrder&&!orderHash)mode=readPref('view','tiles')
 if(orderHash){
  setRange('')
  mode='bulk'
  document.querySelector('aside').classList.remove('open')
  if(!returning||previousOrder!==orderHash)page=0
  if(previousOrder||enteringFromList)render()
  else reset()
  $('suggest').hidden=true
  if(!previousOrder&&hash==='#order')$('search').focus()
 }else if(!shop){
  setRange('')
  document.querySelector('aside').classList.remove('open')
  reset()
  $('suggest').hidden=true
 }else if(ranges[hash]&&(!returning||catalogRange!==hash)){
  setRange(hash)
  mode=readPref('view','tiles')
  if(previousOrder){page=0;render()}
  else reset()
 }else if(!ranges[hash]&&(catalogRange||previousOrder)){
  setRange('')
  render()
 }
 if(collection&&!returning)selectCollection(collection.type,collection.use,collection.category)
 const target=shop?null:document.getElementById(hash.slice(1))
 if(returning&&shop)window.scrollTo(0,catalogY)
 else if(target)target.scrollIntoView()
 else window.scrollTo(0,0)
}
window.addEventListener('hashchange',route)
route()
function selectCollection(type='',use='',category=''){
 reset()
 $('type').value=type
 $('use').value=use
 $('cat').value=category
 render()
}
function browse(type,use,category){
 selectCollection(type,use,category)
 location.hash='catalog'
 route()
}
function choices(use=false){
 show('<h2>'+(use?'По назначению':'Все типы изделий')+'</h2><div id="types"></div>')
 for(const {value} of $(use?'use':'type').options){
  const btn=document.createElement('button')
  btn.textContent=value||'Все изделия'
  btn.onclick=()=>{modal.close();use?browse('',value):browse(value)}
  $('types').append(btn)
 }
}
$('all').onclick=()=>choices()
$('allUses').onclick=()=>choices(true)
$('likes').onclick=()=>{browse();if(!onlyLiked)$('favorites').click()}
function materials(){
 show('<h2>Цвета и материалы</h2><input id="fabric" type="search" aria-label="Цвет или состав" placeholder="Например, голубой или ПЭ"><div id="types"></div>')
 const input=$('fabric')
 function update(){
  $('types').replaceChildren()
  const term=norm(input.value.trim())
  for(const x of DATA){
   const d=DETAILS[x.id]
   if(!d)continue
   const color=Object.values(d.variants||{}).find(v=>v.ColorName&&matchesLabel(v.ColorName,term))
   if(!color&&!matchesLabel(d.material||'',term))continue
   const b=document.createElement('button')
   b.textContent=[x.art,d.material,color?.ColorName].filter(Boolean).join(' · ')
   b.onclick=()=>{modal.close();location.hash='product/'+x.id}
   $('types').append(b)
  }
  if(!$('types').childElementCount)$('types').textContent='Нет совпадений'
 }
 input.oninput=update
 update()
 input.focus()
}
const links=[...$('links').children]
;[()=>choices(),()=>choices(true)].forEach((fn,i)=>links[i].onclick=fn)
$('menu').onclick=()=>{
 show('<h2>Меню</h2><div id="types"></div>')
 for(const link of links){
  const button=document.createElement('button')
  button.textContent=link.textContent
  button.onclick=()=>{modal.close();link.click()}
  $('types').append(button)
 }
}
$('search').addEventListener('input',()=>{
 if(!ranges[location.hash]&&!isOrder(location.hash)&&location.hash!=='#catalog')location.hash='catalog'
 window.scrollTo(0,0)
})
