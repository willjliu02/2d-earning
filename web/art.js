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
    oval(x,y+2,r,r,'#ce741b',ink)
    oval(x,y,r,r,'#ffda37','#bb6712')
    oval(x,y,r*.68,r*.68,'#ffb717','#fff698',1.6)
    text('★',x,y,r*1.2,'#fff5a5')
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
      }else if(id==='tomato'||id==='berry'){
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
    oval(0,-52,25,23,locks,ink,2.5)
    oval(-21,-47,6,7,skinTone,ink)
    box(-19,-65,42,35,15,skinTone,ink,2.4)
    for(const i of [-1,1]){
      oval(i*10+4,-48,2.6,4,ink)
      oval(i*13+3,-42,4,2,'#e8735877')
    }
    line([1,-40,4,-38,7,-40],ink,1.8)
    for(let i=-2;i<=2;i++)oval(i*9,-65+Math.abs(i)*2,7,7,locks)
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
      a.bag.forEach((id,i)=>fruit(id,-27,-40-i*7,.64))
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
  function ground(m){
    const rand=i=>random(i+m.seed)
    for(let i=0;i<1000;i++){
      const x=rand(i)*1100,y=rand(i+2500)*800-30
      oval(x,y,rand(i+100)*32+3,rand(i+111)*14+1,noise(x/90,y/90,m.seed)>.5?'#dcf97332':'#58ad4329')
      if(i%3===0)line([x-4,y-5,x,y,x+4,y-7],'#559e417d',2)
      if(i%12===0){
        for(let j=0;j<5;j++)oval(x+4*Math.cos(j*1.257),y+4*Math.sin(j*1.257),3,3,i%24?cream:'#ffdc47')
        oval(x,y,3,3,'#f69e23')
      }
    }
    const paths=[[0,380,1100,380],[540,166,540,572],[725,380,725,553,749,586,991,586],[311,247,311,484]]
    for(const [color,w] of [['#8fc454',105],['#e7b669',95],['#ffda8d',88]]){
      for(const p of paths)line(p,color,w)
    }
    for(let i=0;i<240;i++){
      let x=rand(i)*1100,y=rand(i+430)*72+344
      if(i%2){x=rand(i)*72+506;y=rand(i+450)*409+160}
      oval(x,y,rand(i+901)*7+2,3,i%3?'#ecb76d90':'#ffeca0')
    }
    for(const y of [135,663])for(let x=118;x<970;x+=86){
      planks(x,y-22,87,13);planks(x,y-37,87,13);planks(x-7,y-50,17,52)
    }
    for(const t of m.scenery)if(!t.flowers&&t.y>-100&&t.y<830)
      at(t.x-m.x,t.y,()=>tree(t),t.size*(t.kind==='bush'?.62:1))
    for(const {x:wx,y} of m.scenery.filter(t=>t.flowers)){
      const x=wx-m.x
      at(x,y,()=>tree({kind:'bush',size:1}),.65)
      for(let i=0;i<6;i++)oval(x+rand(i)*45-23,y-rand(i+90)*25,3,3,i%2?'#ffacbf':cream)
    }
  }
  const cache=new Map()
  function landscape(m){
    if(!cache.has(m.id)){
      const layer=document.createElement('canvas'),prev=c
      layer.width=2200;layer.height=1600
      c=layer.getContext('2d');c.scale(2,2);c.lineCap='round';c.lineJoin='round'
      ground(m);c=prev;cache.set(m.id,layer)
    }
    c.drawImage(cache.get(m.id),0,0,1100,800)
  }
  function field(b,count){
    shadow(150,62)
    box(-146,-74,292,159,22,'#96512f','#723e25',3)
    box(-146,-76,292,152,22,'#edac5c','#8a4727',3)
    box(-137,-67,274,134,15,'#aa5e38','#844326',3)
    for(let j=0;j<3;j++){
      const y=j*42-39
      box(-129,y-18,258,35,17,'#814328')
      box(-129,y-20,258,30,15,'#be7548')
      for(let i=0;i<4;i++){
        const x=i*64-96
        oval(x,y+3,23,7,'#72371e')
        for(let h=-1;h<=1;h+=2)leaf(x+h*14,y-4,h*1.1,.96)
        if(j*4+i<count)fruit(b.id,x,y-6,1.16)
      }
    }
    at(-112,62,()=>{
      planks(-6,-12,12,35);planks(-28,-33,56,42)
      fruit(b.id,0,-12,.84)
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
    q.m.crops.forEach((id,i)=>{
      const x=-72+i*59
      box(x-26,-74,54,39,5,'#78432b',ink)
      for(let j=0;j<3;j++)fruit(id,x-15+j*15,-58,.72)
      planks(x-27,-51,55,19)
      text(q.stock[id],x,-41,15,cream,ink)
    })
    box(36,-72,57,35,6,'#42656a',ink,3)
    box(42,-83,44,24,4,'#214044',ink)
    text('$$',64,-70,15,'#abff87')
    for(let i=0;i<5;i++)box(42+9*i,-52,6,5,1,cream)
    for(let i=0;i<9;i++){
      const color=i%2?cream:red,x=i*28-126
      c.beginPath();c.moveTo(x,-110);c.lineTo((i-4.5)*23,-158)
      c.lineTo((i-3.5)*23,-158);c.lineTo(x+28,-110);paint(color,ink,1.6)
      box(x,-113,28,25,[2,2,14,14],color,ink,2)
      line([x+4,-108,x+24,-108],'#ffffff70',3)
    }
    planks(-66,-177,132,38)
    text('MARKET',0,-157,23,cream,'#8e4625')
  }
  function draw(s,cam){
    const {z,x,y,w,h,dpr}=cam
    c.setTransform(dpr,0,0,dpr,0,0)
    c.lineJoin=c.lineCap='round'
    c.fillStyle='#90cf54';c.fillRect(0,0,w,h)
    c.save();c.translate(w/2-x*z,h/2-y*z);c.scale(z,z)
    // Extend the forest beyond the play area on wide and tall screens.
    const left=x-w/(2*z),right=x+w/(2*z)
    for(let j=Math.floor((y-h/(2*z))/60);j<=(y+h/(2*z)+140)/60;j++){
      for(let i=Math.floor(left/65)-1;i<=right/65+1;i++){
        const r=random(i+897*j),px=i*65,py=j*60+r*20
        if(px>=0&&px<=s.count*1100&&py>0&&py<755)continue
        at(px,py,()=>tree({size:r+.5}),.9+.3*r)
      }
    }
    const visible=s.markets.slice(0,s.count).filter(q=>Math.abs(q.m.x+550-x)<550+w/z/2)
    for(const {m} of visible)at(m.x,0,()=>landscape(m))
    for(const q of visible){
      const {m}=q
      for(const b of m.beds)at(b.x,b.y,()=>field(b,q.ready[b.id]))
      at(m.stand.x,m.stand.y,()=>stand(q))
      at(m.till.x,m.till.y,()=>{
        box(-33,-29,66,51,12,'#976038',ink,3)
        box(-31,-31,62,45,10,'#ffcb63',ink,2)
        for(let i=0;i<Math.min(7,1+Math.floor(q.cash/6));i++)coin(0,-9-i*5,15)
        if(q.cash)text('+'+q.cash,0,-66,22,cream,ink)
      })
      if(m.index+1===s.count&&Grove.lands[s.count]){
        at(m.x+1050,380,()=>{
          for(let i=-2;i<=2;i++)planks(-11,i*31-16,22,32)
          planks(-42,-24,84,46)
          text('🔒',0,-2,24)
        })
      }
      for(const a of [...q.line,...q.leaving]){
        at(a.x,a.y,()=>person(a,{skin:a.n%4,shirts:(a.n+1)%5,hair:(a.n+1)%4,hats:a.n%2?1:2}),.82)
        if(q.line.includes(a))at(a.x+60,a.y-55+2*Math.sin(s.time*3+a.n),()=>{
          box(-30,-20,65,40,14,'white',ink,2.5)
          fruit(a.id,-11,1,.78);text(a.qty,15,1,19)
        })
      }
      for(const a of q.workers)at(a.x,a.y,()=>person(a,{skin:1,shirts:3,hair:2,hats:1}),.92)
    }
    const p=s.player
    at(p.x,p.y,()=>person(p,s.look,true),1.12)
    if(!p.bag.length){
      at(p.x,p.y-118+4*Math.sin(s.time*4),()=>{
        line([-9,-7,0,1,9,-7],ink,10);line([-9,-7,0,1,9,-7],'#fff353',6)
      })
    }
    for(const e of s.events){
      const f=Math.min(1,e.t/.52),ex=e.x+(e.toX-e.x)*f,ey=e.y+(e.toY-e.y)*f-66*Math.sin(Math.PI*f)
      if(e.id==='cash'){coin(ex,ey);text(e.label,ex,ey-26,18,cream,ink)}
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
  return {draw,portrait,joystick}
}
