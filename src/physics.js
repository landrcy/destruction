// Realistic Structural Collapse Physics, Shrink-Fade Debris Cleanup & Rewind Time Buffer
import { clamp } from './math.js';
import { WORLD_HALF } from './city.js';

const GRAVITY = 25.0;
const MAX_ACTIVE_DEBRIS = 420;
const MAX_SETTLED_RUBBLE = 560;
const MAX_PARTICLES = 460;
const MAX_CRATERS = 110;

const HISTORY_STEP = 0.05; // 20 Hz keyframes
const MAX_HISTORY_FRAMES = 360; // 18 seconds of smooth rewind tape!

const MAT_LIST = ['concrete', 'glass', 'steel', 'plaster', 'bridge', 'foliage', 'accent'];
const PARTICLE_KINDS = ['smoke', 'dust', 'fire', 'shard'];

export class DestructionWorld {
  constructor(city, audio) {
    this.city = city;
    this.audio = audio;

    this.debris = [];
    this.rubble = [];
    this.particles = [];
    this.shockwaves = [];
    this.craters = [];

    this.flash = 0;
    this.flashInvert = 0;

    this.destroyedBlocks = 0;
    this.damageValue = 0;

    // Spatial index of alive blocks for fast visibility culling & structural solving
    this.blockGrid = new Map();
    this._rebuildSpatialIndex();

    // Record initial floor counts per building so bottom-destruction ratio is exact!
    for (const bldg of this.city.buildings.values()) {
      const floorCounts = new Map();
      for (const b of bldg.blocks) {
        floorCounts.set(b.gz, (floorCounts.get(b.gz) || 0) + 1);
      }
      bldg.initialFloorCounts = floorCounts;
    }

    // Rewind Time Ring Buffer
    this.history = [];
    this.historyAccum = 0;
    this.rewinding = false;
    this.rewindAccum = 0;
    this.captureSnapshot();
  }

  _gridKey(gx, gy, gz) {
    return `${gx},${gy},${gz}`;
  }

  _rebuildSpatialIndex() {
    this.blockGrid.clear();
    for (const b of this.city.blocks) {
      if (b.alive) {
        this.blockGrid.set(this._gridKey(b.gx, b.gy, b.gz), b);
      }
    }
  }

  getDestructionPercent() {
    if (!this.city.totalBlocks) return 0;
    return Math.min(100, (this.destroyedBlocks / this.city.totalBlocks) * 100);
  }

  canRewind() {
    return this.history.length > 1;
  }

  getHistorySeconds() {
    return (this.history.length - 1) * HISTORY_STEP;
  }

  captureSnapshot() {
    const blocks = this.city.blocks;
    const n = blocks.length;
    const alive = new Uint8Array(n);
    const hp = new Uint8Array(n);
    const scorch = new Uint8Array(n);

    for (let i = 0; i < n; i++) {
      const b = blocks[i];
      alive[i] = b.alive ? 1 : 0;
      hp[i] = clamp(Math.round((b.hp / b.maxHp) * 255), 0, 255);
      scorch[i] = clamp(Math.round(b.scorch * 255), 0, 255);
    }

    const debrisSnap = this.debris.map((d) => [
      d.x, d.y, d.z,
      d.rx, d.ry, d.rz,
      d.w, d.d, d.h,
      MAT_LIST.indexOf(d.material),
      d.scorch,
      d.vx, d.vy, d.vz,
      d.vrx, d.vry, d.vrz,
    ]);

    const rubbleSnap = this.rubble.map((r) => [
      r.x, r.y, r.h, r.yaw, r.w, r.d,
      MAT_LIST.indexOf(r.material),
      r.scorch,
      r.age,
      r.lifetime,
      r.scale,
      r.alpha,
    ]);

    const cratersSnap = this.craters.map((c) => [
      c.x, c.y, c.r, c.alpha, c.seed, c.age, c.lifetime, c.scale,
    ]);

    const particlesSnap = this.particles.map((p) => [
      PARTICLE_KINDS.indexOf(p.kind),
      p.x, p.y, p.z,
      p.size, p.life, p.maxLife,
      p.vx, p.vy, p.vz,
    ]);

    const shockSnap = this.shockwaves.map((s) => [
      s.x, s.y, s.z, s.r, s.maxR, s.speed, s.alpha,
      s.color === 'vermilion' ? 1 : 0,
      s.width,
    ]);

    const carSnap = this.city.cars.map((c) => [
      c.x, c.y, c.z, c.launched ? 1 : 0, c.vx, c.vy, c.vz,
    ]);

    this.history.push({
      alive,
      hp,
      scorch,
      destroyedBlocks: this.destroyedBlocks,
      damageValue: this.damageValue,
      debris: debrisSnap,
      rubble: rubbleSnap,
      craters: cratersSnap,
      particles: particlesSnap,
      shockwaves: shockSnap,
      cars: carSnap,
    });

    if (this.history.length > MAX_HISTORY_FRAMES) {
      this.history.shift();
    }
  }

