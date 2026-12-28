// The houses. Every front is painted flat, once per place, then View lays it along the street.
const City=(()=>{
const U=330,TAU=Math.PI*2; // painted units per one step of street length
const rand=n=>{const v=Math.sin(n*91.7+4.1)*43758.5453;return v-Math.floor(v)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),sh=(h,k)=>'#'+rgb(h).map(v=>Math.max(0,Math.min(255,k>1?v+(255-v)*(k-1):v*k))|0).map(v=>v.toString(16).padStart(2,'0')).join('');
const INK='#2a1216',RED='#d5202a',HEAD='"Dela Gothic One","Arial Black",sans-serif';

/* ── brush: x runs along the street, y is the height above the pavement ── */
function brush(x,s,T,flip){const late=[];const p={x,s,T,seed:s.n*37+5,late,
  R:()=>rand(p.seed+=1.37),
  r(c,a,y,w,h){x.fillStyle=c;x.fillRect(a,-y,w,h)},
  poly(c,...q){x.fillStyle=c;x.beginPath();for(let i=0;i<q.length;i+=2)x.lineTo(q[i],-q[i+1]);x.fill()},
  o(c,a,y,rx,ry=rx){x.fillStyle=c;x.beginPath();x.ellipse(a,-y,rx,ry,0,0,TAU);x.fill()},
  d(c,path,a,y,k=1,ky=k){x.save();x.translate(a,-y);x.scale(k,ky);x.fillStyle=c;x.fill(new Path2D(path));x.restore()},
  l(c,w,...q){x.strokeStyle=c;x.lineWidth=w;x.lineCap='butt';x.lineJoin='round';x.beginPath();for(let i=0;i<q.length;i+=2)x.lineTo(q[i],-q[i+1]);x.stroke()},
  arc(c,a,y,w,h){x.fillStyle=c;x.beginPath();x.moveTo(a,-y);x.lineTo(a,-(y+h-w/2));x.arc(a+w/2,-(y+h-w/2),w/2,Math.PI,0);x.lineTo(a+w,-y);x.fill()},
  t(s,c,a,y,z,max){x.save();x.translate(a,-y);if(flip)x.scale(-1,1);x.font=`400 ${z}px ${HEAD}`;x.textAlign='center';const w=x.measureText(s).width;if(max&&w>max)x.scale(max/w,max/w);x.fillStyle=c;x.fillText(s,0,0);x.restore()},
  // light that must not be dimmed by the evening goes on top
  lit(f){late.push(f)}};return p}

/* ── pieces ── */
// one window. o: arch, bars (cross / two / tall), sill, box, wall
function win(p,a,y,w,h,o={}){const q=p.R(),q2=p.R(),q3=p.R(),on=q<p.T.lit,wall=o.wall||p.s.c,tr=o.trim||p.s.t,F=o.arch?(c,a,y,w,h)=>p.arc(c,a,y,w,h):(c,a,y,w,h)=>p.r(c,a,y+h,w,h);
  F(sh(wall,.76),a-7,y-2,w+7,h+7);F(tr,a-5,y-3,w+10,h+8);F('#3a1f3a',a,y,w,h);
  const inside=()=>{p.x.save();p.x.beginPath();if(o.arch){p.x.moveTo(a,-y);p.x.lineTo(a,-(y+h-w/2));p.x.arc(a+w/2,-(y+h-w/2),w/2,Math.PI,0);p.x.lineTo(a+w,-y)}else p.x.rect(a,-y-h,w,h);p.x.clip();
    const G=on?p.T.glass[0]:p.T.glass[1],G2=on?p.T.glass[2]:p.T.glass[3];p.r(G,a,y+h,w,h);
    if(on){p.r(G2,a,y+h,w,h*.34);if(q2<.24){const c=['#7a3040','#3d2a52','#8a4a2a'][q3*3|0];p.o(c,a+w*.55,y+h*.5,w*.13);p.d(c,'M-1-.2C-1-.9 1-.9 1-.2V1H-1Z',a+w*.55,y+h*.16,w*.27,h*.26)}else if(q2<.38){p.d('#5a2a30','M-10 0V-10C-10-18 6-20 7-12L9-20 12-14 15-20 16-10 14 0Z',a+w*.45,y,1.15)}}
    else p.poly(G2,a+w*.1,y,a+w*.62,y+h,a+w*.98,y+h,a+w*.46,y);
    if(q2>.55){const c=on?['#f7e3c4','#e88a6a','#f2b8a0'][q3*3|0]:['#d8b8a4','#a86a6a','#7f8fa0'][q3*3|0];p.d(c,'M0-1H.42C.4-.6 .2-.3 .12 0H0Z',a,y,w,h);p.d(c,'M1-1H.58C.6-.6 .8-.3 .88 0H1Z',a,y,w,h)}else if(q2>.44){const c=on?'#f0c890':'#b89a94';for(let i=0;i<5;i++)p.r(c,a,y+h-i*7,w,5)}
    p.x.restore();const b=o.bars||'cross',B=sh(tr,.94);if(b=='cross'){p.r(B,a+w/2-2.5,y+h,5,h);p.r(B,a,y+h*.62,w,5)}else if(b=='two')p.r(B,a+w/2-3,y+h,6,h);else if(b=='three'){p.r(B,a+w/3-2,y+h,5,h);p.r(B,a+w*2/3-2,y+h,5,h)}else if(b=='sash')p.r(B,a,y+h*.5+3,w,6)};
  p.r('#0000',0,0,0,0);on?(inside(),p.lit(inside)):inside();
  if(o.sill!==0){p.r(sh(wall,.74),a-9,y-9,w+16,6);p.r(sh(tr,1.12),a-10,y-1,w+20,8)}
  if(o.box&&q3<.5)box(p,a-2,y+2,w+4)}
function box(p,a,y,w){const g=['#5f8f4a','#7fae58'];for(let i=0;i<w/9;i++)p.o(g[i%2],a+5+i*9,y+7+p.R()*7,7.5);const f=[RED,'#f5c33b','#f7a8b0','#fff3e0'][p.R()*4|0];for(let i=0;i<w/13;i++)p.o(f,a+7+i*13,y+13+p.R()*5,3.3);p.r('#8a4a2c',a,y+3,w,12);p.r('#a85e38',a,y+3,w,4)}
function ac(p,a,y){p.r('rgba(42,18,22,.3)',a-5,y+27,48,36);p.r('#e8e2d6',a,y+32,46,34);p.r('#c4bcb2',a,y+4,46,6);p.o('#8f8a90',a+17,y+16,12);p.o('#5a5660',a+17,y+16,9);p.l('#a9a4a8',2.2,a+8,y+16,a+26,y+16);p.r('#b3aca6',a+34,y+26,8,2.5);p.r('#b3aca6',a+34,y+20,8,2.5);p.r('#6d6670',a+5,y-2,4,8);p.r('#6d6670',a+37,y-2,4,8)}
const WASH=['#fff3e0',RED,'#4fa89a','#f5c33b','#7d6bb5','#f2a28e'];
function wash(p,a,y,w){p.r('#6b5560',a-6,y+3,w+12,3);let u=a+3;while(u<a+w-16){const c=WASH[p.R()*6|0],k=p.R(),z=15+p.R()*11;if(k<.4)p.d(c,'M-11 0H11L17 9 11 13V30H-11V13L-17 9Z',u+15,y,1);else if(k<.7)p.d(c,'M-9 0H9L11 31H2L0 12-2 31H-11Z',u+13,y,1);else p.r(c,u,y,z+7,32);u+=k<.4?35:k<.7?28:z+12}}
const rail=(p,a,y,w,h,c)=>{p.r(c,a,y+h,w,5);p.r(c,a,y+5,w,5);for(let u=a+3;u<a+w-2;u+=9)p.r(c,u,y+h,2.6,h)};
function cornice(p,c,y,h=30){const w=p.s.w;p.r(sh(p.s.c,.68),0,y-h,w,9);p.r(c,0,y,w,h);p.r(sh(c,1.35),0,y,w,6);for(let u=6;u<w;u+=22)p.r(sh(c,.74),u,y-h+11,11,11)}
function bricks(p,y0,y1,n){for(let i=0;i<n;i++){const a=p.R()*p.s.w,y=y0+Math.round(p.R()*(y1-y0)/13)*13;p.r(sh(p.s.c,p.R()<.5?.88:1.14),a,y,25,8);if(p.R()<.4)p.r(sh(p.s.c,.9),a+29,y-13,20,8)}}
function stain(p,n){for(let i=0;i<n;i++){const a=p.R()*p.s.w,y=p.s.h*(.4+p.R()*.55),l=60+p.R()*130;p.d('rgba(60,20,30,.09)','M-1-1H1L.5 1H-.4Z',a,y-l/2,8+p.R()*14,l/2)}}

/* ── ground floors ── */
const DOOR=(p,a,w=46,c='#4a2230')=>{p.r(sh(c,.6),a-5,118,w+10,118);p.r(c,a,112,w,112);p.r(p.T.glass[1],a+7,104,w-14,54);p.poly(p.T.glass[3],a+12,50,a+24,104,a+34,104,a+22,50);p.o('#f5c33b',a+w-9,48,3.4)};
const GOODS={
 noodle(p,a,w){const g=p.T.shop;p.r('#5a2430',a,118,w,118);const f=()=>{p.r(g[0],a+5,112,w-10,66);p.r(g[1],a+5,112,w-10,20);for(let i=0;i<w/46;i++){const u=a+24+i*46;p.r('#c98a4a',u-15,64,30,8);p.r('#e6b878',u-15,72,30,7);p.r('#c98a4a',u-13,80,26,7);p.d('#8a5a30','M-15 0C-12-9 12-9 15 0Z',u,79)}p.o('#8a3a34',a+w*.72,88,9);p.r('#fff',a+w*.72-8,102,16,8);p.r('#fff',a+w*.72-13,78,26,24)};f();p.lit(f);
   p.r('#a8482e',a,50,w,10);p.r('#7a2e28',a,41,w,41);for(let u=a+16;u<a+w-10;u+=40){p.r('#33101f',u+6,24,4,24);p.r('#e2b04a',u-3,29,22,7)}for(let u=a+3,i=0;u<a+w-20;u+=27,i++){p.r(RED,u,120,24,34);p.t('●',i%2?'#fff':'#f5c33b',u+12,96,15)}},
 fruit(p,a,w){const g=p.T.shop;p.r('#40303c',a,118,w,118);const f=()=>{p.r(g[0],a+5,114,w-10,70);for(let k=0;k<2;k++){p.r('#8a5a3a',a+8,96-k*22,w-16,4);for(let u=a+16;u<a+w-14;u+=15)p.o(['#e8452e','#f5a52e','#7fae48','#f5d23b'][(p.R()*4)|0],u,102-k*22,6.5)}};f();p.lit(f);
   for(let k=0;k<Math.floor((w-6)/52);k++){const u=a+5+k*52;p.poly('#a86a3a',u,44,u+48,44,u+44,6,u+4,6);p.poly('#c98a4e',u,44,u+48,44,u+47,36,u+1,36);const c=[['#e8452e','#f0705a'],['#f59a2e','#ffc05a'],['#8fbf4e','#b0d870'],['#f5d23b','#fff08a'],['#9a4ab0','#c07ad0']][(k+p.s.n)%5];for(let i=0;i<11;i++){const x0=u+6+(i%6)*7.3+(i>5?3:0),y=47+(i>5?8:0);p.o(c[0],x0,y,5.6);p.o(c[1],x0-1.5,y+1.8,1.9)}p.r('#fff8ea',u+14,30,20,14)}},
 flower(p,a,w){const g=p.T.shop;p.r('#2f5a4c',a,118,w,118);const f=()=>{p.r(g[0],a+6,112,w-58,82);p.r(g[1],a+6,112,w-58,22);for(let i=0;i<5;i++)p.o(['#7fae58','#5f8f4a'][i%2],a+20+i*(w-84)/4,46,15,20)};f();p.lit(f);DOOR(p,a+w-48,42,'#24463c');
   for(let k=0;k<Math.floor((w-56)/30);k++){const u=a+16+k*30,c=[RED,'#f7a8b0','#fff3e0','#f5c33b','#b98ad8'][(k*2+p.s.n)%5];p.d('#8fa0ac','M-9 0H9L7 25H-7Z',u,24);for(let i=0;i<7;i++){const x0=u-10+(i*7.3)%21,y=30+(i*11)%22;p.l('#5f8f4a',2,u,22,x0,y);p.o(c,x0,y+2,5.4);p.o(sh(c,.8),x0,y+2,2)}}},
 laundry(p,a,w){const g=p.T.shop;p.r('#e8dcd0',a,118,w,118);const f=()=>{p.r(g[0],a+6,112,w-12,100);p.r(g[1],a+6,112,w-12,18)};f();p.lit(f);for(let u=a+12;u<a+w-34;u+=38)for(let k=0;k<2;k++){const y=84-k*42;p.r('#f4f1ec',u,y,34,38);p.r('#c9c2c4',u,y,34,7);p.o('#8f96a8',u+17,y-22,12);p.o(['#5fa8c0','#7f8fd0','#e88a9a'][(k+u|0)%3],u+17,y-22,8.6);p.o('#fff',u+14,y-19,2.4)}},
 brolly(p,a,w){const g=p.T.shop;p.r('#7a1a24',a,118,w,118);const f=()=>{p.r(g[0],a+6,112,w-60,94);p.r(g[1],a+6,112,w-60,20)};f();p.lit(f);DOOR(p,a+w-50,44,'#5a1420');const C=[RED,'#f5c33b','#2b7a6b','#7d6bb5','#33101f'];for(let i=0;i<Math.floor((w-66)/42);i++){const u=a+28+i*42,c=C[(i+p.s.n)%5];p.l('#33101f',2.6,u,92,u,48);p.d(c,'M-19 0C-17-20 17-20 19 0 13-5 8-5 6 0 3-5-3-5-6 0-8-5-13-5-19 0Z',u,72);p.d(C[(i+2)%5],'M-3 0H3L1 28H-1Z',u+17,46)}p.r('#5a1420',a+6,22,w-60,6)},
 cafe(p,a,w){const g=p.T.shop;p.r('#33403c',a,118,w,118);const f=()=>{p.r(g[0],a+6,112,w-60,84);p.r(g[1],a+6,112,w-60,20);for(let i=0;i<Math.floor((w-70)/44);i++){const u=a+26+i*44;p.l('#33101f',2,u,112,u,94);p.d('#f5c33b','M-9 0C-9-9 9-9 9 0Z',u,86);p.r('#8a5a3a',u-14,50,28,4);p.r('#8a5a3a',u-2,50,4,22);p.d('#fff','M-5-8H5L3 0H-3Z',u-5,50)}};f();p.lit(f);DOOR(p,a+w-50,44,'#8a3a2a');p.t('OPEN','#fff',a+30,40,10)},
 shutter(p,a,w){p.r('#54505c',a,118,w,118);for(let y=112;y>10;y-=9){p.r('#a7a2a6',a+6,y,w-12,7);p.r('#c4bfc0',a+6,y,w-12,2)}p.r('#6d6872',a+6,12,w-12,12);const c=['#d5202a','#4fa89a','#f5a52e'][p.s.n%3];p.x.lineCap='round';p.d(c,'M-46 8C-52-22-28-30-24-6-20-32 2-32 2-4 8-34 34-30 30-2 40-30 60-18 50 8 44 18 30 14 28 6 22 18 6 18 2 6-4 18-20 18-24 6-28 18-44 18-46 8Z',a+w/2,58,Math.min(1,w/120));p.t(['NAP','MEOW','RAIN'][p.s.n%3],'#fff',a+w/2,50,20,w*.56)},
 barber(p,a,w){const g=p.T.shop;p.r('#22405a',a,118,w,118);const f=()=>{p.r(g[0],a+6,112,w-70,90);p.r(g[1],a+6,112,w-70,20);p.o('#7f5a4a',a+(w-70)*.35,74,10);p.d('#fff3e0','M-19 0C-17-26 17-26 19 0V22H-19Z',a+(w-70)*.35,44);p.r('#8a2e34',a+(w-70)*.35-16,26,32,10)};f();p.lit(f);DOOR(p,a+w-62,42,'#17304a');for(let i=0;i<8;i++)p.poly(['#fff',RED,'#fff','#2f63c9'][i%4],a+w-15,96-i*7,a+w-5,101-i*7,a+w-5,94-i*7,a+w-15,89-i*7);p.o('#e8e2d6',a+w-10,99,7,5);p.o('#e8e2d6',a+w-10,38,7,5)}};
// the band over the shop with its name
function board(p,a,w,s,c=RED,ink='#fff'){p.r(sh(p.s.c,.6),a,122,w,10);p.r(sh(c,.7),a-3,154,w+6,34);p.r(c,a-3,157,w+6,32);p.r(sh(c,1.25),a-3,157,w+6,3);p.t(s,ink,a+w/2,132,22,w-18)}
function ground(p){const {w}=p.s,L=p.s.shops;p.r(sh(p.s.c,.62),0,128,w,128);let a=10;const each=(w-10*(L.length+1))/L.length;for(const [k,name,c,ink] of L){GOODS[k](p,a,each);if(name)board(p,a,each,name,c,ink);a+=each+10}p.r('#3a2430',0,6,w,6)}

/* ── nine kinds of house ── */
const KIND={
 // brick walk-up with a fire escape and a water tank
 walkup(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);bricks(p,170,h-40,46);const n=Math.round(w/118),st=w/n;for(let y=198,f=0;y<h-110;y+=122,f++)for(let i=0;i<n;i++){const a=i*st+st*.5-29;win(p,a,y,58,82,{bars:'sash',box:1});p.r(sh(p.s.t,1.1),a-9,y+97,76,9)}
  const I='#3a2430',a=st*.5-46,b=st*1.5+48;for(let y=190;y<h-120;y+=122){p.r('rgba(42,18,22,.22)',a-6,y-8,b-a,8);p.r(I,a,y+1,b-a,7);rail(p,a,y,b-a,34,I);if(y+122<h-120){p.l(I,5,a+20,y,b-30,y+122);p.l(I,3,a+20,y+18,b-30,y+140);for(let i=1;i<8;i++)p.l(I,3,a+20+(b-a-50)*i/8-6,y+122*i/8,a+20+(b-a-50)*i/8+8,y+122*i/8)}}p.l(I,4,a+14,190,a+14,150);p.l(I,4,a+30,190,a+30,150);cornice(p,p.s.t,h);
  const t=w*.7;p.l('#4a2a2c',6,t-26,h,t-20,h+34);p.l('#4a2a2c',6,t+26,h,t+20,h+34);p.r('#a8683e',t-34,h+84,68,52);for(let i=0;i<5;i++)p.r('#8a5232',t-34+i*15,h+84,3,52);p.r('#5a3428',t-34,h+72,68,4);p.r('#5a3428',t-34,h+48,68,4);p.poly('#6a3a30',t-40,h+84,t+40,h+84,t,h+112)},
 // old low shophouse under a tiled roof
 shophouse(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);p.r(sh(c,.8),0,h-6,w,26);const n=Math.round(w/100),st=w/n;for(let i=0;i<n;i++){const a=i*st+st*.5-27;win(p,a,206,54,96,{bars:'three',sill:0});for(const u of [a-26,a+59]){p.r(sh(p.s.sh,.7),u-2,304,26,102);p.r(p.s.sh,u,302,22,98);for(let k=0;k<9;k++)p.r(sh(p.s.sh,.78),u+3,296-k*10.5,16,4)}}
  p.r('#6a3328',0,196,w,6);rail(p,6,166,w-12,28,'#6a3328');p.r('#6a3328',0,h-26,w,8);for(let u=st*.5;u<w;u+=st*2){p.l('#33101f',2,u+st*.5,h-34,u+st*.5,h-46);const f=()=>{p.o(RED,u+st*.5,h-60,13,14);p.o('#f0545a',u+st*.5-2,h-60,5,14);p.r('#f5c33b',u+st*.5-7,h-45,14,4);p.r('#f5c33b',u+st*.5-7,h-72,14,4)};f();p.lit(f)}
  const R=p.s.roof||'#3f7a6c';p.poly(sh(R,.7),-4,h-12,w+4,h-12,w+4,h+4,-4,h+4);p.poly(R,-4,h,w+4,h,w-16,h+58,16,h+58);for(let u=2;u<w;u+=17){p.x.fillStyle=sh(R,.8);p.poly(sh(R,.82),u,h,u+7,h,lx(u+7,w),h+56,lx(u,w),h+56);p.o(sh(R,1.3),u+8.5,h-2,6.5)}p.r(sh(R,.6),10,h+66,w-20,11);p.r(sh(R,1.2),10,h+66,w-20,3);for(const [u,k] of [[10,1],[w-10,-1]])p.d(sh(R,.6),'M0 0H16V-10C8-10 0-16-6-26-12-14-8 0 0 0Z',u,h+55,k,1)},
 // plaster with arches, round balconies and vases
 arches(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);stain(p,5);const n=Math.round(w/110),st=w/n;for(let y=204,f=0;y<h-130;y+=140,f++){for(let i=0;i<n;i++){const a=i*st+st*.5-29,bal=(i+f+p.s.n)%2==0;win(p,a,y,58,104,{arch:1,bars:'two',sill:bal?0:1});p.d(sh(p.s.t,1.1),'M-5 0L-7-17H7L5 0Z',a+29,y+100);if(bal){p.r(sh(c,.72),a-16,y-10,92,12);p.r(p.s.t,a-20,y+1,98,9);rail(p,a-18,y,94,34,'#4a2c3c');if(p.R()<.7)for(let k=0;k<3;k++)p.o(['#5f8f4a','#7fae58','#4f7f44'][k],a+4+k*20,y+28+p.R()*12,11,14)}}p.r(sh(c,1.18),0,y+126,w,5);p.r(sh(c,.86),0,y+121,w,4)}
  for(let y=170;y<h-30;y+=44){p.r(sh(p.s.t,.98),0,y+20,14,20);p.r(sh(p.s.t,.98),w-14,y+20,14,20);p.r(sh(p.s.t,.98),0,y+42,8,20);p.r(sh(p.s.t,.98),w-8,y+42,8,20)}cornice(p,p.s.t,h,34);for(let u=8;u<w-10;u+=20){p.r(p.s.t,u,h+26,8,26);p.o(p.s.t,u+4,h+12,6,8)}p.r(sh(p.s.t,1.1),0,h+34,w,9)},
 // concrete block: wide windows, air conditioners, washing
 block(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);const n=Math.round(w/132),st=w/n;for(let y=184,f=0;y<h-90;y+=104,f++){p.r(sh(c,.86),0,y-10,w,3);for(let i=0;i<n;i++){const a=i*st+st*.5-47,q=p.R();win(p,a,y+12,94,62,{bars:'three'});if(q<.34)ac(p,a+22,y-16);else if(q<.66)wash(p,a-2,y+8,98);else if(q<.8){p.r(sh(p.s.sh,.75),a-10,y+12,114,34);p.r(p.s.sh,a-10,y+14,114,32);for(let u=a;u<a+100;u+=14)p.r(sh(p.s.sh,.85),u,y+14,3,32)}}}
  for(let i=1;i<n;i++)p.r(sh(c,.86),i*st-1,h,3,h-150);const k=w*.86;p.r('#8f8a92',k,h-20,7,h-170);p.r('#b8b2b6',k,h-20,2.5,h-170);stain(p,6);p.r(sh(c,1.2),0,h+14,w,20);p.r(sh(c,.7),0,h-6,w,7);p.l('#4a3a48',4,w*.2,h+14,w*.2,h+86);p.l('#4a3a48',3,w*.2-20,h+72,w*.2+20,h+72);p.l('#4a3a48',3,w*.2-14,h+58,w*.2+14,h+58);p.r(sh(c,.78),w*.45,h+58,86,46);p.r(sh(c,.55),w*.45+30,h+46,24,34);p.o('#d8d2cc',w*.45+104,h+34,17);p.o('#a9a2a6',w*.45+107,h+34,12)},
 // blank wall with a painting on it
 mural(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);bricks(p,170,h-40,16);const side=92;for(let y=190;y<h-90;y+=108)win(p,18,y,50,70,{bars:'two',box:1});const a=side+8,W=w-side-24,y0=182,H=h-y0-52;p.r(sh(c,.82),a-6,y0+H+6,W+12,H+12);p.x.save();p.x.beginPath();p.x.rect(a,-y0-H,W,H);p.x.clip();MURAL[p.s.art](p,a,y0,W,H);p.x.restore();for(let i=0;i<7;i++)p.r(sh(c,.95),a+p.R()*W,y0+p.R()*H,16+p.R()*16,7);cornice(p,p.s.t,h,26);p.r('#6b5560',w*.5,h+34,58,30);p.o('#4a3a48',w*.5+29,h+18,11);p.l('#6b5560',5,w*.3,h,w*.3,h+52)},
 // narrow house with bay windows and a gable
 bay(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);const m=w/2;for(let y=184;y<h-60;y+=126){p.r(sh(c,.74),m-84,y+112,160,122);p.r(sh(p.s.t,.96),m-78,y+112,156,122);p.poly(sh(p.s.t,.8),m-78,y+112,m-46,y+112,m-46,y-10,m-78,y-10);p.r(sh(p.s.t,1.12),m-82,y+118,164,9);win(p,m-38,y+26,76,72,{bars:'two',sill:0,trim:p.s.t});win(p,m-72,y+26,20,72,{bars:'',sill:0,trim:sh(p.s.t,.8)});win(p,m+52,y+26,20,72,{bars:'',sill:0,trim:p.s.t});p.r(p.s.sh,m-40,y+16,80,18);p.r(sh(p.s.sh,1.2),m-34,y+12,30,10);p.r(sh(p.s.sh,1.2),m+4,y+12,30,10);if(w>200)for(const u of [16,w-42])win(p,u,y+20,26,74,{bars:'sash'})}
  p.poly(sh(c,.7),-4,h-8,w+4,h-8,m,h+96);p.poly(c,14,h,w-14,h,m,h+78);p.o(p.s.t,m,h+28,19);p.o(p.T.glass[1],m,h+28,14);p.r(p.s.t,m-2,h+42,4,28);p.r(p.s.t,m-14,h+30,28,4);p.l(p.s.t,10,-4,h-4,m,h+92,w+4,h-4)},
 // small cinema
 cinema(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);for(let u=12;u<w;u+=24)p.r(sh(c,.86),u,h,10,h-230);p.r(sh(c,.6),0,250,w,30);const a=14,W=w-28;const f=()=>{p.r('#fff6dc',a,246,W,60);p.t(p.s.show[0],INK,w/2,220,23,W-20);p.t(p.s.show[1],RED,w/2,194,23,W-20)};p.r('#7a1a24',a-10,256,W+20,82);f();p.lit(f);const L=()=>{for(let u=a-4;u<a+W+6;u+=13){p.o('#ffe28a',u,251,3.4);p.o('#ffe28a',u,180,3.4)}};L();p.lit(L);
  p.d(sh(p.s.t,1),'M-70 0C-70-70-40-96 0-96S70-70 70 0H52C52-52 30-76 0-76S-52-52-52 0Z',w/2,h-138);p.d(RED,'M-44 0C-40-46 40-46 44 0 30-12 18-12 14 0 6-12-6-12-14 0-18-12-30-12-44 0Z',w/2,h-124);p.l(p.s.t,6,w/2,h-90,w/2,h-150);p.t(p.s.name,p.s.t,w/2,h-46,34,w-40);p.r(sh(p.s.t,1.1),0,h+12,w,14);for(const [u,k] of [[w*.14,1],[w*.86,1]])p.d(p.s.t,'M-16 0V-22L0-44 16-22V0Z',u,h+10,k)},
 // tiled café with portholes and a roof garden
 garden(p){const {w,h,c}=p.s;p.r(c,0,h,w,h);for(let y=176;y<h;y+=17)p.r(sh(c,.92),0,y,w,2);for(let u=0;u<w;u+=34)p.r(sh(c,.92),u,h,2,h-150);const n=Math.round(w/120),st=w/n;for(let y=196,f=0;y<h-80;y+=122,f++)for(let i=0;i<n;i++){const a=i*st+st*.5;if((i+f)%2){const q=p.R()<p.T.lit,g=()=>{p.o(q?p.T.glass[0]:p.T.glass[1],a,y+44,30);if(!q)p.poly(p.T.glass[3],a-14,y+20,a+2,y+68,a+14,y+66,a-2,y+18);p.r(p.s.t,a-30,y+46.5,60,5);p.r(p.s.t,a-2.5,y+74,5,60)};p.o(sh(c,.74),a-4,y+42,38);p.o(p.s.t,a,y+44,37);g();if(q)p.lit(g)}else win(p,a-41,y,82,86,{bars:'three',box:1})}
  p.r(p.s.t,0,h+8,w,18);p.r(sh(p.s.t,.7),0,h-8,w,7);rail(p,4,h+8,w-8,30,'#4a3a48');for(let u=10;u<w-6;u+=19)p.o(['#5f8f4a','#7fae58','#4f7f44'][p.R()*3|0],u,h+14+p.R()*20,14,13+p.R()*9);const m=w*.62;p.l('#fff3e0',5,m,h+10,m,h+80);p.d(RED,'M-52 0C-44-30 44-30 52 0Z',m,h+66);for(const k of [-1,1])p.d('#fff','M0-23C10-21 18-12 20 0H34C32-12 22-20 0-23Z',m,h+66,k,1)}};
