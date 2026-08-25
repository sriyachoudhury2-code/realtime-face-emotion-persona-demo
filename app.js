// app.js — MediaPipe FaceMesh + TF.js embedded sample model + persona overlay
// Runs fully in-browser. Uses a tiny TF.js model embedded in /model/model.js

const videoElement = document.getElementById('video');
const canvasElement = document.getElementById('overlay');
const canvasCtx = canvasElement.getContext('2d');

const statusEl = document.getElementById('status');
const toggleLandmarks = document.getElementById('toggle-landmarks');
const toggleEmoji = document.getElementById('toggle-emoji');
const smileThresholdInput = document.getElementById('smile-threshold');

let camera = null;

// Smoothing buffer for emotion predictions
const smoothingWindow = 8;
const emotionWindow = [];

// Default persona
const personaMap = {
  happy: { emoji: '😄', label: 'Happy' },
  neutral: { emoji: '😐', label: 'Neutral' },
  sad: { emoji: '😔', label: 'Sad' },
  surprised: { emoji: '😮', label: 'Surprised' }
};

// Labels order for the embedded TF.js model
const MODEL_LABELS = ['happy','surprised','neutral','sad'];

let tfModel = null;

// Utility helpers
function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}
function lerp(a, b, t) { return a + (b - a) * t; }

// Simple rolling-mode smoothing
function smoothEmotion(next) {
  emotionWindow.push(next);
  if (emotionWindow.length > smoothingWindow) emotionWindow.shift();
  // majority vote
  const tally = {};
  emotionWindow.forEach(e => tally[e] = (tally[e] || 0) + 1);
  let winner = null, best = -1;
  for (const k in tally) {
    if (tally[k] > best) { best = tally[k]; winner = k; }
  }
  return winner;
}

// Load the embedded TF.js model constructed in model/model.js
async function loadModel() {
  if (typeof loadEmbeddedModel === 'function') {
    statusEl.textContent = 'Loading embedded TF.js model...';
    try {
      tfModel = await loadEmbeddedModel();
      statusEl.textContent = 'TF.js model loaded';
    } catch (e) {
      console.warn('Failed to load embedded model:', e);
      tfModel = null;
      statusEl.textContent = 'Using heuristic fallback (TF.js model failed to load)';
    }
  } else {
    statusEl.textContent = 'No embedded model found — using heuristic fallback';
  }
}

async function predictWithModel(widthRatio, heightRatio) {
  if (!tfModel) return null;
  try {
    const input = tf.tensor2d([[widthRatio, heightRatio]]);
    const logits = tfModel.predict(input);
    const probs = await logits.data();
    input.dispose();
    logits.dispose && logits.dispose();
    // find max
    let best = 0, bestIndex = 0;
    for (let i = 0; i < probs.length; i++) {
      if (probs[i] > best) { best = probs[i]; bestIndex = i; }
    }
    return MODEL_LABELS[bestIndex];
  } catch (e) {
    console.warn('Model prediction failed:', e);
    return null;
  }
}

// The heuristic emotion detector based on mouth width vs face width.
function heuristicEmotion(landmarks) {
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const mouthL = landmarks[61];
  const mouthR = landmarks[291];
  const mouthTop = landmarks[13];
  const mouthBottom = landmarks[14];

  const faceWidth = dist(leftEye, rightEye) || 1;
  const mouthWidth = dist(mouthL, mouthR);
  const mouthHeight = dist(mouthTop, mouthBottom);

  const widthRatio = mouthWidth / faceWidth;
  const heightRatio = mouthHeight / faceWidth;

  const smileThresh = parseFloat(smileThresholdInput.value);

  if (widthRatio > smileThresh && mouthHeight > 0.02) {
    return 'happy';
  }
  if (mouthHeight > 0.06 && widthRatio < 0.32) {
    return 'surprised';
  }
  if (mouthHeight < 0.02 && widthRatio < 0.28) {
    return 'neutral';
  }
  return 'neutral';
}

// Keep animated overlay state
const overlayState = {
  lastX: 0, lastY: 0, lastSize: 40, lastEmoji: '😐'
};

