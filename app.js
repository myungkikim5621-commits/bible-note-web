'use strict';
// 성경노트 v1.6.2 - 손필기 UI 정리, S펜 버튼 지우개 입력 경로 수정, 객체 정렬 제거

const BOOKS = [
  ['Genesis','창세기','창'],['Exodus','출애굽기','출'],['Leviticus','레위기','레'],['Numbers','민수기','민'],['Deuteronomy','신명기','신'],
  ['Joshua','여호수아','수'],['Judges','사사기','삿'],['Ruth','룻기','룻'],['1Samuel','사무엘상','삼상'],['2Samuel','사무엘하','삼하'],
  ['1Kings','열왕기상','왕상'],['2Kings','열왕기하','왕하'],['1Chronicles','역대상','대상'],['2Chronicles','역대하','대하'],['Ezra','에스라','스'],
  ['Nehemiah','느헤미야','느'],['Esther','에스더','에'],['Job','욥기','욥'],['Psalms','시편','시'],['Proverbs','잠언','잠'],
  ['Ecclesiastes','전도서','전'],['SongOfSongs','아가','아'],['Isaiah','이사야','사'],['Jeremiah','예레미야','렘'],['Lamentations','예레미야애가','애'],
  ['Ezekiel','에스겔','겔'],['Daniel','다니엘','단'],['Hosea','호세아','호'],['Joel','요엘','욜'],['Amos','아모스','암'],
  ['Obadiah','오바댜','옵'],['Jonah','요나','욘'],['Micah','미가','미'],['Nahum','나훔','나'],['Habakkuk','하박국','합'],
  ['Zephaniah','스바냐','습'],['Haggai','학개','학'],['Zechariah','스가랴','슥'],['Malachi','말라기','말'],
  ['Matthew','마태복음','마'],['Mark','마가복음','막'],['Luke','누가복음','눅'],['John','요한복음','요'],['Acts','사도행전','행'],
  ['Romans','로마서','롬'],['1Corinthians','고린도전서','고전'],['2Corinthians','고린도후서','고후'],['Galatians','갈라디아서','갈'],['Ephesians','에베소서','엡'],
  ['Philippians','빌립보서','빌'],['Colossians','골로새서','골'],['1Thessalonians','데살로니가전서','살전'],['2Thessalonians','데살로니가후서','살후'],['1Timothy','디모데전서','딤전'],
  ['2Timothy','디모데후서','딤후'],['Titus','디도서','딛'],['Philemon','빌레몬서','몬'],['Hebrews','히브리서','히'],['James','야고보서','약'],
  ['1Peter','베드로전서','벧전'],['2Peter','베드로후서','벧후'],['1John','요한일서','요일'],['2John','요한이서','요이'],['3John','요한삼서','요삼'],
  ['Jude','유다서','유'],['Revelation','요한계시록','계']
].map((x,i)=>({english:x[0],title:x[1],abbr:x[2],order:i}));

const EXPECTED = {books:66, chapters:1189, verses:31102};
const ABBR_RE = BOOKS.map(b=>b.abbr).sort((a,b)=>b.length-a.length).map(escapeRegExp).join('|');
const RANGE_SEP_RE = '[-~～–—]';
const REF_END_RE = new RegExp(`(${ABBR_RE})\\s*(\\d{1,3})\\s*[:;.]\\s*(\\d{1,3})(?:\\s*${RANGE_SEP_RE}\\s*(?:(\\d{1,3})\\s*[:;.]\\s*)?(\\d{1,3}))?$`);
const REF_LIST_ITEM_RE = `\\d{1,3}(?:\\s*${RANGE_SEP_RE}\\s*(?:\\d{1,3}\\s*[:;.]\\s*)?\\d{1,3})?`;
const REF_LIST_END_RE = new RegExp(`(${ABBR_RE})\\s*(\\d{1,3})\\s*[:;.]\\s*(${REF_LIST_ITEM_RE}(?:\\s*,\\s*${REF_LIST_ITEM_RE})*)$`);
const REF_WHOLE_RE = new RegExp(`^\\s*(${ABBR_RE})\\s*(\\d{1,3})\\s*[:;.]\\s*(\\d{1,3})(?:\\s*${RANGE_SEP_RE}\\s*(?:(\\d{1,3})\\s*[:;.]\\s*)?(\\d{1,3}))?\\s*$`);
// 직접 장절검색에서만 ','를 장/절 구분자로 허용한다. 필기 링크에서는 ','가 같은 장의 여러 절 목록을 뜻한다.
const NAV_REF_WHOLE_RE = new RegExp(`^\\s*(${ABBR_RE})\\s*(\\d{1,3})(?:\\s*[:;.,]\\s*(\\d{1,3})(?:\\s*${RANGE_SEP_RE}\\s*(?:(\\d{1,3})\\s*[:;.]\\s*)?(\\d{1,3}))?)?\\s*$`);

let db = null;
let bible = [];
let bibleMap = new Map();
let notes = [];
let noteMap = new Map();
let reverseIndex = new Map();
let current = {book:'창', chapter:1, verse:1};
let currentView = 'reader';
let searchScope = 'all';
let searchMatches = [];
let searchShown = 100;
let pendingDelete = null;
let deleteTimer = null;
let activeMenuNoteId = null;
let saveTimers = new Map();
let bibleHash = '';
let safetyBackupTimer = null;
let jumpHistory = [];
let jumpIndex = -1;
let historyDetached = false;
let visibleLocation = {book:'창', chapter:1, verse:1};
let visibleSyncRaf = null;
let lastLocationTimer = null;
let swipeStart = null;
let passageGroups = [];
let groupLaneMap = new Map();
let groupLaneCount = 0;
let selectedStickyGroupId = null;
let stickyGroupPreviewId = null;
let editingGroupId = null;
let handwritingEditor = null;
let handwritingSaveTimer = null;
let handwritingReturnState = null;
const HW_TOOL_DEFAULT_PT = {pen:1.5,fountain:1.8,pencil:1.3,highlighter:9,brush:2.5};
const HW_TOOL_PT_RANGE = {pen:[0.5,8],fountain:[0.5,8],pencil:[0.3,6],highlighter:[3,24],brush:[0.5,12],eraser:[4,40]};
const HW_SHAPE_HOLD_MS = 700;
const HW_COLORS = ['auto','#222222','#e53935','#fb8c00','#43a047','#1e88e5','#8e44ad'];
const HW_PALETTE = [
  '#ffffff','#f2f2f2','#d9d9d9','#bfbfbf','#969696','#737373','#525252','#333333','#171717','#000000',
  '#ffe5e5','#ffead5','#fff1cc','#fff9c4','#e9f9d7','#d9f7e5','#d7f7f4','#dcecff','#e3e3ff','#eadcff',
  '#ffc9c9','#ffd2a8','#ffe08a','#fff27a','#c9f59f','#9debbd','#9be9e2','#a9cdfb','#b7b8ff','#cbb2ff',
  '#ff8f8f','#ffad6f','#ffc94d','#ffe942','#8ee85c','#4fd586','#47d5c7','#62a9f4','#7e80f5','#a573ef',
  '#ff4d4d','#ff861f','#f5ad00','#e6cf00','#67bd2d','#1fb45f','#11ae9f','#2c7bd9','#5457d6','#7e46c5',
  '#d81f1f','#d65e00','#b98200','#a99b00','#498d22','#178746','#0e8176','#1d5da8','#3f419f','#5f3396',
  '#9f1111','#8e3e00','#7d5900','#706700','#315d18','#0e5c2e','#09574f','#133d70','#292b6c','#3e2365'
];

const settings = loadSettings();
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

