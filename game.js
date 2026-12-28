// Rules of the game. View draws, UI holds the static pieces, everything that changes lives here.
(()=>{
const cl=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a),any=a=>a[Math.random()*a.length|0];
const fmt=n=>Math.round(n).toLocaleString('en-US');
const store={get(k,d){try{return JSON.parse(localStorage.getItem('umbrella.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('umbrella.'+k,JSON.stringify(v))}catch{}}};
const touch=matchMedia('(pointer:coarse)').matches;

/* ───────── sound ───────── */
let ac,master,cry=[],muted=store.get('mute',false),beat=0,nextT=0,nb;
function audio(){if(!ac){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ac=new A;master=ac.createGain();master.gain.value=.5;master.connect(ac.destination);
  VOICE.forEach((b,i)=>ac.decodeAudioData(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer,d=>{const a=d.getChannelData(0);let n=0;while(n<a.length&&Math.abs(a[n])<.03)n++;cry[i]={d,from:Math.max(0,n/d.sampleRate-.004)}},()=>{}))}
 if(ac.state=='suspended')ac.resume().catch(()=>{})}
function tone(f,d,{type='sine',to=f,v=.3,at=0}={}){if(!ac||muted)return;const t=ac.currentTime+at,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(master);o.start(t);o.stop(t+d+.02)}
function noise(d,{f=1200,q=.8,v=.3,at=0,type='bandpass',to=f}={}){if(!ac||muted)return;if(!nb){nb=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const a=nb.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1}
  const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),a=ac.createGain();s.buffer=nb;s.loop=true;b.type=type;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(to,t+d);b.Q.value=q;a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(b).connect(a).connect(master);s.start(t,Math.random()*.5);s.stop(t+d)}
const sfx={
 shot(red){noise(.12,{f:red?500:900,v:.4});tone(red?120:190,.12,{to:50,type:'square',v:.13})},
 ping(n,w){const f=620*Math.pow(1.0595,Math.min(n,16));tone(f*2,.26,{v:.15,type:'triangle'});tone(f*3.01,.16,{v:.07});if(w){tone(f*4,.4,{v:.12,at:.04});noise(.08,{f:5000,v:.2})}},
 hit(){tone(240,.16,{to:90,type:'square',v:.15});noise(.1,{f:500,v:.3})},hurt(){tone(300,.35,{to:70,type:'sawtooth',v:.2});noise(.2,{f:300,v:.4})},
 crash(){noise(.45,{f:900,to:200,v:.55,q:.5});tone(150,.4,{to:40,type:'square',v:.2});noise(.2,{f:4200,v:.25,at:.05})},
 knock(n){noise(.07,{f:1500+n*200,v:.6,q:1.4});tone(260,.12,{to:110,type:'square',v:.2})},
 yell(n){const c=cry[n];if(!ac||muted||!c)return;const s=ac.createBufferSource(),g=ac.createGain();s.buffer=c.d;g.gain.value=1.3;s.connect(g).connect(master);s.start(ac.currentTime+.04,c.from)},screech(){noise(.7,{f:2900,to:1500,q:7,v:.4});tone(70,.9,{to:190,type:'sawtooth',v:.14})},
 clank(){tone(480,.12,{type:'square',v:.09});noise(.1,{f:2600,v:.25})},move(){noise(.09,{f:900,to:1700,v:.11})},open(){noise(.07,{f:2200,v:.13})},
 pass(){noise(.4,{f:900,to:260,v:.2,q:1.2})},honk(){tone(392,.2,{type:'square',v:.045});tone(494,.2,{type:'square',v:.045})},
 gold(){for(let i=0;i<4;i++)tone(660*Math.pow(1.26,i),.3,{v:.1,at:i*.07,type:'triangle'})},
 ram(){noise(.9,{f:300,to:3600,v:.35});tone(90,.9,{to:520,type:'sawtooth',v:.1})},
 thud(){tone(150,.4,{to:34,type:'square',v:.3});noise(.16,{f:260,v:.6,q:.5});noise(.3,{f:3400,to:700,v:.2})},heave(){tone(160,.6,{to:420,type:'triangle',v:.16})},pop(){noise(.12,{f:1800,to:600,v:.4});tone(300,.25,{to:900,type:'triangle',v:.14})},land(){tone(180,.2,{to:60,type:'square',v:.18});noise(.16,{f:700,v:.3})},ko(){tone(700,.4,{to:160,type:'triangle',v:.16});noise(1.1,{f:1300,q:.5,v:.16,at:.1})}};
const BASS=[55,0,55,65.4,0,55,82.4,73.4,49,0,49,58.3,0,49,65.4,73.4];
function music(){if(!ac||muted||scr!='play')return;const now=ac.currentTime;if(nextT<now)nextT=now+.05;while(nextT<now+.15){const at=nextT-now,i=beat%16;if(i%4==0)tone(130,.16,{to:42,v:.3,at});if(i%8==4)noise(.12,{f:1800,v:.13,at});if(i%2)noise(.03,{f:8000,v:.06,at});if(BASS[i])tone(BASS[i],.17,{type:'sawtooth',v:.07,at});nextT+=.13;beat++}}

/* ───────── rounds: always the same cop, he only changes his gear ───────── */
const ROUNDS=[
 {k:'patrol',g:'pistol',b:touch?'Swipe to dodge, tap to block':'Arrow keys to dodge, Space to block',hp:7},
 {k:'patrol',g:'quick pistol',b:'Watch the oncoming traffic',hp:9},
 {k:'burst',g:'burst gun',b:'Hold the umbrella open for bursts',hp:12},
 {k:'heavy',g:'red bullets',b:'Red bullets can\'t be blocked, dodge them',hp:11},
 {k:'riot',g:'riot shield',b:'Crack the shield, then hit him',hp:11,sh:2},
 {k:'burst',g:'long bursts',b:'Five bullets in a row',hp:16},
 {k:'sniper',g:'sniper rifle',b:'His beam follows you until he fires',hp:14},
 {k:'heavy',g:'double red',b:'Two red lanes at once, find the gap',hp:17},
 {k:'riot',g:'heavy shield',b:'The shield is back, and thicker',hp:17,sh:3},
 {k:'boss',g:'golden cannon',b:'Last round, everything at once',hp:28}];
const PATTERNS={patrol:['one','one','two'],burst:['burst','burst','one'],heavy:['red','redmix','redmix','one'],riot:['one','sweep','burst'],sniper:['snipe','snipe','one','red'],boss:['burst','redpair','sweep','snipe','redmix']};

let scr='title',mode='camp',round=1,R=ROUNDS[0],d=0,clock=0,dist=0,speed=0,slow=0,shake=0,white=0,score=0,combo=0,charge=0,best=store.get('best',0),top=store.get('round',0),mood='calm',moodT=0;
let phase='run',phT=0,banner=null,atkT=0,atk=null,carT=0,haz=[],returned=0,stats={},save={};
const up={},lv=k=>up[k]||0;
const hero={lane:0,x:0,z:0,h:0,hp:5,max:5,inv:0,lean:0,ph:0,spin:0,open:0,kick:0,perfect:0,hurt:0,moved:9,from:0,smash:null,sway:0,sv:0,baby:0};
const um={on:false,t:0,cd:0,hold:false,hit:false};
const cop={k:'patrol',x:0,lane:0,z:1,hp:7,max:7,was:7,sh:0,shT:0,st:'idle',t:0,aim:0,aimX:0,rec:0,stun:0,hit:0,shove:0,lean:0,dir:1,duck:0,bump:0,mad:0,ow:0};
let zoom=0,heartT=6,shots=[],cars=[],picks=[],bits=[],pops=[],ram=null,opening=false,seen=false,yell=null,say=null,sayT=0,misses=0;

const P=(x,z,h=0)=>View.project(x,z,h);
const pop=(s,x,y,z=30,c,r=0)=>{pops=pops.filter(p=>p.s!=s||/^-/.test(s));for(const p of pops)if(Math.abs(p.x-x)<170&&Math.abs(p.y-p.t*46-y)<(p.z+z)*.55&&!/^-/.test(s))y=p.y-p.t*46+(p.z+z)*.6;pops.push({s,x,y,z,t:0,c,r});if(pops.length>6)pops.shift()};
const burst=(x,y,n,cs,v=260)=>{if(View.calm)n>>=1;for(let i=0;i<n;i++){const a=rnd(0,6.28),q=rnd(.3,1)*v;bits.push({x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q-60,t:0,l:rnd(.35,.7),c:any(cs),s:rnd(3,7)})}};
// he talks: one short line now and then, never two at once
const LINES={start:['Halt!','Stop right there!','You again?','Drop the umbrella!'],first:['Hands off my car!'],hit:['Ow!','Hey!','Not fair!','Not the face!'],mock:['Got you!','Ha!'],miss:['Stand still!','How?!'],shield:['Try this!'],low:['I need a raise!','I want my mom!'],ram:['No, no, no!','Not the umbrella!']};
const speak=(k,force)=>{if(force||sayT<=0){say={s:any(LINES[k]),t:0,c:k=='ram'||k=='low'?'#d5202a':0};sayT=rnd(3.5,5.5)}};
const setMood=(m,t=.8)=>{mood=m;moodT=t};
const mult=()=>Math.min(5,1+(combo/5|0));
const add=n=>{score+=n*mult()};
const gain=n=>{if(!picks.some(p=>p.kind=='ram')&&!ram)charge=Math.min(100,charge+n*(1.35+.45*lv('loud')))};

/* Red bullets and cars can't be blocked. A new one is accepted only when at least one lane
   stays free the whole time, with a margin to get there. */
const MARG=.38;
const arrive=c=>({lane:c.lane,a:clock+(c.z-.2)/c.v,b:clock+(c.z+.3)/c.v});
const threats=()=>[...haz,...cars.filter(c=>c.z>-.3&&!c.out).map(arrive)];
function fits(list){const all=[...threats(),...list];for(const a of list){const s=new Set;for(const b of all)if(b.a-MARG<a.b+MARG&&a.a-MARG<b.b+MARG)s.add(b.lane);if(s.size>2)return false}return true}

/* ───────── cop ───────── */
const warnT=()=>lerp(1.05,.56,d),flight=()=>lerp(1,.56,d),gap=()=>lerp(1.25,.42,d);
const danger=l=>cars.some(c=>c.lane==l&&!c.out&&c.z>.6&&c.z<3.4);
function steer(){const free=[-1,0,1].filter(l=>!danger(l));if(danger(cop.lane)&&free.length)cop.lane=free.sort((a,b)=>Math.abs(a-cop.lane)-Math.abs(b-cop.lane))[0];else if(!atk&&free.length&&Math.random()<.55)cop.lane=any(free)}
function attack(){const h=hero.lane,o=any([-1,0,1].filter(l=>l!=h)),w=warnT(),L=[],q=(lane,at=0,red=0,ex={})=>L.push({lane,at,red,...ex});let kind=any(PATTERNS[R.k]);
  if(round==1&&clock<9)kind='one';
  if(R.g=='double red'&&Math.random()<.5)kind='redpair';
  if(kind=='one')q(h);
  if(kind=='two'){q(h);q(Math.random()<.5?h:o,.42)}
  if(kind=='burst'){const n=round>=6?5:3;for(let i=0;i<n;i++)q(h,i*.15)}
  if(kind=='sweep'){const s=Math.random()<.5?1:-1;for(let i=-1;i<2;i++)q(i*s,(i+1)*.26)}
  if(kind=='red')q(h,0,1);
  if(kind=='redmix'){q(h,0,1);q(o,.5);if(d>.6)q(o,.72)}
  if(kind=='redpair'){q(h,0,1);q(o,0,1);q([-1,0,1].find(l=>l!=h&&l!=o),.62)}
  if(kind=='snipe')q(h,0,0,{track:1});
  const f=kind=='snipe'?.34:flight(),ww=kind=='snipe'?w+.35:w;
  const reds=L.filter(s=>s.red).map(s=>({lane:s.lane,a:clock+ww+s.at+f-.05,b:clock+ww+s.at+f+.1}));
  if(reds.length&&!fits(reds))for(const s of L)s.red=0;else haz.push(...reds);
  atk={t:0,w:ww,f,L,snipe:kind=='snipe'}}
function runAttack(dt){if(!atk)return;atk.t+=dt;const a=atk;cop.aim=Math.min(1,cop.aim+dt*6);
  for(const s of a.L){if(s.done)continue;const left=a.w+s.at-a.t;if(s.track&&left>.24)s.lane=hero.lane;if(left<=0){s.done=1;cop.rec=1;sfx.shot(s.red);shots.push({x:cop.x,x0:cop.x,x1:s.lane,lane:s.lane,z:.9,z0:.9,t:0,T:a.f,vz:-1,vx:0,red:s.red,snipe:a.snipe})}}
  const nx=a.L.find(s=>!s.done);cop.aimX=lerp(cop.aimX,nx?cl(nx.lane-cop.x,-1,1):0,Math.min(1,dt*10));
  if(!nx){atk=null;atkT=gap()*rnd(.8,1.25);steer()}}
function damage(n,quiet){if(cop.st=='ko'||phase!='run')return;const p=P(cop.x,1,190);
  if(cop.sh>0){cop.sh-=n;cop.hit=.5;sfx.clank();burst(p.x,p.y+30,10,['#cfeaf5','#fff','#7fb6cf']);pop(cop.sh>0?'Shield cracked':'Shield broken!',p.x,p.y-120,cop.sh>0?26:36);if(cop.sh<=0){cop.sh=0;cop.shT=7;cop.stun=.6;shake=.3}return}
  cop.hp-=n;cop.hit=1;cop.shove=1;cop.ow=.4;cop.mad=1.7;stats.hits++;sfx.hit();burst(p.x,p.y,12,['#fff','#ffd86b','#d5202a']);if(!quiet)pop('-'+n,p.x+rnd(-40,40),p.y-70,28+n*7,'#d5202a',-.05);
  if(cop.hp<=0)knock();else if(!quiet){const low=cop.hp<cop.max*.3;if(low&&!cop.begged){cop.begged=1;speak('low',1)}else if(Math.random()<.6)speak('hit')}}
function knock(){say=null;cop.hp=0;cop.st='ko';cop.t=0;cop.dir=cop.x>.2?-1:1;atk=null;haz=[];phase='won';phT=0;slow=.22;shake=.5;sfx.ko();setMood('grin',3);shots=shots.filter(b=>b.own);picks=[];
  add(400);score+=hero.hp*50;const p=P(cop.x,1,200);burst(p.x,p.y,30,['#fff','#ffd86b','#d5202a','#2f63c9'],420);pop('Knockout!',View.cx,View.H*.3,Math.min(62,View.W*.11),'#d5202a',-.05)}

/* ───────── traffic ───────── */
const CARSPEED=()=>lerp(1.5,2.3,d);
function spawnCar(){const v=speed+CARSPEED(),z=6.4,mk=lane=>({k:any(View.CARS),lane,x:lane,z,v,p:rnd(0,6),passed:0,hit:0});
  const want=Math.random()<.6?hero.lane:any([-1,0,1]),list=[mk(want)];if(round>=3&&Math.random()<lerp(.15,.55,d))list.push(mk(any([-1,0,1].filter(l=>l!=want))));
  if(!fits(list.map(arrive))){list.length=1;if(!fits(list.map(arrive))){const l=[-1,0,1].filter(l=>l!=want).find(l=>fits([arrive(mk(l))]));if(l==null)return false;list[0]=mk(l)}}
  cars.push(...list);if(Math.random()<.4)sfx.honk();return true}

/* ───────── heroine ───────── */
function move(s){if(skip())return;if(scr!='play'||ram||phase=='intro'&&hero.front)return;const n=cl(hero.lane+s,-1,1);if(n==hero.lane)return;hero.from=hero.lane;hero.lane=n;hero.moved=0;sfx.move();for(const c of cars)if(c.lane==hero.from&&c.z>0&&c.z<1.15)c.near=1;for(const b of shots)if(!b.own&&b.lane==hero.from&&b.t/b.T>.4)b.near=1}
const win=()=>.17+.05*lv('time');
function open(){if(skip()||scr!='play'||ram)return;um.hold=true;if(um.on||um.cd>0){um.want=.14;return}um.on=true;um.t=0;um.hit=false;sfx.open()}
function shut(cd){um.on=false;um.cd=cd??(um.hit?.05:.2);um.t=0}
function hurt(car){if(hero.inv>0||ram||phase=='won')return;hero.hp--;hero.inv=1.5;hero.hurt=1;combo=0;shake=.7;slow=.12;white=.25;setMood('hurt',1.2);stats.hurt++;if(um.on)shut();const p=P(hero.x,0,130);burst(p.x,p.y,18,['#fff','#d5202a','#ffb52e']);if(!car&&hero.hp>0)speak('mock');pop(car?'Crash!':'Ouch!',p.x,p.y-150,40,'#d5202a',.05);car?sfx.crash():sfx.hurt();if(hero.hp<=0){phase='lost';phT=0;atk=null}}
function bounce(b,perf){um.hit=true;returned++;combo++;stats.block++;hero.kick=1;hero.spin+=perf?1.6:.7;const p=P(hero.x,0,170);
  let dmg=perf?2+lv('heavy'):1;if(lv('chain')&&returned%Math.max(1,4-lv('chain'))==0)dmg*=2;
  Object.assign(b,{own:1,gold:perf,t:0,T:perf?.3:.42,x0:b.x,z0:.03,z:.03,vz:1,dmg});
  if(perf){hero.perfect=1;stats.perfect++;slow=.085;shake=Math.max(shake,.18);setMood('grin',.8);pop('Perfect!',p.x+(hero.x>.5?-120:120),p.y-70,38,'#d5202a',-.05);burst(p.x,p.y,16,['#fff','#ffd86b']);add(100);gain(17);
    if(lv('shard'))for(const s of [-1,1])shots.push({...b,dmg:1,gold:0,T:.5,x0:cl(hero.x+s*.7,-1.3,1.3),x:hero.x})}
  else{burst(p.x,p.y,8,['#fff','#d5202a']);add(50);gain(9)}
  sfx.ping(combo,perf)}
function close(x,s='Close call'){stats.near++;const p=P(x,0,180);pop(s,p.x+(x>.3?-125:125),p.y-40,28);add(40);gain(12);combo++}

/* ───────── golden umbrella and the ram ───────── */
function offer(kind){const v=speed+.55,z=4.4,a=clock+(z-.3)/v,b=clock+(z+.2)/v;const l=[-1,0,1].filter(l=>!threats().some(h=>h.lane==l&&h.a-.45<b&&a<h.b+.45));if(!l.length)return;const lane=any(l.filter(x=>x!=hero.lane).length?l.filter(x=>x!=hero.lane):l);
  picks.push({x:lane,lane,z,v,kind});const p=P(lane,1,260);if(kind=='ram')pop('Catch it!',cl(p.x,110,View.W-110),p.y-60,34,'#d5202a')}
/* She aims the folded umbrella like a lance, runs him down, hoists him on the tip and pops it open to throw him. */
const VEST=208,RT={wind:.3,dash:.95,hit:.34,lift:1,fling:.3,back:.42},ease=q=>q*q*(3-2*q);
function startRam(){const again=stats.ramR==round;stats.ramR=round;picks=[];charge=0;stats.ram++;const l=cop.lane,to=any([-1,0,1].filter(x=>x!=l&&Math.abs(x-l)<2)),d=to<0?-1:to>0?1:hero.x>.3?-1:1;
  ram={ph:'cut',t:0,T:again?.45:.75,x0:hero.x,to,d,fire:0,dealt:0,pose:{d,crouch:0,aim:0,stuck:0,up:0,rush:0,open:0,vx:0,tip:{x:cop.x,z:1,h:VEST}}};
  speak('ram',1);say.t=again?-.5:-.8;shots=[];atk=null;haz=[];if(um.on)shut(0);sfx.gold();setMood('grin',4.5);cop.stun=0;cop.aim=0;cop.fear=.01}
const total=()=>R.k=='boss'?5:3;
function stepRam(dt){const r=ram,o=r.pose;r.t+=dt;hero.inv=Math.max(hero.inv,.8);
  const next=ph=>{r.ph=ph;r.t=0;r.x0=hero.x;r.z0=hero.z;r.h0=hero.h},q=cl(r.t/(r.ph=='cut'?r.T:RT[r.ph]),0,1),tipAt=(x,z,h)=>Object.assign(o.tip,{x,z,h});
  if(r.ph=='cut'){if(q>=1){next('wind');hero.ram=o;cop.fear=1}}
  else if(r.ph=='wind'){o.crouch=ease(q);o.aim=ease(q);tipAt(cop.x,cop.z,VEST);if(q>=1){next('dash');sfx.ram();cop.lane=r.to}}
  else if(r.ph=='dash'){const e=Math.pow(q,1.7),x=hero.x,j=cl((q-.68)/.32,0,1);cop.z=1+.32*Math.sin(Math.min(1,q*1.05)*3.14);o.rush=Math.min(1,q*4);
    hero.x=lerp(r.x0,cop.x-r.d*.95,ease(Math.min(1,q*1.15)));hero.z=.74*e;hero.h=j*22+Math.sin(j*3.14)*50;o.vx=(hero.x-x)/dt;tipAt(cop.x,cop.z,VEST);
    // he empties the magazine in panic, the tip knocks the bullets away
    if(r.fire<3&&r.t>.12+r.fire*.2){r.fire++;cop.rec=1;sfx.shot();sfx.ping(r.fire*3);const a=P(hero.x,hero.z,hero.h+120),b=P(cop.x,cop.z,VEST),m=.45;burst(lerp(a.x,b.x,m),lerp(a.y,b.y,m),9,['#fff','#ffd86b','#ff8a3c'],300);shake=Math.max(shake,.22)}
    if(q>=1){next('hit');cop.z=1;o.rush=0;o.stuck=1;hero.hit=1;cop.poke=1;cop.pd=r.d;shake=1;white=.4;slow=.2;sfx.thud();if(cop.sh>0){cop.sh=0;cop.shT=9}
      r.dealt=Math.min(total()-1,cop.hp-1);if(r.dealt>0)damage(r.dealt,1);cop.shove=0;const p=P(cop.x,1,VEST);burst(p.x,p.y,34,['#fff','#fff','#ffd86b','#46598f'],480);if(r.dealt>0)pop(`-${r.dealt} HP`,p.x-r.d*20,p.y-120,48,'#d5202a',-.05)}}
  else if(r.ph=='hit'){hero.hit=1-q;const push=Math.sin(q*1.57);hero.x=r.x0+r.d*.07*push;tipAt(cop.x+r.d*.03*push,1,VEST+4);if(q>=1){next('lift');o.stuck=0;cop.poke=0;hero.hit=0;sfx.heave();r.a={x:o.tip.x,z:1,h:VEST};r.say=0;cop.air={d:r.d,limp:0,r:0,k:1.25,a:1};}}
  else if(r.ph=='lift'){const u=ease(cl(r.t/.34,0,1)),sw=r.t>.34?Math.sin((r.t-.34)*13)*.05:0;o.up=u;o.crouch=1-u;const x=hero.x+r.d*(.38+sw),h=hero.h+356+(r.t>.34?Math.sin((r.t-.34)*17)*5:0);
    tipAt(lerp(r.a.x,x,u),lerp(1,hero.z,u),lerp(VEST,h,u)+Math.sin(u*3.14)*24);Object.assign(cop.air,o.tip,{h:o.tip.h-8,r:-.12+sw*2.4,k:lerp(1.25,1,u),limp:q>.8?1:0});
    if(!r.say&&r.t>.5){r.say=1;const p=P(hero.x-r.d*1.1,.74,170);pop('Gotcha!',p.x,p.y,34,'#d5202a',-.05*r.d)}
    if(q>=1){next('fling');sfx.pop();o.open=.01;shake=.5;slow=.06;cop.stun=9;r.a={x:cop.air.x,z:cop.air.z,h:cop.air.h};r.f=0;const p=P(r.a.x,r.a.z,r.a.h);burst(p.x,p.y,26,['#fff','#d5202a','#ffd86b'],420);
      const n=total()-r.dealt;if(cop.hp<=n)cop.dir=r.d;damage(n);if(cop.st=='ko')cop.dir=r.d}}
  else if(r.ph=='fling'){o.open=Math.min(1,o.open+dt*9);if(q>=1){next('back');hero.ram=0;hero.open=1;hero.lane=cl(Math.round(hero.x),-1,1)}}
  else{const e=ease(q);hero.z=.74*(1-e);hero.h=r.h0*(1-e)+Math.sin(q*3.14)*56;hero.x=lerp(r.x0,hero.lane,e);if(q>=1){hero.z=hero.h=0;hero.x=hero.lane;hero.inv=1.1;ram=null;atkT=.8;const p=P(hero.x,0);burst(p.x,p.y,10,['#d9a37c','#fff'],160)}}}
// thrown off the umbrella: back into his car, or out of the round
function flyCop(dt){const r=cop.fly,a=cop.air;r.t+=dt;if(cop.st=='ko'){const q=r.t;Object.assign(a,{x:r.x+r.d*q*1.5,z:r.z+q*.9,h:r.h+Math.sin(Math.min(1,q/1.1)*3.14)*300-q*q*90,r:q*8*r.d,limp:1,a:cl((1.3-q)*3,0,1)});if(q>1.3){cop.air=0;cop.fly=0;cop.gone=1}return}
  const q=cl(r.t/.66,0,1);Object.assign(a,{x:lerp(r.x,cop.x,q),z:lerp(r.z,1,q),h:lerp(r.h,150,q)+Math.sin(q*3.14)*210,r:q*6.28*r.d,limp:1,k:lerp(1,1.3,q)});
  if(q>=1){cop.air=0;cop.fly=0;cop.fear=0;cop.stun=1.2;cop.shove=1;sfx.land();const p=P(cop.x,1,120);burst(p.x,p.y,14,['#fff','#ffd86b'],260);shake=Math.max(shake,.25)}}

/* ───────── opening: she bangs on the patrol car, he panics and drives off ───────── */
const KN=[.8,1.55,2.3],LEAVE=3.05,TURN=3.4,GO=4.7,SPOT={car:.72,her:-.95,z:.3};
// the first showing always plays in full, so a stray tap can't hide it; later ones can be cut short after the first knock
const skip=()=>{if(!opening||!hero.front||scr!='play')return false;if(seen&&phT>KN[0]+.4&&phT<LEAVE-.02)phT=LEAVE-.02;return true};
function scene(dt){const t=phT,m=hero.smash;
  if(m){const n=KN.findIndex(k=>t<k+.2),k=KN[n<0?2:n],u=t-k,since=n<0?-1:n>0?t-KN[n-1]-.2:t,q=n<0||u>=0?1:u>-.12?((u+.12)/.12)**2:1-ease(cl(since/.24,0,1));
    m.a=lerp(-1.95,.02,q);m.u=lerp(-2.75,.05,q);m.lean=lerp(-.7,1,q);m.hop=n<0?0:Math.sin(cl(since/.42,0,1)*3.14);m.hit=Math.max(0,m.hit-dt*6);m.yell=Math.max(0,m.yell-dt*2.4);
    KN.forEach((k,i)=>{if(t>=k&&m.n<=i){m.n=i+1;m.hit=1;m.yell=1;cop.bump=1;cop.fear=1;shake=.4;sfx.knock(i);sfx.yell(i);{const p=P(.02,SPOT.z);pop('KNOCK!',p.x+i*9,p.y-66+i*16,30,'#d5202a',[-.14,.08,-.08][i])}setMood('angry',1.6);yell={n:i+1,t:0}}});
    if(yell&&(yell.t+=dt)&&t>LEAVE+.3)yell=null}
  if(t>=LEAVE&&!cop.off){cop.off=1;cop.lane=0;cop.fear=1;sfx.screech()}
  if(cop.off){const a=t-LEAVE;cop.z=a<.75?lerp(cop.zi,1.75,ease(a/.75)**1.15):lerp(1.75,1,ease(cl((a-.75)/.8,0,1)));if(a<.6&&Math.random()<dt*50){const p=P(cop.x,cop.z);burst(p.x+rnd(-50,50),p.y,1,['#e9dfe2','#cbbcc2'],120)}
    cop.duck=1-ease(cl((a-.95)/.28,0,1));if(a>1.15&&cop.fear){cop.fear=0;cop.mad=1.6}}
  if(hero.front&&t>TURN-.17){hero.turn=Math.cos(cl((t-TURN+.17)/.34,0,1)*Math.PI);if(t>TURN){hero.front=0;hero.turn=1;hero.smash=null;yell=null;hero.lane=-1;setMood('angry',2.2);seen=true;banner={a:'Round 1',b:R.b,t:0}}}
  if(t>TURN){hero.z=SPOT.z*(1-ease(cl((t-TURN)/.7,0,1)));speed=Math.min(target(),speed+dt*2.6)}
  if(t>GO-.5&&t-dt<=GO-.5)speak('first',1);if(t>GO){phase='run';opening=false;cop.z=1;cop.duck=0;hero.z=0;atkT=.35;carT=3.4}}

/* ───────── one step of the world ───────── */
function step(dt){clock+=dt;phT+=dt;
  if(moodT>0&&(moodT-=dt)<=0)mood='calm';
  if(opening)scene(dt);
  else if(phase=='intro'){if(phT>.2)speed=Math.min(target(),speed+dt*2.6);cop.z=lerp(cop.zi,1,cl((phT-.1)/1.5,0,1)**.6);if(phT>1.2&&phT-dt<=1.2)speak('start',1);if(phT>2.3){phase='run';cop.z=1;atkT=.35;carT=1.6}}
  else if(phase!='lost')speed+=(target()-speed)*Math.min(1,dt*2);else speed=Math.max(0,speed-dt*2.5);
  if(ram){if(ram.ph=='cut')speed=Math.max(.5,speed*.985);else if(ram.ph=='dash')speed=Math.min(target()*1.9,speed+dt*5)}
  dist+=speed*dt;hero.ph+=dt*speed*7.4;stats.dist+=speed*dt;score+=speed*dt*4;
  // heroine
  const px=hero.x;if(!ram){const k=dt/.125;hero.x=Math.abs(hero.lane-hero.x)<=k?hero.lane:hero.x+Math.sign(hero.lane-hero.x)*k}
  hero.lean+=(cl((hero.x-px)/dt/7,-1,1)-hero.lean)*Math.min(1,dt*18);hero.moved+=dt;hero.sv+=((-hero.lean*.9-hero.sway)*120-hero.sv*9)*dt;hero.sway+=hero.sv*dt;hero.inv=Math.max(0,hero.inv-dt);
  for(const [k,v] of [['kick',5],['perfect',3.4],['hurt',2.4]])hero[k]=Math.max(0,hero[k]-dt*v);
  um.t+=dt;if(um.cd>0)um.cd-=dt;if(um.want>0){um.want-=dt;if(um.cd<=0&&!um.on){um.want=0;const h=um.hold;open();um.hold=h}}
  if(um.on&&(um.t>1.1||!um.hold&&um.t>.36))shut(um.t>1.1?.3:undefined);
  hero.open+=((um.on?1:0)-hero.open)*Math.min(1,dt*(um.on?30:16));hero.spin+=dt*(um.on?1.5:0);
  if(ram){stepRam(dt);if(ram?.ph=='fling'&&!cop.fly&&cop.air)cop.fly={t:0,d:ram.d,...ram.a}}
  if(cop.fly)flyCop(dt);
  {const want=opening&&phT<LEAVE+.2?.4:{wind:.4,dash:.75,hit:1,lift:.9,fling:.55}[ram?.ph]||0;zoom+=(want-zoom)*Math.min(1,dt*(want>zoom?7:5));if(zoom<.004)zoom=0}
  // cop
  for(const [k,v] of [['rec',6],['hit',4],['shove',4],['bump',3.4],['ow',1],['mad',1]])cop[k]=Math.max(0,cop[k]-dt*v);if(!atk)cop.aim=Math.max(0,cop.aim-dt*3);
  if(cop.was>cop.hp)cop.was=Math.max(cop.hp,cop.was-dt*cop.max*.45);
  if(cop.st=='ko'){cop.t+=dt;if(cop.t>.5)cop.z+=dt*(cop.t-.5)*5;cop.x+=(0-cop.x)*dt}
  else{const q=cop.x,k=dt/.34;cop.x=Math.abs(cop.lane-cop.x)<=k?cop.lane:cop.x+Math.sign(cop.lane-cop.x)*k;cop.lean+=(cl((cop.x-q)/dt/3,-1,1)-cop.lean)*Math.min(1,dt*10);if(cop.stun>0)cop.stun-=dt;if(!ram&&!cop.fly&&!opening)cop.fear=0;cop.low=cop.hp<cop.max*.3;
    if(R.sh&&cop.sh<=0&&(cop.shT-=dt)<=0&&cop.stun<=0&&phase=='run'){cop.sh=R.sh;const p=P(cop.x,1,250);pop('Shield up',p.x,p.y-30,26);speak('shield')}
    if(phase=='run'&&!ram){if(danger(cop.lane))steer();if(atk)runAttack(dt);else if(cop.stun<=0&&(atkT-=dt)<=0)attack()}}
  if(phase=='run'&&!ram){gain(dt*3);if((carT-=dt)<=0)carT=spawnCar()?lerp(4,1.55,d)*rnd(.75,1.25):.25;if(!picks.length){if(charge>=100)offer('ram');else if(hero.hp<=2&&(heartT-=dt)<=0){heartT=22;offer('heart')}}}
  haz=haz.filter(h=>h.b+MARG>clock);
  // bullets
  for(const b of shots){b.t+=dt;const q=b.t/b.T,x=b.x;if(b.own){b.x=lerp(b.x0,cop.x,q);b.z=lerp(b.z0,.95,q);b.vx=(b.x-x)/dt*b.T;b.vz=1;if(q>=1){b.dead=1;damage(b.dmg)}continue}
    b.x=lerp(b.x0,b.x1,q);b.z=lerp(b.z0,0,q);b.vx=(b.x1-b.x0)/b.z0;b.vz=-1;
    if(q>=1&&!b.past){const dx=Math.abs(hero.x-b.x1),perf=um.on&&um.t<=win()&&!b.red,reach=perf&&lv('wide')?1.4:.56;
      if(ram){b.dead=1;continue}
      if(um.on&&!b.red&&dx<reach){bounce(b,perf);continue}
      if(dx<.44){b.dead=1;hurt()}else{b.past=1;if(b.near&&dx<1.2)close(hero.x);if(++misses%5==0)speak('miss')}}
    if(q>1.45)b.dead=1}
  shots=shots.filter(b=>!b.dead);
  // traffic
  for(const c of cars){c.z-=c.v*dt*(ram?.ph=='cut'?.25:1);c.hit=Math.max(0,c.hit-dt*3);if(c.out){c.x+=c.out*dt*3.4;c.tilt=(c.tilt||0)+c.out*dt*2.2}
    else if(ram&&ram.ph!='cut'&&c.z>-.1&&c.z<1.25&&c.z<hero.z+.45&&Math.abs(c.x-hero.x)<1.1){c.out=c.x>hero.x||c.x==1?1:-1;c.hit=1;c.passed=1;sfx.crash();shake=Math.max(shake,.4);const p=P(c.x,c.z,90);burst(p.x,p.y,12,['#fff','#ffb52e'],300)}
    if(!ram&&!c.out&&c.z<.17&&c.z>-.3&&Math.abs(hero.x-c.x)<.6&&hero.inv<=0&&phase!='won'&&phase!='lost'){c.hit=1;c.tilt=.05;hurt(1)}
    if(!c.passed&&c.z<-.1){c.passed=1;sfx.pass();if(!ram&&c.near&&hero.inv<=0)close(hero.x);else if(!ram&&Math.abs(hero.lane-c.lane)==1)gain(4)}}
  cars=cars.filter(c=>c.z>-.95);
  for(const p of picks){p.z-=p.v*dt;if(!p.out&&p.z<.14&&Math.abs(hero.x-p.x)<.6){if(p.kind=='ram'){startRam();break}p.dead=1;hero.hp=Math.min(hero.max,hero.hp+1);sfx.gold();setMood('grin',1);const q=P(hero.x,0,180);pop('+1 life',q.x,q.y-60,32,'#d5202a');continue}if(p.z<-.12)p.out=1;if(p.z<-.7){p.dead=1;if(p.kind=='ram')charge=75}}
  picks=picks.filter(p=>!p.dead);
  for(const b of bits){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=700*dt}bits=bits.filter(b=>b.t<b.l);for(const q of pops)q.t+=dt;pops=pops.filter(q=>q.t<.95);
  if(sayT>0)sayT-=dt;if(say&&(say.t+=dt)>1.35)say=null;
  if(banner&&(banner.t+=dt)>2.7)banner=null;shake=Math.max(0,shake-dt*2.4);white=Math.max(0,white-dt*3);
  if(phase=='won'&&phT>2)won();if(phase=='lost'&&phT>1.5)over(false)}
const target=()=>lerp(1.45,2.05,d);

/* ───────── screens ───────── */
const PLACE=['market','market','market','dusk','dusk','rain','rain','rain','bridge','bridge'];
function show(s){scr=s;redraw=performance.now()+250;for(const k of ['title','cards','pause','over'])$(k).hidden=k!=s;$('hud').hidden=s=='title'||s=='over';if(s!='play'){um.hold=false;nextT=0}const f=$(s)?.querySelector?.('.btn.main,#deck button');if(f&&!touch&&s!='play')f.focus({preventScroll:true})}
function snap(){save={mode,round,score,hp:hero.hp,max:hero.max,charge,up:{...up}}}
function begin(){const n=(round-1)%10,lap=(round-1)/10|0;R=ROUNDS[n];d=cl((round-1)/9,0,1.35);const hp=Math.round(R.hp*(1+lap*.5));
  Object.assign(cop,{k:R.k,x:0,lane:0,z:5.5,zi:5.5,hp,max:hp,was:hp,sh:R.sh||0,shT:0,st:'idle',t:0,aim:0,aimX:0,rec:0,stun:0,hit:0,shove:0,lean:0,fear:0,poke:0,air:0,fly:0,gone:0,off:0,duck:0,bump:0,mad:0,ow:0,begged:0});charge=Math.max(charge,60);zoom=0;
  Object.assign(hero,{z:0,h:0,ram:0,hit:0,inv:0,hurt:0,smash:null,sway:0,sv:0});opening=false;yell=null;View.place(PLACE[n]);Object.assign(um,{on:false,cd:0,hold:false,want:0});shots=[];picks=[];bits=[];pops=[];cars=cars.filter(c=>c.z<.5);haz=[];atk=null;ram=null;phase='intro';phT=0;
  if(round==1){opening=true;cars=[];hero.x=hero.lane=SPOT.her;hero.z=SPOT.z;hero.front=1;hero.turn=1;hero.smash={a:.02,u:.05,lean:0,hop:0,hit:0,yell:0,n:0};speed=0;cop.zi=cop.z=.36;cop.x=cop.lane=SPOT.car;cop.duck=1;zoom=.4;setMood('angry',5)}else hero.front=0;
  $('bgun').textContent=R.g;$('boss').style.setProperty('--n',hp);say=null;sayT=2;banner=opening?null:{a:mode=='camp'&&n==9?'Final round':'Round '+round,b:R.b,t:0};snap();show('play')}
function start(m,from){audio();mode=m;round=from?.round||1;score=from?.score||0;combo=0;returned=0;charge=from?.charge||0;clock=0;dist=0;stats={block:0,perfect:0,near:0,ram:0,hits:0,hurt:0,dist:0};for(const k in up)delete up[k];Object.assign(up,from?.up);hero.max=from?.max||5;hero.hp=from?.hp||hero.max;mood='calm';begin()}
function won(){top=Math.max(top,round);store.set('round',top);if(mode=='camp'&&round==10)return over(true);hero.hp=Math.min(hero.max,hero.hp+1);const ks=Object.keys(UI.UPS).filter(k=>lv(k)<UI.UPS[k].max);const deck=[];while(deck.length<3&&ks.length)deck.push(ks.splice(Math.random()*ks.length|0,1)[0]);if(!deck.length){round++;return begin()}
  $('deck').innerHTML=UI.deck(deck);for(const b of $('deck').children)b.onclick=()=>{const k=b.dataset.k;up[k]=lv(k)+1;if(k=='heart'){hero.max++;hero.hp=hero.max}sfx.gold();round++;begin()};show('cards')}
function over(w){const nb=score>best;if(nb){best=Math.round(score);store.set('best',best)}save={};if(w)sfx.gold();$('face').innerHTML=UI.head(w?'grin':'hurt');$('ohead').textContent=w?'You made it':'Run over';$('oscore').textContent=fmt(score);
  $('otext').textContent=(w?'Captain Bolt is out of bullets. ':mode=='camp'?`You reached round ${round} of 10. `:`You reached round ${round}. `)+`${stats.block} bullets returned, ${stats.perfect} of them perfect. You ran ${fmt(stats.dist*8)} metres.`+(nb?' New best score!':'');
  const go=$('ogo');go.innerHTML='';const bt=(t,c,f)=>{const b=document.createElement('button');b.className='btn'+c;b.textContent=t;b.onclick=f;go.append(b)};
  if(w)bt('Play endless',' main',()=>start('endless'));bt('Run again',w?'':' main',()=>start(mode));bt('Menu','',menu);show('over')}
function menu(){View.place('market');Object.assign(hero,{front:0});save={};show('title');$('best').hidden=!best;$('best').textContent='Best score: '+fmt(best);dock()}
function pause(){if(scr=='play'){show('pause');$('phelp').textContent=touch?'Swipe left or right to change lanes. Tap to block, hold for bursts.':'Arrow keys or A and D change lanes. Space or click blocks, hold for bursts. M turns the sound off.'}else if(scr=='pause'){audio();show('play')}}
function mute(){muted=!muted;store.set('mute',muted);$('mute').setAttribute('aria-pressed',muted);$('mute').style.opacity=muted?.55:1;$('mute').setAttribute('aria-label',muted?'Turn sound on':'Turn sound off');nextT=0}

/* ───────── HUD: only touches the page when a value changes ───────── */
const last={},put=(k,v,f)=>{if(last[k]!==v){last[k]=v;f(v)}};
function hud(){$('hud').classList.toggle('quiet',opening&&phT<TURN);put('h',hero.hp+'/'+hero.max,()=>{$('hearts').innerHTML=[...Array(hero.max)].map((_,i)=>UI.LIFE(i<hero.hp)).join('');$('hearts').classList.toggle('many',hero.max>7);$('hearts').setAttribute('aria-label',`Lives: ${Math.max(0,hero.hp)} of ${hero.max}`)});
  put('s',fmt(score),v=>$('score').textContent=v);put('w',`Round ${round}${mode=='camp'?' of 10':''}${mult()>1?`, ×${mult()} points`:''}`,v=>$('wave').textContent=v);
  put('b',cop.hp/cop.max*100,v=>$('bbar').style.width=v+'%');put('bw',cop.was/cop.max*100|0,v=>$('bwas').style.width=v+'%');put('bh',cop.st=='ko'&&cop.t>1,v=>$('boss').hidden=v);
  const on=picks.some(p=>p.kind=='ram')||!!ram;put('e',on?100:charge|0,v=>$('ult').style.setProperty('--e',v));put('eo',on,v=>$('ult').classList.toggle('on',v));UI.mug(mood);UI.cop(cop.st=='ko'||cop.stun>0?1:cop.fear>0?2:cop.ow>0?5:cop.mad>0?4:cop.low?2:cop.aim>.35?3:0)}
// what the baby makes of all this: laughs with her, stares at the ram and at near misses, naps when it is quiet
const baby=()=>ram||hero.hurt>.1||hero.inv>1?2:opening&&hero.front||mood=='grin'||hero.perfect>0?1:clock%19>13?3:0;
// the menu is the opening scene before the first knock: she stands by his car, he peeps out and hides again
let pan=0,idle=0,raise=0,still=0;
const dock=()=>{const r=$('dock').getBoundingClientRect(),f=P(0,SPOT.z).y;raise=r.height?Math.max(0,(f+(f-P(0,SPOT.z,130).y)*.23+16)-r.top/View.sc):0};
function waiting(dt){idle+=dt;const t=idle,u=t%7.5,up=u>3&&u<5.6?Math.min(1,(u-3)*2.4,(5.6-u)*7):0;pan=1;
  View.render({t,dist:0,speed:0,pan,lift:raise,zoom:.4,focus:{x:-.1,z:.33,h:130},hero:{x:SPOT.her,z:SPOT.z,front:1,turn:1,baby:up>.4?1:t%19>13?3:0,mood:up>.55?'angry':'calm'},foe:{k:'patrol',st:'idle',x:SPOT.car,z:.36,t:0,duck:1-up*.72,fear:u>4.9?1:.01,aimX:-1,lean:0,hit:0},cars:[]})}
function draw(){const w=[];if(atk){const m=new Map;for(const s of atk.L)if(!s.done&&atk.w+s.at-atk.t<atk.w)(!m.has(s.lane)||s.red)&&m.set(s.lane,{from:cop.x,to:s.lane,red:s.red,q:cl(1-(atk.w+s.at-atk.t)/atk.w,.12,1)});w.push(...m.values())}
  View.render({t:clock,dist,speed:phase=='lost'?0:cl(speed/2,0,1),focus:opening&&hero.front?{x:-.1,z:.33,h:130}:null,shout:yell,hero:{x:hero.x,z:hero.z,h:hero.h,smash:hero.smash,sway:hero.sway,baby:baby(),ph:hero.ph,front:hero.front,turn:hero.turn,mood,open:hero.open,spin:hero.spin,kick:hero.kick,perfect:hero.perfect,lean:hero.lean,hurt:hero.hurt,ram:hero.ram,hit:hero.hit,blink:hero.inv>0&&!ram&&(clock*12|0)%2},
   foe:cop.st=='ko'&&cop.z>9?null:cop,cars,warn:w,shots,picks,bits,pops,banner,lift:pan*raise,say:say&&say.t>0&&!cop.air&&cop.duck<.3?say:null,pan,cut:ram?.ph=='cut'?cl(ram.t/ram.T,0,1):null,zoom,white,shake})}

/* ───────── loop: fixed step, slowed down for a moment on impact ───────── */
const DT=1/120;let acc=0,prev=0,redraw=0,slowF=.016,lastQ=0;
function frame(now){requestAnimationFrame(frame);const dt=Math.min(.05,(now-prev)/1000||0);prev=now;if(View.ready<View.total)return;if(scr=='title'){if(!View.calm||now>still){still=now+1000;waiting(dt)}return}
  if(pan>0)pan=opening?Math.max(0,1-(phT/.75)**2*(3-2*Math.min(1,phT/.75))):0;
  if(scr=='play'){if(slow>0){slow-=dt;acc+=dt*.07}else acc+=dt;while(acc>=DT&&scr=='play'){acc-=DT;step(DT)}music();hud();if(dt>0){slowF+=(dt-slowF)*.03;if(slowF>.026&&now-lastQ>2500&&View.q>.5){View.q*=.8;lastQ=now;slowF=.016;View.resize()}}}
  if(scr=='play'||now<redraw)draw()}

/* ───────── input ───────── */
const cv=View.cv;let ptr=null;
cv.addEventListener('pointerdown',e=>{if(e.button)return;audio();if(scr!='play')return;ptr={id:e.pointerId,x:e.clientX,y:e.clientY,n:0,t:0,far:0,d:0};try{cv.setPointerCapture(e.pointerId)}catch{}open();e.preventDefault()});
// one swipe is one lane; a second lane in the same direction needs a long, slower drag, turning back works at once
cv.addEventListener('pointermove',e=>{if(!ptr||e.pointerId!=ptr.id)return;const x=e.clientX,back=ptr.n&&Math.sign(x-ptr.far)==-ptr.d&&Math.abs(x-ptr.far)>=44,dx=back?x-ptr.far:x-ptr.x,d=Math.sign(dx),now=performance.now();if(ptr.n&&(x-ptr.far)*ptr.d>0)ptr.far=x;
  if(Math.abs(dx)<=Math.abs(e.clientY-ptr.y)*.8||!(back||(ptr.n?d==ptr.d&&Math.abs(dx)>=110&&now-ptr.t>=220:Math.abs(dx)>=24)))return;
  move(d);ptr.x=ptr.far=x;ptr.y=e.clientY;ptr.d=d;ptr.t=now;if(!ptr.n&&um.on&&um.t<.22&&!um.hit){um.on=false;um.cd=0}ptr.n++;um.hold=false;um.want=0});
const lift=e=>{if(ptr&&e.pointerId==ptr.id){ptr=null;um.hold=false}};cv.addEventListener('pointerup',lift);cv.addEventListener('pointercancel',lift);
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;const k=e.code;
  if(k=='KeyM'&&!e.repeat)return mute();if((k=='KeyP'||k=='Escape')&&!e.repeat&&(scr=='play'||scr=='pause'))return pause();if(scr!='play')return;
  if(k=='ArrowLeft'||k=='KeyA'){e.preventDefault();if(!e.repeat)move(-1)}else if(k=='ArrowRight'||k=='KeyD'){e.preventDefault();if(!e.repeat)move(1)}else if(['Space','ArrowUp','KeyW','ArrowDown'].includes(k)){e.preventDefault();if(!e.repeat){audio();open()}}});
addEventListener('keyup',e=>{if(['Space','ArrowUp','KeyW','ArrowDown'].includes(e.code)){um.hold=false;if(scr=='play')e.preventDefault()}});
cv.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('visibilitychange',()=>{if(document.hidden&&scr=='play')pause()});addEventListener('blur',()=>{um.hold=false});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{View.resize();dock();redraw=performance.now()+250},60)});
$('play').onclick=()=>start('camp');$('endless').onclick=()=>start('endless');$('pauseb').onclick=pause;$('resume').onclick=pause;$('quit').onclick=menu;$('mute').onclick=()=>{mute();$('mute').blur()};
if(muted){muted=false;mute()}
View.resize();menu();requestAnimationFrame(frame);
const hot=window.claude?.hot;hot?.snapshot?.(()=>scr=='title'||scr=='over'||!save.round?{}:save);const boot=d=>{if(d?.round){start(d.mode,d);pause()}};hot?.ready?hot.ready(boot):boot(hot?.data);
if(location.hash=='#test')window.G={ramNow:startRam,hero,um,cop,up,step,move,open,start,ROUNDS,get clock(){return clock},get scr(){return scr},get phase(){return phase},get round(){return round},get shots(){return shots},get cars(){return cars},get picks(){return picks},get haz(){return haz},get atk(){return atk},threats,get ram(){return ram},get stats(){return stats},get score(){return score},get charge(){return charge},set charge(v){charge=v},get speed(){return speed},hud,draw,release(){um.hold=false},frozen(v){scr=v?'frozen':'play'}};
})();
