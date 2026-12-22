// Realistic Structural Destruction, Load-Bearing Collapse & 3D Rigid-Body Debris Physics
import { clamp } from './math.js';
import { MATERIALS, WORLD_HALF } from './city.js';

const GRAVITY = 24.0;
const MAX_ACTIVE_DEBRIS = 340;
const MAX_SETTLED_RUBBLE = 480;
const MAX_PARTICLES = 420;
const MAX_CRATERS = 90;

export class DestructionWorld {
  constructor(city, audio) {
    this.city = city;
    this.audio = audio;

    // Dynamic 3D tumbling debris prisms
    this.debris = [];
    // Settled static rubble piles on ground / streets
    this.rubble = [];
    // Outlined smoke, dust, fire, glass shards, sparks
    this.particles = [];
    // Shockwave expanding contour rings
    this.shockwaves = [];
    // Ground scorch/crater decals
    this.craters = [];
    // Brief full-screen flash (for heavy strikes / nuke)
    this.flash = 0;
    this.flashInvert = 0;

    // Destruction stats
    this.destroyedBlocks = 0;
    this.damageValue = 0;

    // Spatial index of alive blocks for fast impact queries
    this.blockGrid = new Map();
    this._rebuildSpatialIndex();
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

  // Apply radial explosion at (ex, ey, ez)
  explode(ex, ey, ez, radius, power, opts = {}) {
    const affectedBuildings = new Set();
    const hitBlocks = [];

    // Ground crater & scorch mark if close to ground
    if (ez < radius * 1.15 && !opts.noCrater) {
      this.craters.push({
        x: ex,
        y: ey,
        r: clamp(radius * (opts.craterScale || 0.62), 0.7, 6.5),
        alpha: 0.85,
        seed: Math.floor(Math.random() * 1e6),
      });
      if (this.craters.length > MAX_CRATERS) this.craters.shift();
    }

    // Visual shockwave ring
    this.shockwaves.push({
      x: ex,
      y: ey,
      z: Math.max(0.08, ez),
      r: 0.2,
      maxR: radius * (opts.shockScale || 1.65),
      speed: opts.shockSpeed || (14 + radius * 2.5),
      alpha: 0.92,
      color: opts.color || 'vermilion',
      width: opts.shockWidth || 2.2,
    });

    // Core blast flash particles & outlined smoke plume
    this.spawnBlastVFX(ex, ey, ez, radius, opts.fireball !== false);

    // Damage & impulse on static building blocks
    for (const b of this.city.blocks) {
      if (!b.alive) continue;
      const dx = b.x - ex;
      const dy = b.y - ey;
      const dz = b.z + b.h * 0.5 - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist > radius * 1.35) continue;

      const norm = clamp(1 - dist / (radius * 1.2), 0, 1);
      // Quadratic falloff feels punchy at core and realistic at rim
      const falloff = norm * norm;
      const dmg = power * falloff * (b.material === 'glass' ? 1.55 : 1.0);

      if (dmg > 4) {
        b.scorch = clamp(b.scorch + falloff * 0.85, 0, 1);
        b.hp -= dmg;
        if (opts.ignite && falloff > 0.25 && Math.random() < falloff * 0.6) {
          b.burn = Math.max(b.burn, 3 + Math.random() * 5);
        }
        if (b.hp <= 0) {
          const invD = dist > 0.05 ? 1 / dist : 1;
          const speed = (4.5 + falloff * (opts.ejectSpeed || 13.5)) / Math.sqrt(b.mass);
          hitBlocks.push({
            block: b,
            vx: dx * invD * speed + (Math.random() - 0.5) * 2.5,
            vy: dy * invD * speed + (Math.random() - 0.5) * 2.5,
            vz: Math.max(1.2, dz * invD * speed + 2.8 + falloff * 5.2),
            shatter: falloff > 0.55,
          });
          affectedBuildings.add(b.buildingId);
        } else {
          // Shake the building from blast overpressure
          const bldg = this.city.buildings.get(b.buildingId);
          if (bldg) {
            const invD = dist > 0.1 ? 1 / dist : 1;
            bldg.swayVelX += dx * invD * falloff * 0.45;
            bldg.swayVelY += dy * invD * falloff * 0.45;
          }
          if (b.hp < b.maxHp * 0.45) {
            affectedBuildings.add(b.buildingId);
          }
        }
      }
    }

    // Destroy blocks & spawn flying 3D debris
    for (const h of hitBlocks) {
      this.destroyBlock(h.block, h.vx, h.vy, h.vz, h.shatter);
    }

    // Impulse existing airborne debris
    for (const d of this.debris) {
      const dx = d.x - ex;
      const dy = d.y - ey;
      const dz = d.z - ez;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < radius * 1.5 && dist > 0.05) {
        const push = (1 - dist / (radius * 1.5)) * (8 + radius * 1.2);
        d.vx += (dx / dist) * push;
        d.vy += (dy / dist) * push;
        d.vz += Math.max(2, (dz / dist) * push + 3.5);
      }
    }

