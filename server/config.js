// Settings read from the environment. README lists all of them.
import { accountSettings } from './accounts.js';
const int = (v, d) => { const n = Number.parseInt(v, 10); return Number.isFinite(n) ? n : d; };
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const env = process.env.NODE_ENV || 'development';
const hard = clamp(int(process.env.HARD_CAP, 24), 2, 60);

export const config = {
  env, isProd: env === 'production', port: int(process.env.PORT, 3000), host: process.env.HOST || '0.0.0.0',
  trustProxy: process.env.TRUST_PROXY === 'true' ? true : int(process.env.TRUST_PROXY, 1),
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  /** Most players in one campus. */
  hardCap: hard,
  /** Automatic matching stops here, so the last seats stay free for friends who use a code. */
  softCap: clamp(int(process.env.SOFT_CAP, 20), 1, hard),
  /** Most campuses running at once. After that, new players wait in line. */
  maxServers: Math.max(1, int(process.env.MAX_SERVERS, 12)),
  /** Most campuses one address may make and hold open at once, so one person cannot take every slot in maxServers. Seats the server hands out itself do not count. */
  maxRoomsPerIp: Math.max(1, int(process.env.MAX_ROOMS_PER_IP, 3)),
  /** Most players on the whole server. Anyone past this waits in line. */
  maxPlayers: Math.max(1, int(process.env.MAX_PLAYERS, 200)),
  /** Snapshots a second. */
  tickRate: clamp(int(process.env.TICK_RATE, 12), 5, 30),
  /** UW Royale: most players in one match, fewest to start one, and the countdown once there are enough. */
  royaleCap: clamp(int(process.env.ROYALE_CAP, 31), 2, 60), royaleMin: clamp(int(process.env.ROYALE_MIN, 2), 1, 60), royaleLobbyMs: int(process.env.ROYALE_LOBBY_MS, 20000),
  graceMs: int(process.env.RECONNECT_GRACE_MS, 45000), emptyMs: int(process.env.EMPTY_SERVER_TTL_MS, 60000),
  /** Idle players give up their seat after this long, but only when someone is waiting for it. */
  idleMs: int(process.env.IDLE_MS, 10 * 60000), maxPerIp: int(process.env.MAX_PER_IP, 80),
  /** Most seats, and places in line, for one address. Homes and schools share one, so it is not small. */
  maxSeatsPerIp: Math.max(1, int(process.env.MAX_SEATS_PER_IP, 16)),
  /** Web requests per address: a steady rate and a burst. */
  httpRate: int(process.env.HTTP_RATE, 300), httpBurst: int(process.env.HTTP_BURST, 6000),
  /** Megabytes of files that one address can fetch in an hour, saved up for an hour. A first visit takes about 45. A server's traffic is what costs money, and without this one computer could use up a month of it in a few hours. 0: no limit. */
  httpMb: Math.max(0, int(process.env.HTTP_MB, 1000)),
  /** Check movement on the server (server/move.js). Only tests turn it off. */
  moveCheck: process.env.MOVE_CHECK !== 'false',
  /** Friends, blocks, reports and closed accounts are kept in this file (server/store.js). Empty: only until the server stops. */
  socialFile: process.env.SOCIAL_FILE || '',
  /** Money, belongings and progress of players online, one file each, in this folder (server/book.js). With accounts on they are in the database instead. Empty: only until the server stops. */
  bookDir: process.env.BOOK_DIR || '',
  /** How many new players got how far, one number a day for each step (server/counts.js). Empty: nothing is counted. */
  countsFile: process.env.COUNTS_FILE || '',
  /** Opens the owner's tools (server/moderate.js) to whoever has this. At least 24 characters. Empty: closed. */
  ownerToken: process.env.OWNER_TOKEN || '',
  /** What turns the address of a banned player into a code (server/social.js). Empty: a new one at each start, which ends all of those bans. */
  addressKey: process.env.ADDRESS_KEY || '',
  /** A web address told of new reports, such as a Discord channel's webhook: how many and what for, nothing about anybody. Empty: nobody is told. */
  alertUrl: /^https:\/\//.test(process.env.ALERT_WEBHOOK || '') ? process.env.ALERT_WEBHOOK : '',
  /** Online play needs the answers from src/social/gate.ts: the age, the place, and the rules agreed to. 'false' only for tests. */
  ageGate: process.env.AGE_GATE !== 'false',
  /** When a player without an account is put out for good, their address stays shut this long too. Others behind the same address are kept out with them. */
  shutMs: int(process.env.SHUT_MS, 24 * 3600000),
  /** Proximity voice (server/voice.js). Off unless asked for. voiceMbps caps what all voices together may send. */
  voiceEnabled: process.env.VOICE_ENABLED === 'true', voiceMbps: clamp(int(process.env.VOICE_MBPS, 20), 1, 1000),
  /** PA-Vacation: the map the bare address opens (server/regions.js). Empty is the game's own default. */
  homeRegion: process.env.HOME_REGION || '',
  /** PA-Vacation: opens the original game's campus, for its tests only (server/regions.js). There is no setting for it. */
  campus: false,
  /** PA-Vacation: player accounts (server/accounts.js). Off without the SUPABASE_ settings. */
  accounts: accountSettings(),
};
