// Scene renderer. Knows nothing about rules: draws whatever state it is given.
const View=(()=>{
const cv=document.getElementById('c'),g=cv.getContext('2d',{alpha:false});
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V={W:500,H:1000,sc:1,dpr:1,cx:250,yN:840,hor:-900,LW:156,ready:0,total:0,q:1};
const K=1/.55-1;
const project=(x,z,h=0)=>{const s=1/(1+K*z);return {x:V.cx+x*V.LW*s,y:V.hor+(V.yN-V.hor)*s-h*s,s}};

/* ── sprites: picture plus a white silhouette for the sticker outline ── */
const RS=2.5,INK='#2a1216';
const spr=(w,h,ox,oy,art,k=1,ow=4)=>{const p=ow+22,W=w*k+p*2,H=h*k+p*2,o={ox:ox*k+p,oy:oy*k+p,W,H};
  const css=`<style>*{fill:#fff!important;stroke:#fff!important;stroke-width:${ow*2/k}px!important;stroke-linejoin:round;stroke-dasharray:none!important;opacity:1!important}text{display:none}</style>`;
  // the same dark contour goes around every part, whatever the scale it was drawn at
  const ink=`<style>.k *{fill:${INK}!important;stroke:${INK}!important;stroke-width:${2.3*2/k}px!important;stroke-linejoin:round;stroke-dasharray:none!important;opacity:1!important}.k text{display:none}</style>`,line=ow?`<g class="k" transform="translate(${p} ${p}) scale(${k})">${art}</g>`:'';
  for(const [key,st] of [['img',''],['sil',css]]){V.total++;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=W*RS;c.height=H*RS;c.getContext('2d').drawImage(im,0,0,c.width,c.height);o[key]=c;V.ready++};im.onerror=()=>V.ready++;
    im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W*RS)}" height="${Math.ceil(H*RS)}" viewBox="0 0 ${W} ${H}">${st}${st?'':ink+line}<g transform="translate(${p} ${p}) scale(${k})">${art}</g></svg>`)}
  return o};
const S={umb:spr(300,300,150,150,umbArt(),.74),shut:spr(46,210,23,172,umbClosed(),.86),tf:spr(150,130,75,122,torso(0),.86),tb:spr(150,130,75,122,torso(1),.86),lf:spr(150,126,75,122,legs(0),.86),lb:spr(150,126,75,122,legs(1),.86),arm:spr(90,40,12,20,armArt(),.86),hb:spr(260,330,124,268,headBack(),.36),cut:spr(400,440,200,220,headArt('angry'),1.05,9)};
Object.assign(S,{l0:spr(60,126,30,124,legRun(0),.8),l1:spr(60,126,30,4,legRun(1),.8),pc:spr(190,130,95,124,patrolArt(),.86),tree:spr(120,150,58,148,treeArt(),1.25),lamp:spr(60,300,50,298,lampArt(),1.05),note:spr(60,80,30,40,noteArt(),1),tail:spr(150,170,75,14,hairTail(),.5),el:spr(56,84,28,10,elbowArt(),.8)});for(let i=0;i<4;i++)S['y'+i]=spr(130,172,65,160,babyArt(i),.6);
const CARS={taxi:[['#ffd23f','#d99a12'],'taxi',150],sedan:[['#4fb8a4','#1d6b60'],'sedan',150],plum:[['#b06ad0','#5b2a7a'],'sedan',150],sport:[['#ff8a3c','#b8480f'],'sport',150],van:[['#fff6e6','#c98f6a'],'van',200],bus:[['#8fc04e','#47731f'],'bus',250]};for(const k in CARS){const [c,t,h]=CARS[k];S['v_'+k]=spr(190,h,95,h-4,carArt(c,t),.76)}
for(const f of ['calm','blink','grin','hurt','angry'])S['h_'+f]=spr(400,440,214,398,headArt(f),.285);
const KINDS=['patrol','burst','riot','heavy','sniper','boss'];
for(const k of KINDS){S['b_'+k]=spr(150,130,75,126,copBody(k),.78);S['g_'+k]=spr(150,90,75,40,gunArt(k),.78)}for(const v of ['patrol','burst'])for(const m of [1,-1])S['fold_'+v+m]=spr(200,110,100,58,copFold(v,m<0),.9);S.ca=spr(44,100,22,10,copArm(),.86);S.cl=spr(66,130,26,8,copLeg(),.8);S.helm=spr(200,150,100,60,helmetArt(),.41);
for(const ko of [0,1,2,3,4,5]){S['f_'+ko]=spr(200,206,100,178,copHead(ko),.44);S['r_'+ko]=spr(200,206,100,178,copHead(ko,1),.41)}
for(const n of [1,2])S['sh'+n]=spr(120,110,60,55,riotShield(n),.86);
// parts: [sprite,x,y,rotation,scaleX,scaleY,never flashes]
const fig=(parts,a=1,hit=0)=>{for(const key of ['sil','img'])for(const [s,x,y,r=0,kx=1,ky=kx,safe] of parts){if(!s?.[key])continue;g.save();g.translate(x,y);if(r)g.rotate(r);if(kx!=1||ky!=1)g.scale(kx,ky);g.globalAlpha=a;g.drawImage(s[key],-s.ox,-s.oy,s.W,s.H);if(hit>0&&!safe&&key=='img'){g.globalAlpha=a*hit;g.drawImage(s.sil,-s.ox,-s.oy,s.W,s.H)}g.restore()}g.globalAlpha=1};

/* ── places: the chase crosses the city, every stretch has its own light ── */
const XR=1.56,XB=2.12,NEAR=-.74,FAR=15;
const PLACES={
 market:{sky:['#c4541f','#d8702a','#e88d35','#f2ab47','#f8c661','#fcdc8f'],orb:'#fff3cf',or:.25,oy:.42,cloud:['#fff1dc','#f3b877'],far:['#e79a45','#cf7440'],haze:[250,205,122],end:'255,228,160',ground:'#c98a63',pave:'#d9a37c',joint:'#b98062',road:'#402636',deep:'#5a3642',line:'#fff6ea',edge:'#f0c9a0',wall:[1,1,1],lit:.2,sill:1.07,LIT:[250,206,128],DIM:[104,58,78],SHOP:[246,204,142],over:['lanterns','laundry','lanterns']},
 dusk:{sky:['#33184a','#552457','#7f3163','#ab4568','#d56467','#f08c66'],orb:'#ffcf96',or:.2,oy:.3,cloud:['#e98a86','#9c4470'],far:['#8f3f66','#5f2a56'],haze:[214,108,108],end:'255,176,130',ground:'#7d4a5e',pave:'#96596a',joint:'#744257',road:'#2b1b33',deep:'#472a48',line:'#ffe9dc',edge:'#c98a86',wall:[.74,.6,.82],lit:.66,LIT:[255,196,96],DIM:[44,24,58],SHOP:[255,206,122],over:['laundry','lanterns','wires'],tint:'#efd5e4'},
 rain:{sky:['#0d1730','#11203e','#172c4d','#1f3a5c','#294a6b','#356079'],cloud:['#24405f','#152a47'],cy:-.2,far:['#1d3957','#122744'],haze:[52,96,118],end:'120,190,200',ground:'#2c4056',pave:'#3a5268',joint:'#2a3e54',road:'#141c30',deep:'#22364e',line:'#d9ecf5',edge:'#6f8ea3',wall:[.42,.46,.7],lit:.42,LIT:[246,190,104],DIM:[22,28,54],SHOP:[255,214,140],over:['neon','wires'],tint:'#d3daf4',wet:1,neon:1},
 bridge:{sky:['#0b0d2a','#10143a','#171d4c','#212a60','#2f3b76','#43518c'],orb:'#fdf4d8',or:.13,oy:1.55,ox:.24,cloud:['#36437c','#1c2453'],far:['#1b2250','#10153a'],twinkle:1,haze:[58,72,130],end:'150,160,220',ground:'#141b44',pave:'#4a4f78',joint:'#373c62',road:'#1b1c38',deep:'#2a2e54',line:'#f3f0ff',edge:'#8f93b8',wall:[.5,.5,.8],lit:.5,LIT:[255,210,120],DIM:[24,26,60],SHOP:[255,214,140],over:[],tint:'#cfd2f4',bridge:1}};
let T=PLACES.market,sky,now=0;
const disc=(c,n=64)=>{const v=document.createElement('canvas');v.width=v.height=n;const x=v.getContext('2d'),q=x.createRadialGradient(n/2,n/2,2,n/2,n/2,n/2);q.addColorStop(0,`rgba(${c},.95)`);q.addColorStop(.25,`rgba(${c},.4)`);q.addColorStop(1,`rgba(${c},0)`);x.fillStyle=q;x.fillRect(0,0,n,n);return v};
const glow=disc('255,246,222'),NEON=[['#ff4d74','255,60,110'],['#46f0d2','60,240,205'],['#ffd84d','255,210,70'],['#9d8bff','150,130,255']].map(([c,k])=>({c,g:disc(k)}));
const layer=f=>{const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');x.scale(V.sc*V.dpr,V.sc*V.dpr);f(x);return c};
const path=(x,p)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y));x.closePath()};
const mix=(c,f,k=1)=>`rgb(${c.map((v,i)=>(Math.min(255,v*k*T.wall[i])*(1-f)+T.haze[i]*f)|0)})`,mixL=(c,f)=>`rgb(${c.map((v,i)=>(v*(1-f)+T.haze[i]*f)|0)})`,fog=z=>cl((z-1)/12,0,.86);
const rand=n=>{const v=Math.sin(n*91.7+4.1)*43758.5453;return v-Math.floor(v)};
const BRICK=[[176,66,54],[226,178,120],[118,44,64],[205,110,62],[236,214,176],[92,58,96],[84,128,118],[214,150,84]],AWN=[['#d5202a','#fff'],['#2b7a6b','#fff'],['#33101f','#f5c33b'],['#c85a1e','#fff3d6']],SHUT=[[52,96,92],[150,52,48],[60,74,120],[196,140,60]],WASH=['#fff3e0','#d5202a','#4fa89a','#f5c33b','#7d6bb5','#f2a28e'];
const SIGNS=['DUMPLINGS','KARAOKE','FISH BALLS','TAILOR','NAILS','HOTPOT','BARBER','CAT CAFE','UMBRELLAS','LUCKY 88','BUBBLE TEA','LOCKSMITH','NAPS','NO PARKING'];
// endless rows of houses: house n on side d always looks the same. type: 0 plain, 1 balconies, 2 shutters, 3 old tiled shophouse
const rows={'-1':[],1:[]};
const house=(d,n,z0)=>{const len=1.05+rand(n)*.95,type=rand(n+17)*4|0;return {n,z0,type,z1:z0+len,h:type==3?400+rand(n+7)*110:660+rand(n+7)*430,c:BRICK[rand(n+3)*8|0],sh:SHUT[rand(n+23)*4|0],aw:AWN[rand(n+5)*4|0],sign:rand(n+9)<.62?SIGNS[rand(n+11)*SIGNS.length|0]:'',ne:rand(n+15)*4|0,cat:rand(n+19)<.3}};
function stock(dist){for(const d of [-1,1]){const r=rows[d];if(r.length&&r[0].z0>dist+NEAR+.01)r.length=0;while(r.length&&r[0].z1<dist+NEAR)r.shift();while(!r.length||r[r.length-1].z1<dist+FAR+2){const l=r[r.length-1];r.push(house(d,l?l.n+1:(d<0?0:500),l?l.z1:dist+NEAR))}}}
const S1=z=>1/(1+K*z),px=(X,s)=>V.cx+X*V.LW*s,py=(h,s)=>V.hor+(V.yN-V.hor-h)*s;
const bins=new Map,quad=(c,X,a,b,h0,h1)=>{let l=bins.get(c);if(!l)bins.set(c,l=[]);const x0=px(X,a),x1=px(X,b);l.push(x0,py(h0,a),x1,py(h0,b),x1,py(h1,b),x0,py(h1,a))};
const flush=()=>{for(const [c,l] of bins){g.fillStyle=c;g.beginPath();for(let i=0;i<l.length;i+=8){g.moveTo(l[i],l[i+1]);g.lineTo(l[i+2],l[i+3]);g.lineTo(l[i+4],l[i+5]);g.lineTo(l[i+6],l[i+7]);g.closePath()}g.fill()}bins.clear()};
const wall=(X,a,b,h0,h1)=>{const x0=px(X,a),x1=px(X,b);g.beginPath();g.moveTo(x0,py(h0,a));g.lineTo(x1,py(h0,b));g.lineTo(x1,py(h1,b));g.lineTo(x0,py(h1,a));g.closePath();g.fill()};
const flat=(X0,X1,z0,z1)=>{const a=S1(z0),b=S1(z1);g.beginPath();g.moveTo(px(X0,a),py(0,a));g.lineTo(px(X1,a),py(0,a));g.lineTo(px(X1,b),py(0,b));g.lineTo(px(X0,b),py(0,b));g.closePath();g.fill()};
const smears=[];
function drawHouse(d,b,dist){const r0=b.z0-dist,z0=Math.max(r0,NEAR),z1=Math.min(b.z1-dist,FAR+2);if(z1<=z0)return;const a=S1(z0),e=S1(z1),f=fog((z0+z1)/2),X=d*XB,h=b.h,old=b.type==3;
  if(px(X,e)<-40||px(X,e)>V.W+40)return;
  if(r0>NEAR){g.fillStyle=mix(b.c,f,.46);const x0=px(X,a),x1=px(d*(XB+2),a);g.beginPath();g.rect(Math.min(x0,x1),py(h,a),Math.abs(x1-x0),h*a);g.fill();if(r0<7)for(let k=0;k<3;k++)for(let y=h-70;y>250;y-=95){g.fillStyle=rand(b.n*31+k*7+y)<T.lit?mixL(T.LIT,f*.6):mixL(T.DIM,f);const wx=px(d*(XB+.25+k*.42),a),ww=.24*V.LW*a;g.fillRect(d>0?wx:wx-ww,py(y+30,a),ww,56*a)}}
  g.fillStyle=mix(b.c,f);wall(X,a,e,0,h);g.fillStyle=mix(b.c,f,.72);wall(X,a,e,0,150);
  if(old){g.fillStyle=mix([58,104,92],f);wall(d*(XB-.1),a,e,h-8,h+52)}else{g.fillStyle=mix(b.c,f,1.22);wall(X,a,e,h-26,h);g.fillStyle=mix(b.c,f,.62);wall(X,a,e,h-32,h-26)}g.fillStyle=mix(b.c,f,.62);wall(X,a,e,148,158);
  const zz=b.z0-dist,len=b.z1-b.z0,n=Math.max(3,Math.round(len/.3)),st=len/n,far=z0>4.5,mid=z0<3.2,sill=mix(b.c,f,T.sill||1.16),LIT=mixL(T.LIT,f*.5),DIM=mixL(T.DIM,f),SHOP=mixL(T.SHOP,f*.6),POST=mix([70,30,50],f),SHU=mix(b.sh,f),RAIL=mix([60,40,58],f),step=old?92:96,wh=old?46:58;
  if(old&&!far)for(let w=zz+.05;w<zz+len;w+=.1){if(w<NEAR||w>FAR)continue;quad(mix([40,76,70],f),d*(XB-.1),S1(w),S1(w+.035),h-8,h+52)}
  for(let c=0;c<n;c++){const w0=zz+c*st+st*.2,w1=zz+c*st+st*.8;if(w1<NEAR||w0>FAR)continue;const s0=S1(Math.max(w0,NEAR)),s1=S1(w1);
    if(w1-w0<.02)continue;
    for(let y=186,r=0;y<h-70;y+=step,r++){const id=b.n*13+c*5+r*17,lit=rand(id)<T.lit;if(!far)quad(sill,X,s0*1.012,s1*.99,y-7,y-1);quad(lit?LIT:DIM,X,s0,s1,y,y+wh);if(far)continue;
      quad(lit?'rgba(255,255,255,.4)':'rgba(255,214,190,.16)',X,s0,lerp(s0,s1,.45),y+wh*.5,y+wh);
      if(old){quad(POST,X,lerp(s0,s1,.46),lerp(s0,s1,.56),y,y+wh);quad(POST,X,s0,s1,y+wh*.5,y+wh*.5+4)}
      else if(b.type==2){quad(SHU,X,S1(Math.max(w0-.055,NEAR)),s0,y-2,y+wh+2);quad(SHU,X,s1,S1(w1+.055),y-2,y+wh+2)}
      else if(b.type==1){quad(RAIL,X,s0*1.03,s1*.97,y-12,y+15);if(rand(id+3)<.42)for(let i=0;i<3;i++){const q=rand(id+i*7),l=.08+i*.32;quad(WASH[q*6|0],X,lerp(s0,s1,l),lerp(s0,s1,l+.24),y-22-q*14,y+9)}else if(rand(id+4)<.4)quad(mix([86,132,70],f),X,lerp(s0,s1,.1),lerp(s0,s1,.9),y+13,y+24)}
      if(mid&&rand(id+9)<.13&&b.type!=1){quad(mix([216,218,214],f),X,s0,lerp(s0,s1,.66),y-44,y-12);quad(mix([92,98,108],f),X,lerp(s0,s1,.12),lerp(s0,s1,.42),y-38,y-18)}}
    quad(SHOP,X,s0*1.01,s1*.985,14,112);if(!far){quad(POST,X,lerp(s0,s1,.48),lerp(s0,s1,.54),14,112);quad(mix(b.sh,f,1.1),X,s0,s1,14,44)}}
  flush();
  // striped awnings, one per shop, with gaps between them
  let seat=null;
  if(z0<7)for(let c=0;c<n;c+=2){if(c+1>=n||rand(b.n*5+c)<.22)continue;const m=8,A0=zz+(c+.12)*st,Lw=st*1.76;seat??=A0+Lw*.5;for(let i=0;i<m;i++){const w0=A0+i*Lw/m,w1=A0+(i+1)*Lw/m;if(w1<NEAR||w0>FAR)continue;const s0=S1(Math.max(w0,NEAR)),s1=S1(Math.max(w1,NEAR)),Y=d*(XB-.17);g.fillStyle=b.aw[i%2];g.globalAlpha=1-f*.6;g.beginPath();g.moveTo(px(X,s0),py(146,s0));g.lineTo(px(X,s1),py(146,s1));g.lineTo(px(Y,s1),py(108,s1));g.lineTo(px(Y,s0),py(108,s0));g.fill();g.fillStyle=i%2?'#f3dcc8':b.aw[0];g.beginPath();g.moveTo(px(Y,s0),py(109,s0));g.lineTo(px(Y,s1),py(109,s1));g.lineTo(px(Y,s1),py(94,s1));g.lineTo(px(Y,s0),py(94,s0));g.fill();g.globalAlpha=1}}
  if(b.cat&&seat>NEAR+.25&&seat<4)cat(px(d*(XB-.09),S1(seat)),py(126,S1(seat)),S1(seat),-d,b.n);
  // blade sign
  const q=zz+len*.5;const sg=b.sign||T.neon&&SIGNS[b.n%12];if(sg&&q>NEAR+.1&&q<8){const s=S1(q),x0=px(X,s),w=(T.neon?42:34)*s,L=sg.length*22+18,y0=py(Math.max(176,old?168:200)+L,s),fx=d>0?x0-w-8*s:x0+8*s,ne=T.neon&&NEON[b.ne];g.fillStyle=INK;g.fillRect(d>0?x0-10*s:x0,y0+14*s,10*s,5*s);g.fillRect(d>0?x0-10*s:x0,y0+(L-20)*s,10*s,5*s);
    if(ne){g.globalAlpha=.75;g.drawImage(ne.g,fx-w*2,y0-L*.3*s,w*5,L*1.6*s);g.globalAlpha=1;if(q<6)smears.push([px(d*(XB-.5),s),py(0,s),s,ne.g])}
    g.fillStyle=INK;g.fillRect(fx-3*s,y0-3*s,w+6*s,(L+6)*s);g.fillStyle=ne?ne.c:b.aw[0]=='#33101f'?'#f5c33b':b.aw[0];g.fillRect(fx,y0,w,L*s);if(ne){g.strokeStyle='#fff';g.lineWidth=2.6*s;g.strokeRect(fx+4*s,y0+4*s,w-8*s,(L-8)*s)}
    g.fillStyle=ne||b.aw[0]=='#33101f'?INK:'#fff';g.font=`400 ${(ne?21:19)*s}px "Dela Gothic One","Arial Black",sans-serif`;g.textAlign='center';for(let i=0;i<sg.length;i++)g.fillText(sg[i],fx+w/2,y0+(26+i*22)*s)}}
