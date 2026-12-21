'use strict'
// Six beats at 120 BPM. The first three beats count in, the last three cover the move.
const gapSeconds=3, cueAt=1.5, crossing=2.30, latest=2.15
let moves=new Map(), warning='', warningUntil=0, outcomePlayed=false
const jumpRound=()=>round%2===0
const requiredKey=()=>jumpRound()?2:1
const gapTime=()=>Math.max(0,gapSeconds-remaining())
function gapSetup(){
  moves.clear();warning='';warningUntil=0;outcomePlayed=false;dodgeBeat.played=false
  const active=stage==='obstacle'
  $('keys').classList.toggle('obstacle',active)
  for(const [i,b] of [...$('keys').children].entries()){
    b.hidden=active&&(i===0||i===3)
    b.firstChild.nodeValue=active?(i===1?'↓ ก้มหลบ':'↑ กระโดด'):actions[i]
    if(active)b.lastChild.textContent=arrowsOnly[i]
  }
  if(active){
    $('round').textContent='ก่อนข้อ '+(round+2)
    $('equation').textContent=jumpRound()?'↑ กระโดดข้ามแถบส้ม':'↓ ก้มลอดคานแดง'
    $('equation').className=jumpRound()?'orange':'red'
    $('keys').children[requiredKey()].className='picked'
  }else $('equation').className=''
}
function doDodge(i){
  const now=gapTime()
  if(moves.has(mine)||now>latest)return
  if(i!==requiredKey()||now<.95){
    warning=i!==requiredKey()?(jumpRound()?'กด ↑ เพื่อกระโดด':'กด ↓ เพื่อก้มหลบ'):'รอจังหวะก่อน'
    warningUntil=Math.min(now+.42,latest);beep(192,.11,.04);return
  }
  const at=Math.max(cueAt,now)
  moves.set(mine,at)
  const msg={kind:'dodge',round,at}
  if(host)broadcast({...msg,id:mine})
  else if(upstream?.open)upstream.send(msg)
}
function receiveDodge(id,msg){
  if(stage!=='obstacle'||msg.round!==round||!Number.isFinite(msg.at)||moves.has(id))return
  if(msg.at<cueAt||msg.at>latest||gapTime()>crossing+.3)return
  moves.set(id,msg.at)
  if(host)broadcast({kind:'dodge',id,round,at:msg.at})
}
function dodgeBeat(elapsed){
  const jump=jumpRound(),start=moves.get(mine),ok=start!==undefined
  const cta=jump?'↑ กระโดด!':'↓ ก้มหลบ!'
  let beat=Math.floor(elapsed*2),result=elapsed>=crossing
  if(beat!==musicStep){
    musicStep=beat
    if(beat<3)beep(jump?523+beat*132:780-beat*120,.16,.075)
    if(beat===3)beep(jump?1047:330,.26,.115,'triangle')
  }
  if(ok&&elapsed>=start&&!outcomePlayed){outcomePlayed=true;motionSound(requiredKey())}
  if(result&&!dodgeBeat.played){
    dodgeBeat.played=true
    if(ok){beep(988,.2,.08);beep(1318,.32,.07,'sine',.10)}
    else beep(115,.29,.08,'triangle')
  }
  $('timer').textContent=elapsed<cueAt?String(3-beat):result?(ok?'✓':'•'):ok?'✓':elapsed<=latest?'กด!':''
  $('notice').textContent=result?(ok?'ผ่านแล้ว! ✨':'ลองใหม่รอบหน้า • ไม่เสียคะแนน'):
    ok?(elapsed<start?'พร้อมแล้ว':cta):elapsed<warningUntil?warning:
    elapsed<cueAt?'เตรียมตัว　'+(3-beat):elapsed<=latest?'กดตอนนี้　'+cta:''
  $('keys').children[requiredKey()].className=result?(ok?'correct':'wrong'):'picked'
  $('meter').firstChild.style.width=(100*Math.min(1,elapsed/crossing))+'%'
}
function hurdlePose(id){
  let s=gapTime(),at=moves.get(id),ok=at!==undefined
  // A late jump has a shorter arc so that the feet still clear the rail.
  let power=ok?ease((s-at)/Math.min(.34,crossing-at))*(1-ease((s-2.43)/.36)):0
  if(ok&&jumpRound()){
    const u=(s-at)/(2.76-at)
    power=Math.max(0,4*u*(1-u))
  }
  return {s,ok,jump:jumpRound(),power}
}
function moveGate(track,pose){
  let {bar,hurdle}=track
  bar.visible=!!pose&&!pose.jump&&pose.s<2.82
  hurdle.visible=!!pose&&pose.jump&&pose.s<2.82
  if(pose){
    bar.position.z=hurdle.position.z=1.65+(pose.s-crossing)*12
    if(!pose.ok&&pose.s>=crossing){bar.visible=false;hurdle.visible=false}
  }
}
function obstacleFeedback(ctx,w,h,pose){
  let {s,jump,ok}=pose
  if(!renderer&&s<crossing){
    const scale=1/(1+(crossing-s)*3)
    ctx.fillStyle=jump?'#ffae20':'#fa2753'
    ctx.fillRect(w*(1-scale)*.5,h*(.32+scale*(jump?.52:.24)),w*scale,h*.07*scale)
  }
  if(s<crossing){
    let r=Math.min(w*.115,h*.13)*(1-.34*pose.power)
    ctx.save();ctx.translate(w*.5,h*.22)
    ctx.fillStyle=jump?'#ffbd32':'#d92451'
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill()
    ctx.strokeStyle='white';ctx.lineWidth=3;ctx.stroke()
    ctx.fillStyle=jump?'#152151':'white';ctx.font='bold '+r*1.33+'px Tahoma'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(jump?'↑':'↓',0,0)
    ctx.restore()
  }else if(ok)starBurst(ctx,w*.5,h*.44,s-crossing,Math.min(w,h)*.36,0)
  else{
    ctx.save();ctx.fillStyle='rgba(255,66,90,'+Math.max(0,.26-(s-crossing))+')'
    ctx.fillRect(0,0,w,h);ctx.restore()
  }
}
function rhythm(beat){
  if(muted||!audio)return
  let bass=[131,165,196,220,196,165,147,175][beat%8]
  beep(bass,.36,.06,'triangle');beep(beat%2?523:659,.15,.024,'sine',.24)
  let kick=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime
  kick.frequency.setValueAtTime(145,now);kick.frequency.exponentialRampToValueAtTime(48,now+.085)
  gain.gain.setValueAtTime(.145,now);gain.gain.exponentialRampToValueAtTime(.0001,now+.235)
  kick.connect(gain);gain.connect(audio.destination);kick.start(now);kick.stop(now+.24)
  if(beat%2)beep(264,.1,.032,'triangle')
}
