// Main App Controller — Loop, Rewind Time Mode, Hold-to-Aim, Camera Input & Megacity Lifecycle
import { IsoCamera, clamp } from './math.js';
import { generateCity, CITY_PRESETS, WORLD_HALF } from './city.js';
import { DestructionWorld } from './physics.js';
import { SoundEngine } from './audio.js';
import { WeaponSystem, WEAPONS, WEAPON_CATEGORIES } from './weapons.js';
import { IsoRenderer } from './renderer.js';

const canvas = document.getElementById('sim-canvas');
const camera = new IsoCamera();
const audio = new SoundEngine();
const renderer = new IsoRenderer(canvas);

let presetIndex = 0;
let currentSeed = Math.floor(1000 + Math.random() * 9000);
let includeTaipei101 = true;
let panMode = false;
let activeCategory = 'direct';
let city = null;
let world = null;
let weapons = null;

// Time scale: 1 = normal, 0.25 = slow-mo, 0 = paused
let timeScale = 1.0;
let rewindToggled = false;
let rewindHeldKey = false;
let theme = 'light';

// Input state
const keys = new Set();
let isPanning = false;
let panLastX = 0;
let panLastY = 0;
let activePointers = new Map();
let pinchStartDist = 0;
let pinchStartZoom = 14;
let minimapDragging = false;

// DOM refs
const elPreset = document.getElementById('city-preset');
const elSeed = document.getElementById('city-seed');
const elPercent = document.getElementById('stat-percent');
const elDamage = document.getElementById('stat-damage');
const elProgress = document.getElementById('stat-bar-fill');
const elHint = document.getElementById('weapon-hint');
const elC4Bar = document.getElementById('c4-actions');
const elC4Count = document.getElementById('c4-count');
const elPanBtn = document.getElementById('btn-pan');
const el101Btn = document.getElementById('btn-101');
const elTimeBtn = document.getElementById('btn-time');
const elRewindBtn = document.getElementById('btn-rewind');
const elRewindBadge = document.getElementById('rewind-badge');
const elThemeBtn = document.getElementById('btn-theme');
const elAudioBtn = document.getElementById('btn-audio');
const elTabs = document.getElementById('weapon-tabs');
const elDock = document.getElementById('weapon-dock');
const elMinimap = document.getElementById('minimap-canvas');
const minimapCtx = elMinimap ? elMinimap.getContext('2d') : null;
const elMinimapZone = document.getElementById('minimap-zone');

// Crisp minimalist architectural line-art icons for all 24 weapons
const WEAPON_ICONS = {
  railgun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h16"/><path d="M14 8l6 4-6 4"/><path d="M6 8v8M10 9v6"/></svg>`,
  rockets: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16l9-9 5-1-1 5-9 9-4-4z"/><path d="M9 11l4 4"/><path d="M3 21l3-3"/></svg>`,
  autocannon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h9M3 12h13M3 16h9"/><path d="M17 8l4 4-4 4"/></svg>`,
  wrecking: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="14.5" cy="13.5" r="5.5"/><path d="M4 8l5.5 2.5M3 13l4.5 1M5 17.5l4-1"/></svg>`,
  shockwave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6c3.5 3.2 3.5 8.8 0 12"/><path d="M11 4c4.5 4.2 4.5 11.8 0 16"/><path d="M16 3c5.2 4.8 5.2 13.2 0 18"/></svg>`,
  saw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M6 9l2 3-2 3M12 9l2 3-2 3M18 9l2 3-2 3"/></svg>`,
  boulder: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="12" r="7.5"/><path d="M7.5 8.5c2.5 1.8 8.5 1.8 11 0M7.5 15.5c2.5-1.8 8.5-1.8 11 0"/><path d="M2 19h19"/></svg>`,
  lasergrid: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/></svg>`,
  artillery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  bunker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v8l-3 9-3-9V3z"/><path d="M9 7h6M9 11h6"/></svg>`,
  c4: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="11" rx="1.5"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><circle cx="12" cy="12.5" r="2" fill="currentColor"/></svg>`,
  laser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v14"/><path d="M8 16l4 5 4-5"/><path d="M5 20h14"/></svg>`,
  meteors: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="16" r="4"/><path d="M11 13l9-9M7 11l7-7M13 17l6-6"/></svg>`,
  quake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13h4l2.5-6 3.5 11 3-8 2 3h5"/></svg>`,
  carpet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 12-8-3-8 3 8-12z"/><path d="M9 19v2M12 18v3M15 19v2"/></svg>`,
  vortex: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-22 12 12)"/><ellipse cx="12" cy="12" rx="6.5" ry="2.8" transform="rotate(28 12 12)"/></svg>`,
  nuke: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7 4.5 0 0 1 14 0c0 1.8-2.2 3-5 3.3V19h-4v-5.7C7.2 13 5 11.8 5 10z"/><path d="M6 20h12"/></svg>`,
  tether: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="5" cy="12" r="2.6"/><circle cx="19" cy="12" r="2.6"/><path d="M7.6 12h8.8"/><path d="M10.5 9.5L8 12l2.5 2.5M13.5 9.5L16 12l-2.5 2.5"/></svg>`,
  fault: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l4.5-6.5L7 11l5.5-5L11 3.5 20 4"/><path d="M4 13l3 1M17 11l3 1.5"/></svg>`,
  ice: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M3.3 7l17.4 10M20.7 7L3.3 17"/><path d="M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/></svg>`,
  gravbomb: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="18.5" rx="8" ry="2.6"/><path d="M12 15V4M8.5 7.5L12 4l3.5 3.5"/><path d="M6 12.5L12 15.5l6-3"/></svg>`,
  tornado: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16M6 9h13M8 13h9M10 17h5M11.5 20.5h2"/></svg>`,
  lightning: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L4.5 13h6.5l-1 9L19.5 11H13l0-9z"/></svg>`,
  implosion: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M3 3l5 5M21 3l-5 5M3 21l5-5M21 21l-5-5"/><path d="M8 5v3H5M16 5v3h3M8 19v-3H5M16 19v-3h3"/></svg>`,
};

