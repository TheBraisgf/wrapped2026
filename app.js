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
const personBadge = document.getElementById("person-badge");
const edition = document.querySelector(".edition");
const AUDIO_PLAYLIST = "assets/audio/playlist.json";
const FALLBACK_AUDIO = "assets/audio/rebobinado-2026.mp3";
const ENDING_AUDIO = "assets/audio/auron-navidad.mp3";
let person = null;
let step = -1;
let slides = [];
let song = null;
let playlist = [];
let shuffleBag = [];
let currentTrack = -1;
let playlistReady = Promise.resolve();
let volumeTimer = null;
let endingAudio = false;
let userPausedAudio = false;

function esc(value) {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}
function linkFor(id) { return `?person=${encodeURIComponent(id)}`; }
function personColor(id) {
  // Give every story its own stable Spotify-like color wash.
  const palettes = { "jose-luis": 18, "dolores-angeles": 342, breogan: 42, "ana-karla": 192, noa: 112, brais: 267 };
  return palettes[id] ?? 272;
}
function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}
function imagePath(index) { return `assets/slides/${personEntry.slug}-${String(index).padStart(2, "0")}.webp`; }
function avatarImagePath(slug) { return `assets/slides/${slug}-00.png`; }
function activateAvatars(root) {
  root.querySelectorAll("[data-avatar-src]").forEach(image => {
    image.addEventListener("error", () => {
      if (!image.dataset.webpFallback) {
        image.dataset.webpFallback = "true";
        image.src = image.dataset.avatarSrc.replace(/\.png$/, ".webp");
      } else {
        image.hidden = true;
      }
    });
    image.src = image.dataset.avatarSrc;
  });
}
function renderAvatar(slug, name, className = "") {
  return `<span class="avatar ${className}"><span class="avatar-initials">${esc(initials(name))}</span><img data-avatar-src="${avatarImagePath(slug)}" alt="" loading="lazy"></span>`;
}
function renderPersonBadge(slug, name) {
  personBadge.innerHTML = `${renderAvatar(slug, name)}<span>${esc(name)}</span>`;
  personBadge.hidden = false;
  activateAvatars(personBadge);
}
function fitBigText() {
  content.querySelectorAll(".big:not(.landing-title)").forEach(element => {
    element.style.fontSize = "";
    let size = parseFloat(getComputedStyle(element).fontSize);
    const minSize = 30;
    while (element.scrollWidth > element.clientWidth + 1 && size > minSize) {
      size = Math.max(minSize, size - 2);
      element.style.fontSize = `${size}px`;
    }
  });
}
function renderSlideImage(index, alt) {
  const src = imagePath(index);
  return `<figure class="slide-art"><img src="${src}" alt="${esc(alt)}" loading="lazy" onload="this.nextElementSibling.hidden=true" onerror="this.hidden=true"><figcaption>Imagen pendiente · ${src}</figcaption></figure>`;
}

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
      ${FAMILY_PEOPLE.map(p => `<a class="person-link" style="--person-hue:${personColor(p.slug)}" href="${linkFor(p.slug)}"><span class="person-link-person">${renderAvatar(p.slug, p.name, "picker-avatar")}<span class="person-name">${esc(p.name)}</span></span><span aria-hidden="true">↗</span></a>`).join("")}
    </nav>`;
  footer.hidden = true;
  personBadge.hidden = true;
  edition.hidden = false;
  activateAvatars(content);
}

function setAudioPlaying(playing) {
  audioToggle.textContent = playing ? "Ⅱ" : "♫";
  audioToggle.setAttribute("aria-label", playing ? "Pausar música" : "Reproducir música" );
  audioToggle.classList.toggle("is-playing", playing);
  audioToggle.classList.remove("needs-gesture");
}

async function loadPlaylist() {
  try {
    const response = await fetch(AUDIO_PLAYLIST, { cache: "no-cache" });
    if (!response.ok) throw new Error("No se pudo leer la lista de canciones");
    const data = await response.json();
    playlist = Array.isArray(data.tracks) ? [...new Set(data.tracks.filter(track => typeof track === "string" && track.trim()))] : [];
  } catch {
    playlist = [];
  }
  if (!playlist.length) playlist = [FALLBACK_AUDIO];
}

function refillShuffleBag() {
  shuffleBag = playlist.map((_, index) => index);
  for (let i = shuffleBag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffleBag[i], shuffleBag[j]] = [shuffleBag[j], shuffleBag[i]];
  }
  // Avoid an awkward repeat at the boundary between two complete shuffles.
  if (shuffleBag.length > 1 && shuffleBag[shuffleBag.length - 1] === currentTrack) {
    [shuffleBag[0], shuffleBag[shuffleBag.length - 1]] = [shuffleBag[shuffleBag.length - 1], shuffleBag[0]];
  }
}

function pickRandomTrack() {
  if (!shuffleBag.length) refillShuffleBag();
  currentTrack = shuffleBag.pop();
  return playlist[currentTrack];
}

function songFadeLength() {
  const duration = song && Number.isFinite(song.duration) ? song.duration : 3;
  return Math.min(0.45, Math.max(0.08, duration * 0.12));
}

function updateSongEnvelope() {
  if (!song || song.paused) return;
  const fade = songFadeLength();
  const fadeIn = Math.min(1, song.currentTime / fade);
  const fadeOut = Number.isFinite(song.duration)
    ? Math.min(1, Math.max(0, (song.duration - song.currentTime) / fade))
    : 1;
  song.volume = Math.min(fadeIn, fadeOut);
}

function startSongEnvelope() {
  window.clearInterval(volumeTimer);
  song.volume = 0;
  volumeTimer = window.setInterval(() => {
    if (!song || song.paused) {
      window.clearInterval(volumeTimer);
      volumeTimer = null;
      return;
    }
    updateSongEnvelope();
  }, 20);
}

async function playNextTrack() {
  await playlistReady;
  endingAudio = false;
  window.clearInterval(volumeTimer);
  volumeTimer = null;
  song.src = pickRandomTrack();
  song.currentTime = 0;
  song.volume = 0;
  try {
    await song.play();
    startSongEnvelope();
    setAudioPlaying(true);
  } catch {
    setAudioPlaying(false);
    audioToggle.classList.add("needs-gesture");
    hint.textContent = "TOCA ♫ PARA ACTIVAR LA MÚSICA";
  }
}

async function startSongFromGesture() {
  if (!song || !song.paused) return;
  if (step === slides.length) return playEndingSong(true);
  await playlistReady;
  if (!song.src) return playNextTrack();
  try {
    song.volume = 0;
    await song.play();
    startSongEnvelope();
    setAudioPlaying(true);
  } catch {
    setAudioPlaying(false);
    hint.textContent = "TOCA ♫ PARA ACTIVAR LA MÚSICA";
  }
}

async function tryAutoplayOnEntry() {
  if (!song) return;
  await playlistReady;
  if (step === slides.length) return playEndingSong();
  song.src = pickRandomTrack();
  song.volume = 0;
  try {
    await song.play();
    startSongEnvelope();
    setAudioPlaying(true);
  } catch {
    setAudioPlaying(false);
    audioToggle.title = "Toca para activar la música";
    audioToggle.classList.add("needs-gesture");
    hint.textContent = "TOCA ♫ PARA ACTIVAR LA MÚSICA";
  }
}

async function playEndingSong(fromGesture = false) {
  if (!song) return;
  window.clearInterval(volumeTimer);
  volumeTimer = null;
  song.pause();
  endingAudio = true;
  song.src = ENDING_AUDIO;
  song.currentTime = 0;
  song.volume = 0;
  if (userPausedAudio && !fromGesture) {
    setAudioPlaying(false);
    return;
  }
  try {
    await song.play();
    startSongEnvelope();
    setAudioPlaying(true);
  } catch {
    setAudioPlaying(false);
    audioToggle.classList.add("needs-gesture");
    hint.textContent = "TOCA ♫ PARA ESCUCHAR EL FINAL";
  }
}

function resumeRandomSongs() {
  if (!endingAudio) return;
  window.clearInterval(volumeTimer);
  volumeTimer = null;
  song.pause();
  song.removeAttribute("src");
  song.load();
  endingAudio = false;
  setAudioPlaying(false);
  if (!userPausedAudio) playNextTrack();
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
    resumeRandomSongs();
    deck.className = "deck tone-dark cover person-cover";
    deck.style.setProperty("--person-hue", personColor(personEntry.slug));
    renderPersonBadge(personEntry.slug, person.name);
    content.innerHTML = `<div class="intro-orbit" aria-hidden="true"><i></i><i></i><i></i><span class="person-avatar"><b>${esc(initials(person.name))}</b><img data-avatar-src="${avatarImagePath(personEntry.slug)}" alt=""></span><b class="spark spark-a">✦</b><b class="spark spark-b">✧</b><b class="spark spark-c">✦</b></div><div class="eyebrow">Tu rebobinado personal · 2026</div><div class="big intro-year">2026<em>.</em></div><h1 class="intro-name">${esc(person.name)}<br><span>ESTE FUE TU AÑO</span></h1><p>${esc(person.intro)}</p><div class="host-label">Una edición de Noa y Brais</div><div class="soundwave" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<i style="--i:${i};--height:${20 + ((i * 37) % 70)}%"></i>`).join("")}</div><div class="swipe-cue"><span class="swipe-hand" aria-hidden="true">☝</span><strong>Desliza para empezar</strong><small>← desliza → <span class="desktop-cue">· usa también las flechas del teclado</span></small></div>`;
    activateAvatars(content);
    fitBigText();
    next.innerHTML = `Empezar <span aria-hidden="true">→</span>`;
    hint.textContent = "TU AÑO, OTRA VEZ";
    return;
  }
  if (step < slides.length) {
    resumeRandomSongs();
    const slide = slides[step];
    deck.className = `deck tone-${slide.tone}`;
    content.innerHTML = `<div class="eyebrow">${esc(slide.eyebrow)}</div>${renderSlideImage(step + 1, `${person.name}: ${slide.headline}`)}<div class="big">${esc(slide.big)}</div><h1>${esc(slide.headline)}</h1><p>${esc(slide.body)}</p>${renderVisual(slide.visual)}`;
    fitBigText();
    next.innerHTML = `${step === slides.length - 1 ? "Ver el final" : "Continuar"} <span aria-hidden="true">→</span>`;
    hint.textContent = `${step + 1} / ${slides.length}`;
    return;
  }
  deck.className = "deck tone-dark closing";
  content.innerHTML = `<div class="eyebrow">EL ÚLTIMO DESEO · 2027</div><figure class="final-art"><img src="assets/final/nochevieja.svg" alt="Un sobre dorado bajo fuegos artificiales de Año Nuevo"></figure><h1 class="wish-title">Pide un deseo.</h1><p class="wish-intro">Escríbelo y lánzalo a la nube. El destino lo decide el azar.</p><form class="wish-form" id="wish-form"><label for="wish-input">Tu deseo para 2027</label><div class="wish-entry"><input id="wish-input" name="wish" maxlength="120" autocomplete="off" placeholder="Que este año…" required><button class="wish-send" type="submit">Enviar a la nube <span aria-hidden="true">↗</span></button></div></form><p class="wish-privacy">Promesa: no se guarda ni se envía a ningún sitio. Es puro teatro.</p><div class="wish-result" id="wish-result" aria-live="polite"></div>`;
  fitBigText();
  wireWishForm();
  playEndingSong();
  next.innerHTML = `Volver a verlo <span aria-hidden="true">↻</span>`;
  hint.textContent = "UN ÚLTIMO DESEO";
}

