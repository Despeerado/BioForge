// Košík, krok 1: Shoptet vykresluje kroky (ol.cart-header) uvnitř karty s položkami, v dalších krocích leží nad
// kartami samostatně. Kroky se přesunou před kartu, aby vypadaly ve všech krocích stejně. Bez JS zůstanou v kartě.
// Výška se nemění: okraj pod kroky je stejný uvnitř karty i nad ní. Idempotentní; po Ajaxu (ShoptetDOMCartContentLoaded)
// Shoptet vloží do karty nové kroky, staré přesunuté se nahradí.

export function moveCartSteps(root: ParentNode = document): HTMLElement | null {
	const content = root.querySelector<HTMLElement>('.cart-wrapper .col-md-8 > .cart-content');
	const steps = content?.querySelector<HTMLElement>(':scope > .cart-header');
	if (!content || !steps) return null;
	const previous = content.previousElementSibling;
	if (previous?.classList.contains('cart-header')) previous.remove();
	content.before(steps);
	return steps;
}
