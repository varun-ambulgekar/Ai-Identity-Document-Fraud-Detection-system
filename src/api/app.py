import os
import sys
import json
import uuid
from flask import Flask, request, jsonify, session
from werkzeug.utils import secure_filename
import logging
from flask_cors import CORS

# Add parent directory to path to import the model
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from models.aadhaar_fraud_detector import AadhaarFraudDetector
from api.auth import auth_bp

app = Flask(__name__)
app.config['UPLOAD_FOLDER'] = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'uploads')
app.config['MAX_CONTENT_LENGTH'] = 16 * 1024 * 1024  # 16MB max upload size
app.config['SECRET_KEY'] = 'your_secret_key_here'  # Change this in production
app.config['SESSION_COOKIE_SAMESITE'] = 'Lax'
app.config['SESSION_COOKIE_SECURE'] = False  # Set to True in production with HTTPS
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)

# Enable CORS for all routes
CORS(app, supports_credentials=True, origins=["http://localhost:3000"], allow_headers=["Content-Type", "Authorization"])

# Register the auth blueprint
app.register_blueprint(auth_bp, url_prefix='/api')

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize the model
detector = AadhaarFraudDetector()
model_loaded = detector.load_model()

if not model_loaded:
    logger.warning("No pre-trained model found. Please train the model first.")

# Allowed file extensions
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg'}

def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'model_loaded': model_loaded
    })

@app.route('/api/detect', methods=['POST'])
def detect_fraud():
    """Endpoint to detect if an Aadhaar card is fraudulent"""
    # Check if the post request has the file part
    if 'file' not in request.files:
        return jsonify({'error': 'No file part in the request'}), 400
    
    file = request.files['file']
    
    # If user does not select file, browser also submits an empty part without filename
    if file.filename == '':
        return jsonify({'error': 'No file selected'}), 400
    
    if file and allowed_file(file.filename):
        # Generate a unique filename to avoid collisions
        filename = str(uuid.uuid4()) + '_' + secure_filename(file.filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
        
        try:
            # Save the file temporarily
            file.save(filepath)
            
            # Process the image with the model
            result = detector.predict(filepath)
            
            # Add the filename to the result
            result['filename'] = filename
            
            # Clean up the file after processing
            os.remove(filepath)
            
            return jsonify(result)
        
        except Exception as e:
            logger.error(f"Error processing image: {str(e)}")
            # Clean up the file if it exists
            if os.path.exists(filepath):
                os.remove(filepath)
            return jsonify({'error': str(e)}), 500
    
    return jsonify({'error': 'File type not allowed'}), 400

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8000))
    app.run(host='0.0.0.0', port=port, debug=True)