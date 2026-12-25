// Experimental Arsenal — 30 True-3D Depth-Sorted, Gravity & Collision-Driven Sandbox Weapons
import { clamp } from './math.js';
import { MATERIALS, WORLD_HALF, forEachSectorBuilding } from './city.js';

export const EXPERIMENTAL_WEAPONS = [
  {
    id: 'vacuum',
    category: 'experimental',
    key: '',
    name: 'Brick Vacuum',
    hint: 'Hold & sweep over towers or rubble to pull everything up BRICK BY BRICK — release to drop mid-air bricks!',
    mode: 'hold-fire',
    radius: 5.5,
  },
  {
    id: 'pinball',
    category: 'experimental',
    key: '',
    name: 'Pinball',
    hint: 'Drag direction (further = faster!) to launch a heavy 3D steel sphere ricocheting off towers & streets!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.0,
  },
  {
    id: 'boomerang',
    category: 'experimental',
    key: '',
    name: 'Saw Boomerang',
    hint: 'Drag direction (further = faster!) to sling a spinning 3D saw-ring that slices out and curves back!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.4,
  },
  {
    id: 'javelin',
    category: 'experimental',
    key: '',
    name: 'Hyper-Javelin',
    hint: 'Drag further for flatter hypersonic speed — skewers through skyscrapers & embeds on impact!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 1.5,
  },
  {
    id: 'domino',
    category: 'experimental',
    key: '',
    name: 'Domino Push',
    hint: 'Drag direction across a tower (further = harder shove!) to topple it intact into its neighbors!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 5.0,
  },
  {
    id: 'anvil',
    category: 'experimental',
    key: '',
    name: 'Sky Anvil',
    hint: 'Tap a skyscraper to drop a colossal 3D steel monolith crushing floor-by-floor straight to the street!',
    mode: 'aim-point',
    radius: 3.6,
  },
  {
    id: 'geyser',
    category: 'experimental',
    key: '',
    name: 'Geyser',
    hint: 'Tap beneath a building to erupt a pressurized 3D hydro-pillar launching blocks & cars sky-high!',
    mode: 'aim-point',
    radius: 4.4,
  },
  {
    id: 'cluster',
    category: 'experimental',
    key: '',
    name: 'Cluster Pop',
    hint: 'Tap to drop a 3D airburst canister scattering 7 bouncing demolition bomblets off walls & streets!',
    mode: 'aim-point',
    radius: 7.5,
  },
  {
    id: 'acid',
    category: 'experimental',
    key: '',
    name: 'Acid Cloud',
    hint: 'Tap to drop a 3D corrosive canister releasing a lingering vapor dome dissolving concrete & steel!',
    mode: 'aim-point',
    radius: 6.4,
  },
  {
    id: 'spirobeam',
    category: 'experimental',
    key: '',
    name: 'Spiral Laser',
    hint: 'Tap to drop a 3D rotary emitter pylon carving twin expanding circular laser rings through downtown!',
    mode: 'aim-point',
    radius: 9.0,
  },
  {
    id: 'magnet',
    category: 'experimental',
    key: '',
    name: 'Magnet Core',
    hint: 'Tap to drop a heavy 3D electromagnet yanking steel, glass, rubble & cars into orbit before shorting out!',
    mode: 'aim-point',
    radius: 11.0,
  },
  {
    id: 'repulsor',
    category: 'experimental',
    key: '',
    name: 'Repulsor',
    hint: 'Tap to fire a pure zero-fire 3D pressure dome shoving walls, chunks, rubble & cars violently outward!',
    mode: 'aim-point',
    radius: 10.5,
  },
  {
    id: 'shrinker',
    category: 'experimental',
    key: '',
    name: 'Shrink Ray',
    hint: 'Hold & sweep over buildings to pop blocks into tiny tumbling 3D mini-cubes that scatter & pile up!',
    mode: 'hold-fire',
    radius: 2.6,
  },
  {
    id: 'mole',
    category: 'experimental',
    key: '',
    name: 'Sandworm',
    hint: 'Drag direction (further = faster!) to send a 3D subterranean drill burrowing & collapsing foundations!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 3.4,
  },
  {
    id: 'starfall',
    category: 'experimental',
    key: '',
    name: 'Starfall',
    hint: 'Drag a line across the city to call down 12 rapid diagonal micro-meteors along the path!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 2.6,
  },
  {
    id: 'glasswave',
    category: 'experimental',
    key: '',
    name: 'Shatter Wave',
    hint: 'Tap to emit a high-frequency 3D acoustic ring shattering glass towers & frozen structures across blocks!',
    mode: 'aim-point',
    radius: 20.0,
  },
  {
    id: 'bouncer',
    category: 'experimental',
    key: '',
    name: 'Bouncy Bomb',
    hint: 'Drag direction (further = faster!) to lob a heavy 3D iron bomb bouncing off skyscrapers & streets 6 times!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 3.5,
  },
  {
    id: 'guillotine',
    category: 'experimental',
    key: '',
    name: 'Guillotine',
    hint: 'Drag a cut line to drop a colossal 3D steel blade cleaving skyscrapers progressively from roof to street!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 3.0,
  },
  {
    id: 'napalm',
    category: 'experimental',
    key: '',
    name: 'Firestorm',
    hint: 'Drag across blocks to launch 3D incendiary canisters igniting a structural firestrip!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 3.2,
  },
  {
    id: 'timebomb',
    category: 'experimental',
    key: '',
    name: 'Time Bomb',
    hint: 'Tap to drop a physical 3D ticking cube-bomb (3..2..1) with gravity — massive thermobaric blast!',
    mode: 'aim-point',
    radius: 9.2,
  },
  {
    id: 'gravwell',
    category: 'experimental',
    key: '',
    name: 'Crush Well',
    hint: 'Tap to create a 3D 4× hyper-gravity compression column that pancakes towers straight into the street!',
    mode: 'aim-point',
    radius: 8.2,
  },
  {
    id: 'windcannon',
    category: 'experimental',
    key: '',
    name: 'Wind Cannon',
    hint: 'Drag direction (further = faster!) to fire a traveling 3D vortex gust shoving walls, chunks & cars!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 5.5,
  },
  {
    id: 'whip',
    category: 'experimental',
    key: '',
    name: 'Plasma Whip',
    hint: 'Drag a sweeping lash to crack a blazing 3D energy whip tearing facades & flinging chunks sideways!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.5,
  },
  {
    id: 'mines',
    category: 'experimental',
    key: '',
    name: 'Chain Mines',
    hint: 'Drag a street or rooftop line to drop 8 physical 3D landmines that detonate in a domino chain!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 3.4,
  },
  {
    id: 'frostlance',
    category: 'experimental',
    key: '',
    name: 'Frost Lance',
    hint: 'Drag further for faster launch — a 3D cryo-spear that flash-freezes & shatters towers in its path!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.4,
  },
  {
    id: 'swarm',
    category: 'experimental',
    key: '',
    name: 'Drill Swarm',
    hint: 'Tap to release 6 autonomous 3D drill-drones that hunt down live building foundations & bore through them!',
    mode: 'aim-point',
    radius: 4.5,
  },
  {
    id: 'pylons',
    category: 'experimental',
    key: '',
    name: 'Tesla Triangle',
    hint: 'Tap to drop 3 heavy 3D steel pylons with gravity that trap buildings in a high-voltage arc triangle!',
    mode: 'aim-point',
    radius: 8.0,
  },
  {
    id: 'train',
    category: 'experimental',
    key: '',
    name: 'Wrecking Train',
    hint: 'Drag direction (further = faster!) to barrel an articulated 4-car 3D steel train straight through towers!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 3.2,
  },
  {
    id: 'sunbeam',
    category: 'experimental',
    key: '',
    name: 'Solar Crucible',
    hint: 'Tap to focus an expanding 3D orbital thermal column melting skyscrapers straight down to bedrock!',
    mode: 'aim-point',
    radius: 5.4,
  },
  {
    id: 'chaos',
    category: 'experimental',
    key: '',
    name: 'Chaos Dice',
    hint: 'Tap to toss a giant tumbling 3D Chaos Die — bounces with gravity & triggers 3 random experimental weapons!',
    mode: 'aim-point',
    radius: 8.5,
  },
];

export const EXPERIMENTAL_ICONS = {
  vacuum: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19l5-5"/><path d="M9 11l4 4 6-6-4-4-6 6z"/><path d="M16 4l4 4M13 17h4v4h-4zM3 12h3v3H3z"/></svg>`,
  pinball: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="7" r="3.5"/><path d="M4 19l5-8 5 4 2-5"/></svg>`,
  boomerang: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M19 5c-7 0-14 7-14 14 5-1 9-5 10-10l4-4z"/></svg>`,
  javelin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21L20 4"/><path d="M14 4h6v6"/><path d="M6 15l3 3"/></svg>`,
  domino: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="5" height="12"/><path d="M11 7l5-1 3 11-5 1-3-11z"/></svg>`,
  anvil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v4c-2 0-3 1-3 3h-2l2 4H7l2-4H7c0-2-1-3-3-3V7z"/></svg>`,
  geyser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V5"/><path d="M8 9l4-4 4 4"/><path d="M5 20h14M9 14l-3-2M15 14l3-2"/></svg>`,
  cluster: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7" r="2.5"/><circle cx="7" cy="15" r="2.5"/><circle cx="17" cy="15" r="2.5"/><circle cx="12" cy="13" r="1.5" fill="currentColor"/></svg>`,
  acid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11z"/><circle cx="10" cy="14" r="1"/><circle cx="14" cy="16" r="1"/></svg>`,
  spirobeam: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/><circle cx="12" cy="12" r="2" fill="currentColor"/></svg>`,
  magnet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v8a6 6 0 0 0 12 0V4"/><path d="M6 8h4M14 8h4M10 4v8a2 2 0 0 0 4 0V4"/></svg>`,
  repulsor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/></svg>`,
  shrinker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5"/><rect x="10" y="10" width="4" height="4"/></svg>`,
  mole: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16c3-4 6-4 9 0s6 4 9 0"/><path d="M6 12l3-4 3 4M12 12l3-4 3 4"/></svg>`,
  starfall: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14l8-8M8 18l10-10M13 19l7-7"/><circle cx="4" cy="14" r="1.5" fill="currentColor"/><circle cx="8" cy="18" r="1.5" fill="currentColor"/></svg>`,
  glasswave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,3 20,12 12,21 4,12"/><path d="M12 3v18M4 12h16"/></svg>`,
  bouncer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="8" r="3"/><path d="M3 18c2-8 5-8 7 0 2-6 4-6 6-3"/></svg>`,
  guillotine: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v18M19 3v18M5 5h14M5 10l14 4V8H5z"/></svg>`,
  napalm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 4 6 6 6 11a6 6 0 1 1-12 0c0-3 2-5 3-7 0 2 1 3 2 3 0-3 1-5 1-7z"/></svg>`,
  timebomb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 2M9 3h6M12 3v3"/></svg>`,
  gravwell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19h16"/><path d="M12 4v11M8 11l4 4 4-4"/><path d="M6 7v5M18 7v5"/></svg>`,
  windcannon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h11a3 3 0 1 0-3-3"/><path d="M3 12h15a3 3 0 1 1-3 3"/><path d="M3 16h9"/></svg>`,
  whip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20c2-7 8-3 10-10 1-3 4-6 7-5"/></svg>`,
  mines: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M8 14.7l2-1.4M14 10.7l2-1.4"/></svg>`,
  frostlance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21L20 4"/><path d="M13 4h7v7"/><path d="M9 11l4 4M7 15l2 2"/></svg>`,
  swarm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8l3 2-3 2V8zM15 6l3 2-3 2V6zM11 14l3 2-3 2v-4z"/></svg>`,
  pylons: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,4 20,19 4,19"/><circle cx="12" cy="4" r="1.6" fill="currentColor"/><circle cx="20" cy="19" r="1.6" fill="currentColor"/><circle cx="4" cy="19" r="1.6" fill="currentColor"/></svg>`,
  train: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M9 8v8M15 8v8M6 19h2M16 19h2M3 16l-1 3M21 16l1 3"/></svg>`,
  sunbeam: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2v16M16 2v16M12 2v18"/><ellipse cx="12" cy="19" rx="7" ry="2.2"/></svg>`,
  chaos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="8.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.1" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.1" fill="currentColor"/></svg>`,
};

export const KINETIC_WEAPON_IDS = new Set([
  'boulder', 'wrecking', 'railgun', 'rockets', 'shockwave',
  'pinball', 'boomerang', 'javelin', 'domino', 'mole',
  'bouncer', 'windcannon', 'whip', 'frostlance', 'train',
]);

export const GROUND_DRAG_WEAPON_IDS = new Set([
  'boulder', 'tornado', 'carpet', 'meteors',
  'domino', 'mole', 'starfall', 'bouncer', 'guillotine',
  'napalm', 'windcannon', 'mines', 'train',
]);