// a cat on an awning, tail swinging
function cat(x,y,s,d,n){const c=['#2a1b22','#e08a3c','#f3e6d2'][n%3];g.save();g.translate(x,y);g.scale(s*d*1.1,s*1.1);g.lineJoin=g.lineCap='round';const tl=Math.sin(now*2.2+n)*9,shape=()=>{g.beginPath();g.ellipse(0,-15,13,16,0,0,TAU);g.fill();g.beginPath();g.arc(5,-36,11,0,TAU);g.moveTo(-5,-40);g.lineTo(-4,-53);g.lineTo(4,-46);g.lineTo(9,-46);g.lineTo(16,-52);g.lineTo(15,-38);g.closePath();g.fill()},tail=(w,k)=>{g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.moveTo(-9,-4);g.quadraticCurveTo(-26,2,-24+tl,-20);g.stroke()};
  tail(9.4,INK);g.fillStyle=INK;g.save();g.lineWidth=4.6;g.strokeStyle=INK;g.beginPath();g.ellipse(0,-15,13,16,0,0,TAU);g.stroke();g.beginPath();g.arc(5,-36,11,0,TAU);g.stroke();g.beginPath();g.moveTo(-5,-40);g.lineTo(-4,-53);g.lineTo(4,-46);g.lineTo(9,-46);g.lineTo(16,-52);g.lineTo(15,-38);g.stroke();g.restore();tail(5,c);g.fillStyle=c;shape();g.fillStyle=n%3?INK:'#f5c33b';g.beginPath();g.ellipse(1,-37,1.8,2.6,0,0,TAU);g.ellipse(10,-37,1.8,2.6,0,0,TAU);g.fill();g.restore()}
// things hung across the street, high above the heads
function hung(o){const s=S1(o.z),x0=px(-XB,s),x1=px(XB,s),y0=py(o.h,s),sag=52*s,at=u=>({x:lerp(x0,x1,u),y:y0+sag*4*u*(1-u)}),A=cl((7-o.z)*1.5,0,1)*cl((o.z+.62)*8,0,1);g.save();g.globalAlpha=A;g.lineCap=g.lineJoin='round';g.strokeStyle=T.wet?'#0b1226':INK;g.lineWidth=Math.max(1,3*s);g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo((x0+x1)/2,y0+sag*2,x1,y0);g.stroke();
  const n=o.kind=='wires'?0:7;for(let i=1;i<n;i++){const u=i/n+(rand(o.i*7+i)-.5)*.04,p=at(u),q=rand(o.i*11+i),sw=Math.sin(now*1.7+i+o.i)*.1;g.save();g.translate(p.x,p.y);g.rotate(sw);g.scale(s,s);
    if(o.kind=='lanterns'){if(!T.wall||T!==PLACES.market){g.save();g.globalAlpha=A*.6;g.drawImage(glow,-46,-22,92,92);g.restore()}g.fillStyle=INK;g.fillRect(-1.5,0,3,8);g.beginPath();g.ellipse(0,26,21.5,19.5,0,0,TAU);g.fill();g.fillStyle='#d5202a';g.beginPath();g.ellipse(0,26,18.6,16.6,0,0,TAU);g.fill();g.fillStyle='#f0545a';g.beginPath();g.ellipse(-3,26,8,16.4,0,0,TAU);g.fill();g.fillStyle='#f5c33b';g.fillRect(-9,7,18,5);g.fillRect(-9,40,18,5);g.fillRect(-1.5,45,3,14)}
    else{const c=WASH[q*6|0],k=rand(o.i*5+i*3)*4|0;g.beginPath();if(k==0){g.moveTo(-20,2);g.lineTo(-8,0);g.quadraticCurveTo(0,8,8,0);g.lineTo(20,2);g.lineTo(27,18);g.lineTo(17,23);g.lineTo(15,46);g.lineTo(-15,46);g.lineTo(-17,23);g.lineTo(-27,18)}else if(k==1){g.moveTo(-15,0);g.lineTo(15,0);g.lineTo(18,52);g.lineTo(4,52);g.lineTo(0,20);g.lineTo(-4,52);g.lineTo(-18,52)}else if(k==2){g.moveTo(-24,0);g.lineTo(24,0);g.lineTo(23,44);g.quadraticCurveTo(0,38,-23,46)}else{g.moveTo(-14,0);g.lineTo(-3,0);g.lineTo(-3,22);g.lineTo(8,28);g.lineTo(6,36);g.lineTo(-14,32)}
      g.closePath();g.strokeStyle=INK;g.lineWidth=5;g.stroke();g.fillStyle=c;g.fill();if(k==2){g.fillStyle='rgba(42,18,22,.18)';g.fillRect(-23,26,46,6)}}
    g.restore()}
  if(o.kind=='neon'){const p=at(.5),c=NEON[o.i&3],w=124*s,y=p.y+6*s,W2=['OPEN LATE','NO RAIN','GO GO GO','24 HOURS'][o.i&3];g.globalAlpha=A*.6;g.drawImage(c.g,p.x-w*1.2,y-w*.4,w*2.4,w*1.1);g.globalAlpha=A;g.fillStyle=INK;g.fillRect(p.x-w*.62,y-2*s,w*1.24,38*s);g.strokeStyle=c.c;g.lineWidth=2.6*s;g.strokeRect(p.x-w*.59,y+2*s,w*1.18,30*s);g.fillStyle=c.c;g.textAlign='center';g.font=`400 ${19*s}px "Dela Gothic One","Arial Black",sans-serif`;g.fillText(W2,p.x,y+24*s);if(o.z<6)smears.push([p.x,py(0,s),s*1.3,c.g])}
  if(o.kind=='wires'){g.beginPath();g.moveTo(x0,y0-22*s);g.quadraticCurveTo((x0+x1)/2,y0+sag*1.5,x1,y0+14*s);g.stroke();for(let i=0;i<3;i++){const u=.3+i*.07+rand(o.i+i)*.03,p=at(u);g.fillStyle=T.wet?'#0b1226':INK;g.beginPath();g.ellipse(p.x,p.y-8*s,6*s,9*s,.3,0,TAU);g.arc(p.x+3*s,p.y-17*s,5*s,0,TAU);g.fill()}}
  g.restore()}
