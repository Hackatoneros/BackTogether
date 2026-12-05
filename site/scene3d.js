// The pieces both 3D views of hall A are built from: the hall seen from above (hall3d.js) and the
// parent's own eyes (firstperson.js). Positions come from plan.js, so every view stages the same
// hall, crowd and routes.
import * as THREE from "./vendor/three/three.module.min.js";

const PLAN = window.BackTogetherPlan;
export const METRE = 10; // plan units per metre
export const HALL = PLAN.HALL;
export const CRUISE = 4; // the drone's height while it searches, m
const ENTRANCE = [182, 206]; // the gap in the west wall, plan y
const WALL_THICKNESS = 0.16;
// The Bobac's own colours (white shell, black lid, red band), the same by day and by night.
const BOBAC = { shell: 0xeeeeea, lid: 0x1d1d1f, band: 0xc8102e, box: 0xdcdcd5, pad: 0xb8865a, target: 0xf6f6f2 };
// The landing pad, centred across the lid in front of the box, where the drone rides (robot's own
// metres, x forward).
const PAD = { x: 0.12, y: 0.31, z: 0, size: 0.32 };

export const HALF_W = HALL.w / METRE / 2;
export const HALF_H = HALL.h / METRE / 2;

// Plan (x, y) to world (x, z), centred on the hall; y is up.
export const toWorld = ([x, y], height = 0) =>
  new THREE.Vector3((x - HALL.x - HALL.w / 2) / METRE, height, (y - HALL.y - HALL.h / 2) / METRE);

// The page's colours, read from its custom properties, so the hall follows day and night.
export function readColours(element) {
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

// Every material a view may use, coloured later from the page by `paint`.
export function createMaterials() {
  const materials = {};
  const material = (name, options = {}) => (materials[name] = new THREE.MeshLambertMaterial(options));
  for (const name of ["floor", "wall", "table", "block", "crowd", "child", "screen", "drone", "rotor"]) material(name);
  for (const [name, color] of Object.entries(BOBAC)) material(`bobac-${name}`, { color });
  materials.edges = new THREE.LineBasicMaterial();
  materials.grid = new THREE.LineBasicMaterial({ transparent: true });
  return materials;
}

export function paint(materials, colours) {
  const set = (name, key) => materials[name]?.color.copy(colours[key].color);
  set("floor", "floor");
  set("wall", "table");
  set("table", "table");
  set("block", "block");
  set("crowd", "crowd");
  set("drone", "tech");
  set("rotor", "tech");
  set("edges", "ink");
  set("grid", "rule");
  materials.grid.opacity = Math.max(0.35, colours.rule.alpha);
}

// A box on the floor, plan rect (x, y, w, h), with drawn edges like the map's linework.
function box(materials, [x, y, w, h], height, mat) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w / METRE, height, h / METRE), mat);
  mesh.position.copy(toWorld([x + w / 2, y + h / 2], height / 2));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), materials.edges));
  return mesh;
}

// The floor, its 5 m grid, the walls (low on the map, full height at eye level), tables and blocks
// (waist high on the map; at eye level taller than you, so you cannot see across).
export function buildHall(materials, { wallHeight, blockHeight = 1.3 }) {
  const hall = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALL.w / METRE, HALL.h / METRE), materials.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  hall.add(floor);

  const grid = [];
  for (let x = HALL.x + 50; x < HALL.x + HALL.w; x += 50) grid.push(toWorld([x, HALL.y], 0.005), toWorld([x, HALL.y + HALL.h], 0.005));
  for (let y = HALL.y + 50; y < HALL.y + HALL.h; y += 50) grid.push(toWorld([HALL.x, y], 0.005), toWorld([HALL.x + HALL.w, y], 0.005));
  hall.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grid), materials.grid));

  const t = WALL_THICKNESS * METRE;
  const { x: hx, y: hy, w: hw, h: hh } = HALL;
  for (const rect of [
    [hx - t / 2, hy - t / 2, hw + t, t], // north
    [hx - t / 2, hy + hh - t / 2, hw + t, t], // south
    [hx + hw - t / 2, hy, t, hh], // east
    [hx - t / 2, hy, t, ENTRANCE[0] - hy], // west, north of the entrance
    [hx - t / 2, ENTRANCE[1], t, hy + hh - ENTRANCE[1]], // west, south of it
  ]) {
    hall.add(box(materials, rect, wallHeight, materials.wall));
  }
  for (const rect of PLAN.TABLES) hall.add(box(materials, rect, 0.75, materials.table));
  for (const rect of PLAN.BLOCKS) hall.add(box(materials, rect, blockHeight, materials.block));
  return hall;
}

