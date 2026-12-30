// Juegos, efectos y sonidos del rebobinado. Los sonidos se generan en el navegador: no necesitan archivos.
let sfxContext = null;
let sfxBus = null;
let sfxMuted = false;
let effectTimers = [];

function setSfxMuted(muted) { sfxMuted = muted; }

function unlockSfx() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!sfxContext) {
    sfxContext = new AudioContextClass();
    // Un limitador para que varios efectos a la vez no saturen el altavoz del móvil.
    sfxBus = sfxContext.createDynamicsCompressor();
    sfxBus.threshold.value = -14;
    sfxBus.ratio.value = 6;
    sfxBus.connect(sfxContext.destination);
  }
  if (sfxContext.state === "suspended") sfxContext.resume();
}
["pointerdown", "touchend", "keydown"].forEach(type => document.addEventListener(type, unlockSfx, { capture: true, passive: true }));

function tone(from, to, start, length, type = "sine", volume = 0.18) {
  const oscillator = sfxContext.createOscillator();
  const gain = sfxContext.createGain();
  const time = sfxContext.currentTime + start;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, time);
  oscillator.frequency.exponentialRampToValueAtTime(to, time + length);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  oscillator.connect(gain).connect(sfxBus);
  oscillator.start(time);
  oscillator.stop(time + length);
}

function sfx(name) {
  if (sfxMuted || !sfxContext || sfxContext.state !== "running") return;
  if (name === "whoosh") { noise(0, 0.24, 500, 3800, 0.09, "bandpass"); tone(520, 140, 0, 0.16, "sine", 0.06); }
  if (name === "back") { noise(0, 0.24, 3800, 500, 0.09, "bandpass"); tone(140, 420, 0, 0.16, "sine", 0.06); }
  // Cascabeles: ráfagas agudas muy cortas.
  if (name === "bells") for (let i = 0; i < 7; i++) { noise(i * 0.085, 0.07, 7600, 9800, i % 2 ? 0.05 : 0.09, "bandpass"); tone(2637, 2637, i * 0.085, 0.07, "sine", 0.018); }
  // Cinta rebobinando.
  if (name === "rewind") for (let i = 0; i < 13; i++) tone(500 + i * 120, 900 + i * 150, i * 0.066, 0.05, "square", 0.025);
  if (name === "tick") tone(1250, 900, 0, 0.035, "triangle", 0.06);
  if (name === "sparkle") [1568, 2093, 2637, 3136, 4186].forEach((note, i) => tone(note, note, i * 0.07, 0.25, "sine", 0.045));
  if (name === "send") { noise(0, 0.4, 400, 5200, 0.14, "bandpass"); tone(220, 990, 0, 0.35, "triangle", 0.1); }
  if (name === "pause") tone(440, 110, 0, 0.18, "triangle", 0.1);
  if (name === "resume") tone(160, 520, 0, 0.14, "triangle", 0.08);
  if (name === "roll") for (let i = 0; i < 30; i++) noise(i * 0.045, 0.05, 1900, 300, 0.08 + i * 0.006);
  if (name === "tape") {
    noise(0, 2.3, 900, 3600, 0.05, "bandpass");
    for (let i = 0; i < 26; i++) tone(1500 - i * 40, 700 - i * 18, i * 0.085, 0.06, "square", 0.022);
  }
  if (name === "clunk") { noise(0, 0.08, 1800, 200, 0.3); tone(120, 50, 0, 0.16, "square", 0.2); }
  if (name === "fireworks") [0, 0.23, 0.47, 0.7, 0.9].forEach((at, burst) => {
    noise(at, 0.55, 1600, 90, 0.34);
    tone(130, 35, at, 0.35, "sine", 0.22);
    for (let i = 0; i < 7; i++) noise(at + 0.14 + Math.random() * 0.55, 0.03, 5000, 2200, 0.09, "highpass");
    if (burst < 2) tone(600, 2000, at, 0.22, "sine", 0.04);
  });
  if (name === "alarm") for (let i = 0; i < 8; i++) { const at = i * 0.16 + (i > 3 ? 0.24 : 0); tone(1760, 1760, at, 0.11, "square", 0.22); tone(2217, 2217, at, 0.11, "square", 0.14); }
  if (name === "pop") tone(420, 900, 0, 0.09, "triangle");
  if (name === "right") [523, 659, 784, 1046].forEach((note, i) => tone(note, note, i * 0.08, 0.18, "triangle"));
  if (name === "wrong") { tone(220, 150, 0, 0.22, "sawtooth", 0.12); tone(180, 90, 0.22, 0.4, "sawtooth", 0.12); }
  if (name === "stamp") { tone(160, 40, 0, 0.25, "square", 0.22); tone(90, 30, 0, 0.3, "sine", 0.3); }
  if (name === "notify") { tone(880, 880, 0, 0.09); tone(1320, 1320, 0.1, 0.14); }
  if (name === "boom") { noise(0, 0.9, 900, 60, 0.5); tone(110, 30, 0, 0.7, "sine", 0.4); }
  if (name === "slam") { noise(0, 0.22, 1400, 120, 0.35); tone(140, 40, 0, 0.25, "square", 0.2); }
  if (name === "tear") noise(0, 0.18, 5200, 1400, 0.2);
  if (name === "fire") noise(0, 1.4, 700, 1900, 0.14);
  if (name === "clang") [520, 787, 1190].forEach(f => tone(f, f * 0.98, 0, 0.5, "square", 0.05));
  if (name === "zap") tone(120, 2200, 0, 0.7, "sawtooth", 0.08);
  if (name === "fall") tone(1500, 180, 0, 1.05, "sine", 0.12);
  if (name === "motor") { tone(95, 130, 0, 0.24, "sawtooth", 0.1); noise(0, 0.2, 2400, 1800, 0.08); }
  if (name === "chomp") { noise(0, 0.12, 900, 200, 0.4); tone(200, 60, 0, 0.14, "square", 0.18); }
  if (name === "splat") { noise(0, 0.35, 600, 90, 0.45); tone(180, 45, 0, 0.3, "sine", 0.3); }
  if (name === "burp") tone(160, 55, 0, 0.6, "sawtooth", 0.2);
  if (name === "glitch") for (let i = 0; i < 6; i++) tone(200 + Math.random() * 1600, 100 + Math.random() * 900, i * 0.06, 0.05, "square", 0.07);
  if (name === "ufo") for (let i = 0; i < 6; i++) tone(i % 2 ? 900 : 500, i % 2 ? 500 : 900, i * 0.14, 0.14, "sine", 0.09);
  if (name === "party") [392, 523, 659, 784, 659, 1046].forEach((note, i) => tone(note, note, i * 0.11, 0.22, "square", 0.07));
}

function noise(start, length, from, to, volume, type = "lowpass") {
  const buffer = sfxContext.createBuffer(1, Math.ceil(sfxContext.sampleRate * length), sfxContext.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = sfxContext.createBufferSource();
  const filter = sfxContext.createBiquadFilter();
  const gain = sfxContext.createGain();
  const time = sfxContext.currentTime + start;
  source.buffer = buffer;
  filter.type = type;
  filter.frequency.setValueAtTime(from, time);
  filter.frequency.exponentialRampToValueAtTime(to, time + length);
  gain.gain.setValueAtTime(volume, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + length);
  source.connect(filter).connect(gain).connect(sfxBus);
  source.start(time);
}

function later(callback, delay) { effectTimers.push(window.setTimeout(callback, delay)); }

function clearEffects() {
  effectTimers.forEach(window.clearTimeout);
  effectTimers = [];
  if (typeof closeFate === "function") closeFate();
  if (typeof clearShow === "function") clearShow();
  document.querySelectorAll(".confetti").forEach(element => element.remove());
}

function renderExtras(slide) {
  let html = "";
  if (slide.notifications) {
    html += `<div class="notifications">${slide.notifications.map(item => `<div class="notification" hidden><b>${esc(item.app)}</b><span>${esc(item.text)}</span></div>`).join("")}</div>`;
  }
  if (slide.quiz) {
    html += `<div class="quiz"><strong class="quiz-question">${esc(slide.quiz.question)}</strong>${slide.quiz.options.map((option, i) => `<button type="button" data-option="${i}">${esc(option)}</button>`).join("")}<p class="quiz-comeback" aria-live="polite" hidden></p></div>`;
  }
  if (slide.reveal) {
    html += `<div class="reveal"><button type="button" class="reveal-button">${esc(slide.reveal.button)}</button><p class="reveal-text" aria-live="polite" hidden>${esc(slide.reveal.text)}</p></div>`;
  }
  if (slide.stamp) html += `<div class="stamp" hidden>${esc(slide.stamp)}</div>`;
  return html;
}

function activateExtras(root, slide) {
  root.querySelectorAll(".notification").forEach((element, index) => {
    later(() => { element.hidden = false; sfx("notify"); }, 1300 + index * 900);
  });

  const quiz = root.querySelector(".quiz");
  if (quiz) {
    const buttons = [...quiz.querySelectorAll("button")];
    buttons.forEach((button, index) => button.addEventListener("click", () => {
      const right = index === slide.quiz.answer;
      buttons.forEach((other, i) => {
        other.disabled = true;
        if (i === slide.quiz.answer) other.classList.add("is-right");
      });
      if (!right) button.classList.add("is-wrong");
      const comeback = quiz.querySelector(".quiz-comeback");
      comeback.textContent = `${right ? "✅" : "❌"} ${slide.quiz.comeback}`;
      comeback.hidden = false;
      sfx(right ? "right" : "wrong");
      comeback.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }));
  }

  const reveal = root.querySelector(".reveal-button");
  if (reveal) reveal.addEventListener("click", () => {
    const text = root.querySelector(".reveal-text");
    reveal.hidden = true;
    text.hidden = false;
    sfx("pop");
    text.scrollIntoView({ block: "nearest", behavior: "smooth" });
  });

  const stamp = root.querySelector(".stamp");
  if (stamp) later(() => { stamp.hidden = false; sfx("stamp"); }, 1700);
}

function celebrate(sound = "party") {
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  const colors = ["#ffd98a", "#ff9dcc", "#98d7ff", "#d7ff70", "#b7a4ff"];
  layer.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 14) * 110}ms;animation-duration:${2200 + (i % 7) * 260}ms"></i>`).join("");
  document.body.appendChild(layer);
  later(() => sfx(sound), 250);
  later(() => layer.remove(), 6000);
}

// Reparte en líneas equilibradas, sin palabras sueltas. Solo parte por espacios normales.
function wrapText(context, text, x, y, maxWidth, lineHeight) {
  const words = String(text).split(/ +/);
  const layout = width => words.reduce((lines, word) => {
    const candidate = lines.length ? `${lines[lines.length - 1]} ${word}` : word;
    if (lines.length && context.measureText(candidate).width <= width) lines[lines.length - 1] = candidate;
    else lines.push(word);
    return lines;
  }, []);
  let width = maxWidth;
  let lines = layout(width);
  while (width > maxWidth * 0.5 && layout(width - 10).length === lines.length) lines = layout(width -= 10);
  lines.forEach((line, i) => context.fillText(line, x, y + i * lineHeight));
}