// last stretch: a hanging bridge over the river
function bridge(dist){const st=7,ph=-(((dist%st)+st)%st),hz=z=>{const u=(((z-ph)%st)+st)%st/st;return 190+690*(2*u-1)**2};
  g.strokeStyle='rgba(190,200,255,.35)';g.lineCap='round';for(let i=0;i<26;i++){const y=V.hor+8+rand(i)*rand(i+40)*(V.H-V.hor),q=(y-V.hor)/(V.H-V.hor),x=((rand(i+80)+Math.sin(now*.6+i)*.01)*1.3-.15)*V.W;g.lineWidth=1+q*5;g.beginPath();g.moveTo(x,y);g.lineTo(x+20+q*110,y);g.stroke()}
  for(const d of [-1,1]){g.fillStyle=T.pave;flat(d*XR,d*(XB+.12),NEAR,30);g.fillStyle=T.joint;for(let z=-((dist%.44)+.44)%.44+NEAR+.88;z<5;z+=.44)if(z>NEAR)flat(d*XR,d*XB,z,z+.015*(1+z*.4))}
  return ()=>{const X=XB+.06;for(let k=3;k>=-1;k--){const z=ph+k*st+(ph+k*st<NEAR-1?0:0);if(z<NEAR+.02||z>FAR+6)continue;const s=S1(z),f=fog(z)*.8,c=mix([226,84,60],f,1.15),c2=mix([150,44,44],f,1.1);for(const [y,h2] of [[640,66],[880,70]]){g.fillStyle=c;g.fillRect(px(-X,s),py(y+h2,s),px(X,s)-px(-X,s),h2*s);g.fillStyle=c2;g.fillRect(px(-X,s),py(y+14,s),px(X,s)-px(-X,s),14*s)}
      for(const d of [-1,1]){const w=.2*V.LW*s,x=px(d*X,s)-w/2;g.fillStyle=c;g.fillRect(x,py(960,s),w,960*s);g.fillStyle=c2;g.fillRect(d>0?x:x+w*.66,py(960,s),w*.34,960*s);g.drawImage(glow,x+w/2-34*s,py(975,s)-34*s,68*s,68*s)}}
    for(const d of [-1,1]){g.strokeStyle=mix([240,226,214],.15);const N=60,a=z=>{const s=S1(z);return [px(d*X,s),py(hz(z),s),s]};for(let z=Math.ceil((NEAR+dist)/.35)*.35-dist;z<9;z+=.35){const [x,y,s]=a(z);g.globalAlpha=cl((9-z)/4,0,.8);g.lineWidth=Math.max(.7,2.6*s);g.beginPath();g.moveTo(x,y);g.lineTo(x,py(64,s));g.stroke()}g.globalAlpha=1;g.lineJoin='round';for(let i=0;i<N;i++){const z0=NEAR+(FAR-NEAR)*(i/N)**1.7,z1=NEAR+(FAR-NEAR)*((i+1)/N)**1.7,p=a(z0),q=a(z1);g.lineWidth=Math.max(1,11*p[2]);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(q[0],q[1]);g.stroke()}
      g.fillStyle=mix([226,84,60],.1,1.1);wall(d*X,S1(NEAR),S1(FAR),58,70);wall(d*X,S1(NEAR),S1(FAR),28,36);for(let z=Math.ceil((NEAR+dist)/.35)*.35-dist;z<8;z+=.35)quad(mix([170,56,50],fog(z)),d*X,S1(z),S1(z+.05),0,62);flush()}}}
function street(dist,t){now=t;const W=V.W,H=V.H;g.drawImage(sky,0,0,W,H);stock(dist);smears.length=0;
  g.fillStyle=T.ground;g.fillRect(0,V.hor,W,H-V.hor);
  const ph=(st,o=0)=>-(((dist-o)%st)+st)%st,over=T.bridge&&bridge(dist);
  if(!T.bridge)for(const d of [-1,1]){g.fillStyle=T.pave;flat(d*XR,d*(XB+.1),NEAR,FAR);g.fillStyle=T.joint;for(let z=ph(.22)+NEAR+.22*4;z<4.5;z+=.22)if(z>NEAR)flat(d*XR,d*XB,z,z+.012*(1+z*.4))}
  // road in flat steps of haze
  g.fillStyle=T.road;flat(-XR,XR,NEAR,60);g.fillStyle=T.deep;g.globalAlpha=.55;flat(-XR,XR,1.5,60);flat(-XR,XR,3.4,60);g.globalAlpha=1;g.fillStyle=`rgba(${T.haze},.3)`;flat(-XR,XR,6,60);flat(-XR,XR,10,60);
  // repairs and tyre marks: the asphalt is never clean
  for(let i=Math.ceil((dist+NEAR)/1.9),z;(z=i*1.9-dist)<7;i++){const q=rand(i*3+1),x=-1.2+rand(i*5)*2.2,a=Math.max(z,NEAR),b=z+.3+q*.5;if(b<=a)continue;g.fillStyle=q<.5?'rgba(0,0,0,.16)':'rgba(255,235,215,.055)';flat(x,x+.24+q*.4,a,b)}
  g.fillStyle=T.line;for(const l of [-.5,.5])for(let z=ph(.62)-.62;z<9;z+=.62){const a=Math.max(z,NEAR),b=z+.3;if(b>a)flat(l-.022,l+.022,a,b)}
  if(!T.bridge)for(let z=ph(11,5);z<9;z+=11)if(z+.42>NEAR)for(let i=0;i<9;i++)flat(-1.44+i*.34,-1.44+i*.34+.17,Math.max(z,NEAR),z+.42);
  for(let z=ph(6.3,2);z<5;z+=6.3)if(z>NEAR){const p=project(.98,z);g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.ellipse(p.x,p.y,34*p.s,12*p.s,0,0,TAU);g.fill();g.strokeStyle=T.deep;g.lineWidth=4*p.s;g.stroke()}
  for(const d of [-1,1]){g.fillStyle=T.line;flat(d*XR,d*(XR-.045),NEAR,30);g.fillStyle=T.edge;flat(d*XR,d*(XR+.07),NEAR,30);g.fillStyle='#d5202a';for(let z=ph(1.24)-1.24;z<7;z+=1.24){const a=Math.max(z,NEAR),b=z+.62;if(b>a)flat(d*XR,d*(XR+.07),a,b)}}
  // the end of the street glows in three flat rings
  const ring=()=>{for(const [r,a] of [[Math.min(W*.24,130),.16],[Math.min(W*.16,88),.26],[Math.min(W*.09,50),.5]]){g.fillStyle=`rgba(${T.end},${a})`;g.beginPath();g.ellipse(V.cx,V.hor,r,r*.72,0,0,TAU);g.fill()}};
  if(T.bridge){ring();over()}else{const all=[];for(const d of [-1,1])for(const b of rows[d])all.push([d,b]);all.sort((a,b)=>b[1].z0-a[1].z0);for(const [d,b] of all)drawHouse(d,b,dist);ring()}
  if(T.wet)puddles(dist,t)}
// wet road: light runs down from every sign, drops leave rings
function puddles(dist,t){g.save();g.globalCompositeOperation='lighter';for(const [x,y,s,im] of smears){g.globalAlpha=.6;g.drawImage(im,x-60*s,y-70*s,120*s,520*s)}g.restore();
  g.strokeStyle='#bfe0ef';for(let i=0;i<(calm?6:20);i++){const c=t*1.7+rand(i)*9,q=c%1,k=Math.floor(c),z=-.55+rand(i*3+k)*3,p=project((rand(i*7+k)-.5)*3,z);g.globalAlpha=.5*(1-q);g.lineWidth=2.4*p.s;g.beginPath();g.ellipse(p.x,p.y,q*30*p.s,q*11*p.s,0,0,TAU);g.stroke()}g.globalAlpha=1}
function rainfall(t){const W=V.W,H=V.H;g.strokeStyle='#cfe6f7';g.lineCap='round';for(let k=0;k<2;k++){g.lineWidth=k?3.2:1.7;g.globalAlpha=k?.5:.34;g.beginPath();for(let i=0;i<(calm?14:k?22:46);i++){const v=k?2.1:1.4,u=(rand(i+k*90)+t*v*(.85+rand(i+30)*.3))%1.15,l=k?62:36,x=(rand(i*3+k*50)*1.25-.1)*W-u*70,y=u*(H+90)-70;g.moveTo(x,y);g.lineTo(x-l*.16,y+l)}g.stroke()}g.globalAlpha=1}
function props(dist){const out=[],st=1.7;for(const d of T.bridge?[]:[-1,1]){const o=d>0?.85:0;for(let i=Math.ceil((dist+NEAR+.15-o)/st),z;(z=i*st+o-dist)<9;i++){const tree=rand(i*3+d)<.5;out.push({prop:tree?'tree':'lamp',d,z,note:!tree&&rand(i*7+d)<.6})}}
  if(T.over.length)for(let i=Math.ceil((dist-.6)/2.7),z;(z=i*2.7-dist)<7;i++)out.push({z,i:Math.abs(i),h:716+rand(i+60)*70,kind:T.over[Math.abs(i)%T.over.length],hung:1});return out}
