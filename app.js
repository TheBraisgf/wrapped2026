const params = new URLSearchParams(location.search);
const slug = (params.get("person") || "").toLowerCase();
const personEntry = FAMILY_PEOPLE.find(person => person.slug === slug);
const deck = document.getElementById("deck");
const content = document.getElementById("content");
const progress = document.getElementById("progress");
const next = document.getElementById("next");
const hint = document.getElementById("hint");
const footer = document.getElementById("deck-footer");
const audioToggle = document.getElementById("audio-toggle");
const SHARED_AUDIO = "assets/audio/rebobinado-2026.mp3";
let person = null;
let step = -1;
let slides = [];
let song = null;

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function linkFor(id) { return `?person=${encodeURIComponent(id)}`; }

function renderLanding() {
  deck.className = "deck tone-dark cover";
  progress.innerHTML = "";
  content.innerHTML = `
    <div class="eyebrow">El año en familia · edición 2026</div>
    <div class="big landing-title">EL<br><em>REBOBINADO</em><span>2026</span></div>
    <h1>Seis personas.<br>Un año entero.</h1>
    <p>Momentos, pequeñas obsesiones, grandes logros y estadísticas muy nuestras.</p>
    <div class="host-label">Anfitriones máximos</div>
    <div class="hosts"><span class="host-chip">Noa</span><span class="host-chip">Brais</span></div>
    <h2 class="picker-title">¿Listos para rebobinar?</h2>
    <p class="picker-copy">Elige un nombre para volver a recorrer su 2026.</p>
    <nav class="select" aria-label="El rebobinado de cada persona">
      ${FAMILY_PEOPLE.map(p => `<a class="person-link" href="${linkFor(p.slug)}"><span>${esc(p.name)}</span><span aria-hidden="true">↗</span></a>`).join("")}
    </nav>`;
  footer.hidden = true;
}

function startSongFromGesture() {
  if (!song || !song.paused) return;
  song.play().then(() => {
    audioToggle.textContent = "Ⅱ";
    audioToggle.setAttribute("aria-label", "Pausar canción");
    audioToggle.classList.add("is-playing");
  }).catch(() => {
    audioToggle.textContent = "♫";
    audioToggle.setAttribute("aria-label", "Activar música");
    hint.textContent = "TOCA ♫ PARA ACTIVAR LA MÚSICA";
  });
}

function tryAutoplayOnEntry() {
  if (!song) return;
  song.play().then(() => {
    audioToggle.textContent = "Ⅱ";
    audioToggle.setAttribute("aria-label", "Pausar canción");
    audioToggle.classList.add("is-playing");
  }).catch(() => {
    audioToggle.textContent = "♫";
    audioToggle.setAttribute("aria-label", "Activar música");
    audioToggle.title = "Toca para activar la música";
    audioToggle.classList.add("needs-gesture");
    hint.textContent = "TOCA ♫ PARA ACTIVAR LA MÚSICA";
  });
}

function renderFinalMedia() {
  const media = person.finalMedia || {};
  if (!media.src) {
    return `<div class="final-media-placeholder"><span aria-hidden="true">✦</span><strong>Tu recuerdo final</strong><small>Añade una foto o un vídeo en people/${slug}.js</small></div>`;
  }
  if (media.type === "video") {
    return `<video class="final-media" src="${esc(media.src)}" ${media.poster ? `poster="${esc(media.poster)}"` : ""} controls playsinline preload="metadata" aria-label="Recuerdo final de ${esc(person.name)}"></video>`;
  }
  return `<img class="final-media" src="${esc(media.src)}" alt="Recuerdo final de ${esc(person.name)}" loading="lazy">`;
}

