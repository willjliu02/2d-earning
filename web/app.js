const $=id=>document.getElementById(id)
const world=$('world'), art=artwork(world), portrait=artwork($('face'))
const panel=$('panel'),section=panel.querySelector('section')
const {style,items,lands}=Grove
const key='market-grove-v2'
let saved,storage=true
try{saved=JSON.parse(localStorage.getItem(key)||localStorage.getItem('township-farm-v1'))}catch{storage=false}
let s=Market.create(saved)
art.prepare(s,Math.min(devicePixelRatio||1,2))
function save(){
  try{localStorage.setItem(key,JSON.stringify(Market.snapshot(s)))}catch{storage=false}
}
setInterval(save,3000)
const resetPanel=$('resetPanel')
$('reset').onclick=()=>{
  stop()
  resetPanel.showModal()
}
$('cancelReset').onclick=()=>resetPanel.close()
$('confirmReset').onclick=()=>{
  stop()
  s=Market.create()
  setOverview(false)
  save()
  portrait.portrait(s.look)
  hud()
  resetPanel.close()
}
const defaultZoom=100,minZoom=40,maxZoom=160
const cam={overview:false,percent:defaultZoom},keys=new Set()
function changeZoom(delta){
  if(cam.overview||s.reveal||panel.open||resetPanel.open)return
  cam.percent=delta?Math.max(minZoom,Math.min(maxZoom,cam.percent+delta)):defaultZoom
  $('zoomLevel').textContent=cam.percent+'%'
  $('zoomIn').disabled=cam.percent===maxZoom
  $('zoomOut').disabled=cam.percent===minZoom
  camera()
}
$('zoomIn').onclick=()=>changeZoom(10)
$('zoomOut').onclick=()=>changeZoom(-10)
$('zoomLevel').onclick=()=>changeZoom(0)
let scrollDistance=0
world.onwheel=e=>{
  if(e.metaKey||e.ctrlKey||cam.overview||s.reveal)return
  e.preventDefault()
  if(scrollDistance*e.deltaY<0)scrollDistance=0
  scrollDistance+=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?cam.h:1)
  if(Math.abs(scrollDistance)>=50){
    changeZoom(-10*Math.sign(scrollDistance))
    scrollDistance=0
  }
}
function setOverview(open){
  stop()
  cam.overview=open
  $('sprint').hidden=$('zoom').hidden=open||!!s.reveal
  $('map').textContent=open?'Back':'Map'
  $('map').setAttribute('aria-pressed',String(open))
  camera()
  art.draw(s,cam)
}
$('map').onclick=()=>setOverview(!cam.overview)
$('home').onclick=()=>{
  stop()
  Market.travel(s,Grove.square)
  setOverview(false)
}
let pointer=null,sprintPointer=null
const sprint=$('sprint')
function setSprintPointer(id){
  sprintPointer=id
  sprint.setAttribute('aria-pressed',String(id!==null))
}
function stop(){
  pointer=null
  keys.clear()
  if(sprintPointer!==null)setSprintPointer(null)
}
// A second finger can hold Sprint independently of the steering pointer.
sprint.onpointerdown=e=>{
  if(cam.overview||s.reveal||sprintPointer!==null||e.button!==0)return
  sprint.setPointerCapture(e.pointerId)
  setSprintPointer(e.pointerId)
}
sprint.onpointerup=sprint.onpointercancel=sprint.onlostpointercapture=e=>{
  if(e.pointerId===sprintPointer)setSprintPointer(null)
}
sprint.oncontextmenu=e=>e.preventDefault()
window.addEventListener('blur',stop)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{stop();save()})
function resize(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2)
  Object.assign(cam,{w,h,dpr,base:Math.max(w/1700,h/1070,Math.min(w/1000,h/695))})
  world.width=w*dpr;world.height=h*dpr
}
addEventListener('resize',resize);resize()
function camera(){
  const {w,h,base}=cam
  const p=s.player
  const follow=(value,origin,size,extent)=>{
    const margin=Math.min(size/2,extent/2)
    return Math.max(origin+margin,Math.min(origin+extent-margin,value))
  }
  const {left,top,width,height}=Grove.bounds
  if(cam.overview){
    cam.z=Math.min((w-24)/width,Math.max(1,h-184)/height)
    cam.x=left+width/2
    cam.y=top+height/2
    return
  }
  // Keep the same world limits before and after every purchase.
  const border=90
  const square=Grove.square
  const inset=Math.min(p.x-square.x,square.x+Grove.width-p.x,p.y-square.y,square.y+Grove.height-p.y)
  const plazaScale=Math.min(base,Math.max(w/1630,Math.min(w/778,h/830)))
  // Blend the wider square framing into the street view on the approach to a gate.
  const blend=Math.min(1,Math.max(0,inset/260))
  const normalScale=.64*(base+(plazaScale-base)*blend)
  cam.z=normalScale*(cam.percent/100)
  cam.x=follow(p.x,left-border,w/cam.z,width+2*border)
  cam.y=follow(p.y,top-border,h/cam.z,height+2*border)
  if(!s.reveal)return
  const {index,t}=s.reveal,next=lands[index]
  const u=Math.min(1,t/.95,(5-t)/1.05),mix=u*u*(3-2*u)
  const cx=next.x+550,cy=next.y+360
  const zoom=Math.min(cam.z*.72,w/(Math.abs(cx-p.x)+780),h/(Math.abs(cy-p.y)+580))
  cam.z+=(zoom-cam.z)*mix
  cam.x+=((cx+p.x)/2-cam.x)*mix
  cam.y+=((cy+p.y)/2-cam.y)*mix
}
world.onpointerdown=e=>{
  if(s.reveal||pointer||e.button!==0)return
  if(cam.overview){
    const m=Grove.locate(cam.x+(e.clientX-cam.w/2)/cam.z,cam.y+(e.clientY-cam.h/2)/cam.z)
    if(m){
      if(s.open.has(m.id))Market.travel(s,m)
      else Market.visitGate(s,m)
      setOverview(false)
    }
    return
  }
  world.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'}
}
world.onpointermove=e=>{
  if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}
}
world.onlostpointercapture=world.onpointerup=world.onpointercancel=e=>{if(pointer?.id===e.pointerId)pointer=null}
world.oncontextmenu=e=>e.preventDefault()
onkeydown=e=>{
  if(panel.open||resetPanel.open||s.reveal)return
  const k=e.key.length===1?e.key.toLowerCase():e.key
  if(k==='m'||(cam.overview&&k==='Escape')){
    if(!e.repeat)setOverview(!cam.overview)
    return
  }
  if(cam.overview)return
  if(!e.ctrlKey&&!e.metaKey&&['+','=','-','0'].includes(k)){
    e.preventDefault()
    changeZoom(k==='0'?0:k==='-'?-10:10)
    return
  }
  if(k==='Shift'){keys.add(k);return}
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','s','d','w'].includes(k)){
    keys.add(k);e.preventDefault()
  }
}
onkeyup=e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key)
function direction(){
  if(pointer){
    const p=pointer
    const x=p.x-(p.touch?p.ox:cam.w/2+(s.player.x-cam.x)*cam.z)
    const y=p.y-(p.touch?p.oy:cam.h/2+(s.player.y-cam.y)*cam.z)
    const length=Math.hypot(x,y)
    if(length<9)return [0,0]
    // Swipes specify a direction, independent of zoom and drag distance.
    const scale=p.touch?100/length:1/cam.z
    return [x*scale,y*scale]
  }
  const pressed=(key,alt)=>Number(keys.has(key)||keys.has(alt))
  return [100*(pressed('ArrowRight','d')-pressed('ArrowLeft','a')),100*(pressed('ArrowDown','s')-pressed('ArrowUp','w'))]
}
function show(title){
  stop()
  panel.querySelector('h2').textContent=title
  section.replaceChildren()
  if(!panel.open){panel.showModal();panel.scrollTop=0}
}
function row(icon,name,detail){
  const el=document.createElement('div')
  el.className='row'
  el.innerHTML='<span></span><div><b></b><small></small></div>'
  if(typeof icon==='string')el.firstChild.textContent=icon
  else el.firstChild.append(icon)
  el.querySelector('b').textContent=name
  el.querySelector('small').textContent=detail
  section.append(el)
  return el
}
$('close').onclick=()=>panel.close()
panel.onclose=save
$('profile').onclick=()=>{
  show('Your farmer')
  const preview=$('face').cloneNode()
  preview.removeAttribute('id')
  preview.className='preview'
  section.append(preview)
  const live=artwork(preview)
  live.portrait(s.look)
  const options={avatar:'Farmer',cut:'Hairstyle',hats:'Hat',hair:'Hair color',skin:'Skin tone',shirts:'Shirt',outfit:'Outfit'}
  let refreshCut
  for(const [k,name] of Object.entries(options)){
    const el=row('',name,'')
    el.classList.add('choice')
    const label=el.querySelector('small')
    label.setAttribute('aria-live','polite')
    function select(delta){
      const choices=k==='cut'?style.cut[s.look.avatar]:style[k]
      const i=(s.look[k]+delta+choices.length)%choices.length
      s.look[k]=i
      const color=choices[i].startsWith('#')
      el.firstChild.hidden=!color
      if(color)el.firstChild.style.background=choices[i]
      label.textContent=(color?'':choices[i]+' · ')+(i+1)+' / '+choices.length
      if(k==='cut')s.look.cuts[s.look.avatar]=i
      if(delta&&k==='avatar'){
        s.look.cut=s.look.cuts[i]
        refreshCut()
      }
      if(delta){portrait.portrait(s.look);live.portrait(s.look)}
    }
    for(const [delta,caption] of [[-1,'‹ Back'],[1,'Next ›']]){
      const button=document.createElement('button')
      button.textContent=caption
      button.setAttribute('aria-label',(delta<0?'Previous ':'Next ')+name.toLowerCase())
      button.className=delta<0?'back':'buy'
      button.onclick=()=>select(delta)
      el.append(button)
    }
    if(k==='cut')refreshCut=()=>select(0)
    select(0)
  }
}
function formula(id,withSources=false){
  return Object.entries(Grove.recipes[id].inputs).map(([input,n])=>{
    const origin=withSources?' ('+Grove.source(input).name+')':''
    return n+' × '+items[input].name+origin
  }).join(' + ')
}
$('bag').onclick=()=>{
  show('Basket · '+Market.capacity(s)+' per item')
  if(s.open.size===1)row('🧺','Your basket is empty','Open Map, select a farm and stand on its gate marker to buy it.')
  for(const q of s.markets.filter(q=>Market.active(s,q)))for(const id of q.m.products){
    const amount=Market.carried(s.player,id)
    const entry=row(itemIcon(items[id]),items[id].name+' '+amount+'/'+Market.capacity(s),
      q.m.name+' · '+q.holder[id]+' in holder · ')
    const detail=entry.querySelector('small')
    detail.append(q.stock[id]+' stocked · ',coinIcon(),Market.price(s,id)+' each')
    if(q.m.recipe)detail.append(' · '+q.output+' ready',document.createElement('br'),'Per batch · '+formula(id))
  }
}
$('info').onclick=()=>{
  show('Flour Fields')
  section.innerHTML=`
    <p>A little farm for the ride home. Pick a few berries, bake a pie, and take your time.</p>
    <p>A tip of the straw hat to <em>Township</em> by Playrix. Its farming ads inspired this game.</p>
    <p class="credit">Flour Fields is an independent game. Playrix has no affiliation with it and does not sponsor or endorse it.</p>`
}
$('help').onclick=()=>{
  show('Flour Fields')
  section.innerHTML='<p>Press <b>M</b> or tap <b>Map</b> to view the full map. Select a locked farm to arrive beside its gate. Stand on the gold arrows to pay one coin at a time. Every entrance shares your deposit. Walk through after it opens. Tap an open area on Map to visit, or Square to go home.</p><p>Walk with WASD, arrows, a mouse hold or a finger swipe. Hold <b>Shift</b> to move 50% faster. On touchscreens, hold <b>Sprint</b> with another finger while dragging. Zoom with +, − or the mouse wheel. Tap the percentage or press 0 to reset. Get close to crops or animals. Deliver to the matching stall and pick up coins at the register. Use the tiles below the stall to equip yourself or one numbered worker at a time. The vacuum triples harvest reach. The farm car keeps that reach and adds speed.</p><p>Pickers fill holders. Cashiers stock stalls. At the Sugar Mill, hire a porter to fetch cane from Golden Fields. The chef takes finished sugar to the holder. At other workshops, chefs fetch ingredients and porters move finished goods to the holder. You can also bring ingredients and carry finished goods yourself.</p><p>Find Cake-ville to the west and Pie-town to the east of the fountain. Gray gates need the suppliers below. Tap your portrait to change outfits.</p>'
  const guide=document.createElement('p')
  guide.textContent='Find Cocoa Grove south of Golden Fields. Take beans and milk to the chocolate works, then deliver bars to the matching bakery. Each recipe below makes one item.'
  section.append(guide)
  for(const m of lands.filter(m=>m.recipe)){
    const id=m.recipe
    row(itemIcon(items[id]),'1 × '+items[id].name,formula(id,true))
  }
}
function itemIcon(item){
  if(!item.flower)return item.icon
  const icon=document.createElement('canvas')
  icon.width=icon.height=80
  icon.className='flower'
  icon.setAttribute('aria-hidden','true')
  artwork(icon).vanillaFlower(40,41,1.8)
  const label=document.createElement('span')
  label.append(icon,item.icon)
  return label
}
function coinIcon(icon=document.createElement('canvas')){
  icon.width=icon.height=96
  icon.className='coin'
  icon.setAttribute('role','img')
  icon.setAttribute('aria-label',style.currency)
  artwork(icon).coin(48,45,39)
  return icon
}
coinIcon($('symbol'))
portrait.portrait(s.look)
// Keep the order stable as products enter and leave the basket.
const basketSlots=Object.entries(items).map(([id,item])=>{
  const slot=document.createElement('span')
  slot.title=item.name
  slot.hidden=true
  $('contents').append(slot)
  return {id,item,slot,icon:itemIcon(item),count:0}
})
let lastBag
function updateBasket(bag){
  if(lastBag?.length===bag.length&&bag.every((id,i)=>lastBag[i]===id))return
  lastBag=bag.slice()
  const counts=new Map()
  for(const id of bag)counts.set(id,(counts.get(id)||0)+1)
  for(const entry of basketSlots){
    const count=counts.get(entry.id)||0
    if(entry.count===count)continue
    entry.count=count
    entry.slot.hidden=!count
    entry.slot.replaceChildren()
    if(count)entry.slot.append(entry.icon,' '+count)
  }
  const total=bag.length+(bag.length===1?' item':' items')
  $('load').textContent=total
  const labels=basketSlots.filter(e=>e.count).map(e=>e.item.name+' '+e.count)
  $('contents').hidden=!bag.length
  $('bag').setAttribute('aria-label',['Basket',total,...labels].join(', '))
}
function hud(){
  updateBasket(s.player.bag)
  $('sprint').hidden=$('zoom').hidden=cam.overview||!!s.reveal
  $('home').disabled=$('map').disabled=!!s.reveal
  const q=Market.current(s)
  const data={place:q.m.name,level:q.m===Grove.square?'Map · Choose a gate':!s.open.has(q.m.id)?'Stand on gate arrows':q.m.zone||'Level '+(1+Math.floor(s.sales/5))+'  •  '+s.sales%5+'/5 orders',money:s.money}
  for(const id in data)if($(id).textContent!==String(data[id]))$(id).textContent=data[id]
}
let last=performance.now()
function frame(now){
  let dt=Math.min(.1,(now-last)/1000);last=now
  camera()
  if(!cam.overview&&!panel.open&&!resetPanel.open&&!document.hidden){
    while(dt>0){
      const step=Math.min(dt,1/60)
      Market.update(s,step,...direction(),keys.has('Shift')||sprintPointer!==null)
      if(s.reveal)stop()
      dt-=step;camera()
    }
  }
  art.draw(s,cam)
  if(pointer?.touch)art.joystick(pointer)
  hud()
  requestAnimationFrame(frame)
}
frame(performance.now())
