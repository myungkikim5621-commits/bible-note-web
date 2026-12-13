/* 성경노트 v1.6.2 — 손필기 편집기 UI 계층.
   데이터 구조와 필기 엔진(app.js / objects.js)은 그대로 두고, 화면 구성·메뉴·아이콘만 담당한다.
   - 일관된 선형 SVG 아이콘(플랫폼마다 모양이 바뀌는 문자 아이콘 대신)
   - 도구 모음 상태 동기화, 펜 설정 시트, 도형 모양 아이콘 그리드, 삽입/편집기 메뉴
   - 공용 팝오버·토스트, S펜 입력 진단 패널(사용자가 열 때만 동작, 좌표·필기 내용 기록 없음) */
'use strict';

const HW_ICON_PATHS={
  back:'<path d="M15 5l-7 7 7 7"/>',
  chevL:'<path d="M14.5 6l-6 6 6 6"/>',
  chevR:'<path d="M9.5 6l6 6-6 6"/>',
  up:'<path d="M6 15l6-6 6 6"/>',
  down:'<path d="M6 9l6 6 6-6"/>',
  more:'<circle cx="5.5" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="18.5" cy="12" r="1.6" fill="currentColor" stroke="none"/>',
  vmore:'<circle cx="12" cy="5.5" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><circle cx="12" cy="18.5" r="1.6" fill="currentColor" stroke="none"/>',
  book:'<path d="M3 5.5c3-1.3 6-1.1 9 .9 3-2 6-2.2 9-.9V19c-3-1.3-6-1.1-9 .9-3-2-6-2.2-9-.9z"/><path d="M12 6.4v13.5"/>',
  bible:'<path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v18H6.5A1.5 1.5 0 0 1 5 19.5z"/><path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H19"/><path d="M12 6.5v7M9.5 9h5"/>',
  pen:'<path d="M4 20l1.1-4.3L15.6 5.2a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.3 18.9z"/><path d="M13.8 7l3.2 3.2"/>',
  fountain:'<path d="M12 3.5l4.8 5.7-2.6 8.3H9.8L7.2 9.2z"/><path d="M12 3.5v7"/><circle cx="12" cy="11.6" r="1.1"/><path d="M9.8 17.5h4.4V21H9.8z"/>',
  pencil:'<path d="M5 19.5l1.4-5L16 4.9a2 2 0 0 1 2.8 0l.3.3a2 2 0 0 1 0 2.8L9.6 17.6z"/><path d="M6.4 14.5l3.2 3.1"/><path d="M5 19.5l1.6-.4"/><path d="M14.3 6.6l3.1 3.1"/>',
  brush:'<path d="M19.2 3.6a2 2 0 0 1 2.8 2.8l-8.7 8.9-2.8-2.8z"/><path d="M10.4 12.6c-2.8-.3-5 1.6-5.3 4.2-.1 1.3-.9 2.2-2.1 2.7 3 1.4 7 .9 8.6-1.9.8-1.4.7-3.3-1.2-5z"/>',
  highlighter:'<path d="M9.2 14.2l-4 4V20h4l4-4"/><path d="M9.2 14.2l7.4-7.5a2.1 2.1 0 0 1 3 3L12.2 17z"/><path d="M14.6 21H21" stroke-width="2.6" opacity=".45"/>',
  eraser:'<path d="M9 20h11"/><path d="M5.3 16.3a2 2 0 0 1 0-2.8l8.2-8.2a2 2 0 0 1 2.8 0l3.3 3.3a2 2 0 0 1 0 2.8l-7.9 8a2 2 0 0 1-1.4.6H8.3a2 2 0 0 1-1.4-.6z"/><path d="M9.6 9.6l5.2 5.2"/>',
  lasso:'<path d="M12 4c4.6 0 8.3 2.6 8.3 6s-3.7 6-8.3 6-8.3-2.6-8.3-6 3.7-6 8.3-6z" stroke-dasharray="3.2 2.4"/><path d="M7.6 15.2c-.7 2.2.2 4 2.3 5.3"/>',
  shapes:'<rect x="3.5" y="12.5" width="8" height="8" rx="1.2"/><circle cx="16.5" cy="7.5" r="4"/><path d="M13.6 20.5l3-5.2 3 5.2z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  undo:'<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  redo:'<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>',
  eyedrop:'<path d="M19.6 4.4a2.1 2.1 0 0 0-3 0l-2 2-1-1-1.5 1.5 6 6 1.5-1.5-1-1 2-2a2.1 2.1 0 0 0 0-3z"/><path d="M13 8l-8.4 8.4-.6 3.6 3.6-.6L16 11"/>',
  filter:'<path d="M4 5h16l-6 7.5V19l-4 1.6v-8.1z"/>',
  trash:'<path d="M4 7h16"/><path d="M9.5 7V4.5h5V7"/><path d="M6.5 7l1 12.5a1.5 1.5 0 0 0 1.5 1.5h6a1.5 1.5 0 0 0 1.5-1.5L17.5 7"/><path d="M10 11v6M14 11v6"/>',
  paste:'<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  copy:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3"/>',
  cut:'<circle cx="6" cy="18" r="2.6"/><circle cx="18" cy="18" r="2.6"/><path d="M7.9 16.2L18 4M16.1 16.2L6 4"/>',
  duplicate:'<rect x="8.5" y="8.5" width="11.5" height="11.5" rx="2"/><path d="M14.2 11.5v6M11.2 14.5h6"/><path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3"/>',
  style:'<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.8 1.8-1.8H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7.4" r="1.2"/>',
  text:'<path d="M5 6.5v-2h14v2"/><path d="M12 4.5v15"/><path d="M9 19.5h6"/>',
  image:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5L6 19.5"/>',
  library:'<rect x="3.5" y="4" width="17" height="5" rx="1.2"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
  lock:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  unlock:'<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M16 10V7a4 4 0 0 0-7.6-1.7"/>',
  front:'<rect x="9" y="9" width="11" height="11" rx="1.6" fill="currentColor" fill-opacity=".22"/><path d="M15 9V5.6A1.6 1.6 0 0 0 13.4 4H5.6A1.6 1.6 0 0 0 4 5.6v7.8A1.6 1.6 0 0 0 5.6 15H9"/>',
  back2:'<rect x="4" y="4" width="11" height="11" rx="1.6" fill="currentColor" fill-opacity=".22"/><path d="M9 15v3.4A1.6 1.6 0 0 0 10.6 20h7.8a1.6 1.6 0 0 0 1.6-1.6v-7.8A1.6 1.6 0 0 0 18.4 9H15"/>',
  straighten:'<path d="M4 18.5h16"/><path d="M4 11.5l16-4.5" stroke-dasharray="2.6 2.4"/><path d="M12 11.5v4m-2.2-2.2 2.2 2.2 2.2-2.2"/>',
  sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  close:'<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  link:'<path d="M10.2 13.8a4.2 4.2 0 0 0 5.94 0l2.66-2.66a4.2 4.2 0 0 0-5.94-5.94l-1.52 1.52"/><path d="M13.8 10.2a4.2 4.2 0 0 0-5.94 0L5.2 12.86a4.2 4.2 0 0 0 5.94 5.94l1.52-1.52"/>',
  ratio:'<rect x="5" y="5" width="14" height="14" rx="1.6"/><path d="M5 19L19 5"/>',
  paper:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
  finger:'<path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V4.5a1.5 1.5 0 0 1 3 0V11"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1a6 6 0 0 1-4.8-2.4L3.8 15a1.5 1.5 0 0 1 2.4-1.8L9 15.2V11"/>',
  toolbar:'<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M3.5 9.5h17M8 5v4.5M12.5 5v4.5"/>',
  pulse:'<path d="M3 12h4l2.5-6 4 12 2.5-6H21"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shape_line:'<path d="M5 19L19 5"/>',
  shape_arrow:'<path d="M5 19L19 5"/><path d="M11 5h8v8"/>',
  shape_double:'<path d="M5 19L19 5"/><path d="M11 5h8v8"/><path d="M13 19H5v-8"/>',
  shape_rect:'<rect x="4" y="6" width="16" height="12" rx="1.2"/>',
  shape_ellipse:'<ellipse cx="12" cy="12" rx="8.5" ry="6.5"/>',
  shape_triangle:'<path d="M12 4.5l8.5 15h-17z"/>',
  shape_diamond:'<path d="M12 3.5l8.5 8.5-8.5 8.5L3.5 12z"/>'
};
function hwIcon(name){return `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${HW_ICON_PATHS[name]||''}</svg>`}
function hwApplyIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{const n=el.dataset.icon;if(el.dataset.iconDone===n)return;el.innerHTML=hwIcon(n);el.dataset.iconDone=n})}

