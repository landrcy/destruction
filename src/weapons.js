// Weapons Arsenal — 8 Distinct Tactile Destruction Tools
import { clamp } from './math.js';

export const WEAPONS = [
  {
    id: 'artillery',
    key: '1',
    name: 'Shell',
    hint: 'Click to drop precision artillery shell',
    mode: 'click',
    radius: 3.1,
  },
  {
    id: 'wrecking',
    key: '2',
    name: 'Kinetic Ram',
    hint: 'Drag to launch heavy iron sphere through buildings',
    mode: 'drag',
    radius: 1.5,
  },
  {
    id: 'c4',
    key: '3',
    name: 'C4 Charge',
    hint: 'Click blocks to plant · Space or Detonate for implosion',
    mode: 'click',
    radius: 2.35,
  },
  {
    id: 'laser',
    key: '4',
    name: 'Orbital Laser',
    hint: 'Hold & drag across buildings to slice them cleanly in half',
    mode: 'hold',
    radius: 1.15,
  },
  {
    id: 'quake',
    key: '5',
    name: 'Seismic',
    hint: 'Click to trigger tectonic shockwave beneath the city',
    mode: 'click',
    radius: 13.0,
  },
  {
    id: 'carpet',
    key: '6',
    name: 'Air Strike',
    hint: 'Drag a flight vector across the city for carpet bombing',
    mode: 'drag',
    radius: 2.6,
  },
  {
    id: 'vortex',
    key: '7',
    name: 'Singularity',
    hint: 'Click to open a gravity well that rips towers into orbit',
    mode: 'click',
    radius: 6.2,
  },
  {
    id: 'nuke',
    key: '8',
    name: 'Nova',
    hint: 'Click to deploy thermobaric city-scale shockwave',
    mode: 'click',
    radius: 11.5,
  },
];

export class WeaponSystem {
  constructor(world, camera, audio) {
    this.world = world;
    this.camera = camera;
    this.audio = audio;

    this.activeId = 'artillery';

    // Active entities
    this.shells = []; // Falling artillery, carpet bombs, nuke warhead
    this.rams = []; // Horizontal/angled heavy kinetic spheres
    this.c4s = []; // Planted C4 charges awaiting sequential detonation
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];

