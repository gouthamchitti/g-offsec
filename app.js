'use strict';
/* G OffSec — offline reader, deep-neural read-along audio, progress memory. By Goutham Kumar. */

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const CONTENT='content/';
const Cap=window.Capacitor, TTS=Cap&&Cap.Plugins&&Cap.Plugins.TextToSpeech;
const NATIVE=!!TTS;
const synth=window.speechSynthesis;
const AUTHOR='Goutham Kumar';
const LINKEDIN='https://www.linkedin.com/in/chittigouthamkumar/';
const BRAND_HTML='<svg class="logo-mark" viewBox="0 0 100 100" aria-hidden="true"><polygon points="96,50 73,89.8 27,89.8 4,50 27,10.2 73,10.2" fill="none" stroke="var(--acc)" stroke-width="6" stroke-linejoin="round"/><path d="M62 38 A18 18 0 1 0 62 63 L62 52 L50 52" fill="none" stroke="var(--acc)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg><span>G&nbsp;OffSec</span>';
const LANGS=[{id:'en-IN',name:'English — India'},{id:'en-US',name:'English — US'},{id:'en-GB',name:'English — UK'},{id:'en-AU',name:'English — Australia'}];
/* clean per-book glyphs (line-art app icons) */
const _G='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">';
const GLYPH={
  zero2hero:_G+'<circle cx="12" cy="12" r="9"/><path d="M12 6.2 L14 12 L12 13.4 L10 12 Z" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/></svg>',
  threathunt:_G+'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.6"/><line x1="12" y1="12" x2="19" y2="7"/><circle cx="16.5" cy="8.6" r="1.1" fill="currentColor" stroke="none"/></svg>',
  threatintel:_G+'<path d="M2.5 12 C5.5 6.5 18.5 6.5 21.5 12 C18.5 17.5 5.5 17.5 2.5 12 Z"/><circle cx="12" cy="12" r="3.1"/></svg>',
  threatmodel:_G+'<circle cx="12" cy="5" r="2.4"/><circle cx="5.5" cy="18" r="2.4"/><circle cx="18.5" cy="18" r="2.4"/><line x1="11" y1="7" x2="6.5" y2="15.8"/><line x1="13" y1="7" x2="17.5" y2="15.8"/><line x1="7.8" y1="18" x2="16.2" y2="18"/></svg>',
  ir:_G+'<path d="M12 3.5 L21 19.5 H3 Z"/><line x1="12" y1="9.5" x2="12" y2="14"/><circle cx="12" cy="16.6" r="0.6" fill="currentColor" stroke="none"/></svg>',
  blueops:_G+'<path d="M12 3 L19.5 6 V11.5 C19.5 16.3 16 19.3 12 20.5 C8 19.3 4.5 16.3 4.5 11.5 V6 Z"/><path d="M8.6 12 L11 14.3 L15.4 9.6"/></svg>'
};
function bkIcon(b){ return GLYPH[b.id] ? '<span class="bk-glyph">'+GLYPH[b.id]+'</span>' : '<span class="bk-emoji">'+b.emoji+'</span>'; }
const _YR=new Date().getFullYear();
const LEGAL_HTML=`
<h1>Terms &amp; Copyright</h1>
<p class="legal-lead">G OffSec is created, owned, authored and operated solely by <strong>Chitti Goutham Kumar</strong> ("Goutham Kumar", "the Author"). Please read these terms before using the app.</p>

<h2>© Copyright</h2>
<p><strong>© ${_YR} Chitti Goutham Kumar. All rights reserved.</strong></p>
<p>All material in G OffSec — including every book, chapter, diagram, illustration, the deep-voice audio narration, the "G OffSec" name and hexagon logo, the user interface, the source code, and the overall design and arrangement — is the <strong>original, exclusive property of Chitti Goutham Kumar</strong> and is protected by copyright, database and trademark law.</p>

<h2>Licence to you</h2>
<p>You are granted a personal, non-exclusive, non-transferable, revocable licence to read and listen to this material on your own devices, for your own <strong>personal, non-commercial education</strong>. That licence is the whole of your permission; nothing else is granted by implication.</p>

<h2>You may not</h2>
<ul>
<li>copy, reproduce, republish, mirror, re-host, or upload the content anywhere;</li>
<li>sell, sub-licence, rent, or otherwise commercialise any part of it;</li>
<li>create derivative works, translations, or adaptations from it;</li>
<li>extract, scrape, or data-mine the text, audio, or assets (including for training machine-learning models);</li>
<li>remove, obscure, or alter any copyright, author credit, or trademark;</li>
<li>present this work, in whole or in part, as your own.</li>
</ul>
<p>Any use beyond the personal licence above requires the <strong>Author's prior written permission</strong>.</p>

<h2>Educational purpose &amp; ethical-use</h2>
<p>This material is provided strictly for <strong>lawful, authorised, defensive and educational</strong> security learning. Security techniques described here must only be used on systems you own or are <strong>explicitly authorised in writing</strong> to test. You are solely responsible for complying with all applicable laws. The Author does not condone and accepts no responsibility for any unlawful or unauthorised use.</p>

<h2>No warranty &amp; limitation of liability</h2>
<p>The content is provided "as is", without warranty of any kind, express or implied. It may contain errors and is not professional, legal, or security advice. To the fullest extent permitted by law, the Author is not liable for any loss or damage arising from use of, or reliance on, this material.</p>

<h2>AI-assisted narration</h2>
<p>The read-along audio is computer-generated narration of the Author's written work. The underlying text and its arrangement remain the Author's copyright.</p>

<h2>Privacy — fully offline</h2>
<p>G OffSec runs <strong>entirely offline</strong>. It collects no personal data, contains no trackers, ads, or analytics, and sends nothing to any server. Your reading progress, bookmarks and star-marks are stored <strong>only on your own device</strong> and never leave it.</p>

<h2>Trademarks</h2>
<p>"G OffSec" and the G hexagon logo are marks of Chitti Goutham Kumar and may not be used without permission.</p>

<h2>Contact</h2>
<p>For permissions or enquiries: <a href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">Chitti Goutham Kumar on LinkedIn ↗</a></p>

<p class="legal-foot">© ${_YR} Chitti Goutham Kumar · G OffSec · All rights reserved.</p>
`;