function prop(o){const p=project(o.d*(XR+.27),o.z),k=p.s*V.LW/150,s=S[o.prop];if(!s.img)return;g.save();g.translate(p.x,p.y);g.scale(k*(o.prop=='lamp'?-o.d:1),k);g.globalAlpha=cl((o.z-NEAR-.1)*6,0,1)*cl((9-o.z)/2,0,1);if(o.prop=='tree'){g.fillStyle='rgba(30,8,20,.3)';g.beginPath();g.ellipse(0,0,44,10,0,0,TAU);g.fill()}g.drawImage(s.img,-s.ox,-s.oy,s.W,s.H);if(o.prop=='lamp'){g.drawImage(glow,-52-46,-318-40,92,92);if(o.note){g.scale(-o.d,1);const n=S.note;if(n.img)g.drawImage(n.img,-n.ox,-124-n.oy,n.W,n.H)}}g.restore();g.globalAlpha=1}
// flat sky: rings of colour around the sun, a sharp skyline
const paintSky=()=>layer(x=>{const {W,H,hor:h}=V,R=Math.min(W*.27,190),r=Math.min(W*(T.or||.2),T.or*704||140),sx=V.cx+(T.ox||0)*W,sy=T.orb?h-r*T.oy:h+20;x.fillStyle=T.sky[0];x.fillRect(0,0,W,H);
  T.sky.slice(1).forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.arc(T.ox?V.cx:sx,T.ox?h+20:sy,R*[4.3,3.3,2.5,1.85,1.35][i]*(W>760?1.35:1),0,TAU);x.fill()});
  if(T.twinkle){x.fillStyle='#e9ecff';for(let i=0;i<60;i++){x.globalAlpha=.35+rand(i+9)*.6;x.beginPath();x.arc(rand(i)*W,rand(i+100)*h*.9,.9+rand(i+200)*1.5,0,TAU);x.fill()}x.globalAlpha=1}
  if(T.orb){x.fillStyle=T.orb;x.beginPath();x.arc(sx,sy,r,0,TAU);x.fill();if(T.twinkle){x.fillStyle='#e6dcc0';for(const [a,b,q] of [[-.3,-.2,.2],[.28,.24,.26],[.1,-.5,.13]]){x.beginPath();x.arc(sx+a*r,sy+b*r,q*r,0,TAU);x.fill()}}}
  const cloud=(cx,cy,k)=>{for(const [c,o] of [[T.cloud[1],7],[T.cloud[0],0]]){x.fillStyle=c;x.beginPath();for(const [a,b,r] of [[-60,6,24],[-28,-10,34],[14,-16,40],[54,0,28],[84,10,18]]){x.moveTo(cx+(a+r)*k,cy+(b+o)*k);x.arc(cx+a*k,cy+(b+o)*k,r*k,0,TAU)}x.rect(cx-76*k,cy+(6+o)*k,170*k,22*k);x.fill()}};
  if(T.wet){for(let i=-1;i<6;i++)cloud(i*W*.24,h*.12+rand(i+3)*24,1.5)}else{cloud(V.cx-W*.27,h*.62,.62);cloud(V.cx+W*.3,h*.44,.8);if(W>760){cloud(V.cx-W*.4,h*.35,1);cloud(V.cx+W*.44,h*.8,.6)}}
  T.far.forEach((c,j)=>{const m=j?.66:1,o=j*40;for(let i=-1;i*30<W+40;i++){const a=(24+rand(i+o)*62)*m*(T.bridge?1.25:1);x.fillStyle=c;x.fillRect(i*30,h-a+4,27,a+10);if(rand(i+o+5)<.3)x.fillRect(i*30+12,h-a-14,3,20);if(T.lit>.45){x.fillStyle=`rgba(${T.LIT},.8)`;for(let k=0;k<5;k++)if(rand(i*9+k+o)<.5)x.fillRect(i*30+4+(k%3)*8,h-a+10+k*9,3,4)}}})});
function resize(){const cw=innerWidth,ch=innerHeight;V.dpr=Math.min(devicePixelRatio||1,2.5)*V.q;cv.width=cw*V.dpr;cv.height=ch*V.dpr;V.sc=Math.min(cw/500,ch/790);const W=V.W=cw/V.sc,H=V.H=ch/V.sc;V.cx=W/2;V.yN=H*.87;V.hor=H*.235;V.LW=W>760?176:Math.min(143,W*.286);sky=paintSky()}
V.place=n=>{if(T===PLACES[n]&&sky)return;T=PLACES[n];sky=paintSky()};

/* ── drawing helpers ── */
function text(s,x,y,z,{a=1,fill='#33101f',line='#fff',r=0}={}){g.save();g.translate(x,y);if(r)g.rotate(r);g.font=`400 ${z}px "Dela Gothic One","Arial Black",sans-serif`;g.textAlign='center';g.globalAlpha=a;g.lineJoin='round';g.lineWidth=z*.28;g.strokeStyle=line;g.strokeText(s,0,0);g.fillStyle=fill;g.fillText(s,0,0);g.restore()}
function starAt(x,y,r,a=1,c='#f5c33b'){g.globalAlpha=a;g.beginPath();for(let i=0;i<10;i++){const q=i%2?r*.45:r,b=-Math.PI/2+i*Math.PI/5;g.lineTo(x+Math.cos(b)*q,y+Math.sin(b)*q)}g.closePath();g.lineJoin='round';g.lineWidth=r*.6;g.strokeStyle='#fff';g.stroke();g.fillStyle=c;g.fill();g.globalAlpha=1}
const strip=(x0,z0,x1,z1,w)=>{path(g,[project(x0-w,z0),project(x0+w,z0),project(x1+w,z1),project(x1-w,z1)])};

function lanes(st){for(const w of st.warn||[]){const q=cl(w.q,0,1),c=w.red?'232,26,38':'255,240,200',e=project(w.from,.9),gr=g.createLinearGradient(0,e.y,0,V.yN);gr.addColorStop(0,`rgba(${c},${.12+.2*q})`);gr.addColorStop(1,`rgba(${c},${.3+.4*q})`);g.fillStyle=gr;strip(w.from,.9,w.to,-.2,.41);g.fill();
    for(let i=0;i<5;i++){const u=((i/5+st.t*1.1)%1),z=.9*(1-u)-.05,x=w.from+(w.to-w.from)*u,p=project(x,z),s=p.s*30;g.globalAlpha=(.35+.6*q)*Math.sin(u*3.14);g.strokeStyle=w.red?'#fff':'#d5202a';g.lineWidth=7*p.s;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(p.x-s,p.y-s*.45);g.lineTo(p.x,p.y);g.lineTo(p.x+s,p.y-s*.45);g.stroke();g.globalAlpha=1}
    if(w.red&&Math.round(st.hero?.x??0)!=w.to)sign(w.to,'!')}
  for(const c of st.cars||[])if(c.z>1.15&&c.z<5){const a=cl((5-c.z)*1.2,0,1)*(.55+.45*Math.sin(st.t*14));g.globalAlpha=a*.8;g.fillStyle='#ffb52e';strip(c.x,Math.min(c.z,1.5),c.x,.82,.4);g.fill();g.globalAlpha=1}}
function sign(x,ch){const p=project(x,.02);g.fillStyle='#fff';g.strokeStyle='#d5202a';g.lineWidth=9;g.lineJoin='round';g.beginPath();g.moveTo(p.x,p.y-64);g.lineTo(p.x+36,p.y-4);g.lineTo(p.x-36,p.y-4);g.closePath();g.stroke();g.fill();text(ch,p.x,p.y-13,34,{fill:'#d5202a',line:'#fff'})}
function car(c,t){const p=project(c.x,c.z),k=p.s*V.LW/150,s=S['v_'+c.k];if(!s?.img||p.y-260*k>V.H)return;g.save();g.translate(p.x,p.y);g.scale(k,k);g.globalAlpha=cl((7-c.z)/1.2,0,1);g.fillStyle='rgba(20,4,12,.45)';g.beginPath();g.ellipse(0,0,80,13,0,0,TAU);g.fill();g.translate(0,-Math.abs(Math.sin(t*17+c.p))*2.4);g.rotate((c.tilt||0));const L=cl((3-c.z)/2,0,1);if(c.z>.05){g.globalAlpha*=1;for(const d of [-47,47])g.drawImage(glow,d-52,-41-52,104,104)}fig([[s,0,0]],g.globalAlpha,c.hit||0);if(L>0&&c.z>0){g.globalAlpha=L*.8;for(const d of [-47,47])g.drawImage(glow,d-30,-41-30,60,60)}g.restore();g.globalAlpha=1}

