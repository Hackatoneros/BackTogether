// The hall plan, drawn from one time value: Detail A (mission.js) and the interactive search
// (experience.js) each mount it on their own copy of the plan's SVG and call render(t), t in 0..1.
window.BackTogetherPlan = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const ROBOT_HOME = [68, 196];
  const CLIMB_PX = 16; // the take-off from the robot, before the camera starts covering ground
  // The drone's lawnmower lanes, bottom up, LANE_GAP apart; a child is in the lane nearest them.
  const LANES = [180, 120, 60];
  const LANE_GAP = 60;
  const LANE_ENDS = [56, 324]; // x where a lane turns
  const HALL = { x: 40, y: 20, w: 300, h: 200 };
  // What the robot must drive round: two tables, and the row of blocks with an open east end.
  const TABLES = [[86, 44, 78, 14], [206, 44, 78, 14]];
  const BLOCKS = [[40, 143, 66, 14], [106, 143, 64, 14], [170, 143, 64, 14], [234, 143, 64, 14]];
  // The robot's route is planned on a grid, keeping its body clear of people, furniture and walls.
  const GRID = 4; // plan units between grid points
  const ROBOT_RADIUS = 8; // the robot's half-width as drawn, plan units
  const PERSON_RADIUS = 3.2;
  const GAP = 2; // the least room left between the robot and anything
  const ROOMY = 10; // within this much more, the route prefers to keep further off
  const CORNER = 10; // radius of the rounded turns
  const STOP_BESIDE = [16, 20]; // how far from the child the robot may stop
  // The parent waits just inside the entrance, by the robot, and later walks to the child.
  const PARENT = [52, 176];
  const PARENT_BESIDE = [20, 24]; // how far from the child the parent stops, clear of the robot
  // More people than the drone's map marks: the crowd a parent sees at eye level. They keep off the
  // robot's and the parent's ways, and off the entrance.
  const CROWD = 60; // with the 22 above, a full hall that still draws smoothly on a phone
  const CROWD_SPACING = 8;
  const ROUTE_CLEAR = 13;
  const DEFAULT_CHILD = [268, 112]; // Detail A's child
  // Where a child may be placed at random: across the blocks from the robot, off the tables.
  const CHILD_AREA = { x: [64, 286], y: [74, 132] };
  const PERSON_CLEARANCE = 14;

  // Each step owns a slice of the clock; legends and status lines read from this table.
  const STEPS = [
    { end: 0.08, text: "A parent sends the child's name and photos from their phone." },
    { end: 0.36, text: "The drone takes off and sweeps the hall lane by lane, over the blocks." },
    { end: 0.44, text: "It recognises that one child and reports the position." },
    { end: 0.76, text: "The robot drives there, the long way round the blocks." },
    { end: 0.88, text: "It stays with the child and opens a call with the parents." },
    { end: 1, text: "The drone flies home and lands on the robot." },
  ];

  // People in the hall: fixed positions, never identified. Only the child gets a mark.
  const PEOPLE = [
    [70, 30], [122, 70], [178, 34], [300, 66], [62, 104], [150, 98], [176, 132], [326, 78],
    [100, 126], [230, 76], [250, 136], [128, 176], [180, 170], [236, 168], [270, 178], [96, 210],
    [210, 72], [262, 36], [84, 166], [156, 210], [222, 210], [290, 212],
  ];

  function clamp(v) {
    return Math.min(1, Math.max(0, v));
  }

  // 0..1 progress of t through [a, b], eased out so marks settle rather than stop.
  function phase(t, a, b) {
    const x = clamp((t - a) / (b - a));
    return 1 - (1 - x) ** 3;
  }

  // ---- The robot's route: a shortest path on a grid that never brushes anyone ----

  function distanceToRect(x, y, [rx, ry, rw, rh]) {
    return Math.hypot(Math.max(rx - x, 0, x - rx - rw), Math.max(ry - y, 0, y - ry - rh));
  }

  // Free room around (x, y): to the nearest wall, piece of furniture or person (the child included),
  // or any `extra` round obstacle [x, y, radius].
  function room(x, y, child, extra = []) {
    let r = Math.min(x - HALL.x, HALL.x + HALL.w - x, y - HALL.y, HALL.y + HALL.h - y);
    for (const rect of [...TABLES, ...BLOCKS]) r = Math.min(r, distanceToRect(x, y, rect));
    for (const [px, py] of [...PEOPLE, child]) r = Math.min(r, Math.hypot(px - x, py - y) - PERSON_RADIUS);
    for (const [ox, oy, or] of extra) r = Math.min(r, Math.hypot(ox - x, oy - y) - or);
    return r;
  }

  const NEED = ROBOT_RADIUS + GAP;
  const COLS = HALL.w / GRID + 1;
  const ROWS = HALL.h / GRID + 1;
  const node = (i, j) => [HALL.x + i * GRID, HALL.y + j * GRID];

  // A straight run the robot can take without coming closer than NEED to anything.
  function clear(a, b, child, extra) {
    const steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2);
    for (let k = 0; k <= steps; k += 1) {
      const f = k / steps;
      if (room(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, child, extra) < NEED) return false;
    }
    return true;
  }

  // Dijkstra from `start` over the free grid points; tight spots cost extra, so the route keeps to
  // the middle of an aisle. Returns the cost and the way back from every reachable point.
  function reach(child, start, extra) {
    const n = COLS * ROWS;
    const cost = new Float64Array(n).fill(Infinity);
    const from = new Int32Array(n).fill(-1);
    const penalty = new Float64Array(n);
    for (let k = 0; k < n; k += 1) {
      const [x, y] = node(k % COLS, Math.floor(k / COLS));
      const r = room(x, y, child, extra);
      penalty[k] = r < NEED ? Infinity : 1 + (2 * Math.max(0, NEED + ROOMY - r)) / ROOMY;
    }
    const first = Math.round((start[1] - HALL.y) / GRID) * COLS + Math.round((start[0] - HALL.x) / GRID);
    cost[first] = 0;
    const heap = [[0, first]];
    const push = (item) => {
      heap.push(item);
      for (let i = heap.length - 1; i > 0; ) {
        const up = (i - 1) >> 1;
        if (heap[up][0] <= heap[i][0]) break;
        [heap[up], heap[i]] = [heap[i], heap[up]];
        i = up;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        for (let i = 0; ; ) {
          const [l, r] = [2 * i + 1, 2 * i + 2];
          let m = i;
          if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
          if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
          if (m === i) break;
          [heap[m], heap[i]] = [heap[i], heap[m]];
          i = m;
        }
      }
      return top;
    };
    while (heap.length) {
      const [c, k] = pop();
      if (c > cost[k]) continue;
      const [i, j] = [k % COLS, Math.floor(k / COLS)];
      for (let di = -1; di <= 1; di += 1) {
        for (let dj = -1; dj <= 1; dj += 1) {
          const [ni, nj] = [i + di, j + dj];
          if ((!di && !dj) || ni < 0 || nj < 0 || ni >= COLS || nj >= ROWS) continue;
          const nk = nj * COLS + ni;
          const step = Math.hypot(di, dj) * GRID * (penalty[k] + penalty[nk]) * 0.5;
          if (c + step < cost[nk]) {
            cost[nk] = c + step;
            from[nk] = k;
            push([cost[nk], nk]);
          }
        }
      }
    }
    return { cost, from };
  }

  // Where the robot (or the parent) stops beside the child, and the corners of the way there from
  // `start`; null if the child cannot be reached without brushing someone.
  function robotPath(child, { start = ROBOT_HOME, stops = STOP_BESIDE, extra = [] } = {}) {
    const { cost, from } = reach(child, start, extra);
    let best = null;
    for (const distance of stops) {
      for (let a = 0; a < 16; a += 1) {
        const angle = (a / 16) * Math.PI * 2;
        const i = Math.round((child[0] + Math.cos(angle) * distance - HALL.x) / GRID);
        const j = Math.round((child[1] + Math.sin(angle) * distance - HALL.y) / GRID);
        if (i < 0 || j < 0 || i >= COLS || j >= ROWS) continue;
        const k = j * COLS + i;
        if (cost[k] < (best?.cost ?? Infinity)) best = { k, cost: cost[k] };
      }
    }
    if (!best) return null;
    const grid = [];
    for (let k = best.k; k !== -1; k = from[k]) grid.unshift(node(k % COLS, Math.floor(k / COLS)));
    // Pull the string: keep only the corners a straight run cannot cut.
    const corners = [grid[0]];
    for (let at = 0; at < grid.length - 1; ) {
      let next = grid.length - 1;
      while (next > at + 1 && !clear(grid[at], grid[next], child, extra)) next -= 1;
      corners.push(grid[next]);
      at = next;
    }
    return corners;
  }

  // A polyline as SVG path data, its corners rounded.
  function rounded(points) {
    let d = `M${points[0][0]} ${points[0][1]}`;
    for (let i = 1; i < points.length - 1; i += 1) {
      const [p, q, r] = [points[i - 1], points[i], points[i + 1]];
      const lin = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const lout = Math.hypot(r[0] - q[0], r[1] - q[1]);
      const c = Math.min(CORNER, lin / 2, lout / 2);
      const a = [q[0] - ((q[0] - p[0]) / lin) * c, q[1] - ((q[1] - p[1]) / lin) * c];
      const b = [q[0] + ((r[0] - q[0]) / lout) * c, q[1] + ((r[1] - q[1]) / lout) * c];
      d += ` L${a[0].toFixed(1)} ${a[1].toFixed(1)} Q${q[0]} ${q[1]} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
    }
    const end = points[points.length - 1];
    return `${d} L${end[0]} ${end[1]}`;
  }

  // A spot for the lost child, clear of everyone else in the hall and within the robot's reach.
  function randomChild() {
    const pick = ([lo, hi]) => Math.round(lo + Math.random() * (hi - lo));
    for (let tries = 0; tries < 200; tries += 1) {
      const spot = [pick(CHILD_AREA.x), pick(CHILD_AREA.y)];
      const apart = PEOPLE.every(([x, y]) => Math.hypot(x - spot[0], y - spot[1]) > PERSON_CLEARANCE);
      if (apart && robotPath(spot)) return spot;
    }
    return DEFAULT_CHILD;
  }

  // The crowd around one run: seeded by the child's spot, so every view of the run agrees, and kept
  // clear of the people already there, the furniture, the entrance and the ways that must stay open.
  function crowdFor(child, ways) {
    let seed = child[0] * 7919 + child[1] * 104729;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const out = [];
    const near = (list, [x, y], d) => list.some(([px, py]) => Math.hypot(px - x, py - y) < d);
    for (let tries = 0; tries < 5000 && out.length < CROWD; tries += 1) {
      const spot = [HALL.x + 6 + random() * (HALL.w - 12), HALL.y + 6 + random() * (HALL.h - 12)];
      if ([...TABLES, ...BLOCKS].some((rect) => distanceToRect(spot[0], spot[1], rect) < 5)) continue;
      if (near([...PEOPLE, ...out], spot, CROWD_SPACING) || near([child], spot, 10)) continue;
      if (near([PARENT, ROBOT_HOME], spot, 16) || near(ways, spot, ROUTE_CLEAR)) continue;
      out.push(spot.map((v) => Math.round(v * 10) / 10));
    }
    return out;
  }

  // The routes for a child at (cx, cy): the drone sweeps lane by lane until the child's lane
  // reaches them; the robot takes the shortest way that keeps clear of everyone.
  function routes([cx, cy]) {
    const lane = LANES.findIndex((y) => Math.abs(cy - y) <= LANE_GAP / 2);
    let sweep = `M${ROBOT_HOME[0]} ${LANES[0]}`;
    for (let i = 0; i <= lane; i += 1) {
      const eastward = i % 2 === 0;
      const end = i === lane ? cx : LANE_ENDS[eastward ? 1 : 0];
      sweep += ` H${end}`;
      if (i < lane) sweep += ` V${LANES[i + 1]}`;
    }
    const path = robotPath([cx, cy]);
    const stop = path[path.length - 1];
    // The parent walks there afterwards, round the robot standing beside the child.
    const walk = robotPath([cx, cy], { start: PARENT, stops: PARENT_BESIDE, extra: [[stop[0], stop[1], ROBOT_RADIUS + 2]] });
    return {
      parent: walk ? rounded(walk) : rounded(path),
      drone: `M${ROBOT_HOME[0]} ${ROBOT_HOME[1]} V${LANES[0]}${sweep.slice(sweep.indexOf(" H"))} V${cy}`,
      coverage: sweep,
      robot: rounded(path),
      call: `M18 196 C90 ${stop[1] + 20} ${stop[0] - 80} ${stop[1] - 30} ${stop[0] - 2} ${stop[1] - 6}`,
      stopsEast: stop[0] > cx + 4,
      // Position in metres from the hall's north-west corner (10 plan units to the metre).
      coord: `x ${((cx - 40) / 10).toFixed(1)} m · y ${((cy - 20) / 10).toFixed(1)} m`,
    };
  }

  function stepAt(t) {
    return Math.max(0, STEPS.findIndex((s) => t < s.end || s.end === 1));
  }

  function create(svg) {
    const $ = (selector) => svg.querySelector(selector);
    const drone = $(".mk-drone");
    const robot = $(".mk-robot");
    const droneRoute = $(".route-drone");
    const coverage = $(".coverage");
    const robotRoute = $(".route-robot");
    const photoLink = $(".link-photo");
    const callLink = $(".link-call");
    const found = $(".found");
    const foundRing = $(".found-ring");
    const child = $(".mk-child");

    const foundLabel = $(".found-label");
    const foundCoord = $(".found-coord");

    const people = $(".people");
    people.replaceChildren();
    for (const [cx, cy] of PEOPLE) {
      const dot = document.createElementNS(SVG_NS, "circle");
      dot.setAttribute("cx", cx);
      dot.setAttribute("cy", cy);
      dot.setAttribute("r", PERSON_RADIUS);
      people.append(dot);
    }
    for (const [group, rects] of [[$(".tables"), TABLES], [$(".barrier"), BLOCKS]]) {
      group.replaceChildren();
      for (const [x, y, width, height] of rects) {
        const rect = document.createElementNS(SVG_NS, "rect");
        Object.entries({ x, y, width, height }).forEach(([name, value]) => rect.setAttribute(name, value));
        group.append(rect);
      }
    }

    // The parent's walk is never drawn on the map; it is laid out here for the views that use it.
    const parentRoute = document.createElementNS(SVG_NS, "path");
    parentRoute.setAttribute("fill", "none");
    parentRoute.setAttribute("stroke", "none");
    svg.append(parentRoute);

    const lengths = new Map();
    let hover = DEFAULT_CHILD; // where the drone holds, above the child
    let crowd = [];

    // Put the child somewhere and lay every route out for that spot.
    function setChild(spot) {
      const [cx, cy] = spot;
      const r = routes(spot);
      hover = spot;
      droneRoute.setAttribute("d", r.drone);
      coverage.setAttribute("d", r.coverage);
      robotRoute.setAttribute("d", r.robot);
      parentRoute.setAttribute("d", r.parent);
      callLink.setAttribute("d", r.call);
      found.setAttribute("transform", `translate(${cx} ${cy})`);
      child.setAttribute("x", cx - 8);
      child.setAttribute("y", cy - 8);
      foundCoord.textContent = r.coord;
      // Labels sit west of the child when the robot stops east of it; otherwise, or near the west
      // wall, they go above.
      const above = cx < 140 || !r.stopsEast;
      foundLabel.setAttribute("x", above ? 0 : -18);
      foundCoord.setAttribute("x", above ? 0 : -18);
      foundLabel.setAttribute("y", above ? -30 : -8);
      foundCoord.setAttribute("y", above ? -19 : 4);
      for (const label of [foundLabel, foundCoord]) {
        label.setAttribute("text-anchor", above ? "middle" : "end");
      }
      for (const path of [droneRoute, coverage, robotRoute, photoLink, callLink, parentRoute]) {
        lengths.set(path, path.getTotalLength());
      }
      const ways = [robotRoute, parentRoute].flatMap((path) => {
        const steps = Math.ceil(lengths.get(path) / 4);
        return Array.from({ length: steps + 1 }, (_, i) => pointAlong(path, i / steps));
      });
      crowd = crowdFor(spot, ways);
    }

    // Draw a path from its start, as a plotter would: share 0 hides it, 1 shows all of it.
    function draw(path, share) {
      const length = lengths.get(path);
      path.style.strokeDasharray = `${length} ${length}`;
      path.style.strokeDashoffset = String(length * (1 - clamp(share)));
    }

    function place(marker, [x, y]) {
      marker.setAttribute("x", x - 10);
      marker.setAttribute("y", y - 10);
    }

    function pointAlong(path, share) {
      const p = path.getPointAtLength(lengths.get(path) * clamp(share));
      return [p.x, p.y];
    }

    // Everything about the mission at time t, in plan units: what the SVG draws, and what any
    // other view of the hall (the 3D one) needs to stage the same moment.
    function state(t) {
      const sweep = phase(t, STEPS[0].end, STEPS[1].end);
      const home = phase(t, STEPS[4].end, STEPS[5].end);
      const drive = phase(t, STEPS[2].end, STEPS[3].end);
      // Coverage starts after take-off: the first segment of the route is the climb.
      const climbShare = CLIMB_PX / lengths.get(droneRoute);
      let dronePos = sweep > 0 ? pointAlong(droneRoute, sweep) : ROBOT_HOME;
      if (home > 0) {
        const [hx, hy] = hover;
        const [rx, ry] = pointAlong(robotRoute, 1);
        dronePos = [hx + (rx - hx) * home, hy + (ry - hy) * home];
      }
      const robotPos = drive > 0 ? pointAlong(robotRoute, drive) : ROBOT_HOME;
      const behind = pointAlong(robotRoute, Math.max(0, drive - 0.01));
      const ahead = pointAlong(robotRoute, Math.min(1, drive + 0.01));
      const call = phase(t, STEPS[3].end, STEPS[4].end);
      // Once there, the robot turns its screen to the child for the call.
      const driving = Math.atan2(ahead[1] - behind[1], ahead[0] - behind[0]);
      const facing = Math.atan2(hover[1] - robotPos[1], hover[0] - robotPos[0]);
      const turn = Math.atan2(Math.sin(facing - driving), Math.cos(facing - driving));
      return {
        photo: phase(t, 0, STEPS[0].end),
        sweep,
        coverage: clamp((sweep - climbShare) / (1 - climbShare)),
        locate: phase(t, STEPS[1].end, STEPS[2].end),
        drive,
        call,
        home,
        drone: dronePos,
        // 0 on the robot, 1 at cruising height: up during the climb, down on the way home.
        flight: home > 0 ? 1 - home : clamp(sweep / climbShare),
        robot: robotPos,
        heading: driving + turn * clamp(call * 3),
        child: hover,
      };
    }

    // A route as points, for views that draw it themselves.
    function points(name, count = 160) {
      const path = { drone: droneRoute, coverage, robot: robotRoute, parent: parentRoute }[name];
      return Array.from({ length: count + 1 }, (_, i) => pointAlong(path, i / count));
    }

    function render(t) {
      const s = state(t);
      draw(photoLink, s.photo);
      photoLink.classList.toggle("done", t >= STEPS[0].end);
      draw(droneRoute, s.sweep);
      draw(coverage, s.coverage);
      found.style.opacity = String(s.locate);
      foundRing.setAttribute("r", String(26 - 12 * s.locate));
      child.classList.toggle("seen", s.locate > 0.5);
      draw(robotRoute, s.drive);
      place(robot, s.robot);
      draw(callLink, s.call);
      callLink.classList.toggle("open", s.call >= 1);
      place(drone, s.drone);
      drone.classList.toggle("landed", t === 0 || s.home >= 1);
      return s;
    }

    setChild(DEFAULT_CHILD);
    return { render, setChild, state, points, crowd: () => crowd };
  }

  // The 3D views (hall3d.js, firstperson.js and three.js), each fetched once for every view that
  // wants it; null without WebGL2 or when it cannot load (opened from a file, offline), and the 2D
  // plan stays.
  const modules = {};
  function load3D(name = "hall3d") {
    const webgl = () => {
      try {
        return Boolean(document.createElement("canvas").getContext("webgl2"));
      } catch {
        return false;
      }
    };
    modules[name] ??= webgl() ? import(`./${name}.js`).catch(() => null) : Promise.resolve(null);
    return modules[name];
  }

  return { STEPS, HALL, TABLES, BLOCKS, PEOPLE, PARENT, create, stepAt, randomChild, load3D };
})();
