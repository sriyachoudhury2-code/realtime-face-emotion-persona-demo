# realtime-face-emotion-persona-demo

A real-time AI-powered web application that detects facial emotions and applies dynamic persona overlays using computer vision and machine learning.

This browser-first demo uses:

- MediaPipe FaceMesh for face detection and 468 landmarks (runs in-browser)
- A tiny embedded TF.js model for emotion classification (included) with a heuristic fallback
- Canvas overlays for persona elements (emoji + labels)

Live demo features

- Live webcam preview
- Landmark visualization
- Real-time persona overlay anchored to face landmarks
- TF.js-based emotion prediction using mouth/face features
- Smoothing to reduce flicker

Quick start (local)

1. Clone the repository:

   git clone https://github.com/sriyachoudhury2-code/realtime-face-emotion-persona-demo.git

2. Serve the folder with a static server (browsers block getUserMedia on file://):

   - Using Python 3:

     ```bash
     python -m http.server 8000
     ```

     then open http://localhost:8000 in your browser

   - Or use VS Code Live Server extension, or any static file server.

3. Allow camera permission when prompted.

How the emotion recognition works

- Face landmarks are provided by MediaPipe FaceMesh (468 landmarks).
- The demo extracts two normalized features from the landmarks:
  - mouth width normalized by eye distance (widthRatio)
  - mouth height normalized by eye distance (heightRatio)
- A tiny TF.js model (embedded in /model/model.js) consumes [widthRatio, heightRatio] and outputs one of four labels: happy, surprised, neutral, sad.
- If the TF.js model fails to load for any reason, the app falls back to a simple heuristic computed from the same landmarks.
- Predictions are smoothed over a small time window to avoid flicker.

Where the model is and what it does

- The embedded model is a minimal Dense network constructed in JavaScript (no external model files) and is intended as a sample to show how to integrate TF.js.
- The model weights are set to approximate the heuristic (small, deterministic model). Replace this with a trained model by placing a TF.js model in /model/ and updating the load path.

Replacing the sample model with your own TF.js model

1. Train a model that accepts [widthRatio, heightRatio] or raw aligned face crops.
2. Convert to TF.js format using the TensorFlow.js converter (if starting from Keras / SavedModel):

   https://www.tensorflow.org/js/tutorials/conversion/import_keras

3. Place the converted model files (model.json + shard .bin files) under `/model/` and change the loading logic in `app.js` to use `tf.loadLayersModel('/model/model.json')`.

Privacy & ethics

- This demo runs fully in the browser and does not upload frames anywhere.
- Always obtain explicit consent before analyzing faces in production apps.

License

MIT — feel free to adapt for demos and resumes. Add your own name and license in the repository as desired.