function foe(f,t){const ko=f.st=='ko',p=project(f.x,f.z),k=p.s/.55*V.LW/152;g.save();g.translate(p.x,p.y);g.scale(k,k);const roll=cl(f.lean||0,-1,1)*.07,bob=Math.sin(t*15)*1.3;
  g.fillStyle='rgba(20,4,12,.45)';g.beginPath();g.ellipse(0,2,78,12,0,0,TAU);g.fill();g.rotate(roll+(f.bump||0)*Math.sin(t*60)*.05);
  const rec=f.rec||0,dz=ko||f.stun>0,air=f.air||f.gone,face=dz?1:f.fear>0?2:f.hit>.12||f.ow>0?5:rec>.12||f.mad>0?4:f.st!='ko'&&f.aim>.35&&!f.low?3:f.low?2:f.aim>.35?3:0,duck=f.duck||0,poke=f.poke||0,look=cl((f.aimX||0),-1,1)*3,up=f.aim||0,K2=1.36,a=ko?cl((1.25-f.t)*3,0,1):1;g.save();
  if(!air&&duck<1){if(duck>0){g.beginPath();g.rect(-200,-520,400,426);g.clip();g.translate(0,duck*210)}if(ko){g.translate((f.dir||1)*f.t*150,-70-Math.sin(Math.min(1,f.t)*3.14)*190+f.t*30);g.rotate(f.t*7*(f.dir||1));g.translate(0,70)}else g.translate((f.shove||0)*12,-20+bob-(f.shove||0)*14);if(f.shove)g.rotate(f.shove*.14);if(f.fear>0&&!poke)g.translate(Math.sin(t*47)*2.2,-f.fear*5);if(poke)g.rotate(poke*(f.pd||1)*.16);g.scale(K2*(1+poke*.05),K2*(1-poke*.07));
  const hy=-92,parts=[[S['b_'+f.k],0,0],[S[(f.k=='riot'?'r_':'f_')+face],look*.6,hy-rec*3+poke*2,look*.012+(dz?Math.sin(t*9)*.06:0)]];if(!ko&&f.k=='riot')parts.push([S.helm,look*.6,hy-52-rec*3,look*.012]);
  if(poke)parts.unshift(...[-1,1].map(q=>[S.ca,q*43,-94,-q*(2.1+Math.sin(t*30+q)*.25),q*.8,.8]));else parts.push([S['g_'+f.k],look*2.2,-74+(1-up)*13-(ko?20:0)+rec*6,look*.05,1+rec*.07]);fig(parts,a,f.hit);if(f.sh>0)fig([[S['sh'+Math.min(2,f.sh)],-4,-60,-.03,.82]],a,f.hit);
  if(rec>.3){g.globalAlpha=rec;starBurst(look*2.2,-78+rec*6,30*rec+14);g.globalAlpha=1}if(dz)for(let i=0;i<4;i++){const b=t*5+i*TAU/4;starAt(Math.cos(b)*44,-160+Math.sin(b)*12,8,a)}}g.restore();
  fig([[S.pc,0,bob*.5]]);if(duck>0)peek(f,t,bob*.5);const on=Math.sin(t*16)>0;for(const d of [-1,1]){const l=on==(d>0),x=d*24,y=-104+bob*.5;g.fillStyle='#fff';g.beginPath();g.roundRect(x-22,y-9,44,18,6);g.fill();g.fillStyle=d<0?(l?'#ff4a4a':'#8f1019'):(l?'#6fa2ff':'#1f3f8f');g.beginPath();g.roundRect(x-18,y-5,36,10,3);g.fill();if(l){g.globalAlpha=.9;g.drawImage(glow,x-44,y-44,88,88);g.globalAlpha=1}}
  g.restore()}
// his eyes in the back window while he hides in the car
function peek(f,t,y0){const s=S['f_'+(f.fear>0?2:0)],q=x=>(x-95)*.86,w=y=>(y-124)*.86+y0;if(!s.img)return;g.save();g.beginPath();g.moveTo(q(56),w(19));g.quadraticCurveTo(q(95),w(11),q(134),w(19));g.lineTo(q(145),w(48));g.lineTo(q(45),w(48));g.closePath();g.save();g.clip();g.fillStyle='#1b2440';g.fillRect(-60,-110,120,60);const k=.6,n=f.fear>0&&!calm?Math.sin(t*44)*1.3:0;g.drawImage(s.img,-s.ox*k+n+(f.fear>0?15:0),w(52)-s.oy*k+(f.fear>0?7:24),s.W*k,s.H*k);g.fillStyle='rgba(190,215,255,.22)';g.beginPath();g.moveTo(q(62),w(16));g.lineTo(q(80),w(16));g.lineTo(q(64),w(50));g.lineTo(q(46),w(50));g.fill();g.restore();g.strokeStyle=INK;g.lineWidth=3;g.stroke();g.restore()}
function hpBar(f,x,y){const n=f.max||f.hp,w=66,c=w/n;g.fillStyle='#fff';g.beginPath();g.roundRect(x-w/2-4,y-4,w+8,17,6);g.fill();for(let i=0;i<n;i++){const on=i<f.hp,was=on||i<(f.was||0);g.fillStyle=on?'#d5202a':was?'#ffb52e':'#cdb9bd';g.fillRect(x-w/2+i*c+1,y,c-2,9);if(on){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x-w/2+i*c+1,y+1.4,c-2,2.4)}}}
function starBurst(x,y,r){for(const [q,c] of [[r,'#fff'],[r*.62,'#ffb52e'],[r*.34,'#fff']]){g.fillStyle=c;g.beginPath();for(let i=0;i<16;i++){const b=i/16*TAU+.2,d=i%2?q*.45:q;g.lineTo(x+Math.cos(b)*d,y+Math.sin(b)*d)}g.fill()}}

const runLegs=(ph,by)=>{const u=Math.sin(ph),out=[];for(const d of [-1,1]){const l=Math.max(0,u*d),x=d*17;out.push(l>.18?[S.l1,x,-104+by,d*.05,d,.72+l*.3]:[S.l0,x,by*.3,d*.03,d,1-l*.4])}return u>0?out.reverse():out};
function heroBack(h,t){if(h.ram)return ramming(h,t);const p=project(h.x,h.z||0),op=h.open||0,ln=cl(h.lean||0,-1,1),ph=h.ph??t*11.5,sw=Math.sin(ph),z=V.LW/152*p.s;g.save();g.translate(p.x,p.y);g.scale(z,z);g.fillStyle='rgba(12,2,8,.5)';g.beginPath();g.ellipse(0,2,58,11,0,0,TAU);g.fill();if(h.h)g.translate(0,-h.h);g.rotate(ln*.17);
  const by=-Math.abs(Math.cos(ph))*11+(h.hurt||0)*5,a=h.blink?.5:1;
  if(op>.02){const k=.35+.65*op+(h.kick||0)*.09,uy=-172+by+(h.kick||0)*8;if(h.perfect>0){const q=150*k;g.globalAlpha=h.perfect;g.drawImage(glow,-q*1.25,uy-q*1.25,q*2.5,q*2.5);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(0,uy,q*(1.05-h.perfect*.12),0,TAU);g.stroke();g.globalAlpha=1}fig([[S.umb,0,uy,h.spin||0,k]],1,(h.kick||0)*.14)}
  const arms=op>.02?[[S.arm,34,-182+by,-1.05-.2*op,.95]]:[[S.shut,62+sw*3,-96+by-sw*9,.22+ln*.1+sw*.12],[S.arm,38,-180+by,1.24-sw*.22,.95]];
  fig([...arms,...runLegs(ph,by),baby(h,by,sw),[S.tb,0,-94+by,sw*.025],[S.el,-37,-178+by,.3+sw*.05],[S.tail,0,-184+by,(h.sway||0)+sw*.05,1,.76],[S.hb,0,-184+by,-ln*.12-sw*.035+(h.hurt||0)*.12]],a,(h.hurt||0)*.7);g.restore()}
const baby=(h,by,sw=0,x=-49,y=-146)=>[S['y'+(h.baby||0)],x,y+by*1.25,-.16+sw*.05,1,1,1];
// The ram. h.ram: {d: side the cop is on, crouch, aim: hip carry -> lance, stuck: tip is in his uniform, up: lance -> held overhead, rush, tip:{x,z,h}}
const reach=(sx,sy,x,y,w=.9)=>[S.arm,sx,sy,Math.atan2(y-sy,x-sx),Math.hypot(x-sx,y-sy)/66,w];
function ramming(h,t){const R=h.ram,d=R.d,p=project(h.x,h.z,h.h||0),z=V.LW/152*p.s,run=h.ph,c=R.crouch,up=R.up,still=R.stuck||up>0,by=still?0:-Math.abs(Math.cos(run))*9,T=project(R.tip.x,R.tip.z,R.tip.h);
  if(R.rush>0&&!calm)for(let i=3;i>0;i--){const u=h.z-i*.1;if(u<0)continue;const q=project(h.x-(R.vx||0)*i*.02,u,(h.h||0)*.6),k=V.LW/152*q.s;g.save();g.translate(q.x,q.y);g.scale(k*d,k);g.globalAlpha=(.3-i*.07)*R.rush;for(const [s,x,y] of [[S.lb,0,0],[S.tb,0,-94],[S.hb,0,-168]])if(s.sil)g.drawImage(s.sil,x-s.ox,y-s.oy,s.W,s.H);g.restore()}
  g.save();g.translate(p.x,p.y);g.scale(z*d,z);g.fillStyle='rgba(12,2,8,.45)';g.beginPath();g.ellipse(0,2,60,11,0,0,TAU);g.fill();
  // the shaft always points at the exact spot the rules give, so the tip lands where he is hit
  const lx=(T.x-p.x)/z*d,ly=(T.y-p.y)/z,hx=lerp(60,56,up),hy=lerp(-108+c*10,-206,up)+by,D=Math.hypot(lx-hx,ly-hy),a=lerp(-1.35,Math.atan2(ly-hy,lx-hx),R.aim),len=cl(lerp(1,still?D/144:Math.min(1.3,D/144),R.aim),.45,1.7),fx=hx+Math.cos(a)*46,fy=hy+Math.sin(a)*46;
  const sy=-180+by+c*15,lean=c*.2*(1-up),strain=up>0?Math.sin(t*34)*1.4*up:0;
  const legs=up>.5?[[S.lb,0,0]]:runLegs(R.stuck?1.25:run,by),body=[baby(h,by,0,-49,-146+c*12),[S.tb,0,-94+by+c*5,lean*.6+strain*.006,1,1-c*.08],[S.el,-37,-178+by+c*14,.3],[S.tail,0,-184+by+c*20,-lean*.9-R.rush*.5,1,.76]],head=[S.hb,0,-184+by+c*20,lean+(up?-.14*up:0)+strain*.008];
  const L=144*len,tx=hx+Math.cos(a)*L,ty=hy+Math.sin(a)*L;
  if(R.rush>0){g.save();g.translate(tx,ty);g.rotate(a);g.globalAlpha=R.rush*.9;g.drawImage(glow,-95,-95,190,190);for(const [q,w,c] of [[1,9,'#fff'],[.62,6,'#ffd86b']]){const j=Math.sin(t*60+q*9)*3;g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.globalAlpha=R.rush*.85;g.beginPath();g.moveTo(-104*q,-46*q-j);g.quadraticCurveTo(4,-30*q,26*q+8,0);g.quadraticCurveTo(4,30*q,-104*q,46*q+j);g.stroke()}g.restore();g.globalAlpha=1}
  if(!R.open)fig([[S.shut,hx+strain,hy,a+Math.PI/2,1.25,len]]);
  g.save();g.rotate(lean*.5);fig([...legs,...body,head]);g.restore();
  fig([reach(38,sy,hx+strain,hy+4)]);
  if(R.open){fig([[S.umb,hx+6,hy-92,t*7,.3+.7*R.open]])}
  g.restore();
  if(h.hit>0){starBurst(T.x,T.y,(50*h.hit+16)*z)}}
