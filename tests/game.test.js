const test=require('node:test')
const assert=require('node:assert/strict')
const G=require('../web/world.js'),M=require('../web/game.js')
const all=G.lands.map(m=>m.id)
const farm=(options={})=>M.create({open:all,money:0,x:547,y:390,...options})
function run(s,seconds,x=0,y=0){
  for(let i=0;i<Math.round(seconds*60);i++)M.update(s,1/60,x*100,y*100)
}
function place(s,{x,y}){
  assert.ok(G.walkable(x,y,s.open),'blocked destination '+[x,y])
  Object.assign(s.player,{x,y})
}
function pad(s,key,index=0){
  const u=M.pads(s,s.markets[index]).find(u=>u.key===key)
  assert.ok(u,key)
  place(s,u)
  return u
}
test('seeded terrain has reachable sources and pads, including the closed loop to Apple Vale',()=>{
  const s=farm()
  for(const m of G.lands){
    assert.deepEqual(G.generate(G.maps[m.index],m.index),m)
    for(const point of [...m.beds,...M.pads(s,s.markets[m.index])])place(s,point)
  }
  place(s,{x:550,y:G.height-100})
  run(s,1,0,1)
  assert.equal(M.current(s).m.id,'apple')
  run(s,1,0,-1)
  assert.equal(M.current(s).m.id,'meadow')
})
test('cross the stall in both directions and deliver from behind',()=>{
  const s=farm({bag:['tomato','tomato']}),q=M.current(s)
  for(const x of [610,736,860])for(const y of [165,190,260,342,357])assert.equal(G.walkable(x,y,s.open),true)
  place(s,{x:550,y:151});run(s,.85,1);run(s,1,0,1)
  assert.ok(s.player.x>730&&s.player.y>357)
  assert.equal(q.stock.tomato,2)
  run(s,.6,0,-1);run(s,1,1);assert.ok(s.player.x>890)
})
test('separate capacity and delivery filtering even with mixed bags',()=>{
  const s=farm(),q=M.current(s)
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
  const s=farm(),q=M.current(s)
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
  let s=farm({money:12})
  pad(s,'basket');run(s,.36)
  assert.ok(s.money>0&&s.money<12)
  run(s,1);assert.equal(s.money,0);assert.equal(s.paid.basket,12)
  s=M.create(M.snapshot(s));s.money=200;run(s,6)
  assert.equal(M.capacity(s),14);assert.equal(s.money,182)
  run(s,.4,1);run(s,.4,-1);run(s,5)
  assert.equal(M.capacity(s),18);assert.equal(s.money,122)
  pad(s,'meadow-garden');run(s,4)
  assert.equal(s.markets[0].sites.carrot.length,24)
  assert.equal(s.markets[0].ready.tomato,24)
  assert.equal(s.markets[1].sites.berry.length,12)
  assert.ok(M.price(s,'carrot')>G.items.carrot.price)
})
function buy(s,id){
  const square=M.byId(s,'square')
  M.travel(s,square.m)
  const u=pad(s,'open-'+id,M.byId(s,id).m.index)
  run(s,8.5)
  assert.ok(s.open.has(id))
  assert.equal(s.player.x,u.x)
  assert.equal(s.player.y,u.y)
}
test('every starter is independent, costs 200 and gets a staggered reveal',()=>{
  for(const m of G.lands.filter(m=>m.crops.length)){
    const s=M.create(),q=M.byId(s,m.id)
    assert.equal(M.current(s).m,G.square);assert.equal(s.money,200)
    const u=pad(s,'open-'+m.id,m.index)
    run(s,3.4);assert.equal(s.open.size,2);assert.equal(s.money,0)
    run(s,1.9,1);assert.equal(q.line.length,0)
    run(s,.4,1);assert.equal(q.line.length,1)
    run(s,1,1);assert.equal(q.line.length,3)
    assert.deepEqual([s.player.x,s.player.y],[u.x,u.y])
    run(s,2);assert.equal(s.reveal,null)
    const copy=M.create(M.snapshot(s))
    assert.ok(copy.open.has(m.id))
    M.travel(copy,m);assert.equal(M.current(copy).m,m)
  }
})
test('first deposit can be redirected and recipe signs wait for suppliers',()=>{
  const s=M.create()
  pad(s,'open-applePie',M.byId(s,'applePie').m.index);run(s,5);assert.equal(s.money,200)
  pad(s,'open-hen',M.byId(s,'hen').m.index);run(s,1);assert.ok(s.money<200)
  buy(s,'grain');assert.equal(s.money,0)
  s.money=260;buy(s,'flour')
  assert.deepEqual(M.missing(s,M.byId(s,'applePie').m),['apple','sugar'])
})
test('all mills, cakes and pies require their inputs and pay only after shop delivery',()=>{
  for(const [id,recipe] of Object.entries(G.recipes)){
    let s=farm({open:all.filter(k=>!G.recipes[k]||k===id||Object.hasOwn(recipe.inputs,k))}),q=M.byId(s,id),m=q.m
    const counter={x:m.baker.x,y:m.baker.y+45},shop={x:m.stand.x,y:m.stand.y+55}
    const ingredients=Object.entries(recipe.inputs).flatMap(([id,n])=>Array(n).fill(id)),last=ingredients.pop()
    s.player.bag=[...ingredients,'tomato']
    place(s,counter);run(s,6)
    assert.equal(q.output,0);assert.equal(q.baking,0)
    s.player.bag.push(last);run(s,.4);assert.ok(q.baking>0)
    s=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
    q=M.byId(s,id)
    place(s,shop);run(s,10);assert.equal(q.holder[id],1);assert.equal(q.cash,0)
    place(s,m.holder);run(s,.3);assert.deepEqual(s.player.bag,['tomato',id])
    place(s,shop);run(s,.4);assert.equal(q.cash,M.price(s,id))
  }
})
test('staff automate raw markets, both mills and every bakery without banking money',()=>{
  const s=farm({levels:Object.fromEntries(G.lands.flatMap(m=>[[m.id+'-helper',1],[m.id+'-cashier',1]]))})
  run(s,320)
  for(const q of s.markets.filter(q=>M.active(s,q)))assert.ok(q.cash>0,q.m.name)
  assert.equal(s.money,0);assert.equal(s.earned,0)
})
test('old Hen Hollow saves migrate, invalid inventory drops and avatar persists',()=>{
  const s=M.create({count:3,x:2600,y:400,look:{avatar:1},markets:[{},{},{stock:{egg:6}}]})
  assert.equal(M.current(s).m.id,'square')
  assert.equal(M.byId(s,'cake').inputs.egg,6)
  assert.equal(M.create(M.snapshot(s)).look.avatar,1)
  assert.equal(M.create({count:1,money:44,unlocked:{helper:true}}).markets[0].workers.length,1)
  const bad=M.create({count:-5,x:99999,y:200,bag:['poison'],money:-20})
  assert.equal(bad.open.size,1);assert.deepEqual(bad.player.bag,[]);assert.equal(bad.money,0)
})
test('picker alone fills a persistent holder, never the market or wallet',()=>{
  const s=farm({levels:{'meadow-helper':1}}),q=M.current(s)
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
  let s=farm({open:['meadow'],levels:{'meadow-cashier':1}}),q=M.current(s)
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
  const s=farm(),q=M.current(s),site=q.sites.carrot[0]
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
  const s=farm({levels:Object.fromEntries(G.lands.map(m=>[m.id+'-helper',1]))})
  const seen=new Set()
  for(let i=0;i<60*30;i++){
    const before=s.markets.map(q=>q.workers[0]?.bag.length)
    run(s,1/60)
    s.markets.forEach((q,j)=>{
      const w=q.workers[0]
      if(!w||!q.m.crops.length||w.bag.length<=before[j])return
      const id=w.bag.at(-1),event=s.events.find(e=>e.id===id&&e.t===0&&e.toX===w.x)
      assert.ok(event)
      assert.ok(M.dist(w,event.from)<=M.pickupRadius)
      seen.add(id)
    })
  }
  assert.deepEqual(seen,new Set(G.lands.flatMap(m=>m.crops)))
})
test('egg pickup uses individual pen positions and milk comes directly from each cow',()=>{
  const s=farm(),q=s.markets[2],dairy=M.byId(s,'dairy')
  const eggs=q.sites.egg,milk=dairy.sites.milk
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
  const s=farm({sales:500}),q=M.current(s)
  assert.deepEqual(['carrot','tomato','corn','berry','cake','apple'].map(id=>M.price(s,id)),[3,4,7,10,82,21])
  q.stock.carrot=1;run(s,.1)
  assert.equal(q.cash,6)
})
test('all raw resources grow at 110 percent of their base rate',()=>{
  for(const m of G.lands)for(const id of m.crops){
    const s=farm({markets:{[m.id]:{ready:{[id]:0}}}})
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
    assert.ok(G.walkable(h.x,h.y,new Set(all)))
    assert.ok(G.walkable(m.stand.x,m.stand.y,new Set(all)))
  }
})
test('haircut selection persists separately from color and supports old saves',()=>{
  const s=M.create({look:{hair:2,cut:5}})
  const again=M.create(M.snapshot(s))
  assert.equal(again.look.cut,5)
  assert.equal(again.look.hair,2)
  assert.equal(M.create({look:{hair:2}}).look.cut,0)
})
test('the girl defaults to Bob without replacing an explicitly saved haircut',()=>{
  const girl=M.create({look:{avatar:1}})
  assert.equal(G.style.cut[1][girl.look.cut],'Bob')
  assert.equal(G.style.cut[1][M.create().look.cuts[1]],'Bob')
  assert.equal(M.create({look:{avatar:1,cut:0}}).look.cut,0)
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
  const s=farm({levels:{'meadow-cashier':1,basket:4}}),q=M.current(s),w=q.cashier
  const limit=M.capacity(farm())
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
test('locked businesses stay inactive and cannot be entered from public streets',()=>{
  const s=M.create()
  for(const q of s.markets.filter(q=>q.m!==G.square)){
    assert.ok(M.pads(s,q).every(u=>u.land===q.m))
    assert.equal(G.walkable(q.m.entry.x,q.m.entry.y,s.open),false)
    assert.equal(G.walkable(q.m.x+50,q.m.y+388,s.open),true)
    M.travel(s,q.m);assert.equal(M.current(s).m,G.square)
  }
  const before=JSON.stringify(s.markets)
  run(s,15)
  assert.equal(JSON.stringify(s.markets),before)
})
test('each crossing joins matching road ends with a clear walkable centerline',()=>{
  for(const m of G.lands)for(const p of m.paths){
    const neighbor=G.locate(m.x+550+p.dx*G.width,m.y+360+p.dy*G.height,G.lands.length)
    const widthAtEnd=land=>land.roads.find(({points:a})=>
      [0,a.length-2].some(i=>land.x+a[i]===p.x&&land.y+a[i+1]===p.y))?.width
    assert.ok(widthAtEnd(m),m.name+' has a road to '+neighbor.name)
    assert.equal(widthAtEnd(m),widthAtEnd(neighbor))
    for(let d=-70;d<=70;d+=5){
      assert.ok(G.walkable(p.x+p.dx*d,p.y+p.dy*d,new Set(all)))
    }
  }
})

test('three upgrades add real beds through eight times the original area',()=>{
  const s=farm({money:1000}),q=s.markets[0]
  const first=q.sites.carrot[0]
  first.ready=false;q.ready.carrot--
  for(let tier=1;tier<=3;tier++){
    pad(s,'meadow-garden');run(s,3.5)
    assert.equal(q.sites.carrot.length,12*2**tier)
    assert.equal(q.sites.carrot[0].x,first.x)
    run(s,.4,1)
  }
  assert.equal(new Set(q.sites.carrot.map(p=>[p.x,p.y].join())).size,96)
  assert.equal(M.byId(M.create(M.snapshot(s)),'meadow').sites.carrot.length,96)
  for(const m of G.lands)for(const b of m.beds)for(const plot of G.plots(b,3)){
    assert.ok(G.walkable(plot.x,plot.y,s.open))
  }
})
test('each person pays for equipment independently, including after a reload',()=>{
  let s=farm({money:1000,levels:{'meadow-helper':2,'orchard-helper':1}})
  const gears=()=>[s.player.gear,...s.markets.slice(0,2).flatMap(q=>q.workers.map(w=>w.gear))]
  const first='meadow-gear-1',second='meadow-gear-2'
  assert.equal(pad(s,second).owner,'Picker 2')
  run(s,1)
  const paid=s.paid[second]
  assert.ok(paid>0&&paid<110)
  pad(s,first);run(s,3.5)
  assert.deepEqual(gears(),[0,1,0,0])
  assert.equal(s.paid[second],paid)
  assert.equal(pad(s,'gear').owner,'You')
  run(s,3.5)
  assert.deepEqual(gears(),[1,1,0,0])
  s=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  assert.equal(s.paid[second],paid)
  assert.equal(pad(s,first).cost,220)
  run(s,3.5)
  assert.deepEqual(gears(),[1,2,0,0])
  pad(s,second);run(s,3.5)
  assert.deepEqual(gears(),[1,2,1,0])
  pad(s,'gear',1);run(s,3.5)
  assert.equal(s.money,230)
  s=M.create(M.snapshot(s))
  assert.deepEqual(gears(),[2,2,1,0])
  assert.deepEqual(M.pads(s,s.markets[0]).filter(u=>u.recipient).map(u=>u.key),[second])
})
test('legacy shared gear stays with current workers and future hires start by hand',()=>{
  const s=farm({money:200,levels:{gear:2,'meadow-helper':1}})
  assert.equal(s.player.gear,2)
  assert.equal(s.markets[0].workers[0].gear,2)
  pad(s,'meadow-helper');run(s,3.5)
  const copy=M.create(M.snapshot(s))
  assert.deepEqual(copy.markets[0].workers.map(w=>w.gear),[2,0])
  assert.equal(copy.player.gear,2)
})
test('vacuum triples pickup radius and the car keeps it for crops, eggs and milk',()=>{
  for(const gear of [0,1,2])for(const id of ['carrot','egg','milk']){
    const s=farm({gear}),q=M.byId(s,G.source(id).id)
    const first=q.sites[id].reduce((a,b)=>a.x<=b.x?a:b)
    const reach=gear?150:50
    assert.equal(M.radius(s.player),reach)
    place(s,{x:first.x-reach-1,y:first.y})
    run(s,.1)
    assert.equal(M.carried(s.player,id),0)
    place(s,{x:first.x-reach,y:first.y})
    run(s,1/60)
    assert.equal(M.carried(s.player,id),1)
  }
})
test('only the equipped picker gets the longer reach and existing car speed',()=>{
  for(const gear of [0,1,2]){
    const s=farm({levels:{'meadow-helper':2},markets:{meadow:{workerGear:[gear,0]}}})
    const q=s.markets[0],[a,b]=q.workers
    for(const w of [a,b])Object.assign(w,{x:800,y:248})
    run(s,1/60)
    assert.ok(Math.abs(800-a.x-(gear===2?332:154)/60)<1e-7)
    assert.ok(Math.abs(800-b.x-154/60)<1e-7)
    assert.equal(M.radius(b),50)
    const site=q.sites.carrot[0]
    Object.assign(a,{x:site.x-150,y:site.y})
    run(s,1/60)
    assert.equal(a.bag.length,gear?1:0)
    assert.equal(b.bag.length,0)
  }
})
test('a bakery porter physically takes reserved goods, saves cargo and delivers to the oven',()=>{
  const s=farm({open:['apple','applePie'],levels:{'apple-cashier':1,'applePie-helper':1}})
  const q=M.byId(s,'applePie'),farmstead=M.byId(s,'apple')
  farmstead.holder.apple=2
  run(s,.5)
  assert.equal(farmstead.holder.apple,2)
  assert.equal(q.workers[0].bag.length,0)
  for(let i=0;i<3000&&!q.workers[0].bag.length;i++)run(s,1/60)
  assert.ok(M.dist(q.workers[0],farmstead.m.holder)<3)
  assert.equal(farmstead.holder.apple,0)
  assert.equal(G.locate(q.chef.x,q.chef.y),q.m)
  const restored=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  run(restored,1)
  assert.equal(M.byId(restored,'applePie').inputs.apple,2)
})
test('residents stay in the square and customers enter and leave through their local gate',()=>{
  const s=farm({open:['meadow','hen']})
  const q=s.markets[0],buyer=q.line[0]
  q.stock.carrot=1;run(s,.1)
  assert.equal(q.leaving[0],buyer)
  assert.equal(q.line.at(-1).route[0],q.m.entry)
  for(let i=0;i<120;i++){
    run(s,.1)
    for(const a of s.neighbors)assert.equal(G.locate(a.x,a.y),G.square)
    for(const a of [...q.line,...q.leaving])assert.equal(G.locate(a.x,a.y),q.m)
  }
  assert.ok(M.dist(buyer,q.m.exit)<2)
  assert.equal(q.leaving.length,0)
})
test('outfits persist and switch independently of avatar and hair',()=>{
  for(const outfit of G.style.outfit.keys()){
    const s=M.create({look:{avatar:1,cut:3,outfit}})
    assert.deepEqual(M.create(M.snapshot(s)).look,s.look)
  }
})

test('no land is sold at the fountain and each gate opens into its own parcel',()=>{
  const s=M.create()
  assert.deepEqual(M.pads(s,M.current(s)),[])
  for(const [dx,dy] of [[0,206],[230,-206],[-243,0]]){
    place(s,{x:G.fountain.x+dx,y:G.fountain.y+dy})
    run(s,4)
  }
  assert.equal(s.money,200)
  for(const q of s.markets.filter(q=>q.m!==G.square)){
    const pads=M.pads(s,q)
    assert.equal(pads.length,q.m.paths.length)
    for(const u of pads){
      place(s,u)
      assert.equal(M.current(s),q)
      const inside={x:u.rail.x-10*u.dx,y:u.rail.y-10*u.dy}
      assert.equal(G.walkable(inside.x,inside.y,s.open),false)
      assert.equal(G.walkable(inside.x,inside.y,new Set([q.m.id])),true)
    }
    M.visitGate(s,q.m)
    run(s,.8)
    assert.equal(s.money,200)
  }
})
test('deposits follow the land across gates and reloads, then all its entrances open',()=>{
  let s=M.create()
  const m=G.lands[0],gates=M.pads(s,s.markets[0])
  place(s,gates[0]);run(s,1)
  const paid=s.paid['open-meadow']
  assert.ok(paid>0&&paid<200)
  s=M.create(JSON.parse(JSON.stringify(M.snapshot(s))))
  assert.equal(s.paid['open-meadow'],paid)
  const other=gates[1]
  place(s,other);run(s,9)
  assert.equal(s.money,0)
  assert.equal(s.open.size,2)
  assert.ok(M.pads(s,s.markets[0]).every(u=>!u.land))
  assert.equal(s.player.x,other.x)
  assert.equal(s.player.y,other.y)
  for(const u of gates){
    place(s,u);run(s,.6,-u.dx,-u.dy)
    assert.equal(M.current(s).m,m)
    assert.ok(!G.street(m,s.player.x,s.player.y))
  }
})

test('each chocolate recipe uses exactly its own bean and milk ratio',()=>{
  for(const [id,beans,milk] of [['chocolate',1,2],['darkChocolate',3,1]]){
    const s=farm({open:[id,'cocoaGrove','dairy']})
    const q=M.byId(s,id)
    assert.deepEqual(G.recipes[id].inputs,{cocoa:beans,milk})
    Object.assign(q.inputs,{cocoa:beans-1,milk:milk+1})
    run(s,4)
    assert.equal(q.output,0)
    q.inputs.cocoa++
    run(s,3.2)
    assert.equal(q.output,1)
    assert.deepEqual(q.inputs,{cocoa:0,milk:1})
    place(s,q.m.shelf);run(s,.3)
    assert.equal(M.carried(s.player,id),1)
    assert.equal(q.output,0)
  }
})
test('players can turn harvested cocoa and milk into bars and matching cakes',()=>{
  for(const [bar,cake] of [['chocolate','chocolateCake'],['darkChocolate','darkCake']]){
    const s=farm({open:['cocoaGrove','dairy','hen','grain','sugar','flour',bar,cake]})
    const works=M.byId(s,bar),bakery=M.byId(s,cake)
    for(const id of ['cocoa','milk']){
      const q=M.byId(s,G.source(id).id)
      for(const site of q.sites[id]){
        if(M.carried(s.player,id)>=G.recipes[bar].inputs[id])break
        place(s,site);run(s,.55)
      }
      assert.ok(M.carried(s.player,id)>=G.recipes[bar].inputs[id])
    }
    const counter=q=>({x:q.m.baker.x,y:q.m.baker.y+42})
    place(s,counter(works));run(s,6)
    assert.equal(M.carried(s.player,bar),1)
    s.player.bag.push('sugar','egg','flour')
    place(s,counter(bakery));run(s,6)
    assert.equal(M.carried(s.player,cake),1)
    assert.equal(M.carried(s.player,bar),0)
    place(s,bakery.m.stand);run(s,.5)
    assert.equal(bakery.cash,M.price(s,cake))
  }
})
test('chocolate shops require both suppliers and cakes require the correct bar',()=>{
  const s=farm({open:['cocoaGrove','sugar','flour','hen','chocolate']})
  assert.deepEqual(M.missing(s,G.source('darkChocolate')),['milk'])
  assert.deepEqual(M.missing(s,G.source('darkCake')),['darkChocolate'])
  assert.deepEqual(M.missing(s,G.source('chocolateCake')),[])
})
test('all four gate orientations use equal arrows, road widths and reachable payment areas',()=>{
  const s=M.create()
  const directions=new Set()
  for(const m of G.lands)for(const g of m.gates){
    const {dx,dy,depth,span}=g
    directions.add([dx,dy].join())
    assert.equal(depth,58)
    assert.equal(span,88)
    const path=m.paths.find(p=>p.dx===dx&&p.dy===dy)
    const road=m.roads.find(({points:a})=>[0,a.length-2].some(i=>
      a[i]+m.x===path.x&&a[i+1]+m.y===path.y))
    assert.equal(road.width,64)
    for(const along of [1,depth-1])for(const across of [1-span/2,span/2-1]){
      const x=g.rail.x+dx*along+dy*across,y=g.rail.y+dy*along+dx*across
      assert.equal(G.locate(x,y),m)
      place(s,{x,y})
      run(s,1/60)
      assert.equal(s.funding?.key,'open-'+m.id)
    }
  }
  assert.equal(directions.size,4)
})

test('sugar porters fetch cane and the local chef delivers sugar, including after reload',()=>{
  let s=farm({open:['grain','sugar']})
  M.byId(s,'grain').holder.cane=2
  run(s,30)
  assert.equal(M.byId(s,'grain').holder.cane,2)
  s=M.create({...M.snapshot(s),levels:{'sugar-helper':2}})
  const mill=()=>M.byId(s,'sugar')
  const until=condition=>{
    for(let i=0;i<3600&&!condition();i++){
      run(s,1/60)
      assert.ok(!mill().chef.bag.includes('cane'))
      assert.ok(mill().workers.every(w=>!w.bag.includes('sugar')))
    }
    assert.ok(condition())
  }
  until(()=>mill().workers[0].bag.length)
  assert.ok(M.dist(mill().workers[0],M.byId(s,'grain').m.holder)<3)
  assert.equal(M.byId(s,'grain').holder.cane,0)
  s=M.create(M.snapshot(s))
  assert.deepEqual(mill().workers[0].bag,['cane','cane'])
  until(()=>mill().chef.bag.length)
  assert.ok(M.dist(mill().chef,mill().m.shelf)<=M.pickupRadius)
  s=M.create(M.snapshot(s))
  assert.deepEqual(mill().chef.bag,['sugar'])
  until(()=>mill().holder.sugar===2)
  assert.equal(mill().stock.sugar,0)
})

test('old sugar mill cargo is delivered once when roles change',()=>{
  const s=farm({open:['grain','sugar'],levels:{'sugar-helper':1},
    markets:{sugar:{bags:[['sugar']],chefBag:['cane']}}})
  const q=M.byId(M.create(M.snapshot(s)),'sugar')
  assert.equal(q.inputs.cane,1)
  assert.equal(q.holder.sugar,1)
  assert.deepEqual(q.chef.bag,[])
  assert.deepEqual(q.workers[0].bag,[])
})

test('only porters cross districts and every recipe gets supplies from the correct business',()=>{
  const levels=Object.fromEntries(G.lands.flatMap(m=>[[m.id+'-helper',2],[m.id+'-cashier',1]]))
  const s=farm({levels}),shops=s.markets.filter(q=>M.active(s,q))
  const pickups=new Set()
  for(const q of shops)for(const id of q.m.products)q.holder[id]=50
  for(let i=0;i<120*10;i++){
    run(s,.1)
    for(const q of shops){
      const {m}=q
      for(const a of [q.chef,q.cashier,...(m.recipe?[]:q.workers)]){
        if(a)assert.equal(G.locate(a.x,a.y),m,m.name)
      }
      if(!m.recipe)continue
      assert.ok(q.chef.bag.every(id=>id===m.recipe))
      for(const w of q.workers){
        for(const id of w.bag){
          assert.ok(Object.hasOwn(G.recipes[m.recipe].inputs,id))
          if(G.locate(w.x,w.y)===G.source(id))pickups.add(m.recipe+'-'+id)
        }
      }
    }
  }
  for(const [recipe,r] of Object.entries(G.recipes)){
    for(const id of Object.keys(r.inputs))assert.ok(pickups.has(recipe+'-'+id),recipe+' needs '+id)
  }
})
