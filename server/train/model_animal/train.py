import os
import json
import numpy as np
from datetime import datetime
from collections import Counter
import time

from features import extract_features

from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
from sklearn.utils.class_weight import compute_class_weight

from tensorflow.keras.utils import to_categorical
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout

import joblib


DATASET_PATH = "../../dataset_e/"
MODEL_PATH = "../../models/model_animal/animal.h5"
ENCODER_PATH = "../../models/model_animal/label_encoder.pkl"
METADATA_PATH = "../../models/model_animal/model_metadata.json"
LOG_FILE = "../../models/model_animal/training_log.txt"


# ---------- LOGGER ----------

def log(message):

    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    message = f"[{timestamp}] {message}"

    print(message)

    with open(LOG_FILE, "a", encoding="utf-8") as f:
        f.write(message + "\n")


# ---------- DATASET LOADER ----------

def load_dataset():

    log("STEP 1: Loading dataset")

    features = []
    labels = []

    total_files = 0
    success_files = 0

    for root, dirs, files in os.walk(DATASET_PATH):

        for file in files:

            if file.endswith(".wav"):

                total_files += 1

                file_path = os.path.join(root, file)

                # Extract animal label from nested folder structure
                relative_path = os.path.relpath(file_path, DATASET_PATH)
                parts = relative_path.split(os.sep)

                if len(parts) >= 2:
                    label = parts[0]   # animal name only
                else:
                    continue

                log(f"Processing: {file} | Animal: {label}")

                data = extract_features(file_path)

                if data is not None:

                    features.append(data)
                    labels.append(label)

                    success_files += 1

    log(f"Total files found: {total_files}")
    log(f"Successfully processed: {success_files}")

    return np.array(features), np.array(labels)


# ---------- TRAIN MODEL ----------

def train_model():

    log("STEP 2: Training pipeline started")
    training_start_time = time.time()

    X, y = load_dataset()

    if len(X) == 0:

        log("ERROR: No valid audio data found")
        return

    log(f"Unique labels found: {set(y)}")

    log("Dataset distribution:")
    log(str(Counter(y)))

    label_encoder = LabelEncoder()

    y_encoded = to_categorical(label_encoder.fit_transform(y))

    os.makedirs("model", exist_ok=True)

    joblib.dump(label_encoder, ENCODER_PATH)

    log("Label encoder saved successfully")

    X_train, X_test, y_train, y_test = train_test_split(
        X,
        y_encoded,
        test_size=0.2,
        random_state=42
    )

    log(f"Training samples: {len(X_train)}")
    log(f"Testing samples: {len(X_test)}")

    # ---------- CLASS WEIGHTS ----------

    class_weights = compute_class_weight(
        class_weight="balanced",
        classes=np.unique(np.argmax(y_train, axis=1)),
        y=np.argmax(y_train, axis=1)
    )

    class_weights = dict(enumerate(class_weights))

    log("Class weights calculated")

    # ---------- MODEL ----------

    log("STEP 3: Building model")

    model = Sequential()

    model.add(Dense(256, input_shape=(40,), activation="relu"))
    model.add(Dropout(0.5))

    model.add(Dense(128, activation="relu"))
    model.add(Dropout(0.5))

    model.add(Dense(64, activation="relu"))

    model.add(Dense(y_encoded.shape[1], activation="softmax"))

    model.compile(
        loss="categorical_crossentropy",
        optimizer="adam",
        metrics=["accuracy"]
    )

    log("Model compiled successfully")

    # ---------- TRAIN ----------

    log("STEP 4: Training started")

    model.fit(
        X_train,
        y_train,
        batch_size=32,
        epochs=120,
        validation_data=(X_test, y_test),
        class_weight=class_weights
    )

    log("Training completed")

    # ---------- SAVE MODEL ----------

    model.save(MODEL_PATH)

    log("Model saved successfully")

    loss, accuracy = model.evaluate(X_test, y_test)

    log(f"Final accuracy: {accuracy}")


    # ---------- SAVE METADATA JSON ----------

    log("STEP 5: Saving metadata JSON")
    training_end_time = time.time()
    training_duration_seconds = training_end_time - training_start_time
    training_duration_minutes = training_duration_seconds / 60
    metadata = {

    "model_path": MODEL_PATH,
    "encoder_path": ENCODER_PATH,

    "dataset_path": DATASET_PATH,

    "num_samples": len(X),
    "num_features": X.shape[1],

    "train_samples": len(X_train),
    "test_samples": len(X_test),

    "labels": list(label_encoder.classes_),

    "class_distribution": dict(Counter(y)),

    "epochs": 120,
    "batch_size": 32,

    "final_accuracy": float(accuracy),

    "feature_type": "MFCC (40)",

    "training_time_seconds": round(training_duration_seconds, 2),
    "training_time_minutes": round(training_duration_minutes, 2),

    "timestamp": datetime.now().strftime("%Y-%m-%d %H:%M:%S")
}

    with open(METADATA_PATH, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=4)

    log("Metadata JSON saved successfully")


# ---------- MAIN ----------

if __name__ == "__main__":

    with open(LOG_FILE, "w", encoding="utf-8") as f:
        f.write("TRAINING SESSION STARTED\n\n")

    train_model()