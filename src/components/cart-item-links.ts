// Košík: odkaz obrázku položky (a > img[alt=""]) nemá jméno a duplikuje odkaz s názvem produktu.
// Vyřadí se z Tabu a čtečky, myší zůstává klikatelný. Idempotentní, po Ajaxu se spouští znovu.

export function hideCartImageLinks(root: ParentNode = document): void {
	for (const img of root.querySelectorAll<HTMLImageElement>('.cart-table a[href] > img[alt=""], .cart-content a[href] > img[alt=""]')) {
		const link = img.parentElement;
		if (!link) continue;
		link.setAttribute('tabindex', '-1');
		link.setAttribute('aria-hidden', 'true');
	}
}
