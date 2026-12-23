// Procedural Minimalist Megacity Generator — Large Architectural Skyline & Clean Silhouettes
import { mulberry32 } from './math.js';

export const WORLD_HALF = 26; // Expanded 52x52 megacity (~2.7x area!)

export const MATERIALS = {
  concrete: {
    name: 'concrete',
    hp: 360,
    mass: 1.25,
    loadCap: 10.5,
    value: 480000,
    light: { top: '#faf9f5', left: '#e9e7df', right: '#d7d4c9' },
    dark: { top: '#2b303a', left: '#20242d', right: '#171a21' },
  },
  glass: {
    name: 'glass',
    hp: 155,
    mass: 0.78,
    loadCap: 6.8,
    value: 660000,
    light: { top: '#f4f8fb', left: '#dce7ef', right: '#c4d5e3' },
    dark: { top: '#283645', left: '#1d2834', right: '#151e28' },
  },
  steel: {
    name: 'steel',
    hp: 560,
    mass: 1.45,
    loadCap: 16.5,
    value: 820000,
    light: { top: '#eef0f2', left: '#d4d8dd', right: '#bcc2c9' },
    dark: { top: '#323842', left: '#252a33', right: '#1a1e26' },
  },
  plaster: {
    name: 'plaster',
    hp: 270,
    mass: 1.0,
    loadCap: 8.5,
    value: 360000,
    light: { top: '#fcf7f0', left: '#eee4d8', right: '#dfd1c1' },
    dark: { top: '#342e2a', left: '#27221f', right: '#1d1917' },
  },
  bridge: {
    name: 'bridge',
    hp: 440,
    mass: 1.35,
    loadCap: 15.0,
    value: 540000,
    light: { top: '#e4e2da', left: '#d0cdc4', right: '#bdb9ae' },
    dark: { top: '#2d3138', left: '#22262c', right: '#181b20' },
  },
  foliage: {
    name: 'foliage',
    hp: 55,
    mass: 0.25,
    loadCap: 2.2,
    value: 20000,
    light: { top: '#e7efe5', left: '#d3e0d0', right: '#bfcfbc' },
    dark: { top: '#213328', left: '#19271f', right: '#121d17' },
  },
  accent: {
    name: 'accent',
    hp: 310,
    mass: 1.1,
    loadCap: 9.2,
    value: 440000,
    light: { top: '#f7ece7', left: '#e6d6ce', right: '#d5c1b7' },
    dark: { top: '#3a2a28', left: '#2c201e', right: '#201715' },
  },
};

export const CITY_PRESETS = [
  { id: 'metropolis', label: 'METROPOLIS CORE' },
  { id: 'riverfront', label: 'GRAND RIVERFRONT' },
  { id: 'citadel', label: 'SKYBRIDGE CITADEL' },
  { id: 'megablocks', label: 'BRUTALIST DISTRICT' },
];

let nextBlockId = 1;
let nextBuildingId = 1;

