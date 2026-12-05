// "Live the search" through the parent's own eyes: you stand just inside hall A, by the robot, at
// eye height in the crowd. The camera runs on rails: it looks round, follows the drone and the
// robot, then walks you to your child along a path that lights up on the floor. It draws whatever
// plan.js says the mission is doing, like the view from above beside it.
import * as THREE from "./vendor/three/three.module.min.js";
import {
  HALF_H,
  HALF_W,
  buildDrone,
  buildHall,
  buildPeople,
  buildRobot,
  createMaterials,
  paint,
  readColours,
  stageMachines,
  toWorld,
} from "./scene3d.js";

const EYE = 1.66; // m
const FOV = 62;
const WALL_HEIGHT = 7; // a sports hall, seen from inside
const BLOCK_HEIGHT = 2.4; // above your eyes: the far side of the hall stays out of sight
// True to life here, a little larger: at eye level the robot stands beside you.
const ROBOT_SCALE = 1.25;
const DRONE_SCALE = 1.6;
const PITCH_LIMIT = 0.9; // how far up or down you can look, radians
// Gaze follow rate /s and its top speed rad/s, so the gaze never jolts when it switches target.
const TURN = { follow: 2.4, max: 1 };
// The path to your child: its width, m between chevrons, how fast they flow (m/s), fade-in s.
const GUIDE = { width: 0.55, step: 0.9, speed: 1.6, fade: 0.8 };
const NEAR = 3; // m: anything closer is looked at as if this far, so no sudden nods down at the robot
// The slow look round while you search: about the hall's middle (north of east), rad and rad/s.
const LOOK_ROUND = { centre: -0.3, sweep: 0.7, speed: 0.32 };
const WALK_BOB = 0.025; // m
const CALL_FOV = 72; // wide enough to show the child whole, with the hall behind

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function createEyes(container, { reducedMotion }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.className = "xp-eyes-canvas";
  renderer.domElement.setAttribute("aria-hidden", "true");
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xffffff, 18, 60); // a little haze, so the far end of the hall recedes
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 80);
  camera.rotation.order = "YXZ";
  const sky = new THREE.HemisphereLight(0xffffff, 0x888888, 2.1);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.position.set(-12, 22, -8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 12, bottom: -12, near: 1, far: 60 });
  sun.shadow.bias = -0.0008;
  scene.add(sky, sun);

  const materials = createMaterials();
  scene.add(buildHall(materials, { wallHeight: WALL_HEIGHT, blockHeight: BLOCK_HEIGHT }));
  const robot = buildRobot(materials, ROBOT_SCALE);
  const drone = buildDrone(materials, DRONE_SCALE);
  scene.add(robot, drone);

  // The child: smaller than the crowd, and in the search's colour once the drone has found them.
  const CHILD_HEIGHT = 0.68; // of an adult's 1.75 m
  let child = null;
  const childAt = new THREE.Vector3();

  // ---- One run's layout: the crowd, the child and your walk ----
  let people = null;
  let walkPath = [];
  let home = new THREE.Vector3();
  function layout(plan) {
    if (people) {
      scene.remove(people);
      people.traverse((piece) => piece.geometry?.dispose());
    }
    const { PEOPLE, PARENT } = window.BackTogetherPlan;
    if (child) {
      scene.remove(child);
      child.traverse((piece) => piece.geometry?.dispose());
    }
    people = buildPeople(materials, [...PEOPLE, ...plan.crowd()], { figures: true });
    const spot = plan.state(0).child;
    child = buildPeople(materials, [spot], { figures: true, material: materials.child, tall: CHILD_HEIGHT });
    scene.add(people, child);
    childAt.copy(toWorld(spot));
    walkPath = plan.points("parent", 240).map((p) => toWorld(p));
    home = toWorld(PARENT);
    layGuide();
    reset();
  }

  let colours = null;
  function setColours(element) {
    colours = readColours(element);
    paint(materials, colours);
    scene.background = colours.table.color.clone();
    scene.fog.color.copy(colours.table.color);
    sky.color.copy(colours.table.color).lerp(new THREE.Color(0xffffff), 0.6);
    sky.groundColor.copy(colours.floor.color);
    guideMaterial.color.copy(colours.family.color);
    guideBand.color.copy(colours.family.color);
  }

  // ---- Where you are and where you look ----
  const eye = new THREE.Vector3();
  const gaze = { yaw: 0, pitch: 0 }; // where the camera points now
  const focus = { x: 0.5, y: 0.5, wantX: 0.5, wantY: 0.5 }; // where on screen the view is centred
  let mode = "look";
  let walk = null; // { start, ms, resolve } while walking
  let guideShown = 0; // 0 hidden, 1 the path to your child is on the floor
  let mission = null;

  function reset() {
    eye.copy(home).setY(EYE);
    Object.assign(gaze, { yaw: LOOK_ROUND.centre, pitch: -0.04 });
    mode = "look";
    guideShown = 0;
    walk?.resolve();
    walk = null;
  }

  // Yaw is a plan heading: 0 looks east, along +x; pitch is up from level.
  const headingTo = (point) => {
    const d = point.clone().sub(eye);
    return { yaw: Math.atan2(d.z, d.x), pitch: Math.atan2(d.y, Math.max(NEAR, Math.hypot(d.x, d.z))) };
  };

  function railGaze(now, s) {
    const seconds = now / 1000;
    if (mode === "look") return { yaw: LOOK_ROUND.centre + LOOK_ROUND.sweep * Math.sin(seconds * LOOK_ROUND.speed), pitch: -0.04 };
    if (mode === "walk" || mode === "arrived") {
      // The reunion: between your child and the robot's screen, so both are in view.
      const head = childAt.clone().setY(1.55 * CHILD_HEIGHT).lerp(robot.position.clone().setY(1), 0.35);
      if (mode === "arrived" || !walk) return headingTo(head);
      const k = walkShare(now);
      // Look down the way ahead, and to the child for the last stretch.
      const ahead = pointOnWalk(Math.min(1, k + 0.08)).setY(EYE - 0.15);
      const look = headingTo(ahead);
      const atChild = headingTo(head);
      const turn = clamp((k - 0.7) / 0.25, 0, 1);
      return { yaw: look.yaw + turnTo(look.yaw, atChild.yaw) * turn, pitch: look.pitch + (atChild.pitch - look.pitch) * turn };
    }
    // Waiting: your eyes follow the drone while it flies, then the robot as it drives off.
    if (!s) return { yaw: 0, pitch: 0 };
    const flying = s.flight > 0.05 && s.drive < 0.15;
    return headingTo(flying ? drone.position : robot.position.clone().setY(0.8));
  }

  // ---- The walk to your child ----
  const walkShare = (now) => {
    const k = clamp((now - walk.start) / walk.ms, 0, 1);
    return k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
  };
  function pointOnWalk(k) {
    const f = clamp(k, 0, 1) * (walkPath.length - 1);
    const i = Math.min(walkPath.length - 2, Math.floor(f));
    return walkPath[i].clone().lerp(walkPath[i + 1], f - i);
  }

  // ---- The way to your child: a path on the floor, flowing towards them ----
  // Chevrons along a band, their texture sliding forward, from the moment the robot calls you.
  const chevrons = document.createElement("canvas");
  chevrons.width = 64;
  chevrons.height = 64;
  const pen = chevrons.getContext("2d");
  pen.strokeStyle = "#fff";
  pen.lineWidth = 9;
  pen.lineCap = "round";
  pen.lineJoin = "round";
  pen.beginPath();
  pen.moveTo(20, 12);
  pen.lineTo(42, 32);
  pen.lineTo(20, 52);
  pen.stroke();
  const flow = new THREE.CanvasTexture(chevrons);
  flow.wrapS = THREE.RepeatWrapping;
  flow.colorSpace = THREE.SRGBColorSpace;
  const guideMaterial = new THREE.MeshBasicMaterial({
    map: flow,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const guideBand = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  let guide = null;

  // A band `width` wide along the walk, its texture running along it, one chevron every GUIDE.step m.
  function guideGeometry(points, width) {
    const positions = [];
    const uvs = [];
    const index = [];
    let along = 0;
    for (let i = 0; i < points.length - 1; i += 1) {
      const [a, b] = [points[i], points[i + 1]];
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      if (length < 1e-4) continue;
      const nx = (-(b.z - a.z) / length) * (width / 2);
      const nz = ((b.x - a.x) / length) * (width / 2);
      const k = positions.length / 3;
      positions.push(a.x + nx, 0.02, a.z + nz, a.x - nx, 0.02, a.z - nz, b.x + nx, 0.02, b.z + nz, b.x - nx, 0.02, b.z - nz);
      const [u0, u1] = [along / GUIDE.step, (along + length) / GUIDE.step];
      uvs.push(u0, 1, u0, 0, u1, 1, u1, 0);
      index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      along += length;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(index);
    return geometry;
  }

  function layGuide() {
    if (guide) {
      scene.remove(guide);
      guide.traverse((piece) => piece.geometry?.dispose());
    }
    guide = new THREE.Group();
    guide.add(new THREE.Mesh(guideGeometry(walkPath, GUIDE.width * 1.5), guideBand));
    guide.add(new THREE.Mesh(guideGeometry(walkPath, GUIDE.width), guideMaterial));
    scene.add(guide);
  }

  // ---- The robot's camera, for the video call on your phone ----
  let call = null;
  function attachCall(element) {
    const callRenderer = new THREE.WebGLRenderer({ antialias: true });
    callRenderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    callRenderer.domElement.className = "call-canvas";
    callRenderer.domElement.setAttribute("aria-hidden", "true");
    element.prepend(callRenderer.domElement);
    call = { renderer: callRenderer, element, camera: new THREE.PerspectiveCamera(CALL_FOV, 1, 0.05, 60) };
  }
  function drawCall() {
    if (!call || !mission || mission.call <= 0) return;
    const { clientWidth: w, clientHeight: h } = call.element;
    if (!w || !h) return;
    call.renderer.setSize(w, h, false);
    call.camera.aspect = w / h;
    call.camera.updateProjectionMatrix();
    call.camera.position.copy(robot.localToWorld(robot.userData.webcam.clone()));
    call.camera.lookAt(childAt.clone().setY(0.62));
    // The robot's camera does not see the robot it sits on, nor the drone on its pad.
    robot.visible = drone.visible = false;
    call.renderer.render(scene, call.camera);
    robot.visible = drone.visible = true;
  }

  // ---- Each frame ----
  let running = false;
  let last = performance.now();

  function fit() {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
  }
  new ResizeObserver(fit).observe(container);

  function draw(now = performance.now()) {
    if (!colours) return;
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const s = mission;
    if (s) {
      stageMachines({ robot, drone, materials, colours }, s, { seconds: now / 1000, still: reducedMotion.matches });
      materials.child.color.copy(s.locate > 0.5 ? colours.accent.color : colours.crowd.color);
    }

    // Walking: along your route, with a light step.
    if (walk) {
      const k = walkShare(now);
      const at = pointOnWalk(k);
      const step = reducedMotion.matches ? 0 : Math.abs(Math.sin((now - walk.start) / 260)) * WALK_BOB * Math.sin(k * Math.PI);
      eye.set(at.x, EYE + step, at.z);
      if (k >= 1) {
        const done = walk.resolve;
        walk = null;
        mode = "arrived";
        done();
      }
    }
    eye.x = clamp(eye.x, -HALF_W + 0.3, HALF_W - 0.3);
    eye.z = clamp(eye.z, -HALF_H + 0.3, HALF_H - 0.3);

    // The rails turn your gaze to what matters, never faster than TURN.max.
    const rail = railGaze(now, s);
    const follow = Math.min(1, dt * TURN.follow);
    const step = TURN.max * dt;
    gaze.yaw += clamp(turnTo(gaze.yaw, rail.yaw) * follow, -step, step);
    gaze.pitch += clamp((clamp(rail.pitch, -PITCH_LIMIT, PITCH_LIMIT) - gaze.pitch) * follow, -step, step);

    // The path on the floor: in once the robot calls you, flowing towards your child.
    const want = mode === "walk" || mode === "arrived" ? 1 : 0;
    guideShown = clamp(guideShown + Math.sign(want - guideShown) * (dt / GUIDE.fade), 0, 1);
    guideMaterial.opacity = 0.95 * guideShown;
    guideBand.opacity = 0.3 * guideShown;
    if (!reducedMotion.matches) flow.offset.x -= (dt * GUIDE.speed) / GUIDE.step;

    camera.position.copy(eye);
    camera.rotation.set(gaze.pitch, -gaze.yaw - Math.PI / 2, 0);

    // Centre the view on the part of the screen you can see (beside the phone, left of the crack).
    const ease = Math.min(1, dt * 3);
    focus.x += (focus.wantX - focus.x) * ease;
    focus.y += (focus.wantY - focus.y) * ease;
    const { clientWidth: w, clientHeight: h } = container;
    if (w && h) camera.setViewOffset(w, h, (0.5 - focus.x) * w, (0.5 - focus.y) * h, w, h);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    drawCall();
  }

  function frame(now) {
    if (!running) return;
    draw(now);
    requestAnimationFrame(frame);
  }

  return {
    layout,
    setColours,
    update(state) {
      mission = state;
      if (!running) draw();
    },
    // look: round the hall; wait: following the drone and robot; walk: to the child, on the path.
    setMode(next) {
      if (next !== "walk") mode = next;
    },
    setFocus(x, y = 0.5) {
      Object.assign(focus, { wantX: x, wantY: y });
    },
    walk(ms) {
      mode = "walk";
      return new Promise((resolve) => {
        walk = { start: performance.now(), ms, resolve };
      });
    },
    attachCall,
    reset,
    start() {
      fit();
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    },
    stop() {
      running = false;
    },
  };
}
