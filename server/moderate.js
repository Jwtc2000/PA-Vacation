// For whoever runs the server: read reports and act on them. Set the same OWNER_TOKEN here as on the server.
//   node server/moderate.js                         open reports, newest last, each with what was decided about that player before
//   node server/moderate.js warn <id> [reason]      a warning they have to read (reason: harassment, hate, ...; left out, the report's own)
//   node server/moderate.js mute <id> [hours] [reason]   no chat and no voice, 24 hours when no number is given
//   node server/moderate.js ban <id> [days] [reason]     closes the account for a while, 7 days when no number is given
//   node server/moderate.js close <id> [reason]     closes it for good (underage also deletes what the game keeps about them)
//   node server/moderate.js dismiss <id>            nothing wrong. Somebody paused for writing that they are under 18 can play again
//   node server/moderate.js reopen <id or key>      undoes a mute, ban or close
//   node server/moderate.js shut <id> [days]        after ban or close, for the worst cases: no new accounts from that player's address, 30 days when no number is given, 90 at most.
//                                                   Others at a school or on the same phone network can share it: accounts made before the ban still work. unshut <id> ends it
//   node server/moderate.js open <number>           lets in whoever wrote to you with the number they were shown, by opening that address again
//   node server/moderate.js hold <id> [days]        keeps a report past its 90 days, 365 when no number is given. release <id> ends that
//   node server/moderate.js counts                 how many new players got how far, the last 30 days (server/counts.js)
//   node server/moderate.js log                     what was decided, newest last
// Instead of a report's id, every one but hold and release also takes a player's key (they are printed with each decision).
import { DAY, HOUR, WHY } from './rules.js';
import { STEPS } from './steps.js';
const url = (process.env.SERVER_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, ''), token = process.env.OWNER_TOKEN, [op = 'list', id, ...rest] = process.argv.slice(2), no = t => { console.error(t); process.exit(1); };
if (!token) no('Set OWNER_TOKEN to the one the server has.');
const ACTS = ['warn', 'mute', 'ban', 'close', 'dismiss', 'reopen', 'hold', 'release', 'shut', 'unshut', 'open'], TIMED = { mute: HOUR, ban: DAY, hold: DAY, shut: DAY }; if (!['list', 'log', 'counts', ...ACTS].includes(op) || ACTS.includes(op) && !id) no(`Use: list, log, counts, or one of ${ACTS.join(', ')} followed by a report's id`);
const n = rest.find(q => /^\d+(\.\d+)?$/.test(q)), why = rest.find(q => q !== n); if (why && !WHY.includes(why)) no(`The reason is one of ${WHY.join(', ')}`); if (n !== undefined && !(TIMED[op] && +n > 0)) no(TIMED[op] ? 'The time has to be more than 0' : `${op} takes no time`);
const body = { id, why, ...(n ? { ms: +n * TIMED[op] } : {}), ...(op === 'release' || op === 'unshut' ? { ms: 0 } : {}) }, get = op === 'list' ? 'reports' : ['log', 'counts'].includes(op) ? op : '';
const H = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, r = await fetch(`${url}/owner/${get || ({ release: 'hold', unshut: 'shut' }[op] ?? op)}`, get ? { headers: H } : { method: 'POST', headers: H, body: JSON.stringify(body) }).catch(e => no(`No answer from ${url}: ${e.message}`)), a = await r.json().catch(() => ({ error: `The server answered ${r.status}. Is OWNER_TOKEN set there?` }));
if (!r.ok) no(a.error);
const day = t => new Date(t).toLocaleString(), PAST = { warn: 'Warned', mute: 'Muted', ban: 'Closed', close: 'Closed', dismiss: 'Dismissed:', reopen: 'Reopened', hold: 'Holding the report about', release: 'No longer holding the report about', pause: 'Paused', shut: 'No new accounts from the address of', unshut: 'New accounts are fine again from the address of', open: 'New accounts are fine again from' }, line = e => `${day(e.at)}  ${e.op}${e.why ? `: ${e.why}` : ''}${e.till ? `, until ${day(e.till)}` : ''}`;
if (op === 'log') { if (!a.log.length) console.log('Nothing decided yet.'); for (const e of a.log) console.log(`${line(e)}  ${e.who ?? ''}${e.report ? `  report ${e.report}` : ''}`); }
else if (op === 'counts') {
  if (!a.on) no('Nothing is counted: COUNTS_FILE is not set on the server.'); const since = new Date(Date.now() - 30 * DAY).toISOString().slice(0, 10), D = Object.entries(a.days).filter(([d]) => d >= since), sum = k => D.reduce((n, [, q]) => n + (q[k] ?? 0), 0), all = sum('open'); console.log(`New players in the last 30 days, and how far they got (${D.length} days with any):`);
  for (const [k, t] of Object.entries(STEPS)) { const n = sum(k); console.log(`${String(n).padStart(6)}  ${all ? `${Math.round(100 * n / all)}%`.padStart(5) : '     '}  ${t}`); }
} else if (op !== 'list') console.log(`${PAST[op]} ${a.name}${['warn', 'mute', 'ban', 'close'].includes(op) ? ` for ${a.why}` : ''}${a.till ? `, until ${day(a.till)}` : op === 'close' ? ', for good' : ''}.${['mute', 'ban', 'close'].includes(op) ? ` To undo: node server/moderate.js reopen ${a.key}` : ''}`);
else { const L = a.reports.filter(q => !q.outcome); if (!L.length) console.log('No open reports.'); for (const q of L) console.log(`\n${q.id}  ${day(q.at)}  ${q.why.toUpperCase()}  ${q.name} on ${q.code}, ${q.by === 'game' ? 'noticed by the game, which paused the account until you decide' : 'from a player'}${q.hold > Date.now() ? `\n  On hold until ${day(q.hold)}` : ''}${q.note ? `\n  Note: ${q.note}` : ''}${q.heard != null ? `\n  Their voice reached the reporter ${Math.round(q.heard / 1000)} s before` : ''}${q.said.map(e => `\n  "${e.t}"`).join('')}${(q.before ?? []).map(e => `\n  Before: ${line(e)}`).join('')}`); }
