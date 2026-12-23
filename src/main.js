// Main App Controller — Loop, Rewind Time Mode, Hold-to-Aim, Camera Input & Megacity Lifecycle
import { IsoCamera, clamp } from './math.js';
import { generateCity, CITY_PRESETS } from './city.js';
import { DestructionWorld } from './physics.js';
import { SoundEngine } from './audio.js';
import { WeaponSystem, WEAPONS } from './weapons.js';
import { IsoRenderer } from './renderer.js';

const canvas = document.getElementById('sim-canvas');
const camera = new IsoCamera();
const audio = new SoundEngine();
const renderer = new IsoRenderer(canvas);

let presetIndex = 0;
let currentSeed = Math.floor(1000 + Math.random() * 9000);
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

// DOM refs
const elPreset = document.getElementById('city-preset');
const elSeed = document.getElementById('city-seed');
const elPercent = document.getElementById('stat-percent');
const elDamage = document.getElementById('stat-damage');
const elProgress = document.getElementById('stat-bar-fill');
const elHint = document.getElementById('weapon-hint');
const elC4Bar = document.getElementById('c4-actions');
const elC4Count = document.getElementById('c4-count');
const elTimeBtn = document.getElementById('btn-time');
const elRewindBtn = document.getElementById('btn-rewind');
const elRewindBadge = document.getElementById('rewind-badge');
const elThemeBtn = document.getElementById('btn-theme');
const elAudioBtn = document.getElementById('btn-audio');
const elDock = document.getElementById('weapon-dock');

// Crisp minimalist architectural line-art icons for all 15 weapons
const WEAPON_ICONS = {
  railgun: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h16"/><path d="M14 8l6 4-6 4"/><path d="M6 8v8M10 9v6"/></svg>`,
  rockets: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16l9-9 5-1-1 5-9 9-4-4z"/><path d="M9 11l4 4"/><path d="M3 21l3-3"/></svg>`,
  autocannon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h9M3 12h13M3 16h9"/><path d="M17 8l4 4-4 4"/></svg>`,
  wrecking: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="14.5" cy="13.5" r="5.5"/><path d="M4 8l5.5 2.5M3 13l4.5 1M5 17.5l4-1"/></svg>`,
  shockwave: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6c3.5 3.2 3.5 8.8 0 12"/><path d="M11 4c4.5 4.2 4.5 11.8 0 16"/><path d="M16 3c5.2 4.8 5.2 13.2 0 18"/></svg>`,
  saw: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M6 9l2 3-2 3M12 9l2 3-2 3M18 9l2 3-2 3"/></svg>`,
  artillery: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>`,
  bunker: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6v8l-3 9-3-9V3z"/><path d="M9 7h6M9 11h6"/></svg>`,
  c4: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="7" width="16" height="11" rx="1.5"/><path d="M9 7V5a3 3 0 0 1 6 0v2"/><circle cx="12" cy="12.5" r="2" fill="currentColor"/></svg>`,
  laser: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v14"/><path d="M8 16l4 5 4-5"/><path d="M5 20h14"/></svg>`,
  meteors: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="16" r="4"/><path d="M11 13l9-9M7 11l7-7M13 17l6-6"/></svg>`,
  quake: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13h4l2.5-6 3.5 11 3-8 2 3h5"/></svg>`,
  carpet: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 12-8-3-8 3 8-12z"/><path d="M9 19v2M12 18v3M15 19v2"/></svg>`,
  vortex: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="2.2" fill="currentColor"/><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-22 12 12)"/><ellipse cx="12" cy="12" rx="6.5" ry="2.8" transform="rotate(28 12 12)"/></svg>`,
  nuke: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 10a7 4.5 0 0 1 14 0c0 1.8-2.2 3-5 3.3V19h-4v-5.7C7.2 13 5 11.8 5 10z"/><path d="M6 20h12"/></svg>`,
};

function loadCity(seed, presetIdx) {
  currentSeed = seed;
  presetIndex = presetIdx % CITY_PRESETS.length;
  const preset = CITY_PRESETS[presetIndex];
  stopRewindMode();
  city = generateCity(currentSeed, preset.id);
  world = new DestructionWorld(city, audio);
  if (!weapons) {
    weapons = new WeaponSystem(world, camera, audio);
  } else {
    weapons.reset(world);
  }
  elPreset.textContent = preset.label;
  elSeed.textContent = `#${currentSeed}`;
  updateHUD(true);
}

function buildWeaponDock() {
  elDock.innerHTML = '';
  for (const w of WEAPONS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'weapon-btn';
    btn.dataset.weapon = w.id;
    btn.title = `${w.name} (${w.key}) — ${w.hint}`;
    btn.innerHTML = `
      <span class="weapon-key">${w.key}</span>
      <span class="weapon-icon">${WEAPON_ICONS[w.id]}</span>
      <span class="weapon-label">${w.name}</span>
    `;
    btn.addEventListener('click', () => {
      audio.unlock();
      selectWeapon(w.id);
    });
    elDock.appendChild(btn);
  }
  selectWeapon('railgun');
}

function selectWeapon(id) {
  weapons.setWeapon(id);
  const w = weapons.getActiveWeapon();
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

let lastHudTick = 0;
function updateHUD(force = false) {
  const now = performance.now();
  if (!force && now - lastHudTick < 75) return;
  lastHudTick = now;

  const pct = world.getDestructionPercent();
  elPercent.textContent = `${pct.toFixed(pct > 0 && pct < 1 ? 1 : 0)}%`;
  elDamage.textContent = formatMoney(world.damageValue);
  elProgress.style.width = `${pct.toFixed(1)}%`;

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
}

function setTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = theme;
  renderer.setTheme(theme);
  elThemeBtn.textContent = theme === 'dark' ? 'PAPER' : 'INK';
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

  if (e.button === 2 || e.button === 1 || e.shiftKey) {
    isPanning = true;
    panLastX = pt.x;
    panLastY = pt.y;
    canvas.style.cursor = 'grabbing';
    return;
  }

  if (e.button === 0) {
    if (rewindToggled) stopRewindMode();
    const hit = camera.raycast(pt.x, pt.y, world.city.buildingList);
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

  // Defer raycast to 1x per animation frame so high-polling mice never stutter!
  hoverScreenX = pt.x;
  hoverScreenY = pt.y;
  hoverDirty = true;
});

function handlePointerEnd(e) {
  activePointers.delete(e.pointerId);
  if (isPanning) {
    isPanning = false;
    canvas.style.cursor = 'crosshair';
    return;
  }
  if (activePointers.size === 0) {
    const pt = getCanvasCoords(e);
    const hit = camera.raycast(pt.x, pt.y, world.city.buildingList);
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

  const weaponMatch = WEAPONS.find((w) => w.key === k);
  if (weaponMatch) {
    selectWeapon(weaponMatch.id);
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
    camera.panByScreenDelta(panX * 480 * rawDt, panY * 480 * rawDt);
    hoverDirty = true;
  }

  camera.update(rawDt);

  // At most 1 hover raycast per frame!
  if (hoverDirty && hoverScreenX !== null && !isPanning) {
    hoverDirty = false;
    const hit = camera.raycast(hoverScreenX, hoverScreenY, world.city.buildingList);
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
