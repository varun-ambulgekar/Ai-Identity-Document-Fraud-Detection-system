#!/usr/bin/env python3
"""
Script to train the Aadhaar fraud detection model
"""

import os
import sys
import argparse

# ✅ Add the src/models path to sys.path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from aadhaar_fraud_detector import AadhaarFraudDetector

def main():
    parser = argparse.ArgumentParser(description='Train Aadhaar fraud detection model')
    parser.add_argument('--dataset', type=str, default='../../dataset',
                        help='Path to dataset directory containing train/test folders')
    args = parser.parse_args()
    
    # Create model directory if it doesn't exist
    os.makedirs(os.path.dirname(os.path.abspath(__file__)), exist_ok=True)
    
    # Initialize and train the model
    detector = AadhaarFraudDetector()
    
    # Train on the training dataset
    train_path = os.path.join(args.dataset, 'train')
    if not os.path.exists(train_path):
        # Try absolute path
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        train_path = os.path.join(base_dir, 'dataset', 'train')
        if not os.path.exists(train_path):
            print(f"Training directory not found: {train_path}")
            sys.exit(1)
        
    print(f"Training model using data from {train_path}")
    accuracy = detector.train(train_path)
    
    # Test on the test dataset
    test_path = os.path.join(args.dataset, 'test')
    if not os.path.exists(test_path):
        # Try absolute path
        base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
        test_path = os.path.join(base_dir, 'dataset', 'test')
    
    if os.path.exists(test_path):
        print(f"\nEvaluating model on test data from {test_path}")
        X_test, y_test = detector.load_dataset(test_path)
        if len(X_test) > 0:
            y_pred = detector.model.predict(X_test)
            test_accuracy = detector.model.score(X_test, y_test)
            print(f"Test Accuracy: {test_accuracy:.4f}")
        else:
            print("No valid test images found")
    
    print("\nModel training complete!")
    print(f"Model saved to: {detector.model_path}")

if __name__ == "__main__":
    main()
