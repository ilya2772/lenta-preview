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
// Profiles apply only to reviewed main shots. Other angles and mixed patterns stay original.
const ribbonProfiles={
 '0ba69333eff4f6b4.jpg':'blue',
 '33486c500cfd635a.jpg':'blue',
 '26db46decf5b3bbf.jpg':'blue',
 'db1ab0ac31a79071.jpg':'blue',
 'dfd9463f2e95de8c.jpg':'blue',
 '98af32c62792da05.jpg':'blue',
 '5f201899f8719bb3.jpg':'blue',
 'bec912d9d80b007c.jpg':'blue',
 '96691dcc55cd2387.jpg':'blue',
 'ff1d2ca6017155ab.jpg':'blue',
 '8e6797fd0d3175d6.jpg':'blue',
 '5772a1b3c7d88566.jpg':'blue',
 '99a24f43b6a97f5d.jpg':'blue',
 '0507fdfb5e281ad5.jpg':'blue',
 'a2f2475866f3932c.jpg':'blue',
 '70c88e7faf6f5d56.jpg':'blue',
 '9daafc2ff0e095cf.jpg':'blue',
 '519ccbf7589195f5.jpg':'blue',
 '46af09d75d906fef.jpg':'blue',
 '6c9afcf866e3d7ce.jpg':'red',
 'a87f3e6e3998869f.jpg':'red',
 'f68ee6a2ef1da8ee.jpg':'red',
 'd0ec5250be90baf8.jpg':'red',
 '0eaf8274178c756f.jpg':'red',
 'df9ff9aee2fa1b70.jpg':'red',
 '0709e46c36eeeb51.jpg':'red',
 '7030b4b90843ebc9.jpg':'red',
 '80437bb1d6a8d7bb.jpg':'red',
 'f9ec35850874b777.jpg':'red',
 'd4212919c1425dc4.jpg':'red',
 'd00c72c580b8d13a.jpg':'red',
 '17127f3aa9306739.jpg':'red',
 'd4f31b3f26f5739a.jpg':'pink',
 'abda4ad088607e6a.jpg':'pink',
 '5c649cf4143addc3.jpg':'pink',
 'd855e9b4f89cff1f.jpg':'pink',
 '8f827088f636e69e.jpg':'pink',
 '37d6948b8efd15ac.jpg':'pink',
 '3ac5721a867738bd.jpg':'pink',
 '69f47cae8484da33.jpg':'pink',
 '37bbfb08482af0e1.jpg':'green',
 '94a9e7d90b220233.jpg':'green',
 '106edbcb3e0a070e.jpg':'green',
 'bd40c7aebbc53f4b.jpg':'green',
 '2fb1eea8afda8a45.jpg':'green',
 'fbc5aa8be34090ee.jpg':'green',
 '8758e7e271547c6d.jpg':'green',
 'ece8889c7546e319.jpg':'green',
 'fb98e1c5f889da8b.jpg':'green',
 'b2840a98850c74ee.jpg':'green',
 'fcd10975442e595e.jpg':'green',
 'd69967cf51d90ed0.jpg':'green',
 'e762c7400a390d45.jpg':'gold',
 '0bac37ab6ec7c9fe.jpg':'gold',
 '10d969230c79cad7.jpg':'gold',
 'da3cbde262fec74c.jpg':'gold',
 '1a5a8a3958a348d2.jpg':'gold',
 'f2d5f8c2b5253d04.jpg':'gold',
 'c3dd24f159004849.jpg':'gold',
 '253795ee56969ffc.jpg':'gold',
 '3084a181cccfa50d.jpg':'gold',
 '22661f5e3356c6b5.jpg':'gold',
 '8914d85fcb60ae15.jpg':'gold',
 'a0dcfa950ae2427b.jpg':'gold',
 '640554f15c92bc50.jpg':'dark',
 'b9d9312163237a42.jpg':'dark',
 '73645d44857bb4f0.jpg':'dark',
 '95d83befe23d0cdc.jpg':'dark',
 '2fdbbddd681efb99.jpg':'dark',
 '9135399a1b054f11.jpg':'dark',
 '4311f903434dad3b.jpg':'dark',
 '1a60bf9f29a08176.jpg':'dark',
 '4cdc3ca3624bb9fc.jpg':'dark',
 '9725ac2dc8b871fc.jpg':'dark',
 '273a89e0697fe9a1.jpg':'dark',
 '8ea676ea558aa531.jpg':'dark',
 'e56155d071fdd7aa.jpg':'dark',
 'decdf068b5f8e17b.jpg':'dark',
 '64e87c5851dec4c4.jpg':'dark',
 '0a2a5267e9703405.jpg':'dark',
 'e11822e9de7966cb.jpg':'dark',
 '753a1a0371b673e0.jpg':'dark',
 '32d71063f9282ae4.jpg':'dark',
 'd779757f12eb0e60.jpg':'dark',
 'f71d9a4e8a0c86db.jpg':'dark',
 'ef86f402521e6523.jpg':'dark',
 '41ae44787da75a49.jpg':'dark',
 '2e26cf473a9763d2.jpg':'dark',
 '7e114751060cc51e.jpg':'dark',
 '7221c720c6d2b03a.jpg':'dark',
 '7cb23fd30a5842ea.jpg':'dark',
 '5e9af0ee0a7bd225.jpg':'dark',
 'a18a7f52bbd88f05.jpg':'dark',
 '11e25167d20c9c16.jpg':'dark',
 '7502cdfdffdec05e.jpg':'dark',
 '741dff02a9f283a2.jpg':'dark',
 'becabea6c7843cee.jpg':'dark',
 'abc8990b3db0b833.jpg':'dark',
 '01abdb811acdbddf.jpg':'dark',
 '3e095f2504dfd11a.jpg':'dark',
 '92d7b3f1ebc5307f.jpg':'dark',
 '59e155cd0ac73ac1.jpg':'mid',
 '3d998f18bca8c01f.jpg':'mid',
 '5cbba4c0efbd0de4.jpg':'mid',
 '4ad3b7a8a40017e1.jpg':'mid',
 '5ecae0578f945d05.jpg':'mid',
 '8572570c6bf0fb3b.jpg':'mid',
 '3df1522f06df514b.jpg':'mid',
 '2767a95f4971493e.jpg':'mid',
 '1b4b59f06aa4d3bf.jpg':'mid',
 '68eb218aa93457b8.jpg':'mid',
 '8eb2b185fbf6c276.jpg':'mid',
 '7fc9b04cd9b129e1.jpg':'mid',
 '6d18f04fbcd2bbcd.jpg':'mid',
 '558aa004edb4a972.jpg':'mid',
 'ea90c853c070b1a0.jpg':'mid',
 '678e3b46f92fd954.jpg':'mid',
 '484acf3da7e8b8cd.jpg':'mid',
 'a1a57e0c0a1d98df.jpg':'mid',
 '6e3bfebe92651a22.jpg':'mid',
 '169b00a8c17c33b9.jpg':'light',
 '0140064edd0575ab.jpg':'light',
 'd201f81c4363d87c.jpg':'light',
 'f1da3bdfdac3e702.jpg':'light',
 '9fee6d7e83578d3f.jpg':'light',
 '68bfee36f21b1539.jpg':'light',
 'd874ad3d598b1943.jpg':'light'
}
function ribbonFilter(profile,hex){
 // Channel differences isolate dyed threads from neutral spools and backgrounds.
 // For neutral fabrics use a brightness cutoff instead.
 const [mask,base]={
  blue:['-5 0 5 0 -.36',.44],
  red:['5 -5 0 0 -.34',.39],
  pink:['2.5 -5 2.5 0 -.16',.58],
  green:['-1 5 -4 0 -.23',.55],
  gold:['2 2 -4 0 -.24',.64],
  dark:['-1 -2 -1 0 2.12',.19],
  mid:['-1 -2 -1 0 2.93',.43],
  light:['-2 -4 -2 0 7.55',.77]
 }[profile]
 const rows=hex.match(/../g).map(pair=>{
  const target=.045+.86*parseInt(pair,16)/255
  const slope=.42+.52*target
  return [.25*slope,.55*slope,.2*slope,0,target-slope*base].join(' ')
 })
 return `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
 <filter id="ribbonTint" color-interpolation-filters="sRGB">
 <feColorMatrix values="${rows.join(' ')} ${mask}"/>
 <feComposite in2="SourceGraphic" operator="atop"/>
 </filter></svg>`
}
function productPage(x){
 const id=x.id,d=DETAILS[id],options=requestOnly(x)?[]:productOptions(x)
 document.title=title(x.name)+' · '+x.art+' — Лента'
 const files=[...new Set([PHOTOS[id],...(d?.gallery||[])].filter(Boolean))]
 const previous=readPref('viewed',[]).filter(i=>i!==id&&lookup.has(i))
 writePref('viewed',[id,...previous].slice(0,12))
 const related=DATA.filter(y=>y.id!==id&&y.type===x.type&&PHOTOS[y.id]).sort((a,b)=>Number(b.size===x.size)-Number(a.size===x.size))
 const extra=DATA.filter(y=>y.type!==x.type&&PHOTOS[y.id]&&y.uses.some(u=>x.uses.includes(u)))
 const strip=(name,rows)=>rows.length?'<h2>'+name+'</h2><div class="strip">'+rows.slice(0,4).map(y=>'<a href="#product/'+y.id+'">'+photo(y)+info(y)+'</a>').join('')+'</div>':''
 const foldout=(name,value)=>value?'<details><summary>'+name+'</summary><p>'+esc(value)+'</p></details>':''
 $('item').innerHTML=`<div class="crumb"><a href="#home">Главная</a>　/　<a href="${orderHash||catalogRange||'#catalog'}">${orderHash?'Для оптовиков':rangeTitles[catalogRange]||'Каталог'}</a>　/　<button id="family">${esc(x.type)}</button></div>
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
 let previewColor
 if(files.length){
  let current=0,preview=false
  const profile=ribbonProfiles[files[0]]
  const note=document.createElement('div')
  note.className='photo-note'
  note.hidden=true
  note.innerHTML='<span>Цвет ориентировочный</span> <button>Фото фабрики</button>'
  document.querySelector('.gallery-photo').after(note)
  const filter=document.createElement('div')
  note.append(filter)
  const toggle=note.querySelector('button')
  toggle.onclick=()=>{preview=!preview||current!==0;select(0)}
  if(profile)previewColor=color=>{
   preview=color.ColorName!=='NA'&&/^[0-9a-f]{6}$/i.test(color.ColorHex)
   filter.innerHTML=preview?ribbonFilter(profile,color.ColorHex):''
   select(0)
  }
  function select(i){
   current=(i+files.length)%files.length
   $('big').src='photos/'+files[current]
   const tinted=preview&&current===0
   note.hidden=!filter.firstChild
   note.firstChild.textContent=tinted?'Цвет ориентировочный':'Фото фабрики'
   toggle.textContent=tinted?'Фото фабрики':'Показать выбранный цвет'
   $('big').style.filter=tinted?'url(#ribbonTint)':''
   if(modal.open&&$('zoom')){
    $('zoom').src=$('big').src
    $('zoom').style.filter=$('big').style.filter
    $('zoomNote').hidden=!tinted
   }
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
   show('<img id="zoom" src="photos/'+files[current]+'" alt="Увеличенная фотография"><div class="photo-note" id="zoomNote">Цвет ориентировочный</div><button id="left">← Назад</button> <button id="right">Вперёд →</button>')
   select(current);swipe($('zoom'))
   $('left').onclick=()=>select(current-1);$('right').onclick=()=>select(current+1)
  }
 }
 $('viewCart').onclick=openCart
 $('put').textContent='Добавить в заявку'
 $('put').onclick=()=>{if(addOptions(id,[[-1,0]]))openCart()}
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
  if(colors.length>1)previewColor?.(color)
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
  if(addOptions(id,entries))openCart()
  else $('feedback').textContent=error
 }
}
