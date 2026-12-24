// Where the records of server/book.js are kept: in memory, or as one JSON file for each player. With accounts on they are in the database (accounts.js books()).
import crypto from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';

/** Gone when the server stops. */
export class MemoryBooks {
  constructor() { this.m = new Map(); } load(k) { return structuredClone(this.m.get(k) ?? null); } drop(k) { this.m.delete(k); }
  save(k, d) { this.m.delete(k); this.m.set(k, structuredClone(d)); if (this.m.size > 5000) this.m.delete(this.m.keys().next().value); }
}
/** A file for each player, named by a hash so that the folder does not tell who they are. A new version replaces the old one whole. */
export class FileBooks {
  constructor(dir) { this.dir = dir; fs.mkdirSync(dir, { recursive: true, mode: 0o700 }); }
  at(k) { return path.join(this.dir, crypto.createHash('sha256').update(k).digest('hex') + '.json'); }
  /** Null for somebody new. A damaged file is an error, so that nobody's progress is quietly started over. */
  async load(k) { let t; try { t = await fs.promises.readFile(this.at(k), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } return JSON.parse(t); }
  async save(k, d) { const f = this.at(k), t = f + '.tmp', s = JSON.stringify(d); await fs.promises.writeFile(t, s, { mode: 0o600 }); await fs.promises.rename(t, f); }
  /** Deletes what nobody has used for 12 months. Without accounts everyone is a guest. The privacy page names this time. */
  async tidy(now = Date.now()) { for (const n of await fs.promises.readdir(this.dir)) { const f = path.join(this.dir, n), s = await fs.promises.stat(f).catch(() => null); if (s?.isFile() && /^[0-9a-f]{64}\.json(\.tmp)?$/.test(n) && now - s.mtimeMs > 365 * 864e5) await fs.promises.rm(f, { force: true }); } }
  async drop(k) { await fs.promises.rm(this.at(k), { force: true }); }
}