const lx=(u,w)=>16+(u+4)/(w+8)*(w-32);
const MURAL={
 brolly(p,a,y,W,H){p.r('#2b7a8a',a,y+H,W,H);p.o('#f5a55a',a+W*.5,y+H*.62,W*.42);for(let i=0;i<30;i++)p.l('#8fd0d8',3,a+rand(i)*W,y+rand(i+9)*H,a+rand(i)*W-5,y+rand(i+9)*H-20);const k=W/150;p.l('#33101f',7*k,a+W/2,y+H*.66,a+W/2,y+H*.24);p.d('#33101f','M-3.500 0H3.500V18C3.500 32-18 32-18 18V14H-11V18C-11 23-3.500 23-3.500 18Z',a+W/2,y+H*.26,k);p.d(RED,'M-66 0C-62-66 62-66 66 0 52-15 34-15 26 0 14-15-14-15-26 0-34-15-52-15-66 0Z',a+W/2,y+H*.5,k);p.d('#f0545a','M-26 0C-24-34-10-50 0-50S24-34 26 0C14-15-14-15-26 0Z',a+W/2,y+H*.5,k)},
 koi(p,a,y,W,H){p.r('#1f4a6a',a,y+H,W,H);for(let i=0;i<5;i++)for(let j=0;j<7;j++){p.x.strokeStyle='#3a7a9a';p.x.lineWidth=5;p.x.beginPath();p.x.arc(a+(i+.5*(j%2))*W/4,-(y+j*26),W/8.5,Math.PI,0);p.x.stroke()}const k=W/130;for(const [u,v,r,c] of [[.36,.62,1,'#f4703a'],[.66,.36,-1,'#fff3e0']]){p.x.save();p.x.translate(a+W*u,-(y+H*v));p.x.rotate(r*.5);p.x.scale(k,k*r);p.x.fillStyle=c;p.x.fill(new Path2D('M0-62C24-52 26-10 6 24 10 40 22 48 26 62 10 58 2 54-2 46-8 56-18 60-28 60-22 48-12 40-6 24-26-8-24-50 0-62Z'));p.x.fillStyle=r>0?'#fff3e0':'#f4703a';p.x.fill(new Path2D('M2-40C16-34 14-18 4-16-10-16-12-36 2-40ZM-6 0C6-6 10 6 2 14-6 16-10 6-6 0Z'));p.x.fillStyle=INK;p.x.beginPath();p.x.arc(-9,-46,3,0,TAU);p.x.arc(10,-46,3,0,TAU);p.x.fill();p.x.restore()}},
 bowl(p,a,y,W,H){p.r('#f2b04a',a,y+H,W,H);for(let i=0;i<9;i++)p.poly('#f7c65a',a+W/2,y+H*.42,a+W/2+Math.cos(i*.7)*400,y+H*.42+Math.sin(i*.7)*400,a+W/2+Math.cos(i*.7+.35)*400,y+H*.42+Math.sin(i*.7+.35)*400);const k=W/150;p.l('#7a2e28',7*k,a+W*.5,y+H*.42,a+W*.9,y+H*.82);p.l('#7a2e28',7*k,a+W*.58,y+H*.42,a+W*1.02,y+H*.76);p.d('#fff3d6','M-52 4C-52-22-30-20-28-6-26-26-8-26-6-6-2-28 16-26 18-6 22-24 48-20 50 4Z',a+W/2,y+H*.44,k);p.o('#fff',a+W*.36,y+H*.5,13*k);p.o('#f5a52e',a+W*.36,y+H*.5,7*k);p.d(RED,'M-60 0H60C58 38 34 54 26 56V64H-26V56C-34 54-58 38-60 0Z',a+W/2,y+H*.42,k);p.d('#fff','M-54 12H54L52 20H-52Z',a+W/2,y+H*.42,k);for(const u of [-.16,.04,.22])p.d('#fff8ea','M0 0C-12-18 12-26 0-46 16-28-4-18 6 0Z',a+W*(.46+u),y+H*.62,k*1.1)},
 cat(p,a,y,W,H){p.r('#5a3a7a',a,y+H,W,H);p.o('#f7d25a',a+W*.56,y+H*.66,W*.34);const k=W/150;p.d('#1f1424','M-46 0C-58-50-40-78-30-92L-34-126-12-108H14L34-128 32-92C48-76 58-48 48 0 84-4 82-40 66-48 96-52 104 18 46 20H-46Z',a+W*.44,y+H*.2,k*1.05);p.o('#f7d25a',a+W*.33,y+H*.2+86*k,7*k,9*k);p.o('#f7d25a',a+W*.52,y+H*.2+86*k,7*k,9*k);p.o('#1f1424',a+W*.335,y+H*.2+86*k,2.6*k,7*k);p.o('#1f1424',a+W*.525,y+H*.2+86*k,2.6*k,7*k);p.r('#e88a6a',a,y+H*.16,W,H*.16)}};

