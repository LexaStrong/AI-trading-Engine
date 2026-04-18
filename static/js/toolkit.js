// Tab switching
function showSection(id) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  event.target.classList.add('active');
}

// Draw trend chart
function drawTrendChart() {
  const canvas = document.getElementById('trendChart');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.offsetWidth * window.devicePixelRatio || 600;
  canvas.height = 90 * (window.devicePixelRatio || 1);
  ctx.scale(window.devicePixelRatio || 1, window.devicePixelRatio || 1);
  const w = canvas.offsetWidth, h = 90;
  ctx.clearRect(0, 0, w, h);

  // Uptrend segment
  const up = [[0,70],[30,55],[45,60],[75,35],[90,40],[120,15]];
  ctx.beginPath(); ctx.strokeStyle = '#00e676'; ctx.lineWidth = 2;
  up.forEach((p,i) => i===0 ? ctx.moveTo(p[0],p[1]) : ctx.lineTo(p[0],p[1]));
  ctx.stroke();

  // Sideways
  const side = [[140,45],[170,30],[195,48],[220,32],[250,46]];
  ctx.beginPath(); ctx.strokeStyle = '#ffd700'; ctx.lineWidth = 2;
  side.forEach((p,i) => i===0 ? ctx.moveTo(p[0],p[1]) : ctx.lineTo(p[0],p[1]));
  ctx.stroke();

  // Downtrend
  const down = [[270,20],[295,35],[315,28],[345,50],[360,42],[390,68]];
  ctx.beginPath(); ctx.strokeStyle = '#ff1744'; ctx.lineWidth = 2;
  down.forEach((p,i) => i===0 ? ctx.moveTo(p[0],p[1]) : ctx.lineTo(p[0],p[1]));
  ctx.stroke();

  // Labels
  ctx.fillStyle = '#7a8ba0'; ctx.font = '10px Space Mono'; ctx.fillText('UP', 40, 85);
  ctx.fillText('SIDE', 185, 85);
  ctx.fillText('DOWN', 305, 85);
}

// Risk calculator
function calcRisk() {
  const bal = parseFloat(document.getElementById('balance').value) || 0;
  const rp = parseFloat(document.getElementById('riskPct').value) || 1;
  const entry = parseFloat(document.getElementById('entry').value) || 0;
  const stop = parseFloat(document.getElementById('stop').value) || 0;
  const tp = parseFloat(document.getElementById('tp').value) || 0;

  const riskAmt = bal * rp / 100;
  const stopDist = Math.abs(entry - stop);
  const tpDist = Math.abs(tp - entry);
  const rr = stopDist > 0 ? (tpDist / stopDist).toFixed(2) : 0;
  const posSize = stopDist > 0 ? (riskAmt / stopDist).toFixed(4) : 0;

  document.getElementById('riskAmt').textContent = '$' + riskAmt.toFixed(2);
  document.getElementById('stopDist').textContent = stopDist.toFixed(2) + ' pts';
  document.getElementById('tpDist').textContent = tpDist.toFixed(2) + ' pts';
  document.getElementById('rrRatio').textContent = '1 : ' + rr;
  document.getElementById('posSize').textContent = posSize + ' units';

  const verdict = document.getElementById('verdict');
  if (rr >= 2) {
    verdict.textContent = '✓ Good Setup';
    verdict.className = 'result-good';
  } else if (rr >= 1.5) {
    verdict.textContent = '⚠ Acceptable';
    verdict.className = 'result-warn';
  } else {
    verdict.textContent = '✗ Poor R:R — Skip';
    verdict.className = 'result-bad';
  }
}