const HW_PEN_KINDS=[['pen','볼펜'],['fountain','만년필'],['pencil','연필'],['brush','붓펜']];
const HW_PEN_TOOLS=new Set(['pen','fountain','pencil','brush']);
const HW_INK_TOOLS=new Set([...HW_PEN_TOOLS,'highlighter']);

/* ---------- 팝오버 · 토스트 ---------- */
let hwPopoverOwner=null,hwPopoverAnchor=null;
function hwPopoverOpen(anchor,items,owner='menu'){
  const pop=$('#hwPopover');if(!pop)return;pop.replaceChildren();
  for(const it of items){
    if(it.separator){const s=document.createElement('div');s.className='hw-pop-sep';pop.append(s);continue}
    const b=document.createElement('button');b.type='button';b.className='hw-pop-item'+(it.minor?' minor':'')+(it.danger?' danger':'');b.setAttribute('role','menuitem');
    b.innerHTML=(it.icon?hwIcon(it.icon):'<span class="ico"></span>')+`<span class="hw-pop-label">${esc(it.label)}</span>`+(it.value!=null?`<span class="hw-pop-value">${esc(it.value)}</span>`:'');
    if(it.disabled)b.disabled=true;
    b.onclick=e=>{e.stopPropagation();if(!it.keepOpen)hwPopoverClose();it.fn?.()};pop.append(b)
  }
  hwPopoverOwner=owner;hwPopoverAnchor=anchor;pop.classList.remove('hidden');hwPopoverReposition();
  if(anchor?.setAttribute)anchor.setAttribute('aria-expanded','true');
  requestAnimationFrame(()=>pop.querySelector('button:not([disabled])')?.focus({preventScroll:true}));
}
function hwPopoverReposition(){
  const pop=$('#hwPopover');if(!pop||pop.classList.contains('hidden'))return;
  const a=hwPopoverAnchor,r=a?.getBoundingClientRect?a.getBoundingClientRect():{left:a?.x||0,right:a?.x||0,top:a?.y||0,bottom:a?.y||0,width:0,height:0};
  const pr=pop.getBoundingClientRect(),vv=window.visualViewport,vh=vv?vv.offsetTop+vv.height:innerHeight;
  let top=r.bottom+6;if(top+pr.height>vh-6&&r.top-pr.height-6>=6)top=r.top-pr.height-6;top=clamp(top,6,Math.max(6,vh-pr.height-6));
  const left=clamp(r.left+r.width/2-pr.width/2,6,Math.max(6,innerWidth-pr.width-6));
  pop.style.left=left+'px';pop.style.top=top+'px';
}
function hwPopoverClose(){const pop=$('#hwPopover');if(!pop)return;if(hwPopoverAnchor?.setAttribute)hwPopoverAnchor.setAttribute('aria-expanded','false');pop.classList.add('hidden');hwPopoverOwner=null;hwPopoverAnchor=null}
let hwToastTimer=0;
function hwToast(text,action=null,fn=null,ms=3200){
  const t=$('#hwToast');if(!t)return;$('#hwToastText').textContent=text;const b=$('#hwToastAction');
  b.textContent=action||'';b.classList.toggle('hidden',!action);b.onclick=()=>{hideToast();fn?.()};
  const hideToast=()=>{t.classList.add('hidden');clearTimeout(hwToastTimer)};
  t.classList.remove('hidden');clearTimeout(hwToastTimer);hwToastTimer=setTimeout(hideToast,action?Math.max(ms,4500):ms);
}

