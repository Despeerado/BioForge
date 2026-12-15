// Zkopíruje hlavní obrázky (1600 px) z OUT_DIR do tools/product-images/upload/ pro ruční nahrání do adminu.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, OUT_DIR } from './paths.mjs';

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'products.json'), 'utf8'));
const target = path.join(ROOT, 'upload');
fs.mkdirSync(target, { recursive: true });
// Nejdřív ověřit celou sadu, ať v upload/ nezůstane polovina nových a polovina starých obrázků
const missing = data.products.filter((p) => !fs.existsSync(path.join(OUT_DIR, `${p.slug}.png`))).map((p) => p.slug);
if (missing.length) {
	console.error(`Chybí vyrenderované obrázky (${OUT_DIR}): ${missing.join(', ')}`);
	process.exit(1);
}
for (const p of data.products) {
	fs.copyFileSync(path.join(OUT_DIR, `${p.slug}.png`), path.join(target, `${p.slug}.png`));
	console.log('upload', p.slug);
}
