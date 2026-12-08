/**
 * p5.js Cyberpunk Visual Effects & Hand Skeleton Overlay
 * Purely visual; never influences sign-recognition logic.
 */
(function (global) {
  "use strict";

  const HAND_CONNECTIONS = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [0, 5], [5, 6], [6, 7], [7, 8],
    [5, 9], [9, 10], [10, 11], [11, 12],
    [9, 13], [13, 14], [14, 15], [15, 16],
    [13, 17], [17, 18], [18, 19], [19, 20],
    [0, 17]
  ];

  let particles = [];
  let shockwaves = [];
  let lightningBolts = [];
  let currentHands = [];

  function triggerSuccessBurst(normX = 0.5, normY = 0.5) {
    const cx = (1 - normX) * 640;
    const cy = normY * 480;

    shockwaves.push({ x: cx, y: cy, r: 14, maxR: 220, alpha: 255 });

    for (let i = 0; i < 32; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 6;
      particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1,
        color: i % 2 === 0 ? [0, 240, 255] : [255, 42, 133]
      });
    }

    // Add 2 lightning arcs
    for (let b = 0; b < 2; b++) {
      const targetAngle = Math.random() * Math.PI * 2;
      lightningBolts.push({
        x1: cx,
        y1: cy,
        x2: cx + Math.cos(targetAngle) * 160,
        y2: cy + Math.sin(targetAngle) * 160,
        life: 1
      });
    }
  }

  function setHands(hands) {
    currentHands = hands || [];
  }

  function initP5(hostId) {
    const host = document.getElementById(hostId);
    if (!host || typeof global.p5 !== "function") return;

    new global.p5((p) => {
      p.setup = () => {
        const canvas = p.createCanvas(640, 480);
        canvas.parent(host);
        p.clear();
      };

      p.draw = () => {
        p.clear();

        // Decorative glowing string between two tracked hands
        if (currentHands.length >= 2) {
          const h1 = currentHands[0][9];
          const h2 = currentHands[1][9];
          const x1 = (1 - h1.x) * p.width;
          const y1 = h1.y * p.height;
          const x2 = (1 - h2.x) * p.width;
          const y2 = h2.y * p.height;

          p.push();
          p.noFill();
          p.stroke(255, 42, 133, 190);
          p.strokeWeight(3);
          p.beginShape();
          for (let t = 0; t <= 1.01; t += 0.1) {
            const px = p.lerp(x1, x2, t);
            const py = p.lerp(y1, y2, t) + Math.sin(t * Math.PI * 3 + p.frameCount * 0.15) * 10;
            p.vertex(px, py);
          }
          p.endShape();
          p.pop();
        }

        // Draw hand skeletons
        for (let h = 0; h < currentHands.length; h++) {
          const lm = currentHands[h];
          const color = h === 0 ? [0, 240, 255] : [255, 42, 133];

          p.stroke(color[0], color[1], color[2], 210);
          p.strokeWeight(2);
          for (const [a, b] of HAND_CONNECTIONS) {
            const ax = (1 - lm[a].x) * p.width;
            const ay = lm[a].y * p.height;
            const bx = (1 - lm[b].x) * p.width;
            const by = lm[b].y * p.height;
            p.line(ax, ay, bx, by);
          }

          p.noStroke();
          for (let i = 0; i < lm.length; i++) {
            const x = (1 - lm[i].x) * p.width;
            const y = lm[i].y * p.height;
            p.fill(255, 255, 255, 230);
            p.circle(x, y, i === 4 || i === 8 || i === 12 || i === 16 || i === 20 ? 7 : 4.5);
          }
        }

        // Shockwaves
        for (let i = shockwaves.length - 1; i >= 0; i--) {
          const s = shockwaves[i];
          p.noFill();
          p.stroke(0, 240, 255, s.alpha);
          p.strokeWeight(3);
          p.circle(s.x, s.y, s.r * 2);
          s.r += 9;
          s.alpha -= 14;
          if (s.alpha <= 0 || s.r > s.maxR) shockwaves.splice(i, 1);
        }

        // Particles
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          p.noStroke();
          p.fill(pt.color[0], pt.color[1], pt.color[2], pt.life * 255);
          p.circle(pt.x, pt.y, 5 * pt.life + 2);
          pt.x += pt.vx;
          pt.y += pt.vy;
          pt.vx *= 0.96;
          pt.vy *= 0.96;
          pt.life -= 0.032;
          if (pt.life <= 0) particles.splice(i, 1);
        }

        // Lightning bolts
        for (let i = lightningBolts.length - 1; i >= 0; i--) {
          const b = lightningBolts[i];
          p.stroke(0, 240, 255, b.life * 240);
          p.strokeWeight(2.5);
          let px = b.x1;
          let py = b.y1;
          const steps = 6;
          for (let s = 1; s <= steps; s++) {
            const t = s / steps;
            const nx = p.lerp(b.x1, b.x2, t) + (s < steps ? (Math.random() - 0.5) * 24 : 0);
            const ny = p.lerp(b.y1, b.y2, t) + (s < steps ? (Math.random() - 0.5) * 24 : 0);
            p.line(px, py, nx, ny);
            px = nx;
            py = ny;
          }
          b.life -= 0.08;
          if (b.life <= 0) lightningBolts.splice(i, 1);
        }
      };
    });
  }

  global.SignalEffects = {
    initP5,
    setHands,
    triggerSuccessBurst
  };
})(window);
