import json
import os
import datetime

HISTORY_FILE = os.path.join('data', 'history.json')

def run_math_engine(data_string):
    numbers = []
    parts = data_string.replace(',', ' ').replace('\n', ' ').split()
    
    for p in parts:
        try:
            numbers.append(float(p))
        except ValueError:
            continue
            
    if len(numbers) < 3:
        raise Exception("Insufficient data. Minimum 3 valid numerical points required.")

    n = len(numbers)
    sum_x = sum(range(n))
    sum_y = sum(numbers)
    sum_xy = sum(i * numbers[i] for i in range(n))
    sum_x2 = sum(i * i for i in range(n))
    
    slope = (n * sum_xy - sum_x * sum_y) / (n * sum_x2 - sum_x * sum_x) if (n * sum_x2 - sum_x * sum_x) != 0 else 0
    intercept = (sum_y - slope * sum_x) / n
    
    mean_y = sum_y / n
    ss_tot = sum((y - mean_y)**2 for y in numbers)
    ss_res = sum((numbers[i] - (intercept + slope * i))**2 for i in range(n))
    
    r_squared = 1 - (ss_res / ss_tot) if ss_tot != 0 else 0
    
    verdict = 'WAIT'
    if slope > 0 and r_squared > 0.6:
        verdict = 'BUY / LONG'
        analysis = "▶ Mathematical Uptrend Channel confirmed by variance algorithm."
    elif slope < 0 and r_squared > 0.6:
        verdict = 'SELL / SHORT'
        analysis = "▶ Mathematical Downtrend Distribution. Structural resistance verified."
    else:
        analysis = "▶ Ranging or Chaotic distribution. R² fitness too low for linear entry. Avoid breakout trades."
        
    result = {
        'n_points': n,
        'slope': slope,
        'r_squared': r_squared,
        'verdict': verdict,
        'analysis': analysis
    }
    
    # Save History
    log_entry = {
        'id': datetime.datetime.utcnow().strftime('%Y%timestamp%H%M%S%f'),
        'timestamp': datetime.datetime.utcnow().isoformat() + 'Z',
        'type': 'math',
        'verdict': verdict,
        'details': f"N: {n}, Slope: {slope:.4f}, R2: {r_squared:.4f}"
    }
    _save_to_history(log_entry)
        
    return result

def _save_to_history(log_entry):
    os.makedirs(os.path.dirname(HISTORY_FILE), exist_ok=True)
    logs = []
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, 'r') as f:
                logs = json.load(f)
        except:
            pass
    logs.append(log_entry)
    # Keep only last 50
    logs = logs[-50:]
    with open(HISTORY_FILE, 'w') as f:
        json.dump(logs, f, indent=2)
