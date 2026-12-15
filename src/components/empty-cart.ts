// Prázdný košík: nativní nadpis „Váš nákupní košík je prázdný“ a boxy zůstávají, přibude tlačítko
// „Pokračovat v nákupu“ na titulní stranu. Ikonu a gradientovou plochu kreslí CSS (bez JS vidět jen bez tlačítka).
// Styly: src/styles/pages/_cart.scss.

const BLOCK = 'me-empty-cart';

export const EMPTY_CART_CTA = { text: 'Pokračovat v nákupu', href: '/' };

/** Vloží tlačítko za nadpis prázdného košíku. Idempotentní, mimo prázdný košík vrací null. */
export function initEmptyCart(doc: Document = document): HTMLAnchorElement | null {
	const inner = doc.querySelector<HTMLElement>('.cart-inner.cart-empty');
	if (!inner) return null;
	const existing = inner.querySelector<HTMLAnchorElement>(`:scope > .${BLOCK}__cta`);
	if (existing) return existing;

	const link = doc.createElement('a');
	link.className = `${BLOCK}__cta`;
	link.href = EMPTY_CART_CTA.href;
	link.textContent = EMPTY_CART_CTA.text;
	const heading = inner.querySelector('.cart-heading');
	if (heading) heading.after(link);
	else inner.prepend(link);
	return link;
}
