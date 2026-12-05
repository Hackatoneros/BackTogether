// The technical notes show their numbers working, each once as it comes on screen (never with
// reduced motion, where the finished state stays): the simulator's sweep covering the hall, the
// recognition steps in order, and where the data goes.
(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canPlay = !reducedMotion && "IntersectionObserver" in window;

  // Run `start` once, the first time `element` is mostly on screen.
  function whenSeen(element, start) {
    if (!element || !canPlay) return;
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        watcher.disconnect();
        start();
      },
      { threshold: 0.6 }
    );
    watcher.observe(element);
  }

  // --- The sweep: the simulator's lanes over a 30 × 20 m hall (1 unit = 10 cm) ---------------
  const sweep = document.querySelector(".sweep");
  if (sweep) {
    const HALL = { w: 30, h: 20 }; // metres
    const FOOTPRINT = 3.2; // half the camera's square on the floor, in metres
    const MINUTES = 11; // the simulator's time for the whole hall
    const PLAY_MS = 7000;
    const lane = sweep.querySelector(".sweep-lane");
    const cover = sweep.querySelector(".sweep-cover");
    const head = sweep.querySelector(".sweep-head");
    const pct = sweep.querySelector(".sweep-pct");
    const min = sweep.querySelector(".sweep-min");
    const replay = sweep.querySelector(".sweep-replay");
    const length = lane.getTotalLength();
    let frame = 0;
    let drawnTo = 0; // how far along the lane the cells have been counted

    // Coverage is counted, not faked: one-metre cells, each seen once the camera's square passes.
    const seen = new Uint8Array(HALL.w * HALL.h);
    let seenCount = 0;
    function look(x, y) {
      for (let cy = 0; cy < HALL.h; cy++) {
        for (let cx = 0; cx < HALL.w; cx++) {
          const i = cy * HALL.w + cx;
          if (seen[i] || Math.abs(cx + 0.5 - x) > FOOTPRINT || Math.abs(cy + 0.5 - y) > FOOTPRINT) continue;
          seen[i] = 1;
          seenCount++;
        }
      }
    }

    function draw(k) {
      const shown = length * k;
      for (const path of [lane, cover]) {
        path.style.strokeDasharray = `${shown} ${length}`;
      }
      const point = lane.getPointAtLength(shown);
      head.setAttribute("cx", point.x);
      head.setAttribute("cy", point.y);
      // Walk the cells along the stretch drawn since the last frame.
      for (let d = drawnTo; d <= shown; d += 5) {
        const p = lane.getPointAtLength(d);
        look(p.x / 10, p.y / 10);
      }
      drawnTo = shown;
      pct.textContent = Math.round((seenCount / seen.length) * 100);
      min.textContent = (MINUTES * k).toFixed(k < 1 ? 1 : 0);
    }

    function play() {
      cancelAnimationFrame(frame);
      seen.fill(0);
      seenCount = 0;
      drawnTo = 0;
      const start = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - start) / PLAY_MS);
        draw(k);
        frame = k < 1 ? requestAnimationFrame(tick) : 0;
      };
      frame = requestAnimationFrame(tick);
    }

    replay.hidden = !canPlay;
    if (canPlay) {
      // Empty until it is seen, so the sweep is watched from its first lane.
      for (const path of [lane, cover]) path.style.strokeDasharray = `0 ${length}`;
      head.setAttribute("cx", 32);
      head.setAttribute("cy", 25);
      pct.textContent = "0";
      min.textContent = "0.0";
    }
    replay.addEventListener("click", play);
    whenSeen(sweep, play);
  }

  // --- Recognition: the steps light up in order, ending on the one match -----------------------
  const steps = document.querySelector(".match-steps");
  if (steps && canPlay) {
    const STEP_MS = 650;
    steps.classList.add("is-waiting");
    whenSeen(steps, () => {
      [...steps.children].forEach((step, i) => setTimeout(() => step.classList.add("is-on"), STEP_MS * (i + 1)));
    });
  }

  // --- Where the data goes: the links draw on, the cloud never gets one ------------------------
  const flow = document.querySelector(".flow");
  if (flow && canPlay) {
    flow.classList.add("is-waiting");
    whenSeen(flow, () => flow.classList.remove("is-waiting"));
  }
})();