/* ---------- S펜 버튼 지우개 표시 ---------- */
function hwShowPenBadge(on){$('#hwPenBadge')?.classList.toggle('hidden',!on)}

/* ---------- 도구 모음 상태 ---------- */
function hwToolGroup(tool){return HW_PEN_TOOLS.has(tool)?'pen':tool}
function hwSyncToolbar(){
  const ed=handwritingEditor;if(!ed)return;const tool=ed.tool,group=hwToolGroup(tool);
  $$('.hw-tool-types [data-hw-tool]').forEach(b=>{const on=b.dataset.hwTool===group&&group!=='insert';b.classList.toggle('active',on);b.setAttribute('aria-pressed',on?'true':'false')});
  const penBtn=$('.hw-tool-types [data-hw-tool="pen"]');if(penBtn){const kind=HW_PEN_TOOLS.has(tool)?tool:(HW_PEN_TOOLS.has(settings.hwLastPen)?settings.hwLastPen:'pen');const ic=penBtn.querySelector('.hw-ico');if(ic&&ic.dataset.icon!==kind){ic.dataset.icon=kind;hwApplyIcons(penBtn)}penBtn.setAttribute('aria-label','펜 · '+(HW_PEN_KINDS.find(k=>k[0]===kind)?.[1]||'볼펜'))}
  const opts=$('.hw-tool-options');if(opts)opts.dataset.mode=HW_INK_TOOLS.has(tool)?'ink':tool==='eyedrop'?'ink':tool;
  $('#hwEyedropBtn')?.classList.toggle('active',tool==='eyedrop');
  const eraserArea=tool==='eraser'&&ed.eraserMode==='area';$('#hwWidthControl')?.classList.toggle('hidden',!(HW_INK_TOOLS.has(tool)||eraserArea));
  $('#hwInkOptionsBtn')?.classList.toggle('hidden',!HW_INK_TOOLS.has(tool));
  if(!HW_INK_TOOLS.has(tool))hwInkSheet(false);
  const cfg=settings.hwShapeStyle||{},shape=cfg.shape||'rect';$$('#hwShapeGrid button').forEach(b=>{const on=b.dataset.shape===shape;b.classList.toggle('active',on);b.setAttribute('aria-checked',on?'true':'false')});
  const ratio=$('#hwShapeRatio');if(ratio){ratio.classList.toggle('active',!!cfg.fixedRatio);ratio.setAttribute('aria-pressed',cfg.fixedRatio?'true':'false')}
  const paste=$('#hwPasteBtn');if(paste)paste.disabled=!hwClipboard.length;
  // 굵기 미리보기 점
  const value=tool==='eraser'?ed.eraserSizePt:ed.widthPt,sample=$('#hwWidthSample'),val=$('#hwWidthValue');
  if(sample){const px=clamp((+value||1)*1.33*(tool==='highlighter'?1.2:1),2,22);sample.style.setProperty('--d',px+'px');sample.style.setProperty('--c',tool==='eraser'?'var(--muted)':currentInkColor(ed.color));sample.classList.toggle('hl',tool==='highlighter')}
  if(val)val.textContent=(+value||0).toFixed(1);
  if(!$('#hwInkOptions')?.classList.contains('hidden'))hwRenderInkSheet();
}

