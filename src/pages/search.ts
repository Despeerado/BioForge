import { initSearchEmpty } from '../components/search-empty';
import { devLog } from '../core/log';

/** Nativní nadpis výsledků je h2 a stránka nemá h1: element se vymění (třídy a obsah zůstanou). */
export function promoteSearchHeading(root: ParentNode = document): HTMLHeadingElement | null {
	if (root.querySelector('h1')) return null;
	const heading = root.querySelector<HTMLHeadingElement>('.content > h2');
	if (!heading) return null;
	const h1 = document.createElement('h1');
	for (const { name, value } of Array.from(heading.attributes)) h1.setAttribute(name, value);
	h1.append(...Array.from(heading.childNodes));
	heading.replaceWith(h1);
	return h1;
}

export function init(): void {
	devLog('page init: search');
	promoteSearchHeading();
	initSearchEmpty();
}
