// Run the shipped scripts together with deterministic frame and input events.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
function browser(w,h,save=null){
  const elements={},noop=()=>{},context=new Proxy({},{
    get(obj,key){return obj[key]??noop}
  })
  const node=()=>({children:[],append(...els){this.children.push(...els)},replaceChildren(){this.children=[]},
    get textContent(){return this.children.map(v=>typeof v==='string'?v:v.textContent).join('')},
    set textContent(value){this.children=[value]},setAttribute:noop,showModal(){this.open=true},close(){this.open=false},getContext:()=>context,querySelector:node,setPointerCapture:noop})
  const surfaces=[]
  let frame,clock=0
  const sandbox=vm.createContext({
    innerWidth:w,innerHeight:h,devicePixelRatio:2,
    performance:{now:()=>clock},requestAnimationFrame:f=>frame=f,setInterval:noop,
    addEventListener:noop,matchMedia:()=>({matches:w<500}),
    localStorage:{getItem:()=>JSON.stringify(save),setItem:noop},
    document:{createElement:tag=>{const el=node();if(tag==="canvas"){
      el.fills=0
      const ctx=Object.create(context)
      ctx.fill=()=>el.fills++
      el.getContext=()=>ctx
      surfaces.push(el)
    }return el},addEventListener:noop,getElementById:id=>elements[id]??=node()}
  })
  sandbox.window=sandbox
  for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/script src="([^"]+)"/g)){
    vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file})
  }
  const tick=()=>frame(clock+=50)
  tick()
  return {sandbox,surfaces,read:code=>vm.runInContext(code,sandbox),world:elements.world,p:vm.runInContext('s.player',sandbox),tick}
}
test('mouse steers immediately, redirects on hold and stops on release',()=>{
  const {world,p,tick}=browser(1440,900),x=p.x
  world.onpointerdown({pointerId:1,button:0,pointerType:'mouse',clientX:100,clientY:450})
  tick();assert.ok(p.x<x)
  world.onpointermove({pointerId:1,clientX:1300,clientY:450})
  tick();assert.ok(p.x>x-1)
  world.onpointerup({pointerId:1})
  const end=p.x
  tick();assert.equal(p.x,end)
})
test('phone touch uses swipe displacement and stops on cancellation',()=>{
  const {world,p,tick}=browser(390,844),y=p.y
  world.onpointerdown({pointerId:2,button:0,pointerType:'touch',clientX:30,clientY:710})
  tick();assert.equal(p.y,y)
  world.onpointermove({pointerId:2,clientX:30,clientY:610})
  tick();assert.ok(p.y<y)
  world.onpointercancel({pointerId:2})
  const end=p.y
  tick();assert.equal(p.y,end)
})
test('WASD, uppercase keys and arrows move and stop on keyup',()=>{
  const {sandbox,p,tick}=browser(1280,800)
  for(const [key,axis,sign] of [['W','y',-1],['a','x',-1],['s','y',1],['d','x',1],
    ['ArrowUp','y',-1],['ArrowLeft','x',-1],['ArrowDown','y',1],['ArrowRight','x',1]]){
    const start=p[axis]
    sandbox.onkeydown({key,preventDefault(){}})
    tick()
    assert.ok((p[axis]-start)*sign>0)
    sandbox.onkeyup({key})
    const end=p[axis];tick();assert.equal(p[axis],end)
  }
})
test('phone camera zooms out for the lock and returns to the same player',()=>{
  const {read,tick,p}=browser(390,844)
  read('Object.assign(s.player,{x:lands[2].x+61,y:lands[2].y+388})')
  read("$('zoomOut').onclick()");tick();const base=read('cam.z')
  for(let i=0;i<90;i++)tick()
  assert.ok(read('cam.z')<base)
  assert.ok(read('cam.x')>p.x)
  for(let i=0;i<80;i++)tick()
  assert.equal(read('cam.z'),base)
  assert.equal(read('cam.x'),p.x)
  assert.equal(p.x,read("lands[2].x+61"))
  assert.equal(p.y,read("lands[2].y+388"))
})
test('reset pauses play, respects cancellation and replaces the saved farm on confirmation',()=>{
  const {read,tick,sandbox}=browser(390,844)
  let stored
  sandbox.localStorage.setItem=(key,value)=>{stored=JSON.parse(value)}
  read("s.money=83;s.open.add('hen');s.sales=51;s.look.cut=4;s.paid.basket=19;s.player.bag.push('egg');$('reset').onclick()")
  tick()
  read("$('cancelReset').onclick()")
  assert.equal(read('s.money'),83)
  read("$('reset').onclick();$('confirmReset').onclick()")
  assert.deepEqual(stored,JSON.parse(read('JSON.stringify(Market.snapshot(Market.create()))')))
  tick()
  assert.equal(read('s.money'),200)
})
test('all terrain and previews exist before travel and unlocks allocate no new canvases',()=>{
  const {read,tick,surfaces}=browser(390,844)
  const maps=read('lands.length')
  const {width,height}=read('Grove.bounds')
  const landscapes=surfaces.filter(c=>c.width>3000&&c.width>c.height)
  assert.equal(landscapes.length,1)
  assert.ok(landscapes[0].width*landscapes[0].height<=12.01e6)
  assert.equal(surfaces.filter(c=>c.width>650&&c.width<900).length,maps-1)
  const initial=surfaces.length
  read("Object.assign(s.player,{x:lands[2].x+61,y:lands[2].y+388})")
  tick()
  const start=read('cam.x')
  for(let i=0;i<180;i++)tick()
  assert.equal(read('s.open.size'),2)
  assert.equal(read('cam.x'),start)
  assert.equal(surfaces.length,initial)
})
test('overview fits all plots on desktop and phone, pauses movement and returns to play',()=>{
  for(const [w,h] of [[390,844],[1280,800]]){
    const {read,tick,sandbox,world}=browser(w,h)
    const time=read('s.time')
    read("$('map').onclick()")
    world.onpointerdown({button:0,pointerId:1,clientX:50,clientY:8})
    tick()
    assert.equal(read('pointer'),null)
    assert.equal(read('s.time'),time)
    assert.ok(read('Grove.bounds.width*cam.z')<=w)
    assert.ok(read('Grove.bounds.height*cam.z')<=h-180)
    sandbox.onkeydown({key:'Escape'})
    tick()
    assert.ok(read('s.time')>time)
  }
})

