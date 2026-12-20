const lastVariant=new Map()
function paletteTrigger(x,bulk){
 const button=document.createElement('button')
 button.className='paletteTrigger'
 button.setAttribute('aria-haspopup','dialog')
 button.setAttribute('aria-label','Цвет и фасовка')
 const colors=[...new Map(productOptions(x).map(([,v])=>[v.ColorID,v])).values()]
 button.innerHTML='<span class="dots">'+colors.slice(0,4).map(colorSample).join('')+'</span><span>Цвет и фасовка</span><span class="count">'+(colors.length>4?'+'+(colors.length-4):'')+'</span>'
 button.onclick=()=>openPalette(x,bulk)
 return button
}
function openPalette(x,bulk){
 const id=x.id,options=productOptions(x),variants=DETAILS[id].variants
 const colors=[...new Map(options.map(([,v])=>[v.ColorID,v])).values()]
 const file=PHOTOS[id]||DETAILS[id].gallery?.[0]
 const dialog=document.createElement('dialog')
 dialog.id='palettePanel'
 dialog.setAttribute('aria-labelledby','palTitle')
 dialog.innerHTML=`
 <div class="pTop"><div><h2 id="palTitle">${esc(title(x.name))}</h2><a href="#product/${id}">Арт. ${esc(x.art)} · Рис. ${esc(x.fig)} ↗</a></div>
 <button aria-label="Закрыть" class="pClose" autofocus>×</button></div>
 <div class="pScroll">
 ${file?'<div class="pImage"><img alt="" src="photos/'+file+'"><div class="pFilter"></div></div><div class="pNote"></div>':''}
 <div class="pCaption"><b class="pColor"></b><button class="pSearch" aria-expanded="false">Найти цвет</button></div>
 <input type="search" hidden placeholder="Название или код цвета" aria-label="Найти цвет">
 <div class="swatches" role="group" aria-label="Цвет"></div>
 <p hidden class="noColors">Нет совпадений</p>
 <div class="pCaption"><b>Фасовка</b>${bulk?'<span>Количество упаковок</span>':''}</div>
 <div class="packOptions"></div>
 <div class="pSelected"></div>
 </div>
 <div class="pBottom"><div role="status" class="pTotal"></div><button class="primary pAdd">Добавить в корзину</button></div>`
 document.body.append(dialog)
 const el=s=>dialog.querySelector(s)
 const box=el('.swatches'),confirm=el('.pAdd'),search=el('input[type=search]'),quantities=new Map()
 let key=lastVariant.get(id)||options[0][0],color=variants[key],units=1
 const name=v=>v.ColorName||v.ColorID
 const cost=k=>price({id,v:k})?money(price({id,v:k})/100,'unit'):'По запросу'
 const entries=()=>bulk?[...quantities].filter(([,n])=>n!==0):[[key,units]]
 function totals(){
  const rows=entries().map(([v,n])=>({id,v,n,rate:price({id,v})}))
  const bad=rows.some(r=>!valid(r.n)||!valid(r.n+(cart.find(a=>a.id===id&&a.v===r.v)?.n||0)))
  confirm.disabled=bad||!rows.length
  el('.pTotal').innerHTML=bad?error:rows.length?amount(rows,true):'Выберите цвет и укажите количество упаковок'
  for(const btn of box.children){
   const active=options.some(([k,v])=>v.ColorID===btn.value&&quantities.get(k)>0)
   btn.classList.toggle('picked',active)
   btn.setAttribute('aria-pressed',btn.value===color.ColorID)
  }
  if(!bulk)return
  const summary=el('.pSelected')
  summary.replaceChildren()
  for(const r of rows){
   const v=variants[r.v],btn=document.createElement('button')
   btn.innerHTML=colorSample(v)+'<span>'+esc(name(v))+'</span><span>'+esc(v.pack)+' × '+(r.n||0)+'</span>'
   btn.onclick=()=>{key=r.v;choose(v);el('.pCaption').scrollIntoView({block:'nearest'})}
   summary.append(btn)
  }
 }
 function stepper(k){
  const node=document.createElement('div')
  node.className='stepper'
  node.innerHTML='<button aria-label="Уменьшить">−</button><input type="number" inputmode="numeric" min="'+(bulk?0:1)+'" max="99999"><button aria-label="Увеличить">+</button>'
  const input=node.children[1]
  input.setAttribute('aria-label','Количество упаковок · '+name(variants[k])+' · '+variants[k].pack)
  input.value=bulk?quantities.get(k)??0:units
  input.oninput=()=>{
   if(bulk)quantities.set(k,input.valueAsNumber)
   else units=input.valueAsNumber
   totals()
  }
  node.firstChild.onclick=()=>{input.stepDown();input.oninput()}
  node.lastChild.onclick=()=>{input.stepUp();input.oninput()}
  input.onfocus=()=>input.select()
  return node
 }
 function choose(v){
  const prev=variants[key]
  color=v
  const packs=options.filter(([,a])=>a.ColorID===v.ColorID)
  key=(packs.find(([k])=>k===key)||packs.find(([,a])=>a.pack===prev.pack)||packs[0])[0]
  el('.pColor').textContent=name(v)
  if(file){
   const tint=ribbonProfiles[file]&&colors.length>1&&/^[0-9a-f]{6}$/i.test(v.ColorHex)
   el('.pFilter').innerHTML=tint?ribbonFilter(ribbonProfiles[file],v.ColorHex).replace('id="ribbonTint"','id="panelTint"'):''
   el('.pImage img').style.filter=tint?'url(#panelTint)':''
   el('.pNote').textContent=tint?'Цвет ориентировочный':'Фото фабрики'
  }
  const area=el('.packOptions')
  area.replaceChildren()
  for(const [k,a] of packs){
   const row=document.createElement(bulk?'div':'button')
   row.className='pRow'
   const same=packs.filter(([,o])=>o.pack===a.pack).length>1
   row.innerHTML='<span>'+esc(same?packLabel(a):a.pack)+'</span><span>'+cost(k)+'</span>'
   if(bulk)row.append(stepper(k))
   else{
    row.setAttribute('aria-pressed',k===key)
    row.onclick=()=>{key=k;for(const b of area.querySelectorAll('button.pRow'))b.setAttribute('aria-pressed',row===b);totals()}
   }
   area.append(row)
  }
  if(!bulk){
   const line=document.createElement('div')
   line.className='pRow'
   line.innerHTML='<span>Количество упаковок</span>'
   line.append(stepper(key))
   area.append(line)
  }
  totals()
 }
 for(const v of colors){
  const btn=document.createElement('button')
  btn.value=v.ColorID
  btn.title=name(v)
  btn.setAttribute('aria-label',name(v))
  btn.innerHTML=colorSample(v)
  if(!v.ColorHex)btn.firstChild.textContent=v.ColorID
  btn.onclick=()=>choose(v)
  box.append(btn)
 }
 search.oninput=()=>{
  Array.from(box.children).forEach((btn,i)=>btn.hidden=!matchesLabel(name(colors[i])+' '+colors[i].ColorID,norm(search.value.trim())))
  el('.noColors').hidden=!!box.querySelector('button:not([hidden])')
 }
 el('.pSearch').onclick=()=>{
  search.hidden=!search.hidden
  el('.pSearch').setAttribute('aria-expanded',!search.hidden)
  if(search.hidden){search.value='';search.oninput()}else search.focus()
 }
 confirm.onclick=()=>{
  if(!addOptions(id,entries()))return
  lastVariant.set(id,key)
  dialog.close()
  openCart()
 }
 el('.pClose').onclick=()=>dialog.close()
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX<dialog.getBoundingClientRect().left)dialog.close()}
 const exit=()=>dialog.close()
 window.addEventListener('hashchange',exit)
 dialog.onclose=()=>{window.removeEventListener('hashchange',exit);dialog.remove()}
 choose(color)
 dialog.showModal()
}
