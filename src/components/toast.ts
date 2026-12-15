import { getFavorites, subscribeFavorites } from '../core/favorites';

// Toast: krátké potvrzení akce v živé oblasti (aria-live polite), jeden kontejner pro celou stránku.
// Objeví se dole (nad spodním okrajem a safe-area; posun nahoru řídí CSS proměnná --me-toast-offset-bottom,
// např. kvůli plovoucí liště košíku na mobilním detailu), po ~4 s zmizí, při najetí myší nebo fokusu se odpočet
// zastaví. Používá ho Oblíbené (přidáno / odebráno); potvrzení přidání do košíku řeší nativní hláška Shoptetu
// (.messages), jen přestylovaná v styles/components/_messages.scss. Styly: styles/components/_toast.scss.

export const TOAST_DURATION_MS = 4000;
const REGION_CLASS = 'me-toast-region';
const MAX_TOASTS = 3;

export interface ToastOptions {
	message: string;
	/** Odkaz vedle zprávy (např. "Zobrazit"). */
	action?: { label: string; href: string };
	duration?: number;
}

/** Jeden kontejner s živou oblastí; vytvoří se při prvním použití a znovu se použije. */
export function getToastRegion(doc: Document = document): HTMLElement {
	const existing = doc.querySelector<HTMLElement>(`.${REGION_CLASS}`);
	if (existing) return existing;
	const region = doc.createElement('div');
	region.className = REGION_CLASS;
	region.setAttribute('role', 'status');
	region.setAttribute('aria-live', 'polite');
	region.setAttribute('aria-atomic', 'false');
	doc.body.append(region);
	return region;
}

// Prvky ukotvené dole, které toast nesmí překrýt: cookie lišta a plovoucí lišta košíku na detailu (stojí nad cookie lištou).
const OBSTACLES = ['[data-testid="cookiesPopup"]', '.me-sticky-cart'];
const OBSTACLE_GAP = 8;
const EDGE_GAP = 16;

/** Posun toastu nahoru: nejvyšší viditelná překážka u spodního okraje okna. Schovaná lišta (mimo okno) se ignoruje. */
export function measureOffset(doc: Document = document): number {
	let top = window.innerHeight;
	for (const selector of OBSTACLES) {
		const node = doc.querySelector<HTMLElement>(selector);
		if (!node) continue;
		const rect = node.getBoundingClientRect();
		if (rect.height > 0 && rect.top < top && rect.top > 0) top = rect.top;
	}
	return top < window.innerHeight ? Math.round(window.innerHeight - top + OBSTACLE_GAP - EDGE_GAP) : 0;
}

function syncOffset(region: HTMLElement): void {
	region.style.setProperty('--me-toast-offset-bottom', `${Math.max(0, measureOffset(region.ownerDocument))}px`);
}

function removeToast(toast: HTMLElement): void {
	if (!toast.isConnected) return;
	toast.dataset.meState = 'leaving';
	const finish = (): void => toast.remove();
	if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
		finish();
		return;
	}
	toast.addEventListener('animationend', finish, { once: true });
	// Záloha, kdyby animace neproběhla (skrytá záložka)
	window.setTimeout(finish, 400);
}

/** Zobrazí toast a vrátí jeho prvek. Nejstarší toasty nad limit se odstraní. */
export function showToast(options: ToastOptions, doc: Document = document): HTMLElement {
	const region = getToastRegion(doc);
	syncOffset(region);
	while (region.children.length >= MAX_TOASTS) region.firstElementChild?.remove();

	const toast = doc.createElement('div');
	toast.className = 'me-toast';
	const text = doc.createElement('span');
	text.className = 'me-toast__text';
	text.textContent = options.message;
	toast.append(text);

	if (options.action) {
		const link = doc.createElement('a');
		link.className = 'me-toast__action';
		link.href = options.action.href;
		link.textContent = options.action.label;
		toast.append(link);
	}

	const close = doc.createElement('button');
	close.type = 'button';
	close.className = 'me-toast__close';
	close.setAttribute('aria-label', 'Zavřít oznámení');
	close.addEventListener('click', () => removeToast(toast));
	toast.append(close);

	// Odpočet s pauzou: zbývající čas se při najetí nebo fokusu uloží a po opuštění znovu spustí
	let remaining = options.duration ?? TOAST_DURATION_MS;
	let startedAt = 0;
	let timer: number | undefined;
	const start = (): void => {
		window.clearTimeout(timer);
		startedAt = Date.now();
		timer = window.setTimeout(() => removeToast(toast), remaining);
	};
	const pause = (): void => {
		if (timer === undefined) return;
		window.clearTimeout(timer);
		timer = undefined;
		remaining = Math.max(remaining - (Date.now() - startedAt), 1000);
	};
	toast.addEventListener('mouseenter', pause);
	toast.addEventListener('focusin', pause);
	toast.addEventListener('mouseleave', () => {
		if (!toast.matches(':focus-within')) start();
	});
	toast.addEventListener('focusout', () => {
		if (!toast.matches(':hover')) start();
	});

	region.append(toast);
	start();
	return toast;
}

let started = false;

/** Toasty u Oblíbených: přidáno (s odkazem na /oblibene/) a odebráno. Idempotentní. */
export function initToast(): void {
	if (started) return;
	started = true;
	// Počáteční stav se načte hned, takže úvodní načtení stránky toast nevyvolá
	let known = new Set(getFavorites());
	subscribeFavorites((ids) => {
		const next = new Set(ids);
		const added = ids.some((id) => !known.has(id));
		const removed = [...known].some((id) => !next.has(id));
		known = next;
		if (added) {
			const onPage = document.body.classList.contains('in-oblibene');
			showToast({
				message: 'Přidáno do oblíbených',
				...(onPage ? {} : { action: { label: 'Zobrazit', href: '/oblibene/' } }),
			});
		} else if (removed) {
			showToast({ message: 'Odebráno z oblíbených' });
		}
	});
}
