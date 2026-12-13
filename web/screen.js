const light=matchMedia('(pointer:coarse),(max-width:950px)').matches
const el=id=>document.getElementById(id),rail=el('rail'),v=document.querySelector('video'),player=el('theater'),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
let en=(new URL(location).searchParams.get('lang')||navigator.language.slice(0,2))!=='zh',index=0
const link=s=>'campus.html?lang='+(en?'en':'zh')+'#'+s.id
const fmt=n=>String(n).padStart(2,'0')
function pick(no){
 index=(no+scenes.length)%scenes.length
 let scene=scenes[index],pic=el('back'),src=(light?'sm-':'')+scene.k+'.jpg?v=uhd'
 if(pic.getAttribute('src')!==src){
 const test=new Image();test.onload=()=>{if(scene!==scenes[index])return;pic.src=src;pic.alt=scene.title;if(!reduce)pic.animate([{opacity:.72},{opacity:1}],{duration:320})};test.src=src
 }
 document.querySelector('time').textContent='00:'+fmt(scene.start)
 el('landmark').textContent=scene.title;el('number').textContent=fmt(index+1)+' / '+scenes.length
 el('explore').href=link(scene)
 for(let i=0;i<scenes.length;i++)rail.children[i].setAttribute('aria-pressed',i===index)
 const b=rail.children[index],x=b.getBoundingClientRect(),r=rail.getBoundingClientRect()
 if(x.left<r.left||x.right>r.right)rail.scrollBy({left:x.left-r.left-r.width/2+x.width/2,behavior:reduce?'instant':'smooth'})
}
function setLang(){
 document.documentElement.lang=en?'en':'zh-Hans'
 for(let e of document.querySelectorAll('[data-zh]'))e.textContent=en?e.dataset.en:e.dataset.zh
 el('lang').textContent=en?'中文':'EN'
 el('prev').ariaLabel=en?'Previous view':'上个机位';el('next').ariaLabel=en?'Next view':'下个机位'
 document.querySelectorAll('.close').forEach(b=>b.ariaLabel=en?'Close':'关闭')
 pick(index)
}
scenes.forEach((s,i)=>{
 const btn=document.createElement('button'),img=new Image()
 img.src='tn-'+s.k+'.jpg?v=uhd';img.alt=s.title;btn.title=s.title
 btn.append(img);btn.onclick=()=>pick(i);rail.append(btn)
})
el('lang').onclick=()=>{en=!en;history.replaceState(null,'','?lang='+(en?'en':'zh'));setLang()}
el('next').onclick=()=>pick(index+1);el('prev').onclick=()=>pick(index-1)
el('about').onclick=()=>el('notes').showModal()
for(const d of document.querySelectorAll('dialog')){
 d.querySelector('.close').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d&&e.target.closest('dialog')&& !d.matches(':hover'))d.close()}
}
document.addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return
 if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();pick(index+(e.key==='ArrowRight'?1:-1));if(rail.contains(document.activeElement))rail.children[index].focus({preventScroll:true})}
})
function sync(t){const s=scenes.findLast(s=>s.start<=t)||scenes[0];el('here').textContent=s.title;el('enter').href=link(s)}
function start(t){if(light){location.assign('./?lang='+(en?'en':'zh')+'&t='+t);return}player.showModal();sync(t);if(!v.getAttribute('src'))v.src='daybreak.mp4';v.currentTime=t;v.play().catch(()=>{})}
v.ontimeupdate=()=>sync(v.currentTime)
player.onclose=()=>{v.pause();pick(scenes.findLastIndex(s=>s.start<=v.currentTime))}
window.addEventListener('pagehide',()=>v.pause())
if(movie){el('play').hidden=el('seek').hidden=false;el('play').onclick=()=>start(0);el('seek').onclick=()=>start(scenes[index].start)}
else el('explore').classList.add('solid')
setLang()
const photos=el('photos'),pan=el('pan'),full=el('full')
function zoom(on,fx=.5,fy=.5){
 pan.classList.toggle('zoomed',on)
 el('zoom').textContent=on?(en?'Fit':'适应屏幕'):'100%'
 pan.scrollLeft=fx*full.offsetWidth-pan.clientWidth/2;pan.scrollTop=fy*full.offsetHeight-pan.clientHeight/2
}
function showImage(){
 const s=scenes[index];full.src=s.k+'.jpg?v=uhd';full.alt=s.title;el('original').href=full.src
 el('caption').textContent=s.title;el('count').textContent=fmt(index+1)+' / 12';zoom(false)
}
el('expand').onclick=()=>{photos.showModal();showImage()}
el('zoom').onclick=()=>zoom(!pan.classList.contains('zoomed'))
let drag=null,moved=false
full.onclick=e=>{
 if(moved)return
 const r=full.getBoundingClientRect(),w=Math.min(r.width,r.height*16/9),h=w*9/16
 zoom(!pan.classList.contains('zoomed'),.5+(e.clientX-r.left-r.width/2)/w,.5+(e.clientY-r.top-r.height/2)/h)
}
full.onpointerdown=e=>{
 moved=false
 if(!pan.classList.contains('zoomed')||e.pointerType==='touch')return
 drag={x:e.clientX,y:e.clientY,l:pan.scrollLeft,t:pan.scrollTop}
 full.setPointerCapture(e.pointerId);pan.classList.add('dragging')
}
full.onpointermove=e=>{
 if(!drag)return
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(Math.abs(dx)+Math.abs(dy)>3)moved=true
 pan.scrollLeft=drag.l-dx;pan.scrollTop=drag.t-dy
}
full.onpointerup=full.onpointercancel=()=>{drag=null;pan.classList.remove('dragging')}
for(const [id,dir] of [['before',-1],['after',1]])el(id).onclick=()=>{pick(index+dir);showImage()}
photos.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();pick(index+(e.key==='ArrowRight'?1:-1));showImage()}}

photos.onclose=()=>{full.removeAttribute('src');el('original').removeAttribute('href')}
