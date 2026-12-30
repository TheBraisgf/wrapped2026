// Fiesta: la cinta que se rebobina antes de la primera diapositiva y los petardos del final.
const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Los dibujos del año pasan hacia atrás como en un VHS. Un toque la salta.
function showTape() {
  if (reducedMotion()) return null;
  const pictures = slides.map((_, i) => artCache.get(i + 1)?.url).filter(Boolean).reverse();
  if (!pictures.length) pictures.push(avatarImagePath(personEntry.slug));
  const months = ["DIC", "NOV", "OCT", "SEP", "AGO", "JUL", "JUN", "MAY", "ABR", "MAR", "FEB", "ENE"];
  const layer = document.createElement("div");
  layer.className = "tape-fx";
  layer.innerHTML = `<img alt=""><div class="tape-noise" aria-hidden="true"></div><strong>◀◀ REW</strong><time></time><small>Toca para saltar</small>`;
  deck.appendChild(layer);
  const image = layer.querySelector("img");
  const date = layer.querySelector("time");
  const frames = Math.max(pictures.length, 8);
  const pace = 270;
  sfx("tape");

  const done = new Promise(resolve => {
    let frame = 0;
    let timer = null;
    const finish = () => { window.clearTimeout(timer); sfx("clunk"); resolve(); };
    const play = () => {
      layer.classList.add("is-play");
      layer.querySelector("strong").textContent = "▶ PLAY";
      date.textContent = "ENE 2026";
      timer = window.setTimeout(finish, 450);
    };
    const tick = () => {
      if (frame >= frames) return play();
      image.src = pictures[frame % pictures.length];
      image.style.animation = "none";
      void image.offsetWidth;
      image.style.animation = "";
      date.textContent = `${months[Math.min(11, Math.floor(frame * 12 / frames))]} 2026`;
      frame += 1;
      timer = window.setTimeout(tick, pace);
    };
    layer.addEventListener("click", event => { event.stopPropagation(); finish(); }, { once: true });
    tick();
  });
  return { layer, done };
}

