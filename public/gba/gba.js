// Kaldera GBA runtime helpers: text printing and the health bar.
// Everything here mirrors how the GBA games behave rather than how a web form
// behaves: text arrives one glyph at a time instead of appearing all at once.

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

/* Health bar in the GBA three-colour scheme. */
export function setBar(bar, value, max) {
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  bar.dataset.level = ratio > .5 ? 'green' : ratio > .2 ? 'gold' : 'red';
  bar.firstElementChild.style.transform = 'scaleX(' + ratio + ')';
  bar.setAttribute('aria-valuenow', String(value));
  bar.setAttribute('aria-valuemax', String(max));
  return ratio;
}
