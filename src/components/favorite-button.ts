import { hasFavorite, initFavoritesSync, subscribeFavorites, toggleFavorite } from '../core/favorites';
import { onShoptet, type ShoptetEventName } from '../core/shoptet';
import { createIcon } from './header-actions';

// Srdíčko Oblíbené na kartách produktů (kategorie, hledání, karusely, stránka Oblíbené) a tlačítko na detailu (čtvercové, jen ikona).
// Karta zůstává nativní: srdíčko je absolutně v rohu obrázku (žádný posun obsahu), vkládá se do `.p`
// vedle odkazu `a.image`. Stav drží src/core/favorites.ts, tlačítka se sjednocují jedním odběratelem
// a jedním delegovaným posluchačem kliku (karusely a Ajax výpisy tak nepotřebují vlastní posluchače).
// Styly: src/styles/components/_favorites.scss.

const BLOCK = 'me-fav-toggle';
const CARD_SELECTOR = '.product > .p[data-micro-product-id]';
const CARD_GUARD = 'data-me-fav';
const ADD_LABEL = 'Přidat do oblíbených';
const REMOVE_LABEL = 'Odebrat z oblíbených';

// Události Shoptetu, po kterých přibývají nebo se přestavují karty
const REFRESH_EVENTS: readonly ShoptetEventName[] = [
	'ShoptetDOMContentLoaded',
	'ShoptetDOMContentChanged',
	'ShoptetDOMPageContentLoaded',
	'ShoptetDOMPageMoreProductsLoaded',
	'ShoptetDOMSearchResultsLoaded',
];

export type FavoriteButtonVariant = 'card' | 'detail';

/** Popisek tlačítka; u karty s názvem produktu („Přidat X do oblíbených“), jinak obecný. */
export function favoriteLabel(active: boolean, name = ''): string {
	if (!name) return active ? REMOVE_LABEL : ADD_LABEL;
	return active ? `Odebrat ${name} z oblíbených` : `Přidat ${name} do oblíbených`;
}

/** Název produktu z karty (`[data-testid=productCardName]`, jinak odkaz `a.name`), mezery sjednocené. */
export function readCardName(card: ParentNode): string {
	const node = card.querySelector('[data-testid="productCardName"]') ?? card.querySelector('a.name');
	return node?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

export function applyFavoriteState(button: HTMLElement, active: boolean): void {
	button.setAttribute('aria-pressed', String(active));
	const label = favoriteLabel(active, button.dataset.meFavName);
	button.setAttribute('aria-label', label);
	// Tlačítko na detailu je jen ikona: popisek ukáže tooltip
	if (button.classList.contains(`${BLOCK}--detail`)) button.title = label;
}

export function buildFavoriteButton(id: string, variant: FavoriteButtonVariant = 'card', name = ''): HTMLButtonElement {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = `${BLOCK} ${BLOCK}--${variant}`;
	button.dataset.meFavId = id;
	if (name) button.dataset.meFavName = name;
	const icon = createIcon('heart');
	icon.classList.add(`${BLOCK}__icon`);
	button.append(icon);
	applyFavoriteState(button, hasFavorite(id));
	return button;
}

/** Synchronizuje všechna srdíčka na stránce s úložištěm. */
export function syncFavoriteButtons(root: ParentNode = document): void {
	for (const button of root.querySelectorAll<HTMLElement>(`.${BLOCK}[data-me-fav-id]`)) {
		applyFavoriteState(button, hasFavorite(button.dataset.meFavId ?? ''));
	}
}

/** Odkaz obrázku v kartě duplikuje odkaz názvu (alt „Detail“ z placeholderu): mimo Tab a čtečku, myší zůstává klikatelný. */
export function hideImageLink(card: HTMLElement): void {
	const image = card.querySelector<HTMLElement>(':scope > a.image');
	if (!image) return;
	image.setAttribute('tabindex', '-1');
	image.setAttribute('aria-hidden', 'true');
}

/** Přidá srdíčko do karty (idempotentní). Vrací tlačítko, nebo null, když karta nemá ID. */
export function decorateProductCard(card: HTMLElement): HTMLButtonElement | null {
	hideImageLink(card);
	const id = card.dataset.microProductId;
	if (!id) return null;
	const existing = card.querySelector<HTMLButtonElement>(`:scope > .${BLOCK}`);
	if (existing) return existing;
	const button = buildFavoriteButton(id, 'card', readCardName(card));
	card.setAttribute(CARD_GUARD, '');
	// Za obrázek: pořadí v tabu je odkaz na detail, pak srdíčko
	const image = card.querySelector(':scope > a.image');
	if (image) image.after(button);
	else card.prepend(button);
	return button;
}

export function decorateProductCards(root: ParentNode = document): void {
	for (const card of root.querySelectorAll<HTMLElement>(CARD_SELECTOR)) decorateProductCard(card);
}

/** ID produktu na detailu: skrytý vstup formuláře, mikrodata, jinak nic. */
export function readDetailProductId(root: ParentNode = document): string | null {
	const input = root.querySelector<HTMLInputElement>('form.pr-action input[name="productId"]');
	if (input?.value) return input.value;
	const meta = root.querySelector<HTMLMetaElement>('meta[itemprop="productID"]');
	return meta?.content || null;
}

/** Název produktu na detailu z nadpisu H1, mezery sjednocené. */
export function readDetailName(root: ParentNode = document): string {
	const heading = root.querySelector('.p-detail-inner-header h1') ?? root.querySelector('h1');
	return heading?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

/** Čtvercové tlačítko s ikonou srdce uvnitř řádku `.add-to-cart`, za tlačítkem „Přidat do košíku“. Idempotentní. */
export function initDetailFavorite(root: ParentNode = document): HTMLButtonElement | null {
	const existing = root.querySelector<HTMLButtonElement>(`.${BLOCK}--detail`);
	if (existing) return existing;
	const id = readDetailProductId(root);
	const anchor = root.querySelector<HTMLElement>('.p-detail .add-to-cart') ?? root.querySelector<HTMLElement>('.add-to-cart');
	if (!id || !anchor) return null;
	const button = buildFavoriteButton(id, 'detail', readDetailName(root));
	anchor.append(button);
	return button;
}

let started = false;

/** Globální část: delegovaný klik, odběr změn, doplnění karet po Ajaxu. Voláno jednou z main.ts. */
export function initFavoriteButtons(): void {
	decorateProductCards();
	if (started) return;
	started = true;
	initFavoritesSync();
	document.addEventListener('click', (event) => {
		const target = event.target instanceof Element ? event.target.closest<HTMLElement>(`.${BLOCK}[data-me-fav-id]`) : null;
		if (!target) return;
		// Tlačítko leží u odkazů karty a ve formuláři detailu: žádný přechod ani odeslání
		event.preventDefault();
		event.stopPropagation();
		toggleFavorite(target.dataset.meFavId ?? '');
	});
	subscribeFavorites(() => syncFavoriteButtons());
	for (const name of REFRESH_EVENTS) onShoptet(name, () => decorateProductCards());
}
