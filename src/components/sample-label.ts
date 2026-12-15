// Karta bez fotografie: místo plochy s logem typografický „štítek vzorku“ z dat karty (název, balení,
// jedna klíčová hodnota). Nic se nevymýšlí: balení se čte z názvu produktu, hodnota je vlastní štítek
// Shoptetu (např. Vegan) nebo cena za 100 g spočtená z ceny a gramáže v názvu. Štítek je dekorativní
// (aria-hidden), název čte čtečka z odkazu pod obrázkem. Bez JS zůstane tlumené logo (CSS).
// Styly: src/styles/components/_product-card.scss.

const PLACEHOLDER = 'img[data-micro-image*="missing_images"]';
const PACK = /(\d+(?:[.,]\d+)?)\s?(kg|g|ml|l|ks|kapslí|kapsle|tablet|tbl|cps)(?![\p{L}\d])/iu;
// Štítky, které nejsou hodnotou produktu
const SKIP_FLAGS = /^(novinka|akce|sleva|výprodej|tip|nejprodávanější)$/i;

export interface SampleData {
	title: string;
	pack: string | null;
	value: string | null;
}

/** Balení z názvu ("60 g", "1 kg") a název bez něj. */
export function splitPack(name: string): { title: string; pack: string | null; amount: number | null; unit: string | null } {
	const clean = name.replace(/\s+/g, ' ').trim();
	const match = PACK.exec(clean);
	const [whole, amountText, unitText] = match ?? [];
	if (!match || !whole || !amountText || !unitText) return { title: clean, pack: null, amount: null, unit: null };
	const title = `${clean.slice(0, match.index)}${clean.slice(match.index + whole.length)}`
		.replace(/\s+/g, ' ')
		.replace(/[\s,–-]+$/, '')
		.trim();
	return {
		title: title || clean,
		pack: `${amountText} ${unitText.toLowerCase()}`,
		amount: Number(amountText.replace(',', '.')),
		unit: unitText.toLowerCase(),
	};
}

/** Cena za 100 g, jen pro balení v g nebo kg a pevnou cenu (varianta "od" nemá jednoznačné balení). */
export function pricePer100g(price: number, amount: number | null, unit: string | null): string | null {
	if (!amount || amount <= 0 || !Number.isFinite(price) || price <= 0) return null;
	const grams = unit === 'kg' ? amount * 1000 : unit === 'g' ? amount : null;
	if (!grams) return null;
	const per = Math.round((price / grams) * 10000) / 100;
	return `${per.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Kč / 100 g`;
}

export function readSample(card: HTMLElement): SampleData | null {
	const nameNode = card.querySelector('[data-testid="productCardName"]') ?? card.querySelector('a.name');
	const name = nameNode?.textContent?.replace(/\s+/g, ' ').trim();
	if (!name) return null;
	const { title, pack, amount, unit } = splitPack(name);
	const flag = [...card.querySelectorAll<HTMLElement>('.flag')].map((node) => node.textContent?.trim() ?? '').find((text) => text !== '' && !SKIP_FLAGS.test(text));
	let value = flag ?? null;
	if (!value) {
		const offer = card.querySelector<HTMLElement>('[data-micro="offer"]');
		const hasFrom = offer?.querySelector('.price-final small') != null;
		const price = Number(offer?.dataset.microPrice);
		if (!hasFrom) value = pricePer100g(price, amount, unit);
	}
	return { title, pack, value };
}

export function buildSampleLabel(data: SampleData): HTMLElement {
	const label = document.createElement('span');
	label.className = 'me-sample';
	label.setAttribute('aria-hidden', 'true');
	const title = document.createElement('span');
	title.className = 'me-sample__title';
	title.textContent = data.title;
	label.append(title);
	if (data.pack) {
		const pack = document.createElement('span');
		pack.className = 'me-sample__pack';
		pack.textContent = data.pack;
		label.append(pack);
	}
	if (data.value) {
		const value = document.createElement('span');
		value.className = 'me-sample__value';
		value.textContent = data.value;
		label.append(value);
	}
	return label;
}

/** Doplní štítek ke každé kartě bez fotografie; idempotentní. */
export function initSampleLabels(root: ParentNode = document): void {
	for (const img of root.querySelectorAll<HTMLImageElement>(PLACEHOLDER)) {
		const image = img.closest<HTMLElement>('a.image');
		const card = image?.closest<HTMLElement>('.p, .product');
		if (!image || !card || image.querySelector(':scope > .me-sample')) continue;
		const data = readSample(card);
		if (data) image.prepend(buildSampleLabel(data));
	}
}

/** Karty vkládá i JS (Oblíbené, Hodí se k, karusely), proto výpis sleduje pozorovatel změn. */
export function watchSampleLabels(root: HTMLElement = document.body): void {
	if (root.dataset.meSampleWatch === '1') return;
	root.dataset.meSampleWatch = '1';
	let queued = false;
	const run = (): void => {
		queued = false;
		initSampleLabels(root);
	};
	new MutationObserver((mutations) => {
		if (queued || !mutations.some((m) => m.addedNodes.length > 0)) return;
		queued = true;
		requestAnimationFrame(run);
	}).observe(root, { childList: true, subtree: true });
	initSampleLabels(root);
}
