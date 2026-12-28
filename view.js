// Scene renderer. Knows nothing about rules: draws whatever state it is given.
const View=(()=>{
const cv=document.getElementById('c'),g=cv.getContext('2d',{alpha:false});
const TAU=Math.PI*2,cl=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V={W:500,H:1000,sc:1,dpr:1,cx:250,yN:840,hor:-900,LW:156,ready:0,total:0,q:1};
const K=1/.55-1;
const project=(x,z,h=0)=>{const s=1/(1+K*z);return {x:V.cx+x*V.LW*s,y:V.hor+(V.yN-V.hor)*s-h*s,s}};

/* ── sprites: picture plus a white silhouette for the sticker outline ── */
const RS=2.5,sprites=[];
const spr=(w,h,ox,oy,art,k=1,ow=6)=>{const p=ow+22,W=w*k+p*2,H=h*k+p*2,o={ox:ox*k+p,oy:oy*k+p,W,H};
  const css=`<style>*{fill:#fff!important;stroke:#fff!important;stroke-width:${ow*2/k}px!important;stroke-linejoin:round;stroke-dasharray:none!important;opacity:1!important}[filter],text{display:none}</style>`;
  for(const [key,st] of [['img',''],['sil',css]]){V.total++;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=W*RS;c.height=H*RS;c.getContext('2d').drawImage(im,0,0,c.width,c.height);o[key]=c;V.ready++};im.onerror=()=>V.ready++;
    im.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(W*RS)}" height="${Math.ceil(H*RS)}" viewBox="0 0 ${W} ${H}">${st}<g transform="translate(${p} ${p}) scale(${k})">${art}</g></svg>`)}
  return o};
const S={umb:spr(300,300,150,150,umbArt(),.74),shut:spr(46,210,23,172,umbClosed(),.86),tf:spr(150,130,75,122,torso(0),.86),tb:spr(150,130,75,122,torso(1),.86),lf:spr(150,126,75,122,legs(0),.86),lb:spr(150,126,75,122,legs(1),.86),arm:spr(90,40,12,20,armArt(),.86),hb:spr(260,330,124,268,headBack(),.36),cut:spr(400,440,200,220,headArt('grin'),1.05,9)};
Object.assign(S,{l0:spr(60,126,30,124,legRun(0),.8),l1:spr(60,126,30,4,legRun(1),.8),pc:spr(190,130,95,124,patrolArt(),.86),tree:spr(120,150,58,148,treeArt(),1.25),lamp:spr(60,300,50,298,lampArt(),1.05)});
const CARS={taxi:[['#ffd23f','#d99a12'],'taxi',150],sedan:[['#4fb8a4','#1d6b60'],'sedan',150],plum:[['#b06ad0','#5b2a7a'],'sedan',150],sport:[['#ff8a3c','#b8480f'],'sport',150],van:[['#fff6e6','#c98f6a'],'van',200],bus:[['#8fc04e','#47731f'],'bus',250]};for(const k in CARS){const [c,t,h]=CARS[k];S['v_'+k]=spr(190,h,95,h-4,carArt(c,t),.76)}
for(const f of ['calm','blink','grin','hurt'])S['h_'+f]=spr(400,440,214,398,headArt(f),.285);
const KINDS=['patrol','burst','riot','heavy','sniper','boss'];
for(const k of KINDS){S['b_'+k]=spr(150,130,75,126,copBody(k),.78);S['g_'+k]=spr(150,90,75,40,gunArt(k),.78)}for(const v of ['patrol','burst'])for(const m of [1,-1])S['fold_'+v+m]=spr(200,110,100,58,copFold(v,m<0),.9);S.ca=spr(44,100,22,10,copArm(),.86);S.cl=spr(66,130,26,8,copLeg(),.8);S.helm=spr(200,150,100,60,helmetArt(),.41);
for(const ko of [0,1,2]){S['f_'+ko]=spr(200,206,100,178,copHead(ko),.44);S['r_'+ko]=spr(200,206,100,178,copHead(ko,1),.41)}
for(const n of [1,2])S['sh'+n]=spr(120,110,60,55,riotShield(n),.86);
// parts: [sprite,x,y,rotation,scaleX,scaleY]
const fig=(parts,a=1,hit=0)=>{for(const key of ['sil','img'])for(const [s,x,y,r=0,kx=1,ky=kx] of parts){if(!s?.[key])continue;g.save();g.translate(x,y);if(r)g.rotate(r);if(kx!=1||ky!=1)g.scale(kx,ky);g.globalAlpha=a;g.drawImage(s[key],-s.ox,-s.oy,s.W,s.H);if(hit>0&&key=='img'){g.globalAlpha=a*hit;g.drawImage(s.sil,-s.ox,-s.oy,s.W,s.H)}g.restore()}g.globalAlpha=1};

/* ── street ── */
const XR=1.56,XB=2.12,NEAR=-.74,FAR=15;let sky;
const glow=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(255,250,235,.95)');q.addColorStop(.25,'rgba(255,240,205,.4)');q.addColorStop(1,'rgba(255,240,205,0)');x.fillStyle=q;x.fillRect(0,0,64,64);return c})();
const layer=f=>{const c=document.createElement('canvas');c.width=cv.width;c.height=cv.height;const x=c.getContext('2d');x.scale(V.sc*V.dpr,V.sc*V.dpr);f(x);return c};
const path=(x,p)=>{x.beginPath();p.forEach((q,i)=>i?x.lineTo(q.x,q.y):x.moveTo(q.x,q.y));x.closePath()};
const HAZE=[250,205,122],mix=(c,f,k=1)=>`rgb(${c.map((v,i)=>(v*k*(1-f)+HAZE[i]*f)|0)})`,fog=z=>cl((z-1)/12,0,.86);
const rand=n=>{const v=Math.sin(n*91.7+4.1)*43758.5453;return v-Math.floor(v)};
const BRICK=[[176,66,54],[226,178,120],[118,44,64],[205,110,62],[236,214,176],[92,58,96],[190,84,74],[214,150,84]],AWN=[['#d5202a','#fff'],['#2b7a6b','#fff'],['#33101f','#f5c33b'],['#c85a1e','#fff3d6']],SIGNS=['NOODLES','HOTEL','CINEMA','COFFEE','PIZZA','BOOKS','ARCADE','TEA','RECORDS','SUSHI','FLOWERS'];
// endless rows of houses: house n on side d always looks the same
const rows={'-1':[],1:[]};
const house=(d,n,z0)=>{const len=1.05+rand(n)*.95;return {n,z0,z1:z0+len,h:430+rand(n+7)*620,c:BRICK[rand(n+3)*8|0],aw:AWN[rand(n+5)*4|0],sign:rand(n+9)<.62?SIGNS[rand(n+11)*SIGNS.length|0]:'',arch:rand(n+13)<.35}};
function stock(dist){for(const d of [-1,1]){const r=rows[d];if(r.length&&r[0].z0>dist+NEAR+.01)r.length=0;while(r.length&&r[0].z1<dist+NEAR)r.shift();while(!r.length||r[r.length-1].z1<dist+FAR+2){const l=r[r.length-1];r.push(house(d,l?l.n+1:(d<0?0:500),l?l.z1:dist+NEAR))}}}
const S1=z=>1/(1+K*z),px=(X,s)=>V.cx+X*V.LW*s,py=(h,s)=>V.hor+(V.yN-V.hor-h)*s;
const bins=new Map,quad=(c,X,a,b,h0,h1)=>{let l=bins.get(c);if(!l)bins.set(c,l=[]);const x0=px(X,a),x1=px(X,b);l.push(x0,py(h0,a),x1,py(h0,b),x1,py(h1,b),x0,py(h1,a))};
const flush=()=>{for(const [c,l] of bins){g.fillStyle=c;g.beginPath();for(let i=0;i<l.length;i+=8){g.moveTo(l[i],l[i+1]);g.lineTo(l[i+2],l[i+3]);g.lineTo(l[i+4],l[i+5]);g.lineTo(l[i+6],l[i+7]);g.closePath()}g.fill()}bins.clear()};
const wall=(X,a,b,h0,h1)=>{const x0=px(X,a),x1=px(X,b);g.beginPath();g.moveTo(x0,py(h0,a));g.lineTo(x1,py(h0,b));g.lineTo(x1,py(h1,b));g.lineTo(x0,py(h1,a));g.closePath();g.fill()};
const flat=(X0,X1,z0,z1)=>{const a=S1(z0),b=S1(z1);g.beginPath();g.moveTo(px(X0,a),py(0,a));g.lineTo(px(X1,a),py(0,a));g.lineTo(px(X1,b),py(0,b));g.lineTo(px(X0,b),py(0,b));g.closePath();g.fill()};
function drawHouse(d,b,dist){const r0=b.z0-dist,z0=Math.max(r0,NEAR),z1=Math.min(b.z1-dist,FAR+2);if(z1<=z0)return;const a=S1(z0),e=S1(z1),f=fog((z0+z1)/2),X=d*XB,h=b.h;
  if(px(X,e)<-40||px(X,e)>V.W+40)return;
  if(r0>NEAR){g.fillStyle=mix(b.c,f,.46);const x0=px(X,a),x1=px(d*(XB+2),a);g.beginPath();g.rect(Math.min(x0,x1),py(h,a),Math.abs(x1-x0),h*a);g.fill();if(r0<7)for(let k=0;k<3;k++)for(let y=h-70;y>250;y-=95){g.fillStyle=rand(b.n*31+k*7+y)<.45?mix([255,214,120],f*.6):mix([60,30,56],f);const wx=px(d*(XB+.25+k*.42),a),ww=.24*V.LW*a;g.fillRect(d>0?wx:wx-ww,py(y+30,a),ww,56*a)}}
  g.fillStyle=mix(b.c,f);wall(X,a,e,0,h);
  g.fillStyle=mix(b.c,f,1.22);wall(X,a,e,h-26,h);g.fillStyle=mix(b.c,f,.62);wall(X,a,e,h-32,h-26);wall(X,a,e,148,158);
  // pilasters and windows
  const zz=b.z0-dist,len=b.z1-b.z0,n=Math.max(3,Math.round(len/.3)),st=len/n,far=z0>4.5,sill=mix(b.c,f,1.25),LIT=mix([255,212,112],f*.5),DIM=mix([66,34,62],f),SHOP=mix([255,224,150],f*.6),POST=mix([70,30,50],f);
  for(let c=0;c<n;c++){const w0=zz+c*st+st*.2,w1=zz+c*st+st*.8;if(w1<NEAR||w0>FAR)continue;const s0=S1(Math.max(w0,NEAR)),s1=S1(w1);
    if(w1-w0<.02)continue;
    for(let y=186,r=0;y<h-70;y+=96,r++){const lit=rand(b.n*13+c*5+r*17)<.5;if(!far)quad(sill,X,s0*1.012,s1*.99,y-7,y-1);quad(lit?LIT:DIM,X,s0,s1,y,y+58);if(!far)quad(lit?'rgba(255,255,255,.45)':'rgba(255,214,150,.22)',X,s0,lerp(s0,s1,.45),y+30,y+58)}
    quad(SHOP,X,s0*1.01,s1*.985,14,112);if(!far){quad(POST,X,lerp(s0,s1,.48),lerp(s0,s1,.54),14,112);quad('rgba(120,40,40,.35)',X,s0,s1,14,44)}}
  flush();
  // striped awnings, one per shop, with gaps between them
  if(z0<7)for(let c=0;c<n;c+=2){if(c+1>=n||rand(b.n*5+c)<.22)continue;const m=8,A0=zz+(c+.12)*st,Lw=st*1.76;for(let i=0;i<m;i++){const w0=A0+i*Lw/m,w1=A0+(i+1)*Lw/m;if(w1<NEAR||w0>FAR)continue;const s0=S1(Math.max(w0,NEAR)),s1=S1(Math.max(w1,NEAR)),Y=d*(XB-.17);g.fillStyle=b.aw[i%2];g.globalAlpha=1-f*.6;g.beginPath();g.moveTo(px(X,s0),py(146,s0));g.lineTo(px(X,s1),py(146,s1));g.lineTo(px(Y,s1),py(108,s1));g.lineTo(px(Y,s0),py(108,s0));g.fill();g.fillStyle=i%2?'#f3dcc8':'rgba(51,16,31,.35)';if(!(i%2)){g.fillStyle=b.aw[0]}g.beginPath();g.moveTo(px(Y,s0),py(109,s0));g.lineTo(px(Y,s1),py(109,s1));g.lineTo(px(Y,s1),py(94,s1));g.lineTo(px(Y,s0),py(94,s0));g.fill();g.globalAlpha=1}}
  // blade sign
  const q=zz+len*.5;if(b.sign&&q>NEAR+.1&&q<8){const s=S1(q),x0=px(X,s),w=34*s,L=b.sign.length*23+18,y0=py(200+L,s),fx=d>0?x0-w-8*s:x0+8*s;g.fillStyle='#33101f';g.fillRect(d>0?x0-10*s:x0,y0+14*s,10*s,5*s);g.fillRect(d>0?x0-10*s:x0,y0+(L-20)*s,10*s,5*s);g.fillStyle='#fff';g.fillRect(fx-3*s,y0-3*s,w+6*s,(L+6)*s);g.fillStyle=b.aw[0]=='#33101f'?'#33101f':b.aw[0];g.fillRect(fx,y0,w,L*s);g.fillStyle='#fff';g.font=`400 ${20*s}px "Dela Gothic One","Arial Black",sans-serif`;g.textAlign='center';for(let i=0;i<b.sign.length;i++)g.fillText(b.sign[i],fx+w/2,y0+(27+i*23)*s)}}
function street(dist,t){const W=V.W,H=V.H;g.drawImage(sky,0,0,W,H);stock(dist);
  g.fillStyle='#c98a63';g.fillRect(0,V.hor,W,H-V.hor);
  // pavement slabs, road, kerbs
  const ph=(st,o=0)=>-(((dist-o)%st)+st)%st;
  for(const d of [-1,1]){g.fillStyle='#d9a37c';flat(d*XR,d*(XB+.1),NEAR,FAR);g.fillStyle='rgba(90,36,40,.28)';for(let z=ph(.22)+NEAR+.22*4;z<4.5;z+=.22)if(z>NEAR)flat(d*XR,d*XB,z,z+.012*(1+z*.4))}
  let q=g.createLinearGradient(0,V.hor,0,H);q.addColorStop(0,'#b0705a');q.addColorStop(.18,'#6b3f4c');q.addColorStop(.5,'#46293a');q.addColorStop(1,'#33202e');g.fillStyle=q;flat(-XR,XR,NEAR,60);
  g.fillStyle='rgba(255,220,170,.045)';for(let z=ph(1.1)-1.1;z<9;z+=1.1){const a=Math.max(z,NEAR),b=z+.55;if(b>a)flat(-XR,XR,a,b)}
  q=g.createLinearGradient(0,V.hor,0,V.hor+(V.yN-V.hor)*.8);q.addColorStop(0,'rgba(255,226,150,.75)');q.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=q;flat(-.5,.5,.05,60);
  g.fillStyle='#fff';for(const l of [-.5,.5])for(let z=ph(.62)-.62;z<9;z+=.62){const a=Math.max(z,NEAR),b=z+.3;if(b>a)flat(l-.022,l+.022,a,b)}
  const cw=ph(11,5);for(let z=cw;z<9;z+=11)if(z+.42>NEAR)for(let i=0;i<9;i++){g.fillStyle='rgba(255,255,255,.85)';flat(-1.44+i*.34,-1.44+i*.34+.17,Math.max(z,NEAR),z+.42)}
  const mh=ph(6.3,2);for(let z=mh;z<5;z+=6.3)if(z>NEAR){const p=project(.98,z);g.fillStyle='#241520';g.beginPath();g.ellipse(p.x,p.y,34*p.s,12*p.s,0,0,TAU);g.fill();g.strokeStyle='#7a5563';g.lineWidth=3*p.s;g.stroke()}
  for(const d of [-1,1]){g.fillStyle='#fff';flat(d*XR,d*(XR-.045),NEAR,30);g.fillStyle='#f0c9a0';flat(d*XR,d*(XR+.07),NEAR,30);g.fillStyle='#d5202a';for(let z=ph(1.24)-1.24;z<7;z+=1.24){const a=Math.max(z,NEAR),b=z+.62;if(b>a)flat(d*XR,d*(XR+.07),a,b)}}
  // houses, far to near
  const all=[];for(const d of [-1,1])for(const b of rows[d])all.push([d,b]);all.sort((a,b)=>b[1].z0-a[1].z0);for(const [d,b] of all)drawHouse(d,b,dist);
  // haze where the street ends
  q=g.createRadialGradient(V.cx,V.hor,4,V.cx,V.hor,Math.min(W*.5,300));q.addColorStop(0,'rgba(255,238,190,.95)');q.addColorStop(.3,'rgba(255,222,150,.5)');q.addColorStop(1,'rgba(255,214,130,0)');g.fillStyle=q;g.fillRect(0,0,W,H*.6)}
function props(dist){const out=[],st=1.7;for(const d of [-1,1]){const o=d>0?.85:0;for(let i=Math.ceil((dist+NEAR+.15-o)/st),z;(z=i*st+o-dist)<9;i++)out.push({prop:rand(i*3+d)<.55?'tree':'lamp',d,z})}return out}
function prop(o){const p=project(o.d*(XR+.27),o.z),k=p.s*V.LW/150,s=S[o.prop];if(!s.img)return;g.save();g.translate(p.x,p.y);g.scale(k*(o.prop=='lamp'?-o.d:1),k);g.globalAlpha=cl((o.z-NEAR-.1)*6,0,1)*cl((9-o.z)/2,0,1);if(o.prop=='tree'){g.fillStyle='rgba(51,16,31,.3)';g.beginPath();g.ellipse(0,0,44,10,0,0,TAU);g.fill()}g.drawImage(s.img,-s.ox,-s.oy,s.W,s.H);if(o.prop=='lamp')g.drawImage(glow,-52-46,-318-40,92,92);g.restore();g.globalAlpha=1}
function resize(){const cw=innerWidth,ch=innerHeight;V.dpr=Math.min(devicePixelRatio||1,2.5)*V.q;cv.width=cw*V.dpr;cv.height=ch*V.dpr;V.sc=Math.min(cw/500,ch/790);const W=V.W=cw/V.sc,H=V.H=ch/V.sc;V.cx=W/2;V.yN=H*.87;V.hor=H*.235;V.LW=W>760?176:Math.min(143,W*.286);
  sky=layer(x=>{const h=V.hor;let q=x.createLinearGradient(0,0,0,h+30);q.addColorStop(0,'#c4541f');q.addColorStop(.35,'#ea8f2c');q.addColorStop(.75,'#f7c04f');q.addColorStop(1,'#fdeab8');x.fillStyle=q;x.fillRect(0,0,W,H);
    const R=Math.min(W*.27,190),sy=h-R*.42;x.fillStyle='rgba(255,240,190,.28)';for(const k of [1.55,1.27]){x.beginPath();x.arc(V.cx,sy,R*k,0,TAU);x.fill()}q=x.createLinearGradient(0,sy-R,0,sy+R);q.addColorStop(0,'#fff8dc');q.addColorStop(1,'#ffd35e');x.fillStyle=q;x.beginPath();x.arc(V.cx,sy,R,0,TAU);x.fill();
    const cloud=(cx,cy,k)=>{x.fillStyle='#fff';x.globalAlpha=.82;for(const [a,b,r] of [[-60,6,24],[-28,-10,34],[14,-16,40],[54,0,28],[84,10,18]]){x.beginPath();x.arc(cx+a*k,cy+b*k,r*k,0,TAU);x.fill()}x.fillRect(cx-76*k,cy+6*k,170*k,22*k);x.globalAlpha=.5;x.fillStyle='#f3a24a';x.fillRect(cx-66*k,cy+20*k,150*k,8*k);x.globalAlpha=1};cloud(V.cx-W*.27,h*.62,.62);cloud(V.cx+W*.3,h*.44,.8);if(W>760){cloud(V.cx-W*.4,h*.35,1);cloud(V.cx+W*.44,h*.8,.6)}
    for(const [c,m,o] of [['#e79a45',1,0],['#cf7440',.66,40]]){x.fillStyle=c;for(let i=-1;i*30<W+40;i++){const a=(24+rand(i+o)*62)*m;x.fillRect(i*30,h-a+4,27,a+10);if(rand(i+o+5)<.3)x.fillRect(i*30+12,h-a-14,3,20)}}});
}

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
  g.fillStyle='rgba(20,4,12,.45)';g.beginPath();g.ellipse(0,2,78,12,0,0,TAU);g.fill();g.rotate(roll);
  const dz=ko||f.stun>0,air=f.air||f.gone,face=dz?1:f.fear>0?2:0,poke=f.poke||0,look=cl((f.aimX||0),-1,1)*3,up=f.aim||0,rec=f.rec||0,K2=1.36,a=ko?cl((1.25-f.t)*3,0,1):1;g.save();
  if(!air){if(ko){g.translate((f.dir||1)*f.t*150,-70-Math.sin(Math.min(1,f.t)*3.14)*190+f.t*30);g.rotate(f.t*7*(f.dir||1));g.translate(0,70)}else g.translate((f.shove||0)*12,-20+bob-(f.shove||0)*14);if(f.shove)g.rotate(f.shove*.14);if(f.fear>0&&!poke)g.translate(Math.sin(t*47)*2.2,-f.fear*5);if(poke)g.rotate(poke*(f.pd||1)*.16);g.scale(K2*(1+poke*.05),K2*(1-poke*.07));
  const hy=-92,parts=[[S['b_'+f.k],0,0],[S[(f.k=='riot'?'r_':'f_')+face],look*.6,hy-rec*3+poke*2,look*.012+(dz?Math.sin(t*9)*.06:0)]];if(!ko&&f.k=='riot')parts.push([S.helm,look*.6,hy-52-rec*3,look*.012]);
  if(poke)parts.unshift(...[-1,1].map(q=>[S.ca,q*43,-94,-q*(2.1+Math.sin(t*30+q)*.25),q*.8,.8]));else parts.push([S['g_'+f.k],look*2.2,-74+(1-up)*13-(ko?20:0)+rec*6,look*.05,1+rec*.07]);fig(parts,a,f.hit);if(f.sh>0)fig([[S['sh'+Math.min(2,f.sh)],-4,-60,-.03,.82]],a,f.hit);
  if(rec>.3){g.globalAlpha=rec;starBurst(look*2.2,-78+rec*6,30*rec+14);g.globalAlpha=1}if(dz)for(let i=0;i<4;i++){const b=t*5+i*TAU/4;starAt(Math.cos(b)*44,-160+Math.sin(b)*12,8,a)}}g.restore();
  fig([[S.pc,0,bob*.5]]);const on=Math.sin(t*16)>0;for(const d of [-1,1]){const l=on==(d>0),x=d*24,y=-104+bob*.5;g.fillStyle='#fff';g.beginPath();g.roundRect(x-22,y-9,44,18,6);g.fill();g.fillStyle=d<0?(l?'#ff4a4a':'#8f1019'):(l?'#6fa2ff':'#1f3f8f');g.beginPath();g.roundRect(x-18,y-5,36,10,3);g.fill();if(l){g.globalAlpha=.9;g.drawImage(glow,x-44,y-44,88,88);g.globalAlpha=1}}
  g.restore()}
