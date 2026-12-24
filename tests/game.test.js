const test=require('node:test')
const assert=require('node:assert/strict')
const G=require('../web/world.js'),M=require('../web/game.js')
function run(s,seconds,x=0,y=0){
  for(let i=0;i<Math.round(seconds*60);i++)M.update(s,1/60,x*100,y*100)
}
function place(s,{x,y}){
  assert.ok(G.walkable(x,y,s.count),'blocked destination '+[x,y])
  Object.assign(s.player,{x,y})
}
function pad(s,key,index=0){
  const u=M.pads(s,s.markets[index]).find(u=>u.key===key)
  assert.ok(u,key)
  place(s,u)
  return u
}
test('seeded terrain has walkable sources, pads, and east, south and west routes',()=>{
  for(const m of G.lands){
    assert.deepEqual(G.generate(G.maps[m.index],m.index),m)
    const s=M.create({count:m.index+1})
    for(const point of [...m.beds,m.till,...M.pads(s,s.markets[m.index])])place(s,point)
    if(!m.gate)continue
    const {dx,dy}=m.gate
    place(s,m.gate);run(s,1,dx,dy)
    assert.equal(M.current(s).m,m)
    s.count++;place(s,m.gate);run(s,1.5,dx,dy)
    assert.equal(M.current(s).m.index,m.index+1)
    run(s,1.5,-dx,-dy)
    assert.equal(M.current(s).m,m)
  }
})
test('cross the stall in both directions and deliver from behind',()=>{
  const s=M.create({bag:['tomato','tomato']}),q=M.current(s)
  for(const x of [610,736,860])for(const y of [165,190,260,342,357])assert.equal(G.walkable(x,y,1),true)
  place(s,{x:550,y:151});run(s,.85,1);run(s,1,0,1)
  assert.ok(s.player.x>730&&s.player.y>357)
  assert.equal(q.stock.tomato,2)
  run(s,.6,0,-1);run(s,1,1);assert.ok(s.player.x>890)
})
test('separate capacity and delivery filtering even with mixed bags',()=>{
  const s=M.create({count:2}),q=M.current(s)
  for(const m of G.lands.slice(0,2))for(const b of m.beds){
    for(const dx of [-84,-28,28,84]){place(s,{x:b.x+dx,y:b.y});run(s,.6)}
    assert.equal(M.carried(s.player,b.id),10)
  }
  assert.equal(s.player.bag.length,40)
  place(s,{x:604,y:390});run(s,3)
  assert.equal(s.player.bag.length,20)
  assert.equal(s.markets[1].stock.berry,0)
  assert.equal(M.carried(s.player,'berry'),10)
  const copy=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  assert.deepEqual(copy.player.bag,s.player.bag)
  assert.ok(q.cash>0)
})
test('walk to carrots, serve, pick up coins individually and regrow',()=>{
  const s=M.create(),q=M.current(s)
  run(s,.75,-1,-1);run(s,1.9)
  assert.equal(s.player.bag.length,2)
  run(s,.38,1);run(s,.48,0,1);run(s,.46,1);run(s,1.6)
  assert.equal(q.stock.carrot,1)
  assert.equal(q.line[0].id,'tomato')
  assert.equal(q.cash,3);assert.equal(s.money,0)
  place(s,q.m.till);run(s,1/60)
  assert.equal(q.cash,2);assert.equal(s.money,1)
  assert.equal(s.events.at(-1).target,s.player)
  run(s,1);assert.equal(q.cash,0);assert.equal(s.money,3)
  run(s,35);assert.equal(q.ready.carrot,12)
})
test('pads require stopping, save partial funds, and charge one tier per visit',()=>{
  let s=M.create({money:12})
  pad(s,'basket');run(s,.36)
  assert.ok(s.money>0&&s.money<12)
  run(s,1);assert.equal(s.money,0);assert.equal(s.paid.basket,12)
  s=M.create(M.snapshot(s));s.money=200;run(s,6)
  assert.equal(M.capacity(s),14);assert.equal(s.money,182)
  run(s,.4,1);run(s,.4,-1);run(s,5)
  assert.equal(M.capacity(s),18);assert.equal(s.money,122)
  pad(s,'meadow-garden');run(s,4)
  assert.equal(M.columns(s,G.lands[0]),5)
  assert.equal(s.markets[0].ready.tomato,15)
  assert.equal(M.columns(s,G.lands[1]),4)
  assert.ok(M.price(s,'carrot')>G.items.carrot.price)
})
test('land reveal pins the avatar and staggers customer arrivals before control returns',()=>{
  const s=M.create({money:100}),q=s.markets[1]
  const {x,y}=pad(s,'open-orchard')
  run(s,3.4);assert.equal(s.count,2);assert.equal(s.money,0)
  run(s,1.9,1);assert.equal(q.line.length,0)
  run(s,.4,1);assert.equal(q.line.length,1)
  run(s,1,1);assert.equal(q.line.length,3)
  assert.deepEqual([s.player.x,s.player.y],[x,y])
  run(s,2);assert.equal(s.reveal,null)
  run(s,1,1);assert.equal(M.current(s),q)
})
test('a cake requires both ingredients, survives saving and must be carried to the grocery',()=>{
  let s=M.create({count:3,bag:['egg','carrot']})
  const m=G.lands[2],counter={x:m.baker.x,y:m.baker.y+45},shop={x:m.stand.x,y:m.stand.y+55}
  place(s,shop);run(s,1);assert.equal(s.player.bag.length,2)
  place(s,counter);run(s,4)
  assert.equal(s.markets[2].inputs.egg,1);assert.equal(s.markets[2].output,0)
  s.player.bag.push('milk');run(s,.6)
  assert.ok(s.markets[2].baking>0)
  s=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  const q=s.markets[2]
  place(s,shop);run(s,3);assert.equal(q.output,1);assert.equal(q.cash,0)
  place(s,counter);run(s,.3);assert.deepEqual(s.player.bag,['carrot','cake'])
  place(s,shop);run(s,.4);assert.equal(q.cash,32);assert.deepEqual(s.player.bag,['carrot'])
})
test('pickers and cashiers automate all four markets including bakery',()=>{
  const s=M.create({count:4,money:740})
  for(const m of G.lands){
    for(const name of ['helper','cashier']){
      pad(s,m.id+'-'+name,m.index);run(s,3.5)
      assert.equal(M.level(s,m,name),1)
    }
  }
  const before=s.money
  run(s,100)
  assert.equal(s.money,before)
  assert.equal(s.earned,0)
  assert.ok(s.markets.every(q=>q.serial>6&&q.cash>0))
  const q=s.markets[0]
  place(s,q.m.till);run(s,1/60)
  assert.equal(s.money,before+1)
})
test('old Hen Hollow saves migrate, invalid inventory drops and avatar persists',()=>{
  const s=M.create({count:3,x:2600,y:400,look:{avatar:1},markets:[{},{},{stock:{egg:6}}]})
  assert.equal(M.current(s).m.id,'hen')
  assert.equal(M.current(s).inputs.egg,6)
  assert.equal(M.create(M.snapshot(s)).look.avatar,1)
  assert.equal(M.create({money:44,unlocked:{helper:true}}).markets[0].workers.length,1)
  const bad=M.create({count:-5,x:99999,y:200,bag:['poison'],money:-20})
  assert.equal(bad.count,1);assert.deepEqual(bad.player.bag,[]);assert.equal(bad.money,0)
})
test('picker alone fills a persistent holder, never the market or wallet',()=>{
  const s=M.create({levels:{'meadow-helper':1}}),q=M.current(s)
  run(s,30)
  assert.ok(q.holder.carrot>0&&q.holder.tomato>0)
  assert.deepEqual(q.stock,{carrot:0,tomato:0})
  assert.equal(s.sales+q.cash+s.money,0)
  const copy=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  assert.deepEqual(M.current(copy).holder,q.holder)
  place(copy,q.m.holder);run(copy,.1)
  assert.equal(copy.player.bag.length,1)
})
test('cashier cannot harvest or bank and saves retain in-transit goods',()=>{
  let s=M.create({levels:{'meadow-cashier':1}}),q=M.current(s)
  run(s,20)
  assert.equal(q.ready.carrot,12);assert.equal(s.sales,0)
  q.holder.carrot=1
  for(let i=0;i<180&&!q.cashier.bag.length;i++)run(s,1/60)
  assert.deepEqual(q.cashier.bag,['carrot'])
  assert.equal(q.holder.carrot,0)
  assert.equal(q.stock.carrot,0)
  s=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  run(s,10)
  assert.equal(s.sales,1);assert.equal(M.current(s).cash,3);assert.equal(s.money,0)
})
test('pickup range is radial and specific to each collectible, even after reloading',()=>{
  const s=M.create(),q=M.current(s),site=q.sites.carrot[0]
  place(s,{x:site.x-40,y:site.y-40});run(s,.5)
  assert.equal(s.player.bag.length,0)
  place(s,{x:site.x-M.pickupRadius,y:site.y});run(s,1)
  assert.equal(s.player.bag.length,1)
  assert.equal(site.ready,false)
  const copy=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  run(copy,1);assert.equal(copy.player.bag.length,1)
  assert.equal(M.current(copy).sites.carrot[0].ready,false)
  place(copy,q.sites.carrot.at(-1));run(copy,.1)
  assert.equal(copy.player.bag.length,2)
})
test('pickers walk within range of each source before harvesting',()=>{
  const s=M.create({count:4,levels:Object.fromEntries(G.lands.map(m=>[m.id+'-helper',1]))})
  const seen=new Set()
  for(let i=0;i<60*30;i++){
    const before=s.markets.map(q=>q.workers[0].bag.length)
    run(s,1/60)
    s.markets.forEach((q,j)=>{
      const w=q.workers[0]
      if(w.bag.length<=before[j])return
      const id=w.bag.at(-1),event=s.events.find(e=>e.id===id&&e.t===0&&e.toX===w.x)
      assert.ok(event)
      assert.ok(M.dist(w,event.from)<=M.pickupRadius)
      seen.add(id)
    })
  }
  assert.deepEqual(seen,new Set(G.lands.flatMap(m=>m.crops)))
})
test('egg pickup uses individual pen positions and milk comes directly from each cow',()=>{
  const s=M.create({count:3}),q=s.markets[2]
  const eggs=q.sites.egg,milk=q.sites.milk
  assert.equal(new Set(eggs.map(e=>[e.x,e.y].join())).size,eggs.length)
  place(s,eggs[0]);run(s,1/60)
  assert.equal(eggs[0].ready,false)
  assert.equal(s.events[0].y,eggs[0].y)
  assert.equal(eggs.at(-1).ready,true)
  const cow=milk[0]
  place(s,{x:cow.x-M.pickupRadius-1,y:cow.y});run(s,.6)
  assert.equal(M.carried(s.player,'milk'),0)
  place(s,cow);run(s,.6)
  assert.equal(M.carried(s.player,'milk'),3)
  assert.ok(milk.slice(0,3).every(site=>!site.ready))
  assert.ok(milk.slice(3).every(site=>site.ready))
  run(s,4)
  assert.ok(eggs[0].ready)
})
test('base sale values are lower and the order bonus stops at three',()=>{
  const s=M.create({sales:500}),q=M.current(s)
  assert.deepEqual(['carrot','tomato','corn','berry','cake','apple'].map(id=>M.price(s,id)),[3,4,7,10,32,21])
  q.stock.carrot=1;run(s,.1)
  assert.equal(q.cash,6)
})
test('all raw resources grow at 110 percent of their base rate',()=>{
  for(const m of G.lands)for(const id of m.crops){
    const s=M.create({count:4,markets:G.lands.map(()=>({ready:{[id]:0}}))})
    const q=s.markets[m.index]
    run(s,G.items[id].seconds/1.1-.04)
    assert.equal(q.ready[id],0)
    run(s,.08)
    assert.equal(q.ready[id],1)
  }
})
test('holder platforms are off the main paths and accessible on every map',()=>{
  for(const m of G.lands){
    const h=m.holder
    assert.ok(h.x-m.x>550+53+57&&h.y-m.y<388-53-36)
    assert.ok(G.walkable(h.x,h.y,4))
    assert.ok(G.walkable(m.stand.x,m.stand.y,4))
  }
})
test('haircut selection persists separately from color and supports old saves',()=>{
  const s=M.create({look:{hair:2,cut:5}})
  const again=M.create(M.snapshot(s))
  assert.equal(again.look.cut,5)
  assert.equal(again.look.hair,2)
  assert.equal(M.create({look:{hair:2}}).look.cut,0)
})
test('each farmer has seven distinct, saveable hairstyles',()=>{
  assert.equal(new Set(G.style.cut.flat()).size,14)
  for(const [avatar,cuts] of G.style.cut.entries()){
    assert.equal(cuts.length,7)
    for(const cut of cuts.keys()){
      const s=M.create({look:{avatar,cut,hair:2}})
      assert.equal(s.look.cut,cut)
      assert.deepEqual(M.create(M.snapshot(s)).look,s.look)
    }
  }
})
test('cashier loads the starting allowance per product and delivers partial loads',()=>{
  const s=M.create({levels:{'meadow-cashier':1,basket:4}}),q=M.current(s),w=q.cashier
  const limit=M.capacity(M.create())
  assert.equal(limit,10)
  Object.assign(q.holder,{carrot:14,tomato:3})
  for(let i=0;i<600;i++){
    run(s,1/60)
    if(w.bag.length&&M.dist(w,q.m.holder)>M.pickupRadius)break
  }
  assert.equal(M.carried(w,'carrot'),limit)
  assert.equal(M.carried(w,'tomato'),3)
  assert.deepEqual(q.holder,{carrot:4,tomato:0})
  run(s,16)
  assert.equal(w.bag.length,0)
  assert.equal(q.holder.carrot,0)
  assert.ok(s.sales>0)
  assert.equal(s.money,0)
})
test('locked plots have real beds but reject movement, purchases and production',()=>{
  const s=M.create()
  for(const q of s.markets.slice(1)){
    assert.ok(q.m.beds.length&&q.sites[q.m.crops[0]].length)
    assert.deepEqual(M.pads(s,q),[])
    for(let u=0;u<G.width;u+=30)for(let v=0;v<G.height;v+=30)
      assert.equal(G.walkable(q.m.x+u,q.m.y+v,s.count),false)
    const id=q.m.crops[0]
    q.sites[id][0].ready=false;q.ready[id]--
  }
  const before=JSON.stringify(s.markets.slice(1))
  run(s,15)
  assert.equal(JSON.stringify(s.markets.slice(1)),before)
  const next=s.markets[1]
  s.money=100;pad(s,'open-orchard');run(s,9)
  assert.equal(s.markets[1],next)
  assert.equal(next.line.length,3)
  assert.ok(G.walkable(next.m.till.x,next.m.till.y,s.count))
})
test('each crossing joins matching road ends with a clear walkable centerline',()=>{
  for(const m of G.lands)for(const p of m.paths){
    const neighbor=G.locate(m.x+550+p.dx*G.width,m.y+360+p.dy*G.height,G.lands.length)
    const widthAtEnd=land=>land.roads.find(({points:a})=>
      [0,a.length-2].some(i=>land.x+a[i]===p.x&&land.y+a[i+1]===p.y))?.width
    assert.ok(widthAtEnd(m),m.name+' has a road to '+neighbor.name)
    assert.equal(widthAtEnd(m),widthAtEnd(neighbor))
    for(let d=-70;d<=70;d+=5){
      assert.ok(G.walkable(p.x+p.dx*d,p.y+p.dy*d,G.lands.length))
    }
  }
})
