from ultralytics import YOLO
import yaml
import os

def train_model():
    # Load model configuration
    model_config = {
        "model": "yolov8n.pt",
        "epochs": 100,
        "batch_size": 16,
        "imgsz": 640,
        "device": "mps",
        "optimizer": "Adam",
        "learning_rate": 0.01,
        "momentum": 0.937,
        "weight_decay": 0.0005,
        "patience": 15,
        "save": True,
        "save_period": 5,
        "pretrained": True,
        "mixed_precision": True,
        "num_workers": 8,
        "rect": False,
        "multi_scale": False,
        "cos_lr": False,
        "freeze": 0
    }

    # Initialize YOLOv8 model
    model = YOLO(model_config['model'])

    # Train the model
    results = model.train(
        data='adhaar_dataset/data.yaml',
        epochs=model_config['epochs'],
        batch=model_config['batch_size'],
        imgsz=model_config['imgsz'],
        device=model_config['device'],
        optimizer=model_config['optimizer'],
        lr0=model_config['learning_rate'],
        momentum=model_config['momentum'],
        weight_decay=model_config['weight_decay'],
        patience=model_config['patience'],
        save=model_config['save'],
        save_period=model_config['save_period'],
        pretrained=model_config['pretrained'],
        amp=model_config['mixed_precision'],
        workers=model_config['num_workers'],
        rect=model_config['rect'],
        multi_scale=model_config['multi_scale'],
        cos_lr=model_config['cos_lr'],
        freeze=model_config['freeze']
    )

    return results

def main():
    # Train the model
    results = train_model()
    print(f"Training completed. Results: {results}")

if __name__ == "__main__":
    main()