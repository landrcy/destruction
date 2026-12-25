// Lazy-Fracture Structural Collapse Engine, Cohesive Falling Chunks, 3D Debris Collisions & Sparse Rewind
import { clamp } from './math.js';
import { WORLD_HALF, SECTOR_SIZE, forEachSectorBuilding, materializeBuildingBlocks } from './city.js';

const GRAVITY = 25.0;
const MAX_ACTIVE_DEBRIS = 195;
const MAX_SETTLED_RUBBLE = 340;
const MAX_PILE_Z = 6.5;
const MAX_PARTICLES = 240;
const MAX_CRATERS = 65;
const MAX_FALLING_CHUNKS = 26;

const HISTORY_STEP = 0.1; // 10 Hz flat typed-array keyframes -> zero GC pauses!
const MAX_HISTORY_FRAMES = 160; // 16 seconds of smooth rewind tape

const MAT_LIST = ['concrete', 'glass', 'steel', 'plaster', 'bridge', 'foliage', 'accent', 'jade', 'fuel', 'power'];
const PARTICLE_KINDS = ['smoke', 'dust', 'fire', 'shard', 'spark', 'ice'];

// Zero-allocation packed integer spatial key: gx,gy in [-256..255], gz in [0..63]
export function packGridKey(gx, gy, gz) {
  return ((gx + 256) << 15) | ((gy + 256) << 6) | (gz & 63);
}

// 2D XY spatial hash cell key for fast debris/rubble collision lookup
function packCell2D(cx, cy) {
  return ((cx + 256) << 10) | ((cy + 256) & 1023);
}

// Compute 3x3 Rodrigues rotation matrix for horizontal axis (kx, ky, 0) & angle
export function fillAxisRotationMatrix(kx, ky, angle, out) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const omc = 1 - c;
  out[0] = c + kx * kx * omc;
  out[1] = kx * ky * omc;
  out[2] = ky * s;
  out[3] = ky * kx * omc;
  out[4] = c + ky * ky * omc;
  out[5] = -kx * s;
  out[6] = -ky * s;
  out[7] = kx * s;
  out[8] = c;
}

const _chunkMat = new Float64Array(9);

export class DestructionWorld {
  constructor(city, audio) {
    this.city = city;
    this.audio = audio;

    this.debris = [];
    this.rubble = [];
    this.fallingChunks = [];
    this.particles = [];
    this.shockwaves = [];
    this.craters = [];
    this.volatileQueue = [];
    this.electricArcs = [];

    this.flash = 0;
    this.flashInvert = 0;

    this.destroyedBlocks = 0;
    this.damageValue = 0;

    this.blockGrid = new Map();
    this.fracturedBuildings = new Set();

    // Reusable 2D spatial hash maps (pooled buckets -> zero per-frame GC!)
    this._debrisGrid = new Map();
    this._rubbleGrid = new Map();
    this._bucketPool = [];

    // Sparse Flat-Buffer Rewind Ring Buffer
    this.history = [];
    this.historyAccum = 0;
    this.rewinding = false;
    this.rewindAccum = 0;
    this.simTime = 0;
    this.eventBanner = null;
    this.captureSnapshot();
  }

  pushEvent(text, accent = false) {
    this.eventBanner = { text, accent, id: Math.random(), time: performance.now() };
  }

  _clearSpatialGrid(grid) {
    for (const bucket of grid.values()) {
      bucket.length = 0;
      this._bucketPool.push(bucket);
    }
    grid.clear();
  }

