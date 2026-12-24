// Layered vector sprites. Every draw function uses a local ground anchor.
function artwork(canvas){
  let c=canvas.getContext('2d')
  const {random,noise,items,style}=Grove
  const ink='#533326',wood='#9e572f',light='#ffce76',cream='#fff9de'
  function paint(fill,edge,w=2){
    if(fill){c.fillStyle=fill;c.fill()}
    if(edge){c.lineWidth=w;c.strokeStyle=edge;c.stroke()}
  }
  function oval(x,y,w,h,color,edge,l,angle=0){
    c.beginPath();c.ellipse(x,y,w,h,angle,0,Math.PI*2);paint(color,edge,l)
  }
  function box(x,y,w,h,r,color,edge,l){
    c.beginPath();c.roundRect(x,y,w,h,r);paint(color,edge,l)
  }
  function line(points,color,w){
    c.beginPath()
    for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1])
    paint(null,color,w)
  }
  function at(x,y,f,k=1){
    c.save();c.translate(x,y);c.scale(k,k);f();c.restore()
  }
  function text(str,x,y,size,color=ink,edge){
    c.font='900 '+size+'px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'
    c.textAlign='center';c.textBaseline='middle'
    if(edge){c.lineWidth=5;c.strokeStyle=edge;c.strokeText(str,x,y)}
    c.fillStyle=color;c.fillText(str,x,y)
  }
  function shadow(w,h){oval(3,1,w,h,'#334e3c44')}
  function coin(x,y,r=12){
    // Scale the whole emblem, including the rim and star, for every surface.
    at(x,y,()=>{
      oval(0,2,12,12,'#ce741b',ink)
      oval(0,0,12,12,'#ffda37','#bb6712')
      oval(0,0,8.3,8.3,'#ffad14','#fff698',1.6)
      c.beginPath()
      for(let i=0;i<10;i++){
        const angle=i*Math.PI/5,radius=i%2?3.4:7.5
        c.lineTo(Math.sin(angle)*radius,-Math.cos(angle)*radius)
      }
      paint('#fff9c0')
    },r/12)
  }
  function leaf(x,y,a,k=1){
    oval(x,y,5*k,11*k,'#55bf42','#246737',1.6,a)
    oval(x-1,y-2,2*k,7*k,'#b4e956',null,0,a)
  }
  function fruit(id,x,y,k=1){
    at(x,y,()=>{
      if(id==='carrot'){
        c.rotate(.43)
        c.beginPath();c.moveTo(-11,-3);c.bezierCurveTo(-12,-18,13,-17,11,-3)
        c.quadraticCurveTo(4,22,0,20);c.quadraticCurveTo(-5,20,-11,-3)
        paint('#ff8524','#9f4220',2)
        line([-6,-6,-3,5],'#ffcd5c',4)
        line([4,1,9,0],'#d4501d',2)
        for(let i=-1;i<=1;i++)leaf(i*6,-17,i*.76,.9)
      }else if(id==='egg'){
        oval(0,0,12,16,'#ffe5ac','#ab612f');oval(-3,-4,8,11,'#fff8dd')
      }else if(id==='corn'){
        oval(0,-4,11,19,'#ffc329','#99512e')
        for(let j=-2;j<=2;j++)for(let i=-1;i<=1;i++)oval(i*6,j*6-4,2.5,2.5,'#fff191')
        leaf(8,8,.6,1.5);leaf(-8,8,-.6,1.5)
      }else if(id==='milk'){
        box(-11,-10,22,28,2,'#f6fcff',ink)
        box(4,-9,6,26,1,'#a3d4f2')
        c.beginPath();c.moveTo(-11,-10);c.lineTo(-6,-18);c.lineTo(6,-18)
        c.lineTo(11,-10);c.closePath();paint('#55abdc',ink)
        line([-6,-19,6,-19],ink,3)
        box(-10,-4,14,13,1,'#369dd1')
        oval(-3,2,3,4,cream)
      }else if(id==='cake'){
        box(-16,-6,32,20,4,'#f4b556',ink)
        line([-14,4,14,4],cream,4)
        box(-17,-11,34,10,5,'#fffaf5',ink)
        oval(0,-14,6,5,'#ee4340',ink)
      }else if(id==='tomato'||id==='berry'||id==='apple'){
        oval(0,0,15,14,'#c43028','#822d24')
        oval(-2,-3,12,10,items[id].color)
        oval(-7,-4,4,2,'#ffb186')
        for(let i=-1;i<=1;i++)leaf(i*6,-12,i*1.2,.7)
        if(id==='berry')for(let i=-1;i<=1;i++)oval(i*7,5-Math.abs(i)*5,1,2,cream)
      }else text(items[id].icon,0,0,28)
    },k)
  }
  function person(a,look,player=false){
    const {skin,shirts,hats,hair}=style,skinTone=skin[look.skin],shirt=shirts[look.shirts],locks=hair[look.hair]
    const step=a.walking?Math.sin(a.step):0
    shadow(23,8)
    if(player)oval(0,0,30,12,null,'#ffffffce',3)
    c.scale(a.face,1)
    for(const i of [-1,1]){
      box(i*9-6,-18,12,15,5,'#304d67',ink)
      box(i*9-6,-9+step*i*4,15,10,4,'#8e4929',ink)
    }
    c.translate(0,-Math.abs(step)*4)
    box(-17,-39,34,28,10,shirt,ink,2.5)
    for(const i of [-1,1]){
      oval(18*i,-28+step*6*i,6,9,shirt,ink)
      oval(18*i,-21+step*6*i,5,6,skinTone,ink)
      if(player)box(i*9-2,-35,5,19,2,'#ffe699')
    }
    if(player)box(-12,-25,24,12,3,'#244e78',ink)
    const cut=style.cut[look.avatar??0][look.cut??0]
    if(cut==='Bob'){
      box(-28,-70,56,44,16,locks,ink,2.5)
      for(const side of [-1,1])oval(23*side,-40,7,15,locks,ink,2,-side*.2)
    }else if(cut==='Curls'){
      for(let i=0;i<10;i++){
        const theta=Math.PI*i/9
        oval(26*Math.cos(theta),-49-26*Math.sin(theta),10,11,locks,ink,2)
      }
    }else if(cut==='Ponytail'){
      oval(-28,-54,8,9,shirt,ink)
      oval(-35,-39+step*3,10,20,locks,ink,2,.32)
      line([-38,-48,-41,-38],'#ffffff44',3)
    }else if(cut==='Braids'){
      for(const side of [-1,1]){
        for(let i=0;i<5;i++)oval(side*(26+i%2*3),-52+i*7,7-i*.45,7,locks,ink,1.5,side*.5)
        box(side*26-6,-22,12,6,3,shirt,ink,1.5)
      }
    }else if(cut==='Locs'){
      for(const side of [-1,1])for(let i=0;i<3;i++){
        const x=side*(19+i*5)
        box(x-4,-64+i*3,8,34-i*5,4,locks,ink,1.6)
        if(i===1)box(x-4,-43,8,4,1,light,ink,1)
      }
    }else if(cut==='Mullet'){
      for(let i=0;i<4;i++)oval(-25+i*6,-40,7,20-i*2,locks,ink,1.8,.42)
      oval(-22,-44,10,14,locks)
    }else if(cut==='Long waves'){
      for(const side of [-1,1]){
        for(let i=0;i<3;i++)oval(side*(21+i*2),-50+i*12,10,14,locks,ink,1.8,side*(i%2?.5:-.45))
        line([side*24,-51,side*27,-44,side*23,-35,side*28,-28],locks,8)
        line([side*26,-42,side*24,-36,side*27,-31],'#ffffff44',2)
      }
    }else if(cut==='Ringlets'){
      for(const side of [-1,1])for(let i=0;i<6;i++){
        const x=side*(25+i%2*5),y=-62+i*8
        oval(x,y,10-i*.6,9,locks,ink,1.7)
        oval(x-2,y-3,3,1.6,'#ffffff44')
      }
    }else if(cut==='Space buns'){
      for(const side of [-1,1]){
        oval(side*29,-62,13,14,locks,ink,2.2)
        oval(side*30,-62,8,9,null,'#ffffff44',2)
        oval(side*21,-55,4,6,shirt,ink,1.5)
      }
    }else if(cut==='Pigtails'){
      for(const side of [-1,1]){
        oval(side*22,-42,9,21,locks,ink,2,side*-.22)
        oval(side*23,-33,7,3,shirt,ink,1)
        oval(side*23,-25,6,8,locks,ink)
      }
    }
    oval(0,-52,25,23,locks,ink,2.5)
    oval(-21,-47,6,7,skinTone,ink)
    box(-19,-65,42,35,15,skinTone,ink,2.4)
    for(const i of [-1,1]){
      oval(i*10+4,-48,2.6,4,ink)
      if(look.avatar===1)line([i*10+4,-50,i*14+4,-52],ink,1.7)
      oval(i*13+3,-42,4,2,'#e8735877')
    }
    line([1,-40,4,-38,7,-40],ink,1.8)
    if(cut==='Center part'||cut==='Long waves'){
      for(const side of [-1,1]){
        oval(side*13,-63,15,8,locks,ink,1.5,side*.61)
        line([side*5,-68,side*15,-64,side*20,-59],'#ffffff44',2)
      }
    }else if(cut==='Locs'){
      for(let i=-2;i<=2;i++)box(i*8-4,-73,8,17-Math.abs(i)*2,4,locks,ink,1.3)
    }else if(cut==='Mullet'){
      for(let i=-2;i<=2;i++)oval(i*8,-67+i,8,12,locks,null,0,.65)
    }else if(cut==='Side sweep'||cut==='Ponytail'){
      oval(-6,-64,20,8,locks,null,0,-.45)
      oval(16,-65,11,6,locks,null,0,.69)
      line([-18,-59,-10,-62,-4,-66],'#ffffff44',2)
    }else if(cut==='Bob'){
      box(-22,-70,44,14,5,locks)
      for(const x of [-10,0,10])line([x,-61,x-1,-56],ink,1.4)
    }else if(cut==='Spikes'){
      for(let i=-2;i<=2;i++){
        const x=i*9
        c.beginPath();c.moveTo(x-7,-63);c.lineTo(x+3,-86+Math.abs(i)*4)
        c.lineTo(x+7,-61);c.lineTo(x,-54);paint(locks,ink,1.5)
      }
      oval(0,-65,21,6,locks)
    }else{
      for(let i=-2;i<=2;i++)oval(i*9,-65+Math.abs(i)*2,7,cut==='Curls'?10:7,locks)
    }
    if(hats[look.hats]==='Straw'){
      oval(0,-69,33,10,'#e69832',ink,2.5)
      oval(0,-72,32,8,'#ffdb69')
      box(-21,-87,42,19,8,'#ffcb4f',ink)
      box(-20,-76,40,7,3,'#e54e35',ink,1)
      oval(-3,-86,16,4,'#ffec91')
    }else if(look.hats===1){
      box(-24,-80,47,18,9,shirt,ink)
      oval(12,-63,20,4,shirt,ink)
    }
    if(a.bag.length){
      box(-36,-35,23,27,5,'#cf8342',ink)
      line([-34,-26,-15,-26],light,3)
      const stack=a.bag.slice(-13)
      stack.forEach((id,i)=>fruit(id,-30,-40-i*7,.64))
      if(a.bag.length>13)text(a.bag.length,-30,-148,15,cream,ink)
    }
  }
  function tree(t){
    const bush=t.kind==='bush',warm=t.size>1.07
    shadow(44,16)
    if(!bush){
      box(-12,-48,24,51,7,wood,ink,3)
      line([-6,-5,-5,-30],light,3)
      c.translate(0,-47)
    }
    const shades=warm?['#337543','#619f34','#90c93a','#c9ea5a']:['#176143','#258447','#45b646','#93d94b']
    for(const [x,y,r] of [[0,-5,40],[-26,0,26],[26,-3,27],[0,-30,32]]){
      oval(x,y,r,r*.88,shades[0],'#245b38',2)
      oval(x,y-5,r*.95,r*.79,shades[1])
      oval(x-3,y-10,r*.83,r*.66,shades[2])
      oval(x-9,y-18,r*.53,r*.33,shades[3])
    }
    for(let i=0;i<7;i++)oval(random(i)*61-32,random(i+6)*36-38,5,3,shades[3])
  }
  function planks(x,y,w,h){
    box(x,y,w,h,6,'#ac5d33',ink,3)
    box(x+2,y+1,w-4,h-6,4,'#e69b50')
    line([x+5,y+4,x+w-5,y+4],light,3)
    for(const i of [x+7,x+w-7])oval(i,y+h/2,2,2,ink)
  }
  const {left,top,width:span,height:depth}=Grove.bounds
  const border=148,worldWidth=span+2*border,worldHeight=depth+2*border
  let terrain,forest
  const previews=new Map(),shadows=new Map()
  function fence(x,end,y){
    const n=Math.ceil((end-x)/86),w=(end-x)/n
    for(let i=0;i<=n;i++){
      if(i<n)for(const dy of [-22,-37])planks(x+i*w,y+dy,w+1,13)
      planks(x+i*w-8,y-50,17,52)
    }
  }
  function ground(){
    // Paint the whole valley in world space, including trees whose crowns straddle plot edges.
    c.translate(border-left,border-top)
    const rand=i=>random(i+42)
    const trees=[]
    for(const m of Grove.lands){
      box(m.x-1,m.y-1,Grove.width+2,Grove.height+2,0,'#94d359')
      trees.push(...m.scenery)
    }
    for(let i=0;i<span*depth/760;i++){
      const x=left+rand(i)*span,y=top+rand(i+2500)*depth
      if(!Grove.locate(x,y,Grove.lands.length))continue
      oval(x,y,rand(i+100)*32+3,rand(i+111)*14+1,noise(x/155,y/155,42)>.5?'#dcf97332':'#58ad4329')
      if(i%3===0)line([x-4,y-5,x,y,x+4,y-7],'#559e417d',2)
      if(i%12===0){
        for(let j=0;j<5;j++)oval(x+4*Math.cos(j*1.257),y+4*Math.sin(j*1.257),3,3,i%24?cream:'#ffdc47')
        oval(x,y,3,3,'#f69e23')
      }
    }
    // Stroke every road's edging before the sand so intersections have no end caps.
    for(const [color,extra] of [['#80bd4e',13],['#e7b669',6],['#ffda8d',0]]){
      for(const m of Grove.lands)at(m.x,m.y,()=>{
        for(const road of m.roads)line(road.points,color,road.width+extra)
      })
    }
    for(const m of Grove.lands)at(m.x,m.y,()=>{
      let seed=m.seed
      for(const {points:p,width} of m.roads)for(let i=2;i<p.length;i+=2){
        const dx=p[i]-p[i-2],dy=p[i+1]-p[i-1],len=Math.hypot(dx,dy)
        for(let j=0;j<len/10;j++){
          const f=rand(seed++),d=(rand(seed++)-.5)*(width-18)/len
          oval(p[i-2]+dx*f-d*dy,p[i-1]+dy*f+d*dx,rand(seed++)*5+2,2.6,j%3?'#ecb76d90':'#ffeca0')
        }
      }
      // One rail per boundary, with an opening only where the path crosses.
      if(!Grove.locate(m.x+550,m.y-1,Grove.lands.length)){
        fence(102,412,131);fence(688,997,131)
      }
      const through=m.paths.some(p=>p.dy===1)
      fence(95,through?475:1005,693)
      if(through)fence(625,1005,693)
    })
    // Overlap the surrounding canopy with an irregular fringe instead of a rectangular crop.
    for(let y=top-30;y<top+depth+136;y+=52)for(let x=left-86;x<left+span+112;x+=55){
      const r=rand(x+y*23),px=x+r*20,py=y+rand(x-y*97)*23
      if(!Grove.locate(px,py,Grove.lands.length)){
        const below=Grove.locate(px,py-80,Grove.lands.length)
        trees.push({x:px,y:py+(below?60:0),size:.85+.41*r})
      }
    }
    trees.sort((a,b)=>a.y-b.y)
    for(const t of trees)at(t.x,t.y,()=>tree(t),t.size*(t.kind==='bush'?.62:1))
  }
  function woodland(){
    // Wrap crowns across all four edges of the repeating outer forest.
    for(let j=-1;j<=8;j++)for(let i=-1;i<=11;i++){
      const k=(i+10)%10+((j+6)%6)*10,r=random(k+87)
      const t={size:.84+r*.45}
      at(i*61+random(k+567)*27,j*52+random(k+45)*22,()=>tree(t),t.size)
    }
  }
  function layer(scale,render,w=Grove.width,h=Grove.height){
    const surface=document.createElement('canvas'),prev=c
    surface.width=Math.round(w*scale)
    surface.height=Math.round(h*scale)
    c=surface.getContext('2d')
    try{
      c.scale(surface.width/w,surface.height/h)
      c.lineCap=c.lineJoin='round'
      render()
    }finally{c=prev}
    return surface
  }
  // A single low-resolution shadow covers the union of the remaining locked farms.
  // Distance to that union keeps adjoining locked plots equally shaded at their seam.
  function shadowMap(count){
    const locked=Grove.lands.slice(count),w=Math.ceil(worldWidth/16),h=Math.ceil(worldHeight/16)
    return layer(1,()=>{
      c.fillStyle='#13312c'
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
        const x=left-border+(i+.5)*worldWidth/w,y=top-border+(j+.5)*worldHeight/h
        let distance=Infinity
        for(const m of locked){
          const dx=Math.max(m.x-x,0,x-m.x-Grove.width)
          const dy=Math.max(m.y-y,0,y-m.y-Grove.height)
          distance=Math.min(distance,Math.hypot(dx,dy))
        }
        if(distance>=136)continue
        const f=Math.min(1,(136-distance)/136)
        c.globalAlpha=.39*f*f*(3-2*f)
        c.fillRect(i,j,1,1)
      }
    },w,h)
  }
  function prepare(s,dpr){
    // Keep a lid on backing pixels as more plots are added. Previews also serve resets.
    const pixels=worldWidth*worldHeight
    const scale=Math.min(dpr,Math.sqrt(12e6/pixels),4096/worldWidth,4096/worldHeight)
    terrain=layer(scale,ground,worldWidth,worldHeight)
    forest=layer(1,woodland,610,312)
    const previewScale=Math.min(1,scale)
    // A restored game can have upgraded farms. Locked previews must also suit a fresh reset.
    const initial=s.count>1?Market.create():s
    for(const q of initial.markets){
      const {m}=q
      if(!m.index)continue
      shadows.set(m.index,shadowMap(m.index))
      previews.set(m.id,layer(previewScale,()=>{
        c.translate(-m.x,-m.y)
        drawPlot(initial,q,null,null,true)
      }))
    }
    tops.clear()
  }
  function animal(hen,phase){
    const coat=hen?'#fff6d8':'#fffdf5'
    shadow(27,7)
    for(const i of [-1,1])line([i*11,-12,i*11,-1],hen?'#ef9328':ink,5)
    oval(-4,-22,hen?21:28,19,coat,ink)
    if(hen){
      oval(-12,-23,12,9,'#edc27c',wood)
      oval(14,-38,12,15,coat,ink)
      oval(12,-53,8,5,'#ef4242',ink)
      line([23,-37,30,-36,24,-33],'#ed9920',4)
      oval(18,-40,2,2,ink)
    }else{
      oval(-12,-28,11,10,'#473431')
      c.translate(18,Math.sin(phase)*2)
      for(const i of [-1,1])oval(i*16,-42,9,5,wood,ink)
      box(-16,-48,32,33,11,coat,ink)
      for(const i of [-1,1])oval(i*8,-35,2,3,ink)
      oval(0,-22,16,9,'#fda997',ink)
      for(const i of [-1,1])oval(i*6,-22,2,2,ink)
    }
  }
  function field(b,sites,cols,time){
    const half=cols*30+6,source=items[b.id].source
    shadow(half,62)
    box(-half,-74,half*2,159,22,'#96512f','#723e25',3)
    box(-half,-76,half*2,152,22,'#edac5c','#8a4727',3)
    const pasture=['cow','hen','tree'].includes(source)
    box(9-half,-67,half*2-18,134,15,pasture?'#afdb62':'#aa5e38','#844326',3)
    if(pasture){
      for(let i=0;i<cols;i++){
        const first=sites[i*3],x=(source==='hen'?sites[i*3+2]:first).x-b.x
        if(source==='tree'){
          const count=sites.slice(i*3,i*3+3).filter(site=>site.ready).length
          at(x,-5,()=>tree({kind:'tree',size:.9}),.66)
          for(let j=0;j<count;j++)fruit(b.id,x-15+j*15,-46-(j%2)*19,.6)
        }else{
          const hen=source==='hen',y=hen?-23-(i%2)*9:first.y-b.y
          oval(x,hen?10:y,25,hen?34:12,hen?'#e9c363':'#88bd52')
          for(let j=0;j<8;j++){
            const tx=x+random(i*30+j)*36-18,ty=(hen?10:y)+(random(i*17+j+8)-.5)*(hen?48:14)
            line([tx-3,ty+2,tx+4,ty-1],hen?'#fff19b':'#d4e975',2)
          }
          at(x,y+2*Math.sin(time+i),()=>{
            if(!hen&&i%2)c.scale(-1,1)
            animal(hen,time*3+i)
          },hen?.65:.82)
        }
      }
      if(source==='hen')for(const egg of sites){
        if(!egg.ready)continue
        const x=egg.x-b.x,y=egg.y-b.y
        oval(x,y+9,10,4,'#87532266')
        fruit('egg',x,y,.69)
      }
      planks(8-half,49,half*2-16,12)
    }else for(let j=0;j<3;j++){
      const y=j*42-39
      box(15-half,y-18,half*2-30,35,17,'#814328')
      box(15-half,y-20,half*2-30,30,15,'#be7548')
      for(let i=0;i<cols;i++){
        const x=sites[i*3+j].x-b.x
        oval(x,y+5,22,7,'#72371e')
        if(source==='stalk'||source==='vine'){
          line([x,y+6,x,y-30],'#306b2f',4)
          for(const h of [-1,1])leaf(x+h*10,y-18,h*.95,1.1)
        }
        if(source==='bush')oval(x,y-5,23,14,'#4eac36','#266c3a')
        for(const h of [-1,1])leaf(x+h*13,y-3,h*1.1,.96)
        if(sites[i*3+j].ready)fruit(b.id,x,y-(source==='stalk'?13:6),1.04)
      }
    }
    if(source==='hen'||source==='cow')return
    at(31-half,60,()=>{
      planks(-6,-12,12,35);planks(-25,-29,50,40)
      fruit(b.id,0,-10,.8)
    })
  }
  // Cap sprite work for unattended markets. The basket retains exact quantities.
  const tops=new Map()
  function stack(station,id,amount,x,base,scale=1,maxHeight=162){
    const shown=Math.min(22,amount)
    const rise=Math.min(12,maxHeight/Math.max(1,shown-1))
    if(!tops.has(station))tops.set(station,{})
    tops.get(station)[id]={x:station.x+x,y:station.y+base-(10+Math.max(0,shown-1)*rise)*scale}
    at(x,base,()=>{
      oval(0,0,20,7,'#56311d',ink)
      for(let i=0;i<shown;i++){
        fruit(id,Math.sin(i*2)*2,-10-i*rise,.95)
      }
    },scale)
  }
  function bakery(q){
    shadow(86,20)
    box(-79,-81,158,90,12,'#aa6540',ink,3)
    box(-71,-74,142,50,7,'#52312b',ink)
    Object.keys(q.inputs).forEach((id,i)=>stack(q.m.baker,id,q.inputs[id],-50+i*43,-37,.88,68))
    stack(q.m.baker,q.m.recipe,q.output,45,-37,1)
    planks(-83,-34,166,34)
    text(Grove.recipes[q.m.recipe].name.toUpperCase(),0,-17,19,cream,ink)
    if(q.baking)box(-75,1,150*(1-q.baking/Grove.recipes[q.m.recipe].seconds),8,4,'#88ef57')
  }
  function pad(s,u){
    const paid=s.paid[u.key]||0,active=s.funding?.key===u.key
    at(u.x,u.y,()=>{
      box(-58,-30,116,62,15,'#4a703bcc','#fff6ce',3)
      if(active)box(-54,-26,108,54,12,'#fff79849')
      text(u.name,0,-12,15,cream,ink)
      coin(-22,10,9);text(u.cost-paid,12,10,17,cream,ink)
      if(paid)box(-49,24,98*paid/u.cost,5,2,'#fff35d')
    })
  }
  function gate(m,t){
    const g=m.gate
    const open=Math.max(0,Math.min(1,(t-fadeStart)/.58))
    at(g.x+g.dx*68,g.y+g.dy*68,()=>{
      for(const side of [-1,1]){
        const d=side*(34+open*63)
        if(g.dx)planks(-8,d-34,16,68)
        else planks(d-34,-9,68,18)
      }
      if(!open)text(t<1.22?'🔒':'🔓',0,0,31)
    })
  }
  function stand(q){
    const red=['#ef5240','#4388dd','#b562cb'][q.m.index%3]
    shadow(128,29)
    for(const x of [-98,88])planks(x,-126,12,123)
    box(-108,-46,216,62,8,wood,ink,3)
    for(let i=-5;i<=5;i++)planks(i*19-9,-41,19,54)
    planks(-116,-51,232,20)
    planks(-109,-12,218,16)
    box(36,-72,57,35,6,'#42656a',ink,3)
    box(42,-83,44,24,4,'#214044',ink)
    coin(64,-72,8)
    for(let i=0;i<5;i++)box(42+9*i,-52,6,5,1,cream)
    for(let i=0;i<9;i++){
      const color=i%2?cream:red,x=i*28-126
      c.beginPath();c.moveTo(x,-110);c.lineTo((i-4.5)*23,-158)
      c.lineTo((i-3.5)*23,-158);c.lineTo(x+28,-110);paint(color,ink,1.6)
      box(x,-113,28,25,[2,2,14,14],color,ink,2)
      line([x+4,-108,x+24,-108],'#ffffff70',3)
    }
    q.m.products.forEach((id,i)=>{
      const x=q.m.products.length===1?-35:-69+i*60
      box(x-26,-65,52,30,5,'#78432b',ink)
      stack(q.m.stand,id,q.stock[id],x,-51)
      planks(x-27,-51,54,15)
    })
    planks(-66,-28,132,38)
    text(q.m.recipe?'GROCERY':'MARKET',0,-9,21,cream,'#8e4625')
  }
  function drawPlot(s,q,behind,farmer,preview){
    const {m}=q
    for(const b of m.beds)at(b.x,b.y,()=>field(b,q.sites[b.id],Market.columns(s,m),preview?0:s.time))
    if(!preview)for(const u of Market.pads(s,q))pad(s,u)
    if(m.baker)at(m.baker.x,m.baker.y,()=>bakery(q))
    const staff=preview?[]:[...q.workers,q.cashier].filter(Boolean)
    function drawWorker(a){
      const look=a===q.cashier?{skin:2,shirts:1,hair:1,hats:1}:{skin:1,shirts:3,hair:2,hats:1}
      at(a.x,a.y,()=>person(a,look),.92)
    }
    const rear=a=>a.y<=m.stand.y+16
    for(const a of staff)if(rear(a))drawWorker(a)
    if(behind===q)farmer()
    // Draw opaque stall pieces over the farmer, leaving the open gaps visible.
    at(m.stand.x,m.stand.y,()=>stand(q))
    at(m.holder.x,m.holder.y,()=>{
      // A dedicated timber loading platform stays visible before the first hire.
      box(-57,-56,114,92,11,'#966435',ink,3)
      for(let i=0;i<5;i++)planks(-54,-54+i*17,108,18)
      for(const side of [-1,1])planks(side*49-6,-65,12,95)
      const ids=Object.keys(q.holder)
      shadow(37,10)
      box(-36,-43,72,51,7,wood,ink,3)
      const spacing=72/ids.length
      ids.forEach((id,i)=>stack(m.holder,id,q.holder[id],(i-(ids.length-1)/2)*spacing,-27,Math.min(.81,spacing/36)))
      planks(-38,-22,76,27)
      text('HOLDER',0,-8,12,cream,ink)
    })
    at(m.till.x,m.till.y,()=>{
      box(-33,-29,66,51,12,'#976038',ink,3)
      box(-31,-31,62,45,10,'#ffcb63',ink,2)
      const n=Math.min(34,q.cash)
      for(let i=0;i<n;i++){
        oval(0,-5-i*5,19,8,'#f3a522','#ad5e0f',2)
        oval(0,-8-i*5,18,7,'#ffe64c','#fff693',1)
      }
      coin(0,-10-n*5,15)
      if(n)text(q.cash,0,-40-n*5,21,cream,ink)
    })
    if(preview)return
    for(const a of [...q.line,...q.leaving]){
      at(a.x,a.y,()=>person(a,{skin:a.n%4,shirts:(a.n+1)%5,hair:(a.n+1)%4,hats:a.n%2?1:2}),.82)
      if(q.line.includes(a))at(a.x+60,a.y-55+2*Math.sin(s.time*3+a.n),()=>{
        box(-30,-20,65,40,14,'white',ink,2.5)
        fruit(a.id,-11,1,.78);text(a.qty,15,1,19)
      })
    }
    for(const a of staff)if(!rear(a))drawWorker(a)
  }
  const fadeStart=1.65
  function shadeWorld(s){
    const fade=s.reveal?Math.min(1,Math.max(0,(s.reveal.t-fadeStart)/.6)):1
    function cover(count,opacity){
      if(!shadows.has(count)||opacity<=0)return
      c.globalAlpha=opacity
      c.drawImage(shadows.get(count),left-border,top-border,worldWidth,worldHeight)
    }
    cover(s.count-1,1-fade)
    cover(s.count,fade)
    c.globalAlpha=1
  }
  function lockLabel(m,t,cam){
    if(t>=2.25)return
    const fade=1-Math.max(0,(t-fadeStart)/.6)
    if(!cam.overview)at(m.x+550,m.y+360,()=>{
      text(t<1.22?'🔒':'🔓',0,-46,82)
      text(m.name,0,34,44,cream,ink)
    },fade)
  }
  function mapSign(m,locked,z){
    const size=Math.min(62,Math.max(34,13/z))
    at(m.x+550,m.y+97,()=>{
      const half=m.name.length*11+(locked?44:21)
      box(-half,-29,half*2,62,22,'#5d3d2d',ink,4)
      box(-half+3,-29,half*2-6,55,19,locked?'#425849':'#32734b','#ffe5a0',3)
      if(locked)text('🔒',29-half,-1,31)
      text(m.name,locked?17:0,-1,34,cream)
    },size/34)
  }
  function draw(s,cam){
    tops.clear()
    const {z,x,y,w,h,dpr}=cam
    c.setTransform(dpr,0,0,dpr,0,0)
    c.lineJoin=c.lineCap='round'
    c.fillStyle='#90cf54';c.fillRect(0,0,w,h)
    c.save();c.translate(w/2-x*z,h/2-y*z);c.scale(z,z)
    const p=s.player
    const visible=s.markets.filter(({m})=>Math.abs(m.x+Grove.width/2-x)<(Grove.width+w/z)/2&&
      Math.abs(m.y+Grove.height/2-y)<(Grove.height+h/z)/2)
    for(let i=Math.floor((x-w/(2*z))/610);i*610<x+w/(2*z);i++)
      for(let j=Math.floor((y-h/(2*z))/312);j*312<y+h/(2*z);j++)
        c.drawImage(forest,i*610,j*312,610,312)
    c.drawImage(terrain,left-border,top-border,worldWidth,worldHeight)
    const preview=m=>m.index>=s.count||(m.index===s.reveal?.index&&s.reveal.t<fadeStart)
    for(const {m} of visible){
      if(preview(m))c.drawImage(previews.get(m.id),m.x,m.y,Grove.width,Grove.height)
    }
    const behind=visible.find(({m})=>Math.abs(p.x-m.stand.x)<163&&p.y<=m.stand.y+16&&p.y>=m.y)
    const wallet=Market.wallet(s)
    function farmer(){
      at(p.x,p.y,()=>person(p,s.look,true),1.12)
      for(let i=0;i<wallet.n;i++){
        oval(wallet.x,p.y-16-i*4,13,6,'#eba627','#a66716',1.5)
        oval(wallet.x,p.y-18-i*4,12,5,'#ffde36','#fff09a',1)
      }
      if(wallet.n)coin(wallet.x,p.y-16-wallet.n*4,11)
      if(!p.bag.length)at(p.x,p.y-118+4*Math.sin(s.time*4),()=>{
        line([-9,-7,0,1,9,-7],ink,10);line([-9,-7,0,1,9,-7],'#fff353',6)
      })
    }
    for(const q of visible){
      const {m}=q
      if(!preview(m))drawPlot(s,q,behind,farmer,false)
    }
    shadeWorld(s)
    for(const {m} of visible){
      const locked=m.index>=s.count
      if(locked||s.reveal?.index===m.index)lockLabel(m,locked?0:s.reveal.t,cam)
      if(m.gate&&m.index>=s.count-1)gate(m,0)
      if(m.gate&&s.reveal?.index===m.index+1&&s.reveal.t<2.23)gate(m,s.reveal.t)
    }
    if(!behind)farmer()
    if(cam.overview){
      for(const {m} of visible)mapSign(m,m.index>=s.count,z)
      oval(p.x,p.y,6/z,6/z,'#318cd9',cream,2/z)
    }
    if(s.funding&&!s.funding.done){
      const u=Market.pads(s,Market.current(s)).find(v=>v.key===s.funding.key)
      if(u)text(u.name+' · '+(u.cost-(s.paid[u.key]||0)),p.x,p.y<200? p.y+50:p.y-154,18,cream,ink)
    }
    for(const e of s.events){
      if(e.id==='upgrade'){text('✓ '+e.label,e.x,e.y-95*e.t,21,cream,ink);continue}
      const dest=e.target&&(e.id==='cash'?wallet:e.target)
      const from=tops.get(e.from)?.[e.id],to=tops.get(e.to)?.[e.id]
      const startX=from?.x??e.x,startY=from?.y??e.y
      const endX=to?.x??(dest?dest.x:e.toX),endY=to?.y??(dest?dest.y-40:e.toY)
      const f=Math.min(1,e.t/.52),ex=startX+(endX-startX)*f,ey=startY+(endY-startY)*f-66*Math.sin(Math.PI*f)
      if(e.id==='cash'){coin(ex,ey);if(e.label)text(e.label,ex,ey-26,18,cream,ink)}
      else fruit(e.id,ex,ey)
    }
    c.restore()
  }
  function portrait(look){
    c.clearRect(0,0,120,120)
    at(60,133,()=>person({face:1,bag:[]},look,true),1.34)
  }
  function joystick(touch){
    oval(touch.ox,touch.oy,44,44,'#38230e52',cream)
    const dx=touch.x-touch.ox,dy=touch.y-touch.oy,k=Math.min(1,40/Math.hypot(dx,dy))
    oval(touch.ox+dx*k,touch.oy+dy*k,18,18,'#ffffffca',ink)
  }
  return {prepare,draw,portrait,joystick,coin}
}