// A seeded random source, so every view of one run places the same crowd the same way.
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// The crowd as instanced figures: on the map, plain posts; at eye level, legs, a torso and a head of
// varied height, with no faces. Rebuilt for every run, as the crowd follows the routes. `tall`
// fixes everyone's height (the child); otherwise about one in six is a child.
export function buildPeople(materials, points, { figures, material = materials.crowd, tall }) {
  const group = new THREE.Group();
  const random = seeded(points.length * 7919 + Math.round(points[0]?.[0] ?? 0));
  const place = new THREE.Object3D();
  if (!figures) {
    const posts = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.24, 0.95, 4, 12), material, points.length);
    points.forEach((p, i) => {
      place.position.copy(toWorld(p, 0.68));
      place.updateMatrix();
      posts.setMatrixAt(i, place.matrix);
    });
    posts.castShadow = true;
    group.add(posts);
    return group;
  }
  // Each part: its shape, the height of its centre on a 1.75 m adult, and whether it stretches with height.
  const parts = [
    { shape: new THREE.CapsuleGeometry(0.11, 0.6, 4, 10), y: 0.42, stretch: true, scaleX: 1.45 },
    { shape: new THREE.CapsuleGeometry(0.19, 0.36, 4, 12), y: 1.13, stretch: true, scaleX: 1 },
    { shape: new THREE.SphereGeometry(0.115, 16, 12), y: 1.58, stretch: false, scaleX: 1 },
  ].map((part) => ({ ...part, mesh: new THREE.InstancedMesh(part.shape, material, points.length) }));
  const shade = new THREE.Color();
  points.forEach((p, i) => {
    const height = tall ?? (random() < 0.16 ? 0.62 + random() * 0.1 : 0.9 + random() * 0.14);
    const at = toWorld(p);
    const turn = random() * Math.PI;
    const tone = 0.82 + random() * 0.3;
    for (const part of parts) {
      place.position.set(at.x, part.y * height, at.z);
      place.rotation.set(0, turn, 0);
      const s = part.stretch ? height : Math.max(0.8, height);
      place.scale.set(part.scaleX * Math.max(0.8, height), s, Math.max(0.8, height));
      place.updateMatrix();
      part.mesh.setMatrixAt(i, place.matrix);
      if (!tall) part.mesh.setColorAt(i, shade.setScalar(part.y > 1.5 ? Math.min(1.1, tone + 0.08) : tone));
    }
  });
  for (const part of parts) {
    part.mesh.castShadow = true;
    group.add(part.mesh);
  }
  return group;
}

// The ground robot, after the Bobac3 as we fitted it: a white round base with a black lid and a red
// band, an electronics box and a post at the back, a landscape screen with a webcam on top, and
// the drone's cardboard landing pad in front. Built in metres, facing +x.
export function buildRobot(materials, scale) {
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
  robot.scale.setScalar(scale);
  // Where the webcam looks from, for the call (robot's own metres).
  robot.userData.webcam = new THREE.Vector3(-0.1, 0.9, 0);
  robot.userData.pad = new THREE.Vector3(PAD.x, PAD.y, PAD.z);
  return robot;
}

// The drone, a HoverAir X1: a flat square cage round four rotors.
export function buildDrone(materials, scale) {
  const drone = new THREE.Group();
  drone.add(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.035, 0.2), materials.drone));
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
  drone.scale.setScalar(scale);
  drone.userData.rotors = rotors;
  return drone;
}

// Put the robot and the drone where the mission state says, the robot's screen lit for the call.
// The drone leaves from the pad and comes back to it: near the robot it is pulled onto the pad.
// Returns the drone's position and height, for whatever else follows it.
export function stageMachines({ robot, drone, materials, colours }, s, { seconds, still }) {
  robot.position.copy(toWorld(s.robot));
  robot.rotation.y = -s.heading;
  const calling = s.call > 0.5;
  materials.screen.color.copy(calling ? colours.family.color : colours.frame.color);
  materials.screen.emissive.copy(calling ? colours.family.color : new THREE.Color(0)).multiplyScalar(calling ? 0.6 : 0);

  robot.updateMatrixWorld();
  const onPad = robot.localToWorld(robot.userData.pad.clone());
  const height = onPad.y + (CRUISE - onPad.y) * s.flight;
  const landed = s.flight <= 0;
  const at = toWorld(s.drone).add(onPad.clone().sub(robot.position).setY(0).multiplyScalar(1 - s.flight));
  if (landed) at.copy(onPad);
  drone.position.copy(at).setY(height + 0.04);
  drone.rotation.y = robot.rotation.y;
  const spin = landed || still ? 0 : seconds * 40;
  drone.userData.rotors.forEach((rotor, i) => (rotor.rotation.y = spin * (i % 2 ? 1 : -1)));
  return { at, height };
}