function setPanMode(next) {
  panMode = !!next;
  canvas.classList.toggle('pan-mode', panMode);
  if (!panMode) canvas.classList.remove('grabbing');
  if (elPanBtn) {
    elPanBtn.classList.toggle('accent', panMode);
    elPanBtn.setAttribute('aria-pressed', panMode ? 'true' : 'false');
  }
  if (panMode && weapons) {
    weapons.aiming = false;
    weapons.faultDraft = [];
    weapons.laser.active = false;
    weapons.saw.active = false;
    weapons.cannon.active = false;
    weapons.hover = null;
    audio.stopLaser();
    elHint.textContent = 'PAN MODE: Left-drag anywhere or use the World Map to explore Town, Rivers & Suburbs (press H or pick a weapon to fire)';
  } else if (weapons) {
    elHint.textContent = weapons.getActiveWeapon().hint;
  }
}

function update101Button() {
  if (!el101Btn) return;
  el101Btn.classList.toggle('accent', includeTaipei101);
  el101Btn.setAttribute('aria-pressed', includeTaipei101 ? 'true' : 'false');
  el101Btn.textContent = includeTaipei101 ? '101 TOWER: ON' : '101 TOWER: OFF';
}

function loadCity(seed, presetIdx) {
  currentSeed = seed;
  presetIndex = presetIdx % CITY_PRESETS.length;
  const preset = CITY_PRESETS[presetIndex];
  stopRewindMode();
  city = generateCity(currentSeed, preset.id, { taipei101: includeTaipei101 });
  world = new DestructionWorld(city, audio);
  if (!weapons) {
    weapons = new WeaponSystem(world, camera, audio);
  } else {
    weapons.reset(world);
  }
  elPreset.textContent = preset.label;
  elSeed.textContent = `#${currentSeed}`;
  update101Button();
  updateHUD(true);
}

function renderDockForCategory(catId) {
  activeCategory = catId;
  if (elTabs) {
    for (const tab of elTabs.querySelectorAll('.weapon-tab')) {
      const active = tab.dataset.category === catId;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    }
  }
  elDock.innerHTML = '';
  const list = WEAPONS.filter((w) => w.category === catId);
  const currentId = weapons ? weapons.activeId : 'railgun';
  for (const w of list) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'weapon-btn';
    btn.dataset.weapon = w.id;
    btn.title = w.key ? `${w.name} (${w.key}) — ${w.hint}` : `${w.name} — ${w.hint}`;
    btn.innerHTML = `
      ${w.key ? `<span class="weapon-key">${w.key}</span>` : ''}
      <span class="weapon-icon">${WEAPON_ICONS[w.id]}</span>
      <span class="weapon-label">${w.name}</span>
    `;
    const active = w.id === currentId;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.addEventListener('click', () => {
      audio.unlock();
      selectWeapon(w.id);
    });
    elDock.appendChild(btn);
  }
}

