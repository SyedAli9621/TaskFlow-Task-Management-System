from flask import Flask
from flask_cors import CORS
from models import init_db
from routes import tasks_bp

app = Flask(__name__)
CORS(app)

# Initialize database on startup
init_db()

# Register blueprints
app.register_blueprint(tasks_bp, url_prefix='/api')

if __name__ == '__main__':
    app.run(debug=True, port=5000)