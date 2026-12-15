/**
 * Configurable Sign-Language Set & Landmark Recognizer
 * Practice Set: Full ASL Alphabet (A-Z) + Numbers & Expressions + Hard 2-Hand Combos
 * Reference: Standard ASL fingerspelling & number handshapes (e.g., Lifeprint / ASL University).
 *
 * Note: This prototype practices static handshapes only. Letters like J and Z normally involve
 * movement in ASL; here we practice their static base handshape.
 */

(function (global) {
  "use strict";

  const SIGN_SET_META = {
    name: "ASL Full Alphabet & Numbers",
    description: "All 26 ASL letters (A-Z), numbers, expressions, and 2-hand hard combos."
  };

  function handSvg(config, label, handSide = "Right") {
    const {
      fingers,
      spreadV = false,
      spreadAll = false,
      thumbAcross = false,
      thumbSide = false
    } = config;

    const extFill = "#00f0ff";
    const extStroke = "#7df9ff";
    const curlFill = "#18243f";
    const curlStroke = "#4b6294";

    const drawFinger = (x, topY, height, angleDeg, isExt) => {
      if (isExt) {
        return `<g class="anim-extend"><rect x="${x}" y="${topY}" width="9" height="${height}" rx="4.5" transform="rotate(${angleDeg} ${x + 4.5} 49)" fill="${extFill}" stroke="${extStroke}" stroke-width="1.6"/></g>`;
      }
      return `<g class="anim-curl"><rect x="${x}" y="44" width="9" height="15" rx="4.5" fill="${curlFill}" stroke="${curlStroke}" stroke-width="1.6"/>
              <line x1="${x + 2}" y1="49" x2="${x + 7}" y2="49" stroke="${curlStroke}" stroke-width="1.2"/></g>`;
    };

    let thumbSvg = "";
    if (thumbAcross) {
      thumbSvg = `<rect x="28" y="54" width="24" height="9" rx="4.5" fill="${curlFill}" stroke="${curlStroke}" stroke-width="1.6"/>`;
    } else if (thumbSide) {
      thumbSvg = `<rect x="21" y="36" width="9" height="24" rx="4.5" transform="rotate(-8 25 58)" fill="${extFill}" stroke="${extStroke}" stroke-width="1.6"/>`;
    } else if (fingers.thumb === "extended") {
      thumbSvg = `<rect x="12" y="46" width="10" height="25" rx="5" transform="rotate(-48 22 58)" fill="${extFill}" stroke="${extStroke}" stroke-width="1.6"/>`;
    } else {
      thumbSvg = `<rect x="24" y="52" width="14" height="9" rx="4.5" fill="${curlFill}" stroke="${curlStroke}" stroke-width="1.6"/>`;
    }

    const idxAngle = spreadV ? -14 : spreadAll ? -14 : 0;
    const midAngle = spreadV ? 14 : spreadAll ? -4 : 0;
    const rngAngle = spreadAll ? 6 : 0;
    const pnkAngle = spreadAll ? 16 : (fingers.pinky === "extended" && fingers.ring === "curled" ? 12 : 0);
    const mirrorTransform = handSide === "Left" ? `transform="translate(100, 0) scale(-1, 1)"` : "";

    return `
      <svg viewBox="0 0 100 100" width="104" height="104" role="img" aria-label="${handSide} hand first-person visual guide for ${label}">
        <g class="anim-hand">
          <g ${mirrorTransform}>
            <rect x="37" y="79" width="26" height="14" rx="4" fill="#0d1526" stroke="#4b6294" stroke-width="1.4"/>
            <rect x="29" y="47" width="42" height="35" rx="11" fill="#111a2e" stroke="#00f0ff" stroke-width="1.8"/>
            ${drawFinger(31, 14, 35, idxAngle, fingers.index === "extended")}
            ${drawFinger(41.5, 10, 39, midAngle, fingers.middle === "extended")}
            ${drawFinger(52, 14, 35, rngAngle, fingers.ring === "extended")}
            ${drawFinger(62.5, 22, 27, pnkAngle, fingers.pinky === "extended")}
            ${thumbSvg}
          </g>
        </g>
        <text x="8" y="95" fill="#9eb0cc" font-family="monospace" font-size="8" font-weight="bold">${handSide === "Left" ? "L-POV" : "R-POV"}</text>
      </svg>
    `;
  }

  function makeSign(id, label, subtitle, category, hand, hint, fingers, opts = {}) {
    return {
      id,
      label,
      subtitle,
      category,
      hand,
      hint,
      fingers,
      minThumbIndexSpread: opts.minThumbIndexSpread || 0,
      minIndexMiddleSpread: opts.minIndexMiddleSpread || 0,
      maxIndexMiddleSpread: opts.maxIndexMiddleSpread || 0,
      thumbIndexTouchMax: opts.thumbIndexTouchMax || 0,
      thumbBetweenIndexMiddle: opts.thumbBetweenIndexMiddle || false,
      curvedC: opts.curvedC || false,
      viewAngle: opts.viewAngle || 0,
      motion: opts.motion || null,
      confidenceThreshold: opts.confidenceThreshold || 0.78,
      svg: handSvg({ fingers, ...opts }, subtitle, hand)
    };
  }

  const SIGNS = [
    makeSign("ASL_A", "A", "ASL Letter A", "ASL ALPHABET", "Right", "Right hand: closed fist with thumb resting alongside index finger.", { thumb: "extended", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }, { thumbSide: true }),
    makeSign("ASL_B", "B", "ASL Letter B", "ASL ALPHABET", "Right", "Right hand: all four fingers straight up together, thumb tucked across palm.", { thumb: "curled", index: "extended", middle: "extended", ring: "extended", pinky: "extended" }, { thumbAcross: true }),
    makeSign("ASL_C", "C", "ASL Letter C", "ASL ALPHABET", "Right", "Right hand: curve all fingers and thumb into a C shape.", { thumb: "extended", index: "any", middle: "any", ring: "any", pinky: "any" }, { curvedC: true, viewAngle: -35 }),
    makeSign("ASL_D", "D", "ASL Letter D", "ASL ALPHABET", "Right", "Right hand: index finger straight up; thumb touches curled middle, ring, and pinky.", { thumb: "any", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_E", "E", "ASL Letter E", "ASL ALPHABET", "Right", "Right hand: curl all four fingers down toward your tucked thumb.", { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_F", "F", "ASL Letter F", "ASL ALPHABET", "Right", "Right hand: touch thumb and index tip together; extend middle, ring, and pinky.", { thumb: "curled", index: "curled", middle: "extended", ring: "extended", pinky: "extended" }, { thumbIndexTouchMax: 0.35 }),
    makeSign("ASL_G", "G", "ASL Letter G", "ASL ALPHABET", "Right", "Right hand: extend index and thumb parallel sideways; curl middle, ring, and pinky.", { thumb: "extended", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }, { viewAngle: 90 }),
    makeSign("ASL_H", "H", "ASL Letter H", "ASL ALPHABET", "Right", "Right hand: extend index and middle fingers together sideways; curl ring, pinky, and thumb.", { thumb: "curled", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }, { viewAngle: 90 }),
    makeSign("ASL_I", "I", "ASL Letter I", "ASL ALPHABET", "Left", "Left hand: extend only your pinky finger straight up; curl all other fingers.", { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "extended" }),
    makeSign("ASL_J", "J", "ASL Letter J", "ASL ALPHABET", "Left", "Left hand: extend your pinky and trace a J curve downward and up.", { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "extended" }, { motion: "J" }),
    makeSign("ASL_K", "K", "ASL Letter K", "ASL ALPHABET", "Right", "Right hand: extend index and middle in a V with thumb between them.", { thumb: "extended", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }, { spreadV: true }),
    makeSign("ASL_L", "L", "ASL Letter L", "ASL ALPHABET", "Left", "Left hand: extend thumb and index at 90 degrees; curl other three fingers.", { thumb: "extended", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }, { minThumbIndexSpread: 0.55 }),
    makeSign("ASL_M", "M", "ASL Letter M", "ASL ALPHABET", "Right", "Right hand: closed fist with thumb tucked under index, middle, and ring.", { thumb: "any", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_N", "N", "ASL Letter N", "ASL ALPHABET", "Right", "Right hand: closed fist with thumb tucked under index and middle.", { thumb: "any", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_O", "O", "ASL Letter O", "ASL ALPHABET", "Right", "Right hand: curve all fingers to meet your thumb in an O.", { thumb: "any", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }, { thumbIndexTouchMax: 0.38 }),
    makeSign("ASL_P", "P", "ASL Letter P", "ASL ALPHABET", "Right", "Right hand: extend index and middle with thumb between them, tilted downward.", { thumb: "extended", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }, { spreadV: true, viewAngle: 135 }),
    makeSign("ASL_Q", "Q", "ASL Letter Q", "ASL ALPHABET", "Right", "Right hand: extend thumb and index downward; curl other fingers.", { thumb: "extended", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }, { viewAngle: 135 }),
    makeSign("ASL_R", "R", "ASL Letter R", "ASL ALPHABET", "Right", "Right hand: cross middle finger over index finger; curl ring, pinky, and thumb.", { thumb: "curled", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }),
    makeSign("ASL_S", "S", "ASL Letter S", "ASL ALPHABET", "Right", "Right hand: tight fist with thumb wrapped across the front of curled fingers.", { thumb: "curled", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_T", "T", "ASL Letter T", "ASL ALPHABET", "Right", "Right hand: closed fist with thumb tucked between index and middle.", { thumb: "any", index: "curled", middle: "curled", ring: "curled", pinky: "curled" }, { thumbBetweenIndexMiddle: true }),
    makeSign("ASL_U", "U", "ASL Letter U", "ASL ALPHABET", "Right", "Right hand: index and middle straight up together; curl ring, pinky, and thumb.", { thumb: "curled", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }, { maxIndexMiddleSpread: 0.24 }),
    makeSign("ASL_V", "V", "ASL Letter V", "ASL ALPHABET", "Right", "Right hand: index and middle spread in a V; curl ring, pinky, and thumb.", { thumb: "curled", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }, { spreadV: true, minIndexMiddleSpread: 0.28 }),
    makeSign("ASL_W", "W", "ASL Letter W", "ASL ALPHABET", "Right", "Right hand: extend index, middle, and ring fingers spread; curl thumb and pinky.", { thumb: "curled", index: "extended", middle: "extended", ring: "extended", pinky: "curled" }),
    makeSign("ASL_X", "X", "ASL Letter X", "ASL ALPHABET", "Right", "Right hand: hook your index finger; curl thumb, middle, ring, and pinky.", { thumb: "curled", index: "any", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_Y", "Y", "ASL Letter Y", "ASL ALPHABET", "Left", "Left hand: extend thumb and pinky outward; curl index, middle, and ring.", { thumb: "extended", index: "curled", middle: "curled", ring: "curled", pinky: "extended" }),
    makeSign("ASL_Z", "Z", "ASL Letter Z", "ASL ALPHABET", "Right", "Right hand: point your index finger and trace a Z shape in the air.", { thumb: "curled", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }, { motion: "Z" }),

    // Extra Numbers & Expressions
    makeSign("ASL_1", "1", "ASL Number 1", "ASL NUMBER", "Left", "Left hand: point index finger straight up; curl all other fingers.", { thumb: "curled", index: "extended", middle: "curled", ring: "curled", pinky: "curled" }),
    makeSign("ASL_3", "3", "ASL Number 3", "ASL NUMBER", "Right", "Right hand: extend thumb, index, and middle; curl ring and pinky.", { thumb: "extended", index: "extended", middle: "extended", ring: "curled", pinky: "curled" }),
    makeSign("ASL_4", "4", "ASL Number 4", "ASL NUMBER", "Right", "Right hand: extend all four fingers; tuck thumb across palm.", { thumb: "curled", index: "extended", middle: "extended", ring: "extended", pinky: "extended" }, { thumbAcross: true }),
    makeSign("ASL_5", "5", "ASL Number 5", "ASL NUMBER", "Right", "Right hand: open hand wide with all five fingers extended and spread.", { thumb: "extended", index: "extended", middle: "extended", ring: "extended", pinky: "extended" }, { spreadAll: true, minThumbIndexSpread: 0.45 }),
    makeSign("ASL_ILY", "ILY", "ASL 'I Love You'", "ASL EXPRESSION", "Right", "Right hand: extend thumb, index, and pinky; curl middle and ring.", { thumb: "extended", index: "extended", middle: "curled", ring: "curled", pinky: "extended" }),
    makeSign("ASL_OK", "OK", "OK / F-Shape", "ASL EXPRESSION", "Left", "Left hand: touch thumb and index tip; extend middle, ring, and pinky.", { thumb: "curled", index: "curled", middle: "extended", ring: "extended", pinky: "extended" }, { thumbIndexTouchMax: 0.35 })
  ];

  function makeHardCombo(id, label, leftSign, rightSign) {
    return {
      id,
      label,
      subtitle: `2-Hand Combo: L(${leftSign.label}) + R(${rightSign.label})`,
      category: "HARD // 2-HAND COMBO",
      hand: "Both",
      hint: `Show BOTH hands at once! Left hand: ${leftSign.label} • Right hand: ${rightSign.label}`,
      leftTarget: leftSign,
      rightTarget: rightSign,
      svg: leftSign.svg + rightSign.svg
    };
  }

  const byId = (id) => SIGNS.find((s) => s.id === id);
  const HARD_SIGNS = [
    makeHardCombo("HARD_A_5", "A + 5", byId("ASL_A"), byId("ASL_5")),
    makeHardCombo("HARD_L_V", "L + V", byId("ASL_L"), byId("ASL_V")),
    makeHardCombo("HARD_ILY_ILY", "ILY x2", byId("ASL_ILY"), byId("ASL_ILY")),
    makeHardCombo("HARD_1_5", "1 + 5", byId("ASL_1"), byId("ASL_5")),
    makeHardCombo("HARD_Y_B", "Y + B", byId("ASL_Y"), byId("ASL_B")),
    makeHardCombo("HARD_OK_W", "OK + W", byId("ASL_OK"), byId("ASL_W"))
  ];

  function dist2D(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function getFingerStates(lm) {
    const wrist = lm[0];
    const palmSize = Math.max(dist2D(wrist, lm[9]), 0.05);
    const isExtended = (tipIdx, pipIdx) => dist2D(lm[tipIdx], wrist) > dist2D(lm[pipIdx], wrist) * 1.12;
    const thumbExtended = dist2D(lm[4], lm[17]) / palmSize > 0.72;

    return {
      palmSize,
      states: {
        thumb: thumbExtended ? "extended" : "curled",
        index: isExtended(8, 6) ? "extended" : "curled",
        middle: isExtended(12, 10) ? "extended" : "curled",
        ring: isExtended(16, 14) ? "extended" : "curled",
        pinky: isExtended(20, 18) ? "extended" : "curled"
      }
    };
  }

  function evaluateSingleHand(landmarks, targetSign) {
    const { palmSize, states } = getFingerStates(landmarks);
    const expected = targetSign.fingers;
    const fingerNames = ["thumb", "index", "middle", "ring", "pinky"];
    let score = 0;
    let total = 0;

    for (const name of fingerNames) {
      if (expected[name] === "any") continue;
      total += 1;
      if (states[name] === expected[name]) score += 1;
    }

    if (targetSign.minThumbIndexSpread) {
      total += 1;
      if (dist2D(landmarks[4], landmarks[8]) / palmSize >= targetSign.minThumbIndexSpread) score += 1;
    }
    if (targetSign.minIndexMiddleSpread) {
      total += 1;
      if (dist2D(landmarks[8], landmarks[12]) / palmSize >= targetSign.minIndexMiddleSpread) score += 1;
    }
    if (targetSign.maxIndexMiddleSpread) {
      total += 1;
      if (dist2D(landmarks[8], landmarks[12]) / palmSize <= targetSign.maxIndexMiddleSpread) score += 1;
    }
    if (targetSign.thumbIndexTouchMax) {
      total += 1;
      if (dist2D(landmarks[4], landmarks[8]) / palmSize <= targetSign.thumbIndexTouchMax) score += 1;
    }
    if (targetSign.thumbBetweenIndexMiddle) {
      total += 1;
      if (dist2D(landmarks[4], landmarks[6]) / palmSize <= 0.48) score += 1;
    }
    if (targetSign.curvedC) {
      total += 2;
      const gap = dist2D(landmarks[4], landmarks[8]) / palmSize;
      const wrist = landmarks[0];
      const idxRatio = dist2D(landmarks[8], wrist) / Math.max(dist2D(landmarks[6], wrist), 0.01);
      if (gap >= 0.3 && gap <= 1.15) score += 1;
      if (idxRatio >= 0.85 && idxRatio <= 1.38) score += 1;
    }

    const confidence = total > 0 ? score / total : 0;
    const threshold = 1.0;
    return {
      matched: confidence >= threshold,
      uncertain: confidence >= 0.7 && confidence < threshold,
      confidence
    };
  }

  function evaluateAllHands(hands, handednessList, targetSign) {
    if (!hands || hands.length === 0 || !targetSign) {
      return { matched: false, uncertain: false, confidence: 0, reason: "No hand detected" };
    }

    // Hard 2-hand mode: require both Left and Right hands simultaneously
    if (targetSign.hand === "Both") {
      let leftRes = null;
      let rightRes = null;
      for (let i = 0; i < hands.length; i++) {
        const label = handednessList[i] ? handednessList[i].label : null;
        const userHand = label === "Left" ? "Right" : "Left";
        if (userHand === "Left") leftRes = evaluateSingleHand(hands[i], targetSign.leftTarget);
        if (userHand === "Right") rightRes = evaluateSingleHand(hands[i], targetSign.rightTarget);
      }
      if (!leftRes || !rightRes) {
        return { matched: false, uncertain: true, confidence: 0.3, reason: "Show BOTH hands in the camera at once!" };
      }
      const avgConf = (leftRes.confidence + rightRes.confidence) / 2;
      if (leftRes.matched && rightRes.matched) {
        return { matched: true, uncertain: false, confidence: avgConf, reason: "Both hands matched!" };
      }
      return { matched: false, uncertain: avgConf >= 0.5, confidence: avgConf, reason: "Keep shaping both hands" };
    }

    // Single-hand sign: check all visible hands so having both hands in frame still works
    let best = { matched: false, uncertain: false, confidence: 0, reason: "Keep shaping your hand" };
    let wrongHandSeen = false;

    for (let i = 0; i < hands.length; i++) {
      const label = handednessList[i] ? handednessList[i].label : null;
      const userHand = label === "Left" ? "Right" : "Left";
      if (targetSign.hand && targetSign.hand !== "Either" && userHand !== targetSign.hand) {
        wrongHandSeen = true;
        continue;
      }
      const res = evaluateSingleHand(hands[i], targetSign);
      if (res.matched) {
        return { matched: true, uncertain: false, confidence: res.confidence, reason: "Matched" };
      }
      if (res.confidence > best.confidence) {
        best = {
          matched: false,
          uncertain: res.uncertain,
          confidence: res.confidence,
          reason: res.uncertain ? "Close—adjust finger position and try again" : "Keep shaping your hand"
        };
      }
    }

    if (best.confidence === 0 && wrongHandSeen) {
      return { matched: false, uncertain: true, confidence: 0.35, reason: `Use your ${targetSign.hand} hand` };
    }
    return best;
  }

  global.SignalSigns = {
    SIGN_SET_META,
    SIGNS,
    HARD_SIGNS,
    evaluateAllHands
  };
})(window);