/* ---------- 펜 설정 시트 ---------- */
function hwInkSheet(open){const sh=$('#hwInkOptions'),btn=$('#hwInkOptionsBtn');if(!sh)return;const want=open===undefined?sh.classList.contains('hidden'):!!open;if(want&&(!handwritingEditor||!HW_INK_TOOLS.has(handwritingEditor.tool)))return;sh.classList.toggle('hidden',!want);btn?.setAttribute('aria-expanded',want?'true':'false');$('#hwWidthControl')?.classList.remove('open');if(want){refreshInkControls();hwRenderInkSheet();sh.style.maxHeight='';const r=sh.getBoundingClientRect(),vv=window.visualViewport,bottom=vv?vv.offsetTop+vv.height:innerHeight;sh.style.maxHeight=Math.max(160,bottom-r.top-8)+'px'}}
function hwSampleStroke(tool,color,widthPt){const pts=[];for(let i=0;i<=28;i++){const t=i/28,x=18+t*214,y=30-Math.sin(t*Math.PI*2)*11+t*4;pts.push({x,y,p:.25+.65*Math.sin(t*Math.PI),tx:20,ty:-10,t:i*8})}return {id:'preview_'+tool,tool,color,widthPt,width:clamp(hwPtToPageUnits(widthPt)/hwToolMultiplier(tool)*.55,.4,40),inkVersion:2,ink:hwInkSettings(tool),points:pts}}
function hwRenderInkSheet(){
  const ed=handwritingEditor;if(!ed)return;const tool=ed.tool,isPen=HW_PEN_TOOLS.has(tool);
  $('#hwInkTitle').textContent=isPen?'펜 설정':'형광펜 설정';
  const kinds=$('#hwPenKinds');kinds.classList.toggle('hidden',!isPen);
  if(isPen){kinds.replaceChildren();for(const [k,label] of HW_PEN_KINDS){const b=document.createElement('button');b.type='button';b.className='hw-pen-kind'+(k===tool?' active':'');b.setAttribute('role','radio');b.setAttribute('aria-checked',k===tool?'true':'false');const st=hwSampleStroke(k,ed.color,ed.toolWidths[k]||HW_TOOL_DEFAULT_PT[k]);b.innerHTML=`<svg viewBox="0 0 250 60" aria-hidden="true">${strokeSvg(st)}</svg><span>${label}</span>`;b.onclick=()=>{setHwTool(k);hwInkSheet(true)};kinds.append(b)}}
  const prev=$('#hwInkPreview');if(prev)prev.innerHTML=`<svg viewBox="0 0 250 60" aria-hidden="true">${strokeSvg(hwSampleStroke(tool,ed.color,ed.widthPt))}</svg>`;
  for(let i=0;i<3;i++){const f=settings.hwFavorites?.[i],b=$('#hwFavLoad'+i);if(!b)continue;b.innerHTML=f?`<svg viewBox="0 0 250 60" aria-hidden="true">${strokeSvg(hwSampleStroke(f.tool,f.color,f.width))}</svg><span>펜 ${i+1}</span>`:`<span class="hw-fav-empty">비어 있음</span><span>펜 ${i+1}</span>`}
}

