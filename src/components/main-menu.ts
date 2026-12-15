// Hlavní menu kategorií: klávesnice. Podmenu se na desktopu otevírá přes :focus-within (_navigation.scss),
// tady je jen zavření klávesou Escape (WCAG 1.4.13): položka dostane data-me-closed, dokud z ní focus neodejde.

// Mega menu (desktop od 1200 px, CSS v _navigation.scss): do podmenu se přidá promo dlaždice s odkazem na celou kategorii.
// Obsah vychází z dat menu (název kategorie, počet podkategorií), bez vymyšlených slev a bez vatových vět. Bez JS zůstává nativní podmenu.

const CLOSED_ATTR = 'data-me-closed';
const PROMO_CLASS = 'me-mega-promo';

function pluralSubcategories(count: number): string {
	if (count === 1) return '1 podkategorie';
	if (count >= 2 && count <= 4) return `${count} podkategorie`;
	return `${count} podkategorií`;
}

export function createMegaPromo(doc: Document, name: string, href: string, subcategories: number): HTMLLIElement {
	const item = doc.createElement('li');
	item.className = PROMO_CLASS;
	item.setAttribute('role', 'none');

	const title = doc.createElement('span');
	title.className = `${PROMO_CLASS}__title`;
	title.textContent = name;

	const text = doc.createElement('span');
	text.className = `${PROMO_CLASS}__text`;
	// Jen údaj z DOM menu (počet podkategorií); bez podkategorií promo nemá co říct a text se nevytvoří
	text.textContent = subcategories > 0 ? pluralSubcategories(subcategories) : '';

	const link = doc.createElement('a');
	link.className = `${PROMO_CLASS}__link`;
	link.href = href;
	link.setAttribute('role', 'menuitem');
	link.textContent = 'Zobrazit vše';
	link.setAttribute('aria-label', `Zobrazit vše: ${name}`);

	item.append(title);
	if (text.textContent) item.append(text);
	item.append(link);
	return item;
}

function addMegaPromos(nav: HTMLElement): void {
	nav.querySelectorAll<HTMLElement>('.navigation-in > ul > li.ext').forEach((li) => {
		const submenu = li.querySelector<HTMLElement>(':scope > ul');
		const top = li.querySelector<HTMLAnchorElement>(':scope > a');
		if (!submenu || !top || submenu.querySelector(`:scope > .${PROMO_CLASS}`)) return;
		const name = (top.querySelector('b') ?? top).textContent?.trim() ?? '';
		if (!name) return;
		const count = submenu.querySelectorAll(':scope > li').length;
		submenu.append(createMegaPromo(li.ownerDocument, name, top.getAttribute('href') ?? '#', count));
	});
}

// Mobilní drawer: otevírá ho Classic (handler .toggle-window) třídou na body, tu jen sledujeme.
// Otevřený drawer: focus na první odkaz, obsah stránky mimo drawer je inert (Tab neuteče za překryv).
// Zavřený: focus zpět na hamburger. Na desktopu třída nevzniká, takže se nic neděje.
const DRAWER_CLASS = 'navigation-window-visible';
const INERT_MARK = 'data-me-inert';
const HAMBURGER_SELECTOR = 'a[data-target="navigation"]';
// Prvky, které zůstávají ovladatelné i při otevřeném draweru (cookie lišta, modal, hlášky)
const INERT_SKIP = '.siteCookies, #colorbox, #cboxOverlay, .messages, #screen-reader-announcer, script, noscript, style';

/** Nastaví inert sourozencům všech předků draweru (kromě jeho větve), případně je zase uvolní. */
export function setPageInert(nav: HTMLElement, on: boolean): void {
	if (!on) {
		nav.ownerDocument.querySelectorAll(`[${INERT_MARK}]`).forEach((el) => {
			el.removeAttribute('inert');
			el.removeAttribute(INERT_MARK);
		});
		return;
	}
	let branch: HTMLElement = nav;
	while (branch.parentElement) {
		const parent: HTMLElement = branch.parentElement;
		for (const sibling of Array.from(parent.children)) {
			if (sibling === branch || sibling.matches(INERT_SKIP) || sibling.hasAttribute('inert')) continue;
			sibling.setAttribute('inert', '');
			sibling.setAttribute(INERT_MARK, '');
		}
		if (parent === nav.ownerDocument.body) break;
		branch = parent;
	}
}

/** Focus na první odkaz draweru. Při otevření odkazy chvíli dědí visibility: hidden (přechod), proto se zkouší opakovaně. */
function focusFirstLink(nav: HTMLElement, attempts = 10): void {
	nav.querySelector<HTMLElement>('.navigation-in a[href]')?.focus();
	if (nav.contains(nav.ownerDocument.activeElement) || attempts <= 0) return;
	const win = nav.ownerDocument.defaultView;
	win?.requestAnimationFrame(() => {
		if (nav.ownerDocument.body.classList.contains(DRAWER_CLASS)) focusFirstLink(nav, attempts - 1);
	});
}

function initDrawer(nav: HTMLElement, root: Document): void {
	const hamburger = root.querySelector<HTMLElement>(HAMBURGER_SELECTOR);
	if (hamburger) hamburger.setAttribute('aria-controls', 'navigation');
	let open = root.body.classList.contains(DRAWER_CLASS);
	const sync = (): void => {
		const now = root.body.classList.contains(DRAWER_CLASS);
		hamburger?.setAttribute('aria-expanded', String(now));
		if (now === open) return;
		open = now;
		setPageInert(nav, now);
		if (now) {
			focusFirstLink(nav);
			return;
		}
		// Fokus vracíme jen tehdy, když by jinak zůstal v zavřeném draweru nebo se ztratil
		const active = root.activeElement;
		if (!active || active === root.body || nav.contains(active)) hamburger?.focus();
	};
	sync();
	if (typeof MutationObserver !== 'undefined') new MutationObserver(sync).observe(root.body, { attributes: true, attributeFilter: ['class'] });
}

export function initMainMenu(root: Document = document): void {
	const nav = root.querySelector<HTMLElement>('#navigation');
	if (!nav || nav.dataset.meMenu === '1') return;
	nav.dataset.meMenu = '1';
	addMegaPromos(nav);
	initDrawer(nav, root);

	nav.addEventListener('keydown', (event) => {
		if (event.key !== 'Escape') return;
		const item = (event.target as Element | null)?.closest<HTMLElement>('li.ext');
		if (!item) return;
		item.setAttribute(CLOSED_ATTR, '');
		item.querySelector<HTMLElement>(':scope > a')?.focus();
	});

	nav.addEventListener('focusout', (event) => {
		const item = (event.target as Element | null)?.closest<HTMLElement>('li.ext');
		if (!item?.hasAttribute(CLOSED_ATTR)) return;
		if (!item.contains(event.relatedTarget as Node | null)) item.removeAttribute(CLOSED_ATTR);
	});
}
