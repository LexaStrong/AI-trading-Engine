// Update: Moved logic to hit Python Backend API instead of local front-end logic

let apiKey = localStorage.getItem('gemini_api_key') || '';
let currentBase64Image = null;
let currentMimeType = null;

// Dropzone handling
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

// API Key Management
function openModal() {
  document.getElementById('apiModal').classList.add('active');
  document.getElementById('apiKeyInput').value = apiKey;
}
function closeModal() {
  document.getElementById('apiModal').classList.remove('active');
}
function saveApiKey() {
  apiKey = document.getElementById('apiKeyInput').value.trim();
  if(apiKey) {
    localStorage.setItem('gemini_api_key', apiKey);
  } else {
    localStorage.removeItem('gemini_api_key');
  }
  closeModal();
}

// If no initial key, prompt user
if (!apiKey) {
  setTimeout(openModal, 1000);
}

// Vision Engine Logic
async function runVisionAI() {
  const output = document.getElementById('visionOutput');
  const scanner = document.getElementById('visionScanner');
  const btn = document.getElementById('visionBtn');

  if (!currentBase64Image) {
    output.style.display = 'block';
    output.innerHTML = '<span class="down-text">⚠ Error: Please upload a chart image first.</span>';
    return;
  }

  if (!apiKey) {
    openModal();
    return;
  }

  output.style.display = 'block';
  output.innerHTML = 'Connecting to Backend server and Google API...';
  scanner.style.display = 'block';
  btn.disabled = true;

  try {
    const response = await fetch('/api/vision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        mime_type: currentMimeType,
        base64_data: currentBase64Image
      })
    });

    const data = await response.json();
    
    if (!response.ok) {
      throw new Error(data.error || "Unknown server error");
    }

    // Refresh history
    fetchHistory();
    
    // Parse for verdict
    let verdictClass = 'wait';
    let verdictStr = 'WAIT';
    if (data.verdict === 'BUY' || data.verdict === 'LONG') { verdictClass = 'buy'; verdictStr = 'BUY / LONG'; }
    else if (data.verdict === 'SELL' || data.verdict === 'SHORT') { verdictClass = 'sell'; verdictStr = 'SELL / SHORT'; }

    // Simple Markdown parser for the output formatting
    let formattedText = data.text_response
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n\n/g, '<br><br>')
      .replace(/\n\d+\./g, '<br><br><strong>• </strong>')
      .replace(/\n- /g, '<br>• ');

    output.innerHTML = `
      <div class="verdict-badge ${verdictClass}">${verdictStr}</div>
      <div class="md-response">${formattedText}</div>
    `;

  } catch (err) {
    output.innerHTML = `<span class="down-text">⚠ API connection failed: ${err.message}</span>`;
    if(err.message.includes('API key')) localStorage.removeItem('gemini_api_key');
  } finally {
    scanner.style.display = 'none';
    btn.disabled = false;
  }
}

// Math Engine Logic (now hitting backend)
async function runMathEngine() {
  const val = document.getElementById('dataInput').value.trim();
  const out = document.getElementById('mathOutput');
  out.style.display = 'block';
  
  if (!val) {
    out.innerHTML = `<span class="down-text">⚠ Error: No data sequence detected.</span>`;
    return;
  }

  out.innerHTML = `Calculating complex regression models...`;
  
  try {
    const response = await fetch('/api/math', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data_string: val })
    });
    
    const data = await response.json();
    
    if (!response.ok) { throw new Error(data.error || "Math engine error"); }
    
    fetchHistory();

    let vClass = 'wait';
    if (data.verdict.includes('BUY')) vClass = 'buy';
    else if (data.verdict.includes('SELL')) vClass = 'sell';

    let html = `
      <div class="verdict-badge ${vClass}">${data.verdict}</div><br>
      <span class="highlight">STATUS:</span> Statistical Regression Complete<br>
      <span class="highlight">DATA N:</span> ${data.n_points} points<br>
      <span class="highlight">TRAJECTORY SLOPE (m):</span> ${data.slope.toFixed(5)}<br>
      <span class="highlight">TREND CONFIDENCE (R²):</span> ${(data.r_squared * 100).toFixed(1)}%<br><br>
      <div class="md-response">${data.analysis}</div>
    `;
    out.innerHTML = html;
  } catch (err) {
    out.innerHTML = `<span class="down-text">⚠ Backend Error: ${err.message}</span>`;
  }
}

// History Fetching
async function fetchHistory() {
  try {
    const response = await fetch('/api/history');
    const logs = await response.json();
    
    const container = document.getElementById('historyList');
    if (!container) return; // if container isn't ready
    
    if (logs.length === 0) {
      container.innerHTML = `<span style="font-size:12px;color:var(--muted)">No scan history yet.</span>`;
      return;
    }
    
    let html = '';
    logs.reverse().forEach(log => {
      let vClass = 'wait';
      if(log.verdict.includes('BUY')) vClass='buy';
      if(log.verdict.includes('SELL')) vClass='sell';
      
      let date = new Date(log.timestamp).toLocaleString();
      
      html += `
        <div class="history-item">
          <div>
            <div class="type">${log.type === 'vision' ? '🖼️ Visual Scan' : '🧮 Math Regression'}</div>
            <div class="timestamp">${date}</div>
          </div>
          <div class="history-verdict ${vClass}">${log.verdict}</div>
        </div>
      `;
    });
    container.innerHTML = html;
  } catch (err) {
    console.error("Failed to fetch history", err);
  }
}

// Load history on page run
window.onload = () => {
  fetchHistory();
};