/* ---------- 메뉴 ---------- */
function hwInsertMenu(anchor){if(!hwCanEdit())return;if(hwPopoverOwner==='insert'){hwPopoverClose();return}hwPopoverOpen(anchor,[
  {icon:'text',label:'텍스트',fn:()=>hwTextDialog(null,'text')},
  {icon:'bible',label:'성경 구절',fn:()=>hwTextDialog(null,'verse')},
  {icon:'image',label:'사진',fn:hwPickImage},
  {icon:'library',label:'보관함에서 가져오기',fn:hwLibraryOpen}
],'insert')}
function hwEditorMenu(anchor){if(hwPopoverOwner==='editor'){hwPopoverClose();return}const ed=handwritingEditor;if(!ed)return;const ro=ed.readOnly;hwPopoverOpen(anchor,[
  {icon:'paper',label:'용지',fn:hwPaperDialog,disabled:ro},
  {icon:'finger',label:'손가락으로 쓰기',value:settings.fingerDrawing?'켜짐':'꺼짐',fn:hwToggleFinger,disabled:ro},
  {separator:true},
  {icon:'filter',label:'선택할 대상',fn:()=>hwFilterDialog('hwSelectFilter'),disabled:ro},
  {icon:'filter',label:'지울 대상',fn:()=>hwFilterDialog('hwEraseFilter'),disabled:ro},
  {icon:'toolbar',label:'도구 모음 편집',fn:hwToolConfig,disabled:ro},
  {separator:true},
  {icon:'pulse',label:'S펜 입력 진단',fn:()=>hwDiagOpen(true)}
],'editor')}
function hwToggleFinger(){const ed=handwritingEditor;if(!ed)return;settings.fingerDrawing=!settings.fingerDrawing;ed.navLocked=!!settings.fingerDrawing;persistSettings();applySettings();refreshInkControls();updateHwGestureUi();hwToast(settings.fingerDrawing?'손가락으로 쓸 수 있어요 · 두 손가락으로 이동/확대':'손가락은 화면 이동용, 펜으로만 써요')}

