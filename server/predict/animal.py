import os
import numpy as np
import joblib
import sys

from tensorflow.keras.models import load_model
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../")))
from train.model_animal.features import extract_features

import os

import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))

SERVER_ROOT = os.path.abspath(os.path.join(BASE_DIR, ".."))

MODEL_PATH = os.path.join(
    SERVER_ROOT,
    "models",
    "model_animal",
    "animal.h5"
)

ENCODER_PATH = os.path.join(
    SERVER_ROOT,
    "models",
    "model_animal",
    "label_encoder.pkl"
)


def predict_animal(audio_path):

    print("\nSTEP 1: Loading trained model")

    model = load_model(MODEL_PATH)

    print("Model loaded successfully")

    print("\nSTEP 2: Loading encoder")

    encoder = joblib.load(ENCODER_PATH)

    print("Encoder loaded successfully")

    print("\nSTEP 3: Extracting features")

    if not os.path.exists(audio_path):

        print("ERROR: File not found:", audio_path)
        return None

    features = extract_features(audio_path)

    if features is None:

        print("ERROR: Feature extraction failed")
        return None

    features = features.reshape(1, -1)

    print("Feature extraction completed")

    print("\nSTEP 4: Predicting")

    prediction = model.predict(features)

    predicted_index = np.argmax(prediction)

    predicted_label = encoder.inverse_transform(
        [predicted_index]
    )[0]

    confidence = prediction[0][predicted_index]

    print("\nPrediction completed")

    print(f"Predicted Animal: {predicted_label}")
    print(f"Confidence Score: {confidence:.6f}")
    print(f"Confidence Percentage: {confidence*100:.4f}%")

    return predicted_label, confidence


if __name__ == "__main__":

    test_audio = "test.wav"

    print("Checking file:", os.path.abspath(test_audio))

    result, confidence = predict_animal(test_audio)

    print("\nFINAL RESULT:", result)
    print("FINAL CONFIDENCE:", confidence)