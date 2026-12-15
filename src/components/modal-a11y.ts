// Přístupnost modalů colorboxu (Možnosti doručení, Zeptat se na produkt): aria-modal, název dialogu
// z nadpisu obsahu a návrat focusu na spouštěč po zavření. Colorbox sám role="dialog" nastaví a focus
// po zavření nechá na body. Sledujeme styl #colorbox (display), protože události cbox_* jsou jen jQuery.

const TRIGGER_SELECTOR = 'a[href], button, [tabindex]';
const HEADING_SELECTOR = '#cboxLoadedContent h1, #cboxLoadedContent h2, #cboxLoadedContent h3, #cboxLoadedContent .h4, #cboxLoadedContent .modal-title';
const HEADING_ID = 'me-modal-title';

export function isModalOpen(box: HTMLElement): boolean {
	return box.style.display !== 'none' && box.style.display !== '';
}

/** Nastaví aria-modal a název: aria-labelledby na nadpis obsahu, jinak aria-label z titulku colorboxu. */
export function labelModal(box: HTMLElement): void {
	box.setAttribute('aria-modal', 'true');
	const heading = box.ownerDocument.querySelector<HTMLElement>(HEADING_SELECTOR);
	if (heading?.textContent?.trim()) {
		if (!heading.id) heading.id = HEADING_ID;
		box.setAttribute('aria-labelledby', heading.id);
		box.removeAttribute('aria-label');
		return;
	}
	const title = box.ownerDocument.querySelector('#cboxTitle')?.textContent?.trim();
	box.removeAttribute('aria-labelledby');
	box.setAttribute('aria-label', title || 'Dialog');
}

export function initModalA11y(root: Document = document): void {
	const box = root.querySelector<HTMLElement>('#colorbox');
	if (!box) {
		// Colorbox si #colorbox vytváří až při své inicializaci, počkáme na něj
		if (typeof MutationObserver === 'undefined') return;
		const wait = new MutationObserver(() => {
			if (!root.querySelector('#colorbox')) return;
			wait.disconnect();
			initModalA11y(root);
		});
		wait.observe(root.body, { childList: true });
		return;
	}
	if (box.dataset.meModal === '1') return;
	box.dataset.meModal = '1';

	// Spouštěč: poslední ovladač, na který uživatel klikl nebo stiskl Enter (Safari nefocusuje odkazy při kliku)
	let trigger: HTMLElement | null = null;
	const remember = (event: Event): void => {
		const target = event.target instanceof Element ? event.target : null;
		if (target?.closest('#colorbox')) return;
		const found = target?.closest<HTMLElement>(TRIGGER_SELECTOR);
		if (found) trigger = found;
	};
	root.addEventListener('click', remember, true);
	root.addEventListener('keydown', (event) => event.key === 'Enter' && remember(event), true);

	let open = isModalOpen(box);
	const sync = (): void => {
		const now = isModalOpen(box);
		if (now) labelModal(box);
		if (now === open) return;
		open = now;
		if (now) return;
		const target = trigger;
		trigger = null;
		if (target?.isConnected) target.focus();
	};
	if (typeof MutationObserver !== 'undefined') {
		new MutationObserver(sync).observe(box, { attributes: true, attributeFilter: ['style'], childList: true, subtree: true });
	}
	sync();
}
