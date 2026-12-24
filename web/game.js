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
  const price=(s,id)=>{
    const m=lands.find(m=>m.products.includes(id))
    return Math.ceil(items[id].price*(1+.5*s.levels[id]+.25*level(s,m,'garden')))
  }
  function create(save={}){
    save=save||{}
    const player=actor(547,390),levels={},look={}
    for(const key of ['avatar','skin','shirts','hats','hair'])look[key]=number(save.look?.[key],style[key].length-1)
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
      const old=save.markets?.[m.index],stock={},ready={},growth={},inputs={}
      for(const id of m.products)stock[id]=number(old?.stock?.[id])
      for(const id of m.crops){
        ready[id]=number(old?.ready?.[id]??columns(s,m)*3,columns(s,m)*3)
        growth[id]=0
        if(m.recipe)inputs[id]=number(old?.inputs?.[id]??old?.stock?.[id])
      }
      const q={m,stock,ready,growth,inputs,output:number(old?.output),baking:Number.isFinite(old?.baking)?Math.max(0,old.baking):0,
        cash:number(old?.cash),workers:[],line:[],leaving:[],serial:number(old?.serial),cool:0,coinTimer:0}
      s.markets.push(q)
      if(m.index<s.count){
        for(let i=0;i<3;i++)spawn(q,true)
        hire(s,q)
        q.workers.forEach((w,i)=>w.bag=packed(old?.bags?.[i]))
        for(const u of pads(s,q))s.paid[u.key]=number(save.paidPads?.[u.key],u.cost-1)
      }
    }
    return s
  }
  function snapshot(s){
    const {money,earned,sales,count,look,levels,player:{x,y,bag}}=s
    return {money,earned,sales,count,look,levels,x,y,bag,paidPads:s.paid,markets:s.markets.map(q=>({
      stock:q.stock,ready:q.ready,inputs:q.inputs,output:q.output,baking:q.baking,
      cash:q.cash,serial:q.serial-q.line.length,bags:q.workers.map(w=>w.bag)}))}
  }
  function hire(s,q){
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
        if(u.key===q.m.id+'-garden')for(const id of q.m.crops)q.ready[id]+=3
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
    s.events.push({id,x:a.x,y:a.y-38,toX:b.x,toY:b.y-35,label,t:0,target:b===s.player?b:null})
  }
  function unload(s,a,to,store){
    const i=a.bag.findIndex(id=>Object.hasOwn(store,id))
    if(i<0)return false
    const [id]=a.bag.splice(i,1)
    store[id]++;fly(s,id,a,to);a.timer=.12
    return true
  }
  function interact(s,q,a,dt){
    a.timer-=dt
    if(a.timer>0)return
    const {m}=q,cap=a===s.player?capacity(s):4
    const dx=Math.abs(a.x-m.stand.x),dy=a.y-m.stand.y
    if(dx<177&&dy>=-205&&dy<75&&unload(s,a,m.stand,q.stock))return
    if(m.baker&&dist(a,m.baker)<136){
      if(unload(s,a,m.baker,q.inputs))return
      if(q.output&&carried(a,m.recipe)<cap){
        q.output--;a.bag.push(m.recipe);fly(s,m.recipe,m.baker,a);a.timer=.16
      }
      return
    }
    for(const b of m.beds){
      if(a.target&&a.target!==b)continue
      if(Math.abs(a.x-b.x)>columns(s,m)*30+30||Math.abs(a.y-b.y)>b.h/2+19)continue
      if(!q.ready[b.id]||carried(a,b.id)>=cap)continue
      a.bag.push(b.id);q.ready[b.id]--
      fly(s,b.id,b,a);a.timer=.16
      break
    }
  }
  function produce(s,q,dt){
    const {m}=q
    for(const id of m.crops){
      if(q.ready[id]>=columns(s,m)*3)continue
      q.growth[id]+=dt*(1+.45*s.levels[id]+.4*level(s,m,'garden'))
      if(q.growth[id]>=items[id].seconds){q.ready[id]++;q.growth[id]=0}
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
  function work(s,q,w,i,dt){
    const {m}=q
    const carrying=w.bag[0]
    if(carrying&&(!w.target||w.target===m.baker||w.bag.length>=4||!q.ready[carrying])){
      w.target=m.products.includes(carrying)?m.stand:m.baker
    }else if(!carrying&&(!w.target||!q.ready[w.target.id])){
      const need=q.line[0]?.id
      const supply=m.recipe?q.inputs:q.stock
      w.target=m.recipe&&q.output?m.baker:
        m.beds.find(b=>b.id===need&&q.ready[b.id]&&supply[b.id]<3)||
        m.beds.filter(b=>q.ready[b.id]).sort((a,b)=>supply[a.id]-supply[b.id])[0]||m.beds[i%m.beds.length]
    }
    const dest=w.target===m.stand?{x:m.x+590,y:m.y+400+i*9}:
      w.target===m.baker?{x:m.x+821,y:m.y+530}:{x:w.target.x+90,y:w.target.y+i*24}
    // Keep couriers below the stall while crossing between the bakery and grocery.
    const crossesCorner=(w.x>m.x+580&&dest.y<m.y+381)||(w.y<m.y+381&&dest.x>m.x+580)
    if(crossesCorner)approach(w,{x:m.x+565,y:m.y+400},dt*154)
    else approach(w,dest,dt*154)
    interact(s,q,w,dt)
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
      const amount=c.qty*price(s,c.id)+Math.floor(s.sales/5)
      q.cash+=amount;s.sales++
      fly(s,c.id,m.stand,c);fly(s,'cash',c,m.till,'+'+amount)
      q.leaving.push(q.line.shift());spawn(q);q.cool=1.4
    }
    const near=dist(s.player,m.till)<68
    if(!q.cash||(!near&&!level(s,m,'cashier'))){q.coinTimer=0;return}
    q.coinTimer-=dt
    while(q.cash&&q.coinTimer<=0){
      const height=Math.min(q.cash,34)*5
      q.cash--;s.money++;s.earned++
      fly(s,'cash',{x:m.till.x,y:m.till.y+30-height},near?s.player:m.stand)
      q.coinTimer+=1/Math.min(60,12+q.cash*.35)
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
      interact(s,here,s.player,dt)
      fund(s,here,dt)
    }
    for(const q of s.markets.slice(0,s.count)){
      produce(s,q,dt)
      q.workers.forEach((w,i)=>work(s,q,w,i,dt))
      trade(s,q,dt)
    }
  }
  return {create,snapshot,wallet,current,capacity,carried,columns,price,pads,update,dist,level}
})()
if(typeof module!=='undefined') module.exports=Market