test('reset after loading a stocked farm reuses pristine locked previews',()=>{
  const fresh=browser(390,844)
  const save=JSON.parse(fresh.read(`s.open=new Set(lands.map(m=>m.id))
    for(const q of s.markets)for(const id of q.m.products)q.stock[id]=12
    JSON.stringify(Market.snapshot(s))`))
  const loaded=browser(390,844,save)
  assert.equal(loaded.read('s.open.size'),loaded.read('lands.length'))
  loaded.read("$('reset').onclick();$('confirmReset').onclick();$('map').onclick()")
  assert.equal(loaded.read('s.open.size'),1)
  const previews=b=>b.surfaces.filter(c=>c.width>650&&c.width<900).map(c=>c.fills)
  assert.equal(previews(fresh).length,fresh.read("lands.length-1"))
  assert.deepEqual(previews(loaded),previews(fresh))
})

test('basket HUD groups restored products and tracks changes even with the same total',()=>{
  const {read,tick,p}=browser(390,844,{count:4,bag:['tomato','carrot','cake','carrot']})
  const contents=()=>read("$('contents').children.filter(el=>!el.hidden).map(el=>el.textContent).join(', ')")
  assert.equal(read("$('load').textContent"),'4 items')
  assert.equal(contents(),'🥕 2, 🍅 1, 🍰 1')
  p.bag[0]='cake'
  tick()
  assert.equal(contents(),'🥕 2, 🍰 2')
  p.bag.splice(1)
  tick()
  assert.equal(read("$('load').textContent"),'1 item')
  assert.equal(contents(),'🍰 1')
  p.bag.length=0
  tick()
  assert.equal(contents(),'')
  assert.equal(read("$('contents').hidden"),true)
  assert.equal(read("$('load').textContent"),'0 items')
})