/* ── the street: seven houses a side; words on the right side are painted mirrored so they read right ── */
const H=[
 {ad:0,k:'walkup',c:'#b5533c',t:'#e8c9a4',w:350,h:830,shops:[['noodle','NOODLES'],['cafe','',RED]],aw:[RED,'#fff'],sign:'HOTPOT'},
 {k:'arches',c:'#e6b678',t:'#fbe6c4',w:330,h:760,shops:[['flower','FLOWERS','#2f6a58'],['barber','',0]],aw:['#2b7a6b','#fff'],sign:'KARAOKE'},
 {k:'shophouse',c:'#d8a070',t:'#6a3328',sh:'#2f6f68',roof:'#3f7a6c',w:390,h:400,shops:[['brolly','UMBRELLAS',RED],['fruit','',0]],aw:['#33101f','#f5c33b'],cat:1},
 {ad:3,k:'block',c:'#b79a94',t:'#e4d6cc',sh:'#c4703a',w:400,h:1010,shops:[['laundry','LAUNDRY','#2f63a0'],['shutter','',0]],aw:['#2f63a0','#fff'],sign:'DUMPLINGS'},
 {k:'mural',c:'#a8455a',t:'#f0cfa8',art:'brolly',w:370,h:640,shops:[['cafe','CAT CAFE','#33101f','#f5c33b'],['fruit','',0]],aw:['#c85a1e','#fff3d6'],cat:1},
 {ad:2,k:'bay',c:'#4f8a80',t:'#f6e2c0',sh:'#c4522e',w:250,h:720,shops:[['noodle','TEA','#2b7a6b']],aw:['#c4522e','#fff3d6'],sign:'BUBBLE TEA'},
 {k:'cinema',c:'#7a3a5c',t:'#f5c878',name:'PALACE',show:['TONIGHT','RAIN AGAIN'],w:360,h:500,shops:[['cafe','',0],['shutter','',0]],aw:0},
 {k:'garden',c:'#c9704a',t:'#fbe6c4',w:340,h:560,shops:[['fruit','FRUIT','#e07a1e'],['flower','',0]],aw:['#e07a1e','#fff'],cat:1,sign:'BAKERY'},
 {ad:2,k:'block',c:'#8a6a8a',t:'#e6d2d8',sh:'#3f7a8a',w:410,h:930,shops:[['shutter','LOCKSMITH','#33101f','#f5c33b'],['noodle','',0]],aw:['#33101f','#f5c33b'],sign:'LUCKY 88'},
 {k:'arches',c:'#c77a6c',t:'#fbdcc0',w:330,h:700,shops:[['brolly','UMBRELLAS',RED],['cafe','',0]],aw:[RED,'#fff'],sign:'TAILOR'},
 {ad:1,k:'walkup',c:'#8a3a4a',t:'#e0b890',w:350,h:900,shops:[['barber','BARBER','#22405a'],['laundry','',0]],aw:['#2f63a0','#fff'],sign:'FISH BALLS'},
 {k:'shophouse',c:'#e2be8c',t:'#7a3a2c',sh:'#a83a30',roof:'#8a4a34',w:380,h:410,shops:[['fruit','MARKET','#2f6a58'],['noodle','',0]],aw:['#2b7a6b','#fff'],cat:1},
 {ad:0,k:'bay',c:'#d89a4a',t:'#fff0d4',sh:'#5a7a4a',w:250,h:780,shops:[['flower','PLANTS','#2f6a58']],aw:['#2b7a6b','#fff'],sign:'NAPS'},
 {k:'mural',c:'#5a6a8a',t:'#e8d8c8',art:'koi',w:370,h:680,shops:[['laundry','','#fff'],['cafe','COFFEE','#8a3a2a']],aw:[RED,'#fff'],sign:'NAILS'},
 {k:'mural',c:'#c98a5a',t:'#fbe6c4',art:'bowl',w:360,h:600,shops:[['noodle','RAMEN'],['shutter','',0]],aw:['#33101f','#f5c33b']},
 {k:'garden',c:'#6a8a7a',t:'#fbe6c4',w:340,h:610,shops:[['cafe','COFFEE','#8a3a2a'],['brolly','',0]],aw:['#c85a1e','#fff3d6'],cat:1}];
