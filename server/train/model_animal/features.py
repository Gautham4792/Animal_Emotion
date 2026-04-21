import librosa
import numpy as np


def extract_features(file_path):

    print(f"Reading audio file: {file_path}")

    try:

        audio, sample_rate = librosa.load(
            file_path,
            sr=22050,
            mono=True
        )

        # Trim silence from start/end
        audio, _ = librosa.effects.trim(audio)

        # Pad short audio instead of skipping
        if len(audio) < sample_rate:  # < 1 second
            padding = sample_rate - len(audio)
            audio = np.pad(audio, (0, padding), mode="constant")

        # Normalize audio
        audio = librosa.util.normalize(audio)

        # Extract MFCC (40)
        mfccs = librosa.feature.mfcc(
            y=audio,
            sr=sample_rate,
            n_mfcc=40
        )

        # Convert to fixed-length vector
        mfccs_scaled = np.mean(mfccs.T, axis=0)

        print("MFCC extraction success")

        return mfccs_scaled

    except Exception as e:

        print("Feature extraction failed:", file_path)
        print("Reason:", e)

        return None