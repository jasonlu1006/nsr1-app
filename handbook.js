// 手冊閱讀：本機匯入 PDF（存 IndexedDB），PDF.js 翻頁。書不離開本機、不進 repo。
const HB={doc:null,page:1,rendering:false,pending:null,total:0};

/* IndexedDB */
function hbDB(){
  return new Promise((res,rej)=>{
    const r=indexedDB.open('nsr1',1);
    r.onupgradeneeded=()=>r.result.createObjectStore('files');
    r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);
  });
}
async function hbGet(k){ const db=await hbDB(); return new Promise((res,rej)=>{ const t=db.transaction('files').objectStore('files').get(k); t.onsuccess=()=>res(t.result); t.onerror=()=>rej(t.error); }); }
async function hbPut(k,v){ const db=await hbDB(); return new Promise((res,rej)=>{ const t=db.transaction('files','readwrite').objectStore('files').put(v,k); t.onsuccess=()=>res(); t.onerror=()=>rej(t.error); }); }
async function hbDel(k){ const db=await hbDB(); return new Promise((res)=>{ db.transaction('files','readwrite').objectStore('files').delete(k); res(); }); }

function hbShowReader(show){
  $('hb-empty').style.display=show?'none':'block';
  $('hb-reader').style.display=show?'block':'none';
}

async function hbLoadBuffer(buf){
  if(!window.pdfjsLib){ alert('PDF 元件尚未載入，請確認首次開啟時有網路。'); return; }
  pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const data=new Uint8Array(buf.slice(0));
  HB.doc=await pdfjsLib.getDocument({data}).promise;
  HB.total=HB.doc.numPages;
  HB.page=Math.min(+(localStorage.getItem('nsr1_hb_page')||1),HB.total)||1;
  $('hb-total').textContent='/ '+HB.total;
  hbShowReader(true);
  hbRender(HB.page);
}

function hbRender(num){
  if(!HB.doc)return;
  HB.rendering=true;
  HB.doc.getPage(num).then(page=>{
    const wrap=$('hb-canvas-wrap'), canvas=$('hb-canvas'), ctx=canvas.getContext('2d');
    const target=Math.min(wrap.clientWidth-24, 900);
    const base=page.getViewport({scale:1});
    const scale=target/base.width;
    const vp=page.getViewport({scale});
    canvas.width=vp.width; canvas.height=vp.height;
    page.render({canvasContext:ctx,viewport:vp}).promise.then(()=>{
      HB.rendering=false;
      if(HB.pending!==null){ const p=HB.pending; HB.pending=null; hbRender(p); }
    });
  });
  HB.page=num;
  $('hb-pageInput').value=num;
  localStorage.setItem('nsr1_hb_page',num);
}
function hbQueue(num){
  num=Math.max(1,Math.min(num,HB.total));
  if(HB.rendering){ HB.pending=num; } else { hbRender(num); }
}
function hbPrev(){ hbQueue(HB.page-1); }
function hbNext(){ hbQueue(HB.page+1); }
function hbJump(){ const n=parseInt($('hb-pageInput').value,10); if(!isNaN(n)) hbQueue(n); }

async function hbImport(input){
  const file=input.files&&input.files[0]; if(!file)return;
  $('hb-status').textContent='載入中…';
  const buf=await file.arrayBuffer();
  try{ await hbPut('handbook',buf); }catch(e){ $('hb-status').textContent='存到本機失敗（手機儲存空間可能不足）：'+e.message; return; }
  $('hb-status').textContent='';
  await hbLoadBuffer(buf);
}
async function hbForget(){
  if(!confirm('移除本機手冊？之後可再匯入。'))return;
  await hbDel('handbook'); HB.doc=null; hbShowReader(false);
}

async function initHandbook(){
  try{
    const buf=await hbGet('handbook');
    if(buf){ await hbLoadBuffer(buf); }
  }catch(e){ /* 尚未匯入 */ }
}
