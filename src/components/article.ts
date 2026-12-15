import { cardTitle, loadCards, unveilImages } from '../core/catalog';
import { decorateProductCard } from './favorite-button';

// Detail článku blogu (body.type-post, `.news-item-detail`): čas čtení vedle data, úvodní obrázek (první obrázek
// z obsahu, jinak og:image, pokud to není logo obchodu) a na konci Související produkty: karty z /sortiment/ vybrané
// podle shody slov článku s názvy produktů (odkazy v textu mají přednost), případně první produkty. Bez JS zůstává
// nativní článek. Styly: src/styles/pages/_blog.scss.

export const WORDS_PER_MINUTE = 200;
export const RELATED_COUNT = 4;
const STEM_LENGTH = 5;
const MIN_WORD_LENGTH = 4;
const STOP_WORDS = new Set(['jako', 'nebo', 'nejen', 'jsou', 'jeho', 'jejich', 'proto', 'kdyz', 'ktery', 'ktera', 'ktere', 'tento', 'tento', 'ale', 'tedy', 'pres', 'pred', 'bioforge']);

export const ARTICLE_TEXT = {
	read: 'min čtení',
	related: 'Související produkty',
	relatedAll: 'Veškerý sortiment',
} as const;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className?: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

/** Počet minut čtení (zaokrouhleno nahoru, minimum 1). */
export function readingMinutes(text: string, wordsPerMinute = WORDS_PER_MINUTE): number {
	const words = text.trim().split(/\s+/).filter(Boolean).length;
	return Math.max(1, Math.ceil(words / wordsPerMinute));
}