// Fuegos artificiales sobre toda la pantalla, con sus petardos.
function partyBurst() {
  if (document.querySelector(".party-fx")) return;
  sfx("fireworks");
  navigator.vibrate?.([60, 50, 60, 50, 140]);
  celebrate("bells");
  if (reducedMotion()) return;
  const canvas = document.createElement("canvas");
  canvas.className = "party-fx";
  canvas.setAttribute("aria-hidden", "true");
  const width = canvas.width = window.innerWidth;
  const height = canvas.height = window.innerHeight;
  document.body.appendChild(canvas);
  const context = canvas.getContext("2d");
  const colors = ["#ffd98a", "#ff6f9f", "#86bfff", "#7dffa5", "#b7a4ff", "#ffffff"];
  const sparks = [];
  [[.3, .28, 0], [.72, .2, 230], [.5, .48, 470], [.22, .6, 700], [.78, .55, 900]].forEach(([x, y, delay], burst) => {
    for (let i = 0; i < 54; i++) {
      const angle = Math.PI * 2 * i / 54;
      const speed = (.5 + Math.random() * .5) * Math.min(width, 500) * .55;
      sparks.push({ x: x * width, y: y * height, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, delay, color: colors[(burst + (i % 3 ? 0 : 2)) % colors.length] });
    }
  });
  const started = performance.now();
  const draw = now => {
    const elapsed = now - started;
    if (elapsed > 2300 || !canvas.isConnected) return canvas.remove();
    context.clearRect(0, 0, width, height);
    context.lineWidth = 3;
    context.lineCap = "round";
    sparks.forEach(spark => {
      const t = (elapsed - spark.delay) / 1000;
      if (t < 0 || t > 1.3) return;
      const at = time => { const drag = (1 - Math.exp(-3 * time)) / 3; return [spark.x + spark.vx * drag, spark.y + spark.vy * drag + 140 * time * time]; };
      context.globalAlpha = Math.max(0, 1 - t / 1.3);
      context.strokeStyle = spark.color;
      context.beginPath();
      context.moveTo(...at(Math.max(0, t - .07)));
      context.lineTo(...at(t));
      context.stroke();
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  if (typeof shakeDeck === "function") shakeDeck(14);
}

// Agitar el móvil en la pantalla final. El iPhone solo da permiso después de un toque.
let shakeListening = false;
function listenShake() {
  if (shakeListening) return;
  shakeListening = true;
  let previous = null;
  let last = 0;
  window.addEventListener("devicemotion", event => {
    const a = event.accelerationIncludingGravity;
    if (!a || a.x === null) return;
    const jolt = previous ? Math.abs(a.x - previous[0]) + Math.abs(a.y - previous[1]) + Math.abs(a.z - previous[2]) : 0;
    previous = [a.x, a.y, a.z];
    if (jolt < 24 || performance.now() - last < 1500) return;
    if (!deck.classList.contains("closing") || fateStage || document.querySelector("dialog[open]")) return;
    last = performance.now();
    partyBurst();
  });
}
function wireShake() {
  const button = document.getElementById("shake-party");
  if (!button) return;
  const Motion = window.DeviceMotionEvent;
  const needsPermission = typeof Motion?.requestPermission === "function";
  // Escuchar sin permiso no molesta: simplemente no llegan datos hasta que se concede.
  listenShake();
  button.addEventListener("click", () => {
    if (needsPermission) Motion.requestPermission().then(state => { if (state === "granted") listenShake(); }).catch(() => {});
    partyBurst();
  });
}

// Cuenta atrás para fin de año, visible en la portada y en todas las historias.
// Para ensayarla: añade ?prueba=10 a la dirección y faltarán diez segundos.
(function countdown() {
  const bar = document.getElementById("countdown");
  if (!bar) return;
  const rehearsal = Number(new URLSearchParams(location.search).get("prueba"));
  const midnight = rehearsal > 0 ? Date.now() + rehearsal * 1000 : new Date(2027, 0, 1).getTime();
  // Quien entre bien pasada la medianoche ve la felicitación, sin alarma.
  let rung = Date.now() - midnight > 10 * 60 * 1000;
  let awake = false;
  let timer = null;
  let lastTick = 0;
  const two = number => String(number).padStart(2, "0");

  function alarm() {
    const layer = document.createElement("dialog");
    layer.className = "newyear";
    layer.innerHTML = `<i aria-hidden="true">⏰</i><strong>¡FELIZ<br>2027!</strong><p>Se acabó el año. Besos, uvas y a molestar.</p><button type="button">Parar la alarma</button>${sfxContext?.state === "running" ? "" : "<small>¿No suena? Toca el fondo de la pantalla.</small>"}`;
    document.body.appendChild(layer);
    layer.showModal();
    let rounds = 0;
    let repeat = null;
    const ring = () => {
      sfx("alarm");
      navigator.vibrate?.([300, 100, 300, 100, 300]);
      if (++rounds >= 20) window.clearInterval(repeat);
    };
    ring();
    repeat = window.setInterval(ring, 1800);
    layer.querySelector("button").addEventListener("click", () => {
      window.clearInterval(repeat);
      navigator.vibrate?.(0);
      layer.close();
      layer.remove();
      partyBurst();
    });
  }

  function tick() {
    const left = Math.ceil((midnight - Date.now()) / 1000);
    if (left <= 0) {
      bar.textContent = "🎉 ¡Feliz 2027! 🎉";
      bar.classList.add("is-done");
      window.clearInterval(timer);
      if (!rung) { rung = true; alarm(); }
      return;
    }
    const days = Math.floor(left / 86400);
    bar.textContent = `⏰ Fin de año en ${days ? `${days} d ` : ""}${two(Math.floor(left / 3600) % 24)}:${two(Math.floor(left / 60) % 60)}:${two(left % 60)}`;
    bar.classList.toggle("is-close", left <= 60);
    // En los últimos diez minutos se pide que la pantalla no se apague.
    if (left <= 600 && !awake && navigator.wakeLock) {
      awake = true;
      navigator.wakeLock.request("screen").catch(() => { awake = false; });
    }
    if (left <= 10 && left !== lastTick) { lastTick = left; sfx("tick"); }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { awake = false; tick(); } });
  timer = window.setInterval(tick, 250);
  tick();
})();
