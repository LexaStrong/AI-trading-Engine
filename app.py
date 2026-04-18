import os
from flask import Flask, render_template, request, jsonify
from backend.ai_engine import run_vision_analysis, get_history
from backend.analytics import run_math_engine

app = Flask(__name__)

# Config paths
app.config['UPLOAD_FOLDER'] = os.path.join('static', 'uploads')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

@app.route('/')
def index():
    return render_template('trading-toolkit.html')

@app.route('/ai-trading-algo.html')
def ai_algo():
    return render_template('ai-trading-algo.html')

@app.route('/api/vision', methods=['POST'])
def api_vision():
    data = request.json
    api_key = data.get('api_key')
    mime_type = data.get('mime_type')
    base64_data = data.get('base64_data')

    if not api_key or not base64_data:
        return jsonify({"error": "Missing API Key or Image Data"}), 400

    try:
        # Pass to backend AI logic for processing and saving history
        result = run_vision_analysis(api_key, mime_type, base64_data, app.config['UPLOAD_FOLDER'])
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/math', methods=['POST'])
def api_math():
    data = request.json
    data_string = data.get('data_string')

    if not data_string:
        return jsonify({"error": "No data string provided"}), 400

    try:
        # Pass to backend Analytics logic
        result = run_math_engine(data_string)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/history', methods=['GET'])
def api_history():
    try:
        logs = get_history()
        return jsonify(logs), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