function drawResults(results) {
  const videoWidth = videoElement.videoWidth;
  const videoHeight = videoElement.videoHeight;
  canvasElement.width = videoWidth;
  canvasElement.height = videoHeight;

  // Mirror coords horizontally to match mirrored video
  canvasCtx.save();
  canvasCtx.clearRect(0, 0, canvasElement.width, canvasElement.height);

  if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
    statusEl.textContent = 'No face detected';
    canvasCtx.restore();
    return;
  }

  const landmarks = results.multiFaceLandmarks[0];
  const pts = landmarks.map(l => ({ x: l.x * videoWidth, y: l.y * videoHeight }));

  if (toggleLandmarks.checked) {
    canvasCtx.strokeStyle = 'rgba(0,200,160,0.9)';
    canvasCtx.lineWidth = 1;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      canvasCtx.beginPath();
      canvasCtx.arc(p.x, p.y, 1.2, 0, 2 * Math.PI);
      canvasCtx.fillStyle = 'rgba(0,200,160,0.9)';
      canvasCtx.fill();
    }
  }

  // Features for model: widthRatio, heightRatio
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const mouthL = landmarks[61];
  const mouthR = landmarks[291];
  const mouthTop = landmarks[13];
  const mouthBottom = landmarks[14];

  const faceWidth = dist(leftEye, rightEye) || 1;
  const mouthWidth = dist(mouthL, mouthR);
  const mouthHeight = dist(mouthTop, mouthBottom);
  const widthRatio = mouthWidth / faceWidth;
  const heightRatio = mouthHeight / faceWidth;

  // Try model prediction first, fallback to heuristic
  predictWithModel(widthRatio, heightRatio).then(modelLabel => {
    const emotion = modelLabel || heuristicEmotion(landmarks);
    const smooth = smoothEmotion(emotion);

    const lEye = pts[33], rEye = pts[263], noseTip = pts[1];
    const centerX = (lEye.x + rEye.x) / 2;
    const centerY = noseTip.y - Math.abs(rEye.y - lEye.y) * 1.8;

    const persona = personaMap[smooth] || personaMap.neutral;
    const emoji = persona.emoji;
    const label = persona.label;

    overlayState.lastX = lerp(overlayState.lastX, centerX, 0.25);
    overlayState.lastY = lerp(overlayState.lastY, centerY, 0.25);
    overlayState.lastSize = lerp(overlayState.lastSize, Math.max(36, (dist(pts[61], pts[291]) / videoWidth) * 240), 0.2);
    overlayState.lastEmoji = emoji;

    if (toggleEmoji.checked) {
      canvasCtx.font = `${overlayState.lastSize}px serif`;
      canvasCtx.textAlign = 'center';
      canvasCtx.fillText(overlayState.lastEmoji, overlayState.lastX, overlayState.lastY);
    }

    const labelX = overlayState.lastX;
    const labelY = overlayState.lastY + overlayState.lastSize * 0.8;
    const pad = 8;
    canvasCtx.font = '14px Inter, Arial';
    const text = `${label}`;
    const metrics = canvasCtx.measureText(text);
    const w = metrics.width + pad * 2;
    const h = 26;
    canvasCtx.fillStyle = 'rgba(6,12,20,0.7)';
    canvasCtx.roundRect(labelX - w / 2, labelY, w, h, 8);
    canvasCtx.fillStyle = '#fff';
    canvasCtx.fillText(text, labelX, labelY + 18);

    statusEl.textContent = `Emotion: ${label} (source: ${modelLabel ? 'TF.js model' : 'heuristic'})`;

    canvasCtx.restore();
  }).catch(e => {
    console.warn('Prediction chain error:', e);
    canvasCtx.restore();
  });
}

// polyfill: roundRect
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
    const ctx = this;
    if (typeof r === 'number') r = { tl: r, tr: r, br: r, bl: r };
    ctx.beginPath();
    ctx.moveTo(x + r.tl, y);
    ctx.lineTo(x + w - r.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    ctx.lineTo(x + w, y + h - r.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    ctx.lineTo(x + r.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    ctx.lineTo(x, y + r.tl);
    ctx.quadraticCurveTo(x, y, x + r.tl, y);
    ctx.closePath();
  };
}

// MediaPipe FaceMesh setup
const faceMesh = new FaceMesh({
  locateFile: (file) => {
    return `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`;
  }
});

faceMesh.setOptions({
  maxNumFaces: 1,
  refineLandmarks: true,
  minDetectionConfidence: 0.6,
  minTrackingConfidence: 0.6
});

faceMesh.onResults(drawResults);

async function startCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 1280, height: 720, facingMode: 'user' },
    audio: false
  });
  videoElement.srcObject = stream;
  await videoElement.play();

  camera = new Camera(videoElement, {
    onFrame: async () => {
      await faceMesh.send({ image: videoElement });
    },
    width: videoElement.videoWidth || 1280,
    height: videoElement.videoHeight || 720
  });
  camera.start();
}

(async () => {
  try {
    await loadModel();
    await startCamera();
    statusEl.textContent = 'Camera started — looking for faces...';
  } catch (err) {
    console.error(err);
    statusEl.textContent = 'Error starting camera: ' + err.message;
  }
})();
