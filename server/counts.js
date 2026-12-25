// How many new players got how far, as one number a day for each of the few steps in steps.js. That is all there is: no id, no address, no time of day, no browser, nothing that says two steps were the same person's.
// A browser reports each step once, ever, and remembers by itself that it did. The numbers are written to COUNTS_FILE and thrown away after a year. Without that setting nothing is counted.
import fs from 'node:fs'; import path from 'node:path';
import { network } from './address.js';
import { STEPS } from './steps.js';
import { Bucket } from './validate.js';

/** Days that are kept. */
export const KEEP_DAYS = 365;
const SAVE_MS = 60000, dayOf = t => new Date(t).toISOString().slice(0, 10);
export class Counts {
  constructor(file) { this.file = file; this.days = {}; this.dirty = false; if (file) try { const o = JSON.parse(fs.readFileSync(file, 'utf8')); for (const [d, n] of Object.entries(o)) if (/^\d{4}-\d\d-\d\d$/.test(d) && n && typeof n === 'object') this.days[d] = Object.fromEntries(Object.entries(n).filter(([k, v]) => Object.hasOwn(STEPS, k) && Number.isInteger(v) && v > 0)); } catch (e) { if (e.code !== 'ENOENT') console.error('counts', e.message); } }
  add(step, now = Date.now()) { if (!this.file || typeof step !== 'string' || !Object.hasOwn(STEPS, step)) return false; const d = this.days[dayOf(now)] ??= {}; d[step] = (d[step] ?? 0) + 1; this.dirty = true; return true; }
  /** Writes them down, and forgets what is old. */
  save(now = Date.now()) {
    const old = dayOf(now - KEEP_DAYS * 864e5); for (const d of Object.keys(this.days)) if (d < old) { delete this.days[d]; this.dirty = true; } if (!this.dirty || !this.file) return; this.dirty = false;
    try { fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file + '.new', JSON.stringify(this.days)); fs.renameSync(this.file + '.new', this.file); } catch (e) { this.dirty = true; console.error('counts', e.message); }
  }
}
/** POST /count with one step's name. Always the same empty answer. The owner reads the totals with `moderate.js counts`. */
export function countRoutes(app, counts, cfg, json) {
  // One address can add only a few, so that nobody makes the numbers up. It is held in memory for that alone, and let go of within the hour.
  const by = new Map(), timer = setInterval(() => { for (const [k, b] of by) if (b.idle) by.delete(k); counts.save(); }, SAVE_MS); timer.unref();
  app.post('/count', json, (q, r) => { r.setHeader('Cache-Control', 'no-store'); if (counts.file) { const ip = network(q.ip ?? ''); let b = by.get(ip); if (!b) by.set(ip, b = new Bucket(1 / 60, 40)); if (b.take()) counts.add(q.body?.step); } r.status(204).end(); });
  if (cfg.ownerToken?.length >= 24) app.get('/owner/counts', (_q, r) => r.json({ on: !!counts.file, days: counts.days }));
  return () => { clearInterval(timer); counts.save(); };
}