H.forEach((s,n)=>{s.n=n;s.len=s.w/U;s.top=130});
const ROW={'-1':[2,0,4,7,3,5,6,1],1:[11,10,13,8,12,14,9,15]};

let made='',set=[];
// seven copies of every front: sharp and clear for near, small and hazy for far
function bake(T,res){const key=T.name+res;if(key==made)return set;made=key;const side={};for(const d in ROW)for(const i of ROW[d])side[i]=d>0;
  set=H.map((s,i)=>{const W=Math.ceil(s.w*res),Hh=Math.ceil((s.h+s.top)*res),c=document.createElement('canvas');c.width=W;c.height=Hh;const x=c.getContext('2d');x.setTransform(W/s.w,0,0,res,0,(s.h+s.top)*res);const p=brush(x,s,T,side[i]);KIND[s.k](p);ground(p);
    x.globalCompositeOperation='source-atop';if(T.dim){x.globalCompositeOperation='multiply';const a=document.createElement('canvas');a.width=W;a.height=Hh;const y=a.getContext('2d');y.drawImage(c,0,0);y.globalCompositeOperation='source-in';y.fillStyle=T.dim;y.fillRect(0,0,W,Hh);x.save();x.setTransform(1,0,0,1,0,0);x.drawImage(a,0,0);x.restore()}
    x.globalCompositeOperation='source-over';if(T.dim)for(const f of p.late)f();
    // evening sun from the end of the street warms the top floors, the pavement end stays in shade
    x.globalCompositeOperation='source-atop';for(const [y0,a] of T.shade||[]){x.fillStyle=a;x.fillRect(0,-y0,s.w,y0+1)}
    const L=[c];for(let i=1;i<7;i++){const k=i<3?.5:.25,f=i/7;const m=document.createElement('canvas');m.width=Math.max(8,W*k);m.height=Math.max(8,Hh*k);const y=m.getContext('2d');y.imageSmoothingQuality='high';y.drawImage(c,0,0,m.width,m.height);y.globalCompositeOperation='source-atop';y.globalAlpha=f;y.fillStyle=`rgb(${T.haze})`;y.fillRect(0,0,m.width,m.height);L.push(m)}
    return {...s,L}});return set}
// paintings for the blank end walls
let ads=[],adsFor='';
function walls(T){if(adsFor==T.name)return ads;adsFor=T.name;return ads=['cat','brolly','bowl','koi'].map((k,i)=>{const w=230,h=300,r=1.6,c=document.createElement('canvas');c.width=w*r;c.height=h*r;const x=c.getContext('2d');x.setTransform(r,0,0,r,0,h*r);const p=brush(x,{c:'#7a4a4a',t:'#fff',w,h,n:i},T);p.r('#fff3e0',0,h,w,h);x.save();x.beginPath();x.rect(9,-h+9,w-18,h-18);x.clip();MURAL[k](p,9,9,w-18,h-18);x.restore();for(let j=0;j<12;j++)p.r('rgba(70,30,40,.16)',p.R()*w,p.R()*h,20,7);x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='multiply';x.fillStyle=T.dim||'#e8c8c0';x.fillRect(0,0,w*r,h*r);return c})}
return {bake,walls,ROW,H,U,sh,rgb,drop(){made=''}};
})();
