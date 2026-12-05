// Demo video. YouTube refuses an embed whose page sends no referrer (error 153), and a page
// opened from disk (file://) never sends one. There, swap the player for the poster linking to
// YouTube; on the published site (https) the player stays as it is.
(() => {
  if (location.protocol.startsWith("http")) return;
  const player = document.querySelector(".video iframe");
  if (!player) return;

  const poster = document.createElement("a");
  poster.className = "poster";
  poster.href = "https://youtu.be/EdFg0o63MuE";
  poster.innerHTML = `
    <img src="img/demo-poster.webp" alt="Frame from the demo: the drone camera has found and locked on the child" width="1280" height="720" />
    <span class="poster-play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3v10l8-5z" /></svg>Play on YouTube</span>`;
  player.replaceWith(poster);
})();
