import os

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'dev-secret-key-change-in-production')
    DATABASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'database', 'tasks.db')
    DEBUG = True