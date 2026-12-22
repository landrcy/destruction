// Procedural Minimalist Architectural City Generator
import { mulberry32 } from './math.js';

export const WORLD_HALF = 16; // City spans [-16, +16] in x and y (32x32 grid)

export const MATERIALS = {
  concrete: {
    name: 'concrete',
    hp: 100,
    mass: 1.25,
    loadCap: 8.5,
    value: 450000,
    light: { top: '#faf9f5', left: '#e9e7df', right: '#d7d4c9' },
    dark: { top: '#2b303a', left: '#20242d', right: '#171a21' },
  },
  glass: {
    name: 'glass',
    hp: 58,
    mass: 0.72,
    loadCap: 5.5,
    value: 620000,
    light: { top: '#f4f8fb', left: '#dce7ef', right: '#c4d5e3' },
    dark: { top: '#283645', left: '#1d2834', right: '#151e28' },
  },
  steel: {
    name: 'steel',
    hp: 155,
    mass: 1.5,
    loadCap: 14.0,
    value: 780000,
    light: { top: '#eef0f2', left: '#d4d8dd', right: '#bcc2c9' },
    dark: { top: '#323842', left: '#252a33', right: '#1a1e26' },
  },
  plaster: {
    name: 'plaster',
    hp: 82,
    mass: 1.0,
    loadCap: 6.5,
    value: 340000,
    light: { top: '#fcf7f0', left: '#eee4d8', right: '#dfd1c1' },
    dark: { top: '#342e2a', left: '#27221f', right: '#1d1917' },
  },
  bridge: {
    name: 'bridge',
    hp: 135,
    mass: 1.4,
    loadCap: 12.0,
    value: 520000,
    light: { top: '#e4e2da', left: '#d0cdc4', right: '#bdb9ae' },
    dark: { top: '#2d3138', left: '#22262c', right: '#181b20' },
  },
  foliage: {
    name: 'foliage',
    hp: 26,
    mass: 0.25,
    loadCap: 2.0,
    value: 18000,
    light: { top: '#e7efe5', left: '#d3e0d0', right: '#bfcfbc' },
    dark: { top: '#213328', left: '#19271f', right: '#121d17' },
  },
  accent: {
    name: 'accent',
    hp: 95,
    mass: 1.1,
    loadCap: 8.0,
    value: 410000,
    light: { top: '#f7ece7', left: '#e6d6ce', right: '#d5c1b7' },
    dark: { top: '#3a2a28', left: '#2c201e', right: '#201715' },
  },
};

export const CITY_PRESETS = [
  { id: 'downtown', label: 'DOWNTOWN CORE' },
  { id: 'riverfront', label: 'RIVERFRONT' },
  { id: 'twins', label: 'SKYBRIDGE CITADEL' },
  { id: 'industrial', label: 'HARBOR DISTRICT' },
];

let nextBlockId = 1;
let nextBuildingId = 1;

function makeBlock(opts) {
  const mat = MATERIALS[opts.material] || MATERIALS.concrete;
  const maxHp = Math.round(mat.hp * (opts.hpScale || 1));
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
    style: opts.style || 'windows', // 'windows' | 'vertical' | 'solid' | 'spire' | 'deck' | 'tree' | 'tank'
    hp: maxHp,
    maxHp,
    mass: mat.mass * (opts.w ?? 1) * (opts.d ?? 1) * (opts.h ?? 1),
    loadCap: mat.loadCap,
    value: mat.value,
    scorch: 0, // 0..1 darkening from blast/fire
    burn: 0, // 0..1 active fire timer
    crackSeed: (nextBlockId * 2654435761) >>> 0,
    alive: true,
    buckling: 0, // >0 countdown seconds until structural failure
    swayPhase: opts.swayPhase || 0,
    swayAmp: 0,
    isFoundation: opts.gz === 0 && !opts.floating,
    isBridgeDeck: !!opts.isBridgeDeck,
    rooftop: !!opts.rooftop,
  };
}