// Setup analyzer
function analyzeSetup() {
  const symbol = document.getElementById('symbol').value.toUpperCase() || 'ASSET';
  const tf = document.getElementById('timeframe').value;
  const dir = document.getElementById('direction').value;
  const entry = parseFloat(document.getElementById('scanEntry').value);
  const stop = parseFloat(document.getElementById('scanStop').value);
  const tp = parseFloat(document.getElementById('scanTP').value);
  const ema = document.getElementById('ema').value;
  const rsi = parseFloat(document.getElementById('rsiVal').value);
  const sr = document.getElementById('srLevel').value;

  const stopDist = Math.abs(entry - stop);
  const tpDist = Math.abs(tp - entry);
  const rr = stopDist > 0 ? (tpDist / stopDist).toFixed(1) : 0;

  let score = 0; let flags = []; let positives = [];

  // R/R check
  if (rr >= 2) { score += 25; positives.push('R/R ratio of 1:' + rr + ' is solid'); }
  else if (rr >= 1.5) { score += 10; flags.push('R/R of 1:' + rr + ' is below ideal 1:2'); }
  else { flags.push('R/R of 1:' + rr + ' is too low — consider skipping'); }

  // EMA check
  if ((dir === 'buy' && ema === 'above') || (dir === 'sell' && ema === 'below')) {
    score += 25; positives.push('EMA alignment supports your trade direction');
  } else if (ema === 'cross') {
    score += 15; positives.push('EMA crossing — valid but confirm with close');
  } else {
    flags.push('EMA alignment is against your direction — higher risk');
  }

  // RSI check
  if (dir === 'buy') {
    if (rsi < 30) { score += 25; positives.push('RSI ' + rsi + ' is oversold — good for buy'); }
    else if (rsi < 60) { score += 15; positives.push('RSI ' + rsi + ' is in neutral zone — acceptable'); }
    else { flags.push('RSI ' + rsi + ' is elevated for a buy — potential overbought risk'); }
  } else {
    if (rsi > 70) { score += 25; positives.push('RSI ' + rsi + ' is overbought — good for sell'); }
    else if (rsi > 40) { score += 15; positives.push('RSI ' + rsi + ' is in neutral zone — acceptable'); }
    else { flags.push('RSI ' + rsi + ' is low for a sell — potential oversold risk'); }
  }

  // S/R check
  if (sr === 'yes') { score += 25; positives.push('Entering at key S/R level improves probability'); }
  else { flags.push('Not entering at a key level — lower confluence'); score += 5; }

  score = Math.min(score, 100);
  let quality, qualityColor;
  if (score >= 80) { quality = 'HIGH QUALITY'; qualityColor = 'up'; }
  else if (score >= 55) { quality = 'MODERATE'; qualityColor = 'warn'; }
  else { quality = 'LOW QUALITY'; qualityColor = 'down'; }

  const out = document.getElementById('analysisOutput');
  out.style.display = 'block';

  let html = `<span class="highlight">━━ ANALYSIS: ${symbol} ${tf} ${dir.toUpperCase()} ━━</span><br><br>`;
  html += `Setup Score: <span class="${qualityColor}">● ${score}/100 — ${quality}</span><br>`;
  html += `Entry: <span class="highlight">${entry}</span> &nbsp;|&nbsp; Stop: <span class="down">${stop}</span> &nbsp;|&nbsp; Target: <span class="up">${tp}</span><br>`;
  html += `Risk/Reward: <span class="${rr >= 2 ? 'up' : rr >= 1.5 ? 'warn' : 'down'}">1 : ${rr}</span><br><br>`;

  if (positives.length) {
    html += `<span class="up">✓ Strengths:</span><br>`;
    positives.forEach(p => html += `&nbsp;&nbsp;• ${p}<br>`);
    html += '<br>';
  }
  if (flags.length) {
    html += `<span class="warn">⚠ Concerns:</span><br>`;
    flags.forEach(f => html += `&nbsp;&nbsp;• ${f}<br>`);
    html += '<br>';
  }

  if (score >= 75) {
    html += `<span class="up">▶ VERDICT: Setup looks reasonable to proceed. Use proper position sizing and confirm on chart.</span>`;
  } else if (score >= 50) {
    html += `<span class="warn">▶ VERDICT: Marginal setup. Consider waiting for better confluence or reducing position size.</span>`;
  } else {
    html += `<span class="down">▶ VERDICT: Setup has significant weaknesses. Consider skipping and waiting for a cleaner opportunity.</span>`;
  }

  out.innerHTML = html;
}

// Init
window.addEventListener('load', () => {
  setTimeout(drawTrendChart, 100);
  calcRisk();
});
window.addEventListener('resize', drawTrendChart);