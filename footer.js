;(()=>{
 const narrow=matchMedia('(max-width:760px)')
 for(const group of document.querySelectorAll('#footer details')){
  const heading=group.querySelector('summary')
  function sync(){
   group.open=!narrow.matches
   heading.tabIndex=narrow.matches?0:-1
  }
  heading.onclick=e=>{if(!narrow.matches)e.preventDefault()}
  narrow.addEventListener('change',sync)
  sync()
 }
 if(location.hash==='#footer')window.addEventListener('load',()=>document.getElementById('footer').scrollIntoView())
})()
