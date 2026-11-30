import { referenceFee, feeMath } from './logic.js';

const DB_NAME = 'zip9-local-v1';
const DB_VERSION = 1;
const STORE_HOUSES = 'houses';
const STORE_ATTACHMENTS = 'attachments';

const CHECK_GROUPS = [
  { id:'building', title:'건물 · 공용공간', items:[
    ['building-entry','공동현관 잠금장치와 출입 상태 확인'],['building-stairs','계단·복도·엘리베이터 관리 상태 확인'],['building-clean','공용공간 청결과 악취 확인'],['building-leak','천장·벽 공용부 누수 흔적 확인'],['building-waste','분리수거장과 쓰레기 배출 위치 확인'],['building-parking','주차·자전거 보관 공간 확인']
  ]},
  { id:'room', title:'방 상태', items:[
    ['room-wall','벽지 들뜸·곰팡이·결로 흔적 확인'],['room-floor','바닥 들뜸·찍힘·기울어짐 확인'],['room-window','창문 개폐·잠금·방충망 확인'],['room-door','방문·현관문 잠금과 문틀 확인'],['room-storage','수납장·붙박이장 내부 상태 확인'],['room-pest','벌레·배설물·해충 흔적 확인']
  ]},
  { id:'water', title:'수도 · 배수 · 난방', items:[
    ['water-pressure','주방·욕실 수압 확인'],['water-drain','싱크대·세면대·샤워 배수 확인'],['water-toilet','변기 물내림과 누수 확인'],['water-hot','온수 작동과 온도 변화 확인'],['water-heat','보일러·난방 작동 여부 확인'],['water-leak','싱크대 하부·배관 누수 흔적 확인']
  ]},
  { id:'electric', title:'전기 · 가스', items:[
    ['electric-outlet','콘센트 위치와 작동 확인'],['electric-light','조명·스위치 작동 확인'],['electric-breaker','분전반·차단기 위치 확인'],['electric-gas','가스레인지·가스밸브 상태 확인'],['electric-meter','전기·가스 계량기 구분 확인'],['electric-safety','가스 경보기·환기구 상태 확인']
  ]},
  { id:'environment', title:'소음 · 채광 · 환기', items:[
    ['env-noise','도로·복도·이웃집 소음 확인'],['env-light','방향과 시간대별 채광 확인'],['env-air','맞통풍·창문 환기 가능 여부 확인'],['env-smell','하수구·담배·음식 냄새 확인'],['env-privacy','창문 밖 시선과 사생활 보호 확인'],['env-mobile','휴대전화 수신·인터넷 설치 가능 확인']
  ]},
  { id:'safety', title:'안전 · 관리비', items:[
    ['safety-lock','도어락·보조잠금장치 확인'],['safety-window','창문·저층 방범 상태 확인'],['safety-fire','소화기·화재감지기·대피로 확인'],['safety-cctv','CCTV·공동현관 보안 확인'],['safety-fee','관리비 금액과 산정 근거 확인'],['safety-included','관리비 포함·별도 항목 확인']
  ]},
  { id:'life', title:'생활 편의 · 교통', items:[
    ['life-transit','버스·지하철 정류장까지 이동 확인'],['life-market','마트·편의점·식당 접근성 확인'],['life-hospital','병원·약국 등 생활시설 확인'],['life-laundry','세탁·건조 공간 확인'],['life-delivery','택배 보관·수령 방식 확인'],['life-neighborhood','밤 시간대 골목·주변 환경 확인']
  ]}
];
const ROOMS = [
  {id:'entry',name:'현관',checks:['문·도어락','신발장','바닥·벽 상태','수납 공간']},
  {id:'living',name:'거실',checks:['벽·천장','바닥','창문·방충망','콘센트·조명']},
  {id:'bedroom',name:'침실',checks:['벽지·곰팡이','바닥·장판','창문·잠금','수납·붙박이장']},
  {id:'kitchen',name:'주방',checks:['싱크대·수전','배수·악취','후드·환풍','가스·전기레인지']},
  {id:'bathroom',name:'욕실',checks:['수압·온수','배수·누수','타일·줄눈','환풍기·곰팡이']},
  {id:'balcony',name:'베란다',checks:['창호·잠금','바닥 배수','누수 흔적','실외기·세탁 공간']}
];
const PRECHECK_GROUPS = [
  {title:'권리관계와 건물 확인',items:[
    ['registry','등기사항전부증명서를 계약 직전 발급해 주소·동호수·소유자·권리관계를 확인했나요?','갑구의 소유자와 가압류·압류·가처분, 을구의 근저당권·전세권 등을 확인하고 변동 여부를 다시 확인하세요.'],
    ['building-register','건축물대장으로 용도·위반건축물 표시·면적 등을 확인했나요?','실제 사용 상태와 공부상 용도·구조가 일치하는지 확인하세요.'],
    ['owner-id','계약 당사자의 신분과 등기상 소유자 일치 여부를 확인했나요?','신분증 원본을 대조하고, 계좌 명의도 소유자와 일치하는지 확인하세요.'],
    ['agent-authority','대리인이 계약한다면 위임장·인감증명서 등 대리 권한을 확인했나요?','위임 범위, 위임인 본인 의사, 대리인 신분을 별도로 확인하세요.']
  ]},
  {title:'선순위 임차인 · 세금 · 전입세대',items:[
    ['priority-tenants','선순위 임대차 정보(확정일자 부여일·보증금·차임 등)를 확인했나요?','임대인이 제시해야 하는 정보와 열람 동의·자료를 통해 선순위 보증금 규모를 확인하세요.'],
    ['tax-cert','국세·지방세 납세증명서 또는 미납세금 열람 동의를 확인했나요?','자료의 발급일과 유효성, 임대인 본인 자료인지 확인하세요.'],
    ['movein-household','전입세대확인서 등 해당 주소의 전입 현황을 확인했나요?','발급 가능 대상과 열람 절차를 주민센터 등에 확인하세요.'],
    ['deposit-return','보증금 반환 재원과 반환 시점, 기존 임차인 퇴거 조건을 질문했나요?','공실·기존 임차인 거주 여부와 잔금·인도 순서를 구체화하세요.']
  ]},
  {title:'보증 · 계약 전 마지막 확인',items:[
    ['guarantee-question','보증기관에 주택 유형·가격·권리관계 기준으로 보증 가능 여부를 직접 문의했나요?','앱은 보증 가입 가능 여부를 판단하지 않습니다. 보증기관 심사 기준과 필요서류를 확인하세요.'],
    ['broker-explain','중개대상물 확인·설명서와 공제증서·중개사무소 정보를 확인했나요?','설명서의 권리관계·시설 상태·관리비·실제 사용 현황을 확인하고 질문을 기록하세요.'],
    ['reporting','주택 임대차계약 신고 대상과 신고 기한을 확인했나요?','대상 계약은 계약 체결일부터 30일 이내 신고가 원칙인지 공식 시스템에서 다시 확인하세요.'],
    ['handover','잔금 지급·열쇠 인도·전입신고·확정일자 일정을 정리했나요?','각 단계의 순서와 실행 주체, 영수증·이체 증빙 보관을 확인하세요.']
  ]}
];
const CLAUSE_OPTIONS = [
  ['repair','확인된 하자 수리 및 완료 시점'],['fixtures','옵션·비품 목록과 작동 상태'],['maintenance','관리비 금액·포함 항목·정산 기준'],['payment','계약금·중도금·잔금 지급 일정 및 계좌 명의'],['movein','입주 전 청소·수리·잔존물 처리'],['pets','반려동물 사육 및 관련 원상복구 범위'],['utilities','전기·가스·수도 등 공과금 정산 기준'],['restoration','퇴거 시 원상복구 범위와 통상 사용 흔적 구분']
];
const DOC_CATEGORIES = ['등기사항전부증명서','건축물대장','임대인 신분 확인자료','대리권 확인자료','선순위·세금 확인자료','전입세대 확인자료','계약서 초안','중개대상물 확인·설명서','기타'];
const PRETTY_DATE = new Intl.DateTimeFormat('ko-KR',{year:'numeric',month:'short',day:'numeric'});
const money = n => `${Math.round(Number(n)||0).toLocaleString('ko-KR')}원`;
const number = n => Math.max(0,Number(n)||0);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const todayISO = () => { const d=new Date(); const pad=v=>String(v).padStart(2,'0'); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`; };
const makeId = () => (crypto?.randomUUID ? crypto.randomUUID() : `id-${Date.now()}-${Math.random().toString(16).slice(2)}`);

let db;
let houses=[];
let attachments=[];
let currentView='home';
let selectedHouseId=null;
let detailTab='info';
let contractStep=1;
let contractHouseId=null;
let documentHouseId=null;
let documentCategory=DOC_CATEGORIES[0];
let compareIds=[];
let objectUrls=new Map();
let feeState={propertyType:'house',transaction:'monthly',deposit:10000000,rent:500000,capRate:0.4,capLimit:0,mode:'rate',agreedRate:0.4,agreedAmount:0,capRateManual:false,capLimitManual:false,agreedRateManual:false};

function openDatabase(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('이 브라우저는 IndexedDB를 지원하지 않습니다.'));return;}
    const request=indexedDB.open(DB_NAME,DB_VERSION);
    request.onupgradeneeded=()=>{
      const d=request.result;
      if(!d.objectStoreNames.contains(STORE_HOUSES)) d.createObjectStore(STORE_HOUSES,{keyPath:'id'});
      if(!d.objectStoreNames.contains(STORE_ATTACHMENTS)) d.createObjectStore(STORE_ATTACHMENTS,{keyPath:'id'});
    };
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error||new Error('저장소를 열지 못했습니다.'));
    request.onblocked=()=>reject(new Error('다른 탭에서 저장소 업그레이드를 막고 있습니다. Zip9의 다른 탭을 닫고 다시 열어 주세요.'));
  });
}
function dbRequest(store,mode,method,value){
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(store,mode);const req=value===undefined?tx.objectStore(store)[method]():tx.objectStore(store)[method](value);
    let result;req.onsuccess=()=>{result=req.result;};req.onerror=()=>reject(req.error||new Error('데이터 작업에 실패했습니다.'));
    tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||new Error('저장 작업에 실패했습니다.'));tx.onabort=()=>reject(tx.error||new Error('저장 작업이 취소되었습니다.'));
  });
}
const dbPut=(store,value)=>dbRequest(store,'readwrite','put',value);
const dbDelete=(store,key)=>dbRequest(store,'readwrite','delete',key);
const dbGetAll=store=>dbRequest(store,'readonly','getAll');

function toast(message,type='success'){
  const region=document.getElementById('toast-region');const el=document.createElement('div');el.className=`toast ${type==='error'?'error':''}`;el.textContent=message;region.append(el);setTimeout(()=>el.remove(),4300);
}
function setSaveStatus(text='기기에 자동 저장'){
  const el=document.getElementById('save-status');if(el)el.innerHTML=`<i></i> ${esc(text)}`;
}
function handleStorageError(error){
  console.error(error);setSaveStatus('저장 상태를 확인해 주세요');
  const isQuota=error?.name==='QuotaExceededError'||/quota|storage|공간/i.test(error?.message||'');
  toast(isQuota?'기기 저장 공간이 부족해 저장하지 못했습니다. 파일 용량을 줄이거나 불필요한 첨부를 삭제해 주세요.':`저장하지 못했습니다: ${error?.message||'알 수 없는 오류'}`, 'error');
}
async function reloadData(){
  houses=await dbGetAll(STORE_HOUSES);attachments=await dbGetAll(STORE_ATTACHMENTS);
  houses.sort((a,b)=>(b.updatedAt||b.createdAt||'').localeCompare(a.updatedAt||a.createdAt||''));
  if(selectedHouseId&&!houses.some(h=>h.id===selectedHouseId))selectedHouseId=null;
  if(!contractHouseId||!houses.some(h=>h.id===contractHouseId))contractHouseId=houses.find(h=>h.isCandidate)?.id||houses[0]?.id||null;
  if(!documentHouseId||!houses.some(h=>h.id===documentHouseId))documentHouseId=houses[0]?.id||null;
  render();
}
function createHouse(data){
  return {id:makeId(),name:data.name.trim(),address:data.address.trim(),visitedOn:data.visitedOn||todayISO(),deposit:number(data.deposit),rent:number(data.rent),maintenance:number(data.maintenance),propertyType:data.propertyType||'주택',checks:{},roomChecks:{},defects:[],memo:'',isCandidate:false,lastViewedAt:new Date().toISOString(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),contract:{step:1,precheck:{},terms:{},clauses:{selected:[],custom:'',draft:''}}};
}
function ensureContract(h){
  if(!h.contract)h.contract={step:1,precheck:{},terms:{},clauses:{selected:[],custom:'',draft:''}};
  h.contract.precheck ||= {};h.contract.terms ||= {};h.contract.clauses ||= {selected:[],custom:'',draft:''};
  h.contract.clauses.selected ||= [];
  return h.contract;
}
function getHouse(id){return houses.find(h=>h.id===id);}
function checklistStats(h){
  const all=CHECK_GROUPS.flatMap(g=>g.items);const done=all.filter(([id])=>h.checks?.[id]).length;
  return {done,total:all.length,pct:Math.round(done/all.length*100)};
}
function unresolvedDefects(h){return (h.defects||[]).filter(d=>d.status!=='완료');}
function monthlyFixed(h){return number(h.rent)+number(h.maintenance);}
function attachmentList(houseId,kind=null,roomId=null){return attachments.filter(a=>a.houseId===houseId&&(!kind||a.kind===kind)&&(!roomId||a.roomId===roomId));}
function attachmentUrl(att){if(!objectUrls.has(att.id)){objectUrls.set(att.id,URL.createObjectURL(att.blob));}return objectUrls.get(att.id);}
function formatDate(value){if(!value)return '날짜 미입력';const d=new Date(`${value}T00:00:00`);return Number.isNaN(d.getTime())?value:PRETTY_DATE.format(d);}
function badge(text,kind='') {return `<span class="tag ${kind}">${esc(text)}</span>`;}
function pageHead(kicker,title,desc,actions=''){return `<div class="page-head"><div><div class="eyebrow">${esc(kicker)}</div><h1>${esc(title)}</h1><p>${esc(desc)}</p></div><div class="page-actions">${actions}</div></div>`;}
function noHouseEmpty(){return `<div class="empty-state"><div class="empty-illustration">⌂</div><h3>아직 기록한 집이 없어요</h3><p>방문한 집의 이름과 주소, 보증금·월세부터 기록해 보세요. 점검표와 사진은 나중에 천천히 채워도 괜찮아요.</p><button class="primary-button" data-action="add-house">＋ 첫 집 기록하기</button><div class="empty-tips"><span class="mini-pill">📷 사진 첨부</span><span class="mini-pill">☑ 점검 체크</span><span class="mini-pill">⇄ 조건 비교</span></div></div>`;}
function render(){
  const activeView=currentView==='detail'?'records':currentView;document.querySelectorAll('[data-nav]').forEach(el=>el.classList.toggle('active',el.dataset.nav===activeView));
  const dateEl=document.getElementById('today-label');if(dateEl)dateEl.textContent=PRETTY_DATE.format(new Date()).toUpperCase();
  const main=document.getElementById('app-main');
  const routes={home:renderHome,records:renderRecords,detail:renderDetail,compare:renderCompare,contract:renderContract,documents:renderDocuments,fee:renderFee,guide:renderGuide};
  main.innerHTML=(routes[currentView]||renderHome)();
}

function houseCard(h){
  const s=checklistStats(h);const open=unresolvedDefects(h).length;
  return `<article class="card record-card"><div class="record-card-top"><div><h3>${esc(h.name||'이름 없는 집')}</h3><div class="address">${esc(h.address||'주소 미입력')}</div></div><div>${h.isCandidate?badge('계약 후보','blue'):''}</div></div><div class="record-card-stats"><div><span>보증금</span><strong>${money(h.deposit)}</strong></div><div><span>월세</span><strong>${money(h.rent)}</strong></div><div><span>관리비</span><strong>${money(h.maintenance)}</strong></div></div><div><div class="progress-row"><span>점검 완료 ${s.done}/${s.total}</span><strong>${s.pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${s.pct}%"></div></div></div><div class="record-card-foot"><small>방문 ${formatDate(h.visitedOn)} · 미해결 하자 ${open}건</small><button class="soft-button" data-action="open-house" data-id="${h.id}">기록 열기 →</button></div></article>`;
}
function renderHome(){
  const count=houses.length;const allTotal=count*CHECK_GROUPS.flatMap(g=>g.items).length;const allDone=houses.reduce((n,h)=>n+checklistStats(h).done,0);const pct=allTotal?Math.round(allDone/allTotal*100):0;const defects=houses.reduce((n,h)=>n+unresolvedDefects(h).length,0);
  const recent=[...houses].sort((a,b)=>(b.lastViewedAt||'').localeCompare(a.lastViewedAt||'')).slice(0,4);
  const stats=`<div class="grid stats-grid"><article class="card stat-card"><div class="stat-top">방문한 집 <span class="stat-icon">⌂</span></div><div class="stat-value">${count}<small style="font-size:14px;color:#91a0b2;margin-left:4px">곳</small></div><div class="stat-sub">지금까지 기록한 집</div></article><article class="card stat-card"><div class="stat-top">전체 점검 진행률 <span class="stat-icon">✓</span></div><div class="stat-value">${pct}<small style="font-size:14px;color:#91a0b2;margin-left:2px">%</small></div><div class="stat-sub">체크리스트 ${allDone}/${allTotal||0}개 완료</div></article><article class="card stat-card"><div class="stat-top">다시 확인할 하자 <span class="stat-icon">⚑</span></div><div class="stat-value">${defects}<small style="font-size:14px;color:#91a0b2;margin-left:4px">건</small></div><div class="stat-sub">완료 처리되지 않은 하자</div></article><article class="card stat-card"><div class="stat-top">계약 후보 <span class="stat-icon">▣</span></div><div class="stat-value">${houses.filter(h=>h.isCandidate).length}<small style="font-size:14px;color:#91a0b2;margin-left:4px">곳</small></div><div class="stat-sub">계약 도우미에서 준비할 집</div></article></div>`;
  return `${pageHead('MY HOME JOURNAL','처음 만나는 내 집, 차근차근 기록해요','방문한 집의 상태를 남기고 조건을 비교해 보세요.',`<button class="primary-button" data-action="add-house">＋ 새 집 기록</button>`)}${stats}<div class="grid dashboard-grid"><section class="card section-card"><div class="section-title"><div><h2>최근 본 집</h2><p>최근에 열어본 기록을 모았어요.</p></div><button class="text-button" data-nav="records">전체 보기 →</button></div>${recent.length?`<div class="house-list">${recent.map(h=>`<button class="house-row" data-action="open-house" data-id="${h.id}"><span class="house-thumb">⌂</span><span class="house-row-main"><strong>${esc(h.name)}</strong><small>${esc(h.address||'주소 미입력')}</small></span><span class="house-row-end"><strong>${money(monthlyFixed(h))}<small style="display:inline;color:#8998ab;font-weight:500">/월</small></strong><small>월세 + 관리비</small></span></button>`).join('')}</div>`:noHouseEmpty()}</section><section class="card section-card"><div class="section-title"><div><h2>빠른 이동</h2><p>다음 단계로 바로 이동할 수 있어요.</p></div></div><div class="quick-actions"><button class="quick-action" data-action="add-house"><span class="qa-icon">＋</span><span><strong>집 기록 추가</strong><small>새로 본 집을 저장해요</small></span></button><button class="quick-action" data-nav="compare"><span class="qa-icon">⇄</span><span><strong>집 비교하기</strong><small>월 고정비와 하자 비교</small></span></button><button class="quick-action" data-nav="contract"><span class="qa-icon">▣</span><span><strong>계약 준비</strong><small>확인 질문과 조건 정리</small></span></button><button class="quick-action" data-nav="fee"><span class="qa-icon">₩</span><span><strong>중개보수 계산</strong><small>상한요율과 예상액 계산</small></span></button></div><div class="inline-info mt-16">🔒 기록과 첨부 파일은 이 브라우저의 기기 저장소에 보관됩니다. 정기적으로 JSON 백업과 첨부 파일 다운로드를 해두세요.</div></section></div>`;
}
function renderRecords(){
  return `${pageHead('PROPERTY RECORDS','내가 본 집 기록','각 집의 조건과 현장 점검 내용을 한곳에 모아 관리해요.',`<button class="primary-button" data-action="add-house">＋ 집 추가하기</button>`)}${houses.length?`<div class="grid record-cards">${houses.map(houseCard).join('')}</div>`:noHouseEmpty()}`;
}
function renderDetail(){
  const h=getHouse(selectedHouseId);if(!h){currentView='records';return renderRecords();}
  const s=checklistStats(h);const tabs=[['info','기본 정보'],['checklist','현장 점검표'],['rooms','공간 · 사진'],['defects','하자 기록'],['memo','메모']];
  let body='';
  if(detailTab==='info')body=renderHouseInfo(h);
  if(detailTab==='checklist')body=renderChecklist(h);
  if(detailTab==='rooms')body=renderRooms(h);
  if(detailTab==='defects')body=renderDefects(h);
  if(detailTab==='memo')body=renderMemo(h);
  return `<div class="detail-top"><button class="back-button" data-action="open-records" aria-label="집 목록으로 돌아가기">←</button><div style="min-width:0"><h1>${esc(h.name)}</h1><p>${esc(h.address||'주소 미입력')} · 방문 ${formatDate(h.visitedOn)}</p></div><div class="page-actions"><button class="secondary-button" data-action="print-house">인쇄 / PDF</button></div></div><div class="card" style="padding:0 17px 0"><div class="tabs">${tabs.map(([id,label])=>`<button class="tab-button ${detailTab===id?'active':''}" data-tab="${id}">${label}${id==='defects'&&unresolvedDefects(h).length?` · ${unresolvedDefects(h).length}`:''}</button>`).join('')}</div></div><div class="card detail-panel mt-16"><div class="progress-row"><span>현장 점검 진행률</span><strong>${s.done}/${s.total} · ${s.pct}%</strong></div><div class="progress-track"><div class="progress-fill" style="width:${s.pct}%"></div></div><div class="mt-16">${body}</div></div>`;
}
function renderHouseInfo(h){
  return `<div class="panel-head"><div><h2>집 기본 정보</h2><p>방문 후 알게 된 내용을 수정할 수 있어요.</p></div>${h.isCandidate?badge('계약 후보로 지정됨','blue'):''}</div><form id="house-info-form" class="form-stack"><input type="hidden" name="id" value="${h.id}"><div class="form-grid two"><label class="field"><span>집 이름 *</span><input required name="name" maxlength="60" value="${esc(h.name)}"></label><label class="field"><span>방문 날짜</span><input type="date" name="visitedOn" value="${esc(h.visitedOn||'')}"></label></div><label class="field"><span>주소</span><input name="address" maxlength="180" value="${esc(h.address)}" placeholder="주소를 입력하세요"></label><div class="form-grid three"><label class="field"><span>보증금 (원)</span><input type="number" min="0" name="deposit" value="${number(h.deposit)}"></label><label class="field"><span>월세 (원)</span><input type="number" min="0" name="rent" value="${number(h.rent)}"></label><label class="field"><span>관리비 (원/월)</span><input type="number" min="0" name="maintenance" value="${number(h.maintenance)}"></label></div><label class="field"><span>건물 유형</span><select name="propertyType"><option ${h.propertyType==='주택'?'selected':''}>주택</option><option ${h.propertyType==='오피스텔'?'selected':''}>오피스텔</option><option ${h.propertyType==='기타'?'selected':''}>기타</option></select></label><div class="form-actions"><button class="danger-button" type="button" data-action="delete-house" data-id="${h.id}">집 기록 삭제</button><button class="secondary-button" type="button" data-action="toggle-candidate" data-id="${h.id}">${h.isCandidate?'계약 후보 해제':'계약 후보로 지정'}</button><button class="primary-button" type="submit">변경사항 저장</button></div></form>`;
}
function renderChecklist(h){
  const groups=CHECK_GROUPS.map(g=>{const done=g.items.filter(([id])=>h.checks?.[id]).length;return `<section class="check-category"><div class="check-category-head"><strong>${esc(g.title)}</strong><small>${done}/${g.items.length} 확인</small></div><div class="check-items">${g.items.map(([id,label])=>`<label class="check-item"><input type="checkbox" data-check-id="${id}" ${h.checks?.[id]?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div></section>`;}).join('');
  return `<div class="panel-head"><div><h2>현장 점검 체크리스트</h2><p>직접 확인한 항목만 체크하세요. 미확인은 완료로 표시하지 않아도 됩니다.</p></div><span class="tag blue">${checklistStats(h).pct}% 완료</span></div>${groups}<div class="inline-warning">체크리스트는 현장 확인을 돕는 개인 기록입니다. 등기·건축물대장·법적 권리관계나 시설의 안전성을 검증하지 않습니다.</div>`;
}
function renderRooms(h){
  return `<div class="panel-head"><div><h2>공간별 사진과 상태</h2><p>공간별로 사진 원본과 간단한 확인 항목을 저장해요.</p></div><span class="tag">사진 원본은 기기에 저장</span></div><div class="grid room-grid">${ROOMS.map(r=>{const photos=attachmentList(h.id,'room',r.id);const checks=h.roomChecks?.[r.id]||{};const done=r.checks.filter((_,i)=>checks[i]).length;return `<article class="card room-card"><div class="room-card-head"><h3>${esc(r.name)}</h3><small class="muted">${done}/${r.checks.length} 확인</small></div><div class="room-checks">${r.checks.map((label,i)=>`<label class="room-check"><input type="checkbox" data-room-check="${r.id}" data-room-check-index="${i}" ${checks[i]?'checked':''}>${esc(label)}</label>`).join('')}</div><div class="photo-grid">${photos.map(p=>`<div class="photo-tile"><img src="${attachmentUrl(p)}" alt="${esc(r.name)} 사진"><button class="download-photo" title="사진 다운로드" aria-label="${esc(p.name)} 다운로드" data-action="download-attachment" data-id="${p.id}">↓</button><button title="사진 삭제" aria-label="${esc(p.name)} 삭제" data-action="delete-attachment" data-id="${p.id}">×</button></div>`).join('')}<label class="upload-tile" title="${esc(r.name)} 사진 추가">＋<small>사진 추가</small><input type="file" accept="image/*" multiple data-upload-room="${r.id}"></label><button type="button" class="camera-upload" data-camera-room="${r.id}" aria-label="카메라로 ${esc(r.name)} 사진 촬영">카메라</button></div><div class="help-text mt-12">${photos.length}장 첨부됨 · 원본 이미지는 JSON 백업에 포함되지 않아요.</div></article>`;}).join('')}</div>`;
}
function renderDefects(h){
  const list=(h.defects||[]).length?(h.defects||[]).map(d=>`<article class="defect-item"><form class="defect-edit-form" data-defect-id="${esc(d.id)}"><div class="defect-top"><div style="flex:1;min-width:0"><label class="field"><span>하자 제목</span><input name="title" value="${esc(d.title)}" required maxlength="100"></label><div class="form-grid three mt-12"><label class="field"><span>공간</span><select name="room">${ROOMS.map(r=>`<option ${d.room===r.name?'selected':''}>${r.name}</option>`).join('')}<option ${d.room==='공용공간'?'selected':''}>공용공간</option><option ${d.room==='기타'?'selected':''}>기타</option></select></label><label class="field"><span>우선순위</span><select name="priority"><option ${d.priority==='높음'?'selected':''}>높음</option><option ${d.priority==='보통'?'selected':''}>보통</option><option ${d.priority==='낮음'?'selected':''}>낮음</option></select></label><label class="field"><span>처리 상태</span><select name="status"><option ${d.status==='미해결'?'selected':''}>미해결</option><option ${d.status==='협의 중'?'selected':''}>협의 중</option><option ${d.status==='완료'?'selected':''}>완료</option></select></label></div><label class="field mt-12"><span>메모</span><textarea name="note" rows="2" placeholder="위치, 크기, 중개사 설명 등">${esc(d.note||'')}</textarea></label></div><div class="defect-actions"><button class="tiny-button" type="submit">저장</button><button class="tiny-button" type="button" data-action="delete-defect" data-id="${esc(d.id)}">삭제</button></div></div></form><div class="defect-meta mt-12">${badge(d.room)}${badge(`우선순위 ${d.priority}`,d.priority==='높음'?'red':d.priority==='보통'?'amber':'')}${badge(d.status,d.status==='완료'?'green':d.status==='협의 중'?'amber':'red')}</div><div class="photo-grid mt-12">${attachmentList(h.id,'defect').filter(a=>a.defectId===d.id).map(a=>`<div class="photo-tile"><img src="${attachmentUrl(a)}" alt="하자 사진"><button class="download-photo" data-action="download-attachment" data-id="${a.id}" aria-label="하자 사진 다운로드">↓</button><button data-action="delete-attachment" data-id="${a.id}" aria-label="사진 삭제">×</button></div>`).join('')}<label class="upload-tile">＋<small>하자 사진</small><input type="file" accept="image/*" multiple data-upload-defect="${d.id}"></label><button type="button" class="camera-upload" data-camera-defect="${d.id}" aria-label="하자 사진 촬영">카메라</button></div></article>`).join(''):`<div class="empty-state"><div class="empty-illustration">✓</div><h3>아직 등록된 하자가 없어요</h3><p>벽지·누수·창호 등 다시 확인하거나 수리를 요청할 부분을 기록하세요.</p></div>`;
  return `<div class="panel-head"><div><h2>하자 기록</h2><p>제목·공간·우선순위·처리 상태와 사진을 남겨두세요.</p></div><span class="tag ${unresolvedDefects(h).length?'red':'green'}">미해결 ${unresolvedDefects(h).length}건</span></div><form id="new-defect-form" class="card section-card form-stack mb-12"><strong style="font-size:12px">＋ 하자 추가</strong><div class="form-grid two"><label class="field"><span>하자 제목 *</span><input name="title" required placeholder="예: 안방 창문 하단 결로 흔적"></label><label class="field"><span>공간</span><select name="room">${ROOMS.map(r=>`<option>${r.name}</option>`).join('')}<option>공용공간</option><option>기타</option></select></label></div><div class="form-grid two"><label class="field"><span>우선순위</span><select name="priority"><option>보통</option><option>높음</option><option>낮음</option></select></label><label class="field"><span>처리 상태</span><select name="status"><option>미해결</option><option>협의 중</option><option>완료</option></select></label></div><label class="field"><span>메모</span><textarea name="note" rows="2" placeholder="확인 위치, 중개사 답변, 수리 요청 내용"></textarea></label><div class="form-actions"><button class="primary-button" type="submit">하자 기록 추가</button></div></form><div class="defect-list">${list}</div>`;
}
function renderMemo(h){
  return `<form id="memo-form" class="form-stack"><div class="panel-head"><div><h2>자유 메모</h2><p>중개사와 나눈 이야기, 주변 분위기, 다시 확인할 질문을 적어두세요.</p></div></div><label class="field"><span>메모 내용</span><textarea name="memo" rows="12" placeholder="예: 관리비에 인터넷 포함 여부 확인하기\n밤 시간대 주변 소음 다시 확인하기">${esc(h.memo||'')}</textarea></label><div class="form-actions"><span class="help-text" style="margin-right:auto">수정 후 저장 버튼을 눌러주세요.</span><button class="primary-button" type="submit">메모 저장</button></div></form>`;
}

function renderCompare(){
  const selected=houses.filter(h=>compareIds.includes(h.id));
  if(!houses.length)return `${pageHead('PROPERTY COMPARISON','집 비교하기','방문한 집을 선택해 조건과 점검 상태를 나란히 비교해요.')}${noHouseEmpty()}`;
  const lowest=selected.length?Math.min(...selected.map(monthlyFixed)):null;
  const rows=[['주소',h=>esc(h.address||'미입력')],['방문일',h=>formatDate(h.visitedOn)],['보증금',h=>money(h.deposit)],['월세',h=>money(h.rent)],['관리비',h=>money(h.maintenance)],['월 고정비',h=>money(monthlyFixed(h))],['점검률',h=>`${checklistStats(h).pct}%`],['미해결 하자',h=>`${unresolvedDefects(h).length}건`]];
  return `${pageHead('PROPERTY COMPARISON','한눈에 비교해 보기','비교할 집을 2곳 이상 선택하면 월 고정비와 점검 상태를 볼 수 있어요.')}<section class="card section-card mb-12"><div class="section-title"><div><h2>비교할 집 선택</h2><p>여러 집을 선택할 수 있어요. 2~4곳을 권장해요.</p></div><span class="tag blue">${selected.length}곳 선택</span></div><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:8px">${houses.map(h=>`<label class="question-row"><input type="checkbox" data-compare-id="${h.id}" ${compareIds.includes(h.id)?'checked':''}><span><strong>${esc(h.name)}</strong><small>${esc(h.address||'주소 미입력')}</small></span></label>`).join('')}</div></section>${selected.length?`<section class="card section-card"><div class="section-title"><div><h2>선택한 집 비교표</h2><p>월 고정비 = 월세 + 관리비</p></div><button class="secondary-button" data-action="print-compare">인쇄 / PDF</button></div><div class="compare-wrap"><table class="compare-table"><thead><tr><th>비교 항목</th>${selected.map(h=>`<th>${esc(h.name)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label,fn])=>`<tr><th>${label}</th>${selected.map(h=>`<td class="${label==='월 고정비'&&monthlyFixed(h)===lowest?'lowest':''}">${label==='월 고정비'&&monthlyFixed(h)===lowest?'★ ':''}${fn(h)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="inline-info mt-16">★ 월 고정비가 가장 낮은 집을 표시했습니다. 월 고정비에는 월세와 관리비만 포함하며, 전기·가스·수도·인터넷 등 공과금과 별도 비용은 포함하지 않습니다.</div></section>`:`<div class="empty-state"><div class="empty-illustration">⇄</div><h3>비교할 집을 선택해 주세요</h3><p>위 목록에서 비교할 집을 체크하면 조건 비교표가 나타납니다.</p></div>`}`;
}
function selectedContractHouse(){return getHouse(contractHouseId)||houses.find(h=>h.isCandidate)||houses[0]||null;}
function renderContract(){
  if(!houses.length)return `${pageHead('CONTRACT ASSISTANT','계약 도우미','마음에 드는 집을 계약 후보로 정하고 세 단계로 준비해요.')}${noHouseEmpty()}`;
  const h=selectedContractHouse();if(!h)return noHouseEmpty();ensureContract(h);
  contractStep=Math.max(1,Math.min(3,Number(h.contract.step)||contractStep||1));
  const c=h.contract;
  const selector=`<label class="field" style="max-width:360px"><span>계약 준비할 집 선택</span><select id="contract-house-select">${houses.map(x=>`<option value="${x.id}" ${x.id===h.id?'selected':''}>${esc(x.name)}${x.isCandidate?' · 후보':''}</option>`).join('')}</select></label>`;
  const steps=[['서류 · 권리 확인','계약 전 질문을 체크해요'],['계약 조건 정리','금액과 일정·계좌를 기록해요'],['특약 협의 초안','요청할 내용을 문장으로 정리해요']];
  const stepper=`<aside class="card step-card">${steps.map((s,i)=>`<button class="step-item ${contractStep===i+1?'active':''}" data-contract-step="${i+1}"><span class="step-no">${i+1}</span><span class="step-text"><strong>${s[0]}</strong><small>${s[1]}</small></span></button>`).join('')}</aside>`;
  let content='';if(contractStep===1)content=renderPrecheck(h);if(contractStep===2)content=renderContractTerms(h);if(contractStep===3)content=renderClauses(h);
  return `${pageHead('CONTRACT ASSISTANT','계약 준비를 세 단계로','계약 후보 '+(h.isCandidate?'로 지정된 ':'로 선택한 ')+h.name+'의 준비 내용을 정리합니다.',`<button class="secondary-button" data-action="print-contract">인쇄 / PDF</button>`)}<div class="mb-12">${selector}</div><div class="contract-layout">${stepper}<section class="card step-content">${content}</section></div><div class="inline-warning mt-16">중요: 이 도구는 개인 확인용 기록과 협의 문구 초안을 제공합니다. 등기·권리관계·보증 가입 가능성·계약의 법적 안전성 또는 특약의 법적 효력을 자동 판정하지 않습니다. 실제 계약 전 공인중개사·보증기관·법률 전문가에게 최신 자료를 확인하세요.</div>`;
}
function renderPrecheck(h){
  ensureContract(h);const pre=h.contract.precheck||{};const all=PRECHECK_GROUPS.flatMap(g=>g.items);const done=all.filter(([id])=>pre[id]).length;
  return `<h2>1. 계약 전 서류와 권리 확인</h2><p class="lead">문서를 직접 발급·열람하고 확인한 항목만 표시하세요. 체크가 끝나지 않은 질문은 계약 전 다시 확인할 목록으로 남습니다.</p><div class="progress-row"><span>확인 완료</span><strong>${done}/${all.length}</strong></div><div class="progress-track mb-12"><div class="progress-fill" style="width:${Math.round(done/all.length*100)}%"></div></div>${PRECHECK_GROUPS.map(g=>`<div class="question-group"><h3>${esc(g.title)}</h3><div class="question-list">${g.items.map(([id,title,desc])=>`<label class="question-row"><input type="checkbox" data-precheck="${id}" ${pre[id]?'checked':''}><span>${esc(title)}<small>${esc(desc)}</small></span></label>`).join('')}</div></div>`).join('')}<div class="form-actions"><button class="primary-button" data-action="contract-next">다음: 계약 조건 정리 →</button></div>`;
}
function renderContractTerms(h){
  ensureContract(h);const t=h.contract.terms||{};
  const val=(key,fallback='')=>esc(t[key]??fallback);
  return `<h2>2. 계약 조건 정리</h2><p class="lead">구두로 합의한 조건과 실제 계약서에 적힌 조건이 일치하는지 비교할 수 있도록 정리하세요.</p><form id="contract-terms-form" class="form-stack"><div class="form-grid two"><label class="field"><span>임대인 성명</span><input name="landlord" value="${val('landlord')}" placeholder="등기상 소유자와 대조"></label><label class="field"><span>계약일</span><input type="date" name="contractDate" value="${val('contractDate')}"></label></div><div class="form-grid two"><label class="field"><span>임대차 시작일</span><input type="date" name="startDate" value="${val('startDate')}"></label><label class="field"><span>임대차 종료일</span><input type="date" name="endDate" value="${val('endDate')}"></label></div><div class="form-grid three"><label class="field"><span>보증금 (원)</span><input type="number" name="deposit" min="0" value="${val('deposit',h.deposit)}"></label><label class="field"><span>월세 (원)</span><input type="number" name="rent" min="0" value="${val('rent',h.rent)}"></label><label class="field"><span>관리비 (원/월)</span><input type="number" name="maintenance" min="0" value="${val('maintenance',h.maintenance)}"></label></div><label class="field"><span>관리비 포함 항목</span><input name="maintenanceItems" value="${val('maintenanceItems')}" placeholder="예: 인터넷, 공동전기, 청소비 (확인한 항목만)"></label><div class="form-grid two"><label class="field"><span>계약금 지급액·일정</span><input name="depositSchedule" value="${val('depositSchedule')}" placeholder="예: 계약일 10% 지급"></label><label class="field"><span>잔금 지급일·금액</span><input name="balanceSchedule" value="${val('balanceSchedule')}" placeholder="예: 입주일 잔금 지급"></label></div><div class="form-grid two"><label class="field"><span>입금 계좌 명의</span><input name="accountHolder" value="${val('accountHolder')}" placeholder="등기상 임대인과 대조"></label><label class="field"><span>은행·계좌 확인 메모</span><input name="accountMemo" value="${val('accountMemo')}" placeholder="계좌번호는 안전한 별도 수단에 보관 권장"></label></div><div class="form-grid two"><label class="field"><span>중개보수 협의액 (원)</span><input type="number" min="0" name="brokerFee" value="${val('brokerFee')}" placeholder="미정이면 비워두기"></label><label class="field"><span>중개보수 지급 시점</span><input name="brokerFeeDate" value="${val('brokerFeeDate')}" placeholder="예: 잔금일"></label></div><label class="field"><span>기타 계약 조건 메모</span><textarea name="otherTerms" rows="3">${val('otherTerms')}</textarea></label><div class="form-actions"><button type="button" class="secondary-button" data-action="contract-prev">← 이전 단계</button><button type="submit" class="primary-button">조건 저장 후 다음 단계 →</button></div></form>`;
}
function renderClauses(h){
  ensureContract(h);const cl=h.contract.clauses;const unresolved=unresolvedDefects(h);
  return `<h2>3. 특약·합의 항목 정리</h2><p class="lead">실제로 합의할 항목을 고르면 협의용 초안을 만듭니다. 체크된 문구를 계약서에 그대로 넣기 전에 사실관계와 표현을 확인하세요.</p>${unresolved.length?`<div class="inline-warning mb-12"><strong>집 기록에서 가져온 미해결 하자 ${unresolved.length}건</strong><ul style="margin:7px 0 0;padding-left:18px">${unresolved.map(d=>`<li>${esc(d.room)} · ${esc(d.title)} (${esc(d.status)})</li>`).join('')}</ul>초안 생성 시 하자 내역을 참고 문단으로 자동 추가합니다. 실제 수리 범위·기한·비용 부담을 임대인과 구체적으로 합의하세요.</div>`:''}<div class="clause-options">${CLAUSE_OPTIONS.map(([id,label])=>`<label class="clause-option"><input type="checkbox" data-clause="${id}" ${cl.selected.includes(id)?'checked':''}><span>${esc(label)}</span></label>`).join('')}</div><label class="field mt-16"><span>추가로 넣을 합의 항목</span><textarea id="clause-custom" rows="3" placeholder="예: 에어컨 필터 청소 및 작동 확인 후 인도">${esc(cl.custom||'')}</textarea></label><div class="form-actions"><button class="secondary-button" data-action="contract-prev">← 이전 단계</button><button class="primary-button" data-action="generate-clauses">협의 문구 초안 만들기</button></div><label class="field mt-16"><span>협의용 문구 초안 — 직접 수정 가능</span><textarea class="draft-area" id="clause-draft" placeholder="항목을 선택하고 초안 만들기를 눌러주세요.">${esc(cl.draft||'')}</textarea><span class="field-hint">수정한 초안은 ‘초안 저장’ 버튼으로 기록됩니다. 법률 검토를 거친 계약서 문구가 아닙니다.</span></label><div class="form-actions"><button class="secondary-button" data-action="copy-draft">초안 복사</button><button class="primary-button" data-action="save-draft">초안 저장</button></div>`;
}

function renderDocuments(){
  if(!houses.length)return `${pageHead('DOCUMENT VAULT','서류 보관함','집별 계약 관련 서류와 사진 원본을 기기에 보관해요.')}${noHouseEmpty()}`;
  const h=getHouse(documentHouseId)||houses[0];documentHouseId=h.id;
  const docs=attachmentList(h.id,'document');
  return `${pageHead('DOCUMENT VAULT','서류 보관함','PDF와 사진을 집별로 보관하고 필요할 때 내려받거나 삭제할 수 있어요.') }<section class="card section-card mb-12"><div class="form-grid two"><label class="field"><span>집 선택</span><select id="document-house-select">${houses.map(x=>`<option value="${x.id}" ${x.id===h.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><label class="field"><span>서류 분류</span><select id="document-category-select">${DOC_CATEGORIES.map(x=>`<option ${documentCategory===x?'selected':''}>${x}</option>`).join('')}</select></label></div><div class="mt-16"><label class="upload-tile" style="aspect-ratio:auto;min-height:78px;flex-direction:row;gap:12px"><span>＋</span><span style="display:flex;flex-direction:column;align-items:flex-start"><strong style="font-size:12px">파일 추가하기</strong><small>PDF · JPG · PNG 우선 지원, 다른 형식도 보관 가능</small></span><input type="file" multiple data-upload-document></label></div></section><section class="card section-card"><div class="section-title"><div><h2>${esc(h.name)} 보관 파일</h2><p>파일 원본을 IndexedDB에 저장합니다. 저장 공간은 브라우저와 기기의 제한을 받습니다.</p></div><span class="tag blue">${docs.length}개</span></div>${docs.length?`<div class="document-list">${docs.map(a=>{const ext=(a.name.split('.').pop()||'FILE').slice(0,4).toUpperCase();return `<div class="document-row"><span class="file-icon">${esc(ext)}</span><span class="document-main"><strong>${esc(a.name)}</strong><small>${esc(a.category||'기타')} · ${formatBytes(a.size)} · ${formatDate(a.addedOn)}</small><small>${esc(a.type||'파일 형식 미상')} · ${a.type?.startsWith('image/')||a.type==='application/pdf'?'미리보기 가능':'미리보기가 지원되지 않을 수 있음'}</small></span><div class="document-actions">${a.type?.startsWith('image/')||a.type==='application/pdf'?`<button class="tiny-button" data-action="preview-attachment" data-id="${a.id}">미리보기</button>`:''}<button class="tiny-button" data-action="download-attachment" data-id="${a.id}">다운로드</button><button class="tiny-button" data-action="delete-attachment" data-id="${a.id}">삭제</button></div></div>`;}).join('')}</div>`:`<div class="empty-state"><div class="empty-illustration">▧</div><h3>아직 보관된 서류가 없어요</h3><p>등기사항전부증명서, 건축물대장, 계약서 초안, 중개대상물 확인·설명서 등을 파일 원본으로 저장하세요.</p></div>`}</section><div class="inline-warning mt-16">이 보관함은 파일을 기기에 저장하는 기능입니다. 문서를 자동 판독하거나 진위·권리관계를 확인하지 않습니다. JSON 백업에는 첨부 파일 원본이 포함되지 않으므로 파일은 각각 다운로드해 별도 백업하세요.</div>`;
}
function formatBytes(bytes){if(!Number.isFinite(bytes))return '크기 미상';if(bytes<1024)return `${bytes} B`;if(bytes<1024*1024)return `${(bytes/1024).toFixed(1)} KB`;return `${(bytes/1024/1024).toFixed(1)} MB`;}

function renderFee(){
  const result=feeMath(feeState);
  return `${pageHead('BROKERAGE FEE','중개보수 예상액 계산','서울시 주택 임대차 요율표를 기본 참고값으로 계산합니다. 실제 적용 기준은 지역·건물 유형에 따라 확인하세요.')}<div class="fee-layout"><section class="card section-card"><div class="panel-head"><div><h2>계산 조건</h2><p>지역·건물 유형과 협의 결과에 맞게 요율과 금액을 수정할 수 있어요.</p></div></div><div class="form-stack"><div class="form-grid two"><label class="field"><span>건물 유형</span><select id="fee-property"><option value="house" ${feeState.propertyType==='house'?'selected':''}>주택</option><option value="officetel" ${feeState.propertyType==='officetel'?'selected':''}>오피스텔 (85㎡ 이하 등 요건 충족)</option><option value="officetel-other" ${feeState.propertyType==='officetel-other'?'selected':''}>그 외 오피스텔</option><option value="other" ${feeState.propertyType==='other'?'selected':''}>주택·오피스텔 외</option></select></label><label class="field"><span>거래 유형</span><select id="fee-transaction"><option value="monthly" ${feeState.transaction==='monthly'?'selected':''}>월세</option><option value="jeonse" ${feeState.transaction==='jeonse'?'selected':''}>전세</option></select></label></div><div class="form-grid two"><label class="field"><span>보증금 (원)</span><input id="fee-deposit" type="number" min="0" step="10000" value="${feeState.deposit}" inputmode="numeric"></label><label class="field"><span>월세 (원)</span><input id="fee-rent" type="number" min="0" step="10000" value="${feeState.transaction==='jeonse'?0:feeState.rent}" ${feeState.transaction==='jeonse'?'disabled':''} inputmode="numeric"></label></div><div class="inline-info">월세 거래금액은 보증금 + 월세×100으로 계산합니다. 합산 금액이 5천만 원 미만이면 월세×70을 적용합니다. 계산 기준은 서울시 안내표를 참고합니다.</div><div class="form-grid two"><label class="field"><span>상한요율 직접 입력 (%)</span><input id="fee-cap-rate" type="number" min="0" max="10" step="0.01" value="${feeState.capRate}"></label><label class="field"><span>한도액 직접 입력 (원, 없으면 0)</span><input id="fee-cap-limit" type="number" min="0" step="10000" value="${feeState.capLimit}"><small class="field-hint">서울시 주택의 구간별 한도액이 기본 적용됩니다. 다른 지역은 해당 조례를 확인해 수정하세요.</small></label></div><div class="field"><span>협의 금액 입력 방식</span><div class="form-grid two"><label class="question-row"><input type="radio" name="fee-mode" value="rate" ${feeState.mode==='rate'?'checked':''}><span>협의 요율(%)</span></label><label class="question-row"><input type="radio" name="fee-mode" value="amount" ${feeState.mode==='amount'?'checked':''}><span>협의 금액(원)</span></label></div></div>${feeState.mode==='rate'?`<label class="field"><span>협의한 요율 (%)</span><input id="fee-agreed-rate" type="number" min="0" max="10" step="0.01" value="${feeState.agreedRate}"></label>`:`<label class="field"><span>협의한 중개보수 (원)</span><input id="fee-agreed-amount" type="number" min="0" step="1000" value="${feeState.agreedAmount}"></label>`}<div class="form-actions"><button class="secondary-button" data-action="fee-reset">서울시 참고값으로 초기화</button><button class="primary-button" data-action="fee-calc">다시 계산</button></div></div></section><aside class="card fee-results"><div class="section-title"><div><h2>계산 결과</h2><p>입력한 조건 기준 예상액</p></div><span class="tag blue">예상치</span></div><div id="fee-result-content">${renderFeeResult(result)}</div></aside></div><div class="inline-warning mt-16">이 계산기는 서울시 주택 임대차 안내표를 참고한 추정 도구입니다. 전국 공통 확정요율이 아닙니다. 주택·오피스텔·비주택 여부, 해당 시·도 조례, 거래금액 산정과 한도액을 실제 계약 지역에서 확인하세요. 중개보수는 협의로 정하며 부가가치세가 별도로 부과될 수 있습니다. 아래 결과의 부가세 포함액은 10%를 추가한다고 가정한 참고값입니다.</div>`;
}
function renderFeeResult(r){
  const warn=r.above?`<div class="inline-warning mb-12">입력한 협의 예상액이 입력한 상한 기준 금액을 초과합니다. 요율·한도액·적용 지역을 다시 확인하세요.</div>`:'';
  return `${warn}<div class="fee-result-main"><span>협의 예상 중개보수</span><strong>${money(r.agreed)}</strong></div><div class="result-line"><span>서울시 참고 요율</span><strong>${r.ref.rate}% · ${esc(r.ref.desc)}</strong></div><div class="result-line"><span>상한 기준 거래금액</span><strong>${money(r.basis)}</strong></div><div class="result-line"><span>월세 거래금액 산식</span><strong>${esc(r.conversion)}</strong></div><div class="result-line"><span>입력한 상한요율</span><strong>${r.capRate}%</strong></div><div class="result-line"><span>입력한 상한 기준 금액</span><strong>${money(r.capAmount)}</strong></div><div class="result-line"><span>협의 예상액 산정</span><strong>${money(r.agreed)}</strong></div><div class="result-line"><span>부가세 10% 가정액</span><strong>${money(r.vat)}</strong></div><div class="result-line" style="border:0"><span><strong>부가세 포함 가정 합계</strong></span><strong style="color:var(--blue);font-size:16px">${money(r.total)}</strong></div>${r.rateAbove?`<div class="inline-warning mt-12">협의 요율이 입력한 상한요율보다 높습니다. 상한요율과 합의 내용을 확인하세요.</div>`:''}<p class="help-text mt-12">참고요율과 입력한 상한요율은 구분해 표시했습니다. 한도액이 설정된 경우 상한 기준 금액은 요율 계산액과 한도액 중 작은 금액으로 표시합니다.</p>`;
}

function renderGuide(){
  return `${pageHead('TRUST & SOURCES','신뢰 안내와 공식 출처','공식 제도 안내와 개인 점검용 도구의 범위를 구분합니다.')}<section class="card guide-block"><span class="badge-label">LOCAL FIRST · PRIVACY</span><h3>기록은 내 기기 안에 보관됩니다</h3><p>zip9는 서버·계정·외부 AI·API를 사용하지 않습니다. 집 기록과 사진·서류 원본은 현재 브라우저의 IndexedDB에 저장됩니다. 같은 기기의 같은 브라우저에서 접근할 수 있으며 브라우저 데이터 삭제·기기 변경·저장 공간 정리 시 기록이 사라질 수 있습니다.</p><ul><li>JSON 백업에는 집 기록·점검표·하자·계약 준비 내용이 포함됩니다.</li><li>JSON 백업에는 사진과 문서 원본이 포함되지 않습니다. 보관함에서 파일마다 내려받아 별도 보관하세요.</li><li>저장 용량은 브라우저와 기기 정책에 따릅니다. 저장 실패 알림이 나오면 첨부 파일을 줄이고 백업을 진행하세요.</li></ul></section><section class="card guide-block"><span class="badge-label">OFFICIAL INFORMATION</span><h3>공식 제도 안내</h3><p>법령·신고 제도·보증 안내는 개정될 수 있습니다. 계약일과 실제 물건 주소를 기준으로 최신 내용을 다시 확인하세요.</p><div class="source-list"><a class="source-link" href="https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1031157321" target="_blank" rel="noopener noreferrer"><span><strong>주택임대차보호법 제3조의7</strong><small>임대인의 정보 제시 의무 — 확정일자·차임·보증금 정보, 납세증명서 등</small></span><span>↗</span></a><a class="source-link" href="https://rtms.molit.go.kr/main/serviceInfo.do" target="_blank" rel="noopener noreferrer"><span><strong>국토교통부 부동산거래관리시스템</strong><small>주택 임대차계약 신고 서비스 안내 및 온라인 신고</small></span><span>↗</span></a><a class="source-link" href="https://www.khug.or.kr/hug/web/ig/dr/igdr000001.jsp?tabId=1" target="_blank" rel="noopener noreferrer"><span><strong>HUG 전세보증금반환보증</strong><small>보증 상품·신청 요건·심사 관련 공식 안내</small></span><span>↗</span></a><a class="source-link" href="https://land.seoul.go.kr/land/broker/brokerageCommission.do" target="_blank" rel="noopener noreferrer"><span><strong>서울시 부동산 중개보수 안내</strong><small>서울시 요율표·거래금액 산정·적용기준</small></span><span>↗</span></a></div></section><section class="card guide-block"><span class="badge-label">PERSONAL CHECKLIST</span><h3>개인 확인용 체크리스트와 법적 판단은 다릅니다</h3><p>집 점검표·서류 체크·비교표는 방문 기록을 빠뜨리지 않도록 돕는 개인 확인 도구입니다. 등기부나 건축물대장의 내용을 읽거나 진위를 확인하지 않으며, 권리관계·보증 가입 가능성·건축물의 적법성·계약의 안전성·특약의 법적 효력을 판정하지 않습니다.</p><p>특약 초안은 당사자 사이에서 협의할 주제를 문장으로 정리한 초안입니다. 반드시 임대인과 실제 합의하고, 공인중개사 및 필요 시 법률 전문가에게 검토받으세요.</p></section><section class="card guide-block"><span class="badge-label">DATA BACKUP</span><h3>백업과 복원</h3><p>상단의 내보내기 버튼 또는 아래 버튼으로 JSON을 저장하세요. JSON 복원은 기록 데이터를 불러옵니다. 같은 ID가 이미 있을 때 덮어쓸지 선택할 수 있습니다.</p><div class="page-actions"><button class="primary-button" data-action="export-backup">백업 JSON 내보내기</button><button class="secondary-button" data-action="import-backup">백업 JSON 불러오기</button></div><label class="question-row mt-12"><input type="checkbox" id="overwrite-import"><span>불러오는 JSON과 ID가 같은 기록은 기존 기록을 덮어쓰기</span></label><p class="help-text">첨부 파일 원본은 별도로 내려받고 다시 첨부해야 합니다.</p></section>`;
}

function openHouse(id){
  const h=getHouse(id);if(!h)return;selectedHouseId=id;currentView='detail';detailTab='info';h.lastViewedAt=new Date().toISOString();h.updatedAt=new Date().toISOString();dbPut(STORE_HOUSES,h).catch(handleStorageError);render();
}
function showHouseModal(id=null){
  const form=document.getElementById('house-form');form.reset();form.elements.id.value='';
  const modal=document.getElementById('modal-backdrop');
  if(id){const h=getHouse(id);if(!h)return;document.getElementById('modal-title').textContent='집 기록 수정';form.elements.id.value=h.id;form.elements.name.value=h.name||'';form.elements.visitedOn.value=h.visitedOn||'';form.elements.address.value=h.address||'';form.elements.deposit.value=h.deposit||0;form.elements.rent.value=h.rent||0;form.elements.maintenance.value=h.maintenance||0;form.elements.propertyType.value=h.propertyType||'주택';}
  else{document.getElementById('modal-title').textContent='새 집 기록';form.elements.visitedOn.value=todayISO();}
  modal.hidden=false;setTimeout(()=>form.elements.name.focus(),20);
}
function closeModal(){document.getElementById('modal-backdrop').hidden=true;}
async function saveHouseRecord(data){
  const id=data.get('id');let h=id?getHouse(id):null;
  if(h){h.name=String(data.get('name')||'').trim();h.visitedOn=String(data.get('visitedOn')||'');h.address=String(data.get('address')||'').trim();h.deposit=number(data.get('deposit'));h.rent=number(data.get('rent'));h.maintenance=number(data.get('maintenance'));h.propertyType=String(data.get('propertyType')||'주택');h.updatedAt=new Date().toISOString();}
  else{h=createHouse({name:String(data.get('name')||''),visitedOn:String(data.get('visitedOn')||''),address:String(data.get('address')||''),deposit:data.get('deposit'),rent:data.get('rent'),maintenance:data.get('maintenance'),propertyType:String(data.get('propertyType')||'주택')});}
  try{await dbPut(STORE_HOUSES,h);if(!id){selectedHouseId=h.id;currentView='detail';detailTab='info';}await reloadData();closeModal();toast(id?'집 정보를 수정했습니다.':'새 집 기록을 저장했습니다.');}
  catch(e){handleStorageError(e);}
}
async function persistHouse(h,message='변경사항을 저장했습니다.'){
  if(!h)return;h.updatedAt=new Date().toISOString();
  try{await dbPut(STORE_HOUSES,h);const i=houses.findIndex(x=>x.id===h.id);if(i>=0)houses[i]=h;else houses.push(h);setSaveStatus();render();toast(message);}
  catch(e){handleStorageError(e);}
}
async function deleteHouse(id){
  const h=getHouse(id);if(!h)return;
  if(!confirm(`“${h.name}” 기록과 첨부 파일 ${attachmentList(id).length}개를 모두 삭제할까요? 이 작업은 되돌릴 수 없습니다.`))return;
  try{for(const a of attachmentList(id)){if(objectUrls.has(a.id)){URL.revokeObjectURL(objectUrls.get(a.id));objectUrls.delete(a.id);}await dbDelete(STORE_ATTACHMENTS,a.id);}await dbDelete(STORE_HOUSES,id);selectedHouseId=null;currentView='records';await reloadData();toast('집 기록과 연결된 첨부 파일을 삭제했습니다.');}
  catch(e){handleStorageError(e);}
}
async function addAttachments(files,houseId,kind,meta={}){
  if(!files?.length)return;
  let added=0;
  try{
    for(const file of files){
      const id=makeId();const record={id,houseId,kind,name:file.name||'첨부 파일',type:file.type||'application/octet-stream',size:file.size||0,blob:file,addedOn:todayISO(),category:meta.category||'',roomId:meta.roomId||'',defectId:meta.defectId||''};
      await dbPut(STORE_ATTACHMENTS,record);added++;
    }
    await reloadData();toast(`${added}개 파일을 기기에 저장했습니다.`);
  }catch(e){handleStorageError(e);if(added)toast(`${added}개 파일은 저장했지만 나머지는 저장하지 못했습니다.`,'error');await reloadData();}
}
async function removeAttachment(id){
  const a=attachments.find(x=>x.id===id);if(!a)return;
  if(!confirm(`“${a.name}” 파일을 삭제할까요?`))return;
  try{if(objectUrls.has(id)){URL.revokeObjectURL(objectUrls.get(id));objectUrls.delete(id);}await dbDelete(STORE_ATTACHMENTS,id);await reloadData();toast('첨부 파일을 삭제했습니다.');}catch(e){handleStorageError(e);}
}
function triggerDownload(blob,name){
  const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name||'download';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
}
function downloadAttachment(id){
  const a=attachments.find(x=>x.id===id);if(!a)return;
  triggerDownload(a.blob,a.name);
}
function previewAttachment(id){
  const a=attachments.find(x=>x.id===id);if(!a)return;
  const content=document.getElementById('preview-content');const title=document.getElementById('preview-title');title.textContent=a.name;
  const url=attachmentUrl(a);
  if(a.type?.startsWith('image/'))content.innerHTML=`<img src="${url}" alt="${esc(a.name)}">`;
  else if(a.type==='application/pdf')content.innerHTML=`<iframe src="${url}" title="${esc(a.name)}"></iframe>`;
  else content.innerHTML='<p>이 파일 형식은 브라우저 미리보기를 지원하지 않을 수 있습니다. 다운로드해 확인하세요.</p>';
  document.getElementById('preview-backdrop').hidden=false;
}
function closePreview(){document.getElementById('preview-backdrop').hidden=true;document.getElementById('preview-content').innerHTML='';}
function exportBackup(){
  if(!confirm('JSON 백업에는 집 기록과 체크·계약 데이터만 포함됩니다. 사진과 문서 원본은 포함되지 않으므로 서류 보관함과 공간 사진에서 파일별로 별도 다운로드해야 합니다. 계속할까요?'))return;
  const payload={format:'zip9-backup',version:1,exportedAt:new Date().toISOString(),houses:houses.map(h=>JSON.parse(JSON.stringify(h)))};
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});triggerDownload(blob,`zip9-backup-${todayISO()}.json`);toast('기록 JSON 백업을 내보냈습니다. 첨부 파일 원본은 포함되지 않았습니다.');
}
function importBackupFile(file){
  if(!file)return;const reader=new FileReader();reader.onerror=()=>toast('백업 파일을 읽지 못했습니다.','error');
  reader.onload=async()=>{
    try{
      const payload=JSON.parse(String(reader.result||''));if(payload.format!=='zip9-backup'||!Array.isArray(payload.houses))throw new Error('Zip9 백업 형식이 아닙니다.');
      const overwrite=Boolean(document.getElementById('overwrite-import')?.checked);let imported=0,skipped=0;
      for(const raw of payload.houses){
        if(!raw||typeof raw.id!=='string'||! /^[A-Za-z0-9_-]{1,96}$/.test(raw.id)||typeof raw.name!=='string')continue;
        const exists=houses.some(h=>h.id===raw.id);if(exists&&!overwrite){skipped++;continue;}
        const cleanDefects=Array.isArray(raw.defects)?raw.defects.filter(d=>d&&typeof d==='object').map(d=>({id:typeof d.id==='string'&&/^[A-Za-z0-9_-]{1,96}$/.test(d.id)?d.id:makeId(),title:String(d.title||'하자').slice(0,100),room:ROOMS.some(r=>r.name===d.room)||['공용공간','기타'].includes(d.room)?d.room:'기타',priority:['높음','보통','낮음'].includes(d.priority)?d.priority:'보통',status:['미해결','협의 중','완료'].includes(d.status)?d.status:'미해결',note:String(d.note||'').slice(0,2000),createdAt:String(d.createdAt||new Date().toISOString())})):[];
        const cleanContract=raw.contract&&typeof raw.contract==='object'?raw.contract:{step:1,precheck:{},terms:{},clauses:{selected:[],custom:'',draft:''}};
        cleanContract.step=Math.max(1,Math.min(3,Number(cleanContract.step)||1));cleanContract.precheck=cleanContract.precheck&&typeof cleanContract.precheck==='object'?cleanContract.precheck:{};cleanContract.terms=cleanContract.terms&&typeof cleanContract.terms==='object'?cleanContract.terms:{};cleanContract.clauses=cleanContract.clauses&&typeof cleanContract.clauses==='object'?cleanContract.clauses:{selected:[],custom:'',draft:''};cleanContract.clauses.selected=Array.isArray(cleanContract.clauses.selected)?cleanContract.clauses.selected.filter(id=>CLAUSE_OPTIONS.some(([known])=>known===id)):[];cleanContract.clauses.custom=String(cleanContract.clauses.custom||'').slice(0,4000);cleanContract.clauses.draft=String(cleanContract.clauses.draft||'').slice(0,20000);
        const clean={...raw,name:raw.name.slice(0,60),address:String(raw.address||'').slice(0,180),deposit:number(raw.deposit),rent:number(raw.rent),maintenance:number(raw.maintenance),checks:raw.checks&&typeof raw.checks==='object'?raw.checks:{},roomChecks:raw.roomChecks&&typeof raw.roomChecks==='object'?raw.roomChecks:{},defects:cleanDefects,memo:String(raw.memo||'').slice(0,10000),contract:cleanContract,updatedAt:new Date().toISOString()};
        await dbPut(STORE_HOUSES,clean);imported++;
      }
      await reloadData();toast(`백업 불러오기 완료: ${imported}개 저장, ${skipped}개 중복 건너뜀. 첨부 파일은 별도 복원이 필요합니다.`);
    }catch(e){toast(`백업을 불러오지 못했습니다: ${e.message}`,'error');}
  };reader.readAsText(file);
}
function syncFeeReference(){
  const r=referenceFee(feeState.propertyType,feeMath({...feeState,capRate:0,capLimit:0}).basis);
  if(!feeState.capRateManual)feeState.capRate=r.rate;
  if(!feeState.capLimitManual)feeState.capLimit=r.limit;
  if(!feeState.agreedRateManual)feeState.agreedRate=r.rate;
}
function readFeeFields(){
  const val=id=>document.getElementById(id);
  if(val('fee-property'))feeState.propertyType=val('fee-property').value;
  if(val('fee-transaction'))feeState.transaction=val('fee-transaction').value;
  if(val('fee-deposit'))feeState.deposit=number(val('fee-deposit').value);
  if(val('fee-rent'))feeState.rent=number(val('fee-rent').value);
  if(val('fee-cap-rate'))feeState.capRate=number(val('fee-cap-rate').value);
  if(val('fee-cap-limit'))feeState.capLimit=number(val('fee-cap-limit').value);
  const mode=document.querySelector('input[name="fee-mode"]:checked');if(mode)feeState.mode=mode.value;
  if(val('fee-agreed-rate'))feeState.agreedRate=number(val('fee-agreed-rate').value);
  if(val('fee-agreed-amount'))feeState.agreedAmount=number(val('fee-agreed-amount').value);
}
function refreshFeeResult(){
  const el=document.getElementById('fee-result-content');if(!el)return;el.innerHTML=renderFeeResult(feeMath(feeState));
}
function printHouseSummary(h){
  const checks=CHECK_GROUPS.map(g=>`<section class="print-section"><h3>${esc(g.title)}</h3><table class="print-table"><tbody>${g.items.map(([id,label])=>`<tr><td>${esc(label)}</td><td>${h.checks?.[id]?'확인':'미확인'}</td></tr>`).join('')}</tbody></table></section>`).join('');
  const defects=(h.defects||[]).map(d=>`<tr><td>${esc(d.title)}</td><td>${esc(d.room)}</td><td>${esc(d.priority)}</td><td>${esc(d.status)}</td><td>${esc(d.note||'')}</td></tr>`).join('')||'<tr><td colspan="5">등록된 하자 없음</td></tr>';
  return `<div class="print-only"><h1 class="print-title">${esc(h.name)} — 집 기록 요약</h1><div class="print-meta">주소: ${esc(h.address||'미입력')} · 방문일: ${formatDate(h.visitedOn)} · 출력일: ${PRETTY_DATE.format(new Date())}</div><table class="print-table"><tbody><tr><th>보증금</th><td>${money(h.deposit)}</td><th>월세</th><td>${money(h.rent)}</td></tr><tr><th>관리비</th><td>${money(h.maintenance)}</td><th>월 고정비</th><td>${money(monthlyFixed(h))}</td></tr><tr><th>점검률</th><td>${checklistStats(h).pct}%</td><th>미해결 하자</th><td>${unresolvedDefects(h).length}건</td></tr></tbody></table>${checks}<section class="print-section"><h3>하자 기록</h3><table class="print-table"><thead><tr><th>제목</th><th>공간</th><th>우선순위</th><th>상태</th><th>메모</th></tr></thead><tbody>${defects}</tbody></table></section><section class="print-section"><h3>자유 메모</h3><p>${esc(h.memo||'없음').replace(/\n/g,'<br>')}</p></section><p class="print-note">본 문서는 사용자가 입력한 기록의 인쇄본이며, 등기·권리관계·시설 안전성 또는 법적 효력을 검증하지 않습니다.</p></div>`;
}
function printContractSummary(h){
  ensureContract(h);const t=h.contract.terms||{};const pre=PRECHECK_GROUPS.flatMap(g=>g.items).map(([id,label])=>`<tr><td>${esc(label)}</td><td>${h.contract.precheck?.[id]?'확인':'미확인'}</td></tr>`).join('');
  const terms=[['임대인',t.landlord],['계약일',t.contractDate],['임대차 기간',`${t.startDate||''} ~ ${t.endDate||''}`],['보증금',t.deposit?money(t.deposit):money(h.deposit)],['월세',t.rent?money(t.rent):money(h.rent)],['관리비',t.maintenance?money(t.maintenance):money(h.maintenance)],['관리비 포함 항목',t.maintenanceItems],['계약금 일정',t.depositSchedule],['잔금 일정',t.balanceSchedule],['계좌 명의',t.accountHolder],['중개보수',t.brokerFee?money(t.brokerFee):'미정']].map(([a,b])=>`<tr><th>${esc(a)}</th><td>${esc(b||'미입력')}</td></tr>`).join('');
  return `<div class="print-only"><h1 class="print-title">${esc(h.name)} — 계약 준비 요약</h1><div class="print-meta">주소: ${esc(h.address||'미입력')} · 출력일: ${PRETTY_DATE.format(new Date())}</div><section class="print-section"><h3>계약 조건</h3><table class="print-table"><tbody>${terms}</tbody></table></section><section class="print-section"><h3>계약 전 확인 질문</h3><table class="print-table"><tbody>${pre}</tbody></table></section><section class="print-section"><h3>특약 협의용 초안</h3><p>${esc(h.contract.clauses?.draft||'초안 미작성').replace(/\n/g,'<br>')}</p></section><p class="print-note">이 요약은 개인 기록 및 협의를 위한 초안입니다. 법적 안전성·보증 가능성·특약 효력을 판단하거나 보장하지 않습니다. 공인중개사 또는 법률 전문가에게 확인하세요.</p></div>`;
}
function withPrint(html){
  const main=document.getElementById('app-main');const old=main.innerHTML;main.innerHTML=html;window.onafterprint=()=>{main.innerHTML=old;window.onafterprint=null;};window.print();
}
function printHouse(){const h=getHouse(selectedHouseId);if(h)withPrint(printHouseSummary(h));}
function printContract(){const h=selectedContractHouse();if(h)withPrint(printContractSummary(h));}
function printCompare(){
  const selected=houses.filter(h=>compareIds.includes(h.id));if(!selected.length)return;
  const keys=[['주소',h=>h.address||'미입력'],['방문일',h=>formatDate(h.visitedOn)],['보증금',h=>money(h.deposit)],['월세',h=>money(h.rent)],['관리비',h=>money(h.maintenance)],['월 고정비',h=>money(monthlyFixed(h))],['점검률',h=>`${checklistStats(h).pct}%`],['미해결 하자',h=>`${unresolvedDefects(h).length}건`]];
  const html=`<div class="print-only"><h1 class="print-title">집 비교 요약</h1><div class="print-meta">출력일: ${PRETTY_DATE.format(new Date())}</div><table class="print-table"><thead><tr><th>항목</th>${selected.map(h=>`<th>${esc(h.name)}</th>`).join('')}</tr></thead><tbody>${keys.map(([l,f])=>`<tr><th>${l}</th>${selected.map(h=>`<td>${esc(f(h))}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="print-note">월 고정비는 월세+관리비입니다. 공과금과 별도 비용은 포함하지 않습니다.</p></div>`;withPrint(html);
}

async function generateClauseDraft(){
  const h=selectedContractHouse();if(!h)return;ensureContract(h);const selected=[...document.querySelectorAll('[data-clause]:checked')].map(x=>x.dataset.clause);const custom=document.getElementById('clause-custom')?.value||'';
  h.contract.clauses.selected=selected;h.contract.clauses.custom=custom;
  const t=h.contract.terms||{};const lines=[];
  lines.push(`[협의용 초안] ${h.name} 임대차계약 관련 요청사항`);
  if(selected.includes('repair')){
    const ds=unresolvedDefects(h);lines.push(`1. 임대인은 임차인과 협의한 하자 수리 항목을 ${t.startDate||'입주 전'}까지 처리하고, 완료 상태를 임차인과 함께 확인한다.${ds.length?` 확인 대상 하자: ${ds.map(d=>`${d.room} ${d.title}${d.note?`(${d.note})`:''}`).join('; ')}.`:''} 구체적인 수리 범위·완료 기한·비용 부담은 계약 당사자가 별도로 확정한다.`);
  }
  if(selected.includes('fixtures'))lines.push('2. 임대차 목적물에 포함되는 옵션·비품의 종류와 수량, 작동 상태를 별지 또는 사진으로 확인하고, 인도 시점의 상태를 기록한다.');
  if(selected.includes('maintenance'))lines.push(`3. 월 관리비는 ${t.maintenance?money(t.maintenance):'________원'}으로 하고, 포함 항목은 ${t.maintenanceItems||'당사자가 확인하여 기재'}로 한다. 별도 청구되는 공과금과 정산 기준·증빙 방법은 계약 전에 구체적으로 확인한다.`);
  if(selected.includes('payment'))lines.push(`4. 보증금·계약금·잔금 지급 일정은 ${t.depositSchedule||'당사자가 합의한 일정'} 및 ${t.balanceSchedule||'잔금 지급일'}로 정리하고, 지급 계좌의 명의는 ${t.accountHolder||'등기상 임대인과 대조한 명의'}인지 확인한 뒤 송금한다.`);
  if(selected.includes('movein'))lines.push('5. 입주 전 청소·수리·잔존물 처리 범위와 완료 시점을 정하고, 인도 시점에 시설 상태 및 계량기 수치를 함께 확인한다.');
  if(selected.includes('pets'))lines.push('6. 반려동물 사육 허용 여부, 종류·마릿수, 소음·공용부 이용 및 퇴거 시 손상에 대한 처리 기준을 당사자가 구체적으로 합의한다.');
  if(selected.includes('utilities'))lines.push('7. 전기·가스·수도·인터넷 등 사용료의 부담 주체, 검침 시점, 입주일·퇴거일 정산 방법을 명확히 한다.');
  if(selected.includes('restoration'))lines.push('8. 통상적인 사용으로 인한 자연 마모와 임차인의 고의·과실로 발생한 훼손을 구분하고, 원상복구 범위 및 정산 방법을 구체적으로 합의한다.');
  if(custom.trim())lines.push(`추가 협의 사항: ${custom.trim()}`);
  if(!selected.length&&!custom.trim())lines.push('선택된 협의 항목이 없습니다. 위 항목 중 실제 필요한 내용을 선택해 주세요.');
  lines.push('※ 본 문구는 협의를 위한 초안이며 계약서 조항의 법적 효력을 보장하지 않는다. 실제 합의 내용·사실관계·관련 법령을 공인중개사 또는 법률 전문가와 확인한 후 계약서에 반영한다.');
  h.contract.clauses.draft=lines.join('\n\n');
  await persistHouse(h,'협의용 초안을 만들었습니다. 내용을 확인하고 수정한 뒤 저장하세요.');
}

async function saveQuiet(h){
  h.updatedAt=new Date().toISOString();
  try{await dbPut(STORE_HOUSES,h);const i=houses.findIndex(x=>x.id===h.id);if(i>=0)houses[i]=h;setSaveStatus('변경사항 저장됨');}
  catch(e){handleStorageError(e);}
}
function updateDetailProgress(h){
  const s=checklistStats(h);const row=document.querySelector('.detail-panel .progress-row');const fill=document.querySelector('.detail-panel .progress-fill');
  if(row)row.innerHTML=`<span>현장 점검 진행률</span><strong>${s.done}/${s.total} · ${s.pct}%</strong>`;if(fill)fill.style.width=`${s.pct}%`;
}
function updateFeeDefaultsDisplay(){
  const rate=document.getElementById('fee-cap-rate');const limit=document.getElementById('fee-cap-limit');if(rate&&!feeState.capRateManual)rate.value=feeState.capRate;if(limit&&!feeState.capLimitManual)limit.value=feeState.capLimit;const agreed=document.getElementById('fee-agreed-rate');if(agreed&&!feeState.agreedRateManual)agreed.value=feeState.agreedRate;
}
function handleFeeInput(target){
  if(target.id==='fee-cap-rate'){feeState.capRate=number(target.value);feeState.capRateManual=true;}
  else if(target.id==='fee-cap-limit'){feeState.capLimit=number(target.value);feeState.capLimitManual=true;}
  else if(target.id==='fee-agreed-rate'){feeState.agreedRate=number(target.value);feeState.agreedRateManual=true;}
  else{
    readFeeFields();syncFeeReference();updateFeeDefaultsDisplay();
  }
  refreshFeeResult();
}

// Main click actions and navigation.
document.addEventListener('click',async event=>{
  const cameraBtn=event.target.closest('[data-camera-room],[data-camera-defect]');
  if(cameraBtn){
    const house=getHouse(selectedHouseId); if(!house)return;
    const roomId=cameraBtn.dataset.cameraRoom, defectId=cameraBtn.dataset.cameraDefect;
    const input=document.createElement('input'); input.type='file'; input.accept='image/*'; input.capture='environment'; input.hidden=true;
    document.body.append(input);
    input.addEventListener('cancel',()=>input.remove(),{once:true});
    input.addEventListener('change',async()=>{try{const files=[...input.files].filter(f=>f.type.startsWith('image/')); if(files.length)await addAttachments(files,house.id,roomId?'room':'defect',roomId?{roomId}:{defectId});}finally{input.remove();}},{once:true});
    input.click();return;
  }

  const nav=event.target.closest('[data-nav]');
  if(nav){currentView=nav.dataset.nav;render();return;}
  const tab=event.target.closest('[data-tab]');
  if(tab){detailTab=tab.dataset.tab;render();return;}
  const step=event.target.closest('[data-contract-step]');
  if(step){contractStep=Number(step.dataset.contractStep);const h=selectedContractHouse();if(h){ensureContract(h);h.contract.step=contractStep;saveQuiet(h);}render();return;}
  const action=event.target.closest('[data-action]');if(!action)return;
  const id=action.dataset.id;
  switch(action.dataset.action){
    case 'add-house':showHouseModal();break;
    case 'close-modal':closeModal();break;
    case 'open-house':openHouse(id);break;
    case 'open-records':currentView='records';render();break;
    case 'edit-house':showHouseModal(id);break;
    case 'delete-house':await deleteHouse(id);break;
    case 'toggle-candidate':{const h=getHouse(id);if(h){h.isCandidate=!h.isCandidate;contractHouseId=h.isCandidate?h.id:contractHouseId;await persistHouse(h,h.isCandidate?'집을 계약 후보로 지정했습니다.':'계약 후보에서 해제했습니다.');}}break;
    case 'delete-defect':{const h=getHouse(selectedHouseId);if(h&&confirm('이 하자 기록을 삭제할까요?')){h.defects=(h.defects||[]).filter(d=>d.id!==id);await persistHouse(h,'하자 기록을 삭제했습니다.');}}break;
    case 'delete-attachment':await removeAttachment(id);break;
    case 'download-attachment':downloadAttachment(id);break;
    case 'preview-attachment':previewAttachment(id);break;
    case 'close-preview':closePreview();break;
    case 'contract-next':contractStep=Math.min(3,contractStep+1);{const h=selectedContractHouse();if(h){ensureContract(h);h.contract.step=contractStep;saveQuiet(h);}}render();break;
    case 'contract-prev':contractStep=Math.max(1,contractStep-1);{const h=selectedContractHouse();if(h){ensureContract(h);h.contract.step=contractStep;saveQuiet(h);}}render();break;
    case 'generate-clauses':await generateClauseDraft();break;
    case 'save-draft':{const h=selectedContractHouse();if(h){ensureContract(h);h.contract.clauses.draft=document.getElementById('clause-draft')?.value||'';h.contract.clauses.custom=document.getElementById('clause-custom')?.value||'';await persistHouse(h,'수정한 협의용 초안을 저장했습니다.');}}break;
    case 'copy-draft':{const text=document.getElementById('clause-draft')?.value||'';try{await navigator.clipboard.writeText(text);toast('초안을 복사했습니다.');}catch{const ta=document.getElementById('clause-draft');if(ta){ta.select();document.execCommand('copy');toast('초안을 복사했습니다.');}}}break;
    case 'print-house':printHouse();break;
    case 'print-contract':printContract();break;
    case 'print-compare':printCompare();break;
    case 'export-backup':exportBackup();break;
    case 'import-backup':document.getElementById('backup-import-input').click();break;
    case 'fee-calc':readFeeFields();refreshFeeResult();toast('입력한 조건으로 다시 계산했습니다.');break;
    case 'fee-reset':{feeState={propertyType:'house',transaction:'monthly',deposit:10000000,rent:500000,capRate:0,capLimit:0,mode:'rate',agreedRate:0,agreedAmount:0,capRateManual:false,capLimitManual:false,agreedRateManual:false};syncFeeReference();render();toast('기본 서울시 참고 조건으로 초기화했습니다.');}break;
  }
});

// Forms save structured records to IndexedDB.
document.addEventListener('submit',async event=>{
  const form=event.target;
  const formId=form.getAttribute('id');
  if(formId==='house-form'||formId==='house-info-form'){
    event.preventDefault();
    const button=form.querySelector('button[type=submit]');
    if(button?.disabled)return;
    if(button)button.disabled=true;
    try{const data=new FormData(form);await saveHouseRecord(data);}catch(error){handleStorageError(error);}finally{if(button)button.disabled=false;}
    return;
  }
  if(formId==='memo-form'){
    event.preventDefault();const h=getHouse(selectedHouseId);if(h){h.memo=String(new FormData(form).get('memo')||'');await persistHouse(h,'메모를 저장했습니다.');}return;
  }
  if(formId==='new-defect-form'){
    event.preventDefault();const h=getHouse(selectedHouseId);if(h){const d=new FormData(form);h.defects||=[];h.defects.unshift({id:makeId(),title:String(d.get('title')||'').trim(),room:String(d.get('room')||'기타'),priority:String(d.get('priority')||'보통'),status:String(d.get('status')||'미해결'),note:String(d.get('note')||''),createdAt:new Date().toISOString()});await persistHouse(h,'하자를 기록했습니다.');}return;
  }
  if(form.classList.contains('defect-edit-form')){
    event.preventDefault();const h=getHouse(selectedHouseId);const defect=h?.defects?.find(d=>d.id===form.dataset.defectId);if(h&&defect){const d=new FormData(form);defect.title=String(d.get('title')||'').trim();defect.room=String(d.get('room')||'기타');defect.priority=String(d.get('priority')||'보통');defect.status=String(d.get('status')||'미해결');defect.note=String(d.get('note')||'');await persistHouse(h,'하자 내용을 수정했습니다.');}return;
  }
  if(formId==='contract-terms-form'){
    event.preventDefault();const h=selectedContractHouse();if(h){ensureContract(h);const d=new FormData(form);const terms={};for(const [key,value] of d.entries())terms[key]=['deposit','rent','maintenance','brokerFee'].includes(key)?number(value):String(value);h.contract.terms=terms;contractStep=3;h.contract.step=3;await persistHouse(h,'계약 조건을 저장했습니다. 다음 단계에서 특약을 정리하세요.');}return;
  }
});

// Checklists, selectors, and file uploads.
document.addEventListener('change',async event=>{
  const target=event.target;
  if(target.matches('[data-check-id]')){
    const h=getHouse(selectedHouseId);if(h){h.checks||={};h.checks[target.dataset.checkId]=target.checked;await saveQuiet(h);updateDetailProgress(h);}return;
  }
  if(target.matches('[data-room-check]')){
    const h=getHouse(selectedHouseId);if(h){h.roomChecks||={};const room=target.dataset.roomCheck;h.roomChecks[room]||={};h.roomChecks[room][target.dataset.roomCheckIndex]=target.checked;await saveQuiet(h);}return;
  }
  if(target.matches('[data-precheck]')){
    const h=selectedContractHouse();if(h){ensureContract(h);h.contract.precheck[target.dataset.precheck]=target.checked;await saveQuiet(h);const all=PRECHECK_GROUPS.flatMap(g=>g.items);const done=all.filter(([id])=>h.contract.precheck[id]).length;const row=document.querySelector('.step-content .progress-row strong');if(row)row.textContent=`${done}/${all.length}`;const fill=document.querySelector('.step-content .progress-fill');if(fill)fill.style.width=`${Math.round(done/all.length*100)}%`;}return;
  }
  if(target.matches('[data-clause]')){
    const h=selectedContractHouse();if(h){ensureContract(h);const id=target.dataset.clause;const list=h.contract.clauses.selected;if(target.checked&&!list.includes(id))list.push(id);if(!target.checked)h.contract.clauses.selected=list.filter(x=>x!==id);await saveQuiet(h);}return;
  }
  if(target.matches('[data-compare-id]')){
    const id=target.dataset.compareId;if(target.checked&&!compareIds.includes(id))compareIds.push(id);if(!target.checked)compareIds=compareIds.filter(x=>x!==id);render();return;
  }
  if(target.id==='contract-house-select'){contractHouseId=target.value;const h=selectedContractHouse();contractStep=Number(h?.contract?.step)||1;render();return;}
  if(target.id==='document-house-select'){documentHouseId=target.value;render();return;}
  if(target.id==='document-category-select'){documentCategory=target.value;return;}
  if(target.matches('[data-upload-room]')){const h=getHouse(selectedHouseId);if(h)await addAttachments([...target.files].filter(f=>f.type.startsWith('image/')),h.id,'room',{roomId:target.dataset.uploadRoom});target.value='';return;}
  if(target.matches('[data-upload-defect]')){const h=getHouse(selectedHouseId);if(h)await addAttachments([...target.files].filter(f=>f.type.startsWith('image/')),h.id,'defect',{defectId:target.dataset.uploadDefect});target.value='';return;}
  if(target.matches('[data-upload-document]')){const h=getHouse(documentHouseId);if(h)await addAttachments([...target.files],h.id,'document',{category:documentCategory});target.value='';return;}
  if(target.id==='backup-import-input'){const file=target.files?.[0];if(file)importBackupFile(file);target.value='';return;}
  if(target.id.startsWith('fee-')){
    if(target.id==='fee-cap-rate')feeState.capRateManual=true;
    if(target.id==='fee-cap-limit')feeState.capLimitManual=true;
    handleFeeInput(target);return;
  }
  if(target.name==='fee-mode'){feeState.mode=target.value;readFeeFields();render();return;}
});

document.addEventListener('input',event=>{
  if(event.target.id?.startsWith('fee-'))handleFeeInput(event.target);
});

document.getElementById('backup-export').addEventListener('click',exportBackup);
document.getElementById('modal-backdrop').addEventListener('click',event=>{if(event.target.id==='modal-backdrop')closeModal();});
document.getElementById('preview-backdrop').addEventListener('click',event=>{if(event.target.id==='preview-backdrop')closePreview();});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!document.getElementById('modal-backdrop').hidden)closeModal();if(event.key==='Escape'&&!document.getElementById('preview-backdrop').hidden)closePreview();
});

async function init(){
  try{
    db=await openDatabase();await reloadData();setSaveStatus('기기에 자동 저장');
    const r=referenceFee(feeState.propertyType,feeMath(feeState).basis);feeState.capRate=r.rate;feeState.capLimit=r.limit;feeState.agreedRate=r.rate;feeState.capRateManual=false;feeState.capLimitManual=false;feeState.agreedRateManual=false;
  }catch(error){
    console.error(error);
    document.getElementById('app-main').innerHTML=`<div class="empty-state"><div class="empty-illustration">!</div><h3>기기 저장소를 열 수 없습니다</h3><p>${esc(error.message)}<br>브라우저의 사이트 데이터 저장이 허용되어 있는지 확인한 뒤 다시 열어 주세요. 기록 저장이 확인되지 않은 상태에서는 입력을 진행하지 마세요.</p></div>`;
    setSaveStatus('저장소 연결 실패');toast('IndexedDB를 사용할 수 없어 앱을 시작하지 못했습니다.','error');
  }
}
init();

// PWA enhancement: service-worker shell caching and browser-provided installation prompt.
if('serviceWorker' in navigator && (location.protocol==='https:'||location.hostname==='localhost')){navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Service worker registration failed',err));}
let deferredInstallPrompt=null;const installPanel=document.getElementById('pwa-install');const installButton=document.getElementById('pwa-install-button');const installDismiss=document.getElementById('pwa-install-dismiss');
window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();deferredInstallPrompt=event;if(installPanel)installPanel.hidden=false;});
installButton?.addEventListener('click',async()=>{if(!deferredInstallPrompt)return;deferredInstallPrompt.prompt();await deferredInstallPrompt.userChoice;deferredInstallPrompt=null;if(installPanel)installPanel.hidden=true;});
installDismiss?.addEventListener('click',()=>{if(installPanel)installPanel.hidden=true;});
window.addEventListener('appinstalled',()=>{if(installPanel)installPanel.hidden=true;deferredInstallPrompt=null;});
