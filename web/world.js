// Ground coordinates are independent of the camera. Map order is the unlock order.
const Grove = (() => {
  const items = {
    carrot:{name:'Carrot',icon:'🥕',price:3,seconds:3,source:'root'},
    tomato:{name:'Tomato',icon:'🍅',price:4,seconds:4,source:'vine',color:'#ed4937'},
    corn:{name:'Corn',icon:'🌽',price:7,seconds:5,source:'stalk'},
    berry:{name:'Strawberry',icon:'🍓',price:10,seconds:6,source:'bush',color:'#ed3061'},
    egg:{name:'Egg',icon:'🥚',seconds:4,source:'hen'},
    milk:{name:'Milk',icon:'🥛',seconds:4,source:'cow'},
    cake:{name:'Cake',icon:'🍰',price:32,source:'bakery'},
    apple:{name:'Apple',icon:'🍎',price:21,seconds:5,source:'tree',color:'#f53534'}
  }
  const recipes={cake:{name:'Bakery',inputs:{egg:1,milk:1},seconds:2.5}}
  const maps = [
    {id:'meadow',name:'Clover Meadow',col:0,row:0,seed:42,crops:['carrot','tomato'],cost:0},
    {id:'orchard',name:'Sunny Acres',col:1,row:0,seed:97,crops:['corn','berry'],cost:100},
    {id:'hen',name:'Hen Hollow',col:1,row:1,seed:137,crops:['egg','milk'],recipe:'cake',cost:350},
    {id:'apple',name:'Apple Vale',col:0,row:1,seed:217,crops:['apple'],cost:550}
  ]
  const upgrades=[
    {id:'garden',name:'Grow plot',cost:40,max:2,x:175,y:597,local:true},
    {id:'basket',name:'Basket +4',cost:30,max:4,x:306,y:597},
    {id:'helper',name:'Picker',cost:65,max:2,x:437,y:597,local:true},
    {id:'cashier',name:'Cashier',cost:120,max:1,x:550,y:195,local:true}
  ]
  const style={currency:'Coins',avatar:['Guy','Girl'],shirts:['#3196e1','#ed6250','#8055cb','#1bb887','#f6ac31'],
    cut:[
      ['Classic','Side sweep','Curls','Center part','Locs','Mullet','Spikes'],
      ['Pigtails','Long waves','Ringlets','Bob','Braids','Ponytail','Space buns']
    ],
    skin:['#ffca93','#be7751','#824630','#ffddb8'],hats:['Straw','Cap','None'],hair:['#663623','#e3993a','#34212c','#bd4d25']}
  const width=1100,height=720
  const random=n=>{let v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v)}
  function noise(x,y,seed){
    const i=Math.floor(x),j=Math.floor(y),smooth=t=>t*t*(3-2*t)
    const u=smooth(x-i),v=smooth(y-j),at=(a,b)=>random(seed+a+b*1543)
    return (1-v)*((1-u)*at(i,j)+u*at(i+1,j))+v*((1-u)*at(i,j+1)+u*at(i+1,j+1))
  }
  function generate(m,index){
    const x=m.col*width,y=m.row*height,scenery=[]
    const point=(dx,dy)=>({x:x+dx,y:y+dy})
    const paths=[]
    for(const other of [maps[index-1],maps[index+1]].filter(Boolean)){
      const dx=other.col-m.col,dy=other.row-m.row
      paths.push({dx,dy,...point(550+dx*550,dy?360+dy*360:388)})
    }
    // The upper and left edges own the shared woodland. Keep both ends of every crossing clear.
    for(let j=0;j<12;j++)for(let i=0;i<18;i++){
      const n=noise((x+i*61)/180,(y+j*60)/180,42),r=random(m.seed+i*43+j*107)
      const px=i*61+26*r,py=j*60+19*r
      if(j===0&&i!==0)continue
      if(py>68+n*28&&px>28+n*28&&px<1060+n*27)continue
      if(paths.some(p=>p.dy?py<130&&p.dy<0&&Math.abs(px-550)<116:
        (px-550)*p.dx>0&&py>294&&py<514))continue
      scenery.push({...point(px,py),kind:r<.24?'bush':'tree',size:.82+.34*r,radius:r<.24?26:32})
    }
    // Main routes meet at identical world coordinates. The narrow field lane fits the bed gap.
    const west=paths.some(p=>p.dx===-1),east=paths.some(p=>p.dx===1)
    const north=paths.some(p=>p.dy===-1),south=paths.some(p=>p.dy===1)
    const lane=m.crops.length===1?[160,472,425,472]:[165,351,445,351]
    const roads=[
      {width:64,points:[550,388,east?width:927,388]},
      {width:76,points:[550,north?0:193,550,south?height:570]},
      {width:60,points:[696,388,696,552,706,583,735,604,990,615]},
      {width:46,points:[...lane,550,388]}
    ]
    if(west)roads.push({width:64,points:[0,388,65,388,127,lane[1],lane[0],lane[1]]})
    const beds=m.crops.map((id,k)=>({id,...point(316,m.crops.length===1?347:240+k*216),h:144}))
    const path=maps[index+1]&&paths.at(-1)
    const gate=path&&{...point(550+path.dx*456,path.dy?360+path.dy*237:388),dx:path.dx,dy:path.dy}
    return {...m,index,x,y,scenery,roads,beds,paths,gate,products:m.recipe?[m.recipe]:m.crops,
      holder:point(939,270),stand:point(736,342),till:point(870,392),baker:m.recipe?point(930,537):null,
      queue:[point(696,434),point(696,514),point(696,594)],entry:point(990,615),exit:point(1010,438)}
  }
  const lands=maps.map(generate)
  const left=Math.min(...lands.map(m=>m.x)),top=Math.min(...lands.map(m=>m.y))
  const bounds={left,top,width:Math.max(...lands.map(m=>m.x))+width-left,
    height:Math.max(...lands.map(m=>m.y))+height-top}
  function locate(x,y,count){
    return lands.find(m=>m.index<count&&x>=m.x&&x<m.x+width&&y>=m.y&&y<m.y+height)
  }
  function walkable(x,y,count){
    const m=locate(x,y,count)
    if(!m)return false
    const u=x-m.x,v=y-m.y
    if(u<88||u>1012||v<136||v>622){
      const open=m.paths.some(p=>locate(m.x+550+p.dx*width,m.y+360+p.dy*height,count)&&
        (p.dx?Math.abs(v-388)<52&&(u-550)*p.dx>0:Math.abs(u-550)<50&&(v-360)*p.dy>0))
      if(!open)return false
    }
    if(m.baker&&Math.abs(x-m.baker.x)<94&&y>m.baker.y-84&&y<m.baker.y+22)return false
    return !m.scenery.some(t=>Math.abs(x-t.x)<50&&Math.hypot(x-t.x,y-t.y)<t.radius+12)
  }
  return {items,recipes,maps,lands,bounds,style,upgrades,width,height,random,noise,generate,locate,walkable}
})()
if(typeof module!=='undefined') module.exports=Grove
