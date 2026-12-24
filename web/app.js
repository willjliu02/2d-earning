const $=id=>document.getElementById(id)
const world=$('world'), art=artwork(world), portrait=artwork($('face'))
const panel=$('panel'),section=panel.querySelector('section')
const {style,items,lands}=Grove
const key='market-grove-v2'
let saved,storage=true
try{saved=JSON.parse(localStorage.getItem(key)||localStorage.getItem('township-farm-v1'))}catch{storage=false}
const s=Market.create(saved)
function save(){
  try{localStorage.setItem(key,JSON.stringify(Market.snapshot(s)))}catch{storage=false}
}
setInterval(save,3000)
const cam={},keys=new Set()
let pointer=null,started=false
function stop(){pointer=null;keys.clear()}
window.addEventListener('blur',stop)
window.addEventListener('pagehide',save)
document.addEventListener('visibilitychange',()=>{stop();save()})
function resize(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(devicePixelRatio||1,2)
  Object.assign(cam,{w,h,dpr,z:Math.max(w/1700,h/1070,Math.min(w/1000,h/695))})
  world.width=w*dpr;world.height=h*dpr
}
addEventListener('resize',resize);resize()
function camera(){
  const {w,h,z}=cam
  const follow=(p,size,extent)=>size>=extent?extent/2:Math.max(size/2,Math.min(extent-size/2,p))
  cam.x=follow(s.player.x,w/z,Grove.width*s.count)
  cam.y=follow(s.player.y,h/z,Grove.height)
}
world.onpointerdown=e=>{
  if(pointer||e.button!==0)return
  world.setPointerCapture(e.pointerId)
  pointer={id:e.pointerId,ox:e.clientX,oy:e.clientY,x:e.clientX,y:e.clientY,touch:e.pointerType!=='mouse'}
  started=true
}
world.onpointermove=e=>{
  if(pointer?.id===e.pointerId){pointer.x=e.clientX;pointer.y=e.clientY}
}
world.onlostpointercapture=world.onpointerup=world.onpointercancel=e=>{if(pointer?.id===e.pointerId)stop()}
world.oncontextmenu=e=>e.preventDefault()
onkeydown=e=>{
  if(panel.open)return
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','s','d','w'].includes(e.key)){
    keys.add(e.key);started=true;e.preventDefault()
  }
}
onkeyup=e=>keys.delete(e.key)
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
function row(icon,name,detail,button,action,disabled=false){
  const el=document.createElement('div')
  el.className='row'
  el.innerHTML='<span></span><div><b></b><small></small></div>'
  el.firstChild.textContent=icon
  el.querySelector('b').textContent=name
  el.querySelector('small').textContent=detail
  if(button){
    const b=document.createElement('button')
    b.textContent=button;b.onclick=action;b.disabled=disabled;b.className='buy'
    el.append(b)
  }
  section.append(el)
}
$('close').onclick=()=>panel.close()
panel.onclose=save
$('shop').onclick=function shop(){
  show('Upgrades · '+style.symbol+' '+s.money)
  for(const u of Market.offers(s)){
    const max=!u.land&&u.level>=u.max
    row(u.icon,u.name+(u.land?'':' · '+u.level+'/'+u.max),u.detail,max?'Max':style.symbol+' '+u.cost,()=>{
      if(Market.buy(s,u.key)){save();if(u.land)panel.close();else shop()}
    },max||u.cost>s.money)
  }
}
$('profile').onclick=function avatar(){
  show('Your farmer')
  for(const [k,name] of Object.entries({hats:'Hat',skin:'Skin tone',hair:'Hair',shirts:'Shirt'})){
    const i=s.look[k]
    row(['🧑‍🌾','🎨','✂️','👕'][section.childElementCount],name,k==='hats'?style[k][i]:'Color '+(i+1),'Next ›',()=>{
      s.look[k]=(i+1)%style[k].length;portrait.portrait(s.look);avatar()
    })
    if(k!=='hats')section.lastChild.firstChild.style.background=style[k][i]
  }
  const preview=$('face').cloneNode();preview.removeAttribute('id')
  artwork(preview).portrait(s.look);preview.style='display:block;margin:auto'
  section.prepend(preview)
}
$('bag').onclick=()=>{
  show('Basket · '+$('load').textContent)
  for(const q of s.markets.slice(0,s.count))for(const id of q.m.crops){
    row(items[id].icon,items[id].name+' × '+s.player.bag.filter(i=>i===id).length,
      q.m.name+' · '+q.stock[id]+' stocked · '+style.symbol+Market.price(s,id)+' each')
  }
}
$('help').onclick=()=>{
  show('Market Grove')
  section.innerHTML='<p>Hold the mouse toward your destination, use WASD or arrow keys, or touch and drag like a joystick.</p><p>Walk into a crop patch to fill your basket. Bring it beside the striped stall to unload. Each shopper waits for their full order.</p><p>Walk over the gold tray to bank sales. Buy upgrades or hire staff at each market. Follow the horizontal path between unlocked farms.</p><p>Every five orders adds one bonus coin to future orders. Tap your portrait to change outfits and the basket to inspect stock.</p>'
  row('⭐',s.sales+' orders served',storage?'Progress saves on this device':'Saving unavailable')
}
$('symbol').textContent=style.symbol
$('symbol').title=style.currency
portrait.portrait(s.look)
function arrow(p,b){
  return ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(b.y-p.y,b.x-p.x)*4/Math.PI)+8)%8]
}
function hud(){
  const q=Market.current(s),p=s.player,first=q.line[0],cap=Market.capacity(s)
  const goal=!started&&!s.sales?(matchMedia('(pointer:coarse)').matches?'Swipe to walk':'Hold mouse to walk')+' · Pick '+items[first.id].icon:
    p.bag.length?'Bring crops to the market '+arrow(p,q.m.stand):q.cash?'Collect '+style.symbol+' '+q.cash+' by the register '+arrow(p,q.m.till):
    q.stock[first.id]>=first.qty?'Serving the next customer…':'Harvest '+items[first.id].icon+' '+items[first.id].name+' × '+(first.qty-q.stock[first.id])+' '+arrow(p,q.m.beds.find(b=>b.id===first.id))
  const data={place:q.m.name,level:'Level '+(1+Math.floor(s.sales/5))+'  •  '+s.sales%5+'/5 orders',money:s.money,load:p.bag.length+'/'+cap,goal}
  for(const id in data)if($(id).textContent!==String(data[id]))$(id).textContent=data[id]
}
let last=performance.now()
function frame(now){
  let dt=Math.min(.1,(now-last)/1000);last=now
  camera()
  if(!panel.open&&!document.hidden){
    while(dt>0){
      const step=Math.min(dt,1/60)
      Market.update(s,step,...direction())
      dt-=step;camera()
    }
  }
  art.draw(s,cam)
  if(pointer?.touch)art.joystick(pointer)
  hud()
  requestAnimationFrame(frame)
}
frame(performance.now())
