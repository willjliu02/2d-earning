// World coordinates are ground pixels. The camera never changes simulation units.
const Grove = (() => {
  const items = {
    carrot: {name:'Carrot', icon:'🥕', price:6, seconds:3, color:'#ff8429'},
    tomato: {name:'Tomato', icon:'🍅', price:9, seconds:4, color:'#ed4937'},
    corn: {name:'Corn', icon:'🌽', price:14, seconds:5, color:'#ffc739'},
    berry: {name:'Strawberry', icon:'🍓', price:20, seconds:6, color:'#ed3061'},
    egg: {name:'Egg', icon:'🥚', price:28, seconds:7, color:'#fff4cd'}
  }
  const maps = [
    {id:'meadow', name:'Clover Meadow', seed:42, crops:['carrot','tomato'], cost:0},
    {id:'orchard', name:'Sunny Acres', seed:97, crops:['corn','berry'], cost:100},
    {id:'hen', name:'Hen Hollow', seed:137, crops:['egg'], cost:350}
  ]
  const upgrades = [
    {id:'basket',effect:'capacity',gain:3,name:'Bigger basket',icon:'🧺',cost:30,detail:'+3 carrying capacity',max:4},
    {id:'boots',effect:'speed',gain:.2,name:'Walking boots',icon:'🥾',cost:45,detail:'+20% walking speed',max:3},
    {id:'helper',effect:'picker',gain:1,name:'Hire a picker',icon:'🧑‍🌾',cost:65,detail:'Harvest and restock this market',max:2,local:true},
    {id:'cashier',effect:'bank',gain:1,name:'Hire a cashier',icon:'💰',cost:120,detail:'Bank sales here automatically',max:1,local:true},
    ...Object.entries(items).map(([id,item])=>({id,name:item.name+(id==='egg'?' feed':' seeds'),icon:item.icon,
      effect:id,gain:1,cost:item.price*5, detail:'Faster production and +50% value',max:4,crop:true}))
  ]
  const style = {currency:'Coins',symbol:'🪙',shirts:['#3196e1','#ed6250','#8055cb','#1bb887','#f6ac31'],
    skin:['#ffca93','#be7751','#824630','#ffddb8'],hats:['Straw','Cap','None'],hair:['#663623','#e3993a','#34212c','#bd4d25']}
  const width=1100, height=720
  const random=n=>{let v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)}
  function noise(x,y,seed){
    const i=Math.floor(x),j=Math.floor(y),smooth=t=>t*t*(3-2*t)
    const u=smooth(x-i),v=smooth(y-j),at=(a,b)=>random(seed+a+b*1543)
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1))
  }
  function generate(m,index){
    const x=index*width, scenery=[]
    // Reserve a clearing plus east/west corridors. Layer seeded value noise along the edges.
    for(let j=-10;j<=22;j++)for(let i=0;i<=19;i++){
      const n=noise(i/3,j/3,m.seed), r=random(m.seed+i*43+j*107)
      const px=i*56+25*r,py=j*55+20*r
      if(py>110 && py<641 && (px>90 && px<1010 || Math.abs(py-380)<95)) continue
      if(py>50+n*72 && py<700-n*56 && px>85*n && px<1100-100*n)continue
      scenery.push({x:x+px,y:py,kind:r<.27?'bush':'tree',size:.73+.5*r,radius:r<.27?26:32})
    }
    for(const [bx,y] of [[127,205],[973,224],[158,585],[933,519],[625,613],[425,143]]){
      scenery.push({x:x+bx,y,kind:'bush',size:1,radius:26,flowers:true})
    }
    const beds=m.crops.map((id,k)=>({
      id,x:x+310-18*index%40,y:m.crops.length===1?354:258+k*214,w:286,h:148
    }))
    return {...m,index,x,scenery,beds,stand:{x:x+758,y:320,w:216,h:72},
      till:{x:x+900,y:382},queue:[{x:x+720,y:418},{x:x+720,y:500},{x:x+720,y:582}],
      entry:{x:x+990,y:595},exit:{x:x+984,y:419}}
  }
  const lands=maps.map(generate)
  function walkable(x,y,count){
    if(x<30||x>width*count-30||y<148||y>621)return false
    const m=lands[Math.floor(x/width)],local=x-m.x
    if((local<100||local>1000)&&Math.abs(y-380)>75)return false
    if(Math.abs(x-m.stand.x)<116 && Math.abs(y-m.stand.y)<48)return false
    return !m.scenery.some(t=>Math.abs(x-t.x)<50 && Math.hypot(x-t.x,y-t.y)<t.radius+12)
  }
  return {items,maps,lands,style,upgrades,width,height,random,noise,generate,walkable}
})()
if(typeof module!=='undefined') module.exports=Grove