function stripDiacritics(value: string): string {
	return value.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Kmeny slov (malá písmena, bez diakritiky, prvních 5 znaků) pro hrubou shodu českých tvarů. */
export function stems(text: string): string[] {
	const words = stripDiacritics(text.toLowerCase()).match(/[a-z0-9]+/g) ?? [];
	return words.filter((w) => w.length >= MIN_WORD_LENGTH && !STOP_WORDS.has(w)).map((w) => w.slice(0, STEM_LENGTH));
}

function pathOf(href: string | null | undefined): string {
	if (!href) return '';
	try {
		return new URL(href, window.location.origin).pathname.replace(/\/+$/, '');
	} catch {
		return '';
	}
}

/**
 * Výběr produktů: skóre = shoda kmenů z názvu produktu s kmeny článku (titulek váží 3x), odkaz na produkt
 * z textu článku +10. Při shodě rozhoduje pořadí výpisu, bez shody se doplní první produkty.
 */
export function pickRelated(cards: Map<string, HTMLElement>, title: string, body: string, links: readonly string[], count = RELATED_COUNT): HTMLElement[] {
	const titleStems = new Set(stems(title));
	const bodyStems = new Set(stems(body));
	const linked = new Set(links.map(pathOf).filter(Boolean));
	const scored = [...cards.values()].map((card, index) => {
		const productStems = new Set(stems(cardTitle(card)));
		let score = 0;
		for (const stem of productStems) {
			if (titleStems.has(stem)) score += 3;
			else if (bodyStems.has(stem)) score += 1;
		}
		const href = card.querySelector<HTMLAnchorElement>('a.name, a.image')?.getAttribute('href');
		if (linked.has(pathOf(href))) score += 10;
		return { card, index, score };
	});
	scored.sort((a, b) => b.score - a.score || a.index - b.index);
	return scored.slice(0, count).map((item) => item.card);
}

/** Adresa úvodního obrázku z `og:image`; logo obchodu (Shoptet ho dává jako výchozí) se nepoužije. */
export function ogImage(doc: Document = document): string | null {
	const content = doc.head.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content?.trim();
	if (!content) return null;
	const path = pathOf(content);
	if (/\/logos?\//i.test(path) || /\.svg$/i.test(path)) return null;
	return content;
}

/** Přesune první obrázek z obsahu nad text; jinak vytvoří obrázek z og:image. Vrací figure, nebo null. */
export function buildCover(article: HTMLElement, doc: Document = document): HTMLElement | null {
	const text = article.querySelector<HTMLElement>('.text');
	const inContent = text?.querySelector<HTMLImageElement>('img');
	const figure = el('figure', 'me-article__cover');
	if (inContent) {
		const holder = inContent.closest('p, figure, a');
		const link = inContent.closest('a');
		const target = link && !link.textContent?.trim() ? link : inContent;
		figure.append(target);
		unveilImages(figure);
		// Odstavec, který po přesunu zůstal prázdný, se odstraní
		if (holder && holder !== target && holder.isConnected && !holder.textContent?.trim() && !holder.querySelector('img')) holder.remove();
	} else {
		const src = ogImage(doc);
		if (!src) return null;
		const img = el('img');
		img.src = src;
		img.alt = '';
		figure.append(img);
	}
	const img = figure.querySelector('img');
	if (!img) return null;
	img.classList.add('me-article__cover-img');
	img.removeAttribute('width');
	img.removeAttribute('height');
	return figure;
}

/** Datum a čas čtení v jednom řádku (nativní `<time>` zůstává). */
export function addMeta(article: HTMLElement, minutes: number): void {
	const time = article.querySelector<HTMLElement>(':scope > time');
	if (!time) return;
	const meta = el('p', 'me-article__meta');
	time.before(meta);
	meta.append(time, el('span', 'me-article__read', `${minutes} ${ARTICLE_TEXT.read}`));
}

function buildRelated(): { root: HTMLElement; grid: HTMLElement } {
	const root = el('section', 'me-related');
	root.setAttribute('aria-labelledby', 'me-related-title');
	root.setAttribute('aria-busy', 'true');
	const title = el('h2', 'me-related__title', ARTICLE_TEXT.related);
	title.id = 'me-related-title';
	const grid = el('div', 'products products-page products-block me-related__grid');
	root.append(title, grid);
	return { root, grid };
}

async function fillRelated(root: HTMLElement, grid: HTMLElement, article: HTMLElement, fetcher?: typeof fetch): Promise<void> {
	try {
		const cards = await loadCards(fetcher);
		const text = article.querySelector<HTMLElement>('.text');
		const title = article.querySelector('h1')?.textContent ?? '';
		const links = Array.from(text?.querySelectorAll('a') ?? [], (a) => a.getAttribute('href') ?? '');
		const picked = pickRelated(cards, title, text?.textContent ?? '', links);
		if (picked.length === 0) throw new Error('žádné produkty');
		const nodes = picked.map((card) => {
			const node = card.cloneNode(true) as HTMLElement;
			unveilImages(node);
			decorateProductCard(node.querySelector<HTMLElement>('.p[data-micro-product-id]') ?? node);
			return node;
		});
		grid.replaceChildren(...nodes);
		const all = el('a', 'me-btn me-btn--outline me-related__all', ARTICLE_TEXT.relatedAll);
		all.href = '/sortiment/';
		root.append(all);
		root.setAttribute('aria-busy', 'false');
		// Obrázky a další skripty Shoptetu u nově vložených karet
		document.dispatchEvent(new CustomEvent('ShoptetDOMPageMoreProductsLoaded'));
	} catch {
		root.remove();
	}
}

/** Doplní článek. Vrací kořen Souvisejících produktů (před načtením karet), nebo null (už upraveno, jiná stránka). */
export function initArticle(root: Document = document, fetcher?: typeof fetch): HTMLElement | null {
	const article = root.querySelector<HTMLElement>('#content .news-item-detail');
	if (!article || article.dataset.meArticle === 'true') return null;
	article.dataset.meArticle = 'true';

	const text = article.querySelector<HTMLElement>('.text');
	addMeta(article, readingMinutes(text?.textContent ?? ''));

	const cover = buildCover(article, root);
	if (cover) (article.querySelector('.me-article__meta') ?? article.querySelector('h1'))?.after(cover);

	const { root: related, grid } = buildRelated();
	const host = article.closest<HTMLElement>('.content-inner') ?? article.parentElement;
	// Na konci obsahu, za předchozím a dalším článkem
	host?.append(related);
	void fillRelated(related, grid, article, fetcher);
	return related;
}