test('selecting a locked plot visits the public side and requires walking onto its gate',()=>{
  const {read,world,sandbox,tick}=browser(390,844)
  read("$('map').onclick()")
  world.onpointerdown({button:0,pointerId:1,clientX:195,clientY:422+read("(Grove.source('wheat').y+Grove.height/2-cam.y)*cam.z")})
  for(let i=0;i<30;i++)tick()
  assert.equal(read('cam.overview'),false)
  assert.equal(read('Market.current(s).m.id'),'grain')
  assert.equal(read('s.money'),200)
  assert.equal(read('s.open.size'),1)
  sandbox.onkeydown({key:'a',preventDefault(){}})
  for(let i=0;i<10;i++)tick()
  sandbox.onkeyup({key:'a'})
  for(let i=0;i<175;i++)tick()
  assert.equal(read("s.open.has('grain')"),true)
  assert.equal(read('s.money'),0)
})
test('zoom adjusts the gameplay viewport and preserves the overview and browser shortcuts',()=>{
  for(const [w,h] of [[390,844],[1280,800]]){
    const {read,world,tick,sandbox}=browser(w,h)
    const key=key=>sandbox.onkeydown({key,preventDefault(){}})
    const wheel=deltaY=>world.onwheel({deltaY,preventDefault(){}})
    const start=read('cam.z')
    assert.equal(read('cam.percent'),100)
    const previousScale=.8*Math.min(read('cam.base'),Math.max(w/1630,Math.min(w/778,h/830)))
    assert.ok(Math.abs(start-.8*previousScale)<1e-12)
    read("$('zoomOut').onclick()");tick()
    assert.ok(read('cam.z')<start)
    key('+');tick();assert.equal(read('cam.z'),start)
    wheel(-100)
    assert.equal(read('cam.percent'),110)
    sandbox.onkeydown({key:'-',ctrlKey:true})
    assert.equal(read('cam.percent'),110)
    for(let i=0;i<12;i++)key('=')
    assert.equal(read('cam.percent'),160)
    assert.ok(read("$('zoomIn').disabled"))
    key('m')
    const full=read('cam.z')
    key('-');wheel(100);tick()
    assert.equal(read('cam.z'),full)
    assert.ok(read("$('zoom').hidden"))
    key('Escape');tick()
    assert.equal(read('cam.z'),1.6*start)
    for(let i=0;i<15;i++)key('-')
    assert.equal(read('cam.percent'),40)
    assert.ok(read("$('zoomOut').disabled"))
    read("$('zoomLevel').onclick()")
    assert.equal(read('cam.z'),start)
    read("$('zoomIn').onclick()")
    key('0')
    assert.equal(read('cam.z'),start)
  }
})
test('a tall corn stack keeps its count in the basket only',()=>{
  const {world,read,p,tick}=browser(1280,800)
  const labels=[]
  world.getContext('2d').fillText=value=>labels.push(String(value))
  p.bag.push(...Array(16).fill('corn'))
  tick()
  assert.ok(!labels.includes('16'))
  assert.equal(read("$('load').textContent"),'16 items')
  assert.equal(read("$('contents').children.find(el=>!el.hidden).textContent"),'🌽 16')
})
test('holding Shift adds 50% to arrows, WASD, mouse and touch, including the farm car',()=>{
  for(const gear of [0,2]){
    const {read,sandbox,world,tick,p}=browser(390,844,{gear})
    const down=key=>sandbox.onkeydown({key,preventDefault(){}})
    const up=key=>sandbox.onkeyup({key})
    const speed=gear===2?410:225
    function check(multiplier){
      const x=p.x
      tick()
      assert.ok(Math.abs(p.x-x-speed*.05*multiplier)<1e-7)
    }
    for(const mode of ['ArrowRight','D','mouse','touch']){
      read('Market.travel(s,Grove.square);camera()')
      if(mode==='mouse'||mode==='touch'){
        world.onpointerdown({pointerId:1,button:0,pointerType:mode,clientX:310,clientY:422})
        world.onpointermove({pointerId:1,clientX:320,clientY:422})
      }else down(mode)
      check(1);down('Shift');check(1.5);up('Shift');check(1)
      world.onpointerup({pointerId:1});up(mode)
    }
  }
})
test('Sprint works with a second finger, never stacks with Shift and releases independently',()=>{
  const {read,world,sandbox,tick,p}=browser(390,844)
  const sprint=read("$('sprint')")
  const drag=()=>{
    world.onpointerdown({pointerId:1,button:0,pointerType:'touch',clientX:50,clientY:400})
    world.onpointermove({pointerId:1,clientX:120,clientY:400})
  }
  function check(multiplier){
    const x=p.x
    tick()
    assert.ok(Math.abs(p.x-x-225*.05*multiplier)<1e-7)
  }
  drag()
  sprint.onpointerdown({pointerId:2,button:0})
  check(1.5)
  sandbox.onkeydown({key:'Shift'})
  check(1.5)
  sandbox.onkeyup({key:'Shift'})
  world.onpointerup({pointerId:1})
  check(0)
  drag();check(1.5)
  sprint.onpointercancel({pointerId:2});check(1)
  sprint.onpointerdown({pointerId:3,button:0});check(1.5)
  sprint.onpointerup({pointerId:3});check(1)
  read("stop()");check(0)
})
test('info credits Township and pauses movement until closed',()=>{
  const {read,p,tick,sandbox}=browser(390,844)
  read("section.replaceChildren=()=>{}; $('info').onclick()")
  assert.ok(read('panel.open'))
  assert.match(read('section.innerHTML'),/Township.*by Playrix/)
  assert.match(read('section.innerHTML'),/independent game/)
  const x=p.x
  const right=()=>sandbox.onkeydown({key:'ArrowRight',preventDefault(){}})
  right();tick();assert.equal(p.x,x)
  read("$('close').onclick()")
  right();tick();assert.ok(p.x>x)
})