/* ---------- S펜 입력 진단 (사용자가 열었을 때만) ---------- */
let hwDiag=null;
function hwDiagNote(text){if(!hwDiag)return;hwDiag.js.push(`${Math.round(performance.now()-hwDiag.t0)}ms JS ${text}`);if(hwDiag.js.length>60)hwDiag.js.shift();hwDiag.dirty=true}
function hwDiagPointer(e,phase){if(!hwDiag||!e)return;const ed=handwritingEditor;let bridge='없음';try{if(window.Android?.isStylusButtonPressed)bridge=window.Android.isStylusButtonPressed()?'ON':'off'}catch{bridge='오류'}
  const state=`type=${e.pointerType} button=${e.button} buttons=${e.buttons} bridge=${bridge} push=${hwPen.native==null?'-':hwPen.native?'ON':'off'} tool=${ed?.tool||'-'} temp=${ed?.tempTool??'-'}`;
  hwDiag.live=`${phase} ${state} pressure=${(+e.pressure||0).toFixed(2)} tilt=${e.tiltX||0}/${e.tiltY||0}`;
  if(phase!=='move'||state!==hwDiag.lastMove){hwDiagNote(`${phase} ${state}`);if(phase==='move')hwDiag.lastMove=state}hwDiag.dirty=true}
function hwDiagText(){const native=(()=>{try{return window.Android?.getInputDiagnostics?window.Android.getInputDiagnostics():'(Android 브리지 없음: 브라우저 환경)'}catch(e){return '(Android 진단 읽기 실패)'}})();return `[성경노트 1.6.2 S펜 진단]\n${hwDiag?.live||''}\n\n[Android MotionEvent]\n${native}\n[WebView PointerEvent / 앱 상태]\n${(hwDiag?.js||[]).join('\n')}`}
function hwDiagRender(){if(!hwDiag||!hwDiag.dirty)return;hwDiag.dirty=false;$('#hwDiagLive').textContent=hwDiag.live||'캔버스에 S펜을 대고, 측면 버튼을 누른 채/뗀 채로 써 보세요.';let native='';try{native=window.Android?.getInputDiagnostics?window.Android.getInputDiagnostics():'(Android 브리지 없음)'}catch{native='(읽기 실패)'}const lines=native.split('\n').filter(Boolean);$('#hwDiagLog').textContent=[...lines.slice(-14),'— JS —',...hwDiag.js.slice(-10)].join('\n')}
function hwDiagOpen(on){const panel=$('#hwDiagPanel');if(!panel)return;if(on){hwDiag={t0:performance.now(),js:[],live:'',dirty:true,lastMove:''};try{window.Android?.setInputDiagnostics?.(true)}catch{}panel.classList.remove('hidden');clearInterval(hwDiagOpen.timer);hwDiagOpen.timer=setInterval(()=>{if(hwDiag){hwDiag.dirty=true;hwDiagRender()}},500);hwDiagRender()}else{clearInterval(hwDiagOpen.timer);try{window.Android?.setInputDiagnostics?.(false)}catch{}hwDiag=null;panel.classList.add('hidden')}}

