// Static pieces of the interface: poster, portrait, icons, upgrade cards.
const $=i=>document.getElementById(i);
const UI={
 HEART:f=>`<svg viewBox="0 0 30 30"><path d="M15 27C0 17 1 6 8 5 12 4 14 7 15 9 16 7 18 4 22 5 29 6 30 17 15 27Z" fill="${f?'#d5202a':'#8a5a3a'}" stroke="#fff" stroke-width="5" paint-order="stroke" stroke-linejoin="round"/>${f?'<path d="M7 11c0-2 1-3 3-3" stroke="#ff9a9c" stroke-width="2.4" fill="none" stroke-linecap="round"/>':''}</svg>`,
 MOVES:[['Swipe','dodge cars and bullets','<path d="M24 50H76M34 36L20 50 34 64M66 36L80 50 66 64" stroke="#33101f" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'],
  ['Tap','bounce bullets back','<path d="M50 14C74 14 90 32 90 54 80 46 70 46 62 54 54 46 46 46 38 54 30 46 20 46 10 54 10 32 26 14 50 14Z" fill="#d5202a"/><path d="M50 8V78C50 92 32 92 32 78" stroke="#33101f" stroke-width="7" fill="none" stroke-linecap="round"/>'],
  ['Red bullets','can\'t be blocked','<path d="M50 10L92 84H8Z" fill="#d5202a" stroke="#fff" stroke-width="7" stroke-linejoin="round"/><path d="M50 36V58M50 70v2" stroke="#fff" stroke-width="10" stroke-linecap="round"/>'],
  ['Golden umbrella','catch it to ram the cop','<circle cx="50" cy="50" r="42" fill="#f5c33b" stroke="#fff" stroke-width="7"/><path d="M68 22C66 38 58 54 46 64L36 54C46 42 56 32 68 22Z" fill="#d5202a"/><path d="M72 18L30 70C24 78 14 70 20 62" stroke="#33101f" stroke-width="5.5" fill="none" stroke-linecap="round"/>']],
 UPS:{wide:{n:'Wide canopy',d:'A perfect block also covers the lanes next to you.',max:1,i:'<path d="M50 20C76 20 96 38 96 62 86 54 76 54 66 62 58 54 42 54 34 62 24 54 14 54 4 62 4 38 24 20 50 20Z" fill="#d5202a"/><path d="M50 14V86" stroke="#33101f" stroke-width="7"/><path d="M22 80H8M14 74L8 80 14 86M78 80H92M86 74L92 80 86 86" stroke="#33101f" stroke-width="5" fill="none"/>'},
  heart:{n:'Second wind',d:'One more heart, and all of them refilled.',max:4,i:'<path d="M50 88C6 58 8 22 32 20 42 19 48 26 50 32 52 26 58 19 68 20 92 22 94 58 50 88Z" fill="#d5202a"/><path d="M50 40V68M36 54H64" stroke="#fff" stroke-width="9"/>'},
  chain:{n:'Double bounce',d:'Every third bullet you return hits twice.',max:3,i:'<path d="M8 80L36 32 60 68 90 22" stroke="#33101f" stroke-width="7" fill="none" stroke-linejoin="round"/><circle cx="36" cy="28" r="12" fill="#2f63c9"/><circle cx="60" cy="72" r="12" fill="#2f63c9"/><path d="M76 20L92 17 90 34" stroke="#33101f" stroke-width="7" fill="none"/>'},
  loud:{n:'Fast charge',d:'The golden umbrella comes 40% sooner.',max:2,i:'<circle cx="50" cy="50" r="40" fill="#f5c33b" stroke="#33101f" stroke-width="7"/><path d="M56 14L30 54H48L42 86 70 44H52Z" fill="#fff" stroke="#33101f" stroke-width="5" stroke-linejoin="round"/>'},
  time:{n:'Quick wrist',d:'The perfect-block window lasts longer.',max:2,i:'<circle cx="50" cy="56" r="34" fill="#fff" stroke="#33101f" stroke-width="8"/><path d="M50 56V22A34 34 0 0 1 80 40Z" fill="#d5202a"/><path d="M40 8H60" stroke="#33101f" stroke-width="8"/>'},
  heavy:{n:'Heavy return',d:'Perfect blocks hit one point harder.',max:2,i:'<path d="M10 34H58C78 34 90 44 96 52 90 60 78 70 58 70H10Z" fill="#c98a2e" stroke="#33101f" stroke-width="6" stroke-linejoin="round"/><path d="M28 34V70" stroke="#33101f" stroke-width="6"/><path d="M40 44H60" stroke="#ffe6a8" stroke-width="6"/>'},
  shard:{n:'Shrapnel',d:'A perfect block fires two extra bullets.',max:1,i:'<path d="M50 88V60M50 60V16M50 60L16 22M50 60L84 22" stroke="#33101f" stroke-width="7" fill="none"/><circle cx="50" cy="14" r="10" fill="#d5202a"/><circle cx="15" cy="20" r="10" fill="#d5202a"/><circle cx="85" cy="20" r="10" fill="#d5202a"/>'}},
 deck:ks=>ks.map(k=>`<button data-k="${k}"><svg viewBox="0 0 100 100" fill="none" stroke-linecap="round">${UI.UPS[k].i}</svg><b>${UI.UPS[k].n}</b><span>${UI.UPS[k].d}</span></button>`).join(''),
 head:(f,box='20 24 350 410')=>`<svg viewBox="${box}"><g class="sil">${headArt(f)}</g>${headArt(f)}</svg>`,
 mug(f){if(UI.m!=f){UI.m=f;$('mug').innerHTML=`<svg viewBox="70 40 300 300">${headArt(f)}</svg>`}}
};
$('pic').innerHTML=(()=>{const a=posterArt();return `<svg viewBox="0 -40 640 740"><g class="sil">${a}</g>${a}</svg>`})();
if(!matchMedia('(pointer:coarse)').matches){UI.MOVES[0][0]='Arrow keys';UI.MOVES[1][0]='Space or click'}
$('moves').innerHTML=UI.MOVES.map(([a,b,i])=>`<li><svg viewBox="0 0 100 100" aria-hidden="true">${i}</svg><b>${a}</b>${b}</li>`).join('');
UI.mug('calm');