const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};

let LIB=[], CUR={book:null,meta:null,chIdx:0}, CURCAT=null, BLOCKS=[];
const BOOKCACHE={};
const settings=store.get('settings',{rate:1,voiceLang:'en-IN',voiceIdx:-1,fs:17,theme:'dark'});
if(!settings.voiceLang) settings.voiceLang='en-IN';

/* global error guard — never white-screen */
window.onerror=function(m){ try{toast('⚠ '+String(m).slice(0,80));}catch(e){} return false; };
let toastT=null;
function toast(msg){ const t=$('#toast'); if(!t)return; t.textContent=msg; t.hidden=false;
  requestAnimationFrame(()=>t.classList.add('show')); clearTimeout(toastT);
  toastT=setTimeout(()=>{t.classList.remove('show'); setTimeout(()=>{t.hidden=true;},300);},2800); }

/* ---------- progress model ---------- */
function prog(id){ return store.get('prog:'+id,{pos:{},max:{},lastCh:0}); }
function saveProg(id,p){ store.set('prog:'+id,p); }
function bookPct(id){
  const b=LIB.find(x=>x.id===id); if(!b)return 0;
  const p=prog(id); let s=0; for(const k in p.max) s+=p.max[k];
  return Math.min(100,Math.round(100*s/b.chapterCount));
}
function chDone(id,idx){ return (prog(id).max[idx]||0)>0.9; }

/* ---------- boot ---------- */
async function boot(){
  applyTheme(); applyFont();
  try{ LIB=await (await fetch(CONTENT+'library.json')).json(); }
  catch(e){ $('#library').innerHTML='<p class="empty">Could not load library.</p>'; return; }
  try{ renderDrawer(); renderLibrary(); renderContinue(); wireChrome(); const vn=$('#voiceName'); if(vn) vn.textContent='Alan · deep bass'; }
  catch(e){ toast('init: '+e.message); }
  history.replaceState({view:'library'},'');
}