/* ---------- 열기/닫기/뒤로 ---------- */
let hwHintTimer=0;
function hwShowHint(){const h=$('#hwGestureHint');if(!h)return;h.classList.add('show');clearTimeout(hwHintTimer);hwHintTimer=setTimeout(()=>h.classList.remove('show'),2600)}
function hwUiOnOpen(){hwPopoverClose();hwInkSheet(false);$('#hwRefSheet')?.classList.add('hidden');$('#hwVerseToggle')?.setAttribute('aria-expanded','false');$('.hw-verse-context')?.classList.remove('expanded');$('#hwWidthControl')?.classList.remove('open');hwShowPenBadge(false);hwSyncToolbar();hwShowHint()}
function hwUiOnClose(){hwPopoverClose();hwInkSheet(false);hwDiagOpen(false);$('#hwToast')?.classList.add('hidden')}
function hwUiBack(){if(!$('#hwInkOptions')?.classList.contains('hidden')){hwInkSheet(false);return true}if(!$('#hwRefSheet')?.classList.contains('hidden')){$('#hwRefSheet').classList.add('hidden');return true}if($('#hwWidthControl')?.classList.contains('open')){$('#hwWidthControl').classList.remove('open');return true}if(!$('#hwDiagPanel')?.classList.contains('hidden')){hwDiagOpen(false);return true}return false}

