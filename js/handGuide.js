/**
 * Articulated 2D Canvas Hand Guide
 * Smoothly animates a realistic first-person hand from neutral into the exact target sign.
 */
(function (global) {
  "use strict";

  let animId = null;
  let activeSign = null;

  function drawArticulatedHand(ctx, w, h, sign, t, handSide) {
    ctx.save();
    ctx.translate(w / 2, h * 0.78);
    if (handSide === "Left") {
      ctx.scale(-1, 1);
    }

    const fingers = sign.fingers || { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "curled" };
    // Smooth 0..1 easing loop: 0 = relaxed open, 1 = target sign
    const phase = 0.5 - 0.5 * Math.cos(t * Math.PI * 2);
    const ease = Math.min(1, Math.max(0, (phase - 0.1) / 0.75));

    // Palm
    ctx.fillStyle = "#111c33";
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-24, -36, 48, 42, 12);
    ctx.fill();
    ctx.stroke();

    // Wrist
    ctx.fillStyle = "#0b1222";
    ctx.strokeStyle = "#4b6294";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-14, 6, 28, 16, 5);
    ctx.fill();
    ctx.stroke();

    const fingerSpecs = [
      { name: "index", x: -17, len: 38, spread: sign.id === "ASL_V" || sign.id === "ASL_K" || sign.id === "ASL_5" ? -0.22 : 0 },
      { name: "middle", x: -6, len: 43, spread: sign.id === "ASL_V" || sign.id === "ASL_K" ? 0.22 : sign.id === "ASL_5" ? -0.06 : 0 },
      { name: "ring", x: 5, len: 39, spread: sign.id === "ASL_5" ? 0.1 : 0 },
      { name: "pinky", x: 16, len: 31, spread: sign.id === "ASL_5" || sign.id === "ASL_Y" || sign.id === "ASL_ILY" ? 0.24 : 0 }
    ];

    for (const f of fingerSpecs) {
      const isExt = fingers[f.name] === "extended";
      const curlAmount = isExt ? 0 : ease; // 0 = straight up, 1 = curled down
      const angle = f.spread * ease;

      ctx.save();
      ctx.translate(f.x, -34);
      ctx.rotate(angle);

      const seg1 = f.len * 0.52 * (1 - curlAmount * 0.55);
      const seg2 = f.len * 0.48 * (1 - curlAmount * 0.75);

      ctx.strokeStyle = isExt ? "#00f0ff" : "#516999";
      ctx.fillStyle = isExt ? "#00f0ff" : "#1b2947";
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";

      // Proximal segment
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -seg1);
      ctx.stroke();

      // Distal segment
      ctx.beginPath();
      ctx.moveTo(0, -seg1);
      ctx.lineTo(0, -(seg1 + seg2));
      ctx.stroke();

      // Knuckle highlight
      ctx.fillStyle = "#e6f7ff";
      ctx.beginPath();
      ctx.arc(0, -seg1, 2.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    // Thumb
    const thumbExt = fingers.thumb === "extended";
    const thumbAngle = thumbExt ? (-0.95 * ease - 0.35 * (1 - ease)) : (-0.35 + 0.95 * ease);
    ctx.save();
    ctx.translate(-22, -10);
    ctx.rotate(thumbAngle);
    ctx.strokeStyle = thumbExt ? "#00f0ff" : "#516999";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -26);
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // POV Label
    ctx.fillStyle = "#9eb0cc";
    ctx.font = "bold 10px monospace";
    ctx.fillText(handSide === "Left" ? "L-POV" : "R-POV", 6, h - 6);
  }

  function renderSignGuide(container, sign) {
    if (animId) cancelAnimationFrame(animId);
    activeSign = sign;
    container.innerHTML = "";

    const isBoth = sign.hand === "Both";
    const canvas = document.createElement("canvas");
    canvas.width = isBoth ? 220 : 120;
    canvas.height = 120;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `Animated first-person hand guide for ${sign.subtitle}`);
    container.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const start = performance.now();

    function loop(now) {
      if (activeSign !== sign) return;
      const t = ((now - start) / 2400) % 1;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      if (isBoth) {
        ctx.save();
        drawArticulatedHand(ctx, 110, 120, sign.leftTarget, t, "Left");
        ctx.translate(110, 0);
        drawArticulatedHand(ctx, 110, 120, sign.rightTarget, t, "Right");
        ctx.restore();
      } else {
        drawArticulatedHand(ctx, 120, 120, sign, t, sign.hand || "Right");
      }

      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);
  }

  global.SignalHandGuide = {
    renderSignGuide
  };
})(window);
