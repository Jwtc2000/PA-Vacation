/** Two fingers on an element become turns of the mouse wheel at the point between them, so whatever already zooms with the wheel zooms with a pinch. */
export function pinch(el: HTMLElement, started: () => void) {
  const at = new Map<number, [number, number]>(); let was = 0, two = false;
  const eat = (e: Event) => { e.stopImmediatePropagation(); e.preventDefault(); }, span = () => { const [a, b] = [...at.values()]; return { d: Math.hypot(a[0] - b[0], a[1] - b[1]), x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 }; };
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch') return; at.set(e.pointerId, [e.clientX, e.clientY]); if (at.size === 2) { two = true; was = span().d; started(); } if (two) eat(e); }, true);
  el.addEventListener('pointermove', e => { if (!at.has(e.pointerId)) return; at.set(e.pointerId, [e.clientX, e.clientY]); if (!two) return; eat(e); if (at.size !== 2) return; const s = span(); if (was > 0 && s.d > 0 && s.d !== was) el.dispatchEvent(new WheelEvent('wheel', { deltaY: wheelFor(s.d / was), clientX: s.x, clientY: s.y, cancelable: true })); was = s.d; }, true);
  const up = (e: PointerEvent) => { if (!at.delete(e.pointerId)) return; if (two) eat(e); if (!at.size) two = false; if (e.type === 'pointercancel') started(); }; el.addEventListener('pointerup', up, true); el.addEventListener('pointercancel', up, true);
}
/** The wheel turn that scales the map by f (map.ts zooms by exp(-deltaY * 0.0013)). */
export const wheelFor = (f: number) => -Math.log(f) / .0013;