// Pre-allocated scratch buffers for zero-GC 3D isometric prism & cube rendering
const _vx = new Float64Array(8);
const _vy = new Float64Array(8);
const CUBE_VERTS = [
  [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
  [-0.5, -0.5, 0.5],  [0.5, -0.5, 0.5],  [0.5, 0.5, 0.5],  [-0.5, 0.5, 0.5],
];
const FACE_PZ = [4, 5, 6, 7];
const FACE_NZ = [0, 3, 2, 1];
const FACE_PX = [1, 2, 6, 5];
const FACE_NX = [3, 0, 4, 7];
const FACE_PY = [2, 3, 7, 6];
const FACE_NY = [0, 1, 5, 4];

// Helper: True 3D cast ground shadow ellipse beneath any airborne or standing object
function drawGroundShadow(ctx, camera, x, y, rWorldX, rWorldY, theme, heightZ = 0, alphaScale = 1) {
  const spread = 1 + clamp(heightZ * 0.02, 0, 0.55);
  const fade = clamp(1 - heightZ * 0.018, 0.28, 1) * alphaScale;
  const rx = rWorldX * camera.zoom * 0.62 * spread;
  const ry = rWorldY * camera.zoom * 0.34 * spread;
  if (rx < 1.2) return;
  camera.proj(x, y, 0.04);
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.fillStyle = theme.shadow;
  ctx.beginPath();
  ctx.ellipse(camera.px, camera.py, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Helper: True 3D oriented architectural prism (backface-culled via camera viewDir!)
function drawIsoPrism(ctx, camera, vd, cx, cy, z0, w, d, h, yaw, topCol, leftCol, rightCol, strokeCol, lineWidth = 1.35) {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const hw = w * 0.5;
  const hd = d * 0.5;
  const hh = h * 0.5;
  const cz = z0 + hh;

  for (let i = 0; i < 8; i++) {
    const lx = CUBE_VERTS[i][0] * w;
    const ly = CUBE_VERTS[i][1] * d;
    const lz = CUBE_VERTS[i][2] * h;
    const wx = cx + lx * c - ly * s;
    const wy = cy + lx * s + ly * c;
    camera.proj(wx, wy, cz + lz);
    _vx[i] = camera.px;
    _vy[i] = camera.py;
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = lineWidth;

  const drawFace = (idx, fill) => {
    ctx.beginPath();
    ctx.moveTo(_vx[idx[0]], _vy[idx[0]]);
    ctx.lineTo(_vx[idx[1]], _vy[idx[1]]);
    ctx.lineTo(_vx[idx[2]], _vy[idx[2]]);
    ctx.lineTo(_vx[idx[3]], _vy[idx[3]]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };

  // Backface-culled visible faces matching architectural light direction
  const dotX = c * vd.x + s * vd.y;
  const dotY = -s * vd.x + c * vd.y;
  if (dotX > 0.01) {
    drawFace(FACE_PX, c - s > 0 ? leftCol : rightCol);
  } else if (dotX < -0.01) {
    drawFace(FACE_NX, -c + s > 0 ? leftCol : rightCol);
  }
  if (dotY > 0.01) {
    drawFace(FACE_PY, -s - c > 0 ? leftCol : rightCol);
  } else if (dotY < -0.01) {
    drawFace(FACE_NY, s + c > 0 ? leftCol : rightCol);
  }
  // Always draw top cap last (isometric camera looks down +Z)
  if (vd.z > 0) drawFace(FACE_PZ, topCol);
}

// Helper: True 3D freely tumbling isometric cube (Euler XYZ rotation, exact architectural shading!)
function drawIsoCube3D(ctx, camera, vd, x, y, z, w, d, h, rx, ry, rz, pal, strokeCol, lineWidth = 1.15, drawPips = false) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const m00 = cy * cz;
  const m01 = sx * sy * cz - cx * sz;
  const m02 = cx * sy * cz + sx * sz;
  const m10 = cy * sz;
  const m11 = sx * sy * sz + cx * cz;
  const m12 = cx * sy * sz - sx * cz;
  const m20 = -sy;
  const m21 = sx * cy;
  const m22 = cx * cy;

  for (let i = 0; i < 8; i++) {
    const lx = CUBE_VERTS[i][0] * w;
    const ly = CUBE_VERTS[i][1] * d;
    const lz = CUBE_VERTS[i][2] * h;
    const wx = x + m00 * lx + m01 * ly + m02 * lz;
    const wy = y + m10 * lx + m11 * ly + m12 * lz;
    const wz = Math.max(0.02, z + m20 * lx + m21 * ly + m22 * lz);
    camera.proj(wx, wy, wz);
    _vx[i] = camera.px;
    _vy[i] = camera.py;
  }

  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = lineWidth;

  const drawFace = (idx, nx, ny, nz, pipCount) => {
    const shade = nz > 0.45 ? pal.top : nx * 0.5 - ny * 0.5 > 0 ? pal.left : pal.right;
    const i0 = idx[0], i1 = idx[1], i2 = idx[2], i3 = idx[3];
    ctx.beginPath();
    ctx.moveTo(_vx[i0], _vy[i0]);
    ctx.lineTo(_vx[i1], _vy[i1]);
    ctx.lineTo(_vx[i2], _vy[i2]);
    ctx.lineTo(_vx[i3], _vy[i3]);
    ctx.closePath();
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.stroke();

    if (drawPips && pipCount > 0) {
      // Project 3D face pips via bilinear interpolation on face quad!
      const pipCoords =
        pipCount === 1 ? [[0.5, 0.5]] :
        pipCount === 2 ? [[0.3, 0.3], [0.7, 0.7]] :
        pipCount === 3 ? [[0.28, 0.28], [0.5, 0.5], [0.72, 0.72]] :
        pipCount === 4 ? [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]] :
        pipCount === 5 ? [[0.28, 0.28], [0.72, 0.28], [0.5, 0.5], [0.28, 0.72], [0.72, 0.72]] :
        [[0.28, 0.25], [0.72, 0.25], [0.28, 0.5], [0.72, 0.5], [0.28, 0.75], [0.72, 0.75]];
      ctx.fillStyle = pipCount === 5 || pipCount === 1 ? '#ef4444' : strokeCol;
      const pr = clamp(camera.zoom * w * 0.052, 1.5, 4.2);
      for (let p = 0; p < pipCoords.length; p++) {
        const u = pipCoords[p][0], v = pipCoords[p][1];
        const px = (1 - u) * (1 - v) * _vx[i0] + u * (1 - v) * _vx[i1] + u * v * _vx[i2] + (1 - u) * v * _vx[i3];
        const py = (1 - u) * (1 - v) * _vy[i0] + u * (1 - v) * _vy[i1] + u * v * _vy[i2] + (1 - u) * v * _vy[i3];
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  const dotZ = m02 * vd.x + m12 * vd.y + m22 * vd.z;
  if (dotZ > 0.01) drawFace(FACE_PZ, m02, m12, m22, 5);
  else if (dotZ < -0.01) drawFace(FACE_NZ, -m02, -m12, -m22, 2);

  const dotX = m00 * vd.x + m10 * vd.y + m20 * vd.z;
  if (dotX > 0.01) drawFace(FACE_PX, m00, m10, m20, 3);
  else if (dotX < -0.01) drawFace(FACE_NX, -m00, -m10, -m20, 4);

  const dotY = m01 * vd.x + m11 * vd.y + m21 * vd.z;
  if (dotY > 0.01) drawFace(FACE_PY, m01, m11, m21, 6);
  else if (dotY < -0.01) drawFace(FACE_NY, -m01, -m11, -m21, 1);
}

// Helper: True 3D architectural shaded sphere (crescent shadow + rolling meridian contour + equator stripe!)
function drawIsoSphere3D(ctx, camera, x, y, z, rWorld, baseCol, shadeCol, accentCol, rollAngle, dirAngle, strokeCol) {
  const pxR = clamp(rWorld * camera.zoom * 0.62, 4.5, 34);
  const p = camera.project(x, y, z);

  ctx.save();
  ctx.fillStyle = baseCol;
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
  ctx.fill();

  // Clip inside sphere for crescent shadow, rolling meridians & specular highlight
  ctx.save();
  ctx.clip();

  // Architectural crescent shadow on lower-right side
  ctx.fillStyle = shadeCol;
  ctx.beginPath();
  ctx.arc(p.x + pxR * 0.36, p.y + pxR * 0.32, pxR * 0.96, 0, Math.PI * 2);
  ctx.fill();

  // Rolling meridian lines
  ctx.strokeStyle = 'rgba(22, 23, 26, 0.24)';
  ctx.lineWidth = 1.1;
  for (let k = 0; k < 2; k++) {
    const a = rollAngle + k * (Math.PI * 0.5);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, Math.max(0.8, pxR * Math.abs(Math.cos(a))), pxR, dirAngle, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Accent equator band
  if (accentCol) {
    ctx.strokeStyle = accentCol;
    ctx.lineWidth = clamp(pxR * 0.14, 1.4, 2.6);
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, pxR, pxR * 0.3, dirAngle + Math.sin(rollAngle) * 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Crisp top-left highlight arc
  ctx.strokeStyle = 'rgba(255,255,255,0.68)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(p.x, p.y, pxR * 0.68, -Math.PI * 0.85, -Math.PI * 0.4);
  ctx.stroke();
  ctx.restore();

  // Outer crisp ink rim
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.85;
  ctx.beginPath();
  ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Helper: True 3D isometric tapered cylinder/cone with bottom ellipse, shaded wall & top elliptical cap!
function drawIsoCylinder3D(ctx, camera, x, y, z0, z1, rBot, rTop, fillCol, shadeCol, capCol, strokeCol, alpha = 1) {
  const pB = camera.project(x, y, z0);
  const pT = camera.project(x, y, z1);
  const rxB = rBot * camera.zoom * 0.62;
  const ryB = rxB * 0.44;
  const rxT = rTop * camera.zoom * 0.62;
  const ryT = rxT * 0.44;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.lineJoin = 'round';

  // Cylinder side wall silhouette
  ctx.fillStyle = fillCol;
  ctx.beginPath();
  ctx.moveTo(pB.x - rxB, pB.y);
  ctx.lineTo(pT.x - rxT, pT.y);
  ctx.lineTo(pT.x + rxT, pT.y);
  ctx.lineTo(pB.x + rxB, pB.y);
  ctx.ellipse(pB.x, pB.y, rxB, ryB, 0, 0, Math.PI, false);
  ctx.closePath();
  ctx.fill();

  // Right-side architectural cylindrical shading
  if (shadeCol) {
    ctx.fillStyle = shadeCol;
    ctx.beginPath();
    ctx.moveTo(pB.x + rxB * 0.08, pB.y + ryB * 0.96);
    ctx.lineTo(pT.x + rxT * 0.08, pT.y);
    ctx.lineTo(pT.x + rxT, pT.y);
    ctx.lineTo(pB.x + rxB, pB.y);
    ctx.ellipse(pB.x, pB.y, rxB, ryB, 0, 0, Math.PI * 0.46, false);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp side contours & bottom rim
  ctx.strokeStyle = strokeCol;
  ctx.lineWidth = 1.45;
  ctx.beginPath();
  ctx.moveTo(pB.x - rxB, pB.y);
  ctx.lineTo(pT.x - rxT, pT.y);
  ctx.moveTo(pB.x + rxB, pB.y);
  ctx.lineTo(pT.x + rxT, pT.y);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(pB.x, pB.y, rxB, ryB, 0, 0, Math.PI, false);
  ctx.stroke();

  // Top elliptical cap
  ctx.fillStyle = capCol || fillCol;
  ctx.beginPath();
  ctx.ellipse(pT.x, pT.y, rxT, ryT, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

export class ExperimentalSystem {
  constructor(weapons) {
    this.weapons = weapons;
    this.reset(weapons.world);
  }

  get world() { return this.weapons.world; }
  get camera() { return this.weapons.camera; }
  get audio() { return this.weapons.audio; }

  reset() {
    this.clearTransient();
  }

  clearTransient() {
    this.vacuum = { active: false, x: 0, y: 0, z: 2.2, targetZ: 2.2, tick: 0, spin: 0, bricks: [] };
    this.shrinker = { active: false, x: 0, y: 0, z: 1.0, tick: 0 };
    this.pinballs = [];
    this.boomerangs = [];
    this.javelins = [];
    this.dominoPlates = [];
    this.anvils = [];
    this.geysers = [];
    this.clusterCanisters = [];
    this.clusters = [];
    this.acidCanisters = [];
    this.acids = [];
    this.spiros = [];
    this.magnets = [];
    this.repulsors = [];
    this.moles = [];
    this.bouncers = [];
    this.guillotines = [];
    this.napalmShells = [];
    this.napalms = [];
    this.timebombs = [];
    this.gravwells = [];
    this.windcannons = [];
    this.whips = [];
    this.mines = [];
    this.swarms = [];
    this.pylons = [];
    this.trains = [];
    this.sunbeams = [];
    this.chaosDice = [];
  }

  // ---- SHARED 3D PHYSICS COLLISION HELPERS ----

  // Returns the highest live supporting roof or chunk top directly beneath (x, y) up to maxZ, or 0 for street!
  findSupportZ(x, y, maxZ = 100) {
    let bestZ = 0;
    forEachSectorBuilding(this.world.city, x - 1.2, x + 1.2, y - 1.2, y + 1.2, (bldg) => {
      const bd = bldg.bounds;
      if (x < bd.minX - 0.3 || x > bd.maxX + 0.3 || y < bd.minY - 0.3 || y > bd.maxY + 0.3) return;
      if (!bldg.fractured) {
        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          if (x >= t.x0 && x <= t.x1 && y >= t.y0 && y <= t.y1 && t.z1 <= maxZ + 0.35 && t.z1 > bestZ) {
            bestZ = t.z1;
          }
        }
        return;
      }
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive || b.collapsing) continue;
        if (Math.abs(x - b.x) <= b.w * 0.56 && Math.abs(y - b.y) <= b.d * 0.56) {
          const top = b.z + b.h;
          if (top <= maxZ + 0.35 && top > bestZ) bestZ = top;
        }
      }
    });
    return bestZ;
  }

  // Exact 3D sphere-vs-AABB building & chunk collision returning surface normal (nx, ny, nz) + hit target!
  collideSphereWorld(x, y, z, r) {
    let best = null;
    let bestPen = 0;

    // 1. Live building blocks (fractures intact proxy on contact so collisions are exact!)
    forEachSectorBuilding(this.world.city, x - r - 1.0, x + r + 1.0, y - r - 1.0, y + r + 1.0, (bldg) => {
      if (bldg.blueprint && bldg.blueprint.kind === 'tree') return;
      if (!this.world.buildingIntersectsSphere(bldg, x, y, z, r + 0.35)) return;
      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const hx = b.w * 0.5;
        const hy = b.d * 0.5;
        const hz = b.h * 0.5;
        const bz = b.z + hz;
        const cx = clamp(x, b.x - hx, b.x + hx);
        const cy = clamp(y, b.y - hy, b.y + hy);
        const cz = clamp(z, b.z, b.z + b.h);
        const dx = x - cx;
        const dy = y - cy;
        const dz = z - cz;
        const distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < r * r) {
          const dist = Math.sqrt(distSq);
          const pen = r - dist;
          if (pen > bestPen) {
            bestPen = pen;
            let nx, ny, nz;
            if (dist > 0.001) {
              nx = dx / dist; ny = dy / dist; nz = dz / dist;
            } else {
              // Inside box: push out along shallowest axis
              const px = hx - Math.abs(x - b.x);
              const py = hy - Math.abs(y - b.y);
              const pz = hz - Math.abs(z - bz);
              if (pz <= px && pz <= py) { nx = 0; ny = 0; nz = z >= bz ? 1 : -1; }
              else if (px <= py) { nx = x >= b.x ? 1 : -1; ny = 0; nz = 0; }
              else { nx = 0; ny = y >= b.y ? 1 : -1; nz = 0; }
            }
            best = { kind: 'block', block: b, bldg, nx, ny, nz, pen };
          }
        }
      }
    });

    // 2. Falling/resting cohesive building chunks
    const chunks = this.world.fallingChunks;
    for (let ci = 0; ci < chunks.length; ci++) {
      const ch = chunks[ci];
      if (ch.aliveCount <= 0) continue;
      const cx = ch._comX ?? ch.x;
      const cy = ch._comY ?? ch.y;
      const cz = ch._comZ ?? ch.z;
      const cr = (ch.colR || 2.0) + r;
      const dx = x - cx, dy = y - cy, dz = z - cz;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < cr && dist > 0.01) {
        const pen = cr - dist;
        if (pen > bestPen) {
          bestPen = pen;
          best = { kind: 'chunk', chunk: ch, nx: dx / dist, ny: dy / dist, nz: dz / dist, pen };
        }
      }
    }

    return best;
  }

  // Push nearby cars, boats, falling chunks & loose rubble around an impact or moving kinetic body!
  shoveDynamics(x, y, z, radius, vx, vy, vz, radialBoost = 0) {
    const chunks = this.world.fallingChunks;
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      if (ch.aliveCount <= 0) continue;
      const cx = ch._comX ?? ch.x;
      const cy = ch._comY ?? ch.y;
      const dx = cx - x, dy = cy - y;
      const d = Math.hypot(dx, dy);
      if (d < radius + (ch.colR || 1.8)) {
        const inv = d > 0.15 ? 1 / d : 1;
        ch.resting = false;
        ch.vx = clamp(ch.vx + vx * 0.45 + dx * inv * radialBoost * 0.45, -15, 15);
        ch.vy = clamp(ch.vy + vy * 0.45 + dy * inv * radialBoost * 0.45, -15, 15);
        ch.vz = Math.max(ch.vz, vz * 0.55);
      }
    }
    const cars = this.world.city.cars;
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i];
      if (!car.alive) continue;
      const dx = car.x - x, dy = car.y - y;
      const d = Math.hypot(dx, dy);
      if (d < radius) {
        const inv = d > 0.15 ? 1 / d : 1;
        car.launched = true;
        car.vx += vx * 0.65 + dx * inv * radialBoost;
        car.vy += vy * 0.65 + dy * inv * radialBoost;
        car.vz = Math.max(car.vz, vz + 4.5);
      }
    }
    const rubble = this.world.rubble;
    for (let i = rubble.length - 1; i >= 0; i--) {
      const rb = rubble[i];
      const dx = rb.x - x, dy = rb.y - y;
      const d = Math.hypot(dx, dy);
      if (d < radius * 0.9 && this.world.debris.length < 480) {
        const inv = d > 0.15 ? 1 / d : 1;
        this.world.spawnDebris({
          x: rb.x, y: rb.y, z: rb.z + rb.h * 0.5,
          w: rb.w, d: rb.d, h: rb.h,
          vx: vx * 0.45 + dx * inv * (radialBoost + 2.5),
          vy: vy * 0.45 + dy * inv * (radialBoost + 2.5),
          vz: Math.max(3.0, vz * 0.65 + Math.random() * 3.5),
          rx: 0, ry: 0, rz: rb.rot || 0,
          vrx: (Math.random() - 0.5) * 8,
          vry: (Math.random() - 0.5) * 8,
          vrz: (Math.random() - 0.5) * 8,
          material: rb.material,
          scorch: rb.scorch || 0,
        });
        rubble.splice(i, 1);
      }
    }
  }

  // ---- INPUT HANDLERS ----

  onHoldStart(id, hit) {
    if (id === 'vacuum') {
      this.vacuum.active = true;
      this.vacuum.x = hit.x;
      this.vacuum.y = hit.y;
      this.vacuum.targetZ = Math.max(1.8, hit.z + 2.4);
      this.vacuum.z = this.vacuum.targetZ;
      this.vacuum.tick = 0;
      if (this.audio) this.audio.playTornado();
      return true;
    }
    if (id === 'shrinker') {
      this.shrinker.active = true;
      this.shrinker.x = hit.x;
      this.shrinker.y = hit.y;
      this.shrinker.z = Math.max(0.3, hit.z);
      this.shrinker.tick = 0;
      if (this.audio) this.audio.startLaser();
      return true;
    }
    return false;
  }

  onHoldMove(hit) {
    if (this.vacuum.active) {
      this.vacuum.x = hit.x;
      this.vacuum.y = hit.y;
      this.vacuum.targetZ = Math.max(1.8, hit.z + 2.4);
    }
    if (this.shrinker.active) {
      this.shrinker.x = hit.x;
      this.shrinker.y = hit.y;
      this.shrinker.z = Math.max(0.2, hit.z);
    }
  }

  onHoldEnd() {
    if (this.vacuum.active) {
      this.vacuum.active = false;
      // Release any mid-air bricks into REAL 3D gravity-driven debris so they fall & bounce naturally!
      for (let i = 0; i < this.vacuum.bricks.length; i++) {
        const br = this.vacuum.bricks[i];
        this.world.spawnDebris({
          x: br.x, y: br.y, z: Math.max(0.4, br.z),
          w: br.w, d: br.d, h: br.h,
          vx: br.vx * 0.45, vy: br.vy * 0.45, vz: clamp(br.vz * 0.35, -4, 4),
          rx: br.rx, ry: br.ry, rz: br.rz,
          vrx: br.vrx, vry: br.vry, vrz: br.vrz,
          material: br.material,
          scorch: br.scorch || 0,
        });
      }
      this.vacuum.bricks.length = 0;
    }
    if (this.shrinker.active) {
      this.shrinker.active = false;
      if (this.audio) this.audio.stopLaser();
    }
  }

  fireDirectional(id, start, end, vec) {
    const ox = vec.customDrag ? start.x : vec.tx - vec.nx * 14;
    const oy = vec.customDrag ? start.y : vec.ty - vec.ny * 14;
    const oz = Math.max(1.0, vec.oz);
    const mult = vec.speedMult || 1.0;

    if (id === 'pinball') {
      const spd = clamp(24 * mult, 18, 68);
      this.pinballs.push({
        x: ox, y: oy, z: Math.max(1.6, oz),
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 3.5 + mult * 1.6,
        r: 1.45, roll: 0, bouncesLeft: 10, hitCd: 0, age: 0, trail: [],
      });
      if (this.audio) this.audio.playImpact(1.1);
    } else if (id === 'boomerang') {
      const spd = clamp(24 * mult, 20, 60);
      this.boomerangs.push({
        sx: ox, sy: oy, x: ox, y: oy, z: Math.max(1.6, oz),
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 0,
        nx: vec.nx, ny: vec.ny,
        range: clamp(spd * 0.62, 16, 42),
        age: 0, flightDur: 1.9, falling: false, spin: 0, energy: 26 + mult * 14,
        trail: [],
      });
      if (this.audio) this.audio.playSonic();
    } else if (id === 'javelin' || id === 'frostlance') {
      const spd = clamp(38 * mult, 30, 96);
      this.javelins.push({
        kind: id,
        x: ox, y: oy, z: Math.max(1.2, oz),
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 2.2 / Math.max(0.8, mult),
        nx: vec.nx, ny: vec.ny, pitch: 0,
        age: 0, maxAge: 2.6, stuck: false, stuckAge: 0,
        energy: clamp(28 + spd * 0.72, 34, 98),
        trail: [],
      });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'domino') {
      const spd = clamp(24 * mult, 20, 56);
      this.dominoPlates.push({
        x: ox, y: oy, z: 2.4,
        vx: vec.nx * spd, vy: vec.ny * spd,
        nx: vec.nx, ny: vec.ny,
        force: clamp(0.95 + mult * 0.85, 1.1, 3.6),
        age: 0, duration: 0.75, hitBldgs: new Set(),
      });
      if (this.audio) this.audio.playSonic();
    } else if (id === 'mole') {
      const spd = clamp(14 * mult, 12, 36);
      this.moles.push({
        x: ox, y: oy, nx: vec.nx, ny: vec.ny, speed: spd,
        age: 0, duration: 2.8, tick: 0, segs: [],
      });
      if (this.audio) this.audio.playQuake();
    } else if (id === 'starfall') {
      const span = vec.customDrag ? clamp(vec.dist, 8, 36) : 16;
      const cx = (start.x + end.x) * 0.5;
      const cy = (start.y + end.y) * 0.5;
      for (let i = 0; i < 12; i++) {
        const along = (i / 11 - 0.5) * span;
        const tx = cx + vec.nx * along + (Math.random() - 0.5) * 2.0;
        const ty = cy + vec.ny * along + (Math.random() - 0.5) * 2.0;
        this.weapons.shells.push({
          kind: 'meteor',
          x: tx - vec.nx * 14, y: ty - vec.ny * 14, z: 34 + i * 1.6,
          tx, ty, tz: 0.4, t: -i * 0.055, duration: 0.34,
          sx: tx - vec.nx * 14, sy: ty - vec.ny * 14, sz: 34 + i * 1.6,
          radius: 2.4, power: 340,
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'bouncer') {
      const spd = clamp(18 * mult, 14, 52);
      this.bouncers.push({
        x: ox, y: oy, z: Math.max(2.6, oz + 1.5),
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 7.0 + mult * 2.0,
        r: 1.25, roll: 0, bouncesLeft: 6, hitCd: 0, age: 0, trail: [],
      });
      if (this.audio) this.audio.playCannon();
    } else if (id === 'guillotine') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 32) : 18;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      this.guillotines.push({
        cx, cy, len,
        x0: cx - vec.nx * len * 0.5, y0: cy - vec.ny * len * 0.5,
        x1: cx + vec.nx * len * 0.5, y1: cy + vec.ny * len * 0.5,
        nx: vec.nx, ny: vec.ny, yaw: Math.atan2(vec.ny, vec.nx),
        z: 32, prevZ: 32, vz: -12,
        landed: false, fadeAge: 0, splitBldgs: new Set(),
      });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'napalm') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 34) : 16;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      const x0 = cx - vec.nx * len * 0.5, y0 = cy - vec.ny * len * 0.5;
      const x1 = cx + vec.nx * len * 0.5, y1 = cy + vec.ny * len * 0.5;
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        const tx = x0 + (x1 - x0) * u;
        const ty = y0 + (y1 - y0) * u;
        this.napalmShells.push({
          x: tx - vec.nx * 5, y: ty - vec.ny * 5, z: 18 + i * 2.2,
          vx: vec.nx * 11, vy: vec.ny * 11, vz: -14,
          tx, ty,
        });
      }
      this.napalms.push({ x0, y0, x1, y1, age: 0, duration: 5.0, tick: 0, active: false });
      if (this.audio) this.audio.playRocket();
    } else if (id === 'windcannon') {
      const spd = clamp(24 * mult, 20, 62);
      this.windcannons.push({
        x: ox, y: oy, z: 3.4, nx: vec.nx, ny: vec.ny, speed: spd,
        age: 0, duration: 1.55,
      });
      if (this.audio) this.audio.playTornado();
    } else if (id === 'whip') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 32) : 18;
      this.whips.push({
        x0: start.x, y0: start.y, z0: Math.max(1.8, oz),
        nx: vec.nx, ny: vec.ny, len,
        power: clamp(1.0 + mult * 0.65, 1.0, 2.8),
        age: 0, duration: 0.44, lastStep: -1,
      });
      if (this.audio) this.audio.playSonic();
    } else if (id === 'mines') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 32) : 16;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      for (let i = 0; i < 8; i++) {
        const u = i / 7 - 0.5;
        const mx = cx + vec.nx * len * u;
        const my = cy + vec.ny * len * u;
        const roofZ = this.findSupportZ(mx, my, 40);
        this.mines.push({
          x: mx, y: my, z: roofZ + 4.5 + i * 0.45,
          vz: -4, grounded: false,
          fuse: 0.65 + i * 0.14,
          age: 0,
        });
      }
      if (this.audio) this.audio.playBeep(700);
    } else if (id === 'train') {
      const spd = clamp(22 * mult, 16, 62);
      const yaw = Math.atan2(vec.ny, vec.nx);
      const cars = [];
      for (let c = 0; c < 4; c++) {
        cars.push({
          x: ox - vec.nx * (c * 3.85),
          y: oy - vec.ny * (c * 3.85),
          z: 0.05,
          vz: 0,
          yaw,
        });
      }
      this.trains.push({
        x: ox, y: oy, z: 0.05,
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 0,
        nx: vec.nx, ny: vec.ny, yaw,
        cars, mass: 120, age: 0, maxAge: 5.5,
      });
      if (this.audio) this.audio.playBoulder();
    }
  }

  firePoint(id, hit, holdTime = 0) {
    const x = hit.x;
    const y = hit.y;
    const z = Math.max(0.4, hit.z);

    if (id === 'anvil') {
      this.anvils.push({
        x, y, z: Math.max(32, z + 18), vz: -16,
        w: 4.4, d: 4.4, h: 3.4, yaw: 0,
        age: 0, landed: false, bounced: false, fadeAge: 0,
      });
      if (this.audio) this.audio.playBeep(260);
    } else if (id === 'geyser') {
      this.geysers.push({ x, y, r: 4.2, age: 0, duration: 1.5, tick: 0 });
      this.world.explode(x, y, 1.0, 4.4, 420, { fireball: false, ejectSpeed: 13, color: 'cyan', silent: true });
      this.shoveDynamics(x, y, 2.0, 7.5, 0, 0, 14, 4.0);
      this.camera.addShake(4.2);
      if (this.audio) this.audio.playExplosion(1.1);
    } else if (id === 'cluster') {
      this.clusterCanisters.push({
        x, y, z: Math.max(24, z + 16), vz: -22,
        splitZ: Math.max(8.5, z + 5.5),
        rx: 0, ry: 0, rz: 0,
      });
      if (this.audio) this.audio.playRocket();
    } else if (id === 'acid') {
      this.acidCanisters.push({
        x, y, z: Math.max(22, z + 14), vz: -20,
        rx: 0, ry: 0, rz: 0,
      });
      if (this.audio) this.audio.playBeep(520);
    } else if (id === 'spirobeam') {
      this.spiros.push({
        x, y, z: Math.max(14, z + 10), vz: -16, grounded: false,
        r: 9.2, angle: 0, age: 0, duration: 3.4,
      });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'magnet') {
      this.magnets.push({
        x, y, z: Math.max(16, z + 12), vz: -18, grounded: false,
        r: 11.5, spin: 0, age: 0, duration: 2.8, bursted: false,
      });
      if (this.audio) this.audio.playImplosion(false);
    } else if (id === 'repulsor') {
      const r = 11.2;
      this.repulsors.push({ x, y, z: Math.max(0.5, z), r: 0.8, maxR: r, age: 0, duration: 0.45 });
      this.world.explode(x, y, Math.max(1.2, z), r * 0.85, 420, {
        fireball: false, shrapnel: true, ejectSpeed: 18.0, color: 'ink', shockScale: 2.2, shockWidth: 3.2,
      });
      this.shoveDynamics(x, y, z, r * 1.45, 0, 0, 8.5, 16.0);
      this.camera.addShake(5.5);
      if (this.audio) this.audio.playSonic();
    } else if (id === 'glasswave') {
      const r = 21.0;
      this.world.shockwaves.push({ x, y, z: 0.4, r: 0.6, maxR: r, speed: 46, alpha: 0.95, color: 'cyan', width: 3.0 });
      this.world.shockwaves.push({ x, y, z: 3.5, r: 0.4, maxR: r * 0.88, speed: 42, alpha: 0.7, color: 'ink', width: 1.6 });
      forEachSectorBuilding(this.world.city, x - r, x + r, y - r, y + r, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, x, y, 4, r)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          const d = Math.hypot(b.x - x, b.y - y);
          if (d > r) continue;
          if (b.material === 'glass' || b.material === 'jade' || b.material === 'foliage' || (b.frozen || 0) > 0.1 || d < r * 0.35) {
            const inv = d > 0.2 ? 1 / d : 1;
            this.world.destroyBlock(b, (b.x - x) * inv * 7, (b.y - y) * inv * 7, 2.2, true);
            hitAny = true;
          }
        }
        if (hitAny) bldg.dirty = true;
      });
      this.camera.addShake(4.0);
      if (this.audio) { this.audio.playGlass(); this.audio.playSonic(); }
    } else if (id === 'timebomb') {
      this.timebombs.push({
        x, y, z: Math.max(z + 6.5, 8.0), vz: -8, grounded: false,
        fuse: 3.0, age: 0, lastBeep: 3, yaw: Math.random() * Math.PI,
      });
      if (this.audio) this.audio.playBeep(820);
    } else if (id === 'gravwell') {
      this.gravwells.push({ x, y, r: 8.2, age: 0, duration: 2.8, tick: 0 });
      this.world.shockwaves.push({ x, y, z: 0.15, r: 8.2, maxR: 0.4, speed: -14, alpha: 0.85, color: 'ink', width: 2.4 });
      if (this.audio) this.audio.playGravityBomb('slam');
    } else if (id === 'swarm') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        this.swarms.push({
          x: x + Math.cos(ang) * 1.8, y: y + Math.sin(ang) * 1.8, z: Math.max(4.5, z + 3.0),
          vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11, vz: 1.5,
          yaw: ang, spin: 0, age: 0, duration: 3.8, tick: 0,
        });
      }
      if (this.audio) this.audio.playBeep(560);
    } else if (id === 'pylons') {
      const r = 7.6;
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        const px = x + Math.cos(a) * r;
        const py = y + Math.sin(a) * r;
        const roofZ = this.findSupportZ(px, py, 40);
        pts.push({ x: px, y: py, z: roofZ + 12 + i * 2.2, vz: -18, grounded: false });
      }
      this.pylons.push({ cx: x, cy: y, r, pts, age: 0, duration: 3.8, tick: 0 });
      if (this.audio) this.audio.playLightning();
    } else if (id === 'sunbeam') {
      this.sunbeams.push({ x, y, r: 1.2, maxR: 5.4, age: 0, duration: 3.2, tick: 0 });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'chaos') {
      const ang = Math.random() * Math.PI * 2;
      this.chaosDice.push({
        x: x - Math.cos(ang) * 4.5, y: y - Math.sin(ang) * 4.5, z: Math.max(18, z + 12),
        vx: Math.cos(ang) * 6.5, vy: Math.sin(ang) * 6.5, vz: 2.0,
        rx: Math.random() * 6, ry: Math.random() * 6, rz: Math.random() * 6,
        vrx: 7 + Math.random() * 5, vry: 6 + Math.random() * 5, vrz: 5 + Math.random() * 4,
        bounces: 0, age: 0, holdTime,
      });
      if (this.audio) this.audio.playBeep(640);
    }
  }

  // ---- MAIN SIMULATION UPDATE (REAL GRAVITY & 3D COLLISION!) ----

  update(dt) {
    // 1. BRICK VACUUM — peels buildings & rubble BRICK BY BRICK into real 3D tumbling cubes!
    if (this.vacuum.active) {
      this.vacuum.spin += dt * 11;
      this.vacuum.z += (this.vacuum.targetZ - this.vacuum.z) * (1 - Math.exp(-10 * dt));
      this.vacuum.tick += dt;
      const vx = this.vacuum.x;
      const vy = this.vacuum.y;
      const vz = this.vacuum.z;
      const suckR = 6.2;

      if (this.vacuum.tick >= 0.028) {
        this.vacuum.tick = 0;
        let pulled = 0;
        const maxPerTick = 2;

        // First vacuum nearest settled 3D rubble bricks
        for (let k = this.world.rubble.length - 1; k >= 0 && pulled < maxPerTick; k--) {
          const r = this.world.rubble[k];
          if (Math.hypot(r.x - vx, r.y - vy) <= suckR) {
            this.vacuum.bricks.push({
              x: r.x, y: r.y, z: r.z + r.h * 0.5,
              vx: 0, vy: 0, vz: 2.0,
              w: r.w, d: r.d, h: r.h,
              rx: 0, ry: 0, rz: r.rot || 0,
              vrx: (Math.random() - 0.5) * 9, vry: (Math.random() - 0.5) * 9, vrz: (Math.random() - 0.5) * 9,
              material: r.material, scorch: r.scorch || 0,
              age: 0, life: 0.48,
            });
            this.world.rubble.splice(k, 1);
            pulled++;
          }
        }

        // Next peel individual standing bricks off buildings one by one!
        if (pulled < maxPerTick) {
          let bestBlk = null;
          let bestBldg = null;
          let bestScore = Infinity;
          forEachSectorBuilding(this.world.city, vx - suckR - 1, vx + suckR + 1, vy - suckR - 1, vy + suckR + 1, (bldg) => {
            if (!this.world.buildingIntersectsSphere(bldg, vx, vy, vz, suckR + 2.0)) return;
            this.world.ensureFractured(bldg);
            const blocks = bldg.blocks;
            for (let i = 0; i < blocks.length; i++) {
              const b = blocks[i];
              if (!b.alive || b.collapsing) continue;
              const d = Math.hypot(b.x - vx, b.y - vy, (b.z + b.h * 0.5) - vz);
              if (d <= suckR && d < bestScore) {
                bestScore = d;
                bestBlk = b;
                bestBldg = bldg;
              }
            }
          });
          if (bestBlk && bestBldg) {
            bestBlk.alive = false;
            bestBlk.collapsing = false;
            this.world.destroyedBlocks++;
            this.world.damageValue += bestBlk.value || 1000;
            bestBldg.lastImpact = { x: vx, y: vy, z: vz };
            bestBldg.dirty = true;
            this.vacuum.bricks.push({
              x: bestBlk.x, y: bestBlk.y, z: bestBlk.z + bestBlk.h * 0.5,
              vx: 0, vy: 0, vz: 2.0,
              w: bestBlk.w * 0.9, d: bestBlk.d * 0.9, h: bestBlk.h * 0.9,
              rx: 0, ry: 0, rz: 0,
              vrx: (Math.random() - 0.5) * 10, vry: (Math.random() - 0.5) * 10, vrz: (Math.random() - 0.5) * 10,
              material: bestBlk.material, scorch: bestBlk.scorch || 0,
              age: 0, life: 0.48,
            });
            if (this.audio && Math.random() < 0.35) this.audio.playClack(0.35);
          }
        }

        // Pull bricks off falling/resting chunks brick-by-brick!
        for (let ci = this.world.fallingChunks.length - 1; ci >= 0; ci--) {
          const ch = this.world.fallingChunks[ci];
          if (ch.aliveCount <= 0) continue;
          if (Math.hypot((ch._comX ?? ch.x) - vx, (ch._comY ?? ch.y) - vy) < suckR + (ch.colR || 2.2)) {
            this.world.damageChunkAt(ch, vx, vy, vz, 2.2, 0, 0, 2.5, false);
            if (ch.aliveCount <= 0) this.world.fallingChunks.splice(ci, 1);
            break;
          }
        }
      }

      // Gently pull flying debris & cars into the nozzle too
      const nozzleZ = vz + 2.2;
      for (let k = this.world.debris.length - 1; k >= 0; k--) {
        const d = this.world.debris[k];
        const dx = vx - d.x, dy = vy - d.y, dz = nozzleZ - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1.05) {
          this.world.debris.splice(k, 1);
          continue;
        }
        if (dist < suckR * 1.45) {
          d.gravLift = 0.14;
          const inv = 1 / dist;
          d.vx = clamp(d.vx * 0.88 + dx * inv * 24 * dt, -15, 15);
          d.vy = clamp(d.vy * 0.88 + dy * inv * 24 * dt, -15, 15);
          d.vz = clamp(d.vz * 0.88 + dz * inv * 24 * dt, -15, 15);
        }
      }
      for (let k = 0; k < this.world.city.cars.length; k++) {
        const car = this.world.city.cars[k];
        if (!car.alive) continue;
        const dx = vx - car.x, dy = vy - car.y;
        const dist = Math.hypot(dx, dy);
        if (dist < suckR * 1.2 && dist > 0.3) {
          car.launched = true;
          car.vx += (dx / dist) * 26 * dt;
          car.vy += (dy / dist) * 26 * dt;
          car.vz += 22 * dt;
        }
      }
    }

    // Animate spiraling 3D bricks smoothly into the nozzle mouth!
    const vNozzleZ = this.vacuum.z + 2.2;
    for (let i = this.vacuum.bricks.length - 1; i >= 0; i--) {
      const br = this.vacuum.bricks[i];
      br.age += dt;
      br.rx += br.vrx * dt;
      br.ry += br.vry * dt;
      br.rz += br.vrz * dt;
      const u = clamp(br.age / br.life, 0, 1);
      const dx = this.vacuum.x - br.x;
      const dy = this.vacuum.y - br.y;
      const dz = vNozzleZ - br.z;
      const pull = 5.5 + u * 18;
      br.vx = dx * pull - dy * 2.6;
      br.vy = dy * pull + dx * 2.6;
      br.vz = dz * pull;
      br.x += br.vx * dt;
      br.y += br.vy * dt;
      br.z += br.vz * dt;
      if (br.age >= br.life || Math.hypot(dx, dy, dz) < 0.5) {
        this.vacuum.bricks.splice(i, 1);
      }
    }

    // 2. SHRINK RAY — pops blocks cleanly into miniature 0.45x 3D tumbling cubes WITHOUT mutating live grid blocks!
    if (this.shrinker.active) {
      const sx = this.shrinker.x, sy = this.shrinker.y, sz = this.shrinker.z;
      this.shrinker.tick += dt;
      if (this.shrinker.tick >= 0.04) {
        this.shrinker.tick = 0;
        forEachSectorBuilding(this.world.city, sx - 3.2, sx + 3.2, sy - 3.2, sy + 3.2, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, sx, sy, sz, 2.8)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - sx, b.y - sy, (b.z + b.h * 0.5) - sz) <= 2.3) {
              b.hp -= 240;
              hitAny = true;
              if (b.hp <= 0) {
                b.alive = false;
                b.collapsing = false;
                this.world.destroyedBlocks++;
                this.world.damageValue += b.value || 1000;
                this.world.spawnDebris({
                  x: b.x, y: b.y, z: b.z + b.h * 0.5,
                  w: b.w * 0.45, d: b.d * 0.45, h: b.h * 0.45,
                  vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6, vz: 4.5 + Math.random() * 3,
                  rx: 0, ry: 0, rz: 0,
                  vrx: (Math.random() - 0.5) * 14, vry: (Math.random() - 0.5) * 14, vrz: (Math.random() - 0.5) * 14,
                  material: b.material, scorch: b.scorch || 0,
                });
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
      }
    }

    // 3. PINBALLS — TRUE 3D gravity + AABB face-normal wall/roof/chunk/street ricochets!
    for (let i = this.pinballs.length - 1; i >= 0; i--) {
      const p = this.pinballs[i];
      p.age += dt;
      p.hitCd = Math.max(0, p.hitCd - dt);
      p.vz -= 24 * dt; // real gravity!
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const spd = Math.hypot(p.vx, p.vy, p.vz);
      p.roll += spd * dt * 0.55;
      p.trail.push({ x: p.x, y: p.y, z: p.z });
      if (p.trail.length > 14) p.trail.shift();

      // Ground bounce with lively restitution
      if (p.z <= p.r) {
        p.z = p.r;
        if (Math.abs(p.vz) > 2.5) {
          p.vz = Math.abs(p.vz) * 0.72;
          this.world.spawnDust(p.x, p.y, 0.2, 2, 2.2);
        } else {
          p.vz = 0;
          p.vx *= Math.pow(0.86, dt * 10);
          p.vy *= Math.pow(0.86, dt * 10);
        }
      }

      // True 3D building & chunk collision!
      const col = p.hitCd <= 0 ? this.collideSphereWorld(p.x, p.y, p.z, p.r) : null;
      if (col) {
        p.hitCd = 0.055;
        p.x += col.nx * (col.pen + 0.25);
        p.y += col.ny * (col.pen + 0.25);
        p.z = Math.max(p.r, p.z + col.nz * (col.pen + 0.2));
        const dot = p.vx * col.nx + p.vy * col.ny + p.vz * col.nz;
        if (dot < 0) {
          p.vx = (p.vx - 2 * dot * col.nx) * 0.94;
          p.vy = (p.vy - 2 * dot * col.ny) * 0.94;
          p.vz = (p.vz - 2 * dot * col.nz) * 0.85 + 2.8;
        }
        p.bouncesLeft--;
        const hSpd = Math.hypot(p.vx, p.vy);
        if (col.kind === 'chunk') {
          this.world.damageChunkAt(col.chunk, p.x, p.y, p.z, 2.6, -col.nx * 7, -col.ny * 7, 3.0, false);
        } else {
          this.world.explode(p.x - col.nx * 0.6, p.y - col.ny * 0.6, p.z, clamp(1.8 + hSpd * 0.04, 2.0, 4.0), clamp(hSpd * 10, 220, 520), {
            fireball: false, ejectSpeed: 11, color: 'ink', silent: true,
          });
        }
        this.shoveDynamics(p.x, p.y, p.z, 3.5, p.vx * 0.4, p.vy * 0.4, 4.0, 4.0);
        this.world.spawnSparks(p.x, p.y, p.z, 9, 13);
        this.camera.addShake(clamp(hSpd * 0.08, 1.5, 4.2));
        if (this.audio) this.audio.playImpact(clamp(hSpd / 32, 0.5, 1.5));
      }

      if (p.bouncesLeft <= 0 || p.age > 5.5 || Math.hypot(p.x, p.y) > WORLD_HALF + 25) {
        this.pinballs.splice(i, 1);
      }
    }

    // 4. SAW BOOMERANGS — banked 3D arc slicing towers, then gravity drop & skid!
    for (let i = this.boomerangs.length - 1; i >= 0; i--) {
      const bm = this.boomerangs[i];
      bm.age += dt;
      bm.spin += dt * (bm.falling ? 10 : 24);
      const px = -bm.ny, py = bm.nx;

      if (!bm.falling) {
        const u = clamp(bm.age / bm.flightDur, 0, 1);
        const along = Math.sin(u * Math.PI) * bm.range;
        const side = Math.sin(u * Math.PI * 2) * (bm.range * 0.24);
        const nx = bm.sx + bm.nx * along + px * side;
        const ny = bm.sy + bm.ny * along + py * side;
        bm.vx = (nx - bm.x) / Math.max(0.008, dt);
        bm.vy = (ny - bm.y) / Math.max(0.008, dt);
        bm.x = nx;
        bm.y = ny;
        if (u >= 0.98 || bm.energy <= 0) {
          bm.falling = true;
          bm.vz = -1.5;
        }
      } else {
        bm.vz -= 26 * dt;
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        bm.z += bm.vz * dt;
        if (bm.z <= 0.25) {
          bm.z = 0.25;
          bm.vz = Math.abs(bm.vz) * 0.35;
          bm.vx *= Math.pow(0.5, dt * 8);
          bm.vy *= Math.pow(0.5, dt * 8);
          if (Math.hypot(bm.vx, bm.vy) > 3) this.world.spawnSparks(bm.x, bm.y, 0.3, 2, 6);
        }
      }

      bm.trail.push({ x: bm.x, y: bm.y, z: bm.z });
      if (bm.trail.length > 10) bm.trail.shift();

      forEachSectorBuilding(this.world.city, bm.x - 3.2, bm.x + 3.2, bm.y - 3.2, bm.y + 3.2, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, bm.x, bm.y, bm.z, 2.6)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          if (Math.hypot(b.x - bm.x, b.y - bm.y) < 2.25 && Math.abs((b.z + b.h * 0.5) - bm.z) < 1.5) {
            this.world.destroyBlock(b, px * 6, py * 6, 1.8, true);
            bm.energy -= 0.65;
            hitAny = true;
          }
        }
        if (hitAny) {
          bldg.dirty = true;
          this.world.spawnSparks(bm.x, bm.y, bm.z, 4, 10);
        }
      });

      if (bm.age >= bm.flightDur + 1.2) this.boomerangs.splice(i, 1);
    }

    // 5. HYPER-JAVELINS & FROST LANCES — ballistic 3D gravity arc, kinetic skewering, physical embed!
    for (let i = this.javelins.length - 1; i >= 0; i--) {
      const j = this.javelins[i];
      j.age += dt;
      if (j.stuck) {
        j.stuckAge += dt;
        if (j.stuckAge >= 2.0) this.javelins.splice(i, 1);
        continue;
      }

      j.vz -= 12 * dt; // true ballistic gravity!
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      j.z += j.vz * dt;
      const spd = Math.hypot(j.vx, j.vy);
      j.pitch = Math.atan2(j.vz, Math.max(1, spd));
      j.trail.push({ x: j.x, y: j.y, z: j.z });
      if (j.trail.length > 10) j.trail.shift();

      const isFrost = j.kind === 'frostlance';

      forEachSectorBuilding(this.world.city, j.x - 3, j.x + 3, j.y - 3, j.y + 3, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, j.x, j.y, j.z, isFrost ? 2.6 : 1.9)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          const d = Math.hypot(b.x - j.x, b.y - j.y, (b.z + b.h * 0.5) - j.z);
          if (isFrost && d < 3.4) b.frozen = 1.0;
          if (d < (isFrost ? 2.1 : 1.7)) {
            b.hp -= spd * 18;
            hitAny = true;
            if (b.hp <= 0) {
              this.world.destroyBlock(b, j.nx * clamp(spd * 0.35, 8, 22), j.ny * clamp(spd * 0.35, 8, 22), 2.0, isFrost, false, !isFrost && spd > 48);
              j.energy -= 1.3;
              j.vx *= 0.985; j.vy *= 0.985;
            }
          }
        }
        if (hitAny) {
          bldg.dirty = true;
          this.world.spawnSparks(j.x, j.y, j.z, 3, 10);
        }
      });

      // Hit falling chunks & cars too!
      this.shoveDynamics(j.x, j.y, j.z, 2.2, j.vx * 0.3, j.vy * 0.3, 3.0, 3.0);

      if (j.z <= 0.35 || j.energy <= 0) {
        j.z = Math.max(0.35, j.z);
        j.stuck = true;
        this.world.shockwaves.push({ x: j.x, y: j.y, z: j.z, r: 0.4, maxR: 4.0, speed: 18, alpha: 0.75, color: isFrost ? 'cyan' : 'ink', width: 1.8 });
        this.world.spawnDust(j.x, j.y, j.z, 4, 3.0);
        if (this.audio) this.audio.playImpact(0.9);
      } else if (j.age >= j.maxAge || Math.hypot(j.x, j.y) > WORLD_HALF + 30) {
        this.javelins.splice(i, 1);
      }
    }

    // 6. DOMINO FORCE-PLATES — physical kinetic push-slab traveling into the tower to tip it intact!
    for (let i = this.dominoPlates.length - 1; i >= 0; i--) {
      const dp = this.dominoPlates[i];
      dp.age += dt;
      dp.x += dp.vx * dt;
      dp.y += dp.vy * dt;
      forEachSectorBuilding(this.world.city, dp.x - 5, dp.x + 5, dp.y - 5, dp.y + 5, (bldg) => {
        if (dp.hitBldgs.has(bldg.id)) return;
        if (bldg.blueprint && bldg.blueprint.kind === 'tree') return;
        if (!this.world.buildingIntersectsSphere(bldg, dp.x, dp.y, 2.5, 4.0)) return;
        dp.hitBldgs.add(bldg.id);
        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        const upper = [];
        for (let k = 0; k < blocks.length; k++) {
          const b = blocks[k];
          if (!b.alive) continue;
          if (b.gz === 0) {
            this.world.destroyBlock(b, dp.nx * 3.5 * dp.force, dp.ny * 3.5 * dp.force, 0.9, false);
          } else {
            upper.push(b);
          }
        }
        if (upper.length >= 2) {
          const ch = this.world.spawnDicedChunk(bldg, upper, dp.nx * 3.0 * dp.force, dp.ny * 3.0 * dp.force, 0.35);
          if (ch) {
            ch.tipX = dp.nx;
            ch.tipY = dp.ny;
            ch.axisX = -dp.ny;
            ch.axisY = dp.nx;
            ch.angVel = clamp(0.75 * dp.force, 0.7, 2.0);
          }
        }
        this.world.shockwaves.push({ x: dp.x, y: dp.y, z: 1.5, r: 0.6, maxR: 7.5, speed: 24, alpha: 0.85, color: 'ink', width: 2.2 });
        this.camera.addShake(3.8);
        if (this.audio) this.audio.playCollapse(1.25);
        dp.age = dp.duration; // expend plate on the pushed tower!
      });
      if (dp.age >= dp.duration) this.dominoPlates.splice(i, 1);
    }

    // 7. SKY ANVILS — heavy 3D steel monoliths crushing floor-by-floor with resistance, chunk smash & ground bounce!
    for (let i = this.anvils.length - 1; i >= 0; i--) {
      const a = this.anvils[i];
      a.age += dt;
      if (!a.landed) {
        a.vz = Math.max(-52, a.vz - 48 * dt);
        a.z += a.vz * dt;
        // Crush building blocks in path with tactile mass deceleration
        let crushedCount = 0;
        forEachSectorBuilding(this.world.city, a.x - 3.6, a.x + 3.6, a.y - 3.6, a.y + 3.6, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, a.x, a.y, a.z + a.h * 0.5, 3.4)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.abs(b.x - a.x) <= a.w * 0.56 && Math.abs(b.y - a.y) <= a.d * 0.56 && b.z >= a.z - 0.5 && b.z <= a.z + a.h) {
              this.world.destroyBlock(b, (b.x - a.x) * 3.8, (b.y - a.y) * 3.8, 1.5, false);
              hitAny = true;
              crushedCount++;
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        if (crushedCount > 0) {
          a.vz *= Math.max(0.86, 1 - crushedCount * 0.015);
          this.world.spawnDust(a.x, a.y, a.z + 0.5, 2, 3.2);
        }
        // Smash falling chunks beneath anvil!
        for (let ci = this.world.fallingChunks.length - 1; ci >= 0; ci--) {
          const ch = this.world.fallingChunks[ci];
          if (ch.aliveCount <= 0) continue;
          if (Math.hypot((ch._comX ?? ch.x) - a.x, (ch._comY ?? ch.y) - a.y) < a.w * 0.75 + (ch.colR || 2.0) && Math.abs((ch._comZ ?? ch.z) - a.z) < 4.5) {
            this.world.damageChunkAt(ch, a.x, a.y, a.z, 3.8, 0, 0, -6, false);
            if (ch.aliveCount <= 0) this.world.fallingChunks.splice(ci, 1);
          }
        }
        if (a.z <= 0.04) {
          a.z = 0.04;
          if (!a.bounced && Math.abs(a.vz) > 14) {
            a.bounced = true;
            a.vz = Math.abs(a.vz) * 0.16;
            this.world.explode(a.x, a.y, 0.8, 5.4, 500, { fireball: false, ejectSpeed: 13, shockScale: 1.9 });
            this.shoveDynamics(a.x, a.y, 1.0, 8.5, 0, 0, 7.5, 11.0);
            this.camera.addShake(6.5);
            if (this.audio) this.audio.playImpact(1.8);
          } else {
            a.vz = 0;
            a.landed = true;
          }
        }
      } else {
        a.fadeAge += dt;
        if (a.fadeAge >= 2.4) this.anvils.splice(i, 1);
      }
    }

    // 8. GEYSERS — pressurized 3D hydro-columns
    for (let i = this.geysers.length - 1; i >= 0; i--) {
      const g = this.geysers[i];
      g.age += dt;
      g.tick += dt;
      if (g.tick >= 0.06) {
        g.tick = 0;
        forEachSectorBuilding(this.world.city, g.x - g.r, g.x + g.r, g.y - g.r, g.y + g.r, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, g.x, g.y, 8, g.r + 1)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - g.x, b.y - g.y) <= g.r * 0.72) {
              b.hp -= 190;
              hitAny = true;
              if (b.hp <= 0) {
                this.world.destroyBlock(b, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 15 + Math.random() * 4, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        this.shoveDynamics(g.x, g.y, 2.0, g.r * 1.15, 0, 0, 14, 2.0);
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= g.r) d.vz = Math.max(d.vz, 16);
        }
      }
      if (g.age >= g.duration) this.geysers.splice(i, 1);
    }

    // 9. CLUSTER CANISTERS -> 7 3D tumbling bouncing bomblets with REAL wall & ground collision!
    for (let i = this.clusterCanisters.length - 1; i >= 0; i--) {
      const cc = this.clusterCanisters[i];
      cc.vz -= 24 * dt;
      cc.z += cc.vz * dt;
      cc.rx += dt * 5; cc.ry += dt * 4;
      if (cc.z <= cc.splitZ) {
        for (let k = 0; k < 7; k++) {
          const ang = (k / 7) * Math.PI * 2 + Math.random() * 0.4;
          const spd = 6.5 + Math.random() * 6.5;
          this.clusters.push({
            x: cc.x, y: cc.y, z: cc.z,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, vz: 5.5 + Math.random() * 3.5,
            r: 0.65, rx: 0, ry: 0, rz: 0,
            vrx: (Math.random() - 0.5) * 14, vry: (Math.random() - 0.5) * 14, vrz: (Math.random() - 0.5) * 14,
            bounces: 2, hitCd: 0, age: 0,
          });
        }
        this.world.spawnSparks(cc.x, cc.y, cc.z, 10, 11);
        if (this.audio) this.audio.playExplosion(0.75);
        this.clusterCanisters.splice(i, 1);
      }
    }
    for (let i = this.clusters.length - 1; i >= 0; i--) {
      const c = this.clusters[i];
      c.age += dt;
      c.hitCd = Math.max(0, c.hitCd - dt);
      c.vz -= 26 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.vrx * dt; c.ry += c.vry * dt; c.rz += c.vrz * dt;

      const col = c.hitCd <= 0 ? this.collideSphereWorld(c.x, c.y, c.z, c.r) : null;
      if (col) {
        c.hitCd = 0.08;
        c.x += col.nx * (col.pen + 0.2);
        c.y += col.ny * (col.pen + 0.2);
        c.z = Math.max(c.r, c.z + col.nz * (col.pen + 0.2));
        const dot = c.vx * col.nx + c.vy * col.ny + c.vz * col.nz;
        if (dot < 0) {
          c.vx = (c.vx - 2 * dot * col.nx) * 0.65;
          c.vy = (c.vy - 2 * dot * col.ny) * 0.65;
          c.vz = (c.vz - 2 * dot * col.nz) * 0.65 + 2.5;
        }
        if (c.bounces > 0) {
          c.bounces--;
          this.world.explode(c.x, c.y, c.z, 2.2, 220, { ejectSpeed: 8, silent: true });
        } else {
          this.world.explode(c.x, c.y, c.z, 3.2, 340, { ejectSpeed: 10 });
          this.clusters.splice(i, 1);
          continue;
        }
      } else if (c.z <= c.r) {
        c.z = c.r;
        if (c.bounces > 0) {
          c.vz = Math.abs(c.vz) * 0.52 + 4.0;
          c.bounces--;
          this.world.explode(c.x, c.y, 0.5, 2.2, 220, { ejectSpeed: 8, silent: true });
        } else {
          this.world.explode(c.x, c.y, 0.5, 3.2, 340, { ejectSpeed: 10 });
          this.clusters.splice(i, 1);
          continue;
        }
      } else if (c.age > 4.5) {
        this.clusters.splice(i, 1);
      }
    }

    // 10. ACID CANISTERS -> 3D layered corrosive vapor dome dissolving towers & chunks!
    for (let i = this.acidCanisters.length - 1; i >= 0; i--) {
      const ac = this.acidCanisters[i];
      ac.vz -= 28 * dt;
      ac.z += ac.vz * dt;
      ac.rx += dt * 7; ac.ry += dt * 5;
      const supZ = this.findSupportZ(ac.x, ac.y, ac.z + 1.5);
      if (ac.z <= supZ + 0.4) {
        this.acids.push({ x: ac.x, y: ac.y, r: 6.4, age: 0, duration: 5.2, tick: 0 });
        this.world.spawnDust(ac.x, ac.y, supZ + 0.4, 6, 4.0);
        if (this.audio) this.audio.playCryo(false);
        this.acidCanisters.splice(i, 1);
      }
    }
    for (let i = this.acids.length - 1; i >= 0; i--) {
      const a = this.acids[i];
      a.age += dt;
      a.tick += dt;
      if (a.tick >= 0.1) {
        a.tick = 0;
        forEachSectorBuilding(this.world.city, a.x - a.r, a.x + a.r, a.y - a.r, a.y + a.r, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, a.x, a.y, 6, a.r + 1)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - a.x, b.y - a.y) <= a.r) {
              b.hp -= 85;
              b.scorch = clamp(b.scorch + 0.14, 0, 1);
              hitAny = true;
              if (b.hp <= 0) {
                this.world.destroyBlock(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.8, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let ci = this.world.fallingChunks.length - 1; ci >= 0; ci--) {
          const ch = this.world.fallingChunks[ci];
          if (ch.aliveCount > 0 && Math.hypot((ch._comX ?? ch.x) - a.x, (ch._comY ?? ch.y) - a.y) < a.r) {
            this.world.damageChunkAt(ch, a.x, a.y, 1.0, 2.2, 0, 0, 0.5, false);
            if (ch.aliveCount <= 0) this.world.fallingChunks.splice(ci, 1);
          }
        }
      }
      if (a.age >= a.duration) this.acids.splice(i, 1);
    }

    // 11. SPIRAL LASER EMITTERS (falls with gravity onto roof/street, then spins twin lasers!)
    for (let i = this.spiros.length - 1; i >= 0; i--) {
      const s = this.spiros[i];
      const supZ = this.findSupportZ(s.x, s.y, s.z + 0.8);
      if (s.z > supZ + 0.06) {
        s.vz -= 28 * dt;
        s.z += s.vz * dt;
        if (s.z <= supZ + 0.04) {
          s.z = supZ + 0.04;
          s.vz = 0;
          s.grounded = true;
        }
      }
      s.age += dt;
      s.angle += dt * 3.8;
      const rad = s.r * (0.28 + 0.72 * clamp(s.age / 1.1, 0, 1));
      for (const side of [0, Math.PI]) {
        const bx = s.x + Math.cos(s.angle + side) * rad;
        const by = s.y + Math.sin(s.angle + side) * rad;
        this.weapons._sliceLaser(bx, by, 1.8, dt * 1.4);
      }
      if (s.age >= s.duration) this.spiros.splice(i, 1);
    }

    // 12. MAGNET CORES — heavy 3D electromagnet falling with gravity, orbiting steel/cars, then EMP burst!
    for (let i = this.magnets.length - 1; i >= 0; i--) {
      const m = this.magnets[i];
      m.age += dt;
      m.spin += dt * 7;
      const supZ = this.findSupportZ(m.x, m.y, m.z + 0.9);
      if (m.z > supZ + 0.08) {
        m.vz -= 28 * dt;
        m.z += m.vz * dt;
        if (m.z <= supZ + 0.05) {
          m.z = supZ + 0.05;
          m.vz = Math.abs(m.vz) > 6 ? Math.abs(m.vz) * 0.22 : 0;
          m.grounded = true;
        }
      }

      if (m.age < m.duration - 0.35) {
        forEachSectorBuilding(this.world.city, m.x - m.r, m.x + m.r, m.y - m.r, m.y + m.r, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, m.x, m.y, m.z + 2, m.r)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (b.material !== 'steel' && b.material !== 'glass' && b.material !== 'power' && b.material !== 'accent') continue;
            const dx = m.x - b.x, dy = m.y - b.y;
            const d = Math.hypot(dx, dy);
            if (d < m.r) {
              b.hp -= 240 * dt;
              hitAny = true;
              if (b.hp <= 0) {
                const inv = d > 0.2 ? 1 / d : 1;
                this.world.destroyBlock(b, dx * inv * 13, dy * inv * 13, 4.0, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          const dx = m.x - d.x, dy = m.y - d.y, dz = (m.z + 2.2) - d.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < m.r * 1.3 && dist > 0.6) {
            d.gravLift = 0.14;
            d.vx = clamp(d.vx + ((dx / dist) * 34 - (dy / dist) * 14) * dt, -15, 15);
            d.vy = clamp(d.vy + ((dy / dist) * 34 + (dx / dist) * 14) * dt, -15, 15);
            d.vz = clamp(d.vz + (dz / dist) * 28 * dt, -12, 12);
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          const dx = m.x - car.x, dy = m.y - car.y;
          const d = Math.hypot(dx, dy);
          if (d < m.r * 1.3 && d > 0.6) {
            car.launched = true;
            car.vx += (dx / d) * 32 * dt;
            car.vy += (dy / d) * 32 * dt;
            car.vz += 16 * dt;
          }
        }
      } else if (!m.bursted) {
        m.bursted = true;
        this.world.explode(m.x, m.y, m.z + 1.0, 6.5, 420, { fireball: false, shrapnel: true, color: 'cyan', ejectSpeed: 16 });
        this.shoveDynamics(m.x, m.y, m.z + 1.0, 12.0, 0, 0, 8.0, 14.0);
        if (this.audio) this.audio.playLightning();
      }
      if (m.age >= m.duration) this.magnets.splice(i, 1);
    }

    // 13. REPULSOR DOMES
    for (let i = this.repulsors.length - 1; i >= 0; i--) {
      const rp = this.repulsors[i];
      rp.age += dt;
      const u = clamp(rp.age / rp.duration, 0, 1);
      rp.r = 0.8 + (rp.maxR - 0.8) * (1 - Math.pow(1 - u, 3));
      if (rp.age >= rp.duration) this.repulsors.splice(i, 1);
    }

    // 14. SANDWORMS — articulated 3D burrowing segments cresting in & out of streets!
    for (let i = this.moles.length - 1; i >= 0; i--) {
      const m = this.moles[i];
      m.age += dt;
      m.tick += dt;
      const sway = Math.sin(m.age * 7.2) * 3.2;
      m.x += (m.nx * m.speed - m.ny * sway) * dt;
      m.y += (m.ny * m.speed + m.nx * sway) * dt;
      const crestZ = Math.max(0.15, Math.sin(m.age * 9.5) * 1.65 + 0.6);
      m.segs.push({ x: m.x, y: m.y, z: crestZ, yaw: Math.atan2(m.ny, m.nx) });
      if (m.segs.length > 10) m.segs.shift();
      if (m.tick >= 0.1) {
        m.tick = 0;
        this.world.explode(m.x, m.y, 0.8, 3.4, 380, { fireball: false, ejectSpeed: 10.5, silent: true });
        this.shoveDynamics(m.x, m.y, 1.0, 5.0, m.nx * 5, m.ny * 5, 6.5, 5.0);
        if (this.audio && Math.random() < 0.45) this.audio.playCollapse(0.75);
      }
      if (m.age >= m.duration || Math.hypot(m.x, m.y) > WORLD_HALF + 10) this.moles.splice(i, 1);
    }

    // 15. BOUNCY BOMBS — TRUE 3D gravity + building wall + roof + chunk + street bouncing!
    for (let i = this.bouncers.length - 1; i >= 0; i--) {
      const b = this.bouncers[i];
      b.age += dt;
      b.hitCd = Math.max(0, b.hitCd - dt);
      b.vz -= 30 * dt; // real gravity!
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.roll += Math.hypot(b.vx, b.vy) * dt * 0.7;
      b.trail.push({ x: b.x, y: b.y, z: b.z });
      if (b.trail.length > 14) b.trail.shift();

      const col = b.hitCd <= 0 ? this.collideSphereWorld(b.x, b.y, b.z, b.r) : null;
      if (col) {
        b.hitCd = 0.08;
        b.x += col.nx * (col.pen + 0.25);
        b.y += col.ny * (col.pen + 0.25);
        b.z = Math.max(b.r, b.z + col.nz * (col.pen + 0.2));
        const dot = b.vx * col.nx + b.vy * col.ny + b.vz * col.nz;
        if (dot < 0) {
          b.vx = (b.vx - 2 * dot * col.nx) * 0.84;
          b.vy = (b.vy - 2 * dot * col.ny) * 0.84;
          b.vz = Math.max(8.5, Math.abs(b.vz - 2 * dot * col.nz) * 0.74);
        }
        b.bouncesLeft--;
        this.world.explode(b.x, b.y, b.z, 3.5, 360, { ejectSpeed: 11.5 });
        this.shoveDynamics(b.x, b.y, b.z, 5.5, b.vx * 0.35, b.vy * 0.35, 6.0, 6.0);
        this.camera.addShake(3.4);
      } else if (b.z <= b.r) {
        b.z = b.r;
        b.vz = Math.max(9.5, Math.abs(b.vz) * 0.78);
        b.bouncesLeft--;
        this.world.explode(b.x, b.y, 0.8, 3.6, 360, { ejectSpeed: 11.5 });
        this.shoveDynamics(b.x, b.y, 0.8, 5.5, b.vx * 0.35, b.vy * 0.35, 6.0, 6.0);
        this.camera.addShake(3.4);
      }

      if (b.bouncesLeft <= 0 || b.age > 6.5 || Math.hypot(b.x, b.y) > WORLD_HALF + 25) {
        this.bouncers.splice(i, 1);
      }
    }

    // 16. GUILLOTINES — true 3D steel blade falling under gravity, progressively slicing floors top-down!
    for (let i = this.guillotines.length - 1; i >= 0; i--) {
      const g = this.guillotines[i];
      if (!g.landed) {
        g.prevZ = g.z;
        g.vz = Math.max(-72, g.vz - 68 * dt);
        g.z += g.vz * dt;
        const px = -g.ny, py = g.nx;
        const minX = Math.min(g.x0, g.x1) - 3;
        const maxX = Math.max(g.x0, g.x1) + 3;
        const minY = Math.min(g.y0, g.y1) - 3;
        const maxY = Math.max(g.y0, g.y1) + 3;

        forEachSectorBuilding(this.world.city, minX, maxX, minY, maxY, (bldg) => {
          const bd = bldg.bounds;
          if (bd.maxX < minX || bd.minX > maxX || bd.maxY < minY || bd.minY > maxY) return;
          if (bd.maxZ < g.z) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            const top = b.z + b.h;
            if (b.z > g.prevZ + 0.4 || top < g.z - 0.3) continue;
            const dx = b.x - g.x0, dy = b.y - g.y0;
            const along = dx * g.nx + dy * g.ny;
            if (along < -1.2 || along > g.len + 1.2) continue;
            const side = dx * px + dy * py;
            if (Math.abs(side) <= 0.72) {
              this.world.destroyBlock(b, px * (side >= 0 ? 4.5 : -4.5), py * (side >= 0 ? 4.5 : -4.5), 1.8, true);
              hitAny = true;
            }
          }
          if (hitAny) {
            bldg.dirty = true;
            this.world.spawnSparks(g.cx, g.cy, g.z, 3, 11);
          }
        });

        if (g.z <= 0.05) {
          g.z = 0.05;
          g.landed = true;
          // Push cleaved halves gently apart when blade slams into street!
          forEachSectorBuilding(this.world.city, minX, maxX, minY, maxY, (bldg) => {
            if (!bldg.fractured) return;
            const leftHalf = [], rightHalf = [];
            for (let k = 0; k < bldg.blocks.length; k++) {
              const b = bldg.blocks[k];
              if (!b.alive || b.gz === 0) continue;
              const dx = b.x - g.x0, dy = b.y - g.y0;
              const along = dx * g.nx + dy * g.ny;
              if (along < -1.2 || along > g.len + 1.2) continue;
              const side = dx * px + dy * py;
              if (Math.abs(side) < 4.5) {
                if (side > 0) leftHalf.push(b);
                else rightHalf.push(b);
              }
            }
            if (leftHalf.length >= 2 && rightHalf.length >= 2) {
              this.world.spawnDicedChunk(bldg, leftHalf, px * 2.4, py * 2.4, 0.35);
              this.world.spawnDicedChunk(bldg, rightHalf, -px * 2.4, -py * 2.4, 0.35);
              bldg.dirty = true;
            }
          });
          this.world.spawnDust(g.cx, g.cy, 0.3, 8, 5.5);
          this.camera.addShake(5.5);
          if (this.audio) this.audio.playCollapse(1.4);
        }
      } else {
        g.fadeAge += dt;
        if (g.fadeAge >= 1.35) this.guillotines.splice(i, 1);
      }
    }

    // 17. FIRESTORM CANISTERS + BURNING STRIPS
    for (let i = this.napalmShells.length - 1; i >= 0; i--) {
      const ns = this.napalmShells[i];
      ns.vz -= 26 * dt;
      ns.x += ns.vx * dt;
      ns.y += ns.vy * dt;
      ns.z += ns.vz * dt;
      if (ns.z <= 0.4) {
        this.world.explode(ns.x, ns.y, 0.6, 2.6, 220, { ignite: true, ejectSpeed: 7, silent: true });
        for (let j = 0; j < this.napalms.length; j++) this.napalms[j].active = true;
        if (this.audio) this.audio.playExplosion(0.65);
        this.napalmShells.splice(i, 1);
      }
    }
    for (let i = this.napalms.length - 1; i >= 0; i--) {
      const n = this.napalms[i];
      if (!n.active) continue;
      n.age += dt;
      n.tick += dt;
      if (n.tick >= 0.14) {
        n.tick = 0;
        const steps = 6;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const fx = n.x0 + (n.x1 - n.x0) * t;
          const fy = n.y0 + (n.y1 - n.y0) * t;
          if (Math.random() < 0.78) {
            this.world.spawnParticle({
              kind: 'fire', x: fx + (Math.random() - 0.5) * 2.2, y: fy + (Math.random() - 0.5) * 2.2, z: 0.5,
              vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6, vz: 3.8 + Math.random() * 2.5,
              size: 0.48 + Math.random() * 0.35, life: 0.45, maxLife: 0.45,
            });
          }
          forEachSectorBuilding(this.world.city, fx - 3.2, fx + 3.2, fy - 3.2, fy + 3.2, (bldg) => {
            if (!this.world.buildingIntersectsSphere(bldg, fx, fy, 3.0, 3.2)) return;
            this.world.ensureFractured(bldg);
            for (let k = 0; k < bldg.blocks.length; k++) {
              const b = bldg.blocks[k];
              if (!b.alive) continue;
              if (Math.hypot(b.x - fx, b.y - fy) < 2.8 && b.z < 10) {
                b.burn = Math.max(b.burn, 4.0);
                b.hp -= 55;
                if (b.hp <= 0) this.world.destroyBlock(b, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 3, 2.2, false);
              }
            }
            bldg.dirty = true;
          });
        }
      }
      if (n.age >= n.duration) this.napalms.splice(i, 1);
    }

    // 18. TIME BOMBS — physical 3D cube-bombs WITH GRAVITY (falls if roof beneath breaks!)
    for (let i = this.timebombs.length - 1; i >= 0; i--) {
      const tb = this.timebombs[i];
      tb.age += dt;
      const supZ = this.findSupportZ(tb.x, tb.y, tb.z + 0.7);
      if (tb.z > supZ + 0.06 || tb.vz > 0) {
        tb.vz -= 28 * dt;
        tb.z += tb.vz * dt;
        if (tb.z <= supZ + 0.04) {
          tb.z = supZ + 0.04;
          if (Math.abs(tb.vz) > 6) {
            tb.vz = Math.abs(tb.vz) * 0.25;
            if (this.audio) this.audio.playClack(0.5);
          } else {
            tb.vz = 0;
            tb.grounded = true;
          }
        }
      }
      const rem = Math.ceil(tb.fuse - tb.age);
      if (rem < tb.lastBeep && rem > 0) {
        tb.lastBeep = rem;
        if (this.audio) this.audio.playBeep(700 + (3 - rem) * 180);
      }
      if (tb.age >= tb.fuse) {
        this.world.flash = 0.65;
        this.world.explode(tb.x, tb.y, tb.z + 0.6, 9.4, 680, {
          ignite: true, shrapnel: true, ejectSpeed: 16, shockScale: 2.2, shockWidth: 3.6,
        });
        this.shoveDynamics(tb.x, tb.y, tb.z, 13.0, 0, 0, 10.0, 15.0);
        this.camera.addShake(9.5);
        this.timebombs.splice(i, 1);
      }
    }

    // 19. CRUSH WELLS (4x downward hyper-gravity pancake!)
    for (let i = this.gravwells.length - 1; i >= 0; i--) {
      const gw = this.gravwells[i];
      gw.age += dt;
      gw.tick += dt;
      if (gw.tick >= 0.08) {
        gw.tick = 0;
        forEachSectorBuilding(this.world.city, gw.x - gw.r, gw.x + gw.r, gw.y - gw.r, gw.y + gw.r, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, gw.x, gw.y, 4, gw.r)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - gw.x, b.y - gw.y) <= gw.r) {
              b.hp -= (b.gz <= 2 ? 155 : 60);
              hitAny = true;
              if (b.hp <= 0) this.world.destroyBlock(b, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.5, -16, false);
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot((ch._comX ?? ch.x) - gw.x, (ch._comY ?? ch.y) - gw.y) <= gw.r * 1.2) {
            ch.resting = false;
            ch.vz = Math.min(ch.vz, -26);
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - gw.x, d.y - gw.y) <= gw.r) d.vz -= 22 * 0.08;
        }
      }
      if (gw.age >= gw.duration) this.gravwells.splice(i, 1);
    }

    // 20. WIND CANNONS — 3D vortex gust shoving walls, chunks, rubble & cars!
    for (let i = this.windcannons.length - 1; i >= 0; i--) {
      const wc = this.windcannons[i];
      wc.age += dt;
      wc.x += wc.nx * wc.speed * dt;
      wc.y += wc.ny * wc.speed * dt;
      const r = 5.5;
      forEachSectorBuilding(this.world.city, wc.x - r, wc.x + r, wc.y - r, wc.y + r, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, wc.x, wc.y, 5, r)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          if (Math.hypot(b.x - wc.x, b.y - wc.y) < r) {
            b.hp -= wc.speed * 14 * dt;
            hitAny = true;
            if (b.hp <= 0) this.world.destroyBlock(b, wc.nx * clamp(wc.speed * 0.42, 8, 22), wc.ny * clamp(wc.speed * 0.42, 8, 22), 3.5, false);
          }
        }
        if (hitAny) {
          bldg.swayVelX += wc.nx * 2.8; bldg.swayVelY += wc.ny * 2.8;
          bldg.dirty = true;
        }
      });
      this.shoveDynamics(wc.x, wc.y, 3.0, r * 1.4, wc.nx * wc.speed * 0.45, wc.ny * wc.speed * 0.45, 5.0, 2.0);
      for (let k = 0; k < this.world.debris.length; k++) {
        const d = this.world.debris[k];
        if (Math.hypot(d.x - wc.x, d.y - wc.y) < r * 1.5) {
          d.vx = clamp(d.vx + wc.nx * wc.speed * 1.3 * dt, -26, 26);
          d.vy = clamp(d.vy + wc.ny * wc.speed * 1.3 * dt, -26, 26);
          d.vz += 5.5 * dt;
        }
      }
      if (wc.age >= wc.duration) this.windcannons.splice(i, 1);
    }

    // 21. PLASMA WHIPS — progressive sweeping lash along curve!
    for (let i = this.whips.length - 1; i >= 0; i--) {
      const w = this.whips[i];
      w.age += dt;
      const prog = clamp(w.age / 0.24, 0, 1);
      const stepNow = Math.floor(prog * 10);
      const px = -w.ny, py = w.nx;
      while (w.lastStep < stepNow) {
        w.lastStep++;
        const u = w.lastStep / 10;
        const arc = Math.sin(u * Math.PI) * 3.8;
        const wx = w.x0 + w.nx * w.len * u + px * arc;
        const wy = w.y0 + w.ny * w.len * u + py * arc;
        this.world.explode(wx, wy, w.z0, 2.4, 340 * w.power * 0.7, { fireball: false, color: 'vermilion', ejectSpeed: 11, silent: true });
        this.shoveDynamics(wx, wy, w.z0, 3.8, px * 8 * w.power, py * 8 * w.power, 3.5, 3.0);
        this.world.spawnSparks(wx, wy, w.z0, 3, 12);
      }
      if (w.age >= w.duration) this.whips.splice(i, 1);
    }

    // 22. CHAIN MINES — physical 3D octagonal mines falling with gravity & domino-detonating!
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const mn = this.mines[i];
      mn.age += dt;
      const supZ = this.findSupportZ(mn.x, mn.y, mn.z + 0.6);
      if (mn.z > supZ + 0.05 || mn.vz > 0) {
        mn.vz -= 28 * dt;
        mn.z += mn.vz * dt;
        if (mn.z <= supZ + 0.03) {
          mn.z = supZ + 0.03;
          mn.vz = Math.abs(mn.vz) > 5 ? Math.abs(mn.vz) * 0.22 : 0;
          mn.grounded = true;
        }
      }
      if (mn.age >= mn.fuse) {
        this.world.explode(mn.x, mn.y, mn.z + 0.4, 3.6, 380, { ejectSpeed: 11.5 });
        this.shoveDynamics(mn.x, mn.y, mn.z, 5.5, 0, 0, 7.0, 8.0);
        this.camera.addShake(2.8);
        this.mines.splice(i, 1);
      }
    }

    // 23. DRILL SWARM DRONES — 3D banking drones homing onto LIVE building bases with collision!
    for (let i = this.swarms.length - 1; i >= 0; i--) {
      const dr = this.swarms[i];
      dr.age += dt;
      dr.tick += dt;
      dr.spin += dt * 28;
      let target = null, bestD = 28;
      forEachSectorBuilding(this.world.city, dr.x - 26, dr.x + 26, dr.y - 26, dr.y + 26, (b) => {
        if (b.blueprint && b.blueprint.kind === 'tree') return;
        const live = this.world.getLiveBuildingTop(b);
        if (!live) return;
        const d = Math.hypot(live.x - dr.x, live.y - dr.y);
        if (d < bestD) { bestD = d; target = live; }
      });
      const desiredZ = target ? 1.4 : 3.2;
      if (target && bestD > 0.3) {
        dr.vx += ((target.x - dr.x) / bestD) * 40 * dt;
        dr.vy += ((target.y - dr.y) / bestD) * 40 * dt;
      }
      dr.vz += (desiredZ - dr.z) * 14 * dt;
      dr.vz *= Math.pow(0.5, dt * 4);
      const sp = Math.hypot(dr.vx, dr.vy);
      if (sp > 19) { dr.vx = (dr.vx / sp) * 19; dr.vy = (dr.vy / sp) * 19; }
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;
      dr.z = Math.max(0.6, dr.z + dr.vz * dt);
      dr.yaw = Math.atan2(dr.vy, dr.vx);

      const col = this.collideSphereWorld(dr.x, dr.y, dr.z, 0.85);
      if (col && dr.tick >= 0.08) {
        dr.tick = 0;
        this.world.explode(dr.x, dr.y, dr.z, 2.2, 260, { fireball: false, ejectSpeed: 8, silent: true });
        this.world.spawnSparks(dr.x, dr.y, dr.z, 4, 10);
        // Rebound slightly off wall to bore again
        dr.vx = dr.vx * 0.4 + col.nx * 7;
        dr.vy = dr.vy * 0.4 + col.ny * 7;
      }
      if (dr.age >= dr.duration) {
        this.world.explode(dr.x, dr.y, dr.z, 2.6, 280, { ejectSpeed: 9, silent: true });
        this.swarms.splice(i, 1);
      }
    }

    // 24. TESLA TRIANGLE PYLONS — heavy 3D steel pylons dropping with gravity + high-voltage arcs!
    for (let i = this.pylons.length - 1; i >= 0; i--) {
      const py = this.pylons[i];
      py.age += dt;
      let allGrounded = true;
      for (let k = 0; k < py.pts.length; k++) {
        const pt = py.pts[k];
        const supZ = this.findSupportZ(pt.x, pt.y, pt.z + 0.8);
        if (pt.z > supZ + 0.06 || pt.vz > 0) {
          pt.vz -= 34 * dt;
          pt.z += pt.vz * dt;
          if (pt.z <= supZ + 0.04) {
            pt.z = supZ + 0.04;
            if (!pt.grounded) {
              pt.grounded = true;
              this.world.spawnDust(pt.x, pt.y, pt.z + 0.2, 4, 3.0);
              if (this.audio) this.audio.playImpact(0.7);
            }
            pt.vz = 0;
          } else {
            allGrounded = false;
          }
        }
      }
      if (allGrounded) {
        py.tick += dt;
        if (py.tick >= 0.2) {
          py.tick = 0;
          for (let k = 0; k < 3; k++) {
            const pA = py.pts[k], pB = py.pts[(k + 1) % 3];
            const geo = this.weapons._buildLightningPolyline(pA.x, pA.y, pA.z + 4.2, pB.x, pB.y, pB.z + 4.2, 7, 1.0, 0);
            this.world.electricArcs.push({
              x0: pA.x, y0: pA.y, z0: pA.z + 4.2, x1: pB.x, y1: pB.y, z1: pB.z + 4.2,
              pts: geo.pts, branches: [], isPrimary: false, age: 0, duration: 0.22, color: 'cyan',
            });
          }
          // Strike a real live block inside the triangle if any exists!
          let struck = false;
          forEachSectorBuilding(this.world.city, py.cx - py.r, py.cx + py.r, py.cy - py.r, py.cy + py.r, (b) => {
            if (struck) return;
            const live = this.world.getLiveBuildingTop(b);
            if (live && Math.hypot(live.x - py.cx, live.y - py.cy) < py.r * 0.9) {
              struck = true;
              this.world.explode(live.x, live.y, Math.min(live.z, 4.0), 3.4, 280, {
                fireball: false, color: 'cyan', ejectSpeed: 9, noCrater: true, silent: true,
              });
            }
          });
          if (this.audio && Math.random() < 0.4) this.audio.playLightning();
        }
      }
      if (py.age >= py.duration) this.pylons.splice(i, 1);
    }

    // 25. WRECKING TRAINS — 4-car articulated 3D steel train with mass momentum, car/chunk plowing & island-edge gravity!
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const tr = this.trains[i];
      tr.age += dt;
      const offIsland = Math.abs(tr.x) > WORLD_HALF || Math.abs(tr.y) > WORLD_HALF;
      if (offIsland) {
        tr.vz -= 28 * dt;
      } else {
        tr.z = Math.max(0.05, tr.z);
        tr.vz = 0;
      }
      tr.x += tr.vx * dt;
      tr.y += tr.vy * dt;
      tr.z += tr.vz * dt;
      const spd = Math.hypot(tr.vx, tr.vy);
      const ke = (spd * spd) / (24 * 24);

      // Update articulated 4-car follow chain with smooth spacing
      tr.cars[0].x = tr.x;
      tr.cars[0].y = tr.y;
      tr.cars[0].z = tr.z;
      tr.cars[0].yaw = tr.yaw;
      for (let c = 1; c < tr.cars.length; c++) {
        const prev = tr.cars[c - 1];
        const cur = tr.cars[c];
        const dx = prev.x - cur.x;
        const dy = prev.y - cur.y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        const spacing = 3.75;
        if (d > spacing) {
          cur.x = prev.x - (dx / d) * spacing;
          cur.y = prev.y - (dy / d) * spacing;
        }
        cur.yaw = Math.atan2(dy, dx);
        const carOff = Math.abs(cur.x) > WORLD_HALF || Math.abs(cur.y) > WORLD_HALF;
        if (carOff) {
          cur.vz -= 28 * dt;
          cur.z += cur.vz * dt;
        } else {
          cur.z = 0.05;
          cur.vz = 0;
        }
      }

      // Locomotive & front cars plow through buildings, chunks, rubble & cars!
      if (!offIsland && spd > 3.5) {
        forEachSectorBuilding(this.world.city, tr.x - 4.5, tr.x + 4.5, tr.y - 4.5, tr.y + 4.5, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, tr.x, tr.y, 2.0, 3.2)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - tr.x, b.y - tr.y) < 2.65 && b.z < 4.2) {
              b.hp -= ke * 520 * (dt * 34);
              hitAny = true;
              if (b.hp <= 0) {
                const side = ((b.x - tr.x) * -tr.ny + (b.y - tr.y) * tr.nx) >= 0 ? 1 : -1;
                this.world.destroyBlock(
                  b,
                  tr.nx * clamp(spd * 0.35, 5, 16) - tr.ny * side * 5.5,
                  tr.ny * clamp(spd * 0.35, 5, 16) + tr.nx * side * 5.5,
                  3.5,
                  spd > 28
                );
                tr.vx *= 0.992; tr.vy *= 0.992;
              }
            }
          }
          if (hitAny) {
            bldg.dirty = true;
            this.world.spawnSparks(tr.x + tr.nx * 1.4, tr.y + tr.ny * 1.4, 1.5, 2, 10);
          }
        });
        this.shoveDynamics(tr.x, tr.y, 1.5, 4.2, tr.vx * 0.55, tr.vy * 0.55, 6.5, 6.0);
      }

      if (tr.age >= tr.maxAge || spd < 3.5 || tr.z < -25 || Math.hypot(tr.x, tr.y) > WORLD_HALF + 45) {
        this.trains.splice(i, 1);
      }
    }

    // 26. SOLAR CRUCIBLE BEAMS
    for (let i = this.sunbeams.length - 1; i >= 0; i--) {
      const sb = this.sunbeams[i];
      sb.age += dt;
      sb.r = 1.2 + (sb.maxR - 1.2) * clamp(sb.age / 1.4, 0, 1);
      sb.tick += dt;
      if (sb.tick >= 0.06) {
        sb.tick = 0;
        forEachSectorBuilding(this.world.city, sb.x - sb.r - 1, sb.x + sb.r + 1, sb.y - sb.r - 1, sb.y + sb.r + 1, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, sb.x, sb.y, 8, sb.r + 2)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.hypot(b.x - sb.x, b.y - sb.y) <= sb.r) {
              b.hp -= 195;
              b.scorch = clamp(b.scorch + 0.35, 0, 1);
              hitAny = true;
              if (b.hp <= 0) this.world.destroyBlock(b, (b.x - sb.x) * 2.5, (b.y - sb.y) * 2.5, 2.2, true);
            }
          }
          if (hitAny) bldg.dirty = true;
        });
      }
      if (sb.age >= sb.duration) this.sunbeams.splice(i, 1);
    }

    // 27. CHAOS DICE — giant 3D tumbling architectural die with gravity, bounces, then triggers 3 wild weapons!
    for (let i = this.chaosDice.length - 1; i >= 0; i--) {
      const cd = this.chaosDice[i];
      cd.age += dt;
      cd.vz -= 28 * dt;
      cd.x += cd.vx * dt;
      cd.y += cd.vy * dt;
      cd.z += cd.vz * dt;
      cd.rx += cd.vrx * dt;
      cd.ry += cd.vry * dt;
      cd.rz += cd.vrz * dt;

      const supZ = this.findSupportZ(cd.x, cd.y, cd.z + 1.4);
      if (cd.z <= supZ + 1.35) {
        cd.z = supZ + 1.35;
        cd.bounces++;
        if (cd.bounces === 1) {
          cd.vz = Math.max(7.5, Math.abs(cd.vz) * 0.45);
          cd.vx *= 0.65; cd.vy *= 0.65;
          this.world.spawnDust(cd.x, cd.y, supZ + 0.2, 5, 3.8);
          if (this.audio) this.audio.playImpact(1.1);
        } else {
          // Burst open into 3 chaotic weapons around the landing zone!
          this.world.shockwaves.push({ x: cd.x, y: cd.y, z: supZ + 0.3, r: 0.5, maxR: 9.0, speed: 26, alpha: 0.9, color: 'ink', width: 2.4 });
          const pool = ['anvil', 'geyser', 'cluster', 'acid', 'spirobeam', 'repulsor', 'glasswave', 'gravwell', 'swarm', 'pylons', 'sunbeam', 'magnet'];
          for (let c = 0; c < 3; c++) {
            const pick = pool[Math.floor(Math.random() * pool.length)];
            this.firePoint(pick, {
              x: cd.x + (Math.random() - 0.5) * 9,
              y: cd.y + (Math.random() - 0.5) * 9,
              z: supZ + 0.5,
            }, cd.holdTime);
          }
          this.chaosDice.splice(i, 1);
        }
      }
    }
  }

  // ---- PASS 1: GROUND DECALS & CAST SHADOWS (UNDER BUILDINGS) ----

  drawGround(ctx, camera, theme, renderer) {
    ctx.save();
    // Cast shadows for all airborne/standing 3D experimental bodies
    for (const p of this.pinballs) drawGroundShadow(ctx, camera, p.x, p.y, p.r * 1.05, p.r * 1.05, theme, p.z);
    for (const bm of this.boomerangs) drawGroundShadow(ctx, camera, bm.x, bm.y, 1.9, 1.9, theme, bm.z);
    for (const j of this.javelins) drawGroundShadow(ctx, camera, j.x, j.y, 1.8, 0.7, theme, j.z, 0.75);
    for (const a of this.anvils) {
      const fade = a.landed ? clamp(1 - a.fadeAge / 2.4, 0, 1) : 1;
      drawGroundShadow(ctx, camera, a.x, a.y, a.w * 0.58, a.d * 0.58, theme, a.z, fade);
    }
    for (const cc of this.clusterCanisters) drawGroundShadow(ctx, camera, cc.x, cc.y, 1.1, 1.1, theme, cc.z);
    for (const c of this.clusters) drawGroundShadow(ctx, camera, c.x, c.y, 0.75, 0.75, theme, c.z);
    for (const ac of this.acidCanisters) drawGroundShadow(ctx, camera, ac.x, ac.y, 1.0, 1.0, theme, ac.z);
    for (const b of this.bouncers) drawGroundShadow(ctx, camera, b.x, b.y, b.r * 1.1, b.r * 1.1, theme, b.z);
    for (const tb of this.timebombs) drawGroundShadow(ctx, camera, tb.x, tb.y, 1.1, 1.1, theme, tb.z);
    for (const m of this.magnets) drawGroundShadow(ctx, camera, m.x, m.y, 1.5, 1.5, theme, m.z);
    for (const s of this.spiros) drawGroundShadow(ctx, camera, s.x, s.y, 1.3, 1.3, theme, s.z);
    for (const dr of this.swarms) drawGroundShadow(ctx, camera, dr.x, dr.y, 0.85, 0.85, theme, dr.z);
    for (const cd of this.chaosDice) drawGroundShadow(ctx, camera, cd.x, cd.y, 1.8, 1.8, theme, cd.z);
    for (const tr of this.trains) {
      for (const car of tr.cars) drawGroundShadow(ctx, camera, car.x, car.y, 1.9, 1.35, theme, Math.max(0, car.z));
    }

    // Acid ground corrosion pools (cleanly under buildings!)
    for (const a of this.acids) {
      const fade = a.age > a.duration - 1 ? clamp(a.duration - a.age, 0, 1) : clamp(a.age * 3, 0, 1);
      ctx.globalAlpha = fade * 0.24;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const ang = (s / 24) * Math.PI * 2;
        camera.proj(a.x + Math.cos(ang) * a.r, a.y + Math.sin(ang) * a.r, 0.08);
        if (s === 0) ctx.moveTo(camera.px, camera.py); else ctx.lineTo(camera.px, camera.py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fade * 0.68;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // Crush Well ground compression perimeter
    for (const gw of this.gravwells) {
      const fade = clamp(1 - gw.age / gw.duration, 0, 1);
      ctx.globalAlpha = fade * 0.7;
      ctx.strokeStyle = theme.violet;
      ctx.lineWidth = 1.8;
      renderer._strokeIsoCircle(ctx, camera, gw.x, gw.y, 0.08, gw.r, 28);
    }

    // Time Bomb ground blast radius warning ring
    for (const tb of this.timebombs) {
      ctx.globalAlpha = 0.65;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      renderer._strokeIsoCircle(ctx, camera, tb.x, tb.y, 0.08, 9.0 * (0.35 + 0.65 * (tb.age / tb.fuse)), 28);
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  // ---- PASS 2: 3D PAINTER'S DEPTH QUEUE (PROPERLY OCCLUDED BEHIND/IN FRONT OF BUILDINGS!) ----

  collectDrawables(pushDraw, camera) {
    // 1. Vacuum 3D bricks & hovering 3D nozzle
    for (let i = 0; i < this.vacuum.bricks.length; i++) {
      const br = this.vacuum.bricks[i];
      pushDraw('exp', camera.depth(br.x, br.y, br.z) + 0.45, br, 0, 0, 0, 'vacBrick');
    }
    if (this.vacuum.active) {
      pushDraw('exp', camera.depth(this.vacuum.x, this.vacuum.y, this.vacuum.z + 2.6) + 4.5, this.vacuum, 0, 0, 0, 'vacNozzle');
    }
    // 2. Pinballs
    for (const p of this.pinballs) pushDraw('exp', camera.depth(p.x, p.y, p.z) + 0.3, p, 0, 0, 0, 'pinball');
    // 3. Saw Boomerangs
    for (const bm of this.boomerangs) pushDraw('exp', camera.depth(bm.x, bm.y, bm.z) + 0.3, bm, 0, 0, 0, 'boomerang');
    // 4. Hyper-Javelins & Frost Lances
    for (const j of this.javelins) pushDraw('exp', camera.depth(j.x, j.y, j.z) + 0.35, j, 0, 0, 0, 'javelin');
    // 5. Domino Force-Plates
    for (const dp of this.dominoPlates) pushDraw('exp', camera.depth(dp.x, dp.y, dp.z) + 0.35, dp, 0, 0, 0, 'domino');
    // 6. Sky Anvils
    for (const a of this.anvils) pushDraw('exp', camera.depth(a.x, a.y, a.z + a.h * 0.5) + 0.4, a, 0, 0, 0, 'anvil');
    // 7. Cluster canisters & 3D tumbling bomblets
    for (const cc of this.clusterCanisters) pushDraw('exp', camera.depth(cc.x, cc.y, cc.z) + 0.3, cc, 0, 0, 0, 'clusterCan');
    for (const c of this.clusters) pushDraw('exp', camera.depth(c.x, c.y, c.z) + 0.3, c, 0, 0, 0, 'cluster');
    // 8. Acid canisters
    for (const ac of this.acidCanisters) pushDraw('exp', camera.depth(ac.x, ac.y, ac.z) + 0.3, ac, 0, 0, 0, 'acidCan');
    // 9. Spiral Laser 3D emitter pylons
    for (const s of this.spiros) pushDraw('exp', camera.depth(s.x, s.y, s.z + 1.0) + 0.3, s, 0, 0, 0, 'spiro');
    // 10. Magnet 3D cores
    for (const m of this.magnets) pushDraw('exp', camera.depth(m.x, m.y, m.z + 1.2) + 0.35, m, 0, 0, 0, 'magnet');
    // 11. Sandworm 3D burrowing segments
    for (const m of this.moles) {
      for (let k = 0; k < m.segs.length; k++) {
        const sg = m.segs[k];
        pushDraw('exp', camera.depth(sg.x, sg.y, sg.z) + 0.25, { sg, isHead: k === m.segs.length - 1, idx: k, total: m.segs.length }, 0, 0, 0, 'moleSeg');
      }
    }
    // 12. Bouncy Bombs
    for (const b of this.bouncers) pushDraw('exp', camera.depth(b.x, b.y, b.z) + 0.35, b, 0, 0, 0, 'bouncer');
    // 13. Guillotine 3D steel blades
    for (const g of this.guillotines) pushDraw('exp', camera.depth(g.cx, g.cy, g.z + 2.5) + 0.4, g, 0, 0, 0, 'guillotine');
    // 14. Napalm canisters
    for (const ns of this.napalmShells) pushDraw('exp', camera.depth(ns.x, ns.y, ns.z) + 0.3, ns, 0, 0, 0, 'napalmShell');
    // 15. Time Bombs
    for (const tb of this.timebombs) pushDraw('exp', camera.depth(tb.x, tb.y, tb.z + 0.9) + 0.35, tb, 0, 0, 0, 'timebomb');
    // 16. Chain Mines
    for (const mn of this.mines) pushDraw('exp', camera.depth(mn.x, mn.y, mn.z + 0.35) + 0.25, mn, 0, 0, 0, 'mine');
    // 17. Drill Swarm 3D drones
    for (const dr of this.swarms) pushDraw('exp', camera.depth(dr.x, dr.y, dr.z) + 0.35, dr, 0, 0, 0, 'drone');
    // 18. Tesla Triangle 3D Pylon towers
    for (const py of this.pylons) {
      for (let k = 0; k < py.pts.length; k++) {
        const pt = py.pts[k];
        pushDraw('exp', camera.depth(pt.x, pt.y, pt.z + 2.0) + 0.35, pt, 0, 0, 0, 'pylon');
      }
    }
    // 19. Wrecking Train 3D articulated cars (depth-sorted individually!)
    for (const tr of this.trains) {
      for (let c = 0; c < tr.cars.length; c++) {
        const car = tr.cars[c];
        pushDraw('exp', camera.depth(car.x, car.y, car.z + 1.2) + 0.38, { car, isLoco: c === 0 }, 0, 0, 0, 'trainCar');
      }
    }
    // 20. Chaos Dice 3D tumbling die!
    for (const cd of this.chaosDice) pushDraw('exp', camera.depth(cd.x, cd.y, cd.z) + 0.4, cd, 0, 0, 0, 'chaosDie');
  }

  draw3DItem(ctx, obj, kind, camera, vd, theme, lineScale, renderer) {
    const isLight = renderer.themeName === 'light';
    const steelTop = isLight ? '#d7dbe0' : '#4a5568';
    const steelLeft = isLight ? '#aeb5be' : '#333b48';
    const steelRight = isLight ? '#7e8794' : '#202630';
    const darkTop = isLight ? '#3a3f4a' : '#d1d5db';
    const darkLeft = isLight ? '#282c34' : '#9ca3af';
    const darkRight = isLight ? '#1a1d24' : '#6b7280';

    if (kind === 'vacBrick') {
      const br = obj;
      const scale = clamp(1 - (br.age / br.life) * 0.55, 0.35, 1);
      const mat = MATERIALS[br.material] || MATERIALS.concrete;
      const pal = isLight ? mat.light : mat.dark;
      drawIsoCube3D(ctx, camera, vd, br.x, br.y, br.z, br.w * scale, br.d * scale, br.h * scale, br.rx, br.ry, br.rz, pal, theme.ink, 1.0 * lineScale);
      return;
    }

    if (kind === 'vacNozzle') {
      const v = obj;
      // Sculpted 3D tapered vacuum funnel cone!
      drawIsoCylinder3D(ctx, camera, v.x, v.y, v.z + 1.8, v.z + 4.0, 1.75, 0.72, darkLeft, darkRight, theme.vermilion, theme.ink, 0.96);
      return;
    }

    if (kind === 'pinball') {
      const p = obj;
      if (p.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = theme.inkSoft;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < p.trail.length; k++) {
          const pt = camera.project(p.trail[k].x, p.trail[k].y, p.trail[k].z);
          if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      drawIsoSphere3D(ctx, camera, p.x, p.y, p.z, p.r, isLight ? '#f4f4f6' : '#d1d5db', isLight ? 'rgba(22,23,26,0.18)' : 'rgba(0,0,0,0.35)', theme.vermilion, p.roll, Math.atan2(p.vy, p.vx), theme.ink);
      return;
    }

    if (kind === 'boomerang') {
      const bm = obj;
      if (bm.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = theme.vermilion;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        for (let k = 0; k < bm.trail.length; k++) {
          const pt = camera.project(bm.trail[k].x, bm.trail[k].y, bm.trail[k].z);
          if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      // Extruded 3D spinning saw disc with dark underside thickness + metallic top + rotating teeth!
      drawIsoCylinder3D(ctx, camera, bm.x, bm.y, bm.z - 0.16, bm.z + 0.16, 1.9, 1.9, darkLeft, darkRight, steelTop, theme.ink, 0.96);
      const pt = camera.project(bm.x, bm.y, bm.z + 0.16);
      const rPx = 1.9 * camera.zoom * 0.62;
      ctx.save();
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.7;
      for (let t = 0; t < 4; t++) {
        const a = bm.spin + (t * Math.PI) * 0.5;
        ctx.beginPath();
        ctx.moveTo(pt.x + Math.cos(a) * rPx * 0.35, pt.y + Math.sin(a) * rPx * 0.16);
        ctx.lineTo(pt.x + Math.cos(a) * rPx * 0.96, pt.y + Math.sin(a) * rPx * 0.42);
        ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (kind === 'javelin') {
      const j = obj;
      const isFrost = j.kind === 'frostlance';
      const fade = j.stuck ? clamp(1 - j.stuckAge / 2.0, 0, 1) : 1;
      const len = 6.2;
      const cosP = Math.cos(j.pitch);
      const sinP = Math.sin(j.pitch);
      const tx = j.x - j.nx * len * cosP;
      const ty = j.y - j.ny * len * cosP;
      const tz = Math.max(0.05, j.z - len * sinP);
      const pHead = camera.project(j.x, j.y, j.z);
      const pTail = camera.project(tx, ty, tz);
      const ang = Math.atan2(pHead.y - pTail.y, pHead.x - pTail.x);

      ctx.save();
      ctx.globalAlpha = fade;
      // Thick dark architectural shaft + bright core + 3D spearhead + tail fins
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 4.6;
      ctx.beginPath(); ctx.moveTo(pTail.x, pTail.y); ctx.lineTo(pHead.x, pHead.y); ctx.stroke();
      ctx.strokeStyle = isFrost ? theme.iceTint : steelTop;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Arrowhead polygon
      ctx.fillStyle = isFrost ? theme.ice : theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(pHead.x + Math.cos(ang) * 7, pHead.y + Math.sin(ang) * 7);
      ctx.lineTo(pHead.x - Math.cos(ang - 0.48) * 9, pHead.y - Math.sin(ang - 0.48) * 9);
      ctx.lineTo(pHead.x - Math.cos(ang + 0.48) * 9, pHead.y - Math.sin(ang + 0.48) * 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    if (kind === 'domino') {
      const dp = obj;
      const fade = clamp(1 - dp.age / dp.duration, 0, 1);
      ctx.save();
      ctx.globalAlpha = fade * 0.85;
      drawIsoPrism(ctx, camera, vd, dp.x, dp.y, 0.3, 0.75, 4.4, 4.4, Math.atan2(dp.ny, dp.nx), theme.vermilion, steelTop, steelLeft, theme.ink, 1.45);
      ctx.restore();
      return;
    }

    if (kind === 'anvil') {
      const a = obj;
      const fade = a.landed ? clamp(1 - a.fadeAge / 2.4, 0, 1) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      // Heavy stepped 3D architectural anvil: wide base plinth + tapered waist + heavy chamfered top block!
      drawIsoPrism(ctx, camera, vd, a.x, a.y, a.z, a.w, a.d, a.h * 0.28, a.yaw, darkTop, darkLeft, darkRight, theme.ink, 1.5);
      drawIsoPrism(ctx, camera, vd, a.x, a.y, a.z + a.h * 0.28, a.w * 0.7, a.d * 0.7, a.h * 0.34, a.yaw, darkLeft, darkLeft, darkRight, theme.ink, 1.4);
      drawIsoPrism(ctx, camera, vd, a.x, a.y, a.z + a.h * 0.62, a.w * 1.06, a.d * 0.88, a.h * 0.38, a.yaw, steelTop, darkTop, darkLeft, theme.ink, 1.6);
      ctx.restore();
      return;
    }

    if (kind === 'clusterCan' || kind === 'acidCan') {
      const c = obj;
      const pal = kind === 'acidCan'
        ? { top: '#86efac', left: '#4ade80', right: '#16a34a' }
        : { top: theme.vermilion, left: darkTop, right: darkLeft };
      drawIsoCube3D(ctx, camera, vd, c.x, c.y, c.z, 1.15, 1.15, 1.55, c.rx, c.ry, c.rz, pal, theme.ink, 1.3);
      return;
    }

    if (kind === 'cluster') {
      const c = obj;
      const pal = { top: theme.vermilion, left: darkTop, right: darkLeft };
      drawIsoCube3D(ctx, camera, vd, c.x, c.y, c.z, 0.88, 0.88, 0.88, c.rx, c.ry, c.rz, pal, theme.ink, 1.25);
      return;
    }

    if (kind === 'spiro') {
      const s = obj;
      drawIsoPrism(ctx, camera, vd, s.x, s.y, s.z, 1.6, 1.6, 1.1, s.angle, theme.vermilion, steelTop, steelRight, theme.ink, 1.4);
      return;
    }

    if (kind === 'magnet') {
      const m = obj;
      drawIsoPrism(ctx, camera, vd, m.x, m.y, m.z, 2.0, 2.0, 1.8, m.spin * 0.5, theme.ice, darkTop, darkRight, theme.ink, 1.5);
      drawIsoPrism(ctx, camera, vd, m.x, m.y, m.z + 1.8, 1.2, 1.2, 0.6, m.spin * 0.5, '#ffffff', theme.ice, steelRight, theme.ink, 1.25);
      return;
    }

    if (kind === 'moleSeg') {
      const { sg, isHead, idx, total } = obj;
      const scale = isHead ? 1.0 : 0.65 + (idx / total) * 0.35;
      drawIsoPrism(
        ctx, camera, vd, sg.x, sg.y, Math.max(0.02, sg.z - 0.6),
        1.75 * scale, 1.65 * scale, 1.35 * scale, sg.yaw,
        isHead ? theme.vermilion : steelTop,
        isHead ? darkTop : steelLeft,
        darkRight,
        theme.ink, 1.35
      );
      return;
    }

    if (kind === 'bouncer') {
      const b = obj;
      if (b.trail.length > 1) {
        ctx.save();
        ctx.strokeStyle = theme.vermilion;
        ctx.globalAlpha = 0.45;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        for (let k = 0; k < b.trail.length; k++) {
          const pt = camera.project(b.trail[k].x, b.trail[k].y, b.trail[k].z);
          if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
        ctx.restore();
      }
      drawIsoSphere3D(ctx, camera, b.x, b.y, b.z, b.r, darkTop, 'rgba(0,0,0,0.34)', theme.vermilion, b.roll, Math.atan2(b.vy, b.vx), theme.ink);
      return;
    }

    if (kind === 'guillotine') {
      const g = obj;
      const fade = g.landed ? clamp(1 - g.fadeAge / 1.35, 0, 1) : 1;
      ctx.save();
      ctx.globalAlpha = fade;
      // True 3D architectural heavy steel guillotine blade prism + vermilion cutting edge!
      drawIsoPrism(ctx, camera, vd, g.cx, g.cy, g.z + 0.5, g.len, 0.52, 4.8, g.yaw, steelTop, isLight ? '#f4f4f6' : '#cbd5e1', steelRight, theme.ink, 1.55);
      drawIsoPrism(ctx, camera, vd, g.cx, g.cy, g.z, g.len, 0.34, 0.52, g.yaw, theme.vermilion, theme.vermilion, darkLeft, theme.ink, 1.3);
      ctx.restore();
      return;
    }

    if (kind === 'napalmShell') {
      const ns = obj;
      drawIsoPrism(ctx, camera, vd, ns.x, ns.y, ns.z, 0.85, 0.85, 1.3, 0, theme.amber, theme.vermilion, darkRight, theme.ink, 1.25);
      return;
    }

    if (kind === 'timebomb') {
      const tb = obj;
      const pulse = Math.sin(tb.age * 16) > 0;
      drawIsoPrism(ctx, camera, vd, tb.x, tb.y, tb.z, 1.5, 1.5, 1.45, tb.yaw, pulse ? theme.vermilion : darkTop, darkLeft, darkRight, theme.ink, 1.5);
      return;
    }

    if (kind === 'mine') {
      const mn = obj;
      drawIsoPrism(ctx, camera, vd, mn.x, mn.y, mn.z, 1.15, 1.15, 0.42, 0.4, darkTop, darkLeft, darkRight, theme.ink, 1.25);
      drawIsoPrism(ctx, camera, vd, mn.x, mn.y, mn.z + 0.42, 0.48, 0.48, 0.22, 0.4, theme.vermilion, theme.vermilion, darkRight, theme.ink, 1.0);
      return;
    }

    if (kind === 'drone') {
      const dr = obj;
      // Crisp 3D hovering architectural drill-drone body + vermilion nose cone!
      drawIsoPrism(ctx, camera, vd, dr.x, dr.y, dr.z - 0.45, 1.3, 0.95, 0.72, dr.yaw, steelTop, darkTop, darkRight, theme.ink, 1.3);
      const nx = Math.cos(dr.yaw), ny = Math.sin(dr.yaw);
      drawIsoPrism(ctx, camera, vd, dr.x + nx * 0.78, dr.y + ny * 0.78, dr.z - 0.3, 0.55, 0.45, 0.45, dr.yaw, theme.vermilion, theme.vermilion, darkLeft, theme.ink, 1.1);
      return;
    }

    if (kind === 'pylon') {
      const pt = obj;
      // Heavy 3D architectural Tesla steel pylon plinth + tapered tower + glowing cyan insulator cap!
      drawIsoPrism(ctx, camera, vd, pt.x, pt.y, pt.z, 1.5, 1.5, 0.7, 0, darkTop, darkLeft, darkRight, theme.ink, 1.35);
      drawIsoPrism(ctx, camera, vd, pt.x, pt.y, pt.z + 0.7, 0.85, 0.85, 3.0, 0, steelTop, steelLeft, steelRight, theme.ink, 1.35);
      drawIsoPrism(ctx, camera, vd, pt.x, pt.y, pt.z + 3.7, 1.15, 1.15, 0.65, 0.78, theme.ice, theme.ice, darkRight, theme.ink, 1.3);
      return;
    }

    if (kind === 'trainCar') {
      const { car, isLoco } = obj;
      const nx = Math.cos(car.yaw), ny = Math.sin(car.yaw);
      // True 3D architectural railcar chassis + body + roof cab!
      drawIsoPrism(
        ctx, camera, vd, car.x, car.y, car.z + 0.25, 3.2, 1.85, 1.65, car.yaw,
        isLoco ? theme.vermilion : steelTop,
        isLoco ? darkTop : steelLeft,
        isLoco ? darkRight : steelRight,
        theme.ink, 1.5
      );
      if (isLoco) {
        // Locomotive sloped vermilion plow/cowcatcher + raised engineer cab!
        drawIsoPrism(ctx, camera, vd, car.x + nx * 1.78, car.y + ny * 1.78, car.z + 0.1, 0.72, 1.78, 0.85, car.yaw, theme.vermilion, theme.vermilion, darkRight, theme.ink, 1.35);
        drawIsoPrism(ctx, camera, vd, car.x - nx * 0.55, car.y - ny * 0.55, car.z + 1.9, 1.45, 1.6, 0.68, car.yaw, steelTop, darkTop, darkRight, theme.ink, 1.35);
      } else {
        // Freight car roof hatch detail
        drawIsoPrism(ctx, camera, vd, car.x, car.y, car.z + 1.9, 2.3, 1.25, 0.28, car.yaw, isLight ? '#f4f2ec' : '#64748b', steelLeft, steelRight, theme.ink, 1.15);
      }
      return;
    }

    if (kind === 'chaosDie') {
      const cd = obj;
      const pal = isLight
        ? { top: '#ffffff', left: '#edeae2', right: '#d8d4c8' }
        : { top: '#e5e7eb', left: '#9ca3af', right: '#6b7280' };
      drawIsoCube3D(ctx, camera, vd, cd.x, cd.y, cd.z, 2.5, 2.5, 2.5, cd.rx, cd.ry, cd.rz, pal, theme.ink, 1.7, true);
      return;
    }
  }

  // ---- PASS 3: ATMOSPHERIC ENERGY BEAMS, VOLUMES & HUD BADGES (FOREGROUND) ----

  draw(ctx, camera, theme, renderer) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Brick Vacuum inward suction streamlines
    if (this.vacuum.active) {
      const vx = this.vacuum.x, vy = this.vacuum.y, vz = this.vacuum.z;
      const pTip = camera.project(vx, vy, vz + 1.8);
      const baseZ = Math.max(0.35, vz - 3.0);
      ctx.globalAlpha = 0.62;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.15;
      for (let k = 0; k < 4; k++) {
        const a = this.vacuum.spin * 0.55 + (k / 4) * Math.PI * 2;
        const p0 = camera.project(vx + Math.cos(a) * 4.4, vy + Math.sin(a) * 4.4, baseZ);
        const pm = camera.project(vx + Math.cos(a + 0.55) * 2.0, vy + Math.sin(a + 0.55) * 2.0, baseZ + (vz + 1.8 - baseZ) * 0.55);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.quadraticCurveTo(pm.x, pm.y, pTip.x, pTip.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 2. Shrink Ray conical shrinking beam + contracting focus rings
    if (this.shrinker.active) {
      const sx = this.shrinker.x, sy = this.shrinker.y, sz = this.shrinker.z;
      const pTop = camera.project(sx, sy, sz + 26);
      const pHit = camera.project(sx, sy, sz);
      ctx.strokeStyle = theme.violet;
      ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pHit.x, pHit.y); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const ringPhase = (renderer.time * 3.5) % 1;
      ctx.globalAlpha = 1 - ringPhase;
      ctx.strokeStyle = theme.violet;
      ctx.lineWidth = 1.5;
      renderer._strokeIsoCircle(ctx, camera, sx, sy, sz + ringPhase * 4.0, 2.5 * (1 - ringPhase * 0.75), 22);
      ctx.globalAlpha = 1;
    }

    // 3. Geyser 3D tapered hydro-columns
    for (const g of this.geysers) {
      const fade = clamp(1 - g.age / g.duration, 0, 1);
      const h = 23 * Math.min(1, g.age * 4.5);
      drawIsoCylinder3D(ctx, camera, g.x, g.y, 0.1, h, g.r * 0.62 * fade, g.r * 0.38 * fade, theme.iceTint, theme.ice, '#ffffff', theme.ink, fade * 0.78);
    }

    // 4. Acid Cloud layered 3D vapor dome rings
    for (const a of this.acids) {
      const fade = a.age > a.duration - 1 ? clamp(a.duration - a.age, 0, 1) : clamp(a.age * 3, 0, 1);
      for (let k = 0; k < 3; k++) {
        const zRing = 0.8 + k * 1.4 + Math.sin(renderer.time * 3 + k) * 0.25;
        const rRing = a.r * (0.95 - k * 0.16);
        ctx.globalAlpha = fade * (0.42 - k * 0.08);
        ctx.strokeStyle = '#15803d';
        ctx.lineWidth = 1.5;
        renderer._strokeIsoCircle(ctx, camera, a.x, a.y, zRing, rRing, 24);
      }
      ctx.globalAlpha = 1;
    }

    // 5. Spiral Laser dual beams
    for (const s of this.spiros) {
      const rad = s.r * (0.28 + 0.72 * clamp(s.age / 1.1, 0, 1));
      for (const side of [0, Math.PI]) {
        const bx = s.x + Math.cos(s.angle + side) * rad;
        const by = s.y + Math.sin(s.angle + side) * rad;
        const pTop = camera.project(bx, by, 38);
        const pBot = camera.project(bx, by, 0.15);
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 3.2;
        ctx.beginPath(); ctx.moveTo(pTop.x, pTop.y); ctx.lineTo(pBot.x, pBot.y); ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }

    // 6. Magnet Core contracting magnetic field lines
    for (const m of this.magnets) {
      const u = (m.age * 1.8) % 1;
      ctx.globalAlpha = (1 - u) * 0.65;
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 1.5;
      renderer._strokeIsoCircle(ctx, camera, m.x, m.y, m.z + 1.0, m.r * (1 - u * 0.82), 26);
      ctx.globalAlpha = 1;
    }

    // 7. Repulsor expanding 3D pressure dome
    for (const rp of this.repulsors) {
      const fade = clamp(1 - rp.age / rp.duration, 0, 1);
      ctx.globalAlpha = fade * 0.78;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 2.0;
      renderer._strokeIsoCircle(ctx, camera, rp.x, rp.y, rp.z + 0.2, rp.r, 28);
      ctx.globalAlpha = fade * 0.5;
      ctx.lineWidth = 1.4;
      renderer._strokeIsoCircle(ctx, camera, rp.x, rp.y, rp.z + rp.r * 0.42, rp.r * 0.72, 24);
      ctx.globalAlpha = 1;
    }

    // 8. Time Bomb crisp floating countdown pill right above the 3D bomb!
    for (const tb of this.timebombs) {
      const p = camera.project(tb.x, tb.y, tb.z + 2.4);
      const rem = Math.max(1, Math.ceil(tb.fuse - tb.age));
      ctx.fillStyle = theme.ink;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.5;
      ctx.fillRect(p.x - 10, p.y - 9, 20, 18);
      ctx.strokeRect(p.x - 10, p.y - 9, 20, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 11px "JetBrains Mono", ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rem), p.x, p.y + 0.5);
    }

    // 9. Crush Well descending 3D hyper-gravity compression rings
    for (const gw of this.gravwells) {
      const fade = clamp(1 - gw.age / gw.duration, 0, 1);
      for (let k = 0; k < 3; k++) {
        const phase = (gw.age * 1.4 + k / 3) % 1;
        const zRing = (1 - phase) * 18;
        ctx.globalAlpha = fade * Math.sin(phase * Math.PI) * 0.75;
        ctx.strokeStyle = theme.violet;
        ctx.lineWidth = 1.8;
        renderer._strokeIsoCircle(ctx, camera, gw.x, gw.y, zRing, gw.r * (0.85 + phase * 0.15), 26);
      }
      ctx.globalAlpha = 1;
    }

    // 10. Wind Cannon traveling 3D vortex gust rings
    for (const wc of this.windcannons) {
      const fade = clamp(1 - wc.age / wc.duration, 0, 1);
      const px = -wc.ny, py = wc.nx;
      for (let r = 0; r < 3; r++) {
        const back = r * 2.4;
        const rad = 4.6 - r * 0.9;
        const cx = wc.x - wc.nx * back;
        const cy = wc.y - wc.ny * back;
        ctx.globalAlpha = fade * (0.78 - r * 0.18);
        ctx.strokeStyle = r === 0 ? theme.ink : theme.inkSoft;
        ctx.lineWidth = r === 0 ? 2.1 : 1.4;
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const ang = (s / 18) * Math.PI * 2;
          const wx = cx + px * Math.cos(ang) * rad;
          const wy = cy + py * Math.cos(ang) * rad;
          const wz = Math.max(0.25, wc.z + Math.sin(ang) * (rad * 0.55));
          camera.proj(wx, wy, wz);
          if (s === 0) ctx.moveTo(camera.px, camera.py); else ctx.lineTo(camera.px, camera.py);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 11. Plasma Whip progressive tapering lash
    for (const w of this.whips) {
      const fade = clamp(1 - w.age / w.duration, 0, 1);
      const prog = clamp(w.age / 0.24, 0.15, 1);
      const px = -w.ny, py = w.nx;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 4.6 * fade;
      ctx.beginPath();
      for (let s = 0; s <= 14; s++) {
        const u = (s / 14) * prog;
        const arc = Math.sin(u * Math.PI) * 3.8;
        const p = camera.project(w.x0 + w.nx * w.len * u + px * arc, w.y0 + w.ny * w.len * u + py * arc, w.z0);
        if (s === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6 * fade;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 12. Solar Crucible 3D cylindrical thermal light column!
    for (const sb of this.sunbeams) {
      const fade = sb.age > sb.duration - 0.5 ? clamp((sb.duration - sb.age) / 0.5, 0, 1) : 1;
      drawIsoCylinder3D(ctx, camera, sb.x, sb.y, 0.08, 42, sb.r, sb.r * 0.72, 'rgba(239, 68, 68, 0.22)', 'rgba(239, 68, 68, 0.12)', 'rgba(255,255,255,0.4)', theme.vermilion, fade);
      drawIsoCylinder3D(ctx, camera, sb.x, sb.y, 0.08, 42, sb.r * 0.42, sb.r * 0.3, 'rgba(255, 247, 237, 0.52)', null, '#ffffff', '#ffffff', fade * 0.85);
    }

    ctx.restore();
  }
}
