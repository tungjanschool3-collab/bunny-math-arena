'use strict'
const $=id=>document.getElementById(id), icons=['🐰 บันนี่','🦊 ฟ็อกซ์','🐼 แพนด้า','🐶 ป๊อปปี้'], ops=['＋ บวก','− ลบ','× คูณ','÷ หาร'], actions=['← ซ้าย','↓ นั่ง','↑ โดด','ขวา →'], arrows=['ArrowLeft','ArrowDown','ArrowUp','ArrowRight']
let avatar=0, audio, peer, upstream, host=true, mine=0, room='', members=[], connections=new Map(), config, deck=[], round=-1, mode='home', stage='', until=0, offset=0, voted=false, frame=0, token=0, history=[], picks={}, timeout, musicStep=-1, localChoice=-1
const clean=s=>String(s||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,16)
const myInfo=()=>({name:clean($('nick').value)||icons[avatar].split(' ')[1],avatar})
function node(tag,txt,parent){let n=document.createElement(tag);n.textContent=txt;parent.appendChild(n);return n}
function show(id){mode=id;for(let k of ['home','lobby','arena','result'])$(k).hidden=id!==k;document.body.classList.toggle('playing',id==='arena');$('exit').hidden=id==='home';window.scrollTo(0,0)}
function alertUser(t){$('status').textContent=t}
function soundOn(){if(!audio)audio=new AudioContext();if(audio.state==='suspended')audio.resume();prepareCheer()}
let muted=false
function beep(f,d=.16,v=.07,type='sine',delay=0){if(muted||!audio)return;let o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime+delay;o.type=type;o.frequency.value=f;a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+.008);a.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d+.02)}
$('sound').onclick=()=>{soundOn();muted=!muted;if(cheerGain)cheerGain.gain.value=muted?0:1;if(cheerBuffer instanceof HTMLAudioElement)cheerBuffer.muted=muted;$('sound').textContent=muted?'♫ ปิดเสียง':'♫ เปิดเสียง';beep(680)}
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
$('exit').onclick=$('back').onclick=()=>location.assign(location.pathname)
icons.forEach((x,i)=>{let btn=node('button','',$('avatars'));node('span',x.split(' ')[0],btn);btn.append(x.split(' ')[1]);btn.classList.toggle('sel',!i);btn.onclick=()=>{avatar=i;for(let b of $('avatars').children)b.classList.toggle('sel',btn===b)}})
ops.forEach(x=>{let btn=node('button',x,$('ops'));btn.className='sel';btn.onclick=()=>{btn.classList.toggle('sel');available()}})
function categories(){return Array.from({length:8},(_,i)=>i).filter(i=>(+$('type').value===2||Math.floor(i/4)===+$('type').value)&&$('ops').children[i%4].classList.contains('sel'))}
function available(){let max=categories().length*50;$('available').textContent=max?'สุ่มไม่ซ้ำจาก '+max+' ข้อ • เลือกได้หลายเครื่องหมาย':'เลือกอย่างน้อย 1 เครื่องหมาย';$('count').max=max;if(max&&+$('count').value>max)$('count').value=max}
available();$('type').onchange=available
const friends=node('button','เล่นกับเพื่อนออนไลน์', $('start').parentElement)
friends.type='button'
friends.onclick=()=>{
  if(+$('capacity').value===1)$('capacity').value='2'
  $('capacity').onchange()
  if(!$('start').disabled)$('start').click()
}
$('capacity').onchange=()=>{friends.hidden=+$('capacity').value!==1;$('start').textContent=+$('capacity').value===1?'เริ่มวิ่งคนเดียว ▶':'สร้างห้องออนไลน์ ▶'}
function tab(join){$('setup').hidden=join;$('joining').hidden=!join;$('joinTab').classList.toggle('sel',join);$('createTab').classList.toggle('sel',!join)}
$('joinTab').onclick=()=>tab(true);$('createTab').onclick=()=>tab(false)
if(/^#[0-9]{6}$/.test(location.hash)){tab(true);$('code').value=location.hash.slice(1)}
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function build(){
let pool=shuffle(BANK.map((_,i)=>i).filter(i=>config.cats.includes(BANK[i].category)))
return pool.slice(0,config.count).map(id=>{
let q=BANK[id],d=q.category<4?10:1,n=Math.round(+q.answer*d)
let wrong=shuffle([-1,1,-2,2,-3,3,-4,4].map(k=>k+n).filter(x=>x>0)).slice(0,3)
return {id,answers:shuffle([q.answer,...wrong.map(x=>(x/d).toFixed(d===1?0:1))])}
})}
function broadcast(data){for(let c of connections.values())if(c.open)c.send(data)}
function inviteLink(){
  const url=new URL(location.href)
  url.hash=room
  url.search='?play=7'
  return url.href
}
function drawInvite(){
  const canvas=$('qr')
  const link=inviteLink()
  if(canvas.dataset.link===link)return
  const qr=qrcode(0,'M')
  qr.addData(link)
  qr.make()
  const n=qr.getModuleCount(),scale=8
  canvas.width=canvas.height=(n+8)*scale
  const ctx=canvas.getContext('2d')
  ctx.fillStyle='white'
  ctx.fillRect(0,0,canvas.width,canvas.height)
  ctx.fillStyle='#111735'
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    if(qr.isDark(y,x))ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
  }
  canvas.dataset.link=link
}
function lobby(){
show('lobby');drawInvite();$('room').textContent=room;$('members').replaceChildren()
for(let m of members)node('p',icons[m.avatar]+'　'+m.name+(m.id===mine?' • คุณ':''),$('members'))
$('settings').textContent=config.count+' ข้อ • '+config.sec+' วินาทีต่อข้อ • '+['ทศนิยม','จำนวนนับ','ผสม'][config.type]+' '+[...new Set(config.cats.map(i=>ops[i%4][0]))].join(' ')
$('waiting').textContent=members.length+' / '+config.cap+' คน • '+(host?'เปิดหน้านี้ไว้จนจบเกม':'รอเจ้าของห้องเริ่มเกม')
$('launch').hidden=!host;$('launch').disabled=members.length!==config.cap
}
function tellLobby(){broadcast({kind:'lobby',members,config});lobby()}
$('copy').onclick=async()=>{let url=inviteLink();try{await navigator.clipboard.writeText(url);$('copy').textContent='คัดลอกแล้ว ✓'}catch{prompt('คัดลอกลิงก์นี้',url)}}
function fail(reason){
clearTimeout(timeout);token++;let old=peer;peer=null;old?.destroy();connections.clear();members=[];mine=0;upstream=null;show('home');alertUser(reason);$('start').disabled=$('join').disabled=false
}
function network(create){
host=create;let id='bma-th-v6-'+room.toLowerCase()
$('start').disabled=$('join').disabled=true;alertUser('กำลังเชื่อมต่อ…')
const p=peer=new Peer(create?id:undefined,{debug:0})
timeout=setTimeout(()=>{if(peer===p)fail('เชื่อมต่อไม่ได้ โปรดลองห้องใหม่หรือตรวจเครือข่าย')},20000)
p.on('error',e=>{if(p!==peer)return;if(mode==='home')fail(e.type==='peer-unavailable'?'ไม่พบห้อง ตรวจรหัสอีกครั้ง':'เชื่อมต่อไม่ได้ ลองใหม่อีกครั้ง')})
p.on('disconnected',()=>{if(peer===p&&!p.destroyed)setTimeout(()=>{if(peer===p&&p.disconnected)p.reconnect()},1500)})
p.on('open',()=>{
if(peer!==p||mode!=='home')return
if(create){clearTimeout(timeout);lobby();return}
const c=upstream=p.connect(id,{reliable:true,serialization:'json'})
c.on('open',()=>c.send({kind:'hello',info:myInfo(),at:Date.now()}))
c.on('data',m=>{
if(peer!==p||!m)return
if(m.kind==='reject'){fail('ห้องเต็มหรือเกมเริ่มแล้ว');return}
if(m.kind==='welcome'){mine=m.id;offset=m.now-(m.at+Date.now())/2;clearTimeout(timeout);alertUser('')}
if(m.kind==='lobby'){members=m.members;config=m.config;lobby()}
if(m.kind==='begin'){deck=m.deck;members=m.members;begin()}
if(m.kind==='readyList'&&stage==='practice')for(let id of m.ids)readyIds.add(id)
if(m.kind==='dodge')receiveDodge(m.id,m)
if(m.kind==='ack'&&m.round===round)confirmed=true
if(m.kind==='clockReply')sampleClock(m)
if(m.kind==='startAt')scheduleRace(m.at)
if(m.kind==='phase')apply(m)
if(m.kind==='end')finish(m.members)
if(m.kind==='left'){members=m.members;if(mode==='arena')tags()}
})
c.on('close',()=>{if(peer===p&&mode!=='result')fail('เจ้าของห้องออกจากเกมแล้ว')})
})
p.on('connection',c=>{
if(!create){c.close();return}
let key
c.on('data',m=>{
if(!m||peer!==p)return
if(m.kind==='hello'&&key===undefined){
if(mode!=='lobby'||members.length>=config.cap){c.send({kind:'reject'});setTimeout(()=>c.close(),350);return}
key=[1,2,3].find(i=>!connections.has(i));connections.set(key,c)
let k=m.info?.avatar
members.push({id:key,name:clean(m.info?.name)||'เพื่อน',avatar:Number.isInteger(k)&&k>=0&&k<4?k:0,score:0})
c.send({kind:'welcome',id:key,now:Date.now(),at:m.at});tellLobby()
}else if(key!==undefined&&m.kind==='clock'){
  c.send({kind:'clockReply',sent:m.sent,now:Date.now()})
}else if(key!==undefined&&m.kind==='ready')markReady(key)
else if(key!==undefined&&m.kind==='dodge')receiveDodge(key,m)
else if(key!==undefined&&m.kind==='answer'&&m.round===round){accept(key,m.choice);if(picks[key]===m.choice)c.send({kind:'ack',round})}
})
c.on('close',()=>{if(peer!==p||!connections.delete(key))return
if(mode==='lobby'){members=members.filter(m=>m.id!==key);tellLobby()}else{let a=members.find(m=>m.id===key);if(a)a.left=true;broadcast({kind:'left',members});tags();if(stage==='practice'&&readyIds.has(0))markReady(0)}
})
})
}
$('start').onclick=()=>{
soundOn();let count=+$('count').value,cats=categories()
if(!cats.length||!Number.isInteger(count)||count<1||count>cats.length*50){alertUser('กรอกจำนวน 1 ถึง '+cats.length*50+' ข้อ และเลือกเครื่องหมาย');return}
host=true;mine=0;offset=0;config={cap:+$('capacity').value,count,cats,type:+$('type').value,sec:+$('seconds').value}
members=[{id:0,...myInfo(),score:0}]
if(config.cap===1)launch()
else{room=String(crypto.getRandomValues(new Uint32Array(1))[0]%1000000).padStart(6,'0');network(true)}
}
$('join').onclick=()=>{soundOn();room=$('code').value.toUpperCase().trim();if(!/^[0-9]{6}$/.test(room))return alertUser('กรอกเลขห้อง 6 หลัก');network(false)}
$('launch').onclick=()=>{if(host&&members.length===config.cap)launch()}
function launch(){
soundOn();members.forEach(m=>m.score=0);deck=build()
broadcast({kind:'begin',deck,members});begin()

}
function begin(){
show('arena');stage='';history=[];round=-1;token++;picks={};localChoice=-1
$('screens').replaceChildren();$('screens').className='n'+members.length
for(let m of [...members].sort((a,b)=>(b.id===mine)-(a.id===mine))){
let box=node('div','',$('screens'));box.className='screen'+(m.id===mine?' me':'')
let canvas=node('canvas','',box);canvas.id='canvas'+m.id
node('div','',box).className='tag';node('div','',box).className='pick'
}tags();startLesson()
raceStart=0
if(!host)syncClock(token)
}
function tags(){for(let m of members){
let el=$('canvas'+m.id)?.parentElement;if(!el)continue
el.querySelector('.tag').textContent=(m.id===mine?'★ คุณ • ':'')+m.name+'　'+m.score+' ⭐'+(m.left?' • ออกแล้ว':'')
let c=stage==='answer'?picks[m.id]:stage==='question'&&m.id===mine?localChoice:-1
el.querySelector('.pick').textContent=c>=0?(stage==='answer'?(c===correct()?'✓ ':'✗ '):'')+actions[c]+' '+deck[round].answers[c]:''
}}
function correct(){let d=deck[round];return d.answers.indexOf(BANK[d.id].answer)}
let raceStart=0, clockSamples=[]
function syncClock(ticket){
  clockSamples=[]
  function probe(){
    if(ticket!==token||stage!=='practice'||raceStart||!upstream?.open)return
    upstream.send({kind:'clock',sent:Date.now()})
    setTimeout(probe,700)
  }
  probe()
}
function sampleClock({sent,now}){
  if(stage!=='practice'||raceStart)return
  const received=Date.now()
  clockSamples.push({delay:received-sent,delta:now-(sent+received)/2})
  if(clockSamples.length>15)clockSamples.shift()
  // Median offset of the five fastest round trips limits queueing noise.
  const best=clockSamples.slice().sort((a,b)=>a.delay-b.delay).slice(0,5)
  best.sort((a,b)=>a.delta-b.delta)
  offset=best[Math.floor(best.length/2)].delta
}
function scheduleRace(at){
  if(stage!=='practice'||raceStart)return
  raceStart=at+3000
  const ticket=token
  function atTime(deadline,fn){
    function check(){
      if(ticket!==token||mode!=='arena')return
      const wait=deadline-Date.now()-offset
      if(wait>0)setTimeout(check,Math.ceil(wait))
      else fn()
    }
    check()
  }
  atTime(at,()=>{
    if(stage!=='practice')return
    apply({name:'countdown',until:at+4000,round:-1,members,picks:{}})
    atTime(at+4000,()=>{
      if(stage!=='countdown')return
      if(host)phase('question',config.sec,at+4000)
      else apply({name:'question',until:at+4000+config.sec*1000,round:0,members,picks:{}})
    })
  })
}
function phase(name,duration,start=Date.now()){
if(name==='question'){round++;picks={}}
if(name==='answer')for(let m of members)if(picks[m.id]===correct())m.score++
let msg={kind:'phase',name,until:start+duration*1000,round,members,picks:name==='answer'?picks:{}}
// Both peers already have the deck and first question deadline.
if(name!=='question'||round!==0)broadcast(msg)
apply(msg)
let k=token
setTimeout(()=>{
if(k!==token||mode!=='arena')return

if(name==='question')phase('answer',1.5)
if(name==='obstacle')phase('question',config.sec)
if(name==='answer'){if(round+1<deck.length)phase('obstacle',gapSeconds);else phase('finish',6)}
if(name==='finish'){broadcast({kind:'end',members});finish(members)}
},Math.max(0,msg.until-Date.now()))
}
function apply(msg){
if(stage==='practice')endLesson();stage=msg.name;round=msg.round;until=msg.until;members=msg.members;if(!host)picks=msg.picks
musicStep=-1
let d=deck[round],q=d&&BANK[d.id]
$('round').textContent=round<0?'เตรียมตัว':'ข้อ '+(round+1)+' / '+deck.length
$('equation').textContent=q?q.text+' = '+(stage==='answer'?q.answer:'?'):'พร้อมไหม?'
if(stage==='question'){localChoice=-1;voted=false;confirmed=false;sounded=false;pressedAt=0}
if(stage==='answer'){revealAt=performance.now()/1000;confirmed=picks[mine]!==undefined;history.push({q,choice:d.answers[picks[mine]]});if(!confirmed)beep(165,.3)}
$('keys').hidden=stage==='finish'
if(stage==='finish'){$('equation').textContent='🏁 วิ่งเข้าเส้นชัย!';celebrate()}
for(let [i,b] of [...$('keys').children].entries()){
b.className=stage==='answer'?(i===correct()?'correct':i===localChoice?'wrong':''):''
b.querySelector('b').textContent=stage==='answer'?d.answers[i]:'·'
}
gapSetup();tags();update()
}
function accept(id,choice){if(stage==='question'&&Date.now()>=until-config.sec*1000+750&&Date.now()<until&&Number.isInteger(choice)&&choice>=0&&choice<4&&picks[id]===undefined)picks[id]=choice}
function choose(i){
if(mode==='arena'&&stage==='obstacle'){doDodge(i);return}
if(mode==='arena'&&stage==='practice'){tryMove(i);return}
if(mode!=='arena'||stage!=='question'||voted||remaining()>config.sec-.8||remaining()<=0)return
if(host){accept(0,i);if(picks[0]!==i)return}else upstream.send({kind:'answer',choice:i,round})
pressedAt=performance.now()/1000;confirmed=host;motionSound(i);voted=true;localChoice=i;$('keys').children[i].className='picked';tags()
}
actions.forEach((x,i)=>{let b=node('button',x,$('keys'));node('b','·',b);b.onclick=()=>choose(i)})
addEventListener('keydown',e=>{let i=arrows.indexOf(e.key);if(i>=0&&mode==='arena'){e.preventDefault();if(!e.repeat)choose(i)}})
function remaining(){return Math.max(0,(until-Date.now()-offset)/1000)}
let beatIndex=-1,beatStage=''
function update(){
if(['question','answer','obstacle'].includes(stage)){
  const duration=stage==='question'?config.sec:stage==='answer'?1.5:gapSeconds
  const b=Math.max(0,Math.floor((duration-remaining())*2))
  if(beatStage!==stage||beatIndex!==b){
    beatStage=stage;beatIndex=b
    rhythm(round*(config.sec*2+9)+(stage==='question'?0:config.sec*2+(stage==='answer'?0:3))+b)
  }
}
if(stage==='obstacle'){dodgeBeat(gapTime());return}
if(stage==='practice'){lessonFrame();return}
let r=remaining(),len=stage==='question'?config.sec:stage==='countdown'?4:stage==='finish'?6:1.5,elapsed=Math.max(0,len-r)
$('meter').firstChild.style.width=Math.min(100,r/len*100)+'%'
$('timer').textContent=stage==='question'?Math.ceil(r)+' วิ':''
let status=stage==='countdown'?(['3','2','1','GO!'][Math.min(3,Math.floor(elapsed))]):stage==='question'?(elapsed<.8?'คิดคำตอบ':voted?(sounded?(localChoice===correct()?'ถูกต้อง! ⭐':'ยังไม่ถูก • รอดูเฉลย'):'ส่งคำตอบแล้ว'):'กดท่าที่ตรงกับคำตอบ'):stage==='answer'?(picks[mine]===correct()?'ถูกต้อง! +1 ⭐':picks[mine]===undefined?'หมดเวลา':'ลองใหม่ข้อหน้า')+'　'+actions[correct()]:elapsed<2?'อีกนิดเดียว!':'เย้! เก่งมาก'
if(stage==='finish'&&elapsed>=2)$('equation').textContent='🏁 เข้าเส้นชัยแล้ว!'
if(stage==='countdown')$('equation').textContent=status
if($('notice').textContent!==status)$('notice').textContent=status
if(stage==='question'&&elapsed>=.8&&$('keys').firstChild.lastChild.textContent==='·'){
for(let [i,b] of [...$('keys').children].entries())b.lastChild.textContent=deck[round].answers[i]
}
let beat=Math.floor(elapsed*2)
if(beat!==musicStep){musicStep=beat
if(stage==='countdown'&&beat%2===0)beep(beat===6?990:660,.22)

}
}
function finish(list){
stage='end';show('result');$('scores').replaceChildren();$('review').replaceChildren()
for(let [i,m] of [...list].sort((a,b)=>b.score-a.score).entries())node('p',(i===0?'🏆 ':'')+icons[m.avatar]+' • '+m.name+(m.id===mine?' (คุณ)':'')+'　'+m.score+' / '+deck.length,$('scores'))
history.forEach(({q,choice},i)=>{let row=node('div','',$('review'));node('strong',(i+1)+'. '+q.text+' = '+q.answer,row);node('span',choice===q.answer?'✓ ถูกต้อง':choice?'ตอบ '+choice:'ไม่ได้ตอบ',row);if(choice!==q.answer)row.className='bad'})
$('again').hidden=!host;$('again').textContent=config.cap===1?'สุ่มชุดใหม่ ▶':'กลับห้องเดิม'
}
$('again').onclick=()=>{if(config.cap===1)launch();else{members=members.filter(m=>!m.left&&(!m.id||connections.has(m.id)));tellLobby()}}
const tracks=new Map(),hero=node('canvas','',$('hero'))
let renderer
try{renderer=new THREE.WebGLRenderer({antialias:true})}catch{}
let size=0
function paint(canvas,kind,action,t,preview=false,own=false,id=mine){
let gate=!preview&&stage==="obstacle"?hurdlePose(id):null
let ctx=canvas.getContext('2d'),multi=mode==='arena'&&members.length>1
let ratio=canvas.clientWidth/Math.max(1,canvas.clientHeight)
let h=multi?360:540,w=Math.round(h*Math.min(5,Math.max(.35,ratio)))
if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
let training=!preview&&stage==='practice',end=!preview&&stage==='finish'?6-remaining():-1
const raceTime=preview?t:Math.max(0,(Date.now()+offset-raceStart)/1000)
let run=raceTime*6.28+(preview?0:Math.PI/2)
let age=action<0?0:Math.max(0,t-(own?pressedAt:revealAt))
if(training){action=drills[lesson]??-1;age=matched!==null?t-matched:(t-started)%2.25;run=1.57}
let flight=preview?-1:stage==='answer'?config.sec-.8:config.sec-remaining()-.8
if(renderer){
if(!tracks.has(kind))tracks.set(kind,makeTrack(kind))
let {sc,cam,root,body,head,limbs,parts}=tracks.get(kind)
cam.aspect=w/h;cam.fov=cam.aspect<1?58:48;cam.updateProjectionMatrix();cam.updateMatrixWorld()
let salute=preview,power=action<0?0:ease(age/impactTime)*(1-ease((age-.55)/.33))
let side=action===0?-1:action===3?1:0,sit=action===1?power:0,lift=action===2?Math.max(0,1-((age-.34)/.34)**2)*1.16:salute?Math.abs(Math.sin(t*4))*.21:0
let duck=gate&&!gate.jump?gate.power:0
if(gate?.jump)lift=gate.power*.96
body.rotation.order='YXZ';body.rotation.y=salute?Math.sin(t)*.26:Math.PI-side*power*1.05;body.rotation.x=.08+.35*sit+.70*duck;body.rotation.z=.05*Math.sin(run)+side*.17*power
body.scale.set(.88,.88-sit*.28-.33*duck,.88);body.position.y=.11+lift-.14*sit+.08*Math.sin(run)**2-.035*duck;head.rotation.y=side*power*.32
for(let {s,leg,arm,ear} of limbs){
arm.children[1].scale.x=arm.children[1].scale.z=.215+(side===s?.07*power:0)
leg.rotation.x=s*Math.cos(run)*.82*(1-sit);leg.rotation.z=s*sit*1.23;leg.position.x=s*(.19+.22*sit)
if(gate)leg.rotation.x=leg.rotation.x*(1-gate.power)-.7*gate.power
ear.rotation.x=(kind===3?1.35:0)+.81*duck
ear.rotation.z=s*(-.21+.13*Math.sin(run*2))
let v=new THREE.Vector3(0,-.46,0).applyEuler(new THREE.Euler(-s*.86*Math.cos(run),0,s*(.43+lift*1.72)))
if(sit)v.set(s*.46,.05,.2)
if(salute)v.set(s*.38,.29+.17*Math.sin(run),.12)
if(side===s&&power>0){
let [x,y]=target(w,h,action)
let ray=new THREE.Vector3((x/w-.5)*1.56,1-2*y/h,.5).unproject(cam).sub(cam.position)
let goal=cam.position.clone().addScaledVector(ray,-5.52/ray.z)
v.lerp(body.worldToLocal(goal).sub(arm.position),power)
}
arm.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),v.clone().normalize());arm.scale.y=v.length()/.46
arm.children[1].scale.y=.237/arm.scale.y;arm.children[2].scale.y=.07/arm.scale.y
}
let distance=training?0:end<0?raceTime*3:Math.min(end,2.48)*5
parts.forEach((a,j)=>a.position.z=6-((j*3+480-(distance%48))%48))
finishScene(tracks.get(kind),end,w,h);moveGate(tracks.get(kind),gate)
if(size!==w+10000*h){renderer.setSize(w,h,false);size=w+10000*h}
renderer.render(sc,cam);ctx.drawImage(renderer.domElement,0,0)
}else{
ctx.fillStyle='#7267cb';ctx.fillRect(0,0,w,h);ctx.font=h*.33+'px sans-serif';ctx.textAlign='center';ctx.fillText(icons[kind].split(' ')[0],w/2,h*.63)
}
ctx.textAlign='center'
if(!preview&&flight>=0&&(stage==='question'||stage==='answer')){
paintChoices(ctx,w,h,action,age,flight,own,!own||confirmed)
}
if(gate)obstacleFeedback(ctx,w,h,gate)
if(training)lessonHint(ctx,w,h,age)
if(end>=2)confetti(ctx,w,h,end-2)
}
function animate(time){
requestAnimationFrame(animate);if(time-frame<(members.length>=3?52:33))return;frame=time
if(mode==='home')paint(hero,avatar,-1,time/1000,true)
else if(mode==='arena'&&stage){
update()
for(let m of members){if(stage==='practice'&&m.id!==mine)continue;let act=stage==='answer'?picks[m.id]:stage==='question'&&m.id===mine?localChoice:-1;paint($('canvas'+m.id),m.avatar,act??-1,time/1000,false,m.id===mine,m.id)}
}}
requestAnimationFrame(animate)
