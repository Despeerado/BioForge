import { onShoptet } from '../core/shoptet';
import { readDetailName } from './favorite-button';

// Plovoucí lišta „Do košíku“ na detailu produktu pro mobil (do 767 px; od 768 px ji CSS skryje).
// Zobrazí se, když nativní tlačítko košíku odjede nad okno. Klik spustí nativní tlačítko (Shoptet pak
// přidá do košíku po svém), u produktu s nezvolenou variantou posune na výběr varianty. Cena a název
// se čtou z DOM detailu, takže lišta nic nevymýšlí. Lišta stojí nad cookie lištou, dokud je otevřená,
// a respektuje safe-area-inset-bottom. Patička dostane odsazení (data-me-sticky-cart na body), aby ji lišta nepřekryla.
// Styly: src/styles/components/_sticky-cart.scss.

const BLOCK = 'me-sticky-cart';
const BUTTON_SELECTOR = '.p-detail .add-to-cart-button';
const COOKIE_SELECTOR = '[data-testid="cookiesPopup"]';
const VARIANT_SELECTOR = '#simple-variants-select, .variant-list select, .variant-list input';
const PRICE_VISIBLE = '.p-final-price-wrapper .price-final-holder:not(.no-display)';
const LABEL = 'Do košíku';

export interface StickyCartHandle {
	readonly bar: HTMLElement;
	destroy(): void;
}

/** Cena z detailu bez jednotky („od 799 Kč“), mezery sjednocené; prázdný řetězec, když cena chybí. */
export function readPriceText(root: ParentNode = document): string {
	const node = root.querySelector<HTMLElement>(PRICE_VISIBLE) ?? root.querySelector<HTMLElement>('.p-final-price-wrapper .price-final');
	if (!node) return '';
	const copy = node.cloneNode(true) as HTMLElement;
	copy.querySelectorAll('.pr-list-unit, .no-display').forEach((unit) => unit.remove());
	return copy.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

/** Varianta je potřeba zvolit: Shoptet drží na body třídu disabled-add-to-cart nebo je výběr prázdný. */
export function needsVariant(root: Document = document): boolean {
	if (!root.querySelector(VARIANT_SELECTOR)) return false;
	if (root.body.classList.contains('disabled-add-to-cart')) return true;
	const select = root.querySelector<HTMLSelectElement>('#simple-variants-select, .variant-list select');
	return !!select && select.value === '';
}

function scrollToVariant(root: Document): void {
	// Nativní select je po nasazení volby varianty skrytý (display: none), cílem je první přepínač
	const target = root.querySelector<HTMLElement>('.me-variants input:not(:disabled)') ?? root.querySelector<HTMLElement>(VARIANT_SELECTOR);
	if (!target) return;
	const behavior = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
	target.scrollIntoView({ block: 'center', behavior });
	target.focus({ preventScroll: true });
}

function buildBar(): { bar: HTMLElement; name: HTMLElement; price: HTMLElement; button: HTMLButtonElement } {
	const bar = document.createElement('div');
	bar.className = BLOCK;
	bar.setAttribute('role', 'region');
	bar.setAttribute('aria-label', 'Rychlý nákup');
	const info = document.createElement('div');
	info.className = `${BLOCK}__info`;
	const name = document.createElement('p');
	name.className = `${BLOCK}__name`;
	const price = document.createElement('p');
	price.className = `${BLOCK}__price`;
	info.append(name, price);
	const button = document.createElement('button');
	button.type = 'button';
	button.className = `${BLOCK}__button`;
	button.textContent = LABEL;
	bar.append(info, button);
	return { bar, name, price, button };
}

function setShown(bar: HTMLElement, shown: boolean): void {
	bar.dataset.meShown = String(shown);
	// Skrytá lišta nesmí jít tabulátorem ani číst čtečkou
	bar.toggleAttribute('inert', !shown);
	bar.setAttribute('aria-hidden', String(!shown));
}

/** Odsazení od spodku podle otevřené cookie lišty (její horní hrana nad dolním okrajem okna). */
export function cookieOffset(popup: Element | null): number {
	if (!popup?.isConnected) return 0;
	const rect = popup.getBoundingClientRect();
	if (rect.height === 0) return 0;
	return Math.max(0, Math.round(window.innerHeight - rect.top));
}

export function initStickyCartBar(root: Document = document): StickyCartHandle | null {
	const existing = root.querySelector<HTMLElement>(`.${BLOCK}`);
	const nativeButton = root.querySelector<HTMLElement>(BUTTON_SELECTOR);
	if (existing || !nativeButton) return null;

	const { bar, name, price, button } = buildBar();
	name.textContent = readDetailName(root);
	const syncPrice = (): void => {
		const text = readPriceText(root);
		price.textContent = text;
		price.hidden = text === '';
	};
	syncPrice();
	setShown(bar, false);
	root.body.append(bar);
	root.body.dataset.meStickyCart = '';

	const cleanups: Array<() => void> = [];

	// Zobrazení: nativní tlačítko je nad oknem (odjelo). Pod oknem (ještě nedoscrollováno) lišta zůstává skrytá.
	if (typeof IntersectionObserver !== 'undefined') {
		const observer = new IntersectionObserver((entries) => {
			const entry = entries[entries.length - 1];
			if (entry) setShown(bar, !entry.isIntersecting && entry.boundingClientRect.top < 0);
		});
		observer.observe(nativeButton);
		cleanups.push(() => observer.disconnect());
	}

	// Cena se mění při výběru varianty
	const priceWrapper = root.querySelector('.p-final-price-wrapper');
	if (priceWrapper && typeof MutationObserver !== 'undefined') {
		const mutations = new MutationObserver(syncPrice);
		mutations.observe(priceWrapper, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'], characterData: true });
		cleanups.push(() => mutations.disconnect());
	}
	for (const event of ['ShoptetVariantAvailable', 'ShoptetVariantUnavailable', 'ShoptetDOMContentChanged'] as const) {
		cleanups.push(onShoptet(event, syncPrice));
	}

	// Cookie lišta: dokud je otevřená, lišta stojí nad ní
	const syncCookie = (): void => {
		bar.style.setProperty('--me-sticky-cart-lift', `${cookieOffset(root.querySelector(COOKIE_SELECTOR))}px`);
	};
	syncCookie();
	window.addEventListener('resize', syncCookie);
	cleanups.push(() => window.removeEventListener('resize', syncCookie));
	if (typeof MutationObserver !== 'undefined') {
		const cookieWatch = new MutationObserver(syncCookie);
		cookieWatch.observe(root.body, { childList: true });
		cleanups.push(() => cookieWatch.disconnect());
	}
	const popup = root.querySelector(COOKIE_SELECTOR);
	if (popup && typeof ResizeObserver !== 'undefined') {
		const resize = new ResizeObserver(syncCookie);
		resize.observe(popup);
		cleanups.push(() => resize.disconnect());
	}

	button.addEventListener('click', () => {
		if (needsVariant(root)) {
			scrollToVariant(root);
			return;
		}
		(root.querySelector<HTMLElement>(BUTTON_SELECTOR) ?? nativeButton).click();
	});

	return {
		bar,
		destroy() {
			for (const cleanup of cleanups.splice(0)) cleanup();
			bar.remove();
			delete root.body.dataset.meStickyCart;
		},
	};
}
