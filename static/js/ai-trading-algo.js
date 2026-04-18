let apiKey = localStorage.getItem('gemini_api_key') || '';
let currentBase64Image = null;
let currentMimeType = null;
let isAuthenticated = false;

// -------------- AUTHENTICATION --------------
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/status');
    const data = await res.json();
    if(data.authenticated) {
      isAuthenticated = true;
      document.getElementById('authModal').classList.remove('active');
      document.getElementById('mainApp').style.display = 'grid';
      document.getElementById('logoutBtn').style.display = 'block';
      fetchHistory();
      if (!apiKey) setTimeout(openConfigModal, 1000);
    } else {
      document.getElementById('authModal').classList.add('active');
      document.getElementById('mainApp').style.display = 'none';
      document.getElementById('logoutBtn').style.display = 'none';
    }
  } catch(e) { console.error(e); }
}

async function login() {
  const u = document.getElementById('authUsername').value;
  const p = document.getElementById('authPassword').value;
  try {
    const res = await fetch('/api/auth/login', {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username: u, password: p})
    });
    if(res.ok) checkAuth();
    else document.getElementById('authError').innerText = "Invalid credentials";
  } catch(e) { document.getElementById('authError').innerText = "Server Error"; }
}

async function register() {
  const u = document.getElementById('authUsername').value;
  const p = document.getElementById('authPassword').value;
  if(!u || !p) { document.getElementById('authError').innerText = "Fill all fields"; return; }
  try {
    const res = await fetch('/api/auth/register', {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({username: u, password: p})
    });
    const data = await res.json();
    if(res.ok) checkAuth();
    else document.getElementById('authError').innerText = data.error || "Register failed";
  } catch(e) { document.getElementById('authError').innerText = "Server Error"; }
}

async function logout() {
  await fetch('/api/auth/logout', {method: 'POST'});
  isAuthenticated = false;
  checkAuth();
}

// -------------- UI HANDLING --------------
const dropZone = document.getElementById('dropZone');
dropZone.addEventListener('dragover', (e) => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files);
});

function handleFile(files) {
  const file = files[0];
  if (!file || !file.type.startsWith('image/')) return;
  currentMimeType = file.type;
  const reader = new FileReader();
  reader.onload = (e) => {
    currentBase64Image = e.target.result.split(',')[1];
    const img = document.getElementById('imagePreview');
    img.src = e.target.result;
    img.style.display = 'block';
  };
  reader.readAsDataURL(file);
}

function openConfigModal() {
  document.getElementById('apiModal').classList.add('active');
  document.getElementById('apiKeyInput').value = apiKey;
}
function closeConfigModal() { document.getElementById('apiModal').classList.remove('active'); }

function saveApiKey() {
  apiKey = document.getElementById('apiKeyInput').value.trim();
  if(apiKey) localStorage.setItem('gemini_api_key', apiKey);
  else localStorage.removeItem('gemini_api_key');
  closeConfigModal();
}

// -------------- API CALLS --------------

async function runLiveData() {
  const ticker = document.getElementById('liveTicker').value.trim();
  const out = document.getElementById('liveOutput');
  if(!ticker) return;
  
  out.style.display = 'block';
  out.innerHTML = `Fetching live data for ${ticker} via Yahoo Finance...`;
  
  try {
    const res = await fetch('/api/live_data', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ticker: ticker})
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || "Failed finding ticker.");
    
    let vClass = data.score >= 50 ? 'buy' : (data.score <= -50 ? 'sell' : 'wait');
    
    let html = `
      <div class="verdict-badge ${vClass}">${data.verdict}</div><br>
      <span class="highlight">Ticker:</span> ${ticker}<br>
      <span class="highlight">Close Price:</span> ${data.close}<br>
      <span class="highlight">RSI (14):</span> ${data.rsi}<br>
      <span class="highlight">Confluence Score:</span> ${data.score}/100<br><br>
    `;
    
    if(data.positives.length) {
      html += `<span class="up-text">➕ Bullish Filters:</span><br>`;
      data.positives.forEach(p => html += `• ${p}<br>`);
      html += `<br>`;
    }
    if(data.negatives.length) {
      html += `<span class="down-text">➖ Bearish Filters:</span><br>`;
      data.negatives.forEach(n => html += `• ${n}<br>`);
    }
    out.innerHTML = html;
  } catch(e) {
    out.innerHTML = `<span class="down-text">⚠ ${e.message}</span>`;
  }
}

