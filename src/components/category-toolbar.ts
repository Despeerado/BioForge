// Mobilní toolbar kategorie (pod 1200 px): tlačítko Zobrazit filtr (panel přes celou obrazovku) a Řadit (rozbalovací seznam).
// Nativní prvky Shoptetu zůstávají: řazení jsou jeho .listSorting__control (Ajax handler), filtry jeho .filters-wrapper.
// Shoptet po změně filtru, ceny nebo řazení přepisuje #filters a výpis, proto stav "co je otevřené" žije v modulové
// proměnné a po každém re-initu se obnoví do DOM. Handlery jsou delegované na document (navázané jednou).

const FILTERS_SELECTOR = '.filters-wrapper';
const SORTING_SELECTOR = '.listSorting';
const SORT_CONTROL_SELECTOR = '.listSorting__control';
const TOOLBAR_CLASS = 'me-cat-toolbar';
const FILTERS_OPEN_CLASS = 'me-cat-filters--open';
const SORT_OPEN_CLASS = 'me-cat-sort--open';
const LOCK_CLASS = 'me-cat-lock';
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

const FUNNEL_ICON =
	'<svg class="me-cat-toolbar__icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>';
const CHEVRON_ICON =
	'<svg class="me-cat-toolbar__chevron" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
const CLOSE_ICON =
	'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';

type PanelName = 'filters' | 'sorting';

// Zdroj pravdy o otevřeném panelu (DOM ho po Ajaxu ztratí)
let openPanel: PanelName | null = null;
let listenersBound = false;

function readNumber(root: ParentNode, selector: string): number | null {
	const text = root.querySelector(selector)?.textContent?.replace(/\s/g, '').replace(',', '.');
	if (!text) return null;
	const value = Number.parseFloat(text);
	return Number.isFinite(value) ? value : null;
}

function readInputNumber(root: ParentNode, selector: string): number | null {
	const value = root.querySelector<HTMLInputElement>(selector)?.value;
	if (!value) return null;
	const parsed = Number.parseFloat(value.replace(',', '.'));
	return Number.isFinite(parsed) ? parsed : null;
}

/** Počet aktivních filtrů: zúžená cena oproti rozsahu kategorie + zaškrtnuté volby v .filter-sections. */
export function countActiveFilters(root: ParentNode = document): number {
	let count = 0;
	const catMin = readNumber(root, '#categoryMinValue');
	const catMax = readNumber(root, '#categoryMaxValue');
	const min = readInputNumber(root, '#price-value-min') ?? readNumber(root, '#min');
	const max = readInputNumber(root, '#price-value-max') ?? readNumber(root, '#max');
	if ((catMin !== null && min !== null && min > catMin) || (catMax !== null && max !== null && max < catMax)) count += 1;
	count += root.querySelectorAll('.filter-sections input:checked').length;
	return count;
}

/** Počet produktů z "N položek celkem" nad výpisem. Shoptet po Ajaxu občas ukáže 0 při neprázdném výpisu, pak platí počet karet. */
export function readTotal(root: ParentNode = document): string {
	const total = root.querySelector('.listItemsTotal strong')?.textContent?.trim() ?? '';
	const cards = root.querySelectorAll('#products .product').length;
	if ((total === '' || total === '0') && cards > 0) return String(cards);
	return total;
}

export function buildToolbar(hasFilters: boolean, hasSorting: boolean): HTMLElement {
	const bar = document.createElement('div');
	bar.className = TOOLBAR_CLASS;
	bar.innerHTML =
		(hasFilters
			? `<button type="button" class="me-cat-toolbar__filters" data-me-cat-toggle="filters" aria-haspopup="dialog" aria-expanded="false">${FUNNEL_ICON}<span>Zobrazit filtr</span><span class="me-cat-toolbar__badge" hidden></span></button>`
			: '') +
		(hasSorting ? `<button type="button" class="me-cat-toolbar__sort" data-me-cat-toggle="sorting" aria-haspopup="true" aria-expanded="false"><span>Řadit</span>${CHEVRON_ICON}</button>` : '');
	return bar;
}

function buildFiltersChrome(wrapper: HTMLElement): void {
	if (!wrapper.querySelector('.me-cat-filters__head')) {
		const head = document.createElement('div');
		head.className = 'me-cat-filters__head';
		head.innerHTML = `<h2 class="me-cat-filters__title" id="me-cat-filters-title">Filtrace</h2><button type="button" class="me-cat-filters__x" data-me-cat-close aria-label="Zavřít filtr">${CLOSE_ICON}</button>`;
		wrapper.prepend(head);
	}
	if (!wrapper.querySelector('.me-cat-filters__foot')) {
		const foot = document.createElement('div');
		foot.className = 'me-cat-filters__foot';
		foot.innerHTML =
			'<button type="button" class="me-cat-filters__cancel" data-me-cat-close>Zavřít</button><button type="button" class="me-cat-filters__apply" data-me-cat-apply>Zobrazit produkty</button>';
		wrapper.append(foot);
	}
	wrapper.setAttribute('role', 'dialog');
	wrapper.setAttribute('aria-modal', 'true');
	wrapper.setAttribute('aria-labelledby', 'me-cat-filters-title');
	wrapper.tabIndex = -1;
}

function toggleButton(name: PanelName): HTMLElement | null {
	return document.querySelector<HTMLElement>(`[data-me-cat-toggle="${name}"]`);
}

