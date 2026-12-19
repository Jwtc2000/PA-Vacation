/** Builds the fork's secret car from the "midlife crisis" coupe (car7, CC BY 4.0, Comrade1280): same mesh, with the paint in its picture turned from red to blue.
 *  usage: node tools/make_secret_car.mjs   Writes public/assets/models/x/uwfm.glb. */
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp';
await MeshoptDecoder.ready; await MeshoptEncoder.ready; const dir = new URL('../public/assets/models/x/', import.meta.url).pathname;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const d = await io.read(dir + 'car7.glb'), root = d.getRoot();
// The body paint is the top left of the picture; the lamps and wheels below and beside it keep their colours.
for (const t of root.listTextures()) { const im = t.getImage(), { width, height } = await sharp(im).metadata(), box = { left: 0, top: 0, width: Math.round(width * .47), height: Math.round(height * .47) };
  const paint = await sharp(im).extract(box).modulate({ hue: 240, saturation: 1.3 }).toBuffer(); t.setImage(await sharp(im).composite([{ input: paint, left: 0, top: 0 }]).webp({ quality: 90 }).toBuffer()); }
for (const x of [...root.listNodes(), ...root.listMeshes(), ...root.listMaterials()]) if (x.getName() === 'car7') x.setName('uwfm');
await io.write(dir + 'uwfm.glb', d); console.log('wrote uwfm.glb');
