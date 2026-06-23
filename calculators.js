// 離線評分計算器 + 藥物 + SOAP。純前端、零 token、零幻覺。
const $=id=>document.getElementById(id);
function esc(s){return String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));}

/* GCS */
function calcGCS(){
  const e=+$('gcs-e').value,v=+$('gcs-v').value,m=+$('gcs-m').value,t=e+v+m;
  let sev='輕度（13–15）',danger=false;
  if(t<=8){sev='重度（≤8）｜考慮氣道保護／插管';danger=true;}
  else if(t<=12){sev='中度（9–12）';}
  const out=$('gcs-out'); out.className='result'+(danger?' danger':'');
  out.innerHTML=`<div class="score">${t}<small> / 15</small></div><div class="note">E${e} V${v} M${m}・${sev}</div>`;
}

/* ICH Score */
function calcICH(){
  const s=+$('ich-gcs').value+ +$('ich-vol').value+ +$('ich-ivh').value+ +$('ich-inf').value+ +$('ich-age').value;
  const out=$('ich-out'); out.style.display='block'; out.className='result'+(s>=3?' danger':'');
  out.innerHTML=`<div class="score">${s}<small> / 6</small></div><div class="note">預估 30 天死亡率約 <b>${ICH_MORT[s]}</b></div>`;
}

/* 分級量表選擇器 */
function buildSeg(segId,descId,data,prefix){
  const seg=$(segId);
  data.forEach(([k,d])=>{
    const b=document.createElement('button'); b.textContent=prefix?prefix+k:k;
    b.onclick=()=>{ seg.querySelectorAll('button').forEach(x=>x.classList.remove('on')); b.classList.add('on'); $(descId).innerHTML=`<b>${prefix?prefix+k:k}</b>：${d}`; };
    seg.appendChild(b);
  });
}

/* 藥物速查 */
function renderDrugs(){
  $('drugs').innerHTML=DRUGS.map(d=>`<div class="drug"><div class="nm">${esc(d[0])}<span class="ind">${esc(d[1])}</span></div><div class="ln"><b>劑量</b>　${esc(d[2])}</div><div class="ci"><b style="color:var(--red)">注意</b>　${esc(d[3])}</div></div>`).join('');
}

/* SOAP */
function copySOAP(){
  const parts=[]; const s=$('s-s').value.trim(),o=$('s-o').value.trim(),a=$('s-a').value.trim(),p=$('s-p').value.trim();
  if(s)parts.push('S: '+s); if(o)parts.push('O: '+o); if(a)parts.push('A: '+a); if(p)parts.push('P: '+p);
  const text=parts.join('\n');
  if(!text){ $('soap-msg').textContent='請至少填一欄。'; return; }
  navigator.clipboard.writeText(text).then(()=>{ $('soap-msg').textContent='✓ 已複製純文字 SOAP。所有 order 須經主治確認。'; },()=>{ $('soap-msg').textContent='複製失敗，請長按選取。'; });
}

function initTools(){
  buildSeg('hh-seg','hh-desc',HH,'');
  buildSeg('fi-seg','fi-desc',FISHER,'Grade ');
  buildSeg('mrs-seg','mrs-desc',MRS,'');
  renderDrugs();
}
