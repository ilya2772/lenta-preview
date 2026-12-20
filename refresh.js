// Подключается только при публикации на GitHub Pages.
;(()=>{
 const release=document.currentScript.dataset.release
 const key='lenta.refresh'
 const url=new URL(location.href)
 if(url.searchParams.has('_lenta')){
  url.searchParams.delete('_lenta')
  history.replaceState(history.state,'',url)
  try{
   const state=JSON.parse(sessionStorage.getItem(key))
   sessionStorage.removeItem(key)
   if(state?.hash===location.hash){
    if(state.catalog){
     for(const id of filters)$(id).value=state.catalog.values[id]
     $('sort').selectedIndex=state.catalog.sort
     onlyLiked=state.catalog.liked
     page=state.catalog.page
     mode=state.catalog.mode
     window.catalogCategories.restore(state.catalog.categories)
     render()
    }
    window.addEventListener('load',()=>requestAnimationFrame(()=>scrollTo({top:state.y,behavior:'instant'})),{once:true})
   }
  }catch{ /* Сайт работает и без доступа к хранилищу. */ }
 }
 let checking=false,lastInput=0
 document.addEventListener('input',()=>{lastInput=Date.now()})
 function busy(){
  return document.hidden||document.querySelector('dialog[open]')||
   /^#(checkout|quote|order)(\/|$)/.test(location.hash)||selected.size||
   document.activeElement.matches('input,textarea,select,[contenteditable]')||
   Date.now()-lastInput<5000
 }
 async function check(){
  if(checking||busy())return
  checking=true
  try{
   const result=await fetch('release.txt?t='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(10000)})
   if(!result.ok)return
   const next=(await result.text()).trim()
   if(!/^[a-f0-9]{16}$/.test(next)||next===release||busy())return
   const target=new URL(location.href)
   // При рассинхронизации кэшей не перезагружать вкладку по кругу.
   if(Date.now()-Number(sessionStorage.getItem(key+'.attempt'))<60000)return
   const state={hash:location.hash,y:scrollY}
   if(!$('shop').hidden)state.catalog={
    values:Object.fromEntries(filters.map(id=>[id,$(id).value])),
    sort:$('sort').selectedIndex,liked:onlyLiked,page,mode,
    categories:window.catalogCategories.snapshot()
   }
   sessionStorage.setItem(key,JSON.stringify(state))
   sessionStorage.setItem(key+'.attempt',Date.now())
   target.searchParams.set('_lenta',next)
   location.replace(target)
  }catch{ /* При недоступности сети оставляем открытую страницу. */ }
  finally{checking=false}
 }
 setInterval(check,20000)
 document.addEventListener('visibilitychange',check)
 window.addEventListener('online',check)
})()