function escapeRegExp(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function esc(s){return String(s??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));}
function nowId(){return 'n_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);}
function bookMeta(abbr){return BOOKS.find(b=>b.abbr===abbr);}
function locKey(b,c,v){return `${b}|${c}|${v}`;}
function refEndChapter(r){return r?.endVerse?+(r.endChapter||r.chapter):+r?.chapter}
function targetKey(r){const ec=refEndChapter(r);return `${r.book}|${r.chapter}|${r.verse}${r.endVerse?'-'+(ec!==+r.chapter?ec+':':'')+r.endVerse:''}`;}
function canonicalRef(r){const ec=refEndChapter(r);return `${r.book} ${r.chapter}:${r.verse}${r.endVerse?`-${ec!==+r.chapter?ec+':':''}${r.endVerse}`:''}`;}
function stripHtml(html){const d=document.createElement('div');d.innerHTML=html||'';return d.textContent||'';}
function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
function debounce(fn,ms){let t;return(...args)=>{clearTimeout(t);t=setTimeout(()=>fn(...args),ms)}}

function loadSettings(){
  const d={bodyFont:19,noteFont:17,groupTitleFont:15,groupDisplayScale:100,groupStickyCollapsed:false,theme:'system',swipeWhileEditing:false,fingerDrawing:true,handwritingPageSwipe:true,hwLineCounts:{dense:32,normal:24,wide:18},referenceOrder:{},noteOrderOverrides:{},noteSortMode:'type',passageGroupsVisible:true,savedGroupColors:[]};
  try{return {...d,...JSON.parse(localStorage.getItem('bibleNoteSettings')||'{}')}}catch{return d}
}
function persistSettings(){localStorage.setItem('bibleNoteSettings',JSON.stringify(settings));scheduleSafetyBackup();}

function buildBackupPayload(){
  return {app:'성경노트',version:5,exportedAt:new Date().toISOString(),notes:notes.filter(n=>!n.draft),passageGroups:passageGroups.map(g=>({...g})),settings:{...settings}};
}
function scheduleSafetyBackup(){
  if(!window.Android?.saveSafetyBackup)return;
  clearTimeout(safetyBackupTimer);
  safetyBackupTimer=setTimeout(saveSafetyBackupNow,1200);
}
function saveSafetyBackupNow(){
  if(!window.Android?.saveSafetyBackup)return;
  clearTimeout(safetyBackupTimer);safetyBackupTimer=null;
  try{window.Android.saveSafetyBackup(JSON.stringify(buildBackupPayload()))}catch(e){console.warn('safety backup failed',e)}
}
async function recoverSafetyBackupIfNeeded(){
  if(notes.length||passageGroups.length||!window.Android?.getSafetyBackup)return false;
  let txt='';try{txt=window.Android.getSafetyBackup()||''}catch{return false}
  if(!txt)return false;
  let p;try{p=JSON.parse(txt)}catch{return false}
  if(p?.app!=='성경노트'||!Array.isArray(p.notes))return false;
  const backupGroups=Array.isArray(p.passageGroups)?p.passageGroups.filter(validPassageGroup):[];
  if(!p.notes.length&&!backupGroups.length)return false;
  if(!confirm(`이 기기의 안전백업에서 필기 ${p.notes.length}개${backupGroups.length?` · 말씀 묶음 ${backupGroups.length}개`:''}를 찾았습니다. 복구할까요?`))return false;
  try{await replaceBackupAtomically(p)}catch(e){console.error(e);alert('안전백업 복원 실패: '+e.message);return false}
  Object.assign(settings,p.settings||{});localStorage.setItem('bibleNoteSettings',JSON.stringify(settings));applySettings();
  if(Array.isArray(p.passageGroups))passageGroups=backupGroups;
  await loadNotes();saveSafetyBackupNow();return true;
}

function applySettings(){
  settings.bodyFont=clamp(+settings.bodyFont||19,16,26);
  settings.noteFont=clamp(+settings.noteFont||17,6,24);
  settings.groupTitleFont=clamp(+settings.groupTitleFont||15,10,22);
  settings.groupDisplayScale=clamp(+settings.groupDisplayScale||100,75,130);
  if(!settings.hwLineCounts||typeof settings.hwLineCounts!=='object')settings.hwLineCounts={dense:32,normal:24,wide:18};
  settings.hwLineCounts.dense=clamp(Math.round(+settings.hwLineCounts.dense||32),12,60);settings.hwLineCounts.normal=clamp(Math.round(+settings.hwLineCounts.normal||24),10,50);settings.hwLineCounts.wide=clamp(Math.round(+settings.hwLineCounts.wide||18),8,40);
  document.documentElement.style.setProperty('--body-font',settings.bodyFont+'px');
  document.documentElement.style.setProperty('--note-font',settings.noteFont+'px');
  document.documentElement.style.setProperty('--group-title-font',settings.groupTitleFont+'px');
  document.documentElement.style.setProperty('--group-ui-scale',(settings.groupDisplayScale/100).toFixed(2));
  document.documentElement.dataset.theme=settings.theme;
  $('#bodyFontRange').value=settings.bodyFont; $('#noteFontRange').value=settings.noteFont;
  $('#bodyFontOut').textContent=settings.bodyFont+'px'; $('#noteFontOut').textContent=settings.noteFont+'px';
  const groupTitleRange=$('#groupTitleFontRange'),groupTitleOut=$('#groupTitleFontOut'),groupScaleRange=$('#groupDisplayScaleRange'),groupScaleOut=$('#groupDisplayScaleOut');
  if(groupTitleRange)groupTitleRange.value=settings.groupTitleFont;if(groupTitleOut)groupTitleOut.textContent=settings.groupTitleFont+'px';
  if(groupScaleRange)groupScaleRange.value=settings.groupDisplayScale;if(groupScaleOut)groupScaleOut.textContent=settings.groupDisplayScale+'%';
  $$('.theme-btn').forEach(b=>b.classList.toggle('active',b.dataset.theme===settings.theme));
  const swipeToggle=$('#swipeWhileEditingToggle');if(swipeToggle)swipeToggle.checked=!!settings.swipeWhileEditing;
  const fingerToggle=$('#fingerDrawingToggle');if(fingerToggle)fingerToggle.checked=!!settings.fingerDrawing;
  const hwPageSwipeToggle=$('#handwritingPageSwipeToggle');if(hwPageSwipeToggle)hwPageSwipeToggle.checked=settings.handwritingPageSwipe!==false;
  const ld=$('#hwLinesDense'),ln=$('#hwLinesNormal'),lw=$('#hwLinesWide');if(ld)ld.value=settings.hwLineCounts.dense;if(ln)ln.value=settings.hwLineCounts.normal;if(lw)lw.value=settings.hwLineCounts.wide;
  const groupToggle=$('#passageGroupsToggle');if(groupToggle)groupToggle.checked=settings.passageGroupsVisible!==false;
  settings.noteSortMode=settings.noteSortMode==='created'?'created':'type';
  $$('.note-sort-btn').forEach(b=>b.classList.toggle('active',b.dataset.mode===settings.noteSortMode));
}

function openDb(){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('BibleNoteDB',1);
    req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv');if(!d.objectStoreNames.contains('notes'))d.createObjectStore('notes',{keyPath:'id'});};
    req.onsuccess=()=>{db=req.result;resolve(db)};req.onerror=()=>reject(req.error);
  });
}
function txStore(name,mode='readonly'){return db.transaction(name,mode).objectStore(name)}
function idbGet(store,key){return new Promise((res,rej)=>{const r=txStore(store).get(key);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
function idbPut(store,val,key){return new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite'),st=tx.objectStore(store),r=key===undefined?st.put(val):st.put(val,key);tx.oncomplete=()=>res(r.result);tx.onabort=tx.onerror=()=>rej(tx.error||r.error)})}
function idbDelete(store,key){return new Promise((res,rej)=>{const tx=db.transaction(store,'readwrite');tx.objectStore(store).delete(key);tx.oncomplete=()=>res();tx.onabort=tx.onerror=()=>rej(tx.error)})}
function idbGetAll(store){return new Promise((res,rej)=>{const r=txStore(store).getAll();r.onsuccess=()=>res(r.result||[]);r.onerror=()=>rej(r.error)})}
function idbClear(store){return new Promise((res,rej)=>{const r=txStore(store,'readwrite').clear();r.onsuccess=()=>res();r.onerror=()=>rej(r.error)})}

function normalizeBookName(value){
  let s=String(value??'').normalize('NFKC').trim().toLowerCase();
  // 공개 데이터마다 1 Samuel / First Samuel / I Samuel처럼 표기가 달라질 수 있어
  // 비교할 때만 같은 형태로 정규화한다. 본문 자체는 절대 수정하지 않는다.
  s=s.replace(/^iii\s+/,'3 ').replace(/^ii\s+/,'2 ').replace(/^i\s+/,'1 ');
  s=s.replace(/^third\s+/,'3 ').replace(/^second\s+/,'2 ').replace(/^first\s+/,'1 ');
  return s.replace(/[^0-9a-z가-힣]/g,'');
}
function bookAliases(meta){
  const a=[meta.english,meta.title,meta.abbr];
  const extra={
    SongOfSongs:['Song of Songs','Song of Solomon','Canticles'],
    Psalms:['Psalm'],
    Revelation:['Revelations','Revelation of John'],
    Acts:['Acts of the Apostles']
  }[meta.english]||[];
  return new Set([...a,...extra].map(normalizeBookName));
}
function bibleBookIdentityFields(book){
  return [book?.book,book?.koreanTitle,book?.title,book?.name,book?.abbr,book?.abbreviation,book?.englishTitle]
    .filter(v=>typeof v==='string'&&v.trim());
}
function normalizeBible(raw){
  let arr;
  if(Array.isArray(raw)) arr=raw;
  else if(Array.isArray(raw?.books)) arr=raw.books;
  else if(raw?.book && Array.isArray(raw?.chapters)) arr=[raw];
  else if(raw && typeof raw==='object') arr=Object.values(raw).filter(v=>v&&typeof v==='object'&&Array.isArray(v.chapters));
  else arr=[];

  if(!arr.length) throw new Error('성경 데이터에서 권별 목록을 찾지 못했습니다.');

  const mapped=[];
  const used=new Set();
  for(const meta of BOOKS){
    const aliases=bookAliases(meta);
    let idx=arr.findIndex((x,i)=>!used.has(i)&&bibleBookIdentityFields(x).some(v=>aliases.has(normalizeBookName(v))));
    if(idx<0){
      const sample=arr.slice(0,8).map(x=>bibleBookIdentityFields(x)[0]).filter(Boolean).join(', ');
      throw new Error(`${meta.title}(${meta.abbr}) 데이터를 식별하지 못했습니다.${sample?` 데이터 표기 예: ${sample}`:''}`);
    }
    used.add(idx);
    const b=arr[idx];
    const chapters=(b.chapters||[]).map((c,ci)=>({
      chapter:Number(c.chapter??ci+1),
      verses:(c.verses||[]).map((v,vi)=>({
        verse:Number(v.verse??vi+1),
        text:String(v.hangulText??v.text??'')
      }))
    }));
    mapped.push({...meta,chapters});
  }

  const ch=mapped.reduce((s,b)=>s+b.chapters.length,0);
  const vs=mapped.reduce((s,b)=>s+b.chapters.reduce((q,c)=>q+c.verses.length,0),0);
  if(mapped.length!==EXPECTED.books||ch!==EXPECTED.chapters||vs!==EXPECTED.verses){
    const detail=mapped.map(b=>`${b.abbr}:${b.chapters.length}`).join(' ');
    throw new Error(`본문 구조 검사 실패: ${mapped.length}권 / ${ch}장 / ${vs}절\n권별 장수: ${detail}`);
  }
  return mapped;
}
async function ensureBible(force=false){
  const raw=window.__BIBLE_KRV__;
  const meta=window.__BIBLE_META__||{};
  if(!raw){
    const msg='APK에 내장된 개역한글 본문을 찾지 못했습니다. 정상 빌드된 APK인지 확인해 주세요.';
    $('#readerStatus').innerHTML=`<strong>성경 본문을 준비하지 못했습니다.</strong><br>${esc(msg)}`;
    throw new Error(msg);
  }
  if(force)showBlocking('내장 성경 본문 검증 중','APK에 포함된 개역한글 본문의 66권·1,189장·31,102절 구조를 다시 검사하고 있습니다.');
  try{
    bible=normalizeBible(raw);
    bibleHash=String(meta.sha256||'');
    indexBible();
    updateBibleInfo(meta);
    // v1.4.4 이하에서 내려받아 두었던 legacy 본문 캐시는 더 이상 사용하지 않으므로 안전하게 정리한다.
    try{await idbDelete('kv','bible')}catch{}
  }catch(e){
    $('#readerStatus').innerHTML=`<strong>내장 성경 본문 검증에 실패했습니다.</strong><br>${esc(e.message)}<br><br>APK를 다시 설치해 주세요.`;
    throw e;
  }finally{if(force)hideBlocking()}
}
function indexBible(){bibleMap=new Map(bible.map(b=>[b.abbr,b]));}
function updateBibleInfo(meta){
  const commit=String(meta?.sourceCommit||'').slice(0,12);
  $('#bibleInfo').textContent=`개역한글 1961 · 앱 내장 오프라인 본문 · ${EXPECTED.books}권 / ${EXPECTED.chapters.toLocaleString()}장 / ${EXPECTED.verses.toLocaleString()}절 · 구조검사 통과${bibleHash?' · SHA-256 '+bibleHash.slice(0,12)+'…':''}${commit?' · source '+commit:''}`;
}

function noteType(n){return n?.type==='handwriting'?'handwriting':'text'}
function handwritingHasInk(n){return !!(n?.pages||[]).some(p=>(p?.strokes||[]).length)}
function noteHasContent(n){
  if(noteType(n)==='handwriting')return handwritingHasInk(n);
  return !!((n?.text||stripHtml(n?.html||'')).replace(/\u200B/g,'').trim()||(n?.refs||[]).length);
}
function noteCreatedOrder(n){return Number.isFinite(+n?.createdAt)?+n.createdAt:Number.isFinite(+n?.order)?+n.order:0}
function sortNotesForVerse(list,book,chapter,verse){
  const key=locKey(book,chapter,verse),override=Array.isArray(settings.noteOrderOverrides?.[key])?settings.noteOrderOverrides[key]:null;
  const out=[...list];
  if(override?.length){
    const rank=new Map(override.map((id,i)=>[id,i]));
    out.sort((a,b)=>(rank.has(a.id)?rank.get(a.id):1e9)-(rank.has(b.id)?rank.get(b.id):1e9)||noteCreatedOrder(a)-noteCreatedOrder(b));
    return out;
  }
  if(settings.noteSortMode==='created')return out.sort((a,b)=>noteCreatedOrder(a)-noteCreatedOrder(b)||(a.order??0)-(b.order??0));
  return out.sort((a,b)=>{
    const ta=noteType(a)==='handwriting'?0:1,tb=noteType(b)==='handwriting'?0:1;
    return ta-tb||noteCreatedOrder(a)-noteCreatedOrder(b)||(a.order??0)-(b.order??0);
  });
}
async function loadNotes(){
  const loaded=await idbGetAll('notes');
  for(const n of loaded){if(noteType(n)==='handwriting'&&handwritingHasInk(n))n.pages=(n.pages||[]).filter(p=>(p?.strokes||[]).length)}
  const empty=loaded.filter(n=>!noteHasContent(n));
  if(empty.length) await Promise.all(empty.map(n=>idbDelete('notes',n.id)));
  notes=loaded.filter(noteHasContent).map(n=>({...n,type:noteType(n)}));
  notes.sort((a,b)=>noteCreatedOrder(a)-noteCreatedOrder(b));rebuildNoteMaps();
}
function rebuildNoteMaps(){noteMap=new Map(notes.map(n=>[n.id,n]));reverseIndex=new Map();for(const n of notes){if(n.draft)continue;for(const r of uniqueRefs(n.refs||[])){const k=locKey(r.book,r.chapter,r.verse);if(!reverseIndex.has(k))reverseIndex.set(k,[]);reverseIndex.get(k).push({source:n,ref:r});}}}
function uniqueRefs(refs){const m=new Map();for(const r of refs||[])m.set(targetKey(r),r);return [...m.values()]}
function notesForVerse(b,c,v){return sortNotesForVerse(notes.filter(n=>n.book===b&&n.chapter===c&&n.verse===v),b,c,v);}
function savedNotesForVerse(b,c,v){return notesForVerse(b,c,v).filter(n=>!n.draft&&noteHasContent(n))}
function reverseForVerse(b,c,v){return reverseIndex.get(locKey(b,c,v))||[]}
function cleanupNoteOrderOverride(book,chapter,verse){
  const key=locKey(book,chapter,verse),arr=settings.noteOrderOverrides?.[key];if(!Array.isArray(arr))return;
  const ids=new Set(notes.filter(n=>n.book===book&&n.chapter===chapter&&n.verse===verse).map(n=>n.id));
  const next=arr.filter(id=>ids.has(id));if(next.length)settings.noteOrderOverrides[key]=next;else delete settings.noteOrderOverrides[key];
}

function groupReverse(entries,targetBook,targetChapter,targetVerse){
  const m=new Map();
  for(const e of entries){const n=e.source,k=locKey(n.book,n.chapter,n.verse);if(!m.has(k))m.set(k,{groupKey:k,book:n.book,chapter:n.chapter,verse:n.verse,noteIds:[]});if(!m.get(k).noteIds.includes(n.id))m.get(k).noteIds.push(n.id)}
  const groups=[...m.values()];
  const orderKey=locKey(targetBook,targetChapter,targetVerse);
  const pref=Array.isArray(settings.referenceOrder?.[orderKey])?settings.referenceOrder[orderKey]:[];
  if(pref.length){const rank=new Map(pref.map((k,i)=>[k,i]));groups.sort((a,b)=>(rank.has(a.groupKey)?rank.get(a.groupKey):1e9)-(rank.has(b.groupKey)?rank.get(b.groupKey):1e9));}
  return groups;
}


function passageGroupEndChapter(g){return +(g?.endChapter||g?.chapter||0)}
function passageGroupSegment(g,chapter){
  const startChapter=+g.chapter,endChapter=passageGroupEndChapter(g),c=+chapter;if(c<startChapter||c>endChapter)return null;
  const b=bibleMap.get(g.book),ch=b?.chapters?.[c-1];if(!ch)return null;
  return {startVerse:c===startChapter?+g.startVerse:1,endVerse:c===endChapter?+g.endVerse:ch.verses.length};
}
function validPassageGroup(g){
  if(!g||!g.id||!bookMeta(g.book))return false;
  const r={book:g.book,chapter:+g.chapter,verse:+g.startVerse,endChapter:passageGroupEndChapter(g),endVerse:+g.endVerse};
  return !!r.endVerse&&validRef(r);
}
async function loadPassageGroups(){
  const loaded=await idbGet('kv','passageGroups');
  passageGroups=Array.isArray(loaded)?loaded.filter(validPassageGroup):[];
  passageGroups.sort((a,b)=>(a.order??a.createdAt??0)-(b.order??b.createdAt??0));
}
async function savePassageGroups(){
  passageGroups=passageGroups.filter(validPassageGroup);
  await idbPut('kv',passageGroups,'passageGroups');
  scheduleSafetyBackup();
}
function groupsForChapter(book,chapter){
  return passageGroups.filter(g=>g.book===book&&+chapter>=+g.chapter&&+chapter<=passageGroupEndChapter(g)).sort((a,b)=>{
    const sa=passageGroupSegment(a,chapter),sb=passageGroupSegment(b,chapter);return ((sa?.startVerse||1)-(sb?.startVerse||1))||((sa?.endVerse||1)-(sb?.endVerse||1))||((a.createdAt||0)-(b.createdAt||0));
  });
}
function activePassageGroups(book,chapter,verse){
  if(settings.passageGroupsVisible===false)return [];
  return groupsForChapter(book,chapter).filter(g=>{const seg=passageGroupSegment(g,chapter);return !!seg&&verse>=seg.startVerse&&verse<=seg.endVerse});
}
function formatPassageRange(g){const ec=passageGroupEndChapter(g);return `${g.book} ${g.chapter}:${g.startVerse}${ec!==+g.chapter?`–${ec}:${g.endVerse}`:(+g.endVerse!==+g.startVerse?`–${g.endVerse}`:'')}`}
function passageLabel(g){return `${formatPassageRange(g)}${(g.title||'').trim()?` · ${(g.title||'').trim()}`:''}`}
function buildChapterGroupLanes(book,chapter){
  const groups=groupsForChapter(book,chapter);const laneEnds=[];const map=new Map();
  for(const g of groups){const seg=passageGroupSegment(g,chapter);if(!seg)continue;let lane=0;while(lane<laneEnds.length&&laneEnds[lane]>=seg.startVerse)lane++;if(lane===laneEnds.length)laneEnds.push(0);laneEnds[lane]=seg.endVerse;map.set(g.id,lane)}
  groupLaneMap=map;groupLaneCount=laneEnds.length;return {map,count:laneEnds.length};
}
function colorWithAlpha(hex,alpha=.12){
  const h=String(hex||'#2f80ed').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return `rgba(47,128,237,${alpha})`;
  const n=parseInt(h,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;return `rgba(${r},${g},${b},${alpha})`;
}
function hueToHex(h){
  h=((+h%360)+360)%360;const s=.72,l=.48,c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r=0,g=0,b=0;
  if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
  return '#'+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('');
}
function hexHue(hex){
  let h=String(hex||'').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return 210;let r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255;let mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 0;let out;if(mx===r)out=((g-b)/d)%6;else if(mx===g)out=(b-r)/d+2;else out=(r-g)/d+4;return Math.round((out*60+360)%360);
}
const GROUP_PRESET_COLORS=['#d95757','#df7c38','#d4aa2d','#4d9a62','#3f78c5','#5559b6','#8d5ab4'];
function recentGroupColors(){return [...new Set((settings.savedGroupColors||[]).filter(x=>/^#[0-9a-f]{6}$/i.test(x)))].slice(0,6)}
function rememberGroupColor(color){if(!/^#[0-9a-f]{6}$/i.test(color||''))return;settings.savedGroupColors=[color,...recentGroupColors().filter(c=>c.toLowerCase()!==color.toLowerCase())].slice(0,6);persistSettings()}

function validRef(r){
  const b=bibleMap.get(r.book);if(!b)return false;
  const startChapter=+r.chapter,start=b.chapters.find(x=>x.chapter===startChapter);if(!start)return false;
  if(+r.verse<1||+r.verse>start.verses.length)return false;if(!r.endVerse)return true;
  const endChapter=refEndChapter(r);if(endChapter<startChapter)return false;const end=b.chapters.find(x=>x.chapter===endChapter);if(!end)return false;
  if(+r.endVerse<1||+r.endVerse>end.verses.length)return false;return endChapter>startChapter||+r.endVerse>=+r.verse;
}
function parseRef(text){
  const m=String(text).match(REF_WHOLE_RE);if(!m)return null;
  const r={book:m[1],chapter:+m[2],verse:+m[3],endChapter:m[4]?+m[4]:null,endVerse:m[5]?+m[5]:null};return validRef(r)?r:null;
}
function parseInlineRefExpression(text){
  const m=String(text).match(REF_LIST_END_RE);if(!m)return null;
  const book=m[1],chapter=+m[2],spec=m[3],refs=[];
  for(const part of spec.split(',')){
    const mm=part.trim().match(/^(\d{1,3})(?:\s*[-~～–—]\s*(?:(\d{1,3})\s*[:;.]\s*)?(\d{1,3}))?$/);if(!mm)return null;
    const r={book,chapter,verse:+mm[1],endChapter:mm[2]?+mm[2]:null,endVerse:mm[3]?+mm[3]:null};if(!validRef(r))return null;refs.push(r);
  }
  return refs.length?{match:m[0],refs:uniqueRefs(refs)}:null;
}
function parseNavRef(text){
  const m=String(text).match(NAV_REF_WHOLE_RE);if(!m)return null;
  const r={book:m[1],chapter:+m[2],verse:m[3]?+m[3]:1,endChapter:m[4]?+m[4]:null,endVerse:m[5]?+m[5]:null};
  return validRef(r)?r:null;
}
function setView(name,push=true){
  // 설정/검색으로 나가기 직전, 현재 리더 위치와 실제 스크롤 위치를
  // 브라우저 히스토리의 reader 항목에 저장한다. 그래야 뒤로가기가
  // 앱 시작점(창 1:1)이 아니라 방금 읽던 자리로 정확히 돌아온다.
  if(currentView==='reader'&&name!=='reader'&&push){
    history.replaceState({view:'reader',current:{...current},visibleLocation:{...(visibleLocation||current)},scrollY:window.scrollY},'','#reader');
  }
  currentView=name;
  $('#readerView').classList.toggle('hidden',name!=='reader');
  $('#searchView').classList.toggle('hidden',name!=='search');
  $('#settingsView').classList.toggle('hidden',name!=='settings');
  $('#readerFooter').classList.toggle('hidden',name!=='reader');
  $('#currentRefBtn').classList.toggle('hidden',name!=='reader');
  $('#translationLabel').classList.toggle('hidden',name!=='reader');
  $('#settingsBtn').classList.toggle('hidden',name!=='reader');
  $('#backBtn').classList.toggle('hidden',name==='reader');
  $('#screenTitle').classList.toggle('hidden',name==='reader');
  if(push) history.pushState({view:name,current:{...current}},'', '#'+name);
  updateTopbar();
  if(name!=='reader') requestAnimationFrame(()=>window.scrollTo({top:0,left:0,behavior:'auto'}));
}
function updateTopbar(){
  $('#screenTitle').textContent=currentView==='search'?'본문·필기 검색':currentView==='settings'?'설정':'';
  updateVisibleRefLabel();
  updateHistoryButtons();
}
function updateVisibleRefLabel(){
  const loc=currentView==='reader'?(visibleLocation||current):current;
  if($('#topRefText')) $('#topRefText').textContent=`${loc.book} ${loc.chapter}:${loc.verse}`;
}
function rememberCurrentState(renderOpts={}){
  history.replaceState({view:currentView,current:{...current},renderOpts},'',location.hash||('#'+currentView));
}
function normalizedLocation(book,chapter,verse=1){
  const b=bibleMap.get(book);if(!b)return null;
  chapter=clamp(+chapter,1,b.chapters.length);
  const c=b.chapters[chapter-1];verse=clamp(+verse,1,c.verses.length);
  return {book,chapter,verse};
}
function sameLoc(a,b){return !!a&&!!b&&a.book===b.book&&+a.chapter===+b.chapter&&+a.verse===+b.verse}
function recordJump(loc,opts={}){
  const entry={...loc,expand:!!opts.expand,noteIds:[...(opts.noteIds||[])]};
  const cur=jumpHistory[jumpIndex];
  if(cur&&sameLoc(cur,entry)){
    jumpHistory[jumpIndex]=entry;historyDetached=false;updateHistoryButtons();return;
  }
  if(jumpIndex<jumpHistory.length-1)jumpHistory=jumpHistory.slice(0,jumpIndex+1);
  jumpHistory.push(entry);jumpIndex=jumpHistory.length-1;historyDetached=false;updateHistoryButtons();
}
function updateHistoryButtons(){
  const prev=$('#prevHistoryBtn'),next=$('#nextHistoryBtn');if(!prev||!next)return;
  prev.disabled=!(historyDetached&&jumpIndex>=0)&&jumpIndex<=0;
  next.disabled=jumpIndex<0||jumpIndex>=jumpHistory.length-1;
}
function goJumpHistory(delta){
  if(delta<0&&historyDetached&&jumpIndex>=0){
    const e=jumpHistory[jumpIndex];historyDetached=false;updateHistoryButtons();
    navigateTo(e.book,e.chapter,e.verse,{push:false,expand:e.expand,noteIds:e.noteIds||[],fromJumpHistory:true});return;
  }
  const ni=jumpIndex+delta;if(ni<0||ni>=jumpHistory.length)return;
  jumpIndex=ni;historyDetached=false;const e=jumpHistory[jumpIndex];updateHistoryButtons();
  navigateTo(e.book,e.chapter,e.verse,{push:false,expand:e.expand,noteIds:e.noteIds||[],fromJumpHistory:true});
}
function updateDetachedState(loc){
  const e=jumpHistory[jumpIndex];
  historyDetached=!!e&&!sameLoc(loc,e);
  updateHistoryButtons();
}
async function navigateTo(book,chapter,verse=1,opts={}){
  if(!bibleMap.size)return;
  const loc=normalizedLocation(book,chapter,verse);if(!loc)return;
  flushEditors();
  if(opts.track)recordJump(loc,opts); else if(!opts.fromJumpHistory)updateDetachedState(loc);
  current={...loc};visibleLocation={...loc};
  const shouldPush=opts.push!==undefined?opts.push:(currentView!=='reader');
  setView('reader',shouldPush);
  renderChapter({targetVerse:loc.verse,expand:opts.expand,noteIds:opts.noteIds||[],focusRefNoteId:opts.focusRefNoteId||null});
}
function renderChapter(opts={}){
  const b=bibleMap.get(current.book); if(!b)return;
  const ch=b.chapters[current.chapter-1]; if(!ch)return;
  updateTopbar();
  const wrap=$('#verses');wrap.innerHTML='';
  buildChapterGroupLanes(current.book,current.chapter);wrap.style.setProperty('--chapter-group-lanes',String(groupLaneCount));
  for(const v of ch.verses){wrap.appendChild(renderVerse(b,v));}
  updateGroupSticky();
  requestAnimationFrame(()=>{
    const el=$(`#verse-${cssEscape(current.book)}-${current.chapter}-${opts.targetVerse||current.verse}`);
    if(!el)return;
    if(opts.expand){
      const btn=el.querySelector('.summary-row');if(btn&&!btn.classList.contains('open'))toggleVersePanel(el,btn,true);
      requestAnimationFrame(()=>{
        const focusNodes=[];
        for(const id of opts.noteIds||[]){const n=el.querySelector(`.note-card[data-note-id="${cssEscape(id)}"]`);if(n)focusNodes.push(n)}
        if(opts.focusRefNoteId){
          const r=[...el.querySelectorAll('.reverse-ref')].find(x=>(x.dataset.noteIds||'').split(',').includes(String(opts.focusRefNoteId)));
          if(r)focusNodes.push(r);
        }
        for(const node of focusNodes){node.classList.remove('focus-flash');void node.offsetWidth;node.classList.add('focus-flash');setTimeout(()=>node.classList.remove('focus-flash'),1700)}
      });
    }
    if(Number.isFinite(opts.restoreScrollY)){
      const savedY=Math.max(0,+opts.restoreScrollY||0);
      requestAnimationFrame(()=>{
        window.scrollTo({top:savedY,left:0,behavior:'auto'});
        syncVisibleLocation();
        updateGroupSticky();
        requestAnimationFrame(()=>{
          window.scrollTo({top:savedY,left:0,behavior:'auto'});
          syncVisibleLocation();
          updateGroupSticky();
        });
      });
    }else{
      requestAnimationFrame(()=>scrollVerseToTop(el));
    }
  });
}
function readerTopOffset(){
  const bar=$('.topbar');
  const sticky=$('#groupSticky');
  const barH=bar?.getBoundingClientRect().height||0;
  const stickyH=sticky&&!sticky.classList.contains('hidden')&&!sticky.classList.contains('collapsed')?(sticky.getBoundingClientRect().height||0):0;
  return barH+stickyH+2;
}
function scrollVerseToTop(el){
  if(!el)return;
  // 1차 이동은 고정 상단바 기준. 이 뒤 말씀 묶음 바가 나타날 수 있으므로 2차 보정한다.
  let offset=readerTopOffset();
  let y=Math.max(0,window.scrollY+el.getBoundingClientRect().top-offset);
  window.scrollTo({top:y,left:0,behavior:'auto'});
  visibleLocation={book:el.dataset.book,chapter:+el.dataset.chapter,verse:+el.dataset.verse};
  updateVisibleRefLabel();
  requestAnimationFrame(()=>{
    syncVisibleLocation();
    updateGroupSticky();
    requestAnimationFrame(()=>{
      offset=readerTopOffset();
      y=Math.max(0,window.scrollY+el.getBoundingClientRect().top-offset);
      if(Math.abs(y-window.scrollY)>1)window.scrollTo(0,y);
      syncVisibleLocation();
    });
  });
}
function readerVisibleTop(){
  const topbar=$('.topbar');
  let y=topbar?.getBoundingClientRect().bottom||0;
  const sticky=$('#groupSticky');
  if(sticky&&!sticky.classList.contains('hidden')&&!sticky.classList.contains('collapsed')){
    y=Math.max(y,sticky.getBoundingClientRect().bottom||0);
  }
  return y;
}
function syncVisibleLocation(){
  if(currentView!=='reader')return;
  // 현재구절 표시는 실제로 읽을 수 있는 영역의 맨 위 절을 기준으로 한다.
  // 말씀 묶음 고정바가 떠 있을 때 그 뒤에 가려진 이전 절을 현재 절로 오인하지 않는다.
  const visibleTop=readerVisibleTop();
  const verses=$$('.verse');let found=null;
  for(const el of verses){if(el.getBoundingClientRect().bottom>visibleTop+3){found=el;break}}
  if(!found)return;
  const next={book:found.dataset.book,chapter:+found.dataset.chapter,verse:+found.dataset.verse};
  if(visibleLocation.book!==next.book||visibleLocation.chapter!==next.chapter||visibleLocation.verse!==next.verse){
    visibleLocation=next;updateVisibleRefLabel();updateDetachedState(visibleLocation);
  }
  // 같은 절 안에서도 시작 제목 카드가 화면 밖으로 사라지는 순간을 감지한다.
  updateGroupSticky();
}
function scheduleVisibleSync(){
  if(visibleSyncRaf)return;visibleSyncRaf=requestAnimationFrame(()=>{visibleSyncRaf=null;syncVisibleLocation()});
}
function cssEscape(s){return CSS.escape?CSS.escape(s):s.replace(/[^a-zA-Z0-9_-]/g,'_')}
function renderVerse(book,v){
  const art=document.createElement('article');art.className='verse';art.id=`verse-${book.abbr}-${current.chapter}-${v.verse}`;
  art.dataset.book=book.abbr;art.dataset.chapter=current.chapter;art.dataset.verse=v.verse;
  const activeGroups=activePassageGroups(book.abbr,current.chapter,v.verse);const startingGroups=activeGroups.filter(g=>+g.chapter===+current.chapter&&+g.startVerse===+v.verse);
  if(activeGroups.length){
    art.classList.add('has-passage-groups');
    const lanes=document.createElement('div');lanes.className='passage-lanes';lanes.setAttribute('aria-hidden','true');
    for(const g of activeGroups){const lane=groupLaneMap.get(g.id)||0;const isStart=+g.chapter===+current.chapter&&+g.startVerse===+v.verse,isEnd=passageGroupEndChapter(g)===+current.chapter&&+g.endVerse===+v.verse;const line=document.createElement('span');line.className='passage-lane'+(isStart?' start':'')+(isEnd?' end':'');line.style.setProperty('--lane-index',lane);line.style.setProperty('--group-color',g.color||'#2f80ed');lanes.appendChild(line)}
    art.appendChild(lanes);
  }
  if(startingGroups.length){
    const headers=document.createElement('div');headers.className='passage-group-headers';
    for(const g of startingGroups){
      const h=document.createElement('button');h.className='passage-group-header';h.dataset.groupId=g.id;h.style.setProperty('--group-color',g.color||'#2f80ed');h.style.setProperty('--group-tint',colorWithAlpha(g.color,.085));
      const title=(g.title||'').trim();
      h.innerHTML=`<span class="group-header-range"><span class="group-header-dot" aria-hidden="true"></span><span>${esc(formatPassageRange(g))}</span></span>${title?`<span class="group-header-title">${esc(title)}</span>`:''}`;
      h.setAttribute('aria-label',`${passageLabel(g)} 말씀 묶음 수정`);h.addEventListener('click',()=>openGroupEditor(g.id));headers.appendChild(h)
    }
    art.appendChild(headers);
  }
  const nlist=savedNotesForVerse(book.abbr,current.chapter,v.verse);const revEntries=reverseForVerse(book.abbr,current.chapter,v.verse);
  const line=document.createElement('div');line.className='verse-line';line.innerHTML=`<span class="verse-address">${book.abbr} ${current.chapter}:${v.verse}</span><span class="verse-text">${esc(v.text)}</span>`;art.appendChild(line);
  const summaryWrap=document.createElement('div');summaryWrap.className='summary-wrap';
  const btn=document.createElement('button');btn.className='summary-row';
  setSummaryButton(btn,revEntries.length,nlist.length,false);
  btn.addEventListener('click',()=>toggleVersePanel(art,btn));summaryWrap.appendChild(btn);
  const hwQuick=document.createElement('button');hwQuick.className='summary-handwrite-btn';hwQuick.type='button';hwQuick.setAttribute('aria-label','손필기 추가');hwQuick.innerHTML=handwriteIconSvg();
  hwQuick.addEventListener('click',e=>{e.stopPropagation();openHandwritingEditor(null,{book:book.abbr,chapter:current.chapter,verse:v.verse})});summaryWrap.appendChild(hwQuick);
  art.appendChild(summaryWrap);updateSummaryQuickButton(art,revEntries.length,nlist.length);return art;
}
function summaryText(r,n){const a=[];if(r)a.push(`참조 ${r}`);if(n)a.push(`필기 ${n}`);return a.join(' · ')}
function updateSummaryQuickButton(art,r,n){const q=art?.querySelector('.summary-handwrite-btn');if(q)q.classList.toggle('hidden',!!r||!!n)}
function setSummaryButton(btn,r,n,open){
  const empty=!r&&!n;btn.classList.toggle('add-only',empty);btn.classList.toggle('open',!!open);
  if(empty){btn.innerHTML='<span class="summary-add">+ 필기</span>';return}
  btn.innerHTML=`<span class="summary-arrow">${open?'⌃':'⌄'}</span><span class="summary-label">${summaryText(r,n)}</span>`;
}
function toggleVersePanel(art,btn,forceOpen){
  let panel=art.querySelector('.verse-panel');const r=reverseForVerse(art.dataset.book,+art.dataset.chapter,+art.dataset.verse).length;const n=savedNotesForVerse(art.dataset.book,+art.dataset.chapter,+art.dataset.verse).length;
  const open=forceOpen===true||!btn.classList.contains('open');
  if(open){
    if(!panel){panel=buildVersePanel(art.dataset.book,+art.dataset.chapter,+art.dataset.verse);art.appendChild(panel)}
    panel.classList.remove('hidden');setSummaryButton(btn,r,n,true);
    if(!n&&!r&&!notesForVerse(art.dataset.book,+art.dataset.chapter,+art.dataset.verse).length)addNote(art.dataset.book,+art.dataset.chapter,+art.dataset.verse,panel);
  }else{panel?.classList.add('hidden');setSummaryButton(btn,r,n,false)}
  updateSummaryQuickButton(art,r,n);
}
function buildVersePanel(book,chapter,verse){
  const panel=document.createElement('div');panel.className='verse-panel';panel.dataset.panelFor=locKey(book,chapter,verse);
  refreshPanel(panel,book,chapter,verse);return panel;
}
function panelIconSvg(type){
  if(type==='link')return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.2 13.8a4.2 4.2 0 0 0 5.94 0l2.66-2.66a4.2 4.2 0 0 0-5.94-5.94l-1.52 1.52"/><path d="M13.8 10.2a4.2 4.2 0 0 0-5.94 0L5.2 12.86a4.2 4.2 0 0 0 5.94 5.94l1.52-1.52"/></svg>`;
  if(type==='handwriting')return handwriteIconSvg();
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l10.7-10.7a2.12 2.12 0 0 0-3-3L5 17v3Z"/><path d="m14.5 7.5 3 3"/></svg>`;
}
function handwriteIconSvg(){return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18.5c3.4-1.1 5.8-3.5 7.7-6.2l4.9-6.9a1.8 1.8 0 0 1 2.9 2.1l-4.9 6.9c-2.1 3-4.8 5.2-8.4 6.1L4 21Z"/><path d="M12.9 10.6 16 12.8"/></svg>`}
function notePreviewHtmlByIds(ids){
  const blocks=[];
  for(const id of ids||[]){
    const n=noteMap.get(id);if(!n)continue;
    if(noteType(n)==='handwriting'){
      blocks.push('<div class="reverse-preview-note handwriting-preview-label">손필기</div>');
      continue;
    }
    const d=document.createElement('div');d.innerHTML=sanitizeStoredNoteHtml(n.html||esc(n.text||''));
    // 참조 미리보기는 원래 필기의 줄바꿈/문단을 그대로 보존하되 링크 기능과 파란 토큰 모양만 제거한다.
    d.querySelectorAll('.ref-token').forEach(t=>t.replaceWith(document.createTextNode(t.textContent||'')));
    const html=d.innerHTML.trim();
    if(html)blocks.push(`<div class="reverse-preview-note">${html}</div>`);
  }
  return blocks.join('');
}
function refreshPanel(panel,book,chapter,verse){
  panel.innerHTML='';
  const ordered=notesForVerse(book,chapter,verse);
  const notesSec=document.createElement('div');notesSec.className='panel-section notes-section';const notesList=document.createElement('div');notesList.className='notes-list';
  ordered.forEach((n,i)=>notesList.appendChild(noteType(n)==='handwriting'?renderHandwritingNote(n,i+1):renderNote(n,i+1)));
  notesSec.appendChild(notesList);
  const actions=document.createElement('div');actions.className='add-note-actions';
  const add=document.createElement('button');add.className='add-note-btn';add.innerHTML=`<span class="add-note-icon">＋</span><span>새 필기</span>`;add.addEventListener('click',()=>addNote(book,chapter,verse,panel));actions.appendChild(add);
  const addHw=document.createElement('button');addHw.className='add-handwrite-btn';addHw.type='button';addHw.setAttribute('aria-label','손필기 추가');addHw.innerHTML=handwriteIconSvg();addHw.addEventListener('click',()=>openHandwritingEditor(null,{book,chapter,verse}));actions.appendChild(addHw);
  notesSec.appendChild(actions);panel.appendChild(notesSec);

  const rev=groupReverse(reverseForVerse(book,chapter,verse),book,chapter,verse);
  if(rev.length){const sec=document.createElement('div');sec.className='panel-section reference-section';const list=document.createElement('div');list.className='reverse-list';rev.forEach((g,i)=>{
    const preview=notePreviewHtmlByIds(g.noteIds);
    const row=document.createElement('div');row.className='reverse-ref panel-row';row.dataset.noteIds=(g.noteIds||[]).join(',');row.dataset.groupKey=g.groupKey;
    row.innerHTML=`<button class="reference-grip panel-row-icon link-icon drag-handle" type="button" aria-label="길게 눌러 참조 순서 변경">${panelIconSvg('link')}</button><span class="reference-meta"><span class="panel-row-kicker">참조 ${i+1}</span><button class="reverse-source ref-like" type="button">${g.book} ${g.chapter}:${g.verse}${g.noteIds.length>1?` <span class="reverse-count">(${g.noteIds.length})</span>`:''}</button></span><div class="reverse-preview${preview?'':' empty'}">${preview||'참조한 필기'}</div>`;
    row.querySelector('.reverse-source').addEventListener('click',()=>{current={book,chapter,verse};rememberCurrentState({targetVerse:verse,expand:true});navigateTo(g.book,g.chapter,g.verse,{expand:true,noteIds:g.noteIds})});
    list.appendChild(row);setupReferenceReorder(row,book,chapter,verse)
  });sec.appendChild(list);panel.appendChild(sec)}
}
function renderNote(note,index=1){
  const card=document.createElement('div');card.className='note-card panel-row';card.dataset.noteId=note.id;card.dataset.noteType='text';card.innerHTML=`<button class="drag-grip panel-row-icon note-icon drag-handle" aria-label="길게 눌러 순서 변경">${panelIconSvg('note')}</button><span class="panel-row-kicker note-kicker">필기 ${index}</span><div class="note-editor" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="false"></div><button class="note-menu-btn" aria-label="필기 메뉴">⋮</button>`;
  const ed=card.querySelector('.note-editor');ed.innerHTML=sanitizeStoredNoteHtml(note.html||esc(note.text||''));
  ed.addEventListener('focus',()=>card.classList.add('focused'));ed.addEventListener('blur',()=>{card.classList.remove('focused');saveNoteFromEditor(note,ed,true)});
  ed.addEventListener('beforeinput',e=>handleEditorBeforeInput(e,note,ed));
  ed.addEventListener('input',e=>handleEditorInput(e,note,ed));
  ed.addEventListener('keydown',e=>handleEditorKeydown(e,note,ed));
  ed.addEventListener('click',e=>{const t=e.target.closest('.ref-token');if(t){e.preventDefault();const r=tokenToRef(t);current={book:note.book,chapter:note.chapter,verse:note.verse};rememberCurrentState({targetVerse:note.verse,expand:true,noteIds:[note.id]});navigateTo(r.book,r.chapter,r.verse,{expand:true,focusRefNoteId:note.id})}});
  card.querySelector('.note-menu-btn').addEventListener('click',e=>showNoteMenu(note.id,e.currentTarget));
  setupReorder(card,note);
  return card;
}
function safeStrokeColor(c){return c==='auto'?'currentColor':(/^#[0-9a-f]{6}$/i.test(c||'')?c:'#222222')}
function smoothSvgPath(pts){
  if(!pts?.length)return '';if(pts.length===1)return `M ${(+pts[0].x||0).toFixed(1)} ${(+pts[0].y||0).toFixed(1)}`;
  if(pts.length===2)return `M ${(+pts[0].x||0).toFixed(1)} ${(+pts[0].y||0).toFixed(1)} L ${(+pts[1].x||0).toFixed(1)} ${(+pts[1].y||0).toFixed(1)}`;
  let d=`M ${(+pts[0].x||0).toFixed(1)} ${(+pts[0].y||0).toFixed(1)}`;
  for(let i=1;i<pts.length-1;i++){const p=pts[i],n=pts[i+1],mx=((+p.x||0)+(+n.x||0))/2,my=((+p.y||0)+(+n.y||0))/2;d+=` Q ${(+p.x||0).toFixed(1)} ${(+p.y||0).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`}
  const last=pts[pts.length-1];return d+` L ${(+last.x||0).toFixed(1)} ${(+last.y||0).toFixed(1)}`;
}
function strokeSvg(stroke){
  const pts=Array.isArray(stroke?.points)?stroke.points:[];if(!pts.length)return '';if(stroke.inkVersion===2)return hwNewSvg(stroke);
  const tool=stroke.tool||'pen',opacity=tool==='highlighter'?(.28):tool==='pencil'?(.62):clamp(+stroke.opacity||1,.08,1);
  const base=clamp(+stroke.width||5,.25,80),width=base*(tool==='highlighter'?2.4:tool==='fountain'?1.12:1),color=safeStrokeColor(stroke.color);
  if(pts.length===1){const p=pts[0],pressure=tool==='fountain'?clamp(+p.p||.5,.24,1):1,w=tool==='fountain'?width*(.62+pressure*.72):width;return `<circle cx="${(+p.x||0).toFixed(1)}" cy="${(+p.y||0).toFixed(1)}" r="${(w/2).toFixed(1)}" fill="${color}" fill-opacity="${opacity}"/>`}
  if(tool==='fountain'){let prev=pts[0];let out='';for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},pressure=clamp(((+a.p||.5)+(+b.p||.5))/2,.24,1),w=width*(.62+pressure*.72);out+=`<path d="M ${(+prev.x||0).toFixed(1)} ${(+prev.y||0).toFixed(1)} Q ${(+a.x||0).toFixed(1)} ${(+a.y||0).toFixed(1)} ${mid.x.toFixed(1)} ${mid.y.toFixed(1)}" fill="none" stroke="${color}" stroke-width="${w.toFixed(2)}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;prev=mid}const last=pts[pts.length-1];out+=`<path d="M ${(+prev.x||0).toFixed(1)} ${(+prev.y||0).toFixed(1)} L ${(+last.x||0).toFixed(1)} ${(+last.y||0).toFixed(1)}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-opacity="${opacity}" stroke-linecap="round"/>`;return out}
  const geometric=['line','triangle','rectangle'].includes(stroke.shapeType),d=geometric?pts.map((p,i)=>`${i?'L':'M'} ${(+p.x||0).toFixed(1)} ${(+p.y||0).toFixed(1)}`).join(' '):smoothSvgPath(pts);return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-opacity="${opacity}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function handwritingPageBounds(page){
  const w=Math.max(200,+page?.width||1000),h=Math.max(300,+page?.height||1300);let minY=Infinity,maxY=-Infinity,maxStroke=0;
  for(const st of page?.strokes||[]){const sw=clamp(+st?.width||5,.25,80)*(st?.tool==='highlighter'?2.4:st?.tool==='fountain'?1.12:1);maxStroke=Math.max(maxStroke,sw);for(const p of st?.points||[]){const y=+p.y||0;minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}
  if(!isFinite(minY)||!isFinite(maxY))return {y:0,height:h,width:w};const pad=Math.max(20,maxStroke*1.7),y=Math.max(0,minY-pad),bottom=Math.min(h,maxY+pad);return {y,height:Math.max(40,bottom-y),width:w};
}
function handwritingLineCount(page){const mode=['dense','normal','wide'].includes(page?.lineDensity)?page.lineDensity:'normal';const d=settings.hwLineCounts||{dense:32,normal:24,wide:18};return clamp(Math.round(+d[mode]||24),8,60)}
function handwritingPaperStep(page){const h=Math.max(300,+page?.height||1300);return h/(handwritingLineCount(page)+1)}
function handwritingPaperSvg(page,bounds){
  const kind=page?.paper||'plain';if(kind==='plain')return '';const w=Math.max(200,+page?.width||1000),step=kind==='lined'?handwritingPaperStep(page):62;let out='';
  if(kind==='grid'){for(let x=step;x<w;x+=step)out+=`<line x1="${x}" y1="${bounds.y}" x2="${x}" y2="${bounds.y+bounds.height}"/>`;}
  const first=Math.max(step,Math.ceil(bounds.y/step)*step);for(let y=first;y<=bounds.y+bounds.height;y+=step)out+=`<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  return `<g class="handwriting-paper-lines" stroke="var(--line)" stroke-width="1" opacity=".5">${out}</g>`;
}
function renderHandwritingPageSvg(page){
  const b=handwritingPageBounds(page),strokes=(page?.strokes||[]).map(strokeSvg).join('');return `<svg class="handwriting-page-svg" viewBox="0 ${b.y.toFixed(1)} ${b.width} ${b.height.toFixed(1)}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${handwritingPaperSvg(page,b)}${strokes}</svg>`;
}
function renderHandwritingNote(note,index=1){
  const card=document.createElement('div');card.className='note-card handwriting-card panel-row';card.dataset.noteId=note.id;card.dataset.noteType='handwriting';
  card.innerHTML=`<button class="drag-grip panel-row-icon note-icon handwriting-icon drag-handle" aria-label="길게 눌러 순서 변경">${panelIconSvg('handwriting')}</button><span class="panel-row-kicker note-kicker">필기 ${index}</span><div class="handwriting-ref-links"></div><button class="handwriting-edit-btn" type="button">편집</button><button class="note-menu-btn" aria-label="필기 메뉴">⋮</button><div class="handwriting-view"><div class="handwriting-pages-view"></div></div>`;
  const pages=card.querySelector('.handwriting-pages-view');(note.pages||[]).filter(p=>(p?.strokes||[]).length).forEach(p=>{const el=document.createElement('div');el.className='handwriting-view-page';const b=handwritingPageBounds(p);el.style.aspectRatio=`${b.width} / ${Math.max(40,b.height)}`;el.innerHTML=renderHandwritingPageSvg(p);pages.appendChild(el)});
  const refs=card.querySelector('.handwriting-ref-links');for(const r of uniqueRefs(note.refs||[])){const b=document.createElement('button');b.type='button';b.className='handwriting-ref-link';b.textContent='#'+canonicalRef(r);b.onclick=()=>{current={book:note.book,chapter:note.chapter,verse:note.verse};rememberCurrentState({targetVerse:note.verse,expand:true,noteIds:[note.id]});navigateTo(r.book,r.chapter,r.verse,{expand:true,focusRefNoteId:note.id})};refs.appendChild(b)}
  if(!refs.children.length)refs.classList.add('hidden');
  card.querySelector('.handwriting-edit-btn').onclick=()=>openHandwritingEditor(note.id);card.querySelector('.note-menu-btn').addEventListener('click',e=>showNoteMenu(note.id,e.currentTarget));setupReorder(card,note);return card;
}
function sanitizeStoredNoteHtml(html){
  const d=document.createElement('div');d.innerHTML=html;
  d.querySelectorAll('script,style,iframe,object').forEach(x=>x.remove());
  d.querySelectorAll('*').forEach(el=>{[...el.attributes].forEach(a=>{if(!['class','contenteditable','data-book','data-chapter','data-verse','data-end','data-end-chapter'].includes(a.name))el.removeAttribute(a.name)});if(el.classList.contains('ref-token'))el.setAttribute('contenteditable','false')});
  return d.innerHTML;
}
function tokenToRef(t){return {book:t.dataset.book,chapter:+t.dataset.chapter,verse:+t.dataset.verse,endChapter:t.dataset.endChapter?+t.dataset.endChapter:null,endVerse:t.dataset.end?+t.dataset.end:null}}
function extractRefs(ed){return uniqueRefs([...ed.querySelectorAll('.ref-token')].map(tokenToRef).filter(validRef))}
function cleanEditorHtml(ed){
  const clone=ed.cloneNode(true);clone.querySelectorAll('br + br + br').forEach(()=>{});return clone.innerHTML.replace(/<div><br><\/div>$/,'');
}
async function addNote(book,chapter,verse,panel){
  const existingDraft=notesForVerse(book,chapter,verse).find(n=>n.draft);
  if(existingDraft){requestAnimationFrame(()=>panel.querySelector(`[data-note-id="${existingDraft.id}"] .note-editor`)?.focus());return}
  const ns=notesForVerse(book,chapter,verse);
  const note={id:nowId(),type:'text',book,chapter,verse,order:ns.length?Math.max(...ns.map(x=>x.order??0))+1:0,createdAt:Date.now(),html:'',text:'',refs:[],draft:true};
  notes.push(note);noteMap.set(note.id,note);rebuildNoteMaps();
  refreshPanel(panel,book,chapter,verse);updateVerseSummary(book,chapter,verse,false);
  requestAnimationFrame(()=>{const ed=panel.querySelector(`[data-note-id="${note.id}"] .note-editor`);ed?.focus()});
}
function scheduleSave(note,ed){clearTimeout(saveTimers.get(note.id));saveTimers.set(note.id,setTimeout(()=>saveNoteFromEditor(note,ed,false),350))}
function editorHasContent(ed){return !!((ed?.textContent||'').replace(/\u200B/g,'').trim()||ed?.querySelector('.ref-token'))}
function discardDraftNote(note,ed){
  clearTimeout(saveTimers.get(note.id));saveTimers.delete(note.id);
  notes=notes.filter(n=>n.id!==note.id);noteMap.delete(note.id);rebuildNoteMaps();
  const card=ed?.closest('.note-card');card?.remove();
  updateVerseSummary(note.book,note.chapter,note.verse,false);
}
async function removeEmptyTextNote(note,ed,oldRefs=[]){
  clearTimeout(saveTimers.get(note.id));saveTimers.delete(note.id);
  notes=notes.filter(n=>n.id!==note.id);noteMap.delete(note.id);cleanupNoteOrderOverride(note.book,note.chapter,note.verse);
  try{await idbDelete('notes',note.id)}catch{}
  rebuildNoteMaps();persistSettings();scheduleSafetyBackup();
  const card=ed?.closest('.note-card');card?.remove();
  updateVerseSummary(note.book,note.chapter,note.verse,false);
  for(const r of uniqueRefs(oldRefs||[]))updateVerseSummary(r.book,r.chapter,r.verse,false);
  const panel=document.querySelector(`[data-panel-for="${CSS.escape(locKey(note.book,note.chapter,note.verse))}"]`);
  if(panel)refreshPanel(panel,note.book,note.chapter,note.verse);
}
async function saveNoteFromEditor(note,ed,immediate){
  if(!ed?.isConnected&&!immediate)return;
  clearTimeout(saveTimers.get(note.id));saveTimers.delete(note.id);
  const oldRefs=uniqueRefs(note.refs||[]);
  note.html=cleanEditorHtml(ed);note.text=ed.textContent||'';note.refs=extractRefs(ed);note.type='text';
  if(!editorHasContent(ed)){
    if(immediate){
      if(note.draft)discardDraftNote(note,ed);else await removeEmptyTextNote(note,ed,oldRefs);
    }
    return;
  }
  const firstCommit=!!note.draft;if(firstCommit)delete note.draft;
  if(!note.createdAt)note.createdAt=Date.now();
  const newRefs=uniqueRefs(note.refs||[]);
  await idbPut('notes',note);rebuildNoteMaps();scheduleSafetyBackup();
  updateVerseSummary(note.book,note.chapter,note.verse,false);
  const affected=new Map();
  for(const r of [...oldRefs,...newRefs]) affected.set(locKey(r.book,r.chapter,r.verse),r);
  for(const r of affected.values()) updateVerseSummary(r.book,r.chapter,r.verse,false);
}
function flushEditors(){for(const ed of $$('.note-editor')){const card=ed.closest('.note-card');const note=noteMap.get(card?.dataset.noteId);if(note)saveNoteFromEditor(note,ed,true)}}
function handleEditorBeforeInput(e,note,ed){
  if(e.isComposing)return;
  if(e.inputType==='deleteContentBackward'&&e.cancelable&&unlinkTokenBeforeCaret(ed)){
    e.preventDefault();saveNoteFromEditor(note,ed,true);return;
  }
  const isSpace=e.inputType==='insertText'&&(e.data===' '||e.data==='\u00A0');
  const isEnter=e.inputType==='insertParagraph'||e.inputType==='insertLineBreak';
  if((isSpace||isEnter)&&e.cancelable&&tokenizeBeforeCaret(ed,isEnter?'\n':' ')){
    e.preventDefault();saveNoteFromEditor(note,ed,true);
  }
}
function handleEditorInput(e,note,ed){
  // 삼성 키보드 등 일부 모바일 IME는 Space/Enter를 keydown으로 정확히 보내지 않는다.
  // beforeinput을 놓친 경우 실제 입력 뒤 한 번 더 확인해서 상호참조 토큰으로 바꾼다.
  if(!e.isComposing&&tokenizeAfterDelimiter(ed,e)){saveNoteFromEditor(note,ed,true);return}
  if(note.draft&&editorHasContent(ed)){saveNoteFromEditor(note,ed,true);return}
  scheduleSave(note,ed);
}
function handleEditorKeydown(e,note,ed){
  // 물리 키보드/데스크톱 브라우저용 보조 경로. 모바일은 beforeinput이 우선이다.
  if(e.isComposing)return;
  if(e.key===' '||e.key==='Enter'){
    if(tokenizeBeforeCaret(ed,e.key==='Enter'?'\n':' ')){e.preventDefault();saveNoteFromEditor(note,ed,true);return}
  }
  if(e.key==='Backspace'&&unlinkTokenBeforeCaret(ed)){e.preventDefault();saveNoteFromEditor(note,ed,true)}
}
function makeRefToken(r){
  const token=document.createElement('span');token.className='ref-token';token.contentEditable='false';
  token.dataset.book=r.book;token.dataset.chapter=r.chapter;token.dataset.verse=r.verse;if(r.endVerse)token.dataset.end=r.endVerse;if(r.endVerse&&refEndChapter(r)!==+r.chapter)token.dataset.endChapter=refEndChapter(r);
  token.textContent=canonicalRef(r);return token;
}
function insertRefTokensBeforeNode(parent,node,refs){
  refs.forEach((r,i)=>{if(i)parent.insertBefore(document.createTextNode(' '),node);parent.insertBefore(makeRefToken(r),node)});
}
function tokenizeBeforeCaret(ed,delimiter){
  const sel=getSelection();if(!sel||!sel.isCollapsed||!ed.contains(sel.anchorNode))return false;
  let node=sel.anchorNode,offset=sel.anchorOffset;
  if(node===ed){node=ed.childNodes[offset-1];while(node?.lastChild)node=node.lastChild;offset=node?.nodeType===3?node.textContent.length:0}
  if(!node||node.nodeType!==3)return false;
  const before=node.textContent.slice(0,offset),parsed=parseInlineRefExpression(before);if(!parsed)return false;
  const start=offset-parsed.match.length,after=node.textContent.slice(offset),left=node.textContent.slice(0,start),parent=node.parentNode;
  if(left)parent.insertBefore(document.createTextNode(left),node);
  insertRefTokensBeforeNode(parent,node,parsed.refs);
  let caretNode,caretOffset;
  if(delimiter==='\n'){
    parent.insertBefore(document.createElement('br'),node);
    caretNode=document.createTextNode('\u200B'+after);parent.insertBefore(caretNode,node);caretOffset=1;
  }else{
    // Space는 링크 확정 신호로만 사용한다. 보이는 공백은 남기지 않고 caret용 ZWSP만 둔다.
    caretNode=document.createTextNode('\u200B'+after);parent.insertBefore(caretNode,node);caretOffset=1;
  }
  node.remove();
  const range=document.createRange();range.setStart(caretNode,Math.min(caretOffset,caretNode.textContent.length));range.collapse(true);sel.removeAllRanges();sel.addRange(range);return true;
}
function previousTextNodeFromCaret(ed,anchor,offset){
  if(anchor?.nodeType===3&&offset>0)return anchor;
  let n=anchor;
  if(n?.nodeType===1&&offset>0){n=n.childNodes[offset-1];while(n?.lastChild)n=n.lastChild}
  else{
    while(n&&n!==ed){if(n.previousSibling){n=n.previousSibling;while(n?.lastChild)n=n.lastChild;break}n=n.parentNode}
  }
  while(n&&n!==ed){if(n.nodeType===3&&(n.textContent||'').length)return n;if(n.previousSibling){n=n.previousSibling;while(n?.lastChild)n=n.lastChild}else n=n.parentNode}
  return null;
}
function tokenizeAfterDelimiter(ed,e){
  const sel=getSelection();if(!sel||!sel.isCollapsed||!ed.contains(sel.anchorNode))return false;
  const isEnter=e?.inputType==='insertParagraph'||e?.inputType==='insertLineBreak';
  let node=sel.anchorNode,offset=sel.anchorOffset;
  if(node?.nodeType===3&&offset>0){
    const txt=node.textContent||'',ch=txt[offset-1];
    if(ch===' '||ch==='\u00A0'||ch==='\n'){
      const before=txt.slice(0,offset-1),parsed=parseInlineRefExpression(before);if(!parsed)return false;
      const start=offset-1-parsed.match.length,end=offset,left=txt.slice(0,start),after=txt.slice(end),parent=node.parentNode;
      if(left)parent.insertBefore(document.createTextNode(left),node);insertRefTokensBeforeNode(parent,node,parsed.refs);
      const rightNode=document.createTextNode('\u200B'+after);parent.insertBefore(rightNode,node);node.remove();
      const range=document.createRange();range.setStart(rightNode,1);range.collapse(true);sel.removeAllRanges();sel.addRange(range);return true;
    }
  }
  if(isEnter){
    const prev=previousTextNodeFromCaret(ed,node,offset);if(!prev)return false;
    const txt=prev.textContent||'',parsed=parseInlineRefExpression(txt);if(!parsed)return false;
    const start=txt.length-parsed.match.length,left=txt.slice(0,start),parent=prev.parentNode;
    if(left)parent.insertBefore(document.createTextNode(left),prev);insertRefTokensBeforeNode(parent,prev,parsed.refs);prev.remove();
    return true;
  }
  return false;
}
function tokenBeforeCaret(ed){
  const sel=getSelection();if(!sel||!sel.isCollapsed||!ed.contains(sel.anchorNode))return null;
  const anchor=sel.anchorNode,offset=sel.anchorOffset;let token=null,placeholder=null,br=null;
  if(anchor?.nodeType===3){
    const txt=anchor.textContent||'',prefix=txt.slice(0,offset);
    if(offset===0){let p=anchor.previousSibling;while(p&&p.nodeType===3&&p.textContent==='')p=p.previousSibling;if(p?.nodeType===1&&p.classList.contains('ref-token'))token=p}
    else if(prefix==='\u200B'||prefix===' '||prefix==='\u00A0'){
      let p=anchor.previousSibling;
      if(p?.nodeName==='BR'){br=p;p=p.previousSibling}
      if(p?.nodeType===1&&p.classList.contains('ref-token')){token=p;placeholder=anchor}
    }
  }else if(anchor===ed&&offset>0){const p=ed.childNodes[offset-1];if(p?.nodeType===1&&p.classList.contains('ref-token'))token=p}
  return token?{token,placeholder,br}:null;
}
function unlinkTokenBeforeCaret(ed){
  const hit=tokenBeforeCaret(ed);if(!hit)return false;
  const sel=getSelection(),{token,placeholder}=hit,parent=token.parentNode,plain=document.createTextNode(token.textContent||'');
  token.replaceWith(plain);
  if(placeholder){
    const txt=placeholder.textContent||'',drop=(txt[0]==='\u200B'||txt[0]===' '||txt[0]==='\u00A0')?1:0,rest=txt.slice(drop);
    if(rest)placeholder.textContent=rest;else placeholder.remove();
  }
  const r=document.createRange();r.setStart(plain,plain.textContent.length);r.collapse(true);sel.removeAllRanges();sel.addRange(r);return true;
}
function updateVerseSummary(book,chapter,verse,rerenderPanel=true){
  rebuildNoteMaps();
  const art=document.querySelector(`#verse-${cssEscape(book)}-${chapter}-${verse}`);if(!art)return;
  const btn=art.querySelector('.summary-row');const n=savedNotesForVerse(book,chapter,verse).length,r=reverseForVerse(book,chapter,verse).length;
  setSummaryButton(btn,r,n,btn.classList.contains('open'));updateSummaryQuickButton(art,r,n);
  const p=art.querySelector('.verse-panel');if(rerenderPanel&&p&&!p.classList.contains('hidden'))refreshPanel(p,book,chapter,verse);
}

function showNoteMenu(id,anchor){activeMenuNoteId=id;const p=$('#noteMenu');const r=anchor.getBoundingClientRect();p.style.top=Math.min(innerHeight-60,r.bottom+4)+'px';p.style.left=Math.max(8,Math.min(innerWidth-120,r.right-110))+'px';p.classList.remove('hidden')}
function hideNoteMenu(){$('#noteMenu').classList.add('hidden');activeMenuNoteId=null}
async function requestDeleteNote(){
  const id=activeMenuNoteId;hideNoteMenu();const note=noteMap.get(id);if(!note)return;
  if(pendingDelete) await commitPendingDelete();
  const oldRefs=uniqueRefs(note.refs||[]);
  pendingDelete={...note};notes=notes.filter(n=>n.id!==id);cleanupNoteOrderOverride(note.book,note.chapter,note.verse);persistSettings();rebuildNoteMaps();const panel=document.querySelector(`[data-panel-for="${CSS.escape(locKey(note.book,note.chapter,note.verse))}"]`);if(panel)refreshPanel(panel,note.book,note.chapter,note.verse);updateVerseSummary(note.book,note.chapter,note.verse);for(const r of oldRefs)updateVerseSummary(r.book,r.chapter,r.verse);showSnackbar('필기를 삭제했습니다.','실행 취소',undoDelete);deleteTimer=setTimeout(commitPendingDelete,5000);
}
async function commitPendingDelete(){if(!pendingDelete)return;clearTimeout(deleteTimer);await idbDelete('notes',pendingDelete.id);pendingDelete=null;scheduleSafetyBackup();hideSnackbar()}
async function undoDelete(){if(!pendingDelete)return;clearTimeout(deleteTimer);const n=pendingDelete;pendingDelete=null;notes.push(n);await idbPut('notes',n);rebuildNoteMaps();scheduleSafetyBackup();const panel=document.querySelector(`[data-panel-for="${CSS.escape(locKey(n.book,n.chapter,n.verse))}"]`);if(panel)refreshPanel(panel,n.book,n.chapter,n.verse);updateVerseSummary(n.book,n.chapter,n.verse);for(const r of uniqueRefs(n.refs||[]))updateVerseSummary(r.book,r.chapter,r.verse);hideSnackbar()}
function showSnackbar(text,action,fn){$('#snackbarText').textContent=text;const b=$('#snackbarAction');b.textContent=action||'';b.onclick=fn||null;$('#snackbar').classList.remove('hidden')}
function hideSnackbar(){$('#snackbar').classList.add('hidden')}

function setupLongPressReorder(row,handle,rowSelector,onCommit){
  let timer=null,dragging=false,startY=0,lastY=0,pointerId=null;
  const clear=()=>{if(timer){clearTimeout(timer);timer=null}};
  const activate=()=>{
    clear();dragging=true;row.classList.add('reordering');document.documentElement.classList.add('drag-reorder-active');
    try{window.getSelection()?.removeAllRanges()}catch{}
    navigator.vibrate?.(20);
  };
  const moveAt=y=>{
    if(!dragging)return;lastY=y;const list=row.parentElement;if(!list)return;
    const siblings=[...list.querySelectorAll(rowSelector)].filter(x=>x!==row);
    let placed=false;
    for(const over of siblings){const rr=over.getBoundingClientRect();if(y<rr.top+rr.height/2){list.insertBefore(row,over);placed=true;break}}
    if(!placed)list.appendChild(row);
    const edge=54;if(y<edge)window.scrollBy(0,-10);else if(y>innerHeight-edge)window.scrollBy(0,10);
  };
  const finish=async()=>{
    clear();if(!dragging)return;dragging=false;row.classList.remove('reordering');document.documentElement.classList.remove('drag-reorder-active');
    const list=row.parentElement;if(list)await onCommit([...list.querySelectorAll(rowSelector)]);
  };
  handle.addEventListener('contextmenu',e=>e.preventDefault());
  handle.addEventListener('touchstart',e=>{if(e.touches.length!==1)return;e.preventDefault();startY=lastY=e.touches[0].clientY;timer=setTimeout(activate,320)},{passive:false});
  handle.addEventListener('touchmove',e=>{if(e.touches.length!==1)return;const y=e.touches[0].clientY;if(!dragging&&Math.abs(y-startY)>8){clear();return}if(dragging){e.preventDefault();e.stopPropagation();moveAt(y)}},{passive:false});
  handle.addEventListener('touchend',e=>{if(dragging){e.preventDefault();e.stopPropagation()}finish()},{passive:false});
  handle.addEventListener('touchcancel',()=>finish(),{passive:false});
  handle.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;e.preventDefault();pointerId=e.pointerId;startY=lastY=e.clientY;timer=setTimeout(()=>{activate();handle.setPointerCapture?.(pointerId)},320)});
  handle.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;if(!dragging&&Math.abs(e.clientY-startY)>8){clear();return}if(dragging){e.preventDefault();moveAt(e.clientY)}});
  handle.addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;finish()});
  handle.addEventListener('pointercancel',e=>{if(e.pointerType==='touch')return;finish()});
}
function setupReorder(card,note){
  const grip=card.querySelector('.drag-grip');
  setupLongPressReorder(card,grip,'.note-card',async rows=>{
    const ids=rows.map(x=>x.dataset.noteId),key=locKey(note.book,note.chapter,note.verse);
    if(!settings.noteOrderOverrides||typeof settings.noteOrderOverrides!=='object')settings.noteOrderOverrides={};
    settings.noteOrderOverrides[key]=ids;persistSettings();
    for(let i=0;i<ids.length;i++){const n=noteMap.get(ids[i]);if(n){n.order=i;await idbPut('notes',n)}}
    scheduleSafetyBackup();
    rows.forEach((r,i)=>{const k=r.querySelector('.note-kicker');if(k)k.textContent=`필기 ${i+1}`});
  });
}
function setupReferenceReorder(row,book,chapter,verse){
  const grip=row.querySelector('.reference-grip');
  setupLongPressReorder(row,grip,'.reverse-ref',async rows=>{
    if(!settings.referenceOrder||typeof settings.referenceOrder!=='object')settings.referenceOrder={};
    settings.referenceOrder[locKey(book,chapter,verse)]=rows.map(x=>x.dataset.groupKey).filter(Boolean);
    persistSettings();
    rows.forEach((r,i)=>{const k=r.querySelector('.panel-row-kicker');if(k)k.textContent=`참조 ${i+1}`});
  });
}


function stickyGroupCandidates(){
  const active=activePassageGroups(visibleLocation.book,visibleLocation.chapter,visibleLocation.verse);
  if(!active.length)return [];
  const topbarBottom=$('.topbar')?.getBoundingClientRect().bottom||0;
  return active.filter(g=>{
    const h=document.querySelector(`.passage-group-header[data-group-id="${cssEscape(g.id)}"]`);
    if(!h)return true;
    // 시작 제목 카드가 한 조각이라도 보이는 동안에는 상단 아이콘을 중복 표시하지 않는다.
    return h.getBoundingClientRect().bottom<=topbarBottom+1;
  });
}
function stickyBookSvg(){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.2c2.7-.7 5.2-.15 8 1.7v12c-2.8-1.85-5.3-2.4-8-1.7Z"/><path d="M20 5.2c-2.7-.7-5.2-.15-8 1.7v12c2.8-1.85 5.3-2.4 8-1.7Z"/></svg>'}
function updateGroupSticky(){
  const root=$('#groupSticky');if(!root)return;
  const active=stickyGroupCandidates();
  if(!active.length||currentView!=='reader'||settings.passageGroupsVisible===false){root.classList.add('hidden');root.classList.remove('collapsed');root.innerHTML='';stickyGroupPreviewId=null;return}
  if(stickyGroupPreviewId&&!active.some(g=>g.id===stickyGroupPreviewId))stickyGroupPreviewId=null;
  root.innerHTML='';root.classList.remove('hidden');root.classList.toggle('collapsed',!!settings.groupStickyCollapsed);
  if(settings.groupStickyCollapsed){
    const restore=document.createElement('button');restore.className='sticky-bar-restore';restore.type='button';restore.setAttribute('aria-label','말씀 묶음 바 펼치기');restore.textContent='⌄';restore.onclick=e=>{e.stopPropagation();settings.groupStickyCollapsed=false;persistSettings();updateGroupSticky()};root.appendChild(restore);return;
  }
  const icons=document.createElement('div');icons.className='sticky-group-icons';
  for(const g of active){
    const b=document.createElement('button');b.className='sticky-group-icon'+(g.id===stickyGroupPreviewId?' active':'');b.type='button';b.style.setProperty('--group-color',g.color||'#2f80ed');b.title=passageLabel(g);b.setAttribute('aria-label',`${passageLabel(g)} 제목 보기`);b.innerHTML=stickyBookSvg();
    b.onclick=e=>{e.stopPropagation();stickyGroupPreviewId=stickyGroupPreviewId===g.id?null:g.id;updateGroupSticky()};icons.appendChild(b)
  }
  root.appendChild(icons);
  const collapse=document.createElement('button');collapse.className='sticky-bar-collapse';collapse.type='button';collapse.setAttribute('aria-label','말씀 묶음 바 숨기기');collapse.textContent='⌃';collapse.onclick=e=>{e.stopPropagation();stickyGroupPreviewId=null;settings.groupStickyCollapsed=true;persistSettings();updateGroupSticky()};root.appendChild(collapse);
  const selected=active.find(g=>g.id===stickyGroupPreviewId);
  if(selected){
    const pop=document.createElement('div');pop.className='sticky-group-popover';pop.style.setProperty('--group-color',selected.color||'#2f80ed');pop.style.setProperty('--group-tint',colorWithAlpha(selected.color,.09));
    const title=(selected.title||'').trim();pop.innerHTML=`<div class="sticky-pop-range"><span class="sticky-pop-dot"></span>${esc(formatPassageRange(selected))}</div>${title?`<div class="sticky-pop-title">${esc(title)}</div>`:''}`;root.appendChild(pop)
  }
}
function syncModalScrollLock(){
  const open=!!document.querySelector('.modal:not(.hidden)');
  document.documentElement.classList.toggle('modal-open',open);
}
function showModal(el){if(!el)return;el.classList.remove('hidden');syncModalScrollLock()}
function hideModal(el){if(!el)return;el.classList.add('hidden');syncModalScrollLock()}
function guardModalBackdropScroll(modal){
  if(!modal)return;
  modal.addEventListener('touchmove',e=>{if(!e.target.closest('.modal-sheet'))e.preventDefault()},{passive:false});
  modal.addEventListener('wheel',e=>{if(!e.target.closest('.modal-sheet'))e.preventDefault()},{passive:false});
}

function chapterExpandableRows(){
  return [...document.querySelectorAll('#verses .verse')].map(art=>({art,btn:art.querySelector('.summary-row')})).filter(x=>x.btn&&!x.btn.classList.contains('add-only'));
}
function chapterPanelsAllOpen(){
  const rows=chapterExpandableRows();return rows.length>0&&rows.every(x=>x.btn.classList.contains('open'));
}
function updateChapterPanelMenuItem(){
  const btn=$('#topMenuToggleNotes');if(!btn)return;const rows=chapterExpandableRows();const allOpen=rows.length>0&&rows.every(x=>x.btn.classList.contains('open'));
  btn.textContent=allOpen?'필기 접기':'필기 펼치기';btn.disabled=rows.length===0;
}
function toggleChapterPanels(){
  const rows=chapterExpandableRows();if(!rows.length){hideTopMenu();return}
  const shouldOpen=!rows.every(x=>x.btn.classList.contains('open'));
  const loc=visibleLocation||current;const anchor=document.querySelector(`#verse-${cssEscape(loc.book)}-${loc.chapter}-${loc.verse}`)||rows[0].art;
  const beforeTop=anchor?.getBoundingClientRect().top??0;
  for(const {art,btn} of rows){
    const isOpen=btn.classList.contains('open');
    if(shouldOpen&&!isOpen)toggleVersePanel(art,btn,true);
    else if(!shouldOpen&&isOpen)toggleVersePanel(art,btn,false);
  }
  hideTopMenu();
  requestAnimationFrame(()=>{
    if(anchor){const afterTop=anchor.getBoundingClientRect().top;const delta=afterTop-beforeTop;if(Math.abs(delta)>1)window.scrollBy(0,delta)}
    syncVisibleLocation();updateGroupSticky();
    requestAnimationFrame(()=>{syncVisibleLocation();updateGroupSticky()});
  });
}
function showTopMenu(anchor){
  const p=$('#topMenu');if(!p)return;updateChapterPanelMenuItem();const r=anchor.getBoundingClientRect();p.style.top=(r.bottom+5)+'px';p.style.right=Math.max(8,window.innerWidth-r.right)+'px';p.classList.remove('hidden');$('#settingsBtn')?.setAttribute('aria-expanded','true');
}
function hideTopMenu(){$('#topMenu')?.classList.add('hidden');$('#settingsBtn')?.setAttribute('aria-expanded','false')}
function openGroupEditor(id=null){
  hideTopMenu();editingGroupId=id||null;const modal=$('#groupModal');if(!modal)return;
  const g=id?passageGroups.find(x=>x.id===id):null;const loc=visibleLocation||current;
  $('#groupModalTitle').textContent=g?'말씀 묶음 수정':'말씀 묶음 추가';
  $('#groupRangeInput').value=g?`${g.book} ${g.chapter}:${g.startVerse}-${passageGroupEndChapter(g)!==+g.chapter?passageGroupEndChapter(g)+':':''}${g.endVerse}`:`${loc.book} ${loc.chapter}:${loc.verse}-`;
  $('#groupTitleInput').value=g?.title||'';const color=g?.color||recentGroupColors()[0]||GROUP_PRESET_COLORS[4];setGroupColorUI(color);
  $('#deleteGroupBtn').classList.toggle('hidden',!g);renderRecentGroupColors();showModal(modal);setTimeout(()=>{const input=$('#groupRangeInput');input.focus();const n=input.value.length;try{input.setSelectionRange(n,n)}catch{}},60)
}
function closeGroupEditor(){hideModal($('#groupModal'));editingGroupId=null}
function setGroupColorUI(color){
  const c=/^#[0-9a-f]{6}$/i.test(color||'')?color:GROUP_PRESET_COLORS[4];$('#groupColorInput').value=c;$('#groupHueRange').value=hexHue(c);$('#groupColorPreview').style.background=c;
  const add=$('.save-color-btn');if(add)add.style.setProperty('--saved-preview',c);
  document.querySelectorAll('#recentGroupColors .recent-color:not(.save-color-btn)').forEach(b=>b.classList.toggle('selected',(b.dataset.color||'')===c.toLowerCase()));
}
function renderRecentGroupColors(){
  const wrap=$('#recentGroupColors');if(!wrap)return;wrap.innerHTML='';
  const selected=($('#groupColorInput')?.value||'').toLowerCase();
  for(const c of GROUP_PRESET_COLORS){const b=document.createElement('button');b.type='button';b.className='recent-color preset-color'+(selected===c.toLowerCase()?' selected':'');b.dataset.color=c.toLowerCase();b.style.background=c;b.setAttribute('aria-label','기본 색상 '+c);b.onclick=()=>setGroupColorUI(c);wrap.appendChild(b)}
  const add=document.createElement('button');add.type='button';add.className='recent-color save-color-btn';add.style.setProperty('--saved-preview',$('#groupColorInput')?.value||GROUP_PRESET_COLORS[4]);add.innerHTML='<span>+</span>';add.setAttribute('aria-label','현재 선택 색상 저장');add.onclick=()=>{rememberGroupColor($('#groupColorInput').value);renderRecentGroupColors()};wrap.appendChild(add);
  for(const c of recentGroupColors()){const b=document.createElement('button');b.type='button';b.className='recent-color custom-color'+(selected===c.toLowerCase()?' selected':'');b.dataset.color=c.toLowerCase();b.style.background=c;b.setAttribute('aria-label','저장 색상 '+c);b.onclick=()=>setGroupColorUI(c);wrap.appendChild(b)}
}
async function saveGroupFromModal(){
  const r=parseRef($('#groupRangeInput').value);if(!r||!r.endVerse){$('#groupRangeInput').setCustomValidity('예: 마 5:13-15 또는 롬 9:22-10:5처럼 시작절-끝절을 입력해 주세요.');$('#groupRangeInput').reportValidity();setTimeout(()=>$('#groupRangeInput').setCustomValidity(''),1800);return}
  const color=$('#groupColorInput').value||'#2f80ed',title=$('#groupTitleInput').value.trim(),endChapter=refEndChapter(r);
  if(editingGroupId){const g=passageGroups.find(x=>x.id===editingGroupId);if(g)Object.assign(g,{book:r.book,chapter:r.chapter,startVerse:r.verse,endChapter,endVerse:r.endVerse,title,color,updatedAt:Date.now()})}
  else passageGroups.push({id:'g_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,7),book:r.book,chapter:r.chapter,startVerse:r.verse,endChapter,endVerse:r.endVerse,title,color,createdAt:Date.now(),order:Date.now()});
  await savePassageGroups();closeGroupEditor();if(currentView==='reader')renderChapter({targetVerse:visibleLocation.verse});
}
async function deleteEditingGroup(){
  if(!editingGroupId)return;const g=passageGroups.find(x=>x.id===editingGroupId);if(!g)return;if(!confirm(`“${passageLabel(g)}” 묶음을 삭제할까요? 필기는 삭제되지 않습니다.`))return;
  passageGroups=passageGroups.filter(x=>x.id!==editingGroupId);await savePassageGroups();closeGroupEditor();renderChapter({targetVerse:visibleLocation.verse});
}
function openGroupManager(){hideTopMenu();renderGroupManager();showModal($('#groupManagerModal'))}
function closeGroupManager(){hideModal($('#groupManagerModal'))}
function renderGroupManager(){
  const root=$('#groupManagerList');if(!root)return;root.innerHTML='';const groups=[...passageGroups].sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  if(!groups.length){root.innerHTML='<div class="empty-groups">아직 만든 말씀 묶음이 없습니다.</div>';return}
  for(const g of groups){
    const row=document.createElement('div');row.className='group-manage-row';row.style.setProperty('--group-color',g.color||'#2f80ed');
    const nav=document.createElement('button');nav.type='button';nav.className='group-manage-nav';nav.setAttribute('aria-label',`${passageLabel(g)} 본문으로 이동`);nav.innerHTML=`<span class="group-manage-swatch"></span><span class="group-manage-copy"><strong>${esc(formatPassageRange(g))}</strong><span>${esc(g.title||'제목 없음')}</span></span><span class="group-manage-arrow">›</span>`;
    nav.onclick=()=>{closeGroupManager();navigateTo(g.book,+g.chapter,+g.startVerse,{track:true})};
    const edit=document.createElement('button');edit.type='button';edit.className='group-manage-edit';edit.textContent='편집';edit.setAttribute('aria-label',`${passageLabel(g)} 편집`);edit.onclick=e=>{e.stopPropagation();closeGroupManager();openGroupEditor(g.id)};
    row.append(nav,edit);root.appendChild(row);
  }
}
function openPicker(){
  const base=visibleLocation||current;
  const bsel=$('#bookPicker');bsel.innerHTML=BOOKS.map(b=>`<option value="${b.abbr}">${b.title}</option>`).join('');bsel.value=base.book;
  fillChapterPicker(base.chapter);$('#chapterPicker').value=base.chapter;fillVersePicker(base.verse);$('#versePicker').value=base.verse;
  $('#pickerRefInput').value='';showModal($('#pickerModal'));scrollSelectIntoView(bsel);scrollSelectIntoView($('#chapterPicker'));scrollSelectIntoView($('#versePicker'));
}
function fillChapterPicker(prefer){const b=bibleMap.get($('#bookPicker').value||visibleLocation.book||current.book);const s=$('#chapterPicker');s.innerHTML=(b?.chapters||[]).map(c=>`<option value="${c.chapter}">${c.chapter}장</option>`).join('');s.value=clamp(+(prefer||1),1,b?.chapters?.length||1);fillVersePicker(1)}
function fillVersePicker(prefer){const b=bibleMap.get($('#bookPicker').value||visibleLocation.book||current.book);const c=+($('#chapterPicker').value||1);const ch=b?.chapters[c-1];const s=$('#versePicker');s.innerHTML=(ch?.verses||[]).map(v=>`<option value="${v.verse}">${v.verse}절</option>`).join('');s.value=clamp(+(prefer||1),1,ch?.verses?.length||1)}
function scrollSelectIntoView(sel){requestAnimationFrame(()=>sel.options[sel.selectedIndex]?.scrollIntoView({block:'center'}))}
function closePicker(){hideModal($('#pickerModal'))}
function previousChapter(){const b=bibleMap.get(current.book);if(current.chapter>1)return navigateTo(current.book,current.chapter-1,1,{push:false});const idx=b.order;if(idx>0){const p=bible[idx-1];return navigateTo(p.abbr,p.chapters.length,1,{push:false})}}
function nextChapter(){const b=bibleMap.get(current.book);if(current.chapter<b.chapters.length)return navigateTo(current.book,current.chapter+1,1,{push:false});const idx=b.order;if(idx<bible.length-1)return navigateTo(bible[idx+1].abbr,1,1,{push:false})}
function beginReaderSwipe(e){
  if(currentView!=='reader'||e.touches?.length!==1)return;const t=e.target;
  const activeEditor=document.activeElement?.closest?.('.note-editor');
  if(activeEditor&&!settings.swipeWhileEditing)return;
  // ON이어도 편집기/필기 패널 자체에서 시작한 제스처는 텍스트 선택·커서 이동과 충돌하지 않게 제외한다.
  if(t.closest('button,input,select,[contenteditable="true"],.verse-panel,.popover,.modal'))return;
  const p=e.touches[0];swipeStart={x:p.clientX,y:p.clientY,time:Date.now()};
}
function endReaderSwipe(e){
  if(!swipeStart||currentView!=='reader'){swipeStart=null;return}const p=e.changedTouches?.[0];if(!p){swipeStart=null;return}
  const dx=p.clientX-swipeStart.x,dy=p.clientY-swipeStart.y,dt=Date.now()-swipeStart.time;swipeStart=null;
  if(dt>900||Math.abs(dx)<78||Math.abs(dx)<Math.abs(dy)*1.35)return;
  if(dx<0)nextChapter();else previousChapter();
}

function showSearch(){setView('search');setTimeout(()=>$('#searchInput').focus(),50)}
const doSearchDebounced=debounce(doSearch,180);
function doSearch(){
  const q=$('#searchInput').value.trim();searchShown=100;if(!q){searchMatches=[];renderSearch();return}
  const lower=q.toLocaleLowerCase();const out=[];
  if(searchScope==='all'||searchScope==='bible'){
    for(const b of bible)for(const c of b.chapters)for(const v of c.verses)if(v.text.toLocaleLowerCase().includes(lower))out.push({type:'bible',book:b.abbr,chapter:c.chapter,verse:v.verse,text:v.text});
  }
  if(searchScope==='all'||searchScope==='notes'){
    for(const n of notes){if(n.draft)continue;const t=n.text||stripHtml(n.html||'');if(t.toLocaleLowerCase().includes(lower))out.push({type:'note',book:n.book,chapter:n.chapter,verse:n.verse,text:t,noteId:n.id})}
  }
  searchMatches=out;renderSearch(q);
}
function renderSearch(q=$('#searchInput').value.trim()){
  $('#searchMeta').textContent=q?`결과 ${searchMatches.length.toLocaleString()}개`:'';const root=$('#searchResults');root.innerHTML='';if(!q)return;
  for(const x of searchMatches.slice(0,searchShown)){const b=document.createElement('button');b.className='search-item';b.innerHTML=`<div class="search-row"><span class="search-address">${x.book} ${x.chapter}:${x.verse}</span><span class="search-badge">${x.type==='bible'?'본문':'필기'}</span></div><div class="search-snippet">${highlight(esc(x.text),q)}</div>`;b.addEventListener('click',()=>navigateTo(x.book,x.chapter,x.verse,{track:true,expand:x.type==='note',noteIds:x.noteId?[x.noteId]:[]}));root.appendChild(b)}
  if(searchShown<searchMatches.length){const more=document.createElement('button');more.className='load-more';more.textContent='더 보기';more.onclick=()=>{searchShown+=100;renderSearch(q)};root.appendChild(more)}
}
function highlight(html,q){if(!q)return html;const safe=escapeRegExp(esc(q));return html.replace(new RegExp(safe,'gi'),m=>`<mark>${m}</mark>`)}

function verseRecord(book,chapter,verse){
  const b=bibleMap.get(book);return b?.chapters?.[chapter-1]?.verses?.find(v=>+v.verse===+verse)||null;
}
function currentInkColor(color){
  if(color!=='auto')return safeStrokeColor(color);
  const c=getComputedStyle(document.documentElement).getPropertyValue('--text').trim();
  return /^#[0-9a-f]{3,8}$/i.test(c)?c:'#222222';
}
function newHandwritingPage(){
  const vp=$('#hwCanvasViewport');
  const w=Math.max(260,(vp?.clientWidth||360)-16),h=Math.max(320,(vp?.clientHeight||520)-16);
  return {width:1000,height:clamp(Math.round(1000*h/w),850,1800),paper:'plain',lineDensity:'normal',strokes:[]};
}
function normalizeHandwritingNote(note){
  note.type='handwriting';note.refs=uniqueRefs(note.refs||[]);note.pages=Array.isArray(note.pages)&&note.pages.length?note.pages:[newHandwritingPage()];
  note.pages=note.pages.map(p=>({width:Math.max(200,+p?.width||1000),height:Math.max(300,+p?.height||1300),paper:['plain','lined','grid'].includes(p?.paper)?p.paper:'plain',lineDensity:['dense','normal','wide'].includes(p?.lineDensity)?p.lineDensity:'normal',strokes:Array.isArray(p?.strokes)?p.strokes:[]}));
  return note;
}
function handwritingNoteHasInk(note){return handwritingHasInk(note)}
function trimBlankHandwritingPages(note){
  if(!Array.isArray(note?.pages)||!note.pages.length){note.pages=[newHandwritingPage()];return}
  const ink=note.pages.filter(p=>(p?.strokes||[]).length);note.pages=ink.length?ink:[note.pages[0]];
}
function handwritingPage(){return handwritingEditor?.note?.pages?.[handwritingEditor.pageIndex]||null}
function scheduleHandwritingSave(){
  if(!handwritingEditor)return;clearTimeout(handwritingSaveTimer);$('#hwSaveState').textContent='저장 중…';$('#hwSaveState').classList.add('saving');
  handwritingSaveTimer=setTimeout(()=>saveHandwritingNow(false).catch(hwSaveFailed),260);
}
async function saveHandwritingNow(force=false){
  if(!handwritingEditor)return;clearTimeout(handwritingSaveTimer);handwritingSaveTimer=null;
  const note=handwritingEditor.note;if(!note)return;
  if(!handwritingNoteHasInk(note)){
    const oldRefs=uniqueRefs(handwritingEditor.lastSavedRefs||[]);
    if(!note.draft){
      await idbDelete('notes',note.id);
      note.draft=true;rebuildNoteMaps();updateVerseSummary(note.book,note.chapter,note.verse,false);for(const r of oldRefs)updateVerseSummary(r.book,r.chapter,r.verse,false);handwritingEditor.lastSavedRefs=[];scheduleSafetyBackup();
    }
    $('#hwSaveState').textContent='자동 저장';$('#hwSaveState').classList.remove('saving');return;
  }
  const oldRefs=uniqueRefs(handwritingEditor.lastSavedRefs||[]);
  if(!note.createdAt)note.createdAt=Date.now();note.updatedAt=Date.now();
  const saved=structuredClone(note);delete saved.draft;await idbPut('notes',saved);delete note.draft;rebuildNoteMaps();scheduleSafetyBackup();
  updateVerseSummary(note.book,note.chapter,note.verse,false);
  const affected=new Map();for(const r of [...oldRefs,...uniqueRefs(note.refs||[])])affected.set(locKey(r.book,r.chapter,r.verse),r);for(const r of affected.values())updateVerseSummary(r.book,r.chapter,r.verse,false);
  handwritingEditor.lastSavedRefs=uniqueRefs(note.refs||[]).map(r=>({...r}));
  $('#hwSaveState').textContent='저장됨';$('#hwSaveState').classList.remove('saving');
  if(force)setTimeout(()=>{if($('#handwritingModal')&&!$('#handwritingModal').classList.contains('hidden'))$('#hwSaveState').textContent='자동 저장'},650);
}
function populateHwRefBook(){
  const s=$('#hwRefBook');if(!s||s.options.length)return;s.innerHTML=BOOKS.map(b=>`<option value="${b.abbr}">${b.abbr}</option>`).join('');
}
function fillHwRefChapter(prefer=1){
  const b=bibleMap.get($('#hwRefBook').value||handwritingEditor?.note?.book||'창'),s=$('#hwRefChapter');if(!b||!s)return;
  s.innerHTML=b.chapters.map(c=>`<option value="${c.chapter}">${c.chapter}장</option>`).join('');s.value=String(clamp(+prefer||1,1,b.chapters.length));fillHwRefVerse(1);
}
function fillHwRefVerse(prefer=1){
  const b=bibleMap.get($('#hwRefBook').value||handwritingEditor?.note?.book||'창'),c=+($('#hwRefChapter').value||1),ch=b?.chapters?.[c-1],s=$('#hwRefVerse');if(!ch||!s)return;
  s.innerHTML=ch.verses.map(v=>`<option value="${v.verse}">${v.verse}절</option>`).join('');s.value=String(clamp(+prefer||1,1,ch.verses.length));
}
function renderHwEditRefs(){
  const root=$('#hwEditRefs');if(!root||!handwritingEditor)return;root.innerHTML='';
  for(const r of uniqueRefs(handwritingEditor.note.refs||[])){
    const chip=document.createElement('span');chip.className='hw-edit-ref-chip';chip.innerHTML=`<span>#${esc(canonicalRef(r))}</span><button type="button" class="hw-ref-x" aria-label="${esc(canonicalRef(r))} 참조 삭제">×</button>`;
    // 편집 모드에서는 구절 텍스트 자체는 절대 이동 링크로 동작하지 않는다.
    chip.querySelector('.hw-ref-x').onclick=()=>{handwritingEditor.note.refs=uniqueRefs((handwritingEditor.note.refs||[]).filter(x=>targetKey(x)!==targetKey(r)));renderHwEditRefs();scheduleHandwritingSave()};root.appendChild(chip);
  }
}
function addHwReference(){
  if(!handwritingEditor)return;const r={book:$('#hwRefBook').value,chapter:+$('#hwRefChapter').value,verse:+$('#hwRefVerse').value,endVerse:null};if(!validRef(r))return;
  handwritingEditor.note.refs=uniqueRefs([...(handwritingEditor.note.refs||[]),r]);renderHwEditRefs();scheduleHandwritingSave();
}
function renderHwPalette(){
  const root=$('#hwPalette');if(!root||!handwritingEditor)return;root.innerHTML='';HW_PALETTE.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='hw-palette-swatch'+(handwritingEditor.color===c?' active':'');b.style.background=c;b.setAttribute('aria-label',`색상 ${c}`);b.onclick=e=>{e.stopPropagation();handwritingEditor.color=c;renderHwToolOptions();closeHwPalette()};root.appendChild(b)});
}
function openHwPalette(){const p=$('#hwPalette'),b=$('#hwPaletteBtn');if(!p||!b||handwritingEditor?.tool==='eraser')return;p.classList.remove('hidden');b.setAttribute('aria-expanded','true');renderHwPalette()}
function closeHwPalette(){const p=$('#hwPalette'),b=$('#hwPaletteBtn');if(!p||!b)return;p.classList.add('hidden');b.setAttribute('aria-expanded','false')}
function toggleHwPalette(){const p=$('#hwPalette');if(!p)return;p.classList.contains('hidden')?openHwPalette():closeHwPalette()}
function hwLockSvg(locked){return locked?'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M8 10V7a4 4 0 0 1 8 0v3"></path></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2"></rect><path d="M16 10V7a4 4 0 0 0-7.6-1.7"></path></svg>';}
function updateHwGestureUi(){if(!handwritingEditor)return;const locked=!!handwritingEditor.navLocked,btn=$('#hwNavLockBtn'),vp=$('#hwCanvasViewport'),hint=$('#hwGestureHint');if(btn){btn.innerHTML=hwLockSvg(locked);btn.classList.toggle('locked',locked);btn.setAttribute('aria-pressed',locked?'true':'false');btn.setAttribute('aria-label',locked?'이동 잠금 해제':'이동 잠금')}vp?.classList.toggle('nav-unlocked',!locked);if(hint){let t=locked?(settings.fingerDrawing?'손가락·펜으로 쓰기 · 두 손가락으로 이동/확대':'펜으로 쓰기 · 두 손가락으로 이동/확대'):'한 손가락으로 이동 · 펜으로 쓰기 · 두 손가락 확대';if(settings.handwritingPageSwipe!==false&&handwritingEditor.note.pages.length>1&&!(locked&&settings.fingerDrawing))t+=' · 좌우 스와이프 페이지';hint.textContent=t;}}
function toggleHwNavLock(){if(!handwritingEditor)return;handwritingEditor.navLocked=!handwritingEditor.navLocked;handwritingEditor.pan=null;updateHwGestureUi()}
function setHwPaper(kind){if(!handwritingEditor)return;const p=handwritingPage();if(!p)return;p.paper=['plain','lined','grid'].includes(kind)?kind:'plain';renderHwToolOptions();renderHwCanvas();scheduleHandwritingSave()}
function setHwLineDensity(mode){if(!handwritingEditor)return;const p=handwritingPage();if(!p)return;p.lineDensity=['dense','normal','wide'].includes(mode)?mode:'normal';renderHwCanvas();scheduleHandwritingSave()}
function hwBaseCanvasCssWidth(){const vp=$('#hwCanvasViewport');return Math.max(240,(vp?.clientWidth||360)-16)}
function hwPtToPageUnits(pt,page=handwritingPage()){const pg=page||{width:1000};return Math.max(.2,(+pt||1)*(96/72)*(Math.max(200,+pg.width||1000)/Math.max(240,hwBaseCanvasCssWidth())))}
function hwToolMultiplier(tool){return tool==='highlighter'?2.4:tool==='fountain'?1.12:1}
function hwLogicalWidthForPt(pt,tool,page=handwritingPage()){return hwPtToPageUnits(pt,page)/hwToolMultiplier(tool)}
function hwWidthRangeForCurrent(){const t=handwritingEditor?.tool||'pen';return HW_TOOL_PT_RANGE[t]||HW_TOOL_PT_RANGE.pen}
function setHwWidthPt(value){
  if(!handwritingEditor)return;const [mn,mx]=hwWidthRangeForCurrent(),v=Math.round(clamp(+value||mn,mn,mx)*10)/10;
  if(handwritingEditor.tool==='eraser')handwritingEditor.eraserSizePt=v;else{handwritingEditor.widthPt=v;handwritingEditor.toolWidths[handwritingEditor.tool]=v}renderHwToolOptions();
}
function openHwEraserMenu(){const m=$('#hwEraserMenu');if(m)m.classList.remove('hidden')}
function closeHwEraserMenu(){const m=$('#hwEraserMenu');if(m)m.classList.add('hidden')}
function toggleHwEraserMenu(){const m=$('#hwEraserMenu');if(m)m.classList.toggle('hidden')}
function setHwEraserMode(mode){if(!handwritingEditor)return;handwritingEditor.eraserMode=mode==='area'?'area':'stroke';$$('.hw-eraser-mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.eraserMode===handwritingEditor.eraserMode));closeHwEraserMenu();renderHwToolOptions()}
function renderHwToolOptions(){
  if(!handwritingEditor)return;const colors=$('#hwColorChoices'),opts=document.querySelector('.hw-tool-options');if(!colors||!opts)return;colors.innerHTML='';
  const isEraser=handwritingEditor.tool==='eraser',area=isEraser&&handwritingEditor.eraserMode==='area',range=hwWidthRangeForCurrent(),value=isEraser?handwritingEditor.eraserSizePt:handwritingEditor.widthPt;
  const wr=$('#hwWidthRange'),wi=$('#hwWidthInput'),wl=$('#hwWidthLabel');if(wr){wr.min=range[0];wr.max=range[1];wr.step=.1;wr.value=value}if(wi){wi.min=range[0];wi.max=range[1];wi.step=.1;wi.value=(+value||range[0]).toFixed(1)}if(wl)wl.textContent=area?'지우개 크기':'굵기';
  opts.classList.toggle('eraser-stroke-mode',isEraser&&!area);opts.classList.toggle('eraser-area-mode',area);
  HW_COLORS.forEach(c=>{const b=document.createElement('button');b.type='button';b.className='hw-color-btn'+(handwritingEditor.color===c?' active':'');b.dataset.color=c;if(c==='auto'){b.style.background='var(--text)';b.title='자동색'}else b.style.background=c;b.setAttribute('aria-label',c==='auto'?'테마 자동색':`색상 ${c}`);b.onclick=()=>{handwritingEditor.color=c;renderHwToolOptions()};colors.appendChild(b)});
  const custom=$('#hwCustomColor');if(custom&&handwritingEditor.color!=='auto'&&/^#[0-9a-f]{6}$/i.test(handwritingEditor.color))custom.value=handwritingEditor.color;
  const page=handwritingPage(),paper=$('#hwPaperSelect'),density=$('#hwLineDensitySelect'),densityWrap=$('#hwLineDensityWrap');if(paper)paper.value=page?.paper||'plain';if(density)density.value=page?.lineDensity||'normal';if(densityWrap)densityWrap.classList.toggle('hidden',(page?.paper||'plain')!=='lined');
  $$('.hw-eraser-mode-btn').forEach(b=>b.classList.toggle('active',b.dataset.eraserMode===handwritingEditor.eraserMode));if(isEraser)closeHwPalette();else if(!$('#hwPalette')?.classList.contains('hidden'))renderHwPalette();
  if(typeof hwSyncToolbar==='function')hwSyncToolbar();
}
function setHwTool(tool){
  if(!handwritingEditor)return;if(handwritingEditor.activeStroke||handwritingEditor.eraserGesture)return;if(tool!=='lasso'){handwritingEditor.lasso=null;handwritingEditor.selection=[]}const was=handwritingEditor.tool;handwritingEditor.tool=tool;if(tool!=='eraser'){handwritingEditor.widthPt=handwritingEditor.toolWidths[tool]||HW_TOOL_DEFAULT_PT[tool]||1.5;closeHwEraserMenu()}else{closeHwPalette();if(was==='eraser')toggleHwEraserMenu();else openHwEraserMenu()}
  $$('.hw-tool-btn').forEach(b=>b.classList.toggle('active',b.dataset.hwTool===tool));renderHwToolOptions();refreshInkControls();updateHwLassoControls();if(typeof hwSyncToolbar==='function')hwSyncToolbar();if(!$('#handwritingModal').classList.contains('hidden'))renderHwCanvas();
}
function hwToolStyle(stroke){
  const tool=stroke.tool||'pen',base=clamp(+stroke.width||6,.25,80);let width=base,alpha=1;
  if(tool==='fountain')width=base*1.12;else if(tool==='pencil')alpha=.58;else if(tool==='highlighter'){width=base*2.4;alpha=.28}
  return {width,alpha,color:currentInkColor(stroke.color)};
}
function drawHwSmoothPath(ctx,pts){
  if(pts.length<2)return;ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);if(pts.length===2){ctx.lineTo(pts[1].x,pts[1].y);return}
  for(let i=1;i<pts.length-1;i++){const p=pts[i],n=pts[i+1];ctx.quadraticCurveTo(p.x,p.y,(p.x+n.x)/2,(p.y+n.y)/2)}const last=pts[pts.length-1];ctx.lineTo(last.x,last.y);
}
function drawHwStroke(ctx,stroke,alphaMultiplier=1){
  const pts=stroke?.points||[];if(!pts.length)return;if(stroke.inkVersion===2){hwNewDraw(ctx,stroke,alphaMultiplier);return}const st=hwToolStyle(stroke);ctx.save();ctx.globalAlpha=st.alpha*alphaMultiplier;ctx.strokeStyle=st.color;ctx.lineCap='round';ctx.lineJoin='round';
  if(pts.length===1){ctx.fillStyle=st.color;ctx.beginPath();ctx.arc(pts[0].x,pts[0].y,st.width/2,0,Math.PI*2);ctx.fill();ctx.restore();return}
  if(stroke.tool==='fountain'){
    let prevMid=pts[0];for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},pressure=clamp(((+a.p||.5)+(+b.p||.5))/2,.24,1);ctx.lineWidth=st.width*(.62+pressure*.72);ctx.beginPath();ctx.moveTo(prevMid.x,prevMid.y);ctx.quadraticCurveTo(a.x,a.y,mid.x,mid.y);ctx.stroke();prevMid=mid}ctx.beginPath();ctx.moveTo(prevMid.x,prevMid.y);ctx.lineTo(pts[pts.length-1].x,pts[pts.length-1].y);ctx.stroke();
  }else{ctx.lineWidth=st.width;if(['line','triangle','rectangle'].includes(stroke.shapeType)){ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y)}else drawHwSmoothPath(ctx,pts);ctx.stroke();if(stroke.tool==='pencil'){ctx.globalAlpha=.13*alphaMultiplier;ctx.lineWidth=Math.max(.5,st.width*.58);if(['line','triangle','rectangle'].includes(stroke.shapeType)){ctx.beginPath();ctx.moveTo(pts[0].x,pts[0].y);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y)}else drawHwSmoothPath(ctx,pts);ctx.stroke()}}
  ctx.restore();
}
function drawHwPaper(ctx,page){
  const kind=page?.paper||'plain';if(kind==='plain')return;const w=page.width,h=page.height,step=kind==='lined'?handwritingPaperStep(page):62;ctx.save();const line=getComputedStyle(document.documentElement).getPropertyValue('--line').trim()||'#d8d8d8';ctx.strokeStyle=line;ctx.globalAlpha=.55;ctx.lineWidth=1;if(kind==='grid'){for(let x=step;x<w;x+=step){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}}for(let y=step;y<h;y+=step){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}ctx.restore();
}
function hwStrokeLength(pts){let n=0;for(let i=1;i<pts.length;i++)n+=Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y);return n}
function hwPointLineDistance(p,a,b){return pointToSegmentDistance(p.x,p.y,a.x,a.y,b.x,b.y)}
function hwBounds(pts){let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of pts){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}return {minX,minY,maxX,maxY,w:maxX-minX,h:maxY-minY,diag:Math.hypot(maxX-minX,maxY-minY)}}
function hwRdp(points,epsilon){
  if(points.length<3)return points.slice();const first=points[0],last=points[points.length-1];let max=0,idx=0;for(let i=1;i<points.length-1;i++){const d=hwPointLineDistance(points[i],first,last);if(d>max){max=d;idx=i}}
  if(max>epsilon){const a=hwRdp(points.slice(0,idx+1),epsilon),b=hwRdp(points.slice(idx),epsilon);return a.slice(0,-1).concat(b)}return [first,last];
}
function hwClosedVertices(pts,epsilon){
  if(pts.length<6)return [];let far=1,max=0;for(let i=1;i<pts.length;i++){const d=Math.hypot(pts[i].x-pts[0].x,pts[i].y-pts[0].y);if(d>max){max=d;far=i}}const a=hwRdp(pts.slice(0,far+1),epsilon),b=hwRdp(pts.slice(far).concat([pts[0]]),epsilon),raw=a.slice(0,-1).concat(b.slice(0,-1));const out=[];for(const p of raw){if(!out.length||Math.hypot(p.x-out[out.length-1].x,p.y-out[out.length-1].y)>epsilon*.7)out.push(p)}if(out.length>2&&Math.hypot(out[0].x-out[out.length-1].x,out[0].y-out[out.length-1].y)<epsilon)out.pop();return out;
}
function hwAngleOkay(a,b,c,minDeg,maxDeg){const ux=a.x-b.x,uy=a.y-b.y,vx=c.x-b.x,vy=c.y-b.y,den=Math.max(1e-6,Math.hypot(ux,uy)*Math.hypot(vx,vy)),deg=Math.acos(clamp((ux*vx+uy*vy)/den,-1,1))*180/Math.PI;return deg>=minDeg&&deg<=maxDeg}
function hwShapeCandidate(stroke){
  const pts=stroke?.points||[];if(pts.length<4)return null;const b=hwBounds(pts),length=hwStrokeLength(pts),start=pts[0],end=pts[pts.length-1],chord=Math.hypot(end.x-start.x,end.y-start.y);if(length<70)return null;
  let maxDev=0;for(const p of pts)maxDev=Math.max(maxDev,hwPointLineDistance(p,start,end));if(chord>65&&length/chord<1.16&&maxDev/chord<.06)return {type:'line',points:[{...start},{...end}]};
  if(stroke.tool==='highlighter'||b.diag<70)return null;const closed=Math.hypot(end.x-start.x,end.y-start.y)<Math.max(32,b.diag*.24);if(!closed)return null;
  const verts=hwClosedVertices(pts,Math.max(10,b.diag*.045));
  if(verts.length===3&&verts.every((v,i)=>hwAngleOkay(verts[(i+2)%3],v,verts[(i+1)%3],25,130))){const poly=verts.map(v=>({...v}));poly.push({...poly[0]});return {type:'triangle',points:poly}}
  if(verts.length===4){let ok=true;for(let i=0;i<4;i++)ok=ok&&hwAngleOkay(verts[(i+3)%4],verts[i],verts[(i+1)%4],62,118);if(ok){const poly=verts.map(v=>({...v}));poly.push({...poly[0]});return {type:'rectangle',points:poly}}}
  if(b.w>55&&b.h>55){const cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,rx=b.w/2,ry=b.h/2;let err=0;const bins=new Set();for(const p of pts){const nx=(p.x-cx)/Math.max(1,rx),ny=(p.y-cy)/Math.max(1,ry),r=Math.hypot(nx,ny);err+=Math.abs(r-1);let a=Math.atan2(ny,nx);if(a<0)a+=Math.PI*2;bins.add(Math.floor(a/(Math.PI/4)))}err/=pts.length;if(err<.18&&bins.size>=7){const out=[];for(let i=0;i<=64;i++){const a=i/64*Math.PI*2;out.push({x:cx+Math.cos(a)*rx,y:cy+Math.sin(a)*ry,p:.5})}return {type:'ellipse',points:out}}}
  return null;
}
function clearHwShapeAssist(render=false){if(!handwritingEditor)return;clearTimeout(handwritingEditor.shapeTimer);handwritingEditor.shapeTimer=null;handwritingEditor.shapePreview=null;if(render)renderHwCanvas()}
function scheduleHwShapeAssist(){
  if(settings.hwShapeAssist===false)return;
  if(!handwritingEditor?.activeStroke||handwritingEditor.tool==='eraser')return;clearTimeout(handwritingEditor.shapeTimer);handwritingEditor.shapePreview=null;const id=handwritingEditor.activeStroke.stroke.id;handwritingEditor.shapeTimer=setTimeout(()=>{if(!handwritingEditor?.activeStroke||handwritingEditor.activeStroke.stroke.id!==id)return;const cand=hwShapeCandidate(handwritingEditor.activeStroke.stroke);if(cand){handwritingEditor.shapePreview={strokeId:id,...cand};renderHwCanvas()}},HW_SHAPE_HOLD_MS);
}
function renderHwCanvas(resetScroll=false){
  if(!resetScroll&&(handwritingEditor?.activeStroke||handwritingEditor?.eraserGesture||handwritingEditor?.lasso)){if(hwRenderFrame)return;hwRenderFrame=requestAnimationFrame(()=>{hwRenderFrame=0;renderHwCanvasImmediate(false,true)});return}renderHwCanvasImmediate(resetScroll,false);
}
let hwRenderFrame=0;
function renderHwCanvasImmediate(resetScroll=false,fast=false){
  if(!handwritingEditor)return;const canvas=$('#hwCanvas'),vp=$('#hwCanvasViewport'),page=handwritingPage();if(!canvas||!vp||!page)return;
  const oldLeft=vp.scrollLeft,oldTop=vp.scrollTop,base=Math.max(1,hwBaseCanvasCssWidth());const cssW=base*handwritingEditor.scale,cssH=cssW*(page.height/page.width),resolution=Math.max(.5,Math.min(2.5,Math.sqrt(4000000/(page.width*page.height)),Math.max(1,cssW*(window.devicePixelRatio||1)/page.width))),pw=Math.round(page.width*resolution),ph=Math.round(page.height*resolution);if(canvas.width!==pw)canvas.width=pw;if(canvas.height!==ph)canvas.height=ph;canvas.style.width=cssW+'px';canvas.style.height=cssH+'px';canvas.style.color='var(--text)';
  const ctx=canvas.getContext('2d');ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);ctx.setTransform(canvas.width/page.width,0,0,canvas.height/page.height,0,0);drawHwPaper(ctx,page);const preview=handwritingEditor.shapePreview;for(const stroke of page.strokes||[])drawHwStroke(ctx,stroke,preview?.strokeId===stroke.id ? .22 : 1);if(preview&&handwritingEditor.activeStroke){const st={...handwritingEditor.activeStroke.stroke,points:preview.points,shapeType:preview.type};drawHwStroke(ctx,st,.68)}
  if(handwritingEditor.eraserCursor&&handwritingEditor.tool==='eraser'&&handwritingEditor.eraserMode==='area'){const c=handwritingEditor.eraserCursor,r=hwPtToPageUnits(handwritingEditor.eraserSizePt,page)/2;ctx.save();ctx.strokeStyle=getComputedStyle(document.documentElement).getPropertyValue('--muted').trim()||'#777';ctx.globalAlpha=.75;ctx.lineWidth=Math.max(1,hwPtToPageUnits(.7,page));ctx.setLineDash([Math.max(3,r*.18),Math.max(3,r*.13)]);ctx.beginPath();ctx.arc(c.x,c.y,r,0,Math.PI*2);ctx.stroke();ctx.restore()}
  drawHwLasso(ctx,page);if(resetScroll){vp.scrollLeft=Math.max(0,(cssW-vp.clientWidth)/2);vp.scrollTop=0}else{vp.scrollLeft=oldLeft;vp.scrollTop=oldTop}if(!fast){updateHwPageControls();updateHwLassoControls()}
}
function updateHwPageControls(){
  if(!handwritingEditor)return;const n=handwritingEditor.note.pages.length,i=handwritingEditor.pageIndex;$('#hwPageLabel').textContent=`${i+1} / ${n}`;$('#hwPrevPageBtn').disabled=i<=0;$('#hwNextPageBtn').disabled=i>=n-1;renderHwToolOptions();updateHwGestureUi();
}
function switchHwPage(delta){
  if(!handwritingEditor||handwritingEditor.activeStroke||handwritingEditor.eraserGesture)return;clearHwShapeAssist();const ni=clamp(handwritingEditor.pageIndex+delta,0,handwritingEditor.note.pages.length-1);if(ni===handwritingEditor.pageIndex)return;handwritingEditor.lasso=null;handwritingEditor.selection=[];handwritingEditor.pageIndex=ni;handwritingEditor.scale=1;renderHwCanvas(true);
}
function addHwPage(){
  if(!handwritingEditor||handwritingEditor.activeStroke||handwritingEditor.eraserGesture)return;const prev=handwritingPage(),next=newHandwritingPage();next.paper=prev?.paper||'plain';next.lineDensity=prev?.lineDensity||'normal';handwritingEditor.lasso=null;handwritingEditor.selection=[];handwritingEditor.note.pages.push(next);handwritingEditor.pageIndex=handwritingEditor.note.pages.length-1;handwritingEditor.scale=1;renderHwCanvas(true);scheduleHandwritingSave();
}
function cloneHwStrokes(strokes){return JSON.parse(JSON.stringify(strokes||[]))}
function pushHwAction(action){if(!handwritingEditor)return;handwritingEditor.undo.push(action);if(handwritingEditor.undo.length>120)handwritingEditor.undo.shift();handwritingEditor.redo=[]}
function undoHw(){
  if(!handwritingEditor)return;clearHwShapeAssist();const action=handwritingEditor.undo.pop();if(!action)return;const page=handwritingEditor.note.pages[action.pageIndex];if(!page)return;handwritingEditor.lasso=null;handwritingEditor.selection=[];handwritingEditor.pageIndex=action.pageIndex;handwritingEditor.scale=1;
  if(action.type==='add'){const idx=page.strokes.findIndex(s=>s.id===action.stroke.id);if(idx>=0)page.strokes.splice(idx,1)}else if(action.type==='erase'){page.strokes.splice(clamp(action.index,0,page.strokes.length),0,action.stroke)}else if(action.type==='replace')page.strokes=cloneHwStrokes(action.before);
  handwritingEditor.redo.push(action);renderHwCanvas();scheduleHandwritingSave();
}
function redoHw(){
  if(!handwritingEditor)return;clearHwShapeAssist();const action=handwritingEditor.redo.pop();if(!action)return;const page=handwritingEditor.note.pages[action.pageIndex];if(!page)return;handwritingEditor.lasso=null;handwritingEditor.selection=[];handwritingEditor.pageIndex=action.pageIndex;handwritingEditor.scale=1;
  if(action.type==='add')page.strokes.push(action.stroke);else if(action.type==='erase'){const idx=page.strokes.findIndex(s=>s.id===action.stroke.id);if(idx>=0)page.strokes.splice(idx,1)}else if(action.type==='replace')page.strokes=cloneHwStrokes(action.after);
  handwritingEditor.undo.push(action);renderHwCanvas();scheduleHandwritingSave();
}
function pointToSegmentDistance(px,py,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay;if(!dx&&!dy)return Math.hypot(px-ax,py-ay);const t=clamp(((px-ax)*dx+(py-ay)*dy)/(dx*dx+dy*dy),0,1);return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
}
function eraseHwStrokeAt(x,y){
  if(!handwritingEditor)return false;const page=handwritingPage(),radius=hwPtToPageUnits(12,page)/2;for(let i=(page.strokes||[]).length-1;i>=0;i--){const st=page.strokes[i],pts=st.points||[];let hit=false;for(let j=0;j<pts.length;j++){if(Math.hypot(x-pts[j].x,y-pts[j].y)<=radius){hit=true;break}if(j&&pointToSegmentDistance(x,y,pts[j-1].x,pts[j-1].y,pts[j].x,pts[j].y)<=radius){hit=true;break}}if(hit){const [removed]=page.strokes.splice(i,1);pushHwAction({type:'erase',stroke:removed,index:i,pageIndex:handwritingEditor.pageIndex});return true}}return false;
}
function splitStrokeByAreaEraser(stroke,x,y,radius){
 const pts=stroke.points||[];if(!pts.length)return [];const r=radius+hwToolStyle(stroke).width*.5;
 const inside=p=>Math.hypot(p.x-x,p.y-y)<r; if(pts.length===1)return inside(pts[0])?[]:[stroke];
 let changed=false,groups=[],cur=[];const add=p=>{if(!cur.length||Math.hypot(p.x-cur.at(-1).x,p.y-cur.at(-1).y)>1e-6)cur.push(p)};const flush=()=>{if(cur.length)groups.push(cur);cur=[]};
 const lerp=(a,b,t)=>{const p={...a};for(const k of ['x','y','p','tx','ty','t'])if(Number.isFinite(a[k])&&Number.isFinite(b[k]))p[k]=a[k]+(b[k]-a[k])*t;return p};
 for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,A=dx*dx+dy*dy,B=2*((a.x-x)*dx+(a.y-y)*dy),C=(a.x-x)**2+(a.y-y)**2-r*r,D=B*B-4*A*C;let cuts=[0,1];if(A&&D>0){for(const t of [(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)])if(t>0&&t<1)cuts.push(t)}cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++){const l=cuts[j-1],h=cuts[j];if(inside(lerp(a,b,(l+h)/2))){changed=true;flush()}else{add(lerp(a,b,l));add(lerp(a,b,h))}}}flush();if(!changed)return [stroke];return groups.map((points,i)=>({...stroke,id:i?nowId():stroke.id,points,shapeType:null}));
}
function eraseHwAreaAt(x,y){
  if(!handwritingEditor)return false;const page=handwritingPage(),radius=hwPtToPageUnits(handwritingEditor.eraserSizePt,page)/2,before=page.strokes||[],after=[];let changed=false;for(const st of before){const parts=splitStrokeByAreaEraser(st,x,y,radius);if(parts.length!==1||parts[0]!==st)changed=true;after.push(...parts)}if(changed)page.strokes=after;return changed;
}
function hwPointFromEvent(e){if(!$('#hwInkOptions').classList.contains('hidden'))$('#hwInkDiag').textContent=`${e.pointerType||'unknown'} · 필압 ${Number(e.pressure||0).toFixed(2)} · 기울기 ${e.tiltX||0}° / ${e.tiltY||0}°`;const canvas=$('#hwCanvas'),page=handwritingPage(),r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)/Math.max(1,r.width)*page.width,0,page.width),y:clamp((e.clientY-r.top)/Math.max(1,r.height)*page.height,0,page.height),p:e.pointerType==='pen'&&Number.isFinite(e.pressure)?clamp(e.pressure,0,1):.5,tx:Number.isFinite(e.tiltX)?e.tiltX:0,ty:Number.isFinite(e.tiltY)?e.tiltY:0,t:Number.isFinite(e.timeStamp)?e.timeStamp:0}}
function distance2(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
function midpoint2(a,b){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2}}
function cancelHwActiveForGesture(){
  if(!handwritingEditor)return;clearHwShapeAssist();if(handwritingEditor.lasso){if(handwritingEditor.lasso.before)handwritingPage().strokes=handwritingEditor.lasso.before;handwritingEditor.lasso=null;handwritingEditor.selection=[]}if(handwritingEditor.activeStroke&&handwritingEditor.activeStroke.pointerType==='touch'){const pg=handwritingPage(),idx=pg.strokes.findIndex(s=>s.id===handwritingEditor.activeStroke.stroke.id);if(idx>=0)pg.strokes.splice(idx,1);handwritingEditor.activeStroke=null}
  if(handwritingEditor.eraserGesture){const pg=handwritingEditor.note.pages[handwritingEditor.eraserGesture.pageIndex];if(pg)pg.strokes=cloneHwStrokes(handwritingEditor.eraserGesture.before);handwritingEditor.eraserGesture=null}handwritingEditor.eraserCursor=null;
}
function beginHwPageSwipeCandidate(e){
  if(!handwritingEditor||e.pointerType!=='touch'||settings.handwritingPageSwipe===false||handwritingEditor.scale>1.04)return;
  // 손가락 필기 모드에서는 한 손가락 획과 충돌하므로 페이지 스와이프를 만들지 않는다.
  if(handwritingEditor.navLocked&&settings.fingerDrawing)return;
  handwritingEditor.pageSwipe={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,startTime:performance.now(),startScale:handwritingEditor.scale,cancelled:false};
}
function cancelHwPageSwipe(){if(handwritingEditor)handwritingEditor.pageSwipe=null}
function finishHwPageSwipe(e){
  const g=handwritingEditor?.pageSwipe;if(!g||g.pointerId!==e.pointerId){return false}handwritingEditor.pageSwipe=null;
  if(g.cancelled||e.type==='pointercancel'||g.startScale>1.04||handwritingEditor.scale>1.04)return false;
  const dx=e.clientX-g.startX,dy=e.clientY-g.startY,dt=performance.now()-g.startTime,need=Math.min(110,Math.max(72,($('#hwCanvasViewport')?.clientWidth||360)*.20));
  if(dt>900||Math.abs(dx)<need||Math.abs(dx)<Math.abs(dy)*1.45)return false;
  const delta=dx<0?1:-1,target=handwritingEditor.pageIndex+delta;
  if(target<0||target>=handwritingEditor.note.pages.length)return false;
  switchHwPage(delta);return true;
}
function beginHwPointer(e){
  if(!handwritingEditor||handwritingEditor.closing)return;const canvas=$('#hwCanvas'),vp=$('#hwCanvasViewport');
  if(e.pointerType==='pen')handwritingEditor.lastPenAt=performance.now();
  if(e.pointerType==='touch'&&performance.now()-(handwritingEditor.lastPenAt??-10000)<350){e.preventDefault();return}
  if(e.pointerType==='touch'&&(handwritingEditor.activeStroke?.pointerType==='pen'||[...handwritingEditor.pointers.values()].some(p=>p.type==='pen'))){e.preventDefault();return}
  beginHwPageSwipeCandidate(e);
  if(e.pointerType==='pen'&&[...handwritingEditor.pointers.values()].some(p=>p.type==='touch')){handwritingEditor.pointers.clear();handwritingEditor.pendingStroke=null;handwritingEditor.pendingEraser=null;handwritingEditor.pan=null;handwritingEditor.gesture=null;cancelHwPageSwipe();cancelHwActiveForGesture()}
  try{canvas.setPointerCapture(e.pointerId)}catch{};handwritingEditor.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});
  if(handwritingEditor.pointers.size>=2){cancelHwPageSwipe();cancelHwActiveForGesture();handwritingEditor.pendingStroke=null;handwritingEditor.pendingEraser=null;handwritingEditor.pan=null;const pts=[...handwritingEditor.pointers.values()].slice(0,2),mid=midpoint2(pts[0],pts[1]),vpr=vp.getBoundingClientRect(),relX=mid.x-vpr.left,relY=mid.y-vpr.top;handwritingEditor.gesture={distance:Math.max(1,distance2(pts[0],pts[1])),scale:handwritingEditor.scale,anchorX:(vp.scrollLeft+relX-canvas.offsetLeft)/Math.max(.001,handwritingEditor.scale),anchorY:(vp.scrollTop+relY-canvas.offsetTop)/Math.max(.001,handwritingEditor.scale)};renderHwCanvas();e.preventDefault();return}
  if(e.pointerType==='touch'&&!handwritingEditor.navLocked){handwritingEditor.pan={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY,scrollLeft:vp.scrollLeft,scrollTop:vp.scrollTop};e.preventDefault();return}
  const touchCanDraw=e.pointerType!=='touch'||!!settings.fingerDrawing;if(!touchCanDraw){e.preventDefault();return}
  if(handwritingEditor.tool==='lasso'){beginHwLasso(e);e.preventDefault();return}
  if(handwritingEditor.tool==='eraser'){
    const p=hwPointFromEvent(e);handwritingEditor.eraserCursor=p;if(handwritingEditor.eraserMode==='area'){handwritingEditor.eraserGesture={pointerId:e.pointerId,pageIndex:handwritingEditor.pageIndex,before:cloneHwStrokes(handwritingPage().strokes),changed:false};if(eraseHwAreaAt(p.x,p.y))handwritingEditor.eraserGesture.changed=true;renderHwCanvas()}else if(e.pointerType!=='touch'||settings.fingerDrawing){if(eraseHwStrokeAt(p.x,p.y)){renderHwCanvas();scheduleHandwritingSave()}}else handwritingEditor.pendingEraser={pointerId:e.pointerId,startX:e.clientX,startY:e.clientY};e.preventDefault();return;
  }
  handwritingEditor.pendingStroke={pointerId:e.pointerId,pointerType:e.pointerType,startX:e.clientX,startY:e.clientY};startHwStroke(e);e.preventDefault();
}
function startHwStroke(e){
  if(!handwritingEditor||handwritingEditor.activeStroke)return;const p=hwPointFromEvent(e),tool=handwritingEditor.tool,pt=handwritingEditor.widthPt||HW_TOOL_DEFAULT_PT[tool]||1.5,stroke={id:'s_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,6),tool,color:handwritingEditor.color,widthPt:pt,width:hwLogicalWidthForPt(pt,tool),inkVersion:2,ink:hwInkSettings(tool),points:[p]};handwritingPage().strokes.push(stroke);handwritingEditor.activeStroke={pointerId:e.pointerId,pointerType:e.pointerType,stroke};handwritingEditor.pendingStroke=null;scheduleHwShapeAssist();renderHwCanvas();
}
function appendHwStrokeEvents(e){
  const a=handwritingEditor?.activeStroke;if(!a||a.pointerId!==e.pointerId)return false;const evs=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[e],pts=a.stroke.points;let added=false;for(const ev of evs.length?evs:[e]){const p=hwPointFromEvent(ev),last=pts[pts.length-1];if(!last||Math.hypot(p.x-last.x,p.y-last.y)>.65||Math.abs(p.p-last.p)>.035){pts.push(p);added=true}}if(added){scheduleHwShapeAssist();renderHwCanvas()}return added;
}
function moveHwPointer(e){
  if(!handwritingEditor||!handwritingEditor.pointers.has(e.pointerId))return;if(e.pointerType==='pen')handwritingEditor.lastPenAt=performance.now();handwritingEditor.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,type:e.pointerType});const vp=$('#hwCanvasViewport'),canvas=$('#hwCanvas');
  const ps=handwritingEditor.pageSwipe;if(ps?.pointerId===e.pointerId){const dx=e.clientX-ps.startX,dy=e.clientY-ps.startY;if(handwritingEditor.scale>1.04||Math.abs(dy)>Math.max(90,Math.abs(dx)*1.15))ps.cancelled=true}
  if(handwritingEditor.pointers.size>=2&&handwritingEditor.gesture){const pts=[...handwritingEditor.pointers.values()].slice(0,2),g=handwritingEditor.gesture,dist=Math.max(1,distance2(pts[0],pts[1])),mid=midpoint2(pts[0],pts[1]),next=clamp(g.scale*(dist/g.distance),1,4),vpr=vp.getBoundingClientRect(),relX=mid.x-vpr.left,relY=mid.y-vpr.top;handwritingEditor.scale=next;renderHwCanvas();vp.scrollLeft=Math.max(0,canvas.offsetLeft+g.anchorX*next-relX);vp.scrollTop=Math.max(0,canvas.offsetTop+g.anchorY*next-relY);e.preventDefault();return}
  const pan=handwritingEditor.pan;if(pan?.pointerId===e.pointerId){vp.scrollLeft=Math.max(0,pan.scrollLeft-(e.clientX-pan.startX));vp.scrollTop=Math.max(0,pan.scrollTop-(e.clientY-pan.startY));e.preventDefault();return}
  if(e.pointerType==='touch'&&(!handwritingEditor.navLocked||!settings.fingerDrawing)){e.preventDefault();return}
  if(handwritingEditor.tool==='lasso'){moveHwLasso(e);e.preventDefault();return}
  if(handwritingEditor.tool==='eraser'){
    const evs=typeof e.getCoalescedEvents==='function'?e.getCoalescedEvents():[e];let changed=false;for(const ev of evs.length?evs:[e]){const p=hwPointFromEvent(ev);handwritingEditor.eraserCursor=p;if(handwritingEditor.eraserMode==='area'){if(eraseHwAreaAt(p.x,p.y)){changed=true;if(handwritingEditor.eraserGesture)handwritingEditor.eraserGesture.changed=true}}else{const pe=handwritingEditor.pendingEraser;if(e.pointerType!=='touch'||settings.fingerDrawing||(pe?.pointerId===e.pointerId&&Math.hypot(e.clientX-pe.startX,e.clientY-pe.startY)>2.5)){if(eraseHwStrokeAt(p.x,p.y))changed=true}}}renderHwCanvas();if(changed&&handwritingEditor.eraserMode==='stroke')scheduleHandwritingSave();e.preventDefault();return;
  }
  if(!handwritingEditor.activeStroke&&handwritingEditor.pendingStroke?.pointerId===e.pointerId){const q=handwritingEditor.pendingStroke;if(Math.hypot(e.clientX-q.startX,e.clientY-q.startY)>2.5)startHwStroke(e)}if(handwritingEditor.activeStroke?.pointerId===e.pointerId)appendHwStrokeEvents(e);e.preventDefault();
}
function endHwPointer(e){
  if(!handwritingEditor||!handwritingEditor.pointers.has(e.pointerId))return;if(handwritingEditor.tool==='lasso')endHwLasso(e);const a=handwritingEditor.activeStroke;if(a?.pointerId===e.pointerId){if(e.type==='pointerup'){const p=hwPointFromEvent(e),last=a.stroke.points.at(-1);if(Math.hypot(p.x-last.x,p.y-last.y)>.05){p.p=last.p;a.stroke.points.push(p)}}const preview=handwritingEditor.shapePreview;if(e.type!=='pointercancel'&&preview?.strokeId===a.stroke.id){a.stroke.points=preview.points.map(p=>({...p}));a.stroke.shapeType=preview.type}clearHwShapeAssist();pushHwAction({type:'add',stroke:a.stroke,pageIndex:handwritingEditor.pageIndex});handwritingEditor.activeStroke=null;renderHwCanvas();scheduleHandwritingSave()}
  if(handwritingEditor.eraserGesture?.pointerId===e.pointerId){const g=handwritingEditor.eraserGesture,page=handwritingEditor.note.pages[g.pageIndex];if(e.type==='pointercancel'){if(page)page.strokes=cloneHwStrokes(g.before)}else if(g.changed&&page){pushHwAction({type:'replace',before:g.before,after:cloneHwStrokes(page.strokes),pageIndex:g.pageIndex});scheduleHandwritingSave()}handwritingEditor.eraserGesture=null;handwritingEditor.eraserCursor=null;renderHwCanvas()}
  const pageSwiped=finishHwPageSwipe(e);if(handwritingEditor.pan?.pointerId===e.pointerId)handwritingEditor.pan=null;handwritingEditor.pendingStroke=null;handwritingEditor.pendingEraser=null;handwritingEditor.pointers.delete(e.pointerId);if(handwritingEditor.pointers.size<2)handwritingEditor.gesture=null;if(e.pointerType==='pen')handwritingEditor.lastPenAt=performance.now();if(pageSwiped)updateHwGestureUi();e.preventDefault();
}
async function openHandwritingEditor(noteId=null,loc=null){
  flushEditors();const target=noteId?noteMap.get(noteId):null;const base=target||loc||visibleLocation||current;if(!base)return;
  const existingArt=document.querySelector(`#verse-${cssEscape(base.book)}-${+base.chapter}-${+base.verse}`),existingPanel=existingArt?.querySelector('.verse-panel');
  handwritingReturnState={scrollY:window.scrollY,book:base.book,chapter:+base.chapter,verse:+base.verse,panelWasOpen:!!existingPanel&&!existingPanel.classList.contains('hidden'),showAfter:!target};
  let note=target;
  if(!note){const ns=notesForVerse(base.book,+base.chapter,+base.verse);note={id:nowId(),type:'handwriting',book:base.book,chapter:+base.chapter,verse:+base.verse,order:ns.length?Math.max(...ns.map(x=>x.order??0))+1:0,createdAt:Date.now(),pages:[],refs:[],draft:true};notes.push(note);noteMap.set(note.id,note);rebuildNoteMaps()}
  normalizeHandwritingNote(note);
  handwritingEditor={note,pageIndex:0,tool:'pen',widthPt:HW_TOOL_DEFAULT_PT.pen,toolWidths:{...HW_TOOL_DEFAULT_PT},color:'auto',scale:1,navLocked:!!settings.fingerDrawing,eraserMode:'stroke',eraserSizePt:18,eraserGesture:null,eraserCursor:null,shapeTimer:null,shapePreview:null,pan:null,undo:[],redo:[],pointers:new Map(),activeStroke:null,pendingStroke:null,pendingEraser:null,gesture:null,pageSwipe:null,originalRefs:uniqueRefs(note.refs||[]).map(r=>({...r})),lastSavedRefs:uniqueRefs(note.refs||[]).map(r=>({...r}))};
  const vr=verseRecord(note.book,note.chapter,note.verse);$('#hwRefLabel').textContent=`${note.book} ${note.chapter}:${note.verse}`;$('#hwVerseAddress').textContent=`${note.book} ${note.chapter}:${note.verse}`;$('#hwVerseText').textContent=vr?.text||'';$('#hwSaveState').textContent='자동 저장';$('#hwSaveState').classList.remove('saving');
  populateHwRefBook();$('#hwRefBook').value=note.book;fillHwRefChapter(note.chapter);$('#hwRefChapter').value=String(note.chapter);fillHwRefVerse(note.verse);$('#hwRefVerse').value=String(note.verse);renderHwEditRefs();setHwTool('pen');renderHwToolOptions();updateHwGestureUi();closeHwPalette();
  $('#handwritingModal').classList.remove('hidden');document.documentElement.classList.add('handwriting-open');
  requestAnimationFrame(()=>{if(!note.pages.length)note.pages=[newHandwritingPage()];if(note.pages.length===1&&!note.pages[0].strokes.length&&note.draft)note.pages[0]=newHandwritingPage();renderHwCanvas(true)});
}
async function closeHandwritingEditor(){
  if(!handwritingEditor||handwritingEditor.closing)return;if(handwritingEditor.activeStroke||handwritingEditor.eraserGesture||handwritingEditor.lasso)return;handwritingEditor.closing=true;const note=handwritingEditor.note,oldRefs=uniqueRefs(handwritingEditor.originalRefs||handwritingEditor.lastSavedRefs||[]).map(r=>({...r}));clearTimeout(handwritingSaveTimer);handwritingSaveTimer=null;trimBlankHandwritingPages(note);
  if(handwritingNoteHasInk(note)){try{await saveHandwritingNow(true)}catch(e){handwritingEditor.closing=false;hwSaveFailed(e);return}}else{try{await idbDelete('notes',note.id)}catch(e){handwritingEditor.closing=false;hwSaveFailed(e);return}notes=notes.filter(n=>n.id!==note.id);noteMap.delete(note.id);cleanupNoteOrderOverride(note.book,note.chapter,note.verse);rebuildNoteMaps();persistSettings();scheduleSafetyBackup()}
  const newRefs=handwritingNoteHasInk(note)?uniqueRefs(note.refs||[]):[],loc={book:note.book,chapter:note.chapter,verse:note.verse},returnState=handwritingReturnState;clearHwShapeAssist();handwritingEditor=null;closeHwPalette();closeHwEraserMenu();$('#handwritingModal').classList.add('hidden');document.documentElement.classList.remove('handwriting-open');
  rebuildNoteMaps();updateVerseSummary(loc.book,loc.chapter,loc.verse,true);for(const rr of uniqueRefs([...oldRefs,...newRefs]))updateVerseSummary(rr.book,rr.chapter,rr.verse,true);
  const art=document.querySelector(`#verse-${cssEscape(loc.book)}-${loc.chapter}-${loc.verse}`),summary=art?.querySelector('.summary-row');if(art&&summary&&handwritingNoteHasInk(note)&&(returnState?.panelWasOpen||returnState?.showAfter)){toggleVersePanel(art,summary,true);const panel=art.querySelector('.verse-panel');if(panel)refreshPanel(panel,loc.book,loc.chapter,loc.verse)}else{const panel=art?.querySelector('.verse-panel');if(panel&&!panel.classList.contains('hidden'))refreshPanel(panel,loc.book,loc.chapter,loc.verse)}
  requestAnimationFrame(()=>{if(returnState)window.scrollTo({top:returnState.scrollY,left:0,behavior:'auto'});handwritingReturnState=null;syncVisibleLocation()});
}
window.handleAndroidBack=function(){if(handwritingEditor){closeHandwritingEditor();return true}if(!$('#topMenu')?.classList.contains('hidden')){hideTopMenu();return true}return false};
function bindHandwritingEvents(){
  $('#hwBackBtn').onclick=closeHandwritingEditor;$('#hwNavLockBtn').onclick=toggleHwNavLock;$$('.hw-tool-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();setHwTool(b.dataset.hwTool)});$('#hwUndoBtn').onclick=undoHw;$('#hwRedoBtn').onclick=redoHw;
  const widthChange=e=>setHwWidthPt(e.target.value);$('#hwWidthRange').oninput=widthChange;$('#hwWidthInput').oninput=widthChange;$('#hwWidthInput').onchange=widthChange;
  $$('.hw-eraser-mode-btn').forEach(b=>b.onclick=e=>{e.stopPropagation();setHwEraserMode(b.dataset.eraserMode)});
  $('#hwCustomColor').oninput=e=>{if(!handwritingEditor)return;handwritingEditor.color=e.target.value;renderHwToolOptions()};$('#hwPaletteBtn').onclick=e=>{e.stopPropagation();toggleHwPalette()};if($('#hwPaperSelect'))$('#hwPaperSelect').onchange=e=>setHwPaper(e.target.value);if($('#hwLineDensitySelect'))$('#hwLineDensitySelect').onchange=e=>setHwLineDensity(e.target.value);
  $('#hwRefBook').onchange=()=>fillHwRefChapter(1);$('#hwRefChapter').onchange=()=>fillHwRefVerse(1);$('#hwAddRefBtn').onclick=addHwReference;$('#hwPrevPageBtn').onclick=()=>switchHwPage(-1);$('#hwNextPageBtn').onclick=()=>switchHwPage(1);$('#hwAddPageBtn').onclick=addHwPage;
  const canvas=$('#hwCanvas');canvas.addEventListener('pointerdown',beginHwPointer,{passive:false});canvas.addEventListener('pointermove',moveHwPointer,{passive:false});canvas.addEventListener('pointerup',endHwPointer,{passive:false});canvas.addEventListener('pointercancel',endHwPointer,{passive:false});canvas.addEventListener('lostpointercapture',endHwPointer,{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('resize',()=>{if(handwritingEditor)requestAnimationFrame(()=>renderHwCanvas())});document.addEventListener('click',e=>{if(!e.target.closest('.hw-color-toolbar'))closeHwPalette();if(!e.target.closest('#hwEraserMenu')&&!e.target.closest('[data-hw-tool="eraser"]'))closeHwEraserMenu()});
}

async function exportBackup(){
  flushEditors();if(pendingDelete)await commitPendingDelete();
  const payload=buildBackupPayload();const text=JSON.stringify(payload,null,2);const name=`성경노트_${new Date().toISOString().slice(0,10)}.json`;
  if(window.Android?.exportBackup){window.Android.exportBackup(text,name);return}
  const blob=new Blob([text],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function importBackup(){if(window.Android?.importBackup){window.Android.importBackup();return}$('#importFile').click()}
async function handleImportText(text){
  let p;try{p=JSON.parse(text)}catch{alert('백업 파일 형식이 올바르지 않습니다.');return}
  if(p.app!=='성경노트'||!Array.isArray(p.notes)){alert('성경노트 백업 파일이 아닙니다.');return}
  if(!confirm(`필기 ${p.notes.length}개를 불러옵니다. 현재 필기는 백업 내용으로 교체됩니다. 계속할까요?`))return;
  try{await replaceBackupAtomically(p)}catch(e){console.error(e);alert('복원 실패: 기존 필기는 유지되었습니다. '+e.message);return}
  passageGroups=Array.isArray(p.passageGroups)?p.passageGroups:[];
  Object.assign(settings,p.settings||{});persistSettings();applySettings();await loadNotes();saveSafetyBackupNow();renderChapter({targetVerse:current.verse});showSnackbar('백업을 불러왔습니다.','',null);
}
window.receiveBackupFromAndroid=txt=>handleImportText(txt);

function showBlocking(title,text){$('#blockingTitle').textContent=title;$('#blockingText').textContent=text||'';$('#blocking').classList.remove('hidden')}
function hideBlocking(){$('#blocking').classList.add('hidden')}

function bindEvents(){
  bindHandwritingEvents();bindInkSettings();
  ['pickerModal','groupModal','groupManagerModal'].forEach(id=>guardModalBackdropScroll($('#'+id)));
  $('#currentRefBtn').onclick=openPicker;
  $('#pickerCancel').onclick=closePicker;$('#pickerModal').addEventListener('click',e=>{if(e.target===$('#pickerModal'))closePicker()});
  $('#bookPicker').onchange=()=>{fillChapterPicker(1);scrollSelectIntoView($('#chapterPicker'));scrollSelectIntoView($('#versePicker'))};
  $('#chapterPicker').onchange=()=>{fillVersePicker(1);scrollSelectIntoView($('#versePicker'))};
  $('#versePicker').onchange=()=>{const b=$('#bookPicker').value,c=+$('#chapterPicker').value,v=+$('#versePicker').value;closePicker();navigateTo(b,c,v,{track:true})};
  const goDirect=()=>{const input=$('#pickerRefInput');const r=parseNavRef(input.value);if(!r){input.setCustomValidity('장절을 확인해 주세요.');input.reportValidity();setTimeout(()=>input.setCustomValidity(''),1200);return}input.value=canonicalRef(r);closePicker();navigateTo(r.book,r.chapter,r.verse,{track:true})};
  $('#pickerRefGo').onclick=goDirect;$('#pickerRefInput').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();goDirect()}});
  $('#prevHistoryBtn').onclick=()=>goJumpHistory(-1);$('#nextHistoryBtn').onclick=()=>goJumpHistory(1);$('#footerSearchBtn').onclick=showSearch;
  $('#settingsBtn').onclick=e=>{e.stopPropagation();if($('#topMenu')?.classList.contains('hidden'))showTopMenu(e.currentTarget);else hideTopMenu()};
  $('#backBtn').onclick=()=>{if(history.length>1)history.back();else if(currentView!=='reader')setView('reader',false)};
  window.addEventListener('popstate',e=>{const st=e.state;if(st?.view){current=st.current||current;visibleLocation=st.visibleLocation||current;setView(st.view,false);if(st.view==='reader'){const ro={...(st.renderOpts||{}),targetVerse:(st.renderOpts&&st.renderOpts.targetVerse)||current.verse};if(Number.isFinite(st.scrollY))ro.restoreScrollY=st.scrollY;renderChapter(ro)}}else{setView('reader',false);renderChapter({targetVerse:current.verse})}});
  $('#searchInput').addEventListener('input',doSearchDebounced);$$('.seg').forEach(b=>b.onclick=()=>{$$('.seg').forEach(x=>x.classList.remove('active'));b.classList.add('active');searchScope=b.dataset.scope;doSearch()});
  $('#bodyFontRange').oninput=e=>{settings.bodyFont=+e.target.value;applySettings();persistSettings()};$('#noteFontRange').oninput=e=>{settings.noteFont=+e.target.value;applySettings();persistSettings()};
  $('#groupTitleFontRange').oninput=e=>{settings.groupTitleFont=+e.target.value;applySettings();persistSettings()};$('#groupDisplayScaleRange').oninput=e=>{settings.groupDisplayScale=+e.target.value;applySettings();persistSettings()};
  $$('.theme-btn').forEach(b=>b.onclick=()=>{settings.theme=b.dataset.theme;applySettings();persistSettings()});
  $('#swipeWhileEditingToggle').onchange=e=>{settings.swipeWhileEditing=!!e.target.checked;persistSettings()};
  $('#fingerDrawingToggle').onchange=e=>{settings.fingerDrawing=!!e.target.checked;persistSettings();if(handwritingEditor)updateHwGestureUi()};
  $('#handwritingPageSwipeToggle').onchange=e=>{settings.handwritingPageSwipe=!!e.target.checked;persistSettings();if(handwritingEditor){cancelHwPageSwipe();updateHwGestureUi()}};
  const saveLineCount=(key,min,max)=>e=>{if(!settings.hwLineCounts||typeof settings.hwLineCounts!=='object')settings.hwLineCounts={dense:32,normal:24,wide:18};settings.hwLineCounts[key]=clamp(Math.round(+e.target.value||settings.hwLineCounts[key]),min,max);applySettings();persistSettings();if(handwritingEditor)renderHwCanvas()};$('#hwLinesDense').onchange=saveLineCount('dense',12,60);$('#hwLinesNormal').onchange=saveLineCount('normal',10,50);$('#hwLinesWide').onchange=saveLineCount('wide',8,40);
  $$('.note-sort-btn').forEach(b=>b.onclick=()=>{settings.noteSortMode=b.dataset.mode==='created'?'created':'type';applySettings();persistSettings();if(currentView==='reader')renderChapter({targetVerse:visibleLocation.verse})});
  $('#passageGroupsToggle').onchange=e=>{settings.passageGroupsVisible=!!e.target.checked;persistSettings();if(currentView==='reader')renderChapter({targetVerse:visibleLocation.verse})};
  $('#exportBtn').onclick=exportBackup;$('#importBtn').onclick=importBackup;$('#importFile').onchange=async e=>{const f=e.target.files[0];if(f)await handleImportText(await f.text());e.target.value=''};
  $('#reloadBibleBtn').onclick=async()=>{if(!confirm('APK에 내장된 본문을 다시 구조 검사합니다. 필기는 삭제되지 않습니다. 계속할까요?'))return;try{await ensureBible(true);renderChapter({targetVerse:current.verse});showSnackbar('내장 본문 검증이 완료되었습니다.','',null)}catch{}};
  $('#deleteNoteBtn').onclick=requestDeleteNote;
  $('#topMenuToggleNotes').onclick=toggleChapterPanels;$('#topMenuAddGroup').onclick=()=>openGroupEditor();$('#topMenuManageGroups').onclick=openGroupManager;$('#topMenuSettings').onclick=()=>{hideTopMenu();setView('settings')};
  $('#groupCancel').onclick=closeGroupEditor;$('#groupSaveBtn').onclick=saveGroupFromModal;$('#deleteGroupBtn').onclick=deleteEditingGroup;$('#groupModal').addEventListener('click',e=>{if(e.target===$('#groupModal'))closeGroupEditor()});
  $('#groupHueRange').oninput=e=>setGroupColorUI(hueToHex(e.target.value));$('#groupColorInput').oninput=e=>setGroupColorUI(e.target.value);
  $('#groupManagerClose').onclick=closeGroupManager;$('#groupManagerAdd').onclick=()=>{closeGroupManager();openGroupEditor()};$('#groupManagerModal').addEventListener('click',e=>{if(e.target===$('#groupManagerModal'))closeGroupManager()});
  document.addEventListener('click',e=>{if(!e.target.closest('#noteMenu')&&!e.target.closest('.note-menu-btn'))hideNoteMenu();if(!e.target.closest('#topMenu')&&!e.target.closest('#settingsBtn'))hideTopMenu();if(stickyGroupPreviewId&&!e.target.closest('#groupSticky')){stickyGroupPreviewId=null;updateGroupSticky()}});
  window.addEventListener('scroll',scheduleVisibleSync,{passive:true});
  $('#readerView').addEventListener('touchstart',beginReaderSwipe,{passive:true});$('#readerView').addEventListener('touchend',endReaderSwipe,{passive:true});$('#readerView').addEventListener('touchcancel',()=>{swipeStart=null},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){flushEditors();if(handwritingEditor&&handwritingNoteHasInk(handwritingEditor.note))saveHandwritingNow(true).catch(hwSaveFailed);setTimeout(saveSafetyBackupNow,450)}});window.addEventListener('beforeunload',()=>{flushEditors();if(handwritingEditor&&handwritingNoteHasInk(handwritingEditor.note))saveHandwritingNow(true).catch(hwSaveFailed);saveSafetyBackupNow()});
}

