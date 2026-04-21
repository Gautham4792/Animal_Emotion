from flask import Flask, request, jsonify
import os
import uuid
import sys
from flask_cors import CORS
# add project root to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "../")))

from train.model_emotion.emo import predict_emotion
from predict.animal import predict_animal
# from server.predict.animal import predict_animal  # your existing script


# ---------- CONFIG ----------

UPLOAD_FOLDER = "uploaded_audio"

os.makedirs(UPLOAD_FOLDER, exist_ok=True)


# ---------- FLASK APP ----------




app = Flask(__name__)

CORS(app)


@app.route("/predict-animal", methods=["POST"])
def upload_and_predict():

    print("\nSTEP 1: Receiving request")

    if "file" not in request.files:

        print("ERROR: No file received")

        return jsonify({
            "error": "No audio file provided"
        }), 400


    file = request.files["file"]


    # ---------- CREATE UNIQUE FILE NAME ----------

    unique_id = str(uuid.uuid4())

    filename = f"{unique_id}.wav"

    file_path = os.path.join(UPLOAD_FOLDER, filename)


    print("Saving file as:", file_path)


    file.save(file_path)


    try:

        print("\nSTEP 2: Running prediction pipeline")

        test_audio = file_path

        print("Checking file:", os.path.abspath(test_audio))


        result, confidence = predict_animal(test_audio)


        print("\nFINAL RESULT:", result)

        print("FINAL CONFIDENCE:", confidence)


        return jsonify({

            "animal": result,
            "accuracy": float(confidence),

            "file_id": unique_id,
            "saved_path": file_path

        })


    except Exception as e:

        print("Prediction failed:", e)

        return jsonify({
            "error": str(e)
        }), 500



# ----  predict emotion -----
@app.route("/predict-emotion", methods=["POST"])
def predict_emotion_api():

    print("\nSTEP 1: Emotion detection request received")

    data = request.get_json()

    if not data:
        return jsonify({"error": "Missing JSON body"}), 400

    audio_id = data.get("audio_id")
    animal_name = data.get("animal")

    if not audio_id or not animal_name:
        return jsonify({"error": "audio_id and animal required"}), 400


    # locate saved audio file
    audio_path = os.path.join("uploaded_audio", f"{audio_id}.wav")

    print("Audio path:", audio_path)

    if not os.path.exists(audio_path):
        return jsonify({"error": "Audio file not found"}), 404


    try:

        print("\nSTEP 2: Running emotion model")

        emotion, confidence = predict_emotion(audio_path, animal_name)

        print("Emotion:", emotion)
        print("Confidence:", confidence)

        return jsonify({
            "emotion": emotion,
            "confidence": round(float(confidence) * 100, 5)
        })


    except Exception as e:

        print("Emotion prediction failed:", e)

        return jsonify({
            "error": str(e)
        }), 500
    


# ----------------------------------------------------------------
from flask import jsonify
import json
import os

from flask import jsonify
import os
import json


@app.route("/model-info", methods=["GET"])
def get_model_info():

    try:

        BASE_DIR = os.path.dirname(os.path.abspath(__file__))


        # Animal model metadata
        animal_model_path = os.path.join(
            BASE_DIR,
            "models",
            "model_animal",
            "model_metadata.json"
        )


        # Emotion dataset summary
        emotion_dataset_path = os.path.join(
            BASE_DIR,
            "models",
            "model_emotion",
            "det",
            "dataset_summary.json"
        )


        # Emotion training summary
        emotion_training_path = os.path.join(
            BASE_DIR,
            "models",
            "model_emotion",
            "det",
            "model_training_summary.json"
        )


        print("Reading:", animal_model_path)
        print("Exists:", os.path.exists(animal_model_path))

        print("Reading:", emotion_dataset_path)
        print("Exists:", os.path.exists(emotion_dataset_path))

        print("Reading:", emotion_training_path)
        print("Exists:", os.path.exists(emotion_training_path))


        with open(animal_model_path) as f:
            animal_model = json.load(f)

        with open(emotion_dataset_path) as f:
            emotion_dataset = json.load(f)

        with open(emotion_training_path) as f:
            emotion_training = json.load(f)


        return jsonify({
            "animal_model": animal_model,
            "emotion_dataset_summary": emotion_dataset,
            "emotion_training_summary": emotion_training
        })


    except Exception as e:

        print("MODEL INFO ERROR:", str(e))

        return jsonify({
            "error": str(e)
        }), 500

# ---------- RUN SERVER ----------

if __name__ == "__main__":

    app.run(debug=True)