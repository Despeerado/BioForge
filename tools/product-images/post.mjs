import { loadImage, createCanvas } from '@napi-rs/canvas';
import fs from 'node:fs';
// vycentruje bbox produktu do čtverce 1600 (produkt zabírá `fill` větší strany) + náhled 600
export async function post(inp, outBase, [x0, y0, x1, y1], fill, shadow) {
	let im = await loadImage(inp);
	if (shadow) {
		const c = createCanvas(im.width, im.height),
			g = c.getContext('2d');
		g.drawImage(im, 0, 0);
		const sh = createCanvas(im.width, im.height),
			sg = sh.getContext('2d');
		sg.filter = `blur(${shadow.blur}px)`;
		sg.fillStyle = `rgba(22,36,32,${shadow.alpha})`;
		sg.beginPath();
		sg.roundRect(x0 + shadow.inset, y0 + shadow.dy + shadow.inset, x1 - x0 - 2 * shadow.inset, y1 - y0 - 2 * shadow.inset, 30);
		sg.fill();
		g.save();
		g.beginPath();
		g.rect(0, 0, im.width, im.height);
		g.roundRect(x0 + 4, y0 + 4, x1 - x0 - 8, y1 - y0 - 8, 20);
		g.clip('evenodd');
		g.globalCompositeOperation = 'multiply';
		g.drawImage(sh, 0, 0);
		g.restore();
		im = c;
	}
	const big = Math.max(x1 - x0, y1 - y0),
		side = Math.round(big / fill),
		cx = (x0 + x1) / 2,
		cy = (y0 + y1) / 2;
	const o = createCanvas(1600, 1600),
		g = o.getContext('2d');
	g.imageSmoothingQuality = 'high';
	g.fillStyle = '#eff4f1';
	g.fillRect(0, 0, 1600, 1600);
	g.drawImage(im, cx - side / 2, cy - side / 2, side, side, 0, 0, 1600, 1600);
	fs.writeFileSync(outBase + '.png', o.toBuffer('image/png'));
	const t = createCanvas(600, 600),
		tg = t.getContext('2d');
	tg.imageSmoothingQuality = 'high';
	tg.drawImage(o, 0, 0, 600, 600);
	fs.writeFileSync(outBase + '-600.png', t.toBuffer('image/png'));
}
