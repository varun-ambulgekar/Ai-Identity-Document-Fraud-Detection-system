from flask import Flask, request, jsonify, session
from flask_cors import CORS
from flask_login import LoginManager, login_user, logout_user, login_required, current_user
from werkzeug.security import generate_password_hash, check_password_hash
from functools import wraps
import base64
import io
from PIL import Image
import numpy as np
import tempfile
import os
from source.image_enhancement import enhance_image
from config import db, User, EnhancedImage, login_manager
import sys

# Add model path to sys.path
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src', 'models'))
from aadhaar_fraud_detector import AadhaarFraudDetector

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///app.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False  # True in production with HTTPS

# Enable CORS
CORS(app,
     supports_credentials=True,
     resources={r"/*": {"origins": ["http://localhost:3000", "http://localhost:5173"]}},
     allow_headers=["Content-Type", "Authorization"],
     expose_headers=["Content-Type", "Authorization"],
     methods=["GET", "POST", "OPTIONS"])

# Initialize DB and login manager
db.init_app(app)
login_manager.init_app(app)
login_manager.session_protection = "strong"

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(User, int(user_id))

# ----- CONFIG -----
THRESHOLD_AUTHENTICITY = 90.0  # percent; below this will be marked as fraud/suspicious
# ------------------

# Load model
fraud_detector = AadhaarFraudDetector()
if not fraud_detector.load_model():
    raise RuntimeError("Model could not be loaded. Ensure 'aadhaar_fraud_model.pkl' exists in your project folder.")

@app.route('/')
def health_check():
    return jsonify({'status': 'healthy', 'message': 'Image enhancement + Aadhaar fraud detection server running'})

# Auth decorator
def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        if current_user.is_authenticated:
            return f(*args, **kwargs)
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            token = auth_header.split(' ')[1]
            if token:
                request.token_auth = True
                return f(*args, **kwargs)
        return jsonify({'error': 'Authentication required'}), 401
    return decorated

# Register
@app.route('/register', methods=['POST'])
def register():
    data = request.json
    if User.query.filter_by(username=data['username']).first():
        return jsonify({'error': 'Username already exists'}), 400
    if User.query.filter_by(email=data['email']).first():
        return jsonify({'error': 'Email already exists'}), 400

    user = User(
        username=data['username'],
        email=data['email'],
        password=generate_password_hash(data['password'])
    )
    db.session.add(user)
    db.session.commit()
    return jsonify({'message': 'User registered successfully'})

# Login
@app.route('/login', methods=['POST'])
def login():
    data = request.json
    user = User.query.filter_by(username=data['username']).first()
    if user and check_password_hash(user.password, data['password']):
        login_user(user)
        return jsonify({'message': 'Logged in successfully'})
    return jsonify({'error': 'Invalid credentials'}), 401

# Logout
@app.route('/logout')
@login_required
def logout():
    logout_user()
    return jsonify({'message': 'Logged out successfully'})

