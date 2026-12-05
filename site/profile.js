// "Why two robots" as one clock you can drag: the drone takes off from the robot, sweeps and
// finds the child, then lands back on the robot, which has driven there and stays until the
// family arrives. The lanes underneath show who is working when. It plays once when it comes on
// screen (not with reduced motion); touching the slider takes over.
(() => {
  const root = document.querySelector(".profile-play");
  if (!root) return;

  const $ = (selector) => root.querySelector(selector);
  const drone = $(".pp-drone");
  const robot = $(".pp-robot");
  const child = $(".pp-child");
  const family = $(".pp-family");
  const view = $(".view");
  const scrub = $(".pt-scrub");
  const status = $(".pt-status");
  const bars = [...root.querySelectorAll(".pt-bar")];

  const HOME = 84; // the robot's centre at the start, with the drone docked on top
  const CHILD = 420;
  const BESIDE = 392; // where the robot stops, beside the child
  const DOCKED = 180; // the drone's centre when it sits on the robot
  const AIR = 54; // the drone's centre in flight
  const FAMILY_FROM = 660;
  const FAMILY_TO = 450;
  const PLAY_MS = 9000;
  // Phases on one clock from 0 to 1.
  const TAKEN_OFF = 0.08;
  const FOUND = 0.42;
  const ARRIVED = 0.66;
  const LANDED = 0.8;

  const STATUS = [
    [TAKEN_OFF, "The drone takes off from the robot."],
    [FOUND, "The drone sweeps the hall from above. The robot waits."],
    [ARRIVED, "Found. The drone holds above the child; the robot drives there."],
    [LANDED, "The robot is with the child. The drone, short of battery, lands back on it."],
    [0.999, "The robot stays with the child, on the call, until the family arrives."],
    [Infinity, "The family is back together. The drone is ready for the next search."],
  ];

  const clamp = (k) => Math.min(1, Math.max(0, k));
  const span = (t, from, to) => clamp((t - from) / (to - from));
  const ease = (k) => k * k * (3 - 2 * k);
  const mix = (a, b, k) => a + (b - a) * ease(k);

  function draw(t) {
    const robotX = mix(HOME, BESIDE, span(t, FOUND, ARRIVED));
    let droneX = mix(HOME, CHILD, span(t, TAKEN_OFF, FOUND));
    let droneY = mix(DOCKED, AIR, span(t, 0, TAKEN_OFF));
    if (t > ARRIVED) {
      const k = span(t, ARRIVED, LANDED);
      droneX = mix(CHILD, robotX, k);
      droneY = mix(AIR, DOCKED, k);
    }
    drone.setAttribute("x", droneX - 14);
    drone.setAttribute("y", droneY - 14);
    robot.setAttribute("x", robotX - 14);

    // The camera's view, only while the drone is up.
    const up = 1 - span(droneY, AIR + 40, DOCKED - 20);
    view.setAttribute("d", `M${droneX} ${droneY + 10} L${droneX - 140} 214 H${droneX + 140} Z`);
    view.style.opacity = up;

    child.classList.toggle("is-found", t >= FOUND);
    family.setAttribute("cx", mix(FAMILY_FROM, FAMILY_TO, span(t, LANDED, 1)));

    for (const bar of bars) {
      const from = Number(bar.dataset.from);
      const to = Number(bar.dataset.to);
      bar.style.setProperty("--from", from);
      bar.style.setProperty("--now", Math.min(Math.max(t, from), to));
    }
    status.textContent = STATUS.find(([until]) => t < until)[1];
  }

  let frame = 0;
  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  function play() {
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / PLAY_MS);
      scrub.value = Math.round(t * 1000);
      draw(t);
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  }

  scrub.addEventListener("input", () => {
    stop();
    draw(scrub.value / 1000);
  });

  // The finished story shows until it is first seen; then, with motion, it plays from the start.
  draw(1);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;
  const watcher = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      watcher.disconnect();
      play();
    },
    { threshold: 0.6 }
  );
  watcher.observe(root);
})();
