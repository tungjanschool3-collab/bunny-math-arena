'use strict'
const drills=[0,3,1,2]
const poses=['มือขวาชกไปซ้าย','ย่อตัวนั่งลง','กระโดดขึ้น','มือซ้ายชกไปขวา']
const readyIds=new Set()
let lesson,started,matched,retryUntil,cheerSource,cheerGain,cheerBuffer
const clockSec=()=>performance.now()/1000
function prepareCheer(){
  if(cheerBuffer)return
  if(location.protocol==='file:'){
    cheerBuffer=new Audio('cheer.mp3')
    cheerBuffer.preload='auto'
    return
  }
  cheerBuffer=fetch('cheer.mp3').then(r=>r.arrayBuffer()).then(bytes=>audio.decodeAudioData(bytes)).catch(()=>null)
}
async function celebrate(){
  const ticket=token,buffer=await cheerBuffer
  if(stage!=='finish'||token!==ticket)return
  if(buffer instanceof HTMLAudioElement){
    buffer.currentTime=0
    buffer.muted=muted
    buffer.play().catch(()=>beep(1047,.5))
    return
  }
  if(!buffer){[523,659,784,1047].forEach((f,i)=>beep(f,.6,.11,'triangle',i*.17));return}
  cheerSource=audio.createBufferSource()
  cheerGain=audio.createGain()
  cheerGain.gain.value=muted?0:1
  cheerSource.buffer=buffer
  cheerSource.connect(cheerGain);cheerGain.connect(audio.destination)
  const from=Math.max(0,6-remaining())
  if(from<buffer.duration)cheerSource.start(0,from)
}
function runNow(){
  if(mode!=='arena'||stage!=='practice'||lesson!==4||$('runNow').hidden)return
  $('runNow').hidden=true
  $('equation').textContent='พร้อมวิ่งแล้ว!'
  if(host)markReady(mine)
  else upstream.send({kind:'ready'})
}
document.getElementById('runNow').onclick=runNow
addEventListener('keydown',e=>{
  if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.code==='KeyS'||e.key.toLowerCase()==='s'))runNow()
})
function startLesson(){
  $('runNow').hidden=true
  stage='practice';lesson=0;readyIds.clear()
  $('screens').classList.add('training')
  $('keys').hidden=false
  $('timer').textContent='ซ้อม'
  $('equation').style.fontSize='clamp(17px, min(4.5vw,4.5vh),40px)'
  nextDemo()
}
function nextDemo(){
  started=clockSec();matched=null;retryUntil=0
  const choice=drills[lesson]
  $('round').textContent='ท่า '+(lesson+1)+' / 4'
  $('equation').textContent=poses[choice]
  $('meter').firstChild.style.width=lesson*25+'%'
  for(const [i,b] of [...$('keys').children].entries()){
    b.className=i===choice?'picked':''
    b.style.opacity=i===choice?'1':'.53'
    b.lastChild.textContent=arrowsOnly[i]
  }
  motionSound(choice)
}
function tryMove(i){
  const now=clockSec()
  if(lesson>=4||matched!==null||now-started<1)return
  if(i!==drills[lesson]){
    retryUntil=now+.85;beep(180,.18);return
  }
  matched=now;retryUntil=0;motionSound(i)
  beep(880,.23,.09,'sine',.34);beep(1175,.27,.08,'sine',.46)
  $('keys').children[i].className='correct'
  $('meter').firstChild.style.width=(lesson+1)*25+'%'
}
function markReady(id){
  if(!host||stage!=='practice')return
  readyIds.add(id)
  let online=members.filter(m=>!m.left)
  broadcast({kind:'readyList',ids:[...readyIds]})
  if(!raceStart&&online.every(m=>readyIds.has(m.id))){
    const at=Date.now()+(online.length>1?1000:0)
    broadcast({kind:'startAt',at})
    scheduleRace(at)
  }
}
function endLesson(){
  $('runNow').hidden=true
  $('screens').classList.remove('training')
  $('equation').style.fontSize=''
  for(const b of $('keys').children)b.style.opacity=''
}
function lessonFrame(){
  let now=clockSec(),age=now-started
  if(lesson===4){
    if(!$('runNow').hidden)return
    let pending=members.filter(m=>!m.left&&!readyIds.has(m.id))
    $('notice').textContent=pending.length?'รอเพื่อนอีก '+pending.length+' คน':'เตรียมออกตัว'
    return
  }
  if(matched!==null&&now-matched>=1.05){
    lesson++
    if(lesson===4){
      $('equation').textContent='ซ้อมครบแล้ว!'
      $('keys').hidden=true
      $('notice').textContent='กด S หรือแตะปุ่มเพื่อเริ่มวิ่ง'
      $('runNow').hidden=false
      return
    }
    nextDemo();age=0
  }
  let label=matched!==null?'✓ ทำได้แล้ว!':age<1?'ดูตัวอย่างก่อน':now<retryUntil?'ลองใหม่ กด ': 'ตาคุณ • กด '
  if(matched===null&&age>=1)label+=actions[drills[lesson]]
  if($('notice').textContent!==label)$('notice').textContent=label
}
function lessonHint(ctx,w,h,age){
  if(lesson>=4)return
  let action=drills[lesson],side=action===0?-1:action===3?1:0
  let scale=Math.min(w*.19,h*.19)
  ctx.save()
  ctx.translate(w*.5,h*.23)
  ctx.fillStyle=tileColors[action];ctx.strokeStyle='#192650';ctx.lineWidth=scale*.042
  ctx.beginPath();ctx.arc(0,0,scale*.5,0,Math.PI*2);ctx.fill();ctx.stroke()
  ctx.fillStyle='#172352';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold '+scale*.7+'px Tahoma';ctx.fillText(arrowsOnly[action],0,0)
  ctx.restore()
  if(side&&age<.91){
    ctx.save();ctx.translate(w*.5,0);ctx.scale(side,1)
    const x=Math.min(.35*w,.39*h)
    for(let color of ['white',side===1?'#f42b83':'#196fee']){
      ctx.strokeStyle=color;ctx.lineWidth=scale*(color==='white'?.105:.06);ctx.lineCap='round'
      ctx.beginPath();ctx.moveTo(-x*.46,h*.81);ctx.quadraticCurveTo(x*.23,h*.8,x*.76,h*.646)
      ctx.lineTo(x*.56,h*.648);ctx.moveTo(x*.76,h*.646);ctx.lineTo(x*.68,h*.71);ctx.stroke()
    }
    ctx.restore()
  }
  if(matched!==null&&age>.34)starBurst(ctx,w*.5,h*.23,age-.34,scale,0)
}
function finishScene(track,end,w,h){
  const {finish,crowd,fans,body,limbs}=track
  finish.visible=crowd.visible=end>=0
  if(end<0)return
  finish.position.z=1.2+(end-2)*6
  crowd.position.z=Math.min(0,(end-2.36)*5)
  crowd.scale.x=Math.min(1,Math.max(.47,w/h*.82))
  for(let {p,hands,j} of fans){
    p.position.y=.11*Math.abs(Math.sin(end*7+j))
    hands.forEach((arm,k)=>{
      arm.rotation.x=-.27
      arm.rotation.y=(k?-1:1)*(.04+.47*Math.abs(Math.cos(10*end+j)))
    })
  }
  if(end>2.22){
    const a=ease((end-2.22)/.65)
    body.rotation.y=Math.PI*(1-a)
    body.position.y+=a*.32*Math.abs(Math.sin(5*end))
    for(let {s,arm,leg} of limbs){
      arm.rotation.set(0,0,s*(2.24+.28*Math.cos(end*10)));leg.rotation.x=0
    }
  }
}
function confetti(ctx,w,h,age){
  if(age<0)return
  for(let j=0;j<78;j++){
    const x=(j*.618%1)*w+12*Math.sin(age*3+j),y=((age*(.35+j%6*.054)+j*.376)%1.2-.16)*h
    ctx.save();ctx.translate(x,y);ctx.rotate(age*4+j);ctx.fillStyle=tileColors[j%4]
    ctx.fillRect(-h*.005,-h*.012,h*.01,h*.024);ctx.restore()
  }
}
