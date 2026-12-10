/**
 * titration_visuals.js
 * Deterministic 3x-Supersampled Canvas2D Chemistry Laboratory Animation Engine
 * Ivory Academic Editorial ("象牙白学术杂志风") palette + Synchronous MathJax SVG Overlays.
 */
(function () {
  "use strict";

  const PAL = {
    paper: "#FDFBF6",
    paperDeep: "#F5EFE3",
    grid: "rgba(184, 173, 154, 0.24)",
    gridMajor: "rgba(176, 164, 144, 0.42)",
    ink: "#1C2230",
    inkSub: "#485266",
    inkMuted: "#7A8290",
    blue: "#1A589E",
    blueLight: "#3B82D6",
    blueTint: "rgba(26, 88, 158, 0.12)",
    emerald: "#12865C",
    emeraldTint: "rgba(18, 134, 92, 0.14)",
    crimson: "#CC363A",
    crimsonTint: "rgba(204, 54, 58, 0.13)",
    gold: "#C67810",
    goldTint: "rgba(198, 120, 16, 0.14)",
    violet: "#6C48A6",
    violetTint: "rgba(108, 72, 166, 0.13)",
    pink: "#D93B6B",
    pinkSoft: "rgba(217, 59, 107, 0.18)",
    glassStroke: "#5E738B",
    glassFill: "rgba(226, 240, 252, 0.34)",
    glassHi: "rgba(255, 255, 255, 0.85)",
    rubber: "#C88D55",
    rubberDark: "#8F5D2E",
    metal: "#64748B",
    metalDark: "#334155",
  };

  function clamp(x, a = 0, b = 1) {
    return Math.max(a, Math.min(b, x));
  }
  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }
  function ease(t) {
    t = clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  }
  function segP(p, a, b) {
    return clamp((p - a) / Math.max(1e-6, b - a), 0, 1);
  }

  function mixColor(hex1, hex2, t) {
    t = clamp(t, 0, 1);
    const c1 = parseInt(hex1.slice(1), 16);
    const c2 = parseInt(hex2.slice(1), 16);
    const r = Math.round(((c1 >> 16) & 255) * (1 - t) + ((c2 >> 16) & 255) * t);
    const g = Math.round(((c1 >> 8) & 255) * (1 - t) + ((c2 >> 8) & 255) * t);
    const b = Math.round((c1 & 255) * (1 - t) + (c2 & 255) * t);
    return `rgb(${r},${g},${b})`;
  }

  function diagSvg(key) {
    const map = window.__DIAG_SVGS__ || {};
    return map[key] || key;
  }

  function createOverlayCollector(W, H) {
    const items = [];
    return {
      tex(x, y, key, opts = {}) {
        const cx = clamp(x, 14, W - 14);
        const cy = clamp(y, 14, H - 14);
        const color = opts.color || PAL.ink;
        const size = opts.size || 16;
        const align = opts.align || "center";
        const valign = opts.valign || "middle";
        const tx = align === "left" ? "0%" : align === "right" ? "-100%" : "-50%";
        const ty = valign === "top" ? "0%" : valign === "bottom" ? "-100%" : "-50%";
        const bg = opts.pill
          ? `background:${opts.pillBg || "rgba(255,255,255,0.92)"};border:1px solid ${opts.pillBorder || "rgba(200,190,174,0.85)"};padding:3px 9px;border-radius:8px;box-shadow:0 2px 6px rgba(28,34,48,0.06);`
          : opts.halo
          ? "background:rgba(253,251,246,0.82);padding:1px 5px;border-radius:5px;"
          : "";
        const op = opts.alpha !== undefined ? `opacity:${clamp(opts.alpha, 0, 1).toFixed(3)};` : "";
        items.push(
          `<div class="ov-item" style="left:${((cx / W) * 100).toFixed(3)}%;top:${((cy / H) * 100).toFixed(3)}%;transform:translate(${tx},${ty});color:${color};font-size:${size}px;${bg}${op}">${diagSvg(key)}</div>`
        );
      },
      html(x, y, innerHtml, opts = {}) {
        const cx = clamp(x, 12, W - 12);
        const cy = clamp(y, 12, H - 12);
        const color = opts.color || PAL.ink;
        const size = opts.size || 15;
        const align = opts.align || "center";
        const valign = opts.valign || "middle";
        const tx = align === "left" ? "0%" : align === "right" ? "-100%" : "-50%";
        const ty = valign === "top" ? "0%" : valign === "bottom" ? "-100%" : "-50%";
        const bg = opts.pill
          ? `background:${opts.pillBg || "rgba(255,255,255,0.94)"};border:1.2px solid ${opts.pillBorder || "rgba(200,190,174,0.9)"};padding:${opts.pad || "4px 10px"};border-radius:${opts.radius || 8}px;box-shadow:0 2px 8px rgba(28,34,48,0.07);`
          : "";
        const op = opts.alpha !== undefined ? `opacity:${clamp(opts.alpha, 0, 1).toFixed(3)};` : "";
        const fw = opts.bold ? "font-weight:700;" : "font-weight:500;";
        items.push(
          `<div class="ov-item ov-html" style="left:${((cx / W) * 100).toFixed(3)}%;top:${((cy / H) * 100).toFixed(3)}%;transform:translate(${tx},${ty});color:${color};font-size:${size}px;${fw}${bg}${op}">${innerHtml}</div>`
        );
      },
      flush(el) {
        if (el) el.innerHTML = items.join("");
      },
    };
  }

  // Exact chemistry pH calculators
  function phStrongBaseStrongAcid(vNaOH) {
    // 20.00 mL of 0.1000 M HCl titrated by 0.1000 M NaOH
    const Va = 20.0, Ca = 0.1, Cb = 0.1;
    const Kw = 1e-14;
    const delta = (Ca * Va - Cb * vNaOH) / (Va + vNaOH);
    // [H+]^2 - delta*[H+] - Kw = 0
    const H = 0.5 * (delta + Math.sqrt(delta * delta + 4 * Kw));
    return -Math.log10(Math.max(1e-14, H));
  }

  function phStrongBaseWeakAcid(vNaOH) {
    // 20.00 mL of 0.1000 M CH3COOH (Ka = 1.75e-5) titrated by 0.1000 M NaOH
    const Va = 20.0, Ca = 0.1, Cb = 0.1, Ka = 1.75e-5, Kw = 1e-14;
    const Vt = Va + vNaOH;
    const cAcid = (Ca * Va) / Vt;
    const cNa = (Cb * vNaOH) / Vt;
    // Solve charge balance: [H+] + cNa = Kw/[H+] + cAcid * Ka / ([H+] + Ka)
    let lo = 1e-14, hi = 1.0;
    for (let i = 0; i < 60; i++) {
      const mid = Math.sqrt(lo * hi);
      const lhs = mid + cNa;
      const rhs = Kw / mid + (cAcid * Ka) / (mid + Ka);
      if (lhs > rhs) hi = mid;
      else lo = mid;
    }
    return -Math.log10(Math.sqrt(lo * hi));
  }

  function phStrongAcidWeakBase(vHCl) {
    // 20.00 mL of 0.1000 M NH3·H2O (Kb = 1.75e-5) titrated by 0.1000 M HCl
    return 14.0 - phStrongBaseWeakAcid(vHCl);
  }

  function phWeakWeak(v) {
    // Schematic weak acid + weak base (CH3COOH + NH3·H2O, no sharp jump)
    const x = (v - 20.0) / 4.2;
    return 7.0 + 2.35 * Math.atan(x) / (Math.PI / 2) + 0.12 * Math.tanh((v - 20) / 0.8);
  }

  // Exact realistic indicator colors for a given pH
  function indicatorColor(kind, pH) {
    if (kind === "mo") {
      if (pH <= 3.1) return "#DC2626";
      if (pH >= 4.4) return "#EAB308";
      const t = (pH - 3.1) / 1.3;
      return t < 0.5 ? mixColor("#DC2626", "#F59E0B", t * 2) : mixColor("#F59E0B", "#EAB308", (t - 0.5) * 2);
    }
    if (kind === "ph") {
      if (pH <= 8.2) return "rgba(232, 244, 252, 0.52)";
      if (pH >= 10.0) return "#C81E5A";
      const t = (pH - 8.2) / 1.8;
      const rgb = mixColor("#FCE7F3", "#D93B6B", t);
      return rgb;
    }
    if (kind === "lit") {
      if (pH <= 5.0) return "#D9383A";
      if (pH >= 8.0) return "#2563EB";
      const t = (pH - 5.0) / 3.0;
      return t < 0.5 ? mixColor("#D9383A", "#7C3AED", t * 2) : mixColor("#7C3AED", "#2563EB", (t - 0.5) * 2);
    }
    return "#93C5FD";
  }

  // Shared drawing primitives
  function drawPaperGrid(ctx, W, H, step = 28) {
    ctx.fillStyle = PAL.paper;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = PAL.grid;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (let x = step; x < W; x += step) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = step; y < H; y += step) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();

    ctx.strokeStyle = PAL.gridMajor;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    for (let x = step * 4; x < W; x += step * 4) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
    }
    for (let y = step * 4; y < H; y += step * 4) {
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
    }
    ctx.stroke();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawArrow(ctx, x1, y1, x2, y2, color, width = 2, head = 8, dashed = false) {
    const ang = Math.atan2(y2 - y1, x2 - x1);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = width;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2 - Math.cos(ang) * (head * 0.7), y2 - Math.sin(ang) * (head * 0.7));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(ang - 0.42), y2 - head * Math.sin(ang - 0.42));
    ctx.lineTo(x2 - head * Math.cos(ang + 0.42), y2 - head * Math.sin(ang + 0.42));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawConicalFlask(ctx, cx, baseY, scale, opts = {}) {
    const {
      liquidFill = "rgba(218, 238, 252, 0.62)",
      liquidLevel = 0.42,
      swirlTilt = 0,
      pinkPlume = 0,
      plumeColor = "rgba(217, 59, 107, 0.65)",
      whiteTile = true,
      highlightStroke = null,
    } = opts;

    const neckW = 14 * scale;
    const neckH = 34 * scale;
    const bodyBotW = 54 * scale;
    const bodyH = 74 * scale;
    const topY = baseY - bodyH - neckH;
    const shoulderY = baseY - bodyH;

    ctx.save();
    // White ceramic tile under flask
    if (whiteTile) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(cx, baseY + 4 * scale, bodyBotW * 1.28, 12 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Flask path helper
    function traceFlask() {
      ctx.beginPath();
      ctx.moveTo(cx - neckW - 2 * scale, topY);
      ctx.lineTo(cx - neckW, topY + 4 * scale);
      ctx.lineTo(cx - neckW, shoulderY);
      ctx.lineTo(cx - bodyBotW, baseY - 8 * scale);
      ctx.quadraticCurveTo(cx - bodyBotW - 1 * scale, baseY, cx - bodyBotW + 10 * scale, baseY);
      ctx.lineTo(cx + bodyBotW - 10 * scale, baseY);
      ctx.quadraticCurveTo(cx + bodyBotW + 1 * scale, baseY, cx + bodyBotW, baseY - 8 * scale);
      ctx.lineTo(cx + neckW, shoulderY);
      ctx.lineTo(cx + neckW, topY + 4 * scale);
      ctx.lineTo(cx + neckW + 2 * scale, topY);
      ctx.closePath();
    }

    // Glass subtle fill
    traceFlask();
    ctx.fillStyle = "rgba(235, 245, 255, 0.25)";
    ctx.fill();

    // Clipped liquid inside flask
    ctx.save();
    traceFlask();
    ctx.clip();
    const liqY = baseY - bodyH * liquidLevel;
    ctx.fillStyle = liquidFill;
    ctx.beginPath();
    ctx.moveTo(cx - bodyBotW - 10, baseY + 10);
    ctx.lineTo(cx - bodyBotW - 10, liqY - swirlTilt);
    ctx.quadraticCurveTo(cx, liqY + 6 * scale, cx + bodyBotW + 10, liqY + swirlTilt);
    ctx.lineTo(cx + bodyBotW + 10, baseY + 10);
    ctx.closePath();
    ctx.fill();

    // Liquid surface sheen
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx - bodyBotW, liqY - swirlTilt);
    ctx.quadraticCurveTo(cx, liqY + 5 * scale, cx + bodyBotW, liqY + swirlTilt);
    ctx.stroke();

    // Local indicator color plume when droplet hits
    if (pinkPlume > 0.01) {
      const rPlume = (12 + 44 * pinkPlume) * scale;
      const g = ctx.createRadialGradient(cx, liqY + 8 * scale, 1, cx, liqY + 12 * scale, rPlume);
      g.addColorStop(0, plumeColor);
      g.addColorStop(1, "rgba(217, 59, 107, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, liqY + 10 * scale, rPlume, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glass specular highlight
    ctx.strokeStyle = PAL.glassHi;
    ctx.lineWidth = 2.4 * scale;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(cx - neckW + 4 * scale, topY + 8 * scale);
    ctx.lineTo(cx - neckW + 4 * scale, shoulderY + 2 * scale);
    ctx.lineTo(cx - bodyBotW + 11 * scale, baseY - 12 * scale);
    ctx.stroke();

    // Crisp flask outline
    traceFlask();
    ctx.strokeStyle = highlightStroke || PAL.glassStroke;
    ctx.lineWidth = highlightStroke ? 2.4 : 1.9;
    ctx.stroke();

    // Rim ellipse
    ctx.beginPath();
    ctx.ellipse(cx, topY, neckW + 2 * scale, 3 * scale, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.fill();
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
    return { topY, liqY: baseY - bodyH * liquidLevel, shoulderY };
  }

  function drawBurette(ctx, x, topY, height, opts = {}) {
    const {
      kind = "acid", // "acid" or "alkali"
      width = 18,
      fillFrac = 0.72, // 1 = top (0 mL), 0 = bottom (50 mL)
      liquidColor = "rgba(59, 130, 214, 0.34)",
      valveOpen = 0, // 0 closed, 1 open
      tipHeight = 46,
      highlight = false,
      showScale = true,
      hasBubble = false,
    } = opts;

    const hw = width / 2;
    const scaleTop = topY + 18;
    const scaleBot = topY + height - 22;
    const botY = topY + height;
    const liqY = lerp(scaleBot, scaleTop, clamp(fillFrac, 0, 1));

    ctx.save();
    // Liquid inside main tube + tip
    ctx.fillStyle = liquidColor;
    ctx.fillRect(x - hw + 1.5, liqY, width - 3, botY - liqY);
    // Concave meniscus
    ctx.fillStyle = PAL.paper;
    ctx.beginPath();
    ctx.moveTo(x - hw + 1.5, liqY - 2);
    ctx.lineTo(x + hw - 1.5, liqY - 2);
    ctx.lineTo(x + hw - 1.5, liqY + 1);
    ctx.quadraticCurveTo(x, liqY + 7, x - hw + 1.5, liqY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x - hw + 2, liqY);
    ctx.quadraticCurveTo(x, liqY + 6, x + hw - 2, liqY);
    ctx.stroke();

    // Glass tube body
    const g = ctx.createLinearGradient(x - hw, 0, x + hw, 0);
    g.addColorStop(0, "rgba(200, 224, 245, 0.35)");
    g.addColorStop(0.28, "rgba(255, 255, 255, 0.55)");
    g.addColorStop(0.6, "rgba(220, 236, 250, 0.12)");
    g.addColorStop(1, "rgba(180, 206, 232, 0.35)");
    ctx.fillStyle = g;
    ctx.fillRect(x - hw, topY, width, height);

    ctx.strokeStyle = highlight ? PAL.blue : PAL.glassStroke;
    ctx.lineWidth = highlight ? 2.2 : 1.7;
    ctx.beginPath();
    ctx.moveTo(x - hw, topY);
    ctx.lineTo(x - hw, botY);
    ctx.moveTo(x + hw, topY);
    ctx.lineTo(x + hw, botY);
    ctx.stroke();

    // Top flared rim
    ctx.beginPath();
    ctx.ellipse(x, topY, hw + 2, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Scale markings (0 at top, 50 at bottom)
    if (showScale) {
      ctx.strokeStyle = "rgba(28, 34, 48, 0.58)";
      ctx.fillStyle = PAL.inkSub;
      ctx.font = "600 9px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const nMajor = 5;
      for (let i = 0; i <= nMajor * 5; i++) {
        const y = lerp(scaleTop, scaleBot, i / (nMajor * 5));
        const isMajor = i % 5 === 0;
        ctx.lineWidth = isMajor ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(x + hw - 1, y);
        ctx.lineTo(x + hw - (isMajor ? 8 : 4.5), y);
        ctx.stroke();
        if (isMajor) {
          ctx.fillText(String(i * 2), x - hw - 4, y);
        }
      }
    }

    // Lower valve & tip
    const tipEndY = botY + tipHeight;
    if (kind === "acid") {
      // Taper to glass stopcock
      ctx.fillStyle = liquidColor;
      ctx.beginPath();
      ctx.moveTo(x - hw + 1.5, botY);
      ctx.lineTo(x - 3.5, botY + 10);
      ctx.lineTo(x - 2.5, tipEndY);
      ctx.lineTo(x + 2.5, tipEndY);
      ctx.lineTo(x + 3.5, botY + 10);
      ctx.lineTo(x + hw - 1.5, botY);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - hw, botY);
      ctx.lineTo(x - 3.5, botY + 10);
      ctx.lineTo(x - 2.2, tipEndY);
      ctx.moveTo(x + hw, botY);
      ctx.lineTo(x + 3.5, botY + 10);
      ctx.lineTo(x + 2.2, tipEndY);
      ctx.stroke();

      // Frosted glass stopcock barrel
      const sy = botY + 18;
      ctx.fillStyle = "#E2E8F0";
      ctx.strokeStyle = PAL.metalDark;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, x - 9, sy - 6, 18, 12, 3);
      ctx.fill();
      ctx.stroke();

      // Rotating stopcock handle
      const handleLen = lerp(14, 4, valveOpen);
      ctx.fillStyle = valveOpen > 0.5 ? PAL.blue : "#475569";
      drawRoundedRect(ctx, x + 7, sy - 3, handleLen, 6, 2);
      ctx.fill();
      // Bore indicator
      ctx.fillStyle = valveOpen > 0.5 ? PAL.blue : "#94A3B8";
      ctx.fillRect(x - 2, sy - (valveOpen > 0.5 ? 5 : 1.5), 4, valveOpen > 0.5 ? 10 : 3);
    } else {
      // Alkali burette: rubber tube + glass bead + glass tip
      const rubTop = botY + 6;
      const rubBot = botY + 30;
      // Glass neck into rubber
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - hw, botY);
      ctx.lineTo(x - 5, rubTop);
      ctx.moveTo(x + hw, botY);
      ctx.lineTo(x + 5, rubTop);
      ctx.stroke();

      // Rubber tube
      ctx.fillStyle = PAL.rubber;
      ctx.strokeStyle = PAL.rubberDark;
      ctx.lineWidth = 1.4;
      drawRoundedRect(ctx, x - 6, rubTop, 12, rubBot - rubTop, 3);
      ctx.fill();
      ctx.stroke();

      // Glass bead bulge inside rubber
      const beadY = (rubTop + rubBot) / 2;
      ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x + (valveOpen > 0.4 ? -2 : 0), beadY, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Lower glass tip
      ctx.fillStyle = liquidColor;
      ctx.beginPath();
      ctx.moveTo(x - 4, rubBot);
      ctx.lineTo(x - 2, tipEndY);
      ctx.lineTo(x + 2, tipEndY);
      ctx.lineTo(x + 4, rubBot);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - 4, rubBot);
      ctx.lineTo(x - 2, tipEndY);
      ctx.moveTo(x + 4, rubBot);
      ctx.lineTo(x + 2, tipEndY);
      ctx.stroke();
    }

    if (hasBubble) {
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(x, tipEndY - 8, 2.6, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
    return { tipX: x, tipY: tipEndY, scaleTop, scaleBot, liqY };
  }

  function drawDroplet(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r * 1.7);
    ctx.bezierCurveTo(x + r * 1.1, y - r * 0.2, x + r, y + r, x, y + r);
    ctx.bezierCurveTo(x - r, y + r, x - r * 1.1, y - r * 0.2, x, y - r * 1.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y + r * 0.1, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawEye(ctx, x, y, lookAng, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(0, -12, 18, 0);
    ctx.quadraticCurveTo(0, 12, -18, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    const px = Math.cos(lookAng) * 4.5;
    const py = Math.sin(lookAng) * 3.0;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px, py, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(px - 1.5, py - 1.5, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // =========================================================================
  // BEAT 01: HERO PRECISION (Wide canvas 1040 x 430)
  // =========================================================================
  function renderHeroPrecision(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 32);

    // Split hero stage: Left = Live Titration Apparatus, Right = Live pH Jump Curve
    const ironX = 115;
    const baseY = 382;

    // Iron stand
    ctx.fillStyle = PAL.metalDark;
    drawRoundedRect(ctx, ironX - 24, baseY - 4, 240, 11, 4);
    ctx.fill();
    ctx.fillStyle = PAL.metal;
    ctx.fillRect(ironX - 5, 36, 10, baseY - 38);

    // Clamp arm holding burette at x = 250 (cleanly between 10 and 20 mL marks, zero overlap!)
    const bx = 250;
    ctx.fillStyle = PAL.metalDark;
    ctx.fillRect(ironX + 4, 96, bx - ironX - 28, 6);
    ctx.beginPath();
    ctx.arc(ironX, 99, 7.5, 0, Math.PI * 2);
    ctx.fill();

    // Titration progression across beat
    // p in [0, 0.36]: V climbs 19.60 -> 19.98 (clear with transient pink flashes)
    // p in [0.36, 0.56]: Decisive half-drop falls, V -> 20.02, pH jumps 4.30 -> 9.70!
    // p in [0.56, 1.0]: Endpoint holds pale pink, V smoothly finishes curve to 32 mL
    let V;
    if (p < 0.36) {
      V = lerp(12.0, 19.98, ease(p / 0.36));
    } else if (p < 0.56) {
      V = lerp(19.98, 20.02, ease((p - 0.36) / 0.20));
    } else {
      V = lerp(20.02, 28.5, ease((p - 0.56) / 0.44));
    }
    const curPH = phStrongBaseStrongAcid(V);

    // Burette (alkali NaOH)
    const tip = drawBurette(ctx, bx, 42, 165, {
      kind: "alkali",
      width: 20,
      fillFrac: clamp(1 - V / 42, 0.15, 0.92),
      liquidColor: "rgba(26, 88, 158, 0.22)",
      valveOpen: p < 0.52 ? 0.7 : 0.0,
      tipHeight: 42,
      highlight: true,
    });

    // Conical flask swirling smoothly
    const swirlPhase = p * 26;
    const swirlX = p < 0.62 ? Math.sin(swirlPhase) * 6 : 0;
    const swirlTilt = p < 0.62 ? Math.cos(swirlPhase) * 3.5 : 0;

    // Color of flask solution (phenolphthalein)
    let flaskFill = "rgba(226, 242, 255, 0.58)";
    let plume = 0;
    if (p < 0.38) {
      const cycle = (p * 11) % 1;
      plume = cycle > 0.55 ? Math.sin(((cycle - 0.55) / 0.45) * Math.PI) * 0.75 : 0;
    } else if (p < 0.56) {
      const tJump = ease((p - 0.44) / 0.12);
      flaskFill = mixColor("#E6F2FC", "#F9A8D4", tJump);
      plume = Math.sin(clamp((p - 0.41) / 0.15, 0, 1) * Math.PI);
    } else {
      flaskFill = "#F9A8D4";
    }

    const flaskInfo = drawConicalFlask(ctx, bx + swirlX, baseY - 12, 1.05, {
      liquidFill: flaskFill,
      liquidLevel: 0.44,
      swirlTilt,
      pinkPlume: plume,
      plumeColor: "rgba(217, 59, 107, 0.72)",
      whiteTile: true,
      highlightStroke: p >= 0.48 ? PAL.pink : PAL.glassStroke,
    });

    // Falling droplets
    if (p < 0.38) {
      const dCycle = (p * 11) % 1;
      if (dCycle < 0.58) {
        const dy = lerp(tip.tipY + 3, flaskInfo.liqY - 2, ease(dCycle / 0.58));
        drawDroplet(ctx, bx, dy, 4.2, "rgba(26, 88, 158, 0.75)");
      }
    } else if (p >= 0.38 && p < 0.47) {
      // Hero slow-motion half-drop!
      const dt = (p - 0.38) / 0.09;
      const dy = lerp(tip.tipY + 2, flaskInfo.liqY - 2, ease(dt));
      drawDroplet(ctx, bx, dy, 5.2, PAL.pink);
      // Glowing halo around decisive half-drop
      ctx.strokeStyle = PAL.pink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bx, dy, 12 + 4 * Math.sin(dt * Math.PI), 0, Math.PI * 2);
      ctx.stroke();
      ov.html(bx + 68, dy, `<span style="color:${PAL.pink}">+0.02 mL (半滴)</span>`, {
        size: 14,
        bold: true,
        pill: true,
        pillBorder: PAL.pink,
      });
    }

    // Apparatus labels
    ov.html(bx + 76, 82, `标准液 ${diagSvg("NaOH")}`, {
      size: 15,
      color: PAL.blue,
      pill: true,
      pillBorder: "rgba(26,88,158,0.4)",
    });
    ov.html(bx + 114, 326, `待测液 ${diagSvg("HCl")} + 酚酞`, {
      size: 14,
      color: p >= 0.48 ? PAL.pink : PAL.inkSub,
      pill: true,
      pillBorder: p >= 0.48 ? PAL.pink : "rgba(180,170,155,0.8)",
    });

    // RIGHT SIDE: Live pH Titration Curve
    const gx0 = 510, gy0 = 58, gw = 480, gh = 310;
    drawRoundedRect(ctx, gx0 - 24, gy0 - 28, gw + 48, gh + 66, 12);
    ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
    ctx.fill();
    ctx.strokeStyle = "rgba(210, 200, 184, 0.9)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const toX = (v) => gx0 + (v / 40) * gw;
    const toY = (ph) => gy0 + gh - (ph / 14) * gh;

    // pH Jump Highlight Band (4.30 -> 9.70)
    const jumpAlpha = ease(segP(p, 0.38, 0.56));
    if (jumpAlpha > 0.01) {
      ctx.fillStyle = `rgba(18, 134, 92, ${(0.14 * jumpAlpha).toFixed(3)})`;
      ctx.fillRect(gx0, toY(9.7), gw, toY(4.3) - toY(9.7));
      ctx.strokeStyle = `rgba(18, 134, 92, ${(0.65 * jumpAlpha).toFixed(3)})`;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(gx0, toY(9.7));
      ctx.lineTo(gx0 + gw, toY(9.7));
      ctx.moveTo(gx0, toY(4.3));
      ctx.lineTo(gx0 + gw, toY(4.3));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Grid & axes
    ctx.strokeStyle = "rgba(180, 172, 158, 0.35)";
    ctx.lineWidth = 1;
    for (let ph = 2; ph <= 14; ph += 2) {
      const y = toY(ph);
      ctx.beginPath();
      ctx.moveTo(gx0, y);
      ctx.lineTo(gx0 + gw, y);
      ctx.stroke();
    }
    for (let v = 10; v <= 40; v += 10) {
      const x = toX(v);
      ctx.beginPath();
      ctx.moveTo(x, gy0);
      ctx.lineTo(x, gy0 + gh);
      ctx.stroke();
    }
    // Axes lines
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - 6);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw + 8, gy0 + gh);
    ctx.stroke();

    // Tick numbers
    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let ph = 0; ph <= 14; ph += 2) {
      ctx.fillText(String(ph), gx0 - 7, toY(ph));
    }
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = 0; v <= 40; v += 10) {
      ctx.fillText(String(v), toX(v), gy0 + gh + 6);
    }

    // Full ghost curve
    ctx.strokeStyle = "rgba(26, 88, 158, 0.16)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i <= 400; i++) {
      const v = (i / 400) * 40;
      const y = toY(phStrongBaseStrongAcid(v));
      if (i === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    // Active traced curve up to current V
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const nPts = 360;
    for (let i = 0; i <= nPts; i++) {
      const v = (i / nPts) * V;
      const y = toY(phStrongBaseStrongAcid(v));
      if (i === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    // Active dot
    const dotX = toX(V);
    const dotY = toY(curPH);
    ctx.fillStyle = p >= 0.44 ? PAL.pink : PAL.blue;
    ctx.beginPath();
    ctx.arc(dotX, dotY, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Live badge & axis MathJax overlays
    ov.tex(gx0 - 4, gy0 - 18, "pH", { size: 15, color: PAL.ink, align: "center" });
    ov.tex(gx0 + gw - 36, gy0 + gh + 24, "vol_axis", { size: 14, color: PAL.inkSub, align: "right" });
    ov.html(
      gx0 + 132,
      gy0 + 26,
      `V = <b>${V.toFixed(2)} mL</b> &nbsp;|&nbsp; <span style="color:${curPH > 8.2 ? PAL.pink : PAL.blue}">pH = <b>${curPH.toFixed(2)}</b></span>`,
      { size: 15, pill: true, pillBorder: curPH > 8.2 ? PAL.pink : PAL.blue }
    );
    if (jumpAlpha > 0.2) {
      ov.html(
        toX(30.5),
        toY(7.0),
        `<span style="color:${PAL.emerald}">pH 突跃区间</span><br>${diagSvg("pH_jump_badge")}`,
        {
          size: 14,
          bold: true,
          pill: true,
          pillBorder: PAL.emerald,
          alpha: jumpAlpha,
        }
      );
    }
  }

  // =========================================================================
  // BEAT 02: APPARATUS OVERVIEW (608 x 496)
  // =========================================================================
  function renderApparatusOverview(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const standX = 215;
    const baseY = 442;
    const hiBench = p < 0.25;
    const hiTop = p >= 0.25 && p < 0.54;
    const hiTip = p >= 0.54 && p < 0.78;
    const hiFlask = p >= 0.78;

    // Iron stand
    ctx.fillStyle = hiBench ? PAL.blue : PAL.metalDark;
    drawRoundedRect(ctx, standX - 65, baseY - 6, 200, 12, 4);
    ctx.fill();
    ctx.fillStyle = PAL.metal;
    ctx.fillRect(standX - 5, 42, 10, baseY - 46);

    // Double butterfly clamp
    const clampY = 128;
    ctx.fillStyle = PAL.metalDark;
    ctx.fillRect(standX - 74, clampY - 4, 148, 8);
    ctx.beginPath();
    ctx.arc(standX, clampY, 9, 0, Math.PI * 2);
    ctx.fill();

    // Left: Acid Burette; Right: Alkali Burette
    const acidX = standX - 70;
    const alkX = standX + 70;
    drawBurette(ctx, acidX, 58, 198, {
      kind: "acid",
      width: 19,
      fillFrac: 0.80,
      liquidColor: "rgba(26, 88, 158, 0.28)",
      tipHeight: 46,
      highlight: hiTop || hiTip,
    });
    drawBurette(ctx, alkX, 58, 198, {
      kind: "alkali",
      width: 19,
      fillFrac: 0.65,
      liquidColor: "rgba(18, 134, 92, 0.24)",
      tipHeight: 46,
      highlight: hiBench,
    });

    // Conical flask under acid burette on white paper
    drawConicalFlask(ctx, acidX, baseY - 12, 0.94, {
      liquidFill: "rgba(236, 245, 253, 0.68)",
      liquidLevel: 0.42,
      whiteTile: true,
      highlightStroke: hiFlask ? PAL.emerald : PAL.glassStroke,
    });

    // Small Wash Bottle on right
    const wbX = 368, wbY = baseY - 8;
    ctx.fillStyle = "rgba(226, 242, 254, 0.65)";
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, wbX - 20, wbY - 66, 40, 66, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PAL.blue;
    drawRoundedRect(ctx, wbX - 10, wbY - 78, 20, 12, 3);
    ctx.fill();
    // Wash nozzle
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wbX, wbY - 78);
    ctx.lineTo(wbX, wbY - 94);
    ctx.quadraticCurveTo(wbX, wbY - 104, wbX - 22, wbY - 100);
    ctx.stroke();

    // Spotlight Loupe on right panel!
    const lx = 486, ly = 196, lr = 96;
    ctx.save();
    ctx.fillStyle = "#FFFFFF";
    ctx.strokeStyle = hiTip ? PAL.crimson : hiFlask ? PAL.emerald : PAL.blue;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(lx, ly, lr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, lr - 2, 0, Math.PI * 2);
    ctx.clip();
    drawPaperGrid(ctx, W, H, 18);

    if (hiTip) {
      // Zoomed bottom ungraduated tip!
      ctx.fillStyle = "rgba(204, 54, 58, 0.14)";
      ctx.fillRect(lx - 22, ly + 8, 44, 88);
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx - 22, ly - 92);
      ctx.lineTo(lx - 22, ly + 18);
      ctx.lineTo(lx - 7, ly + 42);
      ctx.lineTo(lx - 4, ly + 86);
      ctx.moveTo(lx + 22, ly - 92);
      ctx.lineTo(lx + 22, ly + 18);
      ctx.lineTo(lx + 7, ly + 42);
      ctx.lineTo(lx + 4, ly + 86);
      ctx.stroke();

      // 49 & 50 mL marks
      ctx.strokeStyle = PAL.ink;
      ctx.lineWidth = 1.6;
      ctx.fillStyle = PAL.ink;
      ctx.font = "700 13px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const y49 = ly - 42, y50 = ly + 6;
      for (let k = 0; k <= 10; k++) {
        const y = lerp(y49, y50, k / 10);
        const len = k % 5 === 0 ? 18 : 10;
        ctx.beginPath();
        ctx.moveTo(lx + 22, y);
        ctx.lineTo(lx + 22 - len, y);
        ctx.stroke();
      }
      ctx.fillText("49", lx - 28, y49);
      ctx.fillStyle = PAL.crimson;
      ctx.fillText("50", lx - 28, y50);
    } else if (hiFlask) {
      // Zoomed white ceramic paper + pale pink solution contrast
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(lx - 90, ly + 22, 180, 60);
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(lx - 90, ly + 22, 180, 60);
      drawConicalFlask(ctx, lx, ly + 46, 0.92, {
        liquidFill: "#FBCFE8",
        liquidLevel: 0.45,
        whiteTile: false,
        highlightStroke: PAL.emerald,
      });
    } else {
      // Zoomed top scale (0.00 at TOP!)
      ctx.fillStyle = "rgba(26, 88, 158, 0.16)";
      ctx.fillRect(lx - 22, ly - 6, 44, 102);
      ctx.strokeStyle = PAL.blue;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx - 21, ly - 8);
      ctx.quadraticCurveTo(lx, ly + 3, lx + 21, ly - 8);
      ctx.stroke();

      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(lx - 22, ly - 95);
      ctx.lineTo(lx - 22, ly + 95);
      ctx.moveTo(lx + 22, ly - 95);
      ctx.lineTo(lx + 22, ly + 95);
      ctx.stroke();

      ctx.strokeStyle = PAL.ink;
      ctx.font = "700 13px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const y0 = ly - 48, y1 = ly + 38;
      for (let k = 0; k <= 10; k++) {
        const y = lerp(y0, y1, k / 10);
        const len = k % 5 === 0 ? 18 : 10;
        ctx.lineWidth = k % 5 === 0 ? 1.8 : 1.0;
        ctx.beginPath();
        ctx.moveTo(lx + 22, y);
        ctx.lineTo(lx + 22 - len, y);
        ctx.stroke();
      }
      ctx.fillStyle = PAL.blue;
      ctx.fillText("0", lx - 28, y0);
      ctx.fillStyle = PAL.ink;
      ctx.fillText("1", lx - 28, y1);
    }
    ctx.restore();

    // Dashed connector line from target instrument to loupe
    const srcX = hiFlask ? acidX + 46 : acidX + 12;
    const srcY = hiTip ? 276 : hiFlask ? 395 : 88;
    ctx.strokeStyle = hiTip ? PAL.crimson : hiFlask ? PAL.emerald : PAL.blue;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(srcX, srcY);
    ctx.lineTo(lx - lr, ly);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Labels
    ov.html(acidX, 34, "酸式滴定管", { size: 13.5, bold: true, color: PAL.blue, pill: true });
    ov.html(alkX, 34, "碱式滴定管", { size: 13.5, bold: true, color: PAL.emerald, pill: true });
    ov.html(standX, 102, "滴定管夹", { size: 12.5, color: PAL.inkSub, pill: true, pad: "2px 7px" });
    ov.html(acidX, 468, "锥形瓶 + 垫白纸", {
      size: 13.5,
      bold: hiFlask,
      color: hiFlask ? PAL.emerald : PAL.inkSub,
      pill: true,
    });
    ov.html(wbX, 468, "洗瓶", { size: 13, color: PAL.inkSub, pill: true, pad: "2px 8px" });

    const loupeCaption = hiTip
      ? `<span style="color:${PAL.crimson}">尖嘴段无刻度！实际容积 &gt; 标称容积</span>`
      : hiFlask
      ? `<span style="color:${PAL.emerald}">垫白纸：微弱变色一目了然</span>`
      : `<span style="color:${PAL.blue}">0 刻度在上 · 估读至 ${diagSvg("prec_001")}</span>`;
    ov.html(lx, ly + lr + 28, loupeCaption, {
      size: 13.5,
      bold: true,
      pill: true,
      pillBorder: hiTip ? PAL.crimson : hiFlask ? PAL.emerald : PAL.blue,
    });
  }

  // =========================================================================
  // BEAT 03: ACID VS ALKALI BURETTE STRUCTURE & WHY (608 x 496)
  // =========================================================================
  function renderAcidVsAlkali(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    // Left panel: Acid Burette Valve Cross-Section; Right panel: Alkali Burette Rubber + Bead
    const midX = W / 2;
    ctx.strokeStyle = "rgba(180, 170, 154, 0.65)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(midX, 30);
    ctx.lineTo(midX, H - 30);
    ctx.stroke();
    ctx.setLineDash([]);

    const lx = 152, rx = 456;
    const showGlassJam = p >= 0.48 && p < 0.78;
    const showRubberCorr = p >= 0.76;

    // --- LEFT: ACID BURETTE MAGNIFIED GLASS STOPCOCK ---
    ctx.save();
    // Upper tube
    const acidLiq = showGlassJam ? "rgba(204, 54, 58, 0.24)" : "rgba(26, 88, 158, 0.24)";
    ctx.fillStyle = acidLiq;
    ctx.fillRect(lx - 24, 72, 48, 128);
    // Taper to tip
    ctx.beginPath();
    ctx.moveTo(lx - 24, 200);
    ctx.lineTo(lx - 11, 224);
    ctx.lineTo(lx - 11, 300);
    ctx.lineTo(lx - 5, 368);
    ctx.lineTo(lx + 5, 368);
    ctx.lineTo(lx + 11, 300);
    ctx.lineTo(lx + 11, 224);
    ctx.lineTo(lx + 24, 200);
    ctx.closePath();
    ctx.fill();

    // Glass walls
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(lx - 24, 72);
    ctx.lineTo(lx - 24, 200);
    ctx.lineTo(lx - 11, 224);
    ctx.lineTo(lx - 11, 300);
    ctx.lineTo(lx - 5, 368);
    ctx.moveTo(lx + 24, 72);
    ctx.lineTo(lx + 24, 200);
    ctx.lineTo(lx + 11, 224);
    ctx.lineTo(lx + 11, 300);
    ctx.lineTo(lx + 5, 368);
    ctx.stroke();

    // Frosted glass stopcock housing at y = 262
    const sy = 262;
    ctx.fillStyle = showGlassJam ? "#FEE2E2" : "#E8EEF5";
    ctx.strokeStyle = showGlassJam ? PAL.crimson : PAL.ink;
    ctx.lineWidth = 2.2;
    drawRoundedRect(ctx, lx - 36, sy - 18, 72, 36, 7);
    ctx.fill();
    ctx.stroke();

    // Rotating handle & bore
    const rotPhase = p < 0.48 ? 0.5 + 0.5 * Math.sin(p * 18) : 0;
    const handleW = lerp(42, 12, rotPhase);
    ctx.fillStyle = showGlassJam ? PAL.crimson : PAL.blue;
    drawRoundedRect(ctx, lx + 34, sy - 8, handleW, 16, 4);
    ctx.fill();

    // Central bore hole
    ctx.fillStyle = rotPhase > 0.45 ? "rgba(26, 88, 158, 0.55)" : "#94A3B8";
    ctx.fillRect(lx - 5, sy - (rotPhase > 0.45 ? 16 : 5), 10, rotPhase > 0.45 ? 32 : 10);

    // If jammed by OH-, show silicate crust + floating OH- ions
    if (showGlassJam) {
      const jt = ease(segP(p, 0.48, 0.62));
      ctx.strokeStyle = `rgba(204, 54, 58, ${jt.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(lx - 32, sy - 15, 64, 30);
      ctx.setLineDash([]);
      ov.tex(lx - 66, sy - 38, "OH_minus", { size: 15, color: PAL.crimson, pill: true, pillBorder: PAL.crimson });
      ov.html(lx, sy + 50, `<span style="color:${PAL.crimson}">生成黏性 ${diagSvg("SiO3_2m")} 黏死活塞！</span>`, {
        size: 13.5,
        bold: true,
        pill: true,
        pillBorder: PAL.crimson,
      });
    } else if (rotPhase > 0.55) {
      const dy = lerp(374, 418, (p * 7) % 1);
      drawDroplet(ctx, lx, dy, 4.5, PAL.blue);
    }
    ctx.restore();

    // --- RIGHT: ALKALI BURETTE MAGNIFIED RUBBER TUBE + GLASS BEAD ---
    ctx.save();
    const alkLiq = showRubberCorr ? "rgba(108, 72, 166, 0.30)" : "rgba(18, 134, 92, 0.22)";
    ctx.fillStyle = alkLiq;
    ctx.fillRect(rx - 24, 72, 48, 122);

    // Upper glass taper
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(rx - 24, 72);
    ctx.lineTo(rx - 24, 194);
    ctx.lineTo(rx - 14, 214);
    ctx.moveTo(rx + 24, 72);
    ctx.lineTo(rx + 24, 194);
    ctx.lineTo(rx + 14, 214);
    ctx.stroke();

    // Rubber tubing (y = 212 to 306)
    const rt = 212, rb = 306, rm = (rt + rb) / 2;
    ctx.fillStyle = showRubberCorr ? "#B45309" : PAL.rubber;
    ctx.strokeStyle = showRubberCorr ? PAL.crimson : PAL.rubberDark;
    ctx.lineWidth = 2.4;
    drawRoundedRect(ctx, rx - 18, rt, 36, rb - rt, 7);
    ctx.fill();
    ctx.stroke();

    // Lumen & glossy spherical glass bead inside rubber
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.fillRect(rx - 10, rt + 4, 20, rb - rt - 8);
    const beadGrad = ctx.createRadialGradient(rx - 4, rm - 4, 2, rx, rm, 14);
    beadGrad.addColorStop(0, "#FFFFFF");
    beadGrad.addColorStop(0.55, "#DCE8F4");
    beadGrad.addColorStop(1, "#7B93AC");
    ctx.fillStyle = beadGrad;
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(rx, rm, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lower glass tip
    ctx.fillStyle = alkLiq;
    ctx.beginPath();
    ctx.moveTo(rx - 12, rb);
    ctx.lineTo(rx - 5, 368);
    ctx.lineTo(rx + 5, 368);
    ctx.lineTo(rx + 12, rb);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(rx - 12, rb);
    ctx.lineTo(rx - 5, 368);
    ctx.moveTo(rx + 12, rb);
    ctx.lineTo(rx + 5, 368);
    ctx.stroke();

    // Rubber corrosion warning cracks if MnO4- / H+ enters
    if (showRubberCorr) {
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rx - 18, rt + 20);
      ctx.lineTo(rx - 9, rt + 30);
      ctx.lineTo(rx - 16, rt + 38);
      ctx.moveTo(rx + 18, rt + 56);
      ctx.lineTo(rx + 9, rt + 66);
      ctx.lineTo(rx + 17, rt + 76);
      ctx.stroke();
      ov.tex(rx - 58, rt + 18, "MnO4_m", { size: 15, color: PAL.violet, pill: true, pillBorder: PAL.violet });
      ov.html(rx, rb + 84, `<span style="color:${PAL.crimson}">强氧化剂 / 酸会腐蚀老化橡胶管！</span>`, {
        size: 13.5,
        bold: true,
        pill: true,
        pillBorder: PAL.crimson,
      });
    }
    ctx.restore();

    // Top titles & component callouts
    ov.html(lx, 36, "酸式滴定管 · 玻璃活塞", { size: 16, bold: true, color: PAL.blue, pill: true, pillBorder: PAL.blue });
    ov.html(rx, 36, "碱式滴定管 · 橡胶管+玻璃珠", { size: 16, bold: true, color: PAL.emerald, pill: true, pillBorder: PAL.emerald });
    ov.html(lx, 444, `<span style="color:${PAL.blue}">✓ 酸、强氧化剂</span> &nbsp;|&nbsp; <span style="color:${PAL.crimson}">✗ 忌碱液</span>`, {
      size: 13.5,
      bold: true,
      pill: true,
    });
    ov.html(rx, 444, `<span style="color:${PAL.emerald}">✓ 碱液</span> &nbsp;|&nbsp; <span style="color:${PAL.crimson}">✗ 忌酸与强氧化剂</span>`, {
      size: 13.5,
      bold: true,
      pill: true,
    });
  }

  // =========================================================================
  // BEAT 04: PREP - CHECK LEAK, WASH, RINSE (608 x 496)
  // =========================================================================
  function renderPrepRinse(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    // Top 5-step progress ribbon
    const steps = ["1. 检漏", "2. 水洗", "3. 润洗", "4. 装液", "5. 排泡调零"];
    const activeIdx = p < 0.36 ? 0 : p < 0.50 ? 1 : p < 0.76 ? 2 : 3;
    const sw = 104, gap = 10, sx0 = 26, sy0 = 22;
    steps.forEach((lbl, i) => {
      const x = sx0 + i * (sw + gap);
      const isAct = i === activeIdx;
      const isDone = i < activeIdx;
      drawRoundedRect(ctx, x, sy0, sw, 34, 8);
      ctx.fillStyle = isAct ? PAL.blue : isDone ? PAL.emeraldTint : "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = isAct ? PAL.blue : isDone ? PAL.emerald : "#D6CEC0";
      ctx.lineWidth = isAct ? 2 : 1.2;
      ctx.stroke();
      ov.html(x + sw / 2, sy0 + 17, lbl, {
        size: 13.5,
        bold: true,
        color: isAct ? "#FFFFFF" : isDone ? PAL.emerald : PAL.inkSub,
      });
    });

    if (p < 0.36) {
      // STAGE 1: LEAK CHECK + 180° rotation
      const st = segP(p, 0, 0.36);
      const bx = 220;
      drawBurette(ctx, bx, 86, 225, {
        kind: "acid",
        width: 24,
        fillFrac: 0.45,
        liquidColor: "rgba(59, 130, 214, 0.30)",
        valveOpen: 0,
        tipHeight: 54,
        highlight: true,
      });
      // Rotating 180 deg circular arrow around stopcock
      const cy = 330;
      const arcEnd = -Math.PI * 0.6 + ease(segP(st, 0.25, 0.85)) * Math.PI;
      ctx.strokeStyle = PAL.gold;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(bx, cy, 38, -Math.PI * 0.6, arcEnd);
      ctx.stroke();

      // Magnified check badge on right
      drawRoundedRect(ctx, 326, 152, 244, 210, 12);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 2;
      ctx.stroke();
      ov.html(448, 198, `<span style="color:${PAL.blue}">酸式活塞检漏要点</span>`, { size: 16, bold: true });
      ov.html(448, 250, `直立静置观察是否渗漏<br>再将活塞旋转 ${diagSvg("deg_180")} 复检！`, {
        size: 15,
        color: PAL.ink,
      });
      ov.html(448, 316, `<span style="color:${PAL.emerald}">✓ 无渗漏 · 涂凡士林润滑</span>`, {
        size: 14,
        bold: true,
        pill: true,
        pillBg: PAL.emeraldTint,
        pillBorder: PAL.emerald,
      });
    } else if (p < 0.72) {
      // STAGE 2: TILT & ROTATE RINSE + DRAIN FROM TIP
      const st = segP(p, 0.36, 0.72);
      const tiltPhase = st < 0.65 ? Math.sin(ease(st / 0.65) * Math.PI) : 0;
      const angle = -tiltPhase * 1.05; // tilts ~60 deg!
      const pivotX = 285, pivotY = 265;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(angle);
      drawBurette(ctx, 0, -160, 210, {
        kind: "acid",
        width: 24,
        fillFrac: 0.22 + 0.12 * Math.sin(st * 16),
        liquidColor: "rgba(26, 88, 158, 0.42)",
        valveOpen: st >= 0.68 ? 1 : 0,
        tipHeight: 48,
        highlight: true,
      });
      // Shimmering rinse film along inner wall
      ctx.fillStyle = "rgba(59, 130, 214, 0.22)";
      ctx.fillRect(-10, -145, 20, 190);
      ctx.restore();

      // Waste beaker beneath when draining
      if (st >= 0.62) {
        const bx = pivotX, by = 432;
        ctx.strokeStyle = PAL.glassStroke;
        ctx.lineWidth = 2;
        ctx.fillStyle = "rgba(26, 88, 158, 0.18)";
        ctx.fillRect(bx - 34, by - 26, 68, 26);
        ctx.beginPath();
        ctx.moveTo(bx - 36, by - 56);
        ctx.lineTo(bx - 36, by);
        ctx.lineTo(bx + 36, by);
        ctx.lineTo(bx + 36, by - 56);
        ctx.stroke();
        // Draining stream
        ctx.strokeStyle = PAL.blueLight;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(bx, pivotY + 98);
        ctx.lineTo(bx, by - 24);
        ctx.stroke();
        ov.html(bx + 98, by - 26, `<span style="color:${PAL.blue}">润洗液从下口放出！</span>`, {
          size: 14,
          bold: true,
          pill: true,
          pillBorder: PAL.blue,
        });
      }

      ov.html(
        304,
        92,
        st < 0.62
          ? `<span style="color:${PAL.blue}">倾斜转动润洗内壁（3–5 mL，重复 2–3 次）</span>`
          : `<span style="color:${PAL.emerald}">从尖嘴放出润洗液，同时润洗下端尖嘴</span>`,
        { size: 15, bold: true, pill: true, pillBorder: PAL.blue }
      );
    } else {
      // STAGE 3: BURETTE MUST RINSE vs CONICAL FLASK NEVER RINSE
      // Left card: Burette YES
      drawRoundedRect(ctx, 28, 86, 264, 372, 12);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      drawBurette(ctx, 160, 134, 168, {
        kind: "acid",
        width: 20,
        fillFrac: 0.72,
        liquidColor: "rgba(18, 134, 92, 0.26)",
        tipHeight: 38,
        highlight: true,
      });
      ov.html(160, 110, `<span style="color:${PAL.emerald}">✓ 滴定管：必须润洗</span>`, { size: 16, bold: true });
      ov.html(160, 396, `不润洗 → ${diagSvg("c_std")} 被稀释<br>${diagSvg("v_std")} 偏大 → <span style="color:${PAL.crimson}">${diagSvg("c_unk")} 偏高</span>`, {
        size: 14,
        pill: true,
        pillBg: PAL.emeraldTint,
        pillBorder: PAL.emerald,
      });

      // Right card: Conical Flask NO!
      drawRoundedRect(ctx, 316, 86, 264, 372, 12);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      drawConicalFlask(ctx, 448, 326, 1.05, {
        liquidFill: "rgba(59, 130, 214, 0.24)",
        liquidLevel: 0.36,
        whiteTile: true,
        highlightStroke: PAL.crimson,
      });
      // Water droplets inside flask wall (harmless!)
      ctx.fillStyle = PAL.blueLight;
      [[422, 272], [470, 280], [435, 254]].forEach(([dx, dy]) => {
        ctx.beginPath();
        ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });

      ov.html(448, 110, `<span style="color:${PAL.crimson}">✗ 锥形瓶：严禁润洗</span>`, { size: 16, bold: true });
      ov.html(448, 396, `留有少量蒸馏水：<span style="color:${PAL.emerald}">${diagSvg("n_unk")} 不变</span><br>若用待测液润洗 → <span style="color:${PAL.crimson}">${diagSvg("c_unk")} 偏高</span>`, {
        size: 14,
        pill: true,
        pillBg: PAL.crimsonTint,
        pillBorder: PAL.crimson,
      });
    }
  }

  // =========================================================================
  // BEAT 05: EXPEL BUBBLES & HAND OPERATION (608 x 496)
  // =========================================================================
  function renderBubblesAndOperation(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    if (p < 0.50) {
      // STAGE 1: ALKALI BURETTE UPWARD-BENT BUBBLE EXPULSION PHYSICS
      const st = segP(p, 0, 0.50);
      const bend = ease(segP(st, 0.08, 0.42)); // smoothly bends upward ~55 deg
      const squeeze = ease(segP(st, 0.36, 0.60));
      const bubbleFly = ease(segP(st, 0.48, 0.92));

      // Main upper vertical glass body
      const bx = 186;
      ctx.fillStyle = "rgba(18, 134, 92, 0.22)";
      ctx.fillRect(bx - 18, 56, 36, 152);
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(bx - 18, 56);
      ctx.lineTo(bx - 18, 208);
      ctx.lineTo(bx - 11, 224);
      ctx.moveTo(bx + 18, 56);
      ctx.lineTo(bx + 18, 208);
      ctx.lineTo(bx + 11, 224);
      ctx.stroke();

      // Flexible rubber tube bending upward to the right!
      const tipAngle = lerp(Math.PI / 2, -0.58, bend); // from straight down to ~33° above horizontal!
      const cpX = bx + lerp(0, 18, bend);
      const cpY = 224 + lerp(55, 118, bend);
      const endX = bx + lerp(0, 128, bend);
      const endY = 224 + lerp(108, 52, bend);

      ctx.save();
      ctx.lineCap = "round";
      // Outer rubber curve
      ctx.strokeStyle = PAL.rubberDark;
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(bx, 226);
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
      ctx.stroke();

      ctx.strokeStyle = PAL.rubber;
      ctx.lineWidth = 25;
      ctx.beginPath();
      ctx.moveTo(bx, 226);
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
      ctx.stroke();

      // Inner liquid flow channel opening around glass bead when squeezed!
      ctx.strokeStyle = "rgba(18, 134, 92, 0.55)";
      ctx.lineWidth = lerp(8, 14, squeeze);
      ctx.beginPath();
      ctx.moveTo(bx, 226);
      ctx.quadraticCurveTo(cpX, cpY, endX, endY);
      ctx.stroke();

      // Glass bead positioned along the curve (t=0.45)
      const bt = 0.45;
      const beadX = (1 - bt) * (1 - bt) * bx + 2 * (1 - bt) * bt * cpX + bt * bt * endX;
      const beadY = (1 - bt) * (1 - bt) * 226 + 2 * (1 - bt) * bt * cpY + bt * bt * endY;
      ctx.fillStyle = "#EFF6FF";
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(beadX - squeeze * 3, beadY + squeeze * 3, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Pinch pressure arrows slightly ABOVE the bead (closer to tip)
      if (squeeze > 0.1) {
        const px = beadX + 20 * bend;
        const py = beadY - 12 * bend;
        drawArrow(ctx, px - 22, py - 34, px - 4, py - 14, PAL.gold, 2.6, 8);
        drawArrow(ctx, px + 28, py + 24, px + 10, py + 8, PAL.gold, 2.6, 8);
      }

      // Glass tip extending along tipAngle
      const tipLen = 78;
      const tx2 = endX + Math.cos(tipAngle) * tipLen;
      const ty2 = endY + Math.sin(tipAngle) * tipLen;
      const nx = -Math.sin(tipAngle);
      const ny = Math.cos(tipAngle);

      ctx.fillStyle = "rgba(18, 134, 92, 0.28)";
      ctx.beginPath();
      ctx.moveTo(endX + nx * 10, endY + ny * 10);
      ctx.lineTo(tx2 + nx * 4, ty2 + ny * 4);
      ctx.lineTo(tx2 - nx * 4, ty2 - ny * 4);
      ctx.lineTo(endX - nx * 10, endY - ny * 10);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(endX + nx * 10, endY + ny * 10);
      ctx.lineTo(tx2 + nx * 4, ty2 + ny * 4);
      ctx.moveTo(endX - nx * 10, endY - ny * 10);
      ctx.lineTo(tx2 - nx * 4, ty2 - ny * 4);
      ctx.stroke();

      // Expelled air bubble jetting upward out of the raised tip!
      const bubDist = lerp(24, tipLen + 56, bubbleFly);
      const bubX = endX + Math.cos(tipAngle) * bubDist;
      const bubY = endY + Math.sin(tipAngle) * bubDist;
      ctx.fillStyle = "#FFFFFF";
      ctx.strokeStyle = bubbleFly > 0.65 ? PAL.emerald : PAL.crimson;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bubX, bubY, lerp(7, 5.5, bubbleFly), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Liquid jet arcs into waste beaker on right
      if (bubbleFly > 0.15) {
        ctx.strokeStyle = "rgba(18, 134, 92, 0.65)";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(tx2, ty2);
        ctx.quadraticCurveTo(tx2 + 48, ty2 - 26, tx2 + 86, ty2 + 125);
        ctx.stroke();
      }
      ctx.restore();

      // Waste beaker catching jet
      const wbx = 472, wby = 418;
      ctx.fillStyle = "rgba(18, 134, 92, 0.16)";
      ctx.fillRect(wbx - 40, wby - 32, 80, 32);
      ctx.strokeStyle = PAL.glassStroke;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(wbx - 42, wby - 72);
      ctx.lineTo(wbx - 42, wby);
      ctx.lineTo(wbx + 42, wby);
      ctx.lineTo(wbx + 42, wby - 72);
      ctx.stroke();

      ov.html(304, 34, "碱式滴定管 · 排气泡核心动画", {
        size: 16,
        bold: true,
        color: PAL.emerald,
        pill: true,
        pillBorder: PAL.emerald,
      });
      ov.html(
        396,
        118,
        `尖嘴向上弯 ${diagSvg("deg_45")}<br>轻挤玻璃珠<b>稍上方</b>橡胶管`,
        { size: 14, bold: true, color: PAL.gold, pill: true, pillBorder: PAL.gold }
      );
      ov.html(
        186,
        444,
        bubbleFly > 0.65
          ? `<span style="color:${PAL.emerald}">✓ 气泡随液流向上冲出，尖嘴充满液体！</span>`
          : `<span style="color:${PAL.blue}">酸式管：快速打开活塞大流量冲出气泡</span>`,
        { size: 13.5, bold: true, pill: true }
      );
    } else {
      // STAGE 2: STANDARD TWO-HAND TITRATION + HALF-DROP TECHNIQUE
      const st = segP(p, 0.50, 1.0);
      const bx = 260;
      const baseY = 436;
      const nearEnd = st > 0.55;

      // Burette
      const tip = drawBurette(ctx, bx, 46, 174, {
        kind: "acid",
        width: 21,
        fillFrac: lerp(0.75, 0.42, st),
        liquidColor: "rgba(26, 88, 158, 0.26)",
        valveOpen: nearEnd ? 0.35 : 0.85,
        tipHeight: 46,
        highlight: true,
      });

      // Left-hand grip schematic indicator (wraps around burette)
      ctx.strokeStyle = PAL.blue;
      ctx.fillStyle = PAL.blueTint;
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, bx - 108, 224, 92, 42, 10);
      ctx.fill();
      ctx.stroke();
      drawArrow(ctx, bx - 16, 245, bx + 12, 245, PAL.blue, 2.2, 7);

      // Swirling conical flask
      const swirlW = st * 22;
      const sx = Math.sin(swirlW) * 14;
      const syTilt = Math.cos(swirlW) * 4.5;
      const flaskFill = st > 0.84 ? "#FBCFE8" : "rgba(228, 242, 253, 0.64)";
      const plume = st > 0.84 ? 0 : Math.abs(Math.sin(swirlW * 0.5)) * 0.6;
      const fl = drawConicalFlask(ctx, bx + sx, baseY - 10, 1.05, {
        liquidFill: flaskFill,
        liquidLevel: 0.44,
        swirlTilt: syTilt,
        pinkPlume: plume,
        whiteTile: true,
        highlightStroke: st > 0.84 ? PAL.pink : PAL.emerald,
      });

      // Circular swirl orbit arrow below flask
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(bx, baseY + 12, 68, 13, 0, 0.2, Math.PI * 1.65);
      ctx.stroke();

      // Droplet or half-drop
      if (!nearEnd) {
        const dc = (st * 14) % 1;
        drawDroplet(ctx, bx, lerp(tip.tipY + 2, fl.liqY, dc), 4, PAL.blue);
      } else {
        // Hanging half-drop + wash bottle water stream rinsing inner flask wall
        drawDroplet(ctx, bx, tip.tipY + 4, 3.6, PAL.pink);
        const jetP = clamp((st - 0.62) / 0.25, 0, 1);
        if (jetP > 0.05) {
          ctx.strokeStyle = "rgba(59, 130, 214, 0.72)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([4, 3]);
          ctx.beginPath();
          ctx.moveTo(bx + 115, 214);
          ctx.quadraticCurveTo(bx + 56, 224, bx + 14, tip.tipY + 28);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Eye watching the FLASK (not the burette!)
      const eyeX = 486, eyeY = 304;
      drawEye(ctx, eyeX, eyeY, Math.atan2(fl.liqY - eyeY, bx - eyeX), PAL.emerald);
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(eyeX - 22, eyeY + 8);
      ctx.lineTo(bx + 36, fl.liqY + 14);
      ctx.stroke();
      ctx.setLineDash([]);

      ov.html(bx - 62, 245, `<span style="color:${PAL.blue}">左手控管</span>`, { size: 13.5, bold: true });
      ov.html(bx - 118, 368, `<span style="color:${PAL.emerald}">右手圆周摇瓶</span>`, {
        size: 13.5,
        bold: true,
        pill: true,
        pillBorder: PAL.emerald,
      });
      ov.html(eyeX, eyeY - 30, `<span style="color:${PAL.emerald}">眼盯锥形瓶颜色！</span>`, {
        size: 14,
        bold: true,
        pill: true,
        pillBorder: PAL.emerald,
      });
      if (nearEnd) {
        ov.html(456, 152, `<span style="color:${PAL.pink}">临近终点：逐滴 / 半滴</span><br>半滴靠瓶壁 + 洗瓶水冲下`, {
          size: 13.5,
          bold: true,
          pill: true,
          pillBorder: PAL.pink,
        });
      }
    }
  }

  // =========================================================================
  // BEAT 06: READING MENISCUS & PARALLAX OPTICAL RAYS (608 x 496)
  // =========================================================================
  function renderMeniscusParallax(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    // Magnified graduated burette on center-right (17.00 to 20.00 mL)
    // Scale is engraved on the FRONT wall (left wall facing the eye, xFront = bx - bw/2)!
    const bx = 408;
    const bw = 96;
    const xFront = bx - bw / 2;
    const xRear = bx + bw / 2;
    const topY = 78, botY = 434;
    const valToY = (v) => lerp(topY + 22, botY - 22, (v - 17.0) / 3.0);
    const trueVal = 18.40;
    const menY = valToY(trueVal);

    // Liquid column below meniscus (concave)
    ctx.fillStyle = "rgba(26, 88, 158, 0.22)";
    ctx.beginPath();
    ctx.moveTo(xFront + 2, menY - 12);
    ctx.quadraticCurveTo(bx, menY + 12, xRear - 2, menY - 12);
    ctx.lineTo(xRear - 2, botY);
    ctx.lineTo(xFront + 2, botY);
    ctx.closePath();
    ctx.fill();

    // Meniscus curve (bold sapphire bottom)
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(xFront + 3, menY - 12);
    ctx.quadraticCurveTo(bx, menY + 12, xRear - 3, menY - 12);
    ctx.stroke();

    // Lowest point dot of concave meniscus
    ctx.fillStyle = PAL.emerald;
    ctx.beginPath();
    ctx.arc(bx, menY, 5, 0, Math.PI * 2);
    ctx.fill();

    // Glass walls (front engraved scale wall slightly bolder)
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(xFront, topY);
    ctx.lineTo(xFront, botY);
    ctx.moveTo(xRear, topY);
    ctx.lineTo(xRear, botY);
    ctx.stroke();

    // Specular glass highlight on rear side
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(xRear - 12, topY + 6);
    ctx.lineTo(xRear - 12, botY - 6);
    ctx.stroke();

    // Fine 0.1 mL graduations on FRONT wall facing the eye (17.0 top -> 20.0 bottom!)
    ctx.fillStyle = PAL.ink;
    ctx.font = "700 13px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 30; i++) {
      const v = 17.0 + i * 0.1;
      const y = valToY(v);
      const isInt = i % 10 === 0;
      const isHalf = i % 5 === 0 && !isInt;
      ctx.strokeStyle = isInt ? PAL.ink : PAL.inkSub;
      ctx.lineWidth = isInt ? 2.2 : isHalf ? 1.5 : 1.0;
      const tickLen = isInt ? 32 : isHalf ? 22 : 13;
      ctx.beginPath();
      ctx.moveTo(xFront, y);
      ctx.lineTo(xFront + tickLen, y);
      ctx.stroke();
      if (isInt) {
        ctx.fillText(v.toFixed(0) + " mL", xRear + 12, y);
      }
    }

    // Animated eye gliding: Level (0..0.35) -> High/俯视 (0.35..0.68) -> Low/仰视 (0.68..1.0)
    const eyeX = 104;
    let eyeY, modeLabel, modeColor;
    if (p < 0.35) {
      eyeY = menY;
      modeLabel = "平视 · 读数准确 ✓";
      modeColor = PAL.emerald;
    } else if (p < 0.68) {
      const t = ease(segP(p, 0.35, 0.48));
      eyeY = lerp(menY, menY - 124, t);
      modeLabel = "俯视 · 读数偏小 ↓";
      modeColor = PAL.crimson;
    } else {
      const t = ease(segP(p, 0.68, 0.80));
      eyeY = lerp(menY - 124, menY + 126, t);
      modeLabel = "仰视 · 读数偏大 ↑";
      modeColor = PAL.crimson;
    }

    // TRUE FRONT-WALL OPTICS: ray from Eye (eyeX, eyeY) to Meniscus Bottom (bx, menY)
    // intersects the front engraved scale wall at xFront (between eyeX and bx)!
    // High eye (俯视, eyeY < menY) => hitY < menY => SMALLER reading (e.g. 18.12 mL)!
    // Low eye  (仰视, eyeY > menY) => hitY > menY => LARGER  reading (e.g. 18.68 mL)!
    const fracFront = (xFront - eyeX) / (bx - eyeX);
    const hitY = eyeY + (menY - eyeY) * fracFront;
    const apparentVal = 17.0 + ((hitY - (topY + 22)) / (botY - 22 - (topY + 22))) * 3.0;

    // Draw optical ray from eye -> front scale intersection -> meniscus lowest point
    ctx.strokeStyle = modeColor;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(eyeX + 20, eyeY);
    ctx.lineTo(bx, menY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Horizontal reference guide at true 18.40 on front wall & apparent hitY on front wall
    ctx.strokeStyle = "rgba(18, 134, 92, 0.45)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(xFront - 18, menY);
    ctx.lineTo(xRear + 6, menY);
    ctx.stroke();

    // Hit point marker on FRONT engraved scale wall
    ctx.fillStyle = modeColor;
    ctx.beginPath();
    ctx.arc(xFront, hitY, 6.0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Error delta bracket right beside front scale wall when parallax != 0
    if (Math.abs(hitY - menY) > 4) {
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(xFront - 12, menY);
      ctx.lineTo(xFront - 22, menY);
      ctx.lineTo(xFront - 22, hitY);
      ctx.lineTo(xFront - 12, hitY);
      ctx.stroke();
    }

    // Draw eye
    drawEye(ctx, eyeX, eyeY, Math.atan2(menY - eyeY, bx - eyeX), modeColor);

    // Direction banner showing "上小 ↓ 下大" cleanly on the far right
    drawArrow(ctx, xRear + 66, topY + 22, xRear + 66, botY - 22, PAL.blue, 2.2, 8);
    ov.html(xRear + 66, topY + 8, `<span style="color:${PAL.blue}">上小</span>`, { size: 12.5, bold: true });
    ov.html(xRear + 66, botY - 4, `<span style="color:${PAL.blue}">下大</span>`, { size: 12.5, bold: true });
    ov.html(xFront, topY - 12, `<span style="color:${PAL.inkSub}">前壁刻度线</span>`, { size: 12, bold: true });

    // Live readout header card
    ov.html(
      304,
      30,
      `表观读数：<b style="color:${modeColor};font-size:18px">${apparentVal.toFixed(2)} mL</b> &nbsp;(真实 18.40 mL)`,
      { size: 14.5, pill: true, pillBorder: modeColor }
    );
    const pillOffsetY = eyeY < 160 ? 38 : eyeY > 330 ? -38 : 38;
    ov.html(eyeX + 6, eyeY + pillOffsetY, `<span style="color:${modeColor}">${modeLabel}</span>`, {
      size: 14,
      bold: true,
      pill: true,
      pillBorder: modeColor,
    });
    ov.html(304, 468, `凹液面最低处相切 · 必须估读至 ${diagSvg("prec_001")}`, {
      size: 13.5,
      bold: true,
      color: PAL.inkSub,
      pill: true,
    });
  }

  // =========================================================================
  // BEAT 07: READING ERROR ANALYSIS (608 x 496)
  // =========================================================================
  function renderErrorAnalysis(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    // 4 phases: Baseline (0..0.22), Case1 初俯终仰 (0.22..0.50), Case2 初仰终俯 (0.50..0.76), Case3 气泡消失 (0.76..1.0)
    const phase = p < 0.22 ? 0 : p < 0.50 ? 1 : p < 0.76 ? 2 : 3;

    const cfg = [
      {
        title: "标准基准：前后均平视",
        v1True: 0.50, v1App: 0.50, eye1: 0,
        v2True: 20.50, v2App: 20.50, eye2: 0,
        bubble1: false,
        verdict: "准确 (=)", vColor: PAL.emerald, meter: 0.0,
      },
      {
        title: "情况一：初俯视 · 终仰视",
        v1True: 0.50, v1App: 0.20, eye1: -1,
        v2True: 20.50, v2App: 20.85, eye2: 1,
        bubble1: false,
        verdict: "偏高 (↑)", vColor: PAL.crimson, meter: 0.85,
      },
      {
        title: "情况二：初仰视 · 终俯视",
        v1True: 0.50, v1App: 0.85, eye1: 1,
        v2True: 20.50, v2App: 20.15, eye2: -1,
        bubble1: false,
        verdict: "偏低 (↓)", vColor: PAL.blue, meter: -0.85,
      },
      {
        title: "情况三：初有气泡 · 终消失",
        v1True: 0.50, v1App: 0.50, eye1: 0,
        v2True: 21.10, v2App: 21.10, eye2: 0,
        bubble1: true,
        verdict: "偏高 (↑)", vColor: PAL.crimson, meter: 0.78,
      },
    ][phase];

    const dvApp = cfg.v2App - cfg.v1App;

    // Two burettes side-by-side: Before (x=185) and After (x=425)
    const x1 = 185, x2 = 425;
    drawBurette(ctx, x1, 86, 210, {
      kind: "acid",
      width: 24,
      fillFrac: 0.90,
      liquidColor: "rgba(26, 88, 158, 0.26)",
      tipHeight: 46,
      highlight: true,
      hasBubble: cfg.bubble1,
    });
    drawBurette(ctx, x2, 86, 210, {
      kind: "acid",
      width: 24,
      fillFrac: phase === 3 ? 0.36 : 0.42,
      liquidColor: "rgba(26, 88, 158, 0.26)",
      tipHeight: 46,
      highlight: true,
      hasBubble: false,
    });

    // Eye sightlines for V_init and V_final
    const y1Men = 121;
    const y2Men = phase === 3 ? 216 : 204;
    if (phase !== 3) {
      const e1Y = y1Men + cfg.eye1 * 42;
      const e2Y = y2Men + cfg.eye2 * 42;
      const c1 = cfg.eye1 === 0 ? PAL.emerald : PAL.crimson;
      const c2 = cfg.eye2 === 0 ? PAL.emerald : PAL.crimson;
      drawEye(ctx, x1 - 74, e1Y, Math.atan2(y1Men - e1Y, 74), c1);
      ctx.strokeStyle = c1;
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x1 - 54, e1Y);
      ctx.lineTo(x1, y1Men);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c1;
      ctx.beginPath();
      ctx.arc(x1 - 12, e1Y + (y1Men - e1Y) * ((74 - 12) / 74), 3.8, 0, Math.PI * 2);
      ctx.fill();

      drawEye(ctx, x2 - 74, e2Y, Math.atan2(y2Men - e2Y, 74), c2);
      ctx.strokeStyle = c2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x2 - 54, e2Y);
      ctx.lineTo(x2, y2Men);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = c2;
      ctx.beginPath();
      ctx.arc(x2 - 12, e2Y + (y2Men - e2Y) * ((74 - 12) / 74), 3.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Highlight bubble in tip 1 vs empty tip 2
      ctx.strokeStyle = PAL.crimson;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(x1, 332, 22, 0, Math.PI * 2);
      ctx.stroke();
      ov.html(x1 - 76, 332, `<span style="color:${PAL.crimson}">尖嘴气泡!</span>`, {
        size: 13,
        bold: true,
        pill: true,
        pillBorder: PAL.crimson,
      });
      ov.html(x2 + 78, 332, `<span style="color:${PAL.emerald}">气泡消失</span>`, {
        size: 13,
        bold: true,
        pill: true,
        pillBorder: PAL.emerald,
      });
    }

    // Bottom Result Meter Card
    drawRoundedRect(ctx, 36, 366, 536, 108, 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = cfg.vColor;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Scale bar: 偏低 (-1) <-- 准确 (0) --> 偏高 (+1)
    const barX = 104, barY = 436, barW = 400;
    const barGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
    barGrad.addColorStop(0, PAL.blue);
    barGrad.addColorStop(0.5, PAL.emerald);
    barGrad.addColorStop(1, PAL.crimson);
    ctx.strokeStyle = barGrad;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(barX, barY);
    ctx.lineTo(barX + barW, barY);
    ctx.stroke();

    const needleX = barX + barW * (0.5 + cfg.meter * 0.42);
    ctx.fillStyle = cfg.vColor;
    ctx.beginPath();
    ctx.arc(needleX, barY, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ov.html(304, 34, `<span style="color:${cfg.vColor}">${cfg.title}</span>`, {
      size: 16,
      bold: true,
      pill: true,
      pillBorder: cfg.vColor,
    });
    ov.html(x1, 68, `${diagSvg("v_init")} = <b>${cfg.v1App.toFixed(2)} mL</b>`, { size: 13.5, color: PAL.ink });
    ov.html(x2, 68, `${diagSvg("v_final")} = <b>${cfg.v2App.toFixed(2)} mL</b>`, { size: 13.5, color: PAL.ink });

    ov.html(
      304,
      394,
      `${diagSvg("v_std")} = <b>${dvApp.toFixed(2)} mL</b> (真值 20.00) &nbsp;⟹&nbsp; <span style="color:${cfg.vColor}"><b>${diagSvg("c_unk")} ${cfg.verdict}</b></span>`,
      { size: 15, bold: true }
    );
    ov.html(barX - 28, barY, "偏低", { size: 12.5, bold: true, color: PAL.blue });
    ov.html(barX + barW + 28, barY, "偏高", { size: 12.5, bold: true, color: PAL.crimson });
  }

  // =========================================================================
  // BEAT 08: REAL-TIME pH JUMP CURVE (608 x 496)
  // =========================================================================
  function renderPhJumpCurve(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const gx0 = 76, gy0 = 64, gw = 488, gh = 356;
    drawRoundedRect(ctx, gx0 - 24, gy0 - 24, gw + 44, gh + 68, 12);
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(210,200,184,0.9)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const toX = (v) => gx0 + (v / 40) * gw;
    const toY = (ph) => gy0 + gh - (ph / 14) * gh;

    // Curve progress: slow down sharply across 19.98 -> 20.02!
    let V;
    if (p < 0.40) V = lerp(0, 19.98, ease(p / 0.40));
    else if (p < 0.68) V = lerp(19.98, 20.02, ease((p - 0.40) / 0.28));
    else V = lerp(20.02, 40.0, ease((p - 0.68) / 0.32));
    const curPH = phStrongBaseStrongAcid(V);

    // Emerald pH jump band (4.30 -> 9.70)
    const jumpA = ease(segP(p, 0.38, 0.56));
    if (jumpA > 0.01) {
      ctx.fillStyle = `rgba(18, 134, 92, ${(0.15 * jumpA).toFixed(3)})`;
      ctx.fillRect(gx0, toY(9.7), gw, toY(4.3) - toY(9.7));
    }

    // Preview indicator bands near end (p > 0.76)
    const bandA = ease(segP(p, 0.76, 0.90));
    if (bandA > 0.01) {
      ctx.fillStyle = `rgba(217, 59, 107, ${(0.18 * bandA).toFixed(3)})`;
      ctx.fillRect(gx0, toY(10.0), gw, toY(8.2) - toY(10.0));
      ctx.fillStyle = `rgba(245, 158, 11, ${(0.20 * bandA).toFixed(3)})`;
      ctx.fillRect(gx0, toY(4.4), gw, toY(3.1) - toY(4.4));
    }

    // Grid
    ctx.strokeStyle = "rgba(180,172,158,0.34)";
    ctx.lineWidth = 1;
    for (let ph = 2; ph <= 14; ph += 2) {
      ctx.beginPath();
      ctx.moveTo(gx0, toY(ph));
      ctx.lineTo(gx0 + gw, toY(ph));
      ctx.stroke();
    }
    for (let v = 10; v <= 40; v += 10) {
      ctx.beginPath();
      ctx.moveTo(toX(v), gy0);
      ctx.lineTo(toX(v), gy0 + gh);
      ctx.stroke();
    }
    // Axes
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - 6);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw + 8, gy0 + gh);
    ctx.stroke();

    // Ticks
    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11.5px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let ph = 0; ph <= 14; ph += 2) ctx.fillText(String(ph), gx0 - 8, toY(ph));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = 0; v <= 40; v += 10) ctx.fillText(String(v), toX(v), gy0 + gh + 6);

    // Key dashed lines at V=20 and pH=4.3, 7.0, 9.7
    if (jumpA > 0.05) {
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      [4.3, 7.0, 9.7].forEach((ph) => {
        ctx.beginPath();
        ctx.moveTo(gx0, toY(ph));
        ctx.lineTo(toX(20), toY(ph));
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.moveTo(toX(20), toY(9.7));
      ctx.lineTo(toX(20), gy0 + gh);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Active traced curve
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    const steps = 420;
    for (let i = 0; i <= steps; i++) {
      const v = (i / steps) * V;
      const y = toY(phStrongBaseStrongAcid(v));
      if (i === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    // Active point
    ctx.fillStyle = curPH > 8.2 ? PAL.pink : PAL.blue;
    ctx.beginPath();
    ctx.arc(toX(V), toY(curPH), 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inset miniature conical flask in bottom-right corner
    drawConicalFlask(ctx, gx0 + gw - 74, gy0 + gh - 22, 0.72, {
      liquidFill: indicatorColor("ph", curPH),
      liquidLevel: 0.46,
      whiteTile: true,
    });

    ov.tex(gx0 - 4, gy0 - 15, "pH", { size: 15, color: PAL.ink });
    ov.tex(gx0 + gw - 36, gy0 + gh + 28, "vol_axis", { size: 14, color: PAL.inkSub, align: "right" });
    ov.html(
      gx0 + 148,
      gy0 + 24,
      `V = <b>${V.toFixed(2)} mL</b> &nbsp;|&nbsp; <span style="color:${curPH > 8.2 ? PAL.pink : PAL.blue}">pH = <b>${curPH.toFixed(2)}</b></span>`,
      { size: 15, pill: true, pillBorder: curPH > 8.2 ? PAL.pink : PAL.blue }
    );
    if (jumpA > 0.2) {
      ov.html(
        toX(31),
        toY(7.0),
        `<span style="color:${PAL.emerald}">pH 突跃 (4.30 → 9.70)</span><br>仅差 ${diagSvg("half_drop")} (半滴)!`,
        { size: 13.5, bold: true, pill: true, pillBorder: PAL.emerald, alpha: jumpA }
      );
    }
    if (bandA > 0.2) {
      ov.html(toX(9), toY(9.1), `<span style="color:${PAL.pink}">酚酞 8.2–10.0</span>`, {
        size: 12.5,
        bold: true,
        alpha: bandA,
      });
      ov.html(toX(9), toY(3.75), `<span style="color:${PAL.gold}">甲基橙 3.1–4.4</span>`, {
        size: 12.5,
        bold: true,
        alpha: bandA,
      });
    }
  }

  // =========================================================================
  // BEAT 09: INDICATORS & COLOR TRANSITION SPECTRUM (608 x 496)
  // =========================================================================
  function renderIndicatorSpectrum(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const sx = 98, sw = 472;
    const phToX = (ph) => sx + (ph / 14) * sw;

    // Sweeping pH probe across 1 -> 13, then locking at 8.6 (pale pink endpoint) during final segment
    const livePH = p < 0.78 ? lerp(1.0, 12.8, ease(p / 0.78)) : lerp(12.8, 8.7, ease((p - 0.78) / 0.12));

    // Top pH ruler (y = 58)
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sx, 60);
    ctx.lineTo(sx + sw, 60);
    ctx.stroke();
    ctx.fillStyle = PAL.inkSub;
    ctx.font = "700 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    for (let ph = 0; ph <= 14; ph += 1) {
      const x = phToX(ph);
      ctx.beginPath();
      ctx.moveTo(x, 60);
      ctx.lineTo(x, ph % 2 === 0 ? 50 : 55);
      ctx.stroke();
      if (ph % 2 === 0) ctx.fillText(String(ph), x, 47);
    }

    // 3 Indicator Color Bars
    const bars = [
      {
        kind: "mo", name: "甲基橙", range: "3.1–4.4", y: 84, a: 3.1, b: 4.4,
        stops: [[0, "#DC2626"], [3.1 / 14, "#DC2626"], [3.75 / 14, "#F59E0B"], [4.4 / 14, "#EAB308"], [1, "#EAB308"]],
        focus: p < 0.28,
        forbidden: false,
      },
      {
        kind: "ph", name: "酚酞", range: "8.2–10.0", y: 158, a: 8.2, b: 10.0,
        stops: [[0, "#F1F5F9"], [8.2 / 14, "#F1F5F9"], [9.1 / 14, "#F472B6"], [10.0 / 14, "#BE185D"], [1, "#BE185D"]],
        focus: p >= 0.28 && p < 0.56,
        forbidden: false,
      },
      {
        kind: "lit", name: "石蕊", range: "5.0–8.0", y: 232, a: 5.0, b: 8.0,
        stops: [[0, "#D9383A"], [5.0 / 14, "#D9383A"], [6.5 / 14, "#7C3AED"], [8.0 / 14, "#2563EB"], [1, "#2563EB"]],
        focus: p >= 0.56 && p < 0.78,
        forbidden: p >= 0.56,
      },
    ];

    bars.forEach((bar) => {
      const bh = 38;
      const g = ctx.createLinearGradient(sx, 0, sx + sw, 0);
      bar.stops.forEach(([pos, col]) => g.addColorStop(pos, col));

      drawRoundedRect(ctx, sx, bar.y, sw, bh, 8);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = bar.focus ? PAL.ink : "rgba(148,163,184,0.7)";
      ctx.lineWidth = bar.focus ? 2.6 : 1.3;
      ctx.stroke();

      // Transition window bracket
      const xa = phToX(bar.a), xb = phToX(bar.b);
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(xa, bar.y);
      ctx.lineTo(xa, bar.y + bh);
      ctx.moveTo(xb, bar.y);
      ctx.lineTo(xb, bar.y + bh);
      ctx.stroke();

      // Numeric labels below transition boundaries
      ctx.fillStyle = PAL.ink;
      ctx.font = "700 11px 'DejaVu Sans', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      ctx.fillText(bar.a.toFixed(1), xa, bar.y + bh + 3);
      ctx.fillText(bar.b.toFixed(1), xb, bar.y + bh + 3);

      // Forbidden strikeout on litmus
      if (bar.forbidden) {
        ctx.strokeStyle = PAL.crimson;
        ctx.lineWidth = 2.6;
        ctx.setLineDash([6, 4]);
        drawRoundedRect(ctx, sx - 4, bar.y - 4, sw + 8, bh + 8, 10);
        ctx.stroke();
        ctx.setLineDash([]);
        ov.html(phToX(10.6), bar.y + bh / 2, `<span style="color:${PAL.crimson}">✗ 变色宽·滴定不用</span>`, {
          size: 12.5,
          bold: true,
          pill: true,
          pillBorder: PAL.crimson,
        });
      }

      ov.html(52, bar.y + bh / 2, `<b>${bar.name}</b>`, {
        size: 15,
        color: bar.forbidden ? PAL.crimson : PAL.ink,
      });
    });

    // Live vertical pH needle sweeping across all 3 bars
    const nx = phToX(livePH);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(nx, 56);
    ctx.lineTo(nx, 286);
    ctx.stroke();
    ctx.fillStyle = PAL.ink;
    ctx.beginPath();
    ctx.moveTo(nx - 6, 54);
    ctx.lineTo(nx + 6, 54);
    ctx.lineTo(nx, 63);
    ctx.closePath();
    ctx.fill();

    // Bottom Row: 3 Live Conical Flasks synchronized with livePH!
    const flaskConfigs = [
      { kind: "mo", x: 136, label: "甲基橙" },
      { kind: "ph", x: 304, label: "酚酞" },
      { kind: "lit", x: 472, label: "石蕊 (不用)" },
    ];
    flaskConfigs.forEach((fc) => {
      const col = indicatorColor(fc.kind, livePH);
      drawConicalFlask(ctx, fc.x, 444, 0.86, {
        liquidFill: col,
        liquidLevel: 0.48,
        whiteTile: true,
        highlightStroke: fc.kind === "lit" && p >= 0.56 ? PAL.crimson : PAL.glassStroke,
      });
      ov.html(fc.x, 474, fc.label, {
        size: 13.5,
        bold: true,
        color: fc.kind === "lit" && p >= 0.56 ? PAL.crimson : PAL.inkSub,
      });
    });

    // Final segment: 30s stability stopwatch arc around Phenolphthalein flask!
    if (p >= 0.78) {
      const t30 = ease(segP(p, 0.80, 0.98));
      const cx = 304, cy = 398, rr = 58;
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, rr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t30);
      ctx.stroke();
      ov.html(304, 324, `<span style="color:${PAL.emerald}">✓ 半分钟 (${diagSvg("sec_30")}) 内不褪色！</span>`, {
        size: 14,
        bold: true,
        pill: true,
        pillBg: PAL.emeraldTint,
        pillBorder: PAL.emerald,
      });
    }

    ov.html(clamp(nx, 118, W - 96), 24, `当前 ${diagSvg("pH")} = <b>${livePH.toFixed(1)}</b>`, {
      size: 14,
      pill: true,
      pillBorder: PAL.ink,
      pad: "2px 9px",
    });
  }

  // =========================================================================
  // BEAT 10: 3-CURVE OVERLAY & INDICATOR SELECTION RULES (608 x 496)
  // =========================================================================
  function renderIndicatorSelection(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const gx0 = 76, gy0 = 56, gw = 492, gh = 368;
    drawRoundedRect(ctx, gx0 - 24, gy0 - 22, gw + 44, gh + 64, 12);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(210,200,184,0.9)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const toX = (v) => gx0 + (v / 40) * gw;
    const toY = (ph) => gy0 + gh - (ph / 14) * gh;

    // Permanent indicator horizontal bands: Phenolphthalein (8.2-10.0) & Methyl Orange (3.1-4.4)
    ctx.fillStyle = "rgba(217, 59, 107, 0.18)";
    ctx.fillRect(gx0, toY(10.0), gw, toY(8.2) - toY(10.0));
    ctx.strokeStyle = "rgba(217, 59, 107, 0.55)";
    ctx.lineWidth = 1.1;
    ctx.strokeRect(gx0, toY(10.0), gw, toY(8.2) - toY(10.0));

    ctx.fillStyle = "rgba(245, 158, 11, 0.20)";
    ctx.fillRect(gx0, toY(4.4), gw, toY(3.1) - toY(4.4));
    ctx.strokeStyle = "rgba(198, 120, 16, 0.55)";
    ctx.strokeRect(gx0, toY(4.4), gw, toY(3.1) - toY(4.4));

    // Subtle grid & axes
    ctx.strokeStyle = "rgba(180,172,158,0.3)";
    ctx.lineWidth = 1;
    for (let ph = 2; ph <= 14; ph += 2) {
      ctx.beginPath();
      ctx.moveTo(gx0, toY(ph));
      ctx.lineTo(gx0 + gw, toY(ph));
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(28,34,48,0.22)";
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(toX(20), gy0);
    ctx.lineTo(toX(20), gy0 + gh);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - 6);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw + 8, gy0 + gh);
    ctx.stroke();

    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let ph = 0; ph <= 14; ph += 2) ctx.fillText(String(ph), gx0 - 8, toY(ph));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = 0; v <= 40; v += 10) ctx.fillText(String(v), toX(v), gy0 + gh + 6);

    function drawCurve(fn, maxV, color, width, alpha = 1, dashed = false) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      if (dashed) ctx.setLineDash([6, 4]);
      ctx.beginPath();
      const n = 360;
      for (let i = 0; i <= n; i++) {
        const v = (i / n) * maxV;
        const y = toY(fn(v));
        if (i === 0) ctx.moveTo(toX(v), y);
        else ctx.lineTo(toX(v), y);
      }
      ctx.stroke();
      ctx.restore();
    }

    const active = p < 0.28 ? 0 : p < 0.56 ? 1 : p < 0.84 ? 2 : 3;

    // Curve 1: Strong Base -> Strong Acid (blue)
    const v1 = active === 0 ? lerp(2, 40, ease(segP(p, 0, 0.22))) : 40;
    drawCurve(phStrongBaseStrongAcid, v1, PAL.blue, active === 0 ? 3.6 : 2.0, active === 0 ? 1.0 : 0.35);

    // Curve 2: Strong Base -> Weak Acid CH3COOH (crimson)
    if (p >= 0.26) {
      const v2 = active === 1 ? lerp(2, 40, ease(segP(p, 0.28, 0.48))) : 40;
      drawCurve(phStrongBaseWeakAcid, v2, PAL.crimson, active === 1 ? 3.8 : 2.2, active === 1 ? 1.0 : 0.45);
    }

    // Curve 3: Strong Acid -> Weak Base NH3·H2O (gold)
    if (p >= 0.54) {
      const v3 = active === 2 ? lerp(2, 40, ease(segP(p, 0.56, 0.76))) : 40;
      drawCurve(phStrongAcidWeakBase, v3, PAL.gold, active === 2 ? 3.8 : 2.2, active === 2 ? 1.0 : 0.45);
    }

    // Curve 4: Weak + Weak (grey dashed, no jump!)
    if (p >= 0.82) {
      const v4 = lerp(2, 40, ease(segP(p, 0.84, 0.96)));
      drawCurve(phWeakWeak, v4, PAL.inkMuted, 2.8, 0.95, true);
    }

    // Highlight Equivalence Point Dot & Band Verdict
    if (active === 0) {
      ctx.fillStyle = PAL.blue;
      ctx.beginPath();
      ctx.arc(toX(20), toY(7.0), 6.5, 0, Math.PI * 2);
      ctx.fill();
      ov.html(toX(31), toY(9.1), `<span style="color:${PAL.emerald}">酚酞 ✓</span>`, { size: 13.5, bold: true, pill: true, pillBorder: PAL.emerald });
      ov.html(toX(31), toY(3.75), `<span style="color:${PAL.emerald}">甲基橙 ✓</span>`, { size: 13.5, bold: true, pill: true, pillBorder: PAL.emerald });
      ov.html(toX(10.5), toY(12.3), `${diagSvg("curve_ss")} · 两者皆可`, { size: 14, bold: true, color: PAL.blue, pill: true, pillBorder: PAL.blue });
    } else if (active === 1) {
      ctx.fillStyle = PAL.crimson;
      ctx.beginPath();
      ctx.arc(toX(20), toY(8.72), 7, 0, Math.PI * 2);
      ctx.fill();
      ov.html(toX(31.5), toY(9.1), `<span style="color:${PAL.emerald}">✓ 必选酚酞</span>`, { size: 14, bold: true, pill: true, pillBorder: PAL.emerald });
      ov.html(toX(31.5), toY(3.75), `<span style="color:${PAL.crimson}">✗ 甲基橙误差大</span>`, { size: 13, bold: true, pill: true, pillBorder: PAL.crimson });
      ov.html(toX(10.5), toY(12.3), `${diagSvg("curve_wa")} (pH ≈ 8.7)`, { size: 14, bold: true, color: PAL.crimson, pill: true, pillBorder: PAL.crimson });
    } else if (active === 2) {
      ctx.fillStyle = PAL.gold;
      ctx.beginPath();
      ctx.arc(toX(20), toY(5.28), 7, 0, Math.PI * 2);
      ctx.fill();
      ov.html(toX(31.5), toY(9.1), `<span style="color:${PAL.crimson}">✗ 酚酞误差大</span>`, { size: 13, bold: true, pill: true, pillBorder: PAL.crimson });
      ov.html(toX(31.5), toY(3.75), `<span style="color:${PAL.emerald}">✓ 必选甲基橙</span>`, { size: 14, bold: true, pill: true, pillBorder: PAL.emerald });
      ov.html(toX(10.5), toY(12.3), `${diagSvg("curve_wb")} (pH ≈ 5.3)`, { size: 14, bold: true, color: PAL.gold, pill: true, pillBorder: PAL.gold });
    } else {
      ov.html(toX(29.2), toY(7.0), `<span style="color:${PAL.crimson}">弱酸 + 弱碱：无突跃 ✗</span>`, {
        size: 13.5,
        bold: true,
        pill: true,
        pillBorder: PAL.crimson,
      });
    }

    // Left band labels
    ov.html(toX(6.4), toY(9.1), `<span style="color:${PAL.pink}">酚酞 8.2–10.0</span>`, { size: 12, bold: true });
    ov.html(toX(6.8), toY(3.75), `<span style="color:${PAL.gold}">甲基橙 3.1–4.4</span>`, { size: 12, bold: true });
    ov.tex(gx0 - 4, gy0 - 14, "pH", { size: 14.5, color: PAL.ink });
    ov.tex(gx0 + gw - 30, gy0 + gh + 28, "vol_axis_gen", { size: 14, color: PAL.inkSub, align: "right" });
  }

  // =========================================================================
  // PRACTICE Q1: 4-POINT OPERATION DIAGNOSTIC BOARD (608 x 496)
  // =========================================================================
  function renderPracticeQ1Ops(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);
    const reveal = p >= 0.38;

    const boxes = [
      { id: "①", x: 26, y: 54, w: 268, h: 196, title: "锥形瓶用待测液润洗", ok: false, reason: "待测物偏多 · 严禁润洗" },
      { id: "③", x: 314, y: 54, w: 268, h: 196, title: "加石蕊作指示剂", ok: false, reason: "变色 5.0–8.0 模糊 · 不用" },
      { id: "⑤", x: 26, y: 274, w: 268, h: 196, title: "酸式管水洗后直接装酸", ok: false, reason: "水膜稀释标准酸 · 必润洗" },
      { id: "⑦", x: 314, y: 274, w: 268, h: 196, title: "两眼紧盯滴定管液面", ok: false, reason: "应紧盯锥形瓶内变色！" },
    ];

    boxes.forEach((b, idx) => {
      const boxRevealed = reveal && p >= 0.38 + idx * 0.08;
      drawRoundedRect(ctx, b.x, b.y, b.w, b.h, 12);
      ctx.fillStyle = "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = boxRevealed ? PAL.crimson : "#D4CBB8";
      ctx.lineWidth = boxRevealed ? 2.4 : 1.5;
      ctx.stroke();

      const cx = b.x + b.w / 2;
      const cy = b.y + 104;
      if (idx === 0) {
        drawConicalFlask(ctx, cx, cy + 44, 0.72, {
          liquidFill: "rgba(18, 134, 92, 0.28)",
          liquidLevel: 0.45,
          whiteTile: true,
          highlightStroke: boxRevealed ? PAL.crimson : PAL.glassStroke,
        });
      } else if (idx === 1) {
        // Litmus wide blurry bar
        const g = ctx.createLinearGradient(cx - 88, 0, cx + 88, 0);
        g.addColorStop(0, "#DC2626");
        g.addColorStop(0.5, "#7C3AED");
        g.addColorStop(1, "#2563EB");
        drawRoundedRect(ctx, cx - 88, cy - 16, 176, 32, 8);
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = PAL.glassStroke;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (idx === 2) {
        drawBurette(ctx, cx, cy - 66, 98, {
          kind: "acid",
          width: 16,
          fillFrac: 0.65,
          liquidColor: "rgba(26, 88, 158, 0.24)",
          tipHeight: 28,
          showScale: false,
        });
      } else {
        drawEye(ctx, cx - 44, cy - 18, 0.15, boxRevealed ? PAL.crimson : PAL.blue);
        drawArrow(ctx, cx - 18, cy - 18, cx + 52, cy - 18, boxRevealed ? PAL.crimson : PAL.blue, 2.2, 7, true);
        if (boxRevealed) {
          drawArrow(ctx, cx - 22, cy - 2, cx + 46, cy + 36, PAL.emerald, 2.4, 8, false);
        }
      }

      ov.html(cx, b.y + 24, `<b>${b.id} ${b.title}</b>`, { size: 14, color: PAL.ink });
      if (boxRevealed) {
        ov.html(cx, b.y + b.h - 22, `<span style="color:${PAL.crimson}">✗ ${b.reason}</span>`, {
          size: 12.5,
          bold: true,
          pill: true,
          pillBg: PAL.crimsonTint,
          pillBorder: PAL.crimson,
          pad: "2px 8px",
        });
      }
    });

    ov.html(304, 24, reveal ? `<span style="color:${PAL.emerald}">②④⑥ 操作规范 ✓ · ①③⑤⑦ 四大雷区全错！</span>` : "真题操作逐项排雷图", {
      size: 14.5,
      bold: true,
      color: PAL.blue,
      pill: true,
    });
  }

  // =========================================================================
  // PRACTICE Q2: UNGRADUATED TIP VOLUME DRAIN (608 x 496)
  // =========================================================================
  function renderPracticeQ2Ungraduated(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const drain1 = ease(segP(p, 0.36, 0.66)); // drains 5.00 -> 25.00 (20.00 mL)
    const drain2 = ease(segP(p, 0.66, 0.90)); // drains ungraduated tip!

    const bx = 196, bw = 42;
    const topY = 58, scaleTop = 78, scaleBot = 298, bodyBot = 318, tipEnd = 398;
    const valToY = (v) => lerp(scaleTop, scaleBot, v / 25.0);
    const curLiqY = drain2 > 0.01 ? lerp(scaleBot, tipEnd - 6, drain2) : lerp(valToY(5), scaleBot, drain1);

    // Liquid inside burette
    ctx.fillStyle = "rgba(26, 88, 158, 0.28)";
    if (curLiqY < bodyBot) {
      ctx.fillRect(bx - bw / 2 + 2, curLiqY, bw - 4, bodyBot - curLiqY);
    }
    // Ungraduated bottom tip liquid (highlighted crimson!)
    ctx.fillStyle = drain2 > 0.05 ? "rgba(204, 54, 58, 0.42)" : "rgba(204, 54, 58, 0.25)";
    const tipLiqTop = Math.max(scaleBot, curLiqY);
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2 + 2, Math.min(bodyBot, tipLiqTop));
    ctx.lineTo(bx - 6, tipEnd);
    ctx.lineTo(bx + 6, tipEnd);
    ctx.lineTo(bx + bw / 2 - 2, Math.min(bodyBot, tipLiqTop));
    ctx.closePath();
    ctx.fill();

    // Burette glass walls
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx - bw / 2, topY);
    ctx.lineTo(bx - bw / 2, bodyBot);
    ctx.lineTo(bx - 6, tipEnd);
    ctx.moveTo(bx + bw / 2, topY);
    ctx.lineTo(bx + bw / 2, bodyBot);
    ctx.lineTo(bx + 6, tipEnd);
    ctx.stroke();

    // Stopcock on tip
    ctx.fillStyle = "#E2E8F0";
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.6;
    drawRoundedRect(ctx, bx - 16, 344, 32, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Scale 0 -> 25 mL
    ctx.fillStyle = PAL.ink;
    ctx.font = "700 12px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let v = 0; v <= 25; v += 1) {
      const y = valToY(v);
      const isMaj = v % 5 === 0;
      ctx.strokeStyle = isMaj ? PAL.ink : PAL.inkSub;
      ctx.lineWidth = isMaj ? 1.8 : 0.9;
      ctx.beginPath();
      ctx.moveTo(bx + bw / 2, y);
      ctx.lineTo(bx + bw / 2 - (isMaj ? 16 : 8), y);
      ctx.stroke();
      if (isMaj) ctx.fillText(String(v), bx - bw / 2 - 8, y);
    }

    // Highlight bracket for 5..25 (20.00 mL) and below 25 (ungraduated!)
    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx + 32, valToY(5));
    ctx.lineTo(bx + 42, valToY(5));
    ctx.lineTo(bx + 42, scaleBot);
    ctx.lineTo(bx + 32, scaleBot);
    ctx.stroke();

    ctx.strokeStyle = PAL.crimson;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(bx + 32, scaleBot + 3);
    ctx.lineTo(bx + 42, scaleBot + 3);
    ctx.lineTo(bx + 42, tipEnd);
    ctx.lineTo(bx + 32, tipEnd);
    ctx.stroke();

    // Receiving Measuring Cylinder on right
    const cx = 468, cw = 66, cTop = 152, cBot = 424;
    const collectedMl = 20.0 * drain1 + 2.4 * drain2;
    const cylLiqY = lerp(cBot, cTop + 26, clamp(collectedMl / 25.0, 0, 1));
    const y20 = lerp(cBot, cTop + 26, 20.0 / 25.0);

    // Blue 20 mL portion + Crimson extra tip portion!
    const yBlueTop = lerp(cBot, cTop + 26, (20.0 * drain1) / 25.0);
    ctx.fillStyle = "rgba(26, 88, 158, 0.30)";
    ctx.fillRect(cx - cw / 2 + 2, yBlueTop, cw - 4, cBot - yBlueTop);
    if (drain2 > 0.01) {
      ctx.fillStyle = "rgba(204, 54, 58, 0.45)";
      ctx.fillRect(cx - cw / 2 + 2, cylLiqY, cw - 4, yBlueTop - cylLiqY);
    }
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2, cTop);
    ctx.lineTo(cx - cw / 2, cBot);
    ctx.lineTo(cx + cw / 2, cBot);
    ctx.lineTo(cx + cw / 2, cTop);
    ctx.stroke();
    // 20 mL dashed mark
    ctx.strokeStyle = PAL.emerald;
    ctx.lineWidth = 1.8;
    ctx.setLineDash([5, 3]);
    ctx.beginPath();
    ctx.moveTo(cx - cw / 2 - 14, y20);
    ctx.lineTo(cx + cw / 2 + 14, y20);
    ctx.stroke();
    ctx.setLineDash([]);

    ov.html(196, 30, "25 mL 酸式滴定管（初液面 5.00 mL）", { size: 14.5, bold: true, color: PAL.blue, pill: true });
    ov.html(bx + 104, (valToY(5) + scaleBot) / 2, `<span style="color:${PAL.blue}">刻度段 = 20.00 mL</span>`, { size: 13.5, bold: true });
    ov.html(bx + 104, (scaleBot + tipEnd) / 2, `<span style="color:${PAL.crimson}">尖嘴无刻度<br>+ V尖嘴 &gt; 0</span>`, {
      size: 13.5,
      bold: true,
      pill: true,
      pillBg: PAL.crimsonTint,
      pillBorder: PAL.crimson,
    });
    ov.html(cx, 122, `量筒收集总体积：<b style="color:${collectedMl > 20.05 ? PAL.crimson : PAL.blue}">${collectedMl.toFixed(2)} mL</b>`, {
      size: 14,
      pill: true,
      pillBorder: collectedMl > 20.05 ? PAL.crimson : PAL.blue,
    });
    ov.html(cx + 66, y20, `<span style="color:${PAL.emerald}">20 mL</span>`, { size: 12.5, bold: true });
    ov.html(cx, 456, collectedMl > 20.05 ? `<span style="color:${PAL.emerald}">✓ 全部放出必然 &gt; 20.00 mL！</span>` : "量筒收集液面", {
      size: 13.5,
      bold: true,
      pill: true,
    });
  }

  // =========================================================================
  // PRACTICE Q3: 4-OPTION ERROR METER + PARALLAX PROOF (608 x 496)
  // =========================================================================
  function renderPracticeQ3Error(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);
    const rev = p >= 0.38;

    const rows = [
      { opt: "A", label: "碱式管未用标准液润洗", dir: +1, verdict: "V标↑ → c(HCl) 偏高", col: PAL.crimson },
      { opt: "B", label: "尖嘴初有气泡、终消失", dir: +1, verdict: "V标↑ → c(HCl) 偏高", col: PAL.crimson },
      { opt: "C", label: "初平视、滴定后俯视", dir: -1, verdict: "V终↓ → c(HCl) 偏低 ✓", col: PAL.emerald },
      { opt: "D", label: "锥形瓶水洗后留蒸馏水", dir: 0, verdict: "n(HCl)不变 → 无影响", col: PAL.inkMuted },
    ];

    const midX = 312;
    // Vertical zero baseline
    ctx.strokeStyle = PAL.inkSub;
    ctx.lineWidth = 1.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(midX, 68);
    ctx.lineTo(midX, 344);
    ctx.stroke();
    ctx.setLineDash([]);

    rows.forEach((r, i) => {
      const y = 92 + i * 64;
      const barP = rev ? ease(segP(p, 0.38 + i * 0.08, 0.50 + i * 0.08)) : 0;
      const barLen = r.dir * 84 * barP;

      drawRoundedRect(ctx, 24, y - 22, 560, 48, 10);
      ctx.fillStyle = rev && r.opt === "C" ? PAL.emeraldTint : "#FFFFFF";
      ctx.fill();
      ctx.strokeStyle = rev && r.opt === "C" ? PAL.emerald : "#D8D1C4";
      ctx.lineWidth = rev && r.opt === "C" ? 2.2 : 1.3;
      ctx.stroke();

      if (Math.abs(barLen) > 2) {
        ctx.fillStyle = r.col;
        drawRoundedRect(ctx, barLen > 0 ? midX : midX + barLen, y - 10, Math.abs(barLen), 20, 5);
        ctx.fill();
      } else if (rev && r.dir === 0 && barP > 0.2) {
        ctx.fillStyle = PAL.inkMuted;
        ctx.beginPath();
        ctx.arc(midX, y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      ov.html(126, y, `<b>${r.opt}.</b> ${r.label}`, { size: 13.5, color: PAL.ink, align: "center" });
      if (barP > 0.3) {
        ov.html(492, y, `<span style="color:${r.col}"><b>${r.verdict}</b></span>`, { size: 13, align: "center" });
      }
    });

    // Bottom spotlight: Why Option C (终俯视) makes V_final smaller
    drawRoundedRect(ctx, 24, 366, 560, 108, 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = rev ? PAL.emerald : PAL.blue;
    ctx.lineWidth = 2;
    ctx.stroke();

    const eyeX = 110, eyeY = 394, menX = 250, menY = 428;
    drawEye(ctx, eyeX, eyeY, Math.atan2(menY - eyeY, menX - eyeX), PAL.crimson);
    ctx.strokeStyle = PAL.crimson;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(eyeX + 18, eyeY);
    ctx.lineTo(menX, menY);
    ctx.stroke();
    ctx.setLineDash([]);
    // Front wall vertical line
    ctx.strokeStyle = PAL.glassStroke;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(214, 380);
    ctx.lineTo(214, 462);
    ctx.stroke();
    ctx.fillStyle = PAL.crimson;
    ctx.beginPath();
    ctx.arc(214, lerp(eyeY, menY, (214 - eyeX) / (menX - eyeX)), 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAL.emerald;
    ctx.beginPath();
    ctx.arc(menX, menY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ov.html(304, 34, "滴定误差方向定量判定图", { size: 15.5, bold: true, color: PAL.blue, pill: true });
    ov.html(midX, 58, "真值基准", { size: 12, color: PAL.inkSub });
    ov.html(424, 420, `滴定后俯视 → 前壁交点靠上<br><span style="color:${PAL.emerald}"><b>${diagSvg("v_final")} 偏小 → ${diagSvg("v_std")} 偏小 → ${diagSvg("c_unk")} 偏低！</b></span>`, {
      size: 14,
    });
  }

  // =========================================================================
  // PRACTICE Q4: 2026 JIANGXI GAOKAO BORAX TITRATION CURVE (608 x 496)
  // =========================================================================
  function renderPracticeQ4Gaokao2026(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const gx0 = 76, gy0 = 56, gw = 492, gh = 368;
    drawRoundedRect(ctx, gx0 - 24, gy0 - 22, gw + 44, gh + 64, 12);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(210,200,184,0.9)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const toX = (v) => gx0 + (v / 20) * gw;
    const toY = (ph) => gy0 + gh - (ph / 14) * gh;

    // Indicator bands
    ctx.fillStyle = "rgba(217, 59, 107, 0.18)";
    ctx.fillRect(gx0, toY(10.0), gw, toY(8.2) - toY(10.0));
    ctx.fillStyle = "rgba(245, 158, 11, 0.22)";
    ctx.fillRect(gx0, toY(4.4), gw, toY(3.1) - toY(4.4));

    // Grid & axes
    ctx.strokeStyle = "rgba(180,172,158,0.3)";
    ctx.lineWidth = 1;
    for (let ph = 2; ph <= 14; ph += 2) {
      ctx.beginPath();
      ctx.moveTo(gx0, toY(ph));
      ctx.lineTo(gx0 + gw, toY(ph));
      ctx.stroke();
    }
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - 6);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw + 8, gy0 + gh);
    ctx.stroke();

    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let ph = 0; ph <= 14; ph += 2) ctx.fillText(String(ph), gx0 - 8, toY(ph));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = 0; v <= 20; v += 5) ctx.fillText(String(v), toX(v), gy0 + gh + 6);

    // Borax + HCl -> H3BO3 titration curve (equivalence at V = 10.00 mL, pH ~ 5.1)
    const phBorax = (v) => phStrongAcidWeakBase(v * 2.0) - 0.18;
    const maxV = lerp(1.0, 18.0, ease(segP(p, 0.05, 0.72)));

    ctx.strokeStyle = PAL.blue;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    for (let i = 0; i <= 320; i++) {
      const v = (i / 320) * maxV;
      const y = toY(clamp(phBorax(v), 0.8, 13.5));
      if (i === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    const rev = p >= 0.38;
    if (maxV >= 10.0) {
      ctx.strokeStyle = PAL.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(toX(10), toY(6.5));
      ctx.lineTo(toX(10), gy0 + gh);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PAL.emerald;
      ctx.beginPath();
      ctx.arc(toX(10), toY(5.1), 7, 0, Math.PI * 2);
      ctx.fill();
      ov.html(toX(13.2), toY(6.35), `终点生成 ${diagSvg("H3BO3")} (pH ≈ 5.1)`, {
        size: 13.5,
        bold: true,
        color: PAL.emerald,
        pill: true,
        pillBorder: PAL.emerald,
      });
    }

    ov.html(toX(15.2), toY(9.1), rev ? `<span style="color:${PAL.crimson}">✗ 酚酞 (8.2–10.0) 过早变色</span>` : `<span style="color:${PAL.pink}">酚酞 8.2–10.0</span>`, {
      size: 13,
      bold: true,
      pill: rev,
      pillBorder: PAL.crimson,
    });
    ov.html(toX(15.2), toY(3.75), rev ? `<span style="color:${PAL.emerald}">✓ 甲基橙 (3.1–4.4) 精准命中</span>` : `<span style="color:${PAL.gold}">甲基橙 3.1–4.4</span>`, {
      size: 13,
      bold: true,
      pill: rev,
      pillBorder: PAL.emerald,
    });
    ov.html(toX(6.5), toY(12.2), `${diagSvg("HCl")} 滴定硼砂 ${diagSvg("borax")}`, {
      size: 14,
      bold: true,
      color: PAL.blue,
      pill: true,
    });
    ov.tex(gx0 - 4, gy0 - 14, "pH", { size: 14.5, color: PAL.ink });
    ov.html(gx0 + gw - 36, gy0 + gh + 28, `V(${diagSvg("HCl")}) / mL`, { size: 13.5, color: PAL.inkSub });
  }

  // =========================================================================
  // PRACTICE Q5: OUTLIER REJECTION & 4-SIG-FIG BAR CHART (608 x 496)
  // =========================================================================
  function renderPracticeQ5DataCalc(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const trials = [
      { idx: "第 1 次", v0: "0.10", v1: "20.10", dv: 20.00, outlier: false },
      { idx: "第 2 次", v0: "3.21", v1: "23.20", dv: 19.99, outlier: false },
      { idx: "第 3 次", v0: "4.22", v1: "28.32", dv: 24.10, outlier: true },
      { idx: "第 4 次", v0: "2.22", v1: "22.23", dv: 20.01, outlier: false },
    ];

    const gx0 = 76, gy0 = 78, gw = 486, gh = 286;
    drawRoundedRect(ctx, 32, 46, 544, 344, 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = "#D8D1C4";
    ctx.lineWidth = 1.5;
    ctx.stroke();

    const toY = (v) => gy0 + gh - ((v - 16.0) / 10.0) * gh; // 16 -> 26 mL range!
    const grow = ease(segP(p, 0.05, 0.32));
    const slash = ease(segP(p, 0.38, 0.56));
    const meanLine = ease(segP(p, 0.56, 0.72));

    // Axes
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw, gy0 + gh);
    ctx.stroke();

    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let v = 16; v <= 26; v += 2) {
      const y = toY(v);
      ctx.fillText(v + " mL", gx0 - 8, y);
      ctx.strokeStyle = "rgba(180,172,158,0.28)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(gx0, y);
      ctx.lineTo(gx0 + gw, y);
      ctx.stroke();
    }

    // Bars
    const bw = 72;
    trials.forEach((tr, i) => {
      const cx = gx0 + 68 + i * 116;
      const topY = lerp(gy0 + gh, toY(tr.dv), grow);
      const col = tr.outlier ? (slash > 0.1 ? "rgba(204,54,58,0.32)" : PAL.crimson) : PAL.blue;
      drawRoundedRect(ctx, cx - bw / 2, topY, bw, gy0 + gh - topY, 6);
      ctx.fillStyle = col;
      ctx.fill();

      // Animated crimson cross-out on outlier trial #3!
      if (tr.outlier && slash > 0.05) {
        ctx.strokeStyle = PAL.crimson;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 42, topY + 14);
        ctx.lineTo(lerp(cx - 42, cx + 42, slash), lerp(topY + 14, gy0 + gh - 16, slash));
        ctx.moveTo(cx + 42, topY + 14);
        ctx.lineTo(lerp(cx + 42, cx - 42, slash), lerp(topY + 14, gy0 + gh - 16, slash));
        ctx.stroke();
        ov.html(cx, topY - 26, `<span style="color:${PAL.crimson}">离群异常 · 舍弃!</span>`, {
          size: 13,
          bold: true,
          pill: true,
          pillBg: PAL.crimsonTint,
          pillBorder: PAL.crimson,
        });
      } else {
        ov.html(cx, topY - 14, `<b>${tr.dv.toFixed(2)}</b>`, { size: 13.5, color: tr.outlier ? PAL.crimson : PAL.blue });
      }
      ov.html(cx, gy0 + gh + 16, tr.idx, { size: 13, color: PAL.inkSub });
    });

    // Emerald mean line at 20.00 mL
    if (meanLine > 0.05) {
      const yMean = toY(20.0);
      ctx.strokeStyle = PAL.emerald;
      ctx.lineWidth = 2.8;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(gx0, yMean);
      ctx.lineTo(lerp(gx0, gx0 + gw, meanLine), yMean);
      ctx.stroke();
      ctx.setLineDash([]);
      ov.html(gx0 + 132, yMean - 22, `<span style="color:${PAL.emerald}">有效均值 ${diagSvg("v_bar")}</span>`, {
        size: 13.5,
        bold: true,
        pill: true,
        pillBg: PAL.emeraldTint,
        pillBorder: PAL.emerald,
      });
    }

    // Bottom calculation highlight strip
    drawRoundedRect(ctx, 32, 408, 544, 66, 12);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.strokeStyle = meanLine > 0.5 ? PAL.emerald : "#D8D1C4";
    ctx.lineWidth = 2;
    ctx.stroke();
    ov.html(
      304,
      441,
      meanLine > 0.5
        ? `保留四位有效数字：c(${diagSvg("NaOH")}) = <span style="color:${PAL.emerald}"><b>${diagSvg("c_00800")}</b></span>（排除 3 位有效数字 D）`
        : "先排查异常值，再对有效数据求平均！",
      { size: 14, bold: true, color: PAL.ink }
    );
    ov.html(304, 24, "四次平行滴定消耗体积对比图", { size: 15, bold: true, color: PAL.blue, pill: true });
  }

  // =========================================================================
  // PRACTICE Q6: 2026 BEIJING HIGH SCHOOL WEAK ACID HA CURVE & Ka (608 x 496)
  // =========================================================================
  function renderPracticeQ6CurveKa(ctx, W, H, p, ov) {
    drawPaperGrid(ctx, W, H, 28);

    const gx0 = 76, gy0 = 56, gw = 492, gh = 368;
    drawRoundedRect(ctx, gx0 - 24, gy0 - 22, gw + 44, gh + 64, 12);
    ctx.fillStyle = "rgba(255,255,255,0.94)";
    ctx.fill();
    ctx.strokeStyle = "rgba(210,200,184,0.9)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const toX = (v) => gx0 + (v / 30) * gw;
    const toY = (ph) => gy0 + gh - (ph / 14) * gh;

    // Indicator bands
    ctx.fillStyle = "rgba(217, 59, 107, 0.18)";
    ctx.fillRect(gx0, toY(10.0), gw, toY(8.2) - toY(10.0));
    ctx.fillStyle = "rgba(245, 158, 11, 0.18)";
    ctx.fillRect(gx0, toY(4.4), gw, toY(3.1) - toY(4.4));

    // Grid & axes
    ctx.strokeStyle = "rgba(180,172,158,0.3)";
    ctx.lineWidth = 1;
    for (let ph = 2; ph <= 14; ph += 2) {
      ctx.beginPath();
      ctx.moveTo(gx0, toY(ph));
      ctx.lineTo(gx0 + gw, toY(ph));
      ctx.stroke();
    }
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(gx0, gy0 - 6);
    ctx.lineTo(gx0, gy0 + gh);
    ctx.lineTo(gx0 + gw + 8, gy0 + gh);
    ctx.stroke();

    ctx.fillStyle = PAL.inkSub;
    ctx.font = "600 11px 'DejaVu Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let ph = 0; ph <= 14; ph += 2) ctx.fillText(String(ph), gx0 - 8, toY(ph));
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    for (let v = 0; v <= 30; v += 5) ctx.fillText(String(v), toX(v), gy0 + gh + 6);

    // Exact pH curve: 10 mL of 0.20 M HA (Ka = 5e-6) titrated by 0.10 M NaOH -> equiv at V = 20 mL!
    function phHA(v) {
      const Va = 10.0, Ca = 0.20, Cb = 0.10, Ka = 5e-6, Kw = 1e-14;
      const Vt = Va + v;
      const cA = (Ca * Va) / Vt;
      const cNa = (Cb * v) / Vt;
      let lo = 1e-14, hi = 1.0;
      for (let i = 0; i < 60; i++) {
        const mid = Math.sqrt(lo * hi);
        if (mid + cNa > Kw / mid + (cA * Ka) / (mid + Ka)) hi = mid;
        else lo = mid;
      }
      return -Math.log10(Math.sqrt(lo * hi));
    }

    const maxV = lerp(2.0, 28.0, ease(segP(p, 0.05, 0.72)));
    ctx.strokeStyle = PAL.crimson;
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    for (let i = 0; i <= 340; i++) {
      const v = (i / 340) * maxV;
      const y = toY(phHA(v));
      if (i === 0) ctx.moveTo(toX(v), y);
      else ctx.lineTo(toX(v), y);
    }
    ctx.stroke();

    // Key points: Start (0, 3.0), Half (10, 5.3), Equivalence b (20, 8.85)
    ctx.fillStyle = PAL.blue;
    ctx.beginPath();
    ctx.arc(toX(0), toY(3.0), 6, 0, Math.PI * 2);
    ctx.fill();
    ov.html(toX(5.2), toY(2.2), `起点 pH≈3 → ${diagSvg("Ka_val")}`, {
      size: 12.5,
      bold: true,
      color: PAL.blue,
      pill: true,
    });

    if (maxV >= 20) {
      const phB = phHA(20);
      ctx.strokeStyle = PAL.emerald;
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(toX(20), toY(phB));
      ctx.lineTo(toX(20), gy0 + gh);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = PAL.pink;
      ctx.beginPath();
      ctx.arc(toX(20), toY(phB), 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();

      const rev = p >= 0.42;
      ov.html(toX(10.6), toY(9.1), rev ? `<span style="color:${PAL.emerald}">✓ 必选酚酞 (8.2–10.0)</span>` : `<span style="color:${PAL.pink}">酚酞 8.2–10.0</span>`, {
        size: 13,
        bold: true,
        pill: rev,
        pillBorder: PAL.emerald,
      });
      ov.html(toX(24.5), toY(3.75), rev ? `<span style="color:${PAL.crimson}">✗ 甲基橙禁选!</span>` : `<span style="color:${PAL.gold}">甲基橙 3.1–4.4</span>`, {
        size: 13,
        bold: true,
        pill: rev,
        pillBorder: PAL.crimson,
      });
      ov.html(toX(24.8), toY(7.4), `b 点：${diagSvg("NaA")}<br>水解显碱性 (pH≈8.9)`, {
        size: 12.5,
        bold: true,
        color: PAL.pink,
        pill: true,
        pillBorder: PAL.pink,
      });
    }

    ov.tex(gx0 - 4, gy0 - 14, "pH", { size: 14.5, color: PAL.ink });
    ov.tex(gx0 + gw - 30, gy0 + gh + 28, "vol_axis", { size: 14, color: PAL.inkSub, align: "right" });
  }

  // Public dispatcher called synchronously inside window.__seekTo(t)
  window.renderTitrationCanvas = function (canvas, overlayEl, beatId, localP, logicalW, logicalH) {
    if (!canvas) return;
    const dpr = 3;
    const tw = Math.round(logicalW * dpr);
    const th = Math.round(logicalH * dpr);
    if (canvas.width !== tw || canvas.height !== th) {
      canvas.width = tw;
      canvas.height = th;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, logicalW, logicalH);

    const ov = createOverlayCollector(logicalW, logicalH);

    switch (beatId) {
      case "hook_precision":
        renderHeroPrecision(ctx, logicalW, logicalH, localP, ov);
        break;
      case "apparatus_overview":
        renderApparatusOverview(ctx, logicalW, logicalH, localP, ov);
        break;
      case "acid_vs_alkali_burette":
        renderAcidVsAlkali(ctx, logicalW, logicalH, localP, ov);
        break;
      case "burette_prep_rinse":
        renderPrepRinse(ctx, logicalW, logicalH, localP, ov);
        break;
      case "burette_bubbles_operation":
        renderBubblesAndOperation(ctx, logicalW, logicalH, localP, ov);
        break;
      case "reading_meniscus_parallax":
        renderMeniscusParallax(ctx, logicalW, logicalH, localP, ov);
        break;
      case "reading_error_analysis":
        renderErrorAnalysis(ctx, logicalW, logicalH, localP, ov);
        break;
      case "ph_jump_curve":
        renderPhJumpCurve(ctx, logicalW, logicalH, localP, ov);
        break;
      case "indicators_ranges":
        renderIndicatorSpectrum(ctx, logicalW, logicalH, localP, ov);
        break;
      case "indicator_selection_rules":
        renderIndicatorSelection(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q1_ops":
        renderPracticeQ1Ops(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q2_ungraduated":
        renderPracticeQ2Ungraduated(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q3_error":
        renderPracticeQ3Error(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q4_gaokao2026":
        renderPracticeQ4Gaokao2026(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q5_data_calc":
        renderPracticeQ5DataCalc(ctx, logicalW, logicalH, localP, ov);
        break;
      case "practice_q6_curve_ka":
        renderPracticeQ6CurveKa(ctx, logicalW, logicalH, localP, ov);
        break;
      default:
        drawPaperGrid(ctx, logicalW, logicalH, 28);
        break;
    }
    ov.flush(overlayEl);
  };
})();