  _applySnapshot(snap) {
    const blocks = this.city.blocks;
    const n = blocks.length;
    this.blockGrid.clear();

    for (let i = 0; i < n; i++) {
      const b = blocks[i];
      b.alive = snap.alive[i] === 1;
      b.hp = (snap.hp[i] / 255) * b.maxHp;
      b.scorch = snap.scorch[i] / 255;
      b.buckling = 0;
      b.burn = 0;
      if (b.alive) {
        this.blockGrid.set(this._gridKey(b.gx, b.gy, b.gz), b);
      }
    }

    for (const bldg of this.city.buildings.values()) {
      bldg.swayX *= 0.8;
      bldg.swayY *= 0.8;
      bldg.swayVelX = 0;
      bldg.swayVelY = 0;
      bldg.dirty = false;
    }

    this.destroyedBlocks = snap.destroyedBlocks;
    this.damageValue = snap.damageValue;

    this.debris = snap.debris.map((d) => ({
      x: d[0], y: d[1], z: d[2],
      rx: d[3], ry: d[4], rz: d[5],
      w: d[6], d: d[7], h: d[8],
      material: MAT_LIST[d[9]] || 'concrete',
      scorch: d[10],
      vx: d[11], vy: d[12], vz: d[13],
      vrx: d[14], vry: d[15], vrz: d[16],
      age: 0,
      bounces: 0,
      heavy: false,
      sourceBuilding: -1,
    }));

    this.rubble = snap.rubble.map((r) => ({
      x: r[0], y: r[1], z: 0,
      h: r[2], yaw: r[3], w: r[4], d: r[5],
      material: MAT_LIST[r[6]] || 'concrete',
      scorch: r[7],
      age: r[8],
      lifetime: r[9],
      scale: r[10],
      alpha: r[11],
    }));

    this.craters = snap.craters.map((c) => ({
      x: c[0], y: c[1], r: c[2],
      alpha: c[3], seed: c[4],
      age: c[5], lifetime: c[6], scale: c[7],
    }));

    this.particles = snap.particles.map((p) => ({
      kind: PARTICLE_KINDS[p[0]] || 'smoke',
      x: p[1], y: p[2], z: p[3],
      size: p[4], life: p[5], maxLife: p[6],
      vx: p[7], vy: p[8], vz: p[9],
    }));

    this.shockwaves = snap.shockwaves.map((s) => ({
      x: s[0], y: s[1], z: s[2],
      r: s[3], maxR: s[4], speed: s[5],
      alpha: s[6], color: s[7] ? 'vermilion' : 'ink',
      width: s[8],
    }));

    for (let i = 0; i < this.city.cars.length && i < snap.cars.length; i++) {
      const c = this.city.cars[i];
      const sc = snap.cars[i];
      c.x = sc[0];
      c.y = sc[1];
      c.z = sc[2];
      c.launched = sc[3] === 1;
      c.vx = sc[4];
      c.vy = sc[5];
      c.vz = sc[6];
    }
  }

  // Step backward smoothly through temporal history! Returns false when tape reaches start.
  stepRewind(dt) {
    if (this.history.length <= 1) return false;
    this.rewindAccum += dt * 1.4; // Crisp 1.4x reverse speed
    let stepped = false;
    while (this.rewindAccum >= HISTORY_STEP && this.history.length > 1) {
      this.rewindAccum -= HISTORY_STEP;
      this.history.pop();
      stepped = true;
    }
    if (stepped) {
      this._applySnapshot(this.history[this.history.length - 1]);
    }
    return this.history.length > 1;
  }

