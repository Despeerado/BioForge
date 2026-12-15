import { FAVORITES_COUNT_EVENT, getFavorites, initFavoritesSync } from '../core/favorites';
import { onShoptet } from '../core/shoptet';

// Akce v hlavičce: Oblíbené, Účet, Košík (a lupa ve vyhledávání). Košík i účet zůstávají nativní prvky
// Shoptetu (popup košíku a přihlášení řídí delegovaný handler `.toggle-window`), modul k nim jen doplní
// ikony a popisky. Oblíbené Shoptet nemá: odkaz na /oblibene/ s odznakem počtu, počet se nastavuje
// přes `setFavoritesCount()` a událost `me:favorites-count` (vysílá src/core/favorites.ts). Styly: src/styles/layout/_header-actions.scss.

const SVG_NS = 'http://www.w3.org/2000/svg';
const FAVORITES_URL = '/oblibene/';
const SEARCH_PLACEHOLDER = 'Hledat protein, kreatin, vitamín…';

export type HeaderIconName = 'heart' | 'user' | 'cart' | 'search';

// Jednotná sada: 24px, stroke 1.75, kulaté zakončení
const ICON_PATHS: Record<HeaderIconName, string[]> = {
	heart: ['M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z'],
	user: ['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4.5 20.5a7.5 7.5 0 0 1 15 0'],
	cart: ['M3 4h2.4l2.1 11.2h9.9L19.5 8H6.2', 'M9 19.6a.9.9 0 1 0 0 .1', 'M17 19.6a.9.9 0 1 0 0 .1'],
	search: ['M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z', 'M15.3 15.3 20 20'],
};

export function createIcon(name: HeaderIconName): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('width', '24');
	svg.setAttribute('height', '24');
	svg.setAttribute('fill', 'none');
	svg.setAttribute('stroke', 'currentColor');
	svg.setAttribute('stroke-width', '1.75');
	svg.setAttribute('stroke-linecap', 'round');
	svg.setAttribute('stroke-linejoin', 'round');
	svg.setAttribute('aria-hidden', 'true');
	svg.setAttribute('focusable', 'false');
	svg.classList.add('me-icon', `me-icon--${name}`);
	for (const d of ICON_PATHS[name]) {
		const path = document.createElementNS(SVG_NS, 'path');
		path.setAttribute('d', d);
		svg.append(path);
	}
	return svg;
}

/** Počet kusů v košíku z nativního odznaku `<i data-testid="headerCartCount">`; prázdný košík nemá odznak. */
export function readCartCount(cart: Element | null): number {
	const raw = cart?.querySelector('[data-testid="headerCartCount"], i')?.textContent ?? '';
	const count = Number.parseInt(raw.replace(/\s/g, ''), 10);
	return Number.isFinite(count) && count > 0 ? count : 0;
}

/** Cena z nativního `.cart-price`; Shoptet v prázdném košíku vypisuje text "Prázdný košík", ten cenou není. */
export function readCartPrice(cart: Element | null): string {
	if (!cart?.classList.contains('full')) return '';
	return cart.querySelector('.cart-price')?.textContent?.trim() ?? '';
}

function pluralItems(count: number): string {
	if (count === 1) return '1 kus';
	if (count >= 2 && count <= 4) return `${count} kusy`;
	return `${count} kusů`;
}

export function cartLabel(count: number, price: string): string {
	if (count === 0) return 'Nákupní košík, prázdný';
	return price ? `Nákupní košík, ${pluralItems(count)}, ${price}` : `Nákupní košík, ${pluralItems(count)}`;
}

/** Přihlášený uživatel má v horní liště odkaz do klientské sekce, nepřihlášený tlačítko Přihlášení. */
export function findAccountLink(root: ParentNode): HTMLAnchorElement | null {
	return root.querySelector<HTMLAnchorElement>('.top-navigation-bar a[href*="/klient/"], #navigation a[href*="/klient/"]');
}

export function isLoggedIn(root: ParentNode): boolean {
	return findAccountLink(root) !== null || root.querySelector('.top-nav-button-account') !== null;
}

function label(text: string): HTMLSpanElement {
	const span = document.createElement('span');
	span.className = 'me-header-action__label';
	span.textContent = text;
	return span;
}

function iconWrap(name: HeaderIconName, badge = false): HTMLSpanElement {
	const wrap = document.createElement('span');
	wrap.className = 'me-header-action__icon';
	wrap.append(createIcon(name));
	if (badge) {
		const badgeEl = document.createElement('span');
		badgeEl.className = 'me-header-action__badge';
		badgeEl.hidden = true;
		badgeEl.dataset.meFavoritesBadge = '';
		wrap.append(badgeEl);
	}
	return wrap;
}

