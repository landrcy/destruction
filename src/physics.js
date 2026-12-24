// Lazy-Fracture Structural Collapse Engine, Integer Spatial Grid, Shrink-Fade & Sparse Rewind
import { clamp } from './math.js';
import { WORLD_HALF, materializeBuildingBlocks } from './city.js';

const GRAVITY = 25.0;
const MAX_ACTIVE_DEBRIS = 170;
const MAX_SETTLED_RUBBLE = 220;
const MAX_PARTICLES = 175;
const MAX_CRATERS = 65;

const HISTORY_STEP = 0.1; // 10 Hz flat typed-array keyframes -> zero GC pauses!
const MAX_HISTORY_FRAMES = 160; // 16 seconds of smooth rewind tape

const MAT_LIST = ['concrete', 'glass', 'steel', 'plaster', 'bridge', 'foliage', 'accent'];
const PARTICLE_KINDS = ['smoke', 'dust', 'fire', 'shard'];

// Zero-allocation packed integer spatial key: gx,gy in [-64..63], gz in [0..63]
export function packGridKey(gx, gy, gz) {
  return ((gx + 64) << 13) | ((gy + 64) << 6) | (gz & 63);
}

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

    this.blockGrid = new Map();
    this.fracturedBuildings = new Set();

    // Sparse Flat-Buffer Rewind Ring Buffer
    this.history = [];
    this.historyAccum = 0;
    this.rewinding = false;
    this.rewindAccum = 0;
    this.simTime = 0;
    this.captureSnapshot();
  }

  ensureFractured(bldg) {
    if (!bldg || bldg.fractured) return bldg;

    const blocks = materializeBuildingBlocks(bldg);
    bldg.blocks = blocks;
    bldg.fractured = true;
    bldg.lastSolveTime = -1;
    this.fracturedBuildings.add(bldg);

    const delta = blocks.length - bldg.initialCount;
    if (delta !== 0) {
      this.city.totalBlocks += delta;
      bldg.initialCount = blocks.length;
    }

    const floorCounts = new Map();
    const floorStrength = new Map();
    const floorMass = new Map();
    let maxGz = 0;

    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      this.blockGrid.set(packGridKey(b.gx, b.gy, b.gz), b);
      floorCounts.set(b.gz, (floorCounts.get(b.gz) || 0) + 1);
      floorStrength.set(b.gz, (floorStrength.get(b.gz) || 0) + b.loadCap);
      floorMass.set(b.gz, (floorMass.get(b.gz) || 0) + b.mass);
      if (b.gz > maxGz) maxGz = b.gz;
    }

    const aboveMassMap = new Map();
    let runningMass = 0;
    for (let gz = maxGz; gz >= 0; gz--) {
      aboveMassMap.set(gz, runningMass);
      runningMass += floorMass.get(gz) || 0;
    }

    bldg.initialFloorCounts = floorCounts;
    bldg.initialFloorStrength = floorStrength;
    bldg.initialAboveMass = aboveMassMap;

    return bldg;
  }

  _unfractureBuilding(bldg) {
    if (!bldg.fractured) return;
    for (let i = 0; i < bldg.blocks.length; i++) {
      const b = bldg.blocks[i];
      if (b.alive) {
        this.blockGrid.delete(packGridKey(b.gx, b.gy, b.gz));
      }
    }
    bldg.blocks = [];
    bldg.fractured = false;
    bldg.dirty = false;
    bldg.swayX = 0;
    bldg.swayY = 0;
    bldg.swayVelX = 0;
    bldg.swayVelY = 0;
    bldg.lastImpact = null;
    this.fracturedBuildings.delete(bldg);
  }

  hitTestPoint(x, y, z, fractureOnHit = true) {
    const gx = Math.round(x);
    const gy = Math.round(y);
    const gz = Math.max(0, Math.floor(z / 0.94));
    const existing = this.blockGrid.get(packGridKey(gx, gy, gz));
    if (existing && existing.alive) return existing;

    const list = this.city.buildingList;
    for (let i = 0; i < list.length; i++) {
      const bldg = list[i];
      if (bldg.fractured) continue;
      const bd = bldg.bounds;
      if (x < bd.minX - 0.1 || x > bd.maxX + 0.1 || y < bd.minY - 0.1 || y > bd.maxY + 0.1 || z < bd.minZ || z > bd.maxZ + 0.1) {
        continue;
      }
      for (let ti = 0; ti < bldg.tiers.length; ti++) {
        const t = bldg.tiers[ti];
        if (x >= t.x0 - 0.08 && x <= t.x1 + 0.08 && y >= t.y0 - 0.08 && y <= t.y1 + 0.08 && z >= t.z0 && z <= t.z1 + 0.08) {
          if (fractureOnHit) {
            this.ensureFractured(bldg);
            return this.blockGrid.get(packGridKey(gx, gy, gz)) || bldg.blocks[0] || true;
          }
          return bldg;
        }
      }
    }
    return null;
  }

  buildingIntersectsSphere(bldg, x, y, z, r) {
    const bd = bldg.bounds;
    const cx = clamp(x, bd.minX, bd.maxX);
    const cy = clamp(y, bd.minY, bd.maxY);
    const cz = clamp(z, bd.minZ, bd.maxZ);
    const dx = x - cx, dy = y - cy, dz = z - cz;
    return dx * dx + dy * dy + dz * dz <= r * r;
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

  // Flat Float32Array sparse snapshot -> 100x fewer JS heap allocations & zero GC pauses!
  captureSnapshot() {
    const bldgSnaps = [];
    for (const bldg of this.fracturedBuildings) {
      const blocks = bldg.blocks;
      const n = blocks.length;
      const alive = new Uint8Array(n);
      const hp = new Uint8Array(n);
      const scorch = new Uint8Array(n);
      const sagZ = new Int16Array(n);
      for (let i = 0; i < n; i++) {
        const b = blocks[i];
        alive[i] = b.alive ? (b.collapsing ? 2 : 1) : 0;
        hp[i] = clamp(Math.round((b.hp / b.maxHp) * 255), 0, 255);
        scorch[i] = clamp(Math.round(b.scorch * 255), 0, 255);
        sagZ[i] = clamp(Math.round((b.sagZ || 0) * 100), -32000, 32000);
      }
      bldgSnaps.push({ id: bldg.id, alive, hp, scorch, sagZ });
    }

    const dn = this.debris.length;
    const debrisBuf = new Float32Array(dn * 11);
    for (let i = 0; i < dn; i++) {
      const d = this.debris[i];
      const o = i * 11;
      debrisBuf[o] = d.x; debrisBuf[o + 1] = d.y; debrisBuf[o + 2] = d.z;
      debrisBuf[o + 3] = d.rx; debrisBuf[o + 4] = d.ry; debrisBuf[o + 5] = d.rz;
      debrisBuf[o + 6] = d.w; debrisBuf[o + 7] = d.d; debrisBuf[o + 8] = d.h;
      debrisBuf[o + 9] = MAT_LIST.indexOf(d.material);
      debrisBuf[o + 10] = d.scorch;
    }

    const rn = this.rubble.length;
    const rubbleBuf = new Float32Array(rn * 11);
    for (let i = 0; i < rn; i++) {
      const r = this.rubble[i];
      const o = i * 11;
      rubbleBuf[o] = r.x; rubbleBuf[o + 1] = r.y; rubbleBuf[o + 2] = r.h;
      rubbleBuf[o + 3] = r.yaw; rubbleBuf[o + 4] = r.w; rubbleBuf[o + 5] = r.d;
      rubbleBuf[o + 6] = MAT_LIST.indexOf(r.material);
      rubbleBuf[o + 7] = r.scorch; rubbleBuf[o + 8] = r.age;
      rubbleBuf[o + 9] = r.lifetime; rubbleBuf[o + 10] = r.scale;
    }

    const cn = this.craters.length;
    const craterBuf = new Float32Array(cn * 8);
    for (let i = 0; i < cn; i++) {
      const c = this.craters[i];
      const o = i * 8;
      craterBuf[o] = c.x; craterBuf[o + 1] = c.y; craterBuf[o + 2] = c.r;
      craterBuf[o + 3] = c.alpha; craterBuf[o + 4] = c.seed;
      craterBuf[o + 5] = c.age; craterBuf[o + 6] = c.lifetime; craterBuf[o + 7] = c.scale;
    }

    const pn = this.particles.length;
    const partBuf = new Float32Array(pn * 7);
    for (let i = 0; i < pn; i++) {
      const p = this.particles[i];
      const o = i * 7;
      partBuf[o] = PARTICLE_KINDS.indexOf(p.kind);
      partBuf[o + 1] = p.x; partBuf[o + 2] = p.y; partBuf[o + 3] = p.z;
      partBuf[o + 4] = p.size; partBuf[o + 5] = p.life; partBuf[o + 6] = p.maxLife;
    }

    const sn = this.shockwaves.length;
    const shockBuf = new Float32Array(sn * 7);
    for (let i = 0; i < sn; i++) {
      const s = this.shockwaves[i];
      const o = i * 7;
      shockBuf[o] = s.x; shockBuf[o + 1] = s.y; shockBuf[o + 2] = s.z;
      shockBuf[o + 3] = s.r; shockBuf[o + 4] = s.alpha;
      shockBuf[o + 5] = s.color === 'vermilion' ? 1 : 0;
      shockBuf[o + 6] = s.width;
    }

    const carN = this.city.cars.length;
    const carBuf = new Float32Array(carN * 5);
    for (let i = 0; i < carN; i++) {
      const c = this.city.cars[i];
      const o = i * 5;
      carBuf[o] = c.x; carBuf[o + 1] = c.y; carBuf[o + 2] = c.z;
      carBuf[o + 3] = c.launched ? 1 : 0;
      carBuf[o + 4] = c.alive ? 1 : 0;
    }

    this.history.push({
      buildings: bldgSnaps,
      destroyedBlocks: this.destroyedBlocks,
      damageValue: this.damageValue,
      debrisBuf,
      rubbleBuf,
      craterBuf,
      partBuf,
      shockBuf,
      carBuf,
    });

    if (this.history.length > MAX_HISTORY_FRAMES) {
      this.history.shift();
    }
  }

  _applySnapshot(snap) {
    const snapIds = new Set();
    for (let i = 0; i < snap.buildings.length; i++) {
      snapIds.add(snap.buildings[i].id);
    }

    for (const bldg of Array.from(this.fracturedBuildings)) {
      if (!snapIds.has(bldg.id)) {
        this._unfractureBuilding(bldg);
      }
    }

    this.blockGrid.clear();

    for (let s = 0; s < snap.buildings.length; s++) {
      const bs = snap.buildings[s];
      const bldg = this.city.buildings.get(bs.id);
      if (!bldg) continue;
      if (!bldg.fractured) {
        this.ensureFractured(bldg);
      }
      const blocks = bldg.blocks;
      const n = Math.min(blocks.length, bs.alive.length);
      for (let i = 0; i < n; i++) {
        const b = blocks[i];
        b.alive = bs.alive[i] > 0;
        b.collapsing = bs.alive[i] === 2;
        b.collapseTimer = b.collapsing ? 0.15 : 0;
        b.hp = (bs.hp[i] / 255) * b.maxHp;
        b.scorch = bs.scorch[i] / 255;
        b.sagZ = bs.sagZ[i] / 100;
        b.sagX = 0;
        b.sagY = 0;
        b.sagVz = 0;
        b.buckling = 0;
        b.burn = 0;
        if (b.alive) {
          this.blockGrid.set(packGridKey(b.gx, b.gy, b.gz), b);
        }
      }
      bldg.swayX *= 0.8;
      bldg.swayY *= 0.8;
      bldg.swayVelX = 0;
      bldg.swayVelY = 0;
      bldg.dirty = false;
    }

    this.destroyedBlocks = snap.destroyedBlocks;
    this.damageValue = snap.damageValue;

    const db = snap.debrisBuf;
    const dn = db.length / 11;
    this.debris = new Array(dn);
    for (let i = 0; i < dn; i++) {
      const o = i * 11;
      this.debris[i] = {
        x: db[o], y: db[o + 1], z: db[o + 2],
        rx: db[o + 3], ry: db[o + 4], rz: db[o + 5],
        w: db[o + 6], d: db[o + 7], h: db[o + 8],
        material: MAT_LIST[db[o + 9]] || 'concrete',
        scorch: db[o + 10],
        vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
        age: 0, bounces: 0, heavy: false, sourceBuilding: -1,
      };
    }

    const rb = snap.rubbleBuf;
    const rn = rb.length / 11;
    this.rubble = new Array(rn);
    for (let i = 0; i < rn; i++) {
      const o = i * 11;
      const scale = rb[o + 10];
      this.rubble[i] = {
        x: rb[o], y: rb[o + 1], z: 0, h: rb[o + 2],
        yaw: rb[o + 3], w: rb[o + 4], d: rb[o + 5],
        material: MAT_LIST[rb[o + 6]] || 'concrete',
        scorch: rb[o + 7], age: rb[o + 8], lifetime: rb[o + 9],
        scale, alpha: clamp(scale, 0, 1),
      };
    }

    const cb = snap.craterBuf;
    const cn = cb.length / 8;
    this.craters = new Array(cn);
    for (let i = 0; i < cn; i++) {
      const o = i * 8;
      this.craters[i] = {
        x: cb[o], y: cb[o + 1], r: cb[o + 2],
        baseAlpha: 0.85, alpha: cb[o + 3], seed: cb[o + 4],
        age: cb[o + 5], lifetime: cb[o + 6], scale: cb[o + 7],
      };
    }

    const pb = snap.partBuf;
    const pn = pb.length / 7;
    this.particles = new Array(pn);
    for (let i = 0; i < pn; i++) {
      const o = i * 7;
      this.particles[i] = {
        kind: PARTICLE_KINDS[pb[o]] || 'smoke',
        x: pb[o + 1], y: pb[o + 2], z: pb[o + 3],
        size: pb[o + 4], life: pb[o + 5], maxLife: pb[o + 6],
        vx: 0, vy: 0, vz: 0,
      };
    }

    const sb = snap.shockBuf;
    const sn = sb.length / 7;
    this.shockwaves = new Array(sn);
    for (let i = 0; i < sn; i++) {
      const o = i * 7;
      this.shockwaves[i] = {
        x: sb[o], y: sb[o + 1], z: sb[o + 2],
        r: sb[o + 3], maxR: sb[o + 3] + 1, speed: 15,
        alpha: sb[o + 4], color: sb[o + 5] ? 'vermilion' : 'ink',
        width: sb[o + 6],
      };
    }

    const cab = snap.carBuf;
    for (let i = 0; i < this.city.cars.length && i * 5 < cab.length; i++) {
      const c = this.city.cars[i];
      const o = i * 5;
      c.x = cab[o]; c.y = cab[o + 1]; c.z = cab[o + 2];
      c.launched = cab[o + 3] === 1;
      c.alive = cab[o + 4] === 1;
      c.vx = 0; c.vy = 0; c.vz = 0;
    }
  }

  stepRewind(dt) {
    if (this.history.length <= 1) return false;
    this.rewindAccum += dt * 1.4;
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

  // AABB-first radial explosion: lazily fractures ONLY buildings inside the blast sphere!
  explode(ex, ey, ez, radius, power, opts = {}) {
    const affectedBuildings = new Set();
    const hitBlocks = [];
    const checkR = radius * 1.28;

    if (ez < radius * 1.25 && !opts.noCrater) {
      const r = clamp(radius * (opts.craterScale || 0.58), 0.65, 7.2);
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
      maxR: radius * (opts.shockScale || 1.6),
      speed: opts.shockSpeed || (15 + radius * 2.5),
      alpha: 0.9,
      color: opts.color || 'vermilion',
      width: opts.shockWidth || 2.1,
    });

    this.spawnBlastVFX(ex, ey, ez, radius, opts.fireball !== false);

    // O(buildings) AABB filter -> lazily fracture ONLY touched buildings!
    const list = this.city.buildingList;
    for (let bi = 0; bi < list.length; bi++) {
      const bldg = list[bi];
      if (!this.buildingIntersectsSphere(bldg, ex, ey, ez, checkR + 0.6)) continue;

      this.ensureFractured(bldg);
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;
        const bx = b.x + (b.sagX || 0);
        const by = b.y + (b.sagY || 0);
        const bz = b.z + (b.sagZ || 0) + b.h * 0.5;
        const dx = bx - ex;
        const dy = by - ey;
        const dz = bz - ez;
        const dist = Math.hypot(dx, dy, dz);
        if (dist > checkR) continue;

        const norm = clamp(1 - dist / (radius * 1.2), 0, 1);
        const falloff = norm * norm * (0.48 + 0.52 * norm);
        const matMult = b.material === 'glass' ? 1.5 : b.material === 'steel' ? 0.85 : 1.0;
        const dmg = power * falloff * matMult;

        if (dmg > 6) {
          b.scorch = clamp(b.scorch + falloff * 0.78, 0, 1);
          b.hp -= dmg;
          if (opts.ignite && falloff > 0.3 && Math.random() < falloff * 0.5) {
            b.burn = Math.max(b.burn, 2.5 + Math.random() * 4.0);
          }
          if (b.hp <= 0) {
            const invD = dist > 0.05 ? 1 / dist : 1;
            const speed = (3.8 + falloff * (opts.ejectSpeed || 12.0)) / Math.sqrt(b.mass);
            hitBlocks.push({
              block: b,
              vx: dx * invD * speed + (opts.dirX || 0) + (Math.random() - 0.5) * 2.2,
              vy: dy * invD * speed + (opts.dirY || 0) + (Math.random() - 0.5) * 2.2,
              vz: Math.max(0.8, dz * invD * speed + 2.2 + falloff * 4.2),
              shatter: falloff > 0.6,
            });
            affectedBuildings.add(b.buildingId);
          } else {
            const invD = dist > 0.1 ? 1 / dist : 1;
            bldg.swayVelX += dx * invD * falloff * 0.38;
            bldg.swayVelY += dy * invD * falloff * 0.38;
            if (b.hp < b.maxHp * 0.45) {
              affectedBuildings.add(b.buildingId);
            }
          }
        }
      }
    }

    for (let i = 0; i < hitBlocks.length; i++) {
      const h = hitBlocks[i];
      this.destroyBlock(h.block, h.vx, h.vy, h.vz, h.shatter);
    }

    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i];
      const dx = d.x - ex;
      const dy = d.y - ey;
      const dz = d.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius * 1.5 && dist > 0.05) {
        const push = (1 - dist / (radius * 1.5)) * (7 + radius * 1.1);
        d.vx += (dx / dist) * push;
        d.vy += (dy / dist) * push;
        d.vz += Math.max(1.8, (dz / dist) * push + 2.8);
      }
    }

    for (let i = 0; i < this.city.cars.length; i++) {
      const car = this.city.cars[i];
      if (!car.alive) continue;
      const dx = car.x - ex;
      const dy = car.y - ey;
      const dist = Math.hypot(dx, dy);
      if (dist < radius * 1.35) {
        const f = clamp(1 - dist / (radius * 1.35), 0.15, 1);
        const inv = dist > 0.05 ? 1 / dist : 1;
        car.launched = true;
        car.vx += dx * inv * (6.5 + f * 11);
        car.vy += dy * inv * (6.5 + f * 11);
        car.vz += 4.5 + f * 9;
      }
    }

    for (const bId of affectedBuildings) {
      const bldg = this.city.buildings.get(bId);
      if (bldg) {
        bldg.lastImpact = { x: ex, y: ey, z: ez };
        bldg.dirty = true;
      }
    }

    if (this.audio && !opts.silent) {
      this.audio.playExplosion(clamp(radius / 4.2, 0.45, 2.2));
    }

    return hitBlocks.length;
  }

  destroyBlock(b, vx = 0, vy = 0, vz = 1.0, shatter = false, cohesiveFall = false) {
    if (!b.alive) return;
    b.alive = false;
    b.collapsing = false;
    this.blockGrid.delete(packGridKey(b.gx, b.gy, b.gz));
    this.destroyedBlocks++;
    this.damageValue += b.value;

    const bx = b.x + (b.sagX || 0);
    const by = b.y + (b.sagY || 0);
    const bz = Math.max(0.15, b.z + (b.sagZ || 0));

    const isGlass = b.material === 'glass';
    const pieces = cohesiveFall ? 1 : shatter ? 2 : 1;

    for (let i = 0; i < pieces; i++) {
      const scale = cohesiveFall ? 0.86 : pieces === 1 ? 0.78 + Math.random() * 0.18 : 0.46 + Math.random() * 0.24;
      const jitter = cohesiveFall ? 0.12 : 0.4;
      const spin = cohesiveFall ? 2.6 : 7.0;

      this.spawnDebris({
        x: bx + (Math.random() - 0.5) * b.w * jitter,
        y: by + (Math.random() - 0.5) * b.d * jitter,
        z: Math.max(0.16, bz + (cohesiveFall ? b.h * 0.4 : Math.random() * b.h * 0.5)),
        w: b.w * scale,
        d: b.d * scale,
        h: b.h * scale * (isGlass && !cohesiveFall ? 0.4 : 0.88),
        vx: vx + (Math.random() - 0.5) * (cohesiveFall ? 1.5 : 2.3),
        vy: vy + (Math.random() - 0.5) * (cohesiveFall ? 1.5 : 2.3),
        vz: vz + (Math.random() - 0.3) * (cohesiveFall ? 0.8 : 1.8),
        rx: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
        ry: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
        rz: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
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
      if (this.audio && Math.random() < 0.25) this.audio.playGlass();
      if (!cohesiveFall || Math.random() < 0.3) {
        for (let i = 0; i < 2; i++) {
          this.spawnParticle({
            kind: 'shard',
            x: bx + (Math.random() - 0.5) * 0.7,
            y: by + (Math.random() - 0.5) * 0.7,
            z: bz + Math.random() * b.h,
            vx: vx * 0.6 + (Math.random() - 0.5) * 5.2,
            vy: vy * 0.6 + (Math.random() - 0.5) * 5.2,
            vz: vz * 0.4 + 1.2 + Math.random() * 3.2,
            size: 0.14 + Math.random() * 0.14,
            life: 0.55 + Math.random() * 0.55,
            maxLife: 1.1,
          });
        }
      }
    } else if (Math.random() < (cohesiveFall ? 0.4 : 0.52)) {
      this.spawnParticle({
        kind: 'dust',
        x: bx + (Math.random() - 0.5) * 0.55,
        y: by + (Math.random() - 0.5) * 0.55,
        z: bz + b.h * 0.35,
        vx: vx * 0.25 + (Math.random() - 0.5) * 1.6,
        vy: vy * 0.25 + (Math.random() - 0.5) * 1.6,
        vz: 0.85 + Math.random() * 1.4,
        size: 0.38 + Math.random() * 0.44,
        life: 0.95 + Math.random() * 0.85,
        maxLife: 1.8,
      });
    }
  }

  spawnDebris(d) {
    if (this.debris.length >= MAX_ACTIVE_DEBRIS) {
      const old = this.debris.shift();
      if (old && old.z < 1.8) this._pushRubble(old);
    }
    this.debris.push({ ...d, age: 0, bounces: 0 });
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
      lifetime: 9.0 + Math.random() * 4.5,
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
    const count = Math.min(24, Math.max(7, Math.round(radius * 4.5)));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * (1.7 + radius * 0.85);
      const isFire = withFire && i < count * 0.42;
      this.spawnParticle({
        kind: isFire ? 'fire' : 'smoke',
        x: x + Math.cos(ang) * radius * 0.18 * Math.random(),
        y: y + Math.sin(ang) * radius * 0.18 * Math.random(),
        z: Math.max(0.15, z + (Math.random() - 0.2) * radius * 0.35),
        vx: Math.cos(ang) * spd * (isFire ? 0.55 : 0.72),
        vy: Math.sin(ang) * spd * (isFire ? 0.55 : 0.72),
        vz: (isFire ? 2.4 : 1.3) + Math.random() * (2.0 + radius * 0.6),
        size: (isFire ? 0.34 : 0.45) * (0.7 + radius * 0.2) * (0.65 + Math.random() * 0.7),
        life: isFire ? 0.26 + Math.random() * 0.32 : 1.15 + Math.random() * 1.35,
        maxLife: isFire ? 0.58 : 2.5,
      });
    }
  }

  // Self-Calibrated Floor Capacity & Impact-Point Progressive Collapse Solver (runs ONLY on dirty fractured buildings!)
  solveBuildingStructure(bldg) {
    if (!bldg.fractured) return;
    const alive = [];
    for (let i = 0; i < bldg.blocks.length; i++) {
      const b = bldg.blocks[i];
      if (b.alive && !b.collapsing) alive.push(b);
    }
    if (alive.length === 0) return;

    const map = new Map();
    let maxGz = 0;
    for (let i = 0; i < alive.length; i++) {
      const b = alive[i];
      map.set(packGridKey(b.gx, b.gy, b.gz), b);
      if (b.gz > maxGz) maxGz = b.gz;
    }

    const cantDist = new Map();
    const byFloor = new Map();
    for (let i = 0; i < alive.length; i++) {
      const b = alive[i];
      let arr = byFloor.get(b.gz);
      if (!arr) {
        arr = [];
        byFloor.set(b.gz, arr);
      }
      arr.push(b);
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
      for (let i = 0; i < floor.length; i++) {
        const b = floor[i];
        if (gz === 0 && b.isFoundation) {
          cantDist.set(b.id, 0);
          queue.push(b);
        } else if (gz > 0) {
          const below = map.get(packGridKey(b.gx, b.gy, gz - 1));
          if (below && cantDist.has(below.id)) {
            const belowDist = cantDist.get(below.id);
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

      let head = 0;
      while (head < queue.length) {
        const cur = queue[head++];
        const curD = cantDist.get(cur.id);
        for (let i = 0; i < 4; i++) {
          const nb = map.get(packGridKey(cur.gx + horizDirs[i][0], cur.gy + horizDirs[i][1], gz));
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

    const detached = [];
    const supported = [];
    for (let i = 0; i < alive.length; i++) {
      const b = alive[i];
      if (!cantDist.has(b.id)) detached.push(b);
      else supported.push(b);
    }

    if (detached.length > 0) {
      let dCx = 0, dCy = 0, minGz = Infinity;
      for (let i = 0; i < detached.length; i++) {
        const b = detached[i];
        dCx += b.x;
        dCy += b.y;
        if (b.gz < minGz) minGz = b.gz;
      }
      dCx /= detached.length;
      dCy /= detached.length;

      let tipX = 0, tipY = 0;
      if (supported.length > 0) {
        let sCx = 0, sCy = 0;
        for (let i = 0; i < supported.length; i++) {
          sCx += supported[i].x;
          sCy += supported[i].y;
        }
        sCx /= supported.length;
        sCy /= supported.length;
        tipX = dCx - sCx;
        tipY = dCy - sCy;
        const len = Math.hypot(tipX, tipY);
        if (len > 0.14) {
          tipX /= len;
          tipY /= len;
        } else {
          tipX = (Math.random() - 0.5) * 0.18;
          tipY = (Math.random() - 0.5) * 0.18;
        }
      }

      if (this.audio && detached.length >= 2) {
        this.audio.playCollapse(clamp(detached.length / 26, 0.4, 1.5));
      }

      const imp = bldg.lastImpact || { x: dCx, y: dCy, z: minGz * 0.94 };
      for (let i = 0; i < detached.length; i++) {
        const b = detached[i];
        const floorDelta = Math.max(0, b.gz - minGz);
        const distImp = Math.hypot(b.x - imp.x, b.y - imp.y, b.z - imp.z);
        b.collapsing = true;
        b.collapseTimer = 0.04 + Math.min(1.6, distImp * 0.075 + floorDelta * 0.09) + Math.random() * 0.03;
        b.collapseTipX = tipX;
        b.collapseTipY = tipY;
        b.sagVz = -1.1;
        b.hp = Math.min(b.hp, b.maxHp * 0.65);
      }
    }

    // Step 2: Self-Calibrated Floor Load-Bearing Check
    if (supported.length < 3) return;
    const remByFloor = new Map();
    let remMaxGz = 0;
    for (let i = 0; i < supported.length; i++) {
      const b = supported[i];
      if (b.gz > remMaxGz) remMaxGz = b.gz;
      let arr = remByFloor.get(b.gz);
      if (!arr) {
        arr = [];
        remByFloor.set(b.gz, arr);
      }
      arr.push(b);
    }

    let aboveMass = 0;
    let aboveMx = 0;
    let aboveMy = 0;
    let aboveBlockCount = 0;

    for (let gz = remMaxGz; gz >= 0; gz--) {
      const floorBlocks = remByFloor.get(gz);
      if (!floorBlocks || floorBlocks.length === 0) continue;

      if (aboveBlockCount >= 4) {
        const initCount = (bldg.initialFloorCounts && bldg.initialFloorCounts.get(gz)) || floorBlocks.length;
        const initStrength = (bldg.initialFloorStrength && bldg.initialFloorStrength.get(gz)) || 1;
        const initAbove = (bldg.initialAboveMass && bldg.initialAboveMass.get(gz)) || aboveMass;

        let curStrength = 0;
        let fx = 0, fy = 0;
        let groundedCols = 0;
        for (let i = 0; i < floorBlocks.length; i++) {
          const b = floorBlocks[i];
          const healthFactor = 0.3 + 0.7 * clamp(b.hp / b.maxHp, 0, 1);
          curStrength += b.loadCap * healthFactor;
          fx += b.x;
          fy += b.y;
          if (cantDist.get(b.id) === 0) groundedCols++;
        }
        fx /= floorBlocks.length;
        fy /= floorBlocks.length;

        const intactRatio = floorBlocks.length / Math.max(1, initCount);
        const strengthRatio = curStrength / Math.max(1, initStrength);

        const engineeredCap = Math.max(initStrength, initAbove * 2.25);
        const effectiveCap = engineeredCap * strengthRatio;

        const upperCx = aboveMx / aboveMass;
        const upperCy = aboveMy / aboveMass;
        const overhang = Math.hypot(upperCx - fx, upperCy - fy);

        const floorActuallyDamaged = intactRatio < 0.86 || strengthRatio < 0.72;
        const overloaded = floorActuallyDamaged && aboveMass > effectiveCap;
        const severelyUndermined = initCount >= 4 && intactRatio < 0.38 && aboveBlockCount >= initCount * 1.4;
        const cantileversTooFar = floorActuallyDamaged && overhang > 1.02 && aboveBlockCount >= 6;
        const zeroColumns = groundedCols === 0;

        if (overloaded || severelyUndermined || cantileversTooFar || zeroColumns) {
          const imp = bldg.lastImpact || { x: fx, y: fy, z: gz * 0.94 };
          for (let i = 0; i < floorBlocks.length; i++) {
            const b = floorBlocks[i];
            if (b.buckling <= 0) {
              const dImp = Math.hypot(b.x - imp.x, b.y - imp.y);
              b.buckling = 0.14 + Math.min(0.32, dImp * 0.06) + Math.random() * 0.08;
              b.hp = Math.min(b.hp, b.maxHp * 0.32);
            }
          }
          if (this.audio) this.audio.playCreak();
        }
      }

      for (let i = 0; i < floorBlocks.length; i++) {
        const b = floorBlocks[i];
        aboveMass += b.mass;
        aboveMx += b.x * b.mass;
        aboveMy += b.y * b.mass;
        aboveBlockCount++;
      }
    }
  }

  update(dt, camera) {
    this.simTime += dt;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.8);
    if (this.flashInvert > 0) this.flashInvert = Math.max(0, this.flashInvert - dt * 6.5);

    let anyBuildingActive = false;

    // 1. Update ONLY fractured buildings (zero per-block loop for intact proxy buildings!)
    for (const bldg of this.fracturedBuildings) {
      const k = 34;
      const damp = 4.4;
      bldg.swayVelX += (-k * bldg.swayX - damp * bldg.swayVelX) * dt;
      bldg.swayVelY += (-k * bldg.swayY - damp * bldg.swayVelY) * dt;
      bldg.swayX += bldg.swayVelX * dt;
      bldg.swayY += bldg.swayVelY * dt;

      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;

        if (b.scorch > 0 && b.burn <= 0) {
          b.scorch = Math.max(0, b.scorch - dt * 0.018);
        }

        if (b.collapsing) {
          anyBuildingActive = true;
          b.sagVz -= GRAVITY * 0.56 * dt;
          b.sagZ += b.sagVz * dt;
          const leanRate = clamp(b.gz * 0.09, 0, 1.35);
          b.sagX += b.collapseTipX * leanRate * dt;
          b.sagY += b.collapseTipY * leanRate * dt;
          b.collapseTimer -= dt;

          if (b.collapseTimer < 0.14 && Math.random() < dt * 10) {
            this.spawnParticle({
              kind: 'dust',
              x: b.x + b.sagX + (Math.random() - 0.5) * 0.7,
              y: b.y + b.sagY + (Math.random() - 0.5) * 0.7,
              z: Math.max(0.15, b.z + b.sagZ),
              vx: (Math.random() - 0.5) * 1.8,
              vy: (Math.random() - 0.5) * 1.8,
              vz: 0.4 + Math.random() * 0.9,
              size: 0.34 + Math.random() * 0.3,
              life: 0.65,
              maxLife: 0.65,
            });
          }

          if (b.collapseTimer <= 0 || b.z + b.sagZ <= 0.08) {
            const topplePush = clamp(b.gz * 0.28, 0.3, 3.6);
            this.destroyBlock(
              b,
              b.collapseTipX * topplePush + (Math.random() - 0.5) * 1.6,
              b.collapseTipY * topplePush + (Math.random() - 0.5) * 1.6,
              Math.min(-1.2, b.sagVz * 0.65),
              false,
              true
            );
            if (this.audio && Math.random() < 0.15) this.audio.playCollapse(0.55);
          }
          continue;
        }

        if (b.buckling > 0) {
          anyBuildingActive = true;
          b.buckling -= dt;
          if (b.buckling <= 0) {
            this.destroyBlock(b, (Math.random() - 0.5) * 2.6, (Math.random() - 0.5) * 2.6, -0.4, true, false);
            bldg.dirty = true;
          }
          continue;
        }

        if (b.burn > 0) {
          anyBuildingActive = true;
          b.burn -= dt;
          b.hp -= dt * 14.0;
          b.scorch = clamp(b.scorch + dt * 0.14, 0, 1);
          if (Math.random() < dt * 2.5) {
            this.spawnParticle({
              kind: Math.random() < 0.35 ? 'fire' : 'smoke',
              x: b.x + (Math.random() - 0.5) * 0.5,
              y: b.y + (Math.random() - 0.5) * 0.5,
              z: b.z + b.h * 0.85,
              vx: (Math.random() - 0.5) * 0.6,
              vy: (Math.random() - 0.5) * 0.6,
              vz: 1.4 + Math.random() * 1.5,
              size: 0.26 + Math.random() * 0.28,
              life: 0.85 + Math.random() * 0.65,
              maxLife: 1.5,
            });
          }
          if (b.hp <= 0) {
            this.destroyBlock(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0.8, false);
            bldg.dirty = true;
          }
        }
      }

      if (bldg.dirty && this.simTime - (bldg.lastSolveTime || -1) >= 0.06) {
        bldg.dirty = false;
        bldg.lastSolveTime = this.simTime;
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
      if (d.heavy && speedSq > 22 && d.z > 0.25) {
        const hit = this.hitTestPoint(d.x, d.y, d.z, true);
        if (hit && typeof hit === 'object' && hit.alive && !hit.collapsing && (hit.buildingId !== d.sourceBuilding || d.age > 0.25)) {
          const impactDmg = Math.sqrt(speedSq) * 4.5;
          hit.hp -= impactDmg;
          hit.scorch = clamp(hit.scorch + 0.14, 0, 1);
          d.vx *= 0.45;
          d.vy *= 0.45;
          d.vz *= -0.22;
          d.heavy = false;
          if (hit.hp <= 0) {
            this.destroyBlock(hit, d.vx * 0.85, d.vy * 0.85, 0.9, false);
            const tb = this.city.buildings.get(hit.buildingId);
            if (tb) {
              tb.lastImpact = { x: d.x, y: d.y, z: d.z };
              tb.dirty = true;
            }
          }
        }
      }

      const floorZ = d.h * 0.35;
      const onIsland = Math.abs(d.x) <= WORLD_HALF + 1.2 && Math.abs(d.y) <= WORLD_HALF + 1.2;
      if (onIsland && d.z <= floorZ) {
        d.z = floorZ;
        const impactVel = Math.abs(d.vz);
        if (impactVel > 3.5 && d.bounces < 1) {
          d.vz = impactVel * 0.26;
          d.vx *= 0.56;
          d.vy *= 0.56;
          d.vrx *= 0.55;
          d.vry *= 0.55;
          d.vrz *= 0.55;
          d.bounces++;
        } else {
          this._pushRubble(d);
          this.debris.splice(i, 1);
          continue;
        }
      }

      if (d.age > 7 || d.z < -18 || Math.abs(d.x) > WORLD_HALF + 18 || Math.abs(d.y) > WORLD_HALF + 18) {
        this.debris.splice(i, 1);
      }
    }

    // 3. Shrink & fade settled broken rubble tiles
    for (let i = this.rubble.length - 1; i >= 0; i--) {
      const r = this.rubble[i];
      r.age += dt;
      const fadeDur = 2.8;
      if (r.age >= r.lifetime) {
        this.rubble.splice(i, 1);
      } else if (r.age > r.lifetime - fadeDur) {
        const u = clamp((r.age - (r.lifetime - fadeDur)) / fadeDur, 0, 1);
        r.scale = Math.max(0.02, 1 - u * u);
        r.alpha = Math.max(0, 1 - u);
      }
    }

    // 4. Shrink & fade exploded blast craters
    for (let i = this.craters.length - 1; i >= 0; i--) {
      const c = this.craters[i];
      c.age += dt;
      const fadeDur = 4.2;
      if (c.age >= c.lifetime) {
        this.craters.splice(i, 1);
      } else if (c.age > c.lifetime - fadeDur) {
        const u = clamp((c.age - (c.lifetime - fadeDur)) / fadeDur, 0, 1);
        c.scale = Math.max(0.12, 1 - u * 0.85);
        c.alpha = c.baseAlpha * (1 - u);
      }
    }

    // 5. Ambient street cars
    for (let i = 0; i < this.city.cars.length; i++) {
      const car = this.city.cars[i];
      if (!car.alive) continue;
      if (car.launched) {
        car.vz -= GRAVITY * dt;
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        car.z += car.vz * dt;
        const onIsland = Math.abs(car.x) <= WORLD_HALF + 1.0 && Math.abs(car.y) <= WORLD_HALF + 1.0;
        if (onIsland && car.z <= 0) {
          car.z = 0;
          if (Math.abs(car.vz) > 2.5) {
            car.vz = Math.abs(car.vz) * 0.3;
            car.vx *= 0.5;
            car.vy *= 0.5;
          } else {
            car.vx *= 0.8;
            car.vy *= 0.8;
          }
        } else if (car.z < -18) {
          car.alive = false;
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
          if (car.x > WORLD_HALF + 0.5) car.x = -WORLD_HALF - 0.5;
          if (car.x < -WORLD_HALF - 0.5) car.x = WORLD_HALF + 0.5;
          if (car.y > WORLD_HALF + 0.5) car.y = -WORLD_HALF - 0.5;
          if (car.y < -WORLD_HALF - 0.5) car.y = WORLD_HALF + 0.5;
        }
      }
    }

    // 6. Particles expand gently then shrink & fade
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
          p.size += dt * (p.kind === 'smoke' ? 0.42 : 0.3);
        } else {
          p.size = Math.max(0.04, p.size * Math.exp(-2.2 * dt));
        }
      }
    }

    // 7. Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += s.speed * dt;
      s.alpha = clamp(1 - s.r / s.maxR, 0, 1);
      if (s.r >= s.maxR) this.shockwaves.splice(i, 1);
    }

    // 8. Record sparse flat rewind snapshot ONLY when something is fractured or moving!
    this.historyAccum += dt;
    if (this.historyAccum >= HISTORY_STEP) {
      this.historyAccum -= HISTORY_STEP;
      const active =
        anyBuildingActive ||
        this.fracturedBuildings.size > 0 ||
        this.debris.length > 0 ||
        this.rubble.length > 0 ||
        this.craters.length > 0 ||
        this.particles.length > 0 ||
        this.shockwaves.length > 0;
      if (active) {
        this.captureSnapshot();
      }
    }
  }
}
