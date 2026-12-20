let catalogY=0
const real=r=>typeof r.v==='string'?DETAILS[r.id]?.variants[r.v]:null
const packLabel=v=>[v.pack,'рис. '+v.Figure,'сорт '+v.Sort,v.ArtCode].join(' · ')
const labelVariant=v=>(v.ColorName||v.ColorID)+' · '+packLabel(v)
const colorSample=v=>'<i style="background:'+(/^[0-9a-f]{6}$/i.test(v.ColorHex)?'#'+v.ColorHex:'transparent')+'"></i>'
const variantText=r=>real(r)?labelVariant(real(r)):variants[r.v]
const productOptions=x=>x.review?[]:Object.entries(DETAILS[x.id]?.variants||{})

// Один ключ варианта для каталога, быстрого заказа и корзины.
function variantSelect(id,options,placeholder=false){
 const select=document.createElement('select')
 select.setAttribute('aria-label','Цвет и фасовка')
 if(placeholder)select.add(new Option('Цвет и фасовка',''))
 for(const [key,v] of options){
  const rate=price({id,v:key})
  const option=new Option(labelVariant(v)+' · '+(rate?currencyText(rate/10000):'По запросу'),key)
  if(rate){
   option.dataset.byn=rate/10000
   option.dataset.variantLabel=labelVariant(v)
  }
  select.add(option)
 }
 return select
}

// В закрытом поле показываем цвет и фасовку, в списке — все реквизиты.
function showVariant(line,id,select){
 const label=document.createElement('span')
 label.className='quickLabel'
 label.setAttribute('aria-hidden','true')
 line.append(label,select)
 const update=()=>{
  const v=DETAILS[id].variants[select.value]
  label.innerHTML=v?colorSample(v)+'<span>'+esc(v.ColorName||v.ColorID)+' · '+esc(v.pack)+'</span>':'<span>Цвет и фасовка</span>'
 }
 select.addEventListener('input',update)
 update()
}

