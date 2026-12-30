// Juegos, efectos y sonidos del rebobinado. Los sonidos se generan en el navegador: no necesitan archivos.
let sfxContext = null;
let sfxMuted = false;
let effectTimers = [];

function setSfxMuted(muted) { sfxMuted = muted; }

function unlockSfx() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!sfxContext) sfxContext = new AudioContextClass();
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
  oscillator.connect(gain).connect(sfxContext.destination);
  oscillator.start(time);
  oscillator.stop(time + length);
}

function sfx(name) {
  if (sfxMuted || !sfxContext || sfxContext.state !== "running") return;
  if (name === "whoosh") tone(520, 140, 0, 0.16, "sine", 0.08);
  if (name === "pop") tone(420, 900, 0, 0.09, "triangle");
  if (name === "right") [523, 659, 784, 1046].forEach((note, i) => tone(note, note, i * 0.08, 0.18, "triangle"));
  if (name === "wrong") { tone(220, 150, 0, 0.22, "sawtooth", 0.12); tone(180, 90, 0.22, 0.4, "sawtooth", 0.12); }
  if (name === "stamp") { tone(160, 40, 0, 0.25, "square", 0.22); tone(90, 30, 0, 0.3, "sine", 0.3); }
  if (name === "notify") { tone(880, 880, 0, 0.09); tone(1320, 1320, 0.1, 0.14); }
  if (name === "destroy") { tone(700, 60, 0.7, 0.9, "sawtooth", 0.09); tone(120, 40, 1.6, 0.4, "square", 0.14); }
  if (name === "party") [392, 523, 659, 784, 659, 1046].forEach((note, i) => tone(note, note, i * 0.11, 0.22, "square", 0.07));
}

function later(callback, delay) { effectTimers.push(window.setTimeout(callback, delay)); }

function clearEffects() {
  effectTimers.forEach(window.clearTimeout);
  effectTimers = [];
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

  // Los números grandes suben desde cero, como un marcador.
  const big = root.querySelector(".big");
  const match = /^(\d+)(\D{0,2})$/.exec(slide.big);
  if (big && match) {
    const target = Number(match[1]);
    const started = performance.now();
    const count = () => {
      const t = Math.min(1, (performance.now() - started) / 900);
      big.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 3)))}${match[2]}`;
      if (t < 1) later(count, 30);
    };
    count();
  }
}

function celebrate() {
  const layer = document.createElement("div");
  layer.className = "confetti";
  layer.setAttribute("aria-hidden", "true");
  const colors = ["#ffd98a", "#ff9dcc", "#98d7ff", "#d7ff70", "#b7a4ff"];
  layer.innerHTML = Array.from({ length: 70 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 14) * 110}ms;animation-duration:${2200 + (i % 7) * 260}ms"></i>`).join("");
  document.body.appendChild(layer);
  later(() => sfx("party"), 250);
  later(() => layer.remove(), 6000);
}

function wrapText(context, text, x, y, maxWidth, lineHeight) {
  let line = "";
  String(text).split(/\s+/).forEach(word => {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      context.fillText(line, x, y);
      y += lineHeight;
      line = word;
    } else {
      line = candidate;
    }
  });
  context.fillText(line, x, y);
}
