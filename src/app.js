import {classViews} from './people/views.js'
import {findLawn,lawnAt} from './lawn-views.js'
import lobbyViews from './foyer/angles.json'
import restaurantViews from './hb/frames.json'
import {create,views,ground,plan} from './world.js'
import {Vector3} from 'three'
import {places,routes,searchPlaces} from './places.js'
import {mountGuide} from './guide-ui.js'
import {atlas} from './map.js'
import thumbs from './thumbs.json'
const $=s=>document.querySelector(s),id=s=>document.getElementById(s)
const paths={
 students:'M14.5 20v-2.2a4.6 4.6 0 0 0-4.6-4.6H7.1a4.6 4.6 0 0 0-4.6 4.6V20M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 4a3.5 3.5 0 0 1 0 6.6m1 2.8a4.6 4.6 0 0 1 4.5 4.5V20',
 rise:'M5 4h14M6 14l6-6 6 6m-6-6v13',
 sink:'M5 20h14M6 10l6 6 6-6m-6 6V3',
 leaf:'M5 19C2 5 14 7 21 3c0 12-5 18-16 16Zm-2 3 13-12M8 17l1-6m2 3 5 .4',
 book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 sun:'M17.1 12a5.1 5.1 0 1 1-10.2 0 5.1 5.1 0 0 1 10.2 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
 sunset:'M2 18h20M5 21h14M17 15a5 5 0 1 0-10 0M2 14h2m16 0h2M5 7l1.5 1.5m11 0L19 7M12 3v4', 
 fly:'M2 12 22 3 15 22l-4-8-9-2Z M11 14 22 3',
 walk:'M12 7 8 9 6 14M12 7l3 5 4 1M12 7l-2 8-5 6m5-6 5 2 1 5 M15 3a1.7 1.7 0 1 1-3.4 0 1.7 1.7 0 1 1 3.4 0',
 lang:'M2 5h12M8 2v3m3 0C10 11 8 13 3 16m2-8c2 4 4 6 7 7m0 6 5-12 5 12m-8-4h6',
 fs:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 map:'M2 5 9 2l6 3 7-3v17l-7 3-6-3-7 3V5ZM9 2v17m6-14v17',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5.4 1.9c-1.1 1.2-2.4 1.2-2.4 3.1m0 3v.2',
 north:'m12 4 7 17-7-4-7 4 7-17Zm0 0v13',
 plus:'M4 12h16M12 4v16',minus:'M4 12h16',
 reset:'M3 10a9 9 0 1 1 2 8M3 3v7h7',close:'M5 5l14 14M5 19 19 5',
 prev:'m15 5-7 7 7 7',next:'m9 5 7 7-7 7',fold:'M3 5h18v14H3zM8 5v14m8-14v14',
 pin:'M9 12a3 3 0 1 1 6 0 3 3 0 1 1-6 0m-5 0a8 8 0 1 0 16 0 8 8 0 1 0-16 0M12 2v3m0 14v3M2 12h3m14 0h3',
 search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6',
 hide:'M2 12C8 3 16 3 22 12 16 21 8 21 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 3l18 18',
 restore:'M3 5h18v14H3zM3 15h18M8 15v4m8-4v4'
}
const icon=n=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[n]+'"/></svg>'
const by=new Map(places.map(p=>[p.id,p])),t=(zh,en)=>lang==='zh'?zh:en,view=p=>views[p.id]||p.view
let lang=new URLSearchParams(location.search).get('lang')==='en'?'en':'zh',curr=by.get(location.hash.slice(1))||places[0],route=null,step=0,world,guide,state,shown='',tray=true
const label=p=>p[lang]||p.en,other=p=>p.id==='all'?t('所有片区','All neighborhoods'):(view(p)?.[4]>=14?t('空中视角','Aerial view'):t('步行视角','Walking view'))
const number=n=>String(n).padStart(2,'0')
function bind(key,sign,title,text=false){
 let b=id(key)
 if(sign)b.innerHTML=icon(sign)+(text?'<span>'+title+'</span>':'')
 b.title=title;b.setAttribute('aria-label',title)
}
let evening=false,reading,lawn=null
function lightLabel(){
 bind('light',evening?'sunset':'sun',evening?t('切换到日光 (L)','Switch to daylight (L)'):t('切换到黄昏 (L)','Switch to sunset (L)'))
 id('light').setAttribute('aria-pressed',evening)
}
function icons(){
 drawPeople()
 bind('about','book',t('介绍','About'),true)
 id('about').title=t('阅读双语介绍 (I)','Read bilingual introduction (I)')
 id('about').setAttribute('aria-keyshortcuts','I')
 lightLabel()
 bind('fly','fly',t('鸟瞰','Aerial'),true);bind('walk','walk',t('步行','Walk'),true)
 bind('rise','rise',t('上升 · 空格 / E','Ascend · Space / E'))
 bind('sink','sink',t('下降 · Q / C','Descend · Q / C'))
 bind('level',null,t('离地高度与俯仰角，点击平视 (R)','Height and pitch. Click to level (R)'))
 id('fly').title=t('原地起飞 (F)','Take off (F)')
 id('walk').title=t('就近落地 (F)','Land nearby (F)')
 bind('guide','map',t('导览','Explore'),true);bind('lang','lang',t('EN','中文'),true)
 bind('toolHelp','help',t('操作说明','Controls'));bind('fs','fs',t('全屏','Fullscreen'));bind('reset','reset',t('返回全景','Reset view'))
 bind('in','plus',t('放大','Zoom in'));bind('out','minus',t('缩小','Zoom out'))
 bind('hide','hide',t('纯净视角','Hide interface'));bind('restore','restore',t('显示界面','Show interface'));bind('fold','fold',t('切换地标栏','Toggle gallery'))
 bind('prev','prev',t('向前翻页','Scroll back'));bind('next','next',t('向后翻页','Scroll forward'))
 bind('north',null,t('朝北','Face north'));id('needle').innerHTML=icon('north')
 bind('close','close',t('关闭','Close'));bind('more','plus',t('放大地图','Zoom map in'));bind('less','minus',t('缩小地图','Zoom map out'))
 bind('locate','pin',t('定位','Locate me'));bind('fit','reset',t('重置地图','Fit map'))
 id('brand').textContent=t('纳什维尔  ·  校园漫游','NASHVILLE  ·  CAMPUS WALK')
 id('note').textContent=t('非官方校园模型　·　2026 初秋　·　按 M 打开地图，按 ? 查看操作','Independent campus model   ·   Early fall 2026   ·   M for map, ? for controls')
 id('gallery').innerHTML=places.map(p=>'<button class="thumb" data-place="'+p.id+'" title="'+label(p)+'"><img src="'+thumbs[p.id]+'" alt=""><span>'+label(p)+'</span></button>').join('')
 document.documentElement.lang=t('zh-Hans','en')
 id('pins').innerHTML=['kirkland','sony','isis','fallyn','hattiebs','esb','stadium','zeppos','wyatt','library','fgh','blair','stevenson','ingram','commons','baker'].map(k=>'<button data-place="'+k+'">'+({hattiebs:'Hattie B’s',esb:'ESB',fgh:'Featheringill',zeppos:'West End Tower',stadium:'FirstBank Stadium',blair:'Blair',ingram:'Ingram'}[k]||label(by.get(k)))+'</button>').join('')
}
const closeUps={'fallyn':'fallyn-entry','hattiebs':'hattiebs-detail','isis':'isis-detail','sony':'sony-steps','kirkland':'kirkland-detail','stevenson':'stevenson-detail'}
const parents=Object.fromEntries(Object.entries(closeUps).map(([k,v])=>[v,k]))
const neighbors={fallyn:{key:'hattiebs',name:'Hattie B’s'},hattiebs:{key:'fallyn',name:'Fallyn'}}
// Extra street-level cameras share the selected building's guide, gallery
// position, and tour stop. Direct links return to the entrance by default.
let crowdMode=matchMedia('(prefers-reduced-motion: reduce)').matches?'pause':'live'
function drawPeople(){
 bind('students','students',t('学生与行人 (P)','Students and pedestrians (P)'))
 id('students').setAttribute('aria-expanded',String(!id('peoplePanel').hidden))
 id('peopleTitle').textContent=t('校园行人','Campus life')
 id('peopleLabel').textContent=t('学生近景','Street views')
 const modes=[['live','行走','Play'],['pause','暂停','Pause'],['off','隐藏','Hide']]
 for(const [m,zh,en] of modes){
  const b=id('crowd-'+m)
  b.textContent=t(zh,en);b.setAttribute('aria-pressed',String(crowdMode===m))
 }
 for(const item of classViews)id(item.id).textContent=label(item)
}
function closePeople(){id('peoplePanel').hidden=true;id('students').setAttribute('aria-expanded','false')}
const streetViews=[...classViews,
 {id:'fl-glass',building:'fallyn',zh:'窗边',en:'Lounge',view:lobbyViews['fl-glass']},
 {id:'fl-porch',building:'fallyn',zh:'门廊',en:'Canopy',view:lobbyViews['fl-porch']},
 {id:'hb-deck',building:'hattiebs',zh:'餐桌旁',en:'Tables',view:restaurantViews['hb-deck']},
 {id:'hb-patio',building:'hattiebs',zh:'沿街露台',en:'Patio',view:restaurantViews['hb-patio']}
]
const streetById=key=>streetViews.find(v=>v.id===key)
let streetView=null
function drawStreetPicker(){
 const group=parents[curr.id]||curr.id,choices=streetViews.filter(v=>v.building===group)
 const picker=id('streetView')
 id('streetPicker').hidden=!choices.length
 id('place').classList.toggle('hasStreet',!!choices.length)
 if(!choices.length)return
 picker.title=t('切换近景','Choose a close-up')
 picker.setAttribute('aria-label',picker.title)
 const first=streetView?t('返回','Return'):t('近景','Close-ups')
 picker.replaceChildren(new Option(first,curr.id),...choices.map(v=>new Option(label(v),v.id)))
 picker.value=streetView?.id||curr.id
 picker.onchange=()=>{
  const key=picker.value
  picker.blur()
  go(key,route)
 }
}
function drawState(){
 drawStreetPicker()
 const twin=closeUps[curr.id]||parents[curr.id]
 const option=lawnAt(curr.id)
 const neighbor=neighbors[parents[curr.id]||curr.id]
 id('lawn').hidden=!option&&!neighbor
 if(option){
  bind('lawn',lawn?'prev':'leaf',lawn?t('返回全貌','Full view'):t('草坪近景','Lawn view'),true)
  id('lawn').setAttribute('aria-pressed',!!lawn)
  id('lawn').onclick=()=>go(lawn?curr.id:option.id,route)
 }else if(neighbor){
  // Link adjacent frontages from either view, keeping the current tour in sync.
  bind('lawn','pin',neighbor.name,true)
  id('lawn').removeAttribute('aria-pressed')
  id('lawn').onclick=()=>{
   const index=route?.ids.indexOf(neighbor.key)??-1
   if(index>=0)step=index
   go(neighbor.key==='fallyn'?'fallyn-entry':neighbor.key,index>=0?route:null)
  }
 }
 id('place').classList.toggle('hasLawn',!!(option||neighbor))
 const detail=id('detail')
 detail.hidden=!twin
 if(twin){
  const near=!!parents[curr.id],court=curr.id==='stevenson'
  bind('detail',near?'prev':'walk',near?t('返回全貌','Full view'):court?t('走进中庭','Courtyard'):t('查看入口','Entrance'),true)
  detail.onclick=()=>go(twin,route)
 }
 id('eyebrow').textContent=(route?label(route)+'  ·  '+number(step+1)+' / '+number(route.ids.length):number(places.indexOf(curr)+1)+' / '+number(places.length)+'　 ·　'+t('纳什维尔','NASHVILLE, TN'))
 const title=streetView?label(by.get(streetView.building))+' · '+label(streetView):lawn?.en||label(curr)
 id('title').textContent=title;id('desc').textContent=curr.intro[lang][0]
 document.title=title+' · Vanderbilt'
 let current
 for(let b of document.querySelectorAll('.thumb')){let sel=b.dataset.place===curr.id;b.setAttribute('aria-pressed',sel);if(sel)current=b}
 current?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})
 updateMode()
 id('routeStep').hidden=!route
 if(route){
  id('routeStep').innerHTML='<button id="backStep" class="icon">'+icon('prev')+'</button><span>'+label(route)+'　'+(step+1)+' / '+route.ids.length+'</span><button id="nextStep" class="icon">'+icon('next')+'</button><button id="leave" class="icon">'+icon('close')+'</button>'
  bind('backStep','prev',t('上一站','Previous stop'));bind('nextStep','next',t('下一站','Next stop'));bind('leave','close',t('退出路线','Exit tour'))
  id('backStep').disabled=step===0;id('nextStep').disabled=step===route.ids.length-1
  id('backStep').onclick=()=>travel(route,step-1);id('nextStep').onclick=()=>travel(route,step+1);id('leave').onclick=()=>{route=null;drawState()}
 }
}
let renderedMode
function updateMode(){
 renderedMode=world.mode
 const air=world.mode==='fly'
 for(let key of ['fly','walk']){let b=id(key);b.classList.toggle('active',key===world.mode);b.setAttribute('aria-pressed',key===world.mode)}
 id('zoombox').hidden=!air
 id('lift').hidden=!air
 id('hints').innerHTML=air
  ?'<span><kbd>WASD</kbd>'+t('移动','Move')+'</span><span><kbd>'+t('空格','Space')+'</kbd>'+t('上升','Up')+'</span><span><kbd>Q</kbd>'+t('下降','Down')+'</span><span><kbd>F</kbd>'+t('落地','Land')+'</span>'
  :'<span><kbd>WASD</kbd>'+t('移动','Move')+'</span><span><kbd>Shift</kbd>'+t('快走','Run')+'</span><span><kbd>'+t('空格','Space')+'</kbd>'+t('起飞','Lift off')+'</span>'
}
function markers(s){
 if(renderedMode!==world.mode)updateMode()
 state=s
 if(s.mode==='fly'){
  const angle=Math.round(s.pitch*180/Math.PI)
  id('altitude').textContent=s.altitude.toFixed(s.altitude<100?1:0)+' m'
  id('tilt').textContent=(angle>0?'+':'')+angle+'°'
 }
 id('needle').style.transform='rotate('+(-s.angle)+'rad)'
 const pins=id('pins')
 pins.hidden=s.mode!=='fly'||s.dist<255||!!route
 if(pins.hidden)return
 let used=[],small=innerWidth<760
 for(let el of pins.children){
  let key=el.dataset.place,v=view(by.get(key))
  const x=v[2],z=v[3],pos=new Vector3(x,ground(x,z)+Math.max(15,v[5]||0),z).project(world.cam)
  let u=(pos.x+1)*.5*innerWidth,w=(1-pos.y)*.5*innerHeight-15
  let width=(el.textContent.length*6.9+20)/2
  let out=pos.z>1||pos.z<0||w<(small?118:114)||w>innerHeight-(tray?176:98)||u<width+92||u>innerWidth-68-width||used.some(([a,b,l])=>Math.abs(a-u)<width+l+8&&Math.abs(b-w)<44)
  if(used.length>=(small?5:9)&&s.dist>700)out=true
  el.hidden=out
  if(!out){used.push([u,w,width]);el.style.left=u+'px';el.style.top=w+'px'}
 }
}
function go(k,r=null){
 closePeople()
 if(classViews.some(v=>v.id===k)){
  if(crowdMode==='off')crowdMode='live'
  world.people(crowdMode,true);drawPeople()
 }
 const alternate=findLawn(k),local=streetById(k)
 if(!local&&!alternate&&!by.has(k))return
 const origin=local&&((parents[curr.id]||curr.id)===local.building?curr.id:closeUps[local.building]||local.building)
 streetView=local||null
 lawn=alternate||null
 if(reading?.open)reading.close()
 dismiss();route=r;curr=by.get(origin||lawn?.parent||k)
 world.view(streetView?.view||lawn?.view||view(curr));drawState()
 try{history.replaceState(null,'','#'+k)}catch{}
}
function travel(r,i){step=i;go(r.ids[i],r)}
function dismiss(){id('overlay').hidden=true;shown='';if(world)world.lock=false;id('query').blur()}
function drawMap(){if(shown==='map')guide.draw(lang,parents[curr.id]||curr.id,state,route?.ids||[])}
function results(){
 const q=id('query').value.trim()
 const found=searchPlaces(q)
 let html=q?'':'<h3>'+t('推荐路线','Guided tours')+'</h3><div class="routes">'+routes.map((r,i)=>'<button class="route" data-route="'+i+'"><img src="'+thumbs[['kirkland','sony','stadium','hattiebs'][i]||r.ids[0]]+'" alt="">'+label(r)+'<b>'+r.ids.length+t(' 站',' stops')+'　→</b></button>').join('')+'</div>'
 html+='<h3>'+t('地标与视角','Places & views')+' · '+found.length+'</h3>'
 html+=found.map(p=>'<button class="result" data-place="'+p.id+'"><img src="'+thumbs[p.id]+'" alt=""><span>'+label(p)+'<small>'+other(p)+'</small></span>'+icon('next')+'</button>').join('')
 if(!found.length)html+='<p>'+t('未找到地点，可试试 Sony、ISIS 或钟楼。','No match. Try Sony, ISIS or Kirkland.')+'</p>'
 $('.results').innerHTML=html;$('.results').scrollTop=0
}
function openDialog(kind){
 closePeople()
 shown=kind;world.lock=true
 let map=kind==='map';id('overlay').hidden=false;$('.layout').hidden=!map;$('.instructions').hidden=map;$('.panel').classList.toggle('guide',!map)
 id('panelTitle').textContent=map?t('校园导览','Campus guide'):t('漫游指南','Exploring campus')
 if(map){
  id('magnify').innerHTML=icon('search')
  id('query').placeholder=t('搜索楼名、简称或介绍内容','Search places, abbreviations or stories')
  id('query').setAttribute('aria-label',id('query').placeholder)
  id('query').value='';results();drawMap()
  if(innerWidth>780)id('query').focus()
 }else{
  const fields=lang==='zh'?[
   ['自由飞行','按空格起飞，按住空格或 E 上升，Q 或 C 下降。按 F 切换飞行和步行。双击地面可直接落到那里。'],
   ['调整视角','拖动或用空中方向键转头、俯仰。按 R 或点高度表恢复平视。按住 Alt 拖动可环绕，右键拖动平移，滚轮或双指缩放。'],
   ['移动与步行','WASD 移动，Shift 加速。步行时也可用方向键。双击锁定鼠标，Esc 释放。触屏用摇杆移动，按住上下按钮升降。'],
   ['地图和路线','M 搜索地点或选择路线，I 阅读双语介绍和来源。连线仅表示参观顺序。'],
   ['快捷键','P 打开行人控制和学生近景，L 切换光照，H 隐藏界面，Home 回到全景，? 打开说明。']
  ]:[
   ['Free flight','Space takes off. Hold Space or E to rise, Q or C to descend. F toggles flight and walking. Double-click the ground to land there.'],
   ['Look around','Drag or use the arrow keys in flight to turn and tilt. R or the height display levels the camera. Alt-drag to orbit, right-drag to pan, scroll or pinch to zoom.'],
   ['Move and walk','WASD moves. Shift speeds up. On foot, arrows move too. Double-click to lock the pointer and Esc to release. On touchscreens use the joystick and hold the up or down buttons.'],
   ['Map & tours','M opens search and tours. I shows the bilingual guide and sources. Lines indicate stop order only.'],
   ['Shortcuts','P opens student views and animation controls, L changes light, H hides the interface, Home resets the view, ? opens help.']
  ]
  $('.instructions').innerHTML=fields.map(([a,b])=>'<p><strong>'+a+'</strong><span>'+b+'</span></p>').join('')+'<small>'+t('2026 年初秋的非官方室外模型。楼高、立面、绿化和施工状态部分为推测，不能用作实际导航。','An independent exterior study of early fall 2026. Some heights, façades, plantings and construction details are estimated. For exploration only.')+'<br><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors · ODbL</a>　USGS 3DEP · Poly Haven · Three.js</small>'
 }
}
function minimal(flag){closePeople();document.body.classList.toggle('minimal',flag);id('restore').hidden=!flag}
function wire(){
 world.people(crowdMode)
 id('students').onclick=()=>{id('peoplePanel').hidden=!id('peoplePanel').hidden;drawPeople()}
 for(const m of ['live','pause','off'])id('crowd-'+m).onclick=()=>{
  crowdMode=m;world.people(m);drawPeople()
 }
 for(const v of classViews)id(v.id).onclick=()=>go(v.id)
 document.addEventListener('pointerdown',e=>{if(!id('peoplePanel').hidden&&!e.target.closest('#peoplePanel,#students'))closePeople()})
 reading=mountGuide(id('about'),()=>curr,()=>lang,b=>{world.lock=b||!!shown})
 addEventListener('hashchange',()=>{
  const target=location.hash.slice(1)
  if((by.has(target)||findLawn(target)||streetById(target))&&(streetView?.id||lawn?.id||curr.id)!==target)go(target)
 })
 guide=atlas(id('map'),plan,places,views,k=>route?.ids.includes(k)?travel(route,route.ids.indexOf(k)):go(k))
 id('light').onclick=()=>{evening=!evening;world.daylight(evening);lightLabel()}
 world.hook=markers
 icons()
 go(streetById(location.hash.slice(1))?.id||findLawn(location.hash.slice(1))?.id||curr.id)
 document.onclick=e=>{
  const b=e.target.closest('button')
  if(b?.dataset.place)go(b.dataset.place)
  if(b?.dataset.route)travel(routes[+b.dataset.route],0)
  if(e.target===id('overlay'))dismiss()
 }
 id('gallery').onwheel=e=>{
  if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();id('gallery').scrollLeft+=e.deltaY}
 }
 for(let k of ['next','prev'])id(k).onclick=()=>id('gallery').scrollBy({left:id('gallery').clientWidth*.82*(k==='next'?1:-1),behavior:'smooth'})
 id('lang').onclick=()=>{lang=t('en','zh');icons();drawState();if(state)markers(state)}
 id('guide').onclick=()=>openDialog('map');id('toolHelp').onclick=()=>openDialog('help')
 id('close').onclick=dismiss;id('query').oninput=results
 id('query').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&e.keyCode!==229)$('.result')?.click()}
 id('more').onclick=()=>guide.zoom(1.38);id('less').onclick=()=>guide.zoom(1/1.38)
 id('locate').onclick=()=>guide.locate();id('fit').onclick=()=>guide.reset()
 id('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{minimal(true)}}
 id('reset').onclick=()=>go('all');id('north').onclick=()=>world.recenter()
 for(let k of ['walk','fly'])id(k).onclick=()=>{
  if(lawn&&k==='walk'&&world.mode==='walk'){go(curr.id,route);return}
  world.switchMode(k);updateMode()
 }
 id('level').onclick=()=>world.level()
 for(const [key,sign] of [['rise',1],['sink',-1]]){
  const b=id(key)
  b.onpointerdown=e=>{
   if(e.button!==0)return
   b.setPointerCapture(e.pointerId)
   world.lift(sign);world.stick.lift=sign
  }
  b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{if(world.stick.lift===sign)world.stick.lift=0}
  b.onclick=e=>{if(e.detail===0)world.lift(sign)}
 }
 id('in').onclick=()=>world.zoom(-172);id('out').onclick=()=>world.zoom(172)
 id('hide').onclick=()=>minimal(true);id('restore').onclick=()=>minimal(false)
 id('fold').onclick=()=>{tray=!tray;document.body.classList.toggle('folded',!tray);if(state)markers(state)}
 let stick=id('stick'),down=false
 function drag(e){
  if(!down)return
  let b=stick.getBoundingClientRect(),dx=e.clientX-b.left-b.width*.5,dz=e.clientY-b.top-b.height*.5
  let den=Math.max(b.width*.3,Math.hypot(dx,dz));world.stick.x=dx/den;world.stick.y=dz/den
  stick.firstElementChild.style.transform='translate('+world.stick.x*27+'px,'+world.stick.y*27+'px)'
 }
 stick.onpointerdown=e=>{down=true;stick.setPointerCapture(e.pointerId);drag(e)};stick.onpointermove=drag
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=()=>{down=false;world.stick.x=world.stick.y=0;stick.firstElementChild.style.transform='none'}
 addEventListener('blur',stick.onpointercancel)
 addEventListener('resize',drawMap)
 addEventListener('keydown',e=>{
  if(reading.open||e.isComposing||e.keyCode===229)return
  if(e.defaultPrevented)return
  if(e.key==='Escape'){
   if(!id('peoplePanel').hidden){closePeople();id('students').focus();return}
   if(e.target.id==='streetView'){e.target.blur();return}
   if(shown)dismiss()
   else if(!id('restore').hidden)minimal(false)
   else if(streetView&&!document.pointerLockElement&&e.target.tagName!=='SELECT')go(curr.id,route)
   return
  }
  if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT'||e.metaKey||e.ctrlKey||e.altKey||e.repeat)return
  if(e.code==='KeyM'){if(shown)dismiss();else openDialog('map');return}
  if(shown)return
  if(e.code==='KeyP')id('students').click()
  if(e.code==='KeyI')id('about').click()
  if(e.code==='KeyL')id('light').click()
  if(e.code==='KeyH')minimal(id('restore').hidden)
  if(e.key==='?')openDialog('help')
  if(e.code==='KeyF'){e.preventDefault();id(world.mode==='walk'?'fly':'walk').click()}
  if(e.code==='KeyR')world.level()
  if(e.code==='Home')go('all')
 })
}
function progress(n){$('.track i').style.width=100*n+'%';id('loading').textContent='正在加载校园　·　Loading campus　'+Math.round(n*100)+'%'}
async function openCampus(){
 progress(.09)
 const node=id('payload')
 let blob
 if(node.textContent.trim().length>3000){
  let s=node.textContent;node.remove();node.textContent=''
  let parts=[]
  for(let n=0;n<s.length;n+=1048576){
   let x=atob(s.slice(n,n+1048576)),bytes=new Uint8Array(x.length)
   for(let k=0;k<x.length;k++)bytes[k]=x.charCodeAt(k)
   parts.push(bytes)
  }
  blob=new Blob(parts);parts=[];s=''
 }else {
  const names=["terrain-0.bin", "terrain-1.bin", "terrain-2.bin", "terrain-3.bin", "terrain-4.bin", "terrain-5.bin", "terrain-6.bin", "terrain-7.bin"],parts=[]
  let next=0,done=0
  async function worker(){
   while(next<names.length){
    const i=next++;const res=await fetch(names[i])
    if(!res.ok)throw new Error('3D · '+res.status)
    parts[i]=await res.arrayBuffer()
    progress(.08+.125*++done/names.length)
   }
  }
  await Promise.all([worker(),worker(),worker()])
  blob=new Blob(parts)
 }
 progress(.21)
 let data=await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 blob=null
 world=await create(id('scene'),data,progress);data=null;wire()
 progress(1);$('#splash').style.opacity=0;setTimeout(()=>id('splash').hidden=true,530)
}
openCampus().catch(e=>{console.error(e);id('loading').textContent='请使用支持 WebGL 2 的新版 Chrome 或 Safari。 Please open with WebGL 2 enabled. '+e.message})
