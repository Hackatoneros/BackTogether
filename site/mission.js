// Detail A: the mission on one clock. The legend buttons, the range and the play button all move
// the same time value; plan.js draws every mark from it, so any moment can be scrubbed to.
(() => {
  const figure = document.querySelector(".mission");
  if (!figure) return;

  const DURATION_MS = 15000;
  const { STEPS, create, stepAt, load3D } = window.BackTogetherPlan;
  const stepStart = (i) => (i === 0 ? 0 : STEPS[i - 1].end);

  const svg = figure.querySelector(".mission-map");
  const plan = create(svg);
  // The plan sits in a box the 3D hall can take over; the SVG keeps the box's shape underneath.
  const planBox = document.createElement("div");
  planBox.className = "mission-plan";
  svg.before(planBox);
  planBox.append(svg);
  let hall3d = null;
  const playButton = figure.querySelector(".play");
  const scrub = figure.querySelector(".scrub");
  const status = figure.querySelector(".status");
  const legendButtons = [...document.querySelectorAll(".legend button")];

  let t = 0;

  function render() {
    const state = plan.render(t);
    hall3d?.update(state);
    const current = stepAt(t);
    legendButtons.forEach((button, i) => {
      button.setAttribute("aria-current", String(i === current));
      button.classList.toggle("past", i < current);
    });
    status.textContent = `${current + 1} / 6 · ${STEPS[current].text}`;
    scrub.value = String(Math.round(t * 1000));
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

  // The 3D hall: fetched as the figure nears the screen, drawn only while it is on screen, and
  // recoloured when the page switches between day and night.
  function mount3D(module) {
    if (!module) return;
    hall3d = module.createHall3D(planBox, { svg, reducedMotion });
    planBox.classList.add("is-3d");
    hall3d.setColours(figure);
    hall3d.layout(plan);
    render();
    new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) hall3d.start();
      else hall3d.stop();
    }).observe(planBox);
    new MutationObserver(() => {
      hall3d.setColours(figure);
      render();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  }
  const nearby = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      nearby.disconnect();
      load3D().then(mount3D);
    },
    { rootMargin: "400px" },
  );
  nearby.observe(planBox);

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
