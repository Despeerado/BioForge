import { loadImage, createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
const [dir, out, cols, cw, ...slugs] = process.argv.slice(2);
const C = +cols,
	W = +cw;
const ims = [];
for (const s of slugs) ims.push(await loadImage(`${dir}/${s}.png`));
const hs = ims.map((i) => Math.round((i.height * W) / i.width));
const rows = Math.ceil(ims.length / C);
const rh = Math.max(...hs);
const c = createCanvas(C * W, rows * rh),
	g = c.getContext('2d');
g.fillStyle = '#bbb';
g.fillRect(0, 0, c.width, c.height);
ims.forEach((im, i) => {
	g.fillStyle = '#fff';
	g.fillRect((i % C) * W, Math.floor(i / C) * rh, W, hs[i]);
	g.drawImage(im, (i % C) * W, Math.floor(i / C) * rh, W, hs[i]);
});
fs.writeFileSync(out, c.toBuffer('image/png'));
