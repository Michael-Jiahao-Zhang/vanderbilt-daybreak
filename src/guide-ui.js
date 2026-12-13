// The same reading panel is embedded in the live walk and the two still galleries.
export function mountGuide(button,current,language,onLock=()=>{}){
 const dialog=document.createElement('dialog')
 dialog.id='reading'
 dialog.setAttribute('aria-labelledby','reading-title')
 dialog.innerHTML=`<div class="rd-shell">
   <div class="rd-top"><div class="rd-strap"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/></svg> Vanderbilt <span></span></div>
     <button type="button" autofocus><svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="1.75" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
   </div>
   <div class="rd-body" tabindex="0">
      <h2 id="reading-title"></h2>
      <div class="rd-copy"></div>
      <div class="rd-copy"></div>
      <div class="rd-ref"><h3></h3><div class="rd-links"></div><p></p></div>
   </div></div>`
 document.body.append(dialog)
 const find=selector=>dialog.querySelector(selector),close=find('button')
 close.onclick=()=>dialog.close()
 button.setAttribute('aria-haspopup','dialog')
 button.setAttribute('aria-controls',dialog.id)
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()})
 dialog.addEventListener('close',()=>{if(!dialog.open)onLock(false)})
 function show(){
   const place=current(),zh=language()==='zh',intro=place.intro
   if(!intro||dialog.open)return
   find('.rd-strap span').textContent=zh?'校园导读':'Campus guide'
   close.setAttribute('aria-label',zh?'关闭介绍':'Close introduction')
   const title=find('#reading-title')
   title.textContent=zh&&place.zh?place.zh:place.en
   title.lang=zh&&place.zh?'zh-Hans':'en'
   const order=zh?['zh','en']:['en','zh']
   dialog.querySelectorAll('.rd-copy').forEach((block,i)=>{
     const locale=order[i],isZh=locale==='zh'
     block.lang=isZh?'zh-Hans':'en'
     const heading=document.createElement('h3')
     heading.textContent=isZh?'中文':'English'
     const paragraphs=intro[locale].map(line=>{
       const p=document.createElement('p')
       p.textContent=line
       return p
     })
     block.replaceChildren(heading,...paragraphs)
   })
   find('.rd-ref h3').textContent=zh?'资料来源':'Sources'
   find('.rd-links').replaceChildren(...intro.sources.map(({url,title})=>{
     const link=document.createElement('a')
     link.href=url
     link.target='_blank'
     link.rel='noopener noreferrer'
     link.lang='en'
     link.textContent=title
     return link
   }))
   find('.rd-ref p').textContent=/^(fallyn|hattiebs)/.test(place.id)?(zh?'2026 年 12 月 13 日核对  ·  外观细节为估算':'Checked Dec 13, 2026  ·  Exterior details are approximate'):zh?'2026 年 12 月 12 日核对  ·  仅访问官网需要联网':'Checked Dec 12, 2026  ·  Links require internet access'
   onLock(true)
   dialog.showModal()
   find('.rd-body').scrollTop=0
 }
 button.onclick=show
 return dialog
}
