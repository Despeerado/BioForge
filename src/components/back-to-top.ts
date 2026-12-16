import { measureOffset } from './toast';
import { ICON_ARROW_UP } from '../core/icons';
import { onShoptet } from '../core/shoptet';

// Tlačítko Zpět nahoru. Zobrazí se, jakmile návštěvník odroluje víc než 1,5 výšky okna, a zůstane vidět, dokud se nevrátí nad tuto mez.
// Spodní odsazení řeší stejné měření překážek jako toast (cookie lišta, plovoucí lišta košíku), CSS ho zapíše do
// `--me-btt-offset`. Při otevřeném panelu filtrů kategorie (`body.me-cat-lock`) a při viditelném toastu je schované.
// Bez JS tlačítko neexistuje. V košíku a pokladně (`ordering-process`) se nespouští, tam jsou vlastní spodní tlačítka.

const BUTTON_CLASS = 'me-back-to-top';
const SHOWN_ATTR = 'data-me-shown';
const GUARD_ATTR = 'data-me-back-to-top';
const SHOW_SCREENS = 1.5;

/** Tlačítko je vidět, když je stránka odrolovaná víc než 1,5 výšky okna. */
export function isPastThreshold(y: number, viewport: number): boolean {
	return y > viewport * SHOW_SCREENS;
}

export function createBackToTopButton(): HTMLButtonElement {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = BUTTON_CLASS;
	button.setAttribute('aria-label', 'Zpět nahoru');
	button.insertAdjacentHTML('beforeend', ICON_ARROW_UP);
	return button;
}

const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Přesune fokus na začátek hlavního obsahu, aby klávesnicová navigace pokračovala odshora. */
export function focusPageStart(doc: Document = document): void {
	const target = doc.querySelector<HTMLElement>('#content') ?? doc.body;
	if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
	target.focus({ preventScroll: true });
}

export interface BackToTopHandle {
	readonly button: HTMLButtonElement;
	destroy(): void;
}

export function initBackToTop(doc: Document = document): BackToTopHandle | null {
	const body = doc.body;
	if (!body || body.hasAttribute(GUARD_ATTR)) return null;
	if (body.classList.contains('ordering-process')) return null;
	body.setAttribute(GUARD_ATTR, '');

	const button = createBackToTopButton();
	body.append(button);

	let watch: MutationObserver | null = null;
	let watchedRegion: Element | null = null;
	let shown = false;
	let frame = 0;

	const apply = (): void => {
		const region = doc.querySelector('.me-toast-region');
		if (region && region !== watchedRegion) {
			watchedRegion = region;
			watch?.observe(region, { childList: true });
		}
		const blocked = body.classList.contains('me-cat-lock') || !!doc.querySelector('.me-toast');
		button.setAttribute(SHOWN_ATTR, String(shown && !blocked));
		if (shown && !blocked) button.style.setProperty('--me-btt-offset', `${Math.max(0, measureOffset(doc))}px`);
	};
	const update = (): void => {
		frame = 0;
		shown = isPastThreshold(window.scrollY, window.innerHeight);
		apply();
	};
	const schedule = (): void => {
		if (!frame) frame = window.requestAnimationFrame(update);
	};

	const onClick = (): void => {
		window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
		focusPageStart(doc);
	};

	button.addEventListener('click', onClick);
	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', schedule, { passive: true });
	// Toast, cookie lišta a panel filtrů se mění mimo scroll: stav se přepočte při změně těla dokumentu
	watch = typeof MutationObserver !== 'undefined' ? new MutationObserver(schedule) : null;
	watch?.observe(body, { childList: true, attributes: true, attributeFilter: ['class'] });
	const offShoptet = onShoptet('ShoptetDOMContentChanged', schedule);
	schedule();

	return {
		button,
		destroy() {
			if (frame) window.cancelAnimationFrame(frame);
			button.removeEventListener('click', onClick);
			window.removeEventListener('scroll', schedule);
			window.removeEventListener('resize', schedule);
			watch?.disconnect();
			offShoptet();
			button.remove();
			body.removeAttribute(GUARD_ATTR);
		},
	};
}