    // Aiming preview state
    this.hover = null;
    this.dragStart = null;
    this.dragCurrent = null;
  }

  reset(world) {
    this.world = world;
    this.shells = [];
    this.rams = [];
    this.c4s = [];
    this.c4DetonateQueue = [];
    this.laser = { active: false, x: 0, y: 0, z: 0, trail: [], tick: 0 };
    this.quakes = [];
    this.jets = [];
    this.vortices = [];
    this.mushrooms = [];
    this.dragStart = null;
    this.dragCurrent = null;
    if (this.audio) this.audio.stopLaser();
  }

  getActiveWeapon() {
    return WEAPONS.find((w) => w.id === this.activeId) || WEAPONS[0];
  }

  setWeapon(id) {
    this.activeId = id;
    this.dragStart = null;
    this.dragCurrent = null;
    this.laser.active = false;
    if (this.audio) this.audio.stopLaser();
  }

  onPointerDown(hit) {
    const w = this.getActiveWeapon();
    if (w.mode === 'drag') {
      this.dragStart = { ...hit };
      this.dragCurrent = { ...hit };
    } else if (w.mode === 'hold' && w.id === 'laser') {
      this.laser.active = true;
      this.laser.x = hit.x;
      this.laser.y = hit.y;
      this.laser.z = hit.z;
      this.laser.trail = [{ x: hit.x, y: hit.y, z: hit.z, age: 0 }];
      if (this.audio) this.audio.startLaser();
      this._sliceLaser(hit.x, hit.y, hit.z, 0.05);
    } else if (w.mode === 'click') {
      this._fireClickWeapon(w.id, hit);
    }
  }

  onPointerMove(hit) {
    this.hover = hit;
    if (this.dragStart) {
      this.dragCurrent = { ...hit };
    }
    if (this.laser.active) {
      this.laser.x = hit.x;
      this.laser.y = hit.y;
      this.laser.z = hit.z;
    }
  }

  onPointerUp(hit) {
    const w = this.getActiveWeapon();
    if (this.dragStart) {
      const start = this.dragStart;
      const end = hit || this.dragCurrent || start;
      this.dragStart = null;
      this.dragCurrent = null;
      this._fireDragWeapon(w.id, start, end);
    }
    if (this.laser.active) {
      this.laser.active = false;
      if (this.audio) this.audio.stopLaser();
    }
  }

  _fireClickWeapon(id, hit) {
    if (id === 'artillery') {
      // Spawn high parabolic artillery shell landing precisely on hit
      const startZ = hit.z + 24;
      const offsetX = -4.5 + (Math.random() - 0.5) * 2.5;
      const offsetY = -4.5 + (Math.random() - 0.5) * 2.5;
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
        radius: 3.15,
        power: 195,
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
        maxR: 22,
        speed: 13.5,
        hitBuildings: new Set(),
        age: 0,
      });
      this.camera.addShake(9.5);
      if (this.audio) this.audio.playQuake();
    } else if (id === 'vortex') {
      this.vortices.push({
        x: hit.x,
        y: hit.y,
        z: Math.max(3.6, hit.z + 2.8),
        age: 0,
        duration: 2.85,
        radius: 6.8,
        spin: 0,
      });
      if (this.audio) this.audio.playVortex();
    } else if (id === 'nuke') {
      this.shells.push({
        kind: 'nuke',
        x: hit.x,
        y: hit.y,
        z: hit.z + 30,
        tx: hit.x,
        ty: hit.y,
        tz: Math.max(0.5, hit.z),
        t: 0,
        duration: 0.88,
        sx: hit.x,
        sy: hit.y,
        sz: hit.z + 30,
        radius: 11.5,
        power: 520,
      });
      if (this.audio) this.audio.playBeep(320);
    }
  }

  _fireDragWeapon(id, start, end) {
    let dx = end.x - start.x;
    let dy = end.y - start.y;
    let dist = Math.hypot(dx, dy);

    if (id === 'wrecking') {
      if (dist < 0.6) {
        // Quick click drops heavy iron wrecking sphere from sky onto point!
        this.rams.push({
          x: start.x,
          y: start.y,
          z: start.z + 18,
          vx: 0,
          vy: 0,
          vz: -26,
          r: 1.05,
          energy: 14,
          age: 0,
          trail: [],
        });
      } else {
        const speed = clamp(dist * 3.8, 16, 36);
        const nx = dx / dist;
        const ny = dy / dist;
        const launchZ = Math.max(1.8, start.z + 1.2);
        this.rams.push({
          x: start.x - nx * 2.5,
          y: start.y - ny * 2.5,
          z: launchZ,
          vx: nx * speed,
          vy: ny * speed,
          vz: 2.2,
          r: 1.02,
          energy: 16,
          age: 0,
          trail: [],
        });
      }
      if (this.audio) this.audio.playImpact(1.4);
    } else if (id === 'carpet') {
      if (dist < 1.2) {
        dx = 1;
        dy = 0.35;
        dist = Math.hypot(dx, dy);
      }
      const nx = dx / dist;
      const ny = dy / dist;
      const runLen = clamp(dist, 8, 22);
      const midX = (start.x + end.x) * 0.5;
      const midY = (start.y + end.y) * 0.5;
      const sx = midX - nx * (runLen * 0.5 + 8);
      const sy = midY - ny * (runLen * 0.5 + 8);
      const bombs = 7;
      const dropStart = 0.25;
      const dropSpan = 0.72;
      this.jets.push({
        x: sx,
        y: sy,
        sx,
        sy,
        nx,
        ny,
        speed: (runLen + 18) / 1.35,
        age: 0,
        duration: 1.45,
        nextDrop: dropStart,
        dropInterval: dropSpan / bombs,
        dropsLeft: bombs,
      });
      if (this.audio) this.audio.playBeep(620);
    }
  }

  detonateC4() {
    if (this.c4s.length === 0) return false;
    // Queue sequential controlled-implosion blasts 95ms apart!
    const list = this.c4s.slice();
    this.c4s = [];
    for (let i = 0; i < list.length; i++) {
      this.c4DetonateQueue.push({
        ...list[i],
        delay: i * 0.095,
      });
    }
    return true;
  }

  clearC4() {
    this.c4s = [];
  }

  _sliceLaser(lx, ly, lz, dt) {
    const affectedBuildings = new Set();
    const cutRadius = 1.55;

    // Slice decisively through the entire vertical beam column at (lx, ly)
    for (const b of this.world.city.blocks) {
      if (!b.alive) continue;
      const d2 = Math.hypot(b.x - lx, b.y - ly);
      if (d2 > cutRadius) continue;

      const factor = clamp(1 - d2 / cutRadius, 0.32, 1);
      b.hp -= 680 * factor * dt;
      b.scorch = clamp(b.scorch + dt * 4.8, 0, 1);
      b.burn = Math.max(b.burn, 2.5);

      if (b.hp <= 0) {
        this.world.destroyBlock(
          b,
          (b.x - lx) * 3.8 + (Math.random() - 0.5) * 1.8,
          (b.y - ly) * 3.8 + (Math.random() - 0.5) * 1.8,
          1.9,
          true
        );
        affectedBuildings.add(b.buildingId);
      }
    }

    for (const bId of affectedBuildings) {
      const bldg = this.world.city.buildings.get(bId);
      if (bldg) bldg.dirty = true;
    }

    // Laser sparks & smoke along cut point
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

    // Scorch ground trace
    this.laser.tick += dt;
    if (this.laser.tick > 0.08) {
      this.laser.tick = 0;
      this.world.craters.push({
        x: lx,
        y: ly,
        r: 0.65,
        alpha: 0.72,
        seed: Math.floor(Math.random() * 1e6),
      });
      if (this.world.craters.length > 90) this.world.craters.shift();
      this.camera.addShake(1.1);
    }
  }

  update(dt) {
    // 1. Update C4 blinking & sequential detonation queue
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
        this.world.explode(q.x, q.y, q.z, 2.55, 225, {
          ignite: true,
          ejectSpeed: 10.5,
          craterScale: 0.45,
        });
        this.camera.addShake(5.5);
        this.c4DetonateQueue.splice(i, 1);
      }
    }

    // 2. Update Orbital Laser continuous slicing
    if (this.laser.active) {
      this._sliceLaser(this.laser.x, this.laser.y, this.laser.z, dt);
      const last = this.laser.trail[this.laser.trail.length - 1];
      if (!last || Math.hypot(last.x - this.laser.x, last.y - this.laser.y) > 0.22) {
        this.laser.trail.push({
          x: this.laser.x,
          y: this.laser.y,
          z: this.laser.z,
          age: 0,
        });
      }
    }
    for (let i = this.laser.trail.length - 1; i >= 0; i--) {
      this.laser.trail[i].age += dt;
      if (this.laser.trail[i].age > 0.65) this.laser.trail.splice(i, 1);
    }

    // 3. Update falling shells (artillery, carpet bombs, nuke)
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.t += dt / s.duration;
      const u = clamp(s.t, 0, 1);
      // Accelerating downward arc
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

    // 4. Update heavy Kinetic Rams (wrecking spheres plowing through skyscrapers!)
    for (let i = this.rams.length - 1; i >= 0; i--) {
      const r = this.rams[i];
      r.age += dt;
      r.vz -= 20 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.z += r.vz * dt;

      r.trail.push({ x: r.x, y: r.y, z: r.z, age: 0 });
      if (r.trail.length > 14) r.trail.shift();
      for (const tr of r.trail) tr.age += dt;

      // Ground bounce
      if (r.z < r.r * 0.7) {
        r.z = r.r * 0.7;
        if (Math.abs(r.vz) > 4.5) {
          this.world.explode(r.x, r.y, 0.2, 2.3, 140, { fireball: false, ejectSpeed: 8 });
          this.camera.addShake(5.0);
          r.vz = Math.abs(r.vz) * 0.42;
          r.vx *= 0.82;
          r.vy *= 0.82;
          r.energy -= 2.2;
        } else {
          r.vz = 0;
          r.vx *= Math.exp(-2.8 * dt);
          r.vy *= Math.exp(-2.8 * dt);
        }
      }

      // Smash through every building block within sphere radius!
      const speed = Math.hypot(r.vx, r.vy, r.vz);
      if (speed > 2.8) {
        const affected = new Set();
        for (const b of this.world.city.blocks) {
          if (!b.alive) continue;
          const dist = Math.hypot(b.x - r.x, b.y - r.y, b.z + b.h * 0.5 - r.z);
          if (dist < r.r + 0.78) {
            this.world.destroyBlock(
              b,
              r.vx * 0.65 + (Math.random() - 0.5) * 3,
              r.vy * 0.65 + (Math.random() - 0.5) * 3,
              Math.max(1.5, r.vz * 0.3 + 2.8),
              false
            );
            affected.add(b.buildingId);
            r.vx *= 0.945;
            r.vy *= 0.945;
            r.energy -= 0.42;
          }
        }
        if (affected.size > 0) {
          for (const bId of affected) {
            const bldg = this.world.city.buildings.get(bId);
            if (bldg) bldg.dirty = true;
          }
          this.camera.addShake(3.2);
          if (this.audio) this.audio.playImpact(0.95);
        }
      }

      if (r.age > 4.8 || r.energy <= 0 || Math.hypot(r.x, r.y) > 28) {
        this.rams.splice(i, 1);
      }
    }

    // 5. Update Air Strike jets dropping rolling carpet bombs
    for (let i = this.jets.length - 1; i >= 0; i--) {
      const j = this.jets[i];
      j.age += dt;
      j.x += j.nx * j.speed * dt;
      j.y += j.ny * j.speed * dt;
      if (j.dropsLeft > 0 && j.age >= j.nextDrop) {
        j.nextDrop += j.dropInterval;
        j.dropsLeft--;
        const spreadX = (Math.random() - 0.5) * 1.4;
        const spreadY = (Math.random() - 0.5) * 1.4;
        this.shells.push({
          kind: 'carpet',
          x: j.x + spreadX,
          y: j.y + spreadY,
          z: 16,
          tx: j.x + j.nx * 1.5 + spreadX,
          ty: j.y + j.ny * 1.5 + spreadY,
          tz: 0.4,
          t: 0,
          duration: 0.34,
          sx: j.x + spreadX,
          sy: j.y + spreadY,
          sz: 16,
          radius: 2.65,
          power: 165,
        });
      }
      if (j.age >= j.duration) this.jets.splice(i, 1);
    }

    // 6. Update Seismic Quakes (propagating tectonic wave that shakes & shears tall towers!)
    for (let i = this.quakes.length - 1; i >= 0; i--) {
      const q = this.quakes[i];
      q.age += dt;
      q.r += q.speed * dt;
      const band = 1.9;

      for (const bldg of this.world.city.buildings.values()) {
        if (q.hitBuildings.has(bldg.id)) continue;
        const alive = bldg.blocks.filter((b) => b.alive);
        if (alive.length === 0) continue;

        const sample = alive[0];
        const dist = Math.hypot(sample.x - q.x, sample.y - q.y);
        if (Math.abs(dist - q.r) < band) {
          q.hitBuildings.add(bldg.id);
          const falloff = clamp(1 - dist / q.maxR, 0.2, 1);
          const invD = dist > 0.1 ? 1 / dist : 1;
          // Violent harmonic sway proportional to proximity
          bldg.swayVelX += ((sample.x - q.x) * invD) * falloff * 2.4;
          bldg.swayVelY += ((sample.y - q.y) * invD) * falloff * 2.4;

          // Tall buildings experience severe base/mid-floor shear!
          let maxGz = 0;
          for (const b of alive) if (b.gz > maxGz) maxGz = b.gz;
          const heightFactor = clamp(maxGz / 6.5, 0.35, 1.85);
          const shearPower = 115 * falloff * heightFactor;

          for (const b of alive) {
            if (b.gz <= 2) {
              b.hp -= shearPower * (0.55 + Math.random() * 0.75);
              if (b.hp <= 0) {
                this.world.destroyBlock(
                  b,
                  (b.x - q.x) * invD * 2.5,
                  (b.y - q.y) * invD * 2.5,
                  0.6,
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

    // 7. Update Gravity Singularities (tear blocks & cars into swirling orbit, then fling!)
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.age += dt;
      v.spin += dt * 7.5;
      const pullR = v.radius * clamp(v.age * 1.4, 0.3, 1.05);

      // Tear outer blocks off buildings smoothly over time
      if (Math.random() < dt * 28) {
        let best = null;
        let bestScore = Infinity;
        for (const b of this.world.city.blocks) {
          if (!b.alive) continue;
          const dist = Math.hypot(b.x - v.x, b.y - v.y, b.z - v.z);
          if (dist < pullR) {
            const score = dist + Math.random() * 1.8;
            if (score < bestScore) {
              bestScore = score;
              best = b;
            }
          }
        }
        if (best) {
          const dx = v.x - best.x;
          const dy = v.y - best.y;
          const dz = v.z - best.z;
          const d = Math.max(0.5, Math.hypot(dx, dy, dz));
          this.world.destroyBlock(
            best,
            (dx / d) * 8 - (dy / d) * 6,
            (dy / d) * 8 + (dx / d) * 6,
            (dz / d) * 8 + 2,
            false
          );
          const bldg = this.world.city.buildings.get(best.buildingId);
          if (bldg) bldg.dirty = true;
        }
      }

      // Swirl airborne debris & cars around singularity
      for (const d of this.world.debris) {
        const dx = v.x - d.x;
        const dy = v.y - d.y;
        const dz = v.z - d.z;
        const dist = Math.hypot(dx, dy, dz);
        if (dist < pullR * 1.45 && dist > 0.2) {
          const inv = 1 / dist;
          const pull = 36 * dt;
          const swirl = 28 * dt;
          d.vx += (dx * inv) * pull - (dy * inv) * swirl;
          d.vy += (dy * inv) * pull + (dx * inv) * swirl;
          d.vz += (dz * inv) * pull + 14 * dt;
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

      // Final collapse fling!
      if (v.age >= v.duration) {
        this.world.explode(v.x, v.y, v.z, 6.2, 240, {
          ejectSpeed: 22,
          color: 'ink',
          fireball: false,
          noCrater: true,
        });
        this.camera.addShake(11);
        this.vortices.splice(i, 1);
      }
    }

    // 8. Update Nova mushroom clouds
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

    // Primary blast + secondary radial shockwave
    this.world.explode(x, y, z, 11.2, 540, {
      ignite: true,
      ejectSpeed: 21,
      shockScale: 1.9,
      shockSpeed: 22,
      shockWidth: 3.4,
      craterScale: 0.56,
    });

    // Stylized rising outlined mushroom cloud
    this.mushrooms.push({
      x,
      y,
      z: 0.2,
      age: 0,
      duration: 5.5,
    });

    if (this.audio) {
      this.audio.playExplosion(2.4);
      setTimeout(() => this.audio && this.audio.playQuake(), 120);
    }
  }
}
