// Potvrzení po přidání do košíku: nativní hláška Shoptetu (`.messages .msg-success`) zůstává jediná odezva
// (rozhodnutí 2026-12-11, druhý toast by se zdvojil), komponenta ji jen obohatí o náhled přidaného produktu
// (miniatura a název z karty nebo detailu, ze kterých formulář odešel). Bez JS je hláška nativní.
// Styly: src/styles/components/_messages.scss.

const BLOCK = 'me-msg-preview';
const FRESH_MS = 15_000;

export interface AddedProduct {
	name: string;
	image: string | null;
	at: number;
}

let last: AddedProduct | null = null;

/** Produkt z formuláře Do košíku: karta výpisu (`.p`) nebo detail (`.p-detail`). Bez názvu null. */
export function readAddedProduct(form: HTMLFormElement, now: number = Date.now()): AddedProduct | null {
	const scope = form.closest<HTMLElement>('.p, .p-detail');
	if (!scope) return null;
	const nameNode = scope.querySelector('[data-testid="productCardName"]') ?? scope.querySelector('h1') ?? document.querySelector('.p-detail-inner-header h1');
	const name = nameNode?.textContent?.replace(/\s+/g, ' ').trim();
	if (!name) return null;
	const img = scope.querySelector<HTMLImageElement>('a.image img, .p-main-image img, .p-image img');
	const src = img?.currentSrc || img?.getAttribute('src') || '';
	const usable = src !== '' && !src.startsWith('data:') && !src.includes('missing_images');
	return { name, image: usable ? src : null, at: now };
}

export function buildPreview(product: AddedProduct): HTMLElement {
	const root = document.createElement('span');
	root.className = BLOCK;
	if (product.image) {
		const img = document.createElement('img');
		img.className = `${BLOCK}__image`;
		img.src = product.image;
		img.alt = '';
		img.width = 48;
		img.height = 48;
		root.append(img);
	}
	const name = document.createElement('span');
	name.className = `${BLOCK}__name`;
	name.textContent = product.name;
	root.append(name);
	return root;
}

/** Přidá náhled do úspěšné hlášky; idempotentní, bez čerstvého produktu nic nedělá. */
export function enrichMessages(root: ParentNode = document, now: number = Date.now()): boolean {
	if (!last || now - last.at > FRESH_MS) return false;
	let changed = false;
	for (const msg of root.querySelectorAll<HTMLElement>('.messages .msg-success')) {
		if (msg.querySelector(`.${BLOCK}`) || !msg.textContent?.trim()) continue;
		(msg.querySelector<HTMLElement>('.container') ?? msg).append(buildPreview(last));
		changed = true;
	}
	return changed;
}

export function initCartConfirm(): void {
	const root = document.documentElement;
	if (root.dataset.meCartConfirm === '1') return;
	root.dataset.meCartConfirm = '1';
	// Capture: zapamatuje produkt dřív, než Shoptet odešle formulář přes Ajax
	document.addEventListener(
		'submit',
		(event) => {
			const form = event.target;
			if (form instanceof HTMLFormElement && form.querySelector('input[name="productId"]') && form.action.includes('addCartItem')) last = readAddedProduct(form);
		},
		true,
	);
	let queued = false;
	new MutationObserver(() => {
		if (queued) return;
		queued = true;
		requestAnimationFrame(() => {
			queued = false;
			enrichMessages();
		});
	}).observe(document.body, { childList: true, subtree: true, characterData: true });
}

/** Jen pro testy. */
export function resetCartConfirm(): void {
	last = null;
}
