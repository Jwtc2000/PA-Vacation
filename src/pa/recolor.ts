/** Lets one stylesheet wear two looks. The original's CSS writes many of its colours and its heading font out by hand; at build time (vite.config.ts) this turns each into the
 *  variable it stands for, so the theme can change it and upstream's files stay as upstream wrote them. On the campus every variable still holds the original's value. */
const VAR: Record<string, string> = { '4b2e83': 'purple', e8c547: 'gold', '1b1133': 'ink', '241a3c': 'ink', '17102b': 'ink', '2b1d4d': 'ink2', c9b8f2: 'lav', f4f2ee: 'paper', e9e4d8: 'paper2', cfc6ad: 'rule' };
const RGB: Record<string, string> = { '27,17,51': 'ink', '17,10,34': 'ink', '232,197,71': 'gold' };
const mix = (v: string, a: number) => `color-mix(in srgb,var(--${v}) ${+(a * 100).toFixed(1)}%,transparent)`;
export function recolor(css: string): string {
  return css.replace(/(--[\w-]+\s*:\s*)?(#[\da-f]{8}|#[\da-f]{6}|rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\))(?![\da-f])/gi, (all, decl: string | undefined, col: string, r, g, b, a) => {
    if (decl) return all; // where a variable gets its value
    if (r) { const v = RGB[`${r},${g},${b}`]; return v ? mix(v, +a) : all; }
    const v = VAR[col.slice(1, 7).toLowerCase()]; if (!v) return all; return col.length === 9 ? mix(v, parseInt(col.slice(7), 16) / 255) : `var(--${v})`;
  }).replace(/(--[\w-]+\s*:\s*)?["']Bricolage Grotesque Variable["']/g, (all, decl: string | undefined) => decl ? all : 'var(--disp)');
}
/** The Vite plugin: only the game's own stylesheets. */
export const recolorPlugin = { name: 'recolor', enforce: 'pre' as const, transform(code: string, id: string) { return /\/src\/[^?]*\.css(\?|$)/.test(id) && !/theme\.css/.test(id) ? { code: recolor(code), map: null } : null; } };