function renderVisual(visual) {
  if (!visual) return "";
  if (visual.type === "meter") {
    const value = Math.max(0, Math.min(100, Number(visual.value) || 0));
    return `<div class="visual meter"><div class="visual-caption"><span>${esc(visual.label)}</span><strong>${value}%</strong></div><div class="track"><i style="--target:${value}%"></i></div></div>`;
  }
  if (visual.type === "ring") {
    const value = Math.max(0, Math.min(100, Number(visual.value) || 0));
    return `<div class="visual ring-layout"><div class="ring" style="--value:${value}%"><strong>${value}%</strong></div><span>${esc(visual.label)}</span></div>`;
  }
  if (visual.type === "bars") {
    const items = visual.items || [];
    const max = Math.max(1, ...items.map(item => Number(item.value) || 0));
    return `<div class="visual bars">${items.map((item, index) => `<div class="bar-row" style="--delay:${index * 90}ms"><span>${esc(item.label)}</span><div class="track"><i style="--target:${Math.max(4, (Number(item.value) || 0) / max * 100)}%"></i></div><strong>${esc(item.value)}</strong></div>`).join("")}</div>`;
  }
  if (visual.type === "ranking") {
    return `<div class="visual ranking">${(visual.items || []).map((item, index) => `<div class="rank-row" style="--delay:${index * 80}ms"><b>0${index + 1}</b><span>${esc(item)}</span></div>`).join("")}</div>`;
  }
  return "";
}

function renderSlide() {
  const total = slides.length + 2;
  progress.innerHTML = Array.from({ length: total }, (_, i) => `<span class="bar"><b style="width:${i <= step + 1 ? 100 : 0}%"></b></span>`).join("");
  footer.hidden = false;
  if (step === -1) {
    deck.className = "deck tone-dark cover";
    content.innerHTML = `<div class="eyebrow">Tu rebobinado personal · 2026</div><div class="big">2026<em>.</em></div><h1>${esc(person.name)}<br>EL REBOBINADO</h1><p>${esc(person.intro)}</p><div class="host-label">Una edición de Noa y Brais</div>`;
    next.innerHTML = `Empezar <span aria-hidden="true">→</span>`;
    hint.textContent = "TU AÑO, OTRA VEZ";
    return;
  }
  if (step < slides.length) {
    const slide = slides[step];
    deck.className = `deck tone-${slide.tone}`;
    content.innerHTML = `<div class="eyebrow">${esc(slide.eyebrow)}</div><div class="big">${esc(slide.big)}</div><h1>${esc(slide.headline)}</h1><p>${esc(slide.body)}</p>${renderVisual(slide.visual)}`;
    next.innerHTML = `${step === slides.length - 1 ? "Ver el final" : "Continuar"} <span aria-hidden="true">→</span>`;
    hint.textContent = `${step + 1} / ${slides.length}`;
    return;
  }
  deck.className = "deck tone-dark closing";
  content.innerHTML = `<div class="eyebrow">El último recuerdo · 2026</div><div class="big">ASÍ FUE<br>2026.</div>${renderFinalMedia()}<h1>${esc(person.name)}, qué año.</h1><p>${esc(person.closing)}</p><div class="host-label">Nos vemos en 2027 · Noa y Brais</div>`;
  next.innerHTML = `Volver a verlo <span aria-hidden="true">↻</span>`;
  hint.textContent = "FIN DEL REBOBINADO";
}

function advance(direction = 1) {
  if (direction > 0) {
    if (step === -1) startSongFromGesture();
    step = step >= slides.length ? -1 : step + 1;
  } else {
    step = Math.max(-1, step - 1);
  }
  renderSlide();
}

function startPersonPage() {
  person = window.WRAPPED_PERSON;
  slides = person.slides;
  if (SHARED_AUDIO) {
    song = new Audio(SHARED_AUDIO);
    song.loop = true;
    song.preload = "auto";
    audioToggle.hidden = false;
    audioToggle.addEventListener("click", () => {
      if (song.paused) startSongFromGesture();
      else {
        song.pause();
        audioToggle.textContent = "♫";
        audioToggle.setAttribute("aria-label", "Reproducir canción");
        audioToggle.classList.remove("is-playing");
      }
    });
  }
  renderSlide();
  tryAutoplayOnEntry();
  next.addEventListener("click", () => advance());
  document.addEventListener("keydown", event => {
    if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); advance(); }
    if (event.key === "ArrowLeft") advance(-1);
  });
  let startX = 0;
  deck.addEventListener("touchstart", event => { startX = event.changedTouches[0].clientX; }, { passive: true });
  deck.addEventListener("touchend", event => {
    const distance = event.changedTouches[0].clientX - startX;
    if (Math.abs(distance) > 55) advance(distance < 0 ? 1 : -1);
  }, { passive: true });
}

if (!personEntry) {
  renderLanding();
} else {
  const script = document.createElement("script");
  script.src = `people/${encodeURIComponent(personEntry.slug)}.js`;
  script.onload = startPersonPage;
  script.onerror = renderLanding;
  document.head.appendChild(script);
}
