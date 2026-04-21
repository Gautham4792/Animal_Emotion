import os
import time
import json
import librosa
import numpy as np
import joblib

from tqdm import tqdm
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight

from tensorflow.keras.models import Sequential, load_model
from tensorflow.keras.layers import Dense, Dropout
from tensorflow.keras.utils import to_categorical




# ================= CONFIG =================

DATASET_PATH = "../../dataset_e"
MODEL_DIR = os.path.abspath(
    os.path.join(os.path.dirname(__file__), "../../models/model_emotion")
)

MIN_FILES_PER_EMOTION = 5
MIN_TOTAL_FILES_PER_ANIMAL = 15

os.makedirs(MODEL_DIR, exist_ok=True)


dataset_summary = {}
model_summary = {}


# ================= FEATURE EXTRACTION =================

def extract_features(file_path):

    try:
        audio, sr = librosa.load(file_path, sr=22050)

        mfcc = librosa.feature.mfcc(y=audio, sr=sr, n_mfcc=40)

        delta = librosa.feature.delta(mfcc)

        combined = np.vstack((mfcc, delta))

        return np.mean(combined.T, axis=0)

    except Exception:
        return None


# ================= MODEL BUILDER =================

def build_model(num_classes):

    model = Sequential()

    model.add(Dense(256, activation="relu", input_shape=(80,)))
    model.add(Dropout(0.5))

    model.add(Dense(128, activation="relu"))
    model.add(Dropout(0.5))

    model.add(Dense(64, activation="relu"))

    model.add(Dense(num_classes, activation="softmax"))

    model.compile(
        optimizer="adam",
        loss="categorical_crossentropy",
        metrics=["accuracy"]
    )

    return model


# ================= LOAD DATASET =================

def load_animal_dataset(animal):

    animal_path = os.path.join(DATASET_PATH, animal)

    X = []
    y = []

    dataset_summary[animal] = {
        "emotions_used": {},
        "emotions_skipped": {}
    }

    total_files = 0

    for emotion in os.listdir(animal_path):

        emotion_folder = os.path.join(animal_path, emotion)

        if not os.path.isdir(emotion_folder):
            continue

        files = [
            f for f in os.listdir(emotion_folder)
            if f.endswith(".wav")
        ]

        file_count = len(files)

        if file_count < MIN_FILES_PER_EMOTION:

            dataset_summary[animal]["emotions_skipped"][emotion] = file_count
            continue

        dataset_summary[animal]["emotions_used"][emotion] = file_count

        for file in tqdm(files, desc=f"{animal}-{emotion}"):

            file_path = os.path.join(emotion_folder, file)

            features = extract_features(file_path)

            if features is not None:

                X.append(features)
                y.append(emotion)
                total_files += 1

    dataset_summary[animal]["total_files_used"] = total_files

    return np.array(X), np.array(y)


# ================= TRAIN MODEL =================

def train_animal_model(animal):

    print(f"\nProcessing {animal}")

    X, y = load_animal_dataset(animal)

    if len(X) < MIN_TOTAL_FILES_PER_ANIMAL:

        print(f"Skipping {animal} (not enough total samples)")

        dataset_summary[animal]["status"] = "skipped_animal"

        return

    dataset_summary[animal]["status"] = "trained"

    start_time = time.time()

    scaler = StandardScaler()
    X = scaler.fit_transform(X)

    joblib.dump(scaler, f"{MODEL_DIR}/{animal}_scaler.pkl")

    encoder = LabelEncoder()

    y_encoded = to_categorical(
        encoder.fit_transform(y)
    )

    joblib.dump(encoder, f"{MODEL_DIR}/{animal}_encoder.pkl")

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=0.2,
        random_state=42
    )

    labels = np.argmax(y_encoded, axis=1)

    weights = compute_class_weight(
        class_weight="balanced",
        classes=np.unique(labels),
        y=labels
    )

    class_weights = dict(enumerate(weights))

    model = build_model(len(encoder.classes_))

    history = model.fit(
        X_train,
        y_train,
        epochs=150,
        batch_size=16,
        validation_data=(X_test, y_test),
        class_weight=class_weights,
        verbose=1
    )

    loss, accuracy = model.evaluate(X_test, y_test, verbose=0)

    model.save(f"{MODEL_DIR}/{animal}_emotion_model.h5")

    end_time = time.time()

    model_summary[animal] = {
        "num_classes": len(encoder.classes_),
        "classes": encoder.classes_.tolist(),
        "training_samples": len(X_train),
        "testing_samples": len(X_test),
        "accuracy": float(accuracy),
        "training_time_seconds": round(end_time - start_time, 2)
    }

    print(f"{animal} model saved successfully")


# ================= TRAIN ALL =================

def train_all_animals():

    animals = os.listdir(DATASET_PATH)

    for animal in animals:

        animal_path = os.path.join(DATASET_PATH, animal)

        if os.path.isdir(animal_path):

            train_animal_model(animal)

    with open("../../models/model_emotion/det/dataset_summary.json", "w") as f:
        json.dump(dataset_summary, f, indent=4)

    with open("../../models/model_emotion/det/model_training_summary.json", "w") as f:
        json.dump(model_summary, f, indent=4)

    print("\nJSON reports saved successfully")


# ================= PREDICT =================

def predict_emotion(audio_path, animal):

    model_path = f"{MODEL_DIR}/{animal}_emotion_model.h5"
    print("MODEL_DIR =", os.path.abspath(MODEL_DIR))
    model_path = f"{MODEL_DIR}/{animal}_emotion_model.h5"
    print("Searching emotion model at:", os.path.abspath(model_path))

    if not os.path.exists(model_path):

        print("Model not available for", animal)
        return None

    model = load_model(model_path)

    encoder = joblib.load(f"{MODEL_DIR}/{animal}_encoder.pkl")

    scaler = joblib.load(f"{MODEL_DIR}/{animal}_scaler.pkl")

    features = extract_features(audio_path)


    if features is None:
        return None

    features = scaler.transform(features.reshape(1, -1))

    prediction = model.predict(features)

    emotion = encoder.inverse_transform([np.argmax(prediction)])

    confidence = np.max(prediction)
    

    return emotion[0], float(confidence)


# ================= MAIN =================

if __name__ == "__main__":

    print("\nTraining emotion models...\n")

    train_all_animals()

    print("\nTraining completed 🚀")