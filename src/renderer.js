// Minimalist Architectural Isometric Vector Renderer
// Lazy-fracture intact proxy rendering, batched shadows, zero-alloc hot loops & live aim overlays
import { clamp } from './math.js';
import { MATERIALS, WORLD_HALF, forEachSectorBuilding } from './city.js';
import { packGridKey, fillAxisRotationMatrix } from './physics.js';
import { KINETIC_WEAPON_IDS, GROUND_DRAG_WEAPON_IDS } from './experimental.js';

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
    smokeFill: '#eeece5',
    dustFill: '#d5d1c4',
    fireFill: '#ef4444',
    fireCore: '#fff7ed',
    glassFill: 'rgba(218, 234, 245, 0.85)',
    carFill: '#ffffff',
    carAccent: '#ef4444',
    ice: '#0284c7',
    iceTint: '#d8f3ff',
    iceFrost: 'rgba(186, 230, 253, 0.62)',
    violet: '#7c3aed',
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
    dustFill: '#394152',
    fireFill: '#f87171',
    fireCore: '#fef2f2',
    glassFill: 'rgba(125, 180, 215, 0.55)',
    carFill: '#d1d5db',
    carAccent: '#f87171',
    ice: '#38bdf8',
    iceTint: '#1d4059',
    iceFrost: 'rgba(56, 189, 248, 0.24)',
    violet: '#a78bfa',
  },
};

const _mixCache = new Map();
function mixHex(hexA, hexB, t) {
  if (t <= 0.02) return hexA;
  if (t >= 0.99) return hexB;
  const q = (t * 16 + 0.5) | 0;
  const key = hexA + hexB + q;
  const cached = _mixCache.get(key);
  if (cached !== undefined) return cached;
  const frac = q / 16;
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255, ag = (a >> 8) & 255, ab = a & 255;
  const br = (b >> 16) & 255, bg = (b >> 8) & 255, bb = b & 255;
  const r = Math.round(ar + (br - ar) * frac);
  const g = Math.round(ag + (bg - ag) * frac);
  const bl = Math.round(ab + (bb - ab) * frac);
  const out = `rgb(${r},${g},${bl})`;
  if (_mixCache.size < 1024) _mixCache.set(key, out);
  return out;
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

// Face vertex indices for [+Z, -Z, +X, -X, +Y, -Y]
const FACE_PZ = [4, 5, 6, 7];
const FACE_NZ = [0, 3, 2, 1];
const FACE_PX = [1, 2, 6, 5];
const FACE_NX = [3, 0, 4, 7];
const FACE_PY = [2, 3, 7, 6];
const FACE_NY = [0, 1, 5, 4];

// Neighbor-aware silhouette face descriptors for smooth non-grid falling building groups
const CF_PZ = { idx: FACE_PZ, n: [0, 0, 1], e: [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]] };
const CF_NZ = { idx: FACE_NZ, n: [0, 0, -1], e: [[-1, 0, 0], [0, 1, 0], [1, 0, 0], [0, -1, 0]] };
const CF_PX = { idx: FACE_PX, n: [1, 0, 0], e: [[0, 0, -1], [0, 1, 0], [0, 0, 1], [0, -1, 0]] };
const CF_NX = { idx: FACE_NX, n: [-1, 0, 0], e: [[0, 0, -1], [0, -1, 0], [0, 0, 1], [0, 1, 0]] };
const CF_PY = { idx: FACE_PY, n: [0, 1, 0], e: [[0, 0, -1], [-1, 0, 0], [0, 0, 1], [1, 0, 0]] };
const CF_NY = { idx: FACE_NY, n: [0, -1, 0], e: [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]] };

// Pre-allocated scratch buffers (zero per-frame GC in hot render loops)
const _debX = new Float64Array(8);
const _debY = new Float64Array(8);
const _rubTopX = new Float64Array(4);
const _rubTopY = new Float64Array(4);
const _rubBotX = new Float64Array(4);
const _rubBotY = new Float64Array(4);

const CRATER_SEGS = 12;
const CRATER_COS = new Float64Array(CRATER_SEGS);
const CRATER_SIN = new Float64Array(CRATER_SEGS);
const CRATER_ANG3 = new Float64Array(CRATER_SEGS);
for (let s = 0; s < CRATER_SEGS; s++) {
  const ang = (s / CRATER_SEGS) * Math.PI * 2;
  CRATER_COS[s] = Math.cos(ang);
  CRATER_SIN[s] = Math.sin(ang);
  CRATER_ANG3[s] = ang * 3;
}

function sameFootprintPair(a, b) {
  return (
    b &&
    b.alive &&
    b.buildingId === a.buildingId &&
    !!b.collapsing === !!a.collapsing &&
    Math.abs((b.sagZ || 0) - (a.sagZ || 0)) < 0.08 &&
    Math.abs(b.w - a.w) < 0.08 &&
    Math.abs(b.d - a.d) < 0.08 &&
    Math.abs(b.h - a.h) < 0.08
  );
}

export class IsoRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.themeName = 'light';
    this.time = 0;
    this._drawPool = [];
    this._drawList = [];
  }

  setTheme(name) {
    this.themeName = name === 'dark' ? 'dark' : 'light';
  }

  render(world, weapons, camera, dt) {
    this.time += dt;
    const ctx = this.ctx;
    const theme = THEMES[this.themeName];
    const w = camera.width;
    const h = camera.height;
    // Cap DPR at 1.5x (1.25x on ultra-large screens) — cuts Retina CPU fill cost by 44-75% while staying razor sharp
    const maxDpr = w * h > 1600000 ? 1.25 : 1.5;
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

    const targetW = Math.round(w * dpr);
    const targetH = Math.round(h * dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // 1. Clean architectural paper / blueprint backdrop
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, w, h);

    this._drawDraftingGrid(ctx, camera, theme);

    // Compute ground-plane visible world bounds ONCE per frame for O(visible) culling across island, shadows & buildings!
    const sc0 = camera.screenToPlane(0, 0, 0);
    const sc1 = camera.screenToPlane(w, 0, 0);
    const sc2 = camera.screenToPlane(w, h, 0);
    const sc3 = camera.screenToPlane(0, h, 0);
    const visPad = 48;
    const visMinX = Math.min(sc0.x, sc1.x, sc2.x, sc3.x) - visPad;
    const visMaxX = Math.max(sc0.x, sc1.x, sc2.x, sc3.x) + visPad;
    const visMinY = Math.min(sc0.y, sc1.y, sc2.y, sc3.y) - visPad;
    const visMaxY = Math.max(sc0.y, sc1.y, sc2.y, sc3.y) + visPad;

    // 2. Megacity base plinth (frustum-culled parks, roads & river ripples!)
    this._drawCityBase(ctx, world.city, camera, theme, visMinX, visMaxX, visMinY, visMaxY);

    // 3. Ground blast craters, tectonic fault fissures & cryo frost patches (with shrink & fade!)
    this._drawCraters(ctx, world.craters, camera, theme);
    this._drawFaults(ctx, weapons, camera, theme);
    this._drawIceZones(ctx, weapons, camera, theme);
    if (weapons.experimental && weapons.experimental.drawGround) {
      weapons.experimental.drawGround(ctx, camera, theme, this);
    }

    // 4. Cast shadows (O(visible) spatial sectors!)
    this._drawGroundShadows(ctx, world.city, camera, theme, visMinX, visMaxX, visMinY, visMaxY);

    // 5. Ground shockwaves & seismic contour rings
    this._drawGroundWaves(ctx, world, weapons, camera, theme);

    // 6. Ground-pass aim contour
    this._drawAimPreview(ctx, weapons, camera, theme, true);

    // 7. Painter's-order depth queue using pooled entries (zero per-frame queue allocations!)
    const drawList = this._drawList;
    const drawPool = this._drawPool;
    drawList.length = 0;
    let poolIdx = 0;

    const pushDraw = (kind, depth, obj, x, y, z, extra = null) => {
      let item;
      if (poolIdx < drawPool.length) {
        item = drawPool[poolIdx++];
      } else {
        item = { kind: '', depth: 0, obj: null, x: 0, y: 0, z: 0, extra: null };
        drawPool.push(item);
        poolIdx++;
      }
      item.kind = kind;
      item.depth = depth;
      item.obj = obj;
      item.x = x;
      item.y = y;
      item.z = z;
      item.extra = extra;
      drawList.push(item);
    };

    const vd = camera.viewDir();
    const xOut = vd.x >= 0 ? 1 : -1;
    const yOut = vd.y >= 0 ? 1 : -1;
    const blockGrid = world.blockGrid;
    const skipTinyTrees = camera.zoom < 3.6;
    let blockDrawCount = 0;

    forEachSectorBuilding(world.city, visMinX, visMaxX, visMinY, visMaxY, (bldg) => {
      if (!bldg.fractured) {
        if (skipTinyTrees && bldg.blueprint && bldg.blueprint.kind === 'tree') return;
        // Ultra-fast intact architectural proxy tiers!
        const bd = bldg.bounds;
        camera.proj(bd.cx, bd.cy, bd.cz);
        const pad = Math.max(bd.maxX - bd.minX, bd.maxY - bd.minY, bd.maxZ) * camera.zoom + 90;
        if (camera.px < -pad || camera.px > w + pad || camera.py < -pad || camera.py > h + pad) return;

        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          const tcx = (t.x0 + t.x1) * 0.5;
          const tcy = (t.y0 + t.y1) * 0.5;
          const tcz = (t.z0 + t.z1) * 0.5;
          pushDraw('proxy', camera.depth(tcx, tcy, tcz), t, 0, 0, 0);
        }
        return;
      }

      // Fractured building: render visible exterior voxel blocks with integer-key occlusion culling
      const blocks = bldg.blocks;
      const swayX = bldg.swayX;
      const swayY = bldg.swayY;
      for (let i = 0; i < blocks.length; i++) {
        const b = blocks[i];
        if (!b.alive) continue;

        const nbUp = blockGrid.get(packGridKey(b.gx, b.gy, b.gz + 1));
        if (sameFootprintPair(b, nbUp)) {
          const nbX = blockGrid.get(packGridKey(b.gx + xOut, b.gy, b.gz));
          const nbY = blockGrid.get(packGridKey(b.gx, b.gy + yOut, b.gz));
          if (sameFootprintPair(b, nbX) && sameFootprintPair(b, nbY)) {
            continue;
          }
        }

        const swayScale = b.gz * 0.11;
        const sx = b.x + (b.sagX || 0) + swayX * swayScale;
        const sy = b.y + (b.sagY || 0) + swayY * swayScale;
        const sz = Math.max(0, b.z + (b.sagZ || 0));

        camera.proj(sx, sy, sz + b.h * 0.5);
        if (camera.px < -75 || camera.px > w + 75 || camera.py < -90 || camera.py > h + 90) continue;

        const jitter =
          b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.12)
            ? Math.sin(this.time * 75 + b.id) * 0.045
            : 0;
        const depth = camera.depth(sx, sy, sz + b.h * 0.5);
        pushDraw('block', depth, b, sx + jitter, sy - jitter, sz);
        blockDrawCount++;
      }
    });

    // Cohesive falling building sections (whole tipping towers/slabs!)
    const chunks = world.fallingChunks;
    if (chunks && chunks.length > 0) {
      for (let ci = 0; ci < chunks.length; ci++) {
        const ch = chunks[ci];
        if (!ch._mat) ch._mat = new Float64Array(9);
        fillAxisRotationMatrix(ch.axisX, ch.axisY, ch.angle, ch._mat);
        const m = ch._mat;
        const m0 = m[0], m1 = m[1], m2 = m[2];
        const m3 = m[3], m4 = m[4], m5 = m[5];
        const m6 = m[6], m7 = m[7], m8 = m[8];
        const cBlocks = ch.blocks;
        for (let k = 0; k < cBlocks.length; k++) {
          const cb = cBlocks[k];
          if (!cb.alive || (!cb.exterior && !ch.impacted)) continue;
          const wx = ch.x + m0 * cb.lx + m1 * cb.ly + m2 * cb.lz;
          const wy = ch.y + m3 * cb.lx + m4 * cb.ly + m5 * cb.lz;
          const wz = ch.z + m6 * cb.lx + m7 * cb.ly + m8 * cb.lz;
          camera.proj(wx, wy, wz);
          if (camera.px < -75 || camera.px > w + 75 || camera.py < -90 || camera.py > h + 90) continue;
          pushDraw('chunkBlock', camera.depth(wx, wy, wz), cb, wx, wy, wz, ch);
        }
      }
    }

    // Settled rubble (with 3D pile stacking + shrink & fade!)
    for (let i = 0; i < world.rubble.length; i++) {
      const r = world.rubble[i];
      const rzMid = (r.z || 0) + r.h * 0.5;
      camera.proj(r.x, r.y, rzMid);
      if (camera.px < -40 || camera.px > w + 40 || camera.py < -40 || camera.py > h + 40) continue;
      pushDraw('rubble', camera.depth(r.x, r.y, rzMid) - 0.04, r, 0, 0, 0);
    }

    // Tumbling 3D debris prisms
    for (let i = 0; i < world.debris.length; i++) {
      const d = world.debris[i];
      camera.proj(d.x, d.y, d.z);
      if (camera.px < -60 || camera.px > w + 60 || camera.py < -60 || camera.py > h + 60) continue;
      pushDraw('debris', camera.depth(d.x, d.y, d.z), d, 0, 0, 0);
    }

    // Minimalist street cars (frustum-culled for 156x156 world!)
    for (let i = 0; i < world.city.cars.length; i++) {
      const c = world.city.cars[i];
      if (!c.alive) continue;
      camera.proj(c.x, c.y, c.z + 0.16);
      if (camera.px < -30 || camera.px > w + 30 || camera.py < -30 || camera.py > h + 30) continue;
      pushDraw('car', camera.depth(c.x, c.y, c.z + 0.16), c, 0, 0, 0);
    }

    // Minimalist river boats (frustum-culled!)
    if (world.city.boats) {
      for (let i = 0; i < world.city.boats.length; i++) {
        const bt = world.city.boats[i];
        if (!bt.alive) continue;
        camera.proj(bt.x, bt.y, bt.z + 0.25);
        if (camera.px < -45 || camera.px > w + 45 || camera.py < -45 || camera.py > h + 45) continue;
        pushDraw('boat', camera.depth(bt.x, bt.y, bt.z + 0.25), bt, 0, 0, 0);
      }
    }

    // Falling shells / meteors / bunker drills
    for (let i = 0; i < weapons.shells.length; i++) {
      const s = weapons.shells[i];
      if (s.t < 0) continue;
      pushDraw('shell', camera.depth(s.x, s.y, s.z) + 0.5, s, 0, 0, 0);
    }

    // Head-on rockets & autocannon rounds
    for (let i = 0; i < weapons.directProjectiles.length; i++) {
      const p = weapons.directProjectiles[i];
      if (p.delay > 0) continue;
      pushDraw('direct', camera.depth(p.x, p.y, p.z) + 0.4, p, 0, 0, 0);
    }

    // Kinetic Rams & Mega Boulders
    for (let i = 0; i < weapons.rams.length; i++) {
      const r = weapons.rams[i];
      pushDraw('ram', camera.depth(r.x, r.y, r.z) + 0.3, r, 0, 0, 0);
    }
    if (weapons.boulders) {
      for (let i = 0; i < weapons.boulders.length; i++) {
        const b = weapons.boulders[i];
        pushDraw('boulder', camera.depth(b.x, b.y, b.z) + 0.35, b, 0, 0, 0);
      }
    }

    // 3D Depth-Sorted Experimental Weapons (Anvils, Trains, Pinballs, Drones, Pylons, Bombs, Dice, Vacuum Bricks, etc.)
    if (weapons.experimental && weapons.experimental.collectDrawables) {
      weapons.experimental.collectDrawables(pushDraw, camera);
    }

    // Particles
    for (let i = 0; i < world.particles.length; i++) {
      const p = world.particles[i];
      pushDraw('particle', camera.depth(p.x, p.y, p.z) + 0.15, p, 0, 0, 0);
    }

    drawList.sort((a, b) => a.depth - b.depth);

    const lineScale = clamp(camera.zoom / 18, 0.65, 1.35);
    const showBlockWindows = camera.zoom > 12.5 && blockDrawCount < 240;

    for (let i = 0; i < drawList.length; i++) {
      const item = drawList[i];
      switch (item.kind) {
        case 'proxy':
          this._drawProxyTier(ctx, item.obj, camera, vd, theme, lineScale);
          break;
        case 'block':
          this._drawBlock(ctx, item.obj, item.x, item.y, item.z, camera, vd, theme, lineScale, blockGrid, showBlockWindows);
          break;
        case 'chunkBlock':
          this._drawChunkBlock(ctx, item.obj, item.extra, item.x, item.y, item.z, camera, vd, theme, lineScale);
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
        case 'boat':
          this._drawBoat(ctx, item.obj, camera, theme, lineScale);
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
        case 'boulder':
          this._drawBoulder(ctx, item.obj, camera, theme);
          break;
        case 'exp':
          weapons.experimental.draw3DItem(ctx, item.obj, item.extra, camera, vd, theme, lineScale, this);
          break;
        case 'particle':
          this._drawParticle(ctx, item.obj, camera, theme);
          break;
      }
    }

    // 8. Foreground weapon overlays & architectural suspension cables
    this._drawSuspensionCables(ctx, world.city, camera, theme, visMinX, visMaxX, visMinY, visMaxY);
    this._drawRailBeams(ctx, weapons, camera, theme);
    this._drawSonicWalls(ctx, weapons, camera, theme);
    this._drawSawOverlay(ctx, weapons, camera, theme);
    this._drawLaserGrids(ctx, weapons, camera, theme);
    this._drawDrills(ctx, weapons, camera, theme);
    this._drawC4Overlay(ctx, weapons, camera, theme);
    this._drawTethers(ctx, weapons, camera, theme);
    this._drawLaserOverlay(ctx, weapons, camera, theme);
    this._drawElectricArcs(ctx, world, camera, theme);
    this._drawJetsOverlay(ctx, weapons, camera, theme);
    this._drawVortexOverlay(ctx, weapons, camera, theme);
    this._drawTornadoes(ctx, weapons, camera, theme);
    this._drawImplosions(ctx, weapons, camera, theme);
    this._drawGravityBombs(ctx, weapons, camera, theme);
    this._drawMushroomsOverlay(ctx, weapons, camera, theme);
    if (weapons.experimental) {
      weapons.experimental.draw(ctx, camera, theme, this);
    }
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
    const step = 6;
    const halfSpan = Math.min(WORLD_HALF + 20, Math.ceil((camera.width + camera.height) / Math.max(4, camera.zoom) * 0.58));
    const cx = Math.round(camera.cx / step) * step;
    const cy = Math.round(camera.cy / step) * step;
    const xMin = cx - halfSpan, xMax = cx + halfSpan;
    const yMin = cy - halfSpan, yMax = cy + halfSpan;

    ctx.beginPath();
    for (let x = xMin; x <= xMax; x += step) {
      camera.proj(x, yMin, 0); ctx.moveTo(camera.px, camera.py);
      camera.proj(x, yMax, 0); ctx.lineTo(camera.px, camera.py);
    }
    for (let y = yMin; y <= yMax; y += step) {
      camera.proj(xMin, y, 0); ctx.moveTo(camera.px, camera.py);
      camera.proj(xMax, y, 0); ctx.lineTo(camera.px, camera.py);
    }
    ctx.stroke();
  }

  _drawCityBase(ctx, city, camera, theme, visMinX, visMaxX, visMinY, visMaxY) {
    const S = WORLD_HALF + 1.0;
    const thick = 1.65;
    const w = camera.width;
    const h = camera.height;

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

    // O(visible) AABB-culled suburban lawns, meadows & civic parks
    const padPark = 16 * camera.zoom + 80;
    for (let i = 0; i < city.parks.length; i++) {
      const pk = city.parks[i];
      if (pk.maxX < visMinX || pk.minX > visMaxX || pk.maxY < visMinY || pk.minY > visMaxY) continue;
      camera.proj((pk.minX + pk.maxX) * 0.5, (pk.minY + pk.maxY) * 0.5, 0);
      if (camera.px < -padPark || camera.px > w + padPark || camera.py < -padPark || camera.py > h + padPark) continue;
      this._fillQuad(ctx, camera, pk.minX, pk.minY, pk.maxX, pk.maxY, 0, theme.park, theme.inkSoft, 0.85);
    }

    // Frustum-culled Roads (batched dashes in ONE stroke!)
    const rMinX = Math.max(-S, visMinX);
    const rMaxX = Math.min(S, visMaxX);
    const rMinY = Math.max(-S, visMinY);
    const rMaxY = Math.min(S, visMaxY);

    for (let i = 0; i < city.roads.length; i++) {
      const r = city.roads[i];
      const hw = r.width * 0.5;
      if (r.axis === 'x') {
        if (r.pos + hw < visMinX || r.pos - hw > visMaxX) continue;
        this._fillQuad(ctx, camera, r.pos - hw, rMinY, r.pos + hw, rMaxY, 0, theme.road, theme.inkSoft, 0.75);
      } else {
        if (r.pos + hw < visMinY || r.pos - hw > visMaxY) continue;
        this._fillQuad(ctx, camera, rMinX, r.pos - hw, rMaxX, r.pos + hw, 0, theme.road, theme.inkSoft, 0.75);
      }
    }

    if (camera.zoom > 5.5) {
      ctx.save();
      ctx.setLineDash([5, 6]);
      ctx.strokeStyle = theme.roadLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < city.roads.length; i++) {
        const r = city.roads[i];
        if (r.axis === 'x') {
          if (r.pos < visMinX || r.pos > visMaxX) continue;
          camera.proj(r.pos, rMinY, 0); ctx.moveTo(camera.px, camera.py);
          camera.proj(r.pos, rMaxY, 0); ctx.lineTo(camera.px, camera.py);
        } else {
          if (r.pos < visMinY || r.pos > visMaxY) continue;
          camera.proj(rMinX, r.pos, 0); ctx.moveTo(camera.px, camera.py);
          camera.proj(rMaxX, r.pos, 0); ctx.lineTo(camera.px, camera.py);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    // Multiple procedural Rivers: draw crisp outer banks first, then merged water fill so river crossings join seamlessly!
    const riverList = city.rivers && city.rivers.length > 0 ? city.rivers : city.river && city.river.enabled ? [city.river] : [];
    for (let ri = 0; ri < riverList.length; ri++) {
      const rv = riverList[ri];
      const hw = rv.width * 0.5;
      const pos = rv.pos;
      if (rv.axis === 'x') {
        if (pos + hw < visMinX || pos - hw > visMaxX) continue;
        this._fillQuad(ctx, camera, pos - hw, rMinY, pos + hw, rMaxY, 0, null, theme.ink, 1.8);
      } else {
        if (pos + hw < visMinY || pos - hw > visMaxY) continue;
        this._fillQuad(ctx, camera, rMinX, pos - hw, rMaxX, pos + hw, 0, null, theme.ink, 1.8);
      }
    }
    for (let ri = 0; ri < riverList.length; ri++) {
      const rv = riverList[ri];
      const hw = rv.width * 0.5;
      const pos = rv.pos;
      if (rv.axis === 'x') {
        if (pos + hw < visMinX || pos - hw > visMaxX) continue;
        this._fillQuad(ctx, camera, pos - hw, rMinY, pos + hw, rMaxY, 0, theme.water, null, 0);
      } else {
        if (pos + hw < visMinY || pos - hw > visMaxY) continue;
        this._fillQuad(ctx, camera, rMinX, pos - hw, rMaxX, pos + hw, 0, theme.water, null, 0);
      }
    }

    // Clamped visible-only river ripples (cuts 675 ripple loops down to ~35!)
    if (riverList.length > 0 && camera.zoom > 3.2) {
      ctx.strokeStyle = theme.waterRipple;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let ri = 0; ri < riverList.length; ri++) {
        const rv = riverList[ri];
        const pos = rv.pos;
        const hw = rv.width * 0.5;
        if (rv.axis === 'x') {
          if (pos + hw < visMinX || pos - hw > visMaxX) continue;
          const yStart = Math.max(-S + 1.5, Math.floor(visMinY / 3.2) * 3.2);
          const yEnd = Math.min(S, visMaxY);
          for (let y = yStart; y < yEnd; y += 3.2) {
            const shift = Math.sin(this.time * 1.6 + y) * 0.28;
            camera.proj(pos - 0.65 + shift, y, 0);
            if (camera.px < -40 || camera.px > w + 40 || camera.py < -40 || camera.py > h + 40) continue;
            ctx.moveTo(camera.px, camera.py);
            camera.proj(pos + 0.65 + shift, y + 1.0, 0);
            ctx.lineTo(camera.px, camera.py);
          }
        } else {
          if (pos + hw < visMinY || pos - hw > visMaxY) continue;
          const xStart = Math.max(-S + 1.5, Math.floor(visMinX / 3.2) * 3.2);
          const xEnd = Math.min(S, visMaxX);
          for (let x = xStart; x < xEnd; x += 3.2) {
            const shift = Math.sin(this.time * 1.6 + x) * 0.28;
            camera.proj(x, pos - 0.65 + shift, 0);
            if (camera.px < -40 || camera.px > w + 40 || camera.py < -40 || camera.py > h + 40) continue;
            ctx.moveTo(camera.px, camera.py);
            camera.proj(x + 1.0, pos + 0.65 + shift, 0);
            ctx.lineTo(camera.px, camera.py);
          }
        }
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  _fillQuad(ctx, camera, x0, y0, x1, y1, z, fill, stroke = null, lw = 1) {
    ctx.beginPath();
    camera.proj(x0, y0, z); ctx.moveTo(camera.px, camera.py);
    camera.proj(x1, y0, z); ctx.lineTo(camera.px, camera.py);
    camera.proj(x1, y1, z); ctx.lineTo(camera.px, camera.py);
    camera.proj(x0, y1, z); ctx.lineTo(camera.px, camera.py);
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
    if (craters.length === 0) return;
    const outerFill = this.themeName === 'light' ? 'rgba(28, 28, 32, 0.24)' : 'rgba(5, 6, 8, 0.62)';
    const innerFill = this.themeName === 'light' ? 'rgba(22, 23, 26, 0.4)' : 'rgba(0, 0, 0, 0.78)';
    ctx.strokeStyle = theme.inkSoft;
    ctx.lineWidth = 0.85;

    for (let i = 0; i < craters.length; i++) {
      const c = craters[i];
      if (c.alpha <= 0.01) continue;
      const rad = c.r * (c.scale ?? 1);
      ctx.globalAlpha = clamp(c.alpha, 0, 1);

      ctx.beginPath();
      for (let s = 0; s < CRATER_SEGS; s++) {
        const wobble = 0.82 + 0.22 * Math.sin(CRATER_ANG3[s] + c.seed);
        camera.proj(c.x + CRATER_COS[s] * rad * wobble, c.y + CRATER_SIN[s] * rad * wobble, 0);
        if (s === 0) ctx.moveTo(camera.px, camera.py);
        else ctx.lineTo(camera.px, camera.py);
      }
      ctx.closePath();
      ctx.fillStyle = outerFill;
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      const innerR = rad * 0.45;
      for (let s = 0; s < CRATER_SEGS; s++) {
        camera.proj(c.x + CRATER_COS[s] * innerR, c.y + CRATER_SIN[s] * innerR, 0);
        if (s === 0) ctx.moveTo(camera.px, camera.py);
        else ctx.lineTo(camera.px, camera.py);
      }
      ctx.closePath();
      ctx.fillStyle = innerFill;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Single-pass batched, O(visible) sector-culled ground shadows (ONE beginPath + ONE fill + zero allocations!)
  _drawGroundShadows(ctx, city, camera, theme, visMinX, visMaxX, visMinY, visMaxY) {
    ctx.fillStyle = theme.shadow;
    const sunDx = 0.42;
    const sunDy = 0.28;
    const limit = WORLD_HALF + 0.8;
    const w = camera.width;
    const h = camera.height;
    const skipTreeShadows = camera.zoom < 6.0;

    ctx.beginPath();
    forEachSectorBuilding(city, visMinX, visMaxX, visMinY, visMaxY, (bldg) => {
      if (skipTreeShadows && bldg.blueprint && bldg.blueprint.kind === 'tree') return;
      const bd = bldg.bounds;
      camera.proj(bd.cx + bd.maxZ * sunDx * 0.5, bd.cy + bd.maxZ * sunDy * 0.5, 0);
      const pad = (Math.max(bd.maxX - bd.minX, bd.maxY - bd.minY) + bd.maxZ * 0.6) * camera.zoom + 70;
      if (camera.px < -pad || camera.px > w + pad || camera.py < -pad || camera.py > h + pad) return;

      if (!bldg.fractured) {
        const tiers = bldg.tiers;
        for (let ti = 0; ti < tiers.length; ti++) {
          const t = tiers[ti];
          const sx0 = t.x0 + t.z1 * sunDx;
          const sy0 = t.y0 + t.z1 * sunDy;
          const sx1 = t.x1 + t.z1 * sunDx;
          const sy1 = t.y1 + t.z1 * sunDy;
          if (Math.abs(sx0) > limit && Math.abs(sx1) > limit) continue;
          camera.proj(sx0, sy0, 0); ctx.moveTo(camera.px, camera.py);
          camera.proj(sx1, sy0, 0); ctx.lineTo(camera.px, camera.py);
          camera.proj(sx1, sy1, 0); ctx.lineTo(camera.px, camera.py);
          camera.proj(sx0, sy1, 0); ctx.lineTo(camera.px, camera.py);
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
          camera.proj(sx0, sy0, 0); ctx.moveTo(camera.px, camera.py);
          camera.proj(sx1, sy0, 0); ctx.lineTo(camera.px, camera.py);
          camera.proj(sx1, sy1, 0); ctx.lineTo(camera.px, camera.py);
          camera.proj(sx0, sy1, 0); ctx.lineTo(camera.px, camera.py);
          ctx.closePath();
        }
      }
    });
    ctx.fill();
  }

  _drawGroundWaves(ctx, world, weapons, camera, theme) {
    for (let i = 0; i < world.shockwaves.length; i++) {
      const s = world.shockwaves[i];
      ctx.strokeStyle =
        s.color === 'vermilion'
          ? theme.vermilion
          : s.color === 'cyan'
          ? theme.ice
          : s.color === 'violet'
          ? theme.violet
          : theme.ink;
      ctx.globalAlpha = s.alpha * 0.85;
      ctx.lineWidth = s.width;
      this._strokeIsoCircle(ctx, camera, s.x, s.y, s.z, s.r, 24);
    }
    for (let i = 0; i < weapons.quakes.length; i++) {
      const q = weapons.quakes[i];
      const alpha = clamp(1 - q.r / q.maxR, 0, 1);
      ctx.strokeStyle = theme.ink;
      ctx.globalAlpha = alpha * 0.85;
      ctx.lineWidth = 2.1;
      this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r, 32);
      if (q.r > 1.5) {
        ctx.globalAlpha = alpha * 0.42;
        ctx.lineWidth = 1.1;
        this._strokeIsoCircle(ctx, camera, q.x, q.y, 0.05, q.r - 1.4, 28);
      }
    }
    ctx.globalAlpha = 1;
  }

  _strokeIsoCircle(ctx, camera, cx, cy, cz, r, segs = 24) {
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      camera.proj(cx + Math.cos(a) * r, cy + Math.sin(a) * r, cz);
      if (i === 0) ctx.moveTo(camera.px, camera.py);
      else ctx.lineTo(camera.px, camera.py);
    }
    ctx.stroke();
  }

  // Draw an intact multi-story architectural proxy tier in ONE zero-alloc vector pass!
  _drawProxyTier(ctx, t, camera, vd, theme, lineScale) {
    const mat = MATERIALS[t.material] || MATERIALS.concrete;
    const palette = mat[this.themeName];

    camera.proj(t.x0, t.y0, t.z1); const t00x = camera.px, t00y = camera.py;
    camera.proj(t.x1, t.y0, t.z1); const t10x = camera.px, t10y = camera.py;
    camera.proj(t.x1, t.y1, t.z1); const t11x = camera.px, t11y = camera.py;
    camera.proj(t.x0, t.y1, t.z1); const t01x = camera.px, t01y = camera.py;

    camera.proj(t.x0, t.y0, t.z0); const b00x = camera.px, b00y = camera.py;
    camera.proj(t.x1, t.y0, t.z0); const b10x = camera.px, b10y = camera.py;
    camera.proj(t.x1, t.y1, t.z0); const b11x = camera.px, b11y = camera.py;
    camera.proj(t.x0, t.y1, t.z0); const b01x = camera.px, b01y = camera.py;

    const strokeW = 1.2 * lineScale;
    const seamW = 0.6 * lineScale;
    const floors = t.floors || 1;
    const drawBands = floors > 1 && camera.zoom > 8.5 && (t.style === 'windows' || t.style === 'vertical');
    const lobbyPal = t.isLobbyBase && floors >= 3 ? MATERIALS.concrete[this.themeName] : null;

    if (vd.x >= 0) {
      this._drawProxyFace(ctx, t10x, t10y, t11x, t11y, b11x, b11y, b10x, b10y, palette.right, lobbyPal ? lobbyPal.right : null, floors, drawBands, camera.zoom, theme, strokeW, seamW);
    } else {
      this._drawProxyFace(ctx, t01x, t01y, t00x, t00y, b00x, b00y, b01x, b01y, palette.left, lobbyPal ? lobbyPal.left : null, floors, drawBands, camera.zoom, theme, strokeW, seamW);
    }

    if (vd.y >= 0) {
      this._drawProxyFace(ctx, t11x, t11y, t01x, t01y, b01x, b01y, b11x, b11y, palette.left, lobbyPal ? lobbyPal.left : null, floors, drawBands, camera.zoom, theme, strokeW, seamW);
    } else {
      this._drawProxyFace(ctx, t00x, t00y, t10x, t10y, b10x, b10y, b00x, b00y, palette.right, lobbyPal ? lobbyPal.right : null, floors, drawBands, camera.zoom, theme, strokeW, seamW);
    }

    // Crisp flat rooftop plane
    ctx.beginPath();
    ctx.moveTo(t00x, t00y);
    ctx.lineTo(t10x, t10y);
    ctx.lineTo(t11x, t11y);
    ctx.lineTo(t01x, t01y);
    ctx.closePath();
    ctx.fillStyle = palette.top;
    ctx.fill();
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }

  _drawProxyFace(ctx, p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, fill, lobbyFill, floors, drawBands, zoom, theme, strokeW, seamW) {
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    if (drawBands) {
      ctx.strokeStyle = theme.windowLine;
      ctx.lineWidth = seamW;
      ctx.beginPath();
      const step = floors > 12 && zoom < 13 ? 2 : 1;
      const d03x = p3x - p0x, d03y = p3y - p0y;
      const d12x = p2x - p1x, d12y = p2y - p1y;
      for (let f = step; f < floors; f += step) {
        const v = f / floors;
        ctx.moveTo(p0x + d03x * v, p0y + d03y * v);
        ctx.lineTo(p1x + d12x * v, p1y + d12y * v);
      }
      ctx.stroke();
    }

    if (lobbyFill) {
      const vLobby = (floors - 1) / floors;
      ctx.beginPath();
      ctx.moveTo(p0x + (p3x - p0x) * vLobby, p0y + (p3y - p0y) * vLobby);
      ctx.lineTo(p1x + (p2x - p1x) * vLobby, p1y + (p2y - p1y) * vLobby);
      ctx.lineTo(p2x, p2y);
      ctx.lineTo(p3x, p3y);
      ctx.closePath();
      ctx.fillStyle = lobbyFill;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = strokeW;
    ctx.stroke();
  }

  _drawBlock(ctx, b, bx, by, bz, camera, vd, theme, lineScale, blockGrid, showBlockWindows) {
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

    const gx = b.gx, gy = b.gy, gz = b.gz;
    const getNb = (dx, dy, dz) => {
      const nb = blockGrid.get(packGridKey(gx + dx, gy + dy, gz + dz));
      return sameFootprintPair(b, nb) ? nb : null;
    };

    camera.proj(x0, y0, z1); const t00x = camera.px, t00y = camera.py;
    camera.proj(x1, y0, z1); const t10x = camera.px, t10y = camera.py;
    camera.proj(x1, y1, z1); const t11x = camera.px, t11y = camera.py;
    camera.proj(x0, y1, z1); const t01x = camera.px, t01y = camera.py;

    camera.proj(x0, y0, z0); const b00x = camera.px, b00y = camera.py;
    camera.proj(x1, y0, z0); const b10x = camera.px, b10y = camera.py;
    camera.proj(x1, y1, z0); const b11x = camera.px, b11y = camera.py;
    camera.proj(x0, y1, z0); const b01x = camera.px, b01y = camera.py;

    const scorch = b.scorch;
    const frozen = b.frozen || 0;
    const topFill = frozen > 0.04
      ? mixHex(palette.top, theme.iceTint, frozen * 0.78)
      : scorch > 0.02
      ? mixHex(palette.top, theme.scorch, scorch * 0.62)
      : palette.top;
    const leftFill = frozen > 0.04
      ? mixHex(palette.left, theme.iceTint, frozen * 0.72)
      : scorch > 0.02
      ? mixHex(palette.left, theme.scorch, scorch * 0.68)
      : palette.left;
    const rightFill = frozen > 0.04
      ? mixHex(palette.right, theme.iceTint, frozen * 0.68)
      : scorch > 0.02
      ? mixHex(palette.right, theme.scorch, scorch * 0.72)
      : palette.right;

    const strokeW = 1.2 * lineScale;
    const seamW = 0.6 * lineScale;
    const damaged = b.hp < b.maxHp * 0.8 || b.collapsing;
    const critical = b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.14) || b.hp < b.maxHp * 0.36;
    const inkColor = (b.buckling > 0 || (b.collapsing && b.collapseTimer < 0.1))
      ? theme.vermilion
      : frozen > 0.4
      ? theme.ice
      : theme.ink;

    const nbUp = getNb(0, 0, 1);
    const nbDn = getNb(0, 0, -1);
    const nbPX = getNb(1, 0, 0);
    const nbNX = getNb(-1, 0, 0);
    const nbPY = getNb(0, 1, 0);
    const nbNY = getNb(0, -1, 0);

    const xOut = vd.x >= 0 ? 1 : -1;
    const yOut = vd.y >= 0 ? 1 : -1;

    if (xOut > 0 ? !nbPX : !nbNX) {
      if (xOut > 0) {
        this._drawBlockSideFace(
          ctx, t10x, t10y, t11x, t11y, b11x, b11y, b10x, b10y,
          rightFill, b, damaged, critical, showBlockWindows, inkColor, theme, strokeW, seamW, lineScale,
          !!(nbNY && !getNb(1, -1, 0)),
          !!(nbPY && !getNb(1, 1, 0)),
          !!(nbUp && !getNb(1, 0, 1)),
          !!(nbDn && !getNb(1, 0, -1))
        );
      } else {
        this._drawBlockSideFace(
          ctx, t01x, t01y, t00x, t00y, b00x, b00y, b01x, b01y,
          leftFill, b, damaged, critical, showBlockWindows, inkColor, theme, strokeW, seamW, lineScale,
          !!(nbPY && !getNb(-1, 1, 0)),
          !!(nbNY && !getNb(-1, -1, 0)),
          !!(nbUp && !getNb(-1, 0, 1)),
          !!(nbDn && !getNb(-1, 0, -1))
        );
      }
    }

    if (yOut > 0 ? !nbPY : !nbNY) {
      if (yOut > 0) {
        this._drawBlockSideFace(
          ctx, t11x, t11y, t01x, t01y, b01x, b01y, b11x, b11y,
          leftFill, b, damaged, critical, showBlockWindows, inkColor, theme, strokeW, seamW, lineScale,
          !!(nbPX && !getNb(1, 1, 0)),
          !!(nbNX && !getNb(-1, 1, 0)),
          !!(nbUp && !getNb(0, 1, 1)),
          !!(nbDn && !getNb(0, 1, -1))
        );
      } else {
        this._drawBlockSideFace(
          ctx, t00x, t00y, t10x, t10y, b10x, b10y, b00x, b00y,
          rightFill, b, damaged, critical, showBlockWindows, inkColor, theme, strokeW, seamW, lineScale,
          !!(nbNX && !getNb(-1, -1, 0)),
          !!(nbPX && !getNb(1, -1, 0)),
          !!(nbUp && !getNb(0, -1, 1)),
          !!(nbDn && !getNb(0, -1, -1))
        );
      }
    }

    if (!nbUp) {
      ctx.beginPath();
      ctx.moveTo(t00x, t00y);
      ctx.lineTo(t10x, t10y);
      ctx.lineTo(t11x, t11y);
      ctx.lineTo(t01x, t01y);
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
      if (!topHasNY) { ctx.moveTo(t00x, t00y); ctx.lineTo(t10x, t10y); }
      if (!topHasPX) { ctx.moveTo(t10x, t10y); ctx.lineTo(t11x, t11y); }
      if (!topHasPY) { ctx.moveTo(t11x, t11y); ctx.lineTo(t01x, t01y); }
      if (!topHasNX) { ctx.moveTo(t01x, t01y); ctx.lineTo(t00x, t00y); }
      ctx.stroke();

      if (b.burn > 0) {
        const cx = (t00x + t11x) * 0.5;
        const cy = (t00y + t11y) * 0.5;
        ctx.fillStyle = theme.vermilion;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.2 * lineScale, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  _drawBlockSideFace(
    ctx, p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y,
    fill, b, damaged, critical, showBlockWindows, inkColor, theme, strokeW, seamW, lineScale,
    hasL, hasR, hasTop, hasBot
  ) {
    ctx.beginPath();
    ctx.moveTo(p0x, p0y);
    ctx.lineTo(p1x, p1y);
    ctx.lineTo(p2x, p2y);
    ctx.lineTo(p3x, p3y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();

    if (showBlockWindows && (b.style === 'windows' || b.style === 'vertical')) {
      ctx.strokeStyle = theme.windowLine;
      ctx.lineWidth = seamW;
      ctx.beginPath();
      if (b.style === 'windows') {
        const tA = 0.38, tB = 0.64;
        ctx.moveTo(p0x + (p3x - p0x) * tA, p0y + (p3y - p0y) * tA);
        ctx.lineTo(p1x + (p2x - p1x) * tA, p1y + (p2y - p1y) * tA);
        ctx.moveTo(p0x + (p3x - p0x) * tB, p0y + (p3y - p0y) * tB);
        ctx.lineTo(p1x + (p2x - p1x) * tB, p1y + (p2y - p1y) * tB);
      } else {
        const f1 = 0.33, f2 = 0.66;
        ctx.moveTo(p0x + (p1x - p0x) * f1, p0y + (p1y - p0y) * f1);
        ctx.lineTo(p3x + (p2x - p3x) * f1, p3y + (p2y - p3y) * f1);
        ctx.moveTo(p0x + (p1x - p0x) * f2, p0y + (p1y - p0y) * f2);
        ctx.lineTo(p3x + (p2x - p3x) * f2, p3y + (p2y - p3y) * f2);
      }
      ctx.stroke();
    }

    if (damaged) {
      this._drawCrack(ctx, p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, b.crackSeed, critical, theme, lineScale);
    }

    if (!hasTop || !hasR || !hasBot || !hasL) {
      ctx.strokeStyle = inkColor;
      ctx.lineWidth = strokeW;
      ctx.beginPath();
      if (!hasTop) { ctx.moveTo(p0x, p0y); ctx.lineTo(p1x, p1y); }
      if (!hasR) { ctx.moveTo(p1x, p1y); ctx.lineTo(p2x, p2y); }
      if (!hasBot) { ctx.moveTo(p2x, p2y); ctx.lineTo(p3x, p3y); }
      if (!hasL) { ctx.moveTo(p3x, p3y); ctx.lineTo(p0x, p0y); }
      ctx.stroke();
    }

    if (hasTop) {
      ctx.strokeStyle = theme.windowLine;
      ctx.lineWidth = seamW;
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.lineTo(p1x, p1y);
      ctx.stroke();
    }
  }

  _drawCrack(ctx, p0x, p0y, p1x, p1y, p2x, p2y, p3x, p3y, seed, critical, theme, lineScale) {
    const u1 = 0.25 + ((seed & 255) / 255) * 0.5;
    const v1 = 0.2 + (((seed >> 8) & 255) / 255) * 0.3;
    const u2 = clamp(u1 + (((seed >> 16) & 255) / 255 - 0.5) * 0.5, 0.1, 0.9);
    const v2 = clamp(v1 + 0.35, 0.4, 0.92);

    const aTopX = p0x + (p1x - p0x) * u1, aTopY = p0y + (p1y - p0y) * u1;
    const aBotX = p3x + (p2x - p3x) * u1, aBotY = p3y + (p2y - p3y) * u1;
    const ax = aTopX + (aBotX - aTopX) * 0.08;
    const ay = aTopY + (aBotY - aTopY) * 0.08;

    const um = (u1 + u2) * 0.5 + 0.08;
    const vm = (v1 + v2) * 0.5;
    const mTopX = p0x + (p1x - p0x) * um, mTopY = p0y + (p1y - p0y) * um;
    const mBotX = p3x + (p2x - p3x) * um, mBotY = p3y + (p2y - p3y) * um;
    const mx = mTopX + (mBotX - mTopX) * vm;
    const my = mTopY + (mBotY - mTopY) * vm;

    const bTopX = p0x + (p1x - p0x) * u2, bTopY = p0y + (p1y - p0y) * u2;
    const bBotX = p3x + (p2x - p3x) * u2, bBotY = p3y + (p2y - p3y) * u2;
    const bx = bTopX + (bBotX - bTopX) * v2;
    const by = bTopY + (bBotY - bTopY) * v2;

    ctx.strokeStyle = critical ? theme.vermilion : theme.ink;
    ctx.lineWidth = (critical ? 1.15 : 0.85) * lineScale;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(mx, my);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }

  // Settled broken rubble chunk with 3D pile stacking + smooth shrink & fade (zero allocations!)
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
    const rz0 = r.z || 0;
    const rz1 = rz0 + r.h * scale;

    const rx = r.x, ry = r.y;
    const hwC = hw * cos, hwS = hw * sin;
    const hdS = hd * sin, hdC = hd * cos;

    // 4 rotated world corners: (-hw,-hd), (hw,-hd), (hw,hd), (-hw,hd)
    const w0x = rx - hwC + hdS, w0y = ry - hwS - hdC;
    const w1x = rx + hwC + hdS, w1y = ry + hwS - hdC;
    const w2x = rx + hwC - hdS, w2y = ry + hwS + hdC;
    const w3x = rx - hwC - hdS, w3y = ry - hwS + hdC;

    camera.proj(w0x, w0y, rz1); _rubTopX[0] = camera.px; _rubTopY[0] = camera.py;
    camera.proj(w1x, w1y, rz1); _rubTopX[1] = camera.px; _rubTopY[1] = camera.py;
    camera.proj(w2x, w2y, rz1); _rubTopX[2] = camera.px; _rubTopY[2] = camera.py;
    camera.proj(w3x, w3y, rz1); _rubTopX[3] = camera.px; _rubTopY[3] = camera.py;

    camera.proj(w0x, w0y, rz0); _rubBotX[0] = camera.px; _rubBotY[0] = camera.py;
    camera.proj(w1x, w1y, rz0); _rubBotX[1] = camera.px; _rubBotY[1] = camera.py;
    camera.proj(w2x, w2y, rz0); _rubBotX[2] = camera.px; _rubBotY[2] = camera.py;
    camera.proj(w3x, w3y, rz0); _rubBotX[3] = camera.px; _rubBotY[3] = camera.py;

    const fadeAlpha = clamp(alpha, 0, 1);
    if (fadeAlpha < 0.99) ctx.globalAlpha = fadeAlpha;
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.85 * lineScale;

    // Pick the single front-facing face from each opposite vertical pair (0-1 vs 2-3, and 1-2 vs 3-0)
    const fA = (_rubTopY[0] + _rubTopY[1] >= _rubTopY[2] + _rubTopY[3]) ? 0 : 2;
    const fB = (_rubTopY[1] + _rubTopY[2] >= _rubTopY[3] + _rubTopY[0]) ? 1 : 3;
    const fAn = (fA + 1) & 3;
    const fBn = (fB + 1) & 3;
    const leftFill = r.scorch > 0.02 ? mixHex(pal.left, theme.scorch, r.scorch * 0.62) : pal.left;
    const rightFill = r.scorch > 0.02 ? mixHex(pal.right, theme.scorch, r.scorch * 0.65) : pal.right;
    const aIsLeft = (_rubTopX[fA] + _rubTopX[fAn]) <= (_rubTopX[fB] + _rubTopX[fBn]);

    ctx.fillStyle = aIsLeft ? leftFill : rightFill;
    ctx.beginPath();
    ctx.moveTo(_rubTopX[fA], _rubTopY[fA]);
    ctx.lineTo(_rubTopX[fAn], _rubTopY[fAn]);
    ctx.lineTo(_rubBotX[fAn], _rubBotY[fAn]);
    ctx.lineTo(_rubBotX[fA], _rubBotY[fA]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = aIsLeft ? rightFill : leftFill;
    ctx.beginPath();
    ctx.moveTo(_rubTopX[fB], _rubTopY[fB]);
    ctx.lineTo(_rubTopX[fBn], _rubTopY[fBn]);
    ctx.lineTo(_rubBotX[fBn], _rubBotY[fBn]);
    ctx.lineTo(_rubBotX[fB], _rubBotY[fB]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(_rubTopX[0], _rubTopY[0]);
    ctx.lineTo(_rubTopX[1], _rubTopY[1]);
    ctx.lineTo(_rubTopX[2], _rubTopY[2]);
    ctx.lineTo(_rubTopX[3], _rubTopY[3]);
    ctx.closePath();
    ctx.fillStyle = r.scorch > 0.02 ? mixHex(pal.top, theme.scorch, r.scorch * 0.6) : pal.top;
    ctx.fill();
    ctx.stroke();
    if (fadeAlpha < 0.99) ctx.globalAlpha = 1;
  }

  // Zero-alloc rotated block belonging to a cohesive toppling building section:
  // Always sleek outer-silhouette outlines ONLY (zero internal cube lines!) — individual cube outlines
  // appear ONLY once blocks break off into fully alone parts (or stand isolated with no neighbors)!
  _drawChunkBlock(ctx, cb, ch, wx, wy, wz, camera, vd, theme, lineScale) {
    const mat = MATERIALS[cb.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];
    const m = ch._mat;
    const m00 = m[0], m01 = m[1], m02 = m[2];
    const m10 = m[3], m11 = m[4], m12 = m[5];
    const m20 = m[6], m21 = m[7], m22 = m[8];

    // Subtle 1.032 seal merges adjacent connected faces into one clean solid architectural mass
    const dw = cb.w * 1.032;
    const dd = cb.d * 1.032;
    const dh = cb.h * 1.032;
    for (let i = 0; i < 8; i++) {
      const v = CUBE_VERTS[i];
      const lx = v[0] * dw;
      const ly = v[1] * dd;
      const lz = v[2] * dh;
      camera.proj(
        wx + m00 * lx + m01 * ly + m02 * lz,
        wy + m10 * lx + m11 * ly + m12 * lz,
        wz + m20 * lx + m21 * ly + m22 * lz
      );
      _debX[i] = camera.px;
      _debY[i] = camera.py;
    }

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1.15 * lineScale;
    const scorch = cb.scorch;

    const dotZ = m02 * vd.x + m12 * vd.y + m22 * vd.z;
    if (dotZ > 0.01) this._drawChunkFace(ctx, CF_PZ, m02, m12, m22, cb, ch, pal, theme, scorch);
    else if (dotZ < -0.01) this._drawChunkFace(ctx, CF_NZ, -m02, -m12, -m22, cb, ch, pal, theme, scorch);

    const dotX = m00 * vd.x + m10 * vd.y + m20 * vd.z;
    if (dotX > 0.01) this._drawChunkFace(ctx, CF_PX, m00, m10, m20, cb, ch, pal, theme, scorch);
    else if (dotX < -0.01) this._drawChunkFace(ctx, CF_NX, -m00, -m10, -m20, cb, ch, pal, theme, scorch);

    const dotY = m01 * vd.x + m11 * vd.y + m21 * vd.z;
    if (dotY > 0.01) this._drawChunkFace(ctx, CF_PY, m01, m11, m21, cb, ch, pal, theme, scorch);
    else if (dotY < -0.01) this._drawChunkFace(ctx, CF_NY, -m01, -m11, -m21, cb, ch, pal, theme, scorch);
  }

  _drawChunkFace(ctx, desc, nx, ny, nz, cb, ch, pal, theme, scorch) {
    const aliveSet = ch.aliveSet;
    const gx = cb.gx, gy = cb.gy, gz = cb.gz;
    const fn = desc.n;
    const fn0 = fn[0], fn1 = fn[1], fn2 = fn[2];

    // Skip hidden internal faces completely if adjacent block in chunk is still connected!
    if (aliveSet && aliveSet.has(packGridKey(gx + fn0, gy + fn1, gz + fn2))) {
      return;
    }

    const shadeColor = nz > 0.45 ? pal.top : nx * 0.5 - ny * 0.5 > 0 ? pal.left : pal.right;
    const idx = desc.idx;
    const i0 = idx[0], i1 = idx[1], i2 = idx[2], i3 = idx[3];
    ctx.beginPath();
    ctx.moveTo(_debX[i0], _debY[i0]);
    ctx.lineTo(_debX[i1], _debY[i1]);
    ctx.lineTo(_debX[i2], _debY[i2]);
    ctx.lineTo(_debX[i3], _debY[i3]);
    ctx.closePath();
    const frozen = cb.frozen || 0;
    ctx.fillStyle = frozen > 0.05
      ? mixHex(shadeColor, theme.iceTint, frozen * 0.72)
      : scorch > 0.02
      ? mixHex(shadeColor, theme.scorch, scorch * 0.65)
      : shadeColor;
    ctx.fill();

    if (!aliveSet) {
      ctx.stroke();
      return;
    }

    // Draw ONLY outer silhouette edges of connected chunks (never internal cube lines until fully separate!)
    const edges = desc.e;
    let hasAny = false;
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const ed = edges[k];
      const ex = ed[0], ey = ed[1], ez = ed[2];
      const hasCoplanar = aliveSet.has(packGridKey(gx + ex, gy + ey, gz + ez));
      const hasStep = hasCoplanar && aliveSet.has(packGridKey(gx + ex + fn0, gy + ey + fn1, gz + ez + fn2));
      if (!hasCoplanar || hasStep) {
        const va = idx[k];
        const vb = idx[(k + 1) & 3];
        ctx.moveTo(_debX[va], _debY[va]);
        ctx.lineTo(_debX[vb], _debY[vb]);
        hasAny = true;
      }
    }
    if (hasAny) ctx.stroke();
  }

  // Zero-allocation 3D tumbling debris prism (single 3x3 Euler matrix instead of 14x rotatePoint3D!)
  _drawDebris3D(ctx, d, camera, vd, theme, lineScale) {
    const mat = MATERIALS[d.material] || MATERIALS.concrete;
    const pal = mat[this.themeName];

    if (d.z > 0.2 && d.z < 18) {
      camera.proj(d.x + d.z * 0.3, d.y + d.z * 0.2, 0);
      const rad = Math.max(1.4, d.w * camera.zoom * 0.28 * clamp(1 - d.z / 20, 0.25, 1));
      ctx.fillStyle = theme.shadow;
      ctx.beginPath();
      ctx.ellipse(camera.px, camera.py, rad, rad * 0.56, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Compute XYZ Euler 3x3 rotation matrix ONCE per debris block (6 trig calls total)
    const cx = Math.cos(d.rx), sx = Math.sin(d.rx);
    const cy = Math.cos(d.ry), sy = Math.sin(d.ry);
    const cz = Math.cos(d.rz), sz = Math.sin(d.rz);

    const m00 = cy * cz;
    const m10 = cy * sz;
    const m20 = -sy;

    const m01 = sx * sy * cz - cx * sz;
    const m11 = sx * sy * sz + cx * cz;
    const m21 = sx * cy;

    const m02 = cx * sy * cz + sx * sz;
    const m12 = cx * sy * sz - sx * cz;
    const m22 = cx * cy;

    const dx = d.x, dy = d.y, dz = d.z;
    const dw = d.w, dd = d.d, dh = d.h;
    for (let i = 0; i < 8; i++) {
      const v = CUBE_VERTS[i];
      const lx = v[0] * dw;
      const ly = v[1] * dd;
      const lz = v[2] * dh;
      camera.proj(
        dx + m00 * lx + m01 * ly + m02 * lz,
        dy + m10 * lx + m11 * ly + m12 * lz,
        dz + m20 * lx + m21 * ly + m22 * lz
      );
      _debX[i] = camera.px;
      _debY[i] = camera.py;
    }

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.95 * lineScale;
    const scorch = d.scorch;

    // Test 3 axis pairs (+Z/-Z, +X/-X, +Y/-Y): at most 1 of each pair faces camera
    const dotZ = m02 * vd.x + m12 * vd.y + m22 * vd.z;
    if (dotZ > 0.01) {
      this._drawDebrisFace(ctx, FACE_PZ, m02, m12, m22, pal, theme, scorch);
    } else if (dotZ < -0.01) {
      this._drawDebrisFace(ctx, FACE_NZ, -m02, -m12, -m22, pal, theme, scorch);
    }

    const dotX = m00 * vd.x + m10 * vd.y + m20 * vd.z;
    if (dotX > 0.01) {
      this._drawDebrisFace(ctx, FACE_PX, m00, m10, m20, pal, theme, scorch);
    } else if (dotX < -0.01) {
      this._drawDebrisFace(ctx, FACE_NX, -m00, -m10, -m20, pal, theme, scorch);
    }

    const dotY = m01 * vd.x + m11 * vd.y + m21 * vd.z;
    if (dotY > 0.01) {
      this._drawDebrisFace(ctx, FACE_PY, m01, m11, m21, pal, theme, scorch);
    } else if (dotY < -0.01) {
      this._drawDebrisFace(ctx, FACE_NY, -m01, -m11, -m21, pal, theme, scorch);
    }
  }

  _drawDebrisFace(ctx, idx, nx, ny, nz, pal, theme, scorch) {
    const shadeColor = nz > 0.45 ? pal.top : nx * 0.5 - ny * 0.5 > 0 ? pal.left : pal.right;
    const i0 = idx[0], i1 = idx[1], i2 = idx[2], i3 = idx[3];
    ctx.beginPath();
    ctx.moveTo(_debX[i0], _debY[i0]);
    ctx.lineTo(_debX[i1], _debY[i1]);
    ctx.lineTo(_debX[i2], _debY[i2]);
    ctx.lineTo(_debX[i3], _debY[i3]);
    ctx.closePath();
    ctx.fillStyle = scorch > 0.02 ? mixHex(shadeColor, theme.scorch, scorch * 0.65) : shadeColor;
    ctx.fill();
    ctx.stroke();
  }

  _drawCar(ctx, c, camera, theme, lineScale) {
    const w = c.axis === 'x' ? 0.36 : 0.66;
    const d = c.axis === 'x' ? 0.66 : 0.36;
    const h = 0.3;
    const x0 = c.x - w * 0.5, x1 = c.x + w * 0.5;
    const y0 = c.y - d * 0.5, y1 = c.y + d * 0.5;
    const z0 = c.z, z1 = c.z + h;

    camera.proj(x0, y0, z1); const t00x = camera.px, t00y = camera.py;
    camera.proj(x1, y0, z1); const t10x = camera.px, t10y = camera.py;
    camera.proj(x1, y1, z1); const t11x = camera.px, t11y = camera.py;
    camera.proj(x0, y1, z1); const t01x = camera.px, t01y = camera.py;
    camera.proj(x1, y1, z0); const b11x = camera.px, b11y = camera.py;
    camera.proj(x1, y0, z0); const b10x = camera.px, b10y = camera.py;
    camera.proj(x0, y1, z0); const b01x = camera.px, b01y = camera.py;

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.85 * lineScale;
    ctx.fillStyle = c.tone === 'accent' ? theme.carAccent : theme.carFill;

    ctx.beginPath();
    ctx.moveTo(t10x, t10y); ctx.lineTo(t11x, t11y); ctx.lineTo(b11x, b11y); ctx.lineTo(b10x, b10y);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t11x, t11y); ctx.lineTo(t01x, t01y); ctx.lineTo(b01x, b01y); ctx.lineTo(b11x, b11y);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(t00x, t00y); ctx.lineTo(t10x, t10y); ctx.lineTo(t11x, t11y); ctx.lineTo(t01x, t01y);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }

  // Minimalist architectural block boat (ferry, barge, or speedboat) with crisp wake
  _drawBoat(ctx, b, camera, theme, lineScale) {
    const isBarge = b.kind === 'barge';
    const isSpeed = b.kind === 'speedboat';
    const len = isBarge ? 1.8 : isSpeed ? 0.95 : 1.35;
    const wid = isBarge ? 0.72 : isSpeed ? 0.44 : 0.6;
    const hHull = isBarge ? 0.34 : 0.28;

    const w = b.axis === 'x' ? wid : len;
    const d = b.axis === 'x' ? len : wid;
    const bob = b.launched ? 0 : Math.sin(this.time * 2.8 + b.bobPhase) * 0.03;
    const z0 = b.z + bob;
    const z1 = z0 + hHull;

    // Subtle water wake chevron behind boat when cruising
    if (!b.launched) {
      const wakeBack = (len * 0.5 + 0.2) * b.dir;
      const wakeTail = (len * 0.5 + (isSpeed ? 1.35 : 0.85)) * b.dir;
      const wx0 = b.axis === 'x' ? b.x : b.x - wakeBack;
      const wy0 = b.axis === 'x' ? b.y - wakeBack : b.y;
      const wxL = b.axis === 'x' ? b.x - wid * 0.55 : b.x - wakeTail;
      const wyL = b.axis === 'x' ? b.y - wakeTail : b.y - wid * 0.55;
      const wxR = b.axis === 'x' ? b.x + wid * 0.55 : b.x - wakeTail;
      const wyR = b.axis === 'x' ? b.y - wakeTail : b.y + wid * 0.55;
      ctx.strokeStyle = theme.waterRipple;
      ctx.lineWidth = 1.05 * lineScale;
      ctx.beginPath();
      camera.proj(wxL, wyL, 0.02); ctx.moveTo(camera.px, camera.py);
      camera.proj(wx0, wy0, 0.02); ctx.lineTo(camera.px, camera.py);
      camera.proj(wxR, wyR, 0.02); ctx.lineTo(camera.px, camera.py);
      ctx.stroke();
    }

    const drawBox = (x0, y0, x1, y1, bz0, bz1, fill) => {
      camera.proj(x0, y0, bz1); const t00x = camera.px, t00y = camera.py;
      camera.proj(x1, y0, bz1); const t10x = camera.px, t10y = camera.py;
      camera.proj(x1, y1, bz1); const t11x = camera.px, t11y = camera.py;
      camera.proj(x0, y1, bz1); const t01x = camera.px, t01y = camera.py;
      camera.proj(x1, y1, bz0); const b11x = camera.px, b11y = camera.py;
      camera.proj(x1, y0, bz0); const b10x = camera.px, b10y = camera.py;
      camera.proj(x0, y1, bz0); const b01x = camera.px, b01y = camera.py;

      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(t10x, t10y); ctx.lineTo(t11x, t11y); ctx.lineTo(b11x, b11y); ctx.lineTo(b10x, b10y);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(t11x, t11y); ctx.lineTo(t01x, t01y); ctx.lineTo(b01x, b01y); ctx.lineTo(b11x, b11y);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(t00x, t00y); ctx.lineTo(t10x, t10y); ctx.lineTo(t11x, t11y); ctx.lineTo(t01x, t01y);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    };

    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 0.9 * lineScale;
    const hullFill = isBarge ? (this.themeName === 'light' ? '#d4d8dd' : '#2a303a') : b.tone === 'accent' ? theme.carAccent : theme.carFill;
    drawBox(b.x - w * 0.5, b.y - d * 0.5, b.x + w * 0.5, b.y + d * 0.5, z0, z1, hullFill);

    // Crisp minimalist deckhouse / cabin block on top!
    if (!isSpeed) {
      const cw = w * (isBarge ? 0.62 : 0.66);
      const cd = d * (isBarge ? 0.55 : 0.56);
      const cabFill = isBarge ? theme.carAccent : theme.carFill;
      drawBox(b.x - cw * 0.5, b.y - cd * 0.5, b.x + cw * 0.5, b.y + cd * 0.5, z1, z1 + (isBarge ? 0.26 : 0.32), cabFill);
    }
  }

  _drawShell(ctx, s, camera, theme) {
    const p = camera.project(s.x, s.y, s.z);
    const tail = camera.project(
      s.x - (s.tx - s.sx) * 0.08,
      s.y - (s.ty - s.sy) * 0.08,
      s.z + 2.4
    );
    const ground = camera.project(s.tx, s.ty, s.tz);
    const accent = s.kind === 'ice' ? theme.ice : s.kind === 'gravbomb' ? theme.violet : theme.vermilion;

    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([4, 3]);
    this._strokeIsoCircle(
      ctx,
      camera,
      s.tx,
      s.ty,
      s.tz,
      s.kind === 'nuke' ? 3.8 : s.kind === 'gravbomb' ? 2.6 : s.kind === 'ice' ? 2.2 : 1.2,
      18
    );
    ctx.restore();

    ctx.strokeStyle = accent;
    ctx.lineWidth = s.kind === 'nuke' ? 2.8 : 2.0;
    ctx.beginPath();
    ctx.moveTo(tail.x, tail.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();

    ctx.fillStyle = s.kind === 'ice' ? theme.iceTint : theme.ink;
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s.kind === 'nuke' ? 5.5 : s.kind === 'gravbomb' || s.kind === 'ice' ? 4.2 : 3.4, 0, Math.PI * 2);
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
    camera.proj(p.x, p.y, p.z);
    const px = camera.px;
    const py = camera.py;
    const alpha = clamp(p.life / p.maxLife, 0, 1);

    if (p.kind === 'spark') {
      camera.proj(p.x - p.vx * 0.045, p.y - p.vy * 0.045, Math.max(0.04, p.z - p.vz * 0.045));
      const tx = camera.px;
      const ty = camera.py;
      ctx.globalAlpha = clamp(alpha * 1.2, 0, 1);
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = Math.max(1.3, p.size * camera.zoom * 0.24);
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = theme.fireCore;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.1, p.size * camera.zoom * 0.14), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }

    if (p.kind === 'ice') {
      const s = p.size * camera.zoom * 1.15;
      ctx.globalAlpha = clamp(alpha * 1.15, 0, 1);
      ctx.fillStyle = theme.iceTint;
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(px, py - s * 1.15);
      ctx.lineTo(px + s * 0.72, py);
      ctx.lineTo(px, py + s * 1.15);
      ctx.lineTo(px - s * 0.72, py);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    if (p.kind === 'shard') {
      const s = p.size * camera.zoom;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = theme.glassFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(px, py - s);
      ctx.lineTo(px + s * 0.8, py + s * 0.5);
      ctx.lineTo(px - s * 0.6, py + s * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    const isFire = p.kind === 'fire';
    const isDust = p.kind === 'dust';
    const r = Math.max(1.3, p.size * camera.zoom * (isDust ? 0.58 : 0.52));
    ctx.globalAlpha = isFire ? alpha * 0.92 : isDust ? alpha * 0.85 : alpha * 0.76;
    ctx.fillStyle = isFire ? theme.fireFill : isDust ? theme.dustFill : theme.smokeFill;

    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();

    if (isFire || r >= 2.6) {
      ctx.strokeStyle = isFire ? theme.ink : theme.inkSoft;
      ctx.lineWidth = isFire ? 1.1 : 0.9;
      ctx.stroke();
    }

    if (isFire && alpha > 0.45) {
      ctx.fillStyle = theme.fireCore;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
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

  // Sculptural minimalist Paper/Ink mushroom cloud (flared ground skirt + continuous curved stem + Wilson ring + domed billowing cap!)
  _drawMushroomsOverlay(ctx, weapons, camera, theme) {
    for (const m of weapons.mushrooms) {
      const t = clamp(m.age / m.duration, 0, 1);
      const rise = 1 - Math.pow(1 - clamp(m.age / 2.4, 0, 1), 2.2);
      const fade = t > 0.62 ? clamp(1 - (t - 0.62) / 0.38, 0, 1) : 1;
      const stemH = 2.5 + rise * 17.5;
      const zoomScale = camera.zoom * 0.56;
      const capR = (3.4 + rise * 5.8) * (0.9 + t * 0.24) * zoomScale;
      const capH = capR * 0.62;
      const stemBaseW = (1.6 + rise * 1.4) * zoomScale;
      const stemMidW = (0.72 + rise * 0.55) * zoomScale;
      const stemTopW = (1.05 + rise * 0.85) * zoomScale;

      const pBase = camera.project(m.x, m.y, 0.2);
      const pTop = camera.project(m.x, m.y, stemH);
      const pMidY = pBase.y + (pTop.y - pBase.y) * 0.52;
      const bx = pBase.x;
      const by = pBase.y;
      const cy = pTop.y;
      const earlyGlow = clamp(1 - m.age / 1.5, 0, 1);
      const bodyFill = earlyGlow > 0.45 ? theme.fireFill : theme.smokeFill;
      const shadeFill = this.themeName === 'light' ? 'rgba(22, 23, 26, 0.12)' : 'rgba(0, 0, 0, 0.34)';

      ctx.save();
      ctx.globalAlpha = fade * 0.94;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      // 1. Wide low ground-surge base skirt hugging ground zero
      const skirtW = capR * (0.72 + rise * 0.25);
      const skirtH = skirtW * 0.26;
      ctx.fillStyle = theme.smokeFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(bx, by, skirtW, skirtH, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2. Continuous smoothly-tapered hourglass stem rising cleanly into cap underside
      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(bx - stemBaseW, by);
      ctx.bezierCurveTo(
        bx - stemBaseW * 0.58, by - (by - cy) * 0.28,
        bx - stemMidW, pMidY,
        bx - stemTopW, cy + capH * 0.16
      );
      ctx.lineTo(bx + stemTopW, cy + capH * 0.16);
      ctx.bezierCurveTo(
        bx + stemMidW, pMidY,
        bx + stemBaseW * 0.58, by - (by - cy) * 0.28,
        bx + stemBaseW, by
      );
      ctx.closePath();
      ctx.fill();

      // Subtle architectural right-side shadow along stem
      ctx.fillStyle = shadeFill;
      ctx.beginPath();
      ctx.moveTo(bx, cy + capH * 0.16);
      ctx.lineTo(bx + stemTopW, cy + capH * 0.16);
      ctx.bezierCurveTo(
        bx + stemMidW, pMidY,
        bx + stemBaseW * 0.58, by - (by - cy) * 0.28,
        bx + stemBaseW, by
      );
      ctx.lineTo(bx + stemBaseW * 0.12, by);
      ctx.closePath();
      ctx.fill();

      // Crisp left & right ink contour edges on stem
      ctx.beginPath();
      ctx.moveTo(bx - stemBaseW, by);
      ctx.bezierCurveTo(
        bx - stemBaseW * 0.58, by - (by - cy) * 0.28,
        bx - stemMidW, pMidY,
        bx - stemTopW, cy + capH * 0.16
      );
      ctx.moveTo(bx + stemBaseW, by);
      ctx.bezierCurveTo(
        bx + stemBaseW * 0.58, by - (by - cy) * 0.28,
        bx + stemMidW, pMidY,
        bx + stemTopW, cy + capH * 0.16
      );
      ctx.stroke();

      // 3. Single crisp thin Wilson condensation collar ring around mid-upper stem
      if (rise > 0.25) {
        const ringY = by + (cy - by) * 0.64;
        const ringR = stemTopW * 2.15;
        ctx.strokeStyle = theme.ink;
        ctx.fillStyle = theme.smokeFill;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(bx, ringY, ringR, ringR * 0.26, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // 4. Sculptural billowing domed mushroom cap (continuous multi-lobe cloud silhouette!)
      const traceCap = () => {
        ctx.beginPath();
        ctx.moveTo(bx - capR * 0.78, cy + capH * 0.16);
        // Left curling underside lobe -> upper-left shoulder
        ctx.bezierCurveTo(
          bx - capR * 1.15, cy + capH * 0.12,
          bx - capR * 1.12, cy - capH * 0.52,
          bx - capR * 0.68, cy - capH * 0.78
        );
        // Tall rounded central crown dome
        ctx.bezierCurveTo(
          bx - capR * 0.44, cy - capH * 1.24,
          bx + capR * 0.44, cy - capH * 1.24,
          bx + capR * 0.68, cy - capH * 0.78
        );
        // Upper-right shoulder -> right curling underside lobe
        ctx.bezierCurveTo(
          bx + capR * 1.12, cy - capH * 0.52,
          bx + capR * 1.15, cy + capH * 0.12,
          bx + capR * 0.78, cy + capH * 0.16
        );
        // Tucked flat-curved underside belly curving neatly into stem neck
        ctx.bezierCurveTo(
          bx + capR * 0.44, cy + capH * 0.34,
          bx - capR * 0.44, cy + capH * 0.34,
          bx - capR * 0.78, cy + capH * 0.16
        );
        ctx.closePath();
      };

      ctx.fillStyle = bodyFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.85;
      traceCap();
      ctx.fill();

      // Soft architectural underside shading inside cap belly (gives crisp 3D volume!)
      ctx.save();
      traceCap();
      ctx.clip();
      ctx.fillStyle = shadeFill;
      ctx.beginPath();
      ctx.ellipse(bx, cy + capH * 0.24, capR * 0.98, capH * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      // Subtle early vermilion inner-ember glow at cap core during first 1.2s
      if (earlyGlow > 0.05) {
        ctx.globalAlpha = fade * earlyGlow * 0.55;
        ctx.fillStyle = theme.vermilion;
        ctx.beginPath();
        ctx.ellipse(bx, cy - capH * 0.12, capR * 0.58, capH * 0.38, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Re-stroke the FULL domed mushroom cap silhouette cleanly on top!
      traceCap();
      ctx.stroke();

      // Subtle minimalist inner cloud-billow contour arc
      ctx.globalAlpha = fade * 0.32;
      ctx.lineWidth = 1.15;
      ctx.beginPath();
      ctx.arc(bx, cy - capH * 0.35, capR * 0.52, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();

      ctx.restore();
    }
  }

  // Tectonic ground fissures ripping along user-drawn Fault Lines!
  _drawFaults(ctx, weapons, camera, theme) {
    if (!weapons.faults || weapons.faults.length === 0) return;
    const zoomScale = clamp(camera.zoom / 11, 0.65, 1.55);

    ctx.save();
    for (let i = 0; i < weapons.faults.length; i++) {
      const f = weapons.faults[i];
      if (!f.crackPts || f.crackPts.length < 2) continue;
      const alpha = f.alpha;
      if (alpha <= 0.02) continue;
      const ripping = f.headDist < f.totalLen - 0.1;

      // Build screen polyline up to f.headDist
      const pts = f.crackPts;
      let headX = pts[0].x;
      let headY = pts[0].y;

      const traceFissure = () => {
        ctx.beginPath();
        camera.proj(pts[0].x, pts[0].y, 0.03);
        ctx.moveTo(camera.px, camera.py);
        for (let k = 1; k < pts.length; k++) {
          const prev = pts[k - 1];
          const cur = pts[k];
          if (cur.cum <= f.headDist) {
            camera.proj(cur.x, cur.y, 0.03);
            ctx.lineTo(camera.px, camera.py);
            headX = cur.x;
            headY = cur.y;
          } else {
            const span = Math.max(0.001, cur.cum - prev.cum);
            const u = clamp((f.headDist - prev.cum) / span, 0, 1);
            headX = prev.x + (cur.x - prev.x) * u;
            headY = prev.y + (cur.y - prev.y) * u;
            camera.proj(headX, headY, 0.03);
            ctx.lineTo(camera.px, camera.py);
            break;
          }
        }
      };

      // Wide outer ground fracture shadow/bevel
      ctx.globalAlpha = alpha * 0.32;
      ctx.strokeStyle = theme.craterFill;
      ctx.lineWidth = 9.0 * zoomScale * alpha;
      traceFissure();
      ctx.stroke();

      // Deep architectural ink rift trench
      ctx.globalAlpha = alpha * 0.94;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 4.2 * zoomScale * (0.45 + 0.55 * alpha);
      traceFissure();
      ctx.stroke();

      // Short branching seismic micro-cracks at alternating vertices
      ctx.globalAlpha = alpha * 0.65;
      ctx.lineWidth = 1.2 * zoomScale;
      ctx.beginPath();
      for (let k = 1; k < pts.length - 1; k += 2) {
        if (pts[k].cum > f.headDist) break;
        const p = pts[k];
        const prev = pts[k - 1];
        const dx = p.x - prev.x;
        const dy = p.y - prev.y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        const side = (k % 4 === 1) ? 1 : -1;
        const bx = p.x + (-dy / d * side * 1.35 + dx / d * 0.5);
        const by = p.y + (dx / d * side * 1.35 + dy / d * 0.5);
        camera.proj(p.x, p.y, 0.03);
        ctx.moveTo(camera.px, camera.py);
        camera.proj(bx, by, 0.03);
        ctx.lineTo(camera.px, camera.py);
      }
      ctx.stroke();

      // Glowing vermilion seismic core seam while actively ripping (or hot for 1.8s)
      const glow = ripping ? 1 : clamp(1 - (f.age - f.totalLen / Math.max(1, f.speed)) / 1.8, 0, 1);
      if (glow > 0.03) {
        ctx.globalAlpha = glow * alpha * 0.92;
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 1.8 * zoomScale;
        traceFissure();
        ctx.stroke();
      }

      // Live ripping spark head at the advancing fault tip
      if (ripping) {
        camera.proj(headX, headY, 0.08);
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(camera.px, camera.py, (5.5 + Math.sin(this.time * 48) * 1.6) * zoomScale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Crystalline hexagonal frost zones from Ice Bombs (with geometric fracture ribs!)
  _drawIceZones(ctx, weapons, camera, theme) {
    if (!weapons.iceZones || weapons.iceZones.length === 0) return;

    ctx.save();
    for (let i = 0; i < weapons.iceZones.length; i++) {
      const iz = weapons.iceZones[i];
      if (iz.alpha <= 0.02) continue;
      const r = iz.r * (0.45 + 0.55 * iz.alpha);

      // Pale glacier frost polygon on street
      ctx.globalAlpha = iz.alpha * 0.72;
      ctx.fillStyle = theme.iceFrost;
      ctx.beginPath();
      for (let s = 0; s < 12; s++) {
        const ang = (s / 12) * Math.PI * 2 + (iz.seed % 7) * 0.15;
        const rad = r * (0.86 + Math.sin(s * 3 + iz.seed) * 0.12);
        camera.proj(iz.x + Math.cos(ang) * rad, iz.y + Math.sin(ang) * rad, 0.03);
        if (s === 0) ctx.moveTo(camera.px, camera.py);
        else ctx.lineTo(camera.px, camera.py);
      }
      ctx.closePath();
      ctx.fill();

      // Crisp geometric crystal perimeter + 6 snowflake fracture spokes
      ctx.globalAlpha = iz.alpha * 0.85;
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.globalAlpha = iz.alpha * 0.6;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      const rot = (iz.seed % 10) * 0.2;
      for (let s = 0; s < 6; s++) {
        const a = rot + (s / 6) * Math.PI * 2;
        const ex = iz.x + Math.cos(a) * r * 0.92;
        const ey = iz.y + Math.sin(a) * r * 0.92;
        camera.proj(iz.x, iz.y, 0.035);
        ctx.moveTo(camera.px, camera.py);
        camera.proj(ex, ey, 0.035);
        ctx.lineTo(camera.px, camera.py);

        // Short V-barb halfway along each crystal spoke
        const mx = iz.x + Math.cos(a) * r * 0.56;
        const my = iz.y + Math.sin(a) * r * 0.56;
        for (const side of [-0.55, 0.55]) {
          const bx = mx + Math.cos(a + side) * r * 0.24;
          const by = my + Math.sin(a + side) * r * 0.24;
          camera.proj(mx, my, 0.035);
          ctx.moveTo(camera.px, camera.py);
          camera.proj(bx, by, 0.035);
          ctx.lineTo(camera.px, camera.py);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // Clean Minimalist Gravity Bomb (single crisp ground ring + subtle lift wash + one calm rising ring!)
  _drawGravityBombs(ctx, weapons, camera, theme) {
    if (!weapons.gravBombs || weapons.gravBombs.length === 0) return;

    ctx.save();
    for (let i = 0; i < weapons.gravBombs.length; i++) {
      const g = weapons.gravBombs[i];
      const rad = g.radius;

      if (g.age < g.holdDur) {
        const isHold = g.age >= g.liftDur;
        const liftT = clamp(g.age / Math.max(0.1, g.liftDur), 0, 1);
        const holdT = isHold ? clamp((g.age - g.liftDur) / Math.max(0.05, g.holdDur - g.liftDur), 0, 1) : 0;
        const ringR = rad * (isHold ? 1 - holdT * 0.2 : 1.0);

        // Subtle pale-violet ground disc wash
        ctx.beginPath();
        for (let s = 0; s <= 28; s++) {
          const a = (s / 28) * Math.PI * 2;
          camera.proj(g.x + Math.cos(a) * ringR, g.y + Math.sin(a) * ringR, 0.05);
          if (s === 0) ctx.moveTo(camera.px, camera.py);
          else ctx.lineTo(camera.px, camera.py);
        }
        ctx.closePath();
        ctx.globalAlpha = isHold ? 0.14 : 0.08;
        ctx.fillStyle = theme.violet;
        ctx.fill();

        // Single clean ground perimeter circle
        ctx.globalAlpha = isHold ? 0.85 : 0.65;
        ctx.strokeStyle = theme.violet;
        ctx.lineWidth = isHold ? 2.0 : 1.5;
        ctx.stroke();

        // Single clean rising elevation ring gliding calmly to apex
        const elevZ = isHold ? 13.5 : liftT * 13.5;
        ctx.globalAlpha = isHold ? 0.72 : 0.55;
        ctx.strokeStyle = theme.violet;
        ctx.lineWidth = 1.4;
        this._strokeIsoCircle(ctx, camera, g.x, g.y, elevZ, ringR * 0.88, 28);
      } else {
        // Phase 3: Single crisp violet slam shock ring on the ground
        const slamT = clamp((g.age - g.holdDur) / Math.max(0.1, g.endDur - g.holdDur), 0, 1);
        ctx.globalAlpha = (1 - slamT) * 0.85;
        ctx.strokeStyle = theme.violet;
        ctx.lineWidth = 2.4 * (1 - slamT * 0.5);
        this._strokeIsoCircle(ctx, camera, g.x, g.y, 0.08, rad * (0.75 + slamT * 0.5), 28);
      }
    }
    ctx.restore();
  }

  _drawTetherPowerTag(ctx, x, y, power, theme) {
    const label = power >= 3.65 ? `${power.toFixed(1)}× MAX` : `${power.toFixed(1)}×`;
    ctx.save();
    ctx.font = '700 10px "JetBrains Mono", monospace';
    const tw = ctx.measureText(label).width;
    const bw = tw + 12;
    const bh = 18;
    ctx.fillStyle = theme.bg;
    ctx.strokeStyle = power >= 2.0 ? theme.vermilion : theme.ink;
    ctx.lineWidth = 1.4;
    ctx.fillRect(x - bw * 0.5, y - bh * 0.5 - 12, bw, bh);
    ctx.strokeRect(x - bw * 0.5, y - bh * 0.5 - 12, bw, bh);
    ctx.fillStyle = power >= 2.0 ? theme.vermilion : theme.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y - 11.5);
    ctx.restore();
  }

  // Hydraulic Domino Tether steel demolition cables pulling buildings head-on into each other!
  _drawTethers(ctx, weapons, camera, theme) {
    if (!weapons.tethers || weapons.tethers.length === 0) return;

    ctx.save();
    for (let i = 0; i < weapons.tethers.length; i++) {
      const t = weapons.tethers[i];
      const pA = camera.project(t.ax, t.ay, t.az);
      const pB = camera.project(t.bx, t.by, t.bz);
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;
      const pwr = t.power || 1.0;

      if (!t.snapped) {
        // High-frequency tension vibration scaled by distance power!
        const vib = Math.sin(this.time * (90 + pwr * 18) + i * 2.1) * (0.6 + t.tension * (2.4 + pwr * 1.1));
        const midX = (pA.x + pB.x) * 0.5 + px * vib;
        const midY = (pA.y + pB.y) * 0.5 + py * vib;

        // Crisp dark steel cable backing (thicker at high tension power!)
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 2.8 + pwr * 0.75 + t.tension * 1.3;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
        ctx.stroke();

        // Vermilion high-stress inner wire
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 1.4 + pwr * 0.45 + t.tension * 0.9;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(midX, midY, pB.x, pB.y);
        ctx.stroke();

        // Inward-marching winch chevrons (4 chevrons on long hyper-tethers!)
        const pulse = (this.time * (2.4 + pwr * 0.55)) % 1;
        const chevCount = pwr >= 2.2 ? 2 : 1;
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 1.6 + pwr * 0.15;
        for (let ci = 0; ci < chevCount; ci++) {
          const pOff = (pulse + ci * 0.5) % 1;
          for (const side of [-1, 1]) {
            const frac = side === -1 ? 0.15 + pOff * 0.31 : 0.85 - pOff * 0.31;
            const cx = pA.x + dx * frac + px * vib * (1 - Math.abs(frac - 0.5) * 2);
            const cy = pA.y + dy * frac + py * vib * (1 - Math.abs(frac - 0.5) * 2);
            const dir = side === -1 ? 1 : -1;
            const ax = ux * dir;
            const ay = uy * dir;
            ctx.beginPath();
            ctx.moveTo(cx - ax * 5 + px * 5.5, cy - ay * 5 + py * 5.5);
            ctx.lineTo(cx + ax * 4.5, cy + ay * 4.5);
            ctx.lineTo(cx - ax * 5 - px * 5.5, cy - ay * 5 - py * 5.5);
            ctx.stroke();
          }
        }

        // Live tension power badge at cable midpoint
        if (dist > 40) {
          this._drawTetherPowerTag(ctx, midX, midY, pwr, theme);
        }

        // Architectural anchor clamp rings at A and B
        for (const pt of [pA, pB]) {
          ctx.fillStyle = theme.bg;
          ctx.strokeStyle = theme.ink;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 6.2 + pwr * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = theme.vermilion;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.6 + pwr * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        // Snapped cable halves whipping back toward anchors A and B!
        const u = clamp(t.snapAge / 0.55, 0, 1);
        const alpha = 1 - u;
        const reach = (1 - u) * 0.44;
        const whip = Math.sin(u * 26) * (1 - u) * (12 + pwr * 4);

        ctx.globalAlpha = alpha;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = (2.0 + pwr * 0.4) * alpha + 0.5;
        ctx.beginPath();
        ctx.moveTo(pA.x, pA.y);
        ctx.quadraticCurveTo(pA.x + dx * reach * 0.55 + px * whip, pA.y + dy * reach * 0.55 + py * whip, pA.x + dx * reach, pA.y + dy * reach);
        ctx.moveTo(pB.x, pB.y);
        ctx.quadraticCurveTo(pB.x - dx * reach * 0.55 - px * whip, pB.y - dy * reach * 0.55 - py * whip, pB.x - dx * reach, pB.y - dy * reach);
        ctx.stroke();

        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 1.2 * alpha + 0.3;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Live Hold-to-Aim & Head-On Trajectory Preview System!
  _drawAimPreview(ctx, weapons, camera, theme, groundPass) {
    const hover = weapons.hover;
    if (!hover && !weapons.aiming) return;
    const w = weapons.getActiveWeapon();
    const target = weapons.aiming ? weapons.aimCurrent : hover;
    if (!target) return;

    const accentColor =
      w.id === 'ice' || w.id === 'frostlance' || w.id === 'lightning'
        ? theme.ice
        : w.id === 'gravbomb' || w.id === 'gravwell' || w.id === 'timebomb' || w.id === 'shrinker'
        ? theme.violet
        : theme.vermilion;

    // Ground-pass draws exact blast footprint contour, Laser Grid cage footprint, Vacuum suction ring & Fault Line preview
    if (groundPass) {
      if (w.mode === 'draw-path') {
        const draft = weapons.faultDraft;
        if (weapons.aiming && draft && draft.length >= 2) {
          ctx.save();
          ctx.strokeStyle = theme.vermilion;
          ctx.lineWidth = 2.8;
          ctx.setLineDash([7, 4]);
          ctx.beginPath();
          for (let i = 0; i < draft.length; i++) {
            camera.proj(draft[i].x, draft[i].y, 0.08);
            if (i === 0) ctx.moveTo(camera.px, camera.py);
            else ctx.lineTo(camera.px, camera.py);
          }
          camera.proj(target.x, target.y, 0.08);
          ctx.lineTo(camera.px, camera.py);
          ctx.stroke();

          ctx.setLineDash([]);
          ctx.fillStyle = theme.vermilion;
          for (let i = 0; i < draft.length; i++) {
            camera.proj(draft[i].x, draft[i].y, 0.08);
            ctx.beginPath();
            ctx.arc(camera.px, camera.py, 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        } else if (hover) {
          ctx.save();
          ctx.strokeStyle = theme.inkSoft;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 4]);
          this._strokeIsoCircle(ctx, camera, hover.x, hover.y, 0.06, 1.8, 20);
          ctx.restore();
        }
        return;
      }

      if (w.id === 'lasergrid') {
        const half = 9.5;
        ctx.save();
        ctx.strokeStyle = weapons.aiming ? theme.vermilion : theme.inkSoft;
        ctx.lineWidth = weapons.aiming ? 1.8 : 1.1;
        ctx.setLineDash(weapons.aiming ? [6, 3] : [4, 4]);
        const c0 = camera.project(target.x - half, target.y - half, 0.08);
        const c1 = camera.project(target.x + half, target.y - half, 0.08);
        const c2 = camera.project(target.x + half, target.y + half, 0.08);
        const c3 = camera.project(target.x - half, target.y + half, 0.08);
        ctx.beginPath();
        ctx.moveTo(c0.x, c0.y);
        ctx.lineTo(c1.x, c1.y);
        ctx.lineTo(c2.x, c2.y);
        ctx.lineTo(c3.x, c3.y);
        ctx.closePath();
        ctx.stroke();

        // Crisp inner slice lines showing exact crisscross cut lanes
        ctx.lineWidth = weapons.aiming ? 1.0 : 0.75;
        ctx.globalAlpha = weapons.aiming ? 0.55 : 0.32;
        for (const off of [-4.75, 0, 4.75]) {
          const a1 = camera.project(target.x + off, target.y - half, 0.08);
          const a2 = camera.project(target.x + off, target.y + half, 0.08);
          const b1 = camera.project(target.x - half, target.y + off, 0.08);
          const b2 = camera.project(target.x + half, target.y + off, 0.08);
          ctx.beginPath();
          ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y);
          ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y);
          ctx.stroke();
        }
        ctx.restore();
        return;
      }

      if (w.id === 'vacuum') {
        const vacActive = weapons.experimental && weapons.experimental.vacuum.active;
        ctx.save();
        ctx.strokeStyle = vacActive ? theme.vermilion : theme.inkSoft;
        ctx.lineWidth = vacActive ? 1.85 : 1.2;
        ctx.setLineDash([5, 4]);
        this._strokeIsoCircle(ctx, camera, target.x, target.y, 0.08, 6.0, 28);
        if (target.z > 0.55) {
          ctx.globalAlpha = 0.5;
          this._strokeIsoCircle(ctx, camera, target.x, target.y, target.z, 3.6, 20);
        }
        ctx.restore();
        return;
      }

      if (w.mode === 'aim-point' || w.id === 'laser' || w.id === 'autocannon' || w.id === 'shrinker') {
        ctx.save();
        const rad = w.id === 'laser' ? 1.15 : w.radius * (weapons.aiming ? 0.96 : 0.78);
        ctx.strokeStyle = weapons.aiming ? accentColor : theme.inkSoft;
        ctx.lineWidth = weapons.aiming ? 1.85 : 1.15;
        ctx.setLineDash(weapons.aiming ? [6, 3] : [4, 4]);
        this._strokeIsoCircle(ctx, camera, target.x, target.y, Math.max(0.06, target.z), rad, 28);
        if (target.z > 0.6) {
          ctx.globalAlpha = 0.34;
          ctx.lineWidth = 0.95;
          this._strokeIsoCircle(ctx, camera, target.x, target.y, 0.06, Math.min(rad, 4.5), 22);
        }
        ctx.restore();
      }
      return;
    }

    // Foreground-pass draws crisp aiming trajectories, 3D elevation plumb-line, kinetic speed tag, Tether cables & lock-on reticles!
    ctx.save();

    // 3D Vertical Plumb-Line from ground (z=0) straight up to exact target elevation (z>0.55) so depth is 100% unambiguous!
    if (target.z > 0.55 && !(w.mode === 'aim-dir' && weapons.aiming && GROUND_DRAG_WEAPON_IDS.has(w.id))) {
      const pGround = camera.project(target.x, target.y, 0.05);
      const pElev = camera.project(target.x, target.y, target.z);
      ctx.strokeStyle = weapons.aiming ? accentColor : theme.inkSoft;
      ctx.lineWidth = 1.05;
      ctx.globalAlpha = weapons.aiming ? 0.72 : 0.48;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(pGround.x, pGround.y);
      ctx.lineTo(pElev.x, pElev.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = weapons.aiming ? accentColor : theme.inkSoft;
      ctx.beginPath();
      ctx.arc(pGround.x, pGround.y, 2.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (w.mode === 'tether' && weapons.aiming && weapons.aimStart) {
      const pA = camera.project(weapons.aimStart.x, weapons.aimStart.y, Math.max(0.5, weapons.aimStart.z));
      const pB = camera.project(target.x, target.y, Math.max(0.5, target.z));
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const dist = Math.max(1, Math.hypot(dx, dy));
      const ux = dx / dist;
      const uy = dy / dist;
      const px = -uy;
      const py = ux;
      const pwr = weapons.computeTetherPower(weapons.aimStart, target);

      // Dashed tension preview cable (grows thicker the further you stretch!)
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.8 + pwr * 0.65;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Inward pull chevrons showing both anchored buildings will slam together
      if (dist > 28) {
        ctx.lineWidth = 1.6 + pwr * 0.15;
        const fracs = pwr >= 2.2 ? [0.22, 0.38, 0.62, 0.78] : [0.34, 0.66];
        for (const frac of fracs) {
          const cx = pA.x + dx * frac;
          const cy = pA.y + dy * frac;
          const dir = frac < 0.5 ? 1 : -1;
          ctx.beginPath();
          ctx.moveTo(cx - ux * dir * 5 + px * 5, cy - uy * dir * 5 + py * 5);
          ctx.lineTo(cx + ux * dir * 4, cy + uy * dir * 4);
          ctx.lineTo(cx - ux * dir * 5 - px * 5, cy - uy * dir * 5 - py * 5);
          ctx.stroke();
        }
      }

      // Live distance-power multiplier readout right along the stretched cable!
      if (dist > 34) {
        this._drawTetherPowerTag(ctx, (pA.x + pB.x) * 0.5, (pA.y + pB.y) * 0.5, pwr, theme);
      }

      // Anchor A & Anchor B target rings
      for (const pt of [pA, pB]) {
        ctx.fillStyle = theme.bg;
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = theme.vermilion;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    if (w.mode === 'aim-dir' && weapons.aiming && weapons.aimStart) {
      const vec = weapons.computeHeadOnVector(weapons.aimStart, weapons.aimCurrent);
      const isGroundDrag = GROUND_DRAG_WEAPON_IDS.has(w.id);
      const endDist = w.id === 'railgun' || w.id === 'javelin' ? 42 : vec.customDrag ? Math.max(6, vec.dist) : 26;
      const ax = vec.ox;
      const ay = vec.oy;
      const az = isGroundDrag ? 0.25 : Math.max(0.55, vec.oz);
      const bx = vec.customDrag && w.id !== 'railgun' && w.id !== 'javelin' ? vec.tx : vec.ox + vec.nx * endDist;
      const by = vec.customDrag && w.id !== 'railgun' && w.id !== 'javelin' ? vec.ty : vec.oy + vec.ny * endDist;
      const bz = isGroundDrag ? 0.25 : Math.max(0.55, vec.tz);

      const pA = camera.project(ax, ay, az);
      const pB = camera.project(bx, by, bz);

      // Exact spawn-to-impact vector trajectory
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = w.id === 'railgun' || w.id === 'javelin' ? 2.4 : 2.0;
      ctx.setLineDash([7, 4]);
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();

      // For Rockets, show the exact 5-missile spread fan!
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

      // Exact origin dot when dragging
      ctx.setLineDash([]);
      if (vec.customDrag) {
        ctx.fillStyle = theme.bg;
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(pA.x, pA.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Impact target ring on exact facade/elevation
      const pT = camera.project(vec.tx, vec.ty, bz);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(pT.x, pT.y, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Arrowhead along direction
      const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x);
      ctx.fillStyle = accentColor;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(pB.x, pB.y);
      ctx.lineTo(pB.x - Math.cos(ang - 0.42) * 11, pB.y - Math.sin(ang - 0.42) * 11);
      ctx.lineTo(pB.x - Math.cos(ang + 0.42) * 11, pB.y - Math.sin(ang + 0.42) * 11);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Live kinetic drag speed multiplier tag for kinetic weapons!
      if (KINETIC_WEAPON_IDS.has(w.id) && vec.customDrag && Math.hypot(pB.x - pA.x, pB.y - pA.y) > 36) {
        const mx = (pA.x + pB.x) * 0.5;
        const my = (pA.y + pB.y) * 0.5 - 12;
        const label = `${vec.speedMult.toFixed(1)}× SPD`;
        ctx.font = '700 10px "JetBrains Mono", ui-monospace, monospace';
        const tw = ctx.measureText(label).width;
        const bw = tw + 12;
        const bh = 18;
        ctx.fillStyle = theme.bg;
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 1.3;
        ctx.fillRect(mx - bw * 0.5, my - bh * 0.5, bw, bh);
        ctx.strokeRect(mx - bw * 0.5, my - bh * 0.5, bw, bh);
        ctx.fillStyle = accentColor;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, mx, my + 0.5);
      }

      ctx.restore();
      return;
    }

    // Live vertical beam guide when hovering Orbital Laser so cut point is dead-on!
    if (w.id === 'laser' && hover) {
      const pTop = camera.project(hover.x, hover.y, hover.z + 24);
      const pHit = camera.project(hover.x, hover.y, Math.max(0.05, hover.z));
      ctx.strokeStyle = weapons.laser.active ? theme.vermilion : theme.inkSoft;
      ctx.lineWidth = weapons.laser.active ? 1.8 : 1.1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.lineTo(pHit.x, pHit.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Live head-on sightline while hovering Railgun / Rockets / Autocannon / Shock Wall / Plasma Saw / Javelin / Frost Lance!
    if (
      (w.id === 'railgun' || w.id === 'rockets' || w.id === 'autocannon' || w.id === 'shockwave' || w.id === 'saw' || w.id === 'javelin' || w.id === 'frostlance') &&
      hover
    ) {
      const fwd = camera.forwardHorizontal();
      const tz = Math.max(0.55, hover.z);
      const pFrom = camera.project(hover.x - fwd.x * 18, hover.y - fwd.y * 18, tz);
      const pTo = camera.project(hover.x, hover.y, tz);
      ctx.strokeStyle = weapons.cannon.active || weapons.saw.active ? accentColor : theme.inkSoft;
      ctx.lineWidth = weapons.cannon.active || weapons.saw.active ? 1.8 : 1.1;
      ctx.setLineDash([4, 5]);
      ctx.beginPath();
      ctx.moveTo(pFrom.x, pFrom.y);
      ctx.lineTo(pTo.x, pTo.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Incoming drop arc preview when holding Shell, Bunker Drill, Nova, Ice Bomb, Gravity Bomb, Sky Anvil, or Cluster!
    if (
      weapons.aiming &&
      (w.id === 'artillery' || w.id === 'bunker' || w.id === 'nuke' || w.id === 'ice' || w.id === 'gravbomb' || w.id === 'anvil' || w.id === 'cluster')
    ) {
      const pTop = camera.project(target.x - (w.id === 'anvil' ? 0 : 4.5), target.y - (w.id === 'anvil' ? 0 : 4.5), target.z + 24);
      const pMid = camera.project(target.x - (w.id === 'anvil' ? 0 : 1.8), target.y - (w.id === 'anvil' ? 0 : 1.8), target.z + 15);
      const pEnd = camera.project(target.x, target.y, target.z);
      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 1.7;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(pTop.x, pTop.y);
      ctx.quadraticCurveTo(pMid.x, pMid.y, pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Expanding ground suction ring while holding Implosion Bomb to charge a bigger pull & burst!
    if (weapons.aiming && w.id === 'implosion') {
      const chargeScale = clamp(1.0 + (weapons.aimHoldTime || 0) * 0.72, 1.0, 2.2);
      const chargeR = 10.5 * chargeScale;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.8;
      ctx.globalAlpha = 0.75;
      this._strokeIsoCircle(ctx, camera, target.x, target.y, 0.08, chargeR, 30);
      ctx.globalAlpha = 1;
    }

    // Crisp minimalist targeting reticle
    const pt = camera.project(target.x, target.y, target.z);
    const activeAccent =
      weapons.aiming ||
      w.category === 'experimental' ||
      w.id === 'nuke' ||
      w.id === 'laser' ||
      w.id === 'c4' ||
      w.id === 'railgun' ||
      w.id === 'tether' ||
      w.id === 'fault' ||
      w.id === 'ice' ||
      w.id === 'gravbomb' ||
      w.id === 'lightning' ||
      w.id === 'lasergrid' ||
      w.id === 'implosion';
    const col = activeAccent ? accentColor : theme.ink;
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

  // Delicate architectural suspension cables on intact Grand Suspension Bridges!
  _drawSuspensionCables(ctx, city, camera, theme, visMinX, visMaxX, visMinY, visMaxY) {
    ctx.save();
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 1.0;
    forEachSectorBuilding(city, visMinX, visMaxX, visMinY, visMaxY, (bldg) => {
      if (!bldg.isSuspension || bldg.fractured) return;
      const bp = bldg.blueprint;
      if (!bp) return;
      const { riverAxis, riverPos, roadPos, spanHalf, pylonOff, pylonH } = bp;
      const topZ = pylonH - 0.5;
      const deckZ = 1.32;

      for (const lat of [-1, 1]) {
        const ptA = (s, z) =>
          riverAxis === 'x'
            ? camera.project(riverPos + s, roadPos + lat, z)
            : camera.project(roadPos + lat, riverPos + s, z);

        const pEndL = ptA(-spanHalf, deckZ);
        const pTowerL = ptA(-pylonOff, topZ);
        const pMid = ptA(0, deckZ + 1.4);
        const pTowerR = ptA(pylonOff, topZ);
        const pEndR = ptA(spanHalf, deckZ);

        // Main sweeping catenary suspension cables
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.moveTo(pEndL.x, pEndL.y);
        ctx.lineTo(pTowerL.x, pTowerL.y);
        ctx.quadraticCurveTo(pMid.x, pMid.y, pTowerR.x, pTowerR.y);
        ctx.lineTo(pEndR.x, pEndR.y);
        ctx.stroke();

        // Crisp vertical suspender wires
        ctx.globalAlpha = 0.34;
        ctx.lineWidth = 0.75;
        ctx.beginPath();
        for (let s = -pylonOff + 1; s < pylonOff; s++) {
          const u = (s + pylonOff) / (pylonOff * 2);
          const cableZ = (1 - u) * (1 - u) * topZ + 2 * (1 - u) * u * (deckZ + 1.4) + u * u * topZ;
          const pTop = ptA(s, cableZ);
          const pBot = ptA(s, deckZ);
          ctx.moveTo(pTop.x, pTop.y);
          ctx.lineTo(pBot.x, pBot.y);
        }
        ctx.stroke();
      }
    });
    ctx.restore();
  }

  // Colossal architectural rolling Mega Boulder monolith sphere
  _drawBoulder(ctx, b, camera, theme) {
    const sh = camera.project(b.x, b.y, 0.05);
    const pxR = b.r * camera.zoom * 0.62;

    ctx.save();
    ctx.fillStyle = theme.shadow;
    ctx.beginPath();
    ctx.ellipse(sh.x, sh.y, pxR * 1.08, pxR * 0.52, 0, 0, Math.PI * 2);
    ctx.fill();

    const p = camera.project(b.x, b.y, b.z);
    ctx.fillStyle = this.themeName === 'light' ? '#d7d4c9' : '#2b303a';
    ctx.strokeStyle = theme.ink;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rolling architectural meridian contour bands & vermilion equator stripe
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, pxR - 1, 0, Math.PI * 2);
    ctx.clip();
    const ang = b.rollAngle;
    ctx.strokeStyle = theme.inkSoft;
    ctx.lineWidth = 1.25;
    for (let k = 0; k < 3; k++) {
      const a = ang + (k * Math.PI) / 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, pxR * Math.abs(Math.cos(a)), pxR, Math.atan2(b.ny, b.nx), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = theme.vermilion;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, pxR, pxR * 0.32, Math.atan2(b.ny, b.nx) + Math.sin(ang) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  // Sweeping Crisscross Orbital Laser Grid dicing a district into cubes!
  _drawLaserGrids(ctx, weapons, camera, theme) {
    if (!weapons.laserGrids || weapons.laserGrids.length === 0) return;
    ctx.save();
    for (let i = 0; i < weapons.laserGrids.length; i++) {
      const lg = weapons.laserGrids[i];
      const u = clamp(lg.age / lg.duration, 0, 1);
      const alpha = u > 0.8 ? (1 - u) / 0.2 : 1;
      const sweepZ = (1 - u) * 26;
      const h = lg.half;
      const step = 3.8;

      // Ground perimeter box
      ctx.globalAlpha = alpha * 0.55;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 1.4;
      ctx.setLineDash([5, 4]);
      const g0 = camera.project(lg.x - h, lg.y - h, 0.08);
      const g1 = camera.project(lg.x + h, lg.y - h, 0.08);
      const g2 = camera.project(lg.x + h, lg.y + h, 0.08);
      const g3 = camera.project(lg.x - h, lg.y + h, 0.08);
      ctx.beginPath();
      ctx.moveTo(g0.x, g0.y); ctx.lineTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y); ctx.lineTo(g3.x, g3.y); ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);

      // Descending laser lattice cage at sweepZ
      ctx.globalAlpha = alpha * 0.92;
      ctx.strokeStyle = theme.vermilion;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let off = -step * 2; off <= step * 2 + 0.1; off += step) {
        if (Math.abs(off) > h) continue;
        const xa = camera.project(lg.x + off, lg.y - h, sweepZ);
        const xb = camera.project(lg.x + off, lg.y + h, sweepZ);
        ctx.moveTo(xa.x, xa.y); ctx.lineTo(xb.x, xb.y);
        const ya = camera.project(lg.x - h, lg.y + off, sweepZ);
        const yb = camera.project(lg.x + h, lg.y + off, sweepZ);
        ctx.moveTo(ya.x, ya.y); ctx.lineTo(yb.x, yb.y);
      }
      ctx.stroke();

      // White-hot inner laser core threads
      ctx.globalAlpha = alpha * 0.85;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.0;
      ctx.stroke();
    }
    ctx.restore();
  }

  // Jagged High-Voltage Lightning & Substation Chain Arcs!
  // Crisp Non-Glitchy Forked Lightning & Substation Chain Arcs (precomputed bolt geometry + clean double-flicker restrike!)
  _drawElectricArcs(ctx, world, camera, theme) {
    if (!world.electricArcs || world.electricArcs.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let i = 0; i < world.electricArcs.length; i++) {
      const a = world.electricArcs[i];
      if (a.age < 0) continue;
      const u = clamp(a.age / a.duration, 0, 1);
      if (u >= 1) continue;

      // Realistic double-flash restrike envelope (bright strike -> brief dip -> crisp restrike -> clean fade; ZERO glitch jitter!)
      const env = u < 0.16 ? 1.0 : u < 0.28 ? 0.52 : u < 0.44 ? 0.96 : Math.pow(1 - (u - 0.44) / 0.56, 1.35);
      if (env <= 0.02) continue;

      // Use precomputed deterministic 3D bolt vertices (or deterministic fallback for substation arcs)
      let pts = a.pts;
      if (!pts || pts.length < 2) {
        pts = [];
        const segs = 6;
        const seed = Math.round((a.x0 * 31 + a.y0 * 17 + a.x1 * 13) * 10);
        for (let s = 0; s <= segs; s++) {
          const t = s / segs;
          const j = s === 0 || s === segs ? 0 : Math.sin(s * 9.7 + seed) * 0.75 * Math.sin(t * Math.PI);
          const j2 = s === 0 || s === segs ? 0 : Math.cos(s * 7.3 + seed) * 0.75 * Math.sin(t * Math.PI);
          pts.push({
            x: a.x0 + (a.x1 - a.x0) * t + j,
            y: a.y0 + (a.y1 - a.y0) * t + j2,
            z: Math.max(0.2, a.z0 + (a.z1 - a.z0) * t),
          });
        }
      }

      const projPts = new Array(pts.length);
      for (let s = 0; s < pts.length; s++) {
        projPts[s] = camera.project(pts[s].x, pts[s].y, pts[s].z);
      }

      const baseW = a.isPrimary ? 5.2 : 3.4;

      const tracePoly = (list) => {
        ctx.beginPath();
        for (let s = 0; s < list.length; s++) {
          if (s === 0) ctx.moveTo(list[s].x, list[s].y);
          else ctx.lineTo(list[s].x, list[s].y);
        }
      };

      // 1. Crisp dark-ink outline behind bolt so lightning pops cleanly on light Paper background!
      ctx.globalAlpha = env * 0.45;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = (baseW + 2.2) * (0.65 + env * 0.35);
      tracePoly(projPts);
      ctx.stroke();

      // 2. Electric cyan bolt sheath
      ctx.globalAlpha = env * 0.92;
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = baseW * (0.6 + env * 0.4);
      ctx.stroke();

      // 3. Pure white-hot lightning core
      ctx.globalAlpha = env;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1.2, baseW * 0.42 * env);
      ctx.stroke();

      // 4. Crisp tapered fork branches (deterministic, no teleporting!)
      if (a.branches && a.branches.length > 0) {
        for (let b = 0; b < a.branches.length; b++) {
          const br = a.branches[b];
          const bProj = new Array(br.length);
          for (let s = 0; s < br.length; s++) {
            bProj[s] = camera.project(br[s].x, br[s].y, br[s].z);
          }
          ctx.globalAlpha = env * 0.72;
          ctx.strokeStyle = theme.ice;
          ctx.lineWidth = 2.0 * env;
          tracePoly(bProj);
          ctx.stroke();

          ctx.globalAlpha = env * 0.9;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 0.95 * env;
          ctx.stroke();
        }
      }

      // 5. Crisp 4-point architectural strike flash diamond right at the target contact point!
      const hitPt = projPts[projPts.length - 1];
      const flashR = (a.isPrimary ? 15 : 10) * env;
      ctx.globalAlpha = env * 0.95;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = theme.ice;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(hitPt.x, hitPt.y - flashR);
      ctx.lineTo(hitPt.x + flashR * 0.28, hitPt.y - flashR * 0.28);
      ctx.lineTo(hitPt.x + flashR, hitPt.y);
      ctx.lineTo(hitPt.x + flashR * 0.28, hitPt.y + flashR * 0.28);
      ctx.lineTo(hitPt.x, hitPt.y + flashR);
      ctx.lineTo(hitPt.x - flashR * 0.28, hitPt.y + flashR * 0.28);
      ctx.lineTo(hitPt.x - flashR, hitPt.y);
      ctx.lineTo(hitPt.x - flashR * 0.28, hitPt.y - flashR * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Sculptural Minimalist Paper/Ink Tornado Funnel Cloud (continuous S-curved tapered cone + helical wind ribbons + ground debris collar!)
  _drawTornadoes(ctx, weapons, camera, theme) {
    if (!weapons.tornadoes || weapons.tornadoes.length === 0) return;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const zoomPx = camera.zoom * 0.62;
    const isLight = this.themeName === 'light';
    const bodyFill = isLight ? 'rgba(232, 229, 221, 0.78)' : 'rgba(34, 39, 48, 0.8)';
    const shadeFill = isLight ? 'rgba(22, 23, 26, 0.14)' : 'rgba(0, 0, 0, 0.34)';

    for (let i = 0; i < weapons.tornadoes.length; i++) {
      const tw = weapons.tornadoes[i];
      const u = clamp(tw.age / tw.duration, 0, 1);
      const fade = u > 0.85 ? (1 - u) / 0.15 : clamp(tw.age / 0.35, 0, 1);
      if (fade <= 0.02) continue;

      const steps = 16;
      const leftPts = new Array(steps + 1);
      const rightPts = new Array(steps + 1);
      const centerPts = new Array(steps + 1);
      const radiiPx = new Array(steps + 1);

      for (let s = 0; s <= steps; s++) {
        const f = s / steps; // 0 = ground tip, 1 = wide upper wall-cloud funnel mouth
        const z = 0.15 + f * 24.5;
        // Graceful S-curve tornado sway (tight at ground, gentle sweeping curve aloft)
        const swayAmp = Math.sin(f * Math.PI * 0.85) * (0.9 + f * 1.4);
        const wobX = Math.sin(tw.spin * 0.42 + f * 3.1) * swayAmp;
        const wobY = Math.cos(tw.spin * 0.38 + f * 2.8) * swayAmp;
        const p = camera.project(tw.x + wobX, tw.y + wobY, z);
        // Classic tornado horn profile: tight ground tip flaring gracefully into wide storm funnel top!
        const worldR = (0.72 + Math.pow(f, 1.85) * 6.4) * fade;
        const rPx = worldR * zoomPx;
        centerPts[s] = p;
        radiiPx[s] = rPx;
        leftPts[s] = { x: p.x - rPx, y: p.y };
        rightPts[s] = { x: p.x + rPx, y: p.y };
      }

      // 1. Swirling ground dust vortex collar hugging the street touchpoint
      const basePt = centerPts[0];
      const baseW = (2.8 + Math.sin(tw.spin * 1.3) * 0.35) * zoomPx * fade;
      ctx.globalAlpha = fade * 0.72;
      ctx.fillStyle = theme.smokeFill;
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.ellipse(basePt.x, basePt.y + 1, baseW, baseW * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 2. Continuous volumetric tapered funnel body silhouette
      ctx.globalAlpha = fade * 0.92;
      ctx.fillStyle = bodyFill;
      ctx.beginPath();
      ctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (let s = 1; s <= steps; s++) ctx.lineTo(leftPts[s].x, leftPts[s].y);
      // Curved upper wall-cloud crown cap
      const topC = centerPts[steps];
      const topR = radiiPx[steps];
      ctx.quadraticCurveTo(topC.x, topC.y - topR * 0.42, rightPts[steps].x, rightPts[steps].y);
      for (let s = steps - 1; s >= 0; s--) ctx.lineTo(rightPts[s].x, rightPts[s].y);
      ctx.closePath();
      ctx.fill();

      // Subtle right-side cylindrical shading along the curved funnel
      ctx.fillStyle = shadeFill;
      ctx.beginPath();
      ctx.moveTo(centerPts[0].x, centerPts[0].y);
      for (let s = 1; s <= steps; s++) {
        ctx.lineTo(centerPts[s].x + radiiPx[s] * 0.14, centerPts[s].y);
      }
      ctx.lineTo(rightPts[steps].x, rightPts[steps].y);
      for (let s = steps - 1; s >= 0; s--) ctx.lineTo(rightPts[s].x, rightPts[s].y);
      ctx.closePath();
      ctx.fill();

      // Crisp left & right ink outer funnel contours
      ctx.strokeStyle = theme.ink;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.moveTo(leftPts[0].x, leftPts[0].y);
      for (let s = 1; s <= steps; s++) ctx.lineTo(leftPts[s].x, leftPts[s].y);
      ctx.moveTo(rightPts[0].x, rightPts[0].y);
      for (let s = 1; s <= steps; s++) ctx.lineTo(rightPts[s].x, rightPts[s].y);
      ctx.stroke();

      // Sculpted storm-cloud crown ellipse at the funnel mouth
      ctx.fillStyle = theme.smokeFill;
      ctx.lineWidth = 1.45;
      ctx.beginPath();
      ctx.ellipse(topC.x, topC.y, topR * 1.06, topR * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // 3. Diagonal helical wind-ribbons spiraling smoothly UP the front face of the funnel (NOT flat hoops!)
      const ribbons = 5;
      for (let r = 0; r < ribbons; r++) {
        const phase = ((tw.spin * 0.36 + r / ribbons) % 1);
        const fStart = clamp(phase * 0.84, 0.03, 0.85);
        const fEnd = clamp(fStart + 0.16, 0.1, 0.96);
        const ribbonSteps = 10;
        ctx.globalAlpha = fade * (0.35 + (1 - fStart * 0.35) * 0.5);
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        for (let k = 0; k <= ribbonSteps; k++) {
          const t = k / ribbonSteps;
          const f = fStart + (fEnd - fStart) * t;
          const idxF = f * steps;
          const idx0 = Math.min(steps - 1, Math.floor(idxF));
          const frac = idxF - idx0;
          const cx = centerPts[idx0].x + (centerPts[idx0 + 1].x - centerPts[idx0].x) * frac;
          const cy = centerPts[idx0].y + (centerPts[idx0 + 1].y - centerPts[idx0].y) * frac;
          const rr = radiiPx[idx0] + (radiiPx[idx0 + 1] - radiiPx[idx0]) * frac;
          // Sweep from left wall across front face to right wall, rising diagonally!
          const ang = -Math.PI * 0.92 + t * Math.PI * 0.84;
          const px = cx + Math.cos(ang) * rr * 0.96;
          const py = cy + Math.sin(ang) * rr * 0.24;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // 4. Tiny minimalist architectural wind-debris specks whipping around the funnel wall
      ctx.fillStyle = theme.ink;
      ctx.globalAlpha = fade * 0.78;
      for (let d = 0; d < 10; d++) {
        const df = ((tw.spin * 0.18 + d * 0.1) % 0.92) + 0.04;
        const idx = Math.min(steps, Math.round(df * steps));
        const ang = tw.spin * 1.9 + d * 2.1;
        const px = centerPts[idx].x + Math.cos(ang) * radiiPx[idx] * 1.18;
        const py = centerPts[idx].y + Math.sin(ang) * radiiPx[idx] * 0.34;
        const sz = 2.0 + (d % 3) * 0.9;
        ctx.fillRect(px - sz * 0.5, py - sz * 0.5, sz, sz);
      }
    }
    ctx.restore();
  }

  // Clean Minimalist Black-Hole Implosion Core (grows with charge & absorbed mass -> blasts 2x shrapnel outward!)
  _drawImplosions(ctx, weapons, camera, theme) {
    if (!weapons.implosions || weapons.implosions.length === 0) return;
    ctx.save();
    for (let i = 0; i < weapons.implosions.length; i++) {
      const imp = weapons.implosions[i];
      const pt = camera.project(imp.x, imp.y, imp.z);
      const charge = imp.chargeScale || 1.0;
      const massGrowth = clamp((imp.absorbedMass || 0) / 90, 0, 1.0);

      if (imp.age < imp.suckDur) {
        const u = clamp(imp.age / imp.suckDur, 0, 1);
        const invR = imp.radius * (1 - u * 0.82);

        // Single clean contracting vacuum perimeter ring
        ctx.globalAlpha = 0.8;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 1.8;
        this._strokeIsoCircle(ctx, camera, imp.x, imp.y, 0.12, invR, 30);

        // Dense growing pitch-black crushed core scaled by charge + absorbed mass
        const coreR = (8 + u * 16) * (0.85 + charge * 0.25 + massGrowth * 0.35) * clamp(camera.zoom / 12, 0.7, 1.4);
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = '#090a0d';
        ctx.strokeStyle = theme.vermilion;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, coreR, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        const bU = clamp((imp.age - imp.suckDur) / Math.max(0.08, imp.endDur - imp.suckDur), 0, 1);
        ctx.globalAlpha = (1 - bU) * 0.9;
        ctx.strokeStyle = theme.ink;
        ctx.lineWidth = 4.2 * (1 - bU);
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (16 + bU * 125 * charge) * clamp(camera.zoom / 12, 0.7, 1.4), 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
}
