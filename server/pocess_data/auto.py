import os
import shutil
import librosa
import numpy as np
from tqdm import tqdm


SOURCE_DIR = "../dataset"
TARGET_DIR = "../dataset_e"

EMOTIONS = ["Angry", "Sad", "Happy", "Hungry", "Tired"]


def create_structure():

    for root, dirs, files in os.walk(SOURCE_DIR):

        for animal in dirs:

            animal_path = os.path.join(root, animal)

            # Only treat leaf folders as animal folders
            if len(os.listdir(animal_path)) > 0:

                for emotion in EMOTIONS:

                    os.makedirs(
                        os.path.join(TARGET_DIR, animal, emotion),
                        exist_ok=True
                    )


def extract_audio_features(file_path):

    try:

        audio, sr = librosa.load(file_path, sr=22050)

        energy = np.mean(librosa.feature.rms(y=audio))

        pitch = np.mean(librosa.yin(audio, fmin=50, fmax=500))

        tempo, _ = librosa.beat.beat_track(y=audio, sr=sr)

        return energy, pitch, tempo

    except Exception as e:

        print("Error:", file_path, e)
        return None


def classify_emotion(energy, pitch, tempo):

    if energy > 0.05 and pitch > 300:
        return "Angry"

    elif energy < 0.02 and pitch < 150:
        return "Sad"

    elif tempo > 120:
        return "Hungry"

    elif energy < 0.03:
        return "Tired"

    else:
        return "Happy"


def process_dataset():

    total = 0

    for root, dirs, files in os.walk(SOURCE_DIR):

        for file in tqdm(files):

            if not file.lower().endswith(".wav"):
                continue

            file_path = os.path.join(root, file)

            animal = os.path.basename(root)

            features = extract_audio_features(file_path)

            if features is None:
                continue

            energy, pitch, tempo = features

            emotion = classify_emotion(energy, pitch, tempo)

            target_folder = os.path.join(
                TARGET_DIR,
                animal,
                emotion
            )

            os.makedirs(target_folder, exist_ok=True)

            shutil.copy(file_path, os.path.join(target_folder, file))

            total += 1

    print(f"\nFinished! Processed {total} files ✅")


if __name__ == "__main__":

    print("Creating dataset structure...")

    create_structure()

    print("Classifying emotions automatically...")

    process_dataset()