// Našeptávač hledání (nativní Ajax Shoptetu, `.search-whisperer` ve `.search-form`): styl řeší _header-search.scss.
// Tady je jen to, co CSS nezvládne: zvýraznění shody, odkaz "Zobrazit všechny výsledky" (adresa se skládá z dotazu),
// ARIA combobox a klávesnice (šipky mezi výsledky, Escape zavře a vrátí fokus do pole). Bez JS zůstává nativní.
// Shoptet obsah našeptávače při každém dotazu přepisuje, proto MutationObserver a idempotentní úpravy.

const MARK_CLASS = 'me-whisperer__mark';
const ALL_CLASS = 'me-whisperer__all';
const CLOSED_ATTR = 'data-me-closed';
const ITEM_SELECTOR = `.search-whisperer-document, .search-whisperer-products a, .${ALL_CLASS}`;

function normalizeChar(char: string): string {
	return char.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

/** Rozsahy [od, do) v `text`, kde se vyskytuje některé slovo dotazu (bez ohledu na diakritiku a velikost písmen). */
export function findMatches(text: string, query: string): Array<[number, number]> {
	const words = [
		...new Set(
			query
				.split(/\s+/)
				.map((w) => [...w].map(normalizeChar).join(''))
				.filter(Boolean),
		),
	];
	if (words.length === 0) return [];
	let normalized = '';
	const origin: number[] = [];
	[...text].forEach((char, index) => {
		const n = normalizeChar(char);
		for (let i = 0; i < n.length; i++) origin.push(index);
		normalized += n;
	});
	const chars = [...text];
	const ranges: Array<[number, number]> = [];
	for (const word of words) {
		let from = normalized.indexOf(word);
		while (from !== -1) {
			ranges.push([origin[from] ?? 0, (origin[from + word.length - 1] ?? 0) + 1]);
			from = normalized.indexOf(word, from + word.length);
		}
	}
	ranges.sort((a, b) => a[0] - b[0]);
	const merged: Array<[number, number]> = [];
	for (const range of ranges) {
		const last = merged[merged.length - 1];
		if (last && range[0] <= last[1]) last[1] = Math.max(last[1], range[1]);
		else merged.push([range[0], range[1]]);
	}
	return merged.map(([a, b]) => [chars.slice(0, a).join('').length, chars.slice(0, b).join('').length]);
}

function highlight(element: HTMLElement, query: string): void {
	if (element.querySelector(`.${MARK_CLASS}`) || element.children.length > 0) return;
	const text = element.textContent ?? '';
	const ranges = findMatches(text, query);
	if (ranges.length === 0) return;
	const doc = element.ownerDocument;
	const fragment = doc.createDocumentFragment();
	let cursor = 0;
	for (const [from, to] of ranges) {
		if (from > cursor) fragment.append(text.slice(cursor, from));
		const mark = doc.createElement('mark');
		mark.className = MARK_CLASS;
		mark.textContent = text.slice(from, to);
		fragment.append(mark);
		cursor = to;
	}
	if (cursor < text.length) fragment.append(text.slice(cursor));
	element.replaceChildren(fragment);
}

export function searchUrl(query: string): string {
	return `/vyhledavani/?string=${encodeURIComponent(query)}`;
}

function enhance(whisperer: HTMLElement, input: HTMLInputElement): void {
	const query = input.value.trim();
	const hasResults = whisperer.querySelector('.search-whisperer-document, .search-whisperer-products li') !== null;
	whisperer.querySelector(`.${ALL_CLASS}`)?.remove();
	if (!hasResults || !query) return;

	whisperer.querySelectorAll<HTMLElement>('.search-whisperer-document > span, .search-whisperer-products .p-name').forEach((el) => {
		highlight(el, query);
	});

	const all = whisperer.ownerDocument.createElement('a');
	all.className = ALL_CLASS;
	all.href = searchUrl(query);
	all.textContent = 'Zobrazit všechny výsledky';
	whisperer.append(all);
}

export function initSearchWhisperer(root: Document = document): void {
	const form = root.querySelector<HTMLElement>('#header .search-form');
	const input = form?.querySelector<HTMLInputElement>('.search-input');
	if (!form || !input || form.dataset.meWhisperer) return;
	form.dataset.meWhisperer = 'wait';

	// Kontejner našeptávače vytváří JS Shoptetu až po načtení stránky
	const existing = form.querySelector<HTMLElement>('.search-whisperer');
	if (existing) {
		setup(root, form, input, existing);
		return;
	}
	const waiter = new MutationObserver(() => {
		const found = form.querySelector<HTMLElement>('.search-whisperer');
		if (!found) return;
		waiter.disconnect();
		setup(root, form, input, found);
	});
	waiter.observe(form, { childList: true, subtree: true });
}

function setup(root: Document, form: HTMLElement, input: HTMLInputElement, whisperer: HTMLElement): void {
	form.dataset.meWhisperer = '1';

	if (!whisperer.id) whisperer.id = 'me-search-whisperer';
	input.setAttribute('role', 'combobox');
	input.setAttribute('aria-autocomplete', 'list');
	input.setAttribute('aria-controls', whisperer.id);
	input.setAttribute('aria-haspopup', 'listbox');

	const isOpen = (): boolean => whisperer.classList.contains('active') && !whisperer.hasAttribute(CLOSED_ATTR);
	const syncExpanded = (): void => {
		input.setAttribute('aria-expanded', String(isOpen() && whisperer.querySelector(ITEM_SELECTOR) !== null));
	};

	let working = false;
	const observer = new MutationObserver(() => {
		if (working) return;
		working = true;
		observer.disconnect();
		enhance(whisperer, input);
		syncExpanded();
		observer.observe(whisperer, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
		working = false;
	});
	observer.observe(whisperer, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

	input.addEventListener('input', () => {
		whisperer.removeAttribute(CLOSED_ATTR);
	});
	syncExpanded();

	form.addEventListener('keydown', (event) => {
		if (event.key === 'Escape') {
			if (!isOpen()) return;
			whisperer.setAttribute(CLOSED_ATTR, '');
			syncExpanded();
			input.focus();
			event.stopPropagation();
			return;
		}
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
		const items = [...whisperer.querySelectorAll<HTMLElement>(ITEM_SELECTOR)];
		if (items.length === 0 || !isOpen()) return;
		event.preventDefault();
		const current = items.indexOf(root.activeElement as HTMLElement);
		const next = event.key === 'ArrowDown' ? current + 1 : current - 1;
		if (next < 0) input.focus();
		else items[Math.min(next, items.length - 1)]?.focus();
	});
}