  _insertSpatial2D(grid, cx, cy, index) {
    const key = packCell2D(cx, cy);
    let bucket = grid.get(key);
    if (!bucket) {
      bucket = this._bucketPool.length > 0 ? this._bucketPool.pop() : [];
      grid.set(key, bucket);
    }
    bucket.push(index);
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

    // Query ONLY the single 32x32 spatial sector containing (x, y) -> O(8) instead of O(1,100)!
    let list;
    if (this.city.sectors) {
      const sx = Math.floor(x / SECTOR_SIZE);
      const sy = Math.floor(y / SECTOR_SIZE);
      list = this.city.sectors.get(((sx + 32) << 6) | ((sy + 32) & 63));
      if (!list) return null;
    } else {
      list = this.city.buildingList;
    }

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

  // Returns the real live roof/top block position of a building, or null if completely destroyed!
  getLiveBuildingTop(bldg) {
    if (!bldg) return null;
    if (!bldg.fractured) {
      return {
        x: bldg.bounds.cx,
        y: bldg.bounds.cy,
        z: bldg.bounds.maxZ,
        alive: bldg.initialCount || 1,
      };
    }
    const blocks = bldg.blocks;
    let alive = 0;
    let topB = null;
    let topZ = -1;
    for (let i = 0; i < blocks.length; i++) {
      const bl = blocks[i];
      if (!bl.alive || bl.collapsing) continue;
      alive++;
      const bz = bl.z + (bl.sagZ || 0) + bl.h;
      if (bz > topZ) {
        topZ = bz;
        topB = bl;
      }
    }
    if (!topB || alive === 0) return null;
    return {
      x: topB.x + (topB.sagX || 0),
      y: topB.y + (topB.sagY || 0),
      z: topZ,
      alive,
    };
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

  // Flat Float32Array sparse snapshot -> 100x fewer JS heap allocations & smooth whole-chunk rewind!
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

    const chunkSnaps = [];
    for (let i = 0; i < this.fallingChunks.length; i++) {
      const ch = this.fallingChunks[i];
      const n = ch.blocks.length;
      const mask = new Uint8Array(n);
      for (let k = 0; k < n; k++) mask[k] = ch.blocks[k].alive ? 1 : 0;
      chunkSnaps.push({
        buildingId: ch.buildingId,
        x: ch.x, y: ch.y, z: ch.z,
        axisX: ch.axisX, axisY: ch.axisY,
        tipX: ch.tipX, tipY: ch.tipY,
        angle: ch.angle,
        impacted: ch.impacted ? 1 : 0,
        spanZ: ch.spanZ || 4,
        colR: ch.colR || 2.2,
        comLx: ch.comLx || 0,
        comLy: ch.comLy || 0,
        comLz: ch.comLz || 1,
        blocksRef: ch.blocks,
        mask,
      });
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
    const rubbleBuf = new Float32Array(rn * 12);
    for (let i = 0; i < rn; i++) {
      const r = this.rubble[i];
      const o = i * 12;
      rubbleBuf[o] = r.x; rubbleBuf[o + 1] = r.y; rubbleBuf[o + 2] = r.z;
      rubbleBuf[o + 3] = r.h; rubbleBuf[o + 4] = r.yaw;
      rubbleBuf[o + 5] = r.w; rubbleBuf[o + 6] = r.d;
      rubbleBuf[o + 7] = MAT_LIST.indexOf(r.material);
      rubbleBuf[o + 8] = r.scorch; rubbleBuf[o + 9] = r.age;
      rubbleBuf[o + 10] = r.lifetime; rubbleBuf[o + 11] = r.scale;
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

    const boatList = this.city.boats || [];
    const boatBuf = new Float32Array(boatList.length * 5);
    for (let i = 0; i < boatList.length; i++) {
      const bt = boatList[i];
      const o = i * 5;
      boatBuf[o] = bt.x; boatBuf[o + 1] = bt.y; boatBuf[o + 2] = bt.z;
      boatBuf[o + 3] = bt.launched ? 1 : 0;
      boatBuf[o + 4] = bt.alive ? 1 : 0;
    }

    this.history.push({
      buildings: bldgSnaps,
      chunks: chunkSnaps,
      destroyedBlocks: this.destroyedBlocks,
      damageValue: this.damageValue,
      debrisBuf,
      rubbleBuf,
      craterBuf,
      partBuf,
      shockBuf,
      carBuf,
      boatBuf,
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

    // Restore cohesive falling chunks so whole toppling skyscrapers smoothly rewind upright!
    const csnaps = snap.chunks || [];
    this.fallingChunks = new Array(csnaps.length);
    for (let i = 0; i < csnaps.length; i++) {
      const cs = csnaps[i];
      let aliveCount = 0;
      const aliveSet = new Set();
      for (let k = 0; k < cs.blocksRef.length; k++) {
        const cb = cs.blocksRef[k];
        const isAlive = cs.mask[k] === 1;
        cb.alive = isAlive;
        if (isAlive) {
          aliveCount++;
          aliveSet.add(packGridKey(cb.gx, cb.gy, cb.gz));
        }
      }
      this.fallingChunks[i] = {
        buildingId: cs.buildingId,
        x: cs.x, y: cs.y, z: cs.z,
        vx: 0, vy: 0, vz: 0,
        axisX: cs.axisX, axisY: cs.axisY,
        tipX: cs.tipX, tipY: cs.tipY,
        angle: cs.angle, angVel: 0.45,
        blocks: cs.blocksRef,
        aliveSet,
        aliveCount,
        impacted: !!cs.impacted,
        spanZ: cs.spanZ || 4,
        colR: cs.colR || 2.2,
        comLx: cs.comLx || 0,
        comLy: cs.comLy || 0,
        comLz: cs.comLz || 1,
        age: 0,
        dustAccum: 0,
      };
    }

    const db = snap.debrisBuf;
    const dn = db.length / 11;
    this.debris = new Array(dn);
    for (let i = 0; i < dn; i++) {
      const o = i * 11;
      const w = db[o + 6], d = db[o + 7], h = db[o + 8];
      this.debris[i] = {
        x: db[o], y: db[o + 1], z: db[o + 2],
        rx: db[o + 3], ry: db[o + 4], rz: db[o + 5],
        w, d, h,
        rad: Math.min(w, d, h) * 0.38,
        mass: Math.max(0.25, w * d * h),
        material: MAT_LIST[db[o + 9]] || 'concrete',
        scorch: db[o + 10],
        vx: 0, vy: 0, vz: 0, vrx: 0, vry: 0, vrz: 0,
        age: 0, bounces: 0, heavy: false, sourceBuilding: -1,
      };
    }

    const rb = snap.rubbleBuf;
    const rn = rb.length / 12;
    this.rubble = new Array(rn);
    for (let i = 0; i < rn; i++) {
      const o = i * 12;
      const scale = rb[o + 11];
      const w = rb[o + 5], d = rb[o + 6];
      this.rubble[i] = {
        x: rb[o], y: rb[o + 1], z: rb[o + 2],
        h: rb[o + 3], yaw: rb[o + 4], w, d,
        rad: Math.max(w, d) * 0.44,
        material: MAT_LIST[rb[o + 7]] || 'concrete',
        scorch: rb[o + 8], age: rb[o + 9], lifetime: rb[o + 10],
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

    const btb = snap.boatBuf;
    const boatList = this.city.boats || [];
    if (btb) {
      for (let i = 0; i < boatList.length && i * 5 < btb.length; i++) {
        const bt = boatList[i];
        const o = i * 5;
        bt.x = btb[o]; bt.y = btb[o + 1]; bt.z = btb[o + 2];
        bt.launched = btb[o + 3] === 1;
        bt.alive = btb[o + 4] === 1;
        bt.vx = 0; bt.vy = 0; bt.vz = 0;
      }
    }
    this.volatileQueue.length = 0;
    this.electricArcs.length = 0;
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
      maxR: radius * (opts.shockScale || 1.65),
      speed: opts.shockSpeed || (16 + radius * 2.6),
      alpha: 0.92,
      color: opts.color || 'vermilion',
      width: opts.shockWidth || 2.2,
    });
    if (radius >= 2.5) {
      this.shockwaves.push({
        x: ex,
        y: ey,
        z: Math.max(0.08, ez),
        r: 0.1,
        maxR: radius * (opts.shockScale || 1.65) * 0.72,
        speed: (opts.shockSpeed || (16 + radius * 2.6)) * 0.74,
        alpha: 0.75,
        color: 'ink',
        width: 1.2,
      });
    }

    this.spawnBlastVFX(ex, ey, ez, radius, opts.fireball !== false);

    // Spatial-sector AABB filter -> O(touched buildings) instead of O(all 1,100 buildings)!
    forEachSectorBuilding(this.city, ex - checkR - 1, ex + checkR + 1, ey - checkR - 1, ey + checkR + 1, (bldg) => {
      if (!this.buildingIntersectsSphere(bldg, ex, ey, ez, checkR + 0.6)) return;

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
        const matMult = b.material === 'glass' ? 1.5 : b.material === 'jade' ? 0.78 : b.material === 'steel' ? 0.85 : 1.0;
        const freezeMult = (b.frozen || 0) > 0.15 ? 3.5 : 1.0;
        const dmg = power * falloff * matMult * freezeMult;

        if (dmg > 6) {
          b.scorch = clamp(b.scorch + falloff * 0.78, 0, 1);
          b.hp -= dmg;
          if (opts.ignite && falloff > 0.3 && Math.random() < falloff * 0.5) {
            b.burn = Math.max(b.burn, 2.5 + Math.random() * 4.0);
          }
          if (b.hp <= 0) {
            const invD = dist > 0.05 ? 1 / dist : 1;
            const speed = clamp((2.6 + falloff * (opts.ejectSpeed || 8.4)) / Math.sqrt(Math.max(0.55, b.mass)), 1.5, 12.5);
            hitBlocks.push({
              block: b,
              vx: dx * invD * speed + (opts.dirX || 0) * 0.65 + (Math.random() - 0.5) * 1.8,
              vy: dy * invD * speed + (opts.dirY || 0) * 0.65 + (Math.random() - 0.5) * 1.8,
              vz: clamp(dz * invD * speed + 1.8 + falloff * 3.0, 0.7, 9.5),
              shatter: falloff > 0.6 || (b.frozen || 0) > 0.15,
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
    });

    for (let i = 0; i < hitBlocks.length; i++) {
      const h = hitBlocks[i];
      const mult = opts.shrapnel ? 2.1 : 1.0;
      this.destroyBlock(h.block, h.vx * mult, h.vy * mult, h.vz * (opts.shrapnel ? 1.45 : 1.0), h.shatter, false, !!opts.shrapnel);
    }

    for (let i = 0; i < this.debris.length; i++) {
      const d = this.debris[i];
      const dx = d.x - ex;
      const dy = d.y - ey;
      const dz = d.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius * 1.5 && dist > 0.05) {
        const isShrap = !!opts.shrapnel;
        const maxSpd = isShrap ? 40 : 15;
        const push = isShrap
          ? (1 - dist / (radius * 1.5)) * (20 + radius * 1.1) + 12
          : Math.min(10.5, (1 - dist / (radius * 1.5)) * (5.2 + radius * 0.7));
        if (isShrap) {
          d.shrapnel = true;
          d.heavy = true;
        }
        d.vx = clamp(d.vx + (dx / dist) * push, -maxSpd, maxSpd);
        d.vy = clamp(d.vy + (dy / dist) * push, -maxSpd, maxSpd);
        d.vz = clamp(d.vz + Math.max(1.4, (dz / dist) * push + (isShrap ? 5.0 : 2.0)), -22, isShrap ? 24 : 12);
      }
    }

    // Break falling or resting ground chunks caught in the explosion!
    for (let i = this.fallingChunks.length - 1; i >= 0; i--) {
      const ch = this.fallingChunks[i];
      const cx = ch._comX ?? ch.x;
      const cy = ch._comY ?? ch.y;
      const cz = ch._comZ ?? ch.z;
      const dist = Math.hypot(cx - ex, cy - ey, cz - ez);
      if (dist < radius + (ch.colR || 2.5)) {
        const inv = dist > 0.1 ? 1 / dist : 1;
        const speed = opts.shrapnel ? 28 : Math.min(11, 4.5 + radius * 0.55);
        this.damageChunkAt(
          ch, ex, ey, ez, radius * 1.05,
          (cx - ex) * inv * speed,
          (cy - ey) * inv * speed,
          3.2 + (opts.shrapnel ? 6.0 : 1.5),
          !!opts.shrapnel
        );
        if (ch.aliveCount <= 0) this.fallingChunks.splice(i, 1);
      }
    }

    // Wake settled 3D rubble piles inside the blast radius back into active tumbling cubes!
    for (let i = this.rubble.length - 1; i >= 0; i--) {
      const r = this.rubble[i];
      const dx = r.x - ex;
      const dy = r.y - ey;
      const dist = Math.hypot(dx, dy);
      if (dist < radius * 1.4 && r.scale > 0.45) {
        const f = clamp(1 - dist / (radius * 1.4), 0.15, 1);
        const inv = dist > 0.05 ? 1 / dist : 1;
        const isShrap = !!opts.shrapnel;
        const speedMult = isShrap ? 2.4 : 1.0;
        this.spawnDebris({
          x: r.x,
          y: r.y,
          z: r.z + r.h * 0.5,
          w: r.w,
          d: r.d,
          h: r.h,
          vx: dx * inv * (3.5 + f * 7.5) * speedMult + (Math.random() - 0.5) * 2.0,
          vy: dy * inv * (3.5 + f * 7.5) * speedMult + (Math.random() - 0.5) * 2.0,
          vz: (2.2 + f * 6.8) * (isShrap ? 1.55 : 1.0),
          rx: (Math.random() - 0.5) * 0.5,
          ry: (Math.random() - 0.5) * 0.5,
          rz: r.yaw || 0,
          vrx: (Math.random() - 0.5) * 5.2,
          vry: (Math.random() - 0.5) * 5.2,
          vrz: (Math.random() - 0.5) * 4.0,
          material: r.material,
          scorch: r.scorch,
          burn: 0,
          heavy: isShrap,
          shrapnel: isShrap,
          sourceBuilding: -1,
        });
        this.rubble.splice(i, 1);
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
        car.vx += dx * inv * (5.5 + f * 8.5);
        car.vy += dy * inv * (5.5 + f * 8.5);
        car.vz += 3.8 + f * 7.2;
      }
    }

    if (this.city.boats) {
      for (let i = 0; i < this.city.boats.length; i++) {
        const boat = this.city.boats[i];
        if (!boat.alive) continue;
        const dx = boat.x - ex;
        const dy = boat.y - ey;
        const dist = Math.hypot(dx, dy);
        if (dist < radius * 1.45) {
          const f = clamp(1 - dist / (radius * 1.45), 0.15, 1);
          const inv = dist > 0.05 ? 1 / dist : 1;
          boat.launched = true;
          boat.vx += dx * inv * (5.0 + f * 8.0);
          boat.vy += dy * inv * (5.0 + f * 8.0);
          boat.vz += 3.5 + f * 7.0;
        }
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

  destroyBlock(b, vx = 0, vy = 0, vz = 1.0, shatter = false, cohesiveFall = false, shrapnel = false) {
    if (!b.alive) return;
    b.alive = false;
    b.collapsing = false;
    this.blockGrid.delete(packGridKey(b.gx, b.gy, b.gz));
    this.destroyedBlocks++;
    this.damageValue += b.value;

    const bx = b.x + (b.sagX || 0);
    const by = b.y + (b.sagY || 0);
    const bz = Math.max(0.15, b.z + (b.sagZ || 0));

    // Queue explosive Fuel Depot or Power Substation chain reactions when volatile blocks rupture!
    if (b.volatile) {
      const bldg = this.city.buildings.get(b.buildingId);
      if (bldg && !bldg._volatileTriggered) {
        bldg._volatileTriggered = true;
        this.volatileQueue.push({
          kind: b.volatile,
          x: bldg.bounds ? bldg.bounds.cx : bx,
          y: bldg.bounds ? bldg.bounds.cy : by,
          z: Math.max(0.6, bz + 0.4),
          delay: 0.13 + Math.random() * 0.11,
        });
      }
    }

    const isGlass = b.material === 'glass';
    const isFrozen = (b.frozen || 0) > 0.15;
    const pieces = cohesiveFall ? 1 : (shatter || isFrozen) ? 2 : 1;

    for (let i = 0; i < pieces; i++) {
      const scale = cohesiveFall ? 0.86 : pieces === 1 ? 0.78 + Math.random() * 0.18 : 0.46 + Math.random() * 0.24;
      const jitter = cohesiveFall ? 0.12 : 0.36;
      const spin = cohesiveFall ? 2.4 : 5.8;

      this.spawnDebris({
        x: bx + (Math.random() - 0.5) * b.w * jitter,
        y: by + (Math.random() - 0.5) * b.d * jitter,
        z: Math.max(0.16, bz + (cohesiveFall ? b.h * 0.4 : Math.random() * b.h * 0.5)),
        w: b.w * scale,
        d: b.d * scale,
        h: b.h * scale * ((isGlass || isFrozen) && !cohesiveFall ? 0.44 : 0.88),
        vx: vx + (Math.random() - 0.5) * (cohesiveFall ? 1.2 : 1.9),
        vy: vy + (Math.random() - 0.5) * (cohesiveFall ? 1.2 : 1.9),
        vz: vz + (Math.random() - 0.3) * (cohesiveFall ? 0.7 : 1.5),
        rx: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
        ry: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
        rz: (Math.random() - 0.5) * (cohesiveFall ? 0.25 : 0.6),
        vrx: (Math.random() - 0.5) * spin,
        vry: (Math.random() - 0.5) * spin,
        vrz: (Math.random() - 0.5) * spin * 0.8,
        material: b.material,
        scorch: b.scorch,
        frozen: b.frozen || 0,
        burn: b.burn > 0 ? b.burn * 0.5 : 0,
        heavy: shrapnel || cohesiveFall || (!shatter && !isFrozen && b.mass > 0.85),
        shrapnel,
        sourceBuilding: b.buildingId,
      });
    }

    if (isFrozen) {
      if (this.audio && Math.random() < 0.3) this.audio.playGlass();
      for (let i = 0; i < 3; i++) {
        this.spawnParticle({
          kind: 'ice',
          x: bx + (Math.random() - 0.5) * 0.7,
          y: by + (Math.random() - 0.5) * 0.7,
          z: bz + Math.random() * b.h,
          vx: vx * 0.65 + (Math.random() - 0.5) * 5.2,
          vy: vy * 0.65 + (Math.random() - 0.5) * 5.2,
          vz: vz * 0.4 + 1.4 + Math.random() * 3.0,
          size: 0.16 + Math.random() * 0.18,
          life: 0.55 + Math.random() * 0.55,
          maxLife: 1.1,
        });
      }
    } else if (isGlass) {
      if (this.audio && Math.random() < 0.25) this.audio.playGlass();
      if (!cohesiveFall || Math.random() < 0.3) {
        for (let i = 0; i < 2; i++) {
          this.spawnParticle({
            kind: 'shard',
            x: bx + (Math.random() - 0.5) * 0.7,
            y: by + (Math.random() - 0.5) * 0.7,
            z: bz + Math.random() * b.h,
            vx: vx * 0.55 + (Math.random() - 0.5) * 4.4,
            vy: vy * 0.55 + (Math.random() - 0.5) * 4.4,
            vz: vz * 0.35 + 1.0 + Math.random() * 2.6,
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
        vx: vx * 0.22 + (Math.random() - 0.5) * 1.4,
        vy: vy * 0.22 + (Math.random() - 0.5) * 1.4,
        vz: 0.85 + Math.random() * 1.35,
        size: 0.38 + Math.random() * 0.44,
        life: 0.95 + Math.random() * 0.85,
        maxLife: 1.8,
      });
    }
  }

  spawnDebris(d) {
    if (this.debris.length >= MAX_ACTIVE_DEBRIS) {
      const old = this.debris.shift();
      if (old && old.z < MAX_PILE_Z + 0.8) this._pushRubble(old, Math.max(0, old.z - old.h * 0.35));
    }
    // Tighter collision radius so adjacent 1-unit grid blocks never falsely overlap on spawn!
    const rad = Math.min(d.w, d.d, d.h) * 0.38;
    const mass = Math.max(0.25, d.w * d.d * d.h);
    const maxH = d.shrapnel ? 42 : 15;
    const maxUp = d.shrapnel ? 28 : 16;
    const vx = clamp(d.vx, -maxH, maxH);
    const vy = clamp(d.vy, -maxH, maxH);
    const vz = clamp(d.vz, -34, maxUp);
    this.debris.push({ ...d, vx, vy, vz, rad, mass, age: 0, bounces: 0 });
  }

  // True 3D non-overlapping cube mound stacking (up to ~6-7 cubes high, ~20s lifetime before shrink/fade!)
  _pushRubble(d, settleZ = 0) {
    if (this.rubble.length >= MAX_SETTLED_RUBBLE) {
      this.rubble.shift();
    }
    const w = clamp(d.w * 0.94, 0.42, 0.96);
    const dep = clamp(d.d * 0.94, 0.42, 0.96);
    const h = clamp(d.h * 0.92, 0.52, 0.92);
    const rad = Math.max(w, dep) * 0.46;

    let rx = d.x;
    let ry = d.y;
    let rz = clamp(settleZ, 0, MAX_PILE_Z);

    // Resolve 3D cube-on-cube overlaps via spatial hash so collapsed buildings form tall heaped 3D piles, never flat pancakes!
    const invCell = 1 / 1.3;
    for (let pass = 0; pass < 3; pass++) {
      const cx = Math.floor(rx * invCell);
      const cy = Math.floor(ry * invCell);
      let adjusted = false;

      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = this._rubbleGrid.get(packCell2D(cx + ox, cy + oy));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const other = this.rubble[bucket[bi]];
            if (!other || other.scale < 0.4) continue;
            const dx = rx - other.x;
            const dy = ry - other.y;
            const minXY = (rad + other.rad * other.scale) * 0.88;
            const xySq = dx * dx + dy * dy;
            if (xySq >= minXY * minXY) continue;

            const oTop = other.z + other.h * other.scale;
            if (rz + h * 0.82 > other.z && rz < oTop - 0.05) {
              const xyDist = Math.sqrt(xySq);
              // Stack cleanly on top if reasonably centered & below max mound height; otherwise slide laterally!
              if (xyDist < minXY * 0.58 && oTop <= MAX_PILE_Z) {
                rz = oTop;
                adjusted = true;
              } else {
                const nx = xyDist > 0.01 ? dx / xyDist : Math.cos((rx * 13.7 + ry * 7.3) * 1.1);
                const ny = xyDist > 0.01 ? dy / xyDist : Math.sin((rx * 13.7 + ry * 7.3) * 1.1);
                const push = minXY - xyDist + 0.04;
                rx += nx * push;
                ry += ny * push;
                adjusted = true;
              }
            }
          }
        }
      }
      if (!adjusted) break;
    }

    const idx = this.rubble.length;
    this.rubble.push({
      x: rx,
      y: ry,
      z: clamp(rz, 0, MAX_PILE_Z),
      w,
      d: dep,
      h,
      rad,
      yaw: d.rz || 0,
      material: d.material,
      scorch: clamp(d.scorch + 0.14, 0, 1),
      age: 0,
      lifetime: 19.0 + Math.random() * 5.0,
      scale: 1.0,
      alpha: 1.0,
    });
    this._insertSpatial2D(this._rubbleGrid, Math.floor(rx * invCell), Math.floor(ry * invCell), idx);
  }

  spawnParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  spawnDust(x, y, z, vx, vy, vz, size, life = 1.35) {
    this.spawnParticle({
      kind: 'dust',
      x,
      y,
      z: Math.max(0.12, z),
      vx,
      vy,
      vz,
      size,
      life,
      maxLife: life,
    });
  }

  spawnSparks(x, y, z, count = 6, speed = 8.5) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = speed * (0.45 + Math.random() * 0.75);
      const life = 0.24 + Math.random() * 0.34;
      this.spawnParticle({
        kind: 'spark',
        x: x + (Math.random() - 0.5) * 0.35,
        y: y + (Math.random() - 0.5) * 0.35,
        z: Math.max(0.12, z + (Math.random() - 0.3) * 0.35),
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: 2.2 + Math.random() * (speed * 0.65),
        size: 0.26 + Math.random() * 0.24,
        life,
        maxLife: life,
      });
    }
  }

  spawnBlastVFX(x, y, z, radius, withFire = true) {
    const count = Math.min(26, Math.max(8, Math.round(radius * 4.8)));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * (1.7 + radius * 0.85);
      const isFire = withFire && i < count * 0.36;
      const isDust = !isFire && i >= count * 0.62;
      this.spawnParticle({
        kind: isFire ? 'fire' : isDust ? 'dust' : 'smoke',
        x: x + Math.cos(ang) * radius * (isDust ? 0.38 : 0.18) * Math.random(),
        y: y + Math.sin(ang) * radius * (isDust ? 0.38 : 0.18) * Math.random(),
        z: isDust ? Math.max(0.15, z * 0.45 + Math.random() * 0.6) : Math.max(0.15, z + (Math.random() - 0.2) * radius * 0.35),
        vx: Math.cos(ang) * spd * (isFire ? 0.55 : isDust ? 0.95 : 0.7),
        vy: Math.sin(ang) * spd * (isFire ? 0.55 : isDust ? 0.95 : 0.7),
        vz: isDust ? 0.45 + Math.random() * 1.15 : (isFire ? 2.4 : 1.3) + Math.random() * (2.0 + radius * 0.6),
        size: (isFire ? 0.34 : isDust ? 0.54 : 0.45) * (0.7 + radius * 0.19) * (0.65 + Math.random() * 0.7),
        life: isFire ? 0.26 + Math.random() * 0.32 : isDust ? 1.3 + Math.random() * 1.15 : 1.15 + Math.random() * 1.25,
        maxLife: isFire ? 0.58 : 2.45,
      });
    }
    if (withFire) {
      this.spawnSparks(x, y, z, Math.min(10, Math.max(4, Math.round(radius * 2.2))), 6.5 + radius * 1.1);
    }
  }

  // Detach a connected group of blocks as ONE cohesive rigid-body tipping section!
  _spawnFallingChunk(bldg, compBlocks, tipX, tipY) {
    if (compBlocks.length === 0) return;

    if (this.fallingChunks.length >= MAX_FALLING_CHUNKS) {
      const oldest = this.fallingChunks.shift();
      if (oldest) this._shatterRemainingChunk(oldest);
    }

    let avgX = 0, avgY = 0, minZ = Infinity, maxZ = -Infinity;
    const aliveSet = new Set();
    let chunkVal = 0;
    for (let i = 0; i < compBlocks.length; i++) {
      const b = compBlocks[i];
      avgX += b.x + (b.sagX || 0);
      avgY += b.y + (b.sagY || 0);
      const bz = Math.max(0, b.z + (b.sagZ || 0));
      if (bz < minZ) minZ = bz;
      if (bz + b.h > maxZ) maxZ = bz + b.h;
      aliveSet.add(packGridKey(b.gx, b.gy, b.gz));
      chunkVal += b.value;
    }
    avgX /= compBlocks.length;
    avgY /= compBlocks.length;

    // Pivot sits near the bottom-center of the fractured section so it hinges & topples naturally!
    const px = avgX;
    const py = avgY;
    const pz = minZ + 0.35;

    let tLen = Math.hypot(tipX, tipY);
    let nx = tLen > 0.08 ? tipX / tLen : Math.cos(bldg.id * 2.1);
    let ny = tLen > 0.08 ? tipY / tLen : Math.sin(bldg.id * 2.1);

    // Horizontal hinge axis perpendicular to tip direction: axis x (0,0,1) = (nx, ny, 0)
    const axisX = -ny;
    const axisY = nx;

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    let sumLx = 0, sumLy = 0, sumLz = 0;
    const chunkBlocks = new Array(compBlocks.length);
    for (let i = 0; i < compBlocks.length; i++) {
      const b = compBlocks[i];
      b.alive = false;
      b.collapsing = false;
      this.blockGrid.delete(packGridKey(b.gx, b.gy, b.gz));
      this.destroyedBlocks++;
      this.damageValue += b.value;

      const bx = b.x + (b.sagX || 0);
      const by = b.y + (b.sagY || 0);
      const bz = Math.max(0, b.z + (b.sagZ || 0)) + b.h * 0.5;
      if (bx < minX) minX = bx;
      if (bx > maxX) maxX = bx;
      if (by < minY) minY = by;
      if (by > maxY) maxY = by;

      const lx = bx - px;
      const ly = by - py;
      const lz = bz - pz;
      sumLx += lx;
      sumLy += ly;
      sumLz += lz;

      const isInterior =
        aliveSet.has(packGridKey(b.gx + 1, b.gy, b.gz)) &&
        aliveSet.has(packGridKey(b.gx - 1, b.gy, b.gz)) &&
        aliveSet.has(packGridKey(b.gx, b.gy + 1, b.gz)) &&
        aliveSet.has(packGridKey(b.gx, b.gy - 1, b.gz)) &&
        aliveSet.has(packGridKey(b.gx, b.gy, b.gz + 1)) &&
        aliveSet.has(packGridKey(b.gx, b.gy, b.gz - 1));

      chunkBlocks[i] = {
        gx: b.gx,
        gy: b.gy,
        gz: b.gz,
        lx,
        ly,
        lz,
        w: b.w,
        d: b.d,
        h: b.h,
        material: b.material,
        scorch: b.scorch,
        frozen: b.frozen || 0,
        exterior: !isInterior,
        alive: true,
      };
    }

    // Billowing fracture-seam dust plume + steel-snap sparks where the section breaks away!
    const seamDust = clamp(Math.round(compBlocks.length * 0.25), 5, 16);
    for (let i = 0; i < seamDust; i++) {
      const b = compBlocks[Math.floor(Math.random() * compBlocks.length)];
      const ang = Math.random() * Math.PI * 2;
      const spd = 1.0 + Math.random() * 2.2;
      this.spawnDust(
        b.x + (Math.random() - 0.5) * 0.6,
        b.y + (Math.random() - 0.5) * 0.6,
        minZ + Math.random() * 0.9,
        Math.cos(ang) * spd + nx * 0.8,
        Math.sin(ang) * spd + ny * 0.8,
        0.5 + Math.random() * 1.1,
        0.5 + Math.random() * 0.45,
        1.45 + Math.random() * 0.85
      );
    }
    this.spawnSparks(px, py, minZ + 0.5, Math.min(8, Math.max(3, Math.round(compBlocks.length * 0.12))), 7.2);

    if (bldg.isMegaTower && compBlocks.length >= 20) {
      this.pushEvent('TAIPEI 101 COLLAPSE', true);
    } else if (compBlocks.length >= 16) {
      this.pushEvent(`${(bldg.name || 'TOWER').toUpperCase()} TOPPLED`, false);
    }

    const spanX = Math.max(1, maxX - minX + 1);
    const spanY = Math.max(1, maxY - minY + 1);
    const spanZ = Math.max(1.2, maxZ - minZ);
    const comLx = sumLx / compBlocks.length;
    const comLy = sumLy / compBlocks.length;
    const comLz = sumLz / compBlocks.length;
    const colR = clamp(Math.max(spanX, spanY, spanZ * 0.42) * 0.52, 1.25, 5.2);

    this.fallingChunks.push({
      buildingId: bldg.id,
      x: px,
      y: py,
      z: pz,
      vx: nx * 0.75,
      vy: ny * 0.75,
      vz: -0.35,
      axisX,
      axisY,
      tipX: nx,
      tipY: ny,
      angle: 0.02,
      angVel: clamp(0.45 / Math.sqrt(spanZ * 0.14 + 0.8), 0.16, 0.46),
      blocks: chunkBlocks,
      aliveSet,
      aliveCount: chunkBlocks.length,
      impacted: false,
      spanZ,
      colR,
      comLx,
      comLy,
      comLz,
      age: 0,
      dustAccum: 0,
    });
  }

  _shatterRemainingChunk(ch) {
    fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, _chunkMat);
    const m0 = _chunkMat[0], m1 = _chunkMat[1], m2 = _chunkMat[2];
    const m3 = _chunkMat[3], m4 = _chunkMat[4], m5 = _chunkMat[5];
    const m6 = _chunkMat[6], m7 = _chunkMat[7], m8 = _chunkMat[8];
    const stride = ch.aliveCount > 24 ? 2 : 1;
    for (let i = 0; i < ch.blocks.length; i += stride) {
      const cb = ch.blocks[i];
      if (!cb.alive) continue;
      cb.alive = false;
      const wx = ch.x + m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
      const wy = ch.y + m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
      const wz = Math.max(0.25, ch.z + m6 * cb.lx + m7 * cb.ly + m8 * cb.lz);
      this.spawnDebris({
        x: wx, y: wy, z: wz,
        w: cb.w * 0.85, d: cb.d * 0.85, h: cb.h * 0.82,
        vx: clamp(ch.vx * 0.45, -5, 5) + (Math.random() - 0.5) * 2.2,
        vy: clamp(ch.vy * 0.45, -5, 5) + (Math.random() - 0.5) * 2.2,
        vz: clamp(ch.vz * 0.25 + 0.6 + Math.random() * 1.4, 0.4, 3.2),
        rx: (Math.random() - 0.5) * 0.6, ry: (Math.random() - 0.5) * 0.6, rz: (Math.random() - 0.5) * 0.6,
        vrx: (Math.random() - 0.5) * 4.0, vry: (Math.random() - 0.5) * 4.0, vrz: (Math.random() - 0.5) * 3.5,
        material: cb.material, scorch: cb.scorch, burn: 0, heavy: true, sourceBuilding: ch.buildingId,
      });
    }
    if (ch.aliveSet) ch.aliveSet.clear();
    ch.aliveCount = 0;
  }

  // Slice intact building blocks cleanly into a solid tumbling architectural chunk (used by Laser Grid!)
  spawnDicedChunk(bldg, compBlocks, initVx = 0, initVy = 0, initVz = 0.25) {
    if (!compBlocks || compBlocks.length === 0) return null;
    if (compBlocks.length === 1) {
      this.destroyBlock(compBlocks[0], initVx, initVy, Math.max(0.4, initVz), false, true);
      return null;
    }
    const len = Math.hypot(initVx, initVy);
    const tipX = len > 0.05 ? initVx / len : Math.cos(bldg.id * 1.7 + compBlocks[0].gx);
    const tipY = len > 0.05 ? initVy / len : Math.sin(bldg.id * 1.7 + compBlocks[0].gy);
    this._spawnFallingChunk(bldg, compBlocks, tipX, tipY);
    const ch = this.fallingChunks[this.fallingChunks.length - 1];
    if (ch) {
      ch.vx = clamp(initVx, -4.8, 4.8);
      ch.vy = clamp(initVy, -4.8, 4.8);
      ch.vz = clamp(initVz, -2.5, 2.5);
      ch.angVel = clamp(0.18 + len * 0.08, 0.14, 0.45);
    }
    return ch;
  }

  // Break blocks off a falling or soft-resting chunk when struck by another chunk, fast debris, boulder, or blast!
  damageChunkAt(ch, hx, hy, hz, radius, impVx = 0, impVy = 0, impVz = 2.0, shrapnel = false) {
    if (!ch || ch.aliveCount <= 0) return 0;
    fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, _chunkMat);
    const m0 = _chunkMat[0], m1 = _chunkMat[1], m2 = _chunkMat[2];
    const m3 = _chunkMat[3], m4 = _chunkMat[4], m5 = _chunkMat[5];
    const m6 = _chunkMat[6], m7 = _chunkMat[7], m8 = _chunkMat[8];

    const rSq = radius * radius;
    let broken = 0;
    const blocks = ch.blocks;
    const stride = ch.aliveCount > 40 ? 2 : 1;

    for (let k = 0; k < blocks.length; k++) {
      const cb = blocks[k];
      if (!cb.alive) continue;
      const wx = ch.x + m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
      const wy = ch.y + m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
      const wz = ch.z + m6 * cb.lx + m7 * cb.ly + m8 * cb.lz;
      const dx = wx - hx;
      const dy = wy - hy;
      const dz = wz - hz;
      if (dx * dx + dy * dy + dz * dz <= rSq) {
        cb.alive = false;
        ch.aliveCount--;
        if (ch.aliveSet) ch.aliveSet.delete(packGridKey(cb.gx, cb.gy, cb.gz));
        broken++;
        if (cb.exterior || k % stride === 0) {
          const d = Math.max(0.2, Math.hypot(dx, dy, dz));
          const spread = shrapnel ? 9.0 : 2.6;
          this.spawnDebris({
            x: wx,
            y: wy,
            z: Math.max(0.24, wz),
            w: cb.w * 0.86,
            d: cb.d * 0.86,
            h: cb.h * 0.84,
            vx: impVx + (dx / d) * spread + (Math.random() - 0.5) * 2.2,
            vy: impVy + (dy / d) * spread + (Math.random() - 0.5) * 2.2,
            vz: Math.max(1.2, impVz + (dz / d) * (shrapnel ? 6.0 : 1.8) + Math.random() * 1.8),
            rx: (Math.random() - 0.5) * 0.6,
            ry: (Math.random() - 0.5) * 0.6,
            rz: (Math.random() - 0.5) * 0.6,
            vrx: (Math.random() - 0.5) * 4.8,
            vry: (Math.random() - 0.5) * 4.8,
            vrz: (Math.random() - 0.5) * 4.0,
            material: cb.material,
            scorch: clamp(cb.scorch + 0.12, 0, 1),
            frozen: cb.frozen || 0,
            burn: 0,
            heavy: true,
            shrapnel,
            sourceBuilding: ch.buildingId,
          });
        }
      }
    }

    if (broken > 0) {
      ch.resting = false;
      ch.impacted = true;
      ch.vx = clamp(ch.vx + impVx * 0.16, -7.5, 7.5);
      ch.vy = clamp(ch.vy + impVy * 0.16, -7.5, 7.5);
      ch.vz = Math.max(ch.vz, 0.8);
      ch.angVel = clamp(ch.angVel + 0.28, -1.6, 1.6);
      this.spawnDust(hx, hy, Math.max(0.25, hz), impVx * 0.2, impVy * 0.2, 1.2, 0.55, 1.3);
    }
    return broken;
  }

  // Self-Calibrated Floor Capacity, Base Resistance, Anti-Pillar Stability & Whole-Chunk Toppling Solver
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
    let supported = [];
    for (let i = 0; i < alive.length; i++) {
      const b = alive[i];
      if (!cantDist.has(b.id)) detached.push(b);
      else supported.push(b);
    }

    // Step 2: Resistant Base + Anti-Pillar Load-Bearing Check
    // Requires heavy sustained base damage (>70% columns destroyed) before tipping whole tower,
    // so regular weapons carve realistic damage without one-shotting buildings!
    if (supported.length >= 3) {
      const remByFloor = new Map();
      let remMaxGz = 0;
      let remMinX = Infinity, remMaxX = -Infinity, remMinY = Infinity, remMaxY = -Infinity;
      for (let i = 0; i < supported.length; i++) {
        const b = supported[i];
        if (b.gz > remMaxGz) remMaxGz = b.gz;
        if (b.gx < remMinX) remMinX = b.gx;
        if (b.gx > remMaxX) remMaxX = b.gx;
        if (b.gy < remMinY) remMinY = b.gy;
        if (b.gy > remMaxY) remMaxY = b.gy;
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
      let lowestFailGz = -1;
      let failFloorCentroid = null;
      const safetyFactor = bldg.isMegaTower ? 3.6 : 2.85;
      const minUndermineRatio = bldg.isMegaTower ? 0.25 : 0.30;

      for (let gz = remMaxGz; gz >= 0; gz--) {
        const floorBlocks = remByFloor.get(gz);
        if (!floorBlocks || floorBlocks.length === 0) continue;

        const aboveFloors = remMaxGz - gz;
        if (aboveBlockCount >= 4 && aboveFloors >= 1) {
          const initCount = (bldg.initialFloorCounts && bldg.initialFloorCounts.get(gz)) || floorBlocks.length;
          const initStrength = (bldg.initialFloorStrength && bldg.initialFloorStrength.get(gz)) || 1;
          const initAbove = (bldg.initialAboveMass && bldg.initialAboveMass.get(gz)) || aboveMass;

          let curStrength = 0;
          let fx = 0, fy = 0;
          let groundedCols = 0;
          for (let i = 0; i < floorBlocks.length; i++) {
            const b = floorBlocks[i];
            const healthFactor = 0.35 + 0.65 * clamp(b.hp / b.maxHp, 0, 1);
            curStrength += b.loadCap * healthFactor;
            fx += b.x;
            fy += b.y;
            if (cantDist.get(b.id) === 0) groundedCols++;
          }
          fx /= floorBlocks.length;
          fy /= floorBlocks.length;

          const intactRatio = floorBlocks.length / Math.max(1, initCount);
          const strengthRatio = curStrength / Math.max(1, initStrength);
          const engineeredCap = Math.max(initStrength, initAbove * safetyFactor);
          const effectiveCap = engineeredCap * strengthRatio;

          const upperCx = aboveMx / aboveMass;
          const upperCy = aboveMy / aboveMass;
          const overhang = Math.hypot(upperCx - fx, upperCy - fy);

          const floorActuallyDamaged = intactRatio < 0.72 || strengthRatio < 0.62;
          const overloaded = floorActuallyDamaged && aboveMass > effectiveCap;
          const severelyUndermined = initCount >= 4 && intactRatio < minUndermineRatio && aboveBlockCount >= Math.max(4, initCount * 0.9);
          const skinnyPillar = initCount >= 5 && aboveFloors >= 3 && (floorBlocks.length <= 1 || (floorBlocks.length <= 2 && intactRatio < 0.26));
          const cantileversTooFar = floorActuallyDamaged && intactRatio < 0.62 && overhang > 1.25 && aboveBlockCount >= 6;
          const zeroColumns = groundedCols === 0;

          if (overloaded || severelyUndermined || skinnyPillar || cantileversTooFar || zeroColumns) {
            lowestFailGz = gz;
            failFloorCentroid = { x: fx, y: fy };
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

      // Catch an entire surviving wide building reduced to a lonely 1x1 toothpick pillar
      const baseInit = (bldg.initialFloorCounts && bldg.initialFloorCounts.get(0)) || 0;
      const wholeSpanX = remMaxX - remMinX + 1;
      const wholeSpanY = remMaxY - remMinY + 1;
      if (lowestFailGz === -1 && baseInit >= 5 && remMaxGz >= 4 && wholeSpanX <= 1 && wholeSpanY <= 1) {
        lowestFailGz = 0;
        failFloorCentroid = { x: bldg.bounds.cx, y: bldg.bounds.cy };
      }

      if (lowestFailGz >= 0) {
        const stillStanding = [];
        const shearBlocks = [];
        for (let i = 0; i < supported.length; i++) {
          const b = supported[i];
          if (b.gz > lowestFailGz) {
            detached.push(b);
          } else if (b.gz === lowestFailGz) {
            shearBlocks.push(b);
          } else {
            stillStanding.push(b);
          }
        }
        supported = stillStanding;

        // Crush the failing shear plane into dusty rubble so the whole upper section tips smoothly off it!
        const imp = bldg.lastImpact || failFloorCentroid || { x: bldg.bounds.cx, y: bldg.bounds.cy };
        for (let i = 0; i < shearBlocks.length; i++) {
          const sb = shearBlocks[i];
          const dx = sb.x - imp.x;
          const dy = sb.y - imp.y;
          const d = Math.hypot(dx, dy) || 1;
          this.destroyBlock(sb, (dx / d) * 2.4 + (Math.random() - 0.5) * 1.4, (dy / d) * 2.4 + (Math.random() - 0.5) * 1.4, 0.3, false, true);
        }
        if (this.audio) this.audio.playCreak();
      }
    }

    if (detached.length === 0) return;

    // Step 3: Group detached blocks into 3D 6-neighbor connected components so each section falls as a cohesive WHOLE!
    const detMap = new Map();
    for (let i = 0; i < detached.length; i++) {
      const b = detached[i];
      detMap.set(packGridKey(b.gx, b.gy, b.gz), b);
    }

    const dirs6 = [
      [1, 0, 0], [-1, 0, 0],
      [0, 1, 0], [0, -1, 0],
      [0, 0, 1], [0, 0, -1],
    ];
    const visited = new Set();
    const components = [];

    for (let i = 0; i < detached.length; i++) {
      const start = detached[i];
      if (visited.has(start.id)) continue;
      const comp = [start];
      visited.add(start.id);
      let head = 0;
      while (head < comp.length) {
        const cur = comp[head++];
        for (let k = 0; k < 6; k++) {
          const nb = detMap.get(packGridKey(cur.gx + dirs6[k][0], cur.gy + dirs6[k][1], cur.gz + dirs6[k][2]));
          if (nb && !visited.has(nb.id)) {
            visited.add(nb.id);
            comp.push(nb);
          }
        }
      }
      components.push(comp);
    }

    let sCx = 0, sCy = 0;
    const hasSupport = supported.length > 0;
    if (hasSupport) {
      for (let i = 0; i < supported.length; i++) {
        sCx += supported[i].x;
        sCy += supported[i].y;
      }
      sCx /= supported.length;
      sCy /= supported.length;
    }

    if (this.audio && detached.length >= 2) {
      this.audio.playCollapse(clamp(detached.length / 26, 0.45, 1.5));
    }

    const imp = bldg.lastImpact || { x: bldg.bounds.cx, y: bldg.bounds.cy, z: 0 };

    for (let ci = 0; ci < components.length; ci++) {
      const comp = components[ci];
      let cCx = 0, cCy = 0;
      for (let i = 0; i < comp.length; i++) {
        cCx += comp[i].x;
        cCy += comp[i].y;
      }
      cCx /= comp.length;
      cCy /= comp.length;

      let tipX, tipY;
      if (hasSupport) {
        tipX = cCx - sCx;
        tipY = cCy - sCy;
        if (Math.hypot(tipX, tipY) < 0.16) {
          tipX = cCx - imp.x;
          tipY = cCy - imp.y;
        }
      } else {
        tipX = cCx - imp.x + bldg.swayVelX * 0.5;
        tipY = cCy - imp.y + bldg.swayVelY * 0.5;
      }

      const tLen = Math.hypot(tipX, tipY);
      if (tLen > 0.1) {
        tipX /= tLen;
        tipY /= tLen;
      } else {
        const ang = (bldg.id * 1.7 + ci * 2.3) % (Math.PI * 2);
        tipX = Math.cos(ang);
        tipY = Math.sin(ang);
      }

      if (comp.length >= 3) {
        this._spawnFallingChunk(bldg, comp, tipX, tipY);
      } else {
        for (let i = 0; i < comp.length; i++) {
          this.destroyBlock(
            comp[i],
            tipX * 2.2 + (Math.random() - 0.5) * 1.5,
            tipY * 2.2 + (Math.random() - 0.5) * 1.5,
            -0.6,
            false,
            true
          );
        }
      }
    }
  }

  _updateFallingChunks(dt, camera = null) {
    const chunks = this.fallingChunks;

    // Precompute rotated center-of-mass world positions for accurate chunk-to-chunk collisions
    for (let i = 0; i < chunks.length; i++) {
      const ch = chunks[i];
      fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, _chunkMat);
      ch._comX = ch.x + _chunkMat[0] * (ch.comLx || 0) + _chunkMat[1] * (ch.comLy || 0) + _chunkMat[2] * (ch.comLz || 1);
      ch._comY = ch.y + _chunkMat[3] * (ch.comLx || 0) + _chunkMat[4] * (ch.comLy || 0) + _chunkMat[5] * (ch.comLz || 1);
      ch._comZ = ch.z + _chunkMat[6] * (ch.comLx || 0) + _chunkMat[7] * (ch.comLy || 0) + _chunkMat[8] * (ch.comLz || 1);
    }

    // 0. Realistic damped FallingChunk <-> FallingChunk collisions (breaks resting chunks when another part hits them!)
    for (let i = 0; i < chunks.length; i++) {
      const a = chunks[i];
      if (a.aliveCount <= 0) continue;
      for (let j = i + 1; j < chunks.length; j++) {
        const b = chunks[j];
        if (b.aliveCount <= 0) continue;
        if (a.resting && b.resting) continue;

        const dx = b._comX - a._comX;
        const dy = b._comY - a._comY;
        const dz = b._comZ - a._comZ;
        const rSum = ((a.colR || 2.2) + (b.colR || 2.2)) * 0.84;
        const dSq = dx * dx + dy * dy + dz * dz;
        if (dSq < rSum * rSum && dSq > 0.01) {
          const dist = Math.sqrt(dSq);
          const nx = dx / dist, ny = dy / dist;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const rvz = b.vz - a.vz;
          const relSpd = Math.hypot(rvx, rvy, rvz);
          const midX = (a._comX + b._comX) * 0.5;
          const midY = (a._comY + b._comY) * 0.5;
          const midZ = (a._comZ + b._comZ) * 0.5;

          // If a moving chunk slams into a resting chunk (or hard mid-air impact), fracture the contact zone!
          if ((a.resting || b.resting) && relSpd > 2.4) {
            const hitR = clamp(1.4 + relSpd * 0.22, 1.8, 3.8);
            if (a.resting) {
              this.damageChunkAt(a, midX, midY, midZ, hitR, b.vx * 0.45, b.vy * 0.45, 2.0, false);
            }
            if (b.resting) {
              this.damageChunkAt(b, midX, midY, midZ, hitR, a.vx * 0.45, a.vy * 0.45, 2.0, false);
            }
            if (this.audio && Math.random() < 0.65) this.audio.playCollapse(clamp(relSpd / 10, 0.4, 1.2));
          } else if (relSpd > 5.5) {
            this.damageChunkAt(a, midX, midY, midZ, 1.8, -nx * 2.2, -ny * 2.2, 1.5, false);
            this.damageChunkAt(b, midX, midY, midZ, 1.8, nx * 2.2, ny * 2.2, 1.5, false);
          }

          const push = Math.min(0.14, (rSum - dist) * 0.18);
          if (!a.resting) { a.x -= nx * push; a.y -= ny * push; }
          if (!b.resting) { b.x += nx * push; b.y += ny * push; }

          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = Math.min(3.0, -(1 + 0.22) * vn * 0.5);
            if (!a.resting) {
              a.vx = clamp(a.vx - nx * imp, -7.5, 7.5);
              a.vy = clamp(a.vy - ny * imp, -7.5, 7.5);
            }
            if (!b.resting) {
              b.vx = clamp(b.vx + nx * imp, -7.5, 7.5);
              b.vy = clamp(b.vy + ny * imp, -7.5, 7.5);
            }
          }
          a.impacted = true;
          b.impacted = true;
          if (Math.random() < 0.28) {
            this.spawnDust(midX, midY, midZ, (Math.random() - 0.5) * 1.8, (Math.random() - 0.5) * 1.8, 0.9, 0.5, 1.25);
          }
        }
      }
    }

    for (let i = chunks.length - 1; i >= 0; i--) {
      const ch = chunks[i];
      ch.age += dt;

      if (ch.aliveCount <= 0 || ch.z < -20) {
        chunks.splice(i, 1);
        continue;
      }

      // Soft-landed chunks settle onto the street and slowly crumble bottom-up into 3D rubble piles
      // (and still shatter faster if another falling chunk, debris, or weapon slams into them!)
      if (ch.resting) {
        ch.crumbleAccum = (ch.crumbleAccum || 0) + dt;
        const interval = ch.aliveCount > 24 ? 0.065 : 0.11;
        if (ch.crumbleAccum >= interval) {
          ch.crumbleAccum = 0;
          fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, _chunkMat);
          const m0 = _chunkMat[0], m1 = _chunkMat[1], m2 = _chunkMat[2];
          const m3 = _chunkMat[3], m4 = _chunkMat[4], m5 = _chunkMat[5];
          const m6 = _chunkMat[6], m7 = _chunkMat[7], m8 = _chunkMat[8];

          // Pop 1–2 of the lowest surviving blocks each tick so the resting chunk gently crumbles into a 3D mound!
          const toPop = ch.aliveCount > 28 ? 2 : 1;
          for (let p = 0; p < toPop && ch.aliveCount > 0; p++) {
            let bestBlock = null;
            let bestZ = Infinity;
            let bestWx = ch.x, bestWy = ch.y, bestWz = 0.3;
            for (let k = 0; k < ch.blocks.length; k++) {
              const cb = ch.blocks[k];
              if (!cb.alive) continue;
              const wz = ch.z + m6 * cb.lx + m7 * cb.ly + m8 * cb.lz;
              if (wz < bestZ) {
                bestZ = wz;
                bestBlock = cb;
                bestWx = ch.x + m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
                bestWy = ch.y + m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
                bestWz = wz;
              }
            }
            if (!bestBlock) break;
            bestBlock.alive = false;
            ch.aliveCount--;
            if (ch.aliveSet) ch.aliveSet.delete(packGridKey(bestBlock.gx, bestBlock.gy, bestBlock.gz));
            this.spawnDebris({
              x: bestWx,
              y: bestWy,
              z: Math.max(0.28, bestWz),
              w: bestBlock.w * 0.86,
              d: bestBlock.d * 0.86,
              h: bestBlock.h * 0.84,
              vx: (Math.random() - 0.5) * 2.2,
              vy: (Math.random() - 0.5) * 2.2,
              vz: 0.55 + Math.random() * 0.9,
              rx: (Math.random() - 0.5) * 0.4,
              ry: (Math.random() - 0.5) * 0.4,
              rz: (Math.random() - 0.5) * 0.4,
              vrx: (Math.random() - 0.5) * 3.0,
              vry: (Math.random() - 0.5) * 3.0,
              vrz: (Math.random() - 0.5) * 2.5,
              material: bestBlock.material,
              scorch: bestBlock.scorch,
              frozen: bestBlock.frozen || 0,
              burn: 0,
              heavy: false,
              sourceBuilding: ch.buildingId,
            });
            if (Math.random() < 0.45) {
              this.spawnDust(bestWx, bestWy, Math.max(0.22, bestWz), (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 1.4, 0.55, 0.44, 1.1);
            }
          }
          // Let remaining upper mass settle gently downward as its bottom cubes crumble away
          ch.z = Math.max(0.26, ch.z - 0.045);
          if (this.audio && Math.random() < 0.28) this.audio.playClack(0.32);
        }
        if (ch.aliveCount <= 0) {
          chunks.splice(i, 1);
        }
        continue;
      }

      // Cryo Bomb stasis pause: chunk freezes solid in mid-air before shattering!
      if ((ch.cryoPause || 0) > 0) {
        ch.cryoPause = Math.max(0, ch.cryoPause - dt);
        continue;
      }

      // Realistic height-scaled toppling gravity: tall towers tip heavily & grandly instead of slingshotting!
      const effLen = Math.max(2.6, (ch.spanZ || 4) * 0.65);
      const maxAngVel = clamp(3.4 / Math.sqrt(effLen * 0.35), 0.92, 2.2);
      const isGravLift = (ch.gravLift || 0) > 0;
      const isTetherWhip = (ch.tetherWhip || 0) > 0;
      if (isTetherWhip) ch.tetherWhip = Math.max(0, ch.tetherWhip - dt);
      const maxHoriz = isTetherWhip ? 13.5 : 6.5;

      if (isGravLift) {
        ch.gravLift = Math.max(0, ch.gravLift - dt);
        ch.angVel = clamp(ch.angVel * Math.exp(-1.6 * dt) + 0.25 * dt, -0.8, 0.8);
        ch.angle = clamp(ch.angle + ch.angVel * dt, 0, Math.PI * 0.54);
        ch.vx *= Math.exp(-1.2 * dt);
        ch.vy *= Math.exp(-1.2 * dt);
      } else {
        ch.vz = Math.max(-34, ch.vz - GRAVITY * 0.72 * dt);
        if (ch.angle < Math.PI * 0.52) {
          const angAcc = ((GRAVITY * 0.44) / effLen) * (0.28 + Math.sin(Math.max(0.12, ch.angle)));
          ch.angVel = Math.min(isTetherWhip ? maxAngVel * 1.45 : maxAngVel, ch.angVel + angAcc * dt);
          ch.angle = Math.min(Math.PI * 0.54, ch.angle + ch.angVel * dt);
          ch.vx = clamp(ch.vx + ch.tipX * (0.55 + 1.15 * Math.sin(ch.angle)) * dt, -maxHoriz, maxHoriz);
          ch.vy = clamp(ch.vy + ch.tipY * (0.55 + 1.15 * Math.sin(ch.angle)) * dt, -maxHoriz, maxHoriz);
        } else {
          ch.angVel *= Math.exp(-5.0 * dt);
          ch.vx *= Math.exp(-3.5 * dt);
          ch.vy *= Math.exp(-3.5 * dt);
        }
      }

      const preVz = ch.vz;
      ch.x += ch.vx * dt;
      ch.y += ch.vy * dt;
      ch.z += ch.vz * dt;

      // Fast vertical slams crush through touching bottom blocks; soft pivots settle cleanly on the street!
      const pivotOnIsland = Math.abs(ch.x) <= WORLD_HALF + 1.2 && Math.abs(ch.y) <= WORLD_HALF + 1.2;
      if (pivotOnIsland && ch.z < 0.32) {
        if (preVz < -4.4) {
          ch.vz *= 0.68;
        } else {
          ch.z = 0.32;
          if (ch.vz < 0) ch.vz = 0;
        }
        ch.vx *= Math.exp(-4.2 * dt);
        ch.vy *= Math.exp(-4.2 * dt);
      }

      fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, _chunkMat);
      const m0 = _chunkMat[0], m1 = _chunkMat[1], m2 = _chunkMat[2];
      const m3 = _chunkMat[3], m4 = _chunkMat[4], m5 = _chunkMat[5];
      const m6 = _chunkMat[6], m7 = _chunkMat[7], m8 = _chunkMat[8];

      let groundImpacts = 0;
      let softGroundContacts = 0;
      let softGroundPen = 0;
      const blocks = ch.blocks;
      const spawnStride = ch.aliveCount > 45 ? 2 : 1;

      for (let k = 0; k < blocks.length; k++) {
        const cb = blocks[k];
        if (!cb.alive) continue;

        const rx = m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
        const ry = m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
        const rz = m6 * cb.lx + m7 * cb.ly + m8 * cb.lz;
        const wx = ch.x + rx;
        const wy = ch.y + ry;
        const wz = ch.z + rz;

        const onIsland = Math.abs(wx) <= WORLD_HALF + 1.2 && Math.abs(wy) <= WORLD_HALF + 1.2;

        // Block linear velocity = v + omega x r (use pre-clamp preVz so fast ground hits register immediately!)
        const bvx = clamp(ch.vx + ch.axisY * ch.angVel * rz, -12, 12);
        const bvy = clamp(ch.vy - ch.axisX * ch.angVel * rz, -12, 12);
        const rawBvz = preVz + (ch.axisX * ry - ch.axisY * rx) * ch.angVel;
        const bvz = clamp(rawBvz, -24, 6);
        const downSpeed = Math.max(0, -rawBvz);

        // 1. Ground contact:
        //    - FAST impact (downSpeed >= 4.4): crush touching bottom blocks progressively into debris!
        //    - SOFT landing (downSpeed < 4.4): keep the block INTACT so the chunk lays on the street until hit!
        const crushReach = downSpeed >= 4.4 ? clamp((downSpeed - 4.0) * 0.14, 0.22, 1.15) : 0.04;
        if (onIsland && wz <= cb.h * (0.5 + crushReach)) {
          if (downSpeed >= 4.4) {
            cb.alive = false;
            ch.aliveCount--;
            ch.impacted = true;
            if (ch.aliveSet) ch.aliveSet.delete(packGridKey(cb.gx, cb.gy, cb.gz));
            groundImpacts++;

            const spread = 1.8 + Math.min(2.6, downSpeed * 0.16);
            if (cb.exterior || k % spawnStride === 0) {
              this.spawnDebris({
                x: wx,
                y: wy,
                z: Math.max(0.22, wz),
                w: cb.w * 0.84,
                d: cb.d * 0.84,
                h: cb.h * 0.8,
                vx: clamp(bvx * 0.28, -5.8, 5.8) + (Math.random() - 0.5) * spread,
                vy: clamp(bvy * 0.28, -5.8, 5.8) + (Math.random() - 0.5) * spread,
                vz: clamp(Math.abs(bvz) * 0.14 + 0.65 + Math.random() * 0.9, 0.7, 3.8),
                rx: (Math.random() - 0.5) * 0.5,
                ry: (Math.random() - 0.5) * 0.5,
                rz: (Math.random() - 0.5) * 0.5,
                vrx: (Math.random() - 0.5) * 4.2,
                vry: (Math.random() - 0.5) * 4.2,
                vrz: (Math.random() - 0.5) * 3.5,
                material: cb.material,
                scorch: cb.scorch,
                frozen: cb.frozen || 0,
                burn: 0,
                heavy: true,
                sourceBuilding: ch.buildingId,
              });
            }

            if (groundImpacts <= 5 || Math.random() < 0.35) {
              const side = Math.random() < 0.5 ? 1 : -1;
              this.spawnDust(
                wx + (Math.random() - 0.5) * 0.4,
                wy + (Math.random() - 0.5) * 0.4,
                0.24,
                ch.tipX * (1.4 + Math.random() * 2.0) + (-ch.tipY * side) * (1.0 + Math.random() * 1.6),
                ch.tipY * (1.4 + Math.random() * 2.0) + (ch.tipX * side) * (1.0 + Math.random() * 1.6),
                0.65 + Math.random() * 1.25,
                0.56 + Math.random() * 0.52,
                1.65 + Math.random() * 0.95
              );
            }
            continue;
          } else {
            softGroundContacts++;
            const pen = cb.h * 0.5 - wz;
            if (pen > softGroundPen) softGroundPen = pen;
          }
        }

        // 2. Domino collision with ANY standing building (including own lower stump after detach / Gravity Bomb drop!)
        if (wz > 0.42 && ch.age > 0.1) {
          const hit = this.hitTestPoint(wx, wy, wz, true);
          if (hit && typeof hit === 'object' && hit.alive && (hit.buildingId !== ch.buildingId || ch.age > 0.38)) {
            ch.impacted = true;
            const impactSpd = Math.hypot(bvx, bvy, rawBvz);
            const smashDmg = 185 + impactSpd * 24 + Math.min(240, ch.aliveCount * 4.5);
            hit.hp -= smashDmg;
            hit.scorch = clamp(hit.scorch + 0.24, 0, 1);
            const tb = this.city.buildings.get(hit.buildingId);
            if (tb) {
              tb.swayVelX += (ch.tipX * 0.9 + bvx * 0.08);
              tb.swayVelY += (ch.tipY * 0.9 + bvy * 0.08);
              tb.lastImpact = { x: wx, y: wy, z: wz };
              tb.dirty = true;
            }
            if (hit.hp <= 0) {
              this.destroyBlock(
                hit,
                clamp(bvx * 0.38, -7.0, 7.0) + (Math.random() - 0.5) * 2.4,
                clamp(bvy * 0.38, -7.0, 7.0) + (Math.random() - 0.5) * 2.4,
                clamp(0.8 + impactSpd * 0.08, 0.8, 3.6),
                impactSpd > 10,
                true
              );
            }
            // High-speed fall (e.g. Gravity Bomb slam) also crushes the block directly underneath the struck roof block!
            if (impactSpd > 10.5 && hit.gz > 0) {
              const under = this.blockGrid.get(packGridKey(hit.gx, hit.gy, hit.gz - 1));
              if (under && under.alive && (under.buildingId !== ch.buildingId || ch.age > 0.38)) {
                under.hp -= smashDmg * 0.55;
                under.scorch = clamp(under.scorch + 0.16, 0, 1);
                if (under.hp <= 0) {
                  this.destroyBlock(under, clamp(bvx * 0.28, -5.5, 5.5), clamp(bvy * 0.28, -5.5, 5.5), 0.7, false, true);
                }
              }
            }
            cb.alive = false;
            ch.aliveCount--;
            if (ch.aliveSet) ch.aliveSet.delete(packGridKey(cb.gx, cb.gy, cb.gz));
            ch.angVel *= 0.94;
            if (ch.vz < -2.0) ch.vz *= 0.96;
            if (cb.exterior || k % spawnStride === 0) {
              this.spawnDebris({
                x: wx, y: wy, z: wz,
                w: cb.w * 0.84, d: cb.d * 0.84, h: cb.h * 0.82,
                vx: clamp(bvx * 0.3, -6.5, 6.5) + (Math.random() - 0.5) * 2.4,
                vy: clamp(bvy * 0.3, -6.5, 6.5) + (Math.random() - 0.5) * 2.4,
                vz: clamp(1.0 + impactSpd * 0.09, 1.0, 3.8),
                rx: 0, ry: 0, rz: 0,
                vrx: (Math.random() - 0.5) * 4.5, vry: (Math.random() - 0.5) * 4.5, vrz: (Math.random() - 0.5) * 3.8,
                material: cb.material, scorch: cb.scorch, frozen: cb.frozen || 0, burn: 0, heavy: true, sourceBuilding: ch.buildingId,
              });
            }
            if (Math.random() < 0.45) {
              this.spawnDust(
                wx, wy, wz,
                (Math.random() - 0.5) * 2.4, (Math.random() - 0.5) * 2.4, 0.9 + Math.random() * 1.1,
                0.56 + Math.random() * 0.38, 1.35
              );
            }
            if (impactSpd > 8.5 && Math.random() < 0.22) {
              this.spawnSparks(wx, wy, wz, 3, 7.5);
              if (this.audio) this.audio.playCollapse(clamp(impactSpd / 16, 0.4, 1.3));
              if (camera) camera.addShake(clamp(impactSpd * 0.08, 0.5, 2.2));
            }
          }
        }
      }

      if (!isGravLift && preVz <= 0.35 && softGroundContacts > 0 && groundImpacts === 0) {
        if (softGroundPen > 0) ch.z += Math.min(softGroundPen, 0.65);
        if (ch.vz < 0) ch.vz = 0;
        ch.vx *= Math.exp(-6.5 * dt);
        ch.vy *= Math.exp(-6.5 * dt);
        ch.angVel *= Math.exp(-6.0 * dt);
        if (Math.abs(ch.vz) < 0.5 && Math.hypot(ch.vx, ch.vy) < 0.7 && Math.abs(ch.angVel) < 0.28 && ch.age > 0.22) {
          ch.resting = true;
          ch.crumbleAccum = 0;
          ch.vx = 0;
          ch.vy = 0;
          ch.vz = 0;
          ch.angVel = 0;
        }
      }

      if (groundImpacts > 0) {
        // Crushed bottom blocks absorb impact energy smoothly so fast falls pancake progressively!
        if (ch.vz < -2.0) {
          ch.vz *= Math.max(0.55, 1 - groundImpacts * 0.045);
        }
        if (groundImpacts >= 3) {
          this.shockwaves.push({
            x: ch._comX ?? ch.x,
            y: ch._comY ?? ch.y,
            z: 0.08,
            r: 0.4,
            maxR: clamp(2.8 + groundImpacts * 0.45, 3.2, 8.5),
            speed: 14.5,
            alpha: 0.72,
            color: 'ink',
            width: 1.5,
          });
          this.spawnSparks(ch._comX ?? ch.x, ch._comY ?? ch.y, 0.35, Math.min(6, groundImpacts), 6.2);
          if (camera) camera.addShake(clamp(groundImpacts * 0.35, 0.8, 2.6));
        }
        if (this.audio && Math.random() < 0.55) {
          this.audio.playCollapse(clamp(groundImpacts / 8, 0.45, 1.35));
        }
      }

      // Billowing dust veil trailing behind the falling skyscraper!
      ch.dustAccum += dt;
      if (ch.aliveCount > 0 && ch.dustAccum >= 0.065) {
        ch.dustAccum = 0;
        for (let tries = 0; tries < 4; tries++) {
          const cb = blocks[Math.floor(Math.random() * blocks.length)];
          if (!cb.alive || !cb.exterior) continue;
          const wx = ch.x + m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
          const wy = ch.y + m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
          const wz = ch.z + m6 * cb.lx + m7 * cb.ly + m8 * cb.lz;
          this.spawnDust(
            wx, wy, wz,
            (Math.random() - 0.5) * 1.4 - ch.tipX * 0.5,
            (Math.random() - 0.5) * 1.4 - ch.tipY * 0.5,
            0.5 + Math.random() * 0.85,
            0.46 + Math.random() * 0.38,
            1.25 + Math.random() * 0.65
          );
          break;
        }
      }

      if (ch.aliveCount <= 0 || ch.age > 12.0 || ch.z < -20) {
        chunks.splice(i, 1);
      }
    }
  }

  _resolveBrokenPartCollisions() {
    const debris = this.debris;
    const rubble = this.rubble;
    const cellSize = 1.3;
    const invCell = 1 / cellSize;

    // 1. Populate spatial hash for active debris
    this._clearSpatialGrid(this._debrisGrid);
    for (let i = 0; i < debris.length; i++) {
      const d = debris[i];
      this._insertSpatial2D(this._debrisGrid, Math.floor(d.x * invCell), Math.floor(d.y * invCell), i);
    }

    // 2. Debris <-> Debris 3D collision & damped bounce (capped separation so piles never explode!)
    for (let i = 0; i < debris.length; i++) {
      const a = debris[i];
      const cx = Math.floor(a.x * invCell);
      const cy = Math.floor(a.y * invCell);

      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          const bucket = this._debrisGrid.get(packCell2D(cx + ox, cy + oy));
          if (!bucket) continue;

          for (let bi = 0; bi < bucket.length; bi++) {
            const j = bucket[bi];
            if (j <= i) continue;
            const b = debris[j];

            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const dz = b.z - a.z;
            const minDist = a.rad + b.rad;
            const distSq = dx * dx + dy * dy + dz * dz;
            if (distSq >= minDist * minDist || distSq < 1e-6) continue;

            const dist = Math.sqrt(distSq);
            const nx = dx / dist;
            const ny = dy / dist;
            const nz = dz / dist;
            const overlap = Math.min(minDist - dist, 0.22) * 0.55;

            const invMa = 1 / a.mass;
            const invMb = 1 / b.mass;
            const invSum = invMa + invMb;

            // Gently separate overlapping chunks
            const sepA = overlap * (invMa / invSum);
            const sepB = overlap * (invMb / invSum);
            a.x -= nx * sepA;
            a.y -= ny * sepA;
            a.z = Math.max(a.h * 0.32, a.z - nz * sepA);
            b.x += nx * sepB;
            b.y += ny * sepB;
            b.z = Math.max(b.h * 0.32, b.z + nz * sepB);

            // Relative velocity along contact normal
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const rvz = b.vz - a.vz;
            const vn = rvx * nx + rvy * ny + rvz * nz;

            if (vn < 0) {
              const restitution = 0.24;
              const jImp = Math.min(8.0, (-(1 + restitution) * vn) / invSum);
              const jx = nx * jImp;
              const jy = ny * jImp;
              const jz = nz * jImp;

              a.vx = clamp(a.vx - jx * invMa, -15, 15);
              a.vy = clamp(a.vy - jy * invMa, -15, 15);
              a.vz = clamp(a.vz - jz * invMa, -18, 11);
              b.vx = clamp(b.vx + jx * invMb, -15, 15);
              b.vy = clamp(b.vy + jy * invMb, -15, 15);
              b.vz = clamp(b.vz + jz * invMb, -18, 11);

              // Tangential friction + spin transfer for heavy concrete clatter
              const tx = rvx - vn * nx;
              const ty = rvy - vn * ny;
              const tz = rvz - vn * nz;
              const fric = 0.14 / invSum;
              a.vx += tx * fric * invMa;
              a.vy += ty * fric * invMa;
              a.vz += tz * fric * invMa;
              b.vx -= tx * fric * invMb;
              b.vy -= ty * fric * invMb;
              b.vz -= tz * fric * invMb;

              const spinKick = clamp(-vn * 0.32, 0, 2.4);
              a.vrx += (ny * tz - nz * ty) * 0.2 + (Math.random() - 0.5) * spinKick;
              a.vry += (nz * tx - nx * tz) * 0.2 + (Math.random() - 0.5) * spinKick;
              b.vrx -= (ny * tz - nz * ty) * 0.2 + (Math.random() - 0.5) * spinKick;
              b.vry -= (nz * tx - nx * tz) * 0.2 + (Math.random() - 0.5) * spinKick;

              if (-vn > 4.4 && Math.random() < 0.35) {
                this.spawnDust(
                  (a.x + b.x) * 0.5,
                  (a.y + b.y) * 0.5,
                  (a.z + b.z) * 0.5,
                  (a.vx + b.vx) * 0.16 + (Math.random() - 0.5) * 1.2,
                  (a.vy + b.vy) * 0.16 + (Math.random() - 0.5) * 1.2,
                  0.55 + Math.random() * 0.7,
                  0.34 + Math.random() * 0.24,
                  0.95
                );
              }
            }
          }
        }
      }
    }

    // 3. Populate spatial hash for settled rubble -> Debris <-> Rubble collision & 3D stacking!
    if (rubble.length === 0) return;
    this._clearSpatialGrid(this._rubbleGrid);
    for (let i = 0; i < rubble.length; i++) {
      const r = rubble[i];
      if (r.scale < 0.35) continue;
      this._insertSpatial2D(this._rubbleGrid, Math.floor(r.x * invCell), Math.floor(r.y * invCell), i);
    }

    for (let i = debris.length - 1; i >= 0; i--) {
      const d = debris[i];
      if (d.z > MAX_PILE_Z + 2.0) continue;
      const cx = Math.floor(d.x * invCell);
      const cy = Math.floor(d.y * invCell);
      let settled = false;

      for (let ox = -1; ox <= 1 && !settled; ox++) {
        for (let oy = -1; oy <= 1 && !settled; oy++) {
          const bucket = this._rubbleGrid.get(packCell2D(cx + ox, cy + oy));
          if (!bucket) continue;

          for (let bi = 0; bi < bucket.length; bi++) {
            const r = rubble[bucket[bi]];
            if (!r) continue;
            const dx = d.x - r.x;
            const dy = d.y - r.y;
            const rSum = d.rad + r.rad * r.scale;
            const xySq = dx * dx + dy * dy;
            if (xySq >= rSum * rSum) continue;

            const rTop = r.z + r.h * r.scale;
            const dBot = d.z - d.h * 0.44;
            if (dBot > rTop || d.z + d.h * 0.44 < r.z) continue;

            // Top impact onto 3D cube mound!
            if (d.vz <= 0 && d.z >= rTop - 0.2) {
              const impactVel = Math.abs(d.vz);
              const xyDist = Math.sqrt(xySq) || 0.01;
              const offFrac = xyDist / Math.max(0.1, rSum);

              // Landed perched on a steep corner -> tumble/roll down the side of the 3D pile!
              if (offFrac > 0.64 && rTop > 0.4) {
                d.z = rTop + d.h * 0.44;
                d.vz = Math.max(0.85, impactVel * 0.24);
                d.vx = d.vx * 0.55 + (dx / xyDist) * (2.1 + Math.random() * 0.7);
                d.vy = d.vy * 0.55 + (dy / xyDist) * (2.1 + Math.random() * 0.7);
                d.vrx += (Math.random() - 0.5) * 3.2;
                d.vry += (Math.random() - 0.5) * 3.2;
              } else if (impactVel > 3.1 && d.bounces < 2) {
                d.z = rTop + d.h * 0.44;
                d.vz = impactVel * 0.26;
                // Deflect slightly off-center so piles form natural 3D pyramids
                d.vx = d.vx * 0.56 + (dx / xyDist) * 1.35;
                d.vy = d.vy * 0.56 + (dy / xyDist) * 1.35;
                d.vrx *= 0.6;
                d.vry *= 0.6;
                d.bounces++;
                if (this.audio && impactVel > 4.0 && Math.random() < 0.35) {
                  this.audio.playClack(clamp(impactVel / 12, 0.2, 0.9));
                }
                if (r.z < 0.05) {
                  r.x -= (dx / xyDist) * 0.06;
                  r.y -= (dy / xyDist) * 0.06;
                }
                if (Math.random() < 0.45) {
                  this.spawnDust(
                    d.x, d.y, rTop + 0.1,
                    (dx / xyDist) * 1.5 + (Math.random() - 0.5) * 1.2,
                    (dy / xyDist) * 1.5 + (Math.random() - 0.5) * 1.2,
                    0.55 + Math.random() * 0.7,
                    0.38 + Math.random() * 0.26,
                    1.05
                  );
                }
              } else {
                this._pushRubble(d, Math.min(MAX_PILE_Z, rTop));
                debris.splice(i, 1);
                settled = true;
                break;
              }
            } else {
              // Side collision against rubble chunk -> push out & deflect
              const xyDist = Math.sqrt(xySq) || 0.01;
              const nx = dx / xyDist;
              const ny = dy / xyDist;
              const push = rSum - xyDist;
              d.x += nx * push * 0.85;
              d.y += ny * push * 0.85;
              const vn = d.vx * nx + d.vy * ny;
              if (vn < 0) {
                d.vx -= 1.35 * vn * nx;
                d.vy -= 1.35 * vn * ny;
                if (r.z < 0.05) {
                  r.x -= nx * Math.min(0.14, -vn * 0.02);
                  r.y -= ny * Math.min(0.14, -vn * 0.02);
                }
              }
            }
          }
        }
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
        if ((b.frozen || 0) > 0) {
          b.frozen = Math.max(0, b.frozen - dt * 0.025);
        }

        if (b.collapsing) {
          anyBuildingActive = true;
          b.sagVz -= GRAVITY * 0.56 * dt;
          b.sagZ += b.sagVz * dt;
          const leanRate = clamp(b.gz * 0.09, 0, 1.35);
          b.sagX += b.collapseTipX * leanRate * dt;
          b.sagY += b.collapseTipY * leanRate * dt;
          b.collapseTimer -= dt;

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

    // 1b. Update whole cohesive falling building sections
    if (this.fallingChunks.length > 0) {
      this._updateFallingChunks(dt, camera);
    }

    // 2. Integrate 3D tumbling debris & standing-building wall collisions
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      if ((d.cryoPause || 0) > 0) {
        d.cryoPause = Math.max(0, d.cryoPause - dt);
        continue;
      }
      d.age += dt;
      if ((d.gravLift || 0) > 0) {
        d.gravLift = Math.max(0, d.gravLift - dt);
        d.vx *= Math.exp(-1.4 * dt);
        d.vy *= Math.exp(-1.4 * dt);
      } else {
        d.vz -= GRAVITY * dt;
      }
      const prevX = d.x;
      const prevY = d.y;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      d.rx += d.vrx * dt;
      d.ry += d.vry * dt;
      d.rz += d.vrz * dt;

      const speedSq = d.vx * d.vx + d.vy * d.vy + d.vz * d.vz;
      if (speedSq > 4.0 && d.z > 0.28) {
        const isShrap = !!d.shrapnel && speedSq > 48;
        const shouldDamage = isShrap || (d.heavy && speedSq > 22) || speedSq > 140;
        const hit = this.hitTestPoint(d.x, d.y, d.z, shouldDamage);
        if (hit) {
          const hitBldgId = typeof hit === 'object' ? (hit.buildingId ?? hit.id) : -1;
          if (hitBldgId !== d.sourceBuilding || d.age > 0.18) {
            let punchedThrough = false;
            if (shouldDamage && typeof hit === 'object' && hit.alive && !hit.collapsing) {
              const spd = Math.sqrt(speedSq);
              const impactDmg = spd * (isShrap ? 16.5 : 5.5);
              hit.hp -= impactDmg;
              hit.scorch = clamp(hit.scorch + (isShrap ? 0.35 : 0.14), 0, 1);
              const tb = this.city.buildings.get(hit.buildingId);
              if (tb) {
                tb.swayVelX += d.vx * (isShrap ? 0.045 : 0.015);
                tb.swayVelY += d.vy * (isShrap ? 0.045 : 0.015);
              }
              if (hit.hp <= 0) {
                this.destroyBlock(hit, d.vx * (isShrap ? 0.55 : 0.72), d.vy * (isShrap ? 0.55 : 0.72), 1.4, isShrap);
                if (tb) {
                  tb.lastImpact = { x: d.x, y: d.y, z: d.z };
                  tb.dirty = true;
                }
                if (isShrap) {
                  punchedThrough = true;
                  d.vx *= 0.72;
                  d.vy *= 0.72;
                  d.vz *= 0.72;
                  if (Math.random() < 0.45) this.spawnSparks(d.x, d.y, d.z, 3, 9.0);
                }
              } else if (!isShrap) {
                d.heavy = false;
              }
            }
            if (!punchedThrough) {
              // Bounce cleanly off standing facade instead of passing through
              d.x = prevX;
              d.y = prevY;
              d.vx *= -0.42;
              d.vy *= -0.42;
              d.vz *= 0.45;
              d.shrapnel = false;
            }
            d.vrx += (Math.random() - 0.5) * 3.0;
            d.vry += (Math.random() - 0.5) * 3.0;
            if (this.audio && speedSq > 16 && Math.random() < 0.35) {
              this.audio.playClack(clamp(Math.sqrt(speedSq) / 14, 0.2, 1));
            }
            if (speedSq > 20 && Math.random() < 0.45) {
              this.spawnDust(d.x, d.y, d.z, d.vx * 0.3, d.vy * 0.3, 0.7, 0.38, 0.95);
            }
          }
        } else if ((isShrap || speedSq > 32) && this.fallingChunks.length > 0) {
          // Fast debris / shrapnel hitting a resting chunk on the ground breaks the struck corner!
          for (let ci = this.fallingChunks.length - 1; ci >= 0; ci--) {
            const ch = this.fallingChunks[ci];
            if (!ch.resting || ch.aliveCount <= 0) continue;
            const cr = (ch.colR || 2.2) + 0.6;
            const cdx = d.x - (ch._comX ?? ch.x);
            const cdy = d.y - (ch._comY ?? ch.y);
            const cdz = d.z - (ch._comZ ?? ch.z);
            if (cdx * cdx + cdy * cdy + cdz * cdz < cr * cr) {
              const hitRad = isShrap ? 2.4 : 1.45;
              const broke = this.damageChunkAt(ch, d.x, d.y, d.z, hitRad, d.vx * 0.4, d.vy * 0.4, 2.2, false);
              if (broke > 0) {
                d.vx *= 0.5;
                d.vy *= 0.5;
                d.vz = Math.abs(d.vz) * 0.35 + 1.2;
                d.shrapnel = false;
                if (ch.aliveCount <= 0) this.fallingChunks.splice(ci, 1);
                break;
              }
            }
          }
        }
      }

      const floorZ = d.h * 0.35;
      const onIsland = Math.abs(d.x) <= WORLD_HALF + 1.2 && Math.abs(d.y) <= WORLD_HALF + 1.2;
      if (onIsland && d.z <= floorZ) {
        d.z = floorZ;
        const impactVel = Math.abs(d.vz);
        if (impactVel > 3.2 && d.bounces < 2) {
          d.vz = impactVel * 0.28;
          d.vx *= 0.58;
          d.vy *= 0.58;
          d.vrx *= 0.58;
          d.vry *= 0.58;
          d.vrz *= 0.58;
          d.bounces++;
          if (this.audio && impactVel > 4.2 && Math.random() < 0.4) {
            this.audio.playClack(clamp(impactVel / 12, 0.25, 1));
          }
          if (impactVel > 4.8 && Math.random() < 0.42) {
            this.spawnDust(
              d.x, d.y, 0.18,
              d.vx * 0.35 + (Math.random() - 0.5) * 1.8,
              d.vy * 0.35 + (Math.random() - 0.5) * 1.8,
              0.45 + Math.random() * 0.7,
              0.38 + Math.random() * 0.3,
              1.1
            );
          }
        } else {
          this._pushRubble(d, 0);
          this.debris.splice(i, 1);
          continue;
        }
      }

      if (d.age > 7.5 || d.z < -18 || Math.abs(d.x) > WORLD_HALF + 18 || Math.abs(d.y) > WORLD_HALF + 18) {
        this.debris.splice(i, 1);
      }
    }

    // 2b. Fast O(N) spatial-hashed collisions between broken parts (Debris <-> Debris & Debris <-> Rubble piles!)
    if (this.debris.length > 0) {
      this._resolveBrokenPartCollisions();
    }

    // 2c. Process explosive Fuel Depot & Power Substation chain reactions!
    for (let i = this.volatileQueue.length - 1; i >= 0; i--) {
      const v = this.volatileQueue[i];
      v.delay -= dt;
      if (v.delay <= 0) {
        this.volatileQueue.splice(i, 1);
        if (v.kind === 'fuel') {
          this.explode(v.x, v.y, v.z, 5.4, 480, {
            ignite: true,
            ejectSpeed: 12.5,
            shockScale: 1.85,
            shockWidth: 2.8,
          });
          this.pushEvent('FUEL DEPOT CHAIN!', true);
          if (camera) camera.addShake(5.5);
        } else if (v.kind === 'power') {
          this.shockwaves.push({
            x: v.x, y: v.y, z: 0.35,
            r: 0.3, maxR: 12.0, speed: 32, alpha: 0.92, color: 'cyan', width: 2.6,
          });
          this.spawnSparks(v.x, v.y, v.z + 0.5, 14, 11.0);
          // Arc high-voltage lightning bolts to up to 4 neighboring LIVE buildings within 15 units!
          const targets = [];
          forEachSectorBuilding(this.city, v.x - 16, v.x + 16, v.y - 16, v.y + 16, (tb) => {
            if (tb.blueprint && tb.blueprint.kind === 'tree') return;
            const live = this.getLiveBuildingTop(tb);
            if (!live || live.alive < 2) return;
            const d = Math.hypot(live.x - v.x, live.y - v.y);
            if (d > 1.8 && d <= 15.5) targets.push({ live, d });
          });
          targets.sort((a, b) => a.d - b.d);
          const count = Math.min(4, targets.length);
          for (let ti = 0; ti < count; ti++) {
            const live = targets[ti].live;
            const tz = Math.max(0.8, live.z * 0.72);
            this.electricArcs.push({
              x0: v.x, y0: v.y, z0: v.z + 0.8,
              x1: live.x, y1: live.y, z1: tz,
              age: 0, duration: 0.38, color: 'cyan',
            });
            this.explode(live.x, live.y, tz, 2.8, 250, {
              fireball: false, color: 'cyan', ejectSpeed: 7.5, noCrater: true, silent: true,
            });
          }
          this.pushEvent('SUBSTATION ARC!', false);
          if (camera) camera.addShake(3.6);
          if (this.audio) this.audio.playRailgun();
        }
      }
    }

    for (let i = this.electricArcs.length - 1; i >= 0; i--) {
      const arc = this.electricArcs[i];
      arc.age += dt;
      if (arc.age >= arc.duration) this.electricArcs.splice(i, 1);
    }

    // 3. Shrink & fade settled 3D rubble cubes (and wake upper stacked cubes if their base fades away!)
    for (let i = this.rubble.length - 1; i >= 0; i--) {
      const r = this.rubble[i];
      r.age += dt;
      const fadeDur = 2.8;
      if (r.age >= r.lifetime) {
        const goneX = r.x, goneY = r.y, goneZ = r.z, goneR = r.rad * 1.35;
        this.rubble.splice(i, 1);
        for (let j = this.rubble.length - 1; j >= 0; j--) {
          const upper = this.rubble[j];
          if (upper.z > goneZ + 0.25 && Math.hypot(upper.x - goneX, upper.y - goneY) < goneR + upper.rad) {
            this.spawnDebris({
              x: upper.x, y: upper.y, z: upper.z + upper.h * 0.45,
              w: upper.w, d: upper.d, h: upper.h,
              vx: (Math.random() - 0.5) * 0.8, vy: (Math.random() - 0.5) * 0.8, vz: -0.4,
              rx: 0, ry: 0, rz: upper.yaw || 0,
              vrx: (Math.random() - 0.5) * 2.2, vry: (Math.random() - 0.5) * 2.2, vrz: 0,
              material: upper.material, scorch: upper.scorch, burn: 0, heavy: false, sourceBuilding: -1,
            });
            this.rubble.splice(j, 1);
            if (j < i) i--;
          }
        }
      } else if (r.age > r.lifetime - fadeDur) {
        const u = clamp((r.age - (r.lifetime - fadeDur)) / fadeDur, 0, 1);
        r.scale = Math.max(0.02, 1 - u * u);
        r.alpha = Math.max(0, 1 - u);
      }
    }

    // 3b. Gravity support check for elevated 3D rubble cubes (guarantees ZERO floating rubble after Gravity Bomb, blasts, or fading!)
    this._rubbleSupportAccum = (this._rubbleSupportAccum || 0) + dt;
    if (this._rubbleSupportAccum >= 0.14 && this.rubble.length > 0) {
      this._rubbleSupportAccum = 0;
      const invCell = 1 / 1.3;
      this._clearSpatialGrid(this._rubbleGrid);
      for (let i = 0; i < this.rubble.length; i++) {
        const r = this.rubble[i];
        this._insertSpatial2D(this._rubbleGrid, Math.floor(r.x * invCell), Math.floor(r.y * invCell), i);
      }
      for (let i = this.rubble.length - 1; i >= 0; i--) {
        const r = this.rubble[i];
        if (r.z <= 0.14) continue;
        let supported = false;
        const cx = Math.floor(r.x * invCell);
        const cy = Math.floor(r.y * invCell);
        for (let ox = -1; ox <= 1 && !supported; ox++) {
          for (let oy = -1; oy <= 1 && !supported; oy++) {
            const bucket = this._rubbleGrid.get(packCell2D(cx + ox, cy + oy));
            if (!bucket) continue;
            for (let bi = 0; bi < bucket.length; bi++) {
              const j = bucket[bi];
              if (j === i) continue;
              const below = this.rubble[j];
              if (!below || below.scale < 0.35) continue;
              const bTop = below.z + below.h * below.scale;
              if (bTop >= r.z - 0.18 && below.z < r.z - 0.05) {
                const reach = (r.rad + below.rad) * 1.15;
                if (Math.hypot(r.x - below.x, r.y - below.y) < reach) {
                  supported = true;
                  break;
                }
              }
            }
          }
        }
        if (!supported) {
          this.spawnDebris({
            x: r.x, y: r.y, z: r.z + r.h * 0.45,
            w: r.w, d: r.d, h: r.h,
            vx: (Math.random() - 0.5) * 0.9, vy: (Math.random() - 0.5) * 0.9, vz: -0.9,
            rx: 0, ry: 0, rz: r.yaw || 0,
            vrx: (Math.random() - 0.5) * 2.4, vry: (Math.random() - 0.5) * 2.4, vrz: 0,
            material: r.material, scorch: r.scorch, burn: 0, heavy: false, sourceBuilding: -1,
          });
          this.rubble.splice(i, 1);
        }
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
        if (this.rubble.length > 0 && this._rubbleGrid.size > 0) {
          const rcx = Math.floor(nx / 1.3);
          const rcy = Math.floor(ny / 1.3);
          const bucket = this._rubbleGrid.get(packCell2D(rcx, rcy));
          if (bucket) {
            for (let j = 0; j < bucket.length; j++) {
              const r = this.rubble[bucket[j]];
              if (r && r.scale > 0.3 && Math.abs(r.x - nx) < 0.72 && Math.abs(r.y - ny) < 0.72) {
                blocked = true;
                break;
              }
            }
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

    // 5b. Ambient river boats cruising along waterways
    if (this.city.boats) {
      for (let i = 0; i < this.city.boats.length; i++) {
        const boat = this.city.boats[i];
        if (!boat.alive) continue;
        if (boat.launched) {
          boat.vz -= GRAVITY * dt;
          boat.x += boat.vx * dt;
          boat.y += boat.vy * dt;
          boat.z += boat.vz * dt;
          const onIsland = Math.abs(boat.x) <= WORLD_HALF + 1.0 && Math.abs(boat.y) <= WORLD_HALF + 1.0;
          if (onIsland && boat.z <= 0) {
            boat.z = 0;
            if (Math.abs(boat.vz) > 2.4) {
              boat.vz = Math.abs(boat.vz) * 0.25;
              boat.vx *= 0.45;
              boat.vy *= 0.45;
            } else {
              boat.vx *= 0.78;
              boat.vy *= 0.78;
            }
          } else if (boat.z < -18) {
            boat.alive = false;
          }
        } else {
          const step = boat.speed * dt * boat.dir;
          if (boat.axis === 'x') {
            boat.y += step;
            if (boat.y > WORLD_HALF + 0.5) boat.y = -WORLD_HALF - 0.5;
            if (boat.y < -WORLD_HALF - 0.5) boat.y = WORLD_HALF + 0.5;
          } else {
            boat.x += step;
            if (boat.x > WORLD_HALF + 0.5) boat.x = -WORLD_HALF - 0.5;
            if (boat.x < -WORLD_HALF - 0.5) boat.x = WORLD_HALF + 0.5;
          }
        }
      }
    }

    // 6. Particles (billowing dust expands outward gently then shrinks & fades cleanly!)
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'spark') {
        p.vz -= GRAVITY * 0.92 * dt;
        p.vx *= Math.exp(-1.1 * dt);
        p.vy *= Math.exp(-1.1 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0.05, p.z + p.vz * dt);
      } else if (p.kind === 'shard') {
        p.vz -= GRAVITY * 0.85 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0.05, p.z + p.vz * dt);
      } else {
        const drag = p.kind === 'dust' ? 1.45 : 1.8;
        p.vx *= Math.exp(-drag * dt);
        p.vy *= Math.exp(-drag * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0.08, p.z + p.vz * dt);
        p.vz *= Math.exp(-0.85 * dt);
        const ratio = p.life / p.maxLife;
        if (ratio > 0.55) {
          p.size += dt * (p.kind === 'dust' ? 0.52 : p.kind === 'smoke' ? 0.42 : 0.25);
        } else {
          p.size = Math.max(0.04, p.size * Math.exp(-2.1 * dt));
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

    // 8. Record sparse flat rewind snapshot ONLY when real motion or destruction is happening
    // (Fixes both idle GC lag AND prevents standing still from overwriting the 16-second rewind tape!)
    this.historyAccum += dt;
    if (this.historyAccum >= HISTORY_STEP) {
      this.historyAccum -= HISTORY_STEP;
      const changed =
        this.destroyedBlocks !== (this._lastSnapDestroyed || 0) ||
        Math.abs(this.damageValue - (this._lastSnapDamage || 0)) > 1;
      const active =
        changed ||
        anyBuildingActive ||
        this.fallingChunks.length > 0 ||
        this.debris.length > 0 ||
        this.particles.length > 0 ||
        this.shockwaves.length > 0;
      if (active) {
        this._lastSnapDestroyed = this.destroyedBlocks;
        this._lastSnapDamage = this.damageValue;
        this.captureSnapshot();
      }
    }
  }
}
