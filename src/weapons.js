// Weapons Arsenal — 11 Tactile Sandbox Weapons with Head-On Direct Fire & Hold-to-Aim
import { clamp } from './math.js';

export const WEAPONS = [
  {
    id: 'railgun',
    key: '1',
    name: 'Railgun',
    hint: 'Hold & aim head-on (or drag direction) to pierce straight through towers',
    mode: 'aim-dir',
    radius: 1.5,
  },
  {
    id: 'rockets',
    key: '2',
    name: 'Rockets',
    hint: 'Hold & aim head-on into building bases, release for a 5-rocket salvo',
    mode: 'aim-dir',
    radius: 2.5,
  },
  {
    id: 'autocannon',
    key: '3',
    name: 'Cannon',
    hint: 'Hold & sweep cursor to fire explosive rounds head-on into facades',
    mode: 'hold-fire',
    radius: 1.6,
  },
  {
    id: 'wrecking',
    key: '4',
    name: 'Kinetic Ram',
    hint: 'Hold & drag to aim direction & power, release to smash through towers',
    mode: 'aim-dir',
    radius: 1.7,
  },
  {
    id: 'artillery',
    key: '5',
    name: 'Shell',
    hint: 'Hold to aim blast arc & radius, release to drop artillery shell',
    mode: 'aim-point',
    radius: 3.4,
  },
  {
    id: 'c4',
    key: '6',
    name: 'C4 Charge',
    hint: 'Hold to aim column, release to plant · Space or Detonate for implosion',
    mode: 'aim-point',
    radius: 2.55,
  },
  {
    id: 'laser',
    key: '7',
    name: 'Orbital Laser',
    hint: 'Hold & sweep across buildings to slice them cleanly in half',
    mode: 'hold-fire',
    radius: 1.55,
  },
  {
    id: 'quake',
    key: '8',
    name: 'Seismic',
    hint: 'Hold to aim epicenter, release to send tectonic shockwaves',
    mode: 'aim-point',
    radius: 15.0,
  },
  {
    id: 'carpet',
    key: '9',
    name: 'Air Strike',
    hint: 'Hold & drag flight path across city, release for rolling carpet bomb',
    mode: 'aim-dir',
    radius: 2.8,
  },
  {
    id: 'vortex',
    key: '0',
    name: 'Singularity',
    hint: 'Hold to aim gravity well, release to tear buildings into swirling orbit',
    mode: 'aim-point',
    radius: 7.2,
  },
  {
    id: 'nuke',
    key: '-',
    name: 'Nova',
    hint: 'Hold to aim ground zero, release for city-scale thermobaric shockwave',
    mode: 'aim-point',
    radius: 13.5,
  },
];

export class WeaponSystem {
  constructor(world, camera, audio) {
    this.world = world;
    this.camera = camera;
    this.audio = audio;

    this.activeId = 'railgun';

    // Active projectiles & VFX
    this.shells = []; // Falling artillery, carpet bombs, nuke warhead
    this.directProjectiles = []; // Head-on rockets & autocannon rounds
    this.railBeams = []; // Lingering crisp railgun piercing shock-trails
    this.rams = []; // Heavy iron wrecking spheres
    this.c4s = []; // Planted C4 charges
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.cannon = { active: false, x: 0, y: 0, z: 0, cooldown: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];

    // Universal Hold-to-Aim state
    this.hover = null;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
  }

  reset(world) {
    this.world = world;
    this.shells = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.rams = [];
    this.c4s = [];
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.cannon = { active: false, x: 0, y: 0, z: 0, cooldown: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;
    if (this.audio) this.audio.stopLaser();
  }

  clearTransient() {
    this.shells = [];
    this.directProjectiles = [];
    this.railBeams = [];
    this.rams = [];
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.laser.active = false;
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
    this.laser.active = false;
    this.cannon.active = false;
    if (this.audio) this.audio.stopLaser();
  }

  // Compute head-on origin & normalized direction for direct-fire weapons!
  // If user dragged far (>1.2 units), shoot along their exact custom drag vector;
  // otherwise shoot straight HEAD-ON from the camera's foreground edge into the target facade!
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

    // Head-on from camera foreground edge straight into target point at its exact elevation!
    const fwd = this.camera.forwardHorizontal();
    const target = end || start;
    const z = Math.max(0.55, target.z);
    const launchBack = 24;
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

    // Universal Hold-to-Aim for all targeted & directional weapons!
    this.aiming = true;
    this.aimStart = { ...hit };
    this.aimCurrent = { ...hit };
  }