export function generateCity(seed, presetId = 'downtown') {
  nextBlockId = 1;
  nextBuildingId = 1;
  const rand = mulberry32(seed);

  const blocks = [];
  const buildings = new Map();
  const roads = [];
  const parks = [];
  const cars = [];
  const river = { enabled: false, axis: 'y', pos: 0, width: 3.4 };

  // Main avenue grid lines (world coordinates)
  const aveX = [-10, -2, 6];
  const aveY = [-9, -1, 7];

  if (presetId === 'riverfront') {
    river.enabled = true;
    river.axis = rand() > 0.5 ? 'x' : 'y';
    river.pos = -1;
    river.width = 3.6;
  } else if (presetId === 'industrial') {
    river.enabled = true;
    river.axis = 'y';
    river.pos = 7;
    river.width = 4.2;
  }

  // Record road strips for rendering & car lanes
  for (const rx of aveX) {
    if (river.enabled && river.axis === 'x' && Math.abs(rx - river.pos) < 2.2) continue;
    roads.push({ axis: 'x', pos: rx, width: 2.2 });
  }
  for (const ry of aveY) {
    if (river.enabled && river.axis === 'y' && Math.abs(ry - river.pos) < 2.2) continue;
    roads.push({ axis: 'y', pos: ry, width: 2.2 });
  }

  // Helper to check if a footprint overlaps a road or river
  function isClearCell(x, y) {
    if (x < -WORLD_HALF + 1 || x > WORLD_HALF - 1 || y < -WORLD_HALF + 1 || y > WORLD_HALF - 1) {
      return false;
    }
    for (const r of roads) {
      const coord = r.axis === 'x' ? x : y;
      if (Math.abs(coord - r.pos) < r.width * 0.5 + 0.55) return false;
    }
    if (river.enabled) {
      const coord = river.axis === 'x' ? x : y;
      if (Math.abs(coord - river.pos) < river.width * 0.5 + 0.65) return false;
    }
    return true;
  }

  // Partition into city parcels between avenues
  const xBounds = [-WORLD_HALF + 1, ...aveX, WORLD_HALF - 1];
  const yBounds = [-WORLD_HALF + 1, ...aveY, WORLD_HALF - 1];

  const occupied = new Set();
  const keyOf = (x, y) => `${x},${y}`;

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

  // Build bridges across river where roads cross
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
                w: 0.86,
                d: 0.86,
                h: 0.9,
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
              z: 0.9,
              w: 1.0,
              d: 1.0,
              h: 0.34,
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

  // Helper to place a multi-story procedural building inside a parcel
  function buildSkyscraper(x0, y0, w, d, floors, material, style, setback = true) {
    const bId = nextBuildingId++;
    const bBlocks = [];
    const swayPhase = rand() * Math.PI * 2;
    const coreMat = floors >= 7 ? 'steel' : material;

    for (let z = 0; z < floors; z++) {
      let insetX = 0;
      let insetY = 0;
      if (setback && floors >= 7 && z >= Math.floor(floors * 0.65)) {
        if (w >= 3) insetX = 1;
        if (d >= 3 && z >= Math.floor(floors * 0.82)) insetY = 1;
      }

      for (let ix = insetX; ix < w - insetX; ix++) {
        for (let iy = insetY; iy < d - insetY; iy++) {
          const isEdge =
            ix === insetX || ix === w - 1 - insetX || iy === insetY || iy === d - 1 - insetY;
          const mat = !isEdge && w >= 3 && d >= 3 ? coreMat : material;
          const isLobby = z === 0 && isEdge && floors >= 5;
          bBlocks.push(
            makeBlock({
              buildingId: bId,
              gx: x0 + ix,
              gy: y0 + iy,
              gz: z,
              x: x0 + ix,
              y: y0 + iy,
              z: z * 0.94,
              w: 0.97,
              d: 0.97,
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

    // Minimalist rooftop penthouse / spire / HVAC
    if (floors >= 6 && rand() > 0.25) {
      const cx = x0 + Math.floor(w * 0.5);
      const cy = y0 + Math.floor(d * 0.5);
      const spireH = floors >= 9 ? 2 : 1;
      for (let s = 0; s < spireH; s++) {
        bBlocks.push(
          makeBlock({
            buildingId: bId,
            gx: cx,
            gy: cy,
            gz: floors + s,
            x: cx,
            y: cy,
            z: (floors + s) * 0.94,
            w: s === 0 ? 0.62 : 0.24,
            d: s === 0 ? 0.62 : 0.24,
            h: s === 0 ? 0.72 : 1.1,
            material: 'steel',
            style: s === 0 ? 'solid' : 'spire',
            swayPhase,
            rooftop: true,
          })
        );
      }
    }

    registerBuilding(bId, bBlocks, 'Tower');
  }

  // Skybridge Twin Towers landmark (central parcel in 'twins' or randomly in 'downtown')
  let builtLandmark = false;

  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    for (let yi = 0; yi < yBounds.length - 1; yi++) {
      const minX = Math.ceil(xBounds[xi] + (xi === 0 ? 0 : 1.6));
      const maxX = Math.floor(xBounds[xi + 1] - (xi === xBounds.length - 2 ? 0 : 1.6));
      const minY = Math.ceil(yBounds[yi] + (yi === 0 ? 0 : 1.6));
      const maxY = Math.floor(yBounds[yi + 1] - (yi === yBounds.length - 2 ? 0 : 1.6));

      const pw = maxX - minX + 1;
      const pd = maxY - minY + 1;
      if (pw < 2 || pd < 2) continue;

      // Skip if river cuts through parcel
      let riverBlocked = false;
      for (let x = minX; x <= maxX && !riverBlocked; x++) {
        for (let y = minY; y <= maxY; y++) {
          if (!isClearCell(x, y)) {
            riverBlocked = true;
            break;
          }
        }
      }
      if (riverBlocked) continue;

      const centerX = (minX + maxX) * 0.5;
      const centerY = (minY + maxY) * 0.5;
      const distCenter = Math.hypot(centerX, centerY);

      // Reserve one scenic minimalist park plaza with trees & monument
      if (
        (presetId === 'downtown' && xi === 2 && yi === 2) ||
        (presetId === 'riverfront' && xi === 1 && yi === 1)
      ) {
        parks.push({ minX: minX - 0.5, maxX: maxX + 0.5, minY: minY - 0.5, maxY: maxY + 0.5 });
        // Place geometric trees & a central minimalist obelisk
        const obX = Math.round(centerX);
        const obY = Math.round(centerY);
        const obId = nextBuildingId++;
        const obBlocks = [];
        for (let z = 0; z < 4; z++) {
          obBlocks.push(
            makeBlock({
              buildingId: obId,
              gx: obX,
              gy: obY,
              gz: z,
              x: obX,
              y: obY,
              z: z * 0.85,
              w: 0.72 - z * 0.11,
              d: 0.72 - z * 0.11,
              h: 0.85,
              material: 'concrete',
              style: 'solid',
            })
          );
        }
        registerBuilding(obId, obBlocks, 'Monument');

        for (let x = minX; x <= maxX; x++) {
          for (let y = minY; y <= maxY; y++) {
            if (Math.abs(x - obX) <= 1 && Math.abs(y - obY) <= 1) continue;
            if ((x + y) % 2 === 0 && rand() > 0.25) {
              const tId = nextBuildingId++;
              const tBlocks = [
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
                  h: 0.55,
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
                  z: 0.55,
                  w: 0.78,
                  d: 0.78,
                  h: 0.78,
                  material: 'foliage',
                  style: 'tree',
                }),
              ];
              registerBuilding(tId, tBlocks, 'Tree');
            }
          }
        }
        continue;
      }

      // Landmark Skybridge Twin Towers in central big parcel
      if (!builtLandmark && pw >= 5 && pd >= 4 && (presetId === 'twins' || (distCenter < 7 && rand() > 0.3))) {
        builtLandmark = true;
        const bId = nextBuildingId++;
        const bBlocks = [];
        const h1 = presetId === 'twins' ? 11 : 9 + Math.floor(rand() * 3);
        const swayPhase = rand() * Math.PI * 2;
        const t1x = minX;
        const t2x = maxX - 1;
        const ty = minY + Math.floor((pd - 2) * 0.5);

        // Two 2x2 glass/steel towers connected by an elevated skybridge
        for (const tx of [t1x, t2x]) {
          for (let z = 0; z < h1; z++) {
            for (let ix = 0; ix < 2; ix++) {
              for (let iy = 0; iy < 2; iy++) {
                bBlocks.push(
                  makeBlock({
                    buildingId: bId,
                    gx: tx + ix,
                    gy: ty + iy,
                    gz: z,
                    x: tx + ix,
                    y: ty + iy,
                    z: z * 0.94,
                    w: 0.97,
                    d: 0.97,
                    h: 0.94,
                    material: z === 0 ? 'concrete' : z % 4 === 0 ? 'steel' : 'glass',
                    style: z === 0 ? 'vertical' : 'windows',
                    swayPhase,
                    rooftop: z === h1 - 1,
                  })
                );
              }
            }
          }
        }
        // Skybridge spanning cleanly between the towers at floor 6
        const bridgeZ = Math.floor(h1 * 0.6);
        for (let bx = t1x + 2; bx < t2x; bx++) {
          for (let iy = 0; iy < 2; iy++) {
            bBlocks.push(
              makeBlock({
                buildingId: bId,
                gx: bx,
                gy: ty + iy,
                gz: bridgeZ,
                x: bx,
                y: ty + iy,
                z: bridgeZ * 0.94,
                w: 1.0,
                d: 1.0,
                h: 0.94,
                material: 'glass',
                style: 'windows',
                floating: true,
                swayPhase,
              })
            );
          }
        }
        registerBuilding(bId, bBlocks, 'Skybridge Towers');
        continue;
      }

      // Fill parcel with 1–3 distinct buildings
      const subMode = rand();
      if (pw >= 5 && pd >= 5 && subMode < 0.45) {
        // One grand stepped tower + small side annex
        const mainW = 3;
        const mainD = 3;
        const floors =
          presetId === 'industrial'
            ? 3 + Math.floor(rand() * 3)
            : clampFloors(11 - Math.floor(distCenter * 0.35) + Math.floor(rand() * 3), 5, 12);
        const mat = rand() > 0.45 ? 'glass' : rand() > 0.5 ? 'concrete' : 'steel';
        buildSkyscraper(minX, minY, mainW, mainD, floors, mat, rand() > 0.5 ? 'windows' : 'vertical', true);

        if (maxX - (minX + mainW) >= 1) {
          const annexFloors = 2 + Math.floor(rand() * 3);
          buildSkyscraper(minX + mainW + 1, minY, Math.min(2, maxX - (minX + mainW)), Math.min(3, pd), annexFloors, 'plaster', 'windows', false);
        }
      } else if (pw >= 4 && subMode < 0.82) {
        // Two side-by-side buildings with a clean alley between them
        const split = Math.floor(pw * 0.5);
        const leftW = Math.max(2, split - 1);
        const rightX = minX + leftW + 1;
        const rightW = Math.max(1, maxX - rightX + 1);

        const f1 = clampFloors(
          (presetId === 'industrial' ? 3 : 8) - Math.floor(distCenter * 0.25) + Math.floor(rand() * 4),
          3,
          10
        );
        const f2 = clampFloors(
          (presetId === 'industrial' ? 2 : 6) - Math.floor(distCenter * 0.2) + Math.floor(rand() * 4),
          2,
          8
        );
        const mats = ['concrete', 'glass', 'plaster', 'accent', 'steel'];
        const m1 = mats[Math.floor(rand() * mats.length)];
        const m2 = mats[Math.floor(rand() * mats.length)];

        buildSkyscraper(minX, minY, leftW, Math.min(3, pd), f1, m1, rand() > 0.5 ? 'windows' : 'vertical', f1 >= 7);
        if (rightW >= 2) {
          buildSkyscraper(rightX, minY + (pd >= 4 ? 1 : 0), rightW, Math.min(3, pd - (pd >= 4 ? 1 : 0)), f2, m2, 'windows', f2 >= 7);
        }
      } else {
        // Brutalist cantilever or low-rise block
        const bw = Math.min(3, pw);
        const bd = Math.min(3, pd);
        const floors = clampFloors(
          (presetId === 'industrial' ? 2 : 5) + Math.floor(rand() * 4) - Math.floor(distCenter * 0.15),
          2,
          8
        );
        const mat = presetId === 'industrial' ? (rand() > 0.4 ? 'steel' : 'accent') : rand() > 0.5 ? 'concrete' : 'plaster';
        buildSkyscraper(minX, minY, bw, bd, floors, mat, presetId === 'industrial' ? 'solid' : 'windows', floors >= 7);
      }

      // Mark occupied for street trees
      for (let x = minX; x <= maxX; x++) {
        for (let y = minY; y <= maxY; y++) {
          occupied.add(keyOf(x, y));
        }
      }
    }
  }

  // Spawn minimalist moving cars along avenues
  for (const r of roads) {
    const carCount = 3 + Math.floor(rand() * 2);
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * 0.45;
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
        speed: 1.5 + rand() * 1.1,
        alive: true,
        launched: false,
        rx: 0,
        ry: 0,
        rz: 0,
        vrx: 0,
        vry: 0,
        vrz: 0,
        tone: rand() > 0.85 ? 'accent' : 'mono',
      });
    }
  }

  // Compute totals for live destruction metrics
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

function clampFloors(v, min, max) {
  return v < min ? min : v > max ? max : v;
}
