import os
import json
import base64
import time
import datetime
import google.generativeai as genai

HISTORY_FILE = os.path.join('data', 'history.json')

def run_vision_analysis(api_key, mime_type, base64_data, upload_folder):
    """
    Saves the image temporarily, calls the Gemini API via the python SDK, and updates history.
    """
    genai.configure(api_key=api_key)
    
    # Save Image locally with a timestamp
    timestamp = int(time.time())
    ext = 'png'
    if 'jpeg' in mime_type or 'jpg' in mime_type: ext = 'jpg'
    file_name = f"scan_{timestamp}.{ext}"
    file_path = os.path.join(upload_folder, file_name)
    
    with open(file_path, "wb") as fh:
        fh.write(base64.b64decode(base64_data))
        
    # Clean up old images (keep for ~24 hours) - naive approach: delete files older than 1 day
    _cleanup_old_images(upload_folder, max_age_seconds=86400)
        
    # Prepare model
    model = genai.GenerativeModel('gemini-1.5-pro-latest')
    
    prompt = """You are an elite, highly assertive algorithmic trading AI. 
    Analyze this chart image in deep detail. 
    Include the following sections in your response using markdown:
    1. **Topographical Assessment**: Describe the trend, visible indicators, patterns, support/resistance zones. Do not say "it looks like", state what it is mathematically.
    2. **Breakout / Rejection Probability**: Evaluate the likelihood of what happens next based on the visible candlesticks.
    3. **Verdict**: You MUST end your response with a clear, definitive verdict. Format it *exactly* as follows on a new line: "VERDICT: BUY", "VERDICT: SELL", or "VERDICT: WAIT" based on your highest algorithmic probability. Add a 1-sentence justification next to it."""

    # We must use Gemini part specs directly with mime_type
    image_part = {
        "mime_type": mime_type,
        "data": base64_data
    }
    
    response = model.generate_content([prompt, image_part], generation_config=genai.types.GenerationConfig(temperature=0.2))
    
    text_response = response.text
    
    # Parse Verdict
    verdict = 'WAIT'
    if 'VERDICT: BUY' in text_response:
        verdict = 'BUY / LONG'
    elif 'VERDICT: SELL' in text_response:
        verdict = 'SELL / SHORT'
        
    # Save History
    log_entry = {
        'id': str(timestamp),
        'timestamp': datetime.datetime.utcnow().isoformat() + 'Z',
        'type': 'vision',
        'verdict': verdict,
        'image_path': f'/static/uploads/{file_name}',
    }
    _save_to_history(log_entry)
        
    return {
        "verdict": verdict,
        "text_response": text_response,
        "image_path": log_entry['image_path']
    }

def get_history():
    if os.path.exists(HISTORY_FILE):
        try:
            with open(HISTORY_FILE, 'r') as f:
                return json.load(f)
        except:
            return []
    return []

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
    logs = logs[-50:]
    with open(HISTORY_FILE, 'w') as f:
        json.dump(logs, f, indent=2)

def _cleanup_old_images(folder, max_age_seconds):
    now = time.time()
    for filename in os.listdir(folder):
        file_path = os.path.join(folder, filename)
        if os.path.isfile(file_path):
            if os.stat(file_path).st_mtime < now - max_age_seconds:
                try:
                    os.remove(file_path)
                except:
                    pass
