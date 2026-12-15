// Štítek slevy na kartách produktů. Shoptet ho vykresluje jako jeden prvek `.flag-discount` ve skupině
// `.flags-extra` ("od 149 Kč až –13 %", v něm `.price-standard` a `.price-save`) a přes spodek obrázku. Komponenta
// z něj dělá malý štítek "až –13 %" mezi ostatními štítky (Akce, Vegan, Tip) a původní cenu ("od 149 Kč", text
// před slovem "až") přesune přeškrtnutou k ceně karty. Texty jen přesouvá, nic nevymýšlí; slova "od" a "až"
// zůstávají, aby sleva u variant nevypadala jako pevná. Karta bez ceny nebo s jiným tvarem textu se nemění.
// Bez JS zůstává nativní štítek (styly _flags.scss). Idempotentní (data-me-discount), karty vkládá i JS, proto
// pozorovatel změn. Styly: src/styles/components/_flags.scss.

const FLAG_SELECTOR = '.flags.flags-extra .flag.flag-discount:not([data-me-discount])';

export interface DiscountParts {
	/** Původní cena včetně předpony ("od 149 Kč"), text před slovem "až". */
	standard: string;
	/** Procenta ("–13 %"). */
	save: string;
}

/** Rozloží text štítku "od 149 Kč až –13 %"; null, když má jiný tvar. */
export function readDiscount(flag: Element): DiscountParts | null {
	const text = flag.textContent?.replace(/\s+/g, ' ').trim() ?? '';
	const save = flag.querySelector('.price-save')?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
	const match = /^(.+?)\s+až\s+(.+)$/u.exec(text);
	if (!match?.[1] || !save || !match[2]?.includes(save) || !flag.querySelector('.price-standard')) return null;
	return { standard: match[1], save };
}

function groupFor(image: Element): HTMLElement {
	let group = image.querySelector<HTMLElement>(':scope > .flags.flags-default');
	if (!group) {
		group = document.createElement('div');
		group.className = 'flags flags-default';
		image.prepend(group);
	}
	return group;
}

/** Přestaví štítek slevy na jedné kartě; vrací, jestli se karta změnila. */
export function enhanceDiscount(flag: HTMLElement): boolean {
	const card = flag.closest<HTMLElement>('.product');
	const image = flag.closest<HTMLElement>('a.image');
	const prices = card?.querySelector<HTMLElement>('.prices');
	const parts = readDiscount(flag);
	if (!card || !image || !prices || !parts) return false;

	const old = document.createElement('del');
	old.className = 'price-standard me-price-old';
	old.textContent = parts.standard;
	const final = prices.querySelector('.price-final');
	if (final) final.after(old);
	else prices.append(old);

	const extra = flag.parentElement;
	flag.textContent = `až ${parts.save}`;
	flag.dataset.meDiscount = '1';
	groupFor(image).append(flag);
	if (extra && extra.children.length === 0) extra.remove();
	return true;
}

/** Přestaví všechny karty v kořeni; idempotentní. */
export function initDiscountFlags(root: ParentNode = document): void {
	for (const flag of root.querySelectorAll<HTMLElement>(FLAG_SELECTOR)) enhanceDiscount(flag);
}

/** Karty vkládá i JS (Oblíbené, Hodí se k, karusely, další produkty ve výpisu), proto pozorovatel změn. */
export function watchDiscountFlags(root: HTMLElement = document.body): void {
	if (root.dataset.meDiscountWatch === '1') return;
	root.dataset.meDiscountWatch = '1';
	let queued = false;
	const run = (): void => {
		queued = false;
		initDiscountFlags(root);
	};
	new MutationObserver((mutations) => {
		if (queued || !mutations.some((m) => m.addedNodes.length > 0)) return;
		queued = true;
		requestAnimationFrame(run);
	}).observe(root, { childList: true, subtree: true });
	initDiscountFlags(root);
}
