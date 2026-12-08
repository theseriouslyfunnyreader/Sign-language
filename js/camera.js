/**
 * MediaPipe Hands & Webcam Controller
 * Processes frames locally in-browser. Never records, uploads, or stores footage.
 */
(function (global) {
  "use strict";

  const state = {
    stream: null,
    hands: null,
    modelLoaded: false,
    running: false,
    rafId: null,
    lastHands: [],
    lastHandedness: [],
    lastDetectionTime: 0,
    onResultsCallback: null,
    onStatusCallback: null,
    onErrorCallback: null
  };

  function emitStatus(text, level = "idle") {
    if (state.onStatusCallback) state.onStatusCallback(text, level);
  }

  function emitError(message) {
    if (state.onErrorCallback) state.onErrorCallback(message);
  }

  async function initModel() {
    if (state.hands && state.modelLoaded) return;
    if (typeof global.Hands !== "function") {
      throw new Error("MediaPipe Hands library failed to load. Check your internet connection or CDN access.");
    }

    const hands = new global.Hands({
      locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
    });

    hands.setOptions({
      maxNumHands: 2,
      modelComplexity: 1,
      minDetectionConfidence: 0.65,
      minTrackingConfidence: 0.6
    });

    hands.onResults((results) => {
      state.lastHands = results.multiHandLandmarks || [];
      state.lastHandedness = results.multiHandedness || [];
      if (state.lastHands.length > 0) {
        state.lastDetectionTime = performance.now();
      }
      if (state.onResultsCallback) {
        state.onResultsCallback(state.lastHands, state.lastHandedness);
      }
    });

    state.hands = hands;
    state.modelLoaded = true;
  }

  async function startCamera(videoElements) {
    stopCamera();
    emitStatus("CAMERA: REQUESTING...", "idle");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const msg = "Your browser does not support webcam access (getUserMedia). You can still use No-Camera Study mode.";
      emitStatus("CAMERA: UNSUPPORTED", "error");
      emitError(msg);
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 960 }, height: { ideal: 720 }, facingMode: "user" },
        audio: false
      });
      state.stream = stream;

      for (const vid of videoElements) {
        if (vid) {
          vid.srcObject = stream;
          await vid.play().catch(() => {});
        }
      }

      emitStatus("CAMERA: LOADING MODEL...", "idle");
      await initModel();

      state.running = true;
      emitStatus("CAMERA: ACTIVE", "online");

      const primaryVideo = videoElements[0];
      const processFrame = async () => {
        if (!state.running) return;
        if (primaryVideo && primaryVideo.readyState >= 2 && state.hands) {
          try {
            await state.hands.send({ image: primaryVideo });
          } catch (err) {
            // Ignore transient frame errors
          }
        }
        state.rafId = requestAnimationFrame(processFrame);
      };
      state.rafId = requestAnimationFrame(processFrame);
      return true;
    } catch (err) {
      let friendly = "Unable to start camera or hand-tracking model.";
      if (err && (err.name === "NotAllowedError" || err.name === "PermissionDeniedError")) {
        friendly = "Camera permission was denied. Please allow camera access in your browser settings and try again, or use No-Camera Study mode.";
      } else if (err && (err.name === "NotFoundError" || err.name === "DevicesNotFoundError")) {
        friendly = "No webcam was detected on this device. Connect a camera or use No-Camera Study mode.";
      } else if (err && err.message) {
        friendly = err.message;
      }
      emitStatus("CAMERA: ERROR", "error");
      emitError(friendly);
      stopCamera(false);
      return false;
    }
  }

  function stopCamera(updateStatus = true) {
    state.running = false;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.stream) {
      state.stream.getTracks().forEach((t) => t.stop());
      state.stream = null;
    }
    state.lastHands = [];
    state.lastHandedness = [];
    if (updateStatus) {
      emitStatus("CAMERA: STOPPED", "idle");
    }
  }

  global.SignalCamera = {
    startCamera,
    stopCamera,
    isRunning: () => state.running,
    isModelLoaded: () => state.modelLoaded,
    getLastHands: () => state.lastHands,
    getLastDetectionTime: () => state.lastDetectionTime,
    onResults: (cb) => { state.onResultsCallback = cb; },
    onStatus: (cb) => { state.onStatusCallback = cb; },
    onError: (cb) => { state.onErrorCallback = cb; }
  };
})(window);
