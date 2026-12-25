// Weapons Arsenal — 54 Sandbox Weapons across Direct · Heavy · Exotic · Experimental with Spatial-Sector Lazy-Fracture
import { clamp } from './math.js';
import { forEachSectorBuilding } from './city.js';
import { EXPERIMENTAL_WEAPONS, ExperimentalSystem } from './experimental.js';

export const WEAPON_CATEGORIES = [
  { id: 'direct', label: 'DIRECT' },
  { id: 'heavy', label: 'HEAVY' },
  { id: 'exotic', label: 'EXOTIC' },
  { id: 'experimental', label: 'EXPERIMENTAL' },
];

export const WEAPONS = [
  // DIRECT (8)
  {
    id: 'railgun',
    category: 'direct',
    key: '1',
    name: 'Railgun',
    hint: 'Hold & aim head-on (or drag direction) to punch clean tunnels through towers',
    mode: 'aim-dir',
    radius: 1.6,
  },
  {
    id: 'rockets',
    category: 'direct',
    key: '2',
    name: 'Rockets',
    hint: 'Hold & aim head-on into facades or bases, release for a 5-rocket salvo',
    mode: 'aim-dir',
    radius: 2.6,
  },
  {
    id: 'autocannon',
    category: 'direct',
    key: '3',
    name: 'Cannon',
    hint: 'Hold & sweep cursor to fire rapid explosive rounds head-on into facades',
    mode: 'hold-fire',
    radius: 1.75,
  },
  {
    id: 'wrecking',
    category: 'direct',
    key: '4',
    name: 'Kinetic Ram',
    hint: 'Hold & drag to aim direction & power, release to smash through towers',
    mode: 'aim-dir',
    radius: 1.85,
  },
  {
    id: 'shockwave',
    category: 'direct',
    key: '5',
    name: 'Shock Wall',
    hint: 'Hold & aim head-on to unleash a wide sonic wall shattering glass & shoving towers',
    mode: 'aim-dir',
    radius: 6.2,
  },
  {
    id: 'saw',
    category: 'direct',
    key: '6',
    name: 'Plasma Saw',
    hint: 'Hold & sweep horizontally at any height to saw skyscrapers cleanly in two',
    mode: 'hold-fire',
    radius: 1.7,
  },
  {
    id: 'boulder',
    category: 'direct',
    key: '',
    name: 'Mega Boulder',
    hint: 'Hold & drag direction to bowl a colossal monolith boulder flattening whole avenues!',
    mode: 'aim-dir',
    radius: 3.4,
  },
  {
    id: 'lasergrid',
    category: 'direct',
    key: '',
    name: 'Laser Grid',
    hint: 'Hold to aim district, release to sweep a crisscross laser cage dicing towers into cubes!',
    mode: 'aim-point',
    radius: 9.5,
  },

  // HEAVY (8)
  {
    id: 'artillery',
    category: 'heavy',
    key: '7',
    name: 'Shell',
    hint: 'Hold to aim blast arc & radius, release to drop high-explosive artillery shell',
    mode: 'aim-point',
    radius: 3.45,
  },
  {
    id: 'bunker',
    category: 'heavy',
    key: '8',
    name: 'Bunker Drill',
    hint: 'Hold to aim rooftop, release to drill deep into a building & blow it from inside',
    mode: 'aim-point',
    radius: 3.8,
  },
  {
    id: 'c4',
    category: 'heavy',
    key: '9',
    name: 'C4 Charge',
    hint: 'Hold to aim column, release to plant · Space or Detonate for sequential implosion',
    mode: 'aim-point',
    radius: 2.7,
  },
  {
    id: 'laser',
    category: 'heavy',
    key: '0',
    name: 'Orbital Laser',
    hint: 'Hold & sweep vertical white-hot beam to carve through roofs & upper floors',
    mode: 'hold-fire',
    radius: 1.6,
  },
  {
    id: 'meteors',
    category: 'heavy',
    key: '-',
    name: 'Meteors',
    hint: 'Hold & drag zone to rain 8 blazing diagonal meteorites across the district',
    mode: 'aim-dir',
    radius: 3.3,
  },
  {
    id: 'quake',
    category: 'heavy',
    key: '=',
    name: 'Seismic',
    hint: 'Hold to aim epicenter, release to send city-wide tectonic shockwaves',
    mode: 'aim-point',
    radius: 20.0,
  },
  {
    id: 'carpet',
    category: 'heavy',
    key: '[',
    name: 'Air Strike',
    hint: 'Hold & drag flight vector across the city for a rolling carpet bombing run',
    mode: 'aim-dir',
    radius: 3.2,
  },
  {
    id: 'nuke',
    category: 'heavy',
    key: '\\',
    name: 'Nova',
    hint: 'Hold to aim ground zero, release for city-scale thermobaric shockwave',
    mode: 'aim-point',
    radius: 16.0,
  },

  // EXOTIC (8)
  {
    id: 'vortex',
    category: 'exotic',
    key: ']',
    name: 'Singularity',
    hint: 'Hold to aim gravity well, release to tear towers & cars into swirling orbit',
    mode: 'aim-point',
    radius: 9.0,
  },
  {
    id: 'tether',
    category: 'exotic',
    key: '',
    name: 'Tether',
    hint: 'Drag from Building A to Building B — longer spans build up to 3.8× hydraulic whip power!',
    mode: 'tether',
    radius: 3.4,
  },
  {
    id: 'fault',
    category: 'exotic',
    key: '',
    name: 'Fault Line',
    hint: 'Hold & sketch a tectonic rift across the city to tear buildings cleanly in two!',
    mode: 'draw-path',
    radius: 2.8,
  },
  {
    id: 'ice',
    category: 'exotic',
    key: '',
    name: 'Ice Bomb',
    hint: 'Hold to aim cryo blast, release to flash-freeze towers brittle & shatter them like crystal!',
    mode: 'aim-point',
    radius: 6.4,
  },
  {
    id: 'gravbomb',
    category: 'exotic',
    key: '',
    name: 'Gravity Bomb',
    hint: 'Hold to aim gravity dome, release to rip buildings into the sky & Hyper-G SLAM them down!',
    mode: 'aim-point',
    radius: 8.5,
  },
  {
    id: 'tornado',
    category: 'exotic',
    key: '',
    name: 'Tornado',
    hint: 'Hold & drag path to unleash a roaming cyclone ripping walls & slinging cubes sky-high!',
    mode: 'aim-dir',
    radius: 6.5,
  },
  {
    id: 'lightning',
    category: 'exotic',
    key: '',
    name: 'Lightning',
    hint: 'Hold to aim skyscraper, release for chain-lightning arcing across up to 6 tall towers!',
    mode: 'aim-point',
    radius: 14.0,
  },
  {
    id: 'implosion',
    category: 'exotic',
    key: '',
    name: 'Implosion',
    hint: 'Hold longer to charge a bigger core — sucks everything inward then blasts 2× shrapnel outward!',
    mode: 'aim-point',
    radius: 10.5,
  },
  ...EXPERIMENTAL_WEAPONS,
];

