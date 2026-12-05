// "Live the search": the mission from the parent's side. The hero dives into hall A, then the
// stage splits: the parent's phone on one side of a crack, the hall from above on the other. The
// halves fit back together when the call opens, and the whole scene shrinks back into hall A as
// the map pulls out to the page. The child is somewhere new each time. Nothing is sent anywhere.
(() => {
  const dialog = document.querySelector(".experience");
  const openers = [...document.querySelectorAll("[data-experience]")];
  if (!dialog || !openers.length || !window.BackTogetherPlan) return;
  let opener = openers[0]; // the one used last, which gets focus back

  const { STEPS, create, stepAt, randomChild, load3D: loadHall3D } = window.BackTogetherPlan;
  // The search holds just before the call step until the parent joins it.
  const ROBOT_ARRIVES = STEPS[3].end - 0.001;
  const SEARCH_MS = 11000; // take-off, sweep, match and drive
  const CALL_MS = 4500; // the call opens and the drone flies home
  const SENDING_MS = 700;
  const DIVE_MS = 1100;
  const RETURN_MS = 2200;
  const WALK_MS = 9000; // your walk through the crowd to your child, after you join the call
  const PANELS_BACK_AT = 0.8; // share of the pull-out after which the hero's panels fade back in
  const END_HOLD_MS = 6500; // "Back together." stays this long before the pull-out; pointing at it holds it
  const DEFAULT_NAME = "Mia";
  const AT_REST = "The robot waits at the entrance, with the drone docked on top.";
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  const $ = (selector) => dialog.querySelector(selector);
  const stage = $(".xp-stage");
  const halves = [...dialog.querySelectorAll(".xp-half")];
  const form = $(".app-form");
  const nameInput = form.elements.child;
  const photoButton = $(".app-photo");
  const photoError = $(".app-error");
  const submitButton = form.querySelector(".app-primary");
  const notice = $(".app-notice");
  const joinButton = $(".app-join");
  const caption = $(".xp-caption");
  const endCard = $(".xp-end");
  const narrow = window.matchMedia("(max-width: 900px) and (max-aspect-ratio: 4/3)"); // as in styles.css

  // The hall: a copy of Detail A's plan, with its own clip id and no duplicate description.
  const svg = document.querySelector(".mission-map").cloneNode(true);
  svg.querySelector("desc")?.remove();
  svg.removeAttribute("aria-labelledby");
  svg.setAttribute("aria-hidden", "true");
  svg.querySelector("clipPath").id = "xp-hall-clip";
  svg.querySelector(".coverage").setAttribute("clip-path", "url(#xp-hall-clip)");
  const planBox = $(".xp-plan");
  planBox.append(svg);
  const plan = create(svg);
  const matchLabel = svg.querySelector(".found-label");

  // The hall in 3D, fetched the first time someone heads for the button; without it the 2D plan
  // stays. With it, and with motion allowed, you also live the search through your own eyes
  // (firstperson.js): without that, the phone and the hall from above split the screen as before.
  let hall3d = null;
  let eyes = null;
  let loading3d = null;
  function load3D() {
    loading3d ??= Promise.all([loadHall3D(), reducedMotion.matches ? null : loadHall3D("firstperson")])
      .then(([hallModule, eyesModule]) => {
        if (hallModule) {
          hall3d = hallModule.createHall3D(planBox, { svg, reducedMotion });
          planBox.classList.add("is-3d");
          hall3d.setColours(dialog);
          hall3d.layout(plan);
          hall3d.update(plan.state(t));
        }
        if (eyesModule) {
          eyes = eyesModule.createEyes($(".xp-eyes"), { reducedMotion });
          eyes.attachCall($(".call-feed"));
          eyes.setColours(dialog);
          eyes.layout(plan);
          eyes.update(plan.state(t));
          dialog.classList.add("is-fp");
          setScene(stage.dataset.scene);
        }
        if (dialog.open) startViews();
        return hall3d;
      })
      .catch(() => null);
    return loading3d;
  }

  // Only the views on screen are drawn: through your eyes the hall from above shows only while
  // you wait apart.
  function startViews() {
    eyes?.start();
    if (!eyes || stage.dataset.scene === "apart") hall3d?.start();
    else hall3d?.stop();
  }

  let t = 0;
  let frame = 0;
  let run = 0; // bumped on every reset, so a closed run's pending steps never land
  let diving = false;
  let opening = false; // the dive is running; a second click must not start another
  let returning = false; // the way back is running; the timer and the button must not both start it
  let endTimer = 0;

  function render() {
    // Drawn first: `hall3d?.update(...)` would skip its argument, and so the 2D plan, without 3D.
    const state = plan.render(t);
    hall3d?.update(state);
    eyes?.update(state);
    caption.textContent = t === 0 ? AT_REST : STEPS[stepAt(t)].text;
  }

  // Move the plan's clock to `target` over `ms`; with reduced motion, jump there.
  function playTo(target, ms) {
    cancelAnimationFrame(frame);
    if (reducedMotion.matches) {
      t = target;
      render();
      return Promise.resolve();
    }
    const from = t;
    const start = performance.now();
    return new Promise((resolve) => {
      const tick = (now) => {
        const k = Math.min(1, (now - start) / ms);
        t = from + (target - from) * k;
        render();
        if (k < 1) frame = requestAnimationFrame(tick);
        else resolve();
      };
      frame = requestAnimationFrame(tick);
    });
  }

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, reducedMotion.matches ? 0 : ms));

  // Scenes: intro (the opening card), phone (through your eyes, the app in your hand; only with the
  // first-person view), apart (the crack open: you and the hall from above), together (closed).
  function setScene(scene) {
    stage.dataset.scene = scene;
    halves.forEach((half) => (half.inert = scene === "intro"));
    if (!eyes) return;
    eyes.setMode({ intro: "look", phone: "look", apart: "wait" }[scene] ?? "walk");
    // Centre your view on the part of the screen left for it: beside the phone, or above it.
    if (narrow.matches) eyes.setFocus(0.5, scene === "intro" ? 0.5 : 0.22);
    else eyes.setFocus(scene === "intro" ? 0.5 : scene === "apart" ? 0.36 : 0.64);
    if (dialog.open) startViews();
  }

  // Crossing the breakpoint (a phone turned, a window resized) moves the phone: frame again.
  narrow.addEventListener?.("change", () => setScene(stage.dataset.scene));

  function showView(name) {
    for (const view of dialog.querySelectorAll("[data-view]")) view.hidden = view.dataset.view !== name;
  }

  function setPhoto(on) {
    photoButton.setAttribute("aria-pressed", String(on));
    if (on) photoError.hidden = true;
  }

  // Undo whatever the way back did to the stage, so the next run starts whole.
  function restoreStage() {
    clearTimeout(endTimer);
    returning = false;
    dialog.classList.remove("is-returning");
    stage.getAnimations().forEach((animation) => animation.cancel());
    stage.style.transform = "";
    stage.style.opacity = "";
    stage.style.transformOrigin = "";
  }

  function reset() {
    run += 1;
    cancelAnimationFrame(frame);
    restoreStage();
    t = 0;
    render();
    form.reset();
    setPhoto(false);
    photoError.hidden = true;
    submitButton.textContent = "Start the search";
    submitButton.disabled = false;
    notice.hidden = true;
    endCard.hidden = true;
    showView("form");
    setScene("intro");
    plan.setChild(randomChild());
    hall3d?.layout(plan);
    eyes?.layout(plan);
    render();
  }

  // The hero's map dives into hall A, then the simulation opens over it. The viewBox moves rather
  // than the element scaling, so the contours stay sharp all the way in.
  const terrain = document.querySelector(".field .terrain");
  const HOME_VIEW = terrain?.getAttribute("viewBox");
  const HALL_VIEW = [708, 788, 90, 56]; // hall A and the edge of town, in the map's units

  const view = (box) => terrain.setAttribute("viewBox", box.join(" "));
  const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

  // Move the map's camera between two views, at a constant speed in scale as a camera dive feels.
  // `onFrame` gets the eased progress after each move, for whatever travels with the camera.
  // `alive` is checked every frame: when it turns false (the run was closed) the flight stops.
  function flyMap(from, to, ms, onFrame = () => {}, alive = () => true) {
    const centre = ([x, y, w, h]) => [x + w / 2, y + h / 2];
    const [c0, c1] = [centre(from), centre(to)];
    const start = performance.now();
    return new Promise((resolve) => {
      const tick = (now) => {
        const k = Math.min(1, (now - start) / ms);
        const e = easeInOut(k);
        const w = from[2] * (to[2] / from[2]) ** e;
        const h = from[3] * (to[3] / from[3]) ** e;
        const cx = c0[0] + (c1[0] - c0[0]) * e;
        const cy = c0[1] + (c1[1] - c0[1]) * e;
        if (!alive()) return resolve();
        view([cx - w / 2, cy - h / 2, w, h]);
        onFrame(e);
        if (k < 1) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
  }

  function hallOnScreen() {
    const hall = terrain?.querySelector(".hall");
    if (!hall || reducedMotion.matches) return null;
    const box = hall.getBoundingClientRect();
    return box.bottom < 0 || box.top > innerHeight ? null : hall;
  }

  async function diveIn() {
    if (!hallOnScreen()) return;
    diving = true;
    terrain.closest(".field").classList.add("is-diving");
    await flyMap(HOME_VIEW.split(" ").map(Number), HALL_VIEW, DIVE_MS);
  }

  function diveOut() {
    diving = false;
    terrain?.setAttribute("viewBox", HOME_VIEW);
    terrain?.closest(".field").classList.remove("is-diving");
  }

  // The way back: the map pulls out while the whole scene shrinks into hall A, so the page you
  // left is where you land. Without the dive (hall off screen) the scene shrinks away on its own;
  // with reduced motion it simply closes.
  async function returnToPage() {
    if (returning || !dialog.open) return;
    returning = true;
    clearTimeout(endTimer);
    const mine = run;
    if (reducedMotion.matches) return dialog.close();
    // The 3D views hold their last frame on the way back: only the picture moves, which costs little.
    eyes?.stop();
    hall3d?.stop();
    dialog.classList.add("is-returning");
    if (!diving) {
      stage.style.transformOrigin = "50% 50%";
      await stage.animate([{ transform: "scale(1)", opacity: 1 }, { transform: "scale(0.2)", opacity: 0 }], {
        duration: RETURN_MS / 2,
        easing: "cubic-bezier(0.7, 0, 0.2, 1)",
        fill: "forwards",
      }).finished.catch(() => {});
      if (mine === run) dialog.close();
      return;
    }
    const hall = terrain.querySelector(".hall");
    const field = terrain.closest(".field");
    const vw = innerWidth;
    const vh = innerHeight;
    await flyMap(HALL_VIEW, HOME_VIEW.split(" ").map(Number), RETURN_MS, (e) => {
      const box = hall.getBoundingClientRect();
      const scale = (box.width / vw) ** e;
      const x = (box.left + box.width / 2) * e + (vw / 2) * (1 - e);
      const y = (box.top + box.height / 2) * e + (vh / 2) * (1 - e);
      stage.style.transform = `translate(${x - (scale * vw) / 2}px, ${y - (scale * vh) / 2}px) scale(${scale})`;
      stage.style.opacity = String(Math.min(1, (1 - e) / 0.3));
      if (e > PANELS_BACK_AT) field.classList.remove("is-diving");
    }, () => mine === run);
    if (mine === run) dialog.close();
  }

  // The map label sits in the free ground between the hero's panels, led to hall A by a line.
  // Where the panels leave no room for it (narrow screens) it hides; the title block's button stays.
  const callout = document.querySelector(".callout");
  const leader = document.querySelector(".callout-leader");
  const CALLOUT_RISE = 90; // px between the ring round the hall and the label above it
  const CALLOUT_MARGIN = 12;

  function placeCallout() {
    const field = terrain?.closest(".field");
    const hall = terrain?.querySelector(".hall");
    if (!callout || !field || !hall) return;
    callout.hidden = false;
    leader.hidden = false;
    const f = field.getBoundingClientRect();
    const h = hall.getBoundingClientRect();
    const ring = terrain.querySelector(".hall-ring").getBoundingClientRect();
    const panels = [".cartouche", ".legend", ".mission"].map((sel) => field.querySelector(sel).getBoundingClientRect());
    const { width, height } = callout.getBoundingClientRect();
    const anchor = [h.left + h.width / 2 - f.left, ring.top - f.top]; // top of the ring round the hall
    // The free band around the hall's x: from the nearest panel edge on the left to the one on the right.
    const left = Math.max(CALLOUT_MARGIN, ...panels.filter((p) => p.right - f.left <= anchor[0]).map((p) => p.right - f.left + CALLOUT_MARGIN));
    const right = Math.min(f.width - CALLOUT_MARGIN, ...panels.filter((p) => p.left - f.left >= anchor[0]).map((p) => p.left - f.left - CALLOUT_MARGIN));
    const x = Math.min(Math.max(anchor[0] - width / 2, left), right - width);
    const y = Math.max(CALLOUT_MARGIN, anchor[1] - CALLOUT_RISE - height);
    const fits = right - left >= width && anchor[1] - f.height < 0 && anchor[1] > height + 2 * CALLOUT_MARGIN;
    callout.hidden = !fits;
    leader.hidden = !fits;
    if (!fits) return;
    callout.style.left = `${x}px`;
    callout.style.top = `${y}px`;
    const from = [x + width / 2, y + height];
    leader.querySelector("path").setAttribute("d", `M${from[0]} ${from[1]} L${anchor[0]} ${anchor[1]}`);
  }

  if (callout) {
    new ResizeObserver(placeCallout).observe(terrain.closest(".field"));
    document.fonts?.ready.then(placeCallout);
  }

  const open = async (event) => {
    if (opening || dialog.open) return;
    opening = true;
    opener = event.currentTarget;
    reset();
    try {
      const ready = load3D();
      await diveIn();
      // Give the 3D hall a moment if it is still on its way; past that, the 2D plan opens.
      await Promise.race([ready, wait(1500)]);
      hall3d?.setColours(dialog);
      hall3d?.update(plan.state(t));
      eyes?.setColours(dialog);
      eyes?.update(plan.state(t));
      document.documentElement.classList.add("xp-open");
      dialog.showModal();
      startViews();
    } finally {
      opening = false;
    }
  };
  openers.forEach((button) => {
    button.addEventListener("click", open);
    button.addEventListener("pointerenter", load3D, { once: true });
    button.addEventListener("focus", load3D, { once: true });
  });

  $(".xp-begin").addEventListener("click", () => {
    setScene(eyes ? "phone" : "apart");
    nameInput.focus({ preventScroll: true });
  });

  photoButton.addEventListener("click", () => {
    setPhoto(photoButton.getAttribute("aria-pressed") !== "true");
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (photoButton.getAttribute("aria-pressed") !== "true") {
      photoError.hidden = false;
      photoButton.focus();
      return;
    }
    const name = nameInput.value.trim() || DEFAULT_NAME;
    for (const slot of dialog.querySelectorAll(".xp-name")) slot.textContent = name;
    matchLabel.textContent = name.toUpperCase();

    const mine = run;
    submitButton.textContent = "Sending to the robot…";
    submitButton.disabled = true;
    await wait(SENDING_MS);
    if (mine !== run) return;
    showView("sent");
    if (eyes) setScene("apart");
    await playTo(ROBOT_ARRIVES, SEARCH_MS);
    if (mine !== run) return;
    caption.textContent = `The robot is with ${name}. It has told you, and waits for you to join.`;
    notice.hidden = false;
    joinButton.focus();
  });

  joinButton.addEventListener("click", async () => {
    const mine = run;
    notice.hidden = true;
    showView("call");
    // The button just pressed is gone: keep the focus on the call, not on the page behind.
    $(".app-call").focus({ preventScroll: true });
    setScene("together");
    // Through your eyes, you walk to your child while the call runs; the phone shows the robot's camera.
    await Promise.all([playTo(1, CALL_MS), eyes?.walk(WALK_MS)]);
    if (mine !== run) return;
    endCard.hidden = false;
    endCard.querySelector(".btn").focus({ preventScroll: true });
    // With motion the scene pulls out by itself; otherwise the button takes you back.
    if (reducedMotion.matches) return;
    endTimer = setTimeout(() => mine === run && returnToPage(), END_HOLD_MS);
  });

  // A visitor still reading the end card keeps it: pointing at it cancels the pull-out.
  endCard.addEventListener("pointerenter", () => clearTimeout(endTimer));
  $(".xp-back").addEventListener("click", () => returnToPage());
  $(".xp-close").addEventListener("click", () => dialog.close());

  dialog.addEventListener("close", () => {
    hall3d?.stop();
    eyes?.stop();
    reset();
    diveOut();
    document.documentElement.classList.remove("xp-open");
    opener.focus({ preventScroll: true });
  });

  reset();
})();