function hpBar(f,x,y){const n=f.max||f.hp,w=66,c=w/n;g.fillStyle='#fff';g.beginPath();g.roundRect(x-w/2-4,y-4,w+8,17,6);g.fill();for(let i=0;i<n;i++){const on=i<f.hp,was=on||i<(f.was||0);g.fillStyle=on?'#d5202a':was?'#ffb52e':'#cdb9bd';g.fillRect(x-w/2+i*c+1,y,c-2,9);if(on){g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x-w/2+i*c+1,y+1.4,c-2,2.4)}}}
function starBurst(x,y,r){for(const [q,c] of [[r,'#fff'],[r*.62,'#ffb52e'],[r*.34,'#fff']]){g.fillStyle=c;g.beginPath();for(let i=0;i<16;i++){const b=i/16*TAU+.2,d=i%2?q*.45:q;g.lineTo(x+Math.cos(b)*d,y+Math.sin(b)*d)}g.fill()}}

const runLegs=(ph,by)=>{const u=Math.sin(ph),out=[];for(const d of [-1,1]){const l=Math.max(0,u*d),x=d*17;out.push(l>.18?[S.l1,x,-104+by,d*.05,d,.72+l*.3]:[S.l0,x,by*.3,d*.03,d,1-l*.4])}return u>0?out.reverse():out};
function heroBack(h,t){if(h.ram)return ramming(h,t);const p=project(h.x,h.z||0),op=h.open||0,ln=cl(h.lean||0,-1,1),ph=h.ph??t*11.5,sw=Math.sin(ph),z=V.LW/152*p.s;g.save();g.translate(p.x,p.y);g.scale(z,z);g.fillStyle='rgba(12,2,8,.5)';g.beginPath();g.ellipse(0,2,58,11,0,0,TAU);g.fill();if(h.h)g.translate(0,-h.h);g.rotate(ln*.17);
  const by=-Math.abs(Math.cos(ph))*11+(h.hurt||0)*5,a=h.blink?.5:1;
  if(op>.02){const k=.35+.65*op+(h.kick||0)*.09,uy=-172+by+(h.kick||0)*8;if(h.perfect>0){const q=150*k;g.globalAlpha=h.perfect;g.drawImage(glow,-q*1.25,uy-q*1.25,q*2.5,q*2.5);g.strokeStyle='#fff';g.lineWidth=7;g.beginPath();g.arc(0,uy,q*(1.05-h.perfect*.12),0,TAU);g.stroke();g.globalAlpha=1}fig([[S.umb,0,uy,h.spin||0,k]],1,(h.kick||0)*.14)}
  const arms=op>.02?[[S.arm,34,-182+by,-1.05-.2*op,.95]]:[[S.shut,62+sw*3,-96+by-sw*9,.22+ln*.1+sw*.12],[S.arm,38,-180+by,1.24-sw*.22,.95]];
  fig([...arms,[S.arm,-38,-180+by,1.95+sw*.34,.95,-.95],...runLegs(ph,by),[S.tb,0,-94+by,sw*.025],[S.hb,0,-184+by,-ln*.12-sw*.035+(h.hurt||0)*.12]],a,(h.hurt||0)*.7);g.restore()}
