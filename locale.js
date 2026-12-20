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