export function buildFavoritesLink(): HTMLAnchorElement {
	const link = document.createElement('a');
	link.href = FAVORITES_URL;
	link.className = 'me-header-action me-header-action--favorites';
	link.dataset.meFavorites = '';
	link.setAttribute('aria-label', 'Oblíbené');
	link.append(iconWrap('heart', true), label('Oblíbené'));
	return link;
}

export function buildAccountAction(root: ParentNode): HTMLElement {
	const link = findAccountLink(root);
	if (isLoggedIn(root)) {
		const anchor = document.createElement('a');
		anchor.className = 'me-header-action me-header-action--account';
		anchor.href = link?.getAttribute('href') ?? '/klient/';
		anchor.setAttribute('aria-label', 'Můj účet');
		anchor.append(iconWrap('user'), label('Účet'));
		return anchor;
	}
	// Delegovaný handler Shoptetu otevře přihlašovací okno podle data-target, bez vlastního kliku
	const button = document.createElement('button');
	button.type = 'button';
	button.className = 'me-header-action me-header-action--account toggle-window';
	button.dataset.target = 'login';
	button.setAttribute('aria-haspopup', 'dialog');
	button.setAttribute('aria-label', 'Přihlášení');
	button.append(iconWrap('user'), label('Účet'));
	return button;
}

export function setFavoritesCount(count: number, root: ParentNode = document): void {
	const safe = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
	for (const button of root.querySelectorAll<HTMLElement>('[data-me-favorites]')) {
		const badge = button.querySelector<HTMLElement>('[data-me-favorites-badge]');
		if (badge) {
			badge.textContent = String(safe);
			badge.hidden = safe === 0;
		}
		button.setAttribute('aria-label', safe > 0 ? `Oblíbené, ${safe}` : 'Oblíbené');
	}
}

/** Doplní ikonu a popisek do nativního odkazu košíku a aktualizuje popisek čtečky. Idempotentní. */
export function decorateCart(cart: HTMLElement): void {
	if (!cart.querySelector('.me-header-action__icon')) {
		cart.classList.add('me-header-action', 'me-header-action--cart');
		const icon = iconWrap('cart');
		cart.prepend(icon);
		icon.after(label('Košík'));
	}
	const count = readCartCount(cart);
	cart.classList.toggle('me-has-items', count > 0);
	// Čtečka čte aria-label místo vnitřního textu, proto v něm je i počet a cena
	cart.setAttribute('aria-label', cartLabel(count, readCartPrice(cart)));
}

function decorateSearch(): void {
	const form = document.querySelector<HTMLFormElement>('#header .search-form');
	if (!form) return;
	const input = form.querySelector<HTMLInputElement>('input[type="search"]');
	if (input) input.placeholder = SEARCH_PLACEHOLDER;
	const button = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	if (button && !button.querySelector('.me-icon')) {
		button.setAttribute('aria-label', 'Hledat');
		const text = document.createElement('span');
		text.className = 'me-search-submit-text';
		text.textContent = button.textContent;
		button.replaceChildren(createIcon('search'), text);
	}
}

export function initHeaderActions(root: Document = document): void {
	const buttons = root.querySelector<HTMLElement>('#header .navigation-buttons');
	const cart = buttons?.querySelector<HTMLElement>('a.cart-count') ?? null;
	decorateSearch();
	if (!buttons) return;
	if (buttons.dataset.meActions === '1') return;
	// Zjednodušená hlavička objednávky nemá odkaz košíku (Shoptet ho tam nevykresluje): Oblíbené a Účet přesto přibudou,
	// aby hlavička košíku vypadala jako zbytek webu
	if (!cart && !root.body.classList.contains('ordering-process')) return;
	buttons.dataset.meActions = '1';

	if (cart) {
		cart.before(buildFavoritesLink(), buildAccountAction(root));
		decorateCart(cart);
	} else {
		buttons.prepend(buildFavoritesLink(), buildAccountAction(root));
	}
	root.documentElement.dataset.meHeaderActions = '';

	// Shoptet po přidání do košíku přepíše obsah odkazu (cena, odznak), případně celý odkaz
	const refresh = (): void => {
		const current = buttons.querySelector<HTMLElement>('a.cart-count');
		if (current) decorateCart(current);
	};
	new MutationObserver(refresh).observe(buttons, { childList: true, subtree: true, characterData: true });
	for (const name of ['ShoptetDOMCartCountUpdated', 'ShoptetCartUpdated', 'ShoptetDOMCartContentLoaded'] as const) {
		onShoptet(name, refresh);
	}

	root.addEventListener(FAVORITES_COUNT_EVENT, (event) => {
		const detail = (event as CustomEvent<{ count?: number }>).detail;
		setFavoritesCount(detail?.count ?? 0, root);
	});
	// Počáteční počet z úložiště a změny z jiných záložek (událost storage)
	setFavoritesCount(getFavorites().length, root);
	initFavoritesSync();
}
