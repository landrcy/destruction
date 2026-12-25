// Procedural Minimalist Megalopolis Generator with Lazy-Fracture Proxy Tiers
// Buildings render & raycast as ultra-fast architectural proxy volumes until exploded/hit!
import { mulberry32 } from './math.js';

export const WORLD_HALF = 180; // Huge 360x360 procedural world: downtown -> town -> suburbs -> vast countryside & rivers!
export const SECTOR_SIZE = 32;

let _sectorVisitStamp = 1;
export function forEachSectorBuilding(city, minX, maxX, minY, maxY, fn) {
  const sectors = city.sectors;
  if (!sectors) {
    const list = city.buildingList;
    for (let i = 0; i < list.length; i++) fn(list[i]);
    return;
  }
  const sx0 = Math.floor(minX / SECTOR_SIZE);
  const sx1 = Math.floor(maxX / SECTOR_SIZE);
  const sy0 = Math.floor(minY / SECTOR_SIZE);
  const sy1 = Math.floor(maxY / SECTOR_SIZE);
  const stamp = ++_sectorVisitStamp;
  for (let sx = sx0; sx <= sx1; sx++) {
    const rowBase = (sx + 32) << 6;
    for (let sy = sy0; sy <= sy1; sy++) {
      const bucket = sectors.get(rowBase | ((sy + 32) & 63));
      if (!bucket) continue;
      for (let i = 0; i < bucket.length; i++) {
        const b = bucket[i];
        if (b._visitStamp === stamp) continue;
        b._visitStamp = stamp;
        fn(b);
      }
    }
  }
}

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
  jade: {
    name: 'jade',
    hp: 480,
    mass: 1.55,
    loadCap: 26.0,
    value: 1400000,
    light: { top: '#eef6f4', left: '#d4e6e2', right: '#bdd6d0' },
    dark: { top: '#253b3a', left: '#1a2c2b', right: '#122020' },
  },
  fuel: {
    name: 'fuel',
    hp: 85,
    mass: 0.9,
    loadCap: 6.5,
    value: 520000,
    light: { top: '#fca5a5', left: '#ef4444', right: '#dc2626' },
    dark: { top: '#f87171', left: '#dc2626', right: '#991b1b' },
  },
  power: {
    name: 'power',
    hp: 105,
    mass: 1.1,
    loadCap: 8.0,
    value: 600000,
    light: { top: '#e0f2fe', left: '#7dd3fc', right: '#38bdf8' },
    dark: { top: '#7dd3fc', left: '#0284c7', right: '#0369a1' },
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
  // Reinforced lower-floor structural base so normal weapons cannot one-shot full buildings!
  let baseScale = 1.0;
  let capScale = 1.0;
  if (opts.material !== 'foliage' && !opts.volatile) {
    if (opts.gz === 0) {
      baseScale = 1.65;
      capScale = 1.4;
    } else if (opts.gz === 1) {
      baseScale = 1.38;
      capScale = 1.25;
    } else if (opts.gz === 2) {
      baseScale = 1.18;
      capScale = 1.12;
    }
  }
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
    volatile: opts.volatile || null,
    hp: maxHp,
    maxHp,
    mass: mat.mass * (opts.w ?? 1) * (opts.d ?? 1) * (opts.h ?? 1),
    loadCap: mat.loadCap * (opts.loadCapScale || 1) * capScale,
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

  if (bp.kind === 'taipei101') {
    const { cx, cy, swayPhase } = bp;
    // 1. Monumental Reinforced Podium Base (gz = 0..4): 7x7 plinth -> 5x5 tapered base
    for (let z = 0; z < 5; z++) {
      const half = z < 3 ? 3 : 2;
      for (let dx = -half; dx <= half; dx++) {
        for (let dy = -half; dy <= half; dy++) {
          const isEdge = Math.abs(dx) === half || Math.abs(dy) === half;
          const isCore = Math.abs(dx) <= 1 && Math.abs(dy) <= 1;
          if (!isEdge && !isCore && z > 0) continue;
          const mat = z < 2 ? 'steel' : isCore ? 'steel' : 'jade';
          out.push(
            makeBlock({
              buildingId: bId,
              gx: cx + dx,
              gy: cy + dy,
              gz: z,
              x: cx + dx,
              y: cy + dy,
              z: z * 0.94,
              w: 0.99,
              d: 0.99,
              h: 0.94,
              material: mat,
              style: z < 3 ? 'vertical' : 'windows',
              hpScale: 2.35,
              loadCapScale: 3.2,
              swayPhase,
            })
          );
        }
      }
    }

    // 2. Signature 8 Stacked Pagoda / Bamboo-Box Segments (gz = 5..28, 3 floors each = 24 floors)
    for (let seg = 0; seg < 8; seg++) {
      for (let sf = 0; sf < 3; sf++) {
        const z = 5 + seg * 3 + sf;
        const isEave = sf === 2;
        const blockW = isEave ? 1.12 : 0.94;
        for (let dx = -2; dx <= 2; dx++) {
          for (let dy = -2; dy <= 2; dy++) {
            const isEdge = Math.abs(dx) === 2 || Math.abs(dy) === 2;
            const isCore = dx === 0 && dy === 0;
            if (!isEdge && !isCore && !isEave) continue;
            // Include solid top diaphragm on the final bamboo module
            if (!isEdge && !isCore && seg < 7) continue;
            const mat = isCore ? 'steel' : 'jade';
            out.push(
              makeBlock({
                buildingId: bId,
                gx: cx + dx,
                gy: cy + dy,
                gz: z,
                x: cx + dx * (isEave ? 1.04 : 0.96),
                y: cy + dy * (isEave ? 1.04 : 0.96),
                z: z * 0.94,
                w: blockW,
                d: blockW,
                h: 0.94,
                material: mat,
                style: isEave ? 'solid' : 'windows',
                hpScale: 1.95,
                loadCapScale: 2.8,
                swayPhase,
                rooftop: z === 28,
              })
            );
          }
        }
      }
    }

    // 3. Stepped Observatory Crown (gz = 29..32): 3x3
    for (let z = 29; z <= 32; z++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          out.push(
            makeBlock({
              buildingId: bId,
              gx: cx + dx,
              gy: cy + dy,
              gz: z,
              x: cx + dx,
              y: cy + dy,
              z: z * 0.94,
              w: 0.96,
              d: 0.96,
              h: 0.94,
              material: z === 32 ? 'steel' : 'jade',
              style: 'windows',
              hpScale: 1.85,
              loadCapScale: 2.4,
              swayPhase,
              rooftop: z === 32,
            })
          );
        }
      }
    }

    // 4. Tapered Pinnacle & Needle Spire (gz = 33..40)
    const spireWidths = [1.35, 1.1, 0.86, 0.62, 0.44, 0.3, 0.2, 0.14];
    for (let s = 0; s < spireWidths.length; s++) {
      const z = 33 + s;
      const sw = spireWidths[s];
      out.push(
        makeBlock({
          buildingId: bId,
          gx: cx,
          gy: cy,
          gz: z,
          x: cx,
          y: cy,
          z: z * 0.94,
          w: sw,
          d: sw,
          h: 0.96,
          material: 'steel',
          style: s < 2 ? 'solid' : 'spire',
          hpScale: 1.75,
          loadCapScale: 2.2,
          swayPhase,
          rooftop: true,
        })
      );
    }
    return out;
  }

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
  } else if (bp.kind === 'house') {
    const { x0, y0, w, d, stories, wallMat, roofMat, swayPhase } = bp;
    for (let z = 0; z < stories; z++) {
      for (let ix = 0; ix < w; ix++) {
        for (let iy = 0; iy < d; iy++) {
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
              material: wallMat,
              style: 'windows',
              hpScale: 0.88,
              swayPhase,
            })
          );
        }
      }
    }
    // Crisp stepped minimalist roof cap
    const rInsetX = w >= 3 ? 0.25 : 0.14;
    const rInsetY = d >= 3 ? 0.25 : 0.14;
    for (let ix = 0; ix < w; ix++) {
      for (let iy = 0; iy < d; iy++) {
        out.push(
          makeBlock({
            buildingId: bId,
            gx: x0 + ix,
            gy: y0 + iy,
            gz: stories,
            x: x0 + ix,
            y: y0 + iy,
            z: stories * 0.94,
            w: 0.98 - rInsetX * 0.4,
            d: 0.98 - rInsetY * 0.4,
            h: 0.52,
            material: roofMat,
            style: 'solid',
            hpScale: 0.78,
            swayPhase,
            rooftop: true,
          })
        );
      }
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
  } else if (bp.kind === 'stadium') {
    const { x0, y0, w, d } = bp;
    const cx = x0 + (w - 1) * 0.5;
    const cy = y0 + (d - 1) * 0.5;
    for (let ix = 0; ix < w; ix++) {
      for (let iy = 0; iy < d; iy++) {
        const edgeDist = Math.min(ix, iy, w - 1 - ix, d - 1 - iy);
        // Hollow stepped stadium bowl (open pitch in the middle!)
        if (edgeDist >= 2) continue;
        // Cut outer corner blocks slightly for crisp chamfered arena silhouette
        if ((ix === 0 || ix === w - 1) && (iy === 0 || iy === d - 1)) continue;
        const maxZ = edgeDist === 0 ? 4 : 2;
        for (let z = 0; z < maxZ; z++) {
          const isRoofRim = z === maxZ - 1 && edgeDist === 0;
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
              material: isRoofRim ? 'steel' : z === 0 ? 'concrete' : 'plaster',
              style: isRoofRim ? 'solid' : 'windows',
              rooftop: z === maxZ - 1,
              hpScale: 1.05,
            })
          );
        }
      }
    }
    // 4 crisp corner stadium floodlight masts!
    for (const [fx, fy] of [
      [x0 + 1, y0],
      [x0 + w - 2, y0],
      [x0 + 1, y0 + d - 1],
      [x0 + w - 2, y0 + d - 1],
    ]) {
      for (let z = 4; z < 6; z++) {
        out.push(
          makeBlock({
            buildingId: bId,
            gx: fx,
            gy: fy,
            gz: z,
            x: fx,
            y: fy,
            z: z * 0.94,
            w: 0.36,
            d: 0.36,
            h: 0.94,
            material: 'steel',
            style: 'spire',
            rooftop: z === 5,
          })
        );
      }
    }
  } else if (bp.kind === 'suspension') {
    const { riverAxis, riverPos, roadPos, spanHalf } = bp;
    const pylonOff = Math.max(2, spanHalf - 1);
    const pylonH = 9;
    // Twin towering steel suspension bridge pylons + crossbeams
    for (const pSide of [-pylonOff, pylonOff]) {
      for (const lateral of [-1, 1]) {
        for (let z = 0; z < pylonH; z++) {
          const px = riverAxis === 'x' ? riverPos + pSide : roadPos + lateral;
          const py = riverAxis === 'x' ? roadPos + lateral : riverPos + pSide;
          out.push(
            makeBlock({
              buildingId: bId,
              gx: px,
              gy: py,
              gz: z,
              x: px,
              y: py,
              z: z * 0.94,
              w: 0.72,
              d: 0.72,
              h: 0.94,
              material: 'steel',
              style: 'solid',
              hpScale: 1.25,
              rooftop: z === pylonH - 1,
            })
          );
        }
      }
      // Upper portal crossbeam tying the two pylon legs
      const cx = riverAxis === 'x' ? riverPos + pSide : roadPos;
      const cy = riverAxis === 'x' ? roadPos : riverPos + pSide;
      out.push(
        makeBlock({
          buildingId: bId,
          gx: cx,
          gy: cy,
          gz: pylonH - 2,
          x: cx,
          y: cy,
          z: (pylonH - 2) * 0.94,
          w: 0.92,
          d: 0.92,
          h: 0.84,
          material: 'steel',
          style: 'solid',
          floating: true,
        })
      );
    }
    // Elevated road deck spanning across the river
    for (let i = -spanHalf; i <= spanHalf; i++) {
      for (const offset of [-0.5, 0.5]) {
        const bx = riverAxis === 'x' ? riverPos + i : roadPos + offset;
        const by = riverAxis === 'x' ? roadPos + offset : riverPos + i;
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
            h: 0.38,
            material: 'bridge',
            style: 'deck',
            floating: Math.abs(i) !== pylonOff && Math.abs(i) !== spanHalf,
            isBridgeDeck: true,
          })
        );
      }
    }
  } else if (bp.kind === 'fuel') {
    const { x0, y0, tanks } = bp;
    for (let t = 0; t < tanks; t++) {
      const tx = x0 + t * 2;
      const ty = y0;
      out.push(
        makeBlock({
          buildingId: bId,
          gx: tx,
          gy: ty,
          gz: 0,
          x: tx,
          y: ty,
          z: 0,
          w: 0.92,
          d: 0.92,
          h: 0.94,
          material: 'concrete',
          style: 'solid',
          volatile: 'fuel',
        }),
        makeBlock({
          buildingId: bId,
          gx: tx,
          gy: ty,
          gz: 1,
          x: tx,
          y: ty,
          z: 0.94,
          w: 0.86,
          d: 0.86,
          h: 0.88,
          material: 'fuel',
          style: 'solid',
          rooftop: true,
          volatile: 'fuel',
        })
      );
    }
  } else if (bp.kind === 'substation') {
    const { x0, y0 } = bp;
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        out.push(
          makeBlock({
            buildingId: bId,
            gx: x0 + ix,
            gy: y0 + iy,
            gz: 0,
            x: x0 + ix,
            y: y0 + iy,
            z: 0,
            w: 0.92,
            d: 0.92,
            h: 0.94,
            material: 'steel',
            style: 'solid',
            volatile: 'power',
          }),
          makeBlock({
            buildingId: bId,
            gx: x0 + ix,
            gy: y0 + iy,
            gz: 1,
            x: x0 + ix,
            y: y0 + iy,
            z: 0.94,
            w: 0.56,
            d: 0.56,
            h: 0.9,
            material: 'power',
            style: 'solid',
            rooftop: true,
            volatile: 'power',
          })
        );
      }
    }
  } else if (bp.kind === 'watertower') {
    const { x0, y0 } = bp;
    // Steel support stilts + elevated 2x2 tank!
    for (let z = 0; z < 4; z++) {
      out.push(
        makeBlock({
          buildingId: bId,
          gx: x0,
          gy: y0,
          gz: z,
          x: x0,
          y: y0,
          z: z * 0.94,
          w: 0.48,
          d: 0.48,
          h: 0.94,
          material: 'steel',
          style: 'solid',
        })
      );
    }
    for (let ix = 0; ix < 2; ix++) {
      for (let iy = 0; iy < 2; iy++) {
        for (let z = 4; z < 6; z++) {
          out.push(
            makeBlock({
              buildingId: bId,
              gx: x0 + ix,
              gy: y0 + iy,
              gz: z,
              x: x0 + ix - 0.5,
              y: y0 + iy - 0.5,
              z: z * 0.94,
              w: 0.92,
              d: 0.92,
              h: 0.94,
              material: z === 5 ? 'steel' : 'concrete',
              style: 'solid',
              rooftop: z === 5,
            })
          );
        }
      }
    }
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

export function generateCity(seed, presetId = 'metropolis', opts = {}) {
  const includeTaipei101 = opts.taipei101 !== false;
  nextBlockId = 1;
  nextBuildingId = 1;
  const rand = mulberry32(seed);

  const buildings = new Map();
  const buildingList = [];
  const sectors = new Map();
  const roads = [];
  const parks = [];
  const cars = [];
  const boats = [];
  const rivers = [];

  // Huge 360x360 boulevard-to-country-road grid centered on exact [-6..+6] grand plaza (index 9, 9)!
  // Dense 14-unit downtown/town grid opening into spacious 24-26 unit suburban & countryside blocks!
  const aveX = [-162, -136, -110, -86, -62, -48, -34, -20, -6, 6, 20, 34, 48, 62, 86, 110, 136, 162];
  const aveY = [-162, -136, -110, -86, -62, -48, -34, -20, -6, 6, 20, 34, 48, 62, 86, 110, 136, 162];

  // 3 Grand Scenic Rivers slicing past downtown, across the suburbs, and out through the countryside!
  if (presetId === 'riverfront') {
    rivers.push({ enabled: true, axis: 'y', pos: 20, width: 6.4 });
    rivers.push({ enabled: true, axis: 'x', pos: -48, width: 5.4 });
    rivers.push({ enabled: true, axis: 'y', pos: -110, width: 6.8 });
  } else if (presetId === 'megablocks') {
    rivers.push({ enabled: true, axis: 'x', pos: 34, width: 6.0 });
    rivers.push({ enabled: true, axis: 'y', pos: -48, width: 5.4 });
    rivers.push({ enabled: true, axis: 'x', pos: -110, width: 6.6 });
  } else if (presetId === 'citadel') {
    rivers.push({ enabled: true, axis: 'y', pos: 34, width: 5.8 });
    rivers.push({ enabled: true, axis: 'x', pos: -48, width: 5.2 });
    rivers.push({ enabled: true, axis: 'y', pos: 110, width: 6.8 });
  } else {
    const primaryAxis = rand() > 0.5 ? 'y' : 'x';
    const secondaryAxis = primaryAxis === 'y' ? 'x' : 'y';
    rivers.push({ enabled: true, axis: primaryAxis, pos: 34, width: 6.2 });
    rivers.push({ enabled: true, axis: secondaryAxis, pos: -48, width: 5.2 });
    rivers.push({ enabled: true, axis: primaryAxis, pos: -110, width: 6.8 });
  }

  const river = rivers[0] || { enabled: false, axis: 'y', pos: 34, width: 6.0 };

  const collidesRiver = (axis, pos, margin) => {
    for (const rv of rivers) {
      if (rv.axis === axis && Math.abs(pos - rv.pos) < rv.width * 0.5 + margin) return true;
    }
    return false;
  };

  for (const rx of aveX) {
    if (collidesRiver('x', rx, 1.4)) continue;
    const abs = Math.abs(rx);
    roads.push({ axis: 'x', pos: rx, width: abs >= 110 ? 2.0 : abs >= 62 ? 2.4 : 3.0 });
  }
  for (const ry of aveY) {
    if (collidesRiver('y', ry, 1.4)) continue;
    const abs = Math.abs(ry);
    roads.push({ axis: 'y', pos: ry, width: abs >= 110 ? 2.0 : abs >= 62 ? 2.4 : 3.0 });
  }

  function isClearCell(x, y) {
    if (x < -WORLD_HALF + 2 || x > WORLD_HALF - 2 || y < -WORLD_HALF + 2 || y > WORLD_HALF - 2) {
      return false;
    }
    for (const r of roads) {
      const coord = r.axis === 'x' ? x : y;
      if (Math.abs(coord - r.pos) < r.width * 0.5 + 0.7) return false;
    }
    for (const rv of rivers) {
      const coord = rv.axis === 'x' ? x : y;
      if (Math.abs(coord - rv.pos) < rv.width * 0.5 + 1.0) return false;
    }
    return true;
  }

  let totalBlocks = 0;
  let totalValue = 0;

  function registerProxyBuilding(name, blueprint, tiers, estCount, estVal, extra = null) {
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
      isMegaTower: !!(extra && extra.isMegaTower),
      isSuspension: !!(extra && extra.isSuspension),
      volatile: (extra && extra.volatile) || null,
      zone: (extra && extra.zone) || 'downtown',
      swayX: 0,
      swayY: 0,
      swayVelX: 0,
      swayVelY: 0,
      dirty: false,
      lastImpact: null,
      _visitStamp: 0,
    };
    buildings.set(id, bldg);
    buildingList.push(bldg);

    // Index into 32x32 spatial sector grid for O(visible) rendering & shadows!
    const sx0 = Math.floor(bounds.minX / SECTOR_SIZE);
    const sx1 = Math.floor(bounds.maxX / SECTOR_SIZE);
    const sy0 = Math.floor(bounds.minY / SECTOR_SIZE);
    const sy1 = Math.floor(bounds.maxY / SECTOR_SIZE);
    for (let sx = sx0; sx <= sx1; sx++) {
      const rowBase = (sx + 32) << 6;
      for (let sy = sy0; sy <= sy1; sy++) {
        const key = rowBase | ((sy + 32) & 63);
        let bucket = sectors.get(key);
        if (!bucket) {
          bucket = [];
          sectors.set(key, bucket);
        }
        bucket.push(bldg);
      }
    }

    totalBlocks += estCount;
    totalValue += estVal;
    return bldg;
  }

  // Iconic Super-Strong 41-Story Taipei 101 Mega-Tower dead-center at (0, 0)!
  function addTaipei101(cx, cy) {
    const swayPhase = rand() * Math.PI * 2;
    const tiers = [];

    // Monumental stepped podium base
    tiers.push({
      x0: cx - 3.5, x1: cx + 3.5, y0: cy - 3.5, y1: cy + 3.5,
      z0: 0, z1: 3 * 0.94, floors: 3, isLobbyBase: false, material: 'steel', style: 'vertical',
    });
    tiers.push({
      x0: cx - 2.5, x1: cx + 2.5, y0: cy - 2.5, y1: cy + 2.5,
      z0: 3 * 0.94, z1: 5 * 0.94, floors: 2, isLobbyBase: false, material: 'jade', style: 'windows',
    });

    // 8 Signature Stacked Pagoda / Bamboo-Box Segments (waist + cantilevered pagoda eaves!)
    for (let seg = 0; seg < 8; seg++) {
      const zStart = (5 + seg * 3) * 0.94;
      const zWaistEnd = (5 + seg * 3 + 2) * 0.94;
      const zEaveEnd = (5 + seg * 3 + 3) * 0.94;
      tiers.push({
        x0: cx - 2.38, x1: cx + 2.38, y0: cy - 2.38, y1: cy + 2.38,
        z0: zStart, z1: zWaistEnd, floors: 2, material: 'jade', style: 'windows',
      });
      tiers.push({
        x0: cx - 2.66, x1: cx + 2.66, y0: cy - 2.66, y1: cy + 2.66,
        z0: zWaistEnd, z1: zEaveEnd, floors: 1, material: 'jade', style: 'solid',
      });
    }

    // Stepped Observatory Crown (gz = 29..32)
    tiers.push({
      x0: cx - 1.48, x1: cx + 1.48, y0: cy - 1.48, y1: cy + 1.48,
      z0: 29 * 0.94, z1: 32 * 0.94, floors: 3, material: 'jade', style: 'windows',
    });
    tiers.push({
      x0: cx - 1.48, x1: cx + 1.48, y0: cy - 1.48, y1: cy + 1.48,
      z0: 32 * 0.94, z1: 33 * 0.94, floors: 1, material: 'steel', style: 'solid',
    });

    // Tapered Pinnacle & Needle Spire (gz = 33..40)
    const spireWidths = [1.35, 1.1, 0.86, 0.62, 0.44, 0.3, 0.2, 0.14];
    for (let s = 0; s < spireWidths.length; s++) {
      const hs = spireWidths[s] * 0.5;
      const z0 = (33 + s) * 0.94;
      tiers.push({
        x0: cx - hs, x1: cx + hs, y0: cy - hs, y1: cy + hs,
        z0, z1: z0 + 0.96, floors: 1, material: 'steel', style: s < 2 ? 'solid' : 'spire',
      });
    }

    const estCount = 610;
    const estVal = estCount * MATERIALS.jade.value;
    registerProxyBuilding(
      'Taipei 101',
      { kind: 'taipei101', cx, cy, swayPhase },
      tiers,
      estCount,
      estVal,
      { isMegaTower: true, zone: 'downtown' }
    );
  }

  // Build crisp proxy tiers for a tower (1-4 boxes matching its exact voxel silhouette!)
  function addTower(x0, y0, w, d, floors, material, style, setback = true, zone = 'downtown') {
    const swayPhase = rand() * Math.PI * 2;
    const spireSteps = floors >= 11 && rand() > 0.28 ? (floors >= 17 ? 3 : 2) : 0;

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
          x0: cx - hs, x1: cx + hs, y0: cy - hs, y1: cy + hs,
          z0, z1: z0 + h, floors: 1, material: 'steel', style: s === 0 ? 'solid' : 'spire',
        });
      }
    }

    const { count, val } = estimateTowerStats(w, d, floors, material, setback, spireSteps);
    registerProxyBuilding(
      floors >= 15 ? 'Supertall' : zone === 'town' ? 'Town Block' : 'Tower',
      { kind: 'tower', x0, y0, w, d, floors, material, style, setback, swayPhase, spireSteps },
      tiers,
      count,
      val,
      { zone }
    );
  }

  // Minimalist suburban cottage / home (2 proxy tiers: crisp wall volume + stepped architectural roof)
  function addSuburbanHouse(x0, y0, w, d, stories, wallMat, roofMat) {
    const swayPhase = rand() * Math.PI * 2;
    const hBody = stories * 0.94;
    const tiers = [
      {
        x0: x0 - 0.5, x1: x0 + w - 0.5,
        y0: y0 - 0.5, y1: y0 + d - 0.5,
        z0: 0, z1: hBody, floors: stories, material: wallMat, style: 'windows',
      },
      {
        x0: x0 - 0.36, x1: x0 + w - 0.64,
        y0: y0 - 0.36, y1: y0 + d - 0.64,
        z0: hBody, z1: hBody + 0.52, floors: 1, material: roofMat, style: 'solid',
      },
    ];
    const estCount = w * d * (stories + 1);
    const estVal = estCount * (MATERIALS[wallMat]?.value || 320000);
    registerProxyBuilding(
      'Suburban Home',
      { kind: 'house', x0, y0, w, d, stories, wallMat, roofMat, swayPhase },
      tiers,
      estCount,
      estVal,
      { zone: 'suburb' }
    );
  }

  function addTree(x, y) {
    const tTiers = [
      { x0: x - 0.12, x1: x + 0.12, y0: y - 0.12, y1: y + 0.12, z0: 0, z1: 0.58, floors: 1, material: 'plaster', style: 'solid' },
      { x0: x - 0.42, x1: x + 0.42, y0: y - 0.42, y1: y + 0.42, z0: 0.58, z1: 1.42, floors: 1, material: 'foliage', style: 'tree' },
    ];
    registerProxyBuilding('Tree', { kind: 'tree', x, y }, tTiers, 2, 40000, { zone: 'suburb' });
  }

  // Grand Skybridge Citadel landmark
  function addSkybridgeLandmark(minX, minY, pw, pd) {
    const h1 = 17 + Math.floor(rand() * 4);
    const swayPhase = rand() * Math.PI * 2;
    const spanW = Math.min(7, pw);
    const ox = minX + Math.floor((pw - spanW) * 0.5);
    const t1x = ox;
    const t2x = ox + spanW - 2;
    const ty = minY + Math.floor((pd - 3) * 0.5);
    const td = Math.min(3, pd);
    const bridges = [Math.floor(h1 * 0.46), Math.floor(h1 * 0.74)];

    const tiers = [
      { x0: t1x - 0.5, x1: t1x + 1.5, y0: ty - 0.5, y1: ty + td - 0.5, z0: 0, z1: h1 * 0.94, floors: h1, isLobbyBase: true, material: 'glass', style: 'windows' },
      { x0: t2x - 0.5, x1: t2x + 1.5, y0: ty - 0.5, y1: ty + td - 0.5, z0: 0, z1: h1 * 0.94, floors: h1, isLobbyBase: true, material: 'glass', style: 'windows' },
    ];
    for (const bz of bridges) {
      tiers.push({
        x0: t1x + 1.5, x1: t2x - 0.5,
        y0: ty - 0.5, y1: ty + Math.min(2, td) - 0.5,
        z0: bz * 0.94, z1: (bz + 1) * 0.94, floors: 1, material: 'glass', style: 'windows',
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
      estVal,
      { zone: 'downtown' }
    );
  }

  // Architectural Sports Stadium landmark (stepped hollow arena ring + 4 corner floodlights)
  function addStadium(minX, minY, pw, pd) {
    const sw = Math.min(8, pw);
    const sd = Math.min(8, pd);
    const x0 = minX + Math.floor((pw - sw) * 0.5);
    const y0 = minY + Math.floor((pd - sd) * 0.5);
    parks.push({ minX: x0 + 0.6, maxX: x0 + sw - 1.6, minY: y0 + 0.6, maxY: y0 + sd - 1.6 });

    const tiers = [
      // 4 outer stepped stadium walls enclosing the recessed pitch
      { x0: x0 - 0.5, x1: x0 + sw - 0.5, y0: y0 - 0.5, y1: y0 + 1.5, z0: 0, z1: 3.76, floors: 4, material: 'concrete', style: 'windows' },
      { x0: x0 - 0.5, x1: x0 + sw - 0.5, y0: y0 + sd - 2.5, y1: y0 + sd - 0.5, z0: 0, z1: 3.76, floors: 4, material: 'concrete', style: 'windows' },
      { x0: x0 - 0.5, x1: x0 + 1.5, y0: y0 + 1.5, y1: y0 + sd - 2.5, z0: 0, z1: 3.76, floors: 4, material: 'plaster', style: 'windows' },
      { x0: x0 + sw - 2.5, x1: x0 + sw - 0.5, y0: y0 + 1.5, y1: y0 + sd - 2.5, z0: 0, z1: 3.76, floors: 4, material: 'plaster', style: 'windows' },
      // Steel roof collar
      { x0: x0 - 0.4, x1: x0 + sw - 0.6, y0: y0 - 0.4, y1: y0 + 0.6, z0: 3.76, z1: 4.18, floors: 1, material: 'steel', style: 'solid' },
      { x0: x0 - 0.4, x1: x0 + sw - 0.6, y0: y0 + sd - 1.6, y1: y0 + sd - 0.6, z0: 3.76, z1: 4.18, floors: 1, material: 'steel', style: 'solid' },
    ];
    for (const [fx, fy] of [
      [x0 + 1, y0],
      [x0 + sw - 2, y0],
      [x0 + 1, y0 + sd - 1],
      [x0 + sw - 2, y0 + sd - 1],
    ]) {
      tiers.push({ x0: fx - 0.2, x1: fx + 0.2, y0: fy - 0.2, y1: fy + 0.2, z0: 3.76, z1: 5.64, floors: 2, material: 'steel', style: 'spire' });
    }
    const estCount = (sw * 2 + sd * 2 - 4) * 5;
    registerProxyBuilding(
      'Grand Stadium',
      { kind: 'stadium', x0, y0, w: sw, d: sd },
      tiers,
      estCount,
      estCount * MATERIALS.concrete.value,
      { zone: 'downtown' }
    );
  }

  // Explosive Chain-Reaction Fuel Depot / Gas Station (crisp vermilion-capped tanks!)
  function addFuelDepot(x0, y0, tanks = 2, zone = 'downtown') {
    const tiers = [];
    for (let t = 0; t < tanks; t++) {
      const tx = x0 + t * 2;
      tiers.push(
        { x0: tx - 0.46, x1: tx + 0.46, y0: y0 - 0.46, y1: y0 + 0.46, z0: 0, z1: 0.94, floors: 1, material: 'concrete', style: 'solid' },
        { x0: tx - 0.43, x1: tx + 0.43, y0: y0 - 0.43, y1: y0 + 0.43, z0: 0.94, z1: 1.82, floors: 1, material: 'fuel', style: 'solid' }
      );
    }
    registerProxyBuilding(
      'Fuel Depot',
      { kind: 'fuel', x0, y0, tanks },
      tiers,
      tanks * 2,
      tanks * 2 * MATERIALS.fuel.value,
      { zone, volatile: 'fuel' }
    );
  }

  // Explosive Chain-Reaction Power Substation (steel transformer base + cyan ceramic insulator coils!)
  function addSubstation(x0, y0, zone = 'town') {
    const tiers = [
      { x0: x0 - 0.48, x1: x0 + 1.48, y0: y0 - 0.48, y1: y0 + 1.48, z0: 0, z1: 0.94, floors: 1, material: 'steel', style: 'solid' },
      { x0: x0 - 0.28, x1: x0 + 0.28, y0: y0 - 0.28, y1: y0 + 0.28, z0: 0.94, z1: 1.84, floors: 1, material: 'power', style: 'solid' },
      { x0: x0 + 0.72, x1: x0 + 1.28, y0: y0 - 0.28, y1: y0 + 0.28, z0: 0.94, z1: 1.84, floors: 1, material: 'power', style: 'solid' },
      { x0: x0 - 0.28, x1: x0 + 0.28, y0: y0 + 0.72, y1: y0 + 1.28, z0: 0.94, z1: 1.84, floors: 1, material: 'power', style: 'solid' },
      { x0: x0 + 0.72, x1: x0 + 1.28, y0: y0 + 0.72, y1: y0 + 1.28, z0: 0.94, z1: 1.84, floors: 1, material: 'power', style: 'solid' },
    ];
    registerProxyBuilding(
      'Power Substation',
      { kind: 'substation', x0, y0 },
      tiers,
      8,
      8 * MATERIALS.power.value,
      { zone, volatile: 'power' }
    );
  }

  // Elevated Architectural Water Tower (distinctive silhouette in suburbs & countryside!)
  function addWaterTower(x0, y0, zone = 'suburb') {
    const tiers = [
      { x0: x0 - 0.24, x1: x0 + 0.24, y0: y0 - 0.24, y1: y0 + 0.24, z0: 0, z1: 3.76, floors: 4, material: 'steel', style: 'solid' },
      { x0: x0 - 0.96, x1: x0 + 0.96, y0: y0 - 0.96, y1: y0 + 0.96, z0: 3.76, z1: 5.64, floors: 2, material: 'concrete', style: 'solid' },
    ];
    registerProxyBuilding(
      'Water Tower',
      { kind: 'watertower', x0, y0 },
      tiers,
      12,
      12 * MATERIALS.steel.value,
      { zone }
    );
  }

  // Multi-pier bridges across EVERY river crossing + Grand Suspension Bridge near downtown!
  let suspensionBuilt = false;
  for (const rv of rivers) {
    for (const r of roads) {
      if (r.axis === rv.axis) continue;
      // Skip placing a bridge right inside an intersection of two rivers
      let inOtherRiver = false;
      for (const other of rivers) {
        if (other === rv) continue;
        if (other.axis === r.axis && Math.abs(r.pos - other.pos) < other.width * 0.5 + 1.5) inOtherRiver = true;
      }
      if (inOtherRiver) continue;

      const spanHalf = Math.ceil(rv.width * 0.5) + 1;
      const isMainCrossing = !suspensionBuilt && rv === rivers[0] && Math.abs(r.pos) <= 10;

      if (isMainCrossing) {
        suspensionBuilt = true;
        const pylonOff = Math.max(2, spanHalf - 1);
        const pylonH = 9 * 0.94;
        const tiers = [];
        for (const pSide of [-pylonOff, pylonOff]) {
          for (const lateral of [-1, 1]) {
            const px = rv.axis === 'x' ? rv.pos + pSide : r.pos + lateral;
            const py = rv.axis === 'x' ? r.pos + lateral : rv.pos + pSide;
            tiers.push({
              x0: px - 0.36, x1: px + 0.36, y0: py - 0.36, y1: py + 0.36,
              z0: 0, z1: pylonH, floors: 9, material: 'steel', style: 'solid',
            });
          }
          const cx = rv.axis === 'x' ? rv.pos + pSide : r.pos;
          const cy = rv.axis === 'x' ? r.pos : rv.pos + pSide;
          tiers.push({
            x0: cx - (rv.axis === 'x' ? 0.36 : 1.0),
            x1: cx + (rv.axis === 'x' ? 0.36 : 1.0),
            y0: cy - (rv.axis === 'x' ? 1.0 : 0.36),
            y1: cy + (rv.axis === 'x' ? 1.0 : 0.36),
            z0: pylonH - 1.88, z1: pylonH - 1.04, floors: 1, material: 'steel', style: 'solid',
          });
        }
        const dx0 = rv.axis === 'x' ? rv.pos - spanHalf - 0.5 : r.pos - 1.0;
        const dx1 = rv.axis === 'x' ? rv.pos + spanHalf + 0.5 : r.pos + 1.0;
        const dy0 = rv.axis === 'x' ? r.pos - 1.0 : rv.pos - spanHalf - 0.5;
        const dy1 = rv.axis === 'x' ? r.pos + 1.0 : rv.pos + spanHalf + 0.5;
        tiers.push({ x0: dx0, x1: dx1, y0: dy0, y1: dy1, z0: 0.94, z1: 1.32, floors: 1, material: 'bridge', style: 'deck' });

        const estCount = (spanHalf * 2 + 1) * 2 + 38;
        registerProxyBuilding(
          'Grand Suspension Bridge',
          { kind: 'suspension', riverAxis: rv.axis, riverPos: rv.pos, roadPos: r.pos, spanHalf, pylonOff, pylonH },
          tiers,
          estCount,
          estCount * MATERIALS.steel.value,
          { zone: 'downtown', isSuspension: true }
        );
        continue;
      }

      const tiers = [];
      for (const pierI of [-spanHalf, 0, spanHalf]) {
        const px = rv.axis === 'x' ? rv.pos + pierI : r.pos;
        const py = rv.axis === 'x' ? r.pos : rv.pos + pierI;
        tiers.push({
          x0: px - (rv.axis === 'x' ? 0.45 : 0.95),
          x1: px + (rv.axis === 'x' ? 0.45 : 0.95),
          y0: py - (rv.axis === 'x' ? 0.95 : 0.45),
          y1: py + (rv.axis === 'x' ? 0.95 : 0.45),
          z0: 0, z1: 0.94, floors: 1, material: 'steel', style: 'solid',
        });
      }
      const dx0 = rv.axis === 'x' ? rv.pos - spanHalf - 0.5 : r.pos - 1.0;
      const dx1 = rv.axis === 'x' ? rv.pos + spanHalf + 0.5 : r.pos + 1.0;
      const dy0 = rv.axis === 'x' ? r.pos - 1.0 : rv.pos - spanHalf - 0.5;
      const dy1 = rv.axis === 'x' ? r.pos + 1.0 : rv.pos + spanHalf + 0.5;
      tiers.push({ x0: dx0, x1: dx1, y0: dy0, y1: dy1, z0: 0.94, z1: 1.3, floors: 1, material: 'bridge', style: 'deck' });

      const estCount = (spanHalf * 2 + 1) * 2 + 6;
      registerProxyBuilding(
        'Bridge',
        { kind: 'bridge', riverAxis: rv.axis, riverPos: rv.pos, roadPos: r.pos, spanHalf },
        tiers,
        estCount,
        estCount * MATERIALS.bridge.value,
        { zone: 'town' }
      );
    }
  }

  // Radial Procedural World Parcels across the HUGE 360x360 Scape:
  // Center (0,0) -> Taipei 101 | <56 -> EXPANDED Downtown Megalopolis | 56..92 -> Town | 92..136 -> Suburbs | 136..180 -> Vast Countryside + Outliers!
  const xBounds = [-WORLD_HALF + 2, ...aveX, WORLD_HALF - 2];
  const yBounds = [-WORLD_HALF + 2, ...aveY, WORLD_HALF - 2];
  let skybridgesBuilt = 0;
  let stadiumBuilt = false;

  for (let xi = 0; xi < xBounds.length - 1; xi++) {
    for (let yi = 0; yi < yBounds.length - 1; yi++) {
      const isCenterPlaza = xi === 9 && yi === 9; // Exact [-6..+6, -6..+6] dead center!
      const setback = isCenterPlaza ? 2.4 : 2.3;
      const minX = Math.ceil(xBounds[xi] + (xi === 0 ? 1.5 : setback));
      const maxX = Math.floor(xBounds[xi + 1] - (xi === xBounds.length - 2 ? 1.5 : setback));
      const minY = Math.ceil(yBounds[yi] + (yi === 0 ? 1.5 : setback));
      const maxY = Math.floor(yBounds[yi + 1] - (yi === yBounds.length - 2 ? 1.5 : setback));

      const pw = maxX - minX + 1;
      const pd = maxY - minY + 1;
      if (pw < 3 || pd < 3) continue;

      let blocked = false;
      for (let x = minX; x <= maxX && !blocked; x += 3) {
        for (let y = minY; y <= maxY; y += 3) {
          if (!isClearCell(x, y)) {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked && (!isClearCell(minX, minY) || !isClearCell(maxX, maxY) || !isClearCell(minX, maxY) || !isClearCell(maxX, minY))) {
        blocked = true;
      }
      if (blocked) continue;

      const centerX = (minX + maxX) * 0.5;
      const centerY = (minY + maxY) * 0.5;
      const distCenter = Math.hypot(centerX, centerY);

      // 1. Dead-Center Grand Plaza: Toggleable Taipei 101 Mega-Tower OR Skybridge Citadel!
      if (isCenterPlaza) {
        if (includeTaipei101) {
          addTaipei101(0, 0);
        } else {
          skybridgesBuilt++;
          addSkybridgeLandmark(minX, minY, pw, pd);
        }
        continue;
      }

      // 2. Twin Skybridge Citadels flanking Downtown!
      if (skybridgesBuilt < 2 && ((xi === 8 && yi === 9) || (xi === 11 && yi === 8) || (xi === 7 && yi === 10)) && pw >= 7 && pd >= 5) {
        skybridgesBuilt++;
        addSkybridgeLandmark(minX, minY, pw, pd);
        continue;
      }

      // 3. Architectural Sports Stadium Landmark in outer downtown belt!
      if (!stadiumBuilt && distCenter >= 30 && distCenter <= 54 && pw >= 8 && pd >= 8) {
        stadiumBuilt = true;
        addStadium(minX, minY, pw, pd);
        continue;
      }

      // 4. Scenic Civic Parks & Wooded Reserves
      const isDowntownPark = (xi === 9 && yi === 8) || (xi === 10 && yi === 10 && rand() < 0.35);
      const isTownPark = distCenter >= 56 && distCenter < 92 && rand() < 0.14;
      const isSuburbWoods = distCenter >= 92 && distCenter < 136 && rand() < 0.18;

      if (isDowntownPark || isTownPark || isSuburbWoods) {
        parks.push({ minX: minX - 0.7, maxX: maxX + 0.7, minY: minY - 0.7, maxY: maxY + 0.7 });
        const obX = Math.round(centerX);
        const obY = Math.round(centerY);
        if (!isSuburbWoods) {
          const obTiers = [];
          for (let z = 0; z < 5; z++) {
            const hs = (0.78 - z * 0.11) * 0.5;
            obTiers.push({ x0: obX - hs, x1: obX + hs, y0: obY - hs, y1: obY + hs, z0: z * 0.88, z1: (z + 1) * 0.88, floors: 1, material: 'concrete', style: 'solid' });
          }
          registerProxyBuilding('Monument', { kind: 'monument', obX, obY }, obTiers, 5, 5 * MATERIALS.concrete.value, { zone: 'town' });
        }

        const treeStep = isSuburbWoods ? 5 : 4;
        for (let x = minX + 1; x <= maxX - 1; x += treeStep) {
          for (let y = minY + 1; y <= maxY - 1; y += treeStep) {
            if (!isSuburbWoods && Math.abs(x - obX) <= 1 && Math.abs(y - obY) <= 1) continue;
            if (rand() > 0.44) addTree(x, y);
          }
        }
        continue;
      }

      // ZONE 1: EXPANDED BIG DOWNTOWN CITY CORE (dist < 56) — 2.4x larger dense architectural skyline + volatile chain-reaction props!
      if (distCenter < 56) {
        const bw = Math.min(pw, 3 + Math.floor(rand() * 3)); // 3..5
        const bd = Math.min(pd, 3 + Math.floor(rand() * 3));
        const ox = minX + Math.floor((pw - bw) * 0.5);
        const oy = minY + Math.floor((pd - bd) * 0.5);
        const coreBonus = Math.max(0, 32 - distCenter * 0.42);
        const floors = clampFloors(Math.round(8 + coreBonus * 0.58 + rand() * 6), 7, presetId === 'megablocks' ? 20 : 26);
        const mat = rand() > 0.34 ? 'glass' : rand() > 0.45 ? 'steel' : 'concrete';
        addTower(ox, oy, bw, bd, floors, mat, rand() > 0.42 ? 'windows' : 'vertical', true, 'downtown');

        // Tuck occasional explosive Fuel Depots or Power Substations on spacious downtown parcel corners!
        if (pw >= bw + 4 && rand() < 0.2) {
          const px = ox >= minX + 3 ? minX + 1 : maxX - 2;
          const py = Math.round(centerY);
          if (rand() < 0.58) addFuelDepot(px, py, 2, 'downtown');
          else addSubstation(px, py - 1, 'downtown');
        }
        continue;
      }

      // ZONE 2: MID-RISE TOWN RING (56 <= dist < 92) — Commercial blocks, apartments, occasional tall regional towers & depots!
      if (distCenter < 92) {
        const townMats = ['plaster', 'concrete', 'accent', 'glass'];
        const pickTownMat = () => townMats[Math.floor(rand() * townMats.length)];
        const roll = rand();

        if (roll < 0.14) {
          // Occasional regional office tower / hotel rising out of the town belt!
          const bw = Math.min(pw, 3 + Math.floor(rand() * 2));
          const bd = Math.min(pd, 3 + Math.floor(rand() * 2));
          const ox = minX + Math.floor((pw - bw) * 0.5);
          const oy = minY + Math.floor((pd - bd) * 0.5);
          const floors = clampFloors(Math.round(10 + rand() * 5), 10, 15);
          addTower(ox, oy, bw, bd, floors, rand() > 0.4 ? 'glass' : 'steel', 'windows', true, 'town');
        } else if (roll < 0.24) {
          // Industrial energy block: Fuel Depot + Power Substation + warehouse!
          addFuelDepot(minX + 1, minY + 1, Math.min(3, Math.floor(pw / 3)), 'town');
          if (pd >= 6) addSubstation(maxX - 2, maxY - 2, 'town');
          if (pw >= 8) addTower(Math.round(centerX) - 1, minY + 3, 3, 2, 3, 'steel', 'solid', false, 'town');
        } else if (roll < 0.56) {
          const bw = Math.min(pw, 3 + Math.floor(rand() * 3));
          const bd = Math.min(pd, 3 + Math.floor(rand() * 3));
          const ox = minX + Math.floor((pw - bw) * 0.5);
          const oy = minY + Math.floor((pd - bd) * 0.5);
          const floors = clampFloors(Math.round(5 + (92 - distCenter) * 0.15 + rand() * 4), 4, 11);
          addTower(ox, oy, bw, bd, floors, pickTownMat(), rand() > 0.5 ? 'windows' : 'solid', floors >= 9, 'town');
        } else if (pw >= 8) {
          const w1 = 3, w2 = 3;
          const d1 = Math.min(4, pd);
          const d2 = Math.min(3, pd);
          const f1 = clampFloors(Math.round(4 + (92 - distCenter) * 0.12 + rand() * 3), 3, 9);
          const f2 = clampFloors(Math.round(3 + (92 - distCenter) * 0.1 + rand() * 3), 3, 8);
          addTower(minX, minY + Math.floor((pd - d1) * 0.5), w1, d1, f1, pickTownMat(), 'windows', false, 'town');
          addTower(maxX - w2 + 1, minY + Math.floor((pd - d2) * 0.5), w2, d2, f2, pickTownMat(), 'windows', false, 'town');
        } else {
          const bw = Math.min(4, pw);
          const bd = Math.min(3, pd);
          const floors = clampFloors(Math.round(4 + rand() * 4), 3, 8);
          addTower(minX + Math.floor((pw - bw) * 0.5), minY + Math.floor((pd - bd) * 0.5), bw, bd, floors, pickTownMat(), 'windows', false, 'town');
        }
        continue;
      }

      const wallMats = ['plaster', 'concrete', 'plaster', 'accent'];
      const roofMats = ['accent', 'steel', 'concrete'];

      // ZONE 3: SPRAWLING LEAFY SUBURBS (92 <= dist < 136) — Homes, yards + occasional suburban mid-rise towers, gas stations & water towers!
      if (distCenter < 136) {
        parks.push({ minX: minX - 0.6, maxX: maxX + 0.6, minY: minY - 0.6, maxY: maxY + 0.6 });

        const subSpecial = rand();
        if (subSpecial < 0.14 && pw >= 8 && pd >= 8) {
          // Occasional suburban office plaza / apartment mid-rise + corner fuel station!
          const bw = 3 + Math.floor(rand() * 2);
          const bd = 3 + Math.floor(rand() * 2);
          addTower(Math.round(centerX) - 1, Math.round(centerY) - 1, bw, bd, 6 + Math.floor(rand() * 5), rand() > 0.5 ? 'glass' : 'concrete', 'windows', true, 'suburb');
          if (rand() < 0.55) addFuelDepot(minX + 1, minY + 1, 2, 'suburb');
          else addWaterTower(maxX - 2, minY + 2, 'suburb');
          addTree(minX + 2, maxY - 2);
          continue;
        }
        if (subSpecial < 0.22 && pw >= 6 && pd >= 6) {
          // Suburban water tower or neighborhood power substation + cottages!
          if (rand() < 0.55) addWaterTower(Math.round(centerX), Math.round(centerY), 'suburb');
          else addSubstation(Math.round(centerX) - 1, Math.round(centerY) - 1, 'suburb');
          addSuburbanHouse(minX + 1, minY + 1, 2, 2, 1, 'plaster', 'accent');
          addTree(maxX - 2, maxY - 2);
          continue;
        }

        if (pw >= 14 && pd >= 14) {
          const cols = [minX + 2, Math.round(centerX) - 1, maxX - 3];
          const rows = [minY + 2, maxY - 3];
          for (let ci = 0; ci < cols.length; ci++) {
            for (let ri = 0; ri < rows.length; ri++) {
              if (rand() < 0.74) {
                addSuburbanHouse(
                  cols[ci], rows[ri], 2, 2, rand() > 0.6 ? 2 : 1,
                  wallMats[Math.floor(rand() * wallMats.length)],
                  roofMats[Math.floor(rand() * roofMats.length)]
                );
              } else {
                addTree(cols[ci] + 1, rows[ri] + 1);
              }
            }
          }
          if (rand() > 0.25) addTree(Math.round(centerX) - 2, Math.round(centerY));
          if (rand() > 0.25) addTree(Math.round(centerX) + 2, Math.round(centerY));
        } else if (pw >= 8 && pd >= 7) {
          const slots = [
            [minX + 1, minY + 1],
            [maxX - 2, minY + 1],
            [minX + 1, maxY - 2],
            [maxX - 2, maxY - 2],
          ];
          for (const [hx, hy] of slots) {
            if (rand() < 0.74) {
              addSuburbanHouse(
                hx, hy, 2, 2, rand() > 0.62 ? 2 : 1,
                wallMats[Math.floor(rand() * wallMats.length)],
                roofMats[Math.floor(rand() * roofMats.length)]
              );
            } else {
              addTree(hx + 1, hy + 1);
            }
          }
          if (rand() > 0.35) addTree(Math.round(centerX), Math.round(centerY));
        } else {
          const hw = Math.min(3, Math.max(2, pw - 2));
          const hd = Math.min(2, Math.max(2, pd - 2));
          addSuburbanHouse(
            minX + Math.floor((pw - hw) * 0.5), minY + Math.floor((pd - hd) * 0.5),
            hw, hd, rand() > 0.5 ? 2 : 1,
            wallMats[Math.floor(rand() * wallMats.length)],
            roofMats[Math.floor(rand() * roofMats.length)]
          );
          if (rand() > 0.35) addTree(minX + 1, minY + 1);
        }
        continue;
      }

      // ZONE 4: VAST COUNTRYSIDE & EXURBAN SCAPE (dist >= 136 out to 180) — Meadows, farmsteads + occasional outlier towers, resorts, warehouses & depots!
      parks.push({ minX: minX - 0.8, maxX: maxX + 0.8, minY: minY - 0.8, maxY: maxY + 0.8 });
      const countryRoll = rand();

      if (countryRoll < 0.16 && pw >= 8 && pd >= 8) {
        // Occasional Countryside Outlier: regional glass resort hotel, comms tower, or industrial depot!
        const cx = Math.round(centerX);
        const cy = Math.round(centerY);
        if (rand() < 0.55) {
          addTower(cx - 1, cy - 1, 3, 3, 7 + Math.floor(rand() * 6), rand() > 0.45 ? 'glass' : 'concrete', 'windows', true, 'countryside');
          if (rand() < 0.5) addWaterTower(minX + 2, minY + 2, 'countryside');
        } else {
          addTower(cx - 2, cy - 1, 4, 3, 3 + Math.floor(rand() * 2), 'steel', 'solid', false, 'countryside');
          addFuelDepot(minX + 2, maxY - 2, 2, 'countryside');
          if (rand() < 0.5) addSubstation(maxX - 3, minY + 2, 'countryside');
        }
        addTree(minX + 2, minY + 2);
        addTree(maxX - 2, maxY - 2);
      } else if (countryRoll < 0.52) {
        // Minimalist architectural farmstead: barn + farmhouse + tall grain silo / water tower!
        const fx = minX + 2 + Math.floor(rand() * Math.max(1, pw - 7));
        const fy = minY + 2 + Math.floor(rand() * Math.max(1, pd - 7));
        addSuburbanHouse(fx, fy, 3, 2, 1, 'accent', 'steel');
        if (fx + 4 <= maxX - 1 && rand() > 0.25) {
          addSuburbanHouse(fx + 4, fy, 2, 2, rand() > 0.5 ? 2 : 1, 'plaster', 'concrete');
        }
        if (fy + 4 <= maxY - 1 && rand() > 0.32) {
          if (rand() < 0.6) addTower(fx, fy + 4, 2, 2, 4 + Math.floor(rand() * 4), 'steel', 'solid', false, 'countryside');
          else addWaterTower(fx + 1, fy + 4, 'countryside');
        }
        for (let t = 0; t < 3; t++) {
          const tx = minX + 1 + Math.floor(rand() * Math.max(1, pw - 2));
          const ty = minY + 1 + Math.floor(rand() * Math.max(1, pd - 2));
          if (Math.abs(tx - fx) > 3 || Math.abs(ty - fy) > 3) addTree(tx, ty);
        }
      } else if (countryRoll < 0.78) {
        // Quiet pastoral woodland / orchard meadow + occasional lone cabin or water tower
        if (rand() < 0.35) {
          addSuburbanHouse(Math.round(centerX) - 1, Math.round(centerY) - 1, 2, 2, 1, 'plaster', 'accent');
        }
        const treeCount = 4 + Math.floor(rand() * 4);
        for (let t = 0; t < treeCount; t++) {
          const tx = minX + 2 + Math.floor(rand() * Math.max(1, pw - 4));
          const ty = minY + 2 + Math.floor(rand() * Math.max(1, pd - 4));
          addTree(tx, ty);
        }
      } else {
        // Distant countryside hamlet / village cluster + gas station
        addSuburbanHouse(minX + 2, minY + 2, 2, 2, 1, 'plaster', 'accent');
        if (maxX - 3 > minX + 4) {
          addSuburbanHouse(maxX - 3, maxY - 3, 2, 2, 2, 'concrete', 'steel');
        }
        if (rand() < 0.45 && pw >= 8) {
          addFuelDepot(Math.round(centerX) - 1, minY + 2, 2, 'countryside');
        }
        addTree(Math.round(centerX), Math.round(centerY));
        if (rand() > 0.4) addTree(minX + 2, maxY - 2);
      }
    }
  }

  // Minimalist moving traffic along avenues & country highways (frustum-culled!)
  for (const r of roads) {
    const abs = Math.abs(r.pos);
    const carCount = abs <= 36 ? 5 : abs <= 86 ? 4 : 2;
    for (let i = 0; i < carCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * 0.62;
      const along = -WORLD_HALF + 4 + rand() * (WORLD_HALF * 2 - 8);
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
        speed: 2.3 + rand() * 1.6,
        alive: true,
        launched: false,
        tone: rand() > 0.84 ? 'accent' : 'mono',
      });
    }
  }

  // Minimalist architectural Boats cruising along all 3 scenic rivers across the 360x360 world!
  const boatKinds = ['ferry', 'barge', 'speedboat'];
  for (const rv of rivers) {
    const boatCount = 12;
    for (let i = 0; i < boatCount; i++) {
      const dir = i % 2 === 0 ? 1 : -1;
      const laneOffset = dir * (rv.width * 0.22);
      const along = -WORLD_HALF + 6 + ((i + 0.5) / boatCount) * (WORLD_HALF * 2 - 12) + (rand() - 0.5) * 6;
      const kind = boatKinds[Math.floor(rand() * boatKinds.length)];
      boats.push({
        kind,
        axis: rv.axis,
        riverPos: rv.pos,
        laneOffset,
        dir,
        x: rv.axis === 'x' ? rv.pos + laneOffset : along,
        y: rv.axis === 'x' ? along : rv.pos + laneOffset,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: kind === 'speedboat' ? 3.4 + rand() * 1.3 : kind === 'ferry' ? 1.9 + rand() * 0.7 : 1.15 + rand() * 0.5,
        bobPhase: rand() * Math.PI * 2,
        alive: true,
        launched: false,
        tone: kind === 'speedboat' || rand() > 0.72 ? 'accent' : 'mono',
      });
    }
  }

  return {
    seed,
    presetId,
    includeTaipei101,
    buildings,
    buildingList,
    sectors,
    roads,
    parks,
    river,
    rivers,
    cars,
    boats,
    totalBlocks,
    totalValue,
  };
}
