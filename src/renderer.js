// Minimalist Architectural Isometric Vector Renderer
// Clean flat matte shading + razor-sharp simple ink outlines + true 3D tumbling debris prisms
import { clamp, rotatePoint3D } from './math.js';
import { MATERIALS, WORLD_HALF } from './city.js';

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

// Mix two hex colors (0..1)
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

// 6 faces of a unit cube centered at origin with outward normals & CCW vertex indices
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
  { idx: [4, 5, 6, 7], n: [0, 0, 1] }, // +Z top
  { idx: [0, 3, 2, 1], n: [0, 0, -1] }, // -Z bottom
  { idx: [1, 2, 6, 5], n: [1, 0, 0] }, // +X
  { idx: [3, 0, 4, 7], n: [-1, 0, 0] }, // -X
  { idx: [2, 3, 7, 6], n: [0, 1, 0] }, // +Y
  { idx: [0, 1, 5, 4], n: [0, -1, 0] }, // -Y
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

    // Subtle outer isometric drafting grid
    this._drawDraftingGrid(ctx, camera, theme);

    // 2. City base slab (architectural diorama plinth with crisp outlines)
    this._drawCityBase(ctx, world.city, camera, theme);

    // 3. Ground blast craters & scorch decals
    this._drawCraters(ctx, world.craters, camera, theme);

    // 4. Cast building shadows onto ground plane
    this._drawGroundShadows(ctx, world.city, camera, theme);

    // 5. Seismic rings & ground shockwaves
    this._drawGroundWaves(ctx, world, weapons, camera, theme);

    // 6. Aim preview on ground (before blocks if ground-level)
    this._drawAimPreview(ctx, weapons, camera, theme, true);

    // 7. Build painter's-order depth queue across ALL 3D objects:
    //    static blocks, settled rubble, tumbling 3D debris, cars, shells, rams, particles, C4, vortices
    const drawList = [];
    const vd = camera.viewDir();

    // Static intact blocks
    const blocks = world.city.blocks;
    for (let i = 0; i < blocks.length; i++) {
      const b = blocks[i];
      if (!b.alive) continue;
      const bldg = world.city.buildings.get(b.buildingId);
      const swayScale = b.gz * 0.11;
      const sx = b.x + (bldg ? bldg.swayX * swayScale : 0);
      const sy = b.y + (bldg ? bldg.swayY * swayScale : 0);
      const buckleJitter = b.buckling > 0 ? Math.sin(this.time * 75 + b.id) * 0.045 : 0;
      const depth = camera.depth(sx, sy, b.z + b.h * 0.5);
      drawList.push({
        kind: 'block',
        depth,
        obj: b,
        x: sx + buckleJitter,
        y: sy - buckleJitter,
      });
    }

    // Settled ground rubble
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

    // Falling shells / warheads
    for (let i = 0; i < weapons.shells.length; i++) {
      const s = weapons.shells[i];
      drawList.push({
        kind: 'shell',
        depth: camera.depth(s.x, s.y, s.z) + 0.5,
        obj: s,
      });
    }

    // Heavy Kinetic Rams
    for (let i = 0; i < weapons.rams.length; i++) {
      const r = weapons.rams[i];
      drawList.push({
        kind: 'ram',
        depth: camera.depth(r.x, r.y, r.z) + 0.3,
        obj: r,
      });
    }

    // Particles (outlined smoke, dust, vermilion fire, glass shards)
    for (let i = 0; i < world.particles.length; i++) {
      const p = world.particles[i];
      drawList.push({
        kind: 'particle',
        depth: camera.depth(p.x, p.y, p.z) + 0.15,
        obj: p,
      });
    }

    // Sort back-to-front by exact orthographic view depth
    drawList.sort((a, b) => a.depth - b.depth);

    // Render sorted 3D entities
    const lineScale = clamp(camera.zoom / 22, 0.72, 1.35);
    const blockGrid = world.blockGrid;
    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      switch (item.kind) {
        case 'block':
          this._drawBlock(ctx, item.obj, item.x, item.y, camera, vd, theme, lineScale, blockGrid);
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
        case 'ram':
          this._drawRam(ctx, item.obj, camera, theme);
          break;
        case 'particle':
          this._drawParticle(ctx, item.obj, camera, theme);
          break;
      }
    }

    // 8. Foreground weapon overlays: C4 nodes, Orbital Laser beam, Jets, Singularities, Mushroom clouds, Aim reticle
    this._drawC4Overlay(ctx, weapons, camera, theme);
    this._drawLaserOverlay(ctx, weapons, camera, theme);
    this._drawJetsOverlay(ctx, weapons, camera, theme);
    this._drawVortexOverlay(ctx, weapons, camera, theme);
    this._drawMushroomsOverlay(ctx, weapons, camera, theme);
    this._drawAimPreview(ctx, weapons, camera, theme, false);

    // 9. Dramatic thermobaric nova flash / split-second minimalist monochrome inversion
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

  _drawDraftingGrid(ctx, camera, theme) {
    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    const span = WORLD_HALF + 10;
    const step = 4;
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
    const S = WORLD_HALF + 0.8;
    const thick = 1.15;

    const p00 = camera.project(-S, -S, 0);
    const p10 = camera.project(S, -S, 0);
    const p11 = camera.project(S, S, 0);
    const p01 = camera.project(-S, S, 0);

    const b00 = camera.project(-S, -S, -thick);
    const b10 = camera.project(S, -S, -thick);
    const b11 = camera.project(S, S, -thick);
    const b01 = camera.project(-S, S, -thick);

    // Draw the two front-facing plinth sides depending on camera yaw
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

    // Top plinth surface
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

    // Clip ground features to top plinth
    ctx.save();
    ctx.clip();

    // Parks
    for (const pk of city.parks) {
      this._fillQuad(ctx, camera, pk.minX, pk.minY, pk.maxX, pk.maxY, 0, theme.park, theme.inkSoft, 0.9);
    }

    // Roads
    for (const r of city.roads) {
      const hw = r.width * 0.5;
      if (r.axis === 'x') {
        this._fillQuad(ctx, camera, r.pos - hw, -S, r.pos + hw, S, 0, theme.road, theme.inkSoft, 0.8);
        // Dashed architectural center line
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

    // River / Canal
    if (city.river.enabled) {
      const hw = city.river.width * 0.5;
      const pos = city.river.pos;
      if (city.river.axis === 'x') {
        this._fillQuad(ctx, camera, pos - hw, -S, pos + hw, S, 0, theme.water, theme.ink, 1.1);
        // Subtle animated minimalist wave strokes
        ctx.strokeStyle = theme.waterRipple;
        ctx.lineWidth = 1;
        for (let y = -S + 1; y < S; y += 2.2) {
          const shift = Math.sin(this.time * 1.6 + y) * 0.25;
          const a = camera.project(pos - 0.5 + shift, y, 0);
          const b = camera.project(pos + 0.5 + shift, y + 0.8, 0);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      } else {
        this._fillQuad(ctx, camera, -S, pos - hw, S, pos + hw, 0, theme.water, theme.ink, 1.1);
        ctx.strokeStyle = theme.waterRipple;
        ctx.lineWidth = 1;
        for (let x = -S + 1; x < S; x += 2.2) {
          const shift = Math.sin(this.time * 1.6 + x) * 0.25;
          const a = camera.project(x, pos - 0.5 + shift, 0);
          const b = camera.project(x + 0.8, pos + 0.5 + shift, 0);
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
      // Project an isometric ground circle as a 12-gon polygon
      ctx.beginPath();
      const segs = 12;
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const wobble = 0.82 + 0.22 * Math.sin(ang * 3 + c.seed);
        const p = camera.project(c.x + Math.cos(ang) * c.r * wobble, c.y + Math.sin(ang) * c.r * wobble, 0);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = this.themeName === 'light' ? 'rgba(28, 28, 32, 0.24)' : 'rgba(5, 6, 8, 0.62)';
      ctx.fill();
      ctx.strokeStyle = theme.inkSoft;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Inner scorched core
      ctx.beginPath();
      for (let s = 0; s < segs; s++) {
        const ang = (s / segs) * Math.PI * 2;
        const p = camera.project(c.x + Math.cos(ang) * c.r * 0.45, c.y + Math.sin(ang) * c.r * 0.45, 0);
        if (s === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
      ctx.fillStyle = this.themeName === 'light' ? 'rgba(22, 23, 26, 0.42)' : 'rgba(0, 0, 0, 0.8)';
      ctx.fill();
    }
  }

  _drawGroundShadows(ctx, city, camera, theme) {
    // Sun casts subtle crisp architectural shadows toward (+0.48, +0.34)
    ctx.fillStyle = theme.shadow;
    const sunDx = 0.48;
    const sunDy = 0.34;
    for (let i = 0; i < city.blocks.length; i++) {
      const b = city.blocks[i];
      if (!b.alive) continue;
      // Only cast ground shadow from blocks near ground or rooftop silhouettes to keep perf fast & clean
      if (b.gz > 0 && !b.rooftop && b.gz % 2 !== 0) continue;
      const topZ = b.z + b.h;
      const sx0 = b.x - b.w * 0.5 + topZ * sunDx;
      const sy0 = b.y - b.d * 0.5 + topZ * sunDy;
      const sx1 = b.x + b.w * 0.5 + topZ * sunDx;
      const sy1 = b.y + b.d * 0.5 + topZ * sunDy;
      if (Math.abs(sx0) > WORLD_HALF + 0.6 || Math.abs(sy0) > WORLD_HALF + 0.6) continue;
      const a = camera.project(sx0, sy0, 0);
      const c1 = camera.project(sx1, sy0, 0);
      const c2 = camera.project(sx1, sy1, 0);
      const d = camera.project(sx0, sy1, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
  }

  _drawGroundWaves(ctx, world, weapons, camera, theme) {
    // Explosion shockwave rings
    for (const s of world.shockwaves) {
      ctx.save();
      ctx.strokeStyle = s.color === 'vermilion' ? theme.vermilion : theme.ink;
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.lineWidth = s.width;
      this._strokeIsoCircle(ctx, camera, s.x, s.y, s.z, s.r, 28);
      ctx.restore();
    }
    // Seismic quake triple contour rings
    for (const q of weapons.quakes) {
      const alpha = clamp(1 - q.r / q.maxR, 0, 1);
      ctx.save();
      ctx.strokeStyle = theme.ink;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.1;
      this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r, 36);
      if (q.r > 1.4) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.lineWidth = 1.1;
        this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r - 1.2, 32);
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

  // Draw a crisp architectural structural block with neighbor-aware outer silhouette outlines, subtle floor bands & damage cracks!
  _drawBlock(ctx, b, bx, by, camera, vd, theme, lineScale, blockGrid) {
    const mat = MATERIALS[b.material] || MATERIALS.concrete;
    const palette = mat[this.themeName];

    // Slight +0.025 fill overlap prevents hairline subpixel gaps between adjacent coplanar blocks
    const hw = b.w >= 0.9 ? 0.506 : b.w * 0.5;
    const hd = b.d >= 0.9 ? 0.506 : b.d * 0.5;
    const x0 = bx - hw;
    const x1 = bx + hw;
    const y0 = by - hd;
    const y1 = by + hd;
    const z0 = b.z;
    const z1 = b.z + b.h + 0.008;

    const sameFootprint = (nb) =>
      nb && nb.alive && nb.buildingId === b.buildingId && Math.abs(nb.w - b.w) < 0.08 && Math.abs(nb.d - b.d) < 0.08 && Math.abs(nb.h - b.h) < 0.08;
    const getNb = (dx, dy, dz) => {
      const nb = blockGrid.get(`${b.gx + dx},${b.gy + dy},${b.gz + dz}`);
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

    const strokeW = 1.25 * lineScale;
    const seamW = 0.65 * lineScale;
    const damaged = b.hp < b.maxHp * 0.78;
    const critical = b.buckling > 0 || b.hp < b.maxHp * 0.36;
    const inkColor = critical && b.buckling > 0 ? theme.vermilion : theme.ink;

    const nbUp = getNb(0, 0, 1);
    const nbDn = getNb(0, 0, -1);
    const nbPX = getNb(1, 0, 0);
    const nbNX = getNb(-1, 0, 0);
    const nbPY = getNb(0, 1, 0);
    const nbNY = getNb(0, -1, 0);

    // Visible X-face (skip completely if occluded by coplanar neighbor directly in front)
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

    // Draw visible side faces with clean architectural silhouettes & whisper-subtle window ribbons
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

      // Subtle architectural window strips / lobby columns
      if (camera.zoom > 12 && (b.style === 'windows' || b.style === 'vertical')) {
        ctx.strokeStyle = theme.windowLine;
        ctx.lineWidth = seamW;
        ctx.beginPath();
        if (b.style === 'windows') {
          const tA = 0.36;
          const tB = 0.62;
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

      // Procedural ink fracture cracks on damaged blocks!
      if (damaged) {
        this._drawCrack(ctx, p, b.crackSeed, critical, theme, lineScale);
      }

      // Crisp silhouette edges: full ink on outer corners/parapets/fractures, subtle floor line internally
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      if (!face.hasTop) {
        ctx.moveTo(p[0].x, p[0].y);
        ctx.lineTo(p[1].x, p[1].y);
      }
      if (!face.hasR) {
        ctx.moveTo(p[1].x, p[1].y);
        ctx.lineTo(p[2].x, p[2].y);
      }
      if (!face.hasBot) {
        ctx.moveTo(p[2].x, p[2].y);
        ctx.lineTo(p[3].x, p[3].y);
      }
      if (!face.hasL) {
        ctx.moveTo(p[3].x, p[3].y);
        ctx.lineTo(p[0].x, p[0].y);
      }
      ctx.stroke();

      // Subtle continuous horizontal floor divider if coplanar above
      if (face.hasTop) {
        ctx.strokeStyle = theme.windowLine;
        ctx.lineWidth = seamW;
        ctx.beginPath();
        ctx.moveTo(p[0].x, p[0].y);
        ctx.lineTo(p[1].x, p[1].y);
        ctx.stroke();
      }
    }

    // Top face (+Z): skip if completely covered by coplanar block directly above
    if (!nbUp) {
      ctx.beginPath();
      ctx.moveTo(t00.x, t00.y);
      ctx.lineTo(t10.x, t10.y);
      ctx.lineTo(t11.x, t11.y);
      ctx.lineTo(t01.x, t01.y);
      ctx.closePath();
      ctx.fillStyle = topFill;
      ctx.fill();

      // Outline ONLY the outer roof parapet / fracture edges (seamless architectural rooftops!)
      const topHasNY = !!(nbNY && !getNb(0, -1, 1));
      const topHasPX = !!(nbPX && !getNb(1, 0, 1));
      const topHasPY = !!(nbPY && !getNb(0, 1, 1));
      const topHasNX = !!(nbNX && !getNb(-1, 0, 1));

      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      if (!topHasNY) {
        ctx.moveTo(t00.x, t00.y);
        ctx.lineTo(t10.x, t10.y);
      }
      if (!topHasPX) {
        ctx.moveTo(t10.x, t10.y);
        ctx.lineTo(t11.x, t11.y);
      }
      if (!topHasPY) {
        ctx.moveTo(t11.x, t11.y);
        ctx.lineTo(t01.x, t01.y);
      }
      if (!topHasNX) {
        ctx.moveTo(t01.x, t01.y);
        ctx.lineTo(t00.x, t00.y);
      }
      ctx.stroke();

      // Subtle vermilion ember glow if exposed block is burning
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
    // Simple crisp jagged ink crack across the quad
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
    ctx.lineWidth = (critical ? 1.2 : 0.9) * lineScale;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(m.x, m.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // Settled persistent architectural rubble prism on ground
  _drawRubble(ctx, r, camera, theme, lineScale) {
    const mat = MATERIALS[r.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];
    const cos = Math.cos(r.yaw);
    const sin = Math.sin(r.yaw);
    const hw = r.w * 0.5;
    const hd = r.d * 0.5;

    const corners = [
      [-hw, -hd],
      [hw, -hd],
      [hw, hd],
      [-hw, hd],
    ].map(([lx, ly]) => ({
      wx: r.x + lx * cos - ly * sin,
      wy: r.y + lx * sin + ly * cos,
    }));

    const top = corners.map((c) => camera.project(c.wx, c.wy, r.h));
    const bot = corners.map((c) => camera.project(c.wx, c.wy, 0));

    // Base fill + top cap (clean low-poly rubble chunk)
    ctx.fillStyle = mixHex(pal.right, theme.scorch, r.scorch * 0.65);
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.9 * lineScale;

    for (let i = 0; i < 4; i++) {
      const ni = (i + 1) & 3;
      // Only draw front-facing vertical edges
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
  }

  // True 3D tumbling rigid-body debris prism with exact back-face culling, directional shading & crisp ink outlines!
  _drawDebris3D(ctx, d, camera, vd, theme, lineScale) {
    const mat = MATERIALS[d.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];

    // Ground shadow beneath flying debris
    if (d.z > 0.2 && d.z < 14) {
      const sh = camera.project(d.x + d.z * 0.32, d.y + d.z * 0.22, 0);
      const rad = Math.max(1.5, d.w * camera.zoom * 0.28 * clamp(1 - d.z / 16, 0.25, 1));
      ctx.fillStyle = theme.shadow;
      ctx.beginPath();
      ctx.ellipse(sh.x, sh.y, rad, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rotate 8 vertices of the 3D box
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
      // Back-face cull against camera view vector
      const facing = nRot.x * vd.x + nRot.y * vd.y + nRot.z * vd.z;
      if (facing <= 0.01) continue;

      // Simple directional shading from rotated normal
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
    const w = c.axis === 'x' ? 0.34 : 0.62;
    const d = c.axis === 'x' ? 0.62 : 0.34;
    const h = 0.28;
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
    ctx.lineWidth = 0.9 * lineScale;
    ctx.fillStyle = c.tone === 'accent' ? theme.carAccent : theme.carFill;

    // Simple crisp miniature vehicle block
    ctx.beginPath();
    ctx.moveTo(t10.x, t10.y);
    ctx.lineTo(t11.x, t11.y);
    ctx.lineTo(b11.x, b11.y);
    ctx.lineTo(b10.x, b10.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t11.x, t11.y);
    ctx.lineTo(t01.x, t01.y);
    ctx.lineTo(b01.x, b01.y);
    ctx.lineTo(b11.x, b11.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t00.x, t00.y);
    ctx.lineTo(t10.x, t10.y);
    ctx.lineTo(t11.x, t11.y);
    ctx.lineTo(t01.x, t01.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  _drawShell(ctx, s, camera, theme) {
    const p = camera.project(s.x, s.y, s.z);
    const tail = camera.project(
      s.x - (s.tx - s.sx) * 0.08,
      s.y - (s.ty - s.sy) * 0.08,
      s.z + 2.4
    );
    const ground = camera.project(s.tx, s.ty, s.tz);

    // Target reticle pulse on landing zone
    ctx.save();
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    this._strokeIsoCircle(ctx, camera, s.tx, s.ty, s.tz, s.kind === 'nuke' ? 3.2 : 1.1, 18);
    ctx.restore();

    // Streak & projectile body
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

    // Subtle drop line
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

  _drawRam(ctx, r, camera, theme) {
    // Motion trail rings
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

    // Shadow on ground
    const sh = camera.project(r.x, r.y, 0);
    ctx.fillStyle = theme.shadow;
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, r.r * camera.zoom * 0.55, r.r * camera.zoom * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Heavy matte-iron sphere with crisp highlight arc
    const p = camera.project(r.x, r.y, r.z);
    const pxR = r.r * camera.zoom * 0.58;
    ctx.fillStyle = this.themeName === 'light' ? '#1e2024' : '#e5e7eb';
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular architectural line highlight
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

    const r = Math.max(1.5, p.size * camera.zoom * 0.52);
    ctx.save();
    ctx.globalAlpha = p.kind === 'fire' ? alpha * 0.92 : alpha * 0.78;
    ctx.fillStyle =
      p.kind === 'fire' ? theme.fireFill : p.kind === 'dust' ? theme.dustFill : theme.smokeFill;
    ctx.strokeStyle = p.kind === 'fire' ? theme.ink : theme.inkSoft;
    ctx.lineWidth = p.kind === 'fire' ? 1.15 : 0.95;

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

    // Dashed detonator sequence wire linking charges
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

      // Pulse ring
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.35 + pulse * 0.55;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 7 + pulse * 5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Crisp C4 badge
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
    // Glowing cut path trail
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
    const sky = camera.project(weapons.laser.x, weapons.laser.y, weapons.laser.z + 36);

    ctx.save();
    // Outer vermilion rail
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 8.5;
    ctx.globalAlpha = 0.35;
    ctx.beginPath();
    ctx.moveTo(sky.x, sky.y);
    ctx.lineTo(hit.x, hit.y);
    ctx.stroke();

    // Inner razor white-hot core + dark ink framing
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

    // Contact flare ring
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
      // Delta-wing minimalist jet at altitude z=16 + soft shadow at z=0
      const perpX = -j.ny;
      const perpY = j.nx;
      const drawDelta = (z, fill, stroke) => {
        const nose = camera.project(j.x + j.nx * 1.4, j.y + j.ny * 1.4, z);
        const wingL = camera.project(j.x - j.nx * 0.9 + perpX * 1.25, j.y - j.ny * 0.9 + perpY * 1.25, z);
        const wingR = camera.project(j.x - j.nx * 0.9 - perpX * 1.25, j.y - j.ny * 0.9 - perpY * 1.25, z);
        const tail = camera.project(j.x - j.nx * 0.5, j.y - j.ny * 0.5, z);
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
      drawDelta(15.5, theme.bg, theme.ink);
    }
  }

  _drawVortexOverlay(ctx, weapons, camera, theme) {
    for (const v of weapons.vortices) {
      const pt = camera.project(v.x, v.y, v.z);
      const t = clamp(v.age / v.duration, 0, 1);
      const coreR = (10 + Math.sin(v.spin * 1.8) * 2.5) * (0.65 + t * 0.7);

      ctx.save();
      // Orbiting ink accretion rings
      for (let k = 0; k < 3; k++) {
        ctx.strokeStyle = k === 0 ? theme.vermilion : theme.ink;
        ctx.lineWidth = k === 0 ? 1.5 : 1.05;
        ctx.beginPath();
        ctx.ellipse(
          pt.x,
          pt.y,
          coreR * (1.8 + k * 0.65),
          coreR * (0.65 + k * 0.25),
          v.spin * (k % 2 === 0 ? 0.6 : -0.45) + k,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      // Pitch-black event horizon core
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
      const stemH = 2.2 + rise * 12.5;
      const capR = (2.1 + rise * 4.4) * (0.85 + t * 0.25);

      ctx.save();
      ctx.globalAlpha = fade * 0.9;

      // Stem column puffs
      for (let s = 0; s < 5; s++) {
        const z = 0.8 + (s / 5) * stemH;
        const pt = camera.project(m.x, m.y, z);
        const r = (0.9 + (s === 0 ? 0.6 : 0)) * camera.zoom * 0.55;
        ctx.fillStyle = theme.smokeFill;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Stylized minimalist mushroom cap
      const capPt = camera.project(m.x, m.y, stemH);
      const pxCap = capR * camera.zoom * 0.52;
      ctx.fillStyle = m.age < 1.2 ? theme.fireFill : theme.smokeFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(capPt.x, capPt.y, pxCap, pxCap * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner condensation ring
      ctx.strokeStyle = m.age < 1.5 ? theme.vermilion : theme.inkSoft;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(capPt.x, capPt.y + pxCap * 0.28, pxCap * 0.72, pxCap * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
    }
  }

  _drawAimPreview(ctx, weapons, camera, theme, groundPass) {
    const hover = weapons.hover;
    if (!hover) return;
    const w = weapons.getActiveWeapon();

    // Ground-pass draws flat blast radius contour under buildings
    if (groundPass) {
      if (!weapons.dragStart) {
        ctx.save();
        ctx.strokeStyle = w.id === 'c4' || w.id === 'laser' ? theme.vermilion : theme.inkSoft;
        ctx.lineWidth = 1.15;
        ctx.setLineDash([4, 4]);
        this._strokeIsoCircle(ctx, camera, hover.x, hover.y, Math.max(0.04, hover.z), w.radius * 0.65, 24);
        ctx.restore();
      }
      return;
    }

    // Foreground-pass draws crisp crosshair / drag trajectory vector
    const pt = camera.project(hover.x, hover.y, hover.z);
    ctx.save();

    if (weapons.dragStart && weapons.dragCurrent) {
      const a = camera.project(weapons.dragStart.x, weapons.dragStart.y, weapons.dragStart.z + 0.4);
      const b = camera.project(weapons.dragCurrent.x, weapons.dragCurrent.y, weapons.dragCurrent.z + 0.4);
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Origin & vector arrowhead
      ctx.fillStyle = theme.vermilion;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - Math.cos(ang - 0.45) * 10, b.y - Math.sin(ang - 0.45) * 10);
      ctx.lineTo(b.x - Math.cos(ang + 0.45) * 10, b.y - Math.sin(ang + 0.45) * 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Crisp minimalist targeting reticle
      const col = w.id === 'nuke' || w.id === 'laser' || w.id === 'c4' ? theme.vermilion : theme.ink;
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.35;
      const r = 7;
      ctx.beginPath();
      ctx.moveTo(pt.x - r - 4, pt.y);
      ctx.lineTo(pt.x - 3, pt.y);
      ctx.moveTo(pt.x + 3, pt.y);
      ctx.lineTo(pt.x + r + 4, pt.y);
      ctx.moveTo(pt.x, pt.y - r - 4);
      ctx.lineTo(pt.x, pt.y - 3);
      ctx.moveTo(pt.x, pt.y + 3);
      ctx.lineTo(pt.x, pt.y + r + 4);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }

    ctx.restore();
  }
}
