// El show de las diapositivas: cortinillas de rebobinado, texto cinético, lluvia de emojis y golpes de efecto.
// Todo se anima con transform y opacity para que vaya fluido en el móvil.

// Emojis de cada diapositiva, en orden. Se pueden cambiar en el archivo de la persona con `emojis: "🔑 🧦"`.
const SHOW_EMOJIS = {
  "jose-luis": ["🚙 ✨ 🔑", "🚪 💥 📦", "🍕 🚗 🛰️", "🔊 😤 💢", "⚽ 💙 🏆", "🎾 💨 😅", "🚁 🎥 🐾", "🪚 🪵 🗓️"],
  loli: ["🥩 🔪 🍢", "🚙 🔑 🚫", "📦 🛍️ 📱", "🐶 🐱 🐾", "💍 😤 ⚖️", "🎄 🍽️ ✨", "🏡 📦 🐾", "🗓️ 🚗 🎉"],
  breogan: ["🏍️ 🎂 🏔️", "💻 🐛 📶", "🏎️ 🔧 💸", "🔌 🖨️ 🤖", "🏥 🩹 ✂️", "🎮 🐍 🧟", "🍕 🎬 😂", "🤝 🐶 ❤️"],
  "ana-karla": ["📄 🌮 🎉", "📣 😩 💘", "⚔️ 🪙 ⛵", "🐶 🤫 🔊", "💻 🤖 📊", "🎨 🐎 🌺", "🎂 🥂 ✨", "🌮 🎺 🎉"],
  noa: ["💍 🤍 🥂", "📚 🔖 🧶", "😂 🤣 💙", "🚄 🧶 🦁", "💪 🏋️ 🔥", "📦 🐱 ✏️", "🍔 🍕 🥖", "🤠 🐄 🌾"],
  brais: ["💍 🤍 🥂", "🎬 🍔 🎆", "👴 🦯 📅", "🐶 👃 🔎", "🎥 🔴 👋", "👻 🤖 🖨️", "🦇 📚 ✍️", "💪 🏋️ 🔥"],
};

const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let showTimers = [];
function showLater(callback, delay) { showTimers.push(window.setTimeout(callback, delay)); }
function clearShow() {
  showTimers.forEach(window.clearTimeout);
  showTimers = [];
  document.querySelectorAll(".show-layer, .flash-fx").forEach(element => element.remove());
}

// Evita palabras viudas uniendo las dos últimas cuando son cortas.
function tidy(text) {
  return String(text ?? "").replace(/(\S+) (\S+)$/, (all, a, b) => (all.length <= 16 ? `${a}\u00a0${b}` : all));
}

function animate(element, frames, options) {
  if (element && !calm()) element.animate(frames, { fill: "backwards", easing: "cubic-bezier(.2,1.35,.35,1)", ...options });
}

// Trocea un texto en palabras (y opcionalmente letras) sin cambiar cómo se parte en líneas.
function splitText(element, byLetter) {
  if (!element) return [];
  const units = [];
  const words = element.textContent.split(" ");
  element.textContent = "";
  words.forEach((word, i) => {
    const span = document.createElement("span");
    span.className = "kin-word";
    if (byLetter) {
      [...word].forEach(letter => {
        const piece = document.createElement("span");
        piece.className = "kin-letter";
        piece.textContent = letter;
        span.appendChild(piece);
        units.push(piece);
      });
    } else {
      span.textContent = word;
      units.push(span);
    }
    element.appendChild(span);
    if (i < words.length - 1) element.appendChild(document.createTextNode(" "));
  });
  return units;
}

function shakeDeck(strength = 8) {
  if (calm()) return;
  const host = document.getElementById("content");
  host.animate([0, 1, -0.8, 0.6, -0.4, 0.2, 0].map(k => ({ translate: `${k * strength}px ${-k * strength * 0.6}px` })), { duration: 420, easing: "linear" });
  if (navigator.vibrate) navigator.vibrate(30);
}

