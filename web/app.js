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
const cam={overview:false},keys=new Set()
function setOverview(open){
  stop()
  cam.overview=open
  $('map').textContent=open?'Back':'Map'
  $('map').setAttribute('aria-pressed',String(open))
  camera()
  art.draw(s,cam)
}
$('map').onclick=()=>setOverview(!cam.overview)
let pointer=null
function stop(){pointer=null;keys.clear()}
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
  cam.z=base
  cam.x=follow(p.x,left-border,w/base,width+2*border)
  cam.y=follow(p.y,top-border,h/base,height+2*border)
  if(!s.reveal)return
  const {index,t}=s.reveal,next=lands[index]
  const u=Math.min(1,t/.95,(5-t)/1.05),mix=u*u*(3-2*u)
  const cx=next.x+550,cy=next.y+360
  const zoom=Math.min(base*.72,w/(Math.abs(cx-p.x)+780),h/(Math.abs(cy-p.y)+580))
  cam.z+=(zoom-base)*mix
  cam.x+=((cx+p.x)/2-cam.x)*mix
  cam.y+=((cy+p.y)/2-cam.y)*mix
}
world.onpointerdown=e=>{
  if(cam.overview||s.reveal||pointer||e.button!==0)return
  world.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'}
}
world.onpointermove=e=>{
  if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}
}
world.onlostpointercapture=world.onpointerup=world.onpointercancel=e=>{if(pointer?.id===e.pointerId)stop()}
world.oncontextmenu=e=>e.preventDefault()
onkeydown=e=>{
  if(panel.open||resetPanel.open||s.reveal)return
  const k=e.key.length===1?e.key.toLowerCase():e.key
  if(k==='m'||(cam.overview&&k==='Escape')){
    if(!e.repeat)setOverview(!cam.overview)
    return
  }
  if(cam.overview)return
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
    return Math.hypot(x,y)<9?[0,0]:[x/cam.z,y/cam.z]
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
  el.firstChild.textContent=icon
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
  const options={avatar:'Farmer',cut:'Hairstyle',hats:'Hat',hair:'Hair color',skin:'Skin tone',shirts:'Shirt'}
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
      if(delta&&k==='avatar')refreshCut()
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
$('bag').onclick=()=>{
  show('Basket · '+Market.capacity(s)+' per item')
  for(const q of s.markets.slice(0,s.count))for(const id of new Set([...q.m.crops,...q.m.products])){
    const amount=Market.carried(s.player,id)
    const entry=row(items[id].icon,items[id].name+' '+amount+'/'+Market.capacity(s),
      q.m.name+' · '+q.holder[id]+' in holder · ')
    const detail=entry.querySelector('small')
    if(q.m.products.includes(id)){
      detail.append(q.stock[id]+' stocked · ',coinIcon(),Market.price(s,id)+' each')
      if(id===q.m.recipe)detail.append(' · '+q.output+' baked')
    }else detail.append(q.inputs[id]+' at the bakery')
  }
}
$('help').onclick=()=>{
  show('Market Grove')
  section.innerHTML='<p>Hold the mouse, use WASD or arrows, or drag a finger to walk. Each product has its own basket limit.</p><p>Approach individual plants, animals or trees to collect goods. Deliver them at the matching stall, including from the back aisle. Only you collect coins. Walk up to the gold stack beside the register.</p><p>Pickers fill the holder on the wooden platform to the right of the stall. Cashiers carry up to 10 of each item per trip to the stall or bakery. Stop beside the holder to take items yourself.</p><p>Stand still on a marked tile to pay one coin at a time. Walk away to pause. Step off and back on for another level. Grow plot adds a column, speeds production and increases prices.</p><p>Use Map or press M to see the entire farm. Follow the gates east, south, then west. In Hen Hollow, pick up eggs from the straw and walk up to cows for milk cartons. Bring eggs and milk to the bakery, wait for cake and carry it to the grocery.</p><p>Tap your portrait to change your farmer. Every ten orders adds one bonus coin per sale, up to three.</p>'
  row('⭐',s.sales+' orders served',storage?'Progress saves on this device':'Saving unavailable')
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
  return {id,item,slot,count:0}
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
    entry.slot.textContent=count?entry.item.icon+' '+count:''
  }
  const total=bag.length+(bag.length===1?' item':' items')
  $('load').textContent=total
  const labels=basketSlots.filter(e=>e.count).map(e=>e.item.name+' '+e.count)
  $('contents').hidden=!bag.length
  $('bag').setAttribute('aria-label',['Basket',total,...labels].join(', '))
}
function hud(){
  updateBasket(s.player.bag)
  $('map').disabled=!!s.reveal
  const q=Market.current(s)
  const data={place:q.m.name,level:'Level '+(1+Math.floor(s.sales/5))+'  •  '+s.sales%5+'/5 orders',money:s.money}
  for(const id in data)if($(id).textContent!==String(data[id]))$(id).textContent=data[id]
}
let last=performance.now()
function frame(now){
  let dt=Math.min(.1,(now-last)/1000);last=now
  camera()
  if(!cam.overview&&!panel.open&&!resetPanel.open&&!document.hidden){
    while(dt>0){
      const step=Math.min(dt,1/60)
      Market.update(s,step,...direction())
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
