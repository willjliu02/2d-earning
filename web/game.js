const Market = (() => {
  const {lands,items,recipes,upgrades,locate,walkable,style}=typeof require==='function'?require('./world.js'):Grove
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const actor=(x,y)=>({x,y,bag:[],step:0,face:1,timer:0})
  const number=(n,max=1e12)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0
  const current=s=>s.markets[locate(s.player.x,s.player.y,s.count).index]
  const capacity=s=>10+4*s.levels.basket
  const carried=(a,id)=>a.bag.filter(v=>v===id).length
  const level=(s,m,id)=>s.levels[m.id+'-'+id]
  const columns=(s,m)=>4+level(s,m,'garden')
  const pickupRadius=50
  const growthRate=1.10
  // One site per collectible, in column order so expansion preserves depleted slots.
  function sitesFor(b,cols,remaining,flags){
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
  function create(save={}){
    save=save||{}
    const player=actor(547,390),levels={},look={}
    for(const key of ['avatar','skin','shirts','hats','hair','cut'])look[key]=number(save.look?.[key],style[key].length-1)
    look.cut=number(save.look?.cut,style.cut[look.avatar].length-1)
    const s={player,levels,look,count:Math.max(1,number(save.count,lands.length)),paid:{},
      money:number(save.money),earned:number(save.earned),sales:number(save.sales),markets:[],events:[],time:0}
    for(const id of Object.keys(items))levels[id]=number(save.levels?.[id],4)
    for(const m of lands)for(const u of upgrades){
      const key=u.local?m.id+'-'+u.id:u.id
      levels[key]=number(save.levels?.[key]??(save.unlocked?.[u.id]&&(!u.local||!m.index)?1:0),u.max)
    }
    const packed=bag=>{
      const result=[]
      if(Array.isArray(bag))for(const id of bag){
        if(lands.slice(0,s.count).some(m=>m.crops.includes(id)||m.products.includes(id))&&
          result.filter(v=>v===id).length<capacity(s))result.push(id)
      }
      return result
    }
    player.bag=packed(save.bag)
    if(Number.isFinite(save.x)&&Number.isFinite(save.y)&&walkable(save.x,save.y,s.count)){
      player.x=save.x;player.y=save.y
    }else if(save.count>=3&&save.x>=2200&&save.x<3300){
      player.x=lands[2].x+547;player.y=lands[2].y+390
    }
    for(const m of lands){
      const old=save.markets?.[m.index],stock={},ready={},sites={},growth={},inputs={},holder={}
      for(const id of [...m.crops,...m.products])holder[id]=number(old?.holder?.[id])
      for(const id of m.products)stock[id]=number(old?.stock?.[id])
      for(const b of m.beds){
        const id=b.id,n=columns(s,m)
        sites[id]=sitesFor(b,n,number(old?.ready?.[id]??n*3,n*3),old?.sites?.[id])
        ready[id]=sites[id].filter(site=>site.ready).length
        growth[id]=0
        if(m.recipe)inputs[id]=number(old?.inputs?.[id]??old?.stock?.[id])
      }
      const q={m,stock,sites,holder,cashier:null,ready,growth,inputs,output:number(old?.output),baking:Number.isFinite(old?.baking)?Math.max(0,old.baking):0,
        cash:number(old?.cash),workers:[],line:[],leaving:[],serial:number(old?.serial),cool:0,coinTimer:0}
      s.markets.push(q)
      if(m.index<s.count){
        for(let i=0;i<3;i++)spawn(q,true)
        hire(s,q)
        const localBag=bag=>packed(bag).filter(id=>Object.hasOwn(holder,id))
        q.workers.forEach((w,i)=>w.bag=localBag(old?.bags?.[i]))
        if(q.cashier)q.cashier.bag=localBag(old?.cashierBag)
        for(const u of pads(s,q))s.paid[u.key]=number(save.paidPads?.[u.key],u.cost-1)
      }
    }
    return s
  }
  function snapshot(s){
    const {money,earned,sales,count,look,levels,player:{x,y,bag}}=s
    return {money,earned,sales,count,look,levels,x,y,bag,paidPads:s.paid,markets:s.markets.map(q=>({
      sites:Object.fromEntries(q.m.crops.map(id=>[id,q.sites[id].map(site=>site.ready)])),
      holder:q.holder,cashierBag:q.cashier?.bag,stock:q.stock,ready:q.ready,inputs:q.inputs,output:q.output,baking:q.baking,
      cash:q.cash,serial:q.serial-q.line.length,bags:q.workers.map(w=>w.bag)}))}
  }
  function hire(s,q){
    if(!q.cashier&&level(s,q.m,'cashier'))q.cashier=actor(q.m.x+626,q.m.y+396)
    while(q.workers.length<level(s,q.m,'helper'))q.workers.push(actor(q.m.x+560,q.m.y+408))
  }
  function pads(s,q){
    const {m}=q,list=[]
    for(const u of upgrades){
      const key=u.local?m.id+'-'+u.id:u.id,n=s.levels[key]
      if(n<u.max)list.push({key,name:u.name,cost:u.cost*2**n,x:m.x+u.x,y:m.y+u.y})
    }
    if(m.index===s.count-1&&m.gate){
      const next=lands[s.count]
      list.push({...m.gate,key:'open-'+next.id,name:next.name,cost:next.cost,land:true})
    }
    return list
  }
  function fund(s,q,dt){
    const p=s.player
    const u=pads(s,q).find(v=>Math.abs(v.x-p.x)<53&&Math.abs(v.y-p.y)<30)
    if(!u){s.funding=null;return}
    if(!s.funding||s.funding.key!==u.key)s.funding={key:u.key,dwell:0,credit:0}
    const f=s.funding
    if(f.done||p.walking||!s.money){f.dwell=0;return}
    f.dwell+=dt
    if(f.dwell<.25)return
    f.credit+=dt*Math.max(18,u.cost/3)
    while(f.credit>=1&&s.money){
      f.credit--;s.money--
      s.paid[u.key]=(s.paid[u.key]||0)+1
      fly(s,'cash',wallet(s),{x:u.x,y:u.y+46})
      if(s.paid[u.key]<u.cost)continue
      delete s.paid[u.key]
      f.done=true
      if(u.land){
        s.reveal={index:s.count++,t:0}
      }else{
        s.levels[u.key]++
        if(u.key===q.m.id+'-garden')for(const b of q.m.beds){
          const flags=q.sites[b.id].map(site=>site.ready)
          q.sites[b.id]=sitesFor(b,columns(s,q.m),Infinity,flags)
          q.ready[b.id]+=3
        }
        hire(s,q)
        s.events.push({id:'upgrade',x:u.x,y:u.y-32,label:u.name,t:0})
      }
      break
    }
  }
  function spawn(q,waiting=false){
    const {m}=q,n=q.serial++,spot=waiting?m.queue[q.line.length]:m.entry
    q.line.push({...actor(spot.x,spot.y),id:m.products[n%m.products.length],qty:1+(Math.floor(n/m.products.length)%3),n})
  }
  function move(a,dx,dy,amount,s){
    const len=Math.hypot(dx,dy)
    a.walking=false
    if(len<.01)return
    const scale=Math.min(1,amount/len)
    for(const [key,d] of [['x',dx],['y',dy]]){
      const old=a[key]
      a[key]+=d*scale
      if(s&&!walkable(a.x,a.y,s.count))a[key]=old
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
    if(!site?.ready||dist(a,site)>pickupRadius)return false
    site.ready=false
    take(s,a,site,q.ready,site.id)
    return true
  }
  function interact(s,q,dt){
    const a=s.player
    a.timer-=dt
    if(a.timer>0)return
    const {m}=q,cap=capacity(s)
    if(!a.walking&&dist(a,m.holder)<43&&Object.values(q.holder).some(Boolean)){
      const id=Object.keys(q.holder).find(id=>q.holder[id]&&carried(a,id)<cap)
      if(id)take(s,a,m.holder,q.holder,id)
      return
    }
    const dx=Math.abs(a.x-m.stand.x),dy=a.y-m.stand.y
    if(dx<177&&dy>=-205&&dy<75&&unload(s,a,m.stand,q.stock))return
    if(m.baker&&dist(a,m.baker)<=pickupRadius){
      if(unload(s,a,m.baker,q.inputs))return
      if(q.output&&carried(a,m.recipe)<cap){
        q.output--;a.bag.push(m.recipe);fly(s,m.recipe,m.baker,a);a.timer=.16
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
      if(q.ready[id]>=columns(s,m)*3)continue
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
  // Stalls can be crossed. Route around the solid bakery via its front-left corner.
  function arrive(w,m,dest,dt){
    const entering=dest.y>m.y+560&&dest.x>m.x+835
    const leaving=w.y>m.y+560&&w.x>m.x+835
    let waypoint=dest
    if(m.baker&&entering&&!leaving){
      if(w.y<m.y+435&&w.x>m.x+820)waypoint={x:m.x+810,y:m.y+408}
      else if(w.y<m.y+567)waypoint={x:m.x+810,y:m.y+578}
    }else if(m.baker&&dest.y<m.y+435&&w.y>m.y+435){
      waypoint=leaving?{x:m.x+810,y:m.y+578}:{x:m.x+810,y:m.y+410}
    }
    approach(w,waypoint,dt*154)
    w.timer-=dt
    return dist(w,dest)<2&&w.timer<=0
  }
  function pick(s,q,w,i,dt){
    const {m,holder}=q
    if(w.bag.length&&(!w.target||w.bag.length>=4||!q.ready[w.target.id])){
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
      const supply=m.recipe?q.inputs:q.stock
      const available=m.beds.filter(b=>q.ready[b.id])
      const total=b=>holder[b.id]+supply[b.id]
      const order=q.line[0]
      w.target=m.recipe&&q.output?m.baker:
        available.find(b=>b.id===order?.id&&total(b)<order.qty)||
        available.sort((a,b)=>total(a)-total(b))[0]
      if(!w.target){w.walking=false;return}
    }
    if(w.target===m.baker){
      if(!arrive(w,m,{x:m.x+930,y:m.y+578},dt))return
      if(q.output){
        q.output--;w.bag.push(m.recipe);fly(s,m.recipe,m.baker,w);w.timer=.16
      }
      w.target=null
      return
    }
    const b=w.target
    if(!q.ready[b.id]){w.target=null;return}
    const site=nearest(q,b,w)
    if(dist(w,site)>pickupRadius){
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
    const id=w.bag[0]
    if(id){
      // Carry a matching ingredient pair on a single bakery trip.
      const sell=m.products.includes(id)
      if(!sell&&w.bag.length===1&&dist(w,m.holder)<=pickupRadius){
        const other=m.crops.find(key=>key!==id&&holder[key])
        if(other){
          w.timer-=dt
          if(w.timer<=0)take(s,w,m.holder,holder,other)
          return
        }
      }
      const dest=sell?{x:m.x+626,y:m.y+396}:{x:m.x+930,y:m.y+578}
      if(arrive(w,m,dest,dt))unload(s,w,sell?m.stand:m.baker,sell?q.stock:q.inputs)
      return
    }
    const order=q.line[0]?.id
    const waiting=Object.keys(holder).filter(key=>holder[key])
    const supply=m.recipe?q.inputs:q.stock
    const next=holder[order]?order:waiting.sort((a,b)=>supply[a]-supply[b])[0]
    if(!next){
      arrive(w,m,{x:m.x+626,y:m.y+396},dt)
      return
    }
    if(arrive(w,m,{x:m.holder.x+24,y:m.holder.y+39},dt))take(s,w,m.holder,holder,next)
  }
  function trade(s,q,dt){
    const {m}=q,opening=s.reveal?.index===m.index
    if(opening&&q.line.length<3&&s.reveal.t>=2.25+q.line.length*.28)spawn(q)
    q.line.forEach((a,i)=>approach(a,m.queue[i],dt*(opening?235:118)))
    q.leaving=q.leaving.filter(a=>{approach(a,m.exit,dt*148);return dist(a,m.exit)>2})
    const c=q.line[0]
    q.cool-=dt
    if(c&&q.cool<=0&&dist(c,m.queue[0])<2&&q.stock[c.id]>=c.qty){
      q.stock[c.id]-=c.qty
      const amount=c.qty*price(s,c.id)+Math.min(3,Math.floor(s.sales/10))
      q.cash+=amount;s.sales++
      fly(s,c.id,m.stand,c);fly(s,'cash',c,m.till,'+'+amount)
      q.leaving.push(q.line.shift());spawn(q);q.cool=1.4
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
  function update(s,dt,dx=0,dy=0){
    s.time+=dt
    s.events=s.events.filter(e=>(e.t+=dt)<.65)
    if(s.reveal){
      s.reveal.t+=dt
      s.player.walking=false
      if(s.reveal.t>=5)s.reveal=null
    }else{
      move(s.player,dx,dy,dt*225,s)
      const here=current(s)
      interact(s,here,dt)
      fund(s,here,dt)
    }
    for(const q of s.markets.slice(0,s.count)){
      produce(s,q,dt)
      q.workers.forEach((w,i)=>pick(s,q,w,i,dt))
      restock(s,q,dt)
      trade(s,q,dt)
    }
  }
  return {create,snapshot,pickupRadius,wallet,current,capacity,carried,columns,price,pads,update,dist,level}
})()
if(typeof module!=='undefined') module.exports=Market
