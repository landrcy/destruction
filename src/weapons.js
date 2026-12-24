// Weapons Arsenal — 17 Punchy Sandbox Weapons with Spatial-Sector Lazy-Fracture Triggers
import { clamp } from './math.js';
import { forEachSectorBuilding } from './city.js';

export const WEAPONS = [
  {
    id: 'railgun',
    key: '1',
    name: 'Railgun',
    hint: 'Hold & aim head-on (or drag direction) to punch clean tunnels through towers',
    mode: 'aim-dir',
    radius: 1.6,
  },
  {
    id: 'rockets',
    key: '2',
    name: 'Rockets',
    hint: 'Hold & aim head-on into facades or bases, release for a 5-rocket salvo',
    mode: 'aim-dir',
    radius: 2.6,
  },
  {
    id: 'autocannon',
    key: '3',
    name: 'Cannon',
    hint: 'Hold & sweep cursor to fire rapid explosive rounds head-on into facades',
    mode: 'hold-fire',
    radius: 1.75,
  },
  {
    id: 'wrecking',
    key: '4',
    name: 'Kinetic Ram',
    hint: 'Hold & drag to aim direction & power, release to smash through towers',
    mode: 'aim-dir',
    radius: 1.85,
  },
  {
    id: 'shockwave',
    key: '5',
    name: 'Shock Wall',
    hint: 'Hold & aim head-on to unleash a wide sonic wall shattering glass & shoving towers',
    mode: 'aim-dir',
    radius: 6.2,
  },
  {
    id: 'saw',
    key: '6',
    name: 'Plasma Saw',
    hint: 'Hold & sweep horizontally at any height to saw skyscrapers cleanly in two',
    mode: 'hold-fire',
    radius: 1.7,
  },
  {
    id: 'artillery',
    key: '7',
    name: 'Shell',
    hint: 'Hold to aim blast arc & radius, release to drop high-explosive artillery shell',
    mode: 'aim-point',
    radius: 3.45,
  },
  {
    id: 'bunker',
    key: '8',
    name: 'Bunker Drill',
    hint: 'Hold to aim rooftop, release to drill deep into a building & blow it from inside',
    mode: 'aim-point',
    radius: 3.8,
  },
  {
    id: 'c4',
    key: '9',
    name: 'C4 Charge',
    hint: 'Hold to aim column, release to plant · Space or Detonate for sequential implosion',
    mode: 'aim-point',
    radius: 2.7,
  },
  {
    id: 'laser',
    key: '0',
    name: 'Orbital Laser',
    hint: 'Hold & sweep vertical white-hot beam to carve through roofs & upper floors',
    mode: 'hold-fire',
    radius: 1.6,
  },
  {
    id: 'meteors',
    key: '-',
    name: 'Meteors',
    hint: 'Hold & drag zone to rain 8 blazing diagonal meteorites across the district',
    mode: 'aim-dir',
    radius: 3.3,
  },
  {
    id: 'quake',
    key: '=',
    name: 'Seismic',
    hint: 'Hold to aim epicenter, release to send city-wide tectonic shockwaves',
    mode: 'aim-point',
    radius: 20.0,
  },
  {
    id: 'carpet',
    key: '[',
    name: 'Air Strike',
    hint: 'Hold & drag flight vector across the city for a rolling carpet bombing run',
    mode: 'aim-dir',
    radius: 3.2,
  },
  {
    id: 'vortex',
    key: ']',
    name: 'Singularity',
    hint: 'Hold to aim gravity well, release to tear towers & cars into swirling orbit',
    mode: 'aim-point',
    radius: 9.0,
  },
  {
    id: 'nuke',
    key: '\\',
    name: 'Nova',
    hint: 'Hold to aim ground zero, release for city-scale thermobaric shockwave',
    mode: 'aim-point',
    radius: 16.0,
  },
  {
    id: 'tether',
    key: 'f',
    name: 'Tether',
    hint: 'Drag from Building A to Building B — longer spans build up to 3.8× hydraulic whip power!',
    mode: 'tether',
    radius: 3.4,
  },
  {
    id: 'fault',
    key: 'g',
    name: 'Fault Line',
    hint: 'Hold & sketch a tectonic rift across the city to tear buildings cleanly in two!',
    mode: 'draw-path',
    radius: 2.8,
  },
  {
    id: 'ice',
    key: 'i',
    name: 'Ice Bomb',
    hint: 'Hold to aim cryo blast, release to flash-freeze towers brittle & shatter them like crystal!',
    mode: 'aim-point',
    radius: 6.4,
  },
  {
    id: 'gravbomb',
    key: 'v',
    name: 'Gravity Bomb',
    hint: 'Hold to aim gravity dome, release to rip buildings into the sky & Hyper-G SLAM them down!',
    mode: 'aim-point',
    radius: 8.5,
  },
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
  }

  reset(world) {
    this.world = world;
    this.shells = [];
    this.drills = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.sonicWalls = [];
    this.rams = [];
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
    if (this.audio) this.audio.stopLaser();
  }

  clearTransient() {
    this.shells = [];
    this.drills = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.sonicWalls = [];
    this.rams = [];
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
    if (this.audio) this.audio.stopLaser();
  }

  computeHeadOnVector(start, end) {
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 1.35) {
      const nx = dx / dist;
      const ny = dy / dist;
      const targetZ = Math.max(0.6, start.z);
      return {
        customDrag: true,
        ox: start.x,
        oy: start.y,
        oz: targetZ,
        tx: end.x,
        ty: end.y,
        tz: Math.max(0.6, end.z),
        nx,
        ny,
        dist,
      };
    }

    const fwd = this.camera.forwardHorizontal();
    const target = end || start;
    const z = Math.max(0.55, target.z);
    const launchBack = 32;
    return {
      customDrag: false,
      ox: target.x - fwd.x * launchBack,
      oy: target.y - fwd.y * launchBack,
      oz: z + 0.8,
      tx: target.x,
      ty: target.y,
      tz: z,
      nx: fwd.x,
      ny: fwd.y,
      dist: launchBack,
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
        this.laser.z = hit.z;
        this.laser.trail = [{ x: hit.x, y: hit.y, z: hit.z, age: 0 }];
        if (this.audio) this.audio.startLaser();
        this._sliceLaser(hit.x, hit.y, hit.z, 0.05);
      } else if (w.id === 'saw') {
        const fwd = this.camera.forwardHorizontal();
        this.saw.active = true;
        this.saw.x = hit.x;
        this.saw.y = hit.y;
        this.saw.z = Math.max(0.6, hit.z);
        this.saw.ox = hit.x - fwd.x * 28;
        this.saw.oy = hit.y - fwd.y * 28;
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
      }
      return;
    }

    this.aiming = true;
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
      this.laser.z = hit.z;
    }
    if (this.saw.active) {
      const fwd = this.camera.forwardHorizontal();
      this.saw.x = hit.x;
      this.saw.y = hit.y;
      if (hit.hit) this.saw.z = this.saw.z * 0.72 + Math.max(0.6, hit.z) * 0.28;
      this.saw.ox = hit.x - fwd.x * 28;
      this.saw.oy = hit.y - fwd.y * 28;
    }
    if (this.cannon.active) {
      this.cannon.x = hit.x;
      this.cannon.y = hit.y;
      this.cannon.z = hit.z;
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

    if (!this.aiming) return;
    const start = this.aimStart;
    const end = hit || this.aimCurrent || start;
    const draft = this.faultDraft;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    this.faultDraft = [];

    if (w.mode === 'aim-dir') {
      this._fireDirectionalWeapon(w.id, start, end);
    } else if (w.mode === 'aim-point') {
      this._firePointWeapon(w.id, end);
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
      for (let i = 0; i < 5; i++) {
        const spread = (i - 2) * 0.72;
        const delay = i * 0.055;
        const speed = 44;
        const sx = vec.ox + perpX * spread * 1.4;
        const sy = vec.oy + perpY * spread * 1.4;
        const sz = Math.max(0.6, vec.oz + (Math.random() - 0.5) * 0.8);
        const tx = vec.tx + perpX * spread + (Math.random() - 0.5) * 0.35;
        const ty = vec.ty + perpY * spread + (Math.random() - 0.5) * 0.35;
        const tz = Math.max(0.45, vec.tz + (Math.random() - 0.5) * 0.45);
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
          maxDist: len + 6,
          traveled: 0,
          radius: 2.65,
          power: 280,
          trail: [],
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'wrecking') {
      if (!vec.customDrag) {
        const speed = 37;
        this.rams.push({
          x: vec.ox + vec.nx * 10,
          y: vec.oy + vec.ny * 10,
          z: Math.max(1.3, vec.tz),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 1.2,
          r: 1.25,
          energy: 38,
          age: 0,
          trail: [],
        });
      } else {
        const speed = clamp(vec.dist * 3.9, 20, 46);
        this.rams.push({
          x: start.x - vec.nx * 2.2,
          y: start.y - vec.ny * 2.2,
          z: Math.max(1.3, start.z),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 2.0,
          r: 1.25,
          energy: 40,
          age: 0,
          trail: [],
        });
      }
      if (this.audio) this.audio.playImpact(1.4);
    } else if (id === 'shockwave') {
      const ox = vec.customDrag ? start.x : vec.tx - vec.nx * 14;
      const oy = vec.customDrag ? start.y : vec.ty - vec.ny * 14;
      this.sonicWalls.push({
        x: ox,
        y: oy,
        z: Math.max(1.2, vec.tz),
        nx: vec.nx,
        ny: vec.ny,
        speed: 30,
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
    }
  }

  _fireRailgun(vec) {
    // AABB-first Railgun: only fractures buildings intersecting the beam!
    const beamLen = 68;
    const x0 = vec.ox;
    const y0 = vec.oy;
    const z0 = Math.max(0.55, vec.tz);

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

  _firePointWeapon(id, hit) {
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
    const cutRadius = 1.6;

    forEachSectorBuilding(this.world.city, lx - cutRadius - 1, lx + cutRadius + 1, ly - cutRadius - 1, ly + cutRadius + 1, (bldg) => {
      const bd = bldg.bounds;
      if (lx < bd.minX - cutRadius || lx > bd.maxX + cutRadius || ly < bd.minY - cutRadius || ly > bd.maxY + cutRadius) {
        return;
      }
      if (bd.maxZ < lz - 1.0) return;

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
        if (bz + b.h < lz - 1.0) continue;

        const factor = clamp(1 - d2 / cutRadius, 0.35, 1);
        b.hp -= 680 * factor * dt;
        b.scorch = clamp(b.scorch + dt * 4.2, 0, 1);
        b.burn = Math.max(b.burn, 2.5);

        if (b.hp <= 0) {
          this.world.destroyBlock(
            b,
            (bx - lx) * 3.5 + (Math.random() - 0.5) * 1.6,
            (by - ly) * 3.5 + (Math.random() - 0.5) * 1.6,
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
        x: lx + (Math.random() - 0.5) * 0.4,
        y: ly + (Math.random() - 0.5) * 0.4,
        z: Math.max(0.2, lz + Math.random() * 0.6),
        vx: (Math.random() - 0.5) * 3.5,
        vy: (Math.random() - 0.5) * 3.5,
        vz: 2.2 + Math.random() * 3.2,
        size: 0.24 + Math.random() * 0.24,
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
        r: 0.75,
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

    forEachSectorBuilding(this.world.city, sx - 9, sx + 9, sy - 9, sy + 9, (bldg) => {
      const bd = bldg.bounds;
      if (sz < bd.minZ - 1.2 || sz > bd.maxZ + 1.2) return;
      if (Math.hypot(bd.cx - sx, bd.cy - sy) > Math.hypot(bd.maxX - bd.minX, bd.maxY - bd.minY) * 0.5 + 7) {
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
        if (Math.abs(bz - sz) > 0.95) continue;

        const dx = bx - sx;
        const dy = by - sy;
        const along = dx * fwd.x + dy * fwd.y;
        if (along < -1.8 || along > 6.5) continue;
        const perp = Math.abs(-dx * fwd.y + dy * fwd.x);
        if (perp > 1.55) continue;

        const factor = clamp(1 - perp / 1.6, 0.35, 1);
        b.hp -= 780 * factor * dt;
        b.scorch = clamp(b.scorch + dt * 4.5, 0, 1);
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
        // Phase 3: HYPER-GRAVITY SLAM — drive everything straight down into the pavement!
        g.slammed = true;
        for (let k = 0; k < this.world.fallingChunks.length; k++) {
          const ch = this.world.fallingChunks[k];
          if (Math.hypot(ch.x - g.x, ch.y - g.y) <= rad * 1.4) {
            ch.gravLift = 0;
            ch.vz = -28;
            ch.angVel = Math.min(2.2, ch.angVel + 0.7);
          }
        }
        for (let k = 0; k < this.world.debris.length; k++) {
          const d = this.world.debris[k];
          if (Math.hypot(d.x - g.x, d.y - g.y) <= rad * 1.4) {
            d.gravLift = 0;
            d.vz = -30;
          }
        }
        for (let k = 0; k < this.world.city.cars.length; k++) {
          const car = this.world.city.cars[k];
          if (car.alive && Math.hypot(car.x - g.x, car.y - g.y) <= rad * 1.35) {
            car.vz = -22;
          }
        }
        if (this.world.city.boats) {
          for (let k = 0; k < this.world.city.boats.length; k++) {
            const bt = this.world.city.boats[k];
            if (bt.alive && Math.hypot(bt.x - g.x, bt.y - g.y) <= rad * 1.35) {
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
