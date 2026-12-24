// Minimalist 3D Isometric Math, Seeded PRNG, Camera & Exact Raycasting

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export class IsoCamera {
  constructor() {
    this.cx = 0;
    this.cy = 0;
    this.targetCx = 0;
    this.targetCy = 0;

    // Classic architectural 45 deg isometric yaw
    this.yaw = Math.PI * 0.25;
    this.targetYaw = Math.PI * 0.25;

    // Isometric elevation angle (~35 deg -> clean top + 2 side facades)
    this.pitch = 0.58;
    this.zoom = 10.2;
    this.targetZoom = 10.2;
    this.minZoom = 1.8;
    this.maxZoom = 48;

    this.width = 1280;
    this.height = 720;

    // Camera shake state
    this.shakeAmp = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeTime = 0;

    // Cached trig
    this.cosY = Math.cos(this.yaw);
    this.sinY = Math.sin(this.yaw);
    this.cosP = Math.cos(this.pitch);
    this.sinP = Math.sin(this.pitch);

    // Zero-allocation scratch outputs for hot rendering loops
    this.px = 0;
    this.py = 0;
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    const minDim = Math.min(width, height);
    if (!this._initializedZoom) {
      this._initializedZoom = true;
      const base = clamp(minDim / 80, 6.4, 10.6);
      this.zoom = base;
      this.targetZoom = base;
    }
  }

  // Subtle, crisp architectural micro-shake (never jarring or stacked!)
  addShake(amount) {
    const scaled = Math.min(4.2, amount * 0.24);
    if (scaled > this.shakeAmp) {
      this.shakeAmp = scaled;
    }
  }

  rotateStep(dir) {
    this.targetYaw += dir * (Math.PI * 0.5);
  }

  resetView() {
    this.targetCx = 0;
    this.targetCy = 0;
    this.targetYaw = Math.PI * 0.25;
    const minDim = Math.min(this.width, this.height);
    this.targetZoom = clamp(minDim / 80, 6.4, 10.6);
  }

  panToWorld(wx, wy, immediate = false) {
    this.targetCx = clamp(wx, -186, 186);
    this.targetCy = clamp(wy, -186, 186);
    if (immediate) {
      this.cx = this.targetCx;
      this.cy = this.targetCy;
    }
  }

  panByScreenDelta(dx, dy) {
    const scale = this.zoom;
    const drx = -dx / scale;
    const dry = -dy / (scale * this.sinP);
    const dwx = drx * this.cosY + dry * this.sinY;
    const dwy = -drx * this.sinY + dry * this.cosY;
    this.targetCx = clamp(this.targetCx + dwx, -186, 186);
    this.targetCy = clamp(this.targetCy + dwy, -186, 186);
    this.cx = this.targetCx;
    this.cy = this.targetCy;
  }

  update(dt) {
    const smooth = 1 - Math.exp(-12 * dt);
    this.cx = lerp(this.cx, this.targetCx, smooth);
    this.cy = lerp(this.cy, this.targetCy, smooth);
    this.yaw = lerp(this.yaw, this.targetYaw, smooth);
    this.zoom = lerp(this.zoom, this.targetZoom, smooth);

    this.cosY = Math.cos(this.yaw);
    this.sinY = Math.sin(this.yaw);
    this.cosP = Math.cos(this.pitch);
    this.sinP = Math.sin(this.pitch);

    if (this.shakeAmp > 0.08) {
      this.shakeTime += dt * 42;
      this.shakeX = Math.sin(this.shakeTime * 1.5) * this.shakeAmp;
      this.shakeY = Math.cos(this.shakeTime * 2.0) * this.shakeAmp * 0.65;
      this.shakeAmp *= Math.exp(-18.0 * dt);
    } else {
      this.shakeAmp = 0;
      this.shakeX = 0;
      this.shakeY = 0;
    }
  }

  // Zero-allocation projection into this.px / this.py for hot loops!
  proj(x, y, z) {
    const dx = x - this.cx;
    const dy = y - this.cy;
    const rx = dx * this.cosY - dy * this.sinY;
    const ry = dx * this.sinY + dy * this.cosY;
    this.px = this.width * 0.5 + rx * this.zoom + this.shakeX;
    this.py = this.height * 0.58 + ry * this.sinP * this.zoom - z * this.cosP * this.zoom + this.shakeY;
  }

  // Project 3D world point (x, y, z) to 2D canvas coordinates
  project(x, y, z, out = null) {
    const dx = x - this.cx;
    const dy = y - this.cy;
    const rx = dx * this.cosY - dy * this.sinY;
    const ry = dx * this.sinY + dy * this.cosY;
    const sx = this.width * 0.5 + rx * this.zoom + this.shakeX;
    const sy = this.height * 0.58 + ry * this.sinP * this.zoom - z * this.cosP * this.zoom + this.shakeY;
    if (out) {
      out.x = sx;
      out.y = sy;
      return out;
    }
    return { x: sx, y: sy };
  }

  // Orthographic depth toward camera (larger = closer to viewer = draw later)
  depth(x, y, z) {
    const dx = x - this.cx;
    const dy = y - this.cy;
    const ry = dx * this.sinY + dy * this.cosY;
    return ry * this.cosP + z * this.sinP;
  }

  // View direction unit vector pointing FROM scene TOWARD camera
  viewDir() {
    return {
      x: this.sinY * this.cosP,
      y: this.cosY * this.cosP,
      z: this.sinP,
    };
  }

  // Horizontal forward vector into the city from camera's viewing side (for head-on direct-fire weapons!)
  forwardHorizontal() {
    return {
      x: -this.sinY,
      y: -this.cosY,
    };
  }

  // Screen coordinates to ground plane (z = planeZ)
  screenToPlane(sx, sy, planeZ = 0) {
    const rx = (sx - this.width * 0.5 - this.shakeX) / this.zoom;
    const ry = ((sy - this.height * 0.58 - this.shakeY) / this.zoom + planeZ * this.cosP) / this.sinP;
    const wx = this.cx + rx * this.cosY + ry * this.sinY;
    const wy = this.cy - rx * this.sinY + ry * this.cosY;
    return { x: wx, y: wy, z: planeZ };
  }

  // Exact orthographic 3D raycast against intact proxy tiers AND materialized blocks of fractured buildings!
  raycast(sx, sy, buildingList) {
    const ground = this.screenToPlane(sx, sy, 0);
    const vd = this.viewDir();
    const ox = ground.x + vd.x * 130;
    const oy = ground.y + vd.y * 130;
    const oz = ground.z + vd.z * 130;
    const dx = -vd.x;
    const dy = -vd.y;
    const dz = -vd.z;

    const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
    const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e9;
    const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;

    let bestT = Infinity;
    let hitBlock = null;
    let hitBuilding = null;
    let hitNormal = { x: 0, y: 0, z: 1 };

    const testBox = (minX, maxX, minY, maxY, minZ, maxZ) => {
      const tx1 = (minX - ox) * invX;
      const tx2 = (maxX - ox) * invX;
      const tminX = Math.min(tx1, tx2);
      const tmaxX = Math.max(tx1, tx2);

      const ty1 = (minY - oy) * invY;
      const ty2 = (maxY - oy) * invY;
      const tminY = Math.min(ty1, ty2);
      const tmaxY = Math.max(ty1, ty2);

      const tz1 = (minZ - oz) * invZ;
      const tz2 = (maxZ - oz) * invZ;
      const tminZ = Math.min(tz1, tz2);
      const tmaxZ = Math.max(tz1, tz2);

      const tEnter = Math.max(tminX, tminY, tminZ);
      const tExit = Math.min(tmaxX, tmaxY, tmaxZ);
      if (tExit >= tEnter && tExit >= 0 && tEnter < bestT) {
        return { tEnter, tminX, tminY, tminZ };
      }
      return null;
    };

    for (let bi = 0; bi < buildingList.length; bi++) {
      const bldg = buildingList[bi];
      const bd = bldg.bounds;
      // Fast building-level AABB reject!
      if (!testBox(bd.minX - 1, bd.maxX + 1, bd.minY - 1, bd.maxY + 1, bd.minZ - 1, bd.maxZ + 1)) {
        continue;
      }

      if (!bldg.fractured) {
        // Ultra-fast intact proxy tier raycast!
        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          const res = testBox(t.x0, t.x1, t.y0, t.y1, t.z0, t.z1);
          if (res) {
            bestT = res.tEnter;
            hitBlock = null;
            hitBuilding = bldg;
            if (res.tEnter === res.tminZ) hitNormal = { x: 0, y: 0, z: dz < 0 ? 1 : -1 };
            else if (res.tEnter === res.tminX) hitNormal = { x: dx < 0 ? 1 : -1, y: 0, z: 0 };
            else hitNormal = { x: 0, y: dy < 0 ? 1 : -1, z: 0 };
          }
        }
      } else {
        // Precise voxel raycast on fractured buildings
        const blocks = bldg.blocks;
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.alive) continue;
          const bx = b.x + (b.sagX || 0);
          const by = b.y + (b.sagY || 0);
          const bz = b.z + (b.sagZ || 0);
          const res = testBox(
            bx - b.w * 0.5, bx + b.w * 0.5,
            by - b.d * 0.5, by + b.d * 0.5,
            bz, bz + b.h
          );
          if (res) {
            bestT = res.tEnter;
            hitBlock = b;
            hitBuilding = bldg;
            if (res.tEnter === res.tminZ) hitNormal = { x: 0, y: 0, z: dz < 0 ? 1 : -1 };
            else if (res.tEnter === res.tminX) hitNormal = { x: dx < 0 ? 1 : -1, y: 0, z: 0 };
            else hitNormal = { x: 0, y: dy < 0 ? 1 : -1, z: 0 };
          }
        }
      }
    }

    if (hitBuilding) {
      return {
        hit: true,
        block: hitBlock,
        building: hitBuilding,
        x: ox + dx * bestT,
        y: oy + dy * bestT,
        z: oz + dz * bestT,
        normal: hitNormal,
      };
    }

    return {
      hit: false,
      block: null,
      building: null,
      x: ground.x,
      y: ground.y,
      z: 0,
      normal: { x: 0, y: 0, z: 1 },
    };
  }
}

// 3D rotation helper for tumbling rigid-body debris prisms (XYZ Euler)
export function rotatePoint3D(px, py, pz, rx, ry, rz) {
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);

  const y1 = py * cx - pz * sx;
  const z1 = py * sx + pz * cx;
  const x1 = px;

  const x2 = x1 * cy + z1 * sy;
  const z2 = -x1 * sy + z1 * cy;
  const y2 = y1;

  const x3 = x2 * cz - y2 * sz;
  const y3 = x2 * sz + y2 * cz;
  const z3 = z2;

  return { x: x3, y: y3, z: z3 };
}
