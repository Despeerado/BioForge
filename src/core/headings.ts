// Úroveň nadpisů: Shoptet na detailu a v prázdném košíku přeskakuje úroveň (h1 přímo na h3, WCAG 1.3.1).
// Prvek se vymění za nový s jinou značkou, atributy i obsah (včetně posluchačů potomků) zůstanou. Idempotentní.

/** Vymění značku prvků podle selektoru; vrací počet změněných. */
export function retagHeadings(selector: string, tag: 'h2' | 'h3', root: ParentNode = document): number {
	let changed = 0;
	for (const old of root.querySelectorAll<HTMLElement>(selector)) {
		if (old.localName === tag) continue;
		const next = document.createElement(tag);
		for (const { name, value } of Array.from(old.attributes)) next.setAttribute(name, value);
		next.append(...Array.from(old.childNodes));
		old.replaceWith(next);
		changed += 1;
	}
	return changed;
}

/** Detail: „Detailní popis produktu“ a „Doplňkové parametry“ následují přímo za h1, patří na h2. */
export function fixDetailHeadings(root: ParentNode = document): number {
	return retagHeadings('.p-detail-tabs-wrapper .basic-description > h3, .p-detail-tabs-wrapper .extended-description > h3', 'h2', root);
}

/** Prázdný košík: boxy „Podívejte se na naši nabídku“ a „Zkuste vyhledávání“ následují za h1. */
export function fixEmptyCartHeadings(root: ParentNode = document): number {
	return retagHeadings('.cart-empty .empty-cart-boxes h3', 'h2', root);
}
