// Timing is relative to the player's button press, independent of the round clock.
const impactTime=.34
const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
const tileColors=['#78ddff','#ffda56','#65f2cf','#ff90bf']
const arrowsOnly=['←','↓','↑','→']
let pressedAt=0, revealAt=0, confirmed=false, sounded=false
function motionSound(i){
  if(!audio||muted)return
  let start=audio.currentTime
  const sweep=(from,to,delay,len,volume,type='sine')=>{
    let osc=audio.createOscillator(),amp=audio.createGain(),s=start+delay
    osc.type=type;osc.frequency.setValueAtTime(from,s);osc.frequency.exponentialRampToValueAtTime(to,s+len)
    amp.gain.setValueAtTime(.0001,s);amp.gain.exponentialRampToValueAtTime(volume,s+.03)
    amp.gain.exponentialRampToValueAtTime(.0001,s+len)
    osc.connect(amp);amp.connect(audio.destination);osc.start(s);osc.stop(s+len+.01)
  }
  if(i===2)sweep(255,1240,0,.39,.13)
  else if(i===1)sweep(560,110,0,.37,.14)
  else {
    let n=audio.createBuffer(1,Math.ceil(audio.sampleRate*.31),audio.sampleRate),data=n.getChannelData(0)
    for(let j=0;j<data.length;j++)data[j]=(Math.random()*2-1)*.2*Math.sin(Math.PI*j/data.length)
    let source=audio.createBufferSource(),filter=audio.createBiquadFilter()
    source.buffer=n;filter.type='bandpass';filter.frequency.setValueAtTime(430,start)
    filter.frequency.exponentialRampToValueAtTime(2900,start+.29)
    source.connect(filter);filter.connect(audio.destination);source.start(start)
    sweep(180,48,.3,.17,.26)
  }
}
function impactSound(good){
  if(good)[784,1046,1319,1568].forEach((f,i)=>beep(f,.38,.105,'sine',i*.05))
  else{beep(215,.21,.085,'triangle');beep(138,.26,.09,'triangle',.12)}
}
function starBurst(ctx,x,y,age,scale,side){
  if(age<0||age>=1.06)return
  ctx.save()
  ctx.globalAlpha=1-ease((age-.46)/.6)
  for(let j=0;j<29;j++){
    let angle=j*2.39996,rad=scale*(.34+(j*13%29)/32)*(1-Math.exp(-5.1*age))
    let sx=x+Math.cos(angle)*rad-side*scale*age*.22
    let sy=y+Math.sin(angle)*rad*.88+scale*(age*age*.8-age*.56)
    ctx.save();ctx.translate(sx,sy);ctx.rotate(j+age*(j%2?5:-6))
    let r=scale*(.052+j%5*.018)*(1-.38*age)
    ctx.beginPath()
    for(let k=0;k<10;k++){
      let theta=k*Math.PI/5,len=k%2?r*.43:r
      ctx.lineTo(len*Math.cos(theta),len*Math.sin(theta))
    }
    ctx.closePath();ctx.fillStyle=['#ffde31','#ff8739','#fc4b92','#47efef','#fff05a'][j%5]
    ctx.lineWidth=Math.max(1,scale*.012);ctx.strokeStyle='white';ctx.lineJoin='round';ctx.stroke();ctx.fill();ctx.restore()
  }
  if(age<.24){
    ctx.globalAlpha=1-age/.24;ctx.beginPath();ctx.arc(x,y,scale*(.12+age*2.25),0,Math.PI*2)
    ctx.strokeStyle='#fffbc0';ctx.lineWidth=scale*.045;ctx.stroke()
  }
  ctx.restore()
}
function target(w,h,i){
  let side=i===0?-1:i===3?1:0
  return [w*.5+side*Math.min(.35*w,.39*h),h*(side?.62:i===1?.46:.245)]
}
function paintChoices(ctx,w,h,action,age,flight,own,accepted){
  const list=deck[round].answers
  const unit=Math.min(w/4.7,h*.32)
  const good=action===correct()&&accepted
  const dt=age-impactTime
  const [tx,ty]=target(w,h,action)
  const side=action===0?-1:action===3?1:0
  if(action>=0&&own&&accepted&&!sounded&&dt>=0){
    sounded=true;impactSound(good)
  }
  // The far edge of the track is the vanishing point for all four targets.
  const approach=.66*(1-(1-Math.min(1,flight/.85))**3)+.34*Math.min(1,flight/Math.max(1,config.sec-.8))
  const span=Math.min(w*.236,h*.55)
  let order=[0,1,2,3].filter(i=>i!==action)
  if(action>=0)order.push(action)
  for(const i of order){
    let active=i===action,travel=active?ease(age/impactTime):0
    let outer=i===0||i===3
    let x=w*.5+(i-1.5)*span*(.2+.8*approach)
    let y=h*(.293+approach**2*(outer?.222:.055))
    x+=(tx-x)*travel;y+=(ty-y)*travel
    let width=unit*(.18+.82*approach)
    width+=travel*(unit*.98-width)
    let height=width*.73
    if(active&&good&&dt>=0){starBurst(ctx,tx,ty,dt,unit*1.2,side);continue}
    if(active&&accepted&&!good&&dt>0)x+=Math.sin(dt*49)*unit*.065*Math.max(0,1-dt*3)
    let highlight=stage==='answer'&&i===correct()
    ctx.save();ctx.translate(x,y)
    ctx.globalAlpha=active||highlight||action<0?1:.32
    function plate(offset,color){
      ctx.fillStyle=color;ctx.beginPath()
      ctx.roundRect(-width/2,-height/2+offset,width,height,width*.165);ctx.fill()
    }
    plate(width*.047,'#152151')
    plate(0,highlight?'#64ff90':active&&accepted&&dt>0?'#ff95a4':'#ffffff')
    ctx.fillStyle=tileColors[i];ctx.beginPath()
    ctx.roundRect(-width*.46,height*.034,width*.92,height*.414,width*.11);ctx.fill()
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#161e4d'
    ctx.font='bold '+width*.337+'px Tahoma, sans-serif'
    ctx.fillText(list[i],0,-height*.195,width*.9)
    ctx.font='bold '+width*.212+'px Tahoma, sans-serif'
    ctx.fillText(width<95?arrowsOnly[i]:actions[i],0,height*.238,width*.86)
    ctx.restore()
  }
  if(action>=0&&side&&age<.59){
    ctx.save();ctx.translate(w*.5,0);ctx.scale(side,1)
    ctx.globalAlpha=1-ease((age-.25)/.32)
    let dx=Math.abs(tx-w*.5),y=h*.79
    for(let [color,thick] of [['white',.048],[side>0?'#fb2874':'#1576e5',.026]]){
      ctx.strokeStyle=color;ctx.lineWidth=unit*thick;ctx.lineCap='round';ctx.beginPath()
      ctx.moveTo(-dx*.37,y);ctx.quadraticCurveTo(dx*.28,y,dx*.8,ty+h*.042)
      ctx.lineTo(dx*.61,ty+h*.055);ctx.moveTo(dx*.8,ty+h*.042);ctx.lineTo(dx*.75,ty+h*.107);ctx.stroke()
    }
    ctx.restore()
  }
}