function buildWeaponDock() {
  if (elTabs) {
    elTabs.innerHTML = '';
    for (const cat of WEAPON_CATEGORIES) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.role = 'tab';
      tab.className = 'weapon-tab';
      tab.dataset.category = cat.id;
      tab.textContent = cat.label;
      tab.addEventListener('click', () => {
        audio.unlock();
        renderDockForCategory(cat.id);
      });
      elTabs.appendChild(tab);
    }
  }
  renderDockForCategory('direct');
  selectWeapon('railgun');
}

function selectWeapon(id) {
  if (panMode) setPanMode(false);
  weapons.setWeapon(id);
  const w = weapons.getActiveWeapon();
  if (w.category && w.category !== activeCategory) {
    renderDockForCategory(w.category);
  }
  elHint.textContent = w.hint;
  for (const btn of elDock.querySelectorAll('.weapon-btn')) {
    const active = btn.dataset.weapon === id;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  }
}

function isRewinding() {
  return (rewindToggled || rewindHeldKey) && world && world.canRewind();
}

function stopRewindMode() {
  rewindToggled = false;
  rewindHeldKey = false;
  if (world) world.rewinding = false;
  audio.stopRewind();
  elRewindBtn.classList.remove('accent');
  elRewindBtn.setAttribute('aria-pressed', 'false');
  elRewindBadge.classList.remove('visible');
}

