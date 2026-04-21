from ..train.model_emotion.emo import predict_emotion

emotion, confidence = predict_emotion("test.wav", "Lion")

print("Emotion:", emotion)
print("Confidence:", confidence)