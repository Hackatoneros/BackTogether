// The field record: four silent loops of the real run. Each plays only while it is on screen and
// is fetched only then. With reduced motion nothing plays by itself: each keeps its controls.
(() => {
  const videos = [...document.querySelectorAll(".reel video")];
  if (!videos.length) return;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reducedMotion || !("IntersectionObserver" in window)) {
    videos.forEach((video) => (video.controls = true));
    return;
  }
  const watcher = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) target.play().catch(() => (target.controls = true));
        else target.pause();
      }
    },
    { threshold: 0.4 }
  );
  videos.forEach((video) => watcher.observe(video));
})();
