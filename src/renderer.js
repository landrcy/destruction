// Minimalist Architectural Isometric Vector Renderer
// Lazy-fracture intact proxy rendering, batched shadows, zero-alloc int keys & live aim overlays
import { clamp, rotatePoint3D } from './math.js';
import { MATERIALS, WORLD_HALF } from './city.js';
import { packGridKey } from './physics.js';

const THEMES = {
  light: {
    bg: '#f5f4ef',
    grid: 'rgba(20, 21, 24, 0.055)',
    islandTop: '#eceae2',
    islandSideL: '#dcd9cf',
    islandSideR: '#cac6ba',
    road: '#dedcd3',
    roadLine: 'rgba(24, 25, 28, 0.24)',
    park: '#e4ebe1',
    water: '#d9e5ec',
    waterRipple: 'rgba(24, 25, 28, 0.14)',
    ink: '#16171a',
    inkSoft: 'rgba(22, 23, 26, 0.28)',
    windowLine: 'rgba(22, 23, 26, 0.22)',
    shadow: 'rgba(20, 22, 26, 0.11)',
    scorch: '#26262a',
    vermilion: '#ef4444',
    amber: '#f97316',
    smokeFill: '#f1f0eb',
    dustFill: '#e4e2da',
    fireFill: '#ef4444',
    fireCore: '#fff7ed',
    glassFill: 'rgba(218, 234, 245, 0.85)',
    carFill: '#ffffff',
    carAccent: '#ef4444',
  },
  dark: {
    bg: '#111318',
    grid: 'rgba(226, 232, 240, 0.055)',
    islandTop: '#191c24',
    islandSideL: '#13161d',
    islandSideR: '#0d0f14',
    road: '#1f232d',
    roadLine: 'rgba(226, 232, 240, 0.22)',
    park: '#17231e',
    water: '#13202b',
    waterRipple: 'rgba(186, 216, 238, 0.18)',
    ink: '#e5e7eb',
    inkSoft: 'rgba(229, 231, 235, 0.32)',
    windowLine: 'rgba(229, 231, 235, 0.2)',
    shadow: 'rgba(0, 0, 0, 0.32)',
    scorch: '#090a0d',
    vermilion: '#f87171',
    amber: '#fb923c',
    smokeFill: '#242832',
    dustFill: '#2c313d',
    fireFill: '#f87171',
    fireCore: '#fef2f2',
    glassFill: 'rgba(125, 180, 215, 0.55)',
    carFill: '#d1d5db',
    carAccent: '#f87171',
  },
};

