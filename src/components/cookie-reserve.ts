import { cookieOffset } from './sticky-cart-bar';

// Rezerva pod patičkou pro cookie lištu. CSS (`_cookie-bar.scss`) dá konci stránky pevnou rezervu, dokud lišta existuje
// v DOM, jenže skrytou lištu (Brave Shields ji kosmeticky skryje, prvek zůstane) by to nechalo bílým místem. Komponenta
// měří skutečnou výšku viditelné lišty včetně odsazení od spodku okna a zapisuje ji do `--me-cookie-height` na body:
// 0 px pro skrytou nebo odstraněnou lištu. Bez JS platí pevná rezerva z CSS.

const COOKIE_SELECTOR = '[data-testid="cookiesPopup"]';
const PROPERTY = '--me-cookie-height';
const GAP = 8;

export interface CookieReserveHandle {
	destroy(): void;
}

/** Výška, kterou lišta zabírá odspodu okna, plus malá mezera; 0, když lišta není vidět. */
export function measureReserve(popup: Element | null): number {
	const offset = cookieOffset(popup);
	return offset > 0 ? offset + GAP : 0;
}

export function initCookieReserve(root: Document = document): CookieReserveHandle | null {
	if (root.body.dataset.meCookieReserve !== undefined) return null;
	root.body.dataset.meCookieReserve = '';

	let observed: Element | null = null;
	let resize: ResizeObserver | null = null;
	const sync = (): void => {
		const popup = root.querySelector(COOKIE_SELECTOR);
		if (popup !== observed) {
			resize?.disconnect();
			observed = popup;
			if (popup && typeof ResizeObserver !== 'undefined') {
				resize = new ResizeObserver(sync);
				resize.observe(popup);
			}
		}
		root.body.style.setProperty(PROPERTY, `${measureReserve(popup)}px`);
	};
	sync();

	window.addEventListener('resize', sync);
	// Shoptet lištu vkládá i odstraňuje v těle dokumentu, skrytí (display) zachytí ResizeObserver
	const watch = typeof MutationObserver !== 'undefined' ? new MutationObserver(sync) : null;
	watch?.observe(root.body, { childList: true });

	return {
		destroy() {
			window.removeEventListener('resize', sync);
			watch?.disconnect();
			resize?.disconnect();
			root.body.style.removeProperty(PROPERTY);
			delete root.body.dataset.meCookieReserve;
		},
	};
}