function hwSaveFailed(e){console.error(e);$('#hwSaveState').textContent='저장 실패 · 다시 시도';$('#hwSaveState').classList.remove('saving')}
async function replaceBackupAtomically(p){
 const ids=new Set();for(const n of p.notes){if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||!bookMeta(n.book)||!Number.isInteger(+n.chapter)||!Number.isInteger(+n.verse)||!validRef(n))throw Error('잘못된 필기 또는 중복 ID');ids.add(n.id);if(noteType(n)==='handwriting'&&(!Array.isArray(n.pages)||n.pages.some(pg=>!Array.isArray(pg.strokes)||pg.strokes.some(st=>!Array.isArray(st.points)||st.points.some(pt=>!Number.isFinite(pt.x)||!Number.isFinite(pt.y))))))throw Error('잘못된 손필기 데이터')}
 const groups=p.passageGroups??[];if(!Array.isArray(groups)||groups.some(g=>!validPassageGroup(g)))throw Error('잘못된 말씀 묶음');
 await new Promise((resolve,reject)=>{const tx=db.transaction(['notes','kv'],'readwrite'),ns=tx.objectStore('notes'),kv=tx.objectStore('kv'),old=ns.getAll(),oldGroups=kv.get('passageGroups');tx.oncomplete=resolve;tx.onabort=tx.onerror=()=>reject(tx.error||Error('저장소 오류'));oldGroups.onsuccess=()=>{try{kv.put({app:'성경노트',version:5,notes:old.result,passageGroups:oldGroups.result||[],settings:{...settings}},'beforeImportBackup');ns.clear();for(const n of p.notes)ns.put(n);kv.put(groups,'passageGroups')}catch(e){tx.abort()}}});
}
const HW_INK_DEFAULT={pressure:75,smooth:35,angle:45,opacity:100,taper:true};
function normalizeInkConfig(x){const v={...HW_INK_DEFAULT};for(const [k,a,b] of [['pressure',0,100],['smooth',0,100],['angle',0,180],['opacity',0,100]])if(Number.isFinite(x?.[k]))v[k]=clamp(x[k],a,b);if(typeof x?.taper==='boolean')v.taper=x.taper;return v}
function hwInkSettings(tool){return normalizeInkConfig(settings.hwInkProfiles?.[tool])}
function bindInkSettings(){for(let i=0;i<3;i++){const save=$('#hwFavSave'+i),load=$('#hwFavLoad'+i);save.onclick=()=>{const ed=handwritingEditor;if(!ed||['eraser','lasso'].includes(ed.tool))return;settings.hwFavorites??=[];settings.hwFavorites[i]={tool:ed.tool,color:ed.color,width:ed.widthPt,ink:hwInkSettings(ed.tool)};persistSettings();refreshInkControls()};load.onclick=()=>{const f=settings.hwFavorites?.[i];if(!f||!handwritingEditor)return;setHwTool(f.tool);handwritingEditor.color=f.color;setHwWidthPt(f.width);settings.hwInkProfiles??={};settings.hwInkProfiles[f.tool]={...f.ink};persistSettings();renderHwToolOptions();refreshInkControls()}}$('#hwLassoSmaller').onclick=()=>scaleHwSelection(.9);$('#hwLassoLarger').onclick=()=>scaleHwSelection(1.1);$('#hwLassoDelete').onclick=()=>deleteHwSelection();const panel=$('#hwInkOptions'),btn=$('#hwInkOptionsBtn');btn.onclick=()=>{panel.classList.toggle('hidden');refreshInkControls()};for(const key of ['pressure','smooth','angle','opacity','taper']){$('#hwInk_'+key).oninput=e=>{if(!handwritingEditor)return;const t=handwritingEditor.tool;if(['eraser','lasso'].includes(t))return;settings.hwInkProfiles??={};settings.hwInkProfiles[t]={...hwInkSettings(t),[key]:key==='taper'?e.target.checked:+e.target.value};persistSettings();refreshInkControls()}}$('#hwInk_shape').onchange=e=>{settings.hwShapeAssist=e.target.checked;clearHwShapeAssist();persistSettings()};$('#hwInk_finger').onchange=e=>{settings.fingerDrawing=e.target.checked;handwritingEditor.navLocked=e.target.checked;persistSettings();applySettings();updateHwGestureUi()}}
function refreshInkControls(){if(!handwritingEditor)return;for(let i=0;i<3;i++){$('#hwFavLoad'+i).disabled=!settings.hwFavorites?.[i]}const cfg=hwInkSettings(handwritingEditor.tool);for(const key of ['pressure','smooth','angle','opacity','taper']){const el=$('#hwInk_'+key);el.disabled=['eraser','lasso'].includes(handwritingEditor.tool);if(key==='taper')el.checked=!!cfg[key];else{el.value=cfg[key];$('#hwInkOut_'+key).textContent=cfg[key]}}$('#hwInk_shape').checked=settings.hwShapeAssist!==false;$('#hwInk_finger').checked=!!settings.fingerDrawing}
const hwGeoCache=new WeakMap();
function hwNewGeometry(st){const pts=st.points||[],cached=hwGeoCache.get(st);if(cached&&cached.pts===pts&&cached.n===pts.length&&cached.last===pts.at(-1)&&cached.shape===st.shapeType)return cached.g;const g=hwBuildGeometry(st);hwGeoCache.set(st,{pts,n:pts.length,last:pts.at(-1),shape:st.shapeType,g});return g}
function hwBuildGeometry(st){
 const src=st.points||[],cfg=normalizeInkConfig(st.ink),tool=st.tool||'pen',base=hwToolStyle(st).width,alpha=clamp(cfg.opacity/100,0,1)*(tool==='highlighter'?.28:tool==='pencil'?.65:1);if(!src.length)return {path:'',alpha};
 const pts=src.map((p,i)=>{if(!i||i===src.length-1||st.shapeType)return p;const k=clamp(cfg.smooth/100,0,.85)*.5;return {...p,x:p.x*(1-2*k)+(src[i-1].x+src[i+1].x)*k,y:p.y*(1-2*k)+(src[i-1].y+src[i+1].y)*k}});
 const rings=[],n=pts.length;for(let i=0;i<n;i++){const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dir=Math.atan2(b.y-a.y,b.x-a.x),pressure=Number.isFinite(p.p)?clamp(p.p,0,1):.5,sens=clamp(cfg.pressure/100,0,1),strength=tool==='brush'?1.55:tool==='fountain'?1.15:tool==='pencil'?.9:tool==='highlighter'?0:.5;let w=base*Math.max(.14,1+strength*sens*(pressure-.5)*1.7);if(cfg.taper&&n>4&&(tool==='brush'||tool==='fountain'))w*=.28+.72*Math.min(1,(i+1)/4,(n-i)/4);const tilt=clamp(Math.hypot(p.tx||0,p.ty||0)/75,0,1);if(tool==='pencil')w*=1+tilt*.9;const angle=cfg.angle*Math.PI/180+(tool==='pencil'&&tilt>.1?Math.atan2(p.ty||0,p.tx||0):0);const aspect=tool==='fountain'?.36:tool==='highlighter'?.27:tool==='pencil'?1-tilt*.5:1;const radius=w/2;let ring=[];for(let j=0;j<16;j++){const t=j*Math.PI/8,xx=tool==='highlighter'?Math.sign(Math.cos(t))*radius:Math.cos(t)*radius,yy=tool==='highlighter'?Math.sign(Math.sin(t))*radius*aspect:Math.sin(t)*radius*aspect;ring.push([p.x+xx*Math.cos(angle)-yy*Math.sin(angle),p.y+xx*Math.sin(angle)+yy*Math.cos(angle)])}rings.push(ring)}
 // union of nib stamps and connecting quads, one fill to avoid alpha overlap within a stroke
 const fmt=v=>Number(v.toFixed(2)),poly=arr=>'M'+arr.map(([x,y])=>fmt(x)+','+fmt(y)).join(' L')+'Z';let path='';for(let i=0;i<rings.length;i++){path+=poly(rings[i]);if(i){const a=rings[i-1],b=rings[i];const hull=hwConvexHull([...a,...b]);if(hull.length>=3)path+=poly(hull)}}return {path,alpha};
}
function hwConvexHull(arr){const p=arr.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=q=>{const h=[];for(const v of q){while(h.length>=2&&cross(h.at(-2),h.at(-1),v)<=0)h.pop();h.push(v)}return h};const a=half(p),b=half(p.slice().reverse());return a.slice(0,-1).concat(b.slice(0,-1))}
const hwGrainDots=[[0,0,1.2,.7],[3,1,1,.45],[1,4,1.5,.8],[5,3,1,.55],[4,5,.8,.9]];let hwSvgSeq=0;const hwGrainTiles=new Map();
function hwPencilPattern(ctx,color){let tile=hwGrainTiles.get(color);if(!tile){tile=document.createElement('canvas');tile.width=tile.height=6;const c=tile.getContext('2d');c.fillStyle=color;c.globalAlpha=.44;c.fillRect(0,0,6,6);for(const [x,y,r,a] of hwGrainDots){c.globalAlpha=a;c.fillRect(x,y,r,r)}if(hwGrainTiles.size>=32)hwGrainTiles.clear();hwGrainTiles.set(color,tile)}return ctx.createPattern(tile,'repeat')||color}
function hwNewDraw(ctx,st,m=1){const g=hwNewGeometry(st);if(!g.path)return;ctx.save();const color=currentInkColor(st.color);ctx.fillStyle=st.tool==='pencil'?hwPencilPattern(ctx,color):color;ctx.globalAlpha=g.alpha*m;g.canvasPath??=new Path2D(g.path);ctx.fill(g.canvasPath);ctx.restore()}
function hwNewSvg(st){const g=hwNewGeometry(st),color=safeStrokeColor(st.color);if(st.tool==='pencil'){const id='hwgrain'+(++hwSvgSeq);return `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" width="6" height="6"><rect width="6" height="6" fill="${color}" opacity=".44"/>${hwGrainDots.map(([x,y,r,a])=>`<rect x="${x}" y="${y}" width="${r}" height="${r}" fill="${color}" opacity="${a}"/>`).join('')}</pattern></defs><path d="${g.path}" fill="url(#${id})" fill-opacity="${g.alpha}"/>`}return `<path d="${g.path}" fill="${color}" fill-opacity="${g.alpha}"/>`}