function wireWishForm() {
  const form = document.getElementById("wish-form");
  const input = document.getElementById("wish-input");
  const result = document.getElementById("wish-result");
  const button = form.querySelector("button[type=submit]");
  const fates = [
    { id: "bin", icon: "🗑️", text: "La papelera se lo queda. Adiós, deseo." },
    { id: "shred", icon: "✂️", text: "Triturado en confeti para el 2027." },
    { id: "burn", icon: "🔥", text: "Se convirtió en humo festivo. Fiuuum." },
    { id: "star", icon: "✨", text: "¡Puf! Se ha ido con las estrellas." }
  ];
  form.addEventListener("submit", event => {
    event.preventDefault();
    const wish = input.value.trim();
    if (!wish) return;
    const fate = fates[Math.floor(Math.random() * fates.length)];
    result.className = `wish-result fate-${fate.id}`;
    result.innerHTML = `<div class="fate-scene"><span class="wish-paper">${esc(wish)}</span><span class="fate-icon" aria-hidden="true">${fate.icon}</span><strong class="fate-caption">${fate.text}</strong></div>`;
    input.value = "";
    button.disabled = true;
    button.textContent = "Deseo lanzado";
    window.setTimeout(() => {
      const paper = result.querySelector(".wish-paper");
      if (paper) paper.textContent = "";
      button.disabled = false;
      button.innerHTML = `Lanzar otro <span aria-hidden="true">↗</span>`;
      input.focus();
    }, 1750);
  });
}

