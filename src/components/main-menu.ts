// Hlavní menu kategorií: klávesnice. Podmenu se na desktopu otevírá přes :focus-within (_navigation.scss),
// tady je jen zavření klávesou Escape (WCAG 1.4.13): položka dostane data-me-closed, dokud z ní focus neodejde.

const CLOSED_ATTR = 'data-me-closed';

export function initMainMenu(root: Document = document): void {
	const nav = root.querySelector<HTMLElement>('#navigation');
	if (!nav || nav.dataset.meMenu === '1') return;
	nav.dataset.meMenu = '1';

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
