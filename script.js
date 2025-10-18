import { ObjectDetector, FilesetResolver } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest";

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
canvas.width = 640;
canvas.height = 480;

let video;
let detector;

// --- Web Audio API ---
let audioCtx;
let audioBuffer;
let audioSource;
let isPlaying = false;

// --- Botón de inicio ---
document.getElementById("startBtn").addEventListener("click", async () => {
  document.getElementById("startBtn").style.display = "none";

  // Inicializar Web Audio
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  audioBuffer = await loadAudioBuffer("audio/piano2.wav");
  console.log("✅ Audio cargado correctamente");

  // Inicializar cámara y detector
  await setupCamera();
  await setupDetector();

  // Empezar loop de detección
  loop();
});

// --- Cargar audio ---
async function loadAudioBuffer(url) {
  const response = await fetch(url);
  const arrayBuffer = await response.arrayBuffer();
  return await audioCtx.decodeAudioData(arrayBuffer);
}

// --- Reproducir audio ---
async function playAudio() {
  if (isPlaying) return;

  if (audioCtx.state === "suspended") {
    await audioCtx.resume();
  }

  audioSource = audioCtx.createBufferSource();
  audioSource.buffer = audioBuffer;
  audioSource.loop = true;
  audioSource.connect(audioCtx.destination);
  audioSource.start();
  isPlaying = true;

  console.log("▶️ Reproduciendo audio...");

  audioSource.onended = () => {
    isPlaying = false;
  };
}

// --- Detener audio ---
function stopAudio() {
  if (!isPlaying) return;
  audioSource.stop();
  isPlaying = false;
  console.log("⏹ Audio detenido");
}

// --- Cámara ---
async function setupCamera() {
  video = document.createElement("video");
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;

  const stream = await navigator.mediaDevices.getUserMedia({ video: true });
  video.srcObject = stream;
  await new Promise(r => (video.onloadedmetadata = r));
  await video.play();
}

// --- Detector ---
async function setupDetector() {
  const vision = await FilesetResolver.forVisionTasks(
    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm"
  );

  detector = await ObjectDetector.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath:
        "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float16/latest/efficientdet_lite0.tflite",
      delegate: "GPU"
    },
    scoreThreshold: 0.5
  });

  console.log("✅ Detector listo");
}

// --- Loop principal ---
async function loop() {
  if (!detector) return;

  const result = await detector.detect(video);

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  let personDetected = false;

  result.detections.forEach(d => {
    const box = d.boundingBox;
    const label = d.categories[0].categoryName.toLowerCase(); // <-- minúsculas

    // Bounding box
    ctx.strokeStyle = "lime";
    ctx.lineWidth = 2;
    ctx.strokeRect(box.originX, box.originY, box.width, box.height);
    ctx.fillStyle = "lime";
    ctx.font = "14px sans-serif";
    ctx.fillText(label, box.originX, box.originY - 5);

    if (label === "person") {
      personDetected = true;
      console.log("🧍 Persona detectada");
    }
  });

  if (personDetected) {
    await playAudio();
  } else {
    stopAudio();
  }

  requestAnimationFrame(loop);
}
