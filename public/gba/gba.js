// Kaldera GBA runtime helpers: text printing, cursor navigation, frame wiring.
// Everything here mirrors how the GBA games behave rather than how a web form
// behaves: text arrives one glyph at a time, only one thing is selected, and
// arrow keys move a cursor instead of a focus ring.

const FRAME_NAMES = {
  2: 'line', 3: 'royal', 4: 'stone', 8: 'floral', 9: 'rose',
  12: 'noir', 14: 'sand', 20: 'leaf',
};

export function frameOf(id) {
  const el = document.createElement('div');
  el.className = 'gba-window gba-window--' + (FRAME_NAMES[id] || 'stone');
  return el;
}

export function applyFrame(el, id) {
  el.classList.add('gba-window');
  const name = FRAME_NAMES[id];
  if (name && name !== 'stone') el.classList.add('gba-window--' + name);
  return el;
}

/* GBA text printer: one glyph every `framesPerGlyph` frames at 60 Hz. */
export function printText(node, text, opts = {}) {
  const perGlyph = opts.framesPerGlyph ?? 2;
  const instant = opts.instant ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  const done = opts.done;
  node.textContent = '';
  if (instant || !text) {
    node.textContent = text || '';
    done?.();
    return () => {};
  }
  const glyphs = Array.from(text);
  let i = 0, raf = 0, last = 0, cancelled = false;
  const step = (t) => {
    if (cancelled) return;
    if (!last) last = t;
    const due = Math.floor((t - last) / (1000 / 60) / perGlyph);
    if (due > 0) {
      i = Math.min(glyphs.length, i + due);
      last = t;
      node.textContent = glyphs.slice(0, i).join('');
    }
    if (i < glyphs.length) raf = requestAnimationFrame(step);
    else done?.();
  };
  raf = requestAnimationFrame(step);
  return () => { cancelled = true; cancelAnimationFrame(raf); node.textContent = text; };
}

/* Arrow/WASD cursor. GBA menus wrap around and confirm with A/E/Enter. */
export function gbaCursor(container, { onCancel, selector = 'button:not(:disabled)', wrap = true } = {}) {
  const items = () => [...container.querySelectorAll(selector)].filter(el => el.offsetParent !== null);
  let index = 0;
  const focus = (i) => {
    const list = items();
    if (!list.length) return;
    index = wrap ? ((i % list.length) + list.length) % list.length : Math.max(0, Math.min(list.length - 1, i));
    list[index].focus({ preventScroll: false });
  };
  const move = (delta) => {
    const list = items();
    const current = list.indexOf(document.activeElement);
    focus(current < 0 ? (delta > 0 ? 0 : list.length - 1) : current + delta);
  };
  const key = (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    switch (event.key) {
      case 'ArrowDown': case 's': case 'S': move(1); break;
      case 'ArrowUp': case 'w': case 'W': move(-1); break;
      case 'ArrowRight': case 'd': case 'D': move(1); break;
      case 'ArrowLeft': case 'a': case 'A': move(-1); break;
      case 'Enter': case 'e': case 'E': case ' ':
        if (document.activeElement?.closest('input,textarea,select')) return;
        document.activeElement?.click?.();
        break;
      case 'Escape': case 'Backspace': onCancel?.(); break;
      default: return;
    }
    event.preventDefault();
  };
  container.addEventListener('keydown', key);
  focus(0);
  return { focus, move, destroy: () => container.removeEventListener('keydown', key) };
}

/* Health bar in the GBA three-colour scheme. */
export function setBar(bar, value, max) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  bar.dataset.level = ratio > .5 ? 'green' : ratio > .2 ? 'gold' : 'red';
  bar.firstElementChild.style.transform = 'scaleX(' + ratio + ')';
  bar.setAttribute('aria-valuenow', String(value));
  bar.setAttribute('aria-valuemax', String(max));
  return ratio;
}

/* Draws a strip of GBA animation frames into a canvas with hard pixels. */
export function drawStrip(context, image, frame, cell, x, y, scale = 1, opts = {}) {
  const frames = Math.max(1, Math.floor(image.height / cell));
  const use = ((frame % frames) + frames) % frames;
  context.save();
  if (opts.blend === 'add') context.globalCompositeOperation = 'lighter';
  if (opts.alpha != null) context.globalAlpha = opts.alpha;
  context.drawImage(image, 0, use * cell, image.width, cell,
    Math.round(x - cell * scale / 2), Math.round(y - cell * scale / 2),
    Math.round(image.width * scale), Math.round(cell * scale));
  context.restore();
}