  // Apply radial explosion at (ex, ey, ez)
  explode(ex, ey, ez, radius, power, opts = {}) {
    const affectedBuildings = new Set();
    const hitBlocks = [];

    // Ground crater & scorch mark that will shrink & fade over time
    if (ez < radius * 1.25 && !opts.noCrater) {
      const r = clamp(radius * (opts.craterScale || 0.62), 0.7, 7.2);
      this.craters.push({
        x: ex,
        y: ey,
        r,
        baseAlpha: 0.85,
        alpha: 0.85,
        scale: 1.0,
        age: 0,
        lifetime: 13 + Math.random() * 5,
        seed: Math.floor(Math.random() * 1e6),
      });
      if (this.craters.length > MAX_CRATERS) this.craters.shift();
    }

    this.shockwaves.push({
      x: ex,
      y: ey,
      z: Math.max(0.08, ez),
      r: 0.2,
      maxR: radius * (opts.shockScale || 1.65),
      speed: opts.shockSpeed || (15 + radius * 2.5),
      alpha: 0.92,
      color: opts.color || 'vermilion',
      width: opts.shockWidth || 2.2,
    });

    this.spawnBlastVFX(ex, ey, ez, radius, opts.fireball !== false);

    for (const b of this.city.blocks) {
      if (!b.alive) continue;
      const dx = b.x - ex;
      const dy = b.y - ey;
      const dz = b.z + b.h * 0.5 - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius * 1.35) continue;

      const norm = clamp(1 - dist / (radius * 1.22), 0, 1);
      const falloff = norm * norm;
      const dmg = power * falloff * (b.material === 'glass' ? 1.55 : 1.0);

      if (dmg > 4) {
        b.scorch = clamp(b.scorch + falloff * 0.85, 0, 1);
        b.hp -= dmg;
        if (opts.ignite && falloff > 0.25 && Math.random() < falloff * 0.55) {
          b.burn = Math.max(b.burn, 2.5 + Math.random() * 4.5);
        }
        if (b.hp <= 0) {
          const invD = dist > 0.05 ? 1 / dist : 1;
          const speed = (4.2 + falloff * (opts.ejectSpeed || 13.0)) / Math.sqrt(b.mass);
          hitBlocks.push({
            block: b,
            vx: dx * invD * speed + (opts.dirX || 0) + (Math.random() - 0.5) * 2.4,
            vy: dy * invD * speed + (opts.dirY || 0) + (Math.random() - 0.5) * 2.4,
            vz: Math.max(1.0, dz * invD * speed + 2.4 + falloff * 4.8),
            shatter: falloff > 0.55,
          });
          affectedBuildings.add(b.buildingId);
        } else {
          const bldg = this.city.buildings.get(b.buildingId);
          if (bldg) {
            const invD = dist > 0.1 ? 1 / dist : 1;
            bldg.swayVelX += dx * invD * falloff * 0.45;
            bldg.swayVelY += dy * invD * falloff * 0.45;
          }
          if (b.hp < b.maxHp * 0.52) {
            affectedBuildings.add(b.buildingId);
          }
        }
      }
    }

    for (const h of hitBlocks) {
      this.destroyBlock(h.block, h.vx, h.vy, h.vz, h.shatter);
    }