// The ram. h.ram: {d: side the cop is on, crouch, aim: hip carry -> lance, stuck: tip is in his uniform, up: lance -> held overhead, rush, tip:{x,z,h}}
const reach=(sx,sy,x,y,w=.9)=>[S.arm,sx,sy,Math.atan2(y-sy,x-sx),Math.hypot(x-sx,y-sy)/66,w];
function ramming(h,t){const R=h.ram,d=R.d,p=project(h.x,h.z,h.h||0),z=V.LW/152*p.s,run=h.ph,c=R.crouch,up=R.up,still=R.stuck||up>0,by=still?0:-Math.abs(Math.cos(run))*9,T=project(R.tip.x,R.tip.z,R.tip.h);
  if(R.rush>0&&!calm)for(let i=3;i>0;i--){const u=h.z-i*.1;if(u<0)continue;const q=project(h.x-(R.vx||0)*i*.02,u,(h.h||0)*.6),k=V.LW/152*q.s;g.save();g.translate(q.x,q.y);g.scale(k*d,k);g.globalAlpha=(.3-i*.07)*R.rush;for(const [s,x,y] of [[S.lb,0,0],[S.tb,0,-94],[S.hb,0,-168]])if(s.sil)g.drawImage(s.sil,x-s.ox,y-s.oy,s.W,s.H);g.restore()}
  g.save();g.translate(p.x,p.y);g.scale(z*d,z);g.fillStyle='rgba(12,2,8,.45)';g.beginPath();g.ellipse(0,2,60,11,0,0,TAU);g.fill();
  // the shaft always points at the exact spot the rules give, so the tip lands where he is hit
  const lx=(T.x-p.x)/z*d,ly=(T.y-p.y)/z,hx=lerp(60,56,up),hy=lerp(-108+c*10,-206,up)+by,D=Math.hypot(lx-hx,ly-hy),a=lerp(-1.35,Math.atan2(ly-hy,lx-hx),R.aim),len=cl(lerp(1,still?D/144:Math.min(1.3,D/144),R.aim),.45,1.7),fx=hx+Math.cos(a)*46,fy=hy+Math.sin(a)*46;
  const sy=-180+by+c*15,lean=c*.2*(1-up),strain=up>0?Math.sin(t*34)*1.4*up:0;
  const legs=up>.5?[[S.lb,0,0]]:runLegs(R.stuck?1.25:run,by),body=[[S.tb,0,-94+by+c*5,lean*.6+strain*.006,1,1-c*.08]],head=[S.hb,0,-184+by+c*20,lean+(up?-.14*up:0)+strain*.008];
  const L=144*len,tx=hx+Math.cos(a)*L,ty=hy+Math.sin(a)*L;
  if(R.rush>0){g.save();g.translate(tx,ty);g.rotate(a);g.globalAlpha=R.rush*.9;g.drawImage(glow,-95,-95,190,190);for(const [q,w,c] of [[1,9,'#fff'],[.62,6,'#ffd86b']]){const j=Math.sin(t*60+q*9)*3;g.strokeStyle=c;g.lineWidth=w;g.lineCap='round';g.globalAlpha=R.rush*.85;g.beginPath();g.moveTo(-104*q,-46*q-j);g.quadraticCurveTo(4,-30*q,26*q+8,0);g.quadraticCurveTo(4,30*q,-104*q,46*q+j);g.stroke()}g.restore();g.globalAlpha=1}
  if(!R.open)fig([reach(-36,sy,fx+strain,fy),[S.shut,hx+strain,hy,a+Math.PI/2,1.25,len]]);else fig([reach(-36,sy,fx,fy)]);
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
function heroFront(h,t){const p=project(h.x,0),by=-Math.abs(Math.sin(t*3))*2.4,f=h.turn??1;g.save();g.translate(p.x,p.y);g.fillStyle='rgba(12,2,8,.5)';g.beginPath();g.ellipse(0,2,64,11,0,0,TAU);g.fill();g.scale(Math.max(.06,Math.abs(f)),1);
  fig([[S.umb,34,-262+by,t*.5,.94]]);g.lineCap='round';g.strokeStyle='#4a525b';g.lineWidth=9;g.beginPath();g.moveTo(34,-262+by);g.lineTo(62,-136+by);g.stroke();g.strokeStyle='#e3e7ec';g.lineWidth=5;g.stroke();
  fig([[S.arm,-38,-180+by,1.9,.95,-.95],[S.lf,0,0],[S.tf,0,-94+by],[S['h_'+(h.mood&&h.mood!='calm'?h.mood:t%3.6<.13?'blink':'calm')],2,-184+by,Math.sin(t*1.6)*.02],[S.arm,40,-176+by,1.1,.62],[S.arm,57,-146+by,-1.25,.6]]);g.restore()}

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
  const zm=calm?0:st.zoom||0,Z=1+zm*.58,zf=zm>0?project((st.hero.x+st.foe.x)/2*.9,.8,H<900?430:230):{x:0,y:0};g.save();if(zm>0){g.translate(zf.x,zf.y);g.scale(Z,Z);g.translate(-zf.x,-zf.y)}
  street(st.dist||0,t);lanes(st);const h=st.hero,f=st.foe,items=props(st.dist||0);for(const c of st.cars||[])items.push({z:c.z,car:c});for(const b of st.picks||[])items.push({z:b.z,pick:b});for(const b of st.shots||[])items.push({z:b.z-(b.own?.03:0),shot:b});if(f)items.push({z:f.z,foe:f});if(h)items.push({z:h.ram?Math.min(h.z,.9):h.z||0,hero:h});if(f?.air)items.push({z:f.air.z>.95?.99:f.air.z-.01,hang:f.air});
  items.sort((a,b)=>b.z-a.z);for(const o of items)o.prop?prop(o):o.car?car(o.car,t):o.pick?pick(o.pick,t):o.shot?shot(o.shot,t):o.foe?foe(o.foe,t):o.hang?hang(o.hang,f,t):h.front?heroFront(h,t):heroBack(h,t);
  if(h.ram?.rush>0&&!calm){const T=project(h.ram.tip.x,h.ram.tip.z,h.ram.tip.h);g.lineCap='round';for(let i=0;i<22;i++){const u=(rand(i+3)+t*(2.6+rand(i+8)))%1,a=i/22*TAU+rand(i)*.2,r0=120+u*420;g.globalAlpha=h.ram.rush*.75*Math.sin(u*3.14);g.strokeStyle=i%3?'#fff':'#ffd86b';g.lineWidth=2+u*7;g.beginPath();g.moveTo(T.x+Math.cos(a)*r0,T.y+Math.sin(a)*r0);g.lineTo(T.x+Math.cos(a)*(r0+70+u*90),T.y+Math.sin(a)*(r0+70+u*90));g.stroke()}g.globalAlpha=1}
  if(!calm&&st.speed>0){g.strokeStyle='#fff';g.lineCap='round';for(let i=0;i<10;i++){const u=(rand(i)+t*(1.3+rand(i+9)))%1,a=(i%2?0:3.14)+(rand(i+20)-.5)*1.1+.35*(i%2?1:-1),r0=(.3+u*.7)*Math.max(W,H)*.62;g.globalAlpha=.32*Math.sin(u*3.14)*st.speed;g.lineWidth=4;g.beginPath();g.moveTo(V.cx+Math.cos(a)*r0,V.hor+90+Math.sin(a)*r0);g.lineTo(V.cx+Math.cos(a)*(r0+80),V.hor+90+Math.sin(a)*(r0+80));g.stroke()}g.globalAlpha=1}
  for(const b of st.bits||[]){const a=cl(1-b.t/b.l,0,1);{g.globalAlpha=a;g.fillStyle=b.c;g.beginPath();g.arc(b.x,b.y,b.s*a+1,0,TAU);g.fill();g.globalAlpha=1}}
  g.restore();for(const q of st.pops||[])text(q.s,cl(zm>0?zf.x+(q.x-zf.x)*Z:q.x,80,W-80),Math.max(zm>0?190:0,(zm>0?zf.y+(q.y-zf.y)*Z:q.y)-q.t*46),q.z*Math.min(1,.5+q.t*6),{a:cl((.95-q.t)*4,0,1),r:q.r||0,fill:q.c||'#33101f'});
  if(st.banner){const q=st.banner.t,o=q<.25?-(1-q/.25)*W:q>2.3?((q-2.3)/.4)**2*W:0;tape(st.banner.a,st.banner.b,H*.535,o)}
  if(st.cut!=null)cutin(st.cut);
  if(st.white>0){g.setTransform(1,0,0,1,0,0);g.globalAlpha=st.white*(calm?.25:.85);g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.globalAlpha=1}}
return Object.assign(V,{cv,project,resize,render,S,calm,CARS:Object.keys(CARS)});
})();
