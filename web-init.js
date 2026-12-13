/* 성경노트 웹앱(아이패드·아이폰 홈 화면용) 초기화. 안드로이드 APK에는 포함되지 않는다.
   - 오프라인 실행용 서비스 워커 등록
   - 브라우저에 저장 공간을 지우지 말아 달라고 요청(navigator.storage.persist, 허용 여부는 브라우저가 정함)
   - 사파리에서 그냥 열었을 때 '홈 화면에 추가' 안내(한 번 닫으면 다시 안 뜸) */
'use strict';
(function(){
  if(!/^https?:$/.test(location.protocol))return;
  const root=document.documentElement;root.classList.add('is-web-app');
  const standalone=window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
  if(standalone)root.classList.add('is-standalone');
  try{if(navigator.storage?.persist)navigator.storage.persisted().then(p=>p||navigator.storage.persist()).then(p=>{root.dataset.storagePersisted=p?'yes':'no'}).catch(()=>{})}catch{}
  if('serviceWorker' in navigator)window.addEventListener('load',()=>{navigator.serviceWorker.register('./sw.js').catch(e=>console.warn('service worker',e))});
  document.addEventListener('DOMContentLoaded',()=>{
    const desc=document.querySelector('#exportBtn')?.closest('.setting-card')?.querySelector('.setting-desc');
    if(desc){const p=document.createElement('p');p.className='setting-desc web-backup-note';p.textContent='웹앱은 필기를 이 기기의 브라우저 저장공간에 보관합니다. 기기를 바꾸거나 만일을 대비해 가끔 백업을 내보내 파일 앱이나 iCloud에 보관해 두세요.';desc.after(p)}
    const ios=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
    let dismissed=false;try{dismissed=localStorage.getItem('webInstallHintDismissed')==='1'}catch{}
    if(!standalone&&ios&&!dismissed){const bar=document.createElement('div');bar.className='web-install-hint';bar.setAttribute('role','note');bar.innerHTML='<span>사파리 <b>공유</b> 버튼 → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있고 인터넷 없이도 열립니다.</span><button type="button" aria-label="안내 닫기">닫기</button>';bar.querySelector('button').onclick=()=>{bar.remove();try{localStorage.setItem('webInstallHintDismissed','1')}catch{}};document.body.append(bar)}
  });
})();
