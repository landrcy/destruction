// Experimental Arsenal — Brick Vacuum + 29 Distinct Experimental Weapons (30 Total!)
import { clamp } from './math.js';
import { forEachSectorBuilding } from './city.js';

export const EXPERIMENTAL_WEAPONS = [
  {
    id: 'vacuum',
    category: 'experimental',
    key: '',
    name: 'Brick Vacuum',
    hint: 'Hold & sweep over buildings or rubble to suck up everything BRICK BY BRICK!',
    mode: 'hold-fire',
    radius: 5.2,
  },
  {
    id: 'pinball',
    category: 'experimental',
    key: '',
    name: 'Pinball',
    hint: 'Drag direction (further = faster!) to launch a kinetic sphere ricocheting off 10 towers!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.0,
  },
  {
    id: 'boomerang',
    category: 'experimental',
    key: '',
    name: 'Saw Boomerang',
    hint: 'Drag direction (further = faster!) to sling a spinning blade that slices out and curves back!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.4,
  },
  {
    id: 'javelin',
    category: 'experimental',
    key: '',
    name: 'Hyper-Javelin',
    hint: 'Drag further for hypersonic speed — skewers cleanly through an entire row of skyscrapers!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 1.4,
  },
  {
    id: 'domino',
    category: 'experimental',
    key: '',
    name: 'Domino Push',
    hint: 'Drag direction across a tower (further = harder shove!) to tip it intact into its neighbors!',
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
    hint: 'Tap a skyscraper to drop a colossal steel monolith crushing straight down to the street!',
    mode: 'aim-point',
    radius: 3.6,
  },
  {
    id: 'geyser',
    category: 'experimental',
    key: '',
    name: 'Geyser',
    hint: 'Tap beneath a building to erupt a subterranean vertical pillar blasting its core sky-high!',
    mode: 'aim-point',
    radius: 4.5,
  },
  {
    id: 'cluster',
    category: 'experimental',
    key: '',
    name: 'Cluster Pop',
    hint: 'Tap to drop an airburst canister scattering 7 bouncing demolition bomblets across the block!',
    mode: 'aim-point',
    radius: 7.5,
  },
  {
    id: 'acid',
    category: 'experimental',
    key: '',
    name: 'Acid Cloud',
    hint: 'Tap to release a lingering corrosive fog that steadily dissolves concrete & steel top-down!',
    mode: 'aim-point',
    radius: 6.4,
  },
  {
    id: 'spirobeam',
    category: 'experimental',
    key: '',
    name: 'Spiral Laser',
    hint: 'Tap to deploy a rotating twin-arm orbital laser carving circular rings through downtown!',
    mode: 'aim-point',
    radius: 9.0,
  },
  {
    id: 'magnet',
    category: 'experimental',
    key: '',
    name: 'Magnet Core',
    hint: 'Tap to drop an electromagnet yanking steel, glass & cars across the street before shorting out!',
    mode: 'aim-point',
    radius: 11.0,
  },
  {
    id: 'repulsor',
    category: 'experimental',
    key: '',
    name: 'Repulsor',
    hint: 'Tap to fire a pure zero-fire shockwave dome shoving walls, chunks, rubble & cars outward!',
    mode: 'aim-point',
    radius: 10.5,
  },
  {
    id: 'shrinker',
    category: 'experimental',
    key: '',
    name: 'Shrink Ray',
    hint: 'Hold & sweep to destabilize touched blocks into tiny popping pebbles right under your cursor!',
    mode: 'hold-fire',
    radius: 2.2,
  },
  {
    id: 'mole',
    category: 'experimental',
    key: '',
    name: 'Sandworm',
    hint: 'Drag path (further = faster!) to send a burrowing subterranean worm erupting under towers!',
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
    hint: 'Drag a line to call down a tight diagonal barrage of 12 fast kinetic micro-meteors!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 4.0,
  },
  {
    id: 'glasswave',
    category: 'experimental',
    key: '',
    name: 'Shatter Wave',
    hint: 'Tap to pulse an acoustic resonance ring shattering every glass facade across the district!',
    mode: 'aim-point',
    radius: 20.0,
  },
  {
    id: 'bouncer',
    category: 'experimental',
    key: '',
    name: 'Bouncy Bomb',
    hint: 'Drag direction (further = faster!) to skip a rubberized bomb blasting 6 craters down the avenue!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 3.2,
  },
  {
    id: 'guillotine',
    category: 'experimental',
    key: '',
    name: 'Guillotine',
    hint: 'Drag a cut line to drop a giant vertical blade slicing every tower cleanly in half!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 2.0,
  },
  {
    id: 'napalm',
    category: 'experimental',
    key: '',
    name: 'Firestorm',
    hint: 'Drag a line to paint a blazing inferno strip burning upward through facades until they buckle!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 3.5,
  },
  {
    id: 'timebomb',
    category: 'experimental',
    key: '',
    name: 'Time Bomb',
    hint: 'Tap to plant a 3-second countdown core — watch 3..2..1 tick down to a massive blast!',
    mode: 'aim-point',
    radius: 8.8,
  },
  {
    id: 'gravwell',
    category: 'experimental',
    key: '',
    name: 'Crush Well',
    hint: 'Tap to trigger a 4× hyper-gravity zone forcing skyscrapers to pancake straight downward!',
    mode: 'aim-point',
    radius: 8.0,
  },
  {
    id: 'windcannon',
    category: 'experimental',
    key: '',
    name: 'Wind Cannon',
    hint: 'Drag direction (further = stronger!) to blast a hurricane corridor blowing walls & cars away!',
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
    hint: 'Drag to snap a cracking curved plasma lash shearing upper stories cleanly off!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.8,
  },
  {
    id: 'mines',
    category: 'experimental',
    key: '',
    name: 'Chain Mines',
    hint: 'Drag a path to scatter 8 pressure mines that ripple-detonate one after another!',
    mode: 'aim-dir',
    groundDrag: true,
    radius: 3.2,
  },
  {
    id: 'frostlance',
    category: 'experimental',
    key: '',
    name: 'Frost Lance',
    hint: 'Drag direction (further = faster!) to fire a piercing cryo spear freezing & shattering towers!',
    mode: 'aim-dir',
    kinetic: true,
    radius: 2.2,
  },
  {
    id: 'swarm',
    category: 'experimental',
    key: '',
    name: 'Drill Swarm',
    hint: 'Tap to release 6 autonomous burrowing micro-drones hunting nearby building foundations!',
    mode: 'aim-point',
    radius: 9.0,
  },
  {
    id: 'pylons',
    category: 'experimental',
    key: '',
    name: 'Tesla Triangle',
    hint: 'Tap to drop 3 electric pylons frying everything inside the triangulated lightning zone!',
    mode: 'aim-point',
    radius: 8.5,
  },
  {
    id: 'train',
    category: 'experimental',
    key: '',
    name: 'Wrecking Train',
    hint: 'Drag direction (further = faster!) to send a 4-car kinetic battering train plowing down the street!',
    mode: 'aim-dir',
    kinetic: true,
    groundDrag: true,
    radius: 2.6,
  },
  {
    id: 'sunbeam',
    category: 'experimental',
    key: '',
    name: 'Solar Crucible',
    hint: 'Tap to lock a focused solar shaft that widens & melts a clean circular bore through a tower!',
    mode: 'aim-point',
    radius: 5.0,
  },
  {
    id: 'chaos',
    category: 'experimental',
    key: '',
    name: 'Chaos Dice',
    hint: 'Tap for a wildcard surprise — fires a random combo of 3 experimental weapons at once!',
    mode: 'aim-point',
    radius: 8.0,
  },
];

