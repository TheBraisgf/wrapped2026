// Destrucción de deseos: escena a pantalla completa con física sencilla sobre <canvas>.
// Para añadir un destino: una entrada en SCENES (qué pasa) y otra en la lista `fates` de app.js (qué se dice).
const STAGE_W = 390;
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
}
const PAPER_W = 280;
const PAPER_H = 170;
let fateStage = null;

const rand = (a, b) => a + Math.random() * (b - a);
const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => v * v * (3 - 2 * v);
const mix = (a, b, t) => a + (b - a) * t;
const span = (t, from, to) => clamp01((t - from) / (to - from));

function makePaper(wish) {
  const canvas = document.createElement("canvas");
  canvas.width = PAPER_W;
  canvas.height = PAPER_H;
  const c = canvas.getContext("2d");
  const fill = c.createLinearGradient(0, 0, PAPER_W, PAPER_H);
  fill.addColorStop(0, "#fffdf4");
  fill.addColorStop(1, "#eedfb8");
  c.fillStyle = fill;
  c.fillRect(0, 0, PAPER_W, PAPER_H);
  c.strokeStyle = "#8fb0d055";
  for (let y = 46; y < PAPER_H; y += 24) { c.beginPath(); c.moveTo(0, y); c.lineTo(PAPER_W, y); c.stroke(); }
  c.strokeStyle = "#e0707066";
  c.beginPath(); c.moveTo(28, 0); c.lineTo(28, PAPER_H); c.stroke();
  for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(120,90,40,${rand(0.02, 0.09)})`; c.fillRect(rand(0, PAPER_W), rand(0, PAPER_H), 1, 1); }
  c.fillStyle = "#8a795c";
  c.font = "800 11px 'DM Sans', sans-serif";
  c.textAlign = "center";
  c.fillText("MI DESEO PARA 2027", PAPER_W / 2, 26);
  c.fillStyle = "#2b2140";
  let size = 30;
  let lines = [];
  do {
    c.font = `700 ${size}px 'Playfair Display', Georgia, serif`;
    lines = [""];
    wish.split(/\s+/).forEach(word => {
      const last = lines[lines.length - 1];
      const candidate = last ? `${last} ${word}` : word;
      if (last && c.measureText(candidate).width > PAPER_W - 50) lines.push(word);
      else lines[lines.length - 1] = candidate;
    });
    size -= 2;
  } while (size > 12 && (lines.length * size * 1.2 > 108 || lines.some(l => c.measureText(l).width > PAPER_W - 40)));
  lines.forEach((l, i) => c.fillText(l, PAPER_W / 2, 100 + (i - (lines.length - 1) / 2) * size * 1.25, PAPER_W - 30));
  return canvas;
}

// ---------- piezas, partículas y efectos ----------

function emit(s, count, make) {
  for (let i = 0; i < count && s.particles.length < 900; i++) {
    s.particles.push({ x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 0, age: 0, life: 1.5, size: 6, color: "#fff", type: "dot", rot: rand(0, 6.3), spin: rand(-6, 6), ...make(i) });
  }
}

function burst(s, x, y, count, colors, speed = 480, extra = {}) {
  emit(s, count, () => {
    const angle = rand(0, Math.PI * 2);
    const v = rand(speed * 0.2, speed);
    return { x, y, vx: Math.cos(angle) * v, vy: Math.sin(angle) * v - speed * 0.3, g: 900, drag: 0.8, life: rand(0.8, 2), size: rand(3, 8), color: colors[(Math.random() * colors.length) | 0], type: "shard", ...extra };
  });
}

function emoji(s, char, x, y, size, extra = {}) {
  emit(s, 1, () => ({ x, y, size, color: char, type: "emoji", life: 3, rot: 0, spin: 0, ...extra }));
}

function smoke(s, x, y, count, tint = "90,90,105") {
  emit(s, count, () => ({ x: x + rand(-30, 30), y: y + rand(-20, 20), vx: rand(-60, 60), vy: rand(-120, -20), g: -30, drag: 1, life: rand(0.9, 2), size: rand(16, 38), color: tint, type: "smoke" }));
}

// Rompe el papel en trozos triangulares que salen volando con su propio giro.
function shatter(s, x, y, power = 520, cols = 5, rows = 4, scale = 1) {
  const points = [];
  for (let r = 0; r <= rows; r++) {
    points[r] = [];
    for (let c = 0; c <= cols; c++) {
      const inner = c > 0 && c < cols && r > 0 && r < rows;
      points[r][c] = [c * PAPER_W / cols + (inner ? rand(-16, 16) : 0), r * PAPER_H / rows + (inner ? rand(-12, 12) : 0)];
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = points[r][c], b = points[r][c + 1], d = points[r + 1][c], e = points[r + 1][c + 1];
      [[a, b, d], [b, e, d]].forEach(shape => {
        const cx = (shape[0][0] + shape[1][0] + shape[2][0]) / 3;
        const cy = (shape[0][1] + shape[1][1] + shape[2][1]) / 3;
        const dx = cx - PAPER_W / 2, dy = cy - PAPER_H / 2;
        const length = Math.hypot(dx, dy) || 1;
        const v = power * rand(0.35, 1.15);
        s.pieces.push({ shape: shape.map(p => [p[0] - cx, p[1] - cy]), sx: cx, sy: cy, x: x + dx * scale, y: y + dy * scale, vx: dx / length * v + rand(-90, 90), vy: dy / length * v - power * 0.55, rot: 0, spin: rand(-11, 11), flip: 0, flipSpeed: rand(3, 13), scale, g: 1000, floor: s.H - rand(6, 60) });
      });
    }
  }
  s.paper.visible = false;
}

function strip(s, x, y, index, total, extra = {}) {
  const w = PAPER_W / total;
  s.pieces.push({ shape: [[-w / 2 + 1, -PAPER_H / 2], [w / 2 - 1, -PAPER_H / 2], [w / 2 - 1, PAPER_H / 2], [-w / 2 + 1, PAPER_H / 2]], sx: index * w + w / 2, sy: PAPER_H / 2, x, y, vx: rand(-40, 40), vy: rand(20, 90), rot: 0, spin: rand(-1.5, 1.5), flip: 0, flipSpeed: rand(2, 6), scale: 1, g: 260, floor: s.H - rand(4, 40), ...extra });
}

function quake(s, amount) {
  s.shake = Math.max(s.shake, amount);
  if (navigator.vibrate) navigator.vibrate(Math.min(200, amount * 6));
}

function once(s, key, when, action) {
  if (s.t >= when && !s.done[key]) { s.done[key] = true; action(); }
}

function every(s, key, interval, action) {
  s.timers[key] = (s.timers[key] || 0) + s.dt;
  while (s.timers[key] >= interval) { s.timers[key] -= interval; action(); }
}

// Cada emoji se dibuja una vez y se reutiliza como imagen: en móvil es mucho más rápido que escribirlo en cada fotograma.
const emojiCache = {};
function emojiSprite(char) {
  if (!emojiCache[char]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const c = canvas.getContext("2d");
    c.fillStyle = "#fff";
    c.font = '200px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(char, 128, 138);
    emojiCache[char] = canvas;
  }
  return emojiCache[char];
}

function drawEmoji(c, char, x, y, size, rot = 0, flipX = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(flipX, 1);
  const side = size * 1.28;
  c.drawImage(emojiSprite(char), -side / 2, -side / 2, side, side);
  c.restore();
}

function metal(c, x, y, w, h, radius = 12, hue = 215) {
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, `hsl(${hue} 14% 22%)`);
  g.addColorStop(0.3, `hsl(${hue} 16% 68%)`);
  g.addColorStop(0.45, `hsl(${hue} 14% 46%)`);
  g.addColorStop(0.75, `hsl(${hue} 18% 58%)`);
  g.addColorStop(1, `hsl(${hue} 16% 18%)`);
  c.fillStyle = g;
  c.beginPath();
  c.roundRect(x, y, w, h, radius);
  c.fill();
}

function hazard(c, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = "#f4c531";
  c.fillRect(x, y, w, h);
  c.fillStyle = "#17171d";
  for (let i = -h; i < w + h; i += 30) { c.beginPath(); c.moveTo(x + i, y + h); c.lineTo(x + i + 15, y + h); c.lineTo(x + i + 15 + h, y); c.lineTo(x + i + h, y); c.fill(); }
  c.restore();
}

function stampMark(c, text, x, y, rot, scale, color = "#e8382f") {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(scale, scale);
  c.font = "900 34px 'DM Sans', sans-serif";
  const w = c.measureText(text).width + 34;
  c.strokeStyle = c.fillStyle = color;
  c.lineWidth = 6;
  c.strokeRect(-w / 2, -30, w, 60);
  c.lineWidth = 2;
  c.strokeRect(-w / 2 + 8, -22, w - 16, 44);
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText(text, 0, 2);
  c.restore();
}

// ---------- los trece destinos ----------

const SCENES = {
  bin(s, c) {
    const { W, H, t, paper } = s;
    const bx = W * 0.68, by = H * 0.68;
    const crumple = span(t, 0.5, 1.1);
    const fly = span(t, 1.25, 2.05);
    paper.sx = paper.sy = mix(1, 0.24, ease(crumple));
    paper.crumple = crumple;
    paper.x = mix(W / 2, bx, fly);
    paper.y = mix(H * 0.34, by - 80, fly) - Math.sin(fly * Math.PI) * H * 0.18;
    paper.rot = crumple * 2 + fly * 14;
    once(s, "crumple", 0.5, () => sfx("tear"));
    once(s, "rim", 2.05, () => { paper.visible = false; quake(s, 14); sfx("clang"); burst(s, bx, by - 75, 24, ["#ffd98a", "#fff"]); });
    once(s, "explode", 2.75, () => {
      quake(s, 30); sfx("boom"); s.flash = 0.7;
      ["🍌", "🧦", "🍕", "🥫", "🐟", "📄", "🩲", "🦴", "🧻", "🍳"].forEach(char => {
        for (let i = 0; i < 2; i++) emoji(s, char, bx, by - 60, rand(30, 56), { vx: rand(-520, 260), vy: rand(-950, -300), g: 1300, spin: rand(-9, 9), floor: H - 30 });
      });
      shatter(s, bx, by - 90, 600, 4, 3, 0.5);
    });
    const hop = t > 2.75 ? Math.abs(Math.sin((t - 2.75) * 9)) * 40 * Math.exp(-(t - 2.75) * 2) : 0;
    const wobble = t > 2.05 ? Math.sin((t - 2.05) * 26) * 0.16 * Math.exp(-(t - 2.05) * 2.2) : 0;
    s.front = () => {
      c.save();
      c.translate(bx, by + 70 - hop);
      c.rotate(wobble + (t > 2.75 ? -0.35 * ease(span(t, 2.75, 3.3)) : 0));
      metal(c, -62, -140, 124, 140, 10);
      c.fillStyle = "#0004";
      for (let i = -44; i <= 44; i += 22) c.fillRect(i - 3, -128, 6, 112);
      metal(c, -72, -152, 144, 18, 8);
      c.restore();
    };
  },

  shred(s, c) {
    const { W, H, t, paper } = s;
    const y = H * 0.5;
    paper.x = W / 2 + (t > 0.7 && t < 2.6 ? rand(-3, 3) : 0);
    paper.y = mix(H * 0.24, y + PAPER_H / 2, ease(span(t, 0.5, 2.4)));
    paper.clipBottom = y;
    if (t > 0.75 && t < 2.45) {
      every(s, "strip", 0.075, () => { const i = (s.stripCount = (s.stripCount || 0) + 1) % 14; strip(s, W / 2 - PAPER_W / 2 + (i + 0.5) * PAPER_W / 14, y + 110, i, 14); });
      every(s, "rrr", 0.16, () => sfx("tear"));
      every(s, "spark", 0.04, () => burst(s, W / 2 + rand(-140, 140), y + 4, 2, ["#ffd98a", "#ff8a3d"], 260, { life: 0.5 }));
      quake(s, 5);
    }
    once(s, "jam", 2.6, () => {
      paper.visible = false; quake(s, 34); s.flash = 0.8; sfx("boom");
      for (let i = 0; i < 70; i++) strip(s, W / 2, y + 20, i % 14, 14, { vx: rand(-520, 520), vy: rand(-950, -150), spin: rand(-12, 12), g: 800, scale: rand(0.4, 0.8) });
      smoke(s, W / 2, y, 36);
    });
    s.front = () => {
      const jitter = t > 0.7 && t < 2.6 ? rand(-2, 2) : 0;
      metal(c, W / 2 - 165 + jitter, y - 6, 330, 92, 16);
      c.fillStyle = "#07070a";
      c.fillRect(W / 2 - 146 + jitter, y - 3, 292, 9);
      c.fillStyle = t > 1.8 && Math.sin(t * 30) > 0 ? "#ff453a" : "#57f287";
      c.beginPath(); c.arc(W / 2 + 130, y + 46, 8, 0, 7); c.fill();
      hazard(c, W / 2 - 146, y + 62, 210, 12);
    };
  },

  burn(s, c) {
    const { W, H, t, paper } = s;
    paper.x = W / 2 + Math.sin(t * 7) * 3;
    paper.y = H * 0.38 - span(t, 1.5, 3) * 30;
    paper.rot = Math.sin(t * 3) * 0.05 * span(t, 0.6, 2);
    const p = paper.canvas.getContext("2d");
    once(s, "match", 0.6, () => sfx("fire"));
    once(s, "fire2", 1.7, () => sfx("fire"));
    if (t > 0.65 && t < 2.9) {
      // El borde quemado sube de abajo arriba, irregular, comiéndose el papel.
      const level = PAPER_H + 24 - span(t, 0.65, 2.85) * (PAPER_H + 62);
      const front = [];
      for (let x = -10; x <= PAPER_W + 10; x += 7) front.push([x, level + Math.sin(x * 0.045) * 13 + Math.sin(x * 0.13 + t * 2) * 7 - (x / PAPER_W) * 26 + rand(-3, 3)]);
      const trace = () => { p.beginPath(); front.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); };
      p.save();
      p.globalCompositeOperation = "source-atop";
      p.lineJoin = "round";
      [["#8a4a1455", 40], ["#2a1206dd", 20], ["#ff6a13", 8], ["#ffe066", 3]].forEach(([color, width]) => { trace(); p.strokeStyle = color; p.lineWidth = width; p.stroke(); });
      p.globalCompositeOperation = "destination-out";
      trace();
      p.lineTo(PAPER_W + 10, PAPER_H + 20);
      p.lineTo(-10, PAPER_H + 20);
      p.fill();
      p.restore();
      every(s, "flame", 0.02, () => {
        const [x, y] = front[(Math.random() * front.length) | 0];
        if (y > 0 && y < PAPER_H) emit(s, 2, () => ({ x: paper.x - PAPER_W / 2 + x + rand(-5, 5), y: paper.y - PAPER_H / 2 + y, vx: rand(-25, 25), vy: rand(-170, -60), g: -90, life: rand(0.3, 0.7), size: rand(9, 24), type: "fire" }));
      });
      every(s, "ash", 0.05, () => emit(s, 1, () => ({ x: paper.x + rand(-140, 140), y: paper.y + rand(-20, 90), vx: rand(-90, 90), vy: rand(-180, -40), g: 120, drag: 0.6, life: 2.2, size: rand(3, 9), color: "#2a2430", type: "shard" })));
    }
    const inferno = span(t, 1.8, 2.8) * (1 - span(t, 3.9, 4.8));
    if (inferno > 0) {
      every(s, "wall", 0.016, () => emit(s, Math.ceil(inferno * 7), () => ({ x: rand(0, W), y: H + 30, vx: rand(-40, 40), vy: rand(-520, -220) * inferno, g: -120, life: rand(0.5, 1.2), size: rand(24, 62), type: "fire" })));
      quake(s, 4);
    }
    once(s, "gone", 2.9, () => { paper.visible = false; smoke(s, W / 2, H * 0.38, 30, "40,34,42"); });
    once(s, "helper", 3.0, () => emoji(s, "🧑‍🚒", -30, H * 0.78, 70, { vx: 190, life: 3 }));
  },

  star(s, c) {
    const { W, H, t, paper } = s;
    const warp = span(t, 0.5, 2.2);
    s.back = () => {
      c.strokeStyle = "#fff";
      for (let i = 0; i < 150; i++) {
        const angle = i * 2.399, base = (i * 73 % 100) / 100;
        const d = ((base + t * (0.08 + warp * warp * 1.3)) % 1);
        const r = d * d * Math.max(W, H);
        c.globalAlpha = d * (0.3 + warp * 0.7) * (1 - span(t, 3.2, 4));
        c.lineWidth = 1 + d * 2.4;
        c.beginPath();
        c.moveTo(W / 2 + Math.cos(angle) * r, H * 0.4 + Math.sin(angle) * r);
        c.lineTo(W / 2 + Math.cos(angle) * (r + 2 + warp * warp * d * 140), H * 0.4 + Math.sin(angle) * (r + 2 + warp * warp * d * 140));
        c.stroke();
      }
      c.globalAlpha = 1;
    };
    const shot = ease(span(t, 1.6, 2.3));
    paper.x = W / 2 + Math.sin(t * 40) * 6 * warp * (1 - shot);
    paper.y = H * 0.4 - shot * H * 0.02;
    paper.sx = mix(1, 0.015, shot);
    paper.sy = mix(1, 0.015, shot) * (1 + Math.sin(shot * Math.PI) * 4);
    once(s, "go", 0.6, () => sfx("zap"));
    once(s, "nova", 2.35, () => { paper.visible = false; s.flash = 1; quake(s, 26); sfx("boom"); s.ring = { x: W / 2, y: H * 0.4, r: 0 }; burst(s, W / 2, H * 0.4, 140, ["#fff", "#b7a4ff", "#98d7ff", "#ffd98a"], 620, { g: 0, type: "dot", drag: 1.3 }); });
    once(s, "planet", 2.9, () => ["🪐", "👽", "🛰️", "🌍"].forEach((char, i) => emoji(s, char, rand(40, W - 40), H * (0.18 + i * 0.16), rand(34, 56), { vx: rand(-30, 30), vy: rand(-20, 20), spin: rand(-1, 1) })));
  },

  press(s, c) {
    const { W, H, t, paper } = s;
    const floor = H * 0.62;
    const hits = [1.1, 1.85, 2.6];
    let drop = 0;
    hits.forEach(hit => {
      if (t > hit - 0.18 && t < hit + 0.45) drop = t < hit ? Math.pow(span(t, hit - 0.18, hit), 2) : 1 - ease(span(t, hit + 0.12, hit + 0.45));
    });
    paper.x = W / 2;
    paper.y = floor - PAPER_H / 2 * paper.sy;
    hits.forEach((hit, i) => once(s, "slam" + i, hit, () => {
      quake(s, 22 + i * 9); sfx("slam"); paper.sy *= 0.38; paper.sx *= 1.16;
      smoke(s, W / 2 - 150, floor, 9, "150,140,130"); smoke(s, W / 2 + 150, floor, 9, "150,140,130");
      burst(s, W / 2, floor, 26, ["#ffd98a", "#fff"], 560, { life: 0.7 });
    }));
    once(s, "crack", 3.15, () => { s.flash = 0.8; quake(s, 36); sfx("boom"); shatter(s, W / 2, floor - 20, 800, 6, 3); });
    s.front = () => {
      const headY = mix(H * 0.17, floor - 16, drop);
      metal(c, W / 2 - 30, -40, 60, headY + 20, 4);
      metal(c, W / 2 - 180, headY - 64, 360, 64, 10, 355);
      hazard(c, W / 2 - 180, headY - 16, 360, 16);
      metal(c, W / 2 - 190, floor, 380, 46, 8);
      hazard(c, W / 2 - 190, floor + 34, 380, 12);
    };
  },

  blend(s, c) {
    const { W, H, t, paper } = s;
    const cy = H * 0.5;
    const drop = ease(span(t, 0.45, 1.05));
    paper.x = W / 2;
    paper.y = mix(H * 0.2, cy + 30, drop);
    paper.sx = paper.sy = mix(1, 0.48, drop);
    paper.rot = drop * 0.5;
    const spinning = t > 1.3 && t < 3.3;
    once(s, "chop", 1.3, () => { shatter(s, W / 2, cy + 20, 120, 5, 4, 0.48); s.pieces.forEach(p => { p.orbit = { a: rand(0, 6.3), r: rand(12, 86), y: rand(-60, 90), v: rand(10, 18) }; }); });
    if (spinning) {
      quake(s, 6 + span(t, 1.3, 3.2) * 12);
      every(s, "whirr", 0.22, () => sfx("motor"));
      s.pieces.forEach(p => {
        if (!p.orbit) return;
        p.orbit.a += p.orbit.v * s.dt;
        p.x = W / 2 + Math.cos(p.orbit.a) * p.orbit.r;
        p.y = cy + p.orbit.y + Math.sin(p.orbit.a) * 12;
        p.vx = p.vy = p.g = 0;
        p.scale = Math.max(0.12, p.scale - s.dt * 0.14);
      });
    }
    once(s, "lid", 3.3, () => {
      sfx("boom"); quake(s, 34);
      s.pieces.forEach(p => { if (p.orbit) { p.orbit = null; p.vx = rand(-600, 600); p.vy = rand(-1100, -200); p.g = 1100; } });
      burst(s, W / 2, cy - 110, 150, ["#61dfbd", "#a8ffe1", "#2fb08f", "#fff"], 900, { type: "dot", size: rand(6, 14) });
      for (let i = 0; i < 9; i++) s.splats.push({ x: rand(20, W - 20), y: rand(40, H * 0.8), r: rand(18, 56), drip: 0, color: "#4fd0ac" });
    });
    s.front = () => {
      const jx = spinning ? rand(-5, 5) : 0;
      const fill = span(t, 1.3, 3) * (1 - span(t, 3.3, 3.6));
      c.save();
      c.translate(jx, 0);
      const glass = () => { c.beginPath(); c.moveTo(W / 2 - 112, cy - 110); c.lineTo(W / 2 + 112, cy - 110); c.lineTo(W / 2 + 82, cy + 120); c.lineTo(W / 2 - 82, cy + 120); c.closePath(); };
      glass();
      c.save();
      c.clip();
      c.fillStyle = "#4fd0ac99";
      c.beginPath();
      const level = cy + 120 - fill * 180;
      c.moveTo(W / 2 - 130, H);
      for (let x = -130; x <= 130; x += 10) c.lineTo(W / 2 + x, level + Math.sin(x * 0.07 + t * 22) * 12 * (spinning ? 1 : 0));
      c.lineTo(W / 2 + 130, H);
      c.fill();
      c.restore();
      glass();
      c.fillStyle = "#bfefff18";
      c.fill();
      c.strokeStyle = "#cdf3ff";
      c.lineWidth = 5;
      c.stroke();
      c.strokeStyle = "#ffffff66";
      c.beginPath(); c.moveTo(W / 2 - 84, cy - 80); c.lineTo(W / 2 - 66, cy + 90); c.stroke();
      metal(c, W / 2 - 100, cy + 118, 200, 80, 14);
      c.fillStyle = spinning ? "#ff453a" : "#ffd98a";
      c.beginPath(); c.arc(W / 2, cy + 158, 15, 0, 7); c.fill();
      if (t < 3.3) metal(c, W / 2 - 120, cy - 130, 240, 22, 9);
      c.restore();
      if (t >= 3.3) { const f = t - 3.3; c.save(); c.translate(W / 2 + f * 220, cy - 120 - f * 900 + f * f * 700); c.rotate(f * 11); metal(c, -120, -11, 240, 22, 9); c.restore(); }
    };
  },

  meteor(s, c) {
    const { W, H, t, paper } = s;
    const px = W / 2, py = H * 0.55;
    paper.x = px;
    paper.y = py;
    paper.rot = t > 0.7 && t < 1.9 ? Math.sin(t * 46) * 0.03 * span(t, 0.7, 1.9) : 0;
    const fall = Math.pow(span(t, 0.8, 1.95), 1.8);
    const mx = mix(W + 90, px, fall), my = mix(-140, py, fall);
    once(s, "whistle", 0.85, () => sfx("fall"));
    if (t > 0.8 && t < 1.95) {
      every(s, "trail", 0.012, () => emit(s, 3, () => ({ x: mx + rand(-24, 24), y: my + rand(-24, 24), vx: rand(40, 220), vy: rand(-260, -60), life: rand(0.25, 0.6), size: rand(18, 44), type: "fire" })));
      quake(s, fall * 8);
      s.front = () => drawEmoji(c, "🪨", mx, my, 120, t * 7);
    }
    once(s, "impact", 1.95, () => {
      s.flash = 1; quake(s, 52); sfx("boom"); s.ring = { x: px, y: py, r: 0 };
      shatter(s, px, py, 900, 6, 4);
      burst(s, px, py, 90, ["#8a5a3b", "#c77b45", "#4a3128"], 850);
      emit(s, 60, () => ({ x: px, y: py, vx: rand(-420, 420), vy: rand(-520, 60), drag: 2, life: rand(0.4, 1.1), size: rand(26, 70), type: "fire" }));
      smoke(s, px, py, 50, "95,75,65");
      s.crater = { x: px, y: py + 70 };
    });
    once(s, "aftershock", 2.6, () => { quake(s, 20); sfx("slam"); });
    once(s, "dino", 3.1, () => emoji(s, "🦖", W + 40, H * 0.8, 80, { vx: -170, life: 3.5, flip: 1 }));
    s.back = () => {
      if (!s.crater) return;
      const g = c.createRadialGradient(s.crater.x, s.crater.y, 10, s.crater.x, s.crater.y, 170);
      g.addColorStop(0, "#ff7a1acc"); g.addColorStop(0.3, "#2a140acc"); g.addColorStop(1, "#0000");
      c.save(); c.translate(s.crater.x, s.crater.y); c.scale(1, 0.34); c.translate(-s.crater.x, -s.crater.y);
      c.fillStyle = g; c.beginPath(); c.arc(s.crater.x, s.crater.y, 170, 0, 7); c.fill(); c.restore();
    };
  },

  void(s, c) {
    const { W, H, t, paper } = s;
    const vx = W / 2, vy = H * 0.52;
    const open = ease(span(t, 0.4, 1.3)) * (1 - ease(span(t, 4, 4.5)));
    const pull = span(t, 1.2, 2.3);
    paper.x = mix(W / 2, vx, ease(pull));
    paper.y = mix(H * 0.24, vy, pull * pull);
    paper.sx = mix(1, 0.03, pull * pull) * (1 - Math.sin(pull * Math.PI) * 0.4);
    paper.sy = mix(1, 0.03, pull * pull) * (1 + Math.sin(pull * Math.PI) * 1.2);
    paper.rot = pull * pull * 14;
    once(s, "open", 0.5, () => sfx("zap"));
    once(s, "swallow", 2.3, () => { paper.visible = false; quake(s, 22); sfx("slam"); });
    if (t > 1.5 && t < 3.7) {
      every(s, "junk", 0.09, () => {
        const list = ["🛋️", "📺", "🐈", "🎄", "🚗", "🍗", "🧦", "📱", "🥘", "🪴", "⏰", "📚"];
        s.junk = s.junk || [];
        s.junk.push({ char: list[(Math.random() * list.length) | 0], a: rand(0, 6.3), r: Math.max(W, H) * 0.65, size: rand(34, 62), spin: rand(-6, 6) });
      });
      quake(s, 7);
    }
    once(s, "burp", 4.1, () => { s.flash = 0.6; sfx("burp"); emoji(s, "🧦", vx, vy, 60, { vx: 90, vy: -620, g: 1100, spin: 8, floor: H - 40 }); });
    s.back = () => {
      c.save();
      c.translate(vx, vy);
      for (let i = 0; i < 90; i++) {
        const a = i * 2.4 + t * (2 + (i % 5)), r = (44 + (i * 17) % 140) * open;
        c.strokeStyle = ["#ffae69", "#b58cff", "#8bdffc"][i % 3];
        c.globalAlpha = 0.75;
        c.lineWidth = 2 + (i % 4);
        c.beginPath(); c.ellipse(0, 0, r, r * 0.42, -0.25, a, a + 0.9); c.stroke();
      }
      c.globalAlpha = 1;
      c.shadowColor = "#b58cff"; c.shadowBlur = 40;
      c.fillStyle = "#000";
      c.beginPath(); c.arc(0, 0, 58 * open, 0, 7); c.fill();
      c.restore();
    };
    s.front = () => {
      (s.junk || []).forEach(j => {
        j.r -= s.dt * (180 + 90000 / Math.max(80, j.r));
        j.a += s.dt * (1.2 + 300 / Math.max(50, j.r));
        if (j.r > 20) drawEmoji(c, j.char, vx + Math.cos(j.a) * j.r, vy + Math.sin(j.a) * j.r * 0.7, j.size * Math.min(1, j.r / 180), j.a * j.spin * 0.3);
      });
    };
  },

  hippo(s, c) {
    const { W, H, t, paper } = s;
    const y = H * 0.46;
    paper.x = W / 2 + (t > 0.7 && t < 1.55 ? rand(-4, 4) : 0);
    paper.y = y;
    const enter = ease(span(t, 0.6, 1.55));
    const turn = t > 2.75;
    const leave = ease(span(t, 3.9, 4.8));
    const hx = turn ? mix(W / 2, -180, leave) : mix(W + 180, W / 2 + 10, enter);
    once(s, "stomp", 0.7, () => sfx("slam"));
    if (t > 0.65 && t < 1.5) every(s, "step", 0.22, () => { quake(s, 13); smoke(s, hx, y + 110, 4, "150,130,110"); });
    once(s, "chomp", 1.6, () => { quake(s, 34); sfx("chomp"); s.flash = 0.4; paper.visible = false; shatter(s, W / 2, y, 420, 3, 3, 0.55); });
    [1.95, 2.25, 2.55].forEach((when, i) => once(s, "chew" + i, when, () => { quake(s, 14); sfx("chomp"); burst(s, hx - 40, y + 30, 14, ["#eedfb8", "#fffdf4"], 330); }));
    once(s, "plop", 3.4, () => {
      sfx("splat"); quake(s, 26);
      emoji(s, "💩", W / 2 + 40, y + 60, 110, { vy: -120, g: 1500, floor: H * 0.76, bounce: 0.25, life: 5 });
      burst(s, W / 2 + 40, y + 70, 60, ["#8a5a2b", "#6b4220"], 520, { type: "dot" });
      for (let i = 0; i < 6; i++) s.splats.push({ x: rand(20, W - 20), y: rand(60, H * 0.7), r: rand(8, 26), drip: 0, color: "#6b4220" });
    });
    once(s, "flies", 3.8, () => { for (let i = 0; i < 5; i++) emoji(s, "🪰", W / 2 + rand(0, 80), H * 0.72, 22, { orbit: true, life: 6 }); });
    s.front = () => {
      const chewing = t > 1.6 && t < 2.75;
      const squash = chewing ? Math.sin(t * 21) * 0.12 : 0;
      const hop = t < 1.55 ? Math.abs(Math.sin(t * 14)) * 24 : 0;
      c.save();
      c.translate(hx, y + 10 - hop);
      c.scale(1 + squash, 1 - squash);
      drawEmoji(c, "🦛", 0, 0, t > 1.5 && t < 1.75 ? 290 : 235, 0, turn ? 1 : 1);
      c.restore();
      if (t > 3.0 && t < 3.4) drawEmoji(c, "💦", W / 2 + 80, y - 40, 44);
    };
  },

  ai(s, c) {
    const { W, H, t, paper } = s;
    paper.x = W / 2;
    paper.y = H * 0.4;
    const glitch = span(t, 0.7, 2.2);
    paper.glitch = t > 0.7 && t < 2.2 ? glitch : 0;
    s.back = () => {
      c.font = "700 15px monospace";
      for (let i = 0; i < W / 18; i++) {
        for (let j = 0; j < 14; j++) {
          const yy = ((t * (140 + (i * 37) % 170) + j * 20 + i * 97) % (H + 280)) - 140;
          c.fillStyle = `rgba(90,255,190,${(j / 14) * 0.55 * span(t, 0.3, 1)})`;
          c.fillText(String.fromCharCode(0x30a0 + ((i * 7 + j * 13 + ((t * 9) | 0)) % 90)), i * 18, yy);
        }
      }
    };
    once(s, "beep", 0.75, () => sfx("glitch"));
    once(s, "beep2", 1.4, () => sfx("glitch"));
    if (paper.glitch) quake(s, glitch * 9);
    once(s, "delete", 2.25, () => {
      sfx("zap"); s.flash = 0.7; paper.visible = false;
      emit(s, 420, i => ({ x: W / 2 - PAPER_W / 2 + (i % 28) * 10, y: H * 0.4 - PAPER_H / 2 + Math.floor(i / 28) * 11, vx: rand(-60, 60), vy: rand(-340, -40), g: 420, life: rand(0.7, 2), size: 8, color: i % 3 ? "#fff3d0" : "#5affbe", type: "pixel" }));
    });
    s.front = () => {
      const enter = ease(span(t, 2.4, 3));
      if (enter > 0) drawEmoji(c, "🤖", W / 2, mix(-90, H * 0.2, enter) + Math.sin(t * 5) * 8, 110, Math.sin(t * 3) * 0.1);
    };
  },

  pay(s, c) {
    const { W, H, t, paper } = s;
    const y = H * 0.58;
    paper.x = W / 2;
    paper.y = mix(H * 0.22, y + PAPER_H * 0.3, ease(span(t, 0.6, 1.7)));
    paper.sx = paper.sy = mix(1, 0.6, span(t, 0.6, 1.2));
    paper.clipBottom = y;
    once(s, "beep", 0.6, () => sfx("notify"));
    once(s, "in", 1.75, () => { paper.visible = false; sfx("right"); });
    once(s, "deny", 2.35, () => { sfx("wrong"); quake(s, 30); s.flash = 0.5; s.flashColor = "255,60,50"; });
    if (t > 2.4) every(s, "money", 0.035, () => emoji(s, ["💸", "💶", "🪙"][(Math.random() * 3) | 0], rand(0, W), -30, rand(26, 48), { vy: rand(90, 320), vx: rand(-60, 60), g: 240, spin: rand(-6, 6) }));
    s.front = () => {
      metal(c, W / 2 - 115, y, 230, 170, 22, 165);
      c.fillStyle = "#07070a"; c.fillRect(W / 2 - 92, y - 2, 184, 8);
      c.fillStyle = t > 2.35 ? "#3a0d0d" : "#08261e";
      c.beginPath(); c.roundRect(W / 2 - 90, y + 24, 180, 60, 10); c.fill();
      c.fillStyle = t > 2.35 ? "#ff6b5e" : "#6fffc4";
      c.font = "800 17px monospace"; c.textAlign = "center";
      c.fillText(t > 2.35 ? "DENEGADO" : t > 1.75 ? "PROCESANDO…" : "INSERTE DESEO", W / 2, y + 60);
      c.textAlign = "left";
      c.fillStyle = "#e9e4d6";
      for (let i = 0; i < 9; i++) c.fillRect(W / 2 - 66 + (i % 3) * 52, y + 100 + Math.floor(i / 3) * 20, 28, 12);
      if (t > 2.5) stampMark(c, "SIN FONDOS", W / 2, H * 0.3, -0.2, mix(3, 1.15, ease(span(t, 2.5, 2.75))));
    };
  },

  tax(s, c) {
    const { W, H, t, paper } = s;
    const py = H * 0.44;
    const drag = ease(span(t, 3.1, 4.1));
    paper.x = W / 2 + drag * W;
    paper.y = py;
    paper.rot = drag * 0.5;
    const stamps = [[1.0, "EMBARGADO", 0, 0, -0.22], [1.55, "RECARGO 20%", -52, 46, 0.18], [2.0, "REVISADO", 60, -44, -0.1], [2.35, "MOROSO", 10, 6, 0.3]];
    stamps.forEach(([when, text, dx, dy, rot], i) => once(s, "stamp" + i, when, () => {
      quake(s, 24); sfx("slam");
      const p = paper.canvas.getContext("2d");
      stampMark(p, text, PAPER_W / 2 + dx * 0.8, PAPER_H / 2 + dy, rot, 0.78);
      burst(s, W / 2 + dx, py + dy, 18, ["#e8382f"], 420, { type: "dot" });
    }));
    if (t > 2.5) every(s, "letters", 0.05, () => emoji(s, ["📄", "🧾", "📑", "✉️"][(Math.random() * 4) | 0], rand(0, W), -40, rand(30, 54), { vy: rand(120, 360), vx: rand(-90, 90), g: 200, spin: rand(-4, 4), floor: H - 24 }));
    once(s, "grab", 3.05, () => sfx("wrong"));
    s.front = () => {
      stamps.forEach(([when, , dx, dy]) => {
        const k = span(t, when - 0.22, when + 0.22);
        if (k <= 0 || k >= 1) return;
        const down = k < 0.5 ? Math.pow(k * 2, 2) : 1 - ease((k - 0.5) * 2);
        const sx = W / 2 + dx, sy = mix(-160, py + dy - 46, down);
        metal(c, sx - 18, sy - 110, 36, 80, 16, 20);
        metal(c, sx - 62, sy - 40, 124, 42, 8, 0);
      });
      if (t > 2.9 && t < 4.3) drawEmoji(c, "🕴️", paper.x + 160, py + 10, 120);
    };
  },

  alien(s, c) {
    const { W, H, t, paper } = s;
    const sway = Math.sin(t * 1.8) * 30;
    const leave = Math.pow(span(t, 3.3, 4), 3);
    const ux = W / 2 + sway * (1 - span(t, 1.2, 1.8)) + leave * W * 1.2;
    const uy = mix(-100, H * 0.2, ease(span(t, 0.4, 1.3))) - leave * H * 0.5;
    const lift = ease(span(t, 1.6, 2.9));
    paper.x = W / 2 + Math.sin(t * 8) * 22 * Math.sin(lift * Math.PI);
    paper.y = mix(H * 0.6, uy + 20, lift);
    paper.sx = paper.sy = mix(1, 0.1, lift * lift);
    paper.rot = lift * 7;
    once(s, "arrive", 0.5, () => sfx("ufo"));
    once(s, "beam", 1.55, () => { sfx("ufo"); quake(s, 8); });
    once(s, "got", 2.9, () => { paper.visible = false; sfx("pop"); });
    once(s, "swap", 3.25, () => {
      emoji(s, "🥟", ux, uy + 40, 150, { vy: 40, g: 1100, floor: H * 0.68, bounce: 0.45, spin: 3, life: 6 });
      sfx("fall");
    });
    once(s, "land", 3.9, () => { quake(s, 24); sfx("slam"); smoke(s, W / 2, H * 0.72, 18, "170,140,100"); });
    s.back = () => {
      const beam = span(t, 1.4, 1.7) * (1 - span(t, 2.9, 3.15));
      if (!beam) return;
      const g = c.createLinearGradient(0, uy, 0, H * 0.75);
      g.addColorStop(0, `rgba(160,255,235,${0.75 * beam})`); g.addColorStop(1, "rgba(160,255,235,0.05)");
      c.fillStyle = g;
      c.beginPath(); c.moveTo(ux - 40, uy + 30); c.lineTo(ux + 40, uy + 30); c.lineTo(ux + 160, H * 0.75); c.lineTo(ux - 160, H * 0.75); c.fill();
    };
    s.front = () => {
      drawEmoji(c, "🛸", ux, uy, 170, Math.sin(t * 9) * 0.07);
      if (t > 1.8) drawEmoji(c, "🐄", W * 0.16 + Math.sin(t * 2) * 14, mix(H * 0.78, H * 0.32, ease(span(t, 1.8, 3.4))), 64, t * 1.6 * (t < 3.4 ? 1 : 0));
    };
  },
};

// ---------- motor ----------

function updateStage(s, dt) {
  s.dt = dt;
  s.t += dt;
  s.shake *= Math.pow(0.012, dt);
  s.flash = Math.max(0, s.flash - dt * 2.4);
  if (s.ring) { s.ring.r += dt * 1100; if (s.ring.r > s.H) s.ring = null; }
  s.pieces.forEach(p => {
    p.vy += p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.g && p.y > p.floor) {
      p.y = p.floor;
      p.vy *= -0.28;
      p.vx *= 0.7;
      p.spin *= 0.55;
      p.flipSpeed *= 0.55;
    }
    p.rot += p.spin * dt;
    p.flip += p.flipSpeed * dt;
  });
  s.particles = s.particles.filter(p => {
    p.age += dt;
    const slow = Math.max(0, 1 - p.drag * dt);
    p.vx *= slow;
    p.vy = p.vy * slow + p.g * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.orbit) { p.x += Math.cos(p.age * 9 + p.rot) * 3; p.y += Math.sin(p.age * 13 + p.rot) * 2.4; }
    if (p.floor && p.y > p.floor) { p.y = p.floor; p.vy *= -(p.bounce || 0.35); p.vx *= 0.75; p.spin *= 0.6; }
    p.rot += p.type === "emoji" && !p.orbit ? p.spin * dt : 0;
    return p.age < p.life;
  });
  s.splats.forEach(splat => { splat.drip = Math.min(splat.r * 4, splat.drip + dt * splat.r * 1.3); });
}

function drawPaper(c, s) {
  const p = s.paper;
  if (!p.visible) return;
  c.save();
  if (p.clipBottom) { c.beginPath(); c.rect(0, -200, s.W, p.clipBottom + 200); c.clip(); }
  c.translate(p.x, p.y);
  c.rotate(p.rot);
  c.scale(p.sx, p.sy);
  c.shadowColor = "#000a";
  c.shadowBlur = 24;
  c.shadowOffsetY = 12;
  if (p.crumple) {
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2;
      const edgeX = Math.max(-1, Math.min(1, Math.cos(a) * 1.5)) * PAPER_W / 2;
      const edgeY = Math.max(-1, Math.min(1, Math.sin(a) * 1.5)) * PAPER_H / 2;
      const jag = 1 + ((i * 37) % 11 - 5) / 14 * p.crumple;
      c.lineTo(mix(edgeX, Math.cos(a) * 110, p.crumple) * jag, mix(edgeY, Math.sin(a) * 110, p.crumple) * jag);
    }
    c.closePath();
    c.fillStyle = "#eadfbc";
    c.fill();
    c.clip();
  }
  c.shadowColor = p.crumple ? "#0000" : "#000a";
  if (p.glitch) {
    for (let y = 0; y < PAPER_H; y += 10) {
      const off = Math.random() < p.glitch * 0.6 ? rand(-60, 60) * p.glitch : 0;
      c.drawImage(p.canvas, 0, y, PAPER_W, 10, -PAPER_W / 2 + off, y - PAPER_H / 2, PAPER_W, 10.5);
    }
  } else {
    c.drawImage(p.canvas, -PAPER_W / 2, -PAPER_H / 2);
  }
  if (p.crumple) {
    c.strokeStyle = `rgba(80,60,30,${p.crumple * 0.55})`;
    c.lineWidth = 2;
    for (let i = 0; i < 14; i++) { c.beginPath(); c.moveTo(((i * 71) % 220) - 110, ((i * 43) % 160) - 80); c.lineTo(((i * 113) % 220) - 110, ((i * 89) % 160) - 80); c.stroke(); }
  }
  c.restore();
}

const sprites = {};
function sprite(key, stops) {
  if (!sprites[key]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const c = canvas.getContext("2d");
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([at, color]) => g.addColorStop(at, color));
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
    sprites[key] = canvas;
  }
  return sprites[key];
}

function drawStage(s) {
  const c = s.context;
  const { W, H } = s;
  c.setTransform(s.dpr, 0, 0, s.dpr, 0, 0);
  const sky = c.createRadialGradient(W / 2, H * 0.42, 20, W / 2, H * 0.42, H);
  sky.addColorStop(0, "#2c2350");
  sky.addColorStop(1, "#07060e");
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.translate(rand(-s.shake, s.shake), rand(-s.shake, s.shake));
  s.back?.();
  drawPaper(c, s);
  s.pieces.forEach(p => {
    c.save();
    c.translate(p.x, p.y);
    c.rotate(p.rot);
    const flip = Math.cos(p.flip);
    c.scale(p.scale, p.scale * (Math.abs(flip) < 0.08 ? 0.08 : flip));
    c.beginPath();
    p.shape.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.clip();
    c.drawImage(s.paper.canvas, -p.sx, -p.sy);
    if (flip < 0) { c.fillStyle = "#d8c99f"; c.fill(); }
    c.restore();
  });
  s.front?.();
  s.particles.forEach(p => {
    const k = 1 - p.age / p.life;
    c.save();
    c.translate(p.x, p.y);
    c.globalAlpha = Math.min(1, k * 2.2);
    if (p.type === "emoji") drawEmoji(c, p.color, 0, 0, p.size, p.orbit ? 0 : p.rot);
    else if (p.type === "fire") {
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = Math.max(0, k);
      const radius = p.size * (0.35 + k * 0.65);
      const heat = Math.min(3, (k * 4) | 0);
      c.drawImage(sprite("fire" + heat, [[0, `rgba(255,${160 + heat * 30},${heat * 45},1)`], [1, "rgba(200,30,0,0)"]]), -radius, -radius, radius * 2, radius * 2);
    } else if (p.type === "smoke") {
      const radius = p.size * (1 + p.age * 1.3);
      c.globalAlpha = 0.5 * k;
      c.drawImage(sprite("smoke" + p.color, [[0, `rgba(${p.color},1)`], [1, `rgba(${p.color},0)`]]), -radius, -radius, radius * 2, radius * 2);
    } else {
      c.fillStyle = p.color;
      c.rotate(p.type === "pixel" ? 0 : p.rot + p.age * p.spin);
      if (p.type === "dot") { c.beginPath(); c.arc(0, 0, p.size / 2, 0, 7); c.fill(); }
      else c.fillRect(-p.size / 2, -p.size / 2, p.size, p.type === "shard" ? p.size * 1.7 : p.size);
    }
    c.restore();
  });
  s.splats.forEach(splat => {
    c.fillStyle = splat.color;
    c.globalAlpha = 0.9;
    c.beginPath(); c.arc(splat.x, splat.y, splat.r, 0, 7); c.fill();
    for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(splat.x + Math.cos(i * 2.2) * splat.r * 1.25, splat.y + Math.sin(i * 2.2) * splat.r * 1.25, splat.r * 0.2, 0, 7); c.fill(); }
    c.beginPath(); c.roundRect(splat.x - splat.r * 0.2, splat.y, splat.r * 0.4, splat.drip, splat.r * 0.2); c.fill();
    c.globalAlpha = 1;
  });
  if (s.ring) {
    c.strokeStyle = `rgba(255,235,200,${1 - s.ring.r / H})`;
    c.lineWidth = 14 * (1 - s.ring.r / H);
    c.beginPath(); c.arc(s.ring.x, s.ring.y, s.ring.r, 0, 7); c.stroke();
  }
  if (s.flash > 0) {
    c.fillStyle = `rgba(${s.flashColor},${s.flash})`;
    c.fillRect(-60, -60, W + 120, H + 120);
  }
}

function closeFate() {
  if (!fateStage) return;
  cancelAnimationFrame(fateStage.frame);
  window.removeEventListener("resize", fateStage.resize);
  fateStage.element.remove();
  const onClose = fateStage.onClose;
  fateStage = null;
  onClose?.();
}

// Lanza la escena. `extraHTML` es el juguete interactivo (IA o pago) que aparece al final.
function playFate(fate, wish, extraHTML, onClose) {
  closeFate();
  const element = document.createElement("div");
  element.className = "fate-stage";
  element.setAttribute("role", "dialog");
  element.setAttribute("aria-label", fate.title);
  element.innerHTML = `<canvas aria-hidden="true"></canvas><div class="fate-result" aria-live="polite"><span></span><strong></strong>${extraHTML}<button type="button" class="fate-close">Seguir sufriendo →</button></div><button type="button" class="fate-skip" aria-label="Cerrar">×</button>`;
  element.querySelector(".fate-result > span").textContent = fate.title;
  element.querySelector(".fate-result > strong").textContent = fate.text;
  document.body.appendChild(element);
  const canvas = element.querySelector("canvas");
  const W = STAGE_W, H = 780;
  const s = fateStage = {
    element, onClose, canvas, context: canvas.getContext("2d"), W, H, dpr: 1, t: 0, dt: 0, shake: 0, flash: 0, flashColor: "255,245,225",
    paper: { canvas: makePaper(wish), x: W / 2, y: H * 0.34, rot: 0, sx: 1, sy: 1, visible: true },
    pieces: [], particles: [], splats: [], done: {}, timers: {},
  };
  // El teclado del móvil suele estar cerrándose al lanzar: se vuelve a medir cuando cambia el tamaño.
  s.resize = () => {
    const width = element.clientWidth, height = element.clientHeight;
    s.dpr = Math.min(1.5, window.devicePixelRatio || 1) * width / STAGE_W;
    s.H = height * STAGE_W / width;
    canvas.width = Math.round(STAGE_W * s.dpr);
    canvas.height = Math.round(s.H * s.dpr);
  };
  s.resize();
  window.addEventListener("resize", s.resize);
  const scene = SCENES[fate.id];
  const result = element.querySelector(".fate-result");
  const showAt = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 4.3;
  s.tick = dt => {
    updateStage(s, dt);
    s.back = s.front = null;
    scene(s, s.context);
    if (s.t >= showAt) result.classList.add("is-visible");
  };
  // Si se pide menos movimiento, se salta directamente al resultado.
  if (!showAt) for (let i = 0; i < 300; i++) s.tick(1 / 60);
  let previous = performance.now();
  const loop = now => {
    if (fateStage !== s) return;
    let elapsed = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    while (elapsed > 0.001) {
      const step = Math.min(elapsed, 1 / 60);
      if (s.t < 9) s.tick(step);
      elapsed -= step;
    }
    drawStage(s);
    s.frame = requestAnimationFrame(loop);
  };
  s.frame = requestAnimationFrame(loop);
  element.querySelector(".fate-close").addEventListener("click", closeFate);
  element.querySelector(".fate-skip").addEventListener("click", closeFate);
  element.querySelector(".fate-close").focus({ preventScroll: true });
}
