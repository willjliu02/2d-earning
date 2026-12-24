// Run the shipped scripts together with deterministic frame and input events.
const {test}=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
function browser(w,h){
  const elements={},noop=()=>{},context=new Proxy({},{
    get(obj,key){return obj[key]??noop}
  })
  const node=()=>({getContext:()=>context,querySelector:node,setPointerCapture:noop})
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
  return {world:elements.world,p:vm.runInContext('s.player',sandbox),tick}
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
