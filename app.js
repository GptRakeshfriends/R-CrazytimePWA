// App logic for R - Crazy Time P (auto-update charts & local save)
const labelsAll = ['1','2','5','10','Coin Flip','Cash Hunt','Pachinko','Crazy Time'];
let history = [];

function normalizeToken(t){
  if(!t && t!==0) return '';
  t = String(t).trim();
  const map = {"coinflip":"Coin Flip","cashhunt":"Cash Hunt","pachinko":"Pachinko","crazytime":"Crazy Time"};
  const clean = t.replace(/\s+/g,'').toLowerCase();
  return map[clean] || (['1','2','5','10'].includes(t)?t: t);
}

function saveHistory(){ localStorage.setItem('R_ct_history', JSON.stringify(history)); }
function loadHistory(){ const h = localStorage.getItem('R_ct_history'); if(h) history = JSON.parse(h); else history = []; }

function counts(){
  const c = Object.fromEntries(labelsAll.map(l=>[l,0]));
  for(const h of history) if(c.hasOwnProperty(h)) c[h]++; 
  return c;
}

function expectedPct(label){
  const expectations = {'1':21/54,'2':13/54,'5':7/54,'10':4/54,'Coin Flip':4/54,'Cash Hunt':2/54,'Pachinko':2/54,'Crazy Time':1/54};
  return (expectations[label]||0)*100;
}

function computeGap(label){
  for(let i=history.length-1;i>=0;i--) if(history[i]===label) return history.length-1-i;
  return history.length;
}

function isBonus(l){ return ['Coin Flip','Cash Hunt','Pachinko','Crazy Time'].includes(l); }

function renderStats(){
  const c = counts();
  const total = history.length;
  document.getElementById('total').innerText = total;
  let html = '<table><tr><th>Segment</th><th>Count</th><th>%</th><th>Expected %</th><th>Gap</th></tr>';
  for(const l of labelsAll){
    const pct = total?((c[l]/total*100).toFixed(2)):'0.00';
    const exp = expectedPct(l).toFixed(2);
    const gap = computeGap(l);
    const gapNote = (isBonus(l) && gap >= 30)? `<span class="warning">${gap} spins since last</span>`: gap;
    html += `<tr><td>${l}</td><td>${c[l]}</td><td>${pct}%</td><td>${exp}%</td><td>${gapNote}</td></tr>`;
  }
  html += '</table>';
  document.getElementById('stats').innerHTML = html;
  // recent tail
  const tail = history.slice(-60).reverse().map(s=>`<span style="display:inline-block;padding:6px;margin:4px;background:rgba(255,255,255,0.03);border-radius:6px">${s}</span>`).join('');
  document.getElementById('tail').innerHTML = tail;
  // gaps
  const bonuses = ['Coin Flip','Cash Hunt','Pachinko','Crazy Time'];
  let ghtml = '';
  for(const b of bonuses){
    const gap = computeGap(b);
    ghtml += `<div style="margin-bottom:8px"><strong>${b}:</strong> ${gap} spins since last</div>`;
  }
  document.getElementById('gaps').innerHTML = ghtml;
}

function parseAndAdd(text){
  if(!text) return;
  const parts = text.split(/[, \n]+/).map(s=>s.trim()).filter(Boolean);
  for(const p of parts){
    const tok = normalizeToken(p);
    if(tok) history.push(tok);
  }
  saveHistory();
  updateAll();
}

function exportCSV(){
  const csv = history.join(',');
  const blob = new Blob([csv],{type:'text/csv'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = 'R_crazytime_history.csv'; a.click(); URL.revokeObjectURL(url);
}

function resetAll(){
  if(!confirm('Clear all saved history?')) return;
  history = [];
  saveHistory();
  updateAll();
}

// Charts using Chart.js
let numbersChart = null;
let bonusChart = null;

function initCharts(){
  const ctxN = document.getElementById('numbersChart').getContext('2d');
  const ctxB = document.getElementById('bonusChart').getContext('2d');

  numbersChart = new Chart(ctxN, {
    type: 'bar',
    data: { labels: ['1','2','5','10'], datasets:[{ label:'Count', data:[0,0,0,0], backgroundColor:['#ffd166','#06d6a0','#118ab2','#073b4c'] }] },
    options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{display:false}} }
  });

  bonusChart = new Chart(ctxB, {
    type: 'doughnut',
    data: { labels: ['Coin Flip','Cash Hunt','Pachinko','Crazy Time'], datasets:[{ data:[0,0,0,0], backgroundColor:['#ff7b7b','#ffb86b','#9ad0ff','#cda6ff'] }] },
    options: { responsive:true, maintainAspectRatio:false, plugins:{legend:{position:'bottom'}} }
  });
}

function updateCharts(){
  const c = counts();
  numbersChart.data.datasets[0].data = [c['1'],c['2'],c['5'],c['10']];
  numbersChart.update();
  bonusChart.data.datasets[0].data = [c['Coin Flip'],c['Cash Hunt'],c['Pachinko'],c['Crazy Time']];
  bonusChart.update();
}

function updateAll(){
  renderStats();
  updateCharts();
}

document.addEventListener('DOMContentLoaded', ()=>{
  loadHistory();
  initCharts();
  renderStats();
  updateCharts();

  document.getElementById('addBtn').addEventListener('click', ()=>{
    const txt = document.getElementById('input').value;
    if(txt.trim()){ parseAndAdd(txt); document.getElementById('input').value=''; }
  });
  document.getElementById('resetBtn').addEventListener('click', resetAll);
  document.getElementById('exportBtn').addEventListener('click', exportCSV);

  document.getElementById('fileInput').addEventListener('change', async (e)=>{
    const f = e.target.files[0];
    if(!f) return;
    const txt = await f.text();
    parseAndAdd(txt);
  });
});