function mixHex(hexA, hexB, t) {
  if (t <= 0.01) return hexA;
  if (t >= 0.99) return hexB;
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r},${g},${bl})`;
}

const CUBE_VERTS = [
  [-0.5, -0.5, -0.5],
  [0.5, -0.5, -0.5],
  [0.5, 0.5, -0.5],
  [-0.5, 0.5, -0.5],
  [-0.5, -0.5, 0.5],
  [0.5, -0.5, 0.5],
  [0.5, 0.5, 0.5],
  [-0.5, 0.5, 0.5],
];

const CUBE_FACES = [
  { idx: [4, 5, 6, 7], n: [0, 0, 1] },
  { idx: [0, 3, 2, 1], n: [0, 0, -1] },
  { idx: [1, 2, 6, 5], n: [1, 0, 0] },
  { idx: [3, 0, 4, 7], n: [-1, 0, 0] },
  { idx: [2, 3, 7, 6], n: [0, 1, 0] },
  { idx: [0, 1, 5, 4], n: [0, -1, 0] },
];

export class IsoRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.themeName = 'light';
    this.time = 0;
  }

  setTheme(name) {
    this.themeName = name === 'dark' ? 'dark' : 'light';
  }

  render(world, weapons, camera, dt) {
    this.time += dt;
    const ctx = this.ctx;
    const theme = THEMES[this.themeName];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = camera.width;
    const h = camera.height;

    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Clean architectural paper / blueprint backdrop
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    this._drawDraftingGrid(ctx, camera, theme);

    // 2. Megacity base plinth
    this._drawCityBase(ctx, world.city, camera, theme);

    // 3. Ground blast craters (with shrink & fade!)
    this._drawCraters(ctx, world.craters, camera, theme);

    // 4. Cast shadows
    this._drawGroundShadows(ctx, world.city, camera, theme);

    // 5. Ground shockwaves & seismic contour rings
    this._drawGroundWaves(ctx, world, weapons, camera, theme);

    // 6. Ground-pass aim contour
    this._drawAimPreview(ctx, weapons, camera, theme, true);

    // 7. Painter's-order depth queue:
    //    Intact buildings push ONLY 1-4 proxy tiers (10x-20x faster!),
    //    Fractured buildings push occluded-culled & frustum-culled blocks!
    const drawList = [];
    const vd = camera.viewDir();
    const xOut = vd.x >= 0 ? 1 : -1;
    const yOut = vd.y >= 0 ? 1 : -1;
    const blockGrid = world.blockGrid;

    const sameFootprint = (a, b) =>
      b &&
      b.alive &&
      b.buildingId === a.buildingId &&
      !!b.collapsing === !!a.collapsing &&
      Math.abs((b.sagZ || 0) - (a.sagZ || 0)) < 0.08 &&
      Math.abs(b.w - a.w) < 0.08 &&
      Math.abs(b.d - a.d) < 0.08 &&
      Math.abs(b.h - a.h) < 0.08;

    const bldgList = world.city.buildingList;
    for (let bi = 0; bi < bldgList.length; bi++) {
      const bldg = bldgList[bi];

      if (!bldg.fractured) {
        // Ultra-fast intact architectural proxy tiers!
        const bd = bldg.bounds;
        const cp = camera.project(bd.cx, bd.cy, bd.cz);
        const pad = Math.max(bd.maxX - bd.minX, bd.maxY - bd.minY, bd.maxZ) * camera.zoom + 90;
        if (cp.x < -pad || cp.x > w + pad || cp.y < -pad || cp.y > h + pad) continue;

        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          const tcx = (t.x0 + t.x1) * 0.5;
          const tcy = (t.y0 + t.y1) * 0.5;
          const tcz = (t.z0 + t.z1) * 0.5;
          drawList.push({
            kind: 'proxy',
            depth: camera.depth(tcx, tcy, tcz),
            obj: t,
          });
        }
        continue;
      }

      // Fractured building: render visible exterior voxel blocks with integer-key occlusion culling
      const blocks = bldg.blocks;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;

        const nbUp = blockGrid.get(packGridKey(b.gx, b.gy, b.gz + 1));
        if (sameFootprint(b, nbUp)) {
          const nbX = blockGrid.get(packGridKey(b.gx + xOut, b.gy, b.gz));
          const nbY = blockGrid.get(packGridKey(b.gx, b.gy + yOut, b.gz));
          if (sameFootprint(b, nbX) && sameFootprint(b, nbY)) {
            continue;
          }
        }

        const swayScale = b.gz * 0.11;
        const sx = b.x + (b.sagX || 0) + bldg.swayX * swayScale;
        const sy = b.y + (b.sagY || 0) + bldg.swayY * swayScale;
        const sz = Math.max(0, b.z + (b.sagZ || 0));

        const sp = camera.project(sx, sy, sz + b.h * 0.5);
        if (sp.x < -75 || sp.x > w + 75 || sp.y < -90 || sp.y > h + 90) continue;

        const jitter =
          b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.12)
            ? Math.sin(this.time * 75 + b.id) * 0.045
            : 0;
        const depth = camera.depth(sx, sy, sz + b.h * 0.5);
        drawList.push({
          kind: 'block',
          depth,
          obj: b,
          x: sx + jitter,
          y: sy - jitter,
          z: sz,
        });
      }
    }

    // Settled rubble (with shrink & fade!)
    for (let i = 0; i < world.rubble.length; i++) {
      const r = world.rubble[i];
      drawList.push({
        kind: 'rubble',
        depth: camera.depth(r.x, r.y, r.h * 0.5) - 0.04,
        obj: r,
      });
    }

    // Tumbling 3D debris prisms
    for (let i = 0; i < world.debris.length; i++) {
      const d = world.debris[i];
      drawList.push({
        kind: 'debris',
        depth: camera.depth(d.x, d.y, d.z),
        obj: d,
      });
    }

    // Minimalist street cars
    for (let i = 0; i < world.city.cars.length; i++) {
      const c = world.city.cars[i];
      if (!c.alive) continue;
      drawList.push({
        kind: 'car',
        depth: camera.depth(c.x, c.y, c.z + 0.16),
        obj: c,
      });
    }

    // Falling shells / meteors / bunker drills
    for (let i = 0; i < weapons.shells.length; i++) {
      const s = weapons.shells[i];
      if (s.t < 0) continue;
      drawList.push({
        kind: 'shell',
        depth: camera.depth(s.x, s.y, s.z) + 0.5,
        obj: s,
      });
    }

    // Head-on rockets & autocannon rounds
    for (let i = 0; i < weapons.directProjectiles.length; i++) {
      const p = weapons.directProjectiles[i];
      if (p.delay > 0) continue;
      drawList.push({
        kind: 'direct',
        depth: camera.depth(p.x, p.y, p.z) + 0.4,
        obj: p,
      });
    }

    // Kinetic Rams
    for (let i = 0; i < weapons.rams.length; i++) {
      const r = weapons.rams[i];
      drawList.push({
        kind: 'ram',
        depth: camera.depth(r.x, r.y, r.z) + 0.3,
        obj: r,
      });
    }

    // Particles
    for (let i = 0; i < world.particles.length; i++) {
      const p = world.particles[i];
      drawList.push({
        kind: 'particle',
        depth: camera.depth(p.x, p.y, p.z) + 0.15,
        obj: p,
      });
    }

    drawList.sort((a, b) => a.depth - b.depth);

    const lineScale = clamp(camera.zoom / 18, 0.65, 1.35);
    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      switch (item.kind) {
        case 'proxy':
          this._drawProxyTier(ctx, item.obj, camera, vd, theme, lineScale);
          break;
        case 'block':
          this._drawBlock(ctx, item.obj, item.x, item.y, item.z, camera, vd, theme, lineScale, blockGrid);
          break;
        case 'rubble':
          this._drawRubble(ctx, item.obj, camera, theme, lineScale);
          break;
        case 'debris':
          this._drawDebris3D(ctx, item.obj, camera, vd, theme, lineScale);
          break;
        case 'car':
          this._drawCar(ctx, item.obj, camera, theme, lineScale);
          break;
        case 'shell':
          this._drawShell(ctx, item.obj, camera, theme);
          break;
        case 'direct':
          this._drawDirectProjectile(ctx, item.obj, camera, theme);
          break;
        case 'ram':
          this._drawRam(ctx, item.obj, camera, theme);
          break;
        case 'particle':
          this._drawParticle(ctx, item.obj, camera, theme);
          break;
      }
    }

    // 8. Foreground weapon overlays: Railgun beams, Shock Walls, Plasma Saw, Bunker Drills, C4, Orbital Laser, Jets, Singularities, Mushrooms, Hold-to-Aim
    this._drawRailBeams(ctx, weapons, camera, theme);
    this._drawSonicWalls(ctx, weapons, camera, theme);
    this._drawSawOverlay(ctx, weapons, camera, theme);
    this._drawDrills(ctx, weapons, camera, theme);
    this._drawC4Overlay(ctx, weapons, camera, theme);
    this._drawLaserOverlay(ctx, weapons, camera, theme);
    this._drawJetsOverlay(ctx, weapons, camera, theme);
    this._drawVortexOverlay(ctx, weapons, camera, theme);
    this._drawMushroomsOverlay(ctx, weapons, camera, theme);
    this._drawAimPreview(ctx, weapons, camera, theme, false);

    // 9. Rewind Mode subtle minimalist architectural viewfinder border
    if (world.rewinding) {
      this._drawRewindOverlay(ctx, w, h, theme);
    }

    // 10. Nova flash / monochrome inversion frame
    if (world.flashInvert > 0.15) {
      ctx.save();
      ctx.globalCompositeOperation = 'difference';
      ctx.fillStyle = `rgba(255,255,255,${clamp(world.flashInvert * 0.85, 0, 0.85)})`;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    } else if (world.flash > 0.01) {
      ctx.fillStyle =
        this.themeName === 'light'
          ? `rgba(255,252,245,${world.flash * 0.55})`
          : `rgba(248,113,113,${world.flash * 0.35})`;
      ctx.fillRect(0, 0, w, h);
    }

    ctx.restore();
  }

  _drawRewindOverlay(ctx, w, h, theme) {
    ctx.save();
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 2;
    const pad = 10;
    const arm = 22;
    // Minimalist corner viewfinder brackets
    ctx.beginPath();
    ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad);
    ctx.moveTo(w - pad - arm, pad); ctx.lineTo(w - pad, pad); ctx.lineTo(w - pad, pad + arm);
    ctx.moveTo(pad, h - pad - arm); ctx.lineTo(pad, h - pad); ctx.lineTo(pad + arm, h - pad);
    ctx.moveTo(w - pad - arm, h - pad); ctx.lineTo(w - pad, h - pad); ctx.lineTo(w - pad, h - pad - arm);
    ctx.stroke();

    // Whisper-light animated tape tracking line
    const scanY = (h - ((this.time * 180) % h));
    ctx.strokeStyle = theme.vermilion;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, scanY);
    ctx.lineTo(w, scanY);
    ctx.stroke();
    ctx.restore();
  }

  _drawDraftingGrid(ctx, camera, theme) {
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const span = WORLD_HALF + 14;
    const step = 5;
    ctx.beginPath();
    for (let i = -span; i <= span; i += step) {
      const a = camera.project(i, -span, 0);
      const b = camera.project(i, span, 0);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      const c = camera.project(-span, i, 0);
      const d = camera.project(span, i, 0);
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
    }
    ctx.stroke();
  }

  _drawCityBase(ctx, city, camera, theme) {
    const S = WORLD_HALF + 1.0;
    const thick = 1.45;

    const p00 = camera.project(-S, -S, 0);
    const p10 = camera.project(S, -S, 0);
    const p11 = camera.project(S, S, 0);
    const p01 = camera.project(-S, S, 0);

    const b00 = camera.project(-S, -S, -thick);
    const b10 = camera.project(S, -S, -thick);
    const b11 = camera.project(S, S, -thick);
    const b01 = camera.project(-S, S, -thick);

    const vd = camera.viewDir();
    const plinthFaces = [];
    if (vd.x >= 0) plinthFaces.push({ pts: [p10, p11, b11, b10], fill: theme.islandSideR });
    else plinthFaces.push({ pts: [p01, p00, b00, b01], fill: theme.islandSideL });
    if (vd.y >= 0) plinthFaces.push({ pts: [p11, p01, b01, b11], fill: theme.islandSideL });
    else plinthFaces.push({ pts: [p00, p10, b10, b00], fill: theme.islandSideR });

    for (const f of plinthFaces) {
      ctx.beginPath();
      ctx.moveTo(f.pts[0].x, f.pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(f.pts[i].x, f.pts[i].y);
      ctx.closePath();
      ctx.fillStyle = f.fill;
      ctx.fill();
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.moveTo(p00.x, p00.y);
    ctx.lineTo(p10.x, p10.y);
    ctx.lineTo(p11.x, p11.y);
    ctx.lineTo(p01.x, p01.y);
    ctx.closePath();
    ctx.fillStyle = theme.islandTop;
    ctx.fill();
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.save();
    ctx.clip();

    for (const pk of city.parks) {
      this._fillQuad(ctx, camera, pk.minX, pk.minY, pk.maxX, pk.maxY, 0, theme.park, theme.inkSoft, 0.9);
    }

    for (const r of city.roads) {
      const hw = r.width * 0.5;
      if (r.axis === 'x') {
        this._fillQuad(ctx, camera, r.pos - hw, -S, r.pos + hw, S, 0, theme.road, theme.inkSoft, 0.8);
        const a = camera.project(r.pos, -S, 0);
        const b = camera.project(r.pos, S, 0);
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = theme.roadLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      } else {
        this._fillQuad(ctx, camera, -S, r.pos - hw, S, r.pos + hw, 0, theme.road, theme.inkSoft, 0.8);
        const a = camera.project(-S, r.pos, 0);
        const b = camera.project(S, r.pos, 0);
        ctx.save();
        ctx.setLineDash([5, 6]);
        ctx.strokeStyle = theme.roadLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.restore();
      }
    }

    if (city.river.enabled) {
      const hw = city.river.width * 0.5;
      const pos = city.river.pos;
      if (city.river.axis === 'x') {
        this._fillQuad(ctx, camera, pos - hw, -S, pos + hw, S, 0, theme.water, theme.ink, 1.1);
        ctx.strokeStyle = theme.waterRipple;
        ctx.lineWidth = 1;
        for (let y = -S + 1; y < S; y += 2.6) {
          const shift = Math.sin(this.time * 1.6 + y) * 0.25;
          const a = camera.project(pos - 0.6 + shift, y, 0);
          const b = camera.project(pos + 0.6 + shift, y + 0.9, 0);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      } else {
        this._fillQuad(ctx, camera, -S, pos - hw, S, pos + hw, 0, theme.water, theme.ink, 1.1);
        ctx.strokeStyle = theme.waterRipple;
        ctx.lineWidth = 1;
        for (let x = -S + 1; x < S; x += 2.6) {
          const shift = Math.sin(this.time * 1.6 + x) * 0.25;
          const a = camera.project(x, pos - 0.6 + shift, 0);
          const b = camera.project(x + 0.9, pos + 0.6 + shift, 0);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }

    ctx.restore();
  }

  _fillQuad(ctx, camera, x0, y0, x1, y1, z, fill, stroke = null, lw = 1) {
    const a = camera.project(x0, y0, z);
    const b = camera.project(x1, y0, z);
    const c = camera.project(x1, y1, z);
    const d = camera.project(x0, y1, z);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lw;
      ctx.stroke();
    }
  }

  _drawCraters(ctx, craters, camera, theme) {
    for (let i = 0; i < craters.length; i++) {
      const c = craters[i];
      if (c.alpha <= 0.01) continue;
      const rad = c.r * (c.scale ?? 1);
      ctx.save();
      ctx.globalAlpha = clamp(c.alpha, 0, 1);

      ctx.beginPath();
      const segs = 12;
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const wobble = 0.82 + 0.22 * Math.sin(ang * 3 + c.seed);
        const p = camera.project(c.x + Math.cos(ang) * rad * wobble, c.y + Math.sin(ang) * rad * wobble, 0);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = this.themeName === 'light' ? 'rgba(28, 28, 32, 0.24)' : 'rgba(5, 6, 8, 0.62)';
      ctx.fill();
      ctx.strokeStyle = theme.inkSoft;
      ctx.lineWidth = 0.85;
      ctx.stroke();

      ctx.beginPath();
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const p = camera.project(c.x + Math.cos(ang) * rad * 0.45, c.y + Math.sin(ang) * rad * 0.45, 0);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = this.themeName === 'light' ? 'rgba(22, 23, 26, 0.4)' : 'rgba(0, 0, 0, 0.78)';
      ctx.fill();
      ctx.restore();
    }
  }

  // Single-pass batched ground shadows (ONE beginPath + ONE fill for the whole city!)
  _drawGroundShadows(ctx, city, camera, theme) {
    ctx.fillStyle = theme.shadow;
    const sunDx = 0.42;
    const sunDy = 0.28;
    const limit = WORLD_HALF + 0.8;
    const bldgList = city.buildingList;

    ctx.beginPath();
    for (let bi = 0; bi < bldgList.length; bi++) {
      const bldg = bldgList[bi];
      if (!bldg.fractured) {
        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          const sx0 = t.x0 + t.z1 * sunDx;
          const sy0 = t.y0 + t.z1 * sunDy;
          const sx1 = t.x1 + t.z1 * sunDx;
          const sy1 = t.y1 + t.z1 * sunDy;
          if (Math.abs(sx0) > limit && Math.abs(sx1) > limit) continue;
          const a = camera.project(sx0, sy0, 0);
          const c1 = camera.project(sx1, sy0, 0);
          const c2 = camera.project(sx1, sy1, 0);
          const d = camera.project(sx0, sy1, 0);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c1.x, c1.y);
          ctx.lineTo(c2.x, c2.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
        }
      } else {
        const blocks = bldg.blocks;
        for (let i = 0; i < blocks.length; i++) {
          const b = blocks[i];
          if (!b.alive) continue;
          if (b.gz > 0 && !b.rooftop && b.gz % 3 !== 0) continue;
          const topZ = Math.max(0, b.z + (b.sagZ || 0)) + b.h;
          const sx0 = b.x - b.w * 0.5 + topZ * sunDx;
          const sy0 = b.y - b.d * 0.5 + topZ * sunDy;
          const sx1 = b.x + b.w * 0.5 + topZ * sunDx;
          const sy1 = b.y + b.d * 0.5 + topZ * sunDy;
          if (Math.abs(sx0) > limit || Math.abs(sy0) > limit) continue;
          const a = camera.project(sx0, sy0, 0);
          const c1 = camera.project(sx1, sy0, 0);
          const c2 = camera.project(sx1, sy1, 0);
          const d = camera.project(sx0, sy1, 0);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(c1.x, c1.y);
          ctx.lineTo(c2.x, c2.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
        }
      }
    }
    ctx.fill();
  }

  _drawGroundWaves(ctx, world, weapons, camera, theme) {
    for (const s of world.shockwaves) {
      ctx.save();
      ctx.strokeStyle = s.color === 'vermilion' ? theme.vermilion : theme.ink;
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.lineWidth = s.width;
      this._strokeIsoCircle(ctx, camera, s.x, s.y, s.z, s.r, 28);
      ctx.restore();
    }
    for (const q of weapons.quakes) {
      const alpha = clamp(1 - q.r / q.maxR, 0, 1);
      ctx.save();
      ctx.strokeStyle = theme.ink;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.1;
      this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r, 36);
      if (q.r > 1.5) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.lineWidth = 1.1;
        this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r - 1.4, 32);
      }
      ctx.restore();
    }
  }

  _strokeIsoCircle(ctx, camera, cx, cy, cz, r, segs = 28) {
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const p = camera.project(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
  }

  // Draw an intact multi-story architectural proxy tier in ONE fast vector pass (looks identical to fractured silhouette!)
  _drawProxyTier(ctx, t, camera, vd, theme, lineScale) {
    const mat = MATERIALS[t.material] || MATERIALS.concrete;
    const palette = mat[this.themeName];

    const t00 = camera.project(t.x0, t.y0, t.z1);
    const t10 = camera.project(t.x1, t.y0, t.z1);
    const t11 = camera.project(t.x1, t.y1, t.z1);
    const t01 = camera.project(t.x0, t.y1, t.z1);

    const b00 = camera.project(t.x0, t.y0, t.z0);
    const b10 = camera.project(t.x1, t.y0, t.z0);
    const b11 = camera.project(t.x1, t.y1, t.z0);
    const b01 = camera.project(t.x0, t.y1, t.z0);

    const xFace =
      vd.x >= 0
        ? { pts: [t10, t11, b11, b10], fill: palette.right }
        : { pts: [t01, t00, b00, b01], fill: palette.left };
    const yFace =
      vd.y >= 0
        ? { pts: [t11, t01, b01, b11], fill: palette.left }
        : { pts: [t00, t10, b10, b00], fill: palette.right };

    const strokeW = 1.2 * lineScale;
    const seamW = 0.6 * lineScale;
    const floors = t.floors || 1;
    const drawBands = floors > 1 && camera.zoom > 8.5 && (t.style === 'windows' || t.style === 'vertical');

    for (let fi = 0; fi < 2; fi++) {
      const face = fi === 0 ? xFace : yFace;
      const p = face.pts;

      // Solid architectural matte wall fill
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.fillStyle = face.fill;
      ctx.fill();

      // Subtle continuous horizontal floor lines (batched in ONE stroke!)
      if (drawBands) {
        ctx.strokeStyle = theme.windowLine;
        ctx.lineWidth = seamW;
        ctx.beginPath();
        const step = floors > 14 && camera.zoom < 12 ? 2 : 1;
        for (let f = step; f < floors; f += step) {
          const v = f / floors;
          ctx.moveTo(p[0].x + (p[3].x - p[0].x) * v, p[0].y + (p[3].y - p[0].y) * v);
          ctx.lineTo(p[1].x + (p[2].x - p[1].x) * v, p[1].y + (p[2].y - p[1].y) * v);
        }
        ctx.stroke();
      }

      // Subtle concrete lobby ground-floor strip matching materialized blocks
      if (t.isLobbyBase && floors >= 3) {
        const vLobby = (floors - 1) / floors;
        const lx0 = p[0].x + (p[3].x - p[0].x) * vLobby;
        const ly0 = p[0].y + (p[3].y - p[0].y) * vLobby;
        const lx1 = p[1].x + (p[2].x - p[1].x) * vLobby;
        const ly1 = p[1].y + (p[2].y - p[1].y) * vLobby;
        const lobbyPal = MATERIALS.concrete[this.themeName];
        ctx.beginPath();
        ctx.moveTo(lx0, ly0);
        ctx.lineTo(lx1, ly1);
        ctx.lineTo(p[2].x, p[2].y);
        ctx.lineTo(p[3].x, p[3].y);
        ctx.closePath();
        ctx.fillStyle = fi === 0 ? (vd.x >= 0 ? lobbyPal.right : lobbyPal.left) : (vd.y >= 0 ? lobbyPal.left : lobbyPal.right);
        ctx.fill();
      }

      // Crisp bold outer silhouette outline
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = strokeW;
      ctx.stroke();
    }

    // Crisp flat rooftop plane
    ctx.beginPath();
    ctx.moveTo(t00.x, t00.y);
    ctx.lineTo(t10.x, t10.y);
    ctx.lineTo(t11.x, t11.y);
    ctx.lineTo(t01.x, t01.y);
    ctx.closePath();
    ctx.fillStyle = palette.top;
    ctx.fill();
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }

  _drawBlock(ctx, b, bx, by, bz, camera, vd, theme, lineScale, blockGrid) {
    const mat = MATERIALS[b.material] || MATERIALS.concrete;
    const palette = mat[this.themeName];

    const hw = b.w >= 0.9 ? 0.506 : b.w * 0.5;
    const hd = b.d >= 0.9 ? 0.506 : b.d * 0.5;
    const x0 = bx - hw;
    const x1 = bx + hw;
    const y0 = by - hd;
    const y1 = by + hd;
    const z0 = bz;
    const z1 = bz + b.h + 0.008;

    const sameFootprint = (nb) =>
      nb &&
      nb.alive &&
      nb.buildingId === b.buildingId &&
      !!nb.collapsing === !!b.collapsing &&
      Math.abs((nb.sagZ || 0) - (b.sagZ || 0)) < 0.08 &&
      Math.abs(nb.w - b.w) < 0.08 &&
      Math.abs(nb.d - b.d) < 0.08 &&
      Math.abs(nb.h - b.h) < 0.08;
    const getNb = (dx, dy, dz) => {
      const nb = blockGrid.get(packGridKey(b.gx + dx, b.gy + dy, b.gz + dz));
      return sameFootprint(nb) ? nb : null;
    };

    const t00 = camera.project(x0, y0, z1);
    const t10 = camera.project(x1, y0, z1);
    const t11 = camera.project(x1, y1, z1);
    const t01 = camera.project(x0, y1, z1);

    const b00 = camera.project(x0, y0, z0);
    const b10 = camera.project(x1, y0, z0);
    const b11 = camera.project(x1, y1, z0);
    const b01 = camera.project(x0, y1, z0);

    const scorch = b.scorch;
    const topFill = mixHex(palette.top, theme.scorch, scorch * 0.62);
    const leftFill = mixHex(palette.left, theme.scorch, scorch * 0.68);
    const rightFill = mixHex(palette.right, theme.scorch, scorch * 0.72);

    const strokeW = 1.2 * lineScale;
    const seamW = 0.6 * lineScale;
    const damaged = b.hp < b.maxHp * 0.8 || b.collapsing;
    const critical = b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.14) || b.hp < b.maxHp * 0.36;
    const inkColor = (b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.1)) ? theme.vermilion : theme.ink;

    const nbUp = getNb(0, 0, 1);
    const nbDn = getNb(0, 0, -1);
    const nbPX = getNb(1, 0, 0);
    const nbNX = getNb(-1, 0, 0);
    const nbPY = getNb(0, 1, 0);
    const nbNY = getNb(0, -1, 0);

    const xOut = vd.x >= 0 ? 1 : -1;
    const xOccluded = xOut > 0 ? nbPX : nbNX;
    const yOut = vd.y >= 0 ? 1 : -1;
    const yOccluded = yOut > 0 ? nbPY : nbNY;

    const sideFaces = [];
    if (!xOccluded) {
      sideFaces.push(
        xOut > 0
          ? {
              pts: [t10, t11, b11, b10],
              fill: rightFill,
              hasL: !!(nbNY && !getNb(1, -1, 0)),
              hasR: !!(nbPY && !getNb(1, 1, 0)),
              hasTop: !!(nbUp && !getNb(1, 0, 1)),
              hasBot: !!(nbDn && !getNb(1, 0, -1)),
            }
          : {
              pts: [t01, t00, b00, b01],
              fill: leftFill,
              hasL: !!(nbPY && !getNb(-1, 1, 0)),
              hasR: !!(nbNY && !getNb(-1, -1, 0)),
              hasTop: !!(nbUp && !getNb(-1, 0, 1)),
              hasBot: !!(nbDn && !getNb(-1, 0, -1)),
            }
      );
    }
    if (!yOccluded) {
      sideFaces.push(
        yOut > 0
          ? {
              pts: [t11, t01, b01, b11],
              fill: leftFill,
              hasL: !!(nbPX && !getNb(1, 1, 0)),
              hasR: !!(nbNX && !getNb(-1, 1, 0)),
              hasTop: !!(nbUp && !getNb(0, 1, 1)),
              hasBot: !!(nbDn && !getNb(0, 1, -1)),
            }
          : {
              pts: [t00, t10, b10, b00],
              fill: rightFill,
              hasL: !!(nbNX && !getNb(-1, -1, 0)),
              hasR: !!(nbPX && !getNb(1, -1, 0)),
              hasTop: !!(nbUp && !getNb(0, -1, 1)),
              hasBot: !!(nbDn && !getNb(0, -1, -1)),
            }
      );
    }

    for (const face of sideFaces) {
      const p = face.pts;
      ctx.beginPath();
      ctx.moveTo(p[0].x, p[0].y);
      ctx.lineTo(p[1].x, p[1].y);
      ctx.lineTo(p[2].x, p[2].y);
      ctx.lineTo(p[3].x, p[3].y);
      ctx.closePath();
      ctx.fillStyle = face.fill;
      ctx.fill();

      if (camera.zoom > 11 && (b.style === 'windows' || b.style === 'vertical')) {
        ctx.strokeStyle = theme.windowLine;
        ctx.lineWidth = seamW;
        ctx.beginPath();
        if (b.style === 'windows') {
          const tA = 0.38;
          const tB = 0.64;
          ctx.moveTo(p[0].x + (p[3].x - p[0].x) * tA, p[0].y + (p[3].y - p[0].y) * tA);
          ctx.lineTo(p[1].x + (p[2].x - p[1].x) * tA, p[1].y + (p[2].y - p[1].y) * tA);
          ctx.moveTo(p[0].x + (p[3].x - p[0].x) * tB, p[0].y + (p[3].y - p[0].y) * tB);
          ctx.lineTo(p[1].x + (p[2].x - p[1].x) * tB, p[1].y + (p[2].y - p[1].y) * tB);
        } else {
          for (const f of [0.33, 0.66]) {
            ctx.moveTo(p[0].x + (p[1].x - p[0].x) * f, p[0].y + (p[1].y - p[0].y) * f);
            ctx.lineTo(p[3].x + (p[2].x - p[3].x) * f, p[3].y + (p[2].y - p[3].y) * f);
          }
        }
        ctx.stroke();
      }

      if (damaged) {
        this._drawCrack(ctx, p, b.crackSeed, critical, theme, lineScale);
      }

      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      if (!face.hasTop) { ctx.moveTo(p[0].x, p[0].y); ctx.lineTo(p[1].x, p[1].y); }
      if (!face.hasR) { ctx.moveTo(p[1].x, p[1].y); ctx.lineTo(p[2].x, p[2].y); }
      if (!face.hasBot) { ctx.moveTo(p[2].x, p[2].y); ctx.lineTo(p[3].x, p[3].y); }
      if (!face.hasL) { ctx.moveTo(p[3].x, p[3].y); ctx.lineTo(p[0].x, p[0].y); }
      ctx.stroke();

      if (face.hasTop) {
        ctx.strokeStyle = theme.windowLine;
        ctx.lineWidth = seamW;
        ctx.beginPath();
        ctx.moveTo(p[0].x, p[0].y);
        ctx.lineTo(p[1].x, p[1].y);
        ctx.stroke();
      }
    }

    if (!nbUp) {
      ctx.beginPath();
      ctx.moveTo(t00.x, t00.y);
      ctx.lineTo(t10.x, t10.y);
      ctx.lineTo(t11.x, t11.y);
      ctx.lineTo(t01.x, t01.y);
      ctx.closePath();
      ctx.fillStyle = topFill;
      ctx.fill();

      const topHasNY = !!(nbNY && !getNb(0, -1, 1));
      const topHasPX = !!(nbPX && !getNb(1, 0, 1));
      const topHasPY = !!(nbPY && !getNb(0, 1, 1));
      const topHasNX = !!(nbNX && !getNb(-1, 0, 1));

      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      if (!topHasNY) { ctx.moveTo(t00.x, t00.y); ctx.lineTo(t10.x, t10.y); }
      if (!topHasPX) { ctx.moveTo(t10.x, t10.y); ctx.lineTo(t11.x, t11.y); }
      if (!topHasPY) { ctx.moveTo(t11.x, t11.y); ctx.lineTo(t01.x, t01.y); }
      if (!topHasNX) { ctx.moveTo(t01.x, t01.y); ctx.lineTo(t00.x, t00.y); }
      ctx.stroke();

      if (b.burn > 0) {
        const cx = (t00.x + t11.x) * 0.5;
        const cy = (t00.y + t11.y) * 0.5;
        ctx.fillStyle = theme.vermilion;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2 * lineScale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawCrack(ctx, p, seed, critical, theme, lineScale) {
    const u1 = 0.25 + ((seed & 255) / 255) * 0.5;
    const v1 = 0.2 + (((seed >> 8) & 255) / 255) * 0.3;
    const u2 = clamp(u1 + (((seed >> 16) & 255) / 255 - 0.5) * 0.5, 0.1, 0.9);
    const v2 = clamp(v1 + 0.35, 0.4, 0.92);

    const interp = (u, v) => {
      const topX = p[0].x + (p[1].x - p[0].x) * u;
      const topY = p[0].y + (p[1].y - p[0].y) * u;
      const botX = p[3].x + (p[2].x - p[3].x) * u;
      const botY = p[3].y + (p[2].y - p[3].y) * u;
      return { x: topX + (botX - topX) * v, y: topY + (botY - topY) * v };
    };

    const a = interp(u1, 0.08);
    const m = interp((u1 + u2) * 0.5 + 0.08, (v1 + v2) * 0.5);
    const b = interp(u2, v2);

    ctx.strokeStyle = critical ? theme.vermilion : theme.ink;
    ctx.lineWidth = (critical ? 1.15 : 0.85) * lineScale;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(m.x, m.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Settled broken rubble chunk with smooth shrink & fade!
  _drawRubble(ctx, r, camera, theme, lineScale) {
    const scale = r.scale ?? 1;
    const alpha = r.alpha ?? 1;
    if (alpha <= 0.01 || scale <= 0.02) return;

    const mat = MATERIALS[r.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];
    const cos = Math.cos(r.yaw);
    const sin = Math.sin(r.yaw);
    const hw = r.w * 0.5 * scale;
    const hd = r.d * 0.5 * scale;
    const rh = r.h * scale;

    const corners = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([lx, ly]) => ({
      wx: r.x + lx * cos - ly * sin,
      wy: r.y + lx * sin + ly * cos,
    }));

    const top = corners.map((c) => camera.project(c.wx, c.wy, rh));
    const bot = corners.map((c) => camera.project(c.wx, c.wy, 0));

    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.fillStyle = mixHex(pal.right, theme.scorch, r.scorch * 0.65);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.85 * lineScale;

    for (let i = 0; i < 4; i++) {
      const ni = (i + 1) & 3;
      if (bot[i].y + bot[ni].y >= top[i].y + top[ni].y) {
        ctx.beginPath();
        ctx.moveTo(top[i].x, top[i].y);
        ctx.lineTo(top[ni].x, top[ni].y);
        ctx.lineTo(bot[ni].x, bot[ni].y);
        ctx.lineTo(bot[i].x, bot[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.beginPath();
    ctx.moveTo(top[0].x, top[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(top[i].x, top[i].y);
    ctx.closePath();
    ctx.fillStyle = mixHex(pal.top, theme.scorch, r.scorch * 0.6);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawDebris3D(ctx, d, camera, vd, theme, lineScale) {
    const mat = MATERIALS[d.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];

    if (d.z > 0.2 && d.z < 18) {
      const sh = camera.project(d.x + d.z * 0.3, d.y + d.z * 0.2, 0);
      const rad = Math.max(1.4, d.w * camera.zoom * 0.28 * clamp(1 - d.z / 20, 0.25, 1));
      ctx.fillStyle = theme.shadow;
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, rad, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const proj = new Array(8);
    for (let i = 0; i < 8; i++) {
      const v = CUBE_VERTS[i];
      const rot = rotatePoint3D(v[0] * d.w, v[1] * d.d, v[2] * d.h, d.rx, d.ry, d.rz);
      proj[i] = camera.project(d.x + rot.x, d.y + rot.y, d.z + rot.z);
    }

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.95 * lineScale;

    for (let f = 0; f < 6; f++) {
      const face = CUBE_FACES[f];
      const nRot = rotatePoint3D(face.n[0], face.n[1], face.n[2], d.rx, d.ry, d.rz);
      if (nRot.x * vd.x + nRot.y * vd.y + nRot.z * vd.z <= 0.01) continue;

      const shadeColor =
        nRot.z > 0.45 ? pal.top : nRot.x * 0.5 - nRot.y * 0.5 > 0 ? pal.left : pal.right;

      const p0 = proj[face.idx[0]];
      const p1 = proj[face.idx[1]];
      const p2 = proj[face.idx[2]];
      const p3 = proj[face.idx[3]];

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.lineTo(p3.x, p3.y);
      ctx.closePath();
      ctx.fillStyle = mixHex(shadeColor, theme.scorch, d.scorch * 0.65);
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawCar(ctx, c, camera, theme, lineScale) {
    const w = c.axis === 'x' ? 0.36 : 0.66;
    const d = c.axis === 'x' ? 0.66 : 0.36;
    const h = 0.3;
    const x0 = c.x - w * 0.5, x1 = c.x + w * 0.5;
    const y0 = c.y - d * 0.5, y1 = c.y + d * 0.5;
    const z0 = c.z, z1 = c.z + h;

    const t00 = camera.project(x0, y0, z1);
    const t10 = camera.project(x1, y0, z1);
    const t11 = camera.project(x1, y1, z1);
    const t01 = camera.project(x0, y1, z1);
    const b11 = camera.project(x1, y1, z0);
    const b10 = camera.project(x1, y0, z0);
    const b01 = camera.project(x0, y1, z0);

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.85 * lineScale;
    ctx.fillStyle = c.tone === 'accent' ? theme.carAccent : theme.carFill;

    ctx.beginPath();
    ctx.moveTo(t10.x, t10.y); ctx.lineTo(t11.x, t11.y); ctx.lineTo(b11.x, b11.y); ctx.lineTo(b10.x, b10.y);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t11.x, t11.y); ctx.lineTo(t01.x, t01.y); ctx.lineTo(b01.x, b01.y); ctx.lineTo(b11.x, b11.y);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t00.x, t00.y); ctx.lineTo(t10.x, t10.y); ctx.lineTo(t11.x, t11.y); ctx.lineTo(t01.x, t01.y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  _drawShell(ctx, s, camera, theme) {
    const p = camera.project(s.x, s.y, s.z);
    const tail = camera.project(
      s.x - (s.tx - s.sx) * 0.08,
      s.y - (s.ty - s.sy) * 0.08,
      s.z + 2.4
    );
    const ground = camera.project(s.tx, s.ty, s.tz);

    ctx.save();
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    this._strokeIsoCircle(ctx, camera, s.tx, s.ty, s.tz, s.kind === 'nuke' ? 3.8 : 1.2, 18);
    ctx.restore();

    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = s.kind === 'nuke' ? 2.8 : 1.8;
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ctx.fillStyle = theme.ink;
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.kind === 'nuke' ? 5.5 : 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = theme.inkSoft;
    ctx.setLineDash([2, 4]);
    ctx.lineWidth = 0.85;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(ground.x, ground.y);
    ctx.stroke();
    ctx.restore();
  }

  _drawDirectProjectile(ctx, p, camera, theme) {
    const head = camera.project(p.x, p.y, p.z);
    if (p.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = p.kind === 'rocket' ? theme.vermilion : theme.amber;
      ctx.lineWidth = p.kind === 'rocket' ? 2.2 : 1.7;
      ctx.beginPath();
      for (let i = 0; i < p.trail.length; i++) {
        const pt = camera.project(p.trail[i].x, p.trail[i].y, p.trail[i].z);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.fillStyle = theme.ink;
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(head.x, head.y, p.kind === 'rocket' ? 3.5 : 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  _drawRailBeams(ctx, weapons, camera, theme) {
    for (const rb of weapons.railBeams) {
      const alpha = clamp(1 - rb.age / rb.duration, 0, 1);
      const a = camera.project(rb.x0, rb.y0, rb.z0);
      const b = camera.project(rb.x1, rb.y1, rb.z1);
      ctx.save();
      ctx.globalAlpha = alpha;
      // Outer crisp vermilion rail flash
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 7.5 * alpha;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // White-hot supersonic needle core
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4 * alpha;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawSonicWalls(ctx, weapons, camera, theme) {
    for (const sw of weapons.sonicWalls) {
      const alpha = clamp(1 - sw.age / sw.duration, 0, 1);
      const perpX = -sw.ny;
      const perpY = sw.nx;
      const hw = sw.halfWidth;
      ctx.save();
      for (const zOff of [0.6, 3.2, 6.2]) {
        const left = camera.project(sw.x - perpX * hw, sw.y - perpY * hw, zOff);
        const mid = camera.project(sw.x + sw.nx * 1.4, sw.y + sw.ny * 1.4, zOff);
        const right = camera.project(sw.x + perpX * hw, sw.y + perpY * hw, zOff);

        ctx.strokeStyle = zOff === 3.2 ? theme.vermilion : theme.ink;
        ctx.globalAlpha = alpha * (zOff === 3.2 ? 0.92 : 0.55);
        ctx.lineWidth = zOff === 3.2 ? 3.0 : 1.5;
        ctx.beginPath();
        ctx.moveTo(left.x, left.y);
        ctx.quadraticCurveTo(mid.x, mid.y, right.x, right.y);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  _drawSawOverlay(ctx, weapons, camera, theme) {
    if (weapons.saw.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      for (let i = 0; i < weapons.saw.trail.length; i++) {
        const t = weapons.saw.trail[i];
        const pt = camera.project(t.x, t.y, t.z);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (!weapons.saw.active) return;

    const a = camera.project(weapons.saw.ox, weapons.saw.oy, weapons.saw.z);
    const b = camera.project(weapons.saw.x, weapons.saw.y, weapons.saw.z);
    ctx.save();
    ctx.strokeStyle = theme.vermilion;
    ctx.globalAlpha = 0.38;
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  _drawDrills(ctx, weapons, camera, theme) {
    for (const dr of weapons.drills) {
      const pt = camera.project(dr.x, dr.y, dr.z);
      const pulse = 5 + Math.sin(this.time * 48) * 2.5;
      ctx.save();
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.8;
      this._strokeIsoCircle(ctx, camera, dr.x, dr.y, dr.z, 1.3 + (dr.age / dr.duration) * 1.4, 18);
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawRam(ctx, r, camera, theme) {
    for (let i = 0; i < r.trail.length; i++) {
      const tr = r.trail[i];
      const pt = camera.project(tr.x, tr.y, tr.z);
      const frac = i / r.trail.length;
      ctx.strokeStyle = theme.inkSoft;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r.r * camera.zoom * 0.42 * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    const sh = camera.project(r.x, r.y, 0);
    ctx.fillStyle = theme.shadow;
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, r.r * camera.zoom * 0.55, r.r * camera.zoom * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    const p = camera.project(r.x, r.y, r.z);
    const pxR = r.r * camera.zoom * 0.58;
    ctx.fillStyle = this.themeName === 'light' ? '#1e2024' : '#e5e7eb';
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = this.themeName === 'light' ? 'rgba(255,255,255,0.55)' : 'rgba(17,19,24,0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pxR * 0.68, -Math.PI * 0.82, -Math.PI * 0.38);
    ctx.stroke();
  }

  _drawParticle(ctx, p, camera, theme) {
    const pt = camera.project(p.x, p.y, p.z);
    const alpha = clamp(p.life / p.maxLife, 0, 1);

    if (p.kind === 'shard') {
      const s = p.size * camera.zoom;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = theme.glassFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y - s);
      ctx.lineTo(pt.x + s * 0.8, pt.y + s * 0.5);
      ctx.lineTo(pt.x - s * 0.6, pt.y + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    const r = Math.max(1.2, p.size * camera.zoom * 0.52);
    ctx.save();
    ctx.globalAlpha = p.kind === 'fire' ? alpha * 0.92 : alpha * 0.76;
    ctx.fillStyle =
      p.kind === 'fire' ? theme.fireFill : p.kind === 'dust' ? theme.dustFill : theme.smokeFill;
    ctx.strokeStyle = p.kind === 'fire' ? theme.ink : theme.inkSoft;
    ctx.lineWidth = p.kind === 'fire' ? 1.1 : 0.9;

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (p.kind === 'fire' && alpha > 0.45) {
      ctx.fillStyle = theme.fireCore;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawC4Overlay(ctx, weapons, camera, theme) {
    if (weapons.c4s.length === 0) return;

    if (weapons.c4s.length > 1) {
      ctx.save();
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      for (let i = 0; i < weapons.c4s.length; i++) {
        const pt = camera.project(weapons.c4s[i].x, weapons.c4s[i].y, weapons.c4s[i].z);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const c of weapons.c4s) {
      const pt = camera.project(c.x, c.y, c.z);
      const pulse = 0.5 + 0.5 * Math.sin(c.pulse);

      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.35 + pulse * 0.55;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '600 8px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(c.index).padStart(2, '0'), pt.x, pt.y + 0.5);
    }
  }

  _drawLaserOverlay(ctx, weapons, camera, theme) {
    if (weapons.laser.trail.length > 1) {
      ctx.save();
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i < weapons.laser.trail.length; i++) {
        const t = weapons.laser.trail[i];
        const pt = camera.project(t.x, t.y, t.z + 0.08);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    if (!weapons.laser.active) return;

    const hit = camera.project(weapons.laser.x, weapons.laser.y, weapons.laser.z);
    const sky = camera.project(weapons.laser.x, weapons.laser.y, weapons.laser.z + 42);

    ctx.save();
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 8.5;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(sky.x, sky.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();

    ctx.globalAlpha = 1;
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(sky.x, sky.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(sky.x, sky.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(hit.x, hit.y, 7 + Math.sin(this.time * 40) * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawJetsOverlay(ctx, weapons, camera, theme) {
    for (const j of weapons.jets) {
      const perpX = -j.ny;
      const perpY = j.nx;
      const drawDelta = (z, fill, stroke) => {
        const nose = camera.project(j.x + j.nx * 1.6, j.y + j.ny * 1.6, z);
        const wingL = camera.project(j.x - j.nx * 1.0 + perpX * 1.4, j.y - j.ny * 1.0 + perpY * 1.4, z);
        const wingR = camera.project(j.x - j.nx * 1.0 - perpX * 1.4, j.y - j.ny * 1.0 - perpY * 1.4, z);
        const tail = camera.project(j.x - j.nx * 0.55, j.y - j.ny * 0.55, z);
        ctx.beginPath();
        ctx.moveTo(nose.x, nose.y);
        ctx.lineTo(wingL.x, wingL.y);
        ctx.lineTo(tail.x, tail.y);
        ctx.lineTo(wingR.x, wingR.y);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
          ctx.strokeStyle = stroke;
          ctx.lineWidth = 1.4;
          ctx.stroke();
        }
      };
      drawDelta(0.05, theme.shadow, null);
      drawDelta(20.0, theme.bg, theme.ink);
    }
  }

  _drawVortexOverlay(ctx, weapons, camera, theme) {
    for (const v of weapons.vortices) {
      const pt = camera.project(v.x, v.y, v.z);
      const t = clamp(v.age / v.duration, 0, 1);
      const coreR = (10 + Math.sin(v.spin * 1.8) * 2.5) * (0.65 + t * 0.7);

      ctx.save();
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k === 0 ? theme.vermilion : theme.ink;
        ctx.lineWidth = k === 0 ? 1.5 : 1.05;
        ctx.beginPath();
        ctx.ellipse(
          pt.x, pt.y,
          coreR * (1.8 + k * 0.65),
          coreR * (0.65 + k * 0.25),
          v.spin * (k % 2 === 0 ? 0.6 : -0.45) + k,
          0, Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.fillStyle = this.themeName === 'light' ? '#111216' : '#000000';
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, coreR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  _drawMushroomsOverlay(ctx, weapons, camera, theme) {
    for (const m of weapons.mushrooms) {
      const t = clamp(m.age / m.duration, 0, 1);
      const rise = clamp(m.age / 2.2, 0, 1);
      const fade = t > 0.6 ? clamp(1 - (t - 0.6) / 0.4, 0, 1) : 1;
      const stemH = 2.6 + rise * 16.0;
      const capR = (2.5 + rise * 5.2) * (0.85 + t * 0.25);

      ctx.save();
      ctx.globalAlpha = fade * 0.9;

      for (let s = 0; s < 5; s++) {
        const z = 1.0 + (s / 5) * stemH;
        const pt = camera.project(m.x, m.y, z);
        const r = (1.0 + (s === 0 ? 0.7 : 0)) * camera.zoom * 0.55;
        ctx.fillStyle = theme.smokeFill;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const capPt = camera.project(m.x, m.y, stemH);
      const pxCap = capR * camera.zoom * 0.52;
      ctx.fillStyle = m.age < 1.2 ? theme.fireFill : theme.smokeFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(capPt.x, capPt.y, pxCap, pxCap * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = m.age < 1.5 ? theme.vermilion : theme.inkSoft;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(capPt.x, capPt.y + pxCap * 0.28, pxCap * 0.72, pxCap * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Live Hold-to-Aim & Head-On Trajectory Preview System!
  _drawAimPreview(ctx, weapons, camera, theme, groundPass) {
    const hover = weapons.hover;
    if (!hover && !weapons.aiming) return;
    const w = weapons.getActiveWeapon();
    const target = weapons.aiming ? weapons.aimCurrent : hover;
    if (!target) return;

    // Ground-pass draws flat blast radius contour ring under buildings
    if (groundPass) {
      if (w.mode === 'aim-point' || w.id === 'laser' || w.id === 'autocannon') {
        ctx.save();
        ctx.strokeStyle = weapons.aiming ? theme.vermilion : theme.inkSoft;
        ctx.lineWidth = weapons.aiming ? 1.85 : 1.1;
        ctx.setLineDash(weapons.aiming ? [6, 3] : [4, 4]);
        this._strokeIsoCircle(
          ctx,
          camera,
          target.x,
          target.y,
          Math.max(0.05, target.z),
          w.radius * (weapons.aiming ? 0.92 : 0.62),
          28
        );
        ctx.restore();
      }
      return;
    }

    // Foreground-pass draws crisp aiming trajectories, head-on laser sightlines & release lock-on reticles!
    ctx.save();

    if (w.mode === 'aim-dir' && weapons.aiming && weapons.aimStart) {
      const vec = weapons.computeHeadOnVector(weapons.aimStart, weapons.aimCurrent);
      const endDist = w.id === 'railgun' ? 42 : vec.customDrag ? Math.max(8, vec.dist) : 26;
      const ax = vec.ox;
      const ay = vec.oy;
      const az = Math.max(0.5, vec.oz);
      const bx = vec.customDrag && w.id !== 'railgun' ? vec.tx : vec.ox + vec.nx * endDist;
      const by = vec.customDrag && w.id !== 'railgun' ? vec.ty : vec.oy + vec.ny * endDist;
      const bz = Math.max(0.5, vec.tz);

      const pA = camera.project(ax, ay, az);
      const pB = camera.project(bx, by, bz);

      // Head-on sightline / vector trajectory
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = w.id === 'railgun' ? 2.4 : 2.0;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      // For Rockets, show the 5-missile spread fan!
      if (w.id === 'rockets') {
        const perpX = -vec.ny;
        const perpY = vec.nx;
        ctx.lineWidth = 1.0;
        ctx.globalAlpha = 0.55;
        for (const spread of [-1.4, 1.4]) {
          const sa = camera.project(ax + perpX * spread * 1.4, ay + perpY * spread * 1.4, az);
          const sb = camera.project(vec.tx + perpX * spread, vec.ty + perpY * spread, bz);
          ctx.beginPath();
          ctx.moveTo(sa.x, sa.y);
          ctx.lineTo(sb.x, sb.y);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }

      // Impact target ring on exact facade/elevation
      const pT = camera.project(vec.tx, vec.ty, bz);
      ctx.setLineDash([]);
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pT.x, pT.y, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Arrowhead along direction
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pB.x, pB.y);
      ctx.lineTo(pB.x - Math.cos(ang - 0.42) * 11, pB.y - Math.sin(ang - 0.42) * 11);
      ctx.lineTo(pB.x - Math.cos(ang + 0.42) * 11, pB.y - Math.sin(ang + 0.42) * 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Live head-on sightline while hovering Railgun / Rockets / Autocannon / Shock Wall / Plasma Saw!
    if ((w.id === 'railgun' || w.id === 'rockets' || w.id === 'autocannon' || w.id === 'shockwave' || w.id === 'saw') && hover) {
      const fwd = camera.forwardHorizontal();
      const tz = Math.max(0.55, hover.z);
      const pFrom = camera.project(hover.x - fwd.x * 18, hover.y - fwd.y * 18, tz + 0.6);
      const pTo = camera.project(hover.x, hover.y, tz);
      ctx.strokeStyle = weapons.cannon.active || weapons.saw.active ? theme.vermilion : theme.inkSoft;
      ctx.lineWidth = weapons.cannon.active || weapons.saw.active ? 1.8 : 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(pFrom.x, pFrom.y);
      ctx.lineTo(pTo.x, pTo.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Incoming parabolic drop arc preview when holding Shell, Bunker Drill, or Nova!
    if (weapons.aiming && (w.id === 'artillery' || w.id === 'bunker' || w.id === 'nuke')) {
      const pTop = camera.project(target.x - 4.5, target.y - 4.5, target.z + 24);
      const pMid = camera.project(target.x - 1.8, target.y - 1.8, target.z + 15);
      const pEnd = camera.project(target.x, target.y, target.z);
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.65;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.quadraticCurveTo(pMid.x, pMid.y, pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Crisp minimalist targeting reticle
    const pt = camera.project(target.x, target.y, target.z);
    const activeRed = weapons.aiming || w.id === 'nuke' || w.id === 'laser' || w.id === 'c4' || w.id === 'railgun';
    const col = activeRed ? theme.vermilion : theme.ink;
    ctx.strokeStyle = col;
    ctx.lineWidth = weapons.aiming ? 1.75 : 1.3;
    const r = weapons.aiming ? 9 : 7;
    ctx.beginPath();
    ctx.moveTo(pt.x - r - 4, pt.y); ctx.lineTo(pt.x - 3, pt.y);
    ctx.moveTo(pt.x + 3, pt.y); ctx.lineTo(pt.x + r + 4, pt.y);
    ctx.moveTo(pt.x, pt.y - r - 4); ctx.lineTo(pt.x, pt.y - 3);
    ctx.moveTo(pt.x, pt.y + 3); ctx.lineTo(pt.x, pt.y + r + 4);
    ctx.stroke();

    if (weapons.aiming) {
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();

    ctx.restore();
  }
}
