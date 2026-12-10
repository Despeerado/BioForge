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

console.log(`<!-- my-eshop:start -->
<link rel="stylesheet" href="${base}/my-eshop.css">
<script src="${base}/my-eshop.js" defer></script>
<!-- my-eshop:end -->`);
