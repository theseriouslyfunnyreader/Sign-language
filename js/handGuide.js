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
    const angleRad = ((sign.viewAngle || 0) * Math.PI) / 180;
    if (angleRad !== 0) {
      ctx.translate(w / 2, h * 0.5);
      ctx.rotate(angleRad);
      ctx.translate(0, h * 0.12);
    } else {
      ctx.translate(w / 2, h * 0.78);
    }
    if (handSide === "Left") {
      ctx.scale(-1, 1);
    }

    // Special side-profile C-shape hand rendering
    if (sign.curvedC) {
      // Side-profile palm & back of hand
      ctx.fillStyle = "#111c33";
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -24, 18, 30, 8);
      ctx.fill();
      ctx.stroke();

      // Wrist
      ctx.fillStyle = "#0b1222";
      ctx.strokeStyle = "#4b6294";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(-14, 6, 16, 14, 4);
      ctx.fill();
      ctx.stroke();

      // Curved upper fingers (side profile)
      ctx.strokeStyle = "#00f0ff";
      ctx.lineWidth = 7.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-8, -22);
      ctx.quadraticCurveTo(4, -44, 22, -28);
      ctx.stroke();

      // Curved lower thumb (side profile)
      ctx.beginPath();
      ctx.moveTo(-4, -2);
      ctx.quadraticCurveTo(8, 8, 20, -4);
      ctx.stroke();

      ctx.restore();
      ctx.fillStyle = "#9eb0cc";
      ctx.font = "bold 10px monospace";
      ctx.fillText(handSide === "Left" ? "L-POV" : "R-POV", 6, h - 6);
      return;
    }

    const fingers = sign.fingers || { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "curled" };
    // Always show the exact handshape; motion signs (J, Z) translate along their path instead of curling/uncurling
    const ease = 1;

    if (sign.motion === "J") {
      // Trace a J curve: down, then curve left & up
      let jx = 0;
      let jy = 0;
      if (t < 0.5) {
        const p = t / 0.5;
        jy = p * 16;
      } else {
        const p = (t - 0.5) / 0.5;
        jx = -Math.sin(p * Math.PI * 0.5) * 16;
        jy = 16 - Math.sin(p * Math.PI * 0.5) * 8;
      }
      ctx.translate(jx, jy - 6);
    } else if (sign.motion === "Z") {
      // Trace a Z path: across right, diagonal down-left, across right
      let zx = 0;
      let zy = 0;
      if (t < 0.33) {
        const p = t / 0.33;
        zx = -12 + p * 24;
        zy = -10;
      } else if (t < 0.66) {
        const p = (t - 0.33) / 0.33;
        zx = 12 - p * 24;
        zy = -10 + p * 20;
      } else {
        const p = (t - 0.66) / 0.34;
        zx = -12 + p * 24;
        zy = 10;
      }
      ctx.translate(zx, zy);
    }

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

      if (isExt || ease < 0.5) {
        const seg1 = f.len * 0.52 * (1 - curlAmount * 0.55);
        const seg2 = f.len * 0.48 * (1 - curlAmount * 0.75);

        ctx.strokeStyle = isExt ? "#00f0ff" : "#516999";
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
      } else {
        // Clearly folded down into the palm
        ctx.fillStyle = "#1b2947";
        ctx.strokeStyle = "#516999";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.roundRect(-4.2, -3, 8.4, 15, 4);
        ctx.fill();
        ctx.stroke();
      }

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

    // Draw subtle motion path guide for J and Z
    if (sign.motion === "J") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 42, 133, 0.8)";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.24);
      ctx.lineTo(w * 0.36, h * 0.46);
      ctx.quadraticCurveTo(w * 0.36, h * 0.56, w * 0.22, h * 0.48);
      ctx.stroke();
      ctx.restore();
    } else if (sign.motion === "Z") {
      ctx.save();
      ctx.strokeStyle = "rgba(255, 42, 133, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(w * 0.36, h * 0.18);
      ctx.lineTo(w * 0.62, h * 0.18);
      ctx.lineTo(w * 0.36, h * 0.38);
      ctx.lineTo(w * 0.62, h * 0.38);
      ctx.stroke();
      ctx.restore();
    }
  }

  function renderSignGuide(container, sign) {
    container.innerHTML = "";

    const isBoth = sign.hand === "Both";
    const canvas = document.createElement("canvas");
    canvas.width = isBoth ? 220 : 120;
    canvas.height = 120;
    canvas.setAttribute("role", "img");
    canvas.setAttribute("aria-label", `Animated first-person hand guide for ${sign.subtitle}`);
    container.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    const hasMotion = Boolean(sign.motion);

    if (!hasMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (isBoth) {
        ctx.save();
        drawArticulatedHand(ctx, 110, 120, sign.leftTarget, 0, "Left");
        ctx.translate(110, 0);
        drawArticulatedHand(ctx, 110, 120, sign.rightTarget, 0, "Right");
        ctx.restore();
      } else {
        drawArticulatedHand(ctx, 120, 120, sign, 0, sign.hand || "Right");
      }
      return;
    }

    const start = performance.now();

    function loop(now) {
      if (!canvas.isConnected) return;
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