// В карточке и в избранном объединяем только одинаковые варианты одного GoodID.
function addOptions(id,entries){
 const find=v=>cart.find(r=>r.id===id&&r.v===v)
 if(!entries.length||entries.some(([v,n])=>v!==-1&&(!valid(n)||!valid(n+(find(v)?.n||0)))))return false
 for(const [v,n] of entries){
  const row=find(v)
  if(!row)cart.push({id,v,n})
  else if(v!==-1)row.n+=n
 }
 sync();modal.close()
 return true
}
function toggleLike(id){
 liked.has(id)?liked.delete(id):liked.add(id)
 writePref('likes',[...liked])
 if($('like')&&location.hash==='#product/'+id)$('like').setAttribute('aria-pressed',liked.has(id))
 render()
 if(location.hash==='#cart/favorites')window.showFavorites()
}
function productPage(x){
 const id=x.id,d=DETAILS[id],options=catalogRange==='#custom'&&!inStock.has(id)?[]:productOptions(x)
 document.title=title(x.name)+' · '+x.art+' — Лента'
 const files=[...new Set([PHOTOS[id],...(d?.gallery||[])].filter(Boolean))]
 const previous=readPref('viewed',[]).filter(i=>i!==id&&lookup.has(i))
 writePref('viewed',[id,...previous].slice(0,12))
 const related=DATA.filter(y=>y.id!==id&&y.type===x.type&&PHOTOS[y.id]).sort((a,b)=>Number(b.size===x.size)-Number(a.size===x.size))
 const extra=DATA.filter(y=>y.type!==x.type&&PHOTOS[y.id]&&y.uses.some(u=>x.uses.includes(u)))
 const strip=(name,rows)=>rows.length?'<h2>'+name+'</h2><div class="strip">'+rows.slice(0,4).map(y=>'<a href="#product/'+y.id+'">'+photo(y)+info(y)+'</a>').join('')+'</div>':''
 const foldout=(name,value)=>value?'<details><summary>'+name+'</summary><p>'+esc(value)+'</p></details>':''
 $('item').innerHTML=`<div class="crumb"><a href="#home">Главная</a>　/　<a href="${catalogRange||'#catalog'}">${rangeTitles[catalogRange]||'Каталог'}</a>　/　<button id="family">${esc(x.type)}</button></div>
 <div class="spread"><div class="gallery">${files.length?`<div class="gallery-photo"><button id="enlarge" aria-label="Увеличить"><img id="big" src="photos/${files[0]}" alt="${esc(title(x.name)).replaceAll('"','&quot;')}"></button>
 ${files.length>1?'<button class="gallery-step prev" aria-label="Назад">‹</button><button class="gallery-step next" aria-label="Вперёд">›</button>':''}</div><div class="thumbs">${files.map((f,i)=>'<button aria-label="Фото '+(i+1)+'"><img alt="" src="photos/'+f+'"></button>').join('')}</div>`:'Фотография пока недоступна'}</div>
 <div class="buy">
 <h1>${esc(title(x.name))}</h1>
 <p class="product-size">${esc(sizeText(x))}</p>
 <div id="price" aria-live="polite">Цена по запросу</div>
 <p class="product-code">Арт. ${esc(x.art)}　·　Рис. ${esc(x.fig)}</p>
 <div id="options"></div>
 <div class="orderline"><button class="primary" id="put"></button><button id="like" aria-label="Избранное"></button></div>
 <div class="product-links"><button id="multi" hidden>Заказать несколько вариантов</button><button id="viewCart">Корзина ↗</button></div>
 <p id="feedback" role="status"></p>
 ${foldout('Описание',d?.desc)}${d?.desc==='Разрывная нагрузка (не менее) 1500Н (1500кг)'?'<p class="warn">Значения нагрузки в данных фабрики не согласуются. Уточните их перед заказом.</p>':''}${foldout('Характеристики',[d?.material&&'Состав: '+d.material,x.size,'Артикул: '+x.art,'Рисунок: '+x.fig].filter(Boolean).join(' · '))}
 ${foldout('Применение',x.uses.join(', '))}
 <p class="product-note">${x.review?'Требуется сверка похожих карточек. '+esc(x.code||''):d?'Данные сайта от '+d.date+'. Наличие и цену подтвердит менеджер.':'Подробные данные ещё не загружены.'} Черновик без отправки.</p>
 <p><a target="_blank" rel="noopener" href="https://www.lentabel.by/Shop/OneGood?GoodID=${id}">Карточка фабрики ↗</a></p></div></div>
 ${strip('Похожие изделия',related)}${strip('Для тех же задач',extra)}${strip('Недавно смотрели',previous.map(i=>lookup.get(i)))}`
 $('family').onclick=()=>browse(x.type)
 $('like').setAttribute('aria-pressed',liked.has(id))
 $('like').onclick=()=>toggleLike(id)
 if(files.length){
  let current=0
  function select(i){
   current=(i+files.length)%files.length
   $('big').src='photos/'+files[current]
   if($('zoom'))$('zoom').src=$('big').src
   document.querySelectorAll('.thumbs button').forEach((btn,j)=>{btn.classList.toggle('chosen',current===j);btn.onclick=()=>select(j)})
  }
  function swipe(el){
   let start
   el.ontouchstart=e=>start=e.touches[0].clientX
   el.ontouchend=e=>{const delta=start-e.changedTouches[0].clientX;if(Math.abs(delta)>45)select(current+Math.sign(delta))}
  }
  select(0);swipe($('big'))
  if(files.length>1){
   document.querySelector('.gallery-step.prev').onclick=()=>select(current-1)
   document.querySelector('.gallery-step.next').onclick=()=>select(current+1)
  }
  $('enlarge').onclick=()=>{
   show('<img id="zoom" src="photos/'+files[current]+'" alt="Увеличенная фотография"><button id="left">← Назад</button> <button id="right">Вперёд →</button>')
   select(current);swipe($('zoom'))
   $('left').onclick=()=>select(current-1);$('right').onclick=()=>select(current+1)
  }
 }
 $('viewCart').onclick=openCart
 $('put').textContent='Добавить в заявку'
 $('put').onclick=()=>addOptions(id,[[-1,0]])
 if(!options.length)return
 const colors=[...new Map(options.map(([,v])=>[v.ColorID,v])).values()]
 $('multi').hidden=options.length<2
 $('options').innerHTML=`<div id="single">
 <div class="color-heading"><span id="color"></span><button id="findTone" aria-expanded="false" aria-controls="tone">Найти цвет</button></div>
 <input id="tone" hidden type="search" placeholder="Название или код цвета" aria-label="Найти цвет">
 <div class="swatches" role="group" aria-labelledby="color"></div><p id="toneNote" hidden>Нет совпадений. Введите другой код или название.</p>
 <div class="pack-heading">Фасовка</div><div id="pack" role="group" aria-label="Фасовка и рисунок"></div>
 <div class="quantity-row"><label for="units">Количество упаковок</label><div class="stepper">
 <button aria-label="Уменьшить">−</button><input id="units" type="number" min="1" max="99999" value="1"><button aria-label="Увеличить">+</button>
 </div></div></div><div id="matrix" hidden></div>`
 $('findTone').onclick=()=>{
  const field=$('tone')
  field.hidden=!field.hidden
  $('findTone').setAttribute('aria-expanded',!field.hidden)
  if(field.hidden){field.value='';field.oninput()}else field.focus()
 }
 const units=$('units')
 units.previousElementSibling.onclick=()=>units.stepDown()
 units.nextElementSibling.onclick=()=>units.stepUp()
 const matrix=$('matrix')
 matrix.innerHTML=options.map(([,v])=>'<label>'+colorSample(v)+'<span>'+esc(labelVariant(v))+'</span>'+qty(0)+'</label>').join('')
 matrix.querySelectorAll('input').forEach(el=>el.min=0)
 function matrixPrice(){
  const rows=Array.from(matrix.querySelectorAll('input'),(el,i)=>({n:el.valueAsNumber,rate:price({id,v:options[i][0]})})).filter(r=>valid(r.n))
  $('price').innerHTML=rows.some(r=>!r.rate)?'Цена по запросу':'Итого · '+money(rows.reduce((sum,r)=>sum+cents(r),0))
 }
 matrix.oninput=matrixPrice
 $('multi').onclick=()=>{
  matrix.hidden=!matrix.hidden
  $('single').hidden=!matrix.hidden
  if(matrix.hidden)showPrice();else matrixPrice()
  $('multi').textContent=matrix.hidden?'Заказать несколько вариантов':'← Один вариант'
  $('feedback').textContent=''
 }
 const box=document.querySelector('.swatches')
 const pack=$('pack')
 let key=document.querySelector('#list .piece:has([data-good-id="'+id+'"]) .quickChoice select')?.value
 function showPrice(){
  const rate=price({id,v:key})
  $('price').innerHTML=rate?money(rate/100,'unit')+' <small>/ упаковка</small>':'Цена по запросу'
 }
 function choosePack(value){
  key=value
  for(const btn of pack.children)btn.setAttribute('aria-pressed',btn.value===key)
  $('feedback').textContent=''
  showPrice()
 }
 function chooseColor(color){
  const previous=d.variants[key]
  $('color').textContent='Цвет — '+(color.ColorName||color.ColorID)
  for(const btn of box.children)btn.setAttribute('aria-pressed',btn.value===color.ColorID)
  const choices=options.filter(([,v])=>v.ColorID===color.ColorID)
  pack.replaceChildren()
  for(const [value,v] of choices){
   const button=document.createElement('button')
   button.value=value
   button.textContent=choices.filter(([,other])=>other.pack===v.pack).length>1?packLabel(v):v.pack
   button.title=packLabel(v)
   button.onclick=()=>choosePack(value)
   pack.append(button)
  }
  const match=choices.find(([value])=>value===key)||choices.find(([,v])=>v.pack===previous?.pack)
  choosePack((match||choices[0])[0])
 }
 for(const v of colors){
  const button=document.createElement('button')
  button.title=v.ColorName||v.ColorID
  button.setAttribute('aria-label',button.title)
  button.value=v.ColorID
  button.innerHTML=colorSample(v)
  if(!v.ColorHex)button.firstChild.textContent=v.ColorID
  button.onclick=()=>chooseColor(v)
  box.append(button)
 }
 $('tone').oninput=()=>{
  const q=norm($('tone').value)
  ;[...box.children].forEach((el,i)=>el.hidden=!matchesLabel(colors[i].ColorName+' '+colors[i].ColorID,q))
  $('toneNote').hidden=!!box.querySelector('button:not([hidden])')
 }
 chooseColor(d.variants[key]||colors[0])
 $('put').textContent='Добавить в корзину'
 $('put').onclick=()=>{
  const entries=matrix.hidden?[[key,units.valueAsNumber]]:Array.from(matrix.querySelectorAll('input'),(el,i)=>[options[i][0],el.valueAsNumber]).filter(([,n])=>n!==0)
  $('feedback').textContent=addOptions(id,entries)?'В корзине':error
 }
}
