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
const MUSIC_VOLUME = 0.7;
// Cada roast termina con su villancico.
const ENDING_AUDIO = personEntry
  ? `assets/audio/roast-${personEntry.slug}.mp3`
  : "assets/audio/auron-navidad.mp3";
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
  const palettes = { "jose-luis": 18, loli: 342, breogan: 42, "ana-karla": 192, noa: 218, brais: 135 };
  return palettes[id] ?? 272;
}
function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
}
function imagePath(index) { return `assets/images/${personEntry.slug}/${String(index).padStart(2, "0")}.webp`; }
function avatarImagePath(slug) { return `assets/images/${slug}/00.webp`; }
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
// Las imágenes se piden por adelantado: así llegan con su hueco y el texto no pega saltos.
const artCache = new Map();
function preloadArt(index) {
  if (index < 1 || index > slides.length) return Promise.resolve(null);
  if (!artCache.has(index)) {
    const base = imagePath(index).replace(/\.webp$/, "");
    artCache.set(index, new Promise(resolve => {
      const tryExtension = ([extension, ...rest]) => {
        if (!extension) return resolve(null);
        const image = new Image();
        image.onload = () => { Object.assign(artCache.get(index), { url: image.src, ratio: (image.naturalWidth / image.naturalHeight).toFixed(4) }); resolve(image.src); };
        image.onerror = () => tryExtension(rest);
        image.src = `${base}.${extension}`;
      };
      tryExtension(["webp", "png", "jpg"]);
    }));
  }
  return artCache.get(index);
}
function renderSlideImage(index, alt) {
  const { url, ratio } = preloadArt(index);
  return `<figure class="slide-art" data-art="${index}"${url ? ` style="--ratio:${ratio}"` : " hidden"}><img ${url ? `src="${esc(url)}" ` : ""}alt="${esc(alt)}"><button type="button" class="zoom-badge" aria-label="Ver la imagen en grande">⤢</button></figure>`;
}
function activateSlideArt(root) {
  const figure = root.querySelector(".slide-art[hidden]");
  if (!figure) return;
  preloadArt(Number(figure.dataset.art)).then(url => {
    if (!url || !figure.isConnected) return;
    figure.querySelector("img").src = url; figure.style.setProperty("--ratio", artCache.get(Number(figure.dataset.art)).ratio);
    figure.hidden = false;
    fitDeck();
  });
}
function fitDeck() {
  if (!personEntry || step >= slides.length) return;
  content.classList.remove("tight", "tighter");
  fitSlide(content);
}

