import os
import json
from flask import Blueprint, request, jsonify, session
from werkzeug.security import generate_password_hash, check_password_hash

# Create a blueprint for authentication routes
auth_bp = Blueprint('auth', __name__)

# Simple in-memory user storage (in a real app, this would be a database)
USERS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'users.json')

def load_users():
    if os.path.exists(USERS_FILE):
        with open(USERS_FILE, 'r') as f:
            return json.load(f)
    return {}

def save_users(users):
    with open(USERS_FILE, 'w') as f:
        json.dump(users, f, indent=2)

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    
    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Username and password are required'}), 400
    
    username = data.get('username')
    password = data.get('password')
    email = data.get('email', '')
    
    users = load_users()
    
    if username in users:
        return jsonify({'error': 'Username already exists'}), 400
    
    # Store the new user with hashed password
    users[username] = {
        'username': username,
        'password': generate_password_hash(password),
        'email': email
    }
    
    save_users(users)
    
    return jsonify({'message': 'User registered successfully'}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    
    if not data or not data.get('username') or not data.get('password'):
        return jsonify({'error': 'Username and password are required'}), 400
    
    username = data.get('username')
    password = data.get('password')
    
    users = load_users()
    
    if username not in users or not check_password_hash(users[username]['password'], password):
        return jsonify({'error': 'Invalid username or password'}), 401
    
    # Set session data
    session['user'] = username
    
    return jsonify({'message': 'Logged in successfully', 'username': username}), 200

@auth_bp.route('/logout', methods=['GET'])
def logout():
    session.pop('user', None)
    return jsonify({'message': 'Logged out successfully'}), 200

@auth_bp.route('/check', methods=['GET'])
def check_auth():
    if 'user' in session:
        return jsonify({'authenticated': True, 'username': session['user']}), 200
    return jsonify({'authenticated': False}), 401