// Procedural Minimalist Megalopolis Generator with Lazy-Fracture Proxy Tiers
// Buildings render & raycast as ultra-fast architectural proxy volumes until exploded/hit!
import { mulberry32 } from './math.js';

export const WORLD_HALF = 38; // Spacious 76x76 architectural megalopolis

export const MATERIALS = {
  concrete: {
    name: 'concrete',
    hp: 225,
    mass: 1.25,
    loadCap: 10.5,
    value: 480000,
    light: { top: '#faf9f5', left: '#e9e7df', right: '#d7d4c9' },
    dark: { top: '#2b303a', left: '#20242d', right: '#171a21' },
  },
  glass: {
    name: 'glass',
    hp: 95,
    mass: 0.78,
    loadCap: 6.8,
    value: 660000,
    light: { top: '#f4f8fb', left: '#dce7ef', right: '#c4d5e3' },
    dark: { top: '#283645', left: '#1d2834', right: '#151e28' },
  },
  steel: {
    name: 'steel',
    hp: 340,
    mass: 1.45,
    loadCap: 16.5,
    value: 820000,
    light: { top: '#eef0f2', left: '#d4d8dd', right: '#bcc2c9' },
    dark: { top: '#323842', left: '#252a33', right: '#1a1e26' },
  },
  plaster: {
    name: 'plaster',
    hp: 165,
    mass: 1.0,
    loadCap: 8.5,
    value: 360000,
    light: { top: '#fcf7f0', left: '#eee4d8', right: '#dfd1c1' },
    dark: { top: '#342e2a', left: '#27221f', right: '#1d1917' },
  },
  bridge: {
    name: 'bridge',
    hp: 265,
    mass: 1.35,
    loadCap: 15.0,
    value: 540000,
    light: { top: '#e4e2da', left: '#d0cdc4', right: '#bdb9ae' },
    dark: { top: '#2d3138', left: '#22262c', right: '#181b20' },
  },
  foliage: {
    name: 'foliage',
    hp: 35,
    mass: 0.25,
    loadCap: 2.2,
    value: 20000,
    light: { top: '#e7efe5', left: '#d3e0d0', right: '#bfcfbc' },
    dark: { top: '#213328', left: '#19271f', right: '#121d17' },
  },
  accent: {
    name: 'accent',
    hp: 195,
    mass: 1.1,
    loadCap: 9.2,
    value: 440000,
    light: { top: '#f7ece7', left: '#e6d6ce', right: '#d5c1b7' },
    dark: { top: '#3a2a28', left: '#2c201e', right: '#201715' },
  },
};

export const CITY_PRESETS = [
  { id: 'metropolis', label: 'MEGALOPOLIS CORE' },
  { id: 'riverfront', label: 'GRAND RIVERFRONT' },
  { id: 'citadel', label: 'SKYBRIDGE CITADEL' },
  { id: 'megablocks', label: 'BRUTALIST EXPANSE' },
];

let nextBlockId = 1;
let nextBuildingId = 1;

export function makeBlock(opts) {
  const mat = MATERIALS[opts.material] || MATERIALS.concrete;
  const baseScale = opts.gz === 0 && opts.material !== 'foliage' ? 1.12 : 1.0;
  const maxHp = Math.round(mat.hp * (opts.hpScale || 1) * baseScale);
  return {
    id: nextBlockId++,
    buildingId: opts.buildingId,
    gx: opts.gx,
    gy: opts.gy,
    gz: opts.gz,
    x: opts.x,
    y: opts.y,
    z: opts.z,
    w: opts.w ?? 0.98,
    d: opts.d ?? 0.98,
    h: opts.h ?? 0.94,
    material: opts.material,
    style: opts.style || 'windows',
    hp: maxHp,
    maxHp,
    mass: mat.mass * (opts.w ?? 1) * (opts.d ?? 1) * (opts.h ?? 1),
    loadCap: mat.loadCap,
    value: mat.value,
    scorch: 0,
    burn: 0,
    crackSeed: (nextBlockId * 2654435761) >>> 0,
    alive: true,
    buckling: 0,
    collapsing: false,
    collapseTimer: 0,
    sagX: 0,
    sagY: 0,
    sagZ: 0,
    sagVz: 0,
    collapseTipX: 0,
    collapseTipY: 0,
    swayPhase: opts.swayPhase || 0,
    isFoundation: opts.gz === 0 && !opts.floating,
    isBridgeDeck: !!opts.isBridgeDeck,
    rooftop: !!opts.rooftop,
  };
}

// Materialize the exact 1x1 structural voxel blocks of a building ONLY when it is first hit/exploded!
export function materializeBuildingBlocks(bldg) {
  const bp = bldg.blueprint;
  const out = [];
  const bId = bldg.id;

  if (bp.kind === 'tower') {
    const { x0, y0, w, d, floors, material, style, setback, swayPhase, spireSteps } = bp;
    const coreMat = floors >= 11 ? 'steel' : material;

    for (let z = 0; z < floors; z++) {
      let insetX = 0;
      let insetY = 0;
      if (setback && floors >= 9) {
        if (z >= Math.floor(floors * 0.56) && w >= 4) insetX = 1;
        if (z >= Math.floor(floors * 0.7) && d >= 4) insetY = 1;
        if (z >= Math.floor(floors * 0.84) && w >= 5) insetX = 2;
      }

      for (let ix = insetX; ix < w - insetX; ix++) {
        for (let iy = insetY; iy < d - insetY; iy++) {
          const isEdge =
            ix === insetX || ix === w - 1 - insetX || iy === insetY || iy === d - 1 - insetY;
          const isCore =
            !isEdge &&
            ((ix === Math.floor(w * 0.5) && iy === Math.floor(d * 0.5)) ||
              z === floors - 1 ||
              z === 0);
          if (!isEdge && !isCore) continue;

          const mat = !isEdge ? coreMat : material;
          const isLobby = z === 0 && isEdge && floors >= 6;
          out.push(
            makeBlock({
              buildingId: bId,
              gx: x0 + ix,
              gy: y0 + iy,
              gz: z,
              x: x0 + ix,
              y: y0 + iy,
              z: z * 0.94,
              w: 0.98,
              d: 0.98,
              h: 0.94,
              material: isLobby ? 'concrete' : mat,
              style: isLobby ? 'vertical' : style,
              swayPhase,
              rooftop: z === floors - 1,
            })
          );
        }
      }
    }

    if (spireSteps > 0) {
      const cx = x0 + Math.floor(w * 0.5);
      const cy = y0 + Math.floor(d * 0.5);
      for (let s = 0; s < spireSteps; s++) {
        const size = s === 0 ? 0.68 : s === 1 ? 0.34 : 0.18;
        out.push(
          makeBlock({
            buildingId: bId,
            gx: cx,
            gy: cy,
            gz: floors + s,
            x: cx,
            y: cy,
            z: (floors + s) * 0.94,
            w: size,
            d: size,
            h: s === 0 ? 0.78 : 1.08,
            material: 'steel',
            style: s === 0 ? 'solid' : 'spire',
            swayPhase,
            rooftop: true,
          })
        );
      }
    }
  } else if (bp.kind === 'skybridge') {
    const { t1x, t2x, ty, td, h1, bridges, swayPhase } = bp;
    for (const tx of [t1x, t2x]) {
      for (let z = 0; z < h1; z++) {
        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < td; iy++) {
            out.push(
              makeBlock({
                buildingId: bId,
                gx: tx + ix,
                gy: ty + iy,
                gz: z,
                x: tx + ix,
                y: ty + iy,
                z: z * 0.94,
                w: 0.98,
                d: 0.98,
                h: 0.94,
                material: z === 0 ? 'concrete' : z % 5 === 0 ? 'steel' : 'glass',
                style: z === 0 ? 'vertical' : 'windows',
                swayPhase,
                rooftop: z === h1 - 1,
              })
            );
          }
        }
      }
    }
    for (const bz of bridges) {
      for (let bx = t1x + 2; bx < t2x; bx++) {
        for (let iy = 0; iy < Math.min(2, td); iy++) {
          out.push(
            makeBlock({
              buildingId: bId,
              gx: bx,
              gy: ty + iy,
              gz: bz,
              x: bx,
              y: ty + iy,
              z: bz * 0.94,
              w: 1.0,
              d: 1.0,
              h: 0.94,
              material: 'glass',
              style: 'windows',
              floating: true,
              isBridgeDeck: true,
              swayPhase,
            })
          );
        }
      }
    }
  } else if (bp.kind === 'bridge') {
    const { riverAxis, riverPos, roadPos, spanHalf } = bp;
    for (let i = -spanHalf; i <= spanHalf; i++) {
      const isPier = Math.abs(i) === spanHalf || i === 0;
      for (let lane = -1; lane <= 0; lane++) {
        const bx = riverAxis === 'x' ? riverPos + i : roadPos + lane + 0.5;
        const by = riverAxis === 'x' ? roadPos + lane + 0.5 : riverPos + i;
        if (isPier) {
          out.push(
            makeBlock({
              buildingId: bId,
              gx: Math.round(bx),
              gy: Math.round(by),
              gz: 0,
              x: bx,
              y: by,
              z: 0,
              w: 0.9,
              d: 0.9,
              h: 0.94,
              material: 'steel',
              style: 'solid',
            })
          );
        }
        out.push(
          makeBlock({
            buildingId: bId,
            gx: Math.round(bx),
            gy: Math.round(by),
            gz: 1,
            x: bx,
            y: by,
            z: 0.94,
            w: 1.0,
            d: 1.0,
            h: 0.36,
            material: 'bridge',
            style: 'deck',
            floating: !isPier,
            isBridgeDeck: true,
          })
        );
      }
    }
  } else if (bp.kind === 'monument') {
    const { obX, obY } = bp;
    for (let z = 0; z < 5; z++) {
      out.push(
        makeBlock({
          buildingId: bId,
          gx: obX,
          gy: obY,
          gz: z,
          x: obX,
          y: obY,
          z: z * 0.88,
          w: 0.78 - z * 0.11,
          d: 0.78 - z * 0.11,
          h: 0.88,
          material: 'concrete',
          style: 'solid',
        })
      );
    }
  } else if (bp.kind === 'tree') {
    const { x, y } = bp;
    out.push(
      makeBlock({
        buildingId: bId,
        gx: x,
        gy: y,
        gz: 0,
        x,
        y,
        z: 0,
        w: 0.24,
        d: 0.24,
        h: 0.58,
        material: 'plaster',
        style: 'solid',
      }),
      makeBlock({
        buildingId: bId,
        gx: x,
        gy: y,
        gz: 1,
        x,
        y,
        z: 0.58,
        w: 0.84,
        d: 0.84,
        h: 0.84,
        material: 'foliage',
        style: 'tree',
      })
    );
  }

  return out;
}

function clampFloors(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

// Compute tight 3D bounding box from a building's proxy tiers
function computeBounds(tiers) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const t of tiers) {
    if (t.x0 < minX) minX = t.x0;
    if (t.x1 > maxX) maxX = t.x1;
    if (t.y0 < minY) minY = t.y0;
    if (t.y1 > maxY) maxY = t.y1;
    if (t.z0 < minZ) minZ = t.z0;
    if (t.z1 > maxZ) maxZ = t.z1;
  }
  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
    cz: (minZ + maxZ) * 0.5,
  };
}

// Estimate exact block count & value without instantiating block objects up front!
function estimateTowerStats(w, d, floors, material, setback, spireSteps) {
  const mat = MATERIALS[material] || MATERIALS.concrete;
  let count = 0;
  let val = 0;
  for (let z = 0; z < floors; z++) {
    let insetX = 0, insetY = 0;
    if (setback && floors >= 9) {
      if (z >= Math.floor(floors * 0.56) && w >= 4) insetX = 1;
      if (z >= Math.floor(floors * 0.7) && d >= 4) insetY = 1;
      if (z >= Math.floor(floors * 0.84) && w >= 5) insetX = 2;
    }
    const rw = w - insetX * 2;
    const rd = d - insetY * 2;
    const perim = rw <= 1 || rd <= 1 ? rw * rd : 2 * (rw + rd) - 4;
    const interior = z === 0 || z === floors - 1 ? Math.max(0, rw * rd - perim) : rw >= 3 && rd >= 3 ? 1 : 0;
    count += perim + interior;
    val += perim * mat.value + interior * (floors >= 11 ? MATERIALS.steel.value : mat.value);
  }
  count += spireSteps;
  val += spireSteps * MATERIALS.steel.value;
  return { count, val };
}

export function generateCity(seed, presetId = 'metropolis') {
  nextBlockId = 1;
  nextBuildingId = 1;
  const rand = mulberry32(seed);

  const buildings = new Map();
  const buildingList = [];
  const roads = [];
  const parks = [];
  const cars = [];
  const river = { enabled: false, axis: 'y', pos: 11, width: 5.2 };

  // Spread-out 5x5 grand avenue grid across [-38, +38] with generous 3.4-wide avenues & open plazas!
  const aveX = [-25, -13, -1, 11, 23];
  const aveY = [-25, -13, -1, 11, 23];

  if (presetId === 'riverfront') {
    river.enabled = true;
    river.axis = rand() > 0.5 ? 'x' : 'y';
    river.pos = 11;
    river.width = 5.2;
  } else if (presetId === 'megablocks') {
    river.enabled = true;
    river.axis = 'y';
    river.pos = 23;
    river.width = 5.4;
  }

  for (const rx of aveX) {
    if (river.enabled && river.axis === 'x' && Math.abs(rx - river.pos) < 3.4) continue;
    roads.push({ axis: 'x', pos: rx, width: 3.2 });
  }
  for (const ry of aveY) {
    if (river.enabled && river.axis === 'y' && Math.abs(ry - river.pos) < 3.4) continue;
    roads.push({ axis: 'y', pos: ry, width: 3.2 });
  }

  function isClearCell(x, y) {
    if (x < -WORLD_HALF + 1.5 || x > WORLD_HALF - 1.5 || y < -WORLD_HALF + 1.5 || y > WORLD_HALF - 1.5) {
      return false;
    }
    for (const r of roads) {
      const coord = r.axis === 'x' ? x : y;
      if (Math.abs(coord - r.pos) < r.width * 0.5 + 0.8) return false;
    }
    if (river.enabled) {
      const coord = river.axis === 'x' ? x : y;
      if (Math.abs(coord - river.pos) < river.width * 0.5 + 0.9) return false;
    }
    return true;
  }

  let totalBlocks = 0;
  let totalValue = 0;

  function registerProxyBuilding(name, blueprint, tiers, estCount, estVal) {
    const id = nextBuildingId++;
    const bounds = computeBounds(tiers);
    const bldg = {
      id,
      name,
      blueprint,
      tiers,
      bounds,
      fractured: false,
      blocks: [], // Empty until first hit/explosion! (Lazy-fracture!)
      initialCount: estCount,
      estimatedValue: estVal,
      swayX: 0,
      swayY: 0,
      swayVelX: 0,
      swayVelY: 0,
      dirty: false,
      lastImpact: null,
    };
    buildings.set(id, bldg);
    buildingList.push(bldg);
    totalBlocks += estCount;
    totalValue += estVal;
  }

  // Build crisp proxy tiers for a tower (1-4 boxes matching its exact voxel silhouette!)
  function addTower(x0, y0, w, d, floors, material, style, setback = true) {
    const swayPhase = rand() * Math.PI * 2;
    const spireSteps = floors >= 10 && rand() > 0.25 ? (floors >= 16 ? 3 : 2) : 0;

    // Group consecutive floors with identical (insetX, insetY) into sleek proxy tiers!
    const tiers = [];
    let curStart = 0;
    let curIx = 0, curIy = 0;
    const getInset = (z) => {
      let ix = 0, iy = 0;
      if (setback && floors >= 9) {
        if (z >= Math.floor(floors * 0.56) && w >= 4) ix = 1;
        if (z >= Math.floor(floors * 0.7) && d >= 4) iy = 1;
        if (z >= Math.floor(floors * 0.84) && w >= 5) ix = 2;
      }
      return [ix, iy];
    };

    for (let z = 0; z <= floors; z++) {
      const [ix, iy] = z < floors ? getInset(z) : [-1, -1];
      if (z > 0 && (ix !== curIx || iy !== curIy || z === floors)) {
        tiers.push({
          x0: x0 + curIx - 0.5,
          x1: x0 + (w - curIx) - 0.5,
          y0: y0 + curIy - 0.5,
          y1: y0 + (d - curIy) - 0.5,
          z0: curStart * 0.94,
          z1: z * 0.94,
          floors: z - curStart,
          isLobbyBase: curStart === 0 && floors >= 6,
          material,
          style,
        });
        curStart = z;
        curIx = ix;
        curIy = iy;
      }
    }

    if (spireSteps > 0) {
      const cx = x0 + Math.floor(w * 0.5);
      const cy = y0 + Math.floor(d * 0.5);
      for (let s = 0; s < spireSteps; s++) {
        const hs = (s === 0 ? 0.68 : s === 1 ? 0.34 : 0.18) * 0.5;
        const h = s === 0 ? 0.78 : 1.08;
        const z0 = (floors + s) * 0.94;
        tiers.push({
          x0: cx - hs,
          x1: cx + hs,
          y0: cy - hs,
          y1: cy + hs,
          z0,
          z1: z0 + h,
          floors: 1,
          material: 'steel',
          style: s === 0 ? 'solid' : 'spire',
        });
      }
    }

    const { count, val } = estimateTowerStats(w, d, floors, material, setback, spireSteps);
    registerProxyBuilding(
      floors >= 15 ? 'Supertall' : 'Tower',
      { kind: 'tower', x0, y0, w, d, floors, material, style, setback, swayPhase, spireSteps },
      tiers,
      count,
      val
    );
  }

  // Grand Skybridge Citadel landmark
  function addSkybridgeLandmark(minX, minY, pw, pd) {
    const h1 = 17 + Math.floor(rand() * 5);
    const swayPhase = rand() * Math.PI * 2;
    const t1x = minX;
    const t2x = minX + pw - 2;
    const ty = minY + Math.floor((pd - 3) * 0.5);
    const td = Math.min(3, pd);
    const bridges = [Math.floor(h1 * 0.45), Math.floor(h1 * 0.74)];

    const tiers = [
      { x0: t1x - 0.5, x1: t1x + 1.5, y0: ty - 0.5, y1: ty + td - 0.5, z0: 0, z1: h1 * 0.94, floors: h1, isLobbyBase: true, material: 'glass', style: 'windows' },
      { x0: t2x - 0.5, x1: t2x + 1.5, y0: ty - 0.5, y1: ty + td - 0.5, z0: 0, z1: h1 * 0.94, floors: h1, isLobbyBase: true, material: 'glass', style: 'windows' },
    ];
    for (const bz of bridges) {
      tiers.push({
        x0: t1x + 1.5,
        x1: t2x - 0.5,
        y0: ty - 0.5,
        y1: ty + Math.min(2, td) - 0.5,
        z0: bz * 0.94,
        z1: (bz + 1) * 0.94,
        floors: 1,
        material: 'glass',
        style: 'windows',
      });
    }

    const span = Math.max(0, t2x - (t1x + 2));
    const estCount = 2 * 2 * td * h1 + bridges.length * span * Math.min(2, td);
    const estVal = estCount * MATERIALS.glass.value;
    registerProxyBuilding(
      'Skybridge Citadel',
      { kind: 'skybridge', t1x, t2x, ty, td, h1, bridges, swayPhase },
      tiers,
      estCount,
      estVal
    );
  }

  // Grand multi-pier river bridges
  if (river.enabled) {
    for (const r of roads) {
      if (r.axis === river.axis) continue;
      const spanHalf = Math.ceil(river.width * 0.5) + 1;
      const tiers = [];
      for (const pierI of [-spanHalf, 0, spanHalf]) {
        const px = river.axis === 'x' ? river.pos + pierI : r.pos;
        const py = river.axis === 'x' ? r.pos : river.pos + pierI;
        tiers.push({
          x0: px - (river.axis === 'x' ? 0.45 : 0.95),
          x1: px + (river.axis === 'x' ? 0.45 : 0.95),
          y0: py - (river.axis === 'x' ? 0.95 : 0.45),
          y1: py + (river.axis === 'x' ? 0.95 : 0.45),
          z0: 0,
          z1: 0.94,
          floors: 1,
          material: 'steel',
          style: 'solid',
        });
      }
      // Deck slab
      const dx0 = river.axis === 'x' ? river.pos - spanHalf - 0.5 : r.pos - 1.0;
      const dx1 = river.axis === 'x' ? river.pos + spanHalf + 0.5 : r.pos + 1.0;
      const dy0 = river.axis === 'x' ? r.pos - 1.0 : river.pos - spanHalf - 0.5;
      const dy1 = river.axis === 'x' ? r.pos + 1.0 : river.pos + spanHalf + 0.5;
      tiers.push({ x0: dx0, x1: dx1, y0: dy0, y1: dy1, z0: 0.94, z1: 1.3, floors: 1, material: 'bridge', style: 'deck' });

      const estCount = (spanHalf * 2 + 1) * 2 + 6;
      registerProxyBuilding(
        'Bridge',
        { kind: 'bridge', riverAxis: river.axis, riverPos: river.pos, roadPos: r.pos, spanHalf },
        tiers,
        estCount,
        estCount * MATERIALS.bridge.value
      );
    }
  }

  // Spread out parcels with wider sidewalks & setbacks between buildings!
  const xBounds = [-WORLD_HALF + 2, ...aveX, WORLD_HALF - 2];
  const yBounds = [-WORLD_HALF + 2, ...aveY, WORLD_HALF - 2];
  let landmarkBuilt = false;

  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    for (let yi = 0; yi < yBounds.length - 1; yi++) {
      // Generous +2.6 setback from road centerlines gives every building crisp plaza breathing room!
      const minX = Math.ceil(xBounds[xi] + (xi === 0 ? 0.5 : 2.6));
      const maxX = Math.floor(xBounds[xi + 1] - (xi === xBounds.length - 2 ? 0.5 : 2.6));
      const minY = Math.ceil(yBounds[yi] + (yi === 0 ? 0.5 : 2.6));
      const maxY = Math.floor(yBounds[yi + 1] - (yi === yBounds.length - 2 ? 0.5 : 2.6));

      const pw = maxX - minX + 1;
      const pd = maxY - minY + 1;
      if (pw < 3 || pd < 3) continue;

      let blocked = false;
      for (let x = minX; x <= maxX && !blocked; x++) {
        for (let y = minY; y <= maxY; y++) {
          if (!isClearCell(x, y)) {
            blocked = true;
            break;
          }
        }
      }
      if (blocked) continue;

      const centerX = (minX + maxX) * 0.5;
      const centerY = (minY + maxY) * 0.5;
      const distCenter = Math.hypot(centerX, centerY);

      // 4 Scenic Minimalist Urban Parks spread across the megalopolis for clean negative space!
      if (
        (xi === 2 && yi === 3) ||
        (xi === 1 && yi === 1) ||
        (xi === 4 && yi === 2) ||
        (presetId !== 'citadel' && xi === 3 && yi === 0)
      ) {
        parks.push({ minX: minX - 0.6, maxX: maxX + 0.6, minY: minY - 0.6, maxY: maxY + 0.6 });
        const obX = Math.round(centerX);
        const obY = Math.round(centerY);
        const obTiers = [];
        for (let z = 0; z < 5; z++) {
          const hs = (0.78 - z * 0.11) * 0.5;
          obTiers.push({ x0: obX - hs, x1: obX + hs, y0: obY - hs, y1: obY + hs, z0: z * 0.88, z1: (z + 1) * 0.88, floors: 1, material: 'concrete', style: 'solid' });
        }
        registerProxyBuilding('Monument', { kind: 'monument', obX, obY }, obTiers, 5, 5 * MATERIALS.concrete.value);

        for (let x = minX; x <= maxX; x += 2) {
          for (let y = minY; y <= maxY; y += 2) {
            if (Math.abs(x - obX) <= 1 && Math.abs(y - obY) <= 1) continue;
            if (rand() > 0.35) {
              const tTiers = [
                { x0: x - 0.12, x1: x + 0.12, y0: y - 0.12, y1: y + 0.12, z0: 0, z1: 0.58, floors: 1, material: 'plaster', style: 'solid' },
                { x0: x - 0.42, x1: x + 0.42, y0: y - 0.42, y1: y + 0.42, z0: 0.58, z1: 1.42, floors: 1, material: 'foliage', style: 'tree' },
              ];
              registerProxyBuilding('Tree', { kind: 'tree', x, y }, tTiers, 2, 380000);
            }
          }
        }
        continue;
      }

      // Landmark Skybridge Citadel in downtown heart
      if (!landmarkBuilt && xi === 2 && yi === 2 && pw >= 6 && pd >= 5) {
        landmarkBuilt = true;
        addSkybridgeLandmark(minX, minY, pw, pd);
        continue;
      }

      // Spread-out sculptural buildings: 1 iconic centered tower OR 2 well-spaced towers with a wide 2-tile plaza alley!
      const mats = ['concrete', 'glass', 'plaster', 'steel', 'accent'];
      const pickMat = () => mats[Math.floor(rand() * mats.length)];
      const coreBonus = Math.max(0, 17 - distCenter * 0.4);
      const roll = rand();

      if (presetId === 'megablocks' || roll < 0.62) {
        // Single bold centered architectural tower surrounded by clean open plaza!
        const bw = Math.min(pw, 3 + Math.floor(rand() * 3)); // 3..5 wide
        const bd = Math.min(pd, 3 + Math.floor(rand() * 3)); // 3..5 deep
        const ox = minX + Math.floor((pw - bw) * 0.5);
        const oy = minY + Math.floor((pd - bd) * 0.5);
        const floors = clampFloors(
          Math.round(7 + coreBonus * 0.88 + rand() * 5),
          5,
          presetId === 'megablocks' ? 16 : 23
        );
        const mat = distCenter < 15 ? (rand() > 0.35 ? 'glass' : 'steel') : pickMat();
        addTower(ox, oy, bw, bd, floors, mat, rand() > 0.45 ? 'windows' : 'vertical', true);
      } else if (pw >= 7) {
        // Two well-separated companion towers with a generous 2-tile plaza courtyard between them!
        const leftW = 3;
        const rightW = Math.min(3, pw - leftW - 2);
        const f1 = clampFloors(Math.round(6 + coreBonus * 0.72 + rand() * 5), 4, 18);
        const f2 = clampFloors(Math.round(4 + coreBonus * 0.55 + rand() * 4), 4, 14);
        addTower(minX, minY + Math.floor((pd - Math.min(4, pd)) * 0.5), leftW, Math.min(4, pd), f1, pickMat(), rand() > 0.5 ? 'windows' : 'vertical', f1 >= 10);
        if (rightW >= 2) {
          addTower(minX + leftW + 2, minY + Math.floor((pd - Math.min(3, pd)) * 0.5), rightW, Math.min(3, pd), f2, pickMat(), 'windows', f2 >= 10);
        }
      } else {
        // Wide sculptural slab centered with open front courtyard
        const bw = Math.min(5, pw);
        const bd = Math.min(3, pd);
        const ox = minX + Math.floor((pw - bw) * 0.5);
        const oy = minY + Math.floor((pd - bd) * 0.5);
        const f1 = clampFloors(Math.round(5 + coreBonus * 0.65 + rand() * 5), 4, 15);
        addTower(ox, oy, bw, bd, f1, pickMat(), rand() > 0.5 ? 'windows' : 'solid', f1 >= 10);
      }
    }
  }

  // Minimalist moving traffic along the spacious avenues
  for (const r of roads) {
    const carCount = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * 0.68;
      const along = -WORLD_HALF + 2 + rand() * (WORLD_HALF * 2 - 4);
      cars.push({
        axis: r.axis,
        roadPos: r.pos,
        laneOffset,
        dir,
        x: r.axis === 'x' ? r.pos + laneOffset : along,
        y: r.axis === 'x' ? along : r.pos + laneOffset,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 2.0 + rand() * 1.4,
        alive: true,
        launched: false,
        tone: rand() > 0.84 ? 'accent' : 'mono',
      });
    }
  }

  return {
    seed,
    presetId,
    buildings,
    buildingList,
    roads,
    parks,
    river,
    cars,
    totalBlocks,
    totalValue,
  };
}