export const EXPERIMENTAL_ICONS = {
  vacuum: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 17l5-5 4 4-5 5z"/><path d="M12 12l7-7"/><path d="M15 4h5v5"/><path d="M4 11l3-1M7 7l1 3"/></svg>`,
  pinball: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="17" cy="7" r="3.5"/><path d="M3 18l5-8 5 5 2-4"/></svg>`,
  boomerang: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 17c2-9 9-13 16-12-2 5-6 8-11 8-2 0-3.5 1.5-5 4z"/></svg>`,
  javelin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 21L21 3"/><path d="M14 3h7v7"/><path d="M3 15l6 6"/></svg>`,
  domino: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="6" width="5" height="14"/><path d="M12 6l5 1-3 13-5-1z"/><path d="M18 11l3 2-3 2"/></svg>`,
  anvil: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v4l-4 3v5H8v-5l-4-3V7z"/><path d="M12 2v3"/></svg>`,
  geyser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21V5"/><path d="M8 9l4-5 4 5"/><path d="M6 21h12"/><path d="M8 15l-3-2M16 15l3-2"/></svg>`,
  cluster: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="2.5"/><circle cx="7" cy="15" r="2.2"/><circle cx="17" cy="15" r="2.2"/><circle cx="12" cy="18" r="2"/><path d="M12 3v2"/></svg>`,
  acid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c4 5.5 6 8.5 6 11.5a6 6 0 0 1-12 0C6 11.5 8 8.5 12 3z"/><circle cx="10.5" cy="14.5" r="1"/><circle cx="14" cy="16" r="1.3"/></svg>`,
  spirobeam: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M4 12h16M12 4v16"/></svg>`,
  magnet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 5v8a6 6 0 0 0 12 0V5"/><path d="M6 9h3M15 9h3"/><path d="M6 5h3v4H6zM15 5h3v4h-3z"/></svg>`,
  repulsor: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/></svg>`,
  shrinker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="8" height="8"/><path d="M3 3l4 4M21 3l-4 4M3 21l4-4M21 21l-4-4"/></svg>`,
  mole: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 16c3-6 6-6 9 0s6 6 9 0"/><path d="M2 19h20"/></svg>`,
  starfall: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19l9-9M10 20l9-9M4 13l7-7"/><circle cx="5" cy="19" r="1.5" fill="currentColor"/><circle cx="10" cy="20" r="1.5" fill="currentColor"/></svg>`,
  glasswave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r="8.5" stroke-dasharray="3 3"/><path d="M12 3v3M12 18v3"/></svg>`,
  bouncer: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18c2-10 6-10 8 0 2-7 5-7 7 0"/><circle cx="18" cy="13" r="3"/></svg>`,
  guillotine: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3v18M19 3v18M5 5h14"/><path d="M7 8h10v4l-10 3V8z"/></svg>`,
  napalm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 0 2 1.5 3 2 3 0-3 0-5 1-7z"/></svg>`,
  timebomb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.5 1.5"/><path d="M9 3h6M12 3v3"/></svg>`,
  gravwell: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="18" rx="8" ry="2.5"/><path d="M12 4v11M8.5 11.5L12 15l3.5-3.5"/></svg>`,
  windcannon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h12a2.5 2.5 0 1 0-2.5-2.5"/><path d="M3 13h16a2.5 2.5 0 1 1-2.5 2.5"/><path d="M3 18h9"/></svg>`,
  whip: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20c4-4 4-11 9-12 4-1 7 2 6 6-1 3-4 4-6 2"/></svg>`,
  mines: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="16" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="18" cy="8" r="2.5"/><path d="M8 14.7l2-1.4M14 10.7l2-1.4"/></svg>`,
  frostlance: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L20 4"/><path d="M14 4h6v6M9 11l4 4M12 8l4 4"/></svg>`,
  swarm: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,3 14.5,8 9.5,8"/><polygon points="5,13 8,17 3,17"/><polygon points="19,13 21,17 16,17"/><circle cx="12" cy="14" r="2"/></svg>`,
  pylons: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><polygon points="12,4 20,19 4,19"/><circle cx="12" cy="4" r="1.5" fill="currentColor"/><circle cx="20" cy="19" r="1.5" fill="currentColor"/><circle cx="4" cy="19" r="1.5" fill="currentColor"/></svg>`,
  train: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="8" width="14" height="8"/><path d="M17 10l4 2v4h-4"/><circle cx="7" cy="18" r="1.5"/><circle cx="14" cy="18" r="1.5"/></svg>`,
  sunbeam: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2v16M15 2v16"/><ellipse cx="12" cy="19" rx="6" ry="2.2"/></svg>`,
  chaos: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/></svg>`,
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
    this.vacuum = { active: false, x: 0, y: 0, z: 1.5, tick: 0, spin: 0, bricks: [] };
    this.shrinker = { active: false, x: 0, y: 0, z: 1.0, tick: 0 };
    this.pinballs = [];
    this.boomerangs = [];
    this.javelins = [];
    this.anvils = [];
    this.geysers = [];
    this.clusters = [];
    this.acids = [];
    this.spiros = [];
    this.magnets = [];
    this.moles = [];
    this.bouncers = [];
    this.guillotines = [];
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
  }

  onHoldStart(id, hit) {
    if (id === 'vacuum') {
      this.vacuum.active = true;
      this.vacuum.x = hit.x;
      this.vacuum.y = hit.y;
      this.vacuum.z = Math.max(0.8, hit.z + 1.4);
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
      this.vacuum.z = Math.max(1.2, hit.z + 1.6);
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
    }
    if (this.shrinker.active) {
      this.shrinker.active = false;
      if (this.audio) this.audio.stopLaser();
    }
  }

  fireDirectional(id, start, end, vec) {
    const ox = vec.customDrag ? start.x : vec.tx - vec.nx * 14;
    const oy = vec.customDrag ? start.y : vec.ty - vec.ny * 14;
    const oz = Math.max(0.8, vec.oz);

    if (id === 'pinball') {
      const spd = vec.customDrag ? clamp(18 + vec.dist * 2.4, 20, 66) : 42;
      this.pinballs.push({
        x: ox, y: oy, z: Math.max(1.5, oz),
        vx: vec.nx * spd, vy: vec.ny * spd,
        r: 1.6, bouncesLeft: 10, age: 0, trail: [],
      });
      if (this.audio) this.audio.playImpact(1.1);
    } else if (id === 'boomerang') {
      const spd = vec.customDrag ? clamp(20 + vec.dist * 1.9, 24, 58) : 38;
      this.boomerangs.push({
        sx: ox, sy: oy, x: ox, y: oy, z: Math.max(1.4, oz),
        nx: vec.nx, ny: vec.ny,
        range: clamp(spd * 0.65, 16, 40),
        age: 0, duration: 2.1, spin: 0, hitBlocks: new Set(),
      });
      if (this.audio) this.audio.playSonic();
    } else if (id === 'javelin' || id === 'frostlance') {
      const spd = vec.customDrag ? clamp(32 + vec.dist * 3.0, 36, 94) : 62;
      this.javelins.push({
        kind: id,
        x: ox, y: oy, z: Math.max(0.9, oz),
        vx: vec.nx * spd, vy: vec.ny * spd,
        nx: vec.nx, ny: vec.ny,
        age: 0, maxAge: 1.6, energy: clamp(24 + spd * 0.75, 36, 95),
        trail: [],
      });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'domino') {
      const force = vec.customDrag ? clamp(1.0 + vec.dist * 0.14, 1.1, 3.6) : 1.8;
      const tx = vec.customDrag ? start.x : vec.tx;
      const ty = vec.customDrag ? start.y : vec.ty;
      forEachSectorBuilding(this.world.city, tx - 7, tx + 7, ty - 7, ty + 7, (bldg) => {
        if (bldg.blueprint && bldg.blueprint.kind === 'tree') return;
        const live = this.world.getLiveBuildingTop(bldg);
        if (!live || Math.hypot(live.x - tx, live.y - ty) > 6.5) return;
        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        const upper = [];
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.alive) continue;
          if (b.gz === 0) {
            this.world.destroyBlock(b, vec.nx * 3.5 * force, vec.ny * 3.5 * force, 0.8, false);
          } else {
            upper.push(b);
          }
        }
        if (upper.length >= 2) {
          const ch = this.world.spawnDicedChunk(bldg, upper, vec.nx * 3.2 * force, vec.ny * 3.2 * force, 0.3);
          if (ch) {
            ch.tipX = vec.nx;
            ch.tipY = vec.ny;
            ch.axisX = -vec.ny;
            ch.axisY = vec.nx;
            ch.angVel = clamp(0.65 * force, 0.65, 1.9);
          }
        }
      });
      this.world.shockwaves.push({ x: tx, y: ty, z: 0.4, r: 0.5, maxR: 7.5, speed: 24, alpha: 0.85, color: 'ink', width: 2.2 });
      this.camera.addShake(3.6);
      if (this.audio) this.audio.playCollapse(1.2);
    } else if (id === 'mole') {
      const spd = vec.customDrag ? clamp(11 + vec.dist * 1.1, 13, 36) : 20;
      this.moles.push({
        x: ox, y: oy, nx: vec.nx, ny: vec.ny, speed: spd,
        age: 0, duration: 2.6, tick: 0, trail: [],
      });
      if (this.audio) this.audio.playQuake();
    } else if (id === 'starfall') {
      const span = vec.customDrag ? clamp(vec.dist, 8, 36) : 16;
      const cx = (start.x + end.x) * 0.5;
      const cy = (start.y + end.y) * 0.5;
      for (let i = 0; i < 12; i++) {
        const along = (i / 11 - 0.5) * span;
        const tx = cx + vec.nx * along + (Math.random() - 0.5) * 2.2;
        const ty = cy + vec.ny * along + (Math.random() - 0.5) * 2.2;
        this.weapons.shells.push({
          kind: 'meteor',
          x: tx - vec.nx * 14, y: ty - vec.ny * 14, z: 34 + i * 1.8,
          tx, ty, tz: 0.4, t: -i * 0.06, duration: 0.36,
          sx: tx - vec.nx * 14, sy: ty - vec.ny * 14, sz: 34 + i * 1.8,
          radius: 2.4, power: 340,
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'bouncer') {
      const spd = vec.customDrag ? clamp(14 + vec.dist * 1.6, 16, 48) : 28;
      this.bouncers.push({
        x: ox, y: oy, z: 3.5,
        vx: vec.nx * spd, vy: vec.ny * spd, vz: 6.5,
        bouncesLeft: 6, age: 0, trail: [],
      });
      if (this.audio) this.audio.playCannon();
    } else if (id === 'guillotine') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 34) : 18;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      this.guillotines.push({
        x0: cx - vec.nx * len * 0.5, y0: cy - vec.ny * len * 0.5,
        x1: cx + vec.nx * len * 0.5, y1: cy + vec.ny * len * 0.5,
        nx: vec.nx, ny: vec.ny, len,
        z: 30, age: 0, duration: 0.72, sliced: false,
      });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'napalm') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 34) : 16;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      this.napalms.push({
        x0: cx - vec.nx * len * 0.5, y0: cy - vec.ny * len * 0.5,
        x1: cx + vec.nx * len * 0.5, y1: cy + vec.ny * len * 0.5,
        age: 0, duration: 4.5, tick: 0,
      });
      if (this.audio) this.audio.playExplosion(0.9);
    } else if (id === 'windcannon') {
      const spd = vec.customDrag ? clamp(20 + vec.dist * 1.9, 24, 60) : 36;
      this.windcannons.push({
        x: ox, y: oy, nx: vec.nx, ny: vec.ny, speed: spd,
        age: 0, duration: 1.5,
      });
      if (this.audio) this.audio.playTornado();
    } else if (id === 'whip') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 32) : 18;
      this.whips.push({
        x0: start.x, y0: start.y, z0: Math.max(1.5, oz),
        nx: vec.nx, ny: vec.ny, len,
        age: 0, duration: 0.42, snapped: false,
      });
      if (this.audio) this.audio.playSonic();
    } else if (id === 'mines') {
      const len = vec.customDrag ? clamp(vec.dist, 10, 32) : 16;
      const cx = vec.customDrag ? (start.x + end.x) * 0.5 : vec.tx;
      const cy = vec.customDrag ? (start.y + end.y) * 0.5 : vec.ty;
      for (let i = 0; i < 8; i++) {
        const u = i / 7 - 0.5;
        this.mines.push({
          x: cx + vec.nx * len * u,
          y: cy + vec.ny * len * u,
          fuse: 0.35 + i * 0.14,
          age: 0,
        });
      }
      if (this.audio) this.audio.playBeep(700);
    } else if (id === 'train') {
      const spd = vec.customDrag ? clamp(16 + vec.dist * 2.1, 18, 58) : 34;
      this.trains.push({
        x: ox, y: oy, vx: vec.nx * spd, vy: vec.ny * spd,
        nx: vec.nx, ny: vec.ny, age: 0, maxAge: 4.5,
      });
      if (this.audio) this.audio.playBoulder();
    }
  }

  firePoint(id, hit, holdTime = 0) {
    const x = hit.x;
    const y = hit.y;
    const z = Math.max(0.5, hit.z);

    if (id === 'anvil') {
      this.anvils.push({
        x, y, z: 34, vz: -18, w: 4.2, d: 4.2, h: 3.4,
        age: 0, landed: false, fadeAge: 0,
      });
      if (this.audio) this.audio.playBeep(260);
    } else if (id === 'geyser') {
      this.geysers.push({ x, y, r: 4.2, age: 0, duration: 1.35, tick: 0 });
      this.world.explode(x, y, 1.0, 4.4, 420, { fireball: false, ejectSpeed: 13, color: 'cyan', silent: true });
      this.camera.addShake(4.2);
      if (this.audio) this.audio.playExplosion(1.1);
    } else if (id === 'cluster') {
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2 + Math.random() * 0.5;
        const spd = 6.5 + Math.random() * 7.0;
        this.clusters.push({
          x, y, z: Math.max(6.0, z + 5.0),
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, vz: 6.0 + Math.random() * 4.0,
          bounces: 1, age: 0,
        });
      }
      this.world.explode(x, y, z, 3.0, 260, { ejectSpeed: 9, silent: true });
      if (this.audio) this.audio.playExplosion(1.0);
    } else if (id === 'acid') {
      this.acids.push({ x, y, r: 6.4, age: 0, duration: 5.2, tick: 0 });
      if (this.audio) this.audio.playCryo(false);
    } else if (id === 'spirobeam') {
      this.spiros.push({ x, y, r: 9.2, angle: 0, age: 0, duration: 3.2 });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'magnet') {
      this.magnets.push({ x, y, z: 3.2, r: 11.5, age: 0, duration: 2.2, bursted: false });
      if (this.audio) this.audio.playImplosion(false);
    } else if (id === 'repulsor') {
      const r = 11.0;
      this.world.explode(x, y, Math.max(1.2, z), r * 0.85, 420, {
        fireball: false, shrapnel: true, ejectSpeed: 18.0, color: 'ink', shockScale: 2.2, shockWidth: 3.2,
      });
      for (let k = 0; k < this.world.fallingChunks.length; k++) {
        const ch = this.world.fallingChunks[k];
        const dx = (ch._comX ?? ch.x) - x;
        const dy = (ch._comY ?? ch.y) - y;
        const d = Math.hypot(dx, dy);
        if (d < r * 1.4 && d > 0.2) {
          ch.resting = false;
          ch.vx = clamp(ch.vx + (dx / d) * 12, -13, 13);
          ch.vy = clamp(ch.vy + (dy / d) * 12, -13, 13);
          ch.vz = Math.max(ch.vz, 6.5);
        }
      }
      this.camera.addShake(5.5);
      if (this.audio) this.audio.playSonic();
    } else if (id === 'glasswave') {
      const r = 21.0;
      this.world.shockwaves.push({ x, y, z: 0.4, r: 0.6, maxR: r, speed: 44, alpha: 0.95, color: 'cyan', width: 2.8 });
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
      this.timebombs.push({ x, y, z: Math.max(0.5, z), fuse: 3.0, age: 0, lastBeep: 3 });
      if (this.audio) this.audio.playBeep(820);
    } else if (id === 'gravwell') {
      this.gravwells.push({ x, y, r: 8.2, age: 0, duration: 2.6, tick: 0 });
      this.world.shockwaves.push({ x, y, z: 0.15, r: 8.2, maxR: 0.4, speed: -14, alpha: 0.85, color: 'ink', width: 2.4 });
      if (this.audio) this.audio.playGravityBomb('slam');
    } else if (id === 'swarm') {
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        this.swarms.push({
          x: x + Math.cos(ang) * 1.5, y: y + Math.sin(ang) * 1.5, z: 1.5,
          vx: Math.cos(ang) * 10, vy: Math.sin(ang) * 10,
          age: 0, duration: 3.6, tick: 0,
        });
      }
      if (this.audio) this.audio.playBeep(560);
    } else if (id === 'pylons') {
      const r = 7.5;
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        pts.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
      }
      this.pylons.push({ cx: x, cy: y, r, pts, age: 0, duration: 3.2, tick: 0 });
      if (this.audio) this.audio.playLightning();
    } else if (id === 'sunbeam') {
      this.sunbeams.push({ x, y, r: 1.2, maxR: 5.4, age: 0, duration: 3.0, tick: 0 });
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'chaos') {
      const pool = ['anvil', 'geyser', 'cluster', 'acid', 'spirobeam', 'repulsor', 'glasswave', 'gravwell', 'swarm', 'pylons', 'sunbeam', 'magnet'];
      for (let c = 0; c < 3; c++) {
        const pick = pool[Math.floor(Math.random() * pool.length)];
        this.firePoint(pick, {
          x: x + (Math.random() - 0.5) * 8,
          y: y + (Math.random() - 0.5) * 8,
          z,
        }, holdTime);
      }
    }
  }

  update(dt) {
    // 1. BRICK VACUUM — peels buildings BRICK BY BRICK into a spiraling suction nozzle!
    if (this.vacuum.active) {
      this.vacuum.spin += dt * 11;
      this.vacuum.tick += dt;
      const vx = this.vacuum.x;
      const vy = this.vacuum.y;
      const vz = this.vacuum.z;
      const suckR = 6.2;

      // Peel exposed blocks brick-by-brick at a steady satisfying rapid stream (~40 bricks/sec)!
      if (this.vacuum.tick >= 0.025) {
        this.vacuum.tick = 0;
        let pulled = 0;
        const maxPerTick = 2;

        // First vacuum nearest loose settled 3D rubble bricks
        for (let k = this.world.rubble.length - 1; k >= 0 && pulled < maxPerTick; k--) {
          const r = this.world.rubble[k];
          if (Math.hypot(r.x - vx, r.y - vy) <= suckR) {
            this.vacuum.bricks.push({
              x: r.x, y: r.y, z: r.z + r.h * 0.5,
              w: r.w, d: r.d, h: r.h,
              material: r.material, scorch: r.scorch,
              age: 0, life: 0.42, angle: Math.random() * Math.PI * 2,
            });
            this.world.rubble.splice(k, 1);
            pulled++;
          }
        }

        // Next pull nearest individual standing bricks off buildings one by one!
        if (pulled < maxPerTick) {
          let bestBlk = null;
          let bestBldg = null;
          let bestScore = Infinity;
          forEachSectorBuilding(this.world.city, vx - suckR - 1, vx + suckR + 1, vy - suckR - 1, vy + suckR + 1, (bldg) => {
            if (!this.world.buildingIntersectsSphere(bldg, vx, vy, vz, suckR + 1.5)) return;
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
              w: bestBlk.w * 0.88, d: bestBlk.d * 0.88, h: bestBlk.h * 0.88,
              material: bestBlk.material, scorch: bestBlk.scorch,
              age: 0, life: 0.44, angle: Math.random() * Math.PI * 2,
            });
            if (this.audio && Math.random() < 0.35) this.audio.playClack(0.35);
          }
        }

        // Also pull bricks off falling/resting chunks brick-by-brick!
        for (let ci = this.world.fallingChunks.length - 1; ci >= 0; ci--) {
          const ch = this.world.fallingChunks[ci];
          if (ch.aliveCount <= 0) continue;
          if (Math.hypot((ch._comX ?? ch.x) - vx, (ch._comY ?? ch.y) - vy) < suckR + (ch.colR || 2.2)) {
            this.world.damageChunkAt(ch, vx, vy, vz, 2.2, 0, 0, 1.5, false);
            if (ch.aliveCount <= 0) this.world.fallingChunks.splice(ci, 1);
            break;
          }
        }
      }

      // Gently yank flying debris & cars into the nozzle too
      for (let k = this.world.debris.length - 1; k >= 0; k--) {
        const d = this.world.debris[k];
        const dx = vx - d.x, dy = vy - d.y, dz = (vz + 1.8) - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < 1.1) {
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

    // Animate bricks spiraling into the vacuum nozzle!
    const vNozzleZ = this.vacuum.z + 2.4;
    for (let i = this.vacuum.bricks.length - 1; i >= 0; i--) {
      const br = this.vacuum.bricks[i];
      br.age += dt;
      br.angle += dt * 9;
      const u = clamp(br.age / br.life, 0, 1);
      const dx = this.vacuum.x - br.x;
      const dy = this.vacuum.y - br.y;
      const dz = vNozzleZ - br.z;
      const pull = 1 - Math.exp(-(5.5 + u * 14) * dt);
      br.x += dx * pull - dy * dt * 2.2;
      br.y += dy * pull + dx * dt * 2.2;
      br.z += dz * pull;
      if (br.age >= br.life || Math.hypot(dx, dy, dz) < 0.45) {
        this.vacuum.bricks.splice(i, 1);
      }
    }

    // 2. SHRINK RAY — crumbles touched blocks into tiny popping cubes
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
            if (Math.hypot(b.x - sx, b.y - sy, b.z - sz) <= 2.35) {
              b.hp -= 240;
              hitAny = true;
              if (b.hp <= 0) {
                b.w *= 0.45; b.d *= 0.45; b.h *= 0.45;
                this.world.destroyBlock(b, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 3.0, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
      }
    }

    // 3. PINBALLS — kinetic ricochet spheres bouncing off up to 10 buildings!
    for (let i = this.pinballs.length - 1; i >= 0; i--) {
      const p = this.pinballs[i];
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.trail.push({ x: p.x, y: p.y, z: p.z });
      if (p.trail.length > 14) p.trail.shift();

      const spd = Math.hypot(p.vx, p.vy);
      const hit = this.world.hitTestPoint(p.x, p.y, p.z, true);
      if (hit && typeof hit === 'object') {
        const bldg = this.world.city.buildings.get(hit.buildingId);
        const cx = bldg ? bldg.bounds.cx : hit.x;
        const cy = bldg ? bldg.bounds.cy : hit.y;
        const nx = p.x - cx, ny = p.y - cy;
        const nl = Math.max(0.2, Math.hypot(nx, ny));
        const ux = nx / nl, uy = ny / nl;
        const dot = p.vx * ux + p.vy * uy;
        if (dot < 0) {
          p.vx = (p.vx - 2 * dot * ux) * 0.96;
          p.vy = (p.vy - 2 * dot * uy) * 0.96;
        } else {
          p.vx *= -0.95; p.vy *= -0.95;
        }
        p.x += ux * 1.1; p.y += uy * 1.1;
        p.bouncesLeft--;
        this.world.explode(p.x, p.y, p.z, clamp(1.8 + spd * 0.04, 2.0, 4.2), clamp(spd * 10, 220, 520), {
          fireball: false, ejectSpeed: 11, color: 'ink', silent: true,
        });
        this.world.spawnSparks(p.x, p.y, p.z, 8, 12);
        if (this.audio) this.audio.playImpact(clamp(spd / 32, 0.5, 1.5));
      }
      if (p.bouncesLeft <= 0 || p.age > 5.0 || Math.hypot(p.x, p.y) > 210) {
        this.pinballs.splice(i, 1);
      }
    }

    // 4. SAW BOOMERANGS — arc out through towers and curve back!
    for (let i = this.boomerangs.length - 1; i >= 0; i--) {
      const bm = this.boomerangs[i];
      bm.age += dt;
      bm.spin += dt * 22;
      const u = clamp(bm.age / bm.duration, 0, 1);
      const along = Math.sin(u * Math.PI) * bm.range;
      const side = Math.sin(u * Math.PI * 2) * (bm.range * 0.24);
      const px = -bm.ny, py = bm.nx;
      bm.x = bm.sx + bm.nx * along + px * side;
      bm.y = bm.sy + bm.ny * along + py * side;

      forEachSectorBuilding(this.world.city, bm.x - 3.2, bm.x + 3.2, bm.y - 3.2, bm.y + 3.2, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, bm.x, bm.y, bm.z, 2.8)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          if (Math.hypot(b.x - bm.x, b.y - bm.y) < 2.4 && Math.abs((b.z + b.h * 0.5) - bm.z) < 1.8) {
            this.world.destroyBlock(b, px * 6, py * 6, 1.8, true);
            hitAny = true;
          }
        }
        if (hitAny) {
          bldg.dirty = true;
          this.world.spawnSparks(bm.x, bm.y, bm.z, 3, 9);
        }
      });
      if (bm.age >= bm.duration) this.boomerangs.splice(i, 1);
    }

    // 5. HYPER-JAVELINS & FROST LANCES — drag-scaled piercing spears!
    for (let i = this.javelins.length - 1; i >= 0; i--) {
      const j = this.javelins[i];
      j.age += dt;
      j.x += j.vx * dt;
      j.y += j.vy * dt;
      j.trail.push({ x: j.x, y: j.y, z: j.z });
      if (j.trail.length > 10) j.trail.shift();
      const spd = Math.hypot(j.vx, j.vy);
      const isFrost = j.kind === 'frostlance';

      forEachSectorBuilding(this.world.city, j.x - 3, j.x + 3, j.y - 3, j.y + 3, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, j.x, j.y, j.z, isFrost ? 2.6 : 1.9)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          const d = Math.hypot(b.x - j.x, b.y - j.y, (b.z + b.h * 0.5) - j.z);
          if (isFrost && d < 3.4) {
            b.frozen = 1.0;
          }
          if (d < (isFrost ? 2.1 : 1.7)) {
            b.hp -= spd * 18;
            hitAny = true;
            if (b.hp <= 0) {
              this.world.destroyBlock(b, j.nx * clamp(spd * 0.35, 8, 22), j.ny * clamp(spd * 0.35, 8, 22), 2.0, isFrost, false, !isFrost && spd > 50);
              j.energy -= 1.2;
            }
          }
        }
        if (hitAny) bldg.dirty = true;
      });
      if (j.age >= j.maxAge || j.energy <= 0 || Math.hypot(j.x, j.y) > 210) {
        this.javelins.splice(i, 1);
      }
    }

    // 6. SKY ANVILS — colossal steel monoliths crushing straight down!
    for (let i = this.anvils.length - 1; i >= 0; i--) {
      const a = this.anvils[i];
      a.age += dt;
      if (!a.landed) {
        a.vz = Math.max(-46, a.vz - 42 * dt);
        a.z += a.vz * dt;
        forEachSectorBuilding(this.world.city, a.x - 3.5, a.x + 3.5, a.y - 3.5, a.y + 3.5, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, a.x, a.y, a.z, 3.2)) return;
          this.world.ensureFractured(bldg);
          let hitAny = false;
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            if (Math.abs(b.x - a.x) <= a.w * 0.58 && Math.abs(b.y - a.y) <= a.d * 0.58 && b.z >= a.z - 0.6 && b.z <= a.z + a.h) {
              this.world.destroyBlock(b, (b.x - a.x) * 3.2, (b.y - a.y) * 3.2, 1.2, false);
              hitAny = true;
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        if (a.z <= 0.15) {
          a.z = 0.15;
          a.landed = true;
          this.world.explode(a.x, a.y, 0.8, 5.2, 480, { fireball: false, ejectSpeed: 12, shockScale: 1.8 });
          this.camera.addShake(6.5);
          if (this.audio) this.audio.playImpact(1.8);
        }
      } else {
        a.fadeAge += dt;
        if (a.fadeAge >= 2.2) this.anvils.splice(i, 1);
      }
    }

    // 7. GEYSERS — subterranean vertical eruption columns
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
                this.world.destroyBlock(b, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 14 + Math.random() * 4, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= g.r) d.vz = Math.max(d.vz, 15);
        }
      }
      if (g.age >= g.duration) this.geysers.splice(i, 1);
    }

    // 8. CLUSTER BOMBLETS
    for (let i = this.clusters.length - 1; i >= 0; i--) {
      const c = this.clusters[i];
      c.age += dt;
      c.vz -= 25 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      if (c.z <= 0.35 || this.world.hitTestPoint(c.x, c.y, c.z, false)) {
        if (c.bounces > 0 && c.z <= 0.35) {
          c.z = 0.35;
          c.vz = Math.abs(c.vz) * 0.45 + 4;
          c.bounces--;
          this.world.explode(c.x, c.y, 0.5, 2.2, 220, { ejectSpeed: 8, silent: true });
        } else {
          this.world.explode(c.x, c.y, Math.max(0.4, c.z), 3.1, 320, { ejectSpeed: 10 });
          this.clusters.splice(i, 1);
        }
      } else if (c.age > 4.0) {
        this.clusters.splice(i, 1);
      }
    }

    // 9. ACID CLOUDS — dissolving buildings top-down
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
                this.world.destroyBlock(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.6, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
      }
      if (a.age >= a.duration) this.acids.splice(i, 1);
    }

    // 10. SPIRAL LASER TURNTABLES
    for (let i = this.spiros.length - 1; i >= 0; i--) {
      const s = this.spiros[i];
      s.age += dt;
      s.angle += dt * 3.8;
      const rad = s.r * (0.3 + 0.7 * clamp(s.age / 1.0, 0, 1));
      for (const side of [0, Math.PI]) {
        const bx = s.x + Math.cos(s.angle + side) * rad;
        const by = s.y + Math.sin(s.angle + side) * rad;
        this.weapons._sliceLaser(bx, by, 1.5, dt * 1.4);
      }
      if (s.age >= s.duration) this.spiros.splice(i, 1);
    }

    // 11. MAGNET CORES — yank steel/glass & cars across the street, then EMP burst!
    for (let i = this.magnets.length - 1; i >= 0; i--) {
      const m = this.magnets[i];
      m.age += dt;
      if (m.age < m.duration - 0.35) {
        forEachSectorBuilding(this.world.city, m.x - m.r, m.x + m.r, m.y - m.r, m.y + m.r, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, m.x, m.y, m.z, m.r)) return;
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
                this.world.destroyBlock(b, dx * inv * 13, dy * inv * 13, 3.5, false);
              }
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          const dx = m.x - d.x, dy = m.y - d.y, dz = m.z - d.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < m.r * 1.3 && dist > 0.4) {
            d.gravLift = 0.14;
            d.vx = clamp(d.vx + (dx / dist) * 34 * dt, -15, 15);
            d.vy = clamp(d.vy + (dy / dist) * 34 * dt, -15, 15);
            d.vz = clamp(d.vz + (dz / dist) * 28 * dt, -12, 12);
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          const dx = m.x - car.x, dy = m.y - car.y;
          const d = Math.hypot(dx, dy);
          if (d < m.r * 1.3 && d > 0.4) {
            car.launched = true;
            car.vx += (dx / d) * 32 * dt;
            car.vy += (dy / d) * 32 * dt;
            car.vz += 16 * dt;
          }
        }
      } else if (!m.bursted) {
        m.bursted = true;
        this.world.explode(m.x, m.y, m.z, 6.2, 420, { fireball: false, shrapnel: true, color: 'cyan', ejectSpeed: 15 });
        if (this.audio) this.audio.playLightning();
      }
      if (m.age >= m.duration) this.magnets.splice(i, 1);
    }

    // 12. SANDWORMS / MOLES — underground tunneling eruptions!
    for (let i = this.moles.length - 1; i >= 0; i--) {
      const m = this.moles[i];
      m.age += dt;
      m.tick += dt;
      const sway = Math.sin(m.age * 7.5) * 3.5;
      m.x += (m.nx * m.speed - m.ny * sway) * dt;
      m.y += (m.ny * m.speed + m.nx * sway) * dt;
      m.trail.push({ x: m.x, y: m.y });
      if (m.trail.length > 22) m.trail.shift();
      if (m.tick >= 0.11) {
        m.tick = 0;
        this.world.explode(m.x, m.y, 0.7, 3.2, 360, { fireball: false, ejectSpeed: 10, silent: true });
        if (this.audio && Math.random() < 0.4) this.audio.playCollapse(0.7);
      }
      if (m.age >= m.duration || Math.hypot(m.x, m.y) > 205) this.moles.splice(i, 1);
    }

    // 13. BOUNCY BOMBS — skip down boulevards blasting craters on every bounce!
    for (let i = this.bouncers.length - 1; i >= 0; i--) {
      const b = this.bouncers[i];
      b.age += dt;
      b.vz -= 28 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      b.trail.push({ x: b.x, y: b.y, z: b.z });
      if (b.trail.length > 14) b.trail.shift();
      if (b.z <= 0.5) {
        b.z = 0.5;
        b.vz = Math.max(9.5, Math.abs(b.vz) * 0.78);
        b.bouncesLeft--;
        this.world.explode(b.x, b.y, 0.8, 3.4, 340, { ejectSpeed: 11 });
        this.camera.addShake(3.2);
      }
      if (b.bouncesLeft <= 0 || b.age > 6.5) this.bouncers.splice(i, 1);
    }

    // 14. GUILLOTINES — descending giant blade slicing towers cleanly in two!
    for (let i = this.guillotines.length - 1; i >= 0; i--) {
      const g = this.guillotines[i];
      g.age += dt;
      const u = clamp(g.age / (g.duration * 0.55), 0, 1);
      g.z = (1 - u * u) * 30;
      if (u >= 0.95 && !g.sliced) {
        g.sliced = true;
        const px = -g.ny, py = g.nx;
        const minX = Math.min(g.x0, g.x1) - 3;
        const maxX = Math.max(g.x0, g.x1) + 3;
        const minY = Math.min(g.y0, g.y1) - 3;
        const maxY = Math.max(g.y0, g.y1) + 3;
        forEachSectorBuilding(this.world.city, minX, maxX, minY, maxY, (bldg) => {
          const bd = bldg.bounds;
          if (bd.maxX < minX || bd.minX > maxX || bd.maxY < minY || bd.minY > maxY) return;
          this.world.ensureFractured(bldg);
          const leftHalf = [], rightHalf = [];
          for (let k = 0; k < bldg.blocks.length; k++) {
            const b = bldg.blocks[k];
            if (!b.alive) continue;
            const dx = b.x - g.x0, dy = b.y - g.y0;
            const along = dx * g.nx + dy * g.ny;
            if (along < -1.5 || along > g.len + 1.5) continue;
            const side = dx * px + dy * py;
            if (Math.abs(side) <= 0.65) {
              this.world.destroyBlock(b, px * (side >= 0 ? 3 : -3), py * (side >= 0 ? 3 : -3), 1.5, true);
            } else if (b.gz > 0) {
              if (side > 0) leftHalf.push(b);
              else rightHalf.push(b);
            }
          }
          if (leftHalf.length >= 2) this.world.spawnDicedChunk(bldg, leftHalf, px * 2.2, py * 2.2, 0.3);
          if (rightHalf.length >= 2) this.world.spawnDicedChunk(bldg, rightHalf, -px * 2.2, -py * 2.2, 0.3);
          bldg.dirty = true;
        });
        this.camera.addShake(5.5);
        if (this.audio) this.audio.playCollapse(1.4);
      }
      if (g.age >= g.duration) this.guillotines.splice(i, 1);
    }

    // 15. FIRESTORM STRIPS
    for (let i = this.napalms.length - 1; i >= 0; i--) {
      const n = this.napalms[i];
      n.age += dt;
      n.tick += dt;
      if (n.tick >= 0.14) {
        n.tick = 0;
        const steps = 6;
        for (let s = 0; s <= steps; s++) {
          const t = s / steps;
          const fx = n.x0 + (n.x1 - n.x0) * t;
          const fy = n.y0 + (n.y1 - n.y0) * t;
          if (Math.random() < 0.7) {
            this.world.spawnParticle({
              kind: 'fire', x: fx + (Math.random() - 0.5) * 2.2, y: fy + (Math.random() - 0.5) * 2.2, z: 0.5,
              vx: (Math.random() - 0.5) * 1.6, vy: (Math.random() - 0.5) * 1.6, vz: 3.5 + Math.random() * 2.5,
              size: 0.45 + Math.random() * 0.35, life: 0.45, maxLife: 0.45,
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

    // 16. TIME BOMBS (3..2..1 countdown!)
    for (let i = this.timebombs.length - 1; i >= 0; i--) {
      const tb = this.timebombs[i];
      tb.age += dt;
      const rem = Math.ceil(tb.fuse - tb.age);
      if (rem < tb.lastBeep && rem > 0) {
        tb.lastBeep = rem;
        if (this.audio) this.audio.playBeep(700 + (3 - rem) * 180);
      }
      if (tb.age >= tb.fuse) {
        this.world.flash = 0.65;
        this.world.explode(tb.x, tb.y, tb.z, 9.2, 680, {
          ignite: true, shrapnel: true, ejectSpeed: 16, shockScale: 2.2, shockWidth: 3.6,
        });
        this.camera.addShake(9.5);
        this.timebombs.splice(i, 1);
      }
    }

    // 17. CRUSH WELLS (4x hyper-gravity downward pancake!)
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
              b.hp -= (b.gz <= 2 ? 150 : 55);
              hitAny = true;
              if (b.hp <= 0) this.world.destroyBlock(b, (Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.5, -14, false);
            }
          }
          if (hitAny) bldg.dirty = true;
        });
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot((ch._comX ?? ch.x) - gw.x, (ch._comY ?? ch.y) - gw.y) <= gw.r * 1.2) {
            ch.resting = false;
            ch.vz = Math.min(ch.vz, -24);
          }
        }
      }
      if (gw.age >= gw.duration) this.gravwells.splice(i, 1);
    }

    // 18. WIND CANNONS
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
            if (b.hp <= 0) this.world.destroyBlock(b, wc.nx * clamp(wc.speed * 0.4, 8, 22), wc.ny * clamp(wc.speed * 0.4, 8, 22), 3.5, false);
          }
        }
        if (hitAny) {
          bldg.swayVelX += wc.nx * 2.4; bldg.swayVelY += wc.ny * 2.4;
          bldg.dirty = true;
        }
      });
      for (let k = 0; k < this.world.debris.length; k++) {
        const d = this.world.debris[k];
        if (Math.hypot(d.x - wc.x, d.y - wc.y) < r * 1.5) {
          d.vx = clamp(d.vx + wc.nx * wc.speed * 1.2 * dt, -26, 26);
          d.vy = clamp(d.vy + wc.ny * wc.speed * 1.2 * dt, -26, 26);
          d.vz += 5 * dt;
        }
      }
      for (let k = 0; k < this.world.city.cars.length; k++) {
        const car = this.world.city.cars[k];
        if (car.alive && Math.hypot(car.x - wc.x, car.y - wc.y) < r * 1.5) {
          car.launched = true;
          car.vx += wc.nx * wc.speed * 0.6 * dt;
          car.vy += wc.ny * wc.speed * 0.6 * dt;
          car.vz += 10 * dt;
        }
      }
      if (wc.age >= wc.duration) this.windcannons.splice(i, 1);
    }

    // 19. PLASMA WHIPS
    for (let i = this.whips.length - 1; i >= 0; i--) {
      const w = this.whips[i];
      w.age += dt;
      if (!w.snapped && w.age >= 0.08) {
        w.snapped = true;
        const px = -w.ny, py = w.nx;
        for (let s = 0; s <= 10; s++) {
          const u = s / 10;
          const arc = Math.sin(u * Math.PI) * 3.8;
          const wx = w.x0 + w.nx * w.len * u + px * arc;
          const wy = w.y0 + w.ny * w.len * u + py * arc;
          this.world.explode(wx, wy, w.z0, 2.4, 340, { fireball: false, color: 'vermilion', ejectSpeed: 10, silent: true });
        }
        this.camera.addShake(4.2);
      }
      if (w.age >= w.duration) this.whips.splice(i, 1);
    }

    // 20. CHAIN MINES
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const mn = this.mines[i];
      mn.age += dt;
      if (mn.age >= mn.fuse) {
        this.world.explode(mn.x, mn.y, 0.5, 3.4, 360, { ejectSpeed: 11 });
        this.camera.addShake(2.8);
        this.mines.splice(i, 1);
      }
    }

    // 21. DRILL SWARM DRONES — home onto nearest LIVE building bases!
    for (let i = this.swarms.length - 1; i >= 0; i--) {
      const dr = this.swarms[i];
      dr.age += dt;
      dr.tick += dt;
      let target = null, bestD = 26;
      forEachSectorBuilding(this.world.city, dr.x - 24, dr.x + 24, dr.y - 24, dr.y + 24, (b) => {
        if (b.blueprint && b.blueprint.kind === 'tree') return;
        const live = this.world.getLiveBuildingTop(b);
        if (!live) return;
        const d = Math.hypot(live.x - dr.x, live.y - dr.y);
        if (d < bestD) { bestD = d; target = live; }
      });
      if (target && bestD > 0.3) {
        dr.vx += ((target.x - dr.x) / bestD) * 38 * dt;
        dr.vy += ((target.y - dr.y) / bestD) * 38 * dt;
      }
      const sp = Math.hypot(dr.vx, dr.vy);
      if (sp > 18) { dr.vx = (dr.vx / sp) * 18; dr.vy = (dr.vy / sp) * 18; }
      dr.x += dr.vx * dt;
      dr.y += dr.vy * dt;
      if (dr.tick >= 0.12) {
        dr.tick = 0;
        this.world.explode(dr.x, dr.y, 1.0, 2.0, 240, { fireball: false, ejectSpeed: 7, silent: true });
      }
      if (dr.age >= dr.duration) this.swarms.splice(i, 1);
    }

    // 22. TESLA TRIANGLE PYLONS
    for (let i = this.pylons.length - 1; i >= 0; i--) {
      const py = this.pylons[i];
      py.age += dt;
      py.tick += dt;
      if (py.tick >= 0.18) {
        py.tick = 0;
        for (let k = 0; k < 3; k++) {
          const pA = py.pts[k], pB = py.pts[(k + 1) % 3];
          const geo = this.weapons._buildLightningPolyline(pA.x, pA.y, 3.8, pB.x, pB.y, 3.8, 7, 1.1, 0);
          this.world.electricArcs.push({
            x0: pA.x, y0: pA.y, z0: 3.8, x1: pB.x, y1: pB.y, z1: 3.8,
            pts: geo.pts, branches: [], isPrimary: false, age: 0, duration: 0.2, color: 'cyan',
          });
        }
        this.world.explode(py.cx + (Math.random() - 0.5) * 5, py.cy + (Math.random() - 0.5) * 5, 2.5, 3.6, 260, {
          fireball: false, color: 'cyan', ejectSpeed: 8.5, noCrater: true, silent: true,
        });
        if (this.audio && Math.random() < 0.4) this.audio.playLightning();
      }
      if (py.age >= py.duration) this.pylons.splice(i, 1);
    }

    // 23. WRECKING TRAINS (4-car kinetic battering train!)
    for (let i = this.trains.length - 1; i >= 0; i--) {
      const tr = this.trains[i];
      tr.age += dt;
      tr.x += tr.vx * dt;
      tr.y += tr.vy * dt;
      const spd = Math.hypot(tr.vx, tr.vy);
      const ke = (spd * spd) / (26 * 26);
      forEachSectorBuilding(this.world.city, tr.x - 4.5, tr.x + 4.5, tr.y - 4.5, tr.y + 4.5, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, tr.x, tr.y, 2.2, 3.2)) return;
        this.world.ensureFractured(bldg);
        let hitAny = false;
        for (let k = 0; k < bldg.blocks.length; k++) {
          const b = bldg.blocks[k];
          if (!b.alive) continue;
          if (Math.hypot(b.x - tr.x, b.y - tr.y) < 2.6 && b.z < 4.5) {
            b.hp -= ke * 480 * (dt * 34);
            hitAny = true;
            if (b.hp <= 0) {
              this.world.destroyBlock(b, tr.nx * clamp(spd * 0.4, 6, 18), tr.ny * clamp(spd * 0.4, 6, 18), 3.2, spd > 30);
              tr.vx *= 0.992; tr.vy *= 0.992;
            }
          }
        }
        if (hitAny) bldg.dirty = true;
      });
      if (tr.age >= tr.maxAge || spd < 4 || Math.hypot(tr.x, tr.y) > 210) this.trains.splice(i, 1);
    }

    // 24. SOLAR CRUCIBLE BEAMS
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
              b.hp -= 190;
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
  }

  // Crisp minimalist Paper/Ink rendering for all active experimental weapons
  draw(ctx, camera, theme, renderer) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Brick Vacuum Nozzle + spiraling sucked bricks!
    if (this.vacuum.active || this.vacuum.bricks.length > 0) {
      for (let i = 0; i < this.vacuum.bricks.length; i++) {
        const br = this.vacuum.bricks[i];
        const scale = clamp(1 - (br.age / br.life) * 0.72, 0.25, 1);
        const p = camera.project(br.x, br.y, br.z);
        const sz = clamp(camera.zoom * 0.55 * scale, 3, 12);
        ctx.fillStyle = theme.surface || '#ffffff';
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.25;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(br.angle);
        ctx.fillRect(-sz * 0.5, -sz * 0.5, sz, sz);
        ctx.strokeRect(-sz * 0.5, -sz * 0.5, sz, sz);
        ctx.restore();
      }
      if (this.vacuum.active) {
        const vx = this.vacuum.x, vy = this.vacuum.y, vz = this.vacuum.z;
        const pTip = camera.project(vx, vy, vz + 2.4);
        const pGround = camera.project(vx, vy, 0.08);
        // Clean ground suction boundary ring
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        renderer._strokeIsoCircle(ctx, camera, vx, vy, 0.08, 6.0, 26);
        ctx.setLineDash([]);
        // Minimalist inward suction streamlines curving up to nozzle
        ctx.globalAlpha = 0.72;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.25;
        for (let k = 0; k < 4; k++) {
          const a = this.vacuum.spin * 0.55 + (k / 4) * Math.PI * 2;
          const p0 = camera.project(vx + Math.cos(a) * 5.2, vy + Math.sin(a) * 5.2, 0.4);
          const pm = camera.project(vx + Math.cos(a + 0.5) * 2.2, vy + Math.sin(a + 0.5) * 2.2, vz + 1.1);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.quadraticCurveTo(pm.x, pm.y, pTip.x, pTip.y);
          ctx.stroke();
        }
        // Crisp nozzle intake mouth
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = theme.ink;
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(pTip.x, pTip.y, 11, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.globalAlpha = 1;
        void pGround;
      }
    }

    // 2. Shrink Ray beam
    if (this.shrinker.active) {
      const pTop = camera.project(this.shrinker.x, this.shrinker.y, 38);
      const pHit = camera.project(this.shrinker.x, this.shrinker.y, this.shrinker.z);
      ctx.strokeStyle = theme.violet;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pHit.x, pHit.y);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // 3. Pinballs
    for (const p of this.pinballs) {
      if (p.trail.length > 1) {
        ctx.strokeStyle = theme.inkSoft;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let k = 0; k < p.trail.length; k++) {
          const pt = camera.project(p.trail[k].x, p.trail[k].y, p.trail[k].z);
          if (k === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y);
        }
        ctx.stroke();
      }
      const pt = camera.project(p.x, p.y, p.z);
      const r = clamp(p.r * camera.zoom * 0.55, 6, 18);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.vermilion;
      ctx.beginPath();
      ctx.arc(pt.x - r * 0.28, pt.y - r * 0.28, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Saw Boomerangs
    for (const bm of this.boomerangs) {
      const pt = camera.project(bm.x, bm.y, bm.z);
      const r = clamp(camera.zoom * 1.15, 10, 26);
      ctx.save();
      ctx.translate(pt.x, pt.y);
      ctx.scale(1, 0.56);
      ctx.rotate(bm.spin);
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 5. Hyper-Javelins & Frost Lances
    for (const j of this.javelins) {
      const pHead = camera.project(j.x, j.y, j.z);
      const pTail = camera.project(j.x - j.nx * 7.5, j.y - j.ny * 7.5, j.z);
      ctx.strokeStyle = j.kind === 'frostlance' ? theme.ice : theme.ink;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(pTail.x, pTail.y);
      ctx.lineTo(pHead.x, pHead.y);
      ctx.stroke();
      ctx.strokeStyle = j.kind === 'frostlance' ? '#ffffff' : theme.vermilion;
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // 6. Sky Anvils
    for (const a of this.anvils) {
      const fade = a.landed ? clamp(1 - a.fadeAge / 2.2, 0, 1) : 1;
      ctx.globalAlpha = fade;
      const pTop = camera.project(a.x, a.y, a.z + a.h);
      const pBot = camera.project(a.x, a.y, a.z);
      const w = a.w * camera.zoom * 0.55;
      ctx.fillStyle = '#2d3138';
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 2.0;
      ctx.fillRect(pBot.x - w, pTop.y, w * 2, pBot.y - pTop.y);
      ctx.strokeRect(pBot.x - w, pTop.y, w * 2, pBot.y - pTop.y);
      ctx.globalAlpha = 1;
    }

    // 7. Geysers
    for (const g of this.geysers) {
      const fade = clamp(1 - g.age / g.duration, 0, 1);
      const pBot = camera.project(g.x, g.y, 0.2);
      const pTop = camera.project(g.x, g.y, 24 * Math.min(1, g.age * 4));
      const w = g.r * camera.zoom * 0.38 * fade;
      ctx.globalAlpha = fade * 0.78;
      ctx.fillStyle = theme.ice;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(pBot.x - w, pBot.y);
      ctx.lineTo(pTop.x - w * 0.65, pTop.y);
      ctx.lineTo(pTop.x + w * 0.65, pTop.y);
      ctx.lineTo(pBot.x + w, pBot.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 8. Cluster bomblets & Bouncy bombs
    for (const c of this.clusters) {
      const p = camera.project(c.x, c.y, c.z);
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    for (const b of this.bouncers) {
      const p = camera.project(b.x, b.y, b.z);
      ctx.fillStyle = theme.ink;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 9. Acid Clouds
    for (const a of this.acids) {
      const fade = a.age > a.duration - 1 ? clamp((a.duration - a.age), 0, 1) : clamp(a.age * 3, 0, 1);
      ctx.globalAlpha = fade * 0.26;
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      for (let s = 0; s <= 24; s++) {
        const ang = (s / 24) * Math.PI * 2;
        camera.proj(a.x + Math.cos(ang) * a.r, a.y + Math.sin(ang) * a.r, 0.25);
        if (s === 0) ctx.moveTo(camera.px, camera.py); else ctx.lineTo(camera.px, camera.py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = fade * 0.72;
      ctx.strokeStyle = '#15803d';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 10. Spiral Lasers
    for (const s of this.spiros) {
      const rad = s.r * (0.3 + 0.7 * clamp(s.age / 1.0, 0, 1));
      for (const side of [0, Math.PI]) {
        const bx = s.x + Math.cos(s.angle + side) * rad;
        const by = s.y + Math.sin(s.angle + side) * rad;
        const pTop = camera.project(bx, by, 38);
        const pBot = camera.project(bx, by, 0.2);
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(pTop.x, pTop.y);
        ctx.lineTo(pBot.x, pBot.y);
        ctx.stroke();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }

    // 11. Magnet Cores
    for (const m of this.magnets) {
      const pt = camera.project(m.x, m.y, m.z);
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 1.6;
      renderer._strokeIsoCircle(ctx, camera, m.x, m.y, 0.15, m.r * (1 - (m.age / m.duration) * 0.4), 24);
      ctx.fillStyle = theme.ink;
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 12. Sandworms
    for (const m of this.moles) {
      if (m.trail.length > 1) {
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 4.0;
        ctx.beginPath();
        for (let k = 0; k < m.trail.length; k++) {
          const p = camera.project(m.trail[k].x, m.trail[k].y, 0.15);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }

    // 13. Guillotines
    for (const g of this.guillotines) {
      const fade = clamp(1 - g.age / g.duration, 0, 1);
      const p0 = camera.project(g.x0, g.y0, g.z);
      const p1 = camera.project(g.x1, g.y1, g.z);
      const p2 = camera.project(g.x1, g.y1, g.z + 6);
      const p3 = camera.project(g.x0, g.y0, g.z + 6);
      ctx.globalAlpha = fade * 0.85;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 14. Time Bombs (countdown 3..2..1!)
    for (const tb of this.timebombs) {
      const p = camera.project(tb.x, tb.y, tb.z);
      const rem = Math.max(1, Math.ceil(tb.fuse - tb.age));
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.6;
      renderer._strokeIsoCircle(ctx, camera, tb.x, tb.y, 0.1, 8.8 * (0.4 + 0.6 * (tb.age / tb.fuse)), 26);
      ctx.fillStyle = theme.ink;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 12px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(rem), p.x, p.y + 0.5);
    }

    // 15. Crush Wells
    for (const gw of this.gravwells) {
      const fade = clamp(1 - gw.age / gw.duration, 0, 1);
      ctx.globalAlpha = fade * 0.78;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 2.0;
      renderer._strokeIsoCircle(ctx, camera, gw.x, gw.y, 0.12, gw.r, 26);
      ctx.globalAlpha = 1;
    }

    // 16. Wind Cannons
    for (const wc of this.windcannons) {
      const fade = clamp(1 - wc.age / wc.duration, 0, 1);
      const px = -wc.ny, py = wc.nx;
      ctx.globalAlpha = fade * 0.75;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.8;
      for (let k = -2; k <= 2; k++) {
        const pA = camera.project(wc.x + px * k * 1.4, wc.y + py * k * 1.4, 2.2);
        const pB = camera.project(wc.x + px * k * 1.4 - wc.nx * 7, wc.y + py * k * 1.4 - wc.ny * 7, 2.2);
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.lineTo(pB.x, pB.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 17. Plasma Whips
    for (const w of this.whips) {
      const fade = clamp(1 - w.age / w.duration, 0, 1);
      const px = -w.ny, py = w.nx;
      ctx.globalAlpha = fade;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 3.8 * fade;
      ctx.beginPath();
      for (let s = 0; s <= 12; s++) {
        const u = s / 12;
        const arc = Math.sin(u * Math.PI) * 3.8;
        const p = camera.project(w.x0 + w.nx * w.len * u + px * arc, w.y0 + w.ny * w.len * u + py * arc, w.z0);
        if (s === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 18. Chain Mines
    for (const mn of this.mines) {
      const p = camera.project(mn.x, mn.y, 0.2);
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 19. Drill Swarm Drones
    for (const dr of this.swarms) {
      const p = camera.project(dr.x, dr.y, dr.z);
      ctx.fillStyle = theme.ink;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // 20. Tesla Triangle Pylons
    for (const py of this.pylons) {
      for (const pt of py.pts) {
        const pBot = camera.project(pt.x, pt.y, 0.1);
        const pTop = camera.project(pt.x, pt.y, 3.8);
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 3.0;
        ctx.beginPath();
        ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y);
        ctx.stroke();
        ctx.fillStyle = theme.ice;
        ctx.beginPath();
        ctx.arc(pTop.x, pTop.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 21. Wrecking Trains (4 articulated architectural steel cars!)
    for (const tr of this.trains) {
      for (let c = 0; c < 4; c++) {
        const cx = tr.x - tr.nx * (c * 3.4);
        const cy = tr.y - tr.ny * (c * 3.4);
        const p = camera.project(cx, cy, 1.4);
        const pB = camera.project(cx - tr.nx * 2.6, cy - tr.ny * 2.6, 1.4);
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(pB.x, pB.y); ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.strokeStyle = c === 0 ? theme.vermilion : '#e8e5dc';
        ctx.lineWidth = 9.5;
        ctx.stroke();
      }
    }

    // 22. Solar Crucible Beams
    for (const sb of this.sunbeams) {
      const fade = sb.age > sb.duration - 0.5 ? clamp((sb.duration - sb.age) / 0.5, 0, 1) : 1;
      const pBot = camera.project(sb.x, sb.y, 0.1);
      const pTop = camera.project(sb.x, sb.y, 44);
      const w = sb.r * camera.zoom * 0.52;
      ctx.globalAlpha = fade * 0.28;
      ctx.fillStyle = theme.vermilion;
      ctx.fillRect(pBot.x - w, pTop.y, w * 2, pBot.y - pTop.y);
      ctx.globalAlpha = fade * 0.85;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.0;
      renderer._strokeIsoCircle(ctx, camera, sb.x, sb.y, 0.12, sb.r, 26);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }
}
