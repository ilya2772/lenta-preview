// Display translations never become filter values, article numbers or order data.
const localePicker=$('language')
const sources=new WeakMap()
const attributes=['title','aria-label','placeholder','alt']
const phrases=new RegExp('(?<![а-яёА-ЯЁ0-9A-Za-z])(?:'+Object.keys(labels)
 .sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![а-яёА-ЯЁ0-9A-Za-z])','gu')
function translate(text,lang=localePicker.value){
 if(lang==='ru')return text
 const column=lang==='be'?0:1
 if(Object.hasOwn(labels,text))return labels[text][column]
 return text.replace(phrases,key=>labels[key][column])
  .replace(/(\d) М(?=\s|$)/g,lang==='be'?'$1 м':'$1 m')
}
function localizeNode(node){
 if(node.nodeType===3){
  if(!node.parentElement||node.parentElement.closest('script,style,textarea,[translate=no]'))return
  const last=sources.get(node)
  const original=last?.output===node.data?last.original:node.data
  const output=translate(original)
  if(original!==output||last)sources.set(node,{original,output})
  if(node.data!==output)node.data=output
  return
 }
 if(node.nodeType!==1||node.matches('script,style,textarea,[translate=no]'))return
 if(node.tagName==='OPTION'&&!node.hasAttribute('value'))node.value=node.text
 for(const key of attributes){
  const attr=node.getAttributeNode(key)
  if(!attr)continue
  const last=sources.get(attr)
  const original=last?.output===attr.value?last.original:attr.value
  const output=translate(original)
  sources.set(attr,{original,output})
  if(attr.value!==output)attr.value=output
 }
 node.childNodes.forEach(localizeNode)
}
const updates=new MutationObserver(changes=>{
 for(const change of changes){
  if(change.type==='childList')change.addedNodes.forEach(localizeNode)
  else localizeNode(change.target)
 }
})
function switchLanguage(lang){
 localePicker.value=lang
 document.documentElement.lang=lang
 $('localeCode').textContent=lang.toUpperCase()
 updates.disconnect()
 localizeNode(document.documentElement)
 updates.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attributes})
}
localePicker.onchange=()=>{
 writePref('language',localePicker.value)
 switchLanguage(localePicker.value)
}
const storedLanguage=readPref('language','ru')
switchLanguage(['be','en'].includes(storedLanguage)?storedLanguage:'ru')
function matchesLabel(raw,term){
 return norm(raw).includes(term)||norm(translate(raw)).includes(term)
}

// Both header menus use the same options and change handlers as the saved preferences.
;(()=>{
 const panel=$('preferences')
 let trigger
 function close(restore=false){
  if(!trigger)return
  trigger.setAttribute('aria-expanded','false')
  if(restore)trigger.focus({preventScroll:true})
  panel.hidden=true
  trigger=null
 }
 function position(){
  const rect=trigger.getBoundingClientRect()
  const x=rect.left+(rect.width-panel.offsetWidth)/2
  panel.style.left=Math.max(12,Math.min(x,document.documentElement.clientWidth-panel.offsetWidth-12))+'px'
 }
 for(const id of ['language','currency']){
  const select=$(id),button=$(id+'Button')
  button.onclick=()=>{
   if(trigger===button){close();return}
   close()
   trigger=button
   panel.replaceChildren()
   panel.setAttribute('aria-labelledby',id+'Name')
   for(const option of select.options){
    const row=document.createElement('button')
    row.dataset.code=option.value.toUpperCase()
    row.textContent=option.text.replace(/^[A-Z]{3} — /,'')
    row.setAttribute('aria-pressed',option.selected)
    row.onclick=()=>{
     select.value=option.value
     select.dispatchEvent(new Event('change',{bubbles:true}))
     close(true)
    }
    panel.append(row)
   }
   if(select.title){
    const note=document.createElement('small')
    note.textContent=select.title
    panel.append(note)
   }
   button.setAttribute('aria-expanded','true')
   panel.hidden=false
   position()
   panel.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  }
 }
 panel.onkeydown=event=>{
  if(event.key==='Escape'){event.preventDefault();close(true);return}
  const items=[...panel.querySelectorAll('button')]
  const i=items.indexOf(document.activeElement)
  const next={ArrowDown:(i+1)%items.length,ArrowUp:(i+items.length-1)%items.length,Home:0,End:items.length-1}[event.key]
  if(next!==undefined){event.preventDefault();items[next].focus()}
 }
 function outside(event){
  if(trigger&&!trigger.contains(event.target)&&!panel.contains(event.target))close()
 }
 document.addEventListener('pointerdown',outside)
 document.addEventListener('focusin',outside)
 addEventListener('resize',()=>{if(trigger)position()})
 addEventListener('hashchange',()=>close())
})()
