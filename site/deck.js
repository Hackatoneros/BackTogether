// Pitch deck viewer: one slide image at a time, with buttons, thumbnails, arrow keys and swipe.
const SLIDE_COUNT = 18;
const SWIPE_MIN_PX = 40;

const slide = document.getElementById("slide");
const counter = document.getElementById("slide-count");
const thumbs = document.getElementById("thumbs");
let current = 1;

const slidePath = (n) => `img/slides/slide-${String(n).padStart(2, "0")}.webp`;

function show(n) {
  current = ((n - 1 + SLIDE_COUNT) % SLIDE_COUNT) + 1;
  slide.src = slidePath(current);
  slide.alt = `Pitch deck, slide ${current} of ${SLIDE_COUNT}`;
  counter.textContent = `${current} / ${SLIDE_COUNT}`;
  thumbs.querySelectorAll("button").forEach((button, i) => {
    button.setAttribute("aria-current", String(i + 1 === current));
  });
  // Warm the cache so the next click is instant.
  new Image().src = slidePath((current % SLIDE_COUNT) + 1);
}

for (let n = 1; n <= SLIDE_COUNT; n++) {
  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute("aria-label", `Go to slide ${n}`);
  button.dataset.n = String(n).padStart(2, "0");
  button.innerHTML = `<img src="${slidePath(n)}" alt="" loading="lazy" width="160" height="90" />`;
  button.addEventListener("click", () => show(n));
  thumbs.append(button);
}

// The sheet index of all slides folds away under the deck; one button opens it.
const indexButton = document.querySelector(".deck-index");
indexButton.addEventListener("click", () => {
  const open = thumbs.hidden;
  thumbs.hidden = !open;
  indexButton.setAttribute("aria-expanded", String(open));
});

document.querySelector(".deck-btn.prev").addEventListener("click", () => show(current - 1));
document.querySelector(".deck-btn.next").addEventListener("click", () => show(current + 1));

document.addEventListener("keydown", (event) => {
  const deck = document.getElementById("pitch").getBoundingClientRect();
  const deckInView = deck.top < window.innerHeight && deck.bottom > 0;
  // Not while the simulation is open over the page, nor while someone types.
  if (!deckInView || document.querySelector("dialog[open]") || event.target.closest?.("input, textarea")) return;
  if (event.key === "ArrowLeft") show(current - 1);
  if (event.key === "ArrowRight") show(current + 1);
});

let touchStartX = null;
slide.addEventListener("touchstart", (event) => (touchStartX = event.touches[0].clientX), { passive: true });
slide.addEventListener("touchend", (event) => {
  if (touchStartX === null) return;
  const dx = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(dx) >= SWIPE_MIN_PX) show(current + (dx < 0 ? 1 : -1));
  touchStartX = null;
});

show(1);
