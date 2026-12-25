const Market = (() => {
  const G=typeof require==='function'?require('./world.js'):Grove
  const {lands,items,recipes,upgrades,equipment,locate,walkable,style,square,source,fountain}=G
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const actor=(x,y)=>({x,y,bag:[],step:0,face:1,timer:0,gear:0})
  const number=(n,max=1e12)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0
  const current=s=>s.markets[locate(s.player.x,s.player.y).index]
  const startingCapacity=10
  const capacity=s=>startingCapacity+4*s.levels.basket
  const carried=(a,id)=>a.bag.filter(v=>v===id).length
  const level=(s,m,id)=>s.levels[m.id+'-'+id]
  const plots=(s,m,b)=>G.plots(b,level(s,m,'garden'))
  const byId=(s,id)=>s.markets.find(q=>q.m.id===id)
  const missing=(s,m)=>Object.keys(recipes[m.recipe]?.inputs||{}).filter(id=>!s.open.has(source(id).id))
  const active=(s,q)=>s.open.has(q.m.id)&&q.m!==square
  const pickupRadius=50
  const gearFor=a=>equipment.tiers[a.gear]
  const radius=a=>pickupRadius*gearFor(a).reach
  const growthRate=1.10
  // One site per collectible. Each new bed appends twelve sites without moving older plants.
  function sitesFor(s,m,b,remaining,flags){
    return plots(s,m,b).flatMap((plot,i)=>bedSites(plot,4,remaining-i*12,flags?.slice(i*12,i*12+12)))
  }
  function bedSites(b,cols,remaining,flags){
    const source=items[b.id].source
    return Array.from({length:cols*3},(_,i)=>{
      const col=Math.floor(i/3),row=i%3
      let x=b.x+(col-(cols-1)/2)*56,y=b.y+row*42-39
      if(source==='tree')y=b.y-5
      if(source==='hen'){
        // Each egg is collected exactly where it was laid.
        x+=[-15,14,0][row]*(col%2?-1:1)
        y=b.y+[-8,7,32][row]+(col%2?5:-3)
      }
      if(source==='cow'){
        // Three portions per cow share its position, including after a reload.
        y=b.y+(col%2?29:-16)
      }
      return {id:b.id,x,y,ready:Array.isArray(flags)&&typeof flags[i]==='boolean'?flags[i]:i<remaining}
    })
  }
  function nearest(q,b,a){
    let best=null
    for(const site of q.sites[b.id]){
      if(site.ready&&(!best||dist(a,site)<dist(a,best)))best=site
    }
    return best
  }
  const price=(s,id)=>{
    const m=lands.find(m=>m.products.includes(id))
    return Math.ceil(items[id].price*(1+.5*s.levels[id]+.25*level(s,m,'garden')))
  }
  function migrate(save){
    if(save.open)return save
    if(!save.count&&!save.unlocked)return save
    if(!save.count)save={...save,count:1}
    const open=lands.slice(0,number(save.count,4)).map(m=>m.id)
    const markets=Object.fromEntries(open.map((id,i)=>[id,save.markets?.[i]||{}]))
    if(open.includes('hen')){
      open.push('dairy','cake')
      const h=markets.hen
      markets.dairy={holder:{milk:h.holder?.milk},sites:{milk:h.sites?.milk}}
      markets.cake={inputs:h.inputs||h.stock,stock:h.stock,output:h.output,baking:h.baking,
        holder:{cake:h.holder?.cake}}
      for(const id of [...(h.cashierBag||[]),...(h.bags||[]).flat()]){
        const q=markets[source(id)?.id]
        if(q){q.holder??={};q.holder[id]=(q.holder[id]||0)+1}
      }
      markets.hen={cash:h.cash,holder:h.holder,sites:h.sites}
    }
    // A partial payment on an old gate is credit toward any district now.
    const credit=Object.entries(save.paidPads||{}).reduce((n,[k,v])=>n+(k.startsWith('open-')?number(v):0),0)
    const paidPads=Object.fromEntries(Object.entries(save.paidPads||{}).filter(([k])=>!k.startsWith('open-')))
    return {...save,open,markets,paidPads,money:number(save.money)+credit,x:null,y:null}
  }
  function create(save){
    save=migrate(save||{})
    const player=actor(fountain.x,fountain.y+102),levels={},look={}
    for(const key of ['avatar','skin','shirts','hats','hair','outfit'])look[key]=number(save.look?.[key],style[key].length-1)
    // Keep the catalog order stable because older saves refer to styles by index.
    look.cuts=style.cut.map((cuts,avatar)=>{
      const saved=avatar===look.avatar?save.look?.cut:save.look?.cuts?.[avatar]
      return number(saved??cuts.indexOf(avatar===1?'Bob':'Classic'),cuts.length-1)
    })
    look.cut=look.cuts[look.avatar]
    const open=new Set(lands.filter(m=>m===square||save.open?.includes(m.id)).map(m=>m.id))
    const s={player,levels,look,open,paid:{},money:number(save.money??200),earned:number(save.earned),
      sales:number(save.sales),markets:[],events:[],time:0}
    for(const id of Object.keys(items))levels[id]=number(save.levels?.[id],4)
    for(const m of lands)for(const u of upgrades){
      const key=u.local?m.id+'-'+u.id:u.id
      levels[key]=number(save.levels?.[key]??(save.unlocked?.[u.id]&&(!u.local||!m.index)?1:0),u.max)
    }
    const packed=bag=>{
      const result=[]
      if(Array.isArray(bag))for(const id of bag){
        if(open.has(source(id)?.id)&&carried({bag:result},id)<capacity(s))result.push(id)
      }
      return result
    }
    // Only people already employed when a shared-gear save loads inherit that purchase.
    const legacyGear=number(save.levels?.gear,equipment.tiers.length-1)
    player.gear=number(save.gear??legacyGear,equipment.tiers.length-1)
    player.bag=packed(save.bag)
    if(Number.isFinite(save.x)&&Number.isFinite(save.y)&&walkable(save.x,save.y,open)){
      player.x=save.x;player.y=save.y
    }
    for(const m of lands){
      const old=save.markets?.[m.id]||{},stock={},ready={},sites={},growth={},inputs={},holder={}
      for(const id of m.products){
        holder[id]=number(old.holder?.[id]);stock[id]=number(old.stock?.[id])
      }
      for(const id of Object.keys(recipes[m.recipe]?.inputs||{}))inputs[id]=number(old.inputs?.[id])
      for(const b of m.beds){
        const id=b.id
        sites[id]=sitesFor(s,m,b,number(old.ready?.[id]??96,96),old.sites?.[id])
        ready[id]=sites[id].filter(site=>site.ready).length
        growth[id]=Math.min(items[id].seconds,Math.max(0,Number(old.growth?.[id])||0))
      }
      const q={m,reserved:{},stock,sites,holder,cashier:null,ready,growth,inputs,output:number(old.output),
        baking:Number.isFinite(old.baking)?Math.max(0,old.baking):0,cash:number(old.cash),workers:[],
        line:[],leaving:[],serial:number(old.serial),cool:0,coinTimer:0}
      s.markets.push(q)
      if(active(s,q)){
        for(let i=0;i<3;i++)spawn(q,true)
        hire(s,q)
        const porterInputs=recipes[m.recipe]?.porterInputs
        q.workers.forEach((w,i)=>{
          w.gear=number(old.workerGear?.[i]??legacyGear,equipment.tiers.length-1)
          for(const id of packed(old.bags?.[i])){
            // Finish deliveries already in transit in saves from before the role swap.
            if(porterInputs&&id===m.recipe)holder[id]++
            else if(porterInputs?Object.hasOwn(inputs,id):m.products.includes(id))w.bag.push(id)
          }
        })
        if(q.cashier)q.cashier.bag=packed(old.cashierBag).filter(id=>m.products.includes(id))
        if(q.chef)for(const id of packed(old.chefBag)){
          if(porterInputs&&Object.hasOwn(inputs,id))inputs[id]++
          else if(porterInputs?id===m.recipe:Object.hasOwn(inputs,id))q.chef.bag.push(id)
        }
      }
    }
    for(const q of s.markets)for(const u of pads(s,q)){
      s.paid[u.key]=number(save.paidPads?.[u.key],u.cost-1)
    }
    s.neighbors=G.homes.map((h,n)=>({...actor(h.x,h.y),n,delay:n*.73}))
    return s
  }
  function snapshot(s){
    const {money,earned,sales,look,levels,player:{x,y,bag,gear}}=s
    return {money,earned,sales,open:[...s.open],look,levels,x,y,bag,gear,paidPads:s.paid,
      markets:Object.fromEntries(s.markets.filter(q=>active(s,q)).map(q=>[q.m.id,{
        sites:Object.fromEntries(q.m.crops.map(id=>[id,q.sites[id].map(site=>site.ready)])),
        holder:q.holder,cashierBag:q.cashier?.bag,chefBag:q.chef?.bag,stock:q.stock,growth:q.growth,
        inputs:q.inputs,output:q.output,baking:q.baking,cash:q.cash,serial:q.serial-q.line.length,
        workerGear:q.workers.map(w=>w.gear),bags:q.workers.map(w=>w.bag)}]))}
  }
  function hire(s,q){
    const m=q.m
    if(m.recipe&&!q.chef)q.chef=actor(m.baker.x,m.baker.y+48)
    if(!q.cashier&&level(s,m,'cashier'))q.cashier=actor(m.x+626,m.y+396)
    while(q.workers.length<level(s,m,'helper'))q.workers.push(actor(m.x+560,m.y+408))
  }
  function pads(s,q){
    const {m}=q,list=[]
    if(m===square)return []
    if(!s.open.has(m.id)){
      const needs=missing(s,m)
      return m.gates.map(g=>({...g,key:'open-'+m.id,name:m.name,cost:m.cost,land:m,missing:needs}))
    }
    for(const u of upgrades){
      if(m.recipe&&u.id==='garden')continue
      const key=u.local?m.id+'-'+u.id:u.id,n=s.levels[key]
      const name=u.id==='garden'?'Plot ×'+2**(n+1):u.id==='helper'&&m.recipe?'Porter':u.name
      if(n<u.max)list.push({key,name,cost:u.cost*2**n,x:m.x+u.x,y:m.y+u.y})
    }
    // Worker slots are stable within a market. The player's deposit follows them town-wide.
    for(const [i,recipient] of [s.player,...q.workers].entries()){
      const next=equipment.tiers[recipient.gear+1]
      if(!next)continue
      const owner=i?(m.recipe?'Porter ':'Picker ')+i:'You'
      list.push({key:i?m.id+'-gear-'+i:'gear',owner,recipient,name:next.name,
        cost:equipment.cost*2**recipient.gear,x:m.x+equipment.x+i*equipment.spacing,y:m.y+equipment.y})
    }
    return list
  }
  function travel(s,m){
    if(!s.open.has(m.id)||s.reveal)return
    const dest=m===square?{x:fountain.x,y:fountain.y+102}:m.entry
    Object.assign(s.player,dest,{walking:false})
    s.funding=null
  }
  function visitGate(s,m){
    if(s.reveal||s.open.has(m.id)||!m.gates.length)return
    const g=m.gates.reduce((a,b)=>dist(a,s.player)<dist(b,s.player)?a:b)
    // Arrive beside the marker. Viewing a gate must never start a purchase.
    Object.assign(s.player,{x:g.x+Math.abs(g.dy)*116,y:g.y+Math.abs(g.dx)*116,walking:false})
    s.funding=null
  }
  function onPad(p,u){
    const x=Math.abs(p.x-u.x),y=Math.abs(p.y-u.y)
    if(u.recipient)return x<64&&y<26
    if(!u.land)return x<53&&y<30
    return u.dx?x<=u.depth/2&&y<=u.span/2:y<=u.depth/2&&x<=u.span/2
  }
  function fund(s,q,dt){
    const p=s.player
    const u=pads(s,q).find(v=>onPad(p,v))
    if(!u){s.funding=null;return}
    if(!s.funding||s.funding.key!==u.key)s.funding={key:u.key,dwell:0,credit:0}
    const f=s.funding
    if(f.done||p.walking||u.missing?.length){f.dwell=0;return}
    // The first purchase cannot strand a player with deposits split between gardens.
    if(s.open.size===1&&f.dwell===0)for(const k of Object.keys(s.paid)){
      if(k!==u.key&&k.startsWith('open-')){s.money+=s.paid[k];delete s.paid[k]}
    }
    if(!s.money)return
    f.dwell+=dt
    if(f.dwell<.25)return
    f.credit+=dt*Math.max(18,u.cost/3)
    while(f.credit>=1&&s.money){
      f.credit--;s.money--
      s.paid[u.key]=(s.paid[u.key]||0)+1
      fly(s,'cash',wallet(s),u.land?u.rail:{x:u.x,y:u.y+46})
      if(s.paid[u.key]<u.cost)continue
      delete s.paid[u.key]
      f.done=true
      if(u.land){
        s.open.add(u.land.id)
        hire(s,byId(s,u.land.id))
        s.reveal={index:u.land.index,t:0}
      }else if(u.recipient){
        u.recipient.gear++
        s.events.push({id:'upgrade',x:u.x,y:u.y-32,label:u.owner+' · '+u.name,t:0})
      }else{
        s.levels[u.key]++
        if(u.key===q.m.id+'-garden')for(const b of q.m.beds){
          const flags=q.sites[b.id].map(site=>site.ready)
          q.sites[b.id]=sitesFor(s,q.m,b,Infinity,flags)
          q.ready[b.id]+=q.sites[b.id].length-flags.length
        }
        hire(s,q)
        s.events.push({id:'upgrade',x:u.x,y:u.y-32,label:u.name,t:0})
      }
      break
    }
  }
  function doorstep(h){
    const y=square.y+(h.y<fountain.y?354:788)
    return [{x:h.x,y:h.y+10},{x:h.x,y},{x:square.x+550,y}]
  }
  function neighbors(s,dt){
    const shops=s.markets.filter(q=>active(s,q))
    for(const a of s.neighbors){
      if(follow(a,dt,184)){a.inside=false;continue}
      if((a.delay-=dt)>0){a.inside=true;continue}
      const h=G.homes[a.n],shop=shops[(a.n+(a.trip||0))%shops.length]
      const way=doorstep(h)
      if(shop)way.push(...route(square,shop.m),shop.m.queue[2])
      else way.push({x:fountain.x+(a.n%2?114:-114),y:way[1].y})
      a.route=[...way,...way.slice(0,-1).reverse()]
      a.delay=2+a.n%3
      a.trip=(a.trip||0)+1
    }
  }
  function spawn(q,waiting=false,fromHome=false){
    const {m}=q,n=q.serial++,spot=waiting?m.queue[q.line.length]:m.entry
    const home=G.homes[(n+m.index)%G.homes.length],start=fromHome?home:spot
    const a={...actor(start.x,start.y),id:m.products[n%m.products.length],qty:1+(Math.floor(n/m.products.length)%3),n,home}
    if(fromHome)a.route=[...doorstep(home),...route(square,m)]
    q.line.push(a)
  }
  function move(a,dx,dy,amount,s){
    const len=Math.hypot(dx,dy)
    a.walking=false
    if(len<.01)return
    const scale=Math.min(1,amount/len)
    for(const [key,d] of [['x',dx],['y',dy]]){
      const old=a[key]
      a[key]+=d*scale
      if(s&&!walkable(a.x,a.y,s.open))a[key]=old
      if(a[key]!==old)a.walking=true
    }
    if(a.walking){
      a.step+=Math.min(amount,len)*.085
      if(Math.abs(dx)>.05*len)a.face=Math.sign(dx)
    }
  }
  const approach=(a,b,step)=>move(a,b.x-a.x,b.y-a.y,step)
  function wallet(s){
    const n=Math.min(27,s.money)
    return {x:s.player.x+38*s.player.face,y:s.player.y+20-n*4,n}
  }
  function fly(s,id,a,b,label=''){
    s.events.push({id,from:a,to:b,x:a.x,y:a.y-(a.id===id&&id==='egg'?0:38),toX:b.x,toY:b.y-35,label,t:0,target:b===s.player?b:null})
  }
  function unload(s,a,to,store){
    const i=a.bag.findIndex(id=>Object.hasOwn(store,id))
    if(i<0)return false
    const [id]=a.bag.splice(i,1)
    store[id]++;fly(s,id,a,to);a.timer=.12
    return true
  }
  function take(s,a,from,store,id){
    store[id]--;a.bag.push(id);fly(s,id,from,a);a.timer=.16
  }
  function harvest(s,q,a,site){
    if(!site?.ready||dist(a,site)>radius(a))return false
    site.ready=false
    take(s,a,site,q.ready,site.id)
    a.timer=gearFor(a).interval
    return true
  }
  const atOutput=(a,m)=>Math.min(dist(a,m.baker),dist(a,m.shelf))<=radius(a)
  function interact(s,q,dt){
    const a=s.player
    a.timer-=dt
    if(a.timer>0)return
    const {m}=q,cap=capacity(s)
    if(!a.walking&&dist(a,m.holder)<43&&Object.values(q.holder).some(Boolean)){
      const id=Object.keys(q.holder).find(id=>free(q,id,"holder")&&carried(a,id)<cap)
      if(id)take(s,a,m.holder,q.holder,id)
      return
    }
    const dx=Math.abs(a.x-m.stand.x),dy=a.y-m.stand.y
    if(dx<177&&dy>=-205&&dy<75&&unload(s,a,m.stand,q.stock))return
    if(m.baker&&atOutput(a,m)){
      if(dist(a,m.baker)<=pickupRadius&&unload(s,a,m.baker,q.inputs))return
      if(free(q,m.recipe,"output")&&carried(a,m.recipe)<cap){
        q.output--;a.bag.push(m.recipe);fly(s,m.recipe,m.shelf,a);a.timer=.16
      }
      return
    }
    for(const b of m.beds){
      if(!q.ready[b.id]||carried(a,b.id)>=cap)continue
      if(harvest(s,q,a,nearest(q,b,a)))break
    }
  }
  function produce(s,q,dt){
    const {m}=q
    for(const id of m.crops){
      if(q.ready[id]>=q.sites[id].length)continue
      q.growth[id]+=dt*growthRate*(1+.45*s.levels[id]+.4*level(s,m,'garden'))
      if(q.growth[id]>=items[id].seconds){
        q.sites[id].find(site=>!site.ready).ready=true
        q.ready[id]++;q.growth[id]-=items[id].seconds
      }
    }
    if(!m.recipe)return
    const recipe=recipes[m.recipe],inputs=Object.entries(recipe.inputs)
    if(!q.baking&&inputs.every(([id,n])=>q.inputs[id]>=n)){
      for(const [id,n] of inputs)q.inputs[id]-=n
      q.baking=recipe.seconds
    }
    if(q.baking){
      q.baking=Math.max(0,q.baking-dt)
      if(!q.baking)q.output++
    }
  }
  function arrive(w,m,dest,dt){
    approach(w,dest,dt*gearFor(w).workerSpeed)
    w.timer-=dt
    return dist(w,dest)<2&&w.timer<=0
  }
  function staffOutput(s,q){
    const {m}=q
    if(!m.recipe)return 0
    const waiting=atOutput(s.player,m)&&carried(s.player,m.recipe)<capacity(s)
    return Math.max(0,free(q,m.recipe,'output')-(waiting?1:0))
  }
  function pick(s,q,w,i,dt){
    const {m,holder}=q
    if(w.bag.length&&(!w.target||w.bag.length>=gearFor(w).load||!q.ready[w.target.id])){
      w.target=m.holder
    }
    if(w.target===m.holder){
      if(arrive(w,m,{x:m.holder.x-30,y:m.holder.y+46+i*28},dt)){
        unload(s,w,m.holder,holder)
        if(!w.bag.length)w.target=null
      }
      return
    }
    if(!w.target){
      const supply=q.stock
      const available=m.beds.filter(b=>q.ready[b.id])
      const total=b=>holder[b.id]+supply[b.id]
      const order=q.line[0]
      w.target=staffOutput(s,q)?m.shelf:
        available.find(b=>b.id===order?.id&&total(b)<order.qty)||
        available.sort((a,b)=>total(a)-total(b))[0]
      if(!w.target){w.walking=false;return}
    }
    if(w.target===m.shelf){
      if(dist(w,m.shelf)>radius(w)){
        arrive(w,m,m.shelf,dt)
        return
      }
      w.walking=false
      w.timer-=dt
      if(w.timer>0)return
      if(staffOutput(s,q)){
        q.output--;w.bag.push(m.recipe);fly(s,m.recipe,m.shelf,w);w.timer=.16
      }
      w.target=null
      return
    }
    const b=w.target
    if(!q.ready[b.id]){w.target=null;return}
    const site=nearest(q,b,w)
    if(dist(w,site)>radius(w)){
      arrive(w,m,site,dt)
    }else{
      w.walking=false
      w.timer-=dt
    }
    if(w.timer<=0)harvest(s,q,w,site)
  }
  function restock(s,q,dt){
    const {m,cashier:w,holder}=q
    if(!w)return
    const order=q.line[0]?.id,store=q.stock
    const available=Object.keys(store).filter(id=>free(q,id,"holder")&&carried(w,id)<startingCapacity)
    const supply=id=>store[id]+carried(w,id)
    const next=available.includes(order)&&supply(order)<q.line[0].qty?order:
      available.sort((a,b)=>supply(a)-supply(b))[0]
    if(next&&(!w.bag.length||dist(w,m.holder)<=pickupRadius)){
      const pickup={x:m.holder.x+24,y:m.holder.y+39}
      if(arrive(w,m,pickup,dt))take(s,w,m.holder,holder,next)
      return
    }
    if(arrive(w,m,{x:m.x+626,y:m.y+396},dt)&&w.bag.length)unload(s,w,m.stand,store)
  }
  // Follow public streets between the north entrances. These never cross a locked parcel.
  function route(from,to){
    const via=(m,y)=>({x:m.x+550,y:m.y+y})
    const path=[via(from,388),via(from,50)]
    if(from.row!==to.row){
      const x=to.x+50
      path.push({x,y:from.y+50},{x,y:to.y+50})
    }
    path.push(via(to,50),via(to,388))
    return path
  }
  function follow(a,dt,speed){
    if(!a.route?.length)return false
    approach(a,a.route[0],dt*speed)
    if(dist(a,a.route[0])<1)a.route.shift()
    return true
  }
  // Goods remain in their visible stack until pickup. Claims expire on reload
  // because empty-handed couriers restart at their own ovens.
  function free(q,id,bin){
    const total=bin==='output'?q.output:q[bin][id]
    return total-(q.reserved[bin+id]||0)
  }
  function supply(s,q,w,dt){
    if(!w||follow(w,dt,390))return
    const dest={x:q.m.baker.x,y:q.m.baker.y+45}
    if(w.bag.length){
      if(arrive(w,q.m,dest,dt))unload(s,w,q.m.baker,q.inputs)
      return
    }
    if(w.job){
      const {id,from,bin,amount}=w.job
      const station=bin==='output'?from.m.shelf:bin==='holder'?from.m.holder:from.m.stand
      if(!arrive(w,from.m,station,dt))return
      from.reserved[bin+id]-=amount
      for(let i=0;i<amount;i++){
        if(bin==='output'){
          from.output--;w.bag.push(id);fly(s,id,station,w)
        }else take(s,w,station,from[bin],id)
      }
      w.route=route(from.m,q.m)
      w.job=null
      return
    }
    // Compare complete batches available per ingredient, not raw unit counts.
    const needs=recipes[q.m.recipe].inputs
    const ids=Object.keys(needs).sort((a,b)=>q.inputs[a]/needs[a]-q.inputs[b]/needs[b])
    for(const id of ids){
      const from=byId(s,source(id).id)
      if(!active(s,from)||q.inputs[id]>=3*needs[id])continue
      const available=key=>key==='output'?staffOutput(s,from):free(from,id,key)
      const bins=recipes[from.m.recipe]?.porterInputs&&from.workers.length?['holder','stock']:['holder','output','stock']
      const bin=bins.find(key=>available(key)>0)
      if(!bin)continue
      const amount=Math.min(available(bin),from.m.recipe?needs[id]:4,3*needs[id]-q.inputs[id])
      from.reserved[bin+id]=(from.reserved[bin+id]||0)+amount
      w.job={from,id,bin,amount}
      w.route=route(q.m,from.m)
      return
    }
    arrive(w,q.m,dest,dt)
  }
  function trade(s,q,dt){
    const {m}=q,opening=s.reveal?.index===m.index
    if(opening&&q.line.length<3&&s.reveal.t>=2.25+q.line.length*.28)spawn(q)
    q.line.forEach((a,i)=>{
      if(!follow(a,dt,290))approach(a,m.queue[i],dt*(opening?235:118))
    })
    q.leaving=q.leaving.filter(a=>follow(a,dt,235))
    const c=q.line[0]
    q.cool-=dt
    if(c&&q.cool<=0&&dist(c,m.queue[0])<2&&free(q,c.id,"stock")>=c.qty){
      q.stock[c.id]-=c.qty
      const amount=c.qty*price(s,c.id)+Math.min(3,Math.floor(s.sales/10))
      q.cash+=amount;s.sales++
      fly(s,c.id,m.stand,c);fly(s,'cash',c,m.till,'+'+amount)
      c.route=[...route(m,square),...doorstep(c.home).reverse()]
      c.bag.push(c.id)
      q.leaving.push(q.line.shift());spawn(q,false,true);q.cool=1.4
    }
    const near=dist(s.player,m.till)<68
    if(!q.cash||!near){q.coinTimer=0;return}
    q.coinTimer-=dt
    if(q.coinTimer<=0){
      const height=Math.min(q.cash,34)*5
      q.cash--;s.money++;s.earned++
      fly(s,'cash',{x:m.till.x,y:m.till.y+30-height},s.player)
      q.coinTimer=1/Math.min(60,12+q.cash*.35)
    }
  }
  function update(s,dt,dx=0,dy=0,sprinting=false){
    s.time+=dt
    neighbors(s,dt)
    s.events=s.events.filter(e=>(e.t+=dt)<.65)
    if(s.reveal){
      s.reveal.t+=dt
      s.player.walking=false
      if(s.reveal.t>=5)s.reveal=null
    }else{
      const speed=gearFor(s.player).playerSpeed*(sprinting?1.5:1)
      move(s.player,dx,dy,dt*speed,s)
      const here=current(s)
      if(active(s,here))interact(s,here,dt)
      fund(s,here,dt)
    }
    for(const q of s.markets){
      if(!active(s,q))continue
      const porterInputs=recipes[q.m.recipe]?.porterInputs
      if(porterInputs){
        for(const w of q.workers)supply(s,q,w,dt)
      }else supply(s,q,q.chef,dt)
      produce(s,q,dt)
      if(porterInputs){
        if(q.chef.bag.length||q.workers.length&&staffOutput(s,q))pick(s,q,q.chef,0,dt)
        else{
          q.chef.target=null
          arrive(q.chef,q.m,{x:q.m.baker.x,y:q.m.baker.y+45},dt)
        }
      }else q.workers.forEach((w,i)=>pick(s,q,w,i,dt))
      restock(s,q,dt)
      trade(s,q,dt)
    }
  }
  return {create,snapshot,pickupRadius,wallet,current,capacity,carried,plots,price,byId,active,travel,visitGate,radius,missing,pads,update,dist,level}
})()
if(typeof module!=='undefined') module.exports=Market
