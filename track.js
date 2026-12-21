function makeTrack(kind){
const T=THREE,sc=new T.Scene(),cam=new T.PerspectiveCamera(48,16/9,.1,95)
cam.position.set(0,3.25,7);cam.lookAt(0,1.88,0)
const fur=[0xfff9ec,0xffb249,0xa683f4,0x95e3ff][kind],shirt=[0x04c6ce,0x167aff,0xffc325,0xf73694][kind]
sc.background=new T.Color(0x65dcff);sc.fog=new T.Fog(0xb2faff,11,53)
sc.add(new T.HemisphereLight(0xfffaff,0xffdadf,2));let sun=new T.DirectionalLight(0xfff5df,2);sun.position.set(-4,8,5);sc.add(sun)
const group=(p,x=0,y=0,z=0)=>{let o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
let ball=new T.SphereGeometry(1,14,10),cube=new T.BoxGeometry(),mats={}
function obj(p,col,x,y,z,a,b,d,geo=ball){let mat=mats[col]??=new T.MeshStandardMaterial({color:col,roughness:.6});let o=new T.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(a,b,d);p.add(o);return o}
let box=(...a)=>obj(...a,cube),white=0xfff9ec,ink=0x281746,rose=0xff347b,blue=0x2869ff,yellow=0xffbc0d
box(sc,0x54dd94,0,-.23,-20,140,.3,90);box(sc,0x8053dd,0,-.08,-20,9,.16,65)
for(let s of [-1,1]){
box(sc,0xff68ac,s*4.55,.01,-20,.34,.2,65);box(sc,white,s*4.3,.02,-20,.08,.04,65)
for(let j=0;j<7;j++){obj(sc,j%2?0x21baad:0x6dd984,s*(11+j%3*6),0,-8-j*6,6,4+j%4,7)
for(let k=-1;k<=1;k++)obj(sc,white,s*(7+j*4+k*1.8),6+j%3*2,-23-j*3,2.6,k?1.2:2,1.6)}}
let parts=[]
for(let j=0;j<16;j++){
let a=group(sc);parts.push(a)
for(let s of [-1,1]){
box(a,0xffefc7,s*1.5,.016,0,.105,.025,1.55)
box(a,white,s*4.55,.125,0,.33,.06,1.35)
if(j%2==0){let tree=group(a,s*(5.9+j%3),0,0)
obj(tree,0xa35969,0,.85,0,.22,1,.22);obj(tree,[0xff86c6,0x10cba5,0xffcb35][j%3],0,2.2,0,1,1.55,1)}
else{obj(a,yellow,s*5,.6,0,.44,.44,.44);obj(a,white,s*5,1.15,0,.18,.18,.18)}}}
let root=group(sc,0,0,1.65),body=group(root),head=group(body,0,1.14,0)
obj(root,0x51329b,0,.012,0,.86,.035,.41)
obj(body,shirt,0,.53,0,.4,.46,.34);obj(body,yellow,0,.56,.32,.16,.16,.045)
obj(head,fur,0,0,0,.61,.5,.48);obj(head,rose,0,.267,0,.561,.105,.45)
body.rotation.y=Math.PI;body.scale.setScalar(.82)
obj(body,fur,0,.35,-.39,.18,.18,.17)
obj(head,rose,0,.26,-.478,.105,.105,.085)
for(let s of [-1,1]){obj(head,rose,s*.144,.26,-.463,.116,.131,.067).rotation.z=s*.32;obj(head,rose,s*.09,.13,-.49,.048,.122,.027).rotation.z=-s*.35}
let bar=group(sc)
box(bar,0xff174f,0,1.53,0,8.8,.34,.22)
for(let j=-7;j<=7;j++)box(bar,white,j*.58,1.53,.118,.18,.33,.022).rotation.z=-.38
for(let s of [-1,1])box(bar,0xff3763,4.26*s,.72,0,.16,1.6,.16)
let hurdle=group(sc)
box(hurdle,0xff9d11,0,.067,0,8.4,.115,.32)
for(let j=-6;j<=6;j++)box(hurdle,white,j*.63,.13,0,.25,.025,.32)
let limbs=[]
for(let s of [-1,1]){
let ear=group(head,s*.24,.32);obj(ear,fur,0,.3,0,.147,.424,.112);obj(ear,0xff8cb3,0,.32,.07,.082,.307,.064)
obj(head,ink,s*.218,0,.45,.058,.083,.04);obj(head,white,s*.218-.01,.03,.487,.018,.022,.013)
obj(head,0xff85a6,s*.34,-.107,.389,.093,.047,.028)
let arm=group(body,s*.32,.64),leg=group(body,s*.19,.29)
obj(arm,fur,0,-.185,0,.116,.25,.116);obj(arm,s>0?rose:blue,0,-.46,0,.216,.237,.205);obj(arm,yellow,0,-.305,0,.181,.07,.173)
obj(leg,fur,0,-.145,0,.126,.2,.126);obj(leg,rose,0,-.286,.055,.176,.122,.209);limbs.push({s,arm,leg,ear})}
obj(head,ink,0,-.105,.476,.047,.031,.022)

bar.visible=hurdle.visible=false
const smile=new T.Mesh(new T.TorusGeometry(.075,.014,8,24,Math.PI),mats[ink]);smile.rotation.z=Math.PI;smile.position.set(0,-.135,.464);head.add(smile)
if(kind){for(let {s,ear} of limbs){
ear.scale.set(1.45,kind===1?.49:.37,1);ear.position.x=s*.34
if(kind===1){ear.children.forEach(o=>o.visible=false);obj(ear,fur,0,.35,0,1,1,1,new T.ConeGeometry(.15,1.1,10))}
if(kind===2)ear.children[0].material=mats[ink]
if(kind===3)ear.rotation.x=1.35
}}
const finish=group(sc),crowd=group(sc),fans=[]
for(let j=-8;j<8;j++)for(let k=0;k<3;k++)box(finish,(j+k)%2?white:ink,(j+.5)*.54,.035,k*.43,.54,.04,.43)
for(let s of [-1,1]){box(finish,rose,s*4.15,2,0,.2,4,.2);obj(finish,yellow,s*4.15,4.1,0,.26,.26,.26)}
for(let j=-8;j<8;j++)for(let k=0;k<2;k++)box(finish,(j+k)%2?ink:white,(j+.5)*.52,3.49+k*.48,0,.52,.48,.12)
for(let s of [-1,1])for(let j=0;j<5;j++){
let p=group(crowd,s*(2.04+.71*j+(j%2)*.36),0,1.15-j*1.16),skin=[0xffc18e,0xad6241,0xffdbb8][j%3],shirt=[rose,blue,yellow,0x00cda7,0xb24fff][s>0?4-j:j],hands=[]
p.rotation.y=-s*.39;obj(p,shirt,0,.84,0,.34,.42,.245);obj(p,skin,0,1.5,0,.39,.38,.356);obj(p,ink,0,1.7,-.036,.401,.244,.365)
obj(p,rose,0,1.38,.334,.073,.046,.026)
for(let l of [-1,1]){obj(p,ink,l*.134,1.514,.33,.034,.044,.026);obj(p,blue,l*.155,.34,0,.117,.32,.12);obj(p,white,l*.155,.086,.06,.15,.088,.2)
let arm=group(p,l*.31,1.04,.09);obj(arm,shirt,0,0,.15,.115,.115,.23);obj(arm,skin,0,0,.41,.115,.124,.126);hands.push(arm)}
fans.push({p,hands,j})}
return {finish,crowd,fans,sc,cam,body,root,head,limbs,parts,bar,hurdle}
}