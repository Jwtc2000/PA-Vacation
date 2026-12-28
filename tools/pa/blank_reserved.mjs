/** Writes plain grey squares over the pictures upstream reserves (CONTRIBUTING-PA rule 4), so that its code still finds a file and none of its
 *  reserved artwork is in this fork. Run it after a merge from upstream that changed one of them: node tools/pa/blank_reserved.mjs
 *  tools/pa/check_reserved.mjs fails the build while one of them is still upstream's. */
import sharp from 'sharp';
export const BLANKS = ['public/assets/tex/costco_club_logo.webp', 'public/assets/tex/pnp_logo.webp'];
for (const f of BLANKS) { await sharp({ create: { width: 64, height: 64, channels: 3, background: '#8a8f93' } }).webp({ lossless: true }).toFile(f); console.log(`blank: ${f}`); }
