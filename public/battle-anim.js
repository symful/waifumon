// GBA battle animation runtime.
//
// The Game Boy Advance draws every move as a handful of 8/16/32px sprites
// stepped 60 times a second, on a 240x160 screen. This module keeps that
// contract: fixed timestep, integer sprite frames, integer positions, palette
// flashes and screen shake. Sprites come from
// graphics/battle_anims/sprites/*.png (pret/pokeemerald), staged into /gba/anim.

const LOGICAL_W = 240, LOGICAL_H = 160;
const FRAME_MS = 1000 / 60;

const sheets = new Map();
let manifest = null;

function loadSprite(name) {
  if (!sheets.has(name)) {
    sheets.set(name, new Promise((resolve, reject) => {
      const img = new Image();
      img.src = '/gba/anim/' + name + '.png';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('anim sprite missing: ' + name));
    }).catch(() => null));
  }
  return sheets.get(name);
}

async function loadManifest() {
  if (!manifest) {
    manifest = await fetch('/gba/manifest.json').then(r => r.ok ? r.json() : { anim: {} }).catch(() => ({ anim: {} }));
    for (const [name] of Object.entries(manifest.anim)) loadSprite(name);
  }
  return manifest;
}

const has = (name) => !!(manifest?.anim?.[name]);
const pick = (...names) => names.find(has) || null;

// ---------------------------------------------------------------------------
// Move scripts. Each script returns a list of shots and screen effects. This is
// the same shape as a GBA anim script: create sprite, set position/velocity,
// step frames, destroy, plus shake/flash.
// ---------------------------------------------------------------------------
const TYPE_TABLE = {
  Fire:      { travel: ['fire'], burst: ['fire_plume', 'small_ember'], flash: '#ff9a52', shake: 3 },
  Water:     { travel: ['water_column'], burst: ['small_bubbles', 'bubble_burst'], flash: '#8ad8ff', shake: 2 },
  Grass:     { travel: ['leaf'], burst: ['razor_leaf', 'seed'], flash: '#a8e070', shake: 2 },
  Poison:    { travel: ['poison_bubble'], burst: ['toxic_bubble', 'poison_powder'], flash: '#c47ae0', shake: 2 },
  Fairy:     { travel: ['pink_orb'], burst: ['sparkle_4', 'sparkle_1'], flash: '#ffc6ec', shake: 1 },
  Dragon:    { travel: ['air_slash'], burst: ['blue_flames', 'sparkle_3'], flash: '#8fa8ff', shake: 3 },
  Rock:      { travel: ['flat_rock'], burst: ['rocks', 'spikes'], flash: '#d8c090', shake: 4 },
  Ground:    { travel: ['dirt_mound'], burst: ['mud_sand_0', 'bone'], flash: '#d0a870', shake: 4 },
  Dark:      { travel: ['shadow_ball'], burst: ['black_smoke', 'void_lines'], flash: '#5a4a76', shake: 3 },
  Ghost:     { travel: ['shadow_ball'], burst: ['purple_flame', 'smoke'], flash: '#8a76b6', shake: 2 },
  Fighting:  { travel: ['punch_impact'], burst: ['impact_2', 'hit'], flash: '#ffd0a0', shake: 4 },
  Electric:  { travel: ['electricity'], burst: ['spark_1', 'spark_2', 'lightning'], flash: '#ffe878', shake: 3 },
  Ice:       { travel: ['icicle_spear'], burst: ['ice_chunk', 'ice_crystals_0'], flash: '#c8f4ff', shake: 2 },
  Psychic:   { travel: ['orb'], burst: ['rainbow_rings', 'sparkle_3'], flash: '#e8a8ff', shake: 2 },
  Bug:       { travel: ['fury_swipes'], burst: ['seed', 'slash'], flash: '#d8e080', shake: 2 },
  Steel:     { travel: ['torn_metal'], burst: ['spark_0', 'impact_3'], flash: '#d0d8e0', shake: 3 },
  Flying:    { travel: ['air_slash'], burst: ['gust', 'whirlwind'], flash: '#d8ecff', shake: 2 },
  Normal:    { travel: ['impact'], burst: ['hit', 'impact_2'], flash: '#fff0d0', shake: 3 },
};

