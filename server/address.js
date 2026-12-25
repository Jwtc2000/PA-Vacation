// Who a request comes from, for every limit that counts by address.
import net from 'node:net';

/** An IPv6 connection owns a whole /64 network, 2^64 addresses, and can use a new one each time, so the network is what counts. An IPv4 address written the IPv6 way is the IPv4 one. */
export function network(ip) {
  const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1]; if (v4) return v4; if (!net.isIPv6(ip)) return ip;
  const [a, b] = ip.split('%')[0].toLowerCase().split('::'), L = a ? a.split(':') : [], R = b ? b.split(':') : []; if (b !== undefined) { const wide = R.at(-1)?.includes('.') ? 1 : 0; while (L.length + R.length + wide < 8) L.push('0'); }
  return [...L, ...R].slice(0, 4).map(h => h.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}
/** The address a request came from. Behind trusted proxies, x-forwarded-for is read trustProxy hops in from the right (the entry the nearest trusted proxy wrote); 0 or false means the socket's own address. Used for both the per-address limits and the connection cap, so they agree. */
export const clientIp = (headers, address, trustProxy) => { const f = trustProxy && headers['x-forwarded-for']; return network((typeof f === 'string' && f.split(',').at(-1 * (trustProxy === true ? 1 : trustProxy))?.trim()) || address); };
