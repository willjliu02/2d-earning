// Ground coordinates are independent of the camera. Save files use permanent district IDs.
const Grove = (() => {
  const items = {
    carrot:{name:'Carrot',icon:'🥕',price:3,seconds:3,source:'root'},
    tomato:{name:'Tomato',icon:'🍅',price:4,seconds:4,source:'vine',color:'#ed4937'},
    corn:{name:'Corn',icon:'🌽',price:7,seconds:5,source:'stalk'},
    berry:{name:'Strawberry',icon:'🍓',price:10,seconds:6,source:'bush',color:'#ed3061'},
    egg:{name:'Egg',icon:'🥚',price:6,seconds:4,source:'hen'},
    milk:{name:'Milk',icon:'🥛',price:8,seconds:4,source:'cow'},
    apple:{name:'Apple',icon:'🍎',price:21,seconds:5,source:'tree',color:'#f53534'},
    blueberry:{name:'Blueberry',icon:'🫐',price:9,seconds:5,source:'bush'},
    vanilla:{name:'Vanilla flower',icon:'',flower:true,price:7,seconds:5,source:'vine'},
    cane:{name:'Sugar cane',icon:'🎋',price:5,seconds:3,source:'stalk'},
    wheat:{name:'Wheat',icon:'🌾',price:5,seconds:3,source:'stalk'},
    cocoa:{name:'Cocoa bean',icon:'🫘',price:7,seconds:4,source:'tree'},
    chocolate:{name:'Milk chocolate',icon:'🍫',price:34,bar:'#ad6036'},
    darkChocolate:{name:'Dark chocolate',icon:'🌑🍫',price:42,bar:'#4d2723'},
    chocolateCake:{name:'Chocolate cake',icon:'🍫🍰',price:98,color:'#ae6337',icing:'#db9963'},
    darkCake:{name:'Dark chocolate cake',icon:'🌑🍰',price:112,color:'#522a25',icing:'#814633'},
    sugar:{name:'Sugar',icon:'🧊',price:14},
    flour:{name:'Flour',icon:'🛍️',price:14},
    carrotCake:{name:'Carrot cake',icon:'🥕🍰',price:68,color:'#ed9039'},
    shortcake:{name:'Strawberry shortcake',icon:'🍓🍰',price:76,color:'#f66f83'},
    cake:{name:'Vanilla cake',icon:'🍰',flower:true,price:82,color:'#ffda69'},
    applePie:{name:'Apple pie',icon:'🍎🥧',price:60,color:'#e54831'},
    berryPie:{name:'Strawberry pie',icon:'🍓🥧',price:57,color:'#f04e74'},
    bluePie:{name:'Blueberry pie',icon:'🫐🥧',price:56,color:'#6657bb'}
  }
  const mill=id=>({name:'Mill',inputs:{[id]:1},seconds:2})
  const pie=id=>({name:'Pie oven',inputs:{[id]:1,sugar:1,flour:1},seconds:3})
  const cake=id=>({name:'Bakery',inputs:{[id]:1,egg:1,milk:1,sugar:1,flour:1},seconds:4})
  const chocolate=(cocoa,milk)=>({name:'Chocolate',inputs:{cocoa,milk},seconds:3})
  const cocoaCake=bar=>({name:'Bakery',inputs:{[bar]:1,egg:1,sugar:1,flour:1},seconds:4})
  const recipes={chocolate:chocolate(1,2),darkChocolate:chocolate(3,1),
    chocolateCake:cocoaCake('chocolate'),darkCake:cocoaCake('darkChocolate'),
    sugar:{...mill('cane'),porterInputs:true},flour:mill('wheat'),cake:cake('vanilla'),shortcake:cake('berry'),
    carrotCake:cake('carrot'),applePie:pie('apple'),berryPie:pie('berry'),bluePie:pie('blueberry')}
  const farm=(id,name,col,row,crops)=>({id,name,col,row,crops,cost:200})
  const shop=(recipe,name,col,row,cost)=>({id:recipe,name,col,row,recipe,crops:[],cost})
  const maps=[
    farm('meadow','Clover Meadow',0,0,['carrot','tomato']),
    farm('orchard','Sunny Acres',1,0,['corn','berry']),
    farm('hen','Egg Market',2,0,['egg']),
    farm('apple','Apple Vale',0,1,['apple','blueberry']),
    farm('dairy','Milk Market',2,1,['milk','vanilla']),
    farm('grain','Golden Fields',1,2,['cane','wheat']),
    shop('sugar','Sugar Mill',0,2,260),shop('flour','Flour Mill',2,2,260),
    shop('carrotCake','Carrot Cake',-1,0,480),shop('shortcake','Shortcake',-1,1,520),
    shop('cake','Vanilla Cake',-1,2,460),shop('applePie','Apple Pie',3,0,390),
    shop('berryPie','Strawberry Pie',3,1,420),shop('bluePie','Blueberry Pie',3,2,430),
    {id:'square',name:'Town Square',col:1,row:1,crops:[],cost:0},
    farm('cocoaGrove','Cocoa Grove',1,3,['cocoa']),
    shop('chocolate','Milk Choc.',2,3,300),
    shop('darkChocolate','Dark Choc.',3,3,340),
    shop('chocolateCake','Choc. Cake',-1,3,560),
    shop('darkCake','Dark Cake',0,3,600)
  ]
  const equipment={cost:110,x:870,y:607,spacing:142,tiers:[
    {name:'Hand',reach:1,interval:.16,load:4,playerSpeed:225,workerSpeed:154},
    {name:'Vacuum',reach:3,interval:.09,load:7,playerSpeed:225,workerSpeed:154},
    {name:'Farm car',reach:3,interval:.045,load:10,playerSpeed:410,workerSpeed:332}
  ]}
  const upgrades=[
    {id:'garden',name:'Grow plot',cost:40,max:3,x:175,y:615,local:true},
    {id:'basket',name:'Basket +4',cost:30,max:4,x:306,y:615},
    {id:'helper',name:'Picker',cost:65,max:2,x:437,y:615,local:true},
    {id:'cashier',name:'Cashier',cost:120,max:1,x:550,y:195,local:true}
  ]
  const style={outfit:['Overalls','Suit','Baker','Shopkeeper'],currency:'Coins',avatar:['Guy','Girl'],shirts:['#3196e1','#ed6250','#8055cb','#1bb887','#f6ac31'],
    cut:[
      ['Classic','Side sweep','Curls','Center part','Locs','Mullet','Spikes'],
      ['Pigtails','Long waves','Ringlets','Bob','Braids','Ponytail','Space buns']
    ],
    skin:['#ffca93','#be7751','#824630','#ffddb8'],hats:['Straw','Cap','None'],hair:['#663623','#e3993a','#34212c','#bd4d25']}
  const width=1840,height=1120
  const random=n=>{let v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)}
  function noise(x,y,seed){
    const i=Math.floor(x),j=Math.floor(y),smooth=t=>t*t*(3-2*t)
    const u=smooth(x-i),v=smooth(y-j),at=(a,b)=>random(seed+a+b*1543)
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1))
  }
  // Both street margins must fit a complete marker, even at opposing locked gates.
  const gateDepth=58,gateSpan=88,approachWidth=64
  const nearEdge=90,farEdge=gateDepth+2
  function generate(m,index){
    const x=m.col*width,y=m.row*height,point=(u,v)=>({x:x+u,y:y+v})
    const square=m.id==='square',paths=[],scenery=[]
    for(const other of maps){
      const dx=other.col-m.col,dy=other.row-m.row
      if(Math.abs(dx)+Math.abs(dy)===1)paths.push({dx,dy,...point(dx?dx>0?width:0:550,dy?dy>0?height:0:388)})
    }
    // Each entrance faces its neighbor. The marker is on this plot's public
    // verge, leaving two distinct payment areas when both neighbors are locked.
    const gates=square?[]:paths.map(({x,y,dx,dy})=>{
      const inset=dx+dy>0?farEdge:nearEdge
      const rail={x:x-dx*inset,y:y-dy*inset}
      return {dx,dy,rail,depth:gateDepth,span:gateSpan,x:rail.x+dx*gateDepth/2,y:rail.y+dy*gateDepth/2}
    })
    // Public streets stay open along the edges, even beside unopened businesses.
    const roads=[{width:80,points:[0,50,width,50]},{width:80,points:[50,0,50,height]},
      {width:approachWidth,points:square?[0,388,400,354,1440,354,width,388]:[0,388,width,388]},
      {width:approachWidth,points:m.crops.length?[550,0,550,608,440,651,440,1030,550,height-farEdge,550,height]:[550,0,550,height]}]
    if(square){
      roads.push({width:90,points:[920,50,920,height]},{width:100,points:[50,560,width,560]},
        {width:68,points:[400,354,1440,354,1440,788,400,788,400,354]})
    }else{
      roads.push({width:58,points:[696,388,696,575,735,606,990,606]})
      for(let i=0;i<27;i++){
        const r=random(i+index*137),u=115+i*61
        if(Math.abs(u-550)<176||Math.abs(u-920)<72)continue
        scenery.push({...point(u,103+r*10),kind:r>.38?'tree':'bush',size:.7+r*.3,radius:22})
      }
    }
    const beds=m.crops.map((id,i)=>({id,...point(316,i?493:245)}))
    const zone=!m.recipe?'':items[m.recipe].bar?'Chocolate works':
      m.recipe.endsWith('Pie')?'Pie-town':recipes[m.recipe].name==='Mill'?'Mill district':'Cake-ville'
    return {...m,index,x,y,scenery,roads,beds,paths,gates,zone,products:m.recipe?[m.recipe]:m.crops,
      holder:point(939,270),stand:point(736,342),till:point(870,392),baker:m.recipe?point(352,509):null,
      shelf:m.recipe?point(497,509):null,
      queue:[point(696,434),point(696,514),point(696,594)],entry:point(550,388),exit:point(550,388)}
  }
  const lands=maps.map(generate),square=lands.find(m=>m.id==='square')
  const fountain={x:square.x+920,y:square.y+560}
  const homes=[400,680,1160,1440].flatMap(x=>[268,957].map(y=>({x:x+square.x,y:y+square.y})))
  const source=id=>lands.find(m=>m.products.includes(id))
  const left=Math.min(...lands.map(m=>m.x)),top=Math.min(...lands.map(m=>m.y))
  const bounds={left,top,width:Math.max(...lands.map(m=>m.x))+width-left,
    height:Math.max(...lands.map(m=>m.y))+height-top}
  const locate=(x,y)=>lands.find(m=>x>=m.x&&x<m.x+width&&y>=m.y&&y<m.y+height)
  const street=(m,x,y)=>x-m.x<nearEdge||y-m.y<nearEdge||x-m.x>=width-farEdge||y-m.y>=height-farEdge
  function walkable(x,y,open){
    const m=locate(x,y)
    if(!m)return false
    if(street(m,x,y))return true
    if(!open.has(m.id))return false
    if(m===square)return Math.hypot(x-fountain.x,y-fountain.y)>72&&
      !homes.some(h=>Math.abs(x-h.x)<78&&y>h.y-92&&y<h.y)
    if(m.baker&&Math.abs(x-m.baker.x)<96&&y>m.baker.y-84&&y<m.baker.y+22)return false
    return !m.scenery.some(t=>Math.hypot(x-t.x,y-t.y)<t.radius+12)
  }
  // Each extension adds a complete bed, keeping earlier plant coordinates stable.
  function plots(b,tier){
    const offsets=[[0,0],[892,0],[1252,0],[-66,467],[294,467],[614,467],[954,467],[1294,467]]
    return offsets.slice(0,2**tier).map(([dx,dy])=>({id:b.id,x:b.x+dx,y:b.y+dy}))
  }
  return {items,recipes,maps,lands,bounds,style,upgrades,equipment,width,height,random,noise,generate,locate,
    walkable,street,plots,source,square,fountain,homes}
})()
if(typeof module!=='undefined') module.exports=Grove
