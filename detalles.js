// Detalles del rebobinado: ya vistos, imagen ampliada y pausa al mantener pulsado.
const SEEN_KEY = "rebobinado-vistos";
function seenStories() {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY)) || []; } catch { return []; }
}
function markSeen(id) {
  try { localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set([...seenStories(), id])])); } catch { /* modo privado */ }
}

// Tocar la imagen la enseña a pantalla completa; otro toque la cierra.
function wireZoom() {
  const dialog = document.createElement("dialog");
  dialog.className = "zoom-dialog";
  dialog.innerHTML = `<img alt=""><button type="button">Toca para cerrar ×</button>`;
  document.body.appendChild(dialog);
  dialog.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => sfx("back"));
  document.getElementById("deck").addEventListener("click", event => {
    const source = event.target.closest(".slide-art")?.querySelector("img");
    if (!source?.src || dialog.open) return;
    const image = dialog.querySelector("img");
    image.src = source.src;
    image.alt = source.alt;
    dialog.showModal();
    sfx("whoosh");
  });
}

// Como en las historias: mantener pulsado congela las animaciones y despeja la pantalla.
function wireHold() {
  const deck = document.getElementById("deck");
  let timer = null;
  let held = false;
  let paused = [];
  let origin = null;
  const release = () => {
    window.clearTimeout(timer);
    if (deck.classList.contains("is-held")) sfx("resume");
    deck.classList.remove("is-held");
    paused.forEach(animation => animation.play());
    paused = [];
  };
  deck.addEventListener("pointerdown", event => {
    held = false;
    if (step < 0 || step >= slides.length || event.target.closest(INTERACTIVE)) return;
    origin = [event.clientX, event.clientY];
    timer = window.setTimeout(() => {
      held = true;
      deck.classList.add("is-held");
      sfx("pause");
      paused = document.getAnimations().filter(animation => animation.playState === "running" && !animation.transitionProperty);
      paused.forEach(animation => animation.pause());
    }, 350);
  });
  deck.addEventListener("pointermove", event => {
    if (!held && origin && Math.hypot(event.clientX - origin[0], event.clientY - origin[1]) > 12) window.clearTimeout(timer);
  });
  ["pointerup", "pointercancel", "pointerleave"].forEach(type => deck.addEventListener(type, release));
  deck.addEventListener("contextmenu", event => { if (step >= 0 && step < slides.length) event.preventDefault(); });
  return () => held;
}
const INTERACTIVE = "a, button, input, label, form, dialog, .quiz, .wish-result, .slide-art, .tape-fx";
