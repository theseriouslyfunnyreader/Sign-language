/**
 * NEURAL//LINK: SIGNAL SHIFT — Main Game Controller
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "neural_link_signal_shift_v1";
  const ROUND_TIME_SEC = 30;
  const MAX_LIVES = 3;

  const screens = {
    start: document.getElementById("screen-start"),
    calibration: document.getElementById("screen-calibration"),
    game: document.getElementById("screen-game"),
    study: document.getElementById("screen-study"),
    results: document.getElementById("screen-results")
  };

  const els = {
    camStatusDot: document.getElementById("camera-status-dot"),
    camStatusText: document.getElementById("camera-status-text"),
    btnToggleCam: document.getElementById("btn-toggle-camera"),
    btnMute: document.getElementById("btn-mute"),

    startHighScore: document.getElementById("start-high-score"),
    startMaxCombo: document.getElementById("start-max-combo"),
    startBestAcc: document.getElementById("start-best-accuracy"),

    calibVideo: document.getElementById("webcam-video"),
    calibPlaceholder: document.getElementById("calib-placeholder"),
    calibError: document.getElementById("calib-error"),
    chkCam: document.getElementById("chk-cam"),
    chkModel: document.getElementById("chk-model"),
    chkHand: document.getElementById("chk-hand"),
    btnEnableCam: document.getElementById("btn-enable-camera"),
    btnBeginSession: document.getElementById("btn-begin-session"),

    gameVideo: document.getElementById("game-video"),
    stageAlert: document.getElementById("stage-alert"),
    stageAlertMsg: document.getElementById("stage-alert-msg"),
    feedbackBadge: document.getElementById("feedback-badge"),
    feedbackText: document.getElementById("feedback-text"),

    hudScore: document.getElementById("hud-score"),
    hudCombo: document.getElementById("hud-combo"),
    hudMultiplier: document.getElementById("hud-multiplier"),
    hudRound: document.getElementById("hud-round"),
    hudProgress: document.getElementById("hud-progress-bar"),
    hudModeLabel: document.getElementById("hud-mode-label"),
    hudLives: document.getElementById("hud-lives"),
    hudTimer: document.getElementById("hud-timer"),
    hudConfidence: document.getElementById("hud-confidence"),

    targetCategory: document.getElementById("target-category"),
    targetHandBadge: document.getElementById("target-hand-badge"),
    targetVisual: document.getElementById("target-visual"),
    targetTitle: document.getElementById("target-sign-title"),
    targetSubtitle: document.getElementById("target-sign-subtitle"),
    targetHint: document.getElementById("target-sign-hint"),
    cooldownNote: document.getElementById("cooldown-note"),
    btnNocamMark: document.getElementById("btn-nocam-mark"),

    resScore: document.getElementById("res-score"),
    resAcc: document.getElementById("res-accuracy"),
    resHighScore: document.getElementById("res-high-score"),
    resMaxCombo: document.getElementById("res-max-combo"),
    studyTableBody: document.getElementById("study-table-body")
  };

  const gameState = {
    mode: "timed", // "timed" | "practice" | "nocam"
    activeScreen: "start",
    deck: [],
    roundIndex: 0,
    score: 0,
    combo: 0,
    maxCombo: 0,
    completedCount: 0,
    attemptsCount: 0,
    lives: MAX_LIVES,
    cooldownUntil: 0,
    requireHandReset: false,
    holdFrames: 0,
    lastWrist: null,
    motionStage: 0,
    motionAnchor: null,
    timerSec: ROUND_TIME_SEC,
    timerId: null,
    p5Initialized: false
  };

  function loadRecords() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (_) {}
    return { highScore: 0, maxCombo: 0, bestAccuracy: 0 };
  }

  function saveRecords(score, maxCombo, accuracy) {
    const prev = loadRecords();
    const next = {
      highScore: Math.max(prev.highScore || 0, score),
      maxCombo: Math.max(prev.maxCombo || 0, maxCombo),
      bestAccuracy: Math.max(prev.bestAccuracy || 0, accuracy)
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch (_) {}
    return next;
  }

  function renderStartRecords() {
    const rec = loadRecords();
    els.startHighScore.textContent = rec.highScore;
    els.startMaxCombo.textContent = `${rec.maxCombo}x`;
    els.startBestAcc.textContent = `${rec.bestAccuracy}%`;
  }

  function showScreen(name) {
    gameState.activeScreen = name;
    Object.entries(screens).forEach(([key, el]) => {
      el.hidden = key !== name;
    });
    els.btnToggleCam.hidden = name !== "game" || gameState.mode === "nocam";
  }

  function setChecklist(el, ok) {
    el.classList.toggle("ok", ok);
    el.querySelector(".chk-icon").textContent = ok ? "[✓]" : "[ ]";
  }

  function shuffleDeck(signs) {
    const copy = [...signs];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function setFeedback(badge, text, variant = "info") {
    els.feedbackBadge.textContent = badge;
    els.feedbackBadge.className = "feedback-badge";
    if (variant === "success") els.feedbackBadge.classList.add("success");
    if (variant === "warn") els.feedbackBadge.classList.add("warn");
    els.feedbackText.textContent = text;
  }

  function updateHud() {
    const total = gameState.deck.length || 1;
    const mult = (1 + Math.min(gameState.combo, 8) * 0.25).toFixed(2);
    els.hudScore.textContent = gameState.score;
    els.hudCombo.textContent = `${gameState.combo}x`;
    els.hudMultiplier.textContent = `${mult}x`;
    els.hudRound.textContent = `${Math.min(gameState.roundIndex + 1, total)} / ${total}`;
    els.hudProgress.style.width = `${((gameState.roundIndex + 1) / total) * 100}%`;
    els.hudModeLabel.textContent = `MODE: ${gameState.mode === "timed" ? "30S CHALLENGE" : gameState.mode.toUpperCase()}`;

    const showLives = gameState.mode === "timed" || gameState.mode === "hard";
    els.hudLives.hidden = !showLives;
    if (showLives) {
      els.hudLives.setAttribute("aria-label", `${gameState.lives} of ${MAX_LIVES} lives remaining`);
      const icons = els.hudLives.querySelectorAll(".life-icon");
      icons.forEach((icon, idx) => {
        icon.classList.toggle("lost", idx >= gameState.lives);
      });
    }

    if (gameState.mode === "timed") {
      els.hudTimer.textContent = `${gameState.timerSec}s`;
      els.hudTimer.classList.toggle("urgent", gameState.timerSec <= 10);
    } else {
      els.hudTimer.textContent = "UNTIMED";
      els.hudTimer.classList.remove("urgent");
    }
  }

  function renderCurrentSign() {
    const sign = gameState.deck[gameState.roundIndex];
    if (!sign) return;
    els.targetCategory.textContent = sign.category;
    els.targetHandBadge.textContent = `${(sign.hand || "Right").toUpperCase()} HAND`;
    global.SignalHandGuide.renderSignGuide(els.targetVisual, sign);
    els.targetTitle.textContent = sign.label;
    els.targetSubtitle.textContent = sign.subtitle;
    els.targetHint.textContent = sign.hint;
    els.hudConfidence.textContent = "CONF: 0%";
    gameState.holdFrames = 0;
    gameState.motionStage = 0;
    gameState.motionAnchor = null;
    updateHud();
  }

  function startRoundTimer() {
    clearInterval(gameState.timerId);
    if (gameState.mode !== "timed") return;
    gameState.timerSec = ROUND_TIME_SEC;
    updateHud();
    gameState.timerId = setInterval(() => {
      gameState.timerSec -= 1;
      updateHud();
      if (gameState.timerSec <= 0) {
        clearInterval(gameState.timerId);
        skipRound(true);
      }
    }, 1000);
  }

  function beginGame(mode) {
    gameState.mode = mode;
    if (mode === "hard") {
      gameState.deck = shuffleDeck(global.SignalSigns.HARD_SIGNS);
    } else if (mode === "timed") {
      gameState.deck = shuffleDeck(global.SignalSigns.SIGNS).slice(0, 10);
    } else {
      gameState.deck = shuffleDeck(global.SignalSigns.SIGNS);
    }
    gameState.roundIndex = 0;
    gameState.score = 0;
    gameState.combo = 0;
    gameState.maxCombo = 0;
    gameState.completedCount = 0;
    gameState.attemptsCount = 0;
    gameState.lives = MAX_LIVES;
    gameState.cooldownUntil = 0;
    gameState.requireHandReset = false;

    showScreen("game");
    if (!gameState.p5Initialized) {
      global.SignalEffects.initP5("p5-canvas-host");
      gameState.p5Initialized = true;
    }

    const isNoCam = mode === "nocam";
    els.btnNocamMark.hidden = !isNoCam;
    els.stageAlert.hidden = true;
    if (isNoCam) {
      setFeedback("STUDY", "No-camera mode: review the visual guide and click Mark Practiced.", "info");
    } else {
      setFeedback("READY", "Show the target handshape to the camera.", "info");
    }

    renderCurrentSign();
    startRoundTimer();
  }

  function finishGame() {
    clearInterval(gameState.timerId);
    const total = gameState.deck.length || 1;
    const accuracy = Math.round((gameState.completedCount / total) * 100);
    const rec = saveRecords(gameState.score, gameState.maxCombo, accuracy);

    els.resScore.textContent = gameState.score;
    els.resAcc.textContent = `${accuracy}%`;
    els.resHighScore.textContent = rec.highScore;
    els.resMaxCombo.textContent = `${rec.maxCombo}x`;

    renderStartRecords();
    showScreen("results");
  }

  function advanceRound() {
    gameState.roundIndex += 1;
    if (gameState.roundIndex >= gameState.deck.length) {
      finishGame();
    } else {
      renderCurrentSign();
      startRoundTimer();
    }
  }

  function handleSuccess(handLandmarks) {
    const now = performance.now();
    gameState.cooldownUntil = now + 1100;
    gameState.requireHandReset = true;
    els.cooldownNote.hidden = false;

    gameState.combo += 1;
    gameState.maxCombo = Math.max(gameState.maxCombo, gameState.combo);
    gameState.completedCount += 1;
    gameState.attemptsCount += 1;

    const mult = (1 + Math.min(gameState.combo - 1, 8) * 0.25) * (gameState.mode === "hard" ? 2 : 1);
    const points = Math.round(100 * mult);
    gameState.score += points;

    // Trigger quick scale-up animation on score increase
    els.hudScore.classList.remove("score-pop");
    void els.hudScore.offsetWidth;
    els.hudScore.classList.add("score-pop");

    const center = handLandmarks ? handLandmarks[9] : { x: 0.5, y: 0.5 };
    global.SignalEffects.triggerSuccessBurst(center.x, center.y);
    global.SignalAudio.playSuccess(gameState.combo);

    setFeedback("MATCHED", `+${points} pts! Reset hand or pause briefly for next sign.`, "success");
    updateHud();

    setTimeout(() => {
      if (gameState.activeScreen === "game") {
        advanceRound();
      }
    }, 850);
  }

  function skipRound(timedOut = false) {
    global.SignalAudio.playError();
    gameState.combo = 0;
    gameState.attemptsCount += 1;
    if (gameState.mode === "timed" || gameState.mode === "hard") {
      gameState.lives -= 1;
      updateHud();
      if (gameState.lives <= 0) {
        setFeedback("GAME OVER", "Out of lives!", "warn");
        finishGame();
        return;
      }
    }
    setFeedback(timedOut ? "TIME UP" : "SKIPPED", "Combo reset. Moving to next sign.", "warn");
    advanceRound();
  }

  function retryRound() {
    global.SignalAudio.playClick();
    gameState.cooldownUntil = 0;
    gameState.requireHandReset = false;
    els.cooldownNote.hidden = true;
    setFeedback("RETRY", "Show the target handshape again.", "info");
    startRoundTimer();
  }

  // Camera callbacks
  global.SignalCamera.onStatus((text, level) => {
    els.camStatusText.textContent = text;
    els.camStatusDot.className = "status-dot";
    if (level === "online") els.camStatusDot.classList.add("online");
    if (level === "error") els.camStatusDot.classList.add("error");
    els.btnToggleCam.textContent = global.SignalCamera.isRunning() ? "STOP CAM" : "RESTART CAM";
  });

  global.SignalCamera.onError((msg) => {
    if (gameState.activeScreen === "calibration") {
      els.calibError.textContent = msg;
      els.calibError.hidden = false;
    } else if (gameState.activeScreen === "game") {
      els.stageAlertMsg.textContent = msg;
      els.stageAlert.hidden = false;
    }
  });

  global.SignalCamera.onResults((hands, handedness) => {
    global.SignalEffects.setHands(hands);

    if (gameState.activeScreen === "calibration") {
      setChecklist(els.chkCam, global.SignalCamera.isRunning());
      setChecklist(els.chkModel, global.SignalCamera.isModelLoaded());
      const hasHand = hands.length > 0;
      setChecklist(els.chkHand, hasHand);
      if (hasHand) els.btnBeginSession.disabled = false;
      return;
    }

    if (gameState.activeScreen !== "game" || gameState.mode === "nocam") return;

    const target = gameState.deck[gameState.roundIndex];
    if (!target) return;

    if (hands.length === 0) {
      els.hudConfidence.textContent = "CONF: 0%";
      if (gameState.requireHandReset) {
        gameState.requireHandReset = false;
        els.cooldownNote.hidden = true;
      }
      if (performance.now() - global.SignalCamera.getLastDetectionTime() > 3500) {
        setFeedback("TRACKING", "No hand detected. Center your hand in good lighting.", "warn");
      }
      return;
    }

    const now = performance.now();
    const res = global.SignalSigns.evaluateAllHands(hands, handedness, target);
    els.hudConfidence.textContent = `CONF: ${Math.round(res.confidence * 100)}%`;

    if (gameState.requireHandReset) {
      if (!res.matched) {
        gameState.requireHandReset = false;
        els.cooldownNote.hidden = true;
      } else if (now < gameState.cooldownUntil) {
        return;
      } else {
        gameState.requireHandReset = false;
        els.cooldownNote.hidden = true;
      }
    }

    if (now < gameState.cooldownUntil) return;

    // Motion-traced signs (Z and J)
    if (target.motion) {
      if (!res.matched) {
        gameState.motionStage = 0;
        gameState.motionAnchor = null;
        setFeedback("SHAPE", `Form the ${target.label} handshape first, then trace it.`, "info");
        return;
      }
      const tipIdx = target.motion === "J" ? 20 : 8;
      const tip = hands[0][tipIdx];
      const mx = 1 - tip.x;
      const my = tip.y;

      if (!gameState.motionAnchor) {
        gameState.motionAnchor = { x: mx, y: my };
        gameState.motionStage = 1;
      }

      const dx = mx - gameState.motionAnchor.x;
      const dy = my - gameState.motionAnchor.y;

      if (target.motion === "Z") {
        if (gameState.motionStage === 1) {
          setFeedback("TRACE Z (1/3)", "Move index finger across to the right →", "info");
          if (dx > 0.08 && Math.abs(dy) < 0.07) {
            gameState.motionStage = 2;
            gameState.motionAnchor = { x: mx, y: my };
          }
        } else if (gameState.motionStage === 2) {
          setFeedback("TRACE Z (2/3)", "Now sweep diagonally down-left ↙", "info");
          if (dx < -0.06 && dy > 0.06) {
            gameState.motionStage = 3;
            gameState.motionAnchor = { x: mx, y: my };
          }
        } else if (gameState.motionStage === 3) {
          setFeedback("TRACE Z (3/3)", "Finish across to the right →", "info");
          if (dx > 0.08 && Math.abs(dy) < 0.07) {
            gameState.motionStage = 0;
            gameState.motionAnchor = null;
            handleSuccess(hands[0]);
          }
        }
      } else if (target.motion === "J") {
        if (gameState.motionStage === 1) {
          setFeedback("TRACE J (1/2)", "Move pinky straight down ↓", "info");
          if (dy > 0.09) {
            gameState.motionStage = 2;
            gameState.motionAnchor = { x: mx, y: my };
          }
        } else if (gameState.motionStage === 2) {
          setFeedback("TRACE J (2/2)", "Curve upward to complete the J ↺", "info");
          if (dy < -0.03 && Math.abs(dx) > 0.03) {
            gameState.motionStage = 0;
            gameState.motionAnchor = null;
            handleSuccess(hands[0]);
          }
        }
      }
      return;
    }

    // Strict stability check: prevent waving hands from scoring
    const wrist = hands[0][0];
    let movingFast = false;
    if (gameState.lastWrist) {
      const moveDist = Math.hypot(wrist.x - gameState.lastWrist.x, wrist.y - gameState.lastWrist.y);
      if (moveDist > 0.04) movingFast = true;
    }
    gameState.lastWrist = { x: wrist.x, y: wrist.y };

    if (movingFast) {
      gameState.holdFrames = 0;
      setFeedback("HOLD STEADY", "Keep your hand still—waving does not count.", "warn");
      return;
    }

    const HOLD_REQUIRED = 10;
    if (res.matched) {
      gameState.holdFrames += 1;
      const pct = Math.min(100, Math.round((gameState.holdFrames / HOLD_REQUIRED) * 100));
      if (gameState.holdFrames >= HOLD_REQUIRED) {
        gameState.holdFrames = 0;
        handleSuccess(hands[0]);
      } else {
        setFeedback("LOCKING...", `Hold steady (${pct}%)`, "info");
      }
    } else {
      gameState.holdFrames = 0;
      if (res.uncertain) {
        setFeedback("TRY AGAIN", res.reason, "warn");
      } else {
        setFeedback("SCANNING", res.reason, "info");
      }
    }
  });

  function openStudyTable() {
    els.studyTableBody.innerHTML = "";
    for (const sign of global.SignalSigns.SIGNS) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>
          <span class="study-sign-label">${sign.label}</span>
          <div class="study-meaning">${sign.subtitle}</div>
        </td>
        <td><div class="sign-visual"></div></td>
        <td><span class="hand-badge">${(sign.hand || "Right").toUpperCase()} HAND</span></td>
        <td><div class="study-hint">${sign.hint}</div></td>
      `;
      const visualDiv = tr.querySelector(".sign-visual");
      global.SignalHandGuide.renderSignGuide(visualDiv, sign);
      els.studyTableBody.appendChild(tr);
    }
    showScreen("study");
  }

  // UI Event Bindings
  document.getElementById("btn-start-timed").addEventListener("click", () => {
    global.SignalAudio.ensureContext();
    global.SignalAudio.playClick();
    gameState.mode = "timed";
    showScreen("calibration");
  });

  document.getElementById("btn-start-practice").addEventListener("click", () => {
    global.SignalAudio.ensureContext();
    global.SignalAudio.playClick();
    gameState.mode = "practice";
    showScreen("calibration");
  });

  document.getElementById("btn-start-hard").addEventListener("click", () => {
    global.SignalAudio.ensureContext();
    global.SignalAudio.playClick();
    gameState.mode = "hard";
    showScreen("calibration");
  });

  document.getElementById("btn-start-nocam").addEventListener("click", () => {
    global.SignalAudio.ensureContext();
    global.SignalAudio.playClick();
    openStudyTable();
  });

  els.btnEnableCam.addEventListener("click", async () => {
    global.SignalAudio.ensureContext();
    els.calibError.hidden = true;
    const ok = await global.SignalCamera.startCamera([els.calibVideo, els.gameVideo]);
    if (ok) {
      els.calibPlaceholder.hidden = true;
      setChecklist(els.chkCam, true);
      setChecklist(els.chkModel, true);
    }
  });

  els.btnBeginSession.addEventListener("click", () => {
    global.SignalAudio.playClick();
    beginGame(gameState.mode);
  });

  document.getElementById("btn-calib-nocam").addEventListener("click", () => {
    global.SignalCamera.stopCamera();
    openStudyTable();
  });

  document.getElementById("btn-study-back").addEventListener("click", () => {
    global.SignalAudio.playClick();
    showScreen("start");
  });

  document.getElementById("btn-calib-back").addEventListener("click", () => {
    global.SignalCamera.stopCamera();
    showScreen("start");
  });

  els.btnToggleCam.addEventListener("click", async () => {
    if (global.SignalCamera.isRunning()) {
      global.SignalCamera.stopCamera();
    } else {
      els.stageAlert.hidden = true;
      await global.SignalCamera.startCamera([els.gameVideo, els.calibVideo]);
    }
  });

  document.getElementById("btn-stage-retry-cam").addEventListener("click", async () => {
    els.stageAlert.hidden = true;
    await global.SignalCamera.startCamera([els.gameVideo, els.calibVideo]);
  });

  els.btnMute.addEventListener("click", () => {
    const next = !global.SignalAudio.isMuted();
    global.SignalAudio.setMuted(next);
    els.btnMute.textContent = next ? "AUDIO: OFF" : "AUDIO: ON";
    els.btnMute.setAttribute("aria-pressed", String(next));
  });

  document.getElementById("btn-retry-round").addEventListener("click", retryRound);
  document.getElementById("btn-skip-round").addEventListener("click", () => skipRound(false));
  els.btnNocamMark.addEventListener("click", () => handleSuccess(null));
  document.getElementById("btn-end-session").addEventListener("click", finishGame);

  document.getElementById("btn-play-again").addEventListener("click", () => {
    global.SignalAudio.playClick();
    beginGame(gameState.mode);
  });

  document.getElementById("btn-results-home").addEventListener("click", () => {
    global.SignalAudio.playClick();
    showScreen("start");
  });

  document.addEventListener("keydown", (e) => {
    if (gameState.activeScreen !== "game") return;
    if (e.key === "r" || e.key === "R") retryRound();
    if (e.key === "s" || e.key === "S") skipRound(false);
    if (e.key === "m" || e.key === "M") els.btnMute.click();
  });

  renderStartRecords();
})(window);
