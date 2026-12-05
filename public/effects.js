// Compatibility layer: the old procedural effect module is gone. Battle effects
// now come from GBA sprite strips through battle-anim.js (see /gba/AGENTS.md).
export { animateMove, clearAnimations } from './battle-anim.js';
