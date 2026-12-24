// For whoever runs the server: read reports and act on them. Set the same OWNER_TOKEN here as on the server.
//   node server/moderate.js                      open reports, newest last
//   node server/moderate.js close <id> [reason]  closes the account behind a report (reason: underage, harassment, ...)
//   node server/moderate.js dismiss <id>         nothing wrong
//   node server/moderate.js reopen <id or key>   undoes a close (closing prints the key)
const url = (process.env.SERVER_URL ?? 'http://127.0.0.1:3000').replace(/\/$/, ''), token = process.env.OWNER_TOKEN, [op = 'list', id, why] = process.argv.slice(2);
if (!token) { console.error('Set OWNER_TOKEN to the one the server has.'); process.exit(1); }
if (!['list', 'close', 'dismiss', 'reopen'].includes(op) || op !== 'list' && !id) { console.error('Use: list, close <id> [reason], dismiss <id> or reopen <id>'); process.exit(1); }
const H = { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, r = await fetch(`${url}/owner/${op === 'list' ? 'reports' : op}`, op === 'list' ? { headers: H } : { method: 'POST', headers: H, body: JSON.stringify({ id, why }) }), a = await r.json().catch(() => ({ error: `The server answered ${r.status}. Is OWNER_TOKEN set there?` }));
if (!r.ok) { console.error(a.error); process.exit(1); }
if (op !== 'list') console.log(op === 'close' ? `Closed ${a.name}: ${a.why}. To undo: node server/moderate.js reopen ${a.key}` : op === 'reopen' ? `Reopened ${a.name}` : 'Dismissed');
else { const L = a.reports.filter(q => !q.outcome); if (!L.length) console.log('No open reports.'); for (const q of L) console.log(`\n${q.id}  ${new Date(q.at).toLocaleString()}  ${q.why.toUpperCase()}  ${q.name} on ${q.code}, ${q.by === 'game' ? 'noticed by the game' : 'from a player'}${q.note ? `\n  Note: ${q.note}` : ''}${q.heard != null ? `\n  Their voice reached the reporter ${Math.round(q.heard / 1000)} s before` : ''}${q.said.map(e => `\n  "${e.t}"`).join('')}`); }