function formatMoney(v) {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${Math.round(v / 1e6)}M`;
  if (v >= 1e3) return `$${Math.round(v / 1e3)}K`;
  return '$0';
}

function getZoneLabel(wx, wy) {
  if (city && city.rivers) {
    for (const rv of city.rivers) {
      const d = rv.axis === 'x' ? Math.abs(wx - rv.pos) : Math.abs(wy - rv.pos);
      if (d <= rv.width * 0.9) return 'RIVER';
    }
  }
  const dist = Math.hypot(wx, wy);
  if (dist < 56) return 'DOWNTOWN';
  if (dist < 92) return 'TOWN';
  if (dist < 136) return 'SUBURBS';
  return 'COUNTRYSIDE';
}

const minimapBg = document.createElement('canvas');
const minimapBgCtx = minimapBg.getContext('2d');
let minimapCacheKey = '';

function rebuildMinimapCache() {
  if (!elMinimap || !world || !city) return;
  const W = elMinimap.width;
  const H = elMinimap.height;
  if (minimapBg.width !== W || minimapBg.height !== H) {
    minimapBg.width = W;
    minimapBg.height = H;
  }
  const ctx = minimapBgCtx;
  const pad = 6;
  const span = WORLD_HALF * 2;
  const inner = W - pad * 2;
  const scale = inner / span;
  const dark = theme === 'dark';

  const toX = (wx) => pad + (wx + WORLD_HALF) * scale;
  const toY = (wy) => pad + (wy + WORLD_HALF) * scale;

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = dark ? '#14171f' : '#f3f2ec';
  ctx.fillRect(0, 0, W, H);

  // Concentric landscape zones: Countryside meadow -> Suburbs -> Town -> EXPANDED Downtown core
  ctx.fillStyle = dark ? '#16251c' : '#ddeada';
  ctx.fillRect(pad, pad, inner, inner);

  ctx.fillStyle = dark ? '#18241d' : '#e8f0e6';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 136 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = dark ? '#1b1f29' : '#f4f3ed';
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 92 * scale, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = dark ? 'rgba(229,231,235,0.16)' : 'rgba(22,23,26,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(W * 0.5, H * 0.5, 56 * scale, 0, Math.PI * 2);
  ctx.stroke();

  // Parks & lawns
  ctx.fillStyle = dark ? '#1f3326' : '#d2e4ce';
  for (let i = 0; i < city.parks.length; i++) {
    const p = city.parks[i];
    ctx.fillRect(
      toX(p.minX),
      toY(p.minY),
      Math.max(1.2, (p.maxX - p.minX) * scale),
      Math.max(1.2, (p.maxY - p.minY) * scale)
    );
  }

  // 3 Grand Rivers
  ctx.fillStyle = dark ? '#1d3244' : '#b8d3e6';
  for (let i = 0; i < city.rivers.length; i++) {
    const rv = city.rivers[i];
    if (rv.axis === 'x') {
      ctx.fillRect(toX(rv.pos - rv.width * 0.5), pad, Math.max(2.5, rv.width * scale), inner);
    } else {
      ctx.fillRect(pad, toY(rv.pos - rv.width * 0.5), inner, Math.max(2.5, rv.width * scale));
    }
  }

  // Standing buildings (cached cleanly so live ticks cost ~0ms!)
  const bList = city.buildingList;
  for (let i = 0; i < bList.length; i++) {
    const b = bList[i];
    if (b.blueprint && b.blueprint.kind === 'tree') continue;
    let hasAlive = !b.fractured;
    if (!hasAlive) {
      for (let j = 0; j < b.blocks.length; j++) {
        if (b.blocks[j].alive) {
          hasAlive = true;
          break;
        }
      }
    }
    if (!hasAlive) continue;
    const bd = b.bounds;
    const bx = toX(bd.minX);
    const by = toY(bd.minY);
    const bw = Math.max(1.4, (bd.maxX - bd.minX) * scale);
    const bh = Math.max(1.4, (bd.maxY - bd.minY) * scale);
    if (b.isMegaTower) {
      ctx.fillStyle = dark ? '#5eead4' : '#0f766e';
      ctx.fillRect(bx - 1.2, by - 1.2, bw + 2.4, bh + 2.4);
    } else if (b.blueprint && b.blueprint.kind === 'house') {
      ctx.fillStyle = dark ? '#64748b' : '#7b807c';
      ctx.fillRect(bx, by, bw, bh);
    } else {
      ctx.fillStyle = dark ? '#9ca3af' : '#2c2f36';
      ctx.fillRect(bx, by, bw, bh);
    }
  }
}

function renderMinimap() {
  if (!minimapCtx || !world || !city) return;
  const key = `${city.seed}:${city.presetId}:${city.includeTaipei101}:${theme}:${world.destroyedBlocks}`;
  if (key !== minimapCacheKey) {
    minimapCacheKey = key;
    rebuildMinimapCache();
  }

  const ctx = minimapCtx;
  const W = elMinimap.width;
  const H = elMinimap.height;
  const pad = 6;
  const span = WORLD_HALF * 2;
  const inner = W - pad * 2;
  const scale = inner / span;
  const dark = theme === 'dark';

  const toX = (wx) => pad + (wx + WORLD_HALF) * scale;
  const toY = (wy) => pad + (wy + WORLD_HALF) * scale;

  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(minimapBg, 0, 0);

  // Moving boats on all 3 rivers
  ctx.fillStyle = dark ? '#f87171' : '#dc2626';
  for (let i = 0; i < city.boats.length; i++) {
    const bt = city.boats[i];
    if (!bt.alive) continue;
    ctx.fillRect(toX(bt.x) - 0.9, toY(bt.y) - 0.9, 1.8, 1.8);
  }

  // Camera ground viewport quad (rotates live with Q/E!)
  const c0 = camera.screenToPlane(0, 0, 0);
  const c1 = camera.screenToPlane(camera.width, 0, 0);
  const c2 = camera.screenToPlane(camera.width, camera.height, 0);
  const c3 = camera.screenToPlane(0, camera.height, 0);
  ctx.strokeStyle = dark ? '#f87171' : '#ef4444';
  ctx.fillStyle = dark ? 'rgba(248,113,113,0.13)' : 'rgba(239,68,68,0.11)';
  ctx.lineWidth = 1.25;
  ctx.beginPath();
  ctx.moveTo(toX(c0.x), toY(c0.y));
  ctx.lineTo(toX(c1.x), toY(c1.y));
  ctx.lineTo(toX(c2.x), toY(c2.y));
  ctx.lineTo(toX(c3.x), toY(c3.y));
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Camera center crosshair dot
  const cxm = toX(camera.cx);
  const cym = toY(camera.cy);
  ctx.fillStyle = dark ? '#f87171' : '#ef4444';
  ctx.beginPath();
  ctx.arc(cxm, cym, 2.2, 0, Math.PI * 2);
  ctx.fill();

  if (elMinimapZone) {
    elMinimapZone.textContent = getZoneLabel(camera.cx, camera.cy);
  }
}

function panFromMinimapEvent(e) {
  if (!elMinimap) return;
  const rect = elMinimap.getBoundingClientRect();
  const pad = 6;
  const nx = clamp((e.clientX - rect.left - pad) / (rect.width - pad * 2), 0, 1);
  const ny = clamp((e.clientY - rect.top - pad) / (rect.height - pad * 2), 0, 1);
  const wx = (nx - 0.5) * WORLD_HALF * 2;
  const wy = (ny - 0.5) * WORLD_HALF * 2;
  camera.panToWorld(wx, wy, true);
  renderMinimap();
}

const elToast = document.getElementById('collapse-toast');
let displayDamage = 0;
let lastEventId = null;
let lastHudTick = 0;
function updateHUD(force = false) {
  const now = performance.now();
  if (!force && now - lastHudTick < 55) return;
  lastHudTick = now;

  const pct = world.getDestructionPercent();
  elPercent.textContent = `${pct.toFixed(pct > 0 && pct < 1 ? 1 : 0)}%`;
  if (force || Math.abs(world.damageValue - displayDamage) < 1000) {
    displayDamage = world.damageValue;
  } else {
    displayDamage += (world.damageValue - displayDamage) * 0.34;
  }
  elDamage.textContent = formatMoney(displayDamage);
  elProgress.style.width = `${pct.toFixed(1)}%`;

  if (elToast && world.eventBanner) {
    const ev = world.eventBanner;
    const age = now - ev.time;
    if (age < 2400) {
      if (ev.id !== lastEventId) {
        lastEventId = ev.id;
        elToast.textContent = ev.text;
        elToast.classList.toggle('mega', !!ev.accent);
      }
      elToast.classList.add('visible');
    } else {
      elToast.classList.remove('visible');
    }
  } else if (elToast) {
    elToast.classList.remove('visible');
  }

  const c4Count = weapons.c4s.length;
  elC4Bar.classList.toggle('visible', c4Count > 0);
  if (c4Count > 0) {
    elC4Count.textContent = c4Count;
  }

  const rew = isRewinding();
  elRewindBtn.classList.toggle('accent', rew);
  elRewindBtn.setAttribute('aria-pressed', rew ? 'true' : 'false');
  elRewindBadge.classList.toggle('visible', rew);
  if (rew) {
    elRewindBadge.textContent = `◀◀ REWINDING · ${world.getHistorySeconds().toFixed(1)}s`;
  }

  renderMinimap();
}

function setTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = theme;
  renderer.setTheme(theme);
  elThemeBtn.textContent = theme === 'dark' ? 'PAPER' : 'INK';
  renderMinimap();
  try {
    localStorage.setItem('destruction-theme', theme);
  } catch (_) {}
}

function cycleTimeScale() {
  if (rewindToggled) stopRewindMode();
  if (timeScale === 1.0) timeScale = 0.25;
  else if (timeScale === 0.25) timeScale = 0;
  else timeScale = 1.0;

  elTimeBtn.textContent = timeScale === 1.0 ? '1.0×' : timeScale === 0.25 ? '0.25×' : 'PAUSED';
  elTimeBtn.classList.toggle('accent', timeScale !== 1.0);
}

// Button listeners
if (elPanBtn) {
  elPanBtn.addEventListener('click', () => {
    setPanMode(!panMode);
  });
}

if (el101Btn) {
  el101Btn.addEventListener('click', () => {
    audio.unlock();
    includeTaipei101 = !includeTaipei101;
    loadCity(currentSeed, presetIndex);
  });
}

document.getElementById('btn-new').addEventListener('click', () => {
  audio.unlock();
  const nextSeed = Math.floor(1000 + Math.random() * 9000);
  loadCity(nextSeed, presetIndex + 1);
});

document.getElementById('btn-reset').addEventListener('click', () => {
  audio.unlock();
  loadCity(currentSeed, presetIndex);
});

elRewindBtn.addEventListener('click', () => {
  audio.unlock();
  if (rewindToggled) {
    stopRewindMode();
  } else if (world.canRewind()) {
    rewindToggled = true;
    weapons.clearTransient();
    audio.startRewind();
    updateHUD(true);
  }
});

document.getElementById('btn-rot-l').addEventListener('click', () => camera.rotateStep(-1));
document.getElementById('btn-rot-r').addEventListener('click', () => camera.rotateStep(1));
elTimeBtn.addEventListener('click', () => cycleTimeScale());

elThemeBtn.addEventListener('click', () => {
  setTheme(theme === 'light' ? 'dark' : 'light');
});

elAudioBtn.addEventListener('click', () => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  elAudioBtn.textContent = audio.muted ? 'MUTED' : 'SFX';
  elAudioBtn.classList.toggle('muted', audio.muted);
});

document.getElementById('btn-detonate').addEventListener('click', () => {
  audio.unlock();
  stopRewindMode();
  weapons.detonateC4();
});

document.getElementById('btn-c4-clear').addEventListener('click', () => {
  weapons.clearC4();
});

// Minimap & Zoom/Center controls
if (elMinimap) {
  elMinimap.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    elMinimap.setPointerCapture(e.pointerId);
    minimapDragging = true;
    panFromMinimapEvent(e);
  });
  elMinimap.addEventListener('pointermove', (e) => {
    if (!minimapDragging) return;
    e.stopPropagation();
    panFromMinimapEvent(e);
  });
  const endMinimapDrag = () => {
    minimapDragging = false;
  };
  elMinimap.addEventListener('pointerup', endMinimapDrag);
  elMinimap.addEventListener('pointercancel', endMinimapDrag);
}

const elZoomOut = document.getElementById('btn-zoom-out');
const elCenter = document.getElementById('btn-center');
const elZoomIn = document.getElementById('btn-zoom-in');
if (elZoomOut) {
  elZoomOut.addEventListener('click', () => {
    camera.targetZoom = clamp(camera.targetZoom * 0.78, camera.minZoom, camera.maxZoom);
  });
}
if (elCenter) {
  elCenter.addEventListener('click', () => {
    camera.resetView();
  });
}
if (elZoomIn) {
  elZoomIn.addEventListener('click', () => {
    camera.targetZoom = clamp(camera.targetZoom * 1.28, camera.minZoom, camera.maxZoom);
  });
}

// Canvas pointer / touch interaction
function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

let hoverScreenX = null;
let hoverScreenY = null;
let hoverDirty = false;

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  canvas.setPointerCapture(e.pointerId);
  const pt = getCanvasCoords(e);
  hoverScreenX = pt.x;
  hoverScreenY = pt.y;
  activePointers.set(e.pointerId, pt);

  if (activePointers.size === 2) {
    weapons.aiming = false;
    weapons.laser.active = false;
    weapons.saw.active = false;
    weapons.cannon.active = false;
    audio.stopLaser();
    const pts = Array.from(activePointers.values());
    pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    pinchStartZoom = camera.targetZoom;
    panLastX = (pts[0].x + pts[1].x) * 0.5;
    panLastY = (pts[0].y + pts[1].y) * 0.5;
    return;
  }

  if (e.button === 2 || e.button === 1 || e.shiftKey || (e.button === 0 && panMode)) {
    isPanning = true;
    panLastX = pt.x;
    panLastY = pt.y;
    canvas.classList.add('grabbing');
    canvas.style.cursor = 'grabbing';
    return;
  }

  if (e.button === 0) {
    if (rewindToggled) stopRewindMode();
    const hit = camera.raycast(pt.x, pt.y, world.city);
    weapons.onPointerMove(hit);
    weapons.onPointerDown(hit);
  }
});

canvas.addEventListener('pointermove', (e) => {
  const pt = getCanvasCoords(e);
  if (activePointers.has(e.pointerId)) {
    activePointers.set(e.pointerId, pt);
  }

  if (activePointers.size === 2) {
    const pts = Array.from(activePointers.values());
    const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchStartDist > 10) {
      camera.targetZoom = clamp(pinchStartZoom * (dist / pinchStartDist), camera.minZoom, camera.maxZoom);
    }
    const midX = (pts[0].x + pts[1].x) * 0.5;
    const midY = (pts[0].y + pts[1].y) * 0.5;
    camera.panByScreenDelta(midX - panLastX, midY - panLastY);
    panLastX = midX;
    panLastY = midY;
    return;
  }

  if (isPanning) {
    camera.panByScreenDelta(pt.x - panLastX, pt.y - panLastY);
    panLastX = pt.x;
    panLastY = pt.y;
    return;
  }

  if (panMode) return;

  // Defer raycast to 1x per animation frame so high-polling mice never stutter!
  hoverScreenX = pt.x;
  hoverScreenY = pt.y;
  hoverDirty = true;
});

function handlePointerEnd(e) {
  activePointers.delete(e.pointerId);
  if (isPanning) {
    isPanning = false;
    canvas.classList.remove('grabbing');
    canvas.style.cursor = '';
    return;
  }
  if (panMode) return;
  if (activePointers.size === 0) {
    const pt = getCanvasCoords(e);
    const hit = camera.raycast(pt.x, pt.y, world.city);
    weapons.onPointerUp(hit);
  }
}

canvas.addEventListener('pointerup', handlePointerEnd);
canvas.addEventListener('pointercancel', handlePointerEnd);
canvas.addEventListener('pointerleave', () => {
  hoverScreenX = null;
  hoverScreenY = null;
  hoverDirty = false;
  if (!weapons.aiming && !weapons.laser.active && !weapons.saw.active && !weapons.cannon.active) {
    weapons.hover = null;
  }
});

canvas.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.9 : 1.11;
    camera.targetZoom = clamp(camera.targetZoom * factor, camera.minZoom, camera.maxZoom);
  },
  { passive: false }
);

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const k = e.key.toLowerCase();
  keys.add(k);

  const weaponMatch = WEAPONS.find((w) => w.key && w.key === k);
  if (weaponMatch) {
    selectWeapon(weaponMatch.id);
  } else if (k === 'h') {
    setPanMode(!panMode);
  } else if (k === 'b') {
    audio.unlock();
    includeTaipei101 = !includeTaipei101;
    loadCity(currentSeed, presetIndex);
  } else if (k === 'q') {
    camera.rotateStep(-1);
  } else if (k === 'e') {
    camera.rotateStep(1);
  } else if (k === 'r') {
    loadCity(currentSeed, presetIndex);
  } else if (k === 'n') {
    loadCity(Math.floor(1000 + Math.random() * 9000), presetIndex + 1);
  } else if (k === 'c') {
    camera.resetView();
  } else if (k === 't') {
    cycleTimeScale();
  } else if (k === 'z') {
    if (!rewindHeldKey && world.canRewind()) {
      audio.unlock();
      rewindHeldKey = true;
      weapons.clearTransient();
      audio.startRewind();
      updateHUD(true);
    }
  } else if (k === ' ') {
    e.preventDefault();
    audio.unlock();
    if (!weapons.detonateC4()) {
      cycleTimeScale();
    }
  }
});

window.addEventListener('keyup', (e) => {
  const k = e.key.toLowerCase();
  keys.delete(k);
  if (k === 'z' && rewindHeldKey) {
    rewindHeldKey = false;
    if (!rewindToggled) {
      if (world) world.rewinding = false;
      audio.stopRewind();
      updateHUD(true);
    }
  }
});

function handleResize() {
  camera.resize(window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', handleResize);

handleResize();
try {
  const savedTheme = localStorage.getItem('destruction-theme');
  if (savedTheme === 'dark') theme = 'dark';
} catch (_) {}
loadCity(currentSeed, 0);
buildWeaponDock();
setTheme(theme);

// Main animation loop
let lastTime = performance.now();
function loop(now) {
  const rawDt = clamp((now - lastTime) / 1000, 0, 0.05);
  lastTime = now;

  let panX = 0, panY = 0;
  if (keys.has('w') || keys.has('arrowup')) panY += 1;
  if (keys.has('s') || keys.has('arrowdown')) panY -= 1;
  if (keys.has('a') || keys.has('arrowleft')) panX += 1;
  if (keys.has('d') || keys.has('arrowright')) panX -= 1;
  if (panX !== 0 || panY !== 0) {
    const panSpd = clamp(680 * (10 / Math.max(2, camera.zoom)), 560, 2200);
    camera.panByScreenDelta(panX * panSpd * rawDt, panY * panSpd * rawDt);
    hoverDirty = true;
  }

  camera.update(rawDt);

  // At most 1 hover raycast per frame (spatial-sector accelerated!)
  if (hoverDirty && hoverScreenX !== null && !isPanning && !panMode) {
    hoverDirty = false;
    const hit = camera.raycast(hoverScreenX, hoverScreenY, world.city);
    weapons.onPointerMove(hit);
  }

  if (isRewinding()) {
    world.rewinding = true;
    const more = world.stepRewind(rawDt);
    if (!more) {
      stopRewindMode();
    }
  } else {
    world.rewinding = false;
    const simDt = rawDt * timeScale;
    if (simDt > 0) {
      weapons.update(simDt);
      world.update(simDt, camera);
    }
  }

  renderer.render(world, weapons, camera, rawDt);
  updateHUD(false);

  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
