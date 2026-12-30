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
const FALLBACK_AUDIO = "assets/audio/cumbia-navidad.mp3";
const MUSIC_VOLUME = 0.6;
const ENDING_AUDIO = "assets/audio/auron-navidad.mp3";
let person = null;
let step = -1;
let slides = [];
let song = null;
let playlist = [];
let shuffleBag = [];
let currentTrack = -1;
let fateShuffleBag = [];
let currentFate = -1;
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
  const palettes = { "jose-luis": 18, loli: 342, breogan: 42, "ana-karla": 192, noa: 112, brais: 267 };
  return palettes[id] ?? 272;
}
function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}
function imagePath(index) { return `assets/slides/${personEntry.slug}-${String(index).padStart(2, "0")}.webp`; }
function avatarImagePath(slug) { return `assets/slides/${slug}-00.webp`; }
function activateAvatars(root) {
  root.querySelectorAll("[data-avatar-src]").forEach(image => {
    image.addEventListener("error", () => {
      if (!image.dataset.webpFallback) {
        image.dataset.webpFallback = "true";
        image.src = image.dataset.avatarSrc.replace(/\.webp$/, ".png");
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
  const base = imagePath(index).replace(/\.webp$/, "");
  return `<figure class="slide-art" hidden><img data-art="${base}" alt="${esc(alt)}"></figure>`;
}
function activateSlideArt(root) {
  root.querySelectorAll("img[data-art]").forEach(image => {
    const extensions = ["webp", "png", "jpg"];
    let attempt = 0;
    image.addEventListener("load", () => { image.parentElement.hidden = false; });
    image.addEventListener("error", () => {
      attempt += 1;
      if (attempt < extensions.length) image.src = `${image.dataset.art}.${extensions[attempt]}`;
    });
    image.src = `${image.dataset.art}.${extensions[0]}`;
  });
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

function pickRandomFate(fates) {
  if (!fateShuffleBag.length) {
    fateShuffleBag = fates.map((_, index) => index);
    for (let i = fateShuffleBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [fateShuffleBag[i], fateShuffleBag[j]] = [fateShuffleBag[j], fateShuffleBag[i]];
    }
    if (fateShuffleBag.length > 1 && fateShuffleBag[fateShuffleBag.length - 1] === currentFate) {
      [fateShuffleBag[0], fateShuffleBag[fateShuffleBag.length - 1]] = [fateShuffleBag[fateShuffleBag.length - 1], fateShuffleBag[0]];
    }
  }
  currentFate = fateShuffleBag.pop();
  return fates[currentFate];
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
  song.volume = Math.min(fadeIn, fadeOut) * MUSIC_VOLUME;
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
  content.classList.remove("is-slide");
  clearEffects();
  if (step === -1) {
    resumeRandomSongs();
    deck.className = "deck tone-dark cover person-cover";
    deck.style.setProperty("--person-hue", personColor(personEntry.slug));
    renderPersonBadge(personEntry.slug, person.name);
    content.innerHTML = `<div class="intro-orbit" aria-hidden="true"><i></i><i></i><i></i><span class="person-avatar"><b>${esc(initials(person.name))}</b><img data-avatar-src="${avatarImagePath(personEntry.slug)}" alt=""></span><b class="spark spark-a">✦</b><b class="spark spark-b">✧</b><b class="spark spark-c">✦</b></div><div class="eyebrow">Tu rebobinado personal · 2026</div><div class="big intro-year">2026<em>.</em></div><h1 class="intro-name">${esc(person.name)}<br><span>ESTE FUE TU AÑO</span></h1><p>${esc(person.intro)}</p><div class="host-label">Una edición de Noa y Brais</div><div class="soundwave" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<i style="--i:${i};--height:${20 + ((i * 37) % 70)}%"></i>`).join("")}</div><div class="swipe-cue"><span class="swipe-hand" aria-hidden="true">☝</span><strong>Desliza o toca para empezar</strong><small>← desliza → <span class="desktop-cue">· con ratón, haz clic</span></small></div>`;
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
    content.innerHTML = `<div class="eyebrow">${esc(slide.eyebrow)}</div>${renderSlideImage(step + 1, `${person.name}: ${slide.headline}`)}<div class="big">${esc(slide.big)}</div><h1>${esc(slide.headline)}</h1><p>${esc(slide.body)}</p>${renderVisual(slide.visual)}${renderExtras(slide)}`;
    content.classList.add("is-slide");
    activateSlideArt(content);
    fitBigText();
    activateExtras(content, slide);
    next.innerHTML = `${step === slides.length - 1 ? "Ver el final" : "Continuar"} <span aria-hidden="true">→</span>`;
    hint.textContent = `${step + 1} / ${slides.length}`;
    return;
  }
  deck.className = "deck tone-dark closing";
  content.innerHTML = `<div class="eyebrow">TU POSTAL DE AÑO NUEVO · 2027</div><button class="postcard-preview" id="postcard-open" type="button" aria-label="Ver postal en grande" disabled><canvas id="postcard-canvas" width="1200" height="800"></canvas><span class="postcard-zoom">Ver en grande ⤢</span></button><div class="postcard-actions"><button class="postcard-download" id="postcard-download" type="button" disabled>Descargar postal PNG ↓</button></div><p class="closing-message">${esc(person.closing || "")}</p><dialog class="postcard-dialog" id="postcard-dialog" aria-label="Postal de Año Nuevo"><button class="postcard-close" id="postcard-close" type="button" aria-label="Cerrar">×</button><img id="postcard-large" alt="Postal de Año Nuevo 2027"><a class="postcard-download" id="postcard-download-large" download>Descargar postal PNG ↓</a></dialog><h1 class="wish-title">Pide un deseo. Nos reímos después.</h1><p class="wish-intro">Escríbelo. El universo ya tiene dudas sobre tus capacidades para cumplirlo.</p><form class="wish-form" id="wish-form"><label for="wish-input">Tu promesa imposible para 2027</label><div class="wish-entry"><input id="wish-input" name="wish" maxlength="120" autocomplete="off" placeholder="Dejar de procrastinar…" required><button class="wish-send" type="submit">Lanzar al desastre <span aria-hidden="true">↗</span></button></div></form><p class="wish-privacy">Sin registro, sin piedad y sin posibilidad de reclamar al destino.</p><div class="wish-result" id="wish-result" aria-live="polite"></div><div class="end-links"><button type="button" id="replay">Volver a verlo ↻</button><a href="./">Ver a otra persona →</a></div>`;
  document.getElementById("replay").addEventListener("click", () => advance());
  celebrate();
  fitBigText();
  wirePostcard();
  wireWishForm();
  playEndingSong();
  next.innerHTML = `Volver a verlo <span aria-hidden="true">↻</span>`;
  hint.textContent = "UN ÚLTIMO DESEO";
}

function wirePostcard() {
  const canvas = document.getElementById("postcard-canvas");
  const context = canvas.getContext("2d");
  const dialog = document.getElementById("postcard-dialog");
  const largeImage = document.getElementById("postcard-large");
  const preview = document.getElementById("postcard-open");
  const download = document.getElementById("postcard-download");
  const largeDownload = document.getElementById("postcard-download-large");
  const filename = `${personEntry.slug}-feliz-2027.png`;
  let avatar = null;
  let ready = false;

  function draw() {
    const { width, height } = canvas;
    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, "#231a3e");
    background.addColorStop(0.55, "#292345");
    background.addColorStop(1, "#121520");
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.save();
    context.globalAlpha = 0.18;
    context.fillStyle = "#ffd98a";
    [[1050, 120, 110], [1050, 710, 175], [510, 85, 50]].forEach(([x, y, radius]) => {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();

    context.strokeStyle = "#f6d590";
    context.lineWidth = 5;
    context.strokeRect(28, 28, width - 56, height - 56);
    context.strokeStyle = "#f6d59088";
    context.lineWidth = 2;
    context.strokeRect(43, 43, width - 86, height - 86);

    const centerX = 300;
    const centerY = 400;
    const radius = 206;
    context.save();
    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#463b65";
    context.fillRect(centerX - radius, centerY - radius, radius * 2, radius * 2);
    if (avatar?.complete && avatar.naturalWidth) {
      context.drawImage(avatar, centerX - radius, centerY - radius, radius * 2, radius * 2);
    } else {
      context.fillStyle = "#ffe5aa";
      context.font = "700 154px 'DM Sans', sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(initials(person.name), centerX, centerY + 8);
    }
    context.restore();
    context.strokeStyle = "#f6d590";
    context.lineWidth = 12;
    context.beginPath();
    context.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    context.stroke();

    context.textAlign = "left";
    context.textBaseline = "alphabetic";
    context.fillStyle = "#f6d590";
    context.font = "700 32px 'DM Sans', sans-serif";
    context.fillText("UN RECUERDO PARA", 570, 170);
    context.fillStyle = "#fffaf0";
    context.font = "800 62px 'DM Sans', sans-serif";
    context.fillText(person.name.toLocaleUpperCase("es"), 570, 250, 550);
    context.fillStyle = "#f6d590";
    context.font = "800 57px 'DM Sans', sans-serif";
    context.fillText("¡FELIZ AÑO", 570, 350);
    context.fillText("NUEVO!", 570, 420);
    context.fillStyle = "#fffaf0";
    context.font = "800 126px 'DM Sans', sans-serif";
    context.fillText("2027", 570, 555);
    context.fillStyle = "#ffffffbd";
    context.font = "600 30px 'DM Sans', sans-serif";
    wrapText(context, person.closing || "Que venga lleno de buenos momentos", 570, 625, 560, 38);
    if (ready) {
      preview.disabled = false;
      download.disabled = false;
    }
  }

  function loadAvatar(sources, index = 0) {
    if (index >= sources.length) {
      ready = true;
      draw();
      return;
    }
    const image = new Image();
    image.onload = () => { avatar = image; ready = true; draw(); };
    image.onerror = () => loadAvatar(sources, index + 1);
    image.src = sources[index];
  }

  function downloadPostcard() {
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }, "image/png");
  }

  function openLarge() {
    largeImage.src = canvas.toDataURL("image/png");
    largeDownload.href = largeImage.src;
    largeDownload.download = filename;
    dialog.showModal();
  }

  document.getElementById("postcard-open").addEventListener("click", openLarge);
  document.getElementById("postcard-close").addEventListener("click", () => dialog.close());
  download.addEventListener("click", downloadPostcard);
  largeDownload.addEventListener("click", event => {
    event.preventDefault();
    downloadPostcard();
  });
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  draw();
  loadAvatar([
    `assets/slides/${personEntry.slug}-00.webp`,
    `assets/slides/${personEntry.slug}-00.png`,
  ]);
}

function wireWishForm() {
  const form = document.getElementById("wish-form");
  const input = document.getElementById("wish-input");
  const result = document.getElementById("wish-result");
  const button = form.querySelector("button[type=submit]");
  const fates = [
    {
      id: "bin",
      title: "A LA PAPELERA",
      text: "A la papelera, junto con tus planes de ser tu mejor versión desde 2019.",
      art: `<svg class="fate-illustration bin-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="171" rx="125" ry="13" fill="#070910" opacity=".55"/><path class="machine-shadow" d="M103 54h154l-13 111H116z"/><path class="machine-shell" d="M112 58h136l-13 104H125z"/><path class="machine-highlight" d="M132 76l7 68m37-68v68m38-68-7 68"/><path class="machine-lid" d="M95 47h171l-7 17H102z"/><path class="machine-detail" d="M151 38h60m-42 0v9m24-9v9"/><circle class="machine-light" cx="228" cy="56" r="3"/></svg>`,
    },
    {
      id: "shred",
      title: "TRITURADO",
      text: "La máquina ha cumplido más objetivos en tres segundos que tú en todo el año.",
      art: `<svg class="fate-illustration shred-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="172" rx="130" ry="12" fill="#070910" opacity=".55"/><path class="machine-shell" d="M78 80h204l-17 84H95z"/><path class="machine-highlight" d="M94 91h172"/><path class="machine-lid" d="M65 53h230v38H65z"/><path class="machine-detail" d="M107 67h148"/><circle class="machine-light" cx="264" cy="71" r="4"/><path class="paper-strip" d="M125 97v60m24-60v73m25-73v62m26-62v74m25-74v59m25-59v71"/></svg>`,
    },
    {
      id: "burn",
      title: "INCINERADO",
      text: "Tus buenas intenciones duraron menos que el entusiasmo del 1 de enero.",
      art: `<svg class="fate-illustration fire-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="174" rx="118" ry="11" fill="#070910" opacity=".5"/><path class="flame-outer" d="M180 164c-47 0-74-29-62-66 6-20 23-32 31-58 24 20 24 38 22 48 22-18 25-42 23-60 39 34 66 64 51 99-10 23-33 37-65 37z"/><path class="flame-inner" d="M180 160c-23 0-39-15-34-34 3-12 13-21 17-34 14 12 16 24 15 31 12-10 16-21 15-32 18 18 27 33 20 50-5 12-17 19-33 19z"/><path class="ember" d="M93 79l4-13m168 29 8-11m-138-41 2-9m100 139 5-12"/></svg>`,
    },
    {
      id: "star",
      title: "EXPULSADO A OTRA GALAXIA",
      text: "Expulsado a otra galaxia. Aquí ya bastante tenemos con tus planes.",
      art: `<svg class="fate-illustration portal-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse class="portal-shadow" cx="180" cy="153" rx="103" ry="24"/><ellipse class="portal-ring portal-ring-outer" cx="180" cy="133" rx="99" ry="31"/><ellipse class="portal-ring portal-ring-inner" cx="180" cy="133" rx="65" ry="18"/><ellipse class="portal-core" cx="180" cy="132" rx="35" ry="9"/><path class="portal-star" d="M88 91l5 13 13 5-13 5-5 13-5-13-13-5 13-5zm188-47 4 10 10 4-10 4-4 10-4-10-10-4 10-4zm-19 90 3 8 8 3-8 3-3 8-3-8-8-3 8-3z"/></svg>`,
    },
    {
      id: "press",
      title: "COMPACTADO SIN GARANTÍA",
      text: "A ver si ahora tus objetivos caben en la misma caja que tus excusas.",
      art: `<svg class="fate-illustration press-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="174" rx="128" ry="12" fill="#070910" opacity=".55"/><path class="press-frame" d="M105 162V47h150v115m-150-96h150M92 162h176"/><path class="press-head" d="M125 54h110v18H125z"/><path class="press-platform" d="M128 149h104v10H128z"/><path class="press-beam" d="M180 72v34m-10-9 10 10 10-10"/><circle class="press-bolt" cx="118" cy="60" r="4"/><circle class="press-bolt" cx="242" cy="60" r="4"/></svg>`,
    },
    {
      id: "blend",
      title: "BATIDO HASTA SER IRRECONOCIBLE",
      text: "Ahí va tu deseo con todas tus excusas. Textura fina, compromiso cero.",
      art: `<svg class="fate-illustration blender-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="174" rx="120" ry="12" fill="#070910" opacity=".55"/><path class="blender-glass" d="M125 47h110l-12 94h-86z"/><path class="blender-liquid" d="M132 100h96l-5 35h-86z"/><path class="blender-base" d="M116 143h128l17 25H99z"/><path class="blender-panel" d="M153 153h54v10h-54z"/><g class="blender-blades"><path d="M160 129h40m-20-10v20m-14-10 14 8 14-8"/></g><path class="blender-glint" d="m141 57-7 54m89-54 4 30"/></svg>`,
    },
    {
      id: "meteor",
      title: "LANZAMIENTO DESESPERADO",
      text: "Por fin una meta que sale disparada de casa antes que tú del sofá.",
      art: `<svg class="fate-illustration meteor-art" viewBox="0 0 360 190" aria-hidden="true"><path class="meteor-trail trail-a" d="M67 143 214 61"/><path class="meteor-trail trail-b" d="M99 164 239 85"/><path class="meteor-trail trail-c" d="M115 131 212 77"/><path class="meteor-rock" d="m245 40 14 9 13-2 9 13-4 14 7 11-11 13-17-2-10 8-15-8-2-16-9-10 7-15z"/><path class="meteor-crater" d="m250 63 8-4 7 5m5 17 7-4"/></svg>`,
    },
    {
      id: "void",
      title: "ABSORBIDO POR EL AGUJERO NEGRO",
      text: "Junto con tus ganas de madrugar, tu disciplina y aquel plan de leer más.",
      art: `<svg class="fate-illustration void-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse class="void-shadow" cx="180" cy="144" rx="125" ry="37"/><ellipse class="void-disk void-disk-a" cx="180" cy="135" rx="120" ry="34"/><ellipse class="void-disk void-disk-b" cx="180" cy="135" rx="85" ry="22"/><ellipse class="void-center" cx="180" cy="132" rx="46" ry="12"/><path class="portal-star" d="M73 87l4 10 10 4-10 4-4 10-4-10-10-4 10-4zm221-43 4 10 10 4-10 4-4 10-4-10-10-4 10-4z"/></svg>`,
    },
    {
      id: "hippo",
      title: "DIGERIDO Y DEVUELTO AL REMITENTE",
      text: "Se lo comió un hipopótamo y lo cagó. Ahora tu deseo es abono para algo más útil.",
      art: `<svg class="fate-illustration hippo-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="181" cy="171" rx="130" ry="12" fill="#070910" opacity=".55"/><path class="hippo-body" d="M83 117c0-38 30-65 76-65h66c28 0 51 18 51 44v43H107c-15 0-24-8-24-22z"/><path class="hippo-head" d="M96 99c0-31 26-54 61-54h50c30 0 54 19 54 46v42H107c-7-10-11-21-11-34z"/><ellipse class="hippo-snout" cx="242" cy="104" rx="52" ry="34"/><circle class="hippo-nostril" cx="225" cy="92" r="5"/><circle class="hippo-nostril" cx="255" cy="92" r="5"/><path class="hippo-mouth" d="M196 117c21 18 55 18 82 0"/><circle class="hippo-eye" cx="185" cy="59" r="8"/><circle class="hippo-eye-light" cx="187" cy="57" r="2"/><path class="hippo-ear" d="M163 53 154 34l22 10m35 8 4-20 15 18"/><path class="hippo-leg" d="M121 133v26m48-26v26m51-26v26"/><path class="hippo-output" d="M67 143c0-10 13-9 13-19 10 5 9 13 5 18 13-5 17 7 11 15-8 9-30 6-32-3-1-4 0-8 3-11z"/></svg>`,
    },
    {
      id: "ai",
      title: "LA IA HA OPTIMIZADO TU DESEO",
      text: "Análisis completado: lo que de verdad quieres es darle 100 € a Brais. No se aceptan reclamaciones.",
      rewrite: "Darle 100 € a Brais",
      art: `<svg class="fate-illustration ai-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="173" rx="102" ry="10" fill="#070910" opacity=".5"/><path class="ai-aura" d="M180 21 191 49l30 2-23 19 8 29-26-16-26 16 8-29-23-19 30-2z"/><rect class="ai-head" x="111" y="72" width="138" height="91" rx="25"/><path class="ai-antenna" d="M180 45v26m-12-2h24"/><circle class="ai-eye" cx="151" cy="111" r="9"/><circle class="ai-eye" cx="209" cy="111" r="9"/><path class="ai-mouth" d="M153 140h54"/><path class="ai-circuit" d="M111 99H86m163 0h25M128 163v12m104-12v12"/></svg>`,
    },
    {
      id: "pay",
      title: "PASARELA DE PAGO INTERDIMENSIONAL",
      text: "El banco ha estudiado tu deseo y tampoco cree que vayas a cumplirlo.",
      checkout: true,
      art: `<svg class="fate-illustration pay-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="171" rx="115" ry="12" fill="#070910" opacity=".5"/><rect class="terminal-body" x="106" y="42" width="148" height="120" rx="18"/><rect class="terminal-screen" x="120" y="56" width="120" height="56" rx="8"/><path class="terminal-line" d="M132 73h60m-60 13h92m-92 13h40"/><circle class="terminal-key" cx="137" cy="132" r="5"/><circle class="terminal-key" cx="160" cy="132" r="5"/><circle class="terminal-key" cx="183" cy="132" r="5"/><path class="terminal-check" d="m208 131 7 7 15-18"/></svg>`,
    },
    {
      id: "tax",
      title: "EMBARGADO POR HACIENDA",
      text: "Tu deseo tenía demasiadas expectativas y ninguna factura. Retenido por actividad sospechosa.",
      art: `<svg class="fate-illustration tax-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="173" rx="118" ry="10" fill="#070910" opacity=".5"/><path class="tax-paper" d="M111 32h111l28 28v91H111z"/><path class="tax-fold" d="M222 32v30h28"/><path class="tax-lines" d="M132 77h75m-75 18h75m-75 18h44"/><g class="tax-stamp"><circle cx="186" cy="111" r="42"/><path d="M155 111h62m-31-31v62"/></g><path class="tax-seal" d="m245 137 9 9 17-22"/></svg>`,
    },
    {
      id: "alien",
      title: "ABDUCIDO Y CAMBIADO POR UNA EMPANADA",
      text: "Los extraterrestres aceptaron tu deseo, lo evaluaron y pidieron cambiarlo por algo con más futuro.",
      art: `<svg class="fate-illustration alien-art" viewBox="0 0 360 190" aria-hidden="true"><ellipse cx="180" cy="172" rx="116" ry="11" fill="#070910" opacity=".5"/><path class="ufo-beam" d="m126 75 28 88h52l28-88"/><path class="ufo-dome" d="M133 77c5-32 31-51 47-51s42 19 47 51z"/><ellipse class="ufo-body" cx="180" cy="78" rx="88" ry="24"/><ellipse class="ufo-rim" cx="180" cy="79" rx="73" ry="13"/><circle class="ufo-light" cx="125" cy="81" r="5"/><circle class="ufo-light" cx="153" cy="90" r="5"/><circle class="ufo-light" cx="207" cy="90" r="5"/><circle class="ufo-light" cx="235" cy="81" r="5"/><path class="empanada" d="M154 144c6-18 20-26 32-19 12-7 26 1 32 19-16 19-48 19-64 0z"/><path class="empanada-crimp" d="m155 144 7-3 1-7 7 3 4-7 6 5 7-5 5 7 7-3 2 7 7 3"/></svg>`,
    },
  ];
  const fragmentOffsets = [
    [-112, -46], [-92, -84], [-68, -57], [-44, -105], [-22, -70], [0, -112],
    [24, -77], [47, -101], [70, -54], [91, -86], [112, -43], [-2, -48],
    [-126, -104], [-104, -126], [-54, -137], [-4, -143], [46, -135], [95, -124],
    [128, -100], [-130, -70], [120, -73], [-76, -118], [74, -111],
  ];
  form.addEventListener("submit", event => {
    event.preventDefault();
    const wish = input.value.trim();
    if (!wish) return;
    const fate = pickRandomFate(fates);
    sfx("destroy");
    const twist = fate.rewrite
      ? `<div class="wish-rewrite"><span>LA IA HA DECIDIDO POR TI</span><strong>“${esc(fate.rewrite)}”</strong><small>Reescritura automática · 0% de sentido común</small></div>`
      : fate.checkout
        ? `<div class="fake-checkout"><div class="checkout-brand"><span>✳</span> WISH PAY <small>CHECKOUT CÓSMICO</small></div><div class="checkout-order"><span>Materializar deseo</span><strong>19,99 €</strong></div><button class="fake-pay" type="button">Simular pago · 19,99 €</button><small class="checkout-disclaimer">SIMULACIÓN: no se realiza ningún cobro</small><strong class="payment-result" aria-live="polite"></strong></div>`
        : "";
    result.className = `wish-result fate-${fate.id}`;
    result.innerHTML = `<div class="fate-scene"><div class="fate-grid" aria-hidden="true"></div><span class="scene-tag">PROCESANDO TU ILUSIÓN · 2027</span><div class="wish-stage"><div class="wish-paper"><span class="wish-paper-label">TU DESEO</span><strong>${esc(wish)}</strong></div>${fate.art}${twist}${fragmentOffsets.map(([dx, dy], index) => `<i class="wish-fragment" style="--dx:${dx}px;--dy:${dy}px;--delay:${index * 32}ms"></i>`).join("")}</div><div class="fate-caption"><span>${fate.title}</span><strong>${fate.text}</strong></div></div>`;
    const fakePay = result.querySelector(".fake-pay");
    if (fakePay) fakePay.addEventListener("click", () => {
      fakePay.disabled = true;
      fakePay.textContent = "Pago denegado";
      result.querySelector(".payment-result").textContent = "El banco no financia tus fantasías. No se te ha cobrado nada.";
      result.querySelector(".fake-checkout").classList.add("is-declined");
    });
    input.value = "";
    button.disabled = true;
    button.textContent = "Destrucción en curso…";
    window.setTimeout(() => {
      button.disabled = false;
      button.innerHTML = `Destruir otro deseo <span aria-hidden="true">↗</span>`;
      input.focus();
    }, 4000);
  });
}

let transitioning = false;
function advance(direction = 1) {
  if (transitioning) return;
  transitioning = true;
  sfx("whoosh");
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
    setSfxMuted(userPausedAudio);
  });
  renderSlide();
  window.addEventListener("resize", fitBigText);
  tryAutoplayOnEntry();
  next.hidden = true;
  document.addEventListener("keydown", event => {
    if (event.target.closest("input, textarea, select")) return;
    if (event.key === " " && event.target.closest("button, a")) return;
    if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); advance(); }
    if (event.key === "ArrowLeft") advance(-1);
  });
  const INTERACTIVE = "a, button, input, label, form, dialog, .quiz, .wish-result";
  let startX = 0;
  let startY = 0;
  let swiped = false;
  deck.addEventListener("touchstart", event => {
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
    swiped = false;
  }, { passive: true });
  deck.addEventListener("touchend", event => {
    if (event.target.closest("input, dialog")) return;
    const distanceX = event.changedTouches[0].clientX - startX;
    const distanceY = event.changedTouches[0].clientY - startY;
    if (Math.abs(distanceX) > 55 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
      swiped = true;
      advance(distanceX < 0 ? 1 : -1);
    }
  }, { passive: true });
  // Click or tap: right side advances, left edge goes back. Not on the final screen.
  deck.addEventListener("click", event => {
    if (swiped || step >= slides.length || event.target.closest(INTERACTIVE)) return;
    const box = deck.getBoundingClientRect();
    advance(event.clientX - box.left < box.width * 0.28 ? -1 : 1);
  });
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