function hwSelectionBounds(){const ed=handwritingEditor,pts=(handwritingPage()?.strokes||[]).filter(st=>ed?.selection?.includes(st.id)).flatMap(st=>st.points||[]);return pts.length?hwBounds(pts):null}
function hwInsidePolygon(p,poly){let yes=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const a=poly[i],b=poly[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes}return yes}
function beginHwLasso(e){const ed=handwritingEditor,p=hwPointFromEvent(e),b=hwSelectionBounds();if(b&&p.x>=b.minX-20&&p.x<=b.maxX+20&&p.y>=b.minY-20&&p.y<=b.maxY+20)ed.lasso={id:e.pointerId,mode:'move',start:p,before:cloneHwStrokes(handwritingPage().strokes)};else{ed.selection=[];ed.lasso={id:e.pointerId,mode:'select',points:[p]}}renderHwCanvas()}
function moveHwLasso(e){const ed=handwritingEditor,l=ed.lasso;if(l?.id!==e.pointerId)return;const p=hwPointFromEvent(e),page=handwritingPage();if(l.mode==='select'){l.points.push(p)}else{const selected=new Set(ed.selection),dx=p.x-l.start.x,dy=p.y-l.start.y,pts=l.before.filter(st=>selected.has(st.id)).flatMap(st=>st.points||[]),b=hwBounds(pts),x=clamp(dx,-b.minX,page.width-b.maxX),y=clamp(dy,-b.minY,page.height-b.maxY);page.strokes=l.before.map(st=>selected.has(st.id)?{...st,points:st.points.map(q=>({...q,x:q.x+x,y:q.y+y}))}:st)}renderHwCanvas()}
function endHwLasso(e){const ed=handwritingEditor,l=ed.lasso;if(l?.id!==e.pointerId)return;const page=handwritingPage();if(l.mode==='move'){if(e.type==='pointercancel'){page.strokes=l.before}else{moveHwLasso(e);pushHwAction({type:'replace',before:l.before,after:cloneHwStrokes(page.strokes),pageIndex:ed.pageIndex});scheduleHandwritingSave()}}else if(e.type!=='pointercancel'&&l.points.length>2){ed.selection=page.strokes.filter(st=>(st.points||[]).some(p=>hwInsidePolygon(p,l.points))).map(st=>st.id)}ed.lasso=null;renderHwCanvas()}
function drawHwLasso(ctx,page){const ed=handwritingEditor;if(ed?.tool!=='lasso')return;ctx.save();ctx.strokeStyle='#3478e5';ctx.lineWidth=2;ctx.setLineDash([8,5]);const l=ed.lasso;if(l?.mode==='select'&&l.points.length){ctx.beginPath();ctx.moveTo(l.points[0].x,l.points[0].y);for(const p of l.points.slice(1))ctx.lineTo(p.x,p.y);ctx.stroke()}const b=hwSelectionBounds();if(b)ctx.strokeRect(b.minX-10,b.minY-10,b.w+20,b.h+20);ctx.restore()}
function updateHwLassoControls(){const ed=handwritingEditor;$('#hwLassoControls').classList.toggle('hidden',ed?.tool!=='lasso');for(const id of ['hwLassoSmaller','hwLassoLarger','hwLassoDelete'])$('#'+id).disabled=!ed?.selection?.length}
function scaleHwSelection(f){const ed=handwritingEditor,b=hwSelectionBounds(),page=handwritingPage();if(!b||!page)return;const cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,before=cloneHwStrokes(page.strokes),max=Math.min(b.w?2*Math.min(cx,page.width-cx)/b.w:Infinity,b.h?2*Math.min(cy,page.height-cy)/b.h:Infinity);f=Math.min(f,max);if(!Number.isFinite(f)||f<=0)return;page.strokes=page.strokes.map(st=>ed.selection.includes(st.id)?{...st,width:clamp(st.width*f,.25,80),points:st.points.map(p=>({...p,x:cx+(p.x-cx)*f,y:cy+(p.y-cy)*f}))}:st);pushHwAction({type:'replace',before,after:cloneHwStrokes(page.strokes),pageIndex:ed.pageIndex});renderHwCanvas();scheduleHandwritingSave()}
function deleteHwSelection(){const ed=handwritingEditor,page=handwritingPage();if(!ed?.selection?.length)return;const before=cloneHwStrokes(page.strokes);page.strokes=page.strokes.filter(st=>!ed.selection.includes(st.id));ed.selection=[];pushHwAction({type:'replace',before,after:cloneHwStrokes(page.strokes),pageIndex:ed.pageIndex});renderHwCanvas();scheduleHandwritingSave()}
async function init(){
  applySettings();bindEvents();jumpHistory=[];jumpIndex=-1;historyDetached=false;current={book:'창',chapter:1,verse:1};visibleLocation={...current};history.replaceState({view:'reader',current:{...current},visibleLocation:{...visibleLocation},scrollY:0},'','#reader');
  try{await openDb();await ensureBible(false);await loadNotes();await loadPassageGroups();await recoverSafetyBackupIfNeeded();renderChapter({targetVerse:1});updateTopbar();updateHistoryButtons();saveSafetyBackupNow()}catch(e){console.error(e)}
}

document.addEventListener('DOMContentLoaded',init);
