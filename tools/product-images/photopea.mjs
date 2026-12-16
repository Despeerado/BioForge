// node tools/product-images/photopea.mjs <jar|bottle|sachet> [slug...]
// Photopea API v headless Chromiu: nahradí obsah Smart Objectu etiketou, upraví pozadí a vodoznak, exportuje PNG a ořízne do 1600.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { createCanvas } from '@napi-rs/canvas';
import { post } from './post.mjs';
import { ROOT, OUT_DIR, MOCKUP_DIR, WORK } from './paths.mjs';
const OUT = OUT_DIR;
const M = MOCKUP_DIR + '/';
const data = JSON.parse(fs.readFileSync(ROOT + '/products.json', 'utf8'));
const { surface, pine } = data.tokens;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
const col = (h) => {
	const [r, g, b] = rgb(h);
	return `var c=new SolidColor();c.rgb.red=${r};c.rgb.green=${g};c.rgb.blue=${b};`;
};
const fillLayer = (sel, hex) => `var d=app.activeDocument;${sel}d.activeLayer=L;${col(hex)}d.selection.selectAll();d.selection.fill(c);d.selection.deselect();`;
const CFG = {
	jar: {
		psd: 'Free_Protein_Supplement_Jar_Mockup_02.psd',
		big: true,
		so: ['Mockup', 'Mockup_1'],
		bbox: [1377, 539, 3616, 4446],
		fill: 0.82,
		pre: [
			`var d=app.activeDocument;d.layers.getByName('Mockupfree.co').visible=false;d.layerSets.getByName('Master adjustments').visible=false;var b=d.layerSets.getByName('BG');b.layers.getByName('Shadow').visible=false;b.layers.getByName('Light').visible=false;`,
			fillLayer(`var L=d.layerSets.getByName('BG').layers.getByName('Color BG');`, surface),
			fillLayer(`var L=d.layerSets.getByName('Mockup').layers.getByName('Color_1');`, pine),
			`var d=app.activeDocument;d.activeLayer=d.layerSets.getByName('Mockup').layers.getByName('Shadows');d.selection.select([[4300,3050],[4950,3050],[4950,3500],[4300,3500]]);d.selection.clear();d.selection.deselect();`,
		],
	},
	bottle: { psd: 'Amber_Jar_with_Capsules_1.psd', so: ['Label', 'Design'], bbox: [1407, 512, 2592, 2656], fill: 0.82, pre: [fillLayer(`var L=d.layers.getByName('Background');`, surface)] },
	sachet: {
		psd: '221 Free Snack Sachet Mockup.psd',
		so: ['3d', '001', 'w1'],
		bbox: [1024, 1106, 2975, 1895],
		fill: 0.8,
		bgSO: ['3d', 'bg'],
		shadow: { dy: 34, blur: 34, alpha: 0.28, inset: 30 },
		pre: [`var d=app.activeDocument;d.layerSets.getByName('Color Correction').visible=false;d.layerSets.getByName('3d').layers.getByName('Shadow').visible=false;`],
	},
};
const pack = process.argv[2];
const cfg = CFG[pack];
const want = process.argv.slice(3);
const prods = [...data.products, ...(data.backs ?? [])].filter((p) => p.pack === pack && (want.length ? want.includes(p.slug) : !p.template));
// Kontrola argumentů před spuštěním prohlížeče (otevření PSD trvá minuty)
if (!cfg) {
	console.error(`Použití: npm run images:render -- <${Object.keys(CFG).join('|')}> [slug...]`);
	process.exit(2);
}
const unknown = want.filter((slug) => !prods.some((p) => p.slug === slug));
if (unknown.length || !prods.length) {
	console.error(`Neznámý slug pro obal ${pack}: ${unknown.join(', ') || '(žádný produkt)'}`);
	console.error(
		`Dostupné: ${data.products
			.filter((p) => p.pack === pack)
			.map((p) => p.slug)
			.join(', ')}`,
	);
	process.exit(2);
}
fs.mkdirSync(WORK + '/raw', { recursive: true });
const b = await chromium.launch({ headless: true });
// Prohlížeč se zavře i při chybě
try {
	const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
	await pg.goto('file://' + ROOT + '/host.html');
	await pg.waitForFunction(() => window.msgs.includes('done'), null, { timeout: 60000 });
	const run = async (script, t = 180000) => {
		const before = await pg.evaluate(() => window.msgs.length);
		await pg.evaluate((s) => window.send(s), script);
		await pg.waitForFunction((b0) => window.msgs.slice(b0).includes('done'), before, { timeout: t });
		const m = (await pg.evaluate((b0) => window.msgs.slice(b0), before)).filter((x) => x !== 'done');
		if (m.length) console.log('  >', m.join(' | ').slice(0, 200));
		return m;
	};
	const waitOpen = async (before) => pg.waitForFunction((b0) => window.msgs.slice(b0).includes('done'), before, { timeout: 900000 });
	const openFile = async (file) => {
		const before = await pg.evaluate(() => window.msgs.length);
		const buf = fs.readFileSync(file);
		const CH = 16 * 1024 * 1024;
		await pg.evaluate((n) => {
			window.big = new Uint8Array(n);
		}, buf.length);
		for (let o = 0; o < buf.length; o += CH)
			await pg.evaluate(
				([o, s]) => {
					const bin = atob(s);
					for (let i = 0; i < bin.length; i++) window.big[o + i] = bin.charCodeAt(i);
				},
				[o, buf.subarray(o, o + CH).toString('base64')],
			);
		await pg.evaluate(() => window.send(window.big.buffer));
		await waitOpen(before);
		await pg.evaluate(() => {
			window.big = null;
		});
	};
	const sel = (p) =>
		`var d=app.activeDocument;var g=d;${p
			.slice(0, -1)
			.map((n) => `g=g.layerSets.getByName('${n}');`)
			.join('')}d.activeLayer=g.layers.getByName('${p.at(-1)}');`;
	const replaceSO = async (soPath, labelFile) => {
		await run(sel(soPath) + `executeAction(stringIDToTypeID('placedLayerEditContents'),undefined,DialogModes.NO);`, 60000);
		await pg.waitForTimeout(2500);
		const m = await run(`app.echoToOE('docs '+app.documents.length+' '+app.activeDocument.name);`);
		if (!/docs 2/.test(m.join())) throw new Error('SO se neotevřel: ' + m.join());
		await openFile(labelFile);
		await run(`app.activeDocument.selection.selectAll();app.activeDocument.selection.copy();app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);`);
		await run(`var d=app.activeDocument;d.paste();while(d.layers.length>1){d.layers[d.layers.length-1].remove();}app.echoToOE('SO layers '+d.layers.length);`);
		await run(`app.activeDocument.save();`, 60000);
		await pg.waitForTimeout(2500);
		await run(`app.activeDocument.close(SaveOptions.DONOTSAVECHANGES);app.echoToOE('parent '+app.activeDocument.name+' '+app.documents.length);`);
		await pg.waitForTimeout(1500);
	};
	const exportPng = async (file) => {
		const before = await pg.evaluate(() => window.msgs.length);
		await pg.evaluate(() => window.send('app.activeDocument.saveToOE("png");'));
		await pg.waitForFunction((b0) => window.msgs.slice(b0).some((m) => m && m.buf), before, { timeout: 300000 });
		const n = await pg.evaluate(() => window.lastBuf.byteLength);
		const parts = [];
		const CH = 8 * 1024 * 1024;
		for (let o = 0; o < n; o += CH)
			parts.push(
				Buffer.from(
					await pg.evaluate(
						([o, c]) => {
							const u = new Uint8Array(window.lastBuf, o, Math.min(c, window.lastBuf.byteLength - o));
							let s = '';
							for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192));
							return btoa(s);
						},
						[o, CH],
					),
					'base64',
				),
			);
		fs.writeFileSync(file, Buffer.concat(parts));
	};
	console.log('otevírám', cfg.psd);
	await openFile(M + cfg.psd);
	for (const s of cfg.pre) await run(s);
	if (cfg.bgSO) {
		const c = createCanvas(4000, 3000),
			g = c.getContext('2d');
		g.fillStyle = surface;
		g.fillRect(0, 0, 4000, 3000);
		fs.writeFileSync(WORK + '/raw/bg-solid.png', c.toBuffer('image/png'));
		await replaceSO(cfg.bgSO, WORK + '/raw/bg-solid.png');
	}
	for (const p of prods) {
		console.log('produkt', p.slug);
		await replaceSO(cfg.so, `${OUT}/etikety/${p.slug}.png`);
		const raw = WORK + `/raw/${p.slug}.png`;
		await exportPng(raw);
		await post(raw, `${OUT}/${p.slug}`, cfg.bbox, cfg.fill, cfg.shadow);
		console.log('hotovo', p.slug);
	}
} finally {
	await b.close();
}