let transitioning = false;
function advance(direction = 1) {
  if (transitioning) return;
  transitioning = true;
  if (direction > 0) {
    if (step === -1) startSongFromGesture();
    step = step >= slides.length ? -1 : step + 1;
  } else {
    step = Math.max(-1, step - 1);
  }
  deck.dataset.motion = direction > 0 ? "forward" : "back";
  deck.classList.add("is-leaving");
  window.setTimeout(() => {
    renderSlide();
    deck.dataset.motion = direction > 0 ? "forward" : "back";
    deck.classList.add("is-arriving");
    window.setTimeout(() => {
      deck.classList.remove("is-arriving");
      transitioning = false;
    }, 500);
  }, 170);
}

function startPersonPage() {
  person = window.WRAPPED_PERSON;
  slides = person.slides;
  edition.hidden = true;
  song = new Audio();
  song.loop = false;
  song.preload = "none";
  audioToggle.hidden = false;
  playlistReady = loadPlaylist();
  song.addEventListener("ended", () => {
    if (endingAudio) {
      setAudioPlaying(false);
      return;
    }
    playNextTrack();
  });
  audioToggle.addEventListener("click", () => {
    if (song.paused) {
      userPausedAudio = false;
      startSongFromGesture();
    }
    else {
      userPausedAudio = true;
      song.pause();
      setAudioPlaying(false);
    }
  });
  renderSlide();
  window.addEventListener("resize", fitBigText);
  tryAutoplayOnEntry();
  next.hidden = true;
  document.addEventListener("keydown", event => {
    if (event.target.closest("input, textarea, select, button")) return;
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
