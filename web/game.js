const Market = (() => {
  const {lands,items,upgrades,width,walkable,style}=typeof require==='function'?require('./world.js'):Grove
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
  const actor=(x,y)=>({x,y,bag:[],step:0,face:1,timer:0})
  const number=(n,max=1e12)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0
  function create(save={}){
    save=save||{}
    const player=actor(547,390), levels={}, look={}
    for(const key of ['skin','shirts','hats','hair'])look[key]=number(save.look?.[key],style[key].length-1)
    const s={player,levels,look,count:Math.max(1,number(save.count,lands.length)),
      money:number(save.money),earned:number(save.earned),sales:number(save.sales),markets:[],events:[],time:0}
    const valid=id=>lands.slice(0,s.count).some(m=>m.crops.includes(id))
    const packed=bag=>Array.isArray(bag)?bag.filter(valid).slice(0,20):[]
    player.bag=packed(save.bag)
    if(walkable(Number(save.x)||0,Number(save.y)||0,s.count)){
      player.x=Number(save.x); player.y=Number(save.y)
    }
    for(const m of lands){
      const old=save.markets?.[m.index]
      for(const u of upgrades){
        const key=u.local?m.id+'-'+u.id:u.id
        levels[key]=number(save.levels?.[key]??(save.unlocked?.[u.id]&&m.index===0?1:0),u.max)
      }
      const stock={},ready={},growth={}
      for(const id of m.crops){
        stock[id]=number(old?.stock?.[id])
        ready[id]=number(old?.ready?.[id]??12,12)
        growth[id]=0
      }
      const q={m,stock,ready,growth,cash:number(old?.cash),workers:[],line:[],leaving:[],serial:number(old?.serial),cool:0}
      s.markets.push(q)
      if(m.index<s.count){
        for(let i=0;i<3;i++)spawn(q,true)
        hire(s,q)
        q.workers.forEach((w,i)=>w.bag=packed(old?.bags?.[i]))
      }
    }
    return s
  }
  function snapshot(s){
    const {money,earned,sales,count,look,levels,player:{x,y,bag}}=s
    return {money,earned,sales,count,look,levels,x,y,bag,markets:s.markets.map(q=>({
      stock:q.stock,ready:q.ready,cash:q.cash,serial:q.serial-q.line.length,bags:q.workers.map(w=>w.bag)}))}
  }
  const current=s=>s.markets[Math.floor(s.player.x/width)]
  // Effects stack, so new tiers or alternative upgrades can reuse an existing behavior.
  const byEffect=new Map()
  for(const u of upgrades){
    if(!byEffect.has(u.effect))byEffect.set(u.effect,[])
    byEffect.get(u.effect).push(u)
  }
  function bonus(s,effect,m){
    return (byEffect.get(effect)||[]).reduce((sum,u)=>
      sum+u.gain*s.levels[u.local?m.id+'-'+u.id:u.id],0)
  }
  const capacity=s=>6+bonus(s,'capacity')
  const price=(s,id)=>Math.ceil(items[id].price*(1+.5*bonus(s,id)))
  function hire(s,q){
    while(q.workers.length<bonus(s,'picker',q.m))q.workers.push(actor(q.m.x+560,408))
  }
  function offers(s){
    const {m}=current(s),next=lands[s.count]
    const list=upgrades.filter(u=>!u.crop||m.crops.includes(u.id)).map(u=>{
      const key=u.local?m.id+'-'+u.id:u.id,level=s.levels[key]
      return {...u,key,level,cost:u.cost*2**level}
    })
    if(next)list.unshift({key:'open-'+next.id,name:next.name,icon:'🌳',detail:'Open east path • '+next.crops.map(id=>items[id].name).join(', '),cost:next.cost,land:true})
    return list
  }
  function buy(s,key){
    const u=offers(s).find(v=>v.key===key)
    if(!u||s.money<u.cost||(!u.land&&u.level>=u.max))return false
    s.money-=u.cost
    if(u.land){
      const q=s.markets[s.count++]
      for(let i=0;i<3;i++)spawn(q,true)
      hire(s,q)
      Object.assign(s.player,{x:q.m.x+547,y:390})
    }else{
      s.levels[key]++
      hire(s,current(s))
    }
    return true
  }
  function spawn(q,waiting=false){
    const {m}=q,n=q.serial++,spot=waiting?m.queue[q.line.length]:m.entry
    q.line.push({...actor(spot.x,spot.y),id:m.crops[n%m.crops.length],qty:1+(Math.floor(n/m.crops.length)%3),n})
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
  function fly(s,id,a,b,label=''){
    s.events.push({id,x:a.x,y:a.y-38,toX:b.x,toY:b.y-45,label,t:0})
  }
  function interact(s,q,a,dt){
    a.timer-=dt
    if(a.timer>0)return
    const {m}=q
    if(a.bag.length&&dist(a,m.stand)<158){
      const id=a.bag.pop(),dest=m.crops.includes(id)?q:s.markets.find(v=>v.m.crops.includes(id))
      dest.stock[id]++
      fly(s,id,a,m.stand)
      a.timer=.12
    }else if(a.bag.length<(a===s.player?capacity(s):4)){
      for(const b of m.beds){
        if(a.target&&a.target!==b)continue
        if(Math.abs(a.x-b.x)>b.w/2+38||Math.abs(a.y-b.y)>b.h/2+28||!q.ready[b.id])continue
        a.bag.push(b.id)
        q.ready[b.id]--
        fly(s,b.id,b,a)
        a.timer=.18
        break
      }
    }
  }
  function update(s,dt,dx=0,dy=0){
    s.time+=dt
    s.events=s.events.filter(e=>(e.t+=dt)<.65)
    const p=s.player
    move(p,dx,dy,dt*225*(1+bonus(s,'speed')),s)
    const here=current(s)
    interact(s,here,p,dt)
    for(const q of s.markets.slice(0,s.count)){
      const {m}=q
      for(const id of m.crops){
        if(q.ready[id]<12){
          q.growth[id]+=dt*(1+.45*bonus(s,id))
          if(q.growth[id]>=items[id].seconds){q.ready[id]++;q.growth[id]=0}
        }
      }
      for(const [i,w] of q.workers.entries()){
        if(!w.target||(!w.bag.length&&!q.ready[w.target.id])){
          const need=q.line[0].id
          w.target=m.beds.find(b=>b.id===need&&q.ready[b.id]&&q.stock[b.id]<3)||
            m.beds.filter(b=>q.ready[b.id]).sort((a,b)=>q.stock[a.id]-q.stock[b.id])[0]||m.beds[i%m.beds.length]
        }
        if(w.bag.length&&(w.bag.length>=4||!q.ready[w.target.id]))w.target=m.stand
        approach(w,w.target===m.stand?{x:m.x+628,y:380+i*20}:{x:w.target.x+110,y:w.target.y+i*28},dt*140)
        interact(s,q,w,dt)
      }
      q.line.forEach((a,i)=>approach(a,m.queue[i],dt*118))
      q.leaving=q.leaving.filter(a=>{approach(a,m.exit,dt*148);return dist(a,m.exit)>2})
      const c=q.line[0]
      q.cool-=dt
      if(q.cool<=0&&dist(c,m.queue[0])<2&&q.stock[c.id]>=c.qty){
        q.stock[c.id]-=c.qty
        const amount=c.qty*price(s,c.id)+Math.floor(s.sales/5)
        q.cash+=amount;s.sales++
        fly(s,c.id,m.stand,c)
        fly(s,'cash',c,m.till,'+'+amount)
        q.leaving.push(q.line.shift())
        spawn(q)
        q.cool=1.4
      }
      if(q.cash&&(bonus(s,'bank',m)||dist(p,m.till)<80)){
        s.money+=q.cash;s.earned+=q.cash
        fly(s,'cash',m.till,here===q?p:m.till,'+'+q.cash)
        q.cash=0
      }
    }
  }
  return {create,snapshot,current,capacity,price,offers,buy,update,dist}
})()
if(typeof module!=='undefined') module.exports=Market
