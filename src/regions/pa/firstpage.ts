/** What Port Angeles puts on the phone's first page: the job in hand, then the next of today's three things. */
import { GLANCES } from '../../pa/phone/phone';
import { done, three } from './life/today';
import { G } from '../../core/ctx';
import { miles } from '../../ui/dom';
import { guide } from './guide';
import { errands } from './planes/errands';
import { work } from './work';

export function glances() {
  GLANCES.push(
    () => errands.glance(),
    () => { const r = work.run; return r && { app: 'gigs', t: r.g.n, sub: r.g.id === 'beach' ? `${r.i} of ${r.L.length} bagged` : `Next: ${r.L[r.i]?.n ?? 'done'}`, part: r.i / r.L.length }; },
    () => { const n = guide.on && guide.next(); return n ? { app: 'gigs', t: n.t, sub: `Your first day · ${n.i} of 5`, part: (n.i - 1) / 5 } : null; },
    () => {
      const L = three(); if (L.some(e => !e)) return null; /* before the day has begun */ const n = [0, 1, 2].filter(done).length, i = [0, 1, 2].find(k => !done(k)); if (i === undefined) return { app: 'today', t: 'All done for today', sub: 'New ones at midnight', part: 1 };
      const e = L[i], p = G.player.p; return { app: 'today', t: e.t, sub: `${n} of 3 done today${e.at ? ` · ${miles(Math.hypot(e.at.x - p.x, e.at.z - p.z))} away` : ''}`, part: n / 3 };
    },
  );
}
