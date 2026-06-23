// 導航、設定/金鑰、三模式聊天（直接呼叫 Gemini REST）
const CHAT_MODES=['oncall','study','rounds'];
let current='oncall';
const history={oncall:[],study:[],rounds:[]};

/* 設定 / 金鑰 */
const LS_KEY='nsr1_gemini_key', LS_MODEL='nsr1_model';
const getKey=()=>localStorage.getItem(LS_KEY)||'';
const getModel=()=>localStorage.getItem(LS_MODEL)||'gemini-2.5-flash';
function refreshDot(){ $('aiDot').classList.toggle('ok', !!getKey()); }
function openSettings(){ $('keyInput').value=getKey(); $('modelInput').value=getModel(); $('settings').classList.add('show'); }
function closeSettings(){ $('settings').classList.remove('show'); }
function saveSettings(){
  localStorage.setItem(LS_KEY,$('keyInput').value.trim());
  localStorage.setItem(LS_MODEL,$('modelInput').value);
  refreshDot(); closeSettings();
}

/* 導航 */
function go(v){
  current=v;
  document.querySelectorAll('.view').forEach(el=>el.classList.remove('active'));
  $('v-'+v).classList.add('active');
  document.querySelectorAll('.nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  $('composer').classList.toggle('show',CHAT_MODES.includes(v));
}

/* 聊天 */
function autogrow(t){ t.style.height='auto'; t.style.height=Math.min(t.scrollHeight,120)+'px'; }
function fmt(s){return esc(s).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>');}
function bubble(mode,role,text){
  const box=$('chat-'+mode);
  const div=document.createElement('div');
  div.className='msg '+(role==='user'?'u':'a');
  div.innerHTML=role==='user'?esc(text):fmt(text);
  box.appendChild(div); div.scrollIntoView({behavior:'smooth',block:'end'});
}
async function callGemini(mode){
  const key=getKey(), model=getModel();
  const url=`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const contents=history[mode].map(m=>({role:m.role==='assistant'?'model':'user',parts:[{text:m.content}]}));
  const body={system_instruction:{parts:[{text:PROMPTS[mode]}]},contents,generationConfig:{temperature:0.3}};
  const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const d=await r.json();
  if(!r.ok){ throw new Error((d.error&&d.error.message)||('HTTP '+r.status)); }
  const c=d.candidates&&d.candidates[0];
  const text=c&&c.content&&c.content.parts?c.content.parts.map(p=>p.text||'').join(''):'';
  return (text||'').trim()||'（無回應，請重試）';
}
async function send(){
  const mode=current; if(!CHAT_MODES.includes(mode))return;
  if(!getKey()){ openSettings(); return; }
  const inp=$('input'), text=inp.value.trim(); if(!text)return;
  inp.value=''; autogrow(inp);
  bubble(mode,'user',text); history[mode].push({role:'user',content:text});
  $('sendBtn').disabled=true;
  const box=$('chat-'+mode);
  const t=document.createElement('div'); t.className='typing'; t.textContent='思考中…'; box.appendChild(t);
  t.scrollIntoView({behavior:'smooth',block:'end'});
  try{
    const reply=await callGemini(mode); t.remove();
    bubble(mode,'assistant',reply); history[mode].push({role:'assistant',content:reply});
  }catch(e){ t.remove(); bubble(mode,'assistant','⚠ AI 呼叫失敗：'+e.message+'（檢查金鑰是否正確、網路是否通）'); }
  $('sendBtn').disabled=false;
}

function initChat(){
  refreshDot();
  $('input').addEventListener('keydown',e=>{ if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send();} });
  go('oncall');
}
