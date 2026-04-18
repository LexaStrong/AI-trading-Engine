import os
from flask import Flask, render_template, request, jsonify, session
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from backend.ai_engine import run_vision_analysis, get_history
from backend.analytics import run_math_engine
from backend.auth import db, init_db, User
from backend.market_data import fetch_live_data
from backend.advanced_ta import calculate_confluence
from backend.backtest_engine import run_backtest_simulation

app = Flask(__name__)
# Secret key required for sessions and Flask-Login
app.secret_key = os.urandom(24)

# Config paths
app.config['UPLOAD_FOLDER'] = os.path.join('static', 'uploads')
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Initialize DB
init_db(app)

# Setup Login Manager
login_manager = LoginManager()
login_manager.init_app(app)
@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

# ROUTES
@app.route('/')
def index():
    return render_template('trading-toolkit.html')

@app.route('/ai-trading-algo.html')
def ai_algo():
    return render_template('ai-trading-algo.html')

# AUTHENTICATION API
@app.route('/api/auth/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username')
    password = data.get('password')
    
    if User.query.filter_by(username=username).first():
        return jsonify({"error": "User already exists"}), 400
        
    user = User(username=username)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()
    
    login_user(user)
    return jsonify({"success": True, "username": username}), 200

@app.route('/api/auth/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data.get('username')).first()
    if user and user.check_password(data.get('password')):
        login_user(user)
        return jsonify({"success": True, "username": user.username}), 200
    return jsonify({"error": "Invalid username or password"}), 401

@app.route('/api/auth/status', methods=['GET'])
def auth_status():
    if current_user.is_authenticated:
        return jsonify({"authenticated": True, "username": current_user.username})
    return jsonify({"authenticated": False})

@app.route('/api/auth/logout', methods=['POST'])
@login_required
def logout():
    logout_user()
    return jsonify({"success": True}), 200

# TRADING APIS (Protected via @login_required in a strict prod env, but left open for demo)
# Or we can protect them, but JS needs to handle the 401. Let's protect them to show the Auth layer.
@app.route('/api/vision', methods=['POST'])
@login_required
def api_vision():
    data = request.json
    api_key = data.get('api_key')
    mime_type = data.get('mime_type')
    base64_data = data.get('base64_data')

    if not api_key or not base64_data:
        return jsonify({"error": "Missing API Key or Image Data"}), 400

    try:
        result = run_vision_analysis(api_key, mime_type, base64_data, app.config['UPLOAD_FOLDER'])
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/math', methods=['POST'])
@login_required
def api_math():
    data = request.json
    data_string = data.get('data_string')

    if not data_string:
        return jsonify({"error": "No data string provided"}), 400

    try:
        result = run_math_engine(data_string)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/history', methods=['GET'])
@login_required
def api_history():
    try:
        logs = get_history()
        return jsonify(logs), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/live_data', methods=['POST'])
@login_required
def api_live_data():
    data = request.json
    ticker = data.get('ticker')
    if not ticker:
        return jsonify({"error": "Ticker required"}), 400
        
    try:
        df = fetch_live_data(ticker)
        confluence = calculate_confluence(df)
        return jsonify(confluence), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/api/backtest', methods=['POST'])
@login_required
def api_backtest():
    data = request.json
    csv_string = data.get('csv_data')
    if not csv_string:
         return jsonify({"error": "CSV data required"}), 400
         
    try:
        result = run_backtest_simulation(csv_string)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({"error": str(e)}), 500

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
