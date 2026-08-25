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

Live site (GitHub Pages)

The site will be published to GitHub Pages at:

https://sriyachoudhury2-code.github.io/realtime-face-emotion-persona-demo

It may take a minute for Pages to publish after the branch is created. If the site does not appear immediately, wait 1-2 minutes and refresh.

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

Screenshot

![Demo screenshot](assets/demo-screenshot.svg)

How the emotion recognition works

- Face landmarks are provided by MediaPipe FaceMesh (468 landmarks).
- The demo extracts two normalized features from the landmarks:
  - mouth width normalized by eye distance (widthRatio)
  - mouth height normalized by eye distance (heightRatio)
- A tiny TF.js model (embedded in /model/model.js) consumes [widthRatio, heightRatio] and outputs one of four labels: happy, surprised, neutral, sad.
- If the TF.js model fails to load for any reason, the app falls back to a simple heuristic computed from the same landmarks.
- Predictions are smoothed over a small time window to avoid flicker.

Privacy & ethics

- This demo runs fully in the browser and does not upload frames anywhere.
- Always obtain explicit consent before analyzing faces in production apps.

License

MIT — feel free to adapt for demos and resumes. Add your own name and license in the repository as desired.
