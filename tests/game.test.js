const test=require('node:test')
const assert=require('node:assert/strict')
const G=require('../web/world.js'),M=require('../web/game.js')
function run(s,seconds,x=0,y=0){
  for(let i=0;i<seconds*60;i++)M.update(s,1/60,x*100,y*100)
}
test('seeded scenery, bounded world and traversable market route',()=>{
  for(const m of G.lands){
    assert.deepEqual(G.generate(G.maps[m.index],m.index),m)
    assert.equal(G.walkable(m.stand.x,m.stand.y,3),false)
    for(const b of m.beds)assert.ok(G.walkable(b.x,b.y,3))
    assert.ok(G.walkable(m.till.x,m.till.y,3))
  }
  const s=M.create({count:3})
  run(s,20,1)
  assert.ok(s.player.x>=3260&&s.player.x<=3270)
  run(s,20,-1)
  assert.ok(s.player.x>=30&&s.player.x<35)
  run(s,4,1);run(s,5,-1)
  assert.ok(s.player.x<35)
})
test('walk from spawn to field, unload, serve, bank and regrow',()=>{
  const s=M.create(),q=M.current(s)
  run(s,.6,-1,-1);run(s,1.3)
  assert.equal(s.player.bag.length,M.capacity(s))
  assert.equal(q.ready.carrot,6)
  run(s,.38,0,1);run(s,1.1,1);run(s,1)
  assert.equal(s.player.bag.length,0)
  assert.equal(q.stock.carrot,5)
  assert.equal(q.line[0].id,'tomato')
  assert.equal(q.cash,6);assert.equal(s.money,0)
  run(s,1,1)
  assert.equal(q.cash,0);assert.equal(s.money,6)
  run(s,20)
  assert.equal(q.ready.carrot,12)
  assert.equal(q.line.length,3)
})
test('upgrades enforce costs, caps, and preserve player state',()=>{
  const s=M.create()
  assert.equal(M.buy(s,'helper'),false)
  assert.equal(M.buy(s,'meadow-helper'),false)
  s.money=5000
  assert.ok(M.buy(s,'carrot'))
  assert.equal(M.price(s,'carrot'),9)
  for(let i=0;i<4;i++)assert.ok(M.buy(s,'basket'))
  assert.equal(M.buy(s,'basket'),false)
  assert.equal(M.capacity(s),18)
  s.look.hats=2
  assert.ok(M.buy(s,'open-orchard'))
  assert.equal(M.current(s).m.id,'orchard')
  assert.equal(M.buy(s,'open-orchard'),false)
  const copy=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  assert.deepEqual(M.snapshot(copy),M.snapshot(s))
})
test('automated farms keep earning while player travels',()=>{
  const s=M.create({money:185})
  M.buy(s,'meadow-helper');M.buy(s,'meadow-cashier')
  run(s,120)
  assert.ok(s.money>=100)
  assert.ok(M.buy(s,'open-orchard'))
  const before=s.money
  run(s,180)
  assert.ok(s.money>before+350)
  assert.ok(M.buy(s,'open-hen'))
  for(const q of s.markets){
    s.player.x=q.m.x+550
    if(!q.workers.length)assert.ok(M.buy(s,q.m.id+'-helper'))
  }
  run(s,100)
  assert.ok(s.markets.slice(1).every(q=>q.cash>0))
})
test('MVP balances migrate and invalid saves fall back safely',()=>{
  assert.equal(M.create({money:44,unlocked:{helper:true}}).markets[0].workers.length,1)
  const s=M.create({count:-5,x:99999,y:200,bag:['poison'],levels:{boots:-1},money:-20})
  assert.equal(s.count,1);assert.deepEqual(s.player.bag,[]);assert.equal(s.money,0)
  assert.equal(s.player.x,547)
})
