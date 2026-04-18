from flask_sqlalchemy import SQLAlchemy
from flask_login import UserMixin
from werkzeug.security import generate_password_hash, check_password_hash
import os

db = SQLAlchemy()

class User(UserMixin, db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    
    # Store their personal API key encrypted or just locally (for MVP, we store plaintext or they still rely on browser localStorage)
    # We'll just stick to keeping the API key on the frontend localStorage for now, as it's safer for users not to push keys to DB randomly
    # but we will track their history.
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password)
        
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

def init_db(app):
    db_path = os.path.join(os.path.dirname(__file__), '../data/nova.sqlite')
    app.config['SQLALCHEMY_DATABASE_URI'] = f'sqlite:///{db_path}'
    app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
    
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    
    db.init_app(app)
    
    with app.app_context():
        db.create_all()