# ✅ Aadhaar Document Fraud Analysis with enhancement and 90% threshold
@app.route('/analyze-document', methods=['POST'])
@token_required
def analyze_document():
    try:
        image_data = request.json.get('image')
        if not image_data:
            return jsonify({'error': 'No image data provided'}), 400

        # Remove base64 prefix if present
        if 'base64,' in image_data:
            image_data = image_data.split('base64,')[1]

        # Decode image
        try:
            image_bytes = base64.b64decode(image_data)
            image = Image.open(io.BytesIO(image_bytes))
            if image.mode not in ('RGB', 'L'):
                image = image.convert('RGB')
        except Exception as e:
            return jsonify({'error': f'Failed to decode image: {str(e)}'}), 400

        # Convert to numpy array for enhancement
        image_array = np.array(image)

        # Enhancement parameters
        parameters = {
            'local_contrast': 1.2,
            'mid_tones': 0.5,
            'tonal_width': 0.5,
            'areas_dark': 0.7,
            'areas_bright': 0.5,
            'brightness': 0.1,
            'saturation_degree': 1.2,
            'preserve_tones': True,
            'color_correction': True
        }

        # Enhance the image
        enhanced_image_array = enhance_image(image_array, parameters, verbose=False)
        if enhanced_image_array.max() > 1.0:
            enhanced_image_array = enhanced_image_array / 255.0
        enhanced_image_array = (enhanced_image_array * 255.0).clip(0, 255).astype('uint8')
        enhanced_image = Image.fromarray(enhanced_image_array)

        # Save temporarily for prediction
        with tempfile.NamedTemporaryFile(delete=False, suffix=".png") as temp_file:
            enhanced_image.save(temp_file.name)
            temp_path = temp_file.name

        # Predict on enhanced image
        prediction_result = fraud_detector.predict(temp_path)
        os.remove(temp_path)

        if "error" in prediction_result:
            return jsonify({'error': prediction_result["error"]}), 400

        # Enforce 85% authenticity threshold
        confidence_percent = prediction_result["confidence"] * 100
        if confidence_percent >= 85:
            status = "authentic"
        else:
            status = "suspicious"

        analysis_result = {
            'authenticity_score': round(confidence_percent, 2),
            'is_fraud': status != "authentic",
            'status': status,  # frontend can use this
            'classification': prediction_result["class"],
            'confidence': prediction_result["confidence"],
            'analysis_timestamp': np.datetime64('now').astype(str)
        }

        return jsonify(analysis_result)

    except Exception as e:
        print(f"Server error: {str(e)}")
        return jsonify({'error': str(e)}), 500


# Enhance-image route (unchanged)
@app.route('/enhance-image', methods=['POST'])
@token_required
def enhance_document():
    try:
        image_data = request.json.get('image')
        if not image_data:
            return jsonify({'error': 'No image data provided'}), 400

        if 'base64,' in image_data:
            image_data = image_data.split('base64,')[1]

        image_bytes = base64.b64decode(image_data)
        image = Image.open(io.BytesIO(image_bytes))

        if image.mode in ('RGBA', 'LA'):
            image = image.convert('RGB')
        elif image.mode not in ('RGB', 'L'):
            image = image.convert('RGB')

        image_array = np.array(image)

        parameters = {
            'local_contrast': 1.2,
            'mid_tones': 0.5,
            'tonal_width': 0.5,
            'areas_dark': 0.7,
            'areas_bright': 0.5,
            'brightness': 0.1,
            'saturation_degree': 1.2,
            'preserve_tones': True,
            'color_correction': True
        }

        enhanced_image_array = enhance_image(image_array, parameters, verbose=False)
        if enhanced_image_array.max() > 1.0:
            enhanced_image_array = enhanced_image_array / 255.0
        enhanced_image_array = (enhanced_image_array * 255.0).clip(0, 255).astype('uint8')
        enhanced_image = Image.fromarray(enhanced_image_array.astype('uint8'))

        buffered = io.BytesIO()
        enhanced_image.save(buffered, format="PNG")
        enhanced_image_base64 = base64.b64encode(buffered.getvalue()).decode('utf-8')

        if hasattr(request, 'token_auth') and request.token_auth:
            return jsonify({'enhanced_image': f'data:image/png;base64,{enhanced_image_base64}'})
        else:
            enhanced_image_record = EnhancedImage(
                original_image=image_bytes,
                enhanced_image=buffered.getvalue(),
                user_id=current_user.id
            )
            db.session.add(enhanced_image_record)
            db.session.commit()

            return jsonify({
                'enhanced_image': f'data:image/png;base64,{enhanced_image_base64}',
                'image_id': enhanced_image_record.id
            })

    except Exception as e:
        print(f"Server error: {str(e)}")
        return jsonify({'error': str(e)}), 500

# Get user images
@app.route('/user-images')
@login_required
def get_user_images():
    images = EnhancedImage.query.filter_by(user_id=current_user.id).order_by(EnhancedImage.created_at.desc()).all()
    return jsonify([
        {
            'id': img.id,
            'original_image': base64.b64encode(img.original_image).decode('utf-8'),
            'enhanced_image': base64.b64encode(img.enhanced_image).decode('utf-8'),
            'created_at': img.created_at.isoformat()
        } for img in images
    ])

# DB init & run
with app.app_context():
    db.create_all()

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001)