function flashDeck(color = "#fff") {
  if (calm()) return;
  const flash = document.createElement("div");
  flash.className = "flash-fx";
  flash.style.background = color;
  document.getElementById("deck").appendChild(flash);
  flash.animate([{ opacity: 0.75 }, { opacity: 0 }], { duration: 380, easing: "ease-out" }).onfinish = () => flash.remove();
}

function popEmojis(x, y, emojis, count = 16, power = 170) {
  if (calm()) return;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("span");
    piece.className = "pop-fx";
    piece.textContent = emojis[i % emojis.length];
    piece.style.left = `${x}px`;
    piece.style.top = `${y}px`;
    piece.style.fontSize = `${18 + Math.random() * 22}px`;
    document.body.appendChild(piece);
    const angle = (i / count) * Math.PI * 2 + Math.random();
    const reach = power * (0.45 + Math.random() * 0.75);
    const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach - 60;
    const spin = Math.random() * 720 - 360;
    piece.animate([
      { transform: "translate(-50%,-50%) scale(.2)", opacity: 1 },
      { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) rotate(${spin * 0.6}deg) scale(1.15)`, opacity: 1, offset: 0.55 },
      { transform: `translate(calc(-50% + ${dx * 1.15}px), calc(-50% + ${dy + 190}px)) rotate(${spin}deg) scale(.8)`, opacity: 0 },
    ], { duration: 1100 + Math.random() * 500, easing: "cubic-bezier(.2,.7,.4,1)" }).onfinish = () => piece.remove();
  }
}

function popFrom(element, emojis, count, power) {
  if (!element) return;
  const box = element.getBoundingClientRect();
  popEmojis(box.left + box.width / 2, box.top + box.height / 2, emojis, count, power);
}

function backdrop(emojis) {
  const layer = document.createElement("div");
  layer.className = "show-layer";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = `<div class="rays"></div>` + Array.from({ length: 11 }, (_, i) =>
    `<span style="left:${i % 2 ? 87 + (i * 3) % 9 : (i * 3) % 7}%;font-size:${20 + (i % 4) * 9}px;animation-duration:${7 + (i % 5) * 1.7}s;animation-delay:${-i * 1.3}s">${emojis[i % emojis.length]}</span>`).join("");
  document.getElementById("deck").appendChild(layer);
}

// Cortinilla de rebobinado entre pantallas.
function wipe(direction) {
  if (calm()) return;
  const deck = document.getElementById("deck");
  const layer = document.createElement("div");
  layer.className = "wipe-fx";
  layer.innerHTML = `<i></i><i></i><i></i><b>${direction > 0 ? "▶▶" : "◀◀"}</b>`;
  deck.appendChild(layer);
  layer.querySelectorAll("i").forEach((band, i) => band.animate(
    [{ transform: `translateX(${direction * 115}%) skewX(-14deg)` }, { transform: "translateX(0) skewX(-14deg)", offset: 0.45 }, { transform: `translateX(${direction * -125}%) skewX(-14deg)` }],
    { duration: 430, delay: i * 45, easing: "ease-in-out", fill: "both" }));
  layer.querySelector("b").animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.2, offset: 0.45 }, { opacity: 0, scale: 2 }], { duration: 480, fill: "both" });
  window.setTimeout(() => layer.remove(), 650);
}

// Siete maneras de estampar el dato grande, para que no haya dos diapositivas seguidas iguales.
const ENTRANCES = [
  { frames: [{ opacity: 0, transform: "scale(3.4)" }, { opacity: 1, transform: "scale(1)" }], stagger: 45 },
  { frames: [{ opacity: 0, transform: "translateY(-260%) rotate(-40deg)" }, { opacity: 1, transform: "none" }], stagger: 60 },
  { frames: [{ opacity: 0, transform: "rotateY(100deg) scale(.4)" }, { opacity: 1, transform: "none" }], stagger: 55 },
  { frames: [{ opacity: 0, transform: "translateX(240%) skewX(-35deg)" }, { opacity: 1, transform: "none" }], stagger: 40 },
  { frames: [{ opacity: 0, transform: "scale(0) rotate(360deg)" }, { opacity: 1, transform: "none" }], stagger: 50 },
  { frames: [{ opacity: 0, transform: "translateY(180%) scaleY(2.4)" }, { opacity: 1, transform: "none" }], stagger: 35 },
  { frames: [{ opacity: 0, transform: "translate(-40%, 80%) rotate(70deg) scale(2)" }, { opacity: 1, transform: "none" }], stagger: 50 },
];

function fitSlide(content) {
  const deck = document.getElementById("deck");
  const padding = parseFloat(getComputedStyle(deck.parentElement).paddingTop) * 2;
  // offsetHeight y no scrollHeight: así las animaciones en marcha no cuentan.
  const overflows = () => deck.offsetHeight > Math.max(Math.min(860, window.innerHeight - padding), 520) + 1;
  // La imagen se enseña siempre entera: cuando falta sitio se hace más pequeña, nunca se recorta.
  const art = content.querySelector(".slide-art:not([hidden])");
  const limit = Math.max(Math.min(860, window.innerHeight - padding), 520);
  const shrinkArt = floor => {
    if (!art) return;
    art.style.removeProperty("--art-h");
    const excess = deck.offsetHeight - limit;
    if (excess > 0) art.style.setProperty("--art-h", `${Math.max(floor, art.offsetHeight - excess)}px`);
  };
  shrinkArt(210);
  if (overflows()) { content.classList.add("tight"); shrinkArt(170); }
  if (overflows()) { content.classList.add("tighter"); shrinkArt(96); }
}

function countUp(element, delay) {
  const match = element && /^(\d+)(%?)$/.exec(element.textContent.trim());
  if (!match || calm()) return;
  const target = Number(match[1]);
  element.textContent = `0${match[2]}`;
  showLater(() => {
    const started = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - started) / 850);
      element.textContent = `${Math.round(target * (1 - Math.pow(1 - t, 3)))}${match[2]}`;
      if (t < 1) showLater(tick, 30);
    };
    tick();
  }, delay);
}

function stageSlide(content, slide, slug, index) {
  clearShow();
  const emojis = (slide.emojis || SHOW_EMOJIS[slug]?.[index] || "✨ 🎉 ⭐").split(" ");
  const eyebrow = content.querySelector(".eyebrow");
  const big = content.querySelector(".big");
  const headline = content.querySelector("h1");
  const body = content.querySelector("h1 + p");
  const art = content.querySelector(".slide-art");
  content.querySelectorAll(".quiz button, .quiz-question, .rank-row span, .bar-row > span, .visual-caption span, .ring-layout span, .notification span").forEach(element => { element.textContent = tidy(element.textContent); });
  fitSlide(content);
  backdrop(emojis);

  animate(eyebrow, [{ opacity: 0, transform: "translateX(-60%)", letterSpacing: ".6em" }, { opacity: 1, transform: "none" }], { duration: 450, delay: 120 });
  animate(art, [{ opacity: 0, transform: "translateY(-40%) rotate(-14deg) scale(1.3)" }, { opacity: 1, transform: "none" }], { duration: 650, delay: 180 });

  const bigDelay = 330;
  const entrance = ENTRANCES[index % ENTRANCES.length];
  const numeric = /^\d+\D{0,2}$/.test(slide.big);
  const letters = numeric ? [big] : splitText(big, true);
  const stagger = Math.min(entrance.stagger, 420 / letters.length);
  letters.forEach((letter, i) => animate(letter, entrance.frames, { duration: 520, delay: bigDelay + i * stagger }));
  // Aquí y no antes: clearShow() cancela los temporizadores y el número se quedaría en 0.
  countUp(big, bigDelay);
  content.querySelectorAll(".bar-row, .rank-row, .quiz > button").forEach((row, i) => showLater(() => sfx("tick"), 1700 + i * 130));
  const landed = bigDelay + letters.length * stagger + 280;
  showLater(() => {
    shakeDeck(9);
    popFrom(big, emojis, 15, 180);
    sfx("slam");
    big.classList.add("is-alive");
  }, calm() ? 0 : landed);

  const words = splitText(headline, false);
  words.forEach((word, i) => animate(word, [{ opacity: 0, transform: "translateY(110%) rotate(9deg) scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: landed + 80 + i * 75 }));
  const headlineDone = landed + 80 + words.length * 75 + 260;
  animate(body, [{ opacity: 0, transform: "translateY(22px)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: headlineDone, easing: "ease-out" });

  const after = headlineDone + 420;
  content.querySelectorAll(".bar-row, .rank-row, .quiz > *:not([hidden])").forEach((row, i) =>
    animate(row, [{ opacity: 0, transform: `translateX(${i % 2 ? 120 : -120}%) rotate(${i % 2 ? 6 : -6}deg)` }, { opacity: 1, transform: "none" }], { duration: 520, delay: after + i * 130 }));
  content.querySelectorAll(".meter, .ring-layout, .reveal").forEach(element =>
    animate(element, [{ opacity: 0, transform: "scale(.3)" }, { opacity: 1, transform: "none" }], { duration: 500, delay: after }));
  content.querySelectorAll(".track i").forEach((bar, i) => { bar.style.animationDelay = `${(after + i * 130 + 150) / 1000}s`; });
  const ring = content.querySelector(".ring");
  animate(ring, [{ transform: "rotate(-540deg) scale(.4)" }, { transform: "none" }], { duration: 1100, delay: after });
  content.querySelectorAll(".bar-row strong, .visual-caption strong, .ring strong").forEach((number, i) => countUp(number, after + i * 130));

  content.querySelector(".quiz")?.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button) return;
    if (Number(button.dataset.option) === slide.quiz.answer) { flashDeck("#7dffa8"); popFrom(button, ["🎉", "✅", "🏆", ...emojis], 26, 220); }
    else { flashDeck("#ff4d42"); shakeDeck(16); popFrom(button, ["❌", "🤡", "💀"], 14, 160); }
    showLater(() => fitSlide(content), 30);
  });
  content.querySelector(".reveal-button")?.addEventListener("click", () => {
    flashDeck(); shakeDeck(12);
    popFrom(content.querySelector(".reveal"), ["💥", ...emojis], 24, 220);
    showLater(() => fitSlide(content), 30);
  });
  if (slide.stamp) showLater(() => { shakeDeck(15); flashDeck("#ff8a80"); popFrom(content.querySelector(".stamp"), ["💥", "⭐", ...emojis], 20, 190); }, 1960);
}

function stageIntro(content, slug) {
  clearShow();
  const emojis = (SHOW_EMOJIS[slug] || ["✨"]).map(group => group.split(" ")[0]);
  backdrop(emojis);
  // El año se rebobina hasta llegar a 2026.
  const year = content.querySelector(".intro-year");
  if (year && !calm()) {
    const final = year.innerHTML;
    sfx("rewind");
    for (let i = 0; i < 14; i++) showLater(() => { year.innerHTML = `${2040 - i}<em>.</em>`; }, i * 65);
    showLater(() => { year.innerHTML = final; shakeDeck(12); popFrom(year, emojis, 22, 220); }, 14 * 65);
  }
}

function stageClosing(content) {
  clearShow();
  backdrop(["🎆", "🥂", "🍇", "✨", "🎉"]);
  showLater(() => sfx("sparkle"), 500);
  animate(content.querySelector(".postcard-preview"), [{ opacity: 0, transform: "perspective(900px) rotateY(180deg) scale(.3)" }, { opacity: 1, transform: "none" }], { duration: 900, delay: 200 });
  [350, 1100, 1900, 2800].forEach((delay, i) => showLater(() => popEmojis(window.innerWidth * [0.2, 0.8, 0.35, 0.7][i], window.innerHeight * [0.25, 0.2, 0.15, 0.3][i], ["🎆", "✨", "🎉", "⭐"], 18, 180), delay));
}