function renderLanding() {
  deck.className = "deck tone-dark cover";
  progress.innerHTML = "";
  content.innerHTML = `
    <div class="eyebrow">El año en familia · edición 2026</div>
    <div class="big landing-title">EL<br><em>REBOBINADO</em><span>2026</span></div>
    <h1>Seis personas.<br>Un año entero.</h1>
    <p>Manías, hazañas y datos muy poco fiables.</p>
    <h2 class="picker-title">¿Listos para rebobinar?</h2>
    <p class="picker-copy">Elige a quién rebobinar.</p>
    <nav class="select" aria-label="El rebobinado de cada persona">
      ${FAMILY_PEOPLE.map(p => `<a class="person-link" style="--person-hue:${personColor(p.slug)}" href="${linkFor(p.slug)}"><span class="person-link-person">${renderAvatar(p.slug, p.name, "picker-avatar")}<span class="person-name">${esc(p.name)}</span></span><span aria-hidden="true">↗</span></a>`).join("")}
    </nav>`;
  const seen = seenStories();
  content.querySelectorAll(".person-link").forEach((link, i) => {
    if (!seen.includes(FAMILY_PEOPLE[i].slug)) return;
    link.classList.add("is-seen");
    link.lastElementChild.textContent = "✓";
    link.setAttribute("aria-label", `${FAMILY_PEOPLE[i].name}, ya visto`);
  });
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
  // La música se aparta para la destrucción del deseo.
  const duck = document.querySelector(".newyear") ? 0 : fateStage ? 0.3 : 1;
  song.volume = Math.min(fadeIn, fadeOut) * MUSIC_VOLUME * duck;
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
  deck.dataset.person = personEntry.slug;
  content.classList.remove("is-slide", "tight", "tighter");
  clearEffects();
  window.scrollTo(0, 0);
  deck.scrollTop = 0;
  if (step === -1) {
    resumeRandomSongs();
    deck.className = "deck tone-dark cover person-cover";
    deck.style.setProperty("--person-hue", personColor(personEntry.slug));
    renderPersonBadge(personEntry.slug, person.name);
    content.innerHTML = `<div class="intro-orbit" aria-hidden="true"><i></i><i></i><i></i><span class="person-avatar"><b>${esc(initials(person.name))}</b><img data-avatar-src="${avatarImagePath(personEntry.slug)}" alt=""></span><b class="spark spark-a">✦</b><b class="spark spark-b">✧</b><b class="spark spark-c">✦</b></div><div class="eyebrow">Tu rebobinado personal · 2026</div><div class="big intro-year">2026<em>.</em></div><h1 class="intro-name">${esc(person.name)}<br><span>ESTE FUE TU AÑO</span></h1><p>${esc(tidy(person.intro))}</p><div class="host-label">Una edición de Noa y Brais</div><div class="soundwave" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<i style="--i:${i};--height:${20 + ((i * 37) % 70)}%"></i>`).join("")}</div><div class="volume-cue">🔊 Sube el volumen: hay canciones</div><div class="swipe-cue"><span class="swipe-hand" aria-hidden="true">☝</span><strong>Toca para empezar</strong></div>`;
    activateAvatars(content);
    fitBigText();
    next.innerHTML = `Empezar <span aria-hidden="true">→</span>`;
    hint.textContent = "TU AÑO, OTRA VEZ";
    fitDeck();
    stageIntro(content, personEntry.slug);
    slides.forEach((_, i) => preloadArt(i + 1));
    return;
  }
  if (step < slides.length) {
    resumeRandomSongs();
    const slide = slides[step];
    deck.className = `deck tone-${slide.tone}`;
    content.innerHTML = `<div class="eyebrow">${esc(slide.eyebrow)}</div>${renderSlideImage(step + 1, `${person.name}: ${slide.headline}`)}<div class="big">${esc(tidy(slide.big))}</div><h1>${esc(tidy(slide.headline))}</h1><p>${esc(tidy(slide.body))}</p>${renderVisual(slide.visual)}${renderExtras(slide)}`;
    content.classList.add("is-slide");
    activateSlideArt(content);
    fitBigText();
    activateExtras(content, slide);
    stageSlide(content, slide, personEntry.slug, step);
    // El villancico final se va descargando para que arranque sin espera.
    if (step >= slides.length - 2) fetch(ENDING_AUDIO).catch(() => {});
    preloadArt(step + 2);
    next.innerHTML = `${step === slides.length - 1 ? "Ver el final" : "Continuar"} <span aria-hidden="true">→</span>`;
    hint.textContent = step === 0 ? `1 / ${slides.length} · mantén para pausar` : `${step + 1} / ${slides.length}`;
    return;
  }
  deck.className = "deck tone-dark closing";
  content.innerHTML = `${person.soloCelebrar ? "" : `<h1 class="wish-title">Pide un deseo</h1><p class="wish-intro">Para que nos riamos.</p><form class="wish-form" id="wish-form"><label for="wish-input">Tu promesa para 2027</label><div class="wish-entry"><input id="wish-input" name="wish" maxlength="120" autocomplete="off" placeholder="Ir al gimnasio" required><button class="wish-send" type="submit">Lanzar <span aria-hidden="true">↗</span></button></div></form><p class="wish-privacy">No se guarda. Tampoco se cumple.</p><div class="wish-result" id="wish-result" aria-live="polite"></div><button type="button" class="party-button" id="shake-party">🎉 Agita el móvil (o toca aquí)</button>`}<div class="eyebrow postcard-eyebrow">Tu postal de Año Nuevo · 2027</div><button class="postcard-preview" id="postcard-open" type="button" aria-label="Ver postal en grande" disabled><canvas id="postcard-canvas" width="1080" height="1350"></canvas></button><p class="sr-only">${esc(person.closing || "")}</p><div class="postcard-actions"><button class="postcard-download" id="postcard-share" type="button" hidden>Compartir postal ↗</button><button class="postcard-download is-secondary" id="postcard-download" type="button" disabled>Descargar ↓</button></div><dialog class="postcard-dialog" id="postcard-dialog" aria-label="Postal de Año Nuevo"><button class="postcard-close" id="postcard-close" type="button" aria-label="Cerrar">×</button><img id="postcard-large" alt="Postal de Año Nuevo 2027"><a class="postcard-download" id="postcard-download-large" download>Descargar postal PNG ↓</a></dialog><div class="end-links"><button type="button" id="replay">Volver a verlo ↻</button><a href="./">Ver a otra persona →</a></div>`;
  markSeen(personEntry.slug);
  document.getElementById("replay").addEventListener("click", () => advance());
  celebrate("bells");
  stageClosing(content);
  fitBigText();
  wirePostcard();
  if (!person.soloCelebrar) wireWishForm();
  wireShake();
  playEndingSong();
  next.innerHTML = `Volver a verlo <span aria-hidden="true">↻</span>`;
  hint.textContent = person.soloCelebrar ? "FELIZ 2027" : "UN ÚLTIMO DESEO";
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

  const share = document.getElementById("postcard-share");
  let file = null;

  function draw() {
    const { width, height } = canvas;
    const hue = personColor(personEntry.slug);
    const background = context.createLinearGradient(0, 0, width, height);
    background.addColorStop(0, `hsl(${hue} 48% 24%)`);
    background.addColorStop(0.55, `hsl(${hue} 36% 18%)`);
    background.addColorStop(1, `hsl(${hue} 30% 9%)`);
    context.fillStyle = background;
    context.fillRect(0, 0, width, height);

    context.save();
    context.globalAlpha = 0.16;
    context.fillStyle = "#ffd98a";
    [[1000, 130, 130], [70, 1180, 190], [150, 230, 55], [960, 760, 70]].forEach(([x, y, radius]) => {
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
    });
    context.restore();

    context.strokeStyle = "#f6d590";
    context.lineWidth = 6;
    context.strokeRect(28, 28, width - 56, height - 56);
    context.strokeStyle = "#f6d59088";
    context.lineWidth = 2;
    context.strokeRect(45, 45, width - 90, height - 90);

    const centerX = width / 2;
    const centerY = 300;
    const radius = 190;
    context.textAlign = "center";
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
      context.font = "700 150px 'DM Sans', sans-serif";
      context.textBaseline = "middle";
      context.fillText(initials(person.name), centerX, centerY + 8);
    }
    context.restore();
    context.strokeStyle = "#f6d590";
    context.lineWidth = 12;
    context.beginPath();
    context.arc(centerX, centerY, radius + 10, 0, Math.PI * 2);
    context.stroke();

    context.textBaseline = "alphabetic";
    context.fillStyle = "#fffaf0";
    context.font = "800 92px 'DM Sans', sans-serif";
    context.fillText(person.name.toLocaleUpperCase("es"), centerX, 605, 920);
    context.fillStyle = "#f6d590";
    context.font = "800 70px 'DM Sans', sans-serif";
    context.fillText("¡FELIZ AÑO NUEVO!", centerX, 700, 920);
    context.font = "800 190px 'DM Sans', sans-serif";
    context.fillText("2027", centerX, 885);
    context.fillStyle = "#fffaf0";
    context.font = "600 52px 'DM Sans', sans-serif";
    wrapText(context, tidy(person.closing || "Que venga lleno de buenos momentos"), centerX, 995, 900, 70);
    if (ready) {
      preview.disabled = false;
      download.disabled = false;
      canvas.toBlob(blob => {
        if (!blob || typeof File !== "function") return;
        file = new File([blob], filename, { type: "image/png" });
        share.hidden = !navigator.canShare?.({ files: [file] });
      }, "image/png");
    }
  }
  share.addEventListener("click", () => {
    if (file) navigator.share({ files: [file] }).catch(() => {});
  });
  document.fonts?.ready.then(() => { if (canvas.isConnected) draw(); });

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
    `assets/images/${personEntry.slug}/00.webp`,
    `assets/images/${personEntry.slug}/00.png`,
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
      text: "Con tus planes de ser mejor persona desde 2019."
    },
    {
      id: "shred",
      title: "TRITURADO",
      text: "La máquina cumple más objetivos que tú."
    },
    {
      id: "burn",
      title: "INCINERADO",
      text: "Ha durado menos que tu dieta."
    },
    {
      id: "star",
      title: "A OTRA GALAXIA",
      text: "Aquí ya tenemos bastante con tus planes."
    },
    {
      id: "press",
      title: "COMPACTADO",
      text: "Ahora cabe junto a tus excusas."
    },
    {
      id: "blend",
      title: "HECHO BATIDO",
      text: "Textura fina, compromiso cero."
    },
    {
      id: "meteor",
      title: "METEORITAZO",
      text: "Se ha movido más que tú en todo el año."
    },
    {
      id: "void",
      title: "AL AGUJERO NEGRO",
      text: "Con tu disciplina y aquel plan de leer más."
    },
    {
      id: "hippo",
      title: "DEVUELTO AL REMITENTE",
      text: "Comido y cagado. Por fin sirve de abono."
    },
    {
      id: "ai",
      title: "OPTIMIZADO POR IA",
      text: "Lo que quieres es darle 100 € a Brais.",
      rewrite: "Darle 100 € a Brais"
    },
    {
      id: "pay",
      title: "PAGO DENEGADO",
      text: "El banco tampoco se cree que lo cumplas.",
      checkout: true
    },
    {
      id: "tax",
      title: "EMBARGADO POR HACIENDA",
      text: "Muchas expectativas y ninguna factura."
    },
    {
      id: "alien",
      title: "ABDUCIDO",
      text: "Lo han cambiado por algo con más futuro."
    },
  ];
  form.addEventListener("submit", event => {
    event.preventDefault();
    const wish = input.value.trim();
    if (!wish) return;
    const fate = pickRandomFate(fates);
    const twist = fate.rewrite
      ? `<div class="wish-rewrite"><span>LA IA HA DECIDIDO POR TI</span><strong>“${esc(fate.rewrite)}”</strong><small>Reescritura automática · 0% de sentido común</small></div>`
      : fate.checkout
        ? `<div class="fake-checkout"><div class="checkout-order"><span>Materializar deseo</span><strong>19,99 €</strong></div><button class="fake-pay" type="button">Simular pago · 19,99 €</button><small class="checkout-disclaimer">SIMULACIÓN: no se realiza ningún cobro</small><strong class="payment-result" aria-live="polite"></strong></div>`
        : "";
    input.value = "";
    input.blur();
    sfx("send");
    result.innerHTML = "";
    playFate(fate, wish, twist, () => {
      result.innerHTML = `<p class="wish-verdict"><span>${esc(fate.title)}</span>«${esc(wish)}» ya no existe.</p>`;
      button.innerHTML = `Destruir otro deseo <span aria-hidden="true">↗</span>`;
    });
    const fakePay = document.querySelector(".fate-stage .fake-pay");
    if (fakePay) fakePay.addEventListener("click", () => {
      fakePay.disabled = true;
      fakePay.textContent = "Pago denegado";
      document.querySelector(".fate-stage .payment-result").textContent = "El banco no financia tus fantasías. No se te ha cobrado nada.";
      sfx("wrong");
    });
  });
}

let transitioning = false;
function advance(direction = 1) {
  if (transitioning || (direction < 0 && step === -1)) return;
  transitioning = true;
  sfx(direction > 0 ? "whoosh" : "back");
  wipe(direction);
  const tape = direction > 0 && step === -1 ? showTape() : null;
  if (direction > 0) {
    if (step === -1) startSongFromGesture();
    step = step >= slides.length ? -1 : step + 1;
  } else {
    step = Math.max(-1, step - 1);
  }
  deck.dataset.motion = direction > 0 ? "forward" : "back";
  deck.classList.add("is-leaving");
  const arrive = () => {
    tape?.layer.remove();
    renderSlide();
    deck.dataset.motion = direction > 0 ? "forward" : "back";
    deck.classList.add("is-arriving");
    window.setTimeout(() => {
      deck.classList.remove("is-arriving");
      transitioning = false;
    }, 500);
  };
  if (tape) tape.done.then(arrive);
  else window.setTimeout(arrive, 170);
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
    // Tras el villancico final sigue la lista: los deseos no se piden en silencio.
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
  // Al cambiar de app o bloquear el móvil, la música se calla; al volver, sigue.
  let resumeOnReturn = false;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      resumeOnReturn = !song.paused;
      song.pause();
    } else if (resumeOnReturn) {
      song.play().then(startSongEnvelope).catch(() => setAudioPlaying(false));
    }
  });
  window.addEventListener("resize", () => { fitBigText(); fitDeck(); });
  const isHeld = wireHold();
  wireZoom();
  tryAutoplayOnEntry();
  next.hidden = true;
  document.addEventListener("keydown", event => {
    if (fateStage) { if (event.key === "Escape") closeFate(); return; }
    if (event.target.closest("input, textarea, select") || document.querySelector("dialog[open]")) return;
    if (event.key === " " && event.target.closest("button, a")) return;
    if (event.key === "ArrowRight" || event.key === " ") { event.preventDefault(); advance(); }
    if (event.key === "ArrowLeft") advance(-1);
  });
  let startX = 0;
  let startY = 0;
  let swiped = false;
  deck.addEventListener("touchstart", event => {
    startX = event.changedTouches[0].clientX;
    startY = event.changedTouches[0].clientY;
    swiped = false;
  }, { passive: true });
  deck.addEventListener("touchend", event => {
    if (step >= slides.length || isHeld() || event.target.closest("input, dialog")) return;
    const distanceX = event.changedTouches[0].clientX - startX;
    const distanceY = event.changedTouches[0].clientY - startY;
    if (Math.abs(distanceX) > 55 && Math.abs(distanceX) > Math.abs(distanceY) * 1.5) {
      swiped = true;
      advance(distanceX < 0 ? 1 : -1);
    }
  }, { passive: true });
  // Click or tap: right side advances, left edge goes back. Not on the final screen.
  deck.addEventListener("click", event => {
    if (swiped || isHeld() || step >= slides.length || event.target.closest(INTERACTIVE)) return;
    const box = deck.getBoundingClientRect();
    advance(event.clientX - box.left < box.width * 0.28 ? -1 : 1);
  });
}

if (!personEntry) {
  renderLanding();
} else {
  const script = document.createElement("script");
  script.src = `people/${encodeURIComponent(personEntry.slug)}.js?v=roast-22`;
  script.onload = startPersonPage;
  script.onerror = renderLanding;
  document.head.appendChild(script);
}
