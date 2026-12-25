// Converts Instagram originals in /source-photos into web-optimised WebP files + a manifest.
import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

const SRC = 'source-photos';
const OUT = 'public/img';
fs.mkdirSync(OUT, { recursive: true });

// Instagram post code -> series info
const SERIES = {
  'DhRQr29jFB6': { cat: 'family', series: 'A Walk Through the Leaves', place: 'Finland', date: '2026-12-22' },
  'DhROe6VjO4n': { cat: 'family', series: 'Golden Autumn', place: 'Finland', date: '2026-12-22' },
  'Dc-qsTRjCI5': { cat: 'portraits', series: 'Love in Bloom', place: 'Finland', date: '2026-09-07' },
  'Dc7F9DejIcf': { cat: 'couples', series: 'A Sunflower Evening', place: 'Helsinki', date: '2026-09-05' },
  'Dd9P_15jLtH': { cat: 'couples', series: 'A Little Sunshine', place: 'Finland', date: '2026-10-01' },
  'DdG8ATFDEjz': { cat: 'portraits', series: 'Framed by Flowers', place: 'Espoo', date: '2026-09-10' },
  'DdXLDjWDPwU': { cat: 'portraits', series: 'Sunflower Portraits', place: 'Finland', date: '2026-09-16' },
  'DdVsx4iDKEj': { cat: 'creative', series: 'Forest Fairy, Fox Edition', place: 'Uusimaa', date: '2026-09-15' },
  'DdsLD4TjFfq': { cat: 'family', series: 'Little Pieces of Forever', place: 'Helsinki region', date: '2026-09-24' },
  'DdswiigDGTL': { cat: 'family', series: 'Autumn Through Little Eyes', place: 'Helsinki region', date: '2026-09-24' },
  'DcVgt4RDE6k': { cat: 'family', series: 'Springtime Magic', place: 'Finland', date: '2026-08-22' },
  'DcKKk6_DPRB': { cat: 'milestones', series: 'Blooming into 11 Months', place: 'Finland', date: '2026-08-17' },
  'DcKHBL9DKnK': { cat: 'milestones', series: 'Almost One', place: 'Finland', date: '2026-08-17' },
};

const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.jpg') && f !== 'logo.jpg').sort((a, b) => {
  const [ca, ia] = a.replace('.jpg', '').split(/_(?=\d+$)/);
  const [cb, ib] = b.replace('.jpg', '').split(/_(?=\d+$)/);
  return ca === cb ? +ia - +ib : ca.localeCompare(cb);
});

const manifest = [];
for (const f of files) {
  const base = f.replace('.jpg', '');
  const [code, idx] = base.split(/_(?=\d+$)/);
  const info = SERIES[code];
  const id = `${info.cat}-${code.toLowerCase().replace(/[^a-z0-9]/g, '')}-${idx}`;
  // Cut off the white borders some posts carry to fit Instagram's frame.
  const { data, info: meta } = await sharp(path.join(SRC, f)).rotate().trim({ background: '#ffffff', threshold: 14 }).png({ compressionLevel: 1 }).toBuffer({ resolveWithObject: true });
  const orig = await sharp(path.join(SRC, f)).metadata();
  if (meta.width !== orig.width || meta.height !== orig.height) console.log('trimmed', id, `${orig.width}x${orig.height} -> ${meta.width}x${meta.height}`);
  const img = sharp(data);
  await img.clone().resize({ width: 1800, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}/${id}-lg.webp`);
  await img.clone().resize({ width: 720, withoutEnlargement: true }).webp({ quality: 74 }).toFile(`${OUT}/${id}-sm.webp`);
  manifest.push({ id, code, idx: +idx, ...info, w: meta.width, h: meta.height });
}
await sharp(path.join(SRC, 'logo.jpg')).resize(300).webp({ quality: 90 }).toFile(`${OUT}/ati-portrait.webp`);
fs.writeFileSync('src/photos.json', JSON.stringify(manifest, null, 1));
console.log('optimised', manifest.length, 'photos');