/* 팔레트 아래 '직접 선택' (좁은 화면에서도 사용자 지정 색 유지) */
const hwUiOldRenderPalette=renderHwPalette;
renderHwPalette=function(){hwUiOldRenderPalette();const root=$('#hwPalette');if(!root||!handwritingEditor)return;const row=document.createElement('label');row.className='hw-palette-custom';row.innerHTML='<span>직접 고르기</span>';const input=document.createElement('input');input.type='color';input.value=/^#[0-9a-f]{6}$/i.test(handwritingEditor.color)?handwritingEditor.color:'#222222';input.oninput=e=>{e.stopPropagation();handwritingEditor.color=input.value;renderHwToolOptions()};input.onclick=e=>e.stopPropagation();row.onclick=e=>e.stopPropagation();row.append(input);root.append(row)};

/* ---------- 바인딩 ---------- */
function hwUiBind(){
  hwApplyIcons(document);
  // 도구 모음
  for(const b of $$('.hw-tool-types [data-hw-tool]')){b.onclick=e=>{e.stopPropagation();const ed=handwritingEditor;if(!ed||ed.readOnly)return;const t=b.dataset.hwTool;
    if(t==='insert'){hwInsertMenu(b);return}
    if(t==='pen'){if(HW_PEN_TOOLS.has(ed.tool)&&ed.tempTool==null){hwInkSheet();return}setHwTool(HW_PEN_TOOLS.has(settings.hwLastPen)?settings.hwLastPen:'pen');return}
    if(t==='highlighter'&&ed.tool==='highlighter'&&ed.tempTool==null){hwInkSheet();return}
    if(t==='shape'&&!settings.hwShapeStyle?.shape){settings.hwShapeStyle={...(settings.hwShapeStyle||{}),shape:'rect'}}
    setHwTool(t)}}
  $('#hwEyedropBtn').onclick=e=>{e.stopPropagation();const ed=handwritingEditor;if(!ed||ed.readOnly)return;if(ed.tool==='eyedrop'){setHwTool(ed.eyedropReturn||'pen');return}ed.eyedropReturn=ed.tool;setHwTool('eyedrop');hwToast('가져올 색을 캔버스에서 눌러 주세요')};
  $('#hwInkOptionsBtn').onclick=e=>{e.stopPropagation();hwInkSheet()};
  $('#hwInkClose').onclick=()=>hwInkSheet(false);
  // 도형 그리드: 모양만 고르면 바로 그리기
  const grid=$('#hwShapeGrid');grid.replaceChildren();
  for(const [k,label] of Object.entries(HW_SHAPES)){const b=document.createElement('button');b.type='button';b.dataset.shape=k;b.setAttribute('role','radio');b.setAttribute('aria-label',label);b.title=label;b.innerHTML=hwIcon('shape_'+k);b.onclick=()=>{settings.hwShapeStyle={...(settings.hwShapeStyle||{}),shape:k};persistSettings();if(handwritingEditor?.tool!=='shape')setHwTool('shape');else hwSyncToolbar()};grid.append(b)}
  $('#hwShapeRatio').onclick=()=>{settings.hwShapeStyle={...(settings.hwShapeStyle||{}),fixedRatio:!settings.hwShapeStyle?.fixedRatio};persistSettings();hwSyncToolbar()};
  // 지우개/선택 옵션
  $('#hwEraseFilterBtn').onclick=()=>hwFilterDialog('hwEraseFilter');
  $('#hwSelectFilterBtn').onclick=()=>hwFilterDialog('hwSelectFilter');
  $('#hwPasteBtn').onclick=()=>hwPaste(hwClipboard,hwVisibleOrigin(1,1));
  // 굵기: 좁은 화면에서는 눌러서 조절판 열기
  $('#hwWidthToggle').onclick=e=>{e.stopPropagation();$('#hwWidthControl').classList.toggle('open');$('#hwWidthToggle').setAttribute('aria-expanded',$('#hwWidthControl').classList.contains('open')?'true':'false')};
  for(const id of ['hwWidthRange','hwWidthInput'])$('#'+id).addEventListener('input',()=>hwSyncToolbar());
  // 상단
  $('#hwEditorMenuBtn').onclick=e=>{e.stopPropagation();hwEditorMenu(e.currentTarget)};
  $('#hwVerseToggle').onclick=()=>{const box=$('.hw-verse-context'),open=!box.classList.contains('expanded');box.classList.toggle('expanded',open);$('#hwVerseToggle').setAttribute('aria-expanded',open?'true':'false')};
  // 참조 추가 시트
  $('#hwAddRefOpen').onclick=e=>{e.stopPropagation();if(handwritingEditor?.readOnly)return;$('#hwRefSheet').classList.toggle('hidden')};
  $('#hwAddRefBtn').addEventListener('click',()=>{$('#hwRefSheet').classList.add('hidden');hwToast('참조를 추가했습니다')});
  // 진단
  $('#hwDiagClose').onclick=()=>hwDiagOpen(false);
  $('#hwDiagClear').onclick=()=>{try{window.Android?.clearInputDiagnostics?.()}catch{}if(hwDiag){hwDiag.js=[];hwDiag.live='';hwDiag.dirty=true;hwDiagRender()}};
  $('#hwDiagCopy').onclick=()=>{const t=hwDiagText();try{if(window.Android?.copyText)window.Android.copyText(t);else navigator.clipboard.writeText(t).catch(()=>{})}catch{}hwToast('진단 내용을 복사했습니다')};
  // 바깥 누르면 닫기
  document.addEventListener('click',e=>{
    if(hwPopoverOwner&&!e.target.closest('#hwPopover'))hwPopoverClose();
    if(!e.target.closest('#hwRefSheet')&&!e.target.closest('#hwAddRefOpen'))$('#hwRefSheet')?.classList.add('hidden');
    if(!e.target.closest('#hwWidthControl'))$('#hwWidthControl')?.classList.remove('open');
    if(!e.target.closest('#hwInkOptions')&&!e.target.closest('#hwInkOptionsBtn')&&!e.target.closest('.hw-tool-types'))hwInkSheet(false);
  });
  $('#hwCanvas').addEventListener('pointerdown',()=>{$('#hwWidthControl')?.classList.remove('open');$('#hwRefSheet')?.classList.add('hidden');if(!$('#hwInkOptions').classList.contains('hidden'))hwInkSheet(false)},true);
  window.addEventListener('resize',()=>hwPopoverReposition());
  // 안내 문구는 바뀔 때만 잠깐 보인다
  const hint=$('#hwGestureHint');let lastHint='';if(hint)new MutationObserver(()=>{const t=hint.textContent;if(t===lastHint)return;lastHint=t;if(handwritingEditor)hwShowHint()}).observe(hint,{childList:true,characterData:true,subtree:true});
}