    // Launch nearby street cars!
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
        car.vz += 5 + f * 10;
        car.vrx = (Math.random() - 0.5) * 9;
        car.vry = (Math.random() - 0.5) * 9;
        car.vrz = (Math.random() - 0.5) * 9;
      }
    }

    // Mark affected buildings dirty for structural integrity solver
    for (const bId of affectedBuildings) {
      const bldg = this.city.buildings.get(bId);
      if (bldg) bldg.dirty = true;
    }

    // Audio
    if (this.audio && !opts.silent) {
      this.audio.playExplosion(clamp(radius / 4.2, 0.45, 2.2));
    }

    return hitBlocks.length;
  }

  destroyBlock(b, vx = 0, vy = 0, vz = 1.5, shatter = false) {
    if (!b.alive) return;
    b.alive = false;
    this.blockGrid.delete(this._gridKey(b.gx, b.gy, b.gz));
    this.destroyedBlocks++;
    this.damageValue += b.value;

    const isGlass = b.material === 'glass';
    const pieces = shatter ? (isGlass ? 3 : 2) : 1;

    for (let i = 0; i < pieces; i++) {
      const scale = pieces === 1 ? 0.78 + Math.random() * 0.2 : 0.42 + Math.random() * 0.26;
      const jitterX = (Math.random() - 0.5) * b.w * 0.45;
      const jitterY = (Math.random() - 0.5) * b.d * 0.45;
      const jitterZ = Math.random() * b.h * 0.5;

      this.spawnDebris({
        x: b.x + jitterX,
        y: b.y + jitterY,
        z: Math.max(0.15, b.z + jitterZ),
        w: b.w * scale,
        d: b.d * scale,
        h: b.h * scale * (isGlass ? 0.35 : 0.88),
        vx: vx + (Math.random() - 0.5) * 2.6,
        vy: vy + (Math.random() - 0.5) * 2.6,
        vz: vz + (Math.random() - 0.3) * 2.0,
        rx: (Math.random() - 0.5) * 0.6,
        ry: (Math.random() - 0.5) * 0.6,
        rz: (Math.random() - 0.5) * 0.6,
        vrx: (Math.random() - 0.5) * 7.5,
        vry: (Math.random() - 0.5) * 7.5,
        vrz: (Math.random() - 0.5) * 6.5,
        material: b.material,
        scorch: b.scorch,
        burn: b.burn > 0 ? b.burn * 0.6 : 0,
        heavy: !shatter && b.mass > 0.9,
        sourceBuilding: b.buildingId,
      });
    }

    // Material-specific micro-VFX
    if (isGlass) {
      if (this.audio && Math.random() < 0.32) this.audio.playGlass();
      for (let i = 0; i < 3; i++) {
        this.spawnParticle({
          kind: 'shard',
          x: b.x + (Math.random() - 0.5) * 0.7,
          y: b.y + (Math.random() - 0.5) * 0.7,
          z: b.z + Math.random() * b.h,
          vx: vx * 0.7 + (Math.random() - 0.5) * 6,
          vy: vy * 0.7 + (Math.random() - 0.5) * 6,
          vz: vz * 0.5 + 1.5 + Math.random() * 4,
          size: 0.14 + Math.random() * 0.14,
          life: 0.6 + Math.random() * 0.6,
          maxLife: 1.2,
        });
      }
    } else if (Math.random() < 0.55) {
      this.spawnParticle({
        kind: 'dust',
        x: b.x + (Math.random() - 0.5) * 0.5,
        y: b.y + (Math.random() - 0.5) * 0.5,
        z: b.z + b.h * 0.4,
        vx: vx * 0.25 + (Math.random() - 0.5) * 1.4,
        vy: vy * 0.25 + (Math.random() - 0.5) * 1.4,
        vz: 0.9 + Math.random() * 1.6,
        size: 0.38 + Math.random() * 0.42,
        life: 0.9 + Math.random() * 0.9,
        maxLife: 1.8,
      });
    }
  }

  spawnDebris(d) {
    if (this.debris.length >= MAX_ACTIVE_DEBRIS) {
      // Settle oldest low piece to make room
      const old = this.debris.shift();
      if (old && old.z < 1.2) this._pushRubble(old);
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
      w: d.w * 0.92,
      d: d.d * 0.92,
      h: Math.min(d.h * 0.58, 0.44),
      yaw: d.rz,
      material: d.material,
      scorch: clamp(d.scorch + 0.18, 0, 1),
    });
  }

  spawnParticle(p) {
    if (this.particles.length >= MAX_PARTICLES) {
      this.particles.shift();
    }
    this.particles.push(p);
  }

  spawnBlastVFX(x, y, z, radius, withFire = true) {
    const count = Math.min(28, Math.max(8, Math.round(radius * 5.5)));
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.9) * (1.8 + radius * 0.95);
      const isFire = withFire && i < count * 0.42;
      this.spawnParticle({
        kind: isFire ? 'fire' : 'smoke',
        x: x + Math.cos(ang) * radius * 0.18 * Math.random(),
        y: y + Math.sin(ang) * radius * 0.18 * Math.random(),
        z: Math.max(0.15, z + (Math.random() - 0.2) * radius * 0.35),
        vx: Math.cos(ang) * spd * (isFire ? 0.55 : 0.75),
        vy: Math.sin(ang) * spd * (isFire ? 0.55 : 0.75),
        vz: (isFire ? 2.4 : 1.4) + Math.random() * (2.2 + radius * 0.65),
        size: (isFire ? 0.36 : 0.48) * (0.7 + radius * 0.22) * (0.65 + Math.random() * 0.7),
        life: isFire ? 0.28 + Math.random() * 0.34 : 1.1 + Math.random() * 1.4,
        maxLife: isFire ? 0.62 : 2.5,
      });
    }
  }

  // Realistic Structural Integrity Solver:
  // 1) Flood-fill connectivity from ground-anchored foundation blocks (gz === 0)
  // 2) Floor-by-floor load-bearing capacity & overhang eccentricity check
  // 3) Asymmetric toppling velocity for detached upper sections!
  solveBuildingStructure(bldg) {
    const alive = bldg.blocks.filter((b) => b.alive);
    if (alive.length === 0) return;

    const map = new Map();
    for (const b of alive) {
      map.set(this._gridKey(b.gx, b.gy, b.gz), b);
    }

    // BFS from grounded blocks (gz === 0)
    const visited = new Set();
    const queue = [];
    for (const b of alive) {
      if (b.isFoundation) {
        visited.add(b.id);
        queue.push(b);
      }
    }

    const dirs = [
      [1, 0, 0],
      [-1, 0, 0],
      [0, 1, 0],
      [0, -1, 0],
      [0, 0, 1],
      [0, 0, -1],
    ];

    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (let i = 0; i < 6; i++) {
        const nb = map.get(
          this._gridKey(cur.gx + dirs[i][0], cur.gy + dirs[i][1], cur.gz + dirs[i][2])
        );
        if (nb && !visited.has(nb.id)) {
          visited.add(nb.id);
          queue.push(nb);
        }
      }
    }

    // 1. Any unvisited blocks are physically disconnected from the ground!
    const detached = alive.filter((b) => !visited.has(b.id));
    if (detached.length > 0) {
      // Compute center of mass of detached section vs remaining grounded support to derive realistic topple direction
      let dCx = 0, dCy = 0, dCz = 0;
      for (const b of detached) {
        dCx += b.x;
        dCy += b.y;
        dCz += b.z;
      }
      dCx /= detached.length;
      dCy /= detached.length;
      dCz /= detached.length;

      let sCx = dCx, sCy = dCy;
      const supported = alive.filter((b) => visited.has(b.id));
      if (supported.length > 0) {
        sCx = 0;
        sCy = 0;
        for (const b of supported) {
          sCx += b.x;
          sCy += b.y;
        }
        sCx /= supported.length;
        sCy /= supported.length;
      }

      let tipX = dCx - sCx;
      let tipY = dCy - sCy;
      const tipLen = Math.hypot(tipX, tipY);
      if (tipLen > 0.08) {
        tipX /= tipLen;
        tipY /= tipLen;
      } else {
        const a = Math.random() * Math.PI * 2;
        tipX = Math.cos(a) * 0.45;
        tipY = Math.sin(a) * 0.45;
      }

      if (this.audio && detached.length >= 3) {
        this.audio.playCollapse(clamp(detached.length / 18, 0.4, 1.5));
      }

      for (const b of detached) {
        // Higher blocks get more lateral topple velocity (rigid-body pivoting feel!)
        const lever = Math.max(0.4, b.z - dCz * 0.45);
        const toppleSpeed = clamp(lever * 0.72, 0.4, 4.8);
        this.destroyBlock(
          b,
          tipX * toppleSpeed + (Math.random() - 0.5) * 0.8,
          tipY * toppleSpeed + (Math.random() - 0.5) * 0.8,
          -0.6 - Math.random() * 0.8,
          false
        );
      }
    }

    // 2. Load-bearing & overhang check on remaining connected floors!
    const remaining = alive.filter((b) => b.alive);
    if (remaining.length < 3) return;

    let maxGz = 0;
    const byFloor = new Map();
    for (const b of remaining) {
      if (b.gz > maxGz) maxGz = b.gz;
      if (!byFloor.has(b.gz)) byFloor.set(b.gz, []);
      byFloor.get(b.gz).push(b);
    }

    // Traverse top-down accumulating supported mass and upper center-of-mass
    let aboveMass = 0;
    let aboveMx = 0;
    let aboveMy = 0;

    for (let gz = maxGz; gz >= 0; gz--) {
      const floorBlocks = byFloor.get(gz);
      if (!floorBlocks || floorBlocks.length === 0) continue;

      if (aboveMass > 0) {
        // Total load capacity of this floor (weakened blocks carry proportionally less!)
        let floorCap = 0;
        let fx = 0, fy = 0;
        for (const b of floorBlocks) {
          const healthRatio = clamp(b.hp / b.maxHp, 0.2, 1);
          floorCap += b.loadCap * healthRatio;
          fx += b.x;
          fy += b.y;
        }
        fx /= floorBlocks.length;
        fy /= floorBlocks.length;

        const upperCx = aboveMx / aboveMass;
        const upperCy = aboveMy / aboveMass;
        const overhang = Math.hypot(upperCx - fx, upperCy - fy);

        // If floor is overloaded OR upper center-of-mass overhangs beyond safe leverage, columns buckle!
        const overloaded = aboveMass > floorCap * 0.72;
        const cantileversTooFar = overhang > 0.82 && aboveMass > floorBlocks.length * 1.65;

        if (overloaded || cantileversTooFar) {
          for (const b of floorBlocks) {
            if (b.buckling <= 0) {
              // Brief suspenseful creak before structural buckling fails!
              b.buckling = 0.14 + Math.random() * 0.24;
              b.hp = Math.min(b.hp, b.maxHp * 0.35);
            }
          }
          if (this.audio) this.audio.playCreak();
        }
      }

      for (const b of floorBlocks) {
        aboveMass += b.mass;
        aboveMx += b.x * b.mass;
        aboveMy += b.y * b.mass;
      }
    }
  }

  update(dt, camera) {
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 3.8);
    if (this.flashInvert > 0) this.flashInvert = Math.max(0, this.flashInvert - dt * 6.5);

    // 1. Update buildings (sway spring physics, buckling timers, fire damage, structural solve)
    for (const bldg of this.city.buildings.values()) {
      // Damped harmonic sway
      const k = 34;
      const damp = 4.2;
      bldg.swayVelX += (-k * bldg.swayX - damp * bldg.swayVelX) * dt;
      bldg.swayVelY += (-k * bldg.swayY - damp * bldg.swayVelY) * dt;
      bldg.swayX += bldg.swayVelX * dt;
      bldg.swayY += bldg.swayVelY * dt;

      for (const b of bldg.blocks) {
        if (!b.alive) continue;

        // Buckling columns fail dramatically after brief tension
        if (b.buckling > 0) {
          b.buckling -= dt;
          if (Math.random() < dt * 14) {
            this.spawnParticle({
              kind: 'dust',
              x: b.x + (Math.random() - 0.5) * 0.7,
              y: b.y + (Math.random() - 0.5) * 0.7,
              z: b.z + Math.random() * b.h,
              vx: (Math.random() - 0.5) * 1.2,
              vy: (Math.random() - 0.5) * 1.2,
              vz: 0.4 + Math.random() * 0.8,
              size: 0.26 + Math.random() * 0.22,
              life: 0.5,
              maxLife: 0.5,
            });
          }
          if (b.buckling <= 0) {
            this.destroyBlock(
              b,
              (Math.random() - 0.5) * 3.2,
              (Math.random() - 0.5) * 3.2,
              0.4,
              true
            );
            bldg.dirty = true;
            if (camera) camera.addShake(2.2);
            continue;
          }
        }

        // Active fire slowly weakens blocks and emits minimalist smoke/embers
        if (b.burn > 0) {
          b.burn -= dt;
          b.hp -= dt * 10.5;
          b.scorch = clamp(b.scorch + dt * 0.14, 0, 1);
          if (Math.random() < dt * 3.8) {
            this.spawnParticle({
              kind: Math.random() < 0.35 ? 'fire' : 'smoke',
              x: b.x + (Math.random() - 0.5) * 0.5,
              y: b.y + (Math.random() - 0.5) * 0.5,
              z: b.z + b.h * 0.85,
              vx: (Math.random() - 0.5) * 0.6,
              vy: (Math.random() - 0.5) * 0.6,
              vz: 1.4 + Math.random() * 1.5,
              size: 0.26 + Math.random() * 0.3,
              life: 0.85 + Math.random() * 0.75,
              maxLife: 1.6,
            });
          }
          if (b.hp <= 0) {
            this.destroyBlock(b, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 1.0, false);
            bldg.dirty = true;
          }
        }
      }

      if (bldg.dirty) {
        bldg.dirty = false;
        this.solveBuildingStructure(bldg);
      }
    }

    // 2. Update 3D tumbling debris with ground bounce & domino collisions against intact buildings!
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

      // Kinetic domino collision: heavy falling blocks smash into lower/adjacent intact blocks!
      const speedSq = d.vx * d.vx + d.vy * d.vy + d.vz * d.vz;
      if (d.heavy && speedSq > 18 && d.z > 0.2) {
        const gx = Math.round(d.x);
        const gy = Math.round(d.y);
        const gz = Math.floor(d.z / 0.94);
        const target = this.blockGrid.get(this._gridKey(gx, gy, gz));
        if (target && target.alive && (target.buildingId !== d.sourceBuilding || d.age > 0.22)) {
          const impactDmg = Math.sqrt(speedSq) * 5.2;
          target.hp -= impactDmg;
          target.scorch = clamp(target.scorch + 0.12, 0, 1);
          d.vx *= 0.45;
          d.vy *= 0.45;
          d.vz *= -0.25;
          d.heavy = false;
          if (target.hp <= 0) {
            this.destroyBlock(target, d.vx * 0.8, d.vy * 0.8, 1.2, false);
            const tb = this.city.buildings.get(target.buildingId);
            if (tb) tb.dirty = true;
          }
        }
      }

      // Ground bounce & settle
      const floorZ = d.h * 0.35;
      if (d.z <= floorZ) {
        d.z = floorZ;
        const impactVel = Math.abs(d.vz);
        if (impactVel > 3.2 && d.bounces < 2) {
          d.vz = impactVel * 0.28;
          d.vx *= 0.58;
          d.vy *= 0.58;
          d.vrx *= 0.55;
          d.vry *= 0.55;
          d.vrz *= 0.55;
          d.bounces++;
          // Dust puff on hard impact
          if (Math.random() < 0.6) {
            this.spawnParticle({
              kind: 'dust',
              x: d.x,
              y: d.y,
              z: 0.15,
              vx: (Math.random() - 0.5) * 1.8,
              vy: (Math.random() - 0.5) * 1.8,
              vz: 0.6 + Math.random() * 1.1,
              size: 0.32 + Math.random() * 0.32,
              life: 0.65 + Math.random() * 0.6,
              maxLife: 1.25,
            });
          }
        } else {
          // Settle into persistent architectural rubble pile!
          const inBounds =
            Math.abs(d.x) < WORLD_HALF + 3 && Math.abs(d.y) < WORLD_HALF + 3;
          if (inBounds) {
            this._pushRubble(d);
          }
          this.debris.splice(i, 1);
          continue;
        }
      }

      // Cull debris far out of bounds
      if (d.age > 9 || Math.abs(d.x) > WORLD_HALF + 14 || Math.abs(d.y) > WORLD_HALF + 14) {
        this.debris.splice(i, 1);
      }
    }

    // 3. Update ambient minimalist street cars
    for (const car of this.city.cars) {
      if (!car.alive) continue;
      if (car.launched) {
        car.vz -= GRAVITY * dt;
        car.x += car.vx * dt;
        car.y += car.vy * dt;
        car.z += car.vz * dt;
        car.rx += car.vrx * dt;
        car.ry += car.vry * dt;
        car.rz += car.vrz * dt;
        if (car.z <= 0) {
          car.z = 0;
          if (Math.abs(car.vz) > 2.5) {
            car.vz = Math.abs(car.vz) * 0.3;
            car.vx *= 0.5;
            car.vy *= 0.5;
          } else {
            car.vx *= 0.8;
            car.vy *= 0.8;
            car.vrx = 0;
            car.vry = 0;
            car.vrz = 0;
          }
        }
      } else {
        // Check if rubble or crater blocks road ahead
        const step = car.speed * dt * car.dir;
        const nx = car.axis === 'x' ? car.x : car.x + step;
        const ny = car.axis === 'x' ? car.y + step : car.y;
        let blocked = false;
        for (let j = 0; j < this.rubble.length; j += 2) {
          const r = this.rubble[j];
          if (Math.abs(r.x - nx) < 0.7 && Math.abs(r.y - ny) < 0.7) {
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

    // 4. Update particles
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
        // Smoke, dust, fire rise and expand gently
        p.vx *= Math.exp(-1.8 * dt);
        p.vy *= Math.exp(-1.8 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
        p.vz *= Math.exp(-0.7 * dt);
        p.size += dt * (p.kind === 'smoke' ? 0.55 : p.kind === 'dust' ? 0.38 : 0.25);
      }
    }

    // 5. Update shockwave rings
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += s.speed * dt;
      s.alpha = clamp(1 - s.r / s.maxR, 0, 1);
      if (s.r >= s.maxR) {
        this.shockwaves.splice(i, 1);
      }
    }
  }
}