    for (const d of this.debris) {
      const dx = d.x - ex;
      const dy = d.y - ey;
      const dz = d.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius * 1.5 && dist > 0.05) {
        const push = (1 - dist / (radius * 1.5)) * (8 + radius * 1.2);
        d.vx += (dx / dist) * push;
        d.vy += (dy / dist) * push;
        d.vz += Math.max(2, (dz / dist) * push + 3.2);
      }
    }

    for (const car of this.city.cars) {
      if (!car.alive) continue;
      const dx = car.x - ex;
      const dy = car.y - ey;
      const dist = Math.hypot(dx, dy);
      if (dist < radius * 1.4) {
        const f = clamp(1 - dist / (radius * 1.4), 0.15, 1);
        const inv = dist > 0.05 ? 1 / dist : 1;
        car.launched = true;
        car.vx += dx * inv * (7 + f * 12);
        car.vy += dy * inv * (7 + f * 12);
        car.vz += 5 + f * 9.5;
      }
    }

    for (const bId of affectedBuildings) {
      const bldg = this.city.buildings.get(bId);
      if (bldg) bldg.dirty = true;
    }

    if (this.audio && !opts.silent) {
      this.audio.playExplosion(clamp(radius / 4.2, 0.45, 2.2));
    }

    return hitBlocks.length;
  }

  destroyBlock(b, vx = 0, vy = 0, vz = 1.2, shatter = false, cohesiveFall = false) {
    if (!b.alive) return;
    b.alive = false;
    this.blockGrid.delete(this._gridKey(b.gx, b.gy, b.gz));
    this.destroyedBlocks++;
    this.damageValue += b.value;

    const isGlass = b.material === 'glass';
    const pieces = cohesiveFall ? 1 : shatter ? (isGlass ? 2 : 2) : 1;

    for (let i = 0; i < pieces; i++) {
      const scale = cohesiveFall ? 0.92 : pieces === 1 ? 0.8 + Math.random() * 0.18 : 0.45 + Math.random() * 0.25;
      const jitter = cohesiveFall ? 0.04 : 0.42;
      const spin = cohesiveFall ? 1.35 : 7.2;

      this.spawnDebris({
        x: b.x + (Math.random() - 0.5) * b.w * jitter,
        y: b.y + (Math.random() - 0.5) * b.d * jitter,
        z: Math.max(0.18, b.z + (cohesiveFall ? b.h * 0.5 : Math.random() * b.h * 0.5)),
        w: b.w * scale,
        d: b.d * scale,
        h: b.h * scale * (isGlass && !cohesiveFall ? 0.4 : 0.9),
        vx: vx + (Math.random() - 0.5) * (cohesiveFall ? 0.35 : 2.4),
        vy: vy + (Math.random() - 0.5) * (cohesiveFall ? 0.35 : 2.4),
        vz: vz + (Math.random() - 0.3) * (cohesiveFall ? 0.25 : 1.8),
        rx: cohesiveFall ? 0 : (Math.random() - 0.5) * 0.6,
        ry: cohesiveFall ? 0 : (Math.random() - 0.5) * 0.6,
        rz: cohesiveFall ? 0 : (Math.random() - 0.5) * 0.6,
        vrx: (Math.random() - 0.5) * spin,
        vry: (Math.random() - 0.5) * spin,
        vrz: (Math.random() - 0.5) * spin * 0.8,
        material: b.material,
        scorch: b.scorch,
        burn: b.burn > 0 ? b.burn * 0.5 : 0,
        heavy: cohesiveFall || (!shatter && b.mass > 0.85),
        sourceBuilding: b.buildingId,
      });
    }

    if (isGlass) {
      if (this.audio && Math.random() < 0.28) this.audio.playGlass();
      if (!cohesiveFall || Math.random() < 0.35) {
        for (let i = 0; i < 2; i++) {
          this.spawnParticle({
            kind: 'shard',
            x: b.x + (Math.random() - 0.5) * 0.7,
            y: b.y + (Math.random() - 0.5) * 0.7,
            z: b.z + Math.random() * b.h,
            vx: vx * 0.6 + (Math.random() - 0.5) * 5.5,
            vy: vy * 0.6 + (Math.random() - 0.5) * 5.5,
            vz: vz * 0.4 + 1.2 + Math.random() * 3.5,
            size: 0.14 + Math.random() * 0.14,
            life: 0.55 + Math.random() * 0.55,
            maxLife: 1.1,
          });
        }
      }
    } else if (Math.random() < (cohesiveFall ? 0.24 : 0.52)) {
      this.spawnParticle({
        kind: 'dust',
        x: b.x + (Math.random() - 0.5) * 0.5,
        y: b.y + (Math.random() - 0.5) * 0.5,
        z: b.z + b.h * 0.4,
        vx: vx * 0.2 + (Math.random() - 0.5) * 1.3,
        vy: vy * 0.2 + (Math.random() - 0.5) * 1.3,
        vz: 0.8 + Math.random() * 1.4,
        size: 0.36 + Math.random() * 0.4,
        life: 0.9 + Math.random() * 0.85,
        maxLife: 1.75,
      });
    }
  }

  spawnDebris(d) {
    if (this.debris.length >= MAX_ACTIVE_DEBRIS) {
      const old = this.debris.shift();
      if (old && old.z < 1.8) this._pushRubble(old);
    }
    this.debris.push({
      ...d,
      age: 0,
      bounces: 0,
    });
  }

  _pushRubble(d) {
    if (this.rubble.length >= MAX_SETTLED_RUBBLE) {
      this.rubble.shift();
    }
    this.rubble.push({
      x: d.x,
      y: d.y,
      z: 0,
      w: d.w * 0.9,
      d: d.d * 0.9,
      h: Math.min(d.h * 0.56, 0.42),
      yaw: d.rz,
      material: d.material,
      scorch: clamp(d.scorch + 0.16, 0, 1),
      age: 0,
      lifetime: 9.0 + Math.random() * 4.5, // Shrink & fade after ~9-13.5s!
      scale: 1.0,
      alpha: 1.0,
    });
  }

  spawnParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  spawnBlastVFX(x, y, z, radius, withFire = true) {
    const count = Math.min(26, Math.max(7, Math.round(radius * 5.0)));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * (1.8 + radius * 0.9);
      const isFire = withFire && i < count * 0.42;
      this.spawnParticle({
        kind: isFire ? 'fire' : 'smoke',
        x: x + Math.cos(ang) * radius * 0.18 * Math.random(),
        y: y + Math.sin(ang) * radius * 0.18 * Math.random(),
        z: Math.max(0.15, z + (Math.random() - 0.2) * radius * 0.35),
        vx: Math.cos(ang) * spd * (isFire ? 0.55 : 0.72),
        vy: Math.sin(ang) * spd * (isFire ? 0.55 : 0.72),
        vz: (isFire ? 2.4 : 1.3) + Math.random() * (2.0 + radius * 0.6),
        size: (isFire ? 0.36 : 0.46) * (0.7 + radius * 0.2) * (0.65 + Math.random() * 0.7),
        life: isFire ? 0.26 + Math.random() * 0.32 : 1.15 + Math.random() * 1.35,
        maxLife: isFire ? 0.58 : 2.5,
      });
    }
  }

  // STRICT GRAVITY & CANTILEVER STRUCTURAL SOLVER:
  // Eliminates "floating blocks" completely!
  // 1) Computes vertical column support + max 1-tile cantilever reach (3 for bridges/skybridges)
  // 2) Checks every floor's remaining support ratio & load capacity -> breaking the bottom drops the whole building!
  // 3) Detached upper sections fall cohesively under gravity + realistic asymmetric topple torque!
  solveBuildingStructure(bldg) {
    const alive = bldg.blocks.filter((b) => b.alive);
    if (alive.length === 0) return;

    const map = new Map();
    let maxGz = 0;
    for (const b of alive) {
      map.set(this._gridKey(b.gx, b.gy, b.gz), b);
      if (b.gz > maxGz) maxGz = b.gz;
    }

    // Step 1: Bottom-up vertical column propagation + strict short cantilever distance
    // cantileverDist[id] = 0 means directly stacked on a grounded foundation column!
    // cantileverDist[id] = 1 means 1 tile horizontally off a grounded column (max allowed for normal blocks!)
    const cantDist = new Map();
    const byFloor = new Map();
    for (const b of alive) {
      if (!byFloor.has(b.gz)) byFloor.set(b.gz, []);
      byFloor.get(b.gz).push(b);
    }

    const horizDirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];

    for (let gz = 0; gz <= maxGz; gz++) {
      const floor = byFloor.get(gz);
      if (!floor) continue;

      const queue = [];
      for (const b of floor) {
        if (gz === 0 && b.isFoundation) {
          cantDist.set(b.id, 0);
          queue.push(b);
        } else if (gz > 0) {
          const below = map.get(this._gridKey(b.gx, b.gy, gz - 1));
          if (below && cantDist.has(below.id)) {
            const belowDist = cantDist.get(below.id);
            // A block sitting directly on top of a vertical column (0) keeps 0;
            // a block sitting on top of a 1-tile overhang cannot extend further!
            if (belowDist === 0) {
              cantDist.set(b.id, 0);
              queue.push(b);
            } else if (belowDist <= 1 && !b.isBridgeDeck) {
              cantDist.set(b.id, belowDist);
              queue.push(b);
            }
          }
        }
      }

      // Limited horizontal cantilever BFS within this floor ONLY (max 1 tile for buildings, 3 for skybridges/bridges)
      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        const curD = cantDist.get(cur.id);
        for (let i = 0; i < 4; i++) {
          const nb = map.get(this._gridKey(cur.gx + horizDirs[i][0], cur.gy + horizDirs[i][1], gz));
          if (!nb) continue;
          const maxReach = nb.isBridgeDeck ? 3 : 1;
          const nextD = curD + 1;
          if (nextD <= maxReach && (!cantDist.has(nb.id) || nextD < cantDist.get(nb.id))) {
            cantDist.set(nb.id, nextD);
            queue.push(nb);
          }
        }
      }
    }

    // Any block not in cantDist is unsupported / floating -> detach and DROP cohesively!
    const detached = alive.filter((b) => !cantDist.has(b.id));
    if (detached.length > 0) {
      let dCx = 0, dCy = 0, minZ = Infinity;
      for (const b of detached) {
        dCx += b.x;
        dCy += b.y;
        if (b.z < minZ) minZ = b.z;
      }
      dCx /= detached.length;
      dCy /= detached.length;

      const supported = alive.filter((b) => cantDist.has(b.id));
      let tipX = 0, tipY = 0;
      if (supported.length > 0) {
        let sCx = 0, sCy = 0;
        for (const b of supported) {
          sCx += b.x;
          sCy += b.y;
        }
        sCx /= supported.length;
        sCy /= supported.length;
        tipX = dCx - sCx;
        tipY = dCy - sCy;
        const len = Math.hypot(tipX, tipY);
        if (len > 0.12) {
          tipX /= len;
          tipY /= len;
        } else {
          // Evenly undermined bottom -> falls straight down (pancake drop)!
          tipX = (Math.random() - 0.5) * 0.25;
          tipY = (Math.random() - 0.5) * 0.25;
        }
      }

      if (this.audio && detached.length >= 2) {
        this.audio.playCollapse(clamp(detached.length / 22, 0.45, 1.7));
      }

      for (const b of detached) {
        // Upper floors pivot slightly outward as the building leans/drops, lower floors drop cleanly down!
        const heightAboveCut = Math.max(0, b.z - minZ);
        const toppleSpeed = clamp(heightAboveCut * 0.42, 0, 4.4);
        this.destroyBlock(
          b,
          tipX * toppleSpeed,
          tipY * toppleSpeed,
          -1.4 - Math.min(2.2, heightAboveCut * 0.12),
          false,
          true // cohesive falling slab!
        );
      }
    }

    // Step 2: Strict Floor Load-Bearing & Base-Undermining Check!
    // If the player breaks ~50%+ of a building's bottom/lower columns, remaining overloaded columns buckle & drop the whole tower!
    const remaining = alive.filter((b) => b.alive);
    if (remaining.length < 3) return;

    const remByFloor = new Map();
    let remMaxGz = 0;
    for (const b of remaining) {
      if (b.gz > remMaxGz) remMaxGz = b.gz;
      if (!remByFloor.has(b.gz)) remByFloor.set(b.gz, []);
      remByFloor.get(b.gz).push(b);
    }

    let aboveMass = 0;
    let aboveMx = 0;
    let aboveMy = 0;
    let aboveBlockCount = 0;

    for (let gz = remMaxGz; gz >= 0; gz--) {
      const floorBlocks = remByFloor.get(gz);
      if (!floorBlocks || floorBlocks.length === 0) continue;

      if (aboveBlockCount >= 2) {
        let floorCap = 0;
        let fx = 0, fy = 0;
        let groundedCols = 0;
        for (const b of floorBlocks) {
          const healthRatio = clamp(b.hp / b.maxHp, 0.18, 1);
          floorCap += b.loadCap * healthRatio;
          fx += b.x;
          fy += b.y;
          if (cantDist.get(b.id) === 0) groundedCols++;
        }
        fx /= floorBlocks.length;
        fy /= floorBlocks.length;

        const initCount = (bldg.initialFloorCounts && bldg.initialFloorCounts.get(gz)) || floorBlocks.length;
        const intactRatio = floorBlocks.length / Math.max(1, initCount);

        const upperCx = aboveMx / aboveMass;
        const upperCy = aboveMy / aboveMass;
        const overhang = Math.hypot(upperCx - fx, upperCy - fy);

        const overloaded = aboveMass > floorCap * 0.56;
        const baseUndermined = initCount >= 4 && intactRatio < 0.48 && aboveBlockCount >= initCount;
        const cantileversTooFar = overhang > 0.68 && aboveBlockCount >= 4;
        const zeroColumns = groundedCols === 0;

        if (overloaded || baseUndermined || cantileversTooFar || zeroColumns) {
          for (const b of floorBlocks) {
            if (b.buckling <= 0) {
              b.buckling = 0.08 + Math.random() * 0.16;
              b.hp = Math.min(b.hp, b.maxHp * 0.3);
            }
          }
          if (this.audio) this.audio.playCreak();
        }
      }

      for (const b of floorBlocks) {
        aboveMass += b.mass;
        aboveMx += b.x * b.mass;
        aboveMy += b.y * b.mass;
        aboveBlockCount++;
      }
    }
  }

  update(dt, camera) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.8);
    if (this.flashInvert > 0) this.flashInvert = Math.max(0, this.flashInvert - dt * 6.5);

    // 1. Update buildings (sway, buckling collapse, fires, subtle scorch fade, structural solve)
    for (const bldg of this.city.buildings.values()) {
      const k = 34;
      const damp = 4.2;
      bldg.swayVelX += (-k * bldg.swayX - damp * bldg.swayVelX) * dt;
      bldg.swayVelY += (-k * bldg.swayY - damp * bldg.swayVelY) * dt;
      bldg.swayX += bldg.swayVelX * dt;
      bldg.swayY += bldg.swayVelY * dt;

      for (const b of bldg.blocks) {
        if (!b.alive) continue;

        if (b.scorch > 0 && b.burn <= 0) {
          b.scorch = Math.max(0, b.scorch - dt * 0.018);
        }

        if (b.buckling > 0) {
          b.buckling -= dt;
          if (Math.random() < dt * 16) {
            this.spawnParticle({
              kind: 'dust',
              x: b.x + (Math.random() - 0.5) * 0.7,
              y: b.y + (Math.random() - 0.5) * 0.7,
              z: b.z + Math.random() * b.h,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.5) * 1.4,
              vz: 0.3 + Math.random() * 0.7,
              size: 0.28 + Math.random() * 0.24,
              life: 0.55,
              maxLife: 0.55,
            });
          }
          if (b.buckling <= 0) {
            this.destroyBlock(
              b,
              (Math.random() - 0.5) * 2.8,
              (Math.random() - 0.5) * 2.8,
              -0.4,
              true,
              false
            );
            bldg.dirty = true;
            if (camera) camera.addShake(2.4);
            continue;
          }
        }

        if (b.burn > 0) {
          b.burn -= dt;
          b.hp -= dt * 10.0;
          b.scorch = clamp(b.scorch + dt * 0.14, 0, 1);
          if (Math.random() < dt * 3.5) {
            this.spawnParticle({
              kind: Math.random() < 0.35 ? 'fire' : 'smoke',
              x: b.x + (Math.random() - 0.5) * 0.5,
              y: b.y + (Math.random() - 0.5) * 0.5,
              z: b.z + b.h * 0.85,
              vx: (Math.random() - 0.5) * 0.6,
              vy: (Math.random() - 0.5) * 0.6,
              vz: 1.4 + Math.random() * 1.5,
              size: 0.26 + Math.random() * 0.3,
              life: 0.9 + Math.random() * 0.7,
              maxLife: 1.6,
            });
          }
          if (b.hp <= 0) {
            this.destroyBlock(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.8, false);
            bldg.dirty = true;
          }
        }
      }

      if (bldg.dirty) {
        bldg.dirty = false;
        this.solveBuildingStructure(bldg);
      }
    }

    // 2. Update 3D tumbling debris & domino collisions
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.age += dt;
      d.vz -= GRAVITY * dt;

      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;

      d.rx += d.vrx * dt;
      d.ry += d.vry * dt;
      d.rz += d.vrz * dt;

      const speedSq = d.vx * d.vx + d.vy * d.vy + d.vz * d.vz;
      if (d.heavy && speedSq > 16 && d.z > 0.25) {
        const gx = Math.round(d.x);
        const gy = Math.round(d.y);
        const gz = Math.floor(d.z / 0.94);
        const target = this.blockGrid.get(this._gridKey(gx, gy, gz));
        if (target && target.alive && (target.buildingId !== d.sourceBuilding || d.age > 0.22)) {
          const impactDmg = Math.sqrt(speedSq) * 6.0;
          target.hp -= impactDmg;
          target.scorch = clamp(target.scorch + 0.14, 0, 1);
          d.vx *= 0.45;
          d.vy *= 0.45;
          d.vz *= -0.22;
          d.heavy = false;
          if (target.hp <= 0) {
            this.destroyBlock(target, d.vx * 0.85, d.vy * 0.85, 0.9, false);
            const tb = this.city.buildings.get(target.buildingId);
            if (tb) tb.dirty = true;
          }
        }
      }

      const floorZ = d.h * 0.35;
      if (d.z <= floorZ) {
        d.z = floorZ;
        const impactVel = Math.abs(d.vz);
        if (impactVel > 3.2 && d.bounces < 2) {
          d.vz = impactVel * 0.26;
          d.vx *= 0.56;
          d.vy *= 0.56;
          d.vrx *= 0.55;
          d.vry *= 0.55;
          d.vrz *= 0.55;
          d.bounces++;
          if (Math.random() < 0.55) {
            this.spawnParticle({
              kind: 'dust',
              x: d.x,
              y: d.y,
              z: 0.15,
              vx: (Math.random() - 0.5) * 1.8,
              vy: (Math.random() - 0.5) * 1.8,
              vz: 0.5 + Math.random() * 1.1,
              size: 0.32 + Math.random() * 0.32,
              life: 0.7 + Math.random() * 0.65,
              maxLife: 1.35,
            });
          }
        } else {
          if (Math.abs(d.x) < WORLD_HALF + 4 && Math.abs(d.y) < WORLD_HALF + 4) {
            this._pushRubble(d);
          }
          this.debris.splice(i, 1);
          continue;
        }
      }

      if (d.age > 9 || Math.abs(d.x) > WORLD_HALF + 16 || Math.abs(d.y) > WORLD_HALF + 16) {
        this.debris.splice(i, 1);
      }
    }

    // 3. Shrink & fade settled broken rubble tiles after a while!
    for (let i = this.rubble.length - 1; i >= 0; i--) {
      const r = this.rubble[i];
      r.age += dt;
      const fadeDur = 3.2;
      if (r.age >= r.lifetime) {
        this.rubble.splice(i, 1);
      } else if (r.age > r.lifetime - fadeDur) {
        const u = clamp((r.age - (r.lifetime - fadeDur)) / fadeDur, 0, 1);
        r.scale = Math.max(0.02, 1 - u * u);
        r.alpha = Math.max(0, 1 - u);
      }
    }

    // 4. Shrink & fade exploded blast craters after a while!
    for (let i = this.craters.length - 1; i >= 0; i--) {
      const c = this.craters[i];
      c.age += dt;
      const fadeDur = 4.8;
      if (c.age >= c.lifetime) {
        this.craters.splice(i, 1);
      } else if (c.age > c.lifetime - fadeDur) {
        const u = clamp((c.age - (c.lifetime - fadeDur)) / fadeDur, 0, 1);
        c.scale = Math.max(0.12, 1 - u * 0.85);
        c.alpha = c.baseAlpha * (1 - u);
      }
    }

    // 5. Update ambient street cars
    for (const car of this.city.cars) {
      if (!car.alive) continue;
      if (car.launched) {
        car.vz -= GRAVITY * dt;
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        car.z += car.vz * dt;
        if (car.z <= 0) {
          car.z = 0;
          if (Math.abs(car.vz) > 2.5) {
            car.vz = Math.abs(car.vz) * 0.3;
            car.vx *= 0.5;
            car.vy *= 0.5;
          } else {
            car.vx *= 0.8;
            car.vy *= 0.8;
          }
        }
      } else {
        const step = car.speed * dt * car.dir;
        const nx = car.axis === 'x' ? car.x : car.x + step;
        const ny = car.axis === 'x' ? car.y + step : car.y;
        let blocked = false;
        for (let j = 0; j < this.rubble.length; j += 2) {
          const r = this.rubble[j];
          if (r.scale > 0.3 && Math.abs(r.x - nx) < 0.72 && Math.abs(r.y - ny) < 0.72) {
            blocked = true;
            break;
          }
        }
        if (!blocked) {
          car.x = nx;
          car.y = ny;
          if (car.x > WORLD_HALF + 1) car.x = -WORLD_HALF - 1;
          if (car.x < -WORLD_HALF - 1) car.x = WORLD_HALF + 1;
          if (car.y > WORLD_HALF + 1) car.y = -WORLD_HALF - 1;
          if (car.y < -WORLD_HALF - 1) car.y = WORLD_HALF + 1;
        }
      }
    }

    // 6. Update particles (dust & smoke expand gently then shrink & fade smoothly!)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'shard') {
        p.vz -= GRAVITY * 0.85 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0.05, p.z + p.vz * dt);
      } else {
        p.vx *= Math.exp(-1.8 * dt);
        p.vy *= Math.exp(-1.8 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz *= Math.exp(-0.75 * dt);
        const ratio = p.life / p.maxLife;
        if (ratio > 0.6) {
          // Gentle initial billow
          p.size += dt * (p.kind === 'smoke' ? 0.45 : 0.32);
        } else {
          // Clean shrink & dissipate!
          p.size = Math.max(0.04, p.size * Math.exp(-2.1 * dt));
        }
      }
    }

    // 7. Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += s.speed * dt;
      s.alpha = clamp(1 - s.r / s.maxR, 0, 1);
      if (s.r >= s.maxR) this.shockwaves.splice(i, 1);
    }

    // 8. Record rewind history keyframe every 0.05s
    this.historyAccum += dt;
    if (this.historyAccum >= HISTORY_STEP) {
      this.historyAccum -= HISTORY_STEP;
      this.captureSnapshot();
    }
  }
}
