// Hall A in 3D, for the "Live the search" simulation: the same hall, crowd, blocks and routes as
// the 2D plan, seen at an angle from above. It draws whatever plan.js says the mission is doing at
// time t, so the 2D and 3D views can never disagree. Loaded on demand by experience.js.
import * as THREE from "./vendor/three/three.module.min.js";

const METRE = 10; // plan units per metre
const HALL = { x: 40, y: 20, w: 300, h: 200 }; // in plan units
const CRUISE = 4; // the drone's height while it searches, m
const WALL = { height: 0.7, thickness: 0.16 };
const ENTRANCE = [182, 206]; // the gap in the west wall, plan y
// The camera's footprint across a lane, m: a little wider than the 6 m between lanes, so the
// passes overlap and leave no strip of the hall unseen.
const COVERAGE_WIDTH = 6.4;
const VIEW = { elevation: 0.95, azimuth: -0.18, drift: 0.04 }; // radians
// Once the robot is with the child, the camera closes in on the two of them, this many times.
// It comes down lower and swings round behind the child, to look at the robot's screen as the
// child sees it; `side` turns it off the child's line, so the child does not hide the robot.
const CLOSE_UP = { zoom: 4.4, seconds: 1.6, elevation: 0.72, side: 0.55 };
// Robot and drone drawn larger than life: at true size they would be specks in a 30 m hall.
// plan.js keeps the robot's route ROBOT_RADIUS clear of people, which covers this size.
const ROBOT_SCALE = 2;
const DRONE_SCALE = 2.4;
// The Bobac's own colours (white shell, black lid, red band), the same by day and by night.
const BOBAC = { shell: 0xeeeeea, lid: 0x1d1d1f, band: 0xc8102e, box: 0xdcdcd5, pad: 0xb8865a, target: 0xf6f6f2 };
// The landing pad, centred across the lid in front of the box, where the drone rides (robot's own
// metres, x forward).
const PAD = { x: 0.12, y: 0.31, z: 0, size: 0.32 };

const HALF_W = HALL.w / METRE / 2;
const HALF_H = HALL.h / METRE / 2;

// Plan (x, y) to world (x, z), centred on the hall; y is up.
const toWorld = ([x, y], height = 0) =>
  new THREE.Vector3((x - HALL.x - HALL.w / 2) / METRE, height, (y - HALL.y - HALL.h / 2) / METRE);

// The page's colours, read from its custom properties, so the hall follows day and night.
function readColours(element) {
  const style = getComputedStyle(element);
  const read = (name) => {
    const value = style.getPropertyValue(name).trim();
    const rgba = value.match(/rgba?\(([^)]+)\)/);
    if (!rgba) return { color: new THREE.Color(value), alpha: 1 };
    const [r, g, b, a = 1] = rgba[1].split(",").map(Number);
    return { color: new THREE.Color(`rgb(${r}, ${g}, ${b})`), alpha: a };
  };
  return {
    floor: read("--paper-deep"),
    rule: read("--rule"),
    ink: read("--ink"),
    table: read("--paper"),
    block: read("--block"),
    crowd: read("--crowd"),
    tech: read("--tech"),
    techSoft: read("--tech-soft"),
    accent: read("--red"),
    family: read("--family"),
    frame: read("--frame"),
  };
}

// A flat band along a route, `width` wide, revealed from its start with setDrawRange. Each
// segment gets its own quad, so the lawnmower's sharp turns stay square instead of spiking.
function ribbon(points, width, height) {
  const positions = [];
  const index = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b] = [points[i], points[i + 1]];
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (-(b.z - a.z) / length) * (width / 2);
    const nz = ((b.x - a.x) / length) * (width / 2);
    const k = i * 4;
    // Held inside the walls: a wide band at the end of a lane would otherwise run through them.
    for (const [x, z] of [[a.x + nx, a.z + nz], [a.x - nx, a.z - nz], [b.x + nx, b.z + nz], [b.x - nx, b.z - nz]]) {
      positions.push(Math.min(HALF_W, Math.max(-HALF_W, x)), height, Math.min(HALF_H, Math.max(-HALF_H, z)));
    }
    index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

function reveal(object, share, perStep) {
  const steps = object.userData.steps;
  object.geometry.setDrawRange(0, Math.floor(steps * Math.min(1, Math.max(0, share))) * perStep);
}

export function createHall3D(container, { svg, reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "xp-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.append(renderer.domElement);

  const label = document.createElement("p");
  label.className = "xp-label3d";
  label.setAttribute("aria-hidden", "true");
  label.innerHTML = "<b></b><span></span>";
  container.append(label);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
  const sky = new THREE.HemisphereLight(0xffffff, 0x888888, 2.2);
  const sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.position.set(-12, 22, -8); // from the north-west, as on the map
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 14, bottom: -14, near: 1, far: 60 });
  sun.shadow.bias = -0.0008;
  scene.add(sky, sun);

  const materials = {};
  const material = (name, options = {}) => (materials[name] = new THREE.MeshLambertMaterial(options));
  material("floor");
  material("wall");
  material("table");
  material("block");
  material("crowd");
  material("child");
  for (const [name, color] of Object.entries(BOBAC)) material(`bobac-${name}`, { color });
  material("screen");
  material("drone");
  material("rotor");
  // Ribbons lie flat on the floor: drawn from both sides, as their winding depends on direction.
  material("coverage", { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  material("route", { side: THREE.DoubleSide });
  material("cone", { transparent: true, depthWrite: false, side: THREE.DoubleSide });
  materials.ring = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.DoubleSide });
  materials.edges = new THREE.LineBasicMaterial();
  materials.grid = new THREE.LineBasicMaterial({ transparent: true });
  materials.trail = new THREE.LineBasicMaterial();

  // A box on the floor, plan rect (x, y, w, h), with drawn edges like the map's linework.
  function box([x, y, w, h], height, mat, group) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w / METRE, height, h / METRE), mat);
    mesh.position.copy(toWorld([x + w / 2, y + h / 2], height / 2));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), materials.edges);
    mesh.add(edges);
    group.add(mesh);
    return mesh;
  }

  // ---- The hall itself: built once, from the 2D plan's own geometry ----
  const hall = new THREE.Group();
  scene.add(hall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL.w / METRE, HALL.h / METRE), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  hall.add(floor);

  const gridPoints = [];
  for (let x = HALL.x + 50; x < HALL.x + HALL.w; x += 50) gridPoints.push(toWorld([x, HALL.y], 0.005), toWorld([x, HALL.y + HALL.h], 0.005));
  for (let y = HALL.y + 50; y < HALL.y + HALL.h; y += 50) gridPoints.push(toWorld([HALL.x, y], 0.005), toWorld([HALL.x + HALL.w, y], 0.005));
  hall.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gridPoints), materials.grid));

  const t = WALL.thickness * METRE;
  const { x: hx, y: hy, w: hw, h: hh } = HALL;
  for (const rect of [
    [hx - t / 2, hy - t / 2, hw + t, t], // north
    [hx - t / 2, hy + hh - t / 2, hw + t, t], // south
    [hx + hw - t / 2, hy, t, hh], // east
    [hx - t / 2, hy, t, ENTRANCE[0] - hy], // west, north of the entrance
    [hx - t / 2, ENTRANCE[1], t, hy + hh - ENTRANCE[1]], // west, south of it
  ]) {
    box(rect, WALL.height, materials.wall, hall);
  }

  const rectOf = (el) => ["x", "y", "width", "height"].map((a) => Number(el.getAttribute(a)));
  svg.querySelectorAll(".tables rect").forEach((el) => box(rectOf(el), 0.75, materials.table, hall));
  svg.querySelectorAll(".barrier rect").forEach((el) => box(rectOf(el), 1.3, materials.block, hall));

  const personShape = new THREE.CapsuleGeometry(0.24, 0.95, 4, 12);
  svg.querySelectorAll(".people circle").forEach((el) => {
    const person = new THREE.Mesh(personShape, materials.crowd);
    person.position.copy(toWorld([Number(el.getAttribute("cx")), Number(el.getAttribute("cy"))], 0.68));
    person.castShadow = true;
    hall.add(person);
  });

  const child = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.5, 4, 10), materials.child);
  child.castShadow = true;
  scene.add(child);

  const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 48), materials.ring);
  ring.rotation.x = -Math.PI / 2;
  scene.add(ring);

  // The ground robot, after the Bobac3 as we fitted it: a white round base with a black lid and a red
  // band, an electronics box and a post at the back, a landscape screen with a webcam on top, and
  // the drone's cardboard landing pad over the front left. Built in metres, facing +x.
  const robot = new THREE.Group();
  function part(geometry, name, [x, y, z], outline = true) {
    const mesh = new THREE.Mesh(geometry, materials[name]);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    if (outline) mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geometry, 40), materials.edges));
    robot.add(mesh);
    return mesh;
  }
  part(new THREE.CylinderGeometry(0.24, 0.24, 0.26, 40), "bobac-shell", [0, 0.15, 0]);
  part(new THREE.CylinderGeometry(0.243, 0.243, 0.014, 40), "bobac-band", [0, 0.25, 0], false);
  part(new THREE.CylinderGeometry(0.241, 0.241, 0.03, 40), "bobac-lid", [0, 0.295, 0], false);
  // The front's sensor eyes and slot.
  for (const z of [-0.09, 0.09]) part(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 12), "bobac-lid", [0.23, 0.13, z], false).rotation.z = Math.PI / 2;
  part(new THREE.BoxGeometry(0.02, 0.022, 0.1), "bobac-lid", [0.235, 0.13, 0], false);
  part(new THREE.BoxGeometry(0.17, 0.13, 0.19), "bobac-box", [-0.13, 0.375, 0]);
  part(new THREE.BoxGeometry(0.05, 0.22, 0.11), "bobac-box", [-0.16, 0.55, 0]);
  const head = new THREE.Group();
  head.position.set(-0.14, 0.75, 0);
  head.rotation.z = 0.17; // the screen leans back a little
  robot.add(head);
  const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.24, 0.37), materials["bobac-lid"]);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.2), materials.screen);
  screen.rotation.y = Math.PI / 2;
  screen.position.x = 0.014;
  const webcam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.08), materials["bobac-lid"]);
  webcam.position.y = 0.135;
  head.add(bezel, screen, webcam);
  bezel.castShadow = true;
  const pad = part(new THREE.BoxGeometry(PAD.size, 0.008, PAD.size), "bobac-pad", [PAD.x, PAD.y - 0.004, PAD.z]);
  part(new THREE.BoxGeometry(PAD.size * 0.66, 0.003, PAD.size * 0.66), "bobac-target", [PAD.x, PAD.y + 0.001, PAD.z], false);
  pad.receiveShadow = true;
  robot.scale.setScalar(ROBOT_SCALE);
  scene.add(robot);
  const padLocal = new THREE.Vector3(PAD.x, PAD.y, PAD.z);

  // The drone, a HoverAir X1: a flat square cage round four rotors.
  const drone = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.2), materials.drone);
  drone.add(body);
  const rotors = [];
  const CAGE = 0.13; // half the cage's side, m
  for (const [x, z, w, d] of [[CAGE, 0, 0.012, CAGE * 2], [-CAGE, 0, 0.012, CAGE * 2], [0, CAGE, CAGE * 2, 0.012], [0, -CAGE, CAGE * 2, 0.012]]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, d), materials.drone);
    bar.position.set(x, 0, z);
    drone.add(bar);
  }
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const rotor = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.006, 20), materials.rotor);
    rotor.position.set(x * 0.068, 0.012, z * 0.068);
    rotors.push(rotor);
    drone.add(rotor);
  }
  drone.traverse((piece) => (piece.castShadow = true));
  drone.scale.setScalar(DRONE_SCALE);
  scene.add(drone);

  // What the drone's camera takes in: a faint square pyramid from the drone down to its footprint.
  const sight = new THREE.ConeGeometry(COVERAGE_WIDTH / Math.SQRT2, 1, 4, 1, true);
  sight.rotateY(Math.PI / 4);
  const cone = new THREE.Mesh(sight, materials.cone);
  scene.add(cone);

  // ---- Routes: laid out again for every run, as the child stands somewhere new ----
  let coverage = null;
  let robotRoute = null;
  let trail = null;
  let childAt = new THREE.Vector3();

  function layout(plan) {
    for (const old of [coverage, robotRoute, trail]) {
      if (!old) continue;
      scene.remove(old);
      old.geometry.dispose();
    }
    const coveragePoints = plan.points("coverage").map((p) => toWorld(p));
    coverage = new THREE.Mesh(ribbon(coveragePoints, COVERAGE_WIDTH, 0.012), materials.coverage);
    coverage.userData.steps = coveragePoints.length - 1;
    coverage.receiveShadow = true;

    const robotPoints = plan.points("robot").map((p) => toWorld(p));
    robotRoute = new THREE.Mesh(ribbon(robotPoints, 0.16, 0.024), materials.route);
    robotRoute.userData.steps = robotPoints.length - 1;

    // The drone's track, drawn in the air at cruising height after the climb off the robot.
    const dronePoints = plan.points("drone").map((p, i) => toWorld(p, i === 0 ? PAD.y * ROBOT_SCALE : CRUISE));
    trail = new THREE.Line(new THREE.BufferGeometry().setFromPoints(dronePoints), materials.trail);
    trail.userData.steps = dronePoints.length;

    scene.add(coverage, robotRoute, trail);
    childAt = toWorld(plan.state(0).child);
    child.position.copy(childAt).setY(0.4);
    ring.position.copy(childAt).setY(0.03);
    label.querySelector("b").textContent = svg.querySelector(".found-label").textContent;
    label.querySelector("span").textContent = svg.querySelector(".found-coord").textContent;
  }

  let colours = null;
  function setColours(element) {
    colours = readColours(element);
    const set = (name, key, extra = {}) => {
      materials[name].color.copy(colours[key].color);
      Object.assign(materials[name], extra);
    };
    set("floor", "floor");
    set("wall", "table");
    set("table", "table");
    set("block", "block");
    set("crowd", "crowd");
    set("drone", "tech");
    set("rotor", "tech");
    set("route", "ink");
    set("coverage", "techSoft", { opacity: Math.min(0.5, colours.techSoft.alpha * 2.2) });
    set("cone", "tech", { opacity: 0.1 });
    set("ring", "accent");
    set("edges", "ink");
    set("grid", "rule", { opacity: Math.max(0.35, colours.rule.alpha) });
    set("trail", "tech");
    // Light colours follow the sheet: a warm day, a cool night.
    sky.color.copy(colours.table.color).lerp(new THREE.Color(0xffffff), 0.6);
    sky.groundColor.copy(colours.floor.color);
  }

  // ---- Camera: an ortho view from the south-west, the whole hall framed with a margin ----
  const hallCentre = new THREE.Vector3(0, 0, 0.6);
  const target = hallCentre.clone();
  function aim(azimuth, elevation = VIEW.elevation) {
    const distance = 60;
    camera.position.set(
      Math.sin(azimuth) * Math.cos(elevation) * distance,
      Math.sin(elevation) * distance,
      Math.cos(azimuth) * Math.cos(elevation) * distance,
    ).add(target);
    camera.lookAt(target);
  }

  function fit() {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    target.copy(hallCentre);
    aim(VIEW.azimuth);
    camera.updateMatrixWorld();
    // Frame the hall's corners (and the drone's height) in the camera's own axes.
    const half = [HALL.w / METRE / 2 + 0.5, HALL.h / METRE / 2 + 0.5];
    const inverse = camera.matrixWorldInverse;
    let [minX, maxX, minY, maxY] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const x of [-half[0], half[0]]) {
      for (const z of [-half[1], half[1]]) {
        for (const y of [0, CRUISE * 0.6]) {
          const p = new THREE.Vector3(x, y, z).applyMatrix4(inverse);
          [minX, maxX, minY, maxY] = [Math.min(minX, p.x), Math.max(maxX, p.x), Math.min(minY, p.y), Math.max(maxY, p.y)];
        }
      }
    }
    const scale = Math.max((maxX - minX) / w, (maxY - minY) / h) * 1.04;
    // The hall's offset from the frame's centre, in the camera's axes; the close-up drops it.
    view.cx = (minX + maxX) / 2;
    view.cy = (minY + maxY) / 2;
    view.w = (w * scale) / 2;
    view.h = (h * scale) / 2;
    frameCamera(0);
  }

  // Set the frustum for a close-up share k: the whole hall at 0, the pair centred and nearer at 1.
  const view = { cx: 0, cy: 0, w: 1, h: 1 };
  function frameCamera(k) {
    const [cx, cy] = [view.cx * (1 - k), view.cy * (1 - k)];
    const zoom = 1 + (CLOSE_UP.zoom - 1) * k;
    const [w, h] = [view.w / zoom, view.h / zoom];
    Object.assign(camera, { left: cx - w, right: cx + w, top: cy + h, bottom: cy - h });
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(fit).observe(container);

  // ---- Each frame ----
  let mission = null;
  let running = false;
  let started = 0;
  let closeUp = 0; // 0 the whole hall, 1 the robot and the child
  let lastDraw = 0;

  function frame(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(frame);
  }

  function draw(now = performance.now()) {
    if (!mission || !colours) return;
    const s = mission;
    const seconds = (now - started) / 1000;
    // Ease into the close-up when the robot arrives, and back out when a new run starts.
    const want = s.drive >= 0.99 ? 1 : 0;
    const dt = Math.min(0.1, Math.max(0, (now - lastDraw) / 1000));
    lastDraw = now;
    if (reducedMotion.matches || s.drive === 0) closeUp = want;
    else closeUp += Math.sign(want - closeUp) * Math.min(Math.abs(want - closeUp), dt / CLOSE_UP.seconds);
    const k = closeUp * closeUp * (3 - 2 * closeUp);
    const pair = toWorld(s.robot).lerp(childAt, 0.5).setY(0.5);
    target.lerpVectors(hallCentre, pair, k);
    frameCamera(k);
    const wide = VIEW.azimuth + (reducedMotion.matches ? 0 : Math.sin(seconds * 0.25) * VIEW.drift);
    const fromRobot = childAt.clone().sub(toWorld(s.robot));
    const behindChild = Math.atan2(fromRobot.x, fromRobot.z) + CLOSE_UP.side;
    const swing = Math.atan2(Math.sin(behindChild - wide), Math.cos(behindChild - wide));
    aim(wide + swing * k, VIEW.elevation + (CLOSE_UP.elevation - VIEW.elevation) * k);

    reveal(coverage, s.coverage, 6);
    reveal(robotRoute, s.drive, 6);
    trail.geometry.setDrawRange(0, Math.max(0, Math.round(trail.userData.steps * s.sweep)));

    const seen = s.locate > 0.5;
    materials.child.color.copy(seen ? colours.accent.color : colours.crowd.color);
    ring.material.opacity = s.locate;
    ring.scale.setScalar(2 - s.locate);

    robot.position.copy(toWorld(s.robot));
    robot.rotation.y = -s.heading;
    const calling = s.call > 0.5;
    materials.screen.color.copy(calling ? colours.family.color : colours.frame.color);
    materials.screen.emissive.copy(calling ? colours.family.color : new THREE.Color(0)).multiplyScalar(calling ? 0.6 : 0);

    // The drone leaves from the pad and comes back to it: near the robot it is pulled onto the pad.
    robot.updateMatrixWorld();
    const onPad = robot.localToWorld(padLocal.clone());
    const deck = onPad.y;
    const height = deck + (CRUISE - deck) * s.flight;
    const landed = s.flight <= 0;
    const at = toWorld(s.drone).add(onPad.clone().sub(robot.position).setY(0).multiplyScalar(1 - s.flight));
    if (landed) at.copy(onPad);
    drone.position.copy(at).setY(height + 0.04);
    drone.rotation.y = robot.rotation.y;
    const spin = landed || reducedMotion.matches ? 0 : seconds * 40;
    rotors.forEach((rotor, i) => (rotor.rotation.y = spin * (i % 2 ? 1 : -1)));

    cone.visible = s.flight > 0.9 && s.home === 0 && s.locate < 1;
    cone.scale.set(1, height, 1);
    cone.position.copy(at).setY(height / 2);

    renderer.render(scene, camera);

    // The match label, pinned above the child on screen.
    // The close-up shows the child and the robot themselves; the label would only cover them.
    label.style.opacity = String(s.locate * (1 - k));
    const p = childAt.clone().setY(1.1).project(camera);
    label.style.left = `${((p.x + 1) / 2) * container.clientWidth}px`;
    label.style.top = `${((1 - p.y) / 2) * container.clientHeight}px`;
  }

  return {
    layout,
    setColours,
    update(state) {
      mission = state;
      if (!running) draw();
    },
    start() {
      fit();
      if (running) return;
      running = true;
      started = performance.now();
      requestAnimationFrame(frame);
    },
    stop() {
      running = false;
    },
  };
}
