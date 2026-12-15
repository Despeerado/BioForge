// Přechody CSS jsou do první inicializace vypnuté (styles/base/_preload.scss). Shoptet má na řadě prvků
// transition (i na padding, výšku, font-size), takže by se jinak nástup našich stylů a úpravy DOM
// z komponent při načtení animovaly. Po doběhnutí inicializace a vykreslení se přechody vrátí.

const nextFrame = (): Promise<void> =>
	new Promise((resolve) => {
		requestAnimationFrame(() => resolve());
	});

export async function markReady(root: HTMLElement, pending: Promise<unknown>): Promise<void> {
	try {
		await pending;
	} catch {
		// Chyba v inicializaci stránky nesmí nechat přechody vypnuté natrvalo
	}
	// Dva snímky: první vykreslí konečný stav bez přechodů, teprve pak je zapneme
	await nextFrame();
	await nextFrame();
	root.dataset.meReady = '';
}