async function runVisionAI() {
  const output = document.getElementById('visionOutput');
  const scanner = document.getElementById('visionScanner');
  if (!currentBase64Image) {
    output.style.display='block'; output.innerHTML='<span class="down-text">⚠ Upload image first.</span>'; return;
  }
  if (!apiKey) { openConfigModal(); return; }

  output.style.display = 'block';
  output.innerHTML = 'Connecting to Google Gemini 1.5 Pro via Python Server...';
  scanner.style.display = 'block';

  try {
    const res = await fetch('/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: apiKey, mime_type: currentMimeType, base64_data: currentBase64Image })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    fetchHistory();
    let vClass = 'wait';
    if(data.verdict.includes('BUY')) vClass = 'buy';
    if(data.verdict.includes('SELL')) vClass = 'sell';

    let formattedText = data.text_response
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '<br><br>').replace(/\n\d+\./g, '<br><br><strong>• </strong>').replace(/\n- /g, '<br>• ');

    output.innerHTML = `<div class="verdict-badge ${vClass}">${data.verdict}</div><div class="md-response">${formattedText}</div>`;
  } catch (err) {
    output.innerHTML = `<span class="down-text">⚠ ${err.message}</span>`;
    if(err.message.includes('API key')) localStorage.removeItem('gemini_api_key');
  } finally { scanner.style.display = 'none'; }
}

async function runMathEngine() {
  const val = document.getElementById('dataInput').value.trim();
  const out = document.getElementById('mathOutput');
  if(!val) return;
  out.style.display = 'block';
  out.innerHTML = `Calculating complex regression models...`;
  try {
    const res = await fetch('/api/math', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data_string: val })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    fetchHistory();
    let vClass = data.verdict.includes('BUY') ? 'buy' : (data.verdict.includes('SELL') ? 'sell' : 'wait');
    out.innerHTML = `
      <div class="verdict-badge ${vClass}">${data.verdict}</div><br>
      <span class="highlight">DATA N:</span> ${data.n_points} points<br>
      <span class="highlight">SLOPE:</span> ${data.slope.toFixed(5)}<br>
      <span class="highlight">R² VARIANCE:</span> ${(data.r_squared * 100).toFixed(1)}%<br><br>
      <div class="md-response">${data.analysis}</div>
    `;
  } catch (err) { out.innerHTML = `<span class="down-text">⚠ ${err.message}</span>`; }
}

async function runBacktest() {
  const val = document.getElementById('backtestInput').value.trim();
  const out = document.getElementById('backtestOutput');
  if(!val) return;
  out.style.display = 'block';
  out.innerHTML = `Simulating strategy performance over dataframe...`;
  
  try {
    const res = await fetch('/api/backtest', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ csv_data: val })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    
    let pnlClass = data.total_return_pct > 0 ? "up-text" : "down-text";
    out.innerHTML = `
      <div class="verdict-badge ${data.total_return_pct>0?'buy':'sell'}">${data.win_rate}% Win Rate</div><br>
      <span class="highlight">Strategy:</span> ${data.strategy}<br>
      <span class="highlight">Total Trades:</span> ${data.total_trades}<br>
      <span class="highlight">Start Capital:</span> $${data.starting_capital}<br>
      <span class="highlight">End Capital:</span> $${data.ending_capital}<br>
      <span class="highlight">Net Return:</span> <span class="${pnlClass}">${data.total_return_pct}%</span>
    `;
  } catch (err) { out.innerHTML = `<span class="down-text">⚠ ${err.message}</span>`; }
}

async function fetchHistory() {
  if(!isAuthenticated) return;
  try {
    const res = await fetch('/api/history');
    const logs = await res.json();
    const container = document.getElementById('historyList');
    if (logs.length === 0) { container.innerHTML = `<span style="font-size:12px;color:var(--muted)">No history.</span>`; return; }
    
    let html = '';
    logs.reverse().forEach(log => {
      let vClass = log.verdict.includes('BUY') ? 'buy' : (log.verdict.includes('SELL') ? 'sell' : 'wait');
      html += `
        <div class="history-item">
          <div><div class="type">${log.type === 'vision' ? '🖼️ Vision' : '🧮 Math'}</div><div class="timestamp">${new Date(log.timestamp).toLocaleString()}</div></div>
          <div class="history-verdict ${vClass}">${log.verdict}</div>
        </div>
      `;
    });
    container.innerHTML = html;
  } catch (err) {}
}

window.onload = () => { checkAuth(); };