// cop off his feet: folded over the tip, then thrown. a: {x,z,h,r,k,d,limp,a}
function hang(a,f,t){const p=project(a.x,a.z,a.h),k=p.s*V.LW/152*1.42*a.k,w=a.limp?Math.sin(t*5)*.12:Math.sin(t*24),hd=a.limp?-1.75+w:-.72+w*.07,riot=f.k=='riot',vest=/burst|riot|sniper/.test(f.k)?'burst':'patrol';
  g.save();g.translate(p.x,p.y);g.scale(k*a.d,k);g.rotate(a.r||0);const al=a.a??1,hit=f.hit||0,L=a.limp?.12:.5;
  fig([[S.cl,44,8,-.3+w*L,.95],[S.ca,-44,10,.5-w*L,.95]],al,hit);fig([[S['fold_'+vest+a.d],0,0]],al,hit);fig([[S.cl,60,10,.12-w*L,.95],[S.ca,-56,14,-.05+w*L,.95]],al,hit);
  g.translate(-60,8);g.rotate(hd);fig([[S[(riot?'r_':'f_')+(a.limp?1:2)],0,4],...(riot?[[S.helm,0,-48]]:[])],al,hit);if(a.limp)for(let i=0;i<4;i++){const b=t*5+i*TAU/4;starAt(Math.cos(b)*44,-72+Math.sin(b)*12,8,al)}g.restore()}
function pick(b,t){const p=project(b.x,b.z,86),f=project(b.x,b.z),s=p.s,q=74*s;g.fillStyle='rgba(12,2,8,.4)';g.beginPath();g.ellipse(f.x,f.y,30*s,9*s,0,0,TAU);g.fill();g.save();g.translate(p.x,p.y+Math.sin(t*5)*5);g.scale(s,s);g.drawImage(glow,-120,-120,240,240);
  for(let i=0;i<10;i++){const a=i/10*TAU+t*.9;g.fillStyle=i%2?'#fff':'#ffd86b';g.beginPath();g.moveTo(Math.cos(a-.1)*44,Math.sin(a-.1)*44);g.lineTo(Math.cos(a)*(66+Math.sin(t*6+i)*5),Math.sin(a)*(66+Math.sin(t*6+i)*5));g.lineTo(Math.cos(a+.1)*44,Math.sin(a+.1)*44);g.fill()}
  g.fillStyle='#fff';g.beginPath();g.arc(0,0,48,0,TAU);g.fill();const m=g.createRadialGradient(-12,-16,4,0,0,44);m.addColorStop(0,'#fff6cf');m.addColorStop(.5,'#f5c33b');m.addColorStop(1,'#b97f16');g.fillStyle=m;g.beginPath();g.arc(0,0,42,0,TAU);g.fill();
  if(b.kind=='heart'){g.fillStyle='#d5202a';g.beginPath();g.moveTo(0,24);g.bezierCurveTo(-34,2,-26,-24,-8,-20);g.quadraticCurveTo(-1,-18,0,-10);g.quadraticCurveTo(1,-18,8,-20);g.bezierCurveTo(26,-24,34,2,0,24);g.fill()}else fig([[S.shut,0,26,.6,.42]]);g.restore()}
function heroFront(h,t){const p=project(h.x,h.z||0),k=V.LW/152*p.s,m=h.smash,by=m?-m.hop*10:-Math.abs(Math.sin(t*3))*2.4,f=h.turn??1;g.save();g.translate(p.x,p.y);g.scale(k,k);g.fillStyle='rgba(12,2,8,.5)';g.beginPath();g.ellipse(0,2,64,11,0,0,TAU);g.fill();g.scale(Math.max(.06,Math.abs(f)),1);
  const mood=h.mood&&h.mood!='calm'?h.mood:t%3.6<.13?'blink':'calm',hold=[[S.arm,-41,-176+by,1.86,.8,-.9],[S['y'+(h.baby||0)],-25,-95+by,-.3,.9,.9,1],[S.arm,-57,-112+by,.02,.86,.92]];
  if(m){const a=m.a,hx=38+Math.cos(a)*52,hy=-176+by+Math.sin(a)*52,ln=m.lean;fig([[S.lf,0,0]]);g.translate(0,-84);g.rotate(ln*.09);g.translate(0,84);
    const club=[[S.shut,hx,hy,m.u+Math.PI/2,.92],[S.arm,38,-176+by,a,.8,.95]],body=[[S.tf,0,-94+by],[S['h_'+mood],2+ln*5,-184+by,ln*.07+Math.sin(t*50)*.012*m.yell]];
    fig([...body,...hold,...club]);if(m.hit>0){const q=137;starBurst(hx+Math.cos(m.u)*q,hy+Math.sin(m.u)*q,16+34*m.hit)}g.restore();return}
  fig([[S.umb,34,-262+by,t*.5,.94]]);g.lineCap='round';g.strokeStyle=INK;g.lineWidth=10;g.beginPath();g.moveTo(34,-262+by);g.lineTo(62,-136+by);g.stroke();g.strokeStyle='#e3e7ec';g.lineWidth=5;g.stroke();
  fig([[S.lf,0,0],[S.tf,0,-94+by],[S['h_'+mood],2,-184+by,Math.sin(t*1.6)*.02],...hold,[S.arm,40,-176+by,1.1,.62],[S.arm,57,-146+by,-1.25,.6]]);g.restore()}
// shout balloon above her head, one more word with every knock; m = her mouth on screen
function shout(q,m,t){const n=q.n,j=calm?0:Math.sin(t*70)*3*Math.max(0,1-q.t*3),pop=1+.2*Math.max(0,1-q.t*6),rx=Math.min(150,V.W*.31),ry=44+n*23,x=cl(m.x+rx*1.05,rx*1.22+4,V.W-rx*1.22-4)+j,y=Math.max(ry*1.25+6,m.y-m.k*88-ry*1.12);g.save();g.lineJoin='round';
  const star=()=>{g.beginPath();for(let i=0;i<30;i++){const a=i/30*TAU-.05,o=i%2?1.09+rand(i)*.13:.93;g.lineTo(Math.cos(a)*rx*o,Math.sin(a)*ry*o)}g.closePath()},tail=()=>{g.beginPath();g.moveTo(-rx*.42,ry*.6);g.lineTo(m.x+m.k*80-x,m.y-m.k*14-y);g.lineTo(-rx*.04,ry*.8);g.closePath()};
  g.translate(x,y);g.scale(pop,pop);g.fillStyle='#fff';g.strokeStyle=INK;g.lineWidth=9;star();g.stroke();tail();g.stroke();g.fill();star();g.fill();
  const z=44,h0=-(n-1)*z*.5+z*.36;g.rotate(-.05);g.textAlign='center';["I'LL",'KILL','YOU!'].slice(0,n).forEach((w,i)=>{g.font=`400 ${z*(i==n-1?1.1:.96)}px "Dela Gothic One","Arial Black",sans-serif`;g.fillStyle=i==1?'#d5202a':INK;g.fillText(w,0,h0+i*z)});g.restore()}