/* ---------- LIBRARY ---------- */
function renderContinue(){
  const id=store.get('lastBook',null); const el=$('#continueCard');
  if(!id||!LIB.find(x=>x.id===id)){ el.innerHTML=''; return; }
  const b=LIB.find(x=>x.id===id), p=prog(id), ch=Math.min(p.lastCh||0,b.chapterCount-1), pct=bookPct(id);
  el.innerHTML=`<div class="cont" data-id="${id}" data-ch="${ch}">
    <div class="cont-top"><span class="mono cont-k">▸ CONTINUE</span><span class="mono cont-pct">${pct}%</span></div>
    <div class="cont-title">${b.emoji} ${esc(b.title)}</div>
    <div class="cont-ch mono">${esc((BOOKCACHE[id]?BOOKCACHE[id].chapters[ch].title:'Resume'))}</div>
    <div class="cont-bar"><i style="width:${pct}%"></i></div></div>`;
  const c=$('#continueCard .cont'); if(c) c.onclick=()=>openReader(id,ch);
  if(!BOOKCACHE[id]) loadBook(id).then(renderContinue).catch(()=>{});
}
function catSlug(c){ return (c||'').toLowerCase().replace(/[^a-z]/g,''); }
function renderLibrary(cat){
  CURCAT = cat===undefined?CURCAT:cat;
  const _cc=$('#continueCard'),_ch=$('#catChips'); if(_cc)_cc.style.display=''; if(_ch)_ch.style.display='';
  const _ls=$('#libStats'); if(_ls) _ls.innerHTML='';
  const cats=[...new Set(LIB.map(b=>b.category))];
  $('#catChips').innerHTML=`<button class="chip ${!CURCAT?'on':''}" data-cat="">All</button>`+
    cats.map(c=>`<button class="chip ${CURCAT===c?'on':''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('');
  $$('#catChips .chip').forEach(ch=> ch.onclick=()=>{ renderLibrary(ch.dataset.cat||null); window.scrollTo(0,0); });
  const shown = CURCAT? cats.filter(c=>c===CURCAT) : cats;
  let h='';
  for(const c of shown){
    h+=`<div class="cat">${esc(c)}</div><div class="grid">`;
    for(const b of LIB.filter(x=>x.category===c)){
      const pct=bookPct(b.id);
      h+=`<div class="card app" data-book="${b.id}">
        <div class="bk-ic cat-${catSlug(b.category)}">
          <span class="bk-grid"></span>
          ${bkIcon(b)}
          <span class="bk-badge mono">${b.chapterCount}</span>
          ${pct?`<span class="bk-pbar"><i style="width:${pct}%"></i></span>`:''}
          <span class="bk-open">›</span>
        </div>
        <div class="card-title">${esc(b.title)}</div></div>`;
    }
    h+=`</div>`;
  }
  $('#library').innerHTML=h;
  $$('#library .card').forEach(c=> c.onclick=()=>openBook(c.dataset.book));
}

/* ---------- BOOK ---------- */
async function loadBook(id){ if(BOOKCACHE[id])return BOOKCACHE[id];
  const b=await (await fetch(CONTENT+id+'/book.json')).json(); BOOKCACHE[id]=b; return b; }
async function openBook(id,push=true){
  const b=await loadBook(id); CUR.book=id; CUR.meta=b; store.set('lastBook',id);
  const p=prog(id), pct=bookPct(id), lastCh=Math.min(p.lastCh||0,b.chapters.length-1);
  $('#bookHead').innerHTML=`
    <div class="be-tile bk-ic cat-${catSlug(b.category)}"><span class="bk-grid"></span>${bkIcon(b)}</div>
    <div style="flex:1;min-width:0">
      <h2>${esc(b.title)}</h2>
      <div class="bm">${esc(b.category)} · ${b.chapterCount} chapters · ${pct}% read</div>
      <div class="hbar"><i style="width:${pct}%"></i></div>
      <button class="resume" id="resumeBtn">▶  ${pct?'Resume':'Start'} · ${esc(b.chapters[lastCh].title)}</button>
    </div>`;
  $('#chapterList').innerHTML=b.chapters.map((c,i)=>{const cp=Math.round(100*(prog(id).max[i]||0));return `
    <div class="chrow ${chDone(id,i)?'done':''}" data-i="${i}">
      <div class="cn">${chDone(id,i)?'✓':(i+1)}</div>
      <div class="ct">${esc(c.title)}${cp&&!chDone(id,i)?`<span class="cpct mono"> · ${cp}%</span>`:''}</div>
      <div class="cg">›</div></div>`;}).join('');
  $$('#chapterList .chrow').forEach(r=> r.onclick=()=>openReader(id,+r.dataset.i));
  $('#resumeBtn').onclick=()=>openReader(id,lastCh);
  showView('book',esc(b.title),push,{view:'book',id});
  window.scrollTo(0,0);
}

/* ---------- READER ---------- */
let saveTimer=null;
async function openReader(id,idx,push=true){
  const b=await loadBook(id); idx=Math.max(0,Math.min(idx,b.chapters.length-1));
  CUR.book=id; CUR.meta=b; CUR.chIdx=idx;
  const p=prog(id); p.lastCh=idx; saveProg(id,p); store.set('lastBook',id);
  let frag=''; try{ frag=await (await fetch(CONTENT+id+'/'+b.chapters[idx].file)).text(); }
  catch(e){ frag='<p class="empty">Chapter failed to load.</p>'; }
  $('#readerMeta').textContent=`${b.emoji} ${b.title} · ${idx+1}/${b.chapters.length}`;
  const body=$('#readerBody'); body.innerHTML=frag;
  try{ prepBlocks(body); }catch(e){ BLOCKS=[]; }
  $('#readerEnd').innerHTML = idx<b.chapters.length-1
    ? `<button class="resume" id="nextCh">Next ▸ ${esc(b.chapters[idx+1].title)}</button>`
    : `<p class="empty">— end of book —</p>`;
  const nx=$('#nextCh'); if(nx) nx.onclick=()=>openReader(id,idx+1);
  updateBmBtn();
  showView('reader',esc(b.chapters[idx].title),push,{view:'reader',id,idx});
  tts.reset(); if(b.audio) await tts.setup(idx); $('#audiobar').hidden=!tts.hasAudio;
  const pos=(prog(id).pos||{})[idx]||0;
  setTimeout(()=>{ try{ const h=document.body.scrollHeight-window.innerHeight; window.scrollTo(0, pos>0.01&&h>0? pos*h : 0); setRtProg(pos); }catch(e){} }, 60);
}
function onReaderScroll(){
  if($('#view-reader').hidden) return;
  const h=document.body.scrollHeight-window.innerHeight; if(h<=0) return;
  const frac=Math.min(1,Math.max(0,window.scrollY/h));
  setRtProg(frac);
  const id=CUR.book,idx=CUR.chIdx; if(id==null) return;
  clearTimeout(saveTimer);
  saveTimer=setTimeout(()=>{ const p=prog(id); p.pos=p.pos||{}; p.max=p.max||{};
    p.pos[idx]=frac; p.max[idx]=Math.max(p.max[idx]||0,frac); p.lastCh=idx; saveProg(id,p); }, 350);
}
function setRtProg(f){ $('#rtProgFill').style.width=(f*100).toFixed(1)+'%'; }

function prepBlocks(root){
  BLOCKS=[];
  root.querySelectorAll('p,li,h1,h2,h3,h4,blockquote,td,figcaption,pre').forEach(el=>{
    if(el.closest('pre')&&el.tagName!=='PRE') return;
    const txt=(el.innerText||el.textContent||'').trim();
    if(txt.length<2) return;
    el.classList.add('tts-block'); el.dataset.b=BLOCKS.length;
    el.onclick=()=>tts.playFrom(+el.dataset.b);
    BLOCKS.push({el,text:txt});
  });
}

/* ---------- TTS: fixed languages + optional device voices ---------- */
let VOICES=[];
async function initVoices(){
  try{
    if(NATIVE && TTS.getSupportedVoices){ const r=await TTS.getSupportedVoices(); VOICES=((r&&r.voices)||[]).map((v,i)=>({name:v.name||('Voice '+(i+1)),lang:v.lang||'',idx:i})); }
    else if(synth){ const load=()=>{VOICES=(synth.getVoices()||[]).map((v,i)=>({name:v.name,lang:v.lang,idx:i,_v:v}));fillVoices();}; load(); if(synth.onvoiceschanged!==undefined) synth.onvoiceschanged=load; setTimeout(load,700); }
  }catch(e){}
  fillVoices();
}
function fillVoices(){
  const sel=$('#voiceSel'); if(!sel)return;
  let h='<optgroup label="Languages">'+LANGS.map(l=>`<option value="lang:${l.id}" ${settings.voiceIdx<0&&settings.voiceLang===l.id?'selected':''}>${l.name}</option>`).join('')+'</optgroup>';
  const en=VOICES.filter(v=>/^en/i.test(v.lang));
  if(en.length) h+='<optgroup label="Device voices">'+en.map(v=>`<option value="v:${v.idx}" ${settings.voiceIdx===v.idx?'selected':''}>${esc(v.name)}${v.lang?' ('+v.lang+')':''}</option>`).join('')+'</optgroup>';
  sel.innerHTML=h;
}
function speakOne(text){
  const t=(text||'').trim(); if(!t) return Promise.resolve();
  if(NATIVE){
    const opts={text:t, lang:settings.voiceLang||'en-US', rate:clamp(settings.rate,0.1,2), pitch:1};
    if(settings.voiceIdx>=0 && VOICES[settings.voiceIdx]) opts.voice=settings.voiceIdx;
    try{ return Promise.resolve(TTS.speak(opts)).catch(()=>{}); }catch(e){ return Promise.resolve(); }
  }
  if(synth){ return new Promise(res=>{ try{ const u=new SpeechSynthesisUtterance(t);
    let v=null; if(settings.voiceIdx>=0&&VOICES[settings.voiceIdx]&&VOICES[settings.voiceIdx]._v) v=VOICES[settings.voiceIdx]._v;
    if(!v) v=(synth.getVoices()||[]).find(x=>x.lang&&x.lang.toLowerCase().startsWith((settings.voiceLang||'en').slice(0,2).toLowerCase()));
    if(v){u.voice=v;u.lang=v.lang;} else u.lang=settings.voiceLang||'en-US';
    u.rate=settings.rate; u.onend=res; u.onerror=res; synth.cancel(); synth.speak(u);
  }catch(e){res();} }); }
  return Promise.resolve();
}
function stopSpeak(){ try{ if(NATIVE){TTS.stop&&TTS.stop();} else if(synth){synth.cancel();} }catch(e){} }

/* ===== pre-rendered audio player (reliable play/pause/stop/seek) ===== */
const au=$('#au');
const AUDIOCACHE={};
async function getAudioMeta(id){ if(AUDIOCACHE[id]!==undefined) return AUDIOCACHE[id];
  let m=null; try{ m=await (await fetch(CONTENT+id+'/audio/audio.json')).json(); }catch(e){} AUDIOCACHE[id]=m; return m; }

const tts={ hasAudio:false, dur:0, winStart:[], cur:-1,
  get playing(){ return !!(au && au.src && !au.paused); },
  reset(){ try{au.pause(); au.currentTime=0;}catch(e){} this.hasAudio=false; this.cur=-1; clearHL(); setProg(0); updatePlayUI(false); },
  async setup(idx){
    this.cur=-1; this.winStart=[];
    const am=(CUR.meta&&CUR.meta.audio)? await getAudioMeta(CUR.book):null;
    const file=String(idx+1).padStart(3,'0')+'.mp3';
    if(am && am[file]!=null){
      this.hasAudio=true; this.dur=am[file];
      au.src=CONTENT+CUR.book+'/audio/'+file; try{au.load();}catch(e){}
      au.playbackRate=clamp(settings.rate||1,0.5,2);
      this.computeWindows();
      $('#aPlay').style.opacity='1';
    }else{
      this.hasAudio=false; try{au.pause(); au.removeAttribute('src'); au.load();}catch(e){}
      $('#aPlay').style.opacity='.4';
    }
  },
  computeWindows(){ let total=0; for(const b of BLOCKS) total+=Math.max(2,b.text.length); if(!total)total=1; let cum=0;
    this.winStart=BLOCKS.map(b=>{ const s=this.dur*cum/total; cum+=Math.max(2,b.text.length); return s; }); },
  play(){ if(!this.hasAudio){ toast('Narration for this book is coming soon'); return;} au.play().catch(()=>{}); },
  playFrom(i){ if(!this.hasAudio) return; if(this.winStart[i]!=null){ try{au.currentTime=this.winStart[i];}catch(e){} } au.play().catch(()=>{}); },
  pause(){ try{au.pause();}catch(e){} },
  stop(){ try{au.pause(); au.currentTime=0;}catch(e){} clearHL(); setProg(0); updatePlayUI(false); },
  toggle(){ if(!this.hasAudio){ toast('Narration for this book is coming soon'); return;} au.paused? this.play():this.pause(); },
  onTime(){ const d=au.duration||this.dur||1, t=au.currentTime; setProg(t/d);
    let i=0; while(i+1<this.winStart.length && this.winStart[i+1]<=t) i++;
    if(i!==this.cur){ this.cur=i; if(BLOCKS[i]) highlight(i); } },
  onEnd(){ updatePlayUI(false); clearHL();
    const p=prog(CUR.book); p.max=p.max||{}; p.max[CUR.chIdx]=1; saveProg(CUR.book,p);
    if(CUR.meta && CUR.chIdx<CUR.meta.chapters.length-1){ openReader(CUR.book,CUR.chIdx+1).then(()=>setTimeout(()=>tts.play(),700)); } }
};
function highlight(i){ clearHL(); const el=BLOCKS[i].el; el.classList.add('tts-active','block-lead'); el.scrollIntoView({behavior:'smooth',block:'center'}); }
function clearHL(){ $$('.tts-active').forEach(e=>e.classList.remove('tts-active','block-lead')); }
function setProg(f){ $('#aProgFill').style.width=(f*100).toFixed(1)+'%'; }
function updatePlayUI(p){ $('#aPlay').textContent=p?'⏸':'▶'; }

/* ---------- BOOKMARKS ---------- */
function bms(){ return store.get('bookmarks',[]); }
function isBm(id,idx){ return bms().some(x=>x.id===id&&x.idx===idx); }
function toggleBm(){ const id=CUR.book,idx=CUR.chIdx,b=CUR.meta; let a=bms();
  if(isBm(id,idx)) a=a.filter(x=>!(x.id===id&&x.idx===idx));
  else a.unshift({id,idx,title:b.chapters[idx].title,bookTitle:b.title,emoji:b.emoji,ts:Date.now()});
  store.set('bookmarks',a); updateBmBtn(); }
function updateBmBtn(){ const on=isBm(CUR.book,CUR.chIdx); const b=$('#bmBtn'); if(b){b.textContent=on?'★':'☆';b.classList.toggle('on',on);} }
function renderBookmarks(){
  const a=bms();
  $('#bookmarksList').innerHTML = a.length
    ? `<div class="cat">Bookmarks</div>`+a.map(x=>`<div class="sr" data-id="${x.id}" data-i="${x.idx}">
        <div class="srt">${esc(x.title)}</div><div class="srb">${x.emoji} ${esc(x.bookTitle)}</div></div>`).join('')
    : '<p class="empty">No bookmarks yet.<br>Tap ☆ while reading to save a spot.</p>';
  $$('#bookmarksList .sr').forEach(el=> el.onclick=()=>openReader(el.dataset.id,+el.dataset.i));
  showView('bookmarks','Bookmarks',true,{view:'bookmarks'});
}

/* ---------- SEARCH (full-text) ---------- */
let SEARCHIDX=null, idxLoading=false;
function ensureIndex(){ if(SEARCHIDX||idxLoading)return Promise.resolve(); idxLoading=true;
  return fetch(CONTENT+'searchindex.json').then(r=>r.json()).then(d=>{SEARCHIDX=d;}).catch(()=>{SEARCHIDX=[];}).finally(()=>{idxLoading=false;}); }
function bookMeta(id){ return LIB.find(x=>x.id===id)||{emoji:'',title:id,category:''}; }
function snippet(x,q){ const k=x.toLowerCase().indexOf(q); if(k<0)return''; const a=Math.max(0,k-44),pre=a>0?'… ':'';
  const seg=x.slice(a,k+q.length+90); const re=new RegExp('('+q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','ig');
  return pre+esc(seg).replace(re,'<mark>$1</mark>'); }
async function doSearch(qraw){
  const q=qraw.trim().toLowerCase();
  const cont=$('#continueCard'), chips=$('#catChips'), lib=$('#library');
  if($('#view-library').hidden){ showView('library',BRAND_HTML,false); }
  if(q.length<2){ cont.style.display=''; chips.style.display=''; renderLibrary(CURCAT); return; }
  cont.style.display='none'; chips.style.display='none';
  if(!SEARCHIDX){ lib.innerHTML='<p class="empty">indexing the arsenal…</p>'; await ensureIndex(); }
  let res=LIB.filter(b=>b.title.toLowerCase().includes(q)).map(b=>({t:b.emoji+' '+b.title,s:'Book · '+b.category,id:b.id,i:'',snip:''}));
  if(SEARCHIDX){ const th=[],bh=[];
    for(const e of SEARCHIDX){ const tm=e.t.toLowerCase().includes(q), bm=!tm&&e.x.toLowerCase().includes(q);
      if(tm) th.push({t:e.t,s:bookMeta(e.b).emoji+' '+bookMeta(e.b).title,id:e.b,i:e.i,snip:snippet(e.x,q)});
      else if(bm) bh.push({t:e.t,s:bookMeta(e.b).emoji+' '+bookMeta(e.b).title,id:e.b,i:e.i,snip:snippet(e.x,q)}); }
    res=res.concat(th,bh); }
  lib.innerHTML=res.length?`<div class="sr-count">${res.length} result${res.length>1?'s':''}</div><div class="search-results">`+res.slice(0,160).map(r=>`
      <div class="sr" data-id="${r.id}" data-i="${r.i}"><div class="srt">${esc(r.t)}</div><div class="srb">${esc(r.s)}</div>${r.snip?`<div class="srx">${r.snip}</div>`:''}</div>`).join('')+'</div>'
    :'<p class="empty">No matches found.</p>';
  $$('#library .sr').forEach(el=> el.onclick=()=> el.dataset.i===''?openBook(el.dataset.id):openReader(el.dataset.id,+el.dataset.i));
}

/* ---------- DRAWER ---------- */
function renderDrawer(){
  const cats=[...new Set(LIB.map(b=>b.category))];
  $('#drCats').innerHTML=cats.map(c=>`<button class="dr-item sub" data-cat="${esc(c)}"><span class="di">▹</span> ${esc(c)}</button>`).join('');
  $('#drFoot').innerHTML=`by ${esc(AUTHOR)}<br><a href="${LINKEDIN}" target="_blank" rel="noopener noreferrer" class="dr-link">LinkedIn ↗</a><br><span class="dr-copy">© ${_YR} Chitti Goutham Kumar · all rights reserved</span>`;
  $$('#drCats .dr-item').forEach(b=> b.onclick=()=>{ closeDrawer(); showView('library',BRAND_HTML,false); renderLibrary(b.dataset.cat); window.scrollTo(0,0); });
  $$('#drNav .dr-item[data-act]').forEach(b=> b.onclick=()=>onDrawerAct(b.dataset.act));
}
function openDrawer(){ $('#scrim').hidden=false; $('#drawer').hidden=false; requestAnimationFrame(()=>{$('#drawer').classList.add('open');$('#scrim').classList.add('show');}); }
function closeDrawer(){ $('#drawer').classList.remove('open'); $('#scrim').classList.remove('show'); setTimeout(()=>{$('#drawer').hidden=true;$('#scrim').hidden=true;},260); }
function onDrawerAct(act){ closeDrawer();
  if(act==='library'){ showView('library',BRAND_HTML,false); renderLibrary(null); window.scrollTo(0,0); }
  else if(act==='continue'){ const id=store.get('lastBook',null); id?openReader(id,prog(id).lastCh||0):0; }
  else if(act==='bookmarks'){ renderBookmarks(); }
  else if(act==='search'){ showView('library',BRAND_HTML,false); renderLibrary(); const s=$('#search'); s.value=''; s.focus(); window.scrollTo(0,0); }
  else if(act==='settings'){ openSheet(); }
  else if(act==='legal'){ renderLegal(); }
  else if(act==='about'){ aboutDialog(); }
}
function renderLegal(){
  $('#legalBody').innerHTML=LEGAL_HTML;
  showView('legal','Terms &amp; Copyright',true,{view:'legal'});
  window.scrollTo(0,0);
}
function aboutDialog(){ toast('G OffSec · '+LIB.length+' books · '+LIB.reduce((a,b)=>a+b.chapterCount,0)+' chapters · by '+AUTHOR); }

/* ---------- VIEW ROUTER ---------- */
function showView(name,title,push=true,state=null){
  ['library','book','reader','search','bookmarks','legal'].forEach(v=> $('#view-'+v).hidden=(v!==name));
  $('#appbarTitle').innerHTML=title||BRAND_HTML;
  const lib=(name==='library');
  $('#menuBtn').hidden=!lib; $('#backBtn').hidden=lib;
  const inReader=(name==='reader');
  $('#readerTools').hidden=!inReader;
  if(!inReader){ tts.stop(); } $('#audiobar').hidden=!inReader;
  document.body.classList.toggle('reading',inReader);
  if(push&&state) history.pushState(state,'');
}
function goBack(){ if(!$('#view-reader').hidden){ openBook(CUR.book,false); return; }
  showView('library',BRAND_HTML,false); renderLibrary(); renderContinue(); }
window.addEventListener('popstate',e=>{ const s=e.state;
  if(!s||s.view==='library'){ showView('library',BRAND_HTML,false); renderLibrary(); renderContinue(); }
  else if(s.view==='book') openBook(s.id,false);
  else if(s.view==='reader') openReader(s.id,s.idx,false);
  else if(s.view==='bookmarks') renderBookmarks();
  else if(s.view==='legal') renderLegal(); });

/* ---------- CHROME ---------- */
function wireChrome(){
  $('#menuBtn').onclick=openDrawer;
  $('#backBtn').onclick=()=> history.length>1?history.back():goBack();
  $('#scrim').onclick=closeDrawer;
  $('#searchBtn').onclick=()=>{ showView('library',BRAND_HTML,false); renderLibrary(); const s=$('#search'); s.value=''; s.focus(); window.scrollTo(0,0); };
  let st=null; $('#search').addEventListener('focus',ensureIndex);
  $('#search').addEventListener('input',e=>{ clearTimeout(st); const v=e.target.value; st=setTimeout(()=>doSearch(v),220); });
  // reader tools
  $('#zoomIn').onclick=()=>{ settings.fs=clamp((settings.fs||17)+1,14,26); applyFont(); saveSettings(); };
  $('#zoomOut').onclick=()=>{ settings.fs=clamp((settings.fs||17)-1,14,26); applyFont(); saveSettings(); };
  $('#bmBtn').onclick=toggleBm;
  $('#chapsBtn').onclick=()=> openBook(CUR.book);
  // audio
  $('#aPlay').onclick=()=>tts.toggle();
  $('#aPrev').onclick=()=>{ if(CUR.chIdx>0) openReader(CUR.book,CUR.chIdx-1); };
  $('#aNext').onclick=()=>{ if(CUR.chIdx<CUR.meta.chapters.length-1) openReader(CUR.book,CUR.chIdx+1); };
  $('#aSpeed').onclick=cycleSpeed; $('#aVoice').onclick=openSheet;
  // sheet
  $('#sheetClose').onclick=()=>$('#sheet').hidden=true;
  $('#sheet').onclick=e=>{ if(e.target.id==='sheet') $('#sheet').hidden=true; };
  // audio element events + progress seek
  au.addEventListener('timeupdate',()=>{ try{tts.onTime();}catch(e){} });
  au.addEventListener('play',()=>updatePlayUI(true));
  au.addEventListener('pause',()=>updatePlayUI(false));
  au.addEventListener('ended',()=>{ try{tts.onEnd();}catch(e){} });
  const ap=document.querySelector('.aprog');
  if(ap) ap.onclick=e=>{ if(!tts.hasAudio||!au.duration) return; const r=ap.getBoundingClientRect(); au.currentTime=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*au.duration; };
  const rate=$('#rateSel'); rate.value=settings.rate;
  rate.oninput=e=>{ settings.rate=+e.target.value; const t=settings.rate.toFixed(1)+'×'; $('#rateVal').textContent=t; $('#aSpeed').textContent=t; try{au.playbackRate=settings.rate;}catch(e2){} saveSettings(); };
  $('#rateVal').textContent=settings.rate.toFixed(1)+'×'; $('#aSpeed').textContent=settings.rate.toFixed(1)+'×';
  $$('#sheet .seg button[data-fs]').forEach(b=> b.onclick=()=>{ settings.fs=clamp((settings.fs||17)+(+b.dataset.fs),14,26); applyFont(); saveSettings(); });
  $$('#sheet .seg button[data-th]').forEach(b=> b.onclick=()=>{ settings.theme=b.dataset.th; applyTheme(); saveSettings(); });
  window.addEventListener('scroll',onReaderScroll,{passive:true});
  window.addEventListener('pagehide',()=>{ if(CUR.book!=null){const p=prog(CUR.book);saveProg(CUR.book,p);} });
}
function cycleSpeed(){ const steps=[0.8,1,1.2,1.4,1.6]; let i=steps.indexOf(settings.rate); if(i<0)i=1; settings.rate=steps[(i+1)%steps.length];
  const t=settings.rate.toFixed(1)+'×'; $('#aSpeed').textContent=t; $('#rateSel').value=settings.rate; $('#rateVal').textContent=t; saveSettings();
  try{au.playbackRate=settings.rate;}catch(e){} }
function openSheet(){ fillVoices(); $('#sheet').hidden=false; }
function saveSettings(){ store.set('settings',settings); }
function applyTheme(){ document.documentElement.dataset.theme=settings.theme||'dark';
  const c=settings.theme==='light'?'#eef3f0':settings.theme==='sepia'?'#12100a':'#05070a';
  document.querySelector('meta[name=theme-color]').setAttribute('content',c); }
function applyFont(){ document.documentElement.style.setProperty('--fs',(settings.fs||17)+'px'); }

function esc(s){ return (s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }
function fmtW(n){ return n>=1000?(n/1000).toFixed(n>=10000?0:1)+'k words':n+' words'; }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&tts.playing) tts.pause(); });

boot();
