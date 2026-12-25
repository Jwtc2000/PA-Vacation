/** The game's two typefaces are ours, and upstream's files stay as upstream wrote them: at build time (vite.config.ts) its body face becomes Overpass, drawn after American road signs,
 *  and its headings on canvas become National Park (recolor.ts does the headings in stylesheets). Shop signs keep the wider choice in brands.ts. */
export function letter(code: string, file: string): string {
  const s = code.replaceAll('Figtree Variable', 'Overpass Variable').replace('@fontsource-variable/figtree/index.css', '@fontsource-variable/overpass/wght.css');
  return /src\/pa\/(brands|lettering)\.ts$|\.css$/.test(file) ? s : s.replaceAll('Bricolage Grotesque Variable', 'National Park Variable');
}
/** The Vite plugin: only the game's own files. */
export const letteringPlugin = { name: 'lettering', enforce: 'pre' as const, transform(code: string, id: string) { const f = id.split('?')[0].replace(/\\/g, '/'); return /\/src\/[^?]*\.(ts|css)$/.test(f) && !/pa\/(lettering|recolor|tint)\.ts$/.test(f) && /Figtree|figtree|Bricolage/.test(code) ? { code: letter(code, f), map: null } : null; } };
