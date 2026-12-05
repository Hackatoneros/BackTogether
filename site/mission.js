// Detail A: the mission on one clock. The legend buttons, the range and the play button all move
// the same time value; every mark on the plan is drawn from it, so any moment can be scrubbed to.
(() => {
  const figure = document.querySelector(".mission");
  if (!figure) return;

  const DURATION_MS = 15000;
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ROBOT_HOME = [68, 196];
  const HOVER = [268, 112]; // above the child
  const DRONE_PATH = "M68 196 V180 H324 V120 H268 V112";
  const COVERAGE_PATH = "M68 180 H324 V120 H268";
  const CLIMB_PX = 16; // the take-off from the robot, before the camera starts covering ground

  // Each step owns a slice of the clock; the legend and the status line read from this table.
  const STEPS = [
    { end: 0.08, text: "A parent sends the child's name and photos from their phone." },
    { end: 0.36, text: "The drone takes off and sweeps the hall lane by lane, over the blocks." },
    { end: 0.44, text: "It recognises that one child and reports the position." },
    { end: 0.76, text: "The robot drives there, the long way round the blocks." },
    { end: 0.88, text: "It stays with the child and opens a call with the parents." },
    { end: 1, text: "The drone flies home and lands on the robot." },
  ];
  const stepStart = (i) => (i === 0 ? 0 : STEPS[i - 1].end);

  const svg = figure.querySelector(".mission-map");
  const $ = (selector) => svg.querySelector(selector);
  const drone = $(".mk-drone");
  const robot = $(".mk-robot");
  const droneRoute = $(".route-drone");
  const coverage = $(".coverage");
  const robotRoute = $(".route-robot");
  const photoLink = $(".link-photo");
  const callLink = $(".link-call");
  const found = $(".found");
  const child = $(".mk-child");
  const playButton = figure.querySelector(".play");
  const scrub = figure.querySelector(".scrub");
  const status = figure.querySelector(".status");
  const legendButtons = [...document.querySelectorAll(".legend button")];

  droneRoute.setAttribute("d", DRONE_PATH);
  coverage.setAttribute("d", COVERAGE_PATH);

  // People in the hall: fixed positions, never identified. Only the child gets a mark.
  const PEOPLE = [
    [70, 30], [122, 70], [178, 34], [300, 66], [62, 104], [150, 98], [176, 132], [326, 78],
    [100, 126], [230, 76], [250, 136], [128, 176], [180, 170], [236, 168], [270, 178], [96, 210],
    [210, 72], [262, 36], [84, 166], [156, 210], [222, 210], [290, 212],
  ];
  const people = $(".people");
  for (const [cx, cy] of PEOPLE) {
    const dot = document.createElementNS(SVG_NS, "circle");
    dot.setAttribute("cx", cx);
    dot.setAttribute("cy", cy);
    dot.setAttribute("r", 3.2);
    people.append(dot);
  }

  const lengthOf = (path) => path.getTotalLength();
  const lengths = new Map(
    [droneRoute, coverage, robotRoute, photoLink, callLink].map((p) => [p, lengthOf(p)]),
  );

  // Draw a path from its start, as a plotter would: share 0 hides it, 1 shows all of it.
  function draw(path, share) {
    const length = lengths.get(path);
    path.style.strokeDasharray = `${length} ${length}`;
    path.style.strokeDashoffset = String(length * (1 - clamp(share)));
  }

  function clamp(v) {
    return Math.min(1, Math.max(0, v));
  }

  // 0..1 progress of t through [a, b], eased out so marks settle rather than stop.
  function phase(t, a, b) {
    const x = clamp((t - a) / (b - a));
    return 1 - (1 - x) ** 3;
  }

  function place(marker, [x, y]) {
    marker.setAttribute("x", x - 10);
    marker.setAttribute("y", y - 10);
  }

  function pointAlong(path, share) {
    const p = path.getPointAtLength(lengths.get(path) * clamp(share));
    return [p.x, p.y];
  }

  let t = 0;

  function render() {
    const sweep = phase(t, STEPS[0].end, STEPS[1].end);
    const locate = phase(t, STEPS[1].end, STEPS[2].end);
    const drive = phase(t, STEPS[2].end, STEPS[3].end);
    const call = phase(t, STEPS[3].end, STEPS[4].end);
    const home = phase(t, STEPS[4].end, STEPS[5].end);

    draw(photoLink, phase(t, 0, STEPS[0].end));
    photoLink.classList.toggle("done", t >= STEPS[0].end);

    draw(droneRoute, sweep);
    // Coverage starts after take-off: the first segment of the route is the climb.
    const climbShare = CLIMB_PX / lengths.get(droneRoute);
    draw(coverage, clamp((sweep - climbShare) / (1 - climbShare)));

    found.style.opacity = String(locate);
    found.querySelector(".found-ring").setAttribute("r", String(26 - 12 * locate));
    child.classList.toggle("seen", locate > 0.5);

    draw(robotRoute, drive);
    place(robot, drive > 0 ? pointAlong(robotRoute, drive) : ROBOT_HOME);

    draw(callLink, call);
    callLink.classList.toggle("open", call >= 1);

    if (home > 0) {
      const [hx, hy] = HOVER;
      const [rx, ry] = pointAlong(robotRoute, 1);
      place(drone, [hx + (rx - hx) * home, hy + (ry - hy) * home]);
    } else {
      place(drone, sweep > 0 ? pointAlong(droneRoute, sweep) : ROBOT_HOME);
    }
    drone.classList.toggle("landed", t === 0 || home >= 1);

    const current = currentStep();
    legendButtons.forEach((button, i) => {
      button.setAttribute("aria-current", String(i === current));
      button.classList.toggle("past", i < current);
    });
    status.textContent = `${current + 1} / 6 · ${STEPS[current].text}`;
    scrub.value = String(Math.round(t * 1000));
  }

  function currentStep() {
    return Math.max(0, STEPS.findIndex((s) => t < s.end || s.end === 1));
  }

  // Playback: plays to `stopAt`, then holds.
  let playing = false;
  let stopAt = 1;
  let last = 0;

  function frame(now) {
    if (!playing) return;
    t = Math.min(stopAt, t + (now - last) / DURATION_MS);
    last = now;
    render();
    if (t >= stopAt) return setPlaying(false);
    requestAnimationFrame(frame);
  }

  function setPlaying(on, until = 1) {
    playing = on;
    stopAt = until;
    figure.classList.toggle("is-playing", on);
    playButton.setAttribute("aria-label", on ? "Pause the mission" : "Play the mission");
    if (on) {
      if (t >= stopAt) t = until === 1 ? 0 : t;
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  // A step shows its own move: jump to where it starts and play just that slice.
  // With reduced motion the step's end state appears at once.
  legendButtons.forEach((button, i) => {
    button.addEventListener("click", () => {
      if (reducedMotion.matches) {
        t = STEPS[i].end === 1 ? 1 : STEPS[i].end - 0.001;
        setPlaying(false);
        return render();
      }
      t = stepStart(i);
      render();
      setPlaying(true, STEPS[i].end === 1 ? 1 : STEPS[i].end - 0.001);
    });
  });

  playButton.addEventListener("click", () => setPlaying(!playing));

  scrub.addEventListener("input", () => {
    setPlaying(false);
    t = Number(scrub.value) / 1000;
    render();
  });

  // Start once the plan is on screen; with reduced motion, show the finished mission instead.
  if (reducedMotion.matches) {
    t = 1;
    render();
    setPlaying(false);
  } else {
    render();
    setPlaying(false);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          setPlaying(true);
        }
      },
      { threshold: 0.4 },
    );
    observer.observe(svg);
  }
})();
