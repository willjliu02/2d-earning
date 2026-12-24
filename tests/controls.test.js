// Run the shipped scripts together with deterministic frame and input events.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
function browser(w,h){
  const elements={},noop=()=>{},context=new Proxy({},{
    get(obj,key){return obj[key]??noop}
  })
  const node=()=>({setAttribute:noop,showModal(){this.open=true},close(){this.open=false},getContext:()=>context,querySelector:node,setPointerCapture:noop})
  let frame,clock=0
  const sandbox=vm.createContext({
    innerWidth:w,innerHeight:h,devicePixelRatio:2,
    performance:{now:()=>clock},requestAnimationFrame:f=>frame=f,setInterval:noop,
    addEventListener:noop,matchMedia:()=>({matches:w<500}),
    localStorage:{getItem:()=>null,setItem:noop},
    document:{createElement:node,addEventListener:noop,getElementById:id=>elements[id]??=node()}
  })
  sandbox.window=sandbox
  for(const [,file] of fs.readFileSync('index.html','utf8').matchAll(/script src="([^"]+)"/g)){
    vm.runInContext(fs.readFileSync(file,'utf8'),sandbox,{filename:file})
  }
  const tick=()=>frame(clock+=50)
  tick()
  return {sandbox,read:code=>vm.runInContext(code,sandbox),world:elements.world,p:vm.runInContext('s.player',sandbox),tick}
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
  read('s.money=100;Object.assign(s.player,{x:1006,y:388})')
  const base=read('cam.base')
  for(let i=0;i<90;i++)tick()
  assert.ok(read('cam.z')<base)
  assert.ok(read('cam.x')>p.x)
  for(let i=0;i<80;i++)tick()
  assert.equal(read('cam.z'),base)
  assert.equal(read('cam.x'),p.x)
  assert.equal(p.x,1006)
  assert.equal(p.y,388)
})
test('reset pauses play, respects cancellation and replaces the saved farm on confirmation',()=>{
  const {read,tick,sandbox}=browser(390,844)
  let stored
  sandbox.localStorage.setItem=(key,value)=>{stored=JSON.parse(value)}
  read("s.money=83;s.count=3;s.sales=51;s.look.cut=4;s.paid.basket=19;s.player.bag.push('egg');$('reset').onclick()")
  tick()
  read("$('cancelReset').onclick()")
  assert.equal(read('s.money'),83)
  read("$('reset').onclick();$('confirmReset').onclick()")
  assert.deepEqual(stored,JSON.parse(read('JSON.stringify(Market.snapshot(Market.create()))')))
  tick()
  assert.equal(read('s.money'),0)
})