function shot(b,t){const hz=z=>100+cl(z,0,1.2)*215,h=hz(b.z),p=project(b.x,b.z,h),f=project(b.x,b.z),s=(p.s*.75+.28)*1.12;g.fillStyle='rgba(12,2,8,.38)';g.beginPath();g.ellipse(f.x,f.y,15*s,6*s,0,0,TAU);g.fill();
  const q=project(b.x-(b.vx||0)*.16/(Math.abs(b.vz)||1),b.z+(b.own?-1:1)*(b.gold?.3:.2),hz(b.z+(b.own?-1:1)*(b.gold?.3:.2))),dx=p.x-q.x,dy=p.y-q.y,L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L,w=(b.gold?17:b.red?15:9)*s,gr=g.createLinearGradient(q.x,q.y,p.x,p.y),c=b.gold?'255,255,255':b.own?'255,255,255':b.red?'240,30,42':'255,214,130';gr.addColorStop(0,`rgba(${c},0)`);gr.addColorStop(1,`rgba(${c},.95)`);g.fillStyle=gr;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(p.x+nx*w,p.y+ny*w);g.lineTo(p.x-nx*w,p.y-ny*w);g.fill();
  g.save();g.translate(p.x,p.y);g.rotate(Math.atan2(dy,dx));const k=s*(b.red?1.75:b.gold?1.55:1.3);g.scale(k,k);
  if(b.red){g.globalAlpha=.35+.2*Math.sin(t*20);g.fillStyle='#ff3040';g.beginPath();g.arc(2,0,21,0,TAU);g.fill();g.globalAlpha=1}
  g.beginPath();g.moveTo(-13,-7);g.lineTo(3,-7);g.quadraticCurveTo(14,-6,17,0);g.quadraticCurveTo(14,6,3,7);g.lineTo(-13,7);g.closePath();g.lineJoin='round';g.lineWidth=6;g.strokeStyle=b.gold?'#d5202a':'#fff';g.stroke();
  const m=g.createLinearGradient(0,-7,0,7),C2=b.red?['#ff8a8c','#d5202a','#6d0a12']:b.gold?['#fff','#fff3c4','#f5c33b']:['#ffe6a8','#c98a2e','#5e3410'];m.addColorStop(0,C2[0]);m.addColorStop(.45,C2[1]);m.addColorStop(1,C2[2]);g.fillStyle=m;g.fill();g.fillStyle=b.red?'#33101f':b.gold?'#d5202a':'#7a4a1a';g.fillRect(-10,-7,3.4,14);g.fillStyle='rgba(255,255,255,.75)';g.fillRect(-4,-4.6,9,1.9);g.restore()}

function tape(a,b,y,ox=0){const {W}=V;let z=Math.min(58,W*.1),z2=Math.min(22,W*.042);g.save();g.translate(V.cx+ox,y);g.rotate(-.035);g.font=`700 ${z2}px "Golos Text",sans-serif`;const w=Math.min(W*.95,Math.max(g.measureText(b).width+64,W>700?420:330))/2;g.fillStyle='rgba(20,4,12,.3)';path(g,[[-w+7,-z*.9],[w+7,-z*.86],[w+7,z*1.12],[-w+7,z*1.14]].map(([x,y])=>({x,y})));g.fill();g.fillStyle='#d5202a';path(g,[[-w,-z*.95],[-w*.4,-z],[w,-z*.92],[w*.985,0],[w,z*1.05],[w*.2,z*.98],[-w*.99,z*1.06],[-w*.98,z*.1]].map(([x,y])=>({x,y})));g.fill();g.textAlign='center';g.fillStyle='#fff';g.font=`400 ${z}px "Dela Gothic One","Arial Black",sans-serif`;g.fillText(a,0,z*.08);g.font=`700 ${z2}px "Golos Text",sans-serif`;g.fillText(b,0,z*.7);g.restore()}
// close-up that slides across when the golden umbrella is caught; q runs 0..1
function cutin(q){const {W,H}=V,y=H*.5,hh=Math.min(120,H*.13),e=q<.18?1-(q/.18):q>.8?-((q-.8)/.2):0,ox=e*Math.abs(e)*W*1.2;g.save();g.translate(ox,0);g.beginPath();g.moveTo(-W,y-hh+30);g.lineTo(W*2,y-hh-60);g.lineTo(W*2,y+hh-30);g.lineTo(-W,y+hh+60);g.closePath();g.fillStyle='#fff';g.lineWidth=18;g.strokeStyle='#fff';g.stroke();g.fillStyle='#d5202a';g.fill();g.clip();
  g.strokeStyle='#f0545a';g.lineWidth=7;for(let i=0;i<26;i++){const ly=y-hh-70+i*13,lx=(i*197+q*900)%W;g.beginPath();g.moveTo(lx-120,ly+8);g.lineTo(lx+90,ly-6);g.stroke()}
  g.translate(V.cx-Math.min(W*.25,210)+q*24,y-14);fig([[S.cut,0,0,-.05,Math.min(1,W/560)]]);g.restore();g.save();g.translate(ox*-1,0);text('Ram!',V.cx+Math.min(W*.27,230),y+34,Math.min(72,W*.112),{fill:'#fff',line:'#33101f',r:-.06});g.restore()}

function render(st){const {W,H,sc,dpr}=V,t=st.t||0;g.setTransform(sc*dpr,0,0,sc*dpr,0,0);if(!sky)return;
  if(st.shake>0&&!calm)g.translate(rnd(-1,1)*st.shake*10,rnd(-1,1)*st.shake*10);
  const zm=calm?0:st.zoom||0,Z=1+zm*.58,zf=zm>0?st.focus?project(st.focus.x,st.focus.z,st.focus.h):project((st.hero.x+st.foe.x)/2*.9,.8,H<900?430:230):{x:0,y:0};g.save();if(zm>0){g.translate(zf.x,zf.y);g.scale(Z,Z);g.translate(-zf.x,-zf.y)}
  street(st.dist||0,t);lanes(st);const h=st.hero,f=st.foe,items=props(st.dist||0);for(const c of st.cars||[])items.push({z:c.z,car:c});for(const b of st.picks||[])items.push({z:b.z,pick:b});for(const b of st.shots||[])items.push({z:b.z-(b.own?.03:0),shot:b});if(f)items.push({z:f.z,foe:f});if(h)items.push({z:h.ram?Math.min(h.z,.9):h.z||0,hero:h});if(f?.air)items.push({z:f.air.z>.95?.99:f.air.z-.01,hang:f.air});
  items.sort((a,b)=>b.z-a.z);for(const o of items)o.hung?hung(o):o.prop?prop(o):o.car?car(o.car,t):o.pick?pick(o.pick,t):o.shot?shot(o.shot,t):o.foe?foe(o.foe,t):o.hang?hang(o.hang,f,t):h.front?heroFront(h,t):heroBack(h,t);
  if(T.wet)rainfall(t);if(T.tint){g.globalCompositeOperation='multiply';g.fillStyle=T.tint;g.fillRect(-W,-H,W*3,H*3);g.globalCompositeOperation='source-over'}
  if(h.ram?.rush>0&&!calm){const T=project(h.ram.tip.x,h.ram.tip.z,h.ram.tip.h);g.lineCap='round';for(let i=0;i<22;i++){const u=(rand(i+3)+t*(2.6+rand(i+8)))%1,a=i/22*TAU+rand(i)*.2,r0=120+u*420;g.globalAlpha=h.ram.rush*.75*Math.sin(u*3.14);g.strokeStyle=i%3?'#fff':'#ffd86b';g.lineWidth=2+u*7;g.beginPath();g.moveTo(T.x+Math.cos(a)*r0,T.y+Math.sin(a)*r0);g.lineTo(T.x+Math.cos(a)*(r0+70+u*90),T.y+Math.sin(a)*(r0+70+u*90));g.stroke()}g.globalAlpha=1}
  if(!calm&&st.speed>0){g.strokeStyle='#fff';g.lineCap='round';for(let i=0;i<10;i++){const u=(rand(i)+t*(1.3+rand(i+9)))%1,a=(i%2?0:3.14)+(rand(i+20)-.5)*1.1+.35*(i%2?1:-1),r0=(.3+u*.7)*Math.max(W,H)*.62;g.globalAlpha=.32*Math.sin(u*3.14)*st.speed;g.lineWidth=4;g.beginPath();g.moveTo(V.cx+Math.cos(a)*r0,V.hor+90+Math.sin(a)*r0);g.lineTo(V.cx+Math.cos(a)*(r0+80),V.hor+90+Math.sin(a)*(r0+80));g.stroke()}g.globalAlpha=1}
  for(const b of st.bits||[]){const a=cl(1-b.t/b.l,0,1);{g.globalAlpha=a;g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.s*a+1,0,TAU);g.fill();g.globalAlpha=1}}
  g.restore();if(st.shout){const m=project(h.x,h.z,0),k=V.LW/152*m.s*Z,q=(v,o)=>zm>0?o+(v-o)*Z:v;shout(st.shout,{x:q(m.x,zf.x)+10*k,y:q(m.y,zf.y)-212*k,k},t)}
  for(const q of st.pops||[])text(q.s,cl(zm>0?zf.x+(q.x-zf.x)*Z:q.x,80,W-80),Math.max(zm>0?190:0,(zm>0?zf.y+(q.y-zf.y)*Z:q.y)-q.t*46),q.z*Math.min(1,.5+q.t*6),{a:cl((.95-q.t)*4,0,1),r:q.r||0,fill:q.c||'#33101f'});
  if(st.banner){const q=st.banner.t,o=q<.25?-(1-q/.25)*W:q>2.3?((q-2.3)/.4)**2*W:0;tape(st.banner.a,st.banner.b,H*.535,o)}
  if(st.cut!=null)cutin(st.cut);
  if(st.white>0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=st.white*(calm?.25:.85);g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.globalAlpha=1}}
return Object.assign(V,{cv,project,resize,render,S,calm,CARS:Object.keys(CARS)});
})();