export class WeaponSystem {
  constructor(world, camera, audio) {
    this.world = world;
    this.camera = camera;
    this.audio = audio;

    this.activeId = 'railgun';

    this.shells = [];
    this.drills = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.sonicWalls = [];
    this.rams = [];
    this.boulders = [];
    this.laserGrids = [];
    this.tornadoes = [];
    this.implosions = [];
    this.c4s = [];
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.saw = { active: false, x: 0, y: 0, z: 0, ox: 0, oy: 0, trail: [], tick: 0 };
    this.cannon = { active: false, x: 0, y: 0, z: 0, cooldown: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.tethers = [];
    this.faults = [];
    this.faultDraft = [];
    this.iceZones = [];
    this.gravBombs = [];

    this.hover = null;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    this.aimHoldTime = 0;

    this.experimental = new ExperimentalSystem(this);
  }

  reset(world) {
    this.world = world;
    this.shells = [];
    this.drills = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.sonicWalls = [];
    this.rams = [];
    this.boulders = [];
    this.laserGrids = [];
    this.tornadoes = [];
    this.implosions = [];
    this.c4s = [];
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.saw = { active: false, x: 0, y: 0, z: 0, ox: 0, oy: 0, trail: [], tick: 0 };
    this.cannon = { active: false, x: 0, y: 0, z: 0, cooldown: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.tethers = [];
    this.faults = [];
    this.faultDraft = [];
    this.iceZones = [];
    this.gravBombs = [];
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    if (this.experimental) this.experimental.reset(world);
    if (this.audio) this.audio.stopLaser();
  }

  clearTransient() {
    this.shells = [];
    this.drills = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.sonicWalls = [];
    this.rams = [];
    this.boulders = [];
    this.laserGrids = [];
    this.tornadoes = [];
    this.implosions = [];
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.tethers = [];
    this.faults = [];
    this.faultDraft = [];
    this.iceZones = [];
    this.gravBombs = [];
    this.laser.active = false;
    this.saw.active = false;
    this.cannon.active = false;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    if (this.experimental) this.experimental.clearTransient();
    if (this.audio) this.audio.stopLaser();
  }

  getActiveWeapon() {
    return WEAPONS.find((w) => w.id === this.activeId) || WEAPONS[0];
  }

  setWeapon(id) {
    this.activeId = id;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    this.faultDraft = [];
    this.laser.active = false;
    this.saw.active = false;
    this.cannon.active = false;
    if (this.experimental) this.experimental.onHoldEnd();
    if (this.audio) this.audio.stopLaser();
  }

  computeHeadOnVector(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 1.35) {
      const nx = dx / dist;
      const ny = dy / dist;
      const z = Math.max(0.55, start.z);
      const speedMult = clamp(0.65 + (dist - 1.35) * 0.115, 0.7, 3.0);
      return {
        customDrag: true,
        ox: start.x,
        oy: start.y,
        oz: z,
        tx: end.x,
        ty: end.y,
        tz: z,
        nx,
        ny,
        dist,
        speedMult,
      };
    }

    const fwd = this.camera.forwardHorizontal();
    const target = end || start;
    const z = Math.max(0.55, target.z);
    const launchBack = 30;
    return {
      customDrag: false,
      ox: target.x - fwd.x * launchBack,
      oy: target.y - fwd.y * launchBack,
      oz: z,
      tx: target.x,
      ty: target.y,
      tz: z,
      nx: fwd.x,
      ny: fwd.y,
      dist: launchBack,
      speedMult: 1.0,
    };
  }

  onPointerDown(hit) {
    const w = this.getActiveWeapon();
    this.hover = hit;

    if (w.mode === 'hold-fire') {
      if (w.id === 'laser') {
        this.laser.active = true;
        this.laser.x = hit.x;
        this.laser.y = hit.y;
        this.laser.z = Math.max(0, hit.z);
        this.laser.trail = [{ x: hit.x, y: hit.y, z: Math.max(0, hit.z), age: 0 }];
        if (this.audio) this.audio.startLaser();
        this._sliceLaser(hit.x, hit.y, Math.max(0, hit.z), 0.05);
      } else if (w.id === 'saw') {
        const fwd = this.camera.forwardHorizontal();
        this.saw.active = true;
        this.saw.x = hit.x;
        this.saw.y = hit.y;
        this.saw.z = Math.max(0.45, hit.z);
        this.saw.ox = hit.x - fwd.x * 26;
        this.saw.oy = hit.y - fwd.y * 26;
        this.saw.trail = [{ x: hit.x, y: hit.y, z: this.saw.z, age: 0 }];
        if (this.audio) this.audio.startLaser();
        this._sliceHorizontalSaw(hit.x, hit.y, this.saw.z, 0.05);
      } else if (w.id === 'autocannon') {
        this.cannon.active = true;
        this.cannon.x = hit.x;
        this.cannon.y = hit.y;
        this.cannon.z = hit.z;
        this.cannon.cooldown = 0;
        this._fireCannonRound(hit);
      } else if (this.experimental && this.experimental.onHoldStart(w.id, hit)) {
        return;
      }
      return;
    }

    this.aiming = true;
    this.aimHoldTime = 0;
    this.aimStart = { ...hit };
    this.aimCurrent = { ...hit };
    if (w.mode === 'draw-path') {
      this.faultDraft = [{ x: hit.x, y: hit.y }];
    }
  }

  onPointerMove(hit) {
    this.hover = hit;
    if (this.aiming) {
      this.aimCurrent = { ...hit };
      if (this.activeId === 'fault' && this.faultDraft.length < 40) {
        const last = this.faultDraft[this.faultDraft.length - 1];
        if (!last || Math.hypot(hit.x - last.x, hit.y - last.y) >= 1.8) {
          this.faultDraft.push({ x: hit.x, y: hit.y });
        }
      }
    }
    if (this.laser.active) {
      this.laser.x = hit.x;
      this.laser.y = hit.y;
      this.laser.z = Math.max(0, hit.z);
    }
    if (this.saw.active) {
      const fwd = this.camera.forwardHorizontal();
      this.saw.x = hit.x;
      this.saw.y = hit.y;
      this.saw.z = Math.max(0.45, hit.z);
      this.saw.ox = hit.x - fwd.x * 26;
      this.saw.oy = hit.y - fwd.y * 26;
    }
    if (this.cannon.active) {
      this.cannon.x = hit.x;
      this.cannon.y = hit.y;
      this.cannon.z = hit.z;
    }
    if (this.experimental) {
      this.experimental.onHoldMove(hit);
    }
  }

  onPointerUp(hit) {
    const w = this.getActiveWeapon();

    if (this.laser.active || this.saw.active) {
      this.laser.active = false;
      this.saw.active = false;
      if (this.audio) this.audio.stopLaser();
    }
    if (this.cannon.active) {
      this.cannon.active = false;
    }
    if (this.experimental) {
      this.experimental.onHoldEnd();
    }

    if (!this.aiming) return;
    const start = this.aimStart;
    const end = hit || this.aimCurrent || start;
    const draft = this.faultDraft;
    const holdTime = this.aimHoldTime || 0;
    this.aiming = false;
    this.aimHoldTime = 0;
    this.aimStart = null;
    this.aimCurrent = null;
    this.faultDraft = [];

    if (w.mode === 'aim-dir') {
      this._fireDirectionalWeapon(w.id, start, end);
    } else if (w.mode === 'aim-point') {
      this._firePointWeapon(w.id, end, holdTime);
    } else if (w.mode === 'tether') {
      this._launchTether(start, end);
    } else if (w.mode === 'draw-path') {
      this._launchFaultLine(draft, start, end);
    }
  }

  _fireDirectionalWeapon(id, start, end) {
    const vec = this.computeHeadOnVector(start, end);

    if (id === 'railgun') {
      this._fireRailgun(vec);
    } else if (id === 'rockets') {
      const perpX = -vec.ny;
      const perpY = vec.nx;
      const speed = vec.customDrag ? clamp(28 + vec.dist * 2.2, 32, 78) : 46;
      const power = vec.customDrag ? clamp(220 + vec.dist * 9.5, 240, 440) : 285;
      for (let i = 0; i < 5; i++) {
        const spread = (i - 2) * 0.65;
        const delay = i * 0.05;
        const sx = vec.ox + perpX * spread * 1.15;
        const sy = vec.oy + perpY * spread * 1.15;
        const sz = Math.max(0.55, vec.oz + (Math.random() - 0.5) * 0.45);
        const tx = vec.tx + perpX * spread + (Math.random() - 0.5) * 0.25;
        const ty = vec.ty + perpY * spread + (Math.random() - 0.5) * 0.25;
        const tz = Math.max(0.55, vec.tz + (Math.random() - 0.5) * 0.3);
        const ddx = tx - sx, ddy = ty - sy, ddz = tz - sz;
        const len = Math.max(0.5, Math.hypot(ddx, ddy, ddz));

        this.directProjectiles.push({
          kind: 'rocket',
          x: sx,
          y: sy,
          z: sz,
          vx: (ddx / len) * speed,
          vy: (ddy / len) * speed,
          vz: (ddz / len) * speed,
          delay,
          maxDist: Math.max(len + 8, 42),
          traveled: 0,
          radius: 2.65,
          power,
          trail: [],
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'wrecking') {
      if (!vec.customDrag) {
        const speed = 38;
        this.rams.push({
          x: vec.ox + vec.nx * 10,
          y: vec.oy + vec.ny * 10,
          z: Math.max(1.2, vec.tz),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 1.0,
          r: 1.25,
          energy: 40,
          age: 0,
          trail: [],
        });
      } else {
        // Drag further = faster & heavier kinetic battering ram!
        const speed = clamp(14 + vec.dist * 2.4, 16, 66);
        const energy = clamp(24 + vec.dist * 2.8, 28, 96);
        this.rams.push({
          x: start.x,
          y: start.y,
          z: Math.max(1.2, start.z),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 1.4,
          r: 1.25,
          energy,
          age: 0,
          trail: [],
        });
      }
      if (this.audio) this.audio.playImpact(1.4);
    } else if (id === 'shockwave') {
      const ox = vec.customDrag ? start.x : vec.tx - vec.nx * 14;
      const oy = vec.customDrag ? start.y : vec.ty - vec.ny * 14;
      const speed = vec.customDrag ? clamp(20 + vec.dist * 1.6, 22, 56) : 32;
      this.sonicWalls.push({
        x: ox,
        y: oy,
        z: Math.max(1.2, vec.tz),
        nx: vec.nx,
        ny: vec.ny,
        speed,
        halfWidth: 6.2,
        age: 0,
        duration: 1.45,
        hitBlocks: new Set(),
      });
      this.camera.addShake(4.8);
      if (this.audio) this.audio.playSonic();
    } else if (id === 'meteors') {
      const nx = vec.nx;
      const ny = vec.ny;
      const perpX = -ny;
      const perpY = nx;
      const span = vec.customDrag ? clamp(vec.dist, 8, 34) : 16;
      const cx = (start.x + end.x) * 0.5;
      const cy = (start.y + end.y) * 0.5;
      for (let i = 0; i < 8; i++) {
        const along = (i / 7 - 0.5) * span + (Math.random() - 0.5) * 2.5;
        const side = (Math.random() - 0.5) * 7.0;
        const tx = cx + nx * along + perpX * side;
        const ty = cy + ny * along + perpY * side;
        this.shells.push({
          kind: 'meteor',
          x: tx - nx * 16 - 10,
          y: ty - ny * 16 - 10,
          z: 38 + i * 3.5,
          tx,
          ty,
          tz: 0.5,
          t: -i * 0.13,
          duration: 0.5,
          sx: tx - nx * 16 - 10,
          sy: ty - ny * 16 - 10,
          sz: 38 + i * 3.5,
          radius: 3.35,
          power: 390,
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'carpet') {
      const nx = vec.nx;
      const ny = vec.ny;
      const runLen = vec.customDrag ? clamp(vec.dist, 14, 46) : 24;
      const midX = (start.x + end.x) * 0.5;
      const midY = (start.y + end.y) * 0.5;
      const sx = midX - nx * (runLen * 0.5 + 12);
      const sy = midY - ny * (runLen * 0.5 + 12);
      const bombs = 11;
      this.jets.push({
        x: sx,
        y: sy,
        sx,
        sy,
        nx,
        ny,
        speed: (runLen + 28) / 1.55,
        age: 0,
        duration: 1.65,
        nextDrop: 0.2,
        dropInterval: 0.92 / bombs,
        dropsLeft: bombs,
      });
      if (this.audio) this.audio.playBeep(620);
    } else if (id === 'boulder') {
      // Colossal rolling monolith boulder: further drag = much faster kinetic smash!
      const speed = vec.customDrag ? clamp(12 + vec.dist * 2.25, 14, 64) : 34;
      const ox = vec.customDrag ? start.x : vec.tx - vec.nx * 16;
      const oy = vec.customDrag ? start.y : vec.ty - vec.ny * 16;
      this.boulders.push({
        x: ox,
        y: oy,
        z: 3.1,
        vx: vec.nx * speed,
        vy: vec.ny * speed,
        nx: vec.nx,
        ny: vec.ny,
        r: 3.1,
        rollAngle: 0,
        age: 0,
        trailTick: 0,
      });
      this.world.pushEvent('MEGA BOULDER STRIKE!', false);
      this.camera.addShake(clamp(speed * 0.09, 2.0, 5.4));
      if (this.audio) this.audio.playBoulder();
    } else if (id === 'tornado') {
      // Roaming architectural cyclone funnel ripping facades & slinging cubes skyward!
      const spd = vec.customDrag ? clamp(4.5 + vec.dist * 0.35, 5.5, 14.0) : 7.5;
      this.tornadoes.push({
        x: start.x,
        y: start.y,
        nx: vec.nx,
        ny: vec.ny,
        speed: spd,
        radius: 6.6,
        age: 0,
        duration: 6.2,
        spin: 0,
        swayPhase: Math.random() * Math.PI * 2,
      });
      if (this.tornadoes.length > 3) this.tornadoes.shift();
      this.world.pushEvent('CYCLONE TOUCHDOWN!', false);
      this.camera.addShake(3.6);
      if (this.audio) this.audio.playTornado();
    } else if (this.experimental) {
      this.experimental.fireDirectional(id, start, end, vec);
    }
  }

  _fireRailgun(vec) {
    // AABB-first Railgun: fires at exact elevation vec.oz matching aiming sightline!
    const beamLen = 68;
    const x0 = vec.ox;
    const y0 = vec.oy;
    const z0 = Math.max(0.55, vec.oz);

    const affected = new Map();
    const pierceRadius = 1.55;
    const candidates = [];
    const beamMaxX = x0 + vec.nx * beamLen;
    const beamMaxY = y0 + vec.ny * beamLen;
    const padB = pierceRadius * 2 + 8;

    forEachSectorBuilding(
      this.world.city,
      Math.min(x0, beamMaxX) - padB,
      Math.max(x0, beamMaxX) + padB,
      Math.min(y0, beamMaxY) - padB,
      Math.max(y0, beamMaxY) + padB,
      (bldg) => {
        const bd = bldg.bounds;
        if (z0 < bd.minZ - pierceRadius * 1.5 || z0 > bd.maxZ + pierceRadius * 1.5) return;
        // Fast ray-to-building-center XY distance reject
        const vx = bd.cx - x0;
        const vy = bd.cy - y0;
        const proj = vx * vec.nx + vy * vec.ny;
        const bRad = Math.hypot(bd.maxX - bd.minX, bd.maxY - bd.minY) * 0.5 + pierceRadius * 1.5;
        if (proj < -bRad || proj > beamLen + bRad) return;
        const perp = Math.abs(-vx * vec.ny + vy * vec.nx);
        if (perp > bRad) return;

        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.alive) continue;
          const bx = b.x + (b.sagX || 0);
          const by = b.y + (b.sagY || 0);
          const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
          const bvx = bx - x0;
          const bvy = by - y0;
          const bProj = bvx * vec.nx + bvy * vec.ny;
          if (bProj < 0 || bProj > beamLen) continue;
          const cx = x0 + vec.nx * bProj;
          const cy = y0 + vec.ny * bProj;
          const dist3D = Math.hypot(bx - cx, by - cy, bz - z0);
          if (dist3D <= pierceRadius * 1.45) {
            candidates.push({ b, proj: bProj, dist3D, cx, cy });
          }
        }
      }
    );

    candidates.sort((a, b) => a.proj - b.proj);

    let kineticEnergy = 1650; // Strong, crisp piercing punch straight through a skyscraper!
    let endProj = beamLen;

    for (let i = 0; i < candidates.length; i++) {
      const c = candidates[i];
      if (kineticEnergy <= 30) break;
      const b = c.b;
      const falloff = clamp(1 - c.dist3D / (pierceRadius * 1.5), 0.28, 1);
      const rawDmg = Math.min(460, kineticEnergy * 0.55) * falloff;
      const resist = b.material === 'jade' ? 1.35 : b.material === 'steel' ? 1.25 : b.material === 'glass' ? 0.42 : 0.9;

      b.hp -= rawDmg;
      b.scorch = clamp(b.scorch + 0.55 * falloff, 0, 1);
      if (!affected.has(b.buildingId)) {
        affected.set(b.buildingId, { x: c.cx, y: c.cy, z: z0 });
      }

      kineticEnergy -= Math.min(b.maxHp * 0.55, rawDmg) * resist * 0.44;

      if (b.hp <= 0) {
        this.world.destroyBlock(
          b,
          vec.nx * 9.5 + (b.x - c.cx) * 2.0,
          vec.ny * 9.5 + (b.y - c.cy) * 2.0,
          1.4 + (Math.random() - 0.5) * 1.6,
          true
        );
      }

      if (kineticEnergy <= 30) {
        endProj = c.proj + 1.4;
      }
    }

    for (const [bId, imp] of affected.entries()) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        bldg.swayVelX += vec.nx * 1.25;
        bldg.swayVelY += vec.ny * 1.25;
        bldg.lastImpact = imp;
        bldg.dirty = true;
      }
    }

    const x1 = x0 + vec.nx * endProj;
    const y1 = y0 + vec.ny * endProj;

    this.railBeams.push({
      x0, y0, z0,
      x1, y1, z1: z0,
      nx: vec.nx,
      ny: vec.ny,
      age: 0,
      duration: 0.48,
    });

    for (let s = 4; s < endProj; s += 8) {
      this.world.shockwaves.push({
        x: x0 + vec.nx * s,
        y: y0 + vec.ny * s,
        z: z0,
        r: 0.2,
        maxR: 2.5,
        speed: 18,
        alpha: 0.84,
        color: 'vermilion',
        width: 1.5,
      });
    }

    this.camera.addShake(5.0);
    if (this.audio) this.audio.playRailgun();
  }

  _fireCannonRound(target) {
    const fwd = this.camera.forwardHorizontal();
    const tz = Math.max(0.45, target.z);
    const sx = target.x - fwd.x * 34 + (Math.random() - 0.5) * 0.35;
    const sy = target.y - fwd.y * 34 + (Math.random() - 0.5) * 0.35;
    const sz = tz + 0.8 + (Math.random() - 0.5) * 0.3;
    const dx = target.x - sx + (Math.random() - 0.5) * 0.32;
    const dy = target.y - sy + (Math.random() - 0.5) * 0.32;
    const dz = tz - sz;
    const len = Math.max(0.5, Math.hypot(dx, dy, dz));
    const speed = 68;

    this.directProjectiles.push({
      kind: 'cannon',
      x: sx,
      y: sy,
      z: sz,
      vx: (dx / len) * speed,
      vy: (dy / len) * speed,
      vz: (dz / len) * speed,
      delay: 0,
      maxDist: len + 4,
      traveled: 0,
      radius: 1.75,
      power: 215,
      trail: [],
    });

    if (this.audio) this.audio.playCannon();
  }

  _firePointWeapon(id, hit, holdTime = 0) {
    if (id === 'artillery') {
      const startZ = hit.z + 34;
      const offsetX = -6.0 + (Math.random() - 0.5) * 2.5;
      const offsetY = -6.0 + (Math.random() - 0.5) * 2.5;
      this.shells.push({
        kind: 'artillery',
        x: hit.x + offsetX,
        y: hit.y + offsetY,
        z: startZ,
        tx: hit.x,
        ty: hit.y,
        tz: hit.z,
        t: 0,
        duration: 0.4,
        sx: hit.x + offsetX,
        sy: hit.y + offsetY,
        sz: startZ,
        radius: 3.45,
        power: 440,
      });
      if (this.audio) this.audio.playBeep(480);
    } else if (id === 'bunker') {
      const startZ = hit.z + 36;
      this.shells.push({
        kind: 'bunker',
        x: hit.x,
        y: hit.y,
        z: startZ,
        tx: hit.x,
        ty: hit.y,
        tz: hit.z,
        t: 0,
        duration: 0.36,
        sx: hit.x,
        sy: hit.y,
        sz: startZ,
        radius: 3.85,
        power: 560,
      });
      if (this.audio) this.audio.playBeep(390);
    } else if (id === 'c4') {
      const idx = this.c4s.length + 1;
      this.c4s.push({
        index: idx,
        x: hit.x + (hit.normal ? hit.normal.x * 0.08 : 0),
        y: hit.y + (hit.normal ? hit.normal.y * 0.08 : 0),
        z: hit.z + (hit.normal ? hit.normal.z * 0.08 : 0.06),
        block: hit.block || null,
        buildingId: hit.building ? hit.building.id : null,
        pulse: 0,
      });
      if (this.audio) this.audio.playBeep(880 + idx * 35);
    } else if (id === 'quake') {
      this.quakes.push({
        x: hit.x,
        y: hit.y,
        r: 0.4,
        maxR: 40,
        speed: 19.0,
        hitBuildings: new Set(),
        age: 0,
      });
      this.camera.addShake(6.5);
      if (this.audio) this.audio.playQuake();
    } else if (id === 'vortex') {
      this.vortices.push({
        x: hit.x,
        y: hit.y,
        z: Math.max(4.8, hit.z + 3.4),
        age: 0,
        duration: 3.0,
        radius: 9.0,
        spin: 0,
      });
      if (this.audio) this.audio.playVortex();
    } else if (id === 'nuke') {
      this.shells.push({
        kind: 'nuke',
        x: hit.x,
        y: hit.y,
        z: hit.z + 44,
        tx: hit.x,
        ty: hit.y,
        tz: Math.max(0.5, hit.z),
        t: 0,
        duration: 0.85,
        sx: hit.x,
        sy: hit.y,
        sz: hit.z + 44,
        radius: 16.0,
        power: 860,
      });
      if (this.audio) this.audio.playBeep(320);
    } else if (id === 'ice') {
      this.shells.push({
        kind: 'ice',
        x: hit.x - 3.0,
        y: hit.y - 3.0,
        z: hit.z + 28,
        tx: hit.x,
        ty: hit.y,
        tz: Math.max(0.3, hit.z),
        t: 0,
        duration: 0.42,
        sx: hit.x - 3.0,
        sy: hit.y - 3.0,
        sz: hit.z + 28,
        radius: 6.4,
        power: 0,
      });
      if (this.audio) this.audio.playBeep(1180);
    } else if (id === 'gravbomb') {
      this.shells.push({
        kind: 'gravbomb',
        x: hit.x - 2.4,
        y: hit.y - 2.4,
        z: hit.z + 30,
        tx: hit.x,
        ty: hit.y,
        tz: Math.max(0.3, hit.z),
        t: 0,
        duration: 0.46,
        sx: hit.x - 2.4,
        sy: hit.y - 2.4,
        sz: hit.z + 30,
        radius: 8.5,
        power: 0,
      });
      if (this.audio) this.audio.playBeep(460);
    } else if (id === 'lasergrid') {
      // Sweeping crisscross laser cage slicing buildings cleanly into solid tumbling chunks (never evaporating!)
      this.laserGrids.push({
        x: hit.x,
        y: hit.y,
        half: 9.5,
        age: 0,
        duration: 1.35,
        lastBand: 999,
        dicedBands: new Set(),
      });
      this.world.pushEvent('LASER GRID DICE!', false);
      this.camera.addShake(3.2);
      if (this.audio) this.audio.playRailgun();
    } else if (id === 'lightning') {
      this._strikeChainLightning(hit.x, hit.y, Math.max(1.0, hit.z), hit.building || null);
    } else if (id === 'implosion') {
      // Chargeable Black-Hole Implosion: bigger charge sucks in way more -> bursts 2x lethal shrapnel outward!
      const chargeScale = clamp(1.0 + holdTime * 0.72, 1.0, 2.2);
      const radius = 10.5 * chargeScale;
      const suckDur = 1.08 + (chargeScale - 1.0) * 0.42;
      this.implosions.push({
        x: hit.x,
        y: hit.y,
        z: Math.max(3.6, hit.z + 2.5),
        radius,
        chargeScale,
        absorbedMass: 0,
        age: 0,
        suckDur,
        bursted: false,
        endDur: suckDur + 0.55,
      });
      this.world.pushEvent(chargeScale >= 1.55 ? `MEGA IMPLOSION ${chargeScale.toFixed(1)}×!` : 'IMPLOSION CORE!', chargeScale >= 1.55);
      this.camera.addShake(3.4 * chargeScale);
      if (this.audio) this.audio.playImplosion(false);
    } else if (this.experimental) {
      this.experimental.firePoint(id, hit, holdTime);
    }
  }

  detonateC4() {
    if (this.c4s.length === 0) return false;
    const list = this.c4s.slice();
    this.c4s = [];
    for (let i = 0; i < list.length; i++) {
      this.c4DetonateQueue.push({ ...list[i], delay: i * 0.085 });
    }
    return true;
  }

  clearC4() {
    this.c4s = [];
  }

  _sliceLaser(lx, ly, lz, dt) {
    const affectedBuildings = new Set();
    const cutRadius = 1.15;

    forEachSectorBuilding(this.world.city, lx - cutRadius - 1, lx + cutRadius + 1, ly - cutRadius - 1, ly + cutRadius + 1, (bldg) => {
      const bd = bldg.bounds;
      if (lx < bd.minX - cutRadius || lx > bd.maxX + cutRadius || ly < bd.minY - cutRadius || ly > bd.maxY + cutRadius) {
        return;
      }
      if (bd.maxZ < lz - 2.8) return;

      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const bx = b.x + (b.sagX || 0);
        const by = b.y + (b.sagY || 0);
        const bz = b.z + (b.sagZ || 0);
        const d2 = Math.hypot(bx - lx, by - ly);
        if (d2 > cutRadius) continue;
        // Cut precisely around the touched point & drill cleanly down through touched top faces
        if (bz + b.h < lz - 2.8) continue;

        const factor = clamp(1 - d2 / cutRadius, 0.45, 1);
        b.hp -= 860 * factor * dt;
        b.scorch = clamp(b.scorch + dt * 4.8, 0, 1);
        b.burn = Math.max(b.burn, 2.5);

        if (b.hp <= 0) {
          this.world.destroyBlock(
            b,
            (bx - lx) * 3.5 + (Math.random() - 0.5) * 1.4,
            (by - ly) * 3.5 + (Math.random() - 0.5) * 1.4,
            1.6,
            true
          );
          affectedBuildings.add(b.buildingId);
        }
      }
    });

    for (const bId of affectedBuildings) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        bldg.lastImpact = { x: lx, y: ly, z: lz };
        bldg.dirty = true;
      }
    }

    if (Math.random() < 0.7) {
      this.world.spawnParticle({
        kind: 'fire',
        x: lx + (Math.random() - 0.5) * 0.3,
        y: ly + (Math.random() - 0.5) * 0.3,
        z: Math.max(0.2, lz + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 3.2,
        vy: (Math.random() - 0.5) * 3.2,
        vz: 2.2 + Math.random() * 3.0,
        size: 0.22 + Math.random() * 0.22,
        life: 0.28 + Math.random() * 0.25,
        maxLife: 0.53,
      });
      if (affectedBuildings.size > 0) {
        this.world.spawnSparks(lx, ly, Math.max(0.3, lz), 2, 7.5);
      }
    }

    this.laser.tick += dt;
    if (this.laser.tick > 0.08) {
      this.laser.tick = 0;
      this.world.craters.push({
        x: lx,
        y: ly,
        r: 0.72,
        baseAlpha: 0.72,
        alpha: 0.72,
        scale: 1.0,
        age: 0,
        lifetime: 12 + Math.random() * 4,
        seed: Math.floor(Math.random() * 1e6),
      });
      if (this.world.craters.length > 65) this.world.craters.shift();
    }
  }

  _sliceHorizontalSaw(sx, sy, sz, dt) {
    const affected = new Set();
    const fwd = this.camera.forwardHorizontal();

    forEachSectorBuilding(this.world.city, sx - 7, sx + 7, sy - 7, sy + 7, (bldg) => {
      const bd = bldg.bounds;
      if (sz < bd.minZ - 0.9 || sz > bd.maxZ + 0.9) return;
      if (Math.hypot(bd.cx - sx, bd.cy - sy) > Math.hypot(bd.maxX - bd.minX, bd.maxY - bd.minY) * 0.5 + 5.5) {
        return;
      }

      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const bx = b.x + (b.sagX || 0);
        const by = b.y + (b.sagY || 0);
        const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
        if (Math.abs(bz - sz) > 0.72) continue;

        const dx = bx - sx;
        const dy = by - sy;
        const along = dx * fwd.x + dy * fwd.y;
        if (along < -1.0 || along > 3.8) continue;
        const perp = Math.abs(-dx * fwd.y + dy * fwd.x);
        if (perp > 0.92) continue;

        const factor = clamp(1 - perp / 1.0, 0.45, 1);
        b.hp -= 920 * factor * dt;
        b.scorch = clamp(b.scorch + dt * 5.0, 0, 1);
        b.burn = Math.max(b.burn, 2.0);
        if (b.hp <= 0) {
          this.world.destroyBlock(b, fwd.x * 5.2, fwd.y * 5.2, 0.8, true);
          affected.add(b.buildingId);
        }
      }
    });

    for (const bId of affected) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        bldg.lastImpact = { x: sx, y: sy, z: sz };
        bldg.dirty = true;
      }
    }

    if (Math.random() < 0.75) {
      this.world.spawnParticle({
        kind: 'fire',
        x: sx + (Math.random() - 0.5) * 0.5,
        y: sy + (Math.random() - 0.5) * 0.5,
        z: sz,
        vx: -fwd.x * 3 + (Math.random() - 0.5) * 3,
        vy: -fwd.y * 3 + (Math.random() - 0.5) * 3,
        vz: 1.5 + Math.random() * 2.5,
        size: 0.22 + Math.random() * 0.22,
        life: 0.25 + Math.random() * 0.22,
        maxLife: 0.47,
      });
      if (affected.size > 0) {
        this.world.spawnSparks(sx, sy, sz, 2, 7.8);
      }
    }
  }

  update(dt) {
    if (this.aiming) {
      this.aimHoldTime = Math.min(2.2, (this.aimHoldTime || 0) + dt);
    }
    // 1. C4 sequential detonation
    for (let i = 0; i < this.c4s.length; i++) {
      const c = this.c4s[i];
      c.pulse += dt * 5.2;
      if (c.block && !c.block.alive) {
        c.z = Math.max(0.08, c.z - dt * 6);
      }
    }
    for (let i = this.c4DetonateQueue.length - 1; i >= 0; i--) {
      const q = this.c4DetonateQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.world.explode(q.x, q.y, q.z, 2.75, 540, {
          ignite: true,
          ejectSpeed: 10.5,
          craterScale: 0.48,
        });
        this.camera.addShake(3.6);
        this.c4DetonateQueue.splice(i, 1);
      }
    }

    // 2. Orbital Laser & Horizontal Plasma Saw
    if (this.laser.active) {
      this._sliceLaser(this.laser.x, this.laser.y, this.laser.z, dt);
      const last = this.laser.trail[this.laser.trail.length - 1];
      if (!last || Math.hypot(last.x - this.laser.x, last.y - this.laser.y) > 0.24) {
        this.laser.trail.push({ x: this.laser.x, y: this.laser.y, z: this.laser.z, age: 0 });
      }
    }
    for (let i = this.laser.trail.length - 1; i >= 0; i--) {
      this.laser.trail[i].age += dt;
      if (this.laser.trail[i].age > 0.65) this.laser.trail.splice(i, 1);
    }

    if (this.saw.active) {
      this._sliceHorizontalSaw(this.saw.x, this.saw.y, this.saw.z, dt);
      const last = this.saw.trail[this.saw.trail.length - 1];
      if (!last || Math.hypot(last.x - this.saw.x, last.y - this.saw.y) > 0.24) {
        this.saw.trail.push({ x: this.saw.x, y: this.saw.y, z: this.saw.z, age: 0 });
      }
    }
    for (let i = this.saw.trail.length - 1; i >= 0; i--) {
      this.saw.trail[i].age += dt;
      if (this.saw.trail[i].age > 0.55) this.saw.trail.splice(i, 1);
    }

    // 3. Head-On Autocannon rapid fire
    if (this.cannon.active) {
      this.cannon.cooldown -= dt;
      if (this.cannon.cooldown <= 0) {
        this.cannon.cooldown = 0.07;
        this._fireCannonRound({ x: this.cannon.x, y: this.cannon.y, z: this.cannon.z });
      }
    }

    // 4. Direct-fire head-on projectiles (Rockets & Cannon rounds) using lazy hitTestPoint!
    for (let i = this.directProjectiles.length - 1; i >= 0; i--) {
      const p = this.directProjectiles[i];
      if (p.delay > 0) {
        p.delay -= dt;
        continue;
      }

      const stepX = p.vx * dt;
      const stepY = p.vy * dt;
      const stepZ = p.vz * dt;
      p.x += stepX;
      p.y += stepY;
      p.z += stepZ;
      p.traveled += Math.hypot(stepX, stepY, stepZ);

      p.trail.push({ x: p.x, y: p.y, z: p.z });
      if (p.trail.length > (p.kind === 'rocket' ? 10 : 5)) p.trail.shift();

      if (p.kind === 'rocket' && Math.random() < dt * 26) {
        this.world.spawnParticle({
          kind: 'smoke',
          x: p.x,
          y: p.y,
          z: p.z,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          vz: 0.4,
          size: 0.22,
          life: 0.45,
          maxLife: 0.45,
        });
      }

      const hit = this.world.hitTestPoint(p.x, p.y, p.z, true);
      if (hit || p.z <= 0.1 || p.traveled >= p.maxDist) {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        this.world.explode(p.x, p.y, Math.max(0.2, p.z), p.radius, p.power, {
          ignite: p.kind === 'rocket',
          ejectSpeed: p.kind === 'rocket' ? 13.0 : 9.5,
          dirX: (p.vx / speed) * 5.2,
          dirY: (p.vy / speed) * 5.2,
          silent: p.kind === 'cannon',
          craterScale: p.kind === 'cannon' ? 0.36 : 0.56,
        });
        this.camera.addShake(p.kind === 'rocket' ? 3.2 : 0.7);
        this.directProjectiles.splice(i, 1);
      }
    }

    // 5. Head-On Shock Walls sweeping through avenues (AABB-filtered lazy fracture!)
    for (let i = this.sonicWalls.length - 1; i >= 0; i--) {
      const sw = this.sonicWalls[i];
      sw.age += dt;
      sw.x += sw.nx * sw.speed * dt;
      sw.y += sw.ny * sw.speed * dt;

      const affected = new Set();
      const swPad = sw.halfWidth + 8;
      forEachSectorBuilding(this.world.city, sw.x - swPad, sw.x + swPad, sw.y - swPad, sw.y + swPad, (bldg) => {
        const bd = bldg.bounds;
        const bRad = Math.hypot(bd.maxX - bd.minX, bd.maxY - bd.minY) * 0.5;
        const dxB = bd.cx - sw.x;
        const dyB = bd.cy - sw.y;
        if (Math.abs(dxB * sw.nx + dyB * sw.ny) > bRad + 2.0) return;
        if (Math.abs(-dxB * sw.ny + dyB * sw.nx) > sw.halfWidth + bRad) return;

        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        for (let k = 0; k < blocks.length; k++) {
          const b = blocks[k];
          if (!b.alive || sw.hitBlocks.has(b.id)) continue;
          const bx = b.x + (b.sagX || 0);
          const by = b.y + (b.sagY || 0);
          const dx = bx - sw.x;
          const dy = by - sw.y;
          const along = dx * sw.nx + dy * sw.ny;
          if (Math.abs(along) > 1.5) continue;
          const perp = Math.abs(-dx * sw.ny + dy * sw.nx);
          if (perp > sw.halfWidth) continue;

          sw.hitBlocks.add(b.id);
          const falloff = clamp(1 - perp / (sw.halfWidth * 1.15), 0.35, 1);
          const dmg = (b.material === 'glass' ? 280 : 230) * falloff;
          b.hp -= dmg;
          b.scorch = clamp(b.scorch + 0.14, 0, 1);
          affected.add(b.buildingId);

          if (b.hp <= 0) {
            this.world.destroyBlock(b, sw.nx * 17, sw.ny * 17, 2.5 + Math.random() * 2.5, true);
          }
        }
      });

      for (const bId of affected) {
        const bldg = this.world.city.buildings.get(bId);
        if (bldg) {
          bldg.swayVelX += sw.nx * 2.1;
          bldg.swayVelY += sw.ny * 2.1;
          bldg.lastImpact = { x: sw.x, y: sw.y, z: sw.z };
          bldg.dirty = true;
        }
      }

      for (let k = 0; k < this.world.city.cars.length; k++) {
        const car = this.world.city.cars[k];
        if (!car.alive) continue;
        const dx = car.x - sw.x;
        const dy = car.y - sw.y;
        if (Math.abs(dx * sw.nx + dy * sw.ny) < 1.8 && Math.abs(-dx * sw.ny + dy * sw.nx) < sw.halfWidth) {
          car.launched = true;
          car.vx += sw.nx * 16;
          car.vy += sw.ny * 16;
          car.vz += 7;
        }
      }
      for (let k = 0; k < this.world.debris.length; k++) {
        const d = this.world.debris[k];
        const dx = d.x - sw.x;
        const dy = d.y - sw.y;
        if (Math.abs(dx * sw.nx + dy * sw.ny) < 2.0 && Math.abs(-dx * sw.ny + dy * sw.nx) < sw.halfWidth) {
          d.vx += sw.nx * 12;
          d.vy += sw.ny * 12;
          d.vz += 4;
        }
      }

      if (sw.age >= sw.duration) this.sonicWalls.splice(i, 1);
    }

    // 6. Bunker Buster Drills burrowing inside buildings (lazy-fractures on contact!)
    for (let i = this.drills.length - 1; i >= 0; i--) {
      const dr = this.drills[i];
      dr.age += dt;
      dr.z = Math.max(0.4, dr.z - dr.drillSpeed * dt);

      const hit = this.world.hitTestPoint(dr.x, dr.y, dr.z, true);
      if (hit && typeof hit === 'object' && hit.alive) {
        this.world.destroyBlock(hit, (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 3.5, true);
        const bldg = this.world.city.buildings.get(hit.buildingId);
        if (bldg) {
          bldg.lastImpact = { x: dr.x, y: dr.y, z: dr.z };
          bldg.dirty = true;
        }
      }

      if (Math.random() < dt * 26) {
        this.world.spawnParticle({
          kind: 'fire',
          x: dr.x + (Math.random() - 0.5) * 0.4,
          y: dr.y + (Math.random() - 0.5) * 0.4,
          z: dr.z + 0.5,
          vx: (Math.random() - 0.5) * 3,
          vy: (Math.random() - 0.5) * 3,
          vz: 3.5 + Math.random() * 3,
          size: 0.24,
          life: 0.35,
          maxLife: 0.35,
        });
      }

      if (dr.age >= dr.duration || dr.z <= 0.45) {
        this.world.explode(dr.x, dr.y, dr.z, dr.radius, dr.power, {
          ignite: true,
          ejectSpeed: 15.5,
          shockWidth: 2.8,
        });
        this.camera.addShake(6.2);
        this.drills.splice(i, 1);
      }
    }

    // 7. Railgun beams fade
    for (let i = this.railBeams.length - 1; i >= 0; i--) {
      const rb = this.railBeams[i];
      rb.age += dt;
      if (rb.age >= rb.duration) this.railBeams.splice(i, 1);
    }

    // 8. Falling shells
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt / s.duration;
      if (s.t < 0) continue;
      const u = clamp(s.t, 0, 1);
      const easeZ = s.kind === 'meteor' ? u : u * u;
      s.x = s.sx + (s.tx - s.sx) * u;
      s.y = s.sy + (s.ty - s.sy) * u;
      s.z = s.sz + (s.tz - s.sz) * easeZ;

      if (s.kind === 'meteor' && Math.random() < dt * 30) {
        this.world.spawnParticle({
          kind: Math.random() < 0.55 ? 'fire' : 'smoke',
          x: s.x,
          y: s.y,
          z: s.z,
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          vz: 0.8,
          size: 0.36,
          life: 0.42,
          maxLife: 0.42,
        });
      }

      if (u >= 1) {
        if (s.kind === 'nuke') {
          this._detonateNuke(s.tx, s.ty, s.tz);
        } else if (s.kind === 'ice') {
          this._detonateIceBomb(s.tx, s.ty, s.tz, s.radius);
        } else if (s.kind === 'gravbomb') {
          this._detonateGravityBomb(s.tx, s.ty, s.tz, s.radius);
        } else if (s.kind === 'bunker') {
          this.drills.push({
            x: s.tx,
            y: s.ty,
            z: s.tz,
            drillSpeed: 11.0,
            age: 0,
            duration: 0.48,
            radius: s.radius,
            power: s.power,
          });
          if (this.audio) this.audio.playDrill();
          this.camera.addShake(2.2);
        } else {
          this.world.explode(s.tx, s.ty, s.tz, s.radius, s.power, {
            ignite: s.kind === 'carpet' || s.kind === 'meteor',
          });
          this.camera.addShake(s.kind === 'meteor' ? 4.4 : s.kind === 'artillery' ? 4.2 : 3.2);
        }
        this.shells.splice(i, 1);
      }
    }

    // 9. Heavy Kinetic Rams (AABB-filtered lazy fracture!)
    for (let i = this.rams.length - 1; i >= 0; i--) {
      const r = this.rams[i];
      r.age += dt;
      r.vz -= 18 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      r.trail.push({ x: r.x, y: r.y, z: r.z, age: 0 });
      if (r.trail.length > 14) r.trail.shift();

      if (r.z < r.r * 0.7) {
        r.z = r.r * 0.7;
        if (Math.abs(r.vz) > 4.2) {
          this.world.explode(r.x, r.y, 0.2, 2.8, 280, { fireball: false, ejectSpeed: 8.5 });
          this.camera.addShake(2.8);
          r.vz = Math.abs(r.vz) * 0.42;
          r.vx *= 0.85;
          r.vy *= 0.85;
          r.energy -= 2.0;
        } else {
          r.vz = 0;
          r.vx *= Math.exp(-2.2 * dt);
          r.vy *= Math.exp(-2.2 * dt);
        }
      }

      const speed = Math.hypot(r.vx, r.vy, r.vz);
      if (speed > 3.2) {
        const affected = new Set();
        const rPad = r.r + 3.0;
        forEachSectorBuilding(this.world.city, r.x - rPad, r.x + rPad, r.y - rPad, r.y + rPad, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, r.x, r.y, r.z, r.r + 1.0)) return;
          this.world.ensureFractured(bldg);
          const blocks = bldg.blocks;
          for (let k = 0; k < blocks.length; k++) {
            const b = blocks[k];
            if (!b.alive) continue;
            const bx = b.x + (b.sagX || 0);
            const by = b.y + (b.sagY || 0);
            const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
            const dist = Math.hypot(bx - r.x, by - r.y, bz - r.z);
            if (dist < r.r + 0.9) {
              const impactDmg = speed * 17.5;
              b.hp -= impactDmg;
              b.scorch = clamp(b.scorch + 0.22, 0, 1);
              affected.add(b.buildingId);
              if (b.hp <= 0) {
                this.world.destroyBlock(
                  b,
                  r.vx * 0.68 + (Math.random() - 0.5) * 2.6,
                  r.vy * 0.68 + (Math.random() - 0.5) * 2.6,
                  Math.max(1.3, r.vz * 0.3 + 2.4),
                  false
                );
                const drag = b.material === 'steel' ? 0.91 : b.material === 'glass' ? 0.98 : 0.94;
                r.vx *= drag;
                r.vy *= drag;
                r.energy -= b.material === 'steel' ? 1.2 : 0.5;
              } else {
                r.vx *= -0.35;
                r.vy *= -0.35;
                r.energy -= 3.2;
              }
            }
          }
        });
        if (affected.size > 0) {
          for (const bId of affected) {
            const bldg = this.world.city.buildings.get(bId);
            if (bldg) {
              bldg.lastImpact = { x: r.x, y: r.y, z: r.z };
              bldg.dirty = true;
            }
          }
          this.camera.addShake(1.6);
          if (this.audio) this.audio.playImpact(0.95);
        }
      }

      if (r.age > 10.5 || r.energy <= 0 || Math.hypot(r.x, r.y) > 220) {
        this.rams.splice(i, 1);
      }
    }

    // 10. Air Strike jets
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const j = this.jets[i];
      j.age += dt;
      j.x += j.nx * j.speed * dt;
      j.y += j.ny * j.speed * dt;
      if (j.dropsLeft > 0 && j.age >= j.nextDrop) {
        j.nextDrop += j.dropInterval;
        j.dropsLeft--;
        const spreadX = (Math.random() - 0.5) * 1.6;
        const spreadY = (Math.random() - 0.5) * 1.6;
        this.shells.push({
          kind: 'carpet',
          x: j.x + spreadX,
          y: j.y + spreadY,
          z: 44,
          tx: j.x + j.nx * 1.6 + spreadX,
          ty: j.y + j.ny * 1.6 + spreadY,
          tz: 0.4,
          t: 0,
          duration: 0.42,
          sx: j.x + spreadX,
          sy: j.y + spreadY,
          sz: 44,
          radius: 3.2,
          power: 330,
        });
      }
      if (j.age >= j.duration) this.jets.splice(i, 1);
    }

    // 11. Seismic Quakes (fractures buildings cleanly as the seismic ring arrives!)
    for (let i = this.quakes.length - 1; i >= 0; i--) {
      const q = this.quakes[i];
      q.age += dt;
      q.r += q.speed * dt;
      const band = 2.5;
      const qSpan = q.r + band + 4;
      forEachSectorBuilding(this.world.city, q.x - qSpan, q.x + qSpan, q.y - qSpan, q.y + qSpan, (bldg) => {
        if (q.hitBuildings.has(bldg.id)) return;
        const dist = Math.hypot(bldg.bounds.cx - q.x, bldg.bounds.cy - q.y);
        if (Math.abs(dist - q.r) < band) {
          q.hitBuildings.add(bldg.id);
          this.world.ensureFractured(bldg);
          const alive = bldg.blocks.filter((b) => b.alive && !b.collapsing);
          if (alive.length === 0) return;

          const falloff = clamp(1 - dist / q.maxR, 0.22, 1);
          const invD = dist > 0.1 ? 1 / dist : 1;
          bldg.swayVelX += ((bldg.bounds.cx - q.x) * invD) * falloff * 2.6;
          bldg.swayVelY += ((bldg.bounds.cy - q.y) * invD) * falloff * 2.6;

          let maxGz = 0;
          for (let k = 0; k < alive.length; k++) if (alive[k].gz > maxGz) maxGz = alive[k].gz;
          const heightFactor = clamp(maxGz / 8.0, 0.45, 1.85);
          const shearPower = 260 * falloff * heightFactor;

          for (let k = 0; k < alive.length; k++) {
            const b = alive[k];
            if (b.gz <= 2) {
              b.hp -= shearPower * (0.55 + Math.random() * 0.7);
              if (b.hp <= 0) {
                this.world.destroyBlock(
                  b,
                  (b.x - q.x) * invD * 2.5,
                  (b.y - q.y) * invD * 2.5,
                  0.5,
                  true
                );
                bldg.lastImpact = { x: b.x, y: b.y, z: 0 };
                bldg.dirty = true;
              } else if (b.hp < b.maxHp * 0.55) {
                bldg.lastImpact = { x: b.x, y: b.y, z: 0 };
                bldg.dirty = true;
              }
            }
          }
        }
      });

      if (q.r >= q.maxR) this.quakes.splice(i, 1);
    }

    // 12. Gravity Singularities (Spatial-sector AABB-filtered lazy fracture!)
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.age += dt;
      v.spin += dt * 7.8;
      const pullR = v.radius * clamp(v.age * 1.4, 0.35, 1.08);

      forEachSectorBuilding(this.world.city, v.x - pullR - 1, v.x + pullR + 1, v.y - pullR - 1, v.y + pullR + 1, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, v.x, v.y, v.z, pullR)) return;
        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        for (let k = 0; k < blocks.length; k++) {
          const b = blocks[k];
          if (!b.alive || b.collapsing) continue;
          const dist = Math.hypot(b.x - v.x, b.y - v.y, b.z - v.z);
          if (dist < pullR) {
            const pullStrength = (1 - dist / pullR) * 290 * dt;
            b.hp -= pullStrength;
            if (b.hp <= 0) {
              const dx = v.x - b.x;
              const dy = v.y - b.y;
              const dz = v.z - b.z;
              const d = Math.max(0.5, Math.hypot(dx, dy, dz));
              this.world.destroyBlock(
                b,
                (dx / d) * 9 - (dy / d) * 7,
                (dy / d) * 9 + (dx / d) * 7,
                (dz / d) * 9 + 2.5,
                false
              );
              bldg.lastImpact = { x: b.x, y: b.y, z: b.z };
              bldg.dirty = true;
            }
          }
        }
      });

      for (let k = 0; k < this.world.debris.length; k++) {
        const d = this.world.debris[k];
        const dx = v.x - d.x;
        const dy = v.y - d.y;
        const dz = v.z - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < pullR * 1.45 && dist > 0.2) {
          const inv = 1 / dist;
          d.vx += (dx * inv) * 38 * dt - (dy * inv) * 30 * dt;
          d.vy += (dy * inv) * 38 * dt + (dx * inv) * 30 * dt;
          d.vz += (dz * inv) * 38 * dt + 14 * dt;
          d.vx *= Math.exp(-1.5 * dt);
          d.vy *= Math.exp(-1.5 * dt);
          d.vz *= Math.exp(-1.2 * dt);
        }
      }

      for (let k = 0; k < this.world.city.cars.length; k++) {
        const car = this.world.city.cars[k];
        if (!car.alive) continue;
        const dist = Math.hypot(car.x - v.x, car.y - v.y);
        if (dist < pullR) {
          car.launched = true;
          const dx = v.x - car.x;
          const dy = v.y - car.y;
          const dz = v.z - car.z;
          const inv = 1 / Math.max(0.5, Math.hypot(dx, dy, dz));
          car.vx += (dx * inv * 24 - dy * inv * 20) * dt;
          car.vy += (dy * inv * 24 + dx * inv * 20) * dt;
          car.vz += (dz * inv * 24 + 16) * dt;
        }
      }

      if (v.age >= v.duration) {
        this.world.explode(v.x, v.y, v.z, 8.2, 420, {
          ejectSpeed: 14,
          color: 'ink',
          fireball: false,
          noCrater: true,
        });
        this.camera.addShake(7.5);
        this.vortices.splice(i, 1);
      }
    }

    // 13. Mushrooms
    for (let i = this.mushrooms.length - 1; i >= 0; i--) {
      const m = this.mushrooms[i];
      m.age += dt;
      if (m.age > m.duration) this.mushrooms.splice(i, 1);
    }

    // 14. Domino Tether hydraulic demolition cables (distance-scaled tension pull -> inward whip & slam -> snap!)
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const t = this.tethers[i];
      t.age += dt;
      const dx = t.bx - t.ax;
      const dy = t.by - t.ay;
      const len = Math.max(0.5, Math.hypot(dx, dy));
      const nx = dx / len;
      const ny = dy / len;
      const pwr = t.power || 1.0;

      if (!t.snapped) {
        // Phase 1: Hydraulic tension pulls both anchored buildings forcefully toward each other!
        const tension = clamp(t.age / t.pullDur, 0, 1);
        t.tension = tension;
        const swayAcc = (2.6 + tension * 5.2) * (0.7 + pwr * 0.55);
        if (t.bldgA) {
          t.bldgA.swayVelX += nx * swayAcc * dt;
          t.bldgA.swayVelY += ny * swayAcc * dt;
        }
        if (t.bldgB) {
          t.bldgB.swayVelX -= nx * swayAcc * dt;
          t.bldgB.swayVelY -= ny * swayAcc * dt;
        }
        if (Math.random() < 0.35 + pwr * 0.16) {
          this.world.spawnSparks(t.ax, t.ay, t.az, pwr >= 2.2 ? 2 : 1, 5.5 + pwr * 1.4);
          this.world.spawnSparks(t.bx, t.by, t.bz, pwr >= 2.2 ? 2 : 1, 5.5 + pwr * 1.4);
        }

        // Phase 2: Peak hydraulic yank -> rip anchor floors & whip buildings straight into each other!
        if (t.age >= t.pullDur) {
          t.snapped = true;
          t.snapAge = 0;
          let yankedCount = 0;
          if (t.bldgA) {
            this._yankTetherBuilding(t.bldgA, t.ax, t.ay, t.az, nx, ny, pwr);
            yankedCount++;
          }
          if (t.bldgB && t.bldgB !== t.bldgA) {
            this._yankTetherBuilding(t.bldgB, t.bx, t.by, t.bz, -nx, -ny, pwr);
            yankedCount++;
          }
          this.world.spawnSparks(
            (t.ax + t.bx) * 0.5,
            (t.ay + t.by) * 0.5,
            (t.az + t.bz) * 0.5,
            Math.round(8 + pwr * 4),
            8.5 + pwr * 1.8
          );
          const swR = 4.2 + pwr * 1.6;
          this.world.shockwaves.push({
            x: t.ax, y: t.ay, z: Math.max(0.15, t.az * 0.4),
            r: 0.2, maxR: swR, speed: 18 + pwr * 3, alpha: 0.88, color: 'vermilion', width: 1.8 + pwr * 0.35,
          });
          this.world.shockwaves.push({
            x: t.bx, y: t.by, z: Math.max(0.15, t.bz * 0.4),
            r: 0.2, maxR: swR, speed: 18 + pwr * 3, alpha: 0.88, color: 'vermilion', width: 1.8 + pwr * 0.35,
          });
          if (yankedCount === 2) {
            const label = pwr >= 2.8 ? `HYPER-TETHER · ${pwr.toFixed(1)}×!` : `TETHER COLLISION · ${pwr.toFixed(1)}×!`;
            this.world.pushEvent(label, true);
          } else if (yankedCount === 1 && pwr >= 2.0) {
            this.world.pushEvent(`HYPER-YANK · ${pwr.toFixed(1)}×!`, true);
          }
          this.camera.addShake(Math.min(8.5, 3.0 + pwr * 1.5));
          if (this.audio) this.audio.playTether(true, pwr);
        }
      } else {
        t.snapAge += dt;
        if (t.snapAge >= 0.55) {
          this.tethers.splice(i, 1);
        }
      }
    }

    // 15. Tectonic Fault Lines (zipper ground fissure tearing buildings cleanly in two!)
    for (let i = this.faults.length - 1; i >= 0; i--) {
      const f = this.faults[i];
      f.age += dt;
      if (f.headDist < f.totalLen) {
        const prevDist = f.headDist;
        f.headDist = Math.min(f.totalLen, f.headDist + f.speed * dt);
        // Trigger every segment newly crossed by the ripping fissure zipper!
        while (f.nextSeg < f.segs.length && f.segs[f.nextSeg].cumStart <= f.headDist) {
          const seg = f.segs[f.nextSeg++];
          this._ripFaultSegment(seg);
        }
        if (f.headDist >= f.totalLen && prevDist < f.totalLen) {
          this.camera.addShake(3.2);
        }
      }
      // Shrink & fade fissure cleanly after 11s
      const fadeDur = 3.2;
      if (f.age >= f.lifetime) {
        this.faults.splice(i, 1);
      } else if (f.age > f.lifetime - fadeDur) {
        f.alpha = clamp(1 - (f.age - (f.lifetime - fadeDur)) / fadeDur, 0, 1);
      }
    }

    // 16. Cryo Ice Bomb Frost Zones (flash freeze -> 0.52s thermal shock shatter -> melting frost patch!)
    for (let i = this.iceZones.length - 1; i >= 0; i--) {
      const iz = this.iceZones[i];
      iz.age += dt;
      iz.r = Math.min(iz.maxR, iz.r + iz.maxR * 4.4 * dt);

      if (!iz.shattered && iz.age >= iz.shatterAt) {
        iz.shattered = true;
        this._shatterIceZone(iz);
      }

      const fadeDur = 3.5;
      if (iz.age >= iz.lifetime) {
        this.iceZones.splice(i, 1);
      } else if (iz.age > iz.lifetime - fadeDur) {
        iz.alpha = clamp(1 - (iz.age - (iz.lifetime - fadeDur)) / fadeDur, 0, 1);
      }
    }

    // 17. Gravity Bombs (Phase 1: Anti-G vertical lift -> Phase 2: Apex suspend -> Phase 3: HYPER-G SLAM!)
    for (let i = this.gravBombs.length - 1; i >= 0; i--) {
      const g = this.gravBombs[i];
      g.age += dt;
      const rad = g.radius;

      if (g.age < g.liftDur) {
        // Phase 1: Rip & float buildings, chunks, debris, cars, and boats straight upward into the sky!
        const liftT = clamp(g.age / g.liftDur, 0, 1);
        const targetZ = 12 + liftT * 9;

        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot(ch.x - g.x, ch.y - g.y) <= rad * 1.25) {
            ch.resting = false;
            ch.gravLift = 0.22;
            const pullZ = (targetZ - ch.z) * 2.8;
            ch.vz = clamp(ch.vz + (pullZ - ch.vz * 1.8) * dt, -3, 14);
            ch.vx += (g.x - ch.x) * 0.45 * dt;
            ch.vy += (g.y - ch.y) * 0.45 * dt;
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= rad * 1.25) {
            d.gravLift = 0.22;
            const desiredZ = targetZ + ((k % 7) - 3) * 1.4;
            d.vz = clamp(d.vz + ((desiredZ - d.z) * 2.6 - d.vz * 1.6) * dt, -4, 15);
            d.vx += (g.x - d.x) * 0.35 * dt;
            d.vy += (g.y - d.y) * 0.35 * dt;
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          if (Math.hypot(car.x - g.x, car.y - g.y) <= rad * 1.2) {
            car.launched = true;
            car.vz = clamp(car.vz + (36 - car.vz * 1.6) * dt, -2, 13);
          }
        }
        if (this.world.city.boats) {
          for (let k = 0; k < this.world.city.boats.length; k++) {
            const bt = this.world.city.boats[k];
            if (!bt.alive) continue;
            if (Math.hypot(bt.x - g.x, bt.y - g.y) <= rad * 1.25) {
              bt.launched = true;
              bt.vz = clamp(bt.vz + (34 - bt.vz * 1.6) * dt, -2, 12);
            }
          }
        }
      } else if (g.age < g.holdDur) {
        // Phase 2: Brief dramatic zero-G apex hover right before the slam!
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot(ch.x - g.x, ch.y - g.y) <= rad * 1.35) {
            ch.resting = false;
            ch.gravLift = 0.22;
            ch.vz *= Math.exp(-7 * dt);
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= rad * 1.35) {
            d.gravLift = 0.22;
            d.vz *= Math.exp(-7 * dt);
          }
        }
      } else if (!g.slammed) {
        // Phase 3: HYPER-GRAVITY SLAM — drive everything straight down into the pavement so NOTHING stays floating!
        g.slammed = true;
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot(ch.x - g.x, ch.y - g.y) <= rad * 2.2) {
            ch.resting = false;
            ch.gravLift = 0;
            ch.vz = -28;
            ch.angVel = Math.min(2.2, ch.angVel + 0.7);
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= rad * 2.2) {
            d.gravLift = 0;
            d.vz = -30;
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (car.alive && Math.hypot(car.x - g.x, car.y - g.y) <= rad * 2.0) {
            car.vz = -22;
          }
        }
        if (this.world.city.boats) {
          for (let k = 0; k < this.world.city.boats.length; k++) {
            const bt = this.world.city.boats[k];
            if (bt.alive && Math.hypot(bt.x - g.x, bt.y - g.y) <= rad * 2.0) {
              bt.vz = -22;
            }
          }
        }

        // Crushing downward shockwave & pavement slam!
        this.world.explode(g.x, g.y, 0.4, rad * 0.85, 380, {
          fireball: false,
          color: 'violet',
          ejectSpeed: 6.5,
          shockScale: 1.75,
          shockWidth: 3.2,
          silent: true,
        });
        this.world.spawnSparks(g.x, g.y, 0.5, 14, 11.5);
        this.camera.addShake(7.8);
        this.world.pushEvent('HYPER-GRAVITY SLAM!', true);
        if (this.audio) {
          this.audio.playGravityBomb('slam');
          this.audio.playCollapse(1.6);
        }
      }

      if (g.age >= g.endDur) {
        this.gravBombs.splice(i, 1);
      }
    }

    // 18. Mega Boulders (true kinetic speed-squared damage: fast boulder smashes straight through steel/concrete, slows on impact, stops gently!)
    for (let i = this.boulders.length - 1; i >= 0; i--) {
      const b = this.boulders[i];
      b.age += dt;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 0.1) {
        b.nx = b.vx / spd;
        b.ny = b.vy / spd;
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.rollAngle += (spd * dt) / Math.max(0.5, b.r);
      // Gentle rolling ground friction
      b.vx *= Math.exp(-0.24 * dt);
      b.vy *= Math.exp(-0.24 * dt);

      b.trailTick += dt;
      if (b.trailTick > 0.14 && spd > 5.0) {
        b.trailTick = 0;
        this.world.craters.push({
          x: b.x, y: b.y, r: b.r * clamp(0.45 + spd * 0.01, 0.5, 0.8),
          baseAlpha: clamp(0.2 + spd * 0.01, 0.22, 0.52), alpha: 0.45, scale: 1.0,
          age: 0, lifetime: 10 + Math.random() * 3, seed: Math.floor(Math.random() * 1e6),
        });
        if (this.world.craters.length > 65) this.world.craters.shift();
        this.world.spawnDust(b.x, b.y, 0.35, -b.nx * (1.2 + spd * 0.08) + (Math.random() - 0.5) * 2.5, -b.ny * (1.2 + spd * 0.08) + (Math.random() - 0.5) * 2.5, 1.5, 0.72, 1.25);
      }

      // True kinetic energy damage: scales strongly with speed^2 (v^2) and impact shock halo!
      if (spd > 5.0) {
        const keFactor = (spd * spd) / (26 * 26); // 0.3 at 14 u/s, 1.4 at 31 u/s, 4.3 at 54 u/s!
        const hitReach = b.r + 0.45 + clamp((spd - 10) * 0.035, 0, 1.65);
        const affected = new Set();
        let resistedHits = 0;
        const pad = hitReach + 1.8;
        forEachSectorBuilding(this.world.city, b.x - pad, b.x + pad, b.y - pad, b.y + pad, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, b.x, b.y, b.z, hitReach + 0.3)) return;
          this.world.ensureFractured(bldg);
          const blocks = bldg.blocks;
          const dmgMult = bldg.isMegaTower ? 0.5 : 1.0;
          for (let k = 0; k < blocks.length; k++) {
            const blk = blocks[k];
            if (!blk.alive) continue;
            const bx = blk.x + (blk.sagX || 0);
            const by = blk.y + (blk.sagY || 0);
            const bz = blk.z + (blk.sagZ || 0) + blk.h * 0.5;
            if (Math.hypot(bx - b.x, by - b.y, bz - b.z) < hitReach) {
              // Kinetic damage proportional to v^2; slow boulders chip & stop, supersonic boulders pulverize!
              const kineticDmg = keFactor * 420 * dmgMult * (dt * 34);
              blk.hp -= kineticDmg;
              blk.scorch = clamp(blk.scorch + clamp(keFactor * 0.14, 0.04, 0.35), 0, 1);
              affected.add(blk.buildingId);
              if (blk.hp <= 0) {
                const sideX = bx - b.x;
                const sideY = by - b.y;
                const sd = Math.max(0.2, Math.hypot(sideX, sideY));
                const fling = clamp(spd * 0.42, 2.5, 16.0);
                this.world.destroyBlock(
                  blk,
                  b.nx * fling + (sideX / sd) * (3.2 + spd * 0.14),
                  b.ny * fling + (sideY / sd) * (3.2 + spd * 0.14),
                  clamp(1.6 + spd * 0.09, 1.8, 6.8),
                  spd > 28,
                  false,
                  spd > 36
                );
                // Breaking solid masonry drains real boulder momentum proportional to block hardness!
                const damp = blk.material === 'steel' ? 0.968 : blk.material === 'concrete' ? 0.984 : 0.994;
                b.vx *= damp;
                b.vy *= damp;
              } else {
                resistedHits++;
              }
            }
          }
        });

        // Unbroken solid walls push back and brake the boulder realistically!
        if (resistedHits > 0) {
          const brake = Math.exp(-Math.min(10.0, 2.4 + resistedHits * 0.75) * dt);
          b.vx *= brake;
          b.vy *= brake;
        }

        // Also smash through falling or resting ground chunks proportional to kinetic speed!
        for (let ci = this.world.fallingChunks.length - 1; ci >= 0; ci--) {
          const ch = this.world.fallingChunks[ci];
          if (ch.aliveCount <= 0) continue;
          const dist = Math.hypot((ch._comX ?? ch.x) - b.x, (ch._comY ?? ch.y) - b.y);
          if (dist < b.r + (ch.colR || 2.2) && spd > 6.5) {
            const broke = this.world.damageChunkAt(
              ch, b.x, b.y, b.z, b.r + 1.1,
              b.vx * 0.42, b.vy * 0.42, clamp(1.8 + spd * 0.08, 2.0, 6.0), spd > 30
            );
            if (broke > 0) {
              const damp = Math.pow(0.985, Math.min(18, broke));
              b.vx *= damp;
              b.vy *= damp;
              if (ch.aliveCount <= 0) this.world.fallingChunks.splice(ci, 1);
            }
          }
        }

        if (affected.size > 0) {
          for (const bId of affected) {
            const bldg = this.world.city.buildings.get(bId);
            if (bldg) {
              bldg.swayVelX += b.nx * clamp(keFactor * 1.8, 0.4, 3.6);
              bldg.swayVelY += b.ny * clamp(keFactor * 1.8, 0.4, 3.6);
              bldg.lastImpact = { x: b.x, y: b.y, z: 1.8 };
              bldg.dirty = true;
            }
          }
          this.camera.addShake(clamp(keFactor * 1.4, 0.4, 3.0));
          if (this.audio && Math.random() < 0.35) this.audio.playImpact(clamp(spd / 24, 0.4, 1.5));
        }

        // Bowl settled 3D rubble piles & cars out of the way proportional to speed!
        for (let k = this.world.rubble.length - 1; k >= 0; k--) {
          const r = this.world.rubble[k];
          const dx = r.x - b.x;
          const dy = r.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d < b.r + 1.1) {
            const inv = d > 0.1 ? 1 / d : 1;
            this.world.spawnDebris({
              x: r.x, y: r.y, z: r.z + r.h * 0.5, w: r.w, d: r.d, h: r.h,
              vx: b.vx * 0.42 + dx * inv * clamp(spd * 0.22, 2.0, 8.0),
              vy: b.vy * 0.42 + dy * inv * clamp(spd * 0.22, 2.0, 8.0),
              vz: clamp(1.8 + spd * 0.1, 2.0, 6.5),
              rx: 0, ry: 0, rz: r.yaw || 0, vrx: 3, vry: -3, vrz: 2,
              material: r.material, scorch: r.scorch, burn: 0, heavy: false, sourceBuilding: -1,
            });
            this.world.rubble.splice(k, 1);
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          const d = Math.hypot(car.x - b.x, car.y - b.y);
          if (d < b.r + 1.4) {
            car.launched = true;
            car.vx += b.nx * clamp(spd * 0.48, 4, 18) + (Math.random() - 0.5) * 4;
            car.vy += b.ny * clamp(spd * 0.48, 4, 18) + (Math.random() - 0.5) * 4;
            car.vz += clamp(spd * 0.25, 3, 10);
          }
        }
      }

      // When kinetic speed runs out, settle gently with a dust cloud (no fake bomb at the end!)
      if (b.age > 9.0 || spd < 2.2 || Math.hypot(b.x, b.y) > 210) {
        for (let k = 0; k < 6; k++) {
          const ang = (k / 6) * Math.PI * 2;
          this.world.spawnDust(b.x + Math.cos(ang) * 1.4, b.y + Math.sin(ang) * 1.4, 0.5, Math.cos(ang) * 2.2, Math.sin(ang) * 2.2, 1.2, 0.72, 1.3);
        }
        this.boulders.splice(i, 1);
      }
    }

    // 19. Sweeping Crisscross Laser Grid (cleanly slices towers into SOLID tumbling chunks — ZERO block evaporation!)
    for (let i = this.laserGrids.length - 1; i >= 0; i--) {
      const lg = this.laserGrids[i];
      lg.age += dt;
      const u = clamp(lg.age / lg.duration, 0, 1);
      const sweepZ = (1 - u) * 28;
      const h = lg.half;
      const gridStep = 3.8;
      const bandHeight = 4;
      const curBand = Math.max(0, Math.floor(sweepZ / bandHeight));

      if (curBand < lg.lastBand) {
        const affected = new Set();
        for (let band = Math.min(lg.lastBand - 1, 7); band >= curBand; band--) {
          if (lg.dicedBands.has(band)) continue;
          lg.dicedBands.add(band);
          const minGz = band * bandHeight;
          const maxGz = minGz + bandHeight - 1;

          forEachSectorBuilding(this.world.city, lg.x - h - 1, lg.x + h + 1, lg.y - h - 1, lg.y + h + 1, (bldg) => {
            const bd = bldg.bounds;
            if (bd.maxX < lg.x - h || bd.minX > lg.x + h || bd.maxY < lg.y - h || bd.minY > lg.y + h) return;
            if (bd.maxZ < minGz) return;
            this.world.ensureFractured(bldg);
            const blocks = bldg.blocks;

            // Group intact blocks in this height slice into solid rectangular sub-chunks separated by the laser planes!
            const cellGroups = new Map();
            for (let k = 0; k < blocks.length; k++) {
              const blk = blocks[k];
              if (!blk.alive || blk.collapsing) continue;
              if (blk.gz < minGz || blk.gz > maxGz) continue;
              // Leave the very bottom ground anchor row (gz === 0) on massive towers so upper diced slabs slide cleanly off it!
              if (band === 0 && blk.gz === 0 && bldg.isMegaTower) continue;
              const dx = blk.x - lg.x;
              const dy = blk.y - lg.y;
              if (Math.abs(dx) > h || Math.abs(dy) > h) continue;

              const cx = Math.floor((dx + gridStep * 10) / gridStep);
              const cy = Math.floor((dy + gridStep * 10) / gridStep);
              const key = `${cx},${cy}`;
              let grp = cellGroups.get(key);
              if (!grp) {
                grp = [];
                cellGroups.set(key, grp);
              }
              blk.scorch = clamp(blk.scorch + 0.22, 0, 1);
              grp.push(blk);
            }

            if (cellGroups.size > 0) {
              affected.add(bldg.id);
              const bCx = (bd.minX + bd.maxX) * 0.5;
              const bCy = (bd.minY + bd.maxY) * 0.5;
              for (const grp of cellGroups.values()) {
                let gx = 0, gy = 0;
                for (let g = 0; g < grp.length; g++) {
                  gx += grp[g].x;
                  gy += grp[g].y;
                }
                gx /= grp.length;
                gy /= grp.length;
                const ox = gx - bCx;
                const oy = gy - bCy;
                const od = Math.hypot(ox, oy);
                const dirX = od > 0.15 ? ox / od : Math.cos(bldg.id + band * 1.7);
                const dirY = od > 0.15 ? oy / od : Math.sin(bldg.id + band * 1.7);
                const nudge = 1.1 + (band * 0.22);
                this.world.spawnDicedChunk(bldg, grp, dirX * nudge, dirY * nudge, 0.2);
                if (Math.random() < 0.65) {
                  this.world.spawnSparks(gx, gy, minGz + 0.5, 3, 7.5);
                }
              }
            }
          });
        }
        lg.lastBand = curBand;

        for (const bId of affected) {
          const bldg = this.world.city.buildings.get(bId);
          if (bldg) {
            bldg.lastImpact = { x: lg.x, y: lg.y, z: sweepZ };
            bldg.dirty = true;
          }
        }
      }

      if (lg.age >= lg.duration) this.laserGrids.splice(i, 1);
    }

    // 20. Roaming Architectural Tornadoes (stripping facades & slinging cubes in a towering corkscrew funnel!)
    for (let i = this.tornadoes.length - 1; i >= 0; i--) {
      const tw = this.tornadoes[i];
      tw.age += dt;
      tw.spin += dt * 9.5;
      const sway = Math.sin(tw.age * 2.2 + tw.swayPhase) * 3.2;
      const perpX = -tw.ny;
      const perpY = tw.nx;
      tw.x += (tw.nx * tw.speed + perpX * sway) * dt;
      tw.y += (tw.ny * tw.speed + perpY * sway) * dt;

      const rad = tw.radius;
      const affected = new Set();
      forEachSectorBuilding(this.world.city, tw.x - rad - 1, tw.x + rad + 1, tw.y - rad - 1, tw.y + rad + 1, (bldg) => {
        if (!this.world.buildingIntersectsSphere(bldg, tw.x, tw.y, 6, rad + 4)) return;
        this.world.ensureFractured(bldg);
        const blocks = bldg.blocks;
        const dmgMult = bldg.isMegaTower ? 0.45 : 1.0;
        for (let k = 0; k < blocks.length; k++) {
          const blk = blocks[k];
          if (!blk.alive || blk.collapsing) continue;
          const dx = blk.x - tw.x;
          const dy = blk.y - tw.y;
          const d = Math.hypot(dx, dy);
          if (d < rad * (0.75 + blk.z * 0.03)) {
            blk.hp -= (1 - d / (rad * 1.45)) * 360 * dmgMult * dt;
            if (blk.hp <= 0) {
              const inv = d > 0.2 ? 1 / d : 1;
              this.world.destroyBlock(
                blk,
                (-dy * inv) * 11 - dx * inv * 3.2,
                (dx * inv) * 11 - dy * inv * 3.2,
                8.5 + Math.random() * 5.0,
                false
              );
              affected.add(blk.buildingId);
            }
          }
        }
      });
      for (const bId of affected) {
        const bldg = this.world.city.buildings.get(bId);
        if (bldg) {
          bldg.lastImpact = { x: tw.x, y: tw.y, z: 3.0 };
          bldg.dirty = true;
        }
      }

      // Vacuum rubble, debris, cars, and boats into the spiraling funnel!
      for (let k = this.world.rubble.length - 1; k >= 0; k--) {
        const r = this.world.rubble[k];
        if (Math.hypot(r.x - tw.x, r.y - tw.y) < rad * 1.05) {
          this.world.spawnDebris({
            x: r.x, y: r.y, z: r.z + r.h * 0.5, w: r.w, d: r.d, h: r.h,
            vx: 0, vy: 0, vz: 9.5, rx: 0, ry: 0, rz: r.yaw || 0, vrx: 5, vry: 4, vrz: 6,
            material: r.material, scorch: r.scorch, burn: 0, heavy: false, sourceBuilding: -1,
          });
          this.world.rubble.splice(k, 1);
        }
      }
      for (let k = 0; k < this.world.debris.length; k++) {
        const d = this.world.debris[k];
        const dx = d.x - tw.x;
        const dy = d.y - tw.y;
        const dist = Math.hypot(dx, dy);
        if (dist < rad * 1.75 && d.z < 24) {
          const inv = dist > 0.3 ? 1 / dist : 1;
          const swirl = 28;
          const pull = dist > 2.2 ? 18 : -8;
          d.vx = clamp(d.vx + ((-dy * inv) * swirl - (dx * inv) * pull) * dt, -15, 15);
          d.vy = clamp(d.vy + ((dx * inv) * swirl - (dy * inv) * pull) * dt, -15, 15);
          d.vz = clamp(d.vz + (36 - d.z * 1.1) * dt, -10, 14);
        }
      }
      for (let k = 0; k < this.world.city.cars.length; k++) {
        const car = this.world.city.cars[k];
        if (!car.alive) continue;
        const dx = car.x - tw.x;
        const dy = car.y - tw.y;
        const dist = Math.hypot(dx, dy);
        if (dist < rad * 1.2) {
          const inv = dist > 0.3 ? 1 / dist : 1;
          car.launched = true;
          car.vx += ((-dy * inv) * 22 - dx * inv * 8) * dt;
          car.vy += ((dx * inv) * 22 - dy * inv * 8) * dt;
          car.vz += 26 * dt;
        }
      }
      if (Math.random() < dt * 16) {
        const ang = Math.random() * Math.PI * 2;
        this.world.spawnDust(
          tw.x + Math.cos(ang) * rad * 0.45,
          tw.y + Math.sin(ang) * rad * 0.45,
          0.4 + Math.random() * 6,
          -Math.sin(ang) * 5, Math.cos(ang) * 5, 3.8, 0.62, 1.1
        );
      }

      if (tw.age >= tw.duration) this.tornadoes.splice(i, 1);
    }

    // 21. Black-Hole Implosion Bombs (bigger explosion charge sucks in way more -> blasts ALL sucked parts outward 2x faster as lethal shrapnel!)
    for (let i = this.implosions.length - 1; i >= 0; i--) {
      const imp = this.implosions[i];
      imp.age += dt;
      const rad = imp.radius;
      const charge = imp.chargeScale || 1.0;

      if (imp.age < imp.suckDur) {
        // Phase 1: Violent inward collapse pulling blocks, chunks, rubble & cars straight into the center!
        const suckR = rad * (1.1 + (charge - 1) * 0.25);
        const pullPower = 480 * (0.95 + charge * 0.4);
        const affected = new Set();
        forEachSectorBuilding(this.world.city, imp.x - suckR - 1, imp.x + suckR + 1, imp.y - suckR - 1, imp.y + suckR + 1, (bldg) => {
          if (!this.world.buildingIntersectsSphere(bldg, imp.x, imp.y, imp.z, suckR)) return;
          this.world.ensureFractured(bldg);
          const blocks = bldg.blocks;
          const dmgMult = bldg.isMegaTower ? 0.55 : 1.0;
          for (let k = 0; k < blocks.length; k++) {
            const blk = blocks[k];
            if (!blk.alive || blk.collapsing) continue;
            const dx = imp.x - blk.x;
            const dy = imp.y - blk.y;
            const dz = imp.z - blk.z;
            const d = Math.hypot(dx, dy, dz);
            if (d < suckR) {
              blk.hp -= (1 - d / suckR) * pullPower * dmgMult * dt;
              if (blk.hp <= 0) {
                const inv = d > 0.3 ? 1 / d : 1;
                this.world.destroyBlock(blk, dx * inv * 14, dy * inv * 14, dz * inv * 12, false);
                imp.absorbedMass = (imp.absorbedMass || 0) + 1;
                affected.add(blk.buildingId);
              }
            }
          }
        });
        for (const bId of affected) {
          const bldg = this.world.city.buildings.get(bId);
          if (bldg) {
            bldg.lastImpact = { x: imp.x, y: imp.y, z: imp.z };
            bldg.dirty = true;
          }
        }

        // Pull settled rubble & debris straight into the dense core!
        for (let k = this.world.rubble.length - 1; k >= 0; k--) {
          const r = this.world.rubble[k];
          if (Math.hypot(r.x - imp.x, r.y - imp.y) < suckR * 1.15) {
            const dx = imp.x - r.x;
            const dy = imp.y - r.y;
            const d = Math.max(0.4, Math.hypot(dx, dy));
            this.world.spawnDebris({
              x: r.x, y: r.y, z: r.z + r.h * 0.5, w: r.w, d: r.d, h: r.h,
              vx: (dx / d) * 14, vy: (dy / d) * 14, vz: 6.5, rx: 0, ry: 0, rz: r.yaw || 0,
              vrx: 4, vry: 4, vrz: 4, material: r.material, scorch: r.scorch, burn: 0, heavy: true, sourceBuilding: -1,
            });
            imp.absorbedMass = (imp.absorbedMass || 0) + 0.7;
            this.world.rubble.splice(k, 1);
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          const dx = imp.x - d.x;
          const dy = imp.y - d.y;
          const dz = imp.z - d.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < suckR * 1.45 && dist > 0.25) {
            const inv = 1 / dist;
            d.gravLift = 0.16;
            d.vx = clamp(d.vx * Math.exp(-2.6 * dt) + dx * inv * (46 * charge) * dt, -15, 15);
            d.vy = clamp(d.vy * Math.exp(-2.6 * dt) + dy * inv * (46 * charge) * dt, -15, 15);
            d.vz = clamp(d.vz * Math.exp(-2.6 * dt) + dz * inv * (44 * charge) * dt, -15, 15);
          }
        }
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          const dx = imp.x - (ch._comX ?? ch.x);
          const dy = imp.y - (ch._comY ?? ch.y);
          const dist = Math.hypot(dx, dy);
          if (dist < suckR * 1.3 && dist > 0.5) {
            ch.resting = false;
            ch.gravLift = 0.14;
            ch.vx = clamp(ch.vx + (dx / dist) * (16 * charge) * dt, -12, 12);
            ch.vy = clamp(ch.vy + (dy / dist) * (16 * charge) * dt, -12, 12);
            ch.vz = clamp(ch.vz + (imp.z - ch.z) * 1.8 * dt, -8, 10);
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          const dx = imp.x - car.x;
          const dy = imp.y - car.y;
          const dist = Math.hypot(dx, dy);
          if (dist < suckR * 1.25 && dist > 0.4) {
            car.launched = true;
            car.vx += (dx / dist) * 32 * charge * dt;
            car.vy += (dy / dist) * 32 * charge * dt;
            car.vz += 18 * dt;
          }
        }
      } else if (!imp.bursted) {
        // Phase 2: Sudden catastrophic outward core burst shooting ALL sucked-in parts 2x faster as LETHAL building-smashing shrapnel!
        imp.bursted = true;
        const massBonus = clamp((imp.absorbedMass || 0) / 70, 0, 1.35);
        const burstRad = rad * (0.78 + massBonus * 0.34);
        const burstPower = 540 * charge * (1 + massBonus * 0.65);

        // 1. Core detonation first (breaks inner shell & wakes nearby rubble/chunks)
        this.world.flash = clamp(0.55 + massBonus * 0.25, 0.55, 0.85);
        this.world.explode(imp.x, imp.y, imp.z, burstRad, burstPower, {
          ignite: false,
          shrapnel: true,
          ejectSpeed: 18.0,
          color: 'ink',
          shockScale: 1.9 + massBonus * 0.5,
          shockWidth: 3.4,
          silent: true,
        });

        // 2. Blast EVERY sucked-in & core debris cube violently back outward at 2x speed (28..40 u/s) as building-smashing shrapnel!
        const launchR = rad * 1.85;
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          const dx = d.x - imp.x;
          const dy = d.y - imp.y;
          const dz = d.z - imp.z;
          const dist = Math.hypot(dx, dy, dz);
          if (dist < launchR) {
            let ux, uy, uz;
            if (dist > 0.25) {
              ux = dx / dist;
              uy = dy / dist;
              uz = dz / dist;
            } else {
              const ang = Math.random() * Math.PI * 2;
              ux = Math.cos(ang);
              uy = Math.sin(ang);
              uz = 0.25 + Math.random() * 0.35;
            }
            const outSpd = (28 + Math.random() * 12) * (0.95 + massBonus * 0.22);
            d.shrapnel = true;
            d.heavy = true;
            d.gravLift = 0;
            d.sourceBuilding = -1;
            d.vx = clamp(ux * outSpd, -42, 42);
            d.vy = clamp(uy * outSpd, -42, 42);
            d.vz = clamp(Math.max(4.5, uz * outSpd * 0.62 + 4.5 + Math.random() * 4.5), 3.0, 24);
            d.vrx = (Math.random() - 0.5) * 11;
            d.vry = (Math.random() - 0.5) * 11;
          }
        }

        // 3. Blast cars caught in the core violently outward too!
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (!car.alive) continue;
          const dx = car.x - imp.x;
          const dy = car.y - imp.y;
          const dist = Math.hypot(dx, dy);
          if (dist < launchR) {
            const inv = dist > 0.2 ? 1 / dist : 1;
            car.launched = true;
            car.vx = (dx * inv) * 28;
            car.vy = (dy * inv) * 28;
            car.vz = 14 + Math.random() * 6;
          }
        }

        this.world.spawnSparks(imp.x, imp.y, imp.z, 22, 16.0);
        this.world.pushEvent(massBonus > 0.45 ? 'SUPER IMPLOSION SHRAPNEL!' : 'IMPLOSION BURST!', true);
        this.camera.addShake(clamp(7.5 * charge + massBonus * 3.0, 6.0, 12.5));
        if (this.audio) {
          this.audio.playImplosion(true);
          this.audio.playExplosion(1.6 * charge);
        }
      }

      if (imp.age >= imp.endDur) this.implosions.splice(i, 1);
    }

    if (this.experimental) {
      this.experimental.update(dt);
    }
  }

  // Deterministic crisp midpoint-displaced jagged 3D lightning polyline + clean tapered sub-branches (ZERO per-frame glitch!)
  _buildLightningPolyline(x0, y0, z0, x1, y1, z1, segs = 10, jagged = 1.6, branchCount = 1) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const dz = z1 - z0;
    const len = Math.max(1.0, Math.hypot(dx, dy, dz));
    // Two orthogonal axes perpendicular to the bolt
    const hLen = Math.hypot(dx, dy);
    const p1x = hLen > 0.2 ? -dy / hLen : 1;
    const p1y = hLen > 0.2 ? dx / hLen : 0;
    const p2x = hLen > 0.2 ? (-dx / hLen) * (dz / len) : 0;
    const p2y = hLen > 0.2 ? (-dy / hLen) * (dz / len) : 1;
    const p2z = hLen > 0.2 ? hLen / len : 0;

    const pts = [];
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      const env = Math.sin(t * Math.PI); // 0 at exact endpoints, peak mid-bolt!
      const off1 = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 2 * jagged * env;
      const off2 = s === 0 || s === segs ? 0 : (Math.random() - 0.5) * 2 * jagged * 0.7 * env;
      pts.push({
        x: x0 + dx * t + p1x * off1 + p2x * off2,
        y: y0 + dy * t + p1y * off1 + p2y * off2,
        z: Math.max(0.2, z0 + dz * t + p2z * off2),
      });
    }

    const branches = [];
    for (let b = 0; b < branchCount; b++) {
      const anchorIdx = clamp(Math.floor(segs * (0.28 + b * 0.26 + Math.random() * 0.14)), 2, segs - 2);
      const aPt = pts[anchorIdx];
      const ang = Math.random() * Math.PI * 2;
      const bLen = Math.min(8.5, len * (0.18 + Math.random() * 0.14));
      const bEndX = aPt.x + Math.cos(ang) * bLen * 0.72;
      const bEndY = aPt.y + Math.sin(ang) * bLen * 0.72;
      const bEndZ = Math.max(0.5, aPt.z - bLen * 0.65);
      const bPts = [aPt];
      for (let s = 1; s <= 3; s++) {
        const u = s / 3;
        bPts.push({
          x: aPt.x + (bEndX - aPt.x) * u + (Math.random() - 0.5) * 1.1 * (1 - u * 0.5),
          y: aPt.y + (bEndY - aPt.y) * u + (Math.random() - 0.5) * 1.1 * (1 - u * 0.5),
          z: Math.max(0.3, aPt.z + (bEndZ - aPt.z) * u),
        });
      }
      branches.push(bPts);
    }

    return { pts, branches };
  }

  // Chain-Lightning Storm: crisp forked sky bolt -> chains ONLY across live standing roofs/blocks (never invisible broken buildings!)
  _strikeChainLightning(tx, ty, tz, startBldg) {
    const visited = new Set();
    let curX = tx;
    let curY = ty;
    let curZ = Math.max(0.4, tz);
    let curBldg = startBldg;
    let liveStart = curBldg ? this.world.getLiveBuildingTop(curBldg) : null;
    if (!liveStart) curBldg = null;

    // If user clicked slightly beside a live skyscraper, snap cleanly to the nearest LIVE tall building within 7 units!
    if (!curBldg) {
      let snap = null;
      let snapLive = null;
      let snapScore = -Infinity;
      forEachSectorBuilding(this.world.city, tx - 7, tx + 7, ty - 7, ty + 7, (b) => {
        if (b.blueprint && b.blueprint.kind === 'tree') return;
        const live = this.world.getLiveBuildingTop(b);
        if (!live || live.alive < 2) return;
        const d = Math.hypot(live.x - tx, live.y - ty);
        if (d < 7 && live.z - d * 0.85 > snapScore) {
          snapScore = live.z - d * 0.85;
          snap = b;
          snapLive = live;
        }
      });
      if (snap && snapLive) {
        curBldg = snap;
        liveStart = snapLive;
      }
    }

    if (curBldg && liveStart) {
      curX = liveStart.x;
      curY = liveStart.y;
      curZ = Math.max(0.8, liveStart.z - 0.35);
      visited.add(curBldg.id);
    }

    // Crisp dramatic sky-to-live-roof primary lightning bolt with 2 clean fork branches!
    const skyX = curX + (Math.random() - 0.5) * 4.5;
    const skyY = curY + (Math.random() - 0.5) * 4.5;
    const skyZ = curZ + 44;
    const primaryGeo = this._buildLightningPolyline(skyX, skyY, skyZ, curX, curY, curZ, 12, 2.2, 2);
    this.world.electricArcs.push({
      x0: skyX, y0: skyY, z0: skyZ,
      x1: curX, y1: curY, z1: curZ,
      pts: primaryGeo.pts,
      branches: primaryGeo.branches,
      isPrimary: true,
      age: 0,
      duration: 0.42,
      color: 'cyan',
    });

    this.world.explode(curX, curY, curZ, 3.8, 460, {
      fireball: false, color: 'cyan', ejectSpeed: 10.5, noCrater: curZ > 2.5, silent: true,
    });
    this.world.spawnSparks(curX, curY, curZ, 14, 11.5);

    let hops = 1;
    const maxHops = 5;
    for (let hop = 1; hop < maxHops; hop++) {
      let best = null;
      let bestLive = null;
      let bestScore = -Infinity;
      const searchR = 24;
      forEachSectorBuilding(this.world.city, curX - searchR, curX + searchR, curY - searchR, curY + searchR, (b) => {
        if (visited.has(b.id) || (b.blueprint && b.blueprint.kind === 'tree')) return;
        const live = this.world.getLiveBuildingTop(b);
        if (!live || live.alive < 2) return;
        const d = Math.hypot(live.x - curX, live.y - curY);
        if (d < 2.2 || d > searchR) return;
        const heightBonus = live.z * 1.45;
        const metalBonus = b.volatile === 'power' ? 30 : b.blueprint && (b.blueprint.material === 'steel' || b.blueprint.material === 'glass') ? 9 : 0;
        const score = heightBonus + metalBonus - d * 1.1;
        if (score > bestScore) {
          bestScore = score;
          best = b;
          bestLive = live;
        }
      });
      if (!best || !bestLive) break;
      visited.add(best.id);
      const nx = bestLive.x;
      const ny = bestLive.y;
      const nz = Math.max(0.8, bestLive.z - 0.35);
      const hopDist = Math.hypot(nx - curX, ny - curY, nz - curZ);
      const hopGeo = this._buildLightningPolyline(curX, curY, curZ, nx, ny, nz, 8, clamp(hopDist * 0.11, 0.8, 2.0), hop <= 2 ? 1 : 0);
      this.world.electricArcs.push({
        x0: curX, y0: curY, z0: curZ,
        x1: nx, y1: ny, z1: nz,
        pts: hopGeo.pts,
        branches: hopGeo.branches,
        isPrimary: false,
        age: -hop * 0.035,
        duration: 0.36,
        color: 'cyan',
      });
      this.world.explode(nx, ny, nz, 3.4, 380, {
        fireball: false, color: 'cyan', ejectSpeed: 9.2, noCrater: nz > 2.5, silent: true,
      });
      this.world.spawnSparks(nx, ny, nz, 10, 10.5);
      curX = nx; curY = ny; curZ = nz;
      hops++;
    }

    this.world.flash = 0.28;
    this.world.pushEvent(`CHAIN LIGHTNING · ${hops} HOPS!`, hops >= 4);
    this.camera.addShake(Math.min(6.2, 2.6 + hops * 0.65));
    if (this.audio) this.audio.playLightning();
  }

  computeTetherPower(start, end) {
    if (!start || !end) return 1.0;
    const span = Math.hypot(end.x - start.x, end.y - start.y);
    return clamp(0.8 + span / 15, 0.85, 3.8);
  }

  _launchTether(start, end) {
    let bldgA = start.building || null;
    let bldgB = end.building || null;
    let ax = start.x, ay = start.y, az = Math.max(0.5, start.z || 0.5);
    let bx = end.x, by = end.y, bz = Math.max(0.5, end.z || 0.5);

    // If user clicked a single building without dragging, auto-tether to nearest neighboring building!
    if (Math.hypot(bx - ax, by - ay) < 2.2) {
      let best = null;
      let bestD = 28;
      forEachSectorBuilding(this.world.city, ax - 28, ax + 28, ay - 28, ay + 28, (b) => {
        if (b === bldgA || (b.blueprint && b.blueprint.kind === 'tree')) return;
        const d = Math.hypot(b.bounds.cx - ax, b.bounds.cy - ay);
        if (d > 2.5 && d < bestD) {
          bestD = d;
          best = b;
        }
      });
      if (best) {
        bldgB = best;
        bx = best.bounds.cx;
        by = best.bounds.cy;
        bz = Math.max(1.2, best.bounds.maxZ * 0.45);
      } else {
        const fwd = this.camera.forwardHorizontal();
        bx = ax + fwd.x * 12;
        by = ay + fwd.y * 12;
        bz = 0.2;
      }
    }

    if (bldgA) az = clamp(az, 1.0, Math.max(1.2, bldgA.bounds.maxZ * 0.72));
    if (bldgB) bz = clamp(bz, 1.0, Math.max(1.2, bldgB.bounds.maxZ * 0.72));

    const span = Math.hypot(bx - ax, by - ay);
    const power = clamp(0.8 + span / 15, 0.85, 3.8);
    const pullDur = 0.46 + clamp(span / 80, 0, 0.42);

    this.tethers.push({
      ax, ay, az,
      bx, by, bz,
      bldgA,
      bldgB,
      span,
      power,
      age: 0,
      pullDur,
      tension: 0,
      snapped: false,
      snapAge: 0,
    });
    if (this.audio) this.audio.playTether(false, power);
  }

  _yankTetherBuilding(bldg, ax, ay, az, pullX, pullY, power = 1.0) {
    this.world.ensureFractured(bldg);
    const blocks = bldg.blocks;
    const cx = bldg.bounds.cx;
    const cy = bldg.bounds.cy;
    // Further tether span = deeper structural shear, heavier damage, and explosive horizontal whip!
    const cutZ = Math.min(az, Math.max(1.4, bldg.bounds.maxZ * 0.34));
    const dmgScale = (bldg.isMegaTower ? 0.56 : 1.0) * power;
    const cutBand = 1.75 + Math.max(0, power - 1) * 0.9;
    const backReach = -0.6 - Math.max(0, power - 1) * 1.1;
    const ejectSpd = 5.2 + power * 2.2;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b.alive) continue;
      const dz = Math.abs((b.z + b.h * 0.5) - cutZ);
      const alongPull = (b.x - cx) * pullX + (b.y - cy) * pullY;
      if (dz <= cutBand && alongPull > backReach) {
        b.hp -= 520 * dmgScale;
        b.scorch = clamp(b.scorch + 0.24 * power, 0, 1);
        if (b.hp <= 0) {
          this.world.destroyBlock(
            b,
            pullX * ejectSpd + (Math.random() - 0.5) * 1.8,
            pullY * ejectSpd + (Math.random() - 0.5) * 1.8,
            1.2 + power * 0.55 + Math.random() * 1.0,
            power >= 2.2
          );
        }
      } else if (Math.hypot(b.x - ax, b.y - ay, b.z - az) < 2.1 + power * 0.55) {
        b.hp -= 400 * dmgScale;
        if (b.hp <= 0) {
          this.world.destroyBlock(b, pullX * (ejectSpd + 1.2), pullY * (ejectSpd + 1.2), 1.8, true);
        }
      }
    }

    // Place lastImpact on the FAR side so structural topple vector points straight ALONG (pullX, pullY)!
    bldg.lastImpact = { x: cx - pullX * 4, y: cy - pullY * 4, z: cutZ };
    bldg.swayVelX += pullX * (3.6 * power);
    bldg.swayVelY += pullY * (3.6 * power);
    bldg.dirty = true;

    const prevChunkCount = this.world.fallingChunks.length;
    this.world.solveBuildingStructure(bldg);

    // Impart real distance-scaled lateral whip onto freshly detached tower chunks so they slam head-on!
    const whipSpd = 1.6 + power * 2.35;
    for (let k = prevChunkCount; k < this.world.fallingChunks.length; k++) {
      const ch = this.world.fallingChunks[k];
      if (ch.buildingId === bldg.id) {
        ch.vx = clamp(ch.vx + pullX * whipSpd, -13.0, 13.0);
        ch.vy = clamp(ch.vy + pullY * whipSpd, -13.0, 13.0);
        ch.vz += 0.4 + power * 0.35;
        ch.angVel = Math.min(2.2, ch.angVel + 0.25 * power);
        ch.tetherWhip = 0.85;
      }
    }
  }

  _detonateIceBomb(x, y, z, radius) {
    this.iceZones.push({
      x, y, z: 0.04,
      r: 0.5,
      maxR: radius,
      age: 0,
      shatterAt: 0.52,
      shattered: false,
      lifetime: 13.5,
      alpha: 1.0,
      seed: Math.floor(Math.random() * 1e6),
    });
    if (this.iceZones.length > 10) this.iceZones.shift();

    const freezeR = radius * 1.15;
    let frozenCount = 0;

    // Flash-freeze every building inside the cryo dome: quench fires, frost cyan-white, make ultra-brittle!
    forEachSectorBuilding(this.world.city, x - freezeR - 1, x + freezeR + 1, y - freezeR - 1, y + freezeR + 1, (bldg) => {
      if (!this.world.buildingIntersectsSphere(bldg, x, y, z + 3, freezeR + 2.5)) return;
      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const dXY = Math.hypot(b.x - x, b.y - y);
        if (dXY <= freezeR && b.z <= z + radius * 2.2) {
          const factor = clamp(1 - dXY / (freezeR * 1.1), 0.35, 1.0);
          b.frozen = Math.max(b.frozen || 0, factor);
          b.burn = 0;
          b.scorch *= 0.35;
          // Brittle embrittlement: slash HP down to 25% max so frozen concrete/steel shatters like glass!
          b.hp = Math.min(b.hp, b.maxHp * (0.22 + (1 - factor) * 0.16));
          frozenCount++;
        }
      }
    });

    // Freeze falling chunks & debris mid-air in brief cryo-stasis!
    for (let i = 0; i < this.world.fallingChunks.length; i++) {
      const ch = this.world.fallingChunks[i];
      if (Math.hypot(ch.x - x, ch.y - y) <= freezeR * 1.1) {
        ch.cryoPause = 0.55;
        for (let k = 0; k < ch.blocks.length; k++) {
          ch.blocks[k].frozen = 1.0;
        }
      }
    }
    for (let i = 0; i < this.world.debris.length; i++) {
      const d = this.world.debris[i];
      if (Math.hypot(d.x - x, d.y - y) <= freezeR * 1.1) {
        d.cryoPause = 0.55;
        d.frozen = 1.0;
      }
    }
    // Stall cars & boats briefly on black ice
    for (let i = 0; i < this.world.city.cars.length; i++) {
      const car = this.world.city.cars[i];
      if (car.alive && Math.hypot(car.x - x, car.y - y) <= freezeR) {
        car.vx *= 0.2;
        car.vy *= 0.2;
      }
    }

    // Crisp cyan shockwave + ice crystal burst!
    this.world.shockwaves.push({
      x, y, z: Math.max(0.1, z),
      r: 0.3, maxR: radius * 1.35, speed: 24, alpha: 0.92, color: 'cyan', width: 2.6,
    });
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2 + Math.random() * 0.2;
      const spd = 2.5 + Math.random() * 6.5;
      this.world.spawnParticle({
        kind: 'ice',
        x: x + Math.cos(ang) * 0.8,
        y: y + Math.sin(ang) * 0.8,
        z: Math.max(0.25, z + Math.random() * 2.4),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 1.5 + Math.random() * 3.8,
        size: 0.22 + Math.random() * 0.22,
        life: 0.65 + Math.random() * 0.55,
        maxLife: 1.2,
      });
    }

    if (frozenCount >= 8) {
      this.world.pushEvent('FLASH FREEZE!', false);
    }
    this.camera.addShake(2.8);
    if (this.audio) this.audio.playCryo(false);
  }

  _shatterIceZone(iz) {
    const shatterR = iz.maxR * 0.84;
    const affected = new Set();
    let shattered = 0;

    // Thermal-shock snap: shatters brittle frozen core & base columns into crystalline shards!
    forEachSectorBuilding(this.world.city, iz.x - shatterR - 1, iz.x + shatterR + 1, iz.y - shatterR - 1, iz.y + shatterR + 1, (bldg) => {
      if (!bldg.fractured) return;
      const blocks = bldg.blocks;
      const dmgMult = bldg.isMegaTower ? 0.52 : 1.0;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive || (b.frozen || 0) < 0.2) continue;
        const dx = b.x - iz.x;
        const dy = b.y - iz.y;
        const dXY = Math.hypot(dx, dy);
        if (dXY > shatterR) continue;

        const norm = clamp(1 - dXY / (shatterR * 1.05), 0.15, 1.0);
        // Shatter frozen inner structural blocks & lower floors cleanly
        if (dXY <= shatterR * 0.65 || b.gz <= 3 || Math.random() < norm * 0.55) {
          b.hp -= 190 * norm * dmgMult;
          affected.add(b.buildingId);
          if (b.hp <= 0) {
            const invD = dXY > 0.1 ? 1 / dXY : 1;
            this.world.destroyBlock(
              b,
              dx * invD * (3.8 + norm * 4.5) + (Math.random() - 0.5) * 1.6,
              dy * invD * (3.8 + norm * 4.5) + (Math.random() - 0.5) * 1.6,
              1.6 + norm * 3.0,
              true
            );
            shattered++;
          }
        }
      }
    });

    for (const bId of affected) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        bldg.lastImpact = { x: iz.x, y: iz.y, z: 1.0 };
        bldg.dirty = true;
      }
    }

    this.world.shockwaves.push({
      x: iz.x, y: iz.y, z: 0.15,
      r: 0.3, maxR: iz.maxR * 1.15, speed: 28, alpha: 0.85, color: 'cyan', width: 2.0,
    });
    if (shattered >= 6) {
      this.world.pushEvent('CRYO SHATTER!', false);
    }
    this.camera.addShake(3.4);
    if (this.audio) this.audio.playCryo(true);
  }

  _detonateGravityBomb(x, y, z, radius) {
    this.gravBombs.push({
      x, y, z: 0.08,
      radius,
      age: 0,
      liftDur: 1.45,
      holdDur: 1.78,
      slammed: false,
      endDur: 2.35,
    });
    if (this.gravBombs.length > 6) this.gravBombs.shift();

    // Shear base floors inside the dome so entire cohesive skyscraper sections rip off & levitate!
    const ripR = radius * 0.88;
    forEachSectorBuilding(this.world.city, x - ripR - 1, x + ripR + 1, y - ripR - 1, y + ripR + 1, (bldg) => {
      if (!this.world.buildingIntersectsSphere(bldg, x, y, 2.0, ripR + 1.5)) return;
      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      const dmgMult = bldg.isMegaTower ? 0.45 : 1.0;
      let hitAny = false;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive || b.gz > 1) continue;
        if (Math.hypot(b.x - x, b.y - y) <= ripR) {
          b.hp -= 540 * dmgMult;
          hitAny = true;
          if (b.hp <= 0) {
            this.world.destroyBlock(
              b,
              (Math.random() - 0.5) * 1.8,
              (Math.random() - 0.5) * 1.8,
              6.5 + Math.random() * 4.5,
              false
            );
          }
        }
      }
      if (hitAny) {
        bldg.lastImpact = { x, y, z: 0.5 };
        bldg.dirty = true;
        const prevChunks = this.world.fallingChunks.length;
        this.world.solveBuildingStructure(bldg);
        for (let k = prevChunks; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          ch.gravLift = 0.4;
          ch.vz = 7.5 + Math.random() * 3.5;
          ch.angVel = (Math.random() - 0.5) * 0.4;
        }
      }
    });

    // Lift settled ground rubble back into floating debris inside the anti-gravity dome!
    for (let i = this.world.rubble.length - 1; i >= 0; i--) {
      const r = this.world.rubble[i];
      if (Math.hypot(r.x - x, r.y - y) <= radius) {
        this.world.spawnDebris({
          x: r.x, y: r.y, z: Math.max(0.3, r.z + 0.3),
          w: r.w, d: r.d, h: Math.max(0.32, r.h * 1.5),
          vx: (Math.random() - 0.5) * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          vz: 8.5 + Math.random() * 4.5,
          rx: 0, ry: 0, rz: r.yaw || 0,
          vrx: (Math.random() - 0.5) * 3,
          vry: (Math.random() - 0.5) * 3,
          vrz: (Math.random() - 0.5) * 3,
          material: r.material,
          scorch: r.scorch,
          burn: 0,
          heavy: false,
          gravLift: 0.4,
          sourceBuilding: -1,
        });
        this.world.rubble.splice(i, 1);
      }
    }

    this.world.shockwaves.push({
      x, y, z: 0.12,
      r: 0.4, maxR: radius * 1.15, speed: 22, alpha: 0.9, color: 'violet', width: 2.6,
    });
    this.world.pushEvent('ANTI-GRAVITY LIFT!', false);
    this.camera.addShake(3.2);
    if (this.audio) this.audio.playGravityBomb('lift');
  }

  _launchFaultLine(draft, start, end) {
    let pts = draft && draft.length >= 2 ? draft.slice() : [];
    if (pts.length < 2) {
      // Single click fallback -> crisp 22-unit tectonic fault perpendicular to view!
      const fwd = this.camera.forwardHorizontal();
      const px = -fwd.y;
      const py = fwd.x;
      const cx = (end || start).x;
      const cy = (end || start).y;
      pts = [];
      for (let s = -11; s <= 11; s += 2.75) {
        pts.push({
          x: cx + px * s + (Math.random() - 0.5) * 1.1,
          y: cy + py * s + (Math.random() - 0.5) * 1.1,
        });
      }
    } else {
      const last = pts[pts.length - 1];
      if (Math.hypot(end.x - last.x, end.y - last.y) > 0.8) {
        pts.push({ x: end.x, y: end.y });
      }
    }

    const segs = [];
    const crackPts = [{ x: pts[0].x, y: pts[0].y, cum: 0 }];
    let cum = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.3) continue;
      const tx = dx / len;
      const ty = dy / len;
      const nx = -ty;
      const ny = tx;
      // Add subtle jagged mid-vertex for authentic seismic fissure aesthetic
      const jag = (Math.random() - 0.5) * Math.min(0.85, len * 0.25);
      crackPts.push({ x: (a.x + b.x) * 0.5 + nx * jag, y: (a.y + b.y) * 0.5 + ny * jag, cum: cum + len * 0.5 });
      crackPts.push({ x: b.x, y: b.y, cum: cum + len });
      segs.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, tx, ty, nx, ny, len, cumStart: cum });
      cum += len;
    }
    if (segs.length === 0) return;

    this.faults.push({
      segs,
      crackPts,
      totalLen: cum,
      headDist: 0,
      nextSeg: 0,
      speed: 36,
      age: 0,
      lifetime: 12.5,
      alpha: 1,
    });
    if (this.faults.length > 10) this.faults.shift();

    this.world.pushEvent('FAULT LINE RUPTURE', false);
    if (this.audio) this.audio.playQuake();
  }

  _ripFaultSegment(seg) {
    const mx = (seg.ax + seg.bx) * 0.5;
    const my = (seg.ay + seg.by) * 0.5;
    const pad = seg.len * 0.5 + 4.0;
    const affected = new Set();

    // Dust geyser + sparks erupting along the ripping fissure!
    this.world.spawnDust(mx, my, 0.2, seg.nx * 2.2, seg.ny * 2.2, 2.2 + Math.random() * 1.4, 0.65, 1.55);
    this.world.spawnDust(mx, my, 0.2, -seg.nx * 2.2, -seg.ny * 2.2, 2.2 + Math.random() * 1.4, 0.65, 1.55);
    this.world.spawnSparks(mx, my, 0.3, 4, 7.2);

    // Split buildings cleanly along the fault seam and shove left/right halves apart!
    forEachSectorBuilding(this.world.city, mx - pad, mx + pad, my - pad, my + pad, (bldg) => {
      const bd = bldg.bounds;
      if (bd.maxX < Math.min(seg.ax, seg.bx) - 3.2 || bd.minX > Math.max(seg.ax, seg.bx) + 3.2 ||
          bd.maxY < Math.min(seg.ay, seg.by) - 3.2 || bd.minY > Math.max(seg.ay, seg.by) + 3.2) {
        return;
      }

      this.world.ensureFractured(bldg);
      const blocks = bldg.blocks;
      const dmgMult = bldg.isMegaTower ? 0.55 : 1.0;

      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const rx = b.x - seg.ax;
        const ry = b.y - seg.ay;
        const along = rx * seg.tx + ry * seg.ty;
        if (along < -1.2 || along > seg.len + 1.2) continue;
        const perp = rx * seg.nx + ry * seg.ny;
        const absPerp = Math.abs(perp);

        if (absPerp <= 1.25 && b.gz <= 8) {
          // Tear a clean jagged cleft right up the middle of the building!
          b.hp -= (460 - absPerp * 110) * dmgMult;
          b.scorch = clamp(b.scorch + 0.32, 0, 1);
          affected.add(b.buildingId);
          if (b.hp <= 0) {
            const side = perp >= 0 ? 1 : -1;
            this.world.destroyBlock(
              b,
              seg.nx * side * (4.2 + Math.random() * 2.4),
              seg.ny * side * (4.2 + Math.random() * 2.4),
              2.2 + Math.random() * 2.0,
              false
            );
          }
        } else if (absPerp <= 3.0 && b.gz <= 2) {
          // Shake & crack flanking foundation columns
          b.hp -= 140 * dmgMult;
          affected.add(b.buildingId);
          if (b.hp <= 0) {
            const side = perp >= 0 ? 1 : -1;
            this.world.destroyBlock(b, seg.nx * side * 3.5, seg.ny * side * 3.5, 1.4, false);
          }
        }
      }
    });

    for (const bId of affected) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        const side = ((bldg.bounds.cx - seg.ax) * seg.nx + (bldg.bounds.cy - seg.ay) * seg.ny) >= 0 ? 1 : -1;
        bldg.swayVelX += seg.nx * side * 2.6;
        bldg.swayVelY += seg.ny * side * 2.6;
        bldg.lastImpact = { x: mx, y: my, z: 0.5 };
        bldg.dirty = true;
      }
    }

    // Jolt cars & boats crossing the ripping fault!
    for (let i = 0; i < this.world.city.cars.length; i++) {
      const c = this.world.city.cars[i];
      if (!c.alive) continue;
      if (Math.hypot(c.x - mx, c.y - my) < seg.len * 0.65 + 2.4) {
        const side = ((c.x - seg.ax) * seg.nx + (c.y - seg.ay) * seg.ny) >= 0 ? 1 : -1;
        c.launched = true;
        c.vx += seg.nx * side * 5.2;
        c.vy += seg.ny * side * 5.2;
        c.vz += 5.5 + Math.random() * 3.0;
      }
    }
    if (this.world.city.boats) {
      for (let i = 0; i < this.world.city.boats.length; i++) {
        const bt = this.world.city.boats[i];
        if (!bt.alive) continue;
        if (Math.hypot(bt.x - mx, bt.y - my) < seg.len * 0.65 + 3.0) {
          const side = ((bt.x - seg.ax) * seg.nx + (bt.y - seg.ay) * seg.ny) >= 0 ? 1 : -1;
          bt.launched = true;
          bt.vx += seg.nx * side * 4.5;
          bt.vy += seg.ny * side * 4.5;
          bt.vz += 5.0 + Math.random() * 2.5;
        }
      }
    }
  }

  _detonateNuke(x, y, z) {
    this.world.flash = 1.0;
    this.world.flashInvert = 1.0;
    this.camera.addShake(16);

    this.world.explode(x, y, z, 16.0, 860, {
      ignite: true,
      ejectSpeed: 15,
      shockScale: 1.9,
      shockSpeed: 26,
      shockWidth: 3.6,
      craterScale: 0.56,
    });

    this.mushrooms.push({ x, y, z: 0.2, age: 0, duration: 5.5 });

    if (this.audio) {
      this.audio.playExplosion(2.4);
      setTimeout(() => this.audio && this.audio.playQuake(), 120);
    }
  }
}
