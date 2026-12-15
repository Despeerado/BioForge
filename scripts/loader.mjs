import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf-8'));

function readEnv() {
	const env = { ...process.env };
	try {
		for (const line of readFileSync(new URL('../.env', import.meta.url), 'utf-8').split('\n')) {
			const match = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
			if (match && !(match[1] in process.env)) env[match[1]] = match[2];
		}
	} catch {
		// .env is optional
	}
	return env;
}

const env = readEnv();
const user = env.GITHUB_USER || '<GITHUB_USER>';
const repo = env.GITHUB_REPO || 'BioForge';
const base = `https://cdn.jsdelivr.net/gh/${user}/${repo}@v${pkg.version}/dist`;
// Preload písem šablony: Source Sans 3 400 (text) a 600 (menu, tlačítka) jsou nad ohybem na všech stránkách a jejich
// pozdní výměna za webové písmo posouvala obsah (CLS). Každé další písmo (700, Exo 2 700 nadpisy) je ~40 až 70 kB
// navíc, které v měření zpozdilo první vykreslení, proto jen dvě. Cesty jsou z font-face/source-sans-3.css a exo-2.css
// v šabloně; crossorigin musí být, jinak se písmo stáhne podruhé. Při změně písem v návrháři upravit.
const fontBase = 'https://cdn.myshoptet.com/prj/dist/master/cms/templates/frontend_templates/shared/fonts';
const fonts = ['source-sans-3/source-sans-3-400', 'source-sans-3/source-sans-3-600'];
const fontLinks = fonts.map((font) => `<link rel="preload" as="font" type="font/woff2" href="${fontBase}/${font}.woff2" crossorigin>`).join('\n');

console.log(`<!-- my-eshop:start -->
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
${fontLinks}
<link rel="stylesheet" href="${base}/my-eshop.css">
<script src="${base}/my-eshop.js" defer></script>
<!-- my-eshop:end -->`);