/** Přenese modulový stav do DOM: třídy panelů, aria-expanded, zámek scrollu, odznak a počet produktů. */
export function syncState(): void {
	const filters = document.querySelector<HTMLElement>(FILTERS_SELECTOR);
	const sorting = document.querySelector<HTMLElement>(SORTING_SELECTOR);
	const filtersOpen = openPanel === 'filters' && !!filters;
	const sortOpen = openPanel === 'sorting' && !!sorting;
	filters?.classList.toggle(FILTERS_OPEN_CLASS, filtersOpen);
	sorting?.classList.toggle(SORT_OPEN_CLASS, sortOpen);
	toggleButton('filters')?.setAttribute('aria-expanded', String(filtersOpen));
	toggleButton('sorting')?.setAttribute('aria-expanded', String(sortOpen));
	document.body.classList.toggle(LOCK_CLASS, filtersOpen);

	const badge = document.querySelector<HTMLElement>('.me-cat-toolbar__badge');
	if (badge) {
		const active = countActiveFilters();
		badge.textContent = String(active);
		badge.hidden = active === 0;
		toggleButton('filters')?.setAttribute('aria-label', active ? `Zobrazit filtr, aktivních filtrů: ${active}` : 'Zobrazit filtr');
	}
	const apply = document.querySelector<HTMLElement>('.me-cat-filters__apply');
	if (apply) {
		const total = readTotal();
		apply.textContent = total ? `Zobrazit produkty (${total})` : 'Zobrazit produkty';
	}
}

export function open(name: PanelName): void {
	if (name === 'filters' && !document.querySelector(FILTERS_SELECTOR)) return;
	if (name === 'sorting' && !document.querySelector(SORTING_SELECTOR)) return;
	openPanel = name;
	syncState();
	if (name === 'filters') document.querySelector<HTMLElement>(FILTERS_SELECTOR)?.focus();
	else document.querySelector<HTMLElement>(`${SORT_CONTROL_SELECTOR}--current, ${SORT_CONTROL_SELECTOR}`)?.focus();
}

/** Zavře panel; restoreFocus vrátí focus na spouštěč (Escape, tlačítka), ne při kliku jinam. */
export function close(restoreFocus = true): void {
	const was = openPanel;
	if (!was) return;
	openPanel = null;
	syncState();
	if (restoreFocus) toggleButton(was)?.focus();
}

export function isOpen(): PanelName | null {
	return openPanel;
}

function scrollToListing(): void {
	const target = document.querySelector<HTMLElement>('#productsListHeading, #products');
	if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'start' });
}

function trapFocus(event: KeyboardEvent): void {
	const wrapper = document.querySelector<HTMLElement>(FILTERS_SELECTOR);
	if (!wrapper) return;
	const items = Array.from(wrapper.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => !el.hidden);
	const first = items[0];
	const last = items[items.length - 1];
	if (!first || !last) return;
	const active = document.activeElement;
	if (event.shiftKey && (active === first || active === wrapper)) {
		event.preventDefault();
		last.focus();
	} else if (!event.shiftKey && active === last) {
		event.preventDefault();
		first.focus();
	} else if (!wrapper.contains(active)) {
		event.preventDefault();
		first.focus();
	}
}

function onClick(event: Event): void {
	const target = event.target instanceof Element ? event.target : null;
	if (!target) return;
	const toggle = target.closest<HTMLElement>('[data-me-cat-toggle]');
	if (toggle) {
		const name = toggle.dataset.meCatToggle as PanelName;
		if (openPanel === name) close();
		else open(name);
		return;
	}
	if (target.closest('[data-me-cat-apply]')) {
		close();
		scrollToListing();
		return;
	}
	if (target.closest('[data-me-cat-close]')) {
		close();
		return;
	}
	if (openPanel === 'sorting') {
		// Volba řazení: Ajax handler Shoptetu proběhne na stejném kliku, seznam se jen zavře
		if (target.closest(SORT_CONTROL_SELECTOR)) close();
		else if (!target.closest(SORTING_SELECTOR)) close(false);
	}
}

function onKeydown(event: KeyboardEvent): void {
	if (!openPanel) return;
	if (event.key === 'Escape') {
		event.preventDefault();
		close();
	} else if (event.key === 'Tab' && openPanel === 'filters') {
		trapFocus(event);
	}
}

/** Postaví (nebo po výměně DOM Shoptetem obnoví) toolbar a panely. Idempotentní. */
export function initCategoryToolbar(): void {
	const wrapper = document.querySelector<HTMLElement>('.category-content-wrapper');
	const filters = document.querySelector<HTMLElement>(FILTERS_SELECTOR);
	const sorting = document.querySelector<HTMLElement>(SORTING_SELECTOR);
	if (!wrapper || (!filters && !sorting)) return;

	let bar = document.querySelector<HTMLElement>(`.${TOOLBAR_CLASS}`);
	const wantsFilters = !!filters;
	const wantsSorting = !!sorting;
	const stale = bar && (!wrapper.contains(bar) || !!bar.querySelector('[data-me-cat-toggle="filters"]') !== wantsFilters || !!bar.querySelector('[data-me-cat-toggle="sorting"]') !== wantsSorting);
	if (stale) {
		bar?.remove();
		bar = null;
	}
	if (!bar) {
		bar = buildToolbar(wantsFilters, wantsSorting);
		wrapper.prepend(bar);
	}
	if (filters) buildFiltersChrome(filters);
	sorting?.setAttribute('data-me-cat-sort', '');
	document.documentElement.setAttribute('data-me-cat-toolbar', '');

	if (!listenersBound) {
		listenersBound = true;
		document.addEventListener('click', onClick);
		document.addEventListener('keydown', onKeydown);
	}
	syncState();
}