// Named overrides, because these moves deserve more than a type default.
const MOVE_TABLE = {
  'Flamethrower':   { beam: 'fire', beamCount: 7, burst: 'fire_plume', flash: '#ff8a44', shake: 3, beamScale: 1 },
  'Flare Blitz':    { beam: 'spinning_fire', beamCount: 6, burst: 'fire_plume', flash: '#ff7038', shake: 4, lunge: true },
  'Hydro Pump':     { beam: 'water_column', beamCount: 8, burst: 'water_impact', flash: '#7ad0ff', shake: 3 },
  'Petal Blizzard': { storm: 'petal', stormCount: 10, burst: 'petal', flash: '#ffb8d8', shake: 2 },
  'Leaf Storm':     { storm: 'leaf', stormCount: 12, burst: 'razor_leaf', flash: '#a8e878', shake: 3 },
  'Venoshock':      { storm: 'toxic_bubble', stormCount: 6, burst: 'poison_bubble', flash: '#c878e8', shake: 2 },
  'Moonblast':      { orb: 'pink_orb', arc: true, burst: 'sparkle_4', flash: '#ffd0f4', shake: 1, rings: true },
  'Dragon Claw':    { slash: 'claw_slash', slashCount: 3, burst: 'air_slash', flash: '#9ab0ff', shake: 3 },
  'Stone Edge':     { ground: 'rocks', groundCount: 5, burst: 'spikes', flash: '#e0c890', shake: 4 },
  'Darkest Lariat': { spin: 'shadow_ball', burst: 'black_smoke', flash: '#6a5788', shake: 3 },
  'heal':           { orb: 'sparkle_3', arc: false, burst: 'sparkle_1', flash: '#b9f0c0', shake: 0, rings: true },
  'ball':           { ball: true, flash: '#ffe8b0', shake: 1 },
  'run':            { dust: true, shake: 0 },
};

function scriptFor(effect, move) {
  if (MOVE_TABLE[effect]) return { ...MOVE_TABLE[effect], name: effect };
  const type = move?.type && TYPE_TABLE[move.type] ? move.type : 'Normal';
  return { ...TYPE_TABLE[type], name: effect || type };
}

// ---------------------------------------------------------------------------
// Playback
// ---------------------------------------------------------------------------
function anchor(field, el) {
  if (!el) return { x: LOGICAL_W / 2, y: LOGICAL_H / 2 };
  return {
    x: (el.offsetLeft + el.offsetWidth / 2) / field.clientWidth * LOGICAL_W,
    y: (el.offsetTop + el.offsetHeight * .52) / field.clientHeight * LOGICAL_H,
  };
}

const shakeTimers = new WeakMap();

function stopShake(field) {
  const id = shakeTimers.get(field);
  if (id === undefined) return;
  clearInterval(id);
  shakeTimers.delete(field);
  field.style.setProperty('--gba-shake-x', '0px');
  field.style.setProperty('--gba-shake-y', '0px');
  delete field.dataset.shake;
}