function makeBlock(opts) {
  const mat = MATERIALS[opts.material] || MATERIALS.concrete;
  const baseScale = opts.gz === 0 && opts.material !== 'foliage' ? 1.35 : 1.0;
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

function clampFloors(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function generateCity(seed, presetId = 'metropolis') {
  nextBlockId = 1;
  nextBuildingId = 1;
  const rand = mulberry32(seed);

  const blocks = [];
  const buildings = new Map();
  const roads = [];
  const parks = [];
  const cars = [];
  const river = { enabled: false, axis: 'y', pos: 0, width: 4.2 };

  // Wide 5x5 grand avenue grid across [-26, +26] -> 16 large city blocks!
  const aveX = [-15, -5, 5, 15];
  const aveY = [-15, -5, 5, 15];

  if (presetId === 'riverfront') {
    river.enabled = true;
    river.axis = rand() > 0.5 ? 'x' : 'y';
    river.pos = 5;
    river.width = 4.4;
  } else if (presetId === 'megablocks') {
    river.enabled = true;
    river.axis = 'y';
    river.pos = 15;
    river.width = 4.6;
  }

  for (const rx of aveX) {
    if (river.enabled && river.axis === 'x' && Math.abs(rx - river.pos) < 2.6) continue;
    roads.push({ axis: 'x', pos: rx, width: 2.4 });
  }
  for (const ry of aveY) {
    if (river.enabled && river.axis === 'y' && Math.abs(ry - river.pos) < 2.6) continue;
    roads.push({ axis: 'y', pos: ry, width: 2.4 });
  }

  function isClearCell(x, y) {
    if (x < -WORLD_HALF + 1 || x > WORLD_HALF - 1 || y < -WORLD_HALF + 1 || y > WORLD_HALF - 1) {
      return false;
    }
    for (const r of roads) {
      const coord = r.axis === 'x' ? x : y;
      if (Math.abs(coord - r.pos) < r.width * 0.5 + 0.6) return false;
    }
    if (river.enabled) {
      const coord = river.axis === 'x' ? x : y;
      if (Math.abs(coord - river.pos) < river.width * 0.5 + 0.7) return false;
    }
    return true;
  }

  function registerBuilding(bId, bBlocks, name) {
    if (bBlocks.length === 0) return;
    buildings.set(bId, {
      id: bId,
      name,
      blocks: bBlocks,
      initialCount: bBlocks.length,
      swayX: 0,
      swayY: 0,
      swayVelX: 0,
      swayVelY: 0,
      dirty: false,
    });
    for (const b of bBlocks) blocks.push(b);
  }

  // Grand multi-pier bridges across river
  if (river.enabled) {
    for (const r of roads) {
      if (r.axis === river.axis) continue;
      const bId = nextBuildingId++;
      const bridgeBlocks = [];
      const spanHalf = Math.ceil(river.width * 0.5) + 1;
      for (let i = -spanHalf; i <= spanHalf; i++) {
        const isPier = Math.abs(i) === spanHalf || i === 0;
        for (let lane = -1; lane <= 0; lane++) {
          const bx = river.axis === 'x' ? river.pos + i : r.pos + lane + 0.5;
          const by = river.axis === 'x' ? r.pos + lane + 0.5 : river.pos + i;
          if (isPier) {
            bridgeBlocks.push(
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
          bridgeBlocks.push(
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
      registerBuilding(bId, bridgeBlocks, 'Bridge');
    }
  }

  // Build monumental procedural skyscraper / architectural volume with multi-tier setbacks & hollow/structural core
  function buildTower(x0, y0, w, d, floors, material, style, setback = true) {
    const bId = nextBuildingId++;
    const bBlocks = [];
    const swayPhase = rand() * Math.PI * 2;
    const coreMat = floors >= 10 ? 'steel' : material;

    for (let z = 0; z < floors; z++) {
      let insetX = 0;
      let insetY = 0;
      if (setback && floors >= 9) {
        if (z >= Math.floor(floors * 0.58) && w >= 4) insetX = 1;
        if (z >= Math.floor(floors * 0.72) && d >= 4) insetY = 1;
        if (z >= Math.floor(floors * 0.85) && w >= 5) insetX = 2;
      }

      for (let ix = insetX; ix < w - insetX; ix++) {
        for (let iy = insetY; iy < d - insetY; iy++) {
          const isEdge =
            ix === insetX || ix === w - 1 - insetX || iy === insetY || iy === d - 1 - insetY;
          // Keep solid outer shell + steel structural core columns (realistic hollow office interiors + fast perf!)
          const isCore =
            !isEdge &&
            ((ix === Math.floor(w * 0.5) && iy === Math.floor(d * 0.5)) ||
              z === floors - 1 ||
              z === 0 ||
              z % 4 === 0);
          if (!isEdge && !isCore) continue;

          const mat = !isEdge ? coreMat : material;
          const isLobby = z === 0 && isEdge && floors >= 6;
          bBlocks.push(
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

    // Minimalist rooftop penthouse & needle spire on tall towers
    if (floors >= 9 && rand() > 0.2) {
      const cx = x0 + Math.floor(w * 0.5);
      const cy = y0 + Math.floor(d * 0.5);
      const spireSteps = floors >= 14 ? 3 : 2;
      for (let s = 0; s < spireSteps; s++) {
        const size = s === 0 ? 0.68 : s === 1 ? 0.34 : 0.18;
        bBlocks.push(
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
            h: s === 0 ? 0.78 : 1.05,
            material: 'steel',
            style: s === 0 ? 'solid' : 'spire',
            swayPhase,
            rooftop: true,
          })
        );
      }
    }

    registerBuilding(bId, bBlocks, floors >= 13 ? 'Supertall' : 'Tower');
  }

  // Grand Skybridge Twin Supertalls (7x5 footprint, 15-18 floors with double-deck skybridge!)
  function buildSkybridgeLandmark(minX, minY, pw, pd) {
    const bId = nextBuildingId++;
    const bBlocks = [];
    const h1 = 15 + Math.floor(rand() * 4);
    const swayPhase = rand() * Math.PI * 2;
    const t1x = minX;
    const t2x = minX + pw - 2;
    const ty = minY + Math.floor((pd - 3) * 0.5);
    const td = Math.min(3, pd);

    for (const tx of [t1x, t2x]) {
      for (let z = 0; z < h1; z++) {
        for (let ix = 0; ix < 2; ix++) {
          for (let iy = 0; iy < td; iy++) {
            bBlocks.push(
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

    // Two elevated architectural skybridges connecting the supertalls
    const bridges = [Math.floor(h1 * 0.48), Math.floor(h1 * 0.76)];
    for (const bz of bridges) {
      for (let bx = t1x + 2; bx < t2x; bx++) {
        for (let iy = 0; iy < Math.min(2, td); iy++) {
          bBlocks.push(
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
    registerBuilding(bId, bBlocks, 'Skybridge Citadel');
  }

  // Partition into 25 large parcels (5x5 grid between avenues)
  const xBounds = [-WORLD_HALF + 1, ...aveX, WORLD_HALF - 1];
  const yBounds = [-WORLD_HALF + 1, ...aveY, WORLD_HALF - 1];
  let landmarkBuilt = false;

  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    for (let yi = 0; yi < yBounds.length - 1; yi++) {
      const minX = Math.ceil(xBounds[xi] + (xi === 0 ? 0 : 1.7));
      const maxX = Math.floor(xBounds[xi + 1] - (xi === xBounds.length - 2 ? 0 : 1.7));
      const minY = Math.ceil(yBounds[yi] + (yi === 0 ? 0 : 1.7));
      const maxY = Math.floor(yBounds[yi + 1] - (yi === yBounds.length - 2 ? 0 : 1.7));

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

      // 2 Scenic Minimalist Urban Parks with trees & obelisk monument
      if ((xi === 2 && yi === 3) || (presetId !== 'citadel' && xi === 1 && yi === 1)) {
        parks.push({ minX: minX - 0.5, maxX: maxX + 0.5, minY: minY - 0.5, maxY: maxY + 0.5 });
        const obX = Math.round(centerX);
        const obY = Math.round(centerY);
        const obId = nextBuildingId++;
        const obBlocks = [];
        for (let z = 0; z < 5; z++) {
          obBlocks.push(
            makeBlock({
              buildingId: obId,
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
        registerBuilding(obId, obBlocks, 'Monument');

        for (let x = minX; x <= maxX; x++) {
          for (let y = minY; y <= maxY; y++) {
            if (Math.abs(x - obX) <= 1 && Math.abs(y - obY) <= 1) continue;
            if ((x + y) % 2 === 0 && rand() > 0.35) {
              const tId = nextBuildingId++;
              registerBuilding(
                tId,
                [
                  makeBlock({
                    buildingId: tId,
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
                    buildingId: tId,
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
                  }),
                ],
                'Tree'
              );
            }
          }
        }
        continue;
      }

      // Landmark Skybridge Citadel in downtown core
      if (!landmarkBuilt && xi === 2 && yi === 2 && pw >= 6 && pd >= 5) {
        landmarkBuilt = true;
        buildSkybridgeLandmark(minX, minY, pw, pd);
        continue;
      }

      // Massive Architectural Megastructures & High-Rises!
      const mats = ['concrete', 'glass', 'plaster', 'steel', 'accent'];
      const pickMat = () => mats[Math.floor(rand() * mats.length)];
      const coreBonus = Math.max(0, 14 - distCenter * 0.45);
      const roll = rand();

      if (presetId === 'megablocks' || (pw >= 6 && pd >= 6 && roll < 0.42)) {
        // One massive 5x5 or 5x4 iconic megatower / supertall occupying the whole block!
        const bw = Math.min(pw, 4 + Math.floor(rand() * 2));
        const bd = Math.min(pd, 4 + Math.floor(rand() * 2));
        const ox = minX + Math.floor((pw - bw) * 0.5);
        const oy = minY + Math.floor((pd - bd) * 0.5);
        const floors = clampFloors(
          Math.round(8 + coreBonus * 0.8 + rand() * 5),
          6,
          presetId === 'megablocks' ? 14 : 20
        );
        const mat = distCenter < 11 ? (rand() > 0.35 ? 'glass' : 'steel') : pickMat();
        buildTower(ox, oy, bw, bd, floors, mat, rand() > 0.45 ? 'windows' : 'vertical', true);
      } else if (pw >= 6 && roll < 0.78) {
        // Two large companion towers side-by-side (e.g. 3x5 + 3x4)
        const leftW = 3;
        const rightW = Math.min(3, pw - leftW - 1);
        const f1 = clampFloors(Math.round(7 + coreBonus * 0.72 + rand() * 5), 5, 18);
        const f2 = clampFloors(Math.round(5 + coreBonus * 0.55 + rand() * 4), 4, 14);
        buildTower(minX, minY, leftW, Math.min(5, pd), f1, pickMat(), rand() > 0.5 ? 'windows' : 'vertical', f1 >= 10);
        if (rightW >= 2) {
          buildTower(minX + leftW + 1, minY + (pd >= 5 ? 1 : 0), rightW, Math.min(4, pd - 1), f2, pickMat(), 'windows', f2 >= 10);
        }
      } else {
        // Wide architectural slab (6x3) + flanking mid-rise
        const slabD = Math.min(3, pd);
        const f1 = clampFloors(Math.round(6 + coreBonus * 0.6 + rand() * 5), 4, 15);
        buildTower(minX, minY, Math.min(6, pw), slabD, f1, pickMat(), rand() > 0.5 ? 'windows' : 'solid', f1 >= 10);
        if (pd - slabD >= 3) {
          const f2 = clampFloors(Math.round(4 + coreBonus * 0.35 + rand() * 3), 3, 10);
          buildTower(minX + 1, minY + slabD + 1, Math.min(4, pw - 1), pd - slabD - 1, f2, pickMat(), 'windows', false);
        }
      }
    }
  }

  // Minimalist moving traffic across avenues
  for (const r of roads) {
    const carCount = 4 + Math.floor(rand() * 2);
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * 0.48;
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
        speed: 1.8 + rand() * 1.3,
        alive: true,
        launched: false,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        tone: rand() > 0.84 ? 'accent' : 'mono',
      });
    }
  }

  let totalBlocks = blocks.length;
  let totalValue = 0;
  for (const b of blocks) totalValue += b.value;

  return {
    seed,
    presetId,
    blocks,
    buildings,
    roads,
    parks,
    river,
    cars,
    totalBlocks,
    totalValue,
  };
}