  onPointerMove(hit) {
    this.hover = hit;
    if (this.aiming) {
      this.aimCurrent = { ...hit };
    }
    if (this.laser.active) {
      this.laser.x = hit.x;
      this.laser.y = hit.y;
      this.laser.z = hit.z;
    }
    if (this.cannon.active) {
      this.cannon.x = hit.x;
      this.cannon.y = hit.y;
      this.cannon.z = hit.z;
    }
  }

  onPointerUp(hit) {
    const w = this.getActiveWeapon();

    if (this.laser.active) {
      this.laser.active = false;
      if (this.audio) this.audio.stopLaser();
    }
    if (this.cannon.active) {
      this.cannon.active = false;
    }

    if (!this.aiming) return;
    const start = this.aimStart;
    const end = hit || this.aimCurrent || start;
    this.aiming = false;
    this.aimStart = null;
    this.aimCurrent = null;

    if (w.mode === 'aim-dir') {
      this._fireDirectionalWeapon(w.id, start, end);
    } else if (w.mode === 'aim-point') {
      this._firePointWeapon(w.id, end);
    }
  }

  _fireDirectionalWeapon(id, start, end) {
    const vec = this.computeHeadOnVector(start, end);

    if (id === 'railgun') {
      this._fireRailgun(vec);
    } else if (id === 'rockets') {
      // Launch 5-rocket head-on salvo straight into the targeted floor/base!
      const perpX = -vec.ny;
      const perpY = vec.nx;
      for (let i = 0; i < 5; i++) {
        const spread = (i - 2) * 0.72;
        const delay = i * 0.065;
        const speed = 38;
        const sx = vec.ox + perpX * spread * 1.4;
        const sy = vec.oy + perpY * spread * 1.4;
        const sz = Math.max(0.6, vec.oz + (Math.random() - 0.5) * 0.9);
        const tx = vec.tx + perpX * spread + (Math.random() - 0.5) * 0.4;
        const ty = vec.ty + perpY * spread + (Math.random() - 0.5) * 0.4;
        const tz = Math.max(0.45, vec.tz + (Math.random() - 0.5) * 0.5);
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
          radius: 1.85,
          power: 84,
          trail: [],
        });
      }
      if (this.audio) this.audio.playRocket();
    } else if (id === 'wrecking') {
      if (!vec.customDrag) {
        const speed = 30;
        this.rams.push({
          x: vec.ox + vec.nx * 8,
          y: vec.oy + vec.ny * 8,
          z: Math.max(1.2, vec.tz),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 1.0,
          r: 0.98,
          energy: 18,
          age: 0,
          trail: [],
        });
      } else {
        const speed = clamp(vec.dist * 3.4, 16, 36);
        this.rams.push({
          x: start.x - vec.nx * 2.2,
          y: start.y - vec.ny * 2.2,
          z: Math.max(1.2, start.z),
          vx: vec.nx * speed,
          vy: vec.ny * speed,
          vz: 1.8,
          r: 0.98,
          energy: 20,
          age: 0,
          trail: [],
        });
      }
      if (this.audio) this.audio.playImpact(1.4);
    } else if (id === 'carpet') {
      const nx = vec.nx;
      const ny = vec.ny;
      const runLen = vec.customDrag ? clamp(vec.dist, 10, 32) : 18;
      const midX = (start.x + end.x) * 0.5;
      const midY = (start.y + end.y) * 0.5;
      const sx = midX - nx * (runLen * 0.5 + 10);
      const sy = midY - ny * (runLen * 0.5 + 10);
      const bombs = 9;
      this.jets.push({
        x: sx,
        y: sy,
        sx,
        sy,
        nx,
        ny,
        speed: (runLen + 22) / 1.45,
        age: 0,
        duration: 1.55,
        nextDrop: 0.22,
        dropInterval: 0.85 / bombs,
        dropsLeft: bombs,
      });
      if (this.audio) this.audio.playBeep(620);
    }
  }

  _fireRailgun(vec) {
    // Realistic kinetic rail slug: punches a crisp localized hole right at your aimed elevation!
    const beamLen = 46;
    const x0 = vec.ox;
    const y0 = vec.oy;
    const z0 = Math.max(0.55, vec.tz);

    const affected = new Map(); // bId -> first hit point
    const pierceRadius = 1.22;
    const candidates = [];

    for (const b of this.world.city.blocks) {
      if (!b.alive) continue;
      const bx = b.x + (b.sagX || 0);
      const by = b.y + (b.sagY || 0);
      const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
      const vx = bx - x0;
      const vy = by - y0;
      const proj = vx * vec.nx + vy * vec.ny;
      if (proj < 0 || proj > beamLen) continue;

      const cx = x0 + vec.nx * proj;
      const cy = y0 + vec.ny * proj;
      const dist3D = Math.hypot(bx - cx, by - cy, bz - z0);
      if (dist3D <= pierceRadius * 1.4) {
        candidates.push({ b, proj, dist3D, cx, cy });
      }
    }

    candidates.sort((a, b) => a.proj - b.proj);

    let kineticEnergy = 580; // Punches glass & cracks concrete; takes 2-3 shots to sever a wide building
    let endProj = beamLen;

    for (const c of candidates) {
      if (kineticEnergy <= 20) break;
      const b = c.b;
      const falloff = clamp(1 - c.dist3D / (pierceRadius * 1.45), 0.2, 1);
      const rawDmg = Math.min(195, kineticEnergy * 0.48) * falloff;
      const resist = b.material === 'steel' ? 1.5 : b.material === 'glass' ? 0.5 : 1.05;

      b.hp -= rawDmg;
      b.scorch = clamp(b.scorch + 0.45 * falloff, 0, 1);
      if (!affected.has(b.buildingId)) {
        affected.set(b.buildingId, { x: c.cx, y: c.cy, z: z0 });
      }

      kineticEnergy -= Math.min(b.maxHp * 0.45, rawDmg) * resist * 0.58;

      if (b.hp <= 0) {
        this.world.destroyBlock(
          b,
          vec.nx * 14 + (b.x - c.cx) * 3.0,
          vec.ny * 14 + (b.y - c.cy) * 3.0,
          1.6 + (Math.random() - 0.5) * 2.0,
          true
        );
      }

      if (kineticEnergy <= 20) {
        endProj = c.proj + 1.1;
      }
    }

    for (const [bId, imp] of affected.entries()) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) {
        bldg.swayVelX += vec.nx * 0.9;
        bldg.swayVelY += vec.ny * 0.9;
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
        maxR: 2.0,
        speed: 17,
        alpha: 0.78,
        color: 'vermilion',
        width: 1.35,
      });
    }

    this.camera.addShake(6.5);
    if (this.audio) this.audio.playRailgun();
  }

  _fireCannonRound(target) {
    const fwd = this.camera.forwardHorizontal();
    const tz = Math.max(0.45, target.z);
    const sx = target.x - fwd.x * 26 + (Math.random() - 0.5) * 0.4;
    const sy = target.y - fwd.y * 26 + (Math.random() - 0.5) * 0.4;
    const sz = tz + 0.8 + (Math.random() - 0.5) * 0.35;
    const dx = target.x - sx + (Math.random() - 0.5) * 0.38;
    const dy = target.y - sy + (Math.random() - 0.5) * 0.38;
    const dz = tz - sz;
    const len = Math.max(0.5, Math.hypot(dx, dy, dz));
    const speed = 56;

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
      radius: 1.2,
      power: 55,
      trail: [],
    });

    this.camera.addShake(1.0);
    if (this.audio) this.audio.playCannon();
  }

  _firePointWeapon(id, hit) {
    if (id === 'artillery') {
      const startZ = hit.z + 28;
      const offsetX = -5.5 + (Math.random() - 0.5) * 2.5;
      const offsetY = -5.5 + (Math.random() - 0.5) * 2.5;
      this.shells.push({
        kind: 'artillery',
        x: hit.x + offsetX,
        y: hit.y + offsetY,
        z: startZ,
        tx: hit.x,
        ty: hit.y,
        tz: hit.z,
        t: 0,
        duration: 0.44,
        sx: hit.x + offsetX,
        sy: hit.y + offsetY,
        sz: startZ,
        radius: 2.6,
        power: 215,
      });
      if (this.audio) this.audio.playBeep(480);
    } else if (id === 'c4') {
      const idx = this.c4s.length + 1;
      this.c4s.push({
        index: idx,
        x: hit.x + (hit.normal ? hit.normal.x * 0.08 : 0),
        y: hit.y + (hit.normal ? hit.normal.y * 0.08 : 0),
        z: hit.z + (hit.normal ? hit.normal.z * 0.08 : 0.06),
        block: hit.block || null,
        pulse: 0,
      });
      if (this.audio) this.audio.playBeep(880 + idx * 35);
    } else if (id === 'quake') {
      this.quakes.push({
        x: hit.x,
        y: hit.y,
        r: 0.4,
        maxR: 28,
        speed: 15.5,
        hitBuildings: new Set(),
        age: 0,
      });
      this.camera.addShake(10.5);
      if (this.audio) this.audio.playQuake();
    } else if (id === 'vortex') {
      this.vortices.push({
        x: hit.x,
        y: hit.y,
        z: Math.max(4.5, hit.z + 3.2),
        age: 0,
        duration: 2.9,
        radius: 7.4,
        spin: 0,
      });
      if (this.audio) this.audio.playVortex();
    } else if (id === 'nuke') {
      this.shells.push({
        kind: 'nuke',
        x: hit.x,
        y: hit.y,
        z: hit.z + 36,
        tx: hit.x,
        ty: hit.y,
        tz: Math.max(0.5, hit.z),
        t: 0,
        duration: 0.9,
        sx: hit.x,
        sy: hit.y,
        sz: hit.z + 36,
        radius: 12.2,
        power: 640,
      });
      if (this.audio) this.audio.playBeep(320);
    }
  }

  detonateC4() {
    if (this.c4s.length === 0) return false;
    const list = this.c4s.slice();
    this.c4s = [];
    for (let i = 0; i < list.length; i++) {
      this.c4DetonateQueue.push({
        ...list[i],
        delay: i * 0.09,
      });
    }
    return true;
  }

  clearC4() {
    this.c4s = [];
  }

  _sliceLaser(lx, ly, lz, dt) {
    const affectedBuildings = new Set();
    const cutRadius = 1.25;

    // Slice cleanly from the aimed impact elevation lz upwards (never secretly deleting floor 0 when aiming high!)
    for (const b of this.world.city.blocks) {
      if (!b.alive) continue;
      const bx = b.x + (b.sagX || 0);
      const by = b.y + (b.sagY || 0);
      const bz = b.z + (b.sagZ || 0);
      const d2 = Math.hypot(bx - lx, by - ly);
      if (d2 > cutRadius) continue;
      if (bz + b.h < lz - 0.8) continue;

      const factor = clamp(1 - d2 / cutRadius, 0.28, 1);
      b.hp -= 340 * factor * dt;
      b.scorch = clamp(b.scorch + dt * 3.5, 0, 1);
      b.burn = Math.max(b.burn, 2.5);

      if (b.hp <= 0) {
        this.world.destroyBlock(
          b,
          (bx - lx) * 3.2 + (Math.random() - 0.5) * 1.5,
          (by - ly) * 3.2 + (Math.random() - 0.5) * 1.5,
          1.5,
          true
        );
        affectedBuildings.add(b.buildingId);
      }
    }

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
    }

    this.laser.tick += dt;
    if (this.laser.tick > 0.08) {
      this.laser.tick = 0;
      this.world.craters.push({
        x: lx,
        y: ly,
        r: 0.7,
        baseAlpha: 0.72,
        alpha: 0.72,
        scale: 1.0,
        age: 0,
        lifetime: 12 + Math.random() * 4,
        seed: Math.floor(Math.random() * 1e6),
      });
      if (this.world.craters.length > 110) this.world.craters.shift();
      this.camera.addShake(1.1);
    }
  }

  update(dt) {
    // 1. C4 blinking & sequential detonation
    for (const c of this.c4s) {
      c.pulse += dt * 5.2;
      if (c.block && !c.block.alive) {
        c.z = Math.max(0.08, c.z - dt * 6);
      }
    }
    for (let i = this.c4DetonateQueue.length - 1; i >= 0; i--) {
      const q = this.c4DetonateQueue[i];
      q.delay -= dt;
      if (q.delay <= 0) {
        this.world.explode(q.x, q.y, q.z, 2.35, 390, {
          ignite: true,
          ejectSpeed: 10.0,
          craterScale: 0.45,
        });
        this.camera.addShake(5.5);
        this.c4DetonateQueue.splice(i, 1);
      }
    }

    // 2. Orbital Laser
    if (this.laser.active) {
      this._sliceLaser(this.laser.x, this.laser.y, this.laser.z, dt);
      const last = this.laser.trail[this.laser.trail.length - 1];
      if (!last || Math.hypot(last.x - this.laser.x, last.y - this.laser.y) > 0.22) {
        this.laser.trail.push({ x: this.laser.x, y: this.laser.y, z: this.laser.z, age: 0 });
      }
    }
    for (let i = this.laser.trail.length - 1; i >= 0; i--) {
      this.laser.trail[i].age += dt;
      if (this.laser.trail[i].age > 0.65) this.laser.trail.splice(i, 1);
    }

    // 3. Head-On Autocannon rapid fire
    if (this.cannon.active) {
      this.cannon.cooldown -= dt;
      if (this.cannon.cooldown <= 0) {
        this.cannon.cooldown = 0.085;
        this._fireCannonRound({ x: this.cannon.x, y: this.cannon.y, z: this.cannon.z });
      }
    }

    // 4. Direct-fire head-on projectiles (Rockets & Autocannon shells)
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

      // Smoke puff behind rockets
      if (p.kind === 'rocket' && Math.random() < dt * 28) {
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

      // Check collision against alive blocks using fast spatial grid lookup!
      const gx = Math.round(p.x);
      const gy = Math.round(p.y);
      const gz = Math.max(0, Math.floor(p.z / 0.94));
      const hitBlock = this.world.blockGrid.get(`${gx},${gy},${gz}`);

      if (hitBlock || p.z <= 0.1 || p.traveled >= p.maxDist) {
        const speed = Math.hypot(p.vx, p.vy) || 1;
        this.world.explode(p.x, p.y, Math.max(0.2, p.z), p.radius, p.power, {
          ignite: p.kind === 'rocket',
          ejectSpeed: p.kind === 'rocket' ? 11.5 : 8.5,
          dirX: (p.vx / speed) * 4.5,
          dirY: (p.vy / speed) * 4.5,
          silent: p.kind === 'cannon',
          craterScale: p.kind === 'cannon' ? 0.35 : 0.52,
        });
        this.camera.addShake(p.kind === 'rocket' ? 4.8 : 1.6);
        this.directProjectiles.splice(i, 1);
      }
    }

    // 5. Railgun beams fade
    for (let i = this.railBeams.length - 1; i >= 0; i--) {
      const rb = this.railBeams[i];
      rb.age += dt;
      if (rb.age >= rb.duration) this.railBeams.splice(i, 1);
    }

    // 6. Falling shells
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt / s.duration;
      const u = clamp(s.t, 0, 1);
      const easeZ = u * u;
      s.x = s.sx + (s.tx - s.sx) * u;
      s.y = s.sy + (s.ty - s.sy) * u;
      s.z = s.sz + (s.tz - s.sz) * easeZ;

      if (u >= 1) {
        if (s.kind === 'nuke') {
          this._detonateNuke(s.tx, s.ty, s.tz);
        } else {
          this.world.explode(s.tx, s.ty, s.tz, s.radius, s.power, {
            ignite: s.kind === 'carpet',
          });
          this.camera.addShake(s.kind === 'artillery' ? 6.5 : 5.2);
        }
        this.shells.splice(i, 1);
      }
    }

    // 7. Heavy Kinetic Rams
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
          this.world.explode(r.x, r.y, 0.2, 2.5, 145, { fireball: false, ejectSpeed: 8 });
          this.camera.addShake(5.0);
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
        for (const b of this.world.city.blocks) {
          if (!b.alive) continue;
          const bx = b.x + (b.sagX || 0);
          const by = b.y + (b.sagY || 0);
          const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
          const dist = Math.hypot(bx - r.x, by - r.y, bz - r.z);
          if (dist < r.r + 0.75) {
            const impactDmg = speed * 7.2;
            b.hp -= impactDmg;
            b.scorch = clamp(b.scorch + 0.2, 0, 1);
            affected.add(b.buildingId);
            if (b.hp <= 0) {
              this.world.destroyBlock(
                b,
                r.vx * 0.62 + (Math.random() - 0.5) * 2.5,
                r.vy * 0.62 + (Math.random() - 0.5) * 2.5,
                Math.max(1.2, r.vz * 0.3 + 2.2),
                false
              );
              const drag = b.material === 'steel' ? 0.84 : b.material === 'glass' ? 0.96 : 0.89;
              r.vx *= drag;
              r.vy *= drag;
              r.energy -= b.material === 'steel' ? 2.2 : 0.85;
            } else {
              r.vx *= -0.35;
              r.vy *= -0.35;
              r.energy -= 3.8;
            }
          }
        }
        if (affected.size > 0) {
          for (const bId of affected) {
            const bldg = this.world.city.buildings.get(bId);
            if (bldg) {
              bldg.lastImpact = { x: r.x, y: r.y, z: r.z };
              bldg.dirty = true;
            }
          }
          this.camera.addShake(3.0);
          if (this.audio) this.audio.playImpact(0.95);
        }
      }

      if (r.age > 5.2 || r.energy <= 0 || Math.hypot(r.x, r.y) > 44) {
        this.rams.splice(i, 1);
      }
    }

    // 8. Air Strike jets
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const j = this.jets[i];
      j.age += dt;
      j.x += j.nx * j.speed * dt;
      j.y += j.ny * j.speed * dt;
      if (j.dropsLeft > 0 && j.age >= j.nextDrop) {
        j.nextDrop += j.dropInterval;
        j.dropsLeft--;
        const spreadX = (Math.random() - 0.5) * 1.5;
        const spreadY = (Math.random() - 0.5) * 1.5;
        this.shells.push({
          kind: 'carpet',
          x: j.x + spreadX,
          y: j.y + spreadY,
          z: 20,
          tx: j.x + j.nx * 1.6 + spreadX,
          ty: j.y + j.ny * 1.6 + spreadY,
          tz: 0.4,
          t: 0,
          duration: 0.36,
          sx: j.x + spreadX,
          sy: j.y + spreadY,
          sz: 20,
          radius: 2.75,
          power: 195,
        });
      }
      if (j.age >= j.duration) this.jets.splice(i, 1);
    }

    // 9. Seismic Quakes
    for (let i = this.quakes.length - 1; i >= 0; i--) {
      const q = this.quakes[i];
      q.age += dt;
      q.r += q.speed * dt;
      const band = 2.1;

      for (const bldg of this.world.city.buildings.values()) {
        if (q.hitBuildings.has(bldg.id)) continue;
        const alive = bldg.blocks.filter((b) => b.alive && !b.collapsing);
        if (alive.length === 0) continue;

        const sample = alive[0];
        const dist = Math.hypot(sample.x - q.x, sample.y - q.y);
        if (Math.abs(dist - q.r) < band) {
          q.hitBuildings.add(bldg.id);
          const falloff = clamp(1 - dist / q.maxR, 0.2, 1);
          const invD = dist > 0.1 ? 1 / dist : 1;
          bldg.swayVelX += ((sample.x - q.x) * invD) * falloff * 2.2;
          bldg.swayVelY += ((sample.y - q.y) * invD) * falloff * 2.2;

          let maxGz = 0;
          for (const b of alive) if (b.gz > maxGz) maxGz = b.gz;
          const heightFactor = clamp(maxGz / 8.5, 0.35, 1.75);
          const shearPower = 155 * falloff * heightFactor;

          for (const b of alive) {
            if (b.gz <= 2) {
              b.hp -= shearPower * (0.5 + Math.random() * 0.7);
              if (b.hp <= 0) {
                this.world.destroyBlock(
                  b,
                  (b.x - q.x) * invD * 2.2,
                  (b.y - q.y) * invD * 2.2,
                  0.4,
                  true
                );
                bldg.dirty = true;
              } else if (b.hp < b.maxHp * 0.5) {
                bldg.dirty = true;
              }
            }
          }
        }
      }

      if (q.r >= q.maxR) this.quakes.splice(i, 1);
    }

    // 10. Gravity Singularities (tears glass & weakened blocks progressively before heavy steel cores)
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.age += dt;
      v.spin += dt * 7.5;
      const pullR = v.radius * clamp(v.age * 1.4, 0.3, 1.05);

      for (const b of this.world.city.blocks) {
        if (!b.alive || b.collapsing) continue;
        const dist = Math.hypot(b.x - v.x, b.y - v.y, b.z - v.z);
        if (dist < pullR) {
          const pullStrength = (1 - dist / pullR) * 165 * dt;
          b.hp -= pullStrength;
          if (b.hp <= 0) {
            const dx = v.x - b.x;
            const dy = v.y - b.y;
            const dz = v.z - b.z;
            const d = Math.max(0.5, Math.hypot(dx, dy, dz));
            this.world.destroyBlock(
              b,
              (dx / d) * 8 - (dy / d) * 6,
              (dy / d) * 8 + (dx / d) * 6,
              (dz / d) * 8 + 2,
              false
            );
            const bldg = this.world.city.buildings.get(b.buildingId);
            if (bldg) bldg.dirty = true;
          }
        }
      }

      for (const d of this.world.debris) {
        const dx = v.x - d.x;
        const dy = v.y - d.y;
        const dz = v.z - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < pullR * 1.45 && dist > 0.2) {
          const inv = 1 / dist;
          d.vx += (dx * inv) * 36 * dt - (dy * inv) * 28 * dt;
          d.vy += (dy * inv) * 36 * dt + (dx * inv) * 28 * dt;
          d.vz += (dz * inv) * 36 * dt + 14 * dt;
          d.vx *= Math.exp(-1.5 * dt);
          d.vy *= Math.exp(-1.5 * dt);
          d.vz *= Math.exp(-1.2 * dt);
        }
      }

      for (const car of this.world.city.cars) {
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

      this.camera.addShake(1.4);

      if (v.age >= v.duration) {
        this.world.explode(v.x, v.y, v.z, 6.8, 290, {
          ejectSpeed: 20,
          color: 'ink',
          fireball: false,
          noCrater: true,
        });
        this.camera.addShake(11);
        this.vortices.splice(i, 1);
      }
    }

    // 11. Mushrooms
    for (let i = this.mushrooms.length - 1; i >= 0; i--) {
      const m = this.mushrooms[i];
      m.age += dt;
      if (m.age > m.duration) this.mushrooms.splice(i, 1);
    }
  }

  _detonateNuke(x, y, z) {
    this.world.flash = 1.0;
    this.world.flashInvert = 1.0;
    this.camera.addShake(22);

    this.world.explode(x, y, z, 12.8, 690, {
      ignite: true,
      ejectSpeed: 20,
      shockScale: 1.9,
      shockSpeed: 24,
      shockWidth: 3.4,
      craterScale: 0.56,
    });

    this.mushrooms.push({ x, y, z: 0.2, age: 0, duration: 5.5 });

    if (this.audio) {
      this.audio.playExplosion(2.4);
      setTimeout(() => this.audio && this.audio.playQuake(), 120);
    }
  }
}