function shakeField(field, amplitude, frames) {
  if (!amplitude || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  stopShake(field);
  field.dataset.shake = String(amplitude);
  let n = 0;
  const id = setInterval(() => {
    n++;
    const a = amplitude * (1 - n / frames);
    field.style.setProperty('--gba-shake-x', ((n % 2 ? 1 : -1) * a).toFixed(0) + 'px');
    field.style.setProperty('--gba-shake-y', ((n % 3 ? -1 : 1) * a * .6).toFixed(0) + 'px');
    if (n >= frames) {
      clearInterval(id);
      shakeTimers.delete(field);
      field.style.setProperty('--gba-shake-x', '0px');
      field.style.setProperty('--gba-shake-y', '0px');
      delete field.dataset.shake;
    }
  }, FRAME_MS * 2);
  shakeTimers.set(field, id);
}

function flashMon(el, frames = 8) {
  if (!el) return;
  el.classList.add('gba-hit-flash');
  setTimeout(() => el.classList.remove('gba-hit-flash'), frames * FRAME_MS);
}

// One token per field, bumped by every call: a call whose sprites arrive after
// the battlefield was rebuilt must not paint into the new turn.
const runs = new WeakMap();

/** Warm the sheet cache so the first move of a match does not wait online. */
export function preloadAnimations() {
  loadManifest().catch(() => {});
}

export function clearAnimations(field) {
  runs.set(field, (runs.get(field) || 0) + 1);
  stopShake(field);
  field.querySelectorAll('.move-fx').forEach(canvas => canvas.remove());
}

/**
 * Play a GBA-style move animation.
 * @param {HTMLElement} field  #battlefield
 * @param {HTMLElement} source attacker element
 * @param {HTMLElement} target defender element
 * @param {string} effect     move name, or 'heal' | 'ball' | 'run'
 * @param {object} move       {type, category, power}
 */
export async function animateMove(field, source, target, effect, move) {
  const token = (runs.get(field) || 0) + 1;
  runs.set(field, token);
  await loadManifest();
  // Sprites arrive over the network; a battlefield that was rebuilt while they
  // loaded belongs to another turn now.
  if (runs.get(field) !== token || !field.isConnected || !field.contains(source) || !field.contains(target)) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const script = scriptFor(effect, move);
  const from = anchor(field, source);
  const to = anchor(field, target);

  const canvas = document.createElement('canvas');
  canvas.width = LOGICAL_W;
  canvas.height = LOGICAL_H;
  canvas.className = 'move-fx';
  canvas.setAttribute('aria-hidden', 'true');
  field.append(canvas);
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const sprites = {};
  for (const name of new Set([
    script.beam, script.storm, script.orb, script.slash, script.ground, script.spin,
    script.burst, ...(script.rings ? ['ring', 'gold_ring'] : []),
  ].filter(Boolean))) {
    sprites[name] = await loadSprite(name);
  }
  const burst = await loadSprite(script.burst || 'impact');

  const shots = [];
  const total = script.lunge ? 42 : 40;
  const frames = (sheet) => (sheet ? Math.max(1, Math.floor(sheet.height / sheet.width)) : 1);
  const step = (base, t) => base + Math.floor(t / 3);

  // --- sprite scheduling ------------------------------------------------
  if (script.beam) {
    const sheet = sprites[script.beam];
    for (let i = 0; i < (script.beamCount || 6); i++) {
      shots.push({ sheet, t0: i * 2, t1: i * 2 + 20, from, to, arc: 0, scale: script.beamScale || 1, blend: 'lighter' });
    }
  }
  if (script.storm) {
    const sheet = sprites[script.storm];
    for (let i = 0; i < (script.stormCount || 8); i++) {
      const phase = i * 0.7;
      shots.push({
        sheet, t0: 4 + i * 1.5, t1: 30 + i, from, to, swirl: 14 + i % 3 * 4, phase,
        scale: 1, blend: 'normal',
      });
    }
  }
  if (script.orb) {
    shots.push({ sheet: sprites[script.orb], t0: 2, t1: 26, from, to, arc: script.arc ? 22 : 0, scale: 2, blend: 'lighter' });
  }
  if (script.slash) {
    const sheet = sprites[script.slash];
    for (let i = 0; i < (script.slashCount || 2); i++) {
      shots.push({ sheet, t0: 6 + i * 6, t1: 6 + i * 6 + 8, from: to, to: to, at: true, scale: 1.5, blend: 'normal', rotate: (i - 1) * .2 });
    }
  }
  if (script.ground) {
    const sheet = sprites[script.ground];
    for (let i = 0; i < (script.groundCount || 4); i++) {
      const x = to.x + (i - 2) * 18;
      shots.push({ sheet, t0: 8 + i * 3, t1: 8 + i * 3 + 14, from: { x, y: to.y + 30 }, to: { x, y: to.y + 4 }, scale: 1, blend: 'normal', rise: true });
    }
  }
  if (script.spin) {
    const sheet = sprites[script.spin];
    for (let i = 0; i < 3; i++) {
      shots.push({ sheet, t0: 4 + i * 5, t1: 26 + i * 4, from: to, to: to, at: true, orbit: 26 + i * 6, scale: 1, blend: 'lighter' });
    }
  }
  if (script.rings && sprites.ring) {
    shots.push({ sheet: sprites.ring, t0: 18, t1: 30, from: to, to: to, at: true, grow: 1, scale: 1, blend: 'lighter' });
  }
  if (script.ball) {
    shots.push({ sheet: burst, t0: 0, t1: 26, from, to, arc: 40, scale: 1.5, blend: 'normal' });
  }
  if (script.dust) {
    shots.push({ sheet: burst, t0: 4, t1: 18, from, to: from, at: true, scale: 1, blend: 'normal' });
  }
  // Impact burst always lands: the GBA reads a hit by its burst, not by damage.
  if (!script.dust) {
    shots.push({ sheet: burst, t0: 18, t1: 30, from: to, to: to, at: true, scale: script.beam ? 1.4 : 1.5, blend: 'lighter', grow: 1 });
  }

  if (runs.get(field) !== token) { canvas.remove(); return; }
  if (script.shake) shakeField(field, script.shake * 2, 10);
  if (script.flash && document.startViewTransition === undefined) {
    // Palette flash on the defender, the way GBA sets the mon's palette white.
    setTimeout(() => flashMon(target, 6), FRAME_MS * 16);
  }

  await new Promise((resolve) => {
    const start = performance.now();
    let t = 0;
    const tick = (now) => {
      t = Math.min(total, Math.round((now - start) / FRAME_MS));
      ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
      ctx.globalCompositeOperation = 'source-over';
      for (const shot of shots) {
        if (!shot.sheet || t < shot.t0 || t > shot.t1) continue;
        const u = (t - shot.t0) / (shot.t1 - shot.t0);
        let x, y;
        if (shot.at) {
          x = shot.from.x; y = shot.from.y;
          if (shot.orbit) { x += Math.cos(u * Math.PI * 2) * shot.orbit; y += Math.sin(u * Math.PI * 2) * shot.orbit * .6; }
        } else if (shot.swirl) {
          const f = Math.min(1, u * 1.35);
          const baseX = shot.from.x + (shot.to.x - shot.from.x) * f;
          const baseY = shot.from.y + (shot.to.y - shot.from.y) * f;
          x = baseX + Math.cos(u * 9 + shot.phase) * shot.swirl;
          y = baseY + Math.sin(u * 11 + shot.phase) * shot.swirl * .7;
        } else if (shot.rise) {
          x = shot.from.x; y = shot.from.y + (shot.to.y - shot.from.y) * Math.min(1, u * 3);
        } else {
          const f = Math.min(1, u * 1.15);
          x = shot.from.x + (shot.to.x - shot.from.x) * f;
          y = shot.from.y + (shot.to.y - shot.from.y) * f - Math.sin(f * Math.PI) * (shot.arc || 0);
        }
        const cell = shot.sheet.width;
        const scale = (shot.scale || 1) * (shot.grow ? 1 + u * .35 : 1);
        const alpha = Math.min(1, Math.min(t - shot.t0, shot.t1 - t) / 3 + .2) * (shot.grow ? 1 - u * .7 : 1);
        const frame = step(0, t - shot.t0) % frames(shot.sheet);
        ctx.save();
        if (shot.rotate) ctx.translate(Math.round(x), Math.round(y));
        if (shot.rotate) ctx.rotate(shot.rotate);
        if (shot.rotate) x = 0, y = 0;
        ctx.globalCompositeOperation = shot.blend === 'lighter' ? 'lighter' : 'source-over';
        ctx.globalAlpha = Math.max(0, Math.min(1, alpha + (shot.blend === 'lighter' ? .35 : 0)));
        ctx.drawImage(shot.sheet, 0, frame * cell, cell, cell,
          Math.round(x - cell * scale / 2), Math.round(y - cell * scale / 2),
          Math.round(cell * scale), Math.round(cell * scale));
        ctx.restore();
      }
      // Palette flash: the whole 240x160 screen washes toward the move colour.
      if (script.flash) {
        const flashFrames = [16, 17, 18, 19];
        if (flashFrames.includes(t)) {
          ctx.globalCompositeOperation = 'source-over';
          ctx.globalAlpha = .22;
          ctx.fillStyle = script.flash;
          ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
          ctx.globalAlpha = 1;
        }
      }
      if (!canvas.isConnected) { resolve(); return; }
      if (t >= total) { canvas.remove(); resolve(); return; }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

export function animMoveName(effect) { return effect; }
