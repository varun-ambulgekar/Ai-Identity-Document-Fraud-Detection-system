import os
import numpy as np
import cv2
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, classification_report
import joblib
from source.image_enhancement import enhance_image  # ✅ Import your enhancement function
from PIL import Image

class AadhaarFraudDetector:
    def __init__(self):
        self.model = RandomForestClassifier(n_estimators=100, random_state=42)
        self.model_path = os.path.join(os.path.dirname(__file__), 'aadhaar_fraud_model.pkl')
        
    def extract_features(self, image_path):
        """Extract features from an enhanced image"""
        try:
            # Open image with PIL
            img = Image.open(image_path)

            # Convert to RGB if necessary
            if img.mode in ('RGBA', 'LA'):
                img = img.convert('RGB')
            elif img.mode not in ('RGB', 'L'):
                img = img.convert('RGB')

            # Convert to NumPy array
            img_array = np.array(img)

            # Enhance the image first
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

            enhanced_array = enhance_image(img_array, parameters, verbose=False)

            # Convert enhanced image to grayscale
            gray = cv2.cvtColor((enhanced_array * 255).astype(np.uint8), cv2.COLOR_RGB2GRAY)

            # Resize for consistency
            gray = cv2.resize(gray, (128, 128))

            # Feature extraction
            mean_val = np.mean(gray)
            std_val = np.std(gray)
            hist = cv2.calcHist([gray], [0], None, [32], [0, 256])
            hist = hist.flatten() / hist.sum()
            edges = cv2.Canny(gray, 100, 200)
            edge_mean = np.mean(edges)
            edge_std = np.std(edges)

            features = np.concatenate(([mean_val, std_val, edge_mean, edge_std], hist))
            return features

        except Exception as e:
            print(f"Error extracting features from {image_path}: {e}")
            return None
    
    def load_dataset(self, dataset_path):
        """Load dataset from directory structure"""
        X = []
        y = []

        # Load genuine images
        genuine_dir = os.path.join(dataset_path, 'genuine')
        for img_name in os.listdir(genuine_dir):
            if img_name.endswith(('.jpg', '.jpeg', '.png')):
                img_path = os.path.join(genuine_dir, img_name)
                features = self.extract_features(img_path)
                if features is not None:
                    X.append(features)
                    y.append(0)  # 0 for genuine

        # Load fraud images
        fraud_dir = os.path.join(dataset_path, 'fraud')
        for img_name in os.listdir(fraud_dir):
            if img_name.endswith(('.jpg', '.jpeg', '.png')):
                img_path = os.path.join(fraud_dir, img_name)
                features = self.extract_features(img_path)
                if features is not None:
                    X.append(features)
                    y.append(1)  # 1 for fraud

        return np.array(X), np.array(y)
    
    def train(self, dataset_path):
        """Train the model on the dataset"""
        X, y = self.load_dataset(dataset_path)
        if len(X) == 0:
            raise ValueError("No valid images found in the dataset")
        
        X_train, X_val, y_train, y_val = train_test_split(X, y, test_size=0.2, random_state=42)
        self.model.fit(X_train, y_train)
        
        y_pred = self.model.predict(X_val)
        accuracy = accuracy_score(y_val, y_pred)
        report = classification_report(y_val, y_pred)
        print(f"Validation Accuracy: {accuracy:.4f}")
        print("Classification Report:")
        print(report)
        
        joblib.dump(self.model, self.model_path)
        print(f"Model saved to {self.model_path}")
        return accuracy
    
    def load_model(self):
        """Load a pre-trained model"""
        if os.path.exists(self.model_path):
            self.model = joblib.load(self.model_path)
            return True
        return False
    
    def predict(self, image_path):
        """Predict if an image is genuine or fraud"""
        features = self.extract_features(image_path)
        if features is None:
            return {"error": "Could not process image"}
        
        prediction = self.model.predict([features])[0]
        probability = self.model.predict_proba([features])[0]
        result = {
            "is_fraud": bool(prediction),
            "confidence": float(probability[prediction]),
            "class": "fraud" if prediction == 1 else "genuine"
        }
        return result

# Command-line usage
if __name__ == "__main__":
    import sys
    detector = AadhaarFraudDetector()
    
    if len(sys.argv) > 1 and sys.argv[1] == "train":
        dataset_path = sys.argv[2] if len(sys.argv) > 2 else "../dataset/train"
        detector.train(dataset_path)
    else:
        if not detector.load_model():
            print("No trained model found. Please train the model first.")
            sys.exit(1)
        
        if len(sys.argv) > 1:
            image_path = sys.argv[1]
            result = detector.predict(image_path)
            print(result)
        else:
            print("Please provide an image path for prediction.")
