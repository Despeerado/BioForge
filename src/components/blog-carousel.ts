import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { devLog } from '../core/log';
import { attachCarouselControls, type CarouselControls } from './carousel-controls';
import { findProductGroups } from './product-carousel';

// Sekce Blog na úvodní stránce: karusel posledních článků. Články se načtou z výpisu Shoptetu
//   /nase-novinky/ > .news-wrapper#newsWrapper > .news-item > .text > a.title[data-testid=textArticleTitle] + time + .description
// Výpis nemá miniaturu ani samostatný perex, proto karta bere první obrázek z položky (pokud existuje)
// a jinak zobrazí placeholder. Sekce vzniká jen v JS (bez něj se nic nevloží) a při chybě fetch zůstane stránka beze změny.
// Styly: src/styles/components/_blog-carousel.scss (blok me-blog).

const BLOCK = 'me-blog';
const LIST_URL = '/nase-novinky/';
export const MAX_ARTICLES = 10;
const SVG_NS = 'http://www.w3.org/2000/svg';

export interface BlogArticle {
	title: string;
	url: string;
	/** Datum tak, jak ho vypisuje Shoptet (např. 10.12.2026), prázdné, když ho výpis nemá */
	date: string;
	/** Hodnota atributu datetime pro prvek time */
	dateTime: string;
	image: { src: string; alt: string; width: number; height: number } | null;
}

export interface BlogCarouselHandle {
	readonly embla: EmblaCarouselType;
	readonly root: HTMLElement;
	destroy(): void;
}

const instances = new WeakMap<HTMLElement, BlogCarouselHandle>();
let pending: Promise<HTMLElement | null> | null = null;

function positiveInt(value: string | null): number {
	const parsed = Number.parseInt(value ?? '', 10);
	return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/** Vyparsuje články z HTML výpisu /nase-novinky/ (nejvýš MAX_ARTICLES, bez položek bez nadpisu nebo odkazu). */
export function parseArticles(html: string): BlogArticle[] {
	const doc = new DOMParser().parseFromString(html, 'text/html');
	const articles: BlogArticle[] = [];
	for (const item of Array.from(doc.querySelectorAll('.news-wrapper .news-item'))) {
		const link = item.querySelector<HTMLAnchorElement>('a.title[data-testid="textArticleTitle"], a.title');
		const title = link?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
		const url = link?.getAttribute('href')?.trim() ?? '';
		if (!title || !url) continue;

		const time = item.querySelector('time');
		const img = item.querySelector('img');
		const src = img?.getAttribute('data-src') || img?.getAttribute('src') || '';
		articles.push({
			title,
			url,
			date: time?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
			dateTime: time?.getAttribute('datetime')?.trim() ?? '',
			image:
				img && src && !src.startsWith('data:')
					? { src, alt: img.getAttribute('alt') ?? '', width: positiveInt(img.getAttribute('width')), height: positiveInt(img.getAttribute('height')) }
					: null,
		});
		if (articles.length >= MAX_ARTICLES) break;
	}
	return articles;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const element = document.createElement(tag);
	element.className = className;
	if (text !== undefined) element.textContent = text;
	return element;
}

function placeholder(): HTMLElement {
	const wrap = el('div', `${BLOCK}__media ${BLOCK}__media--empty`);
	wrap.setAttribute('aria-hidden', 'true');
	const svg = document.createElementNS(SVG_NS, 'svg');
	svg.setAttribute('class', `${BLOCK}__placeholder`);
	svg.setAttribute('viewBox', '0 0 24 24');
	svg.setAttribute('focusable', 'false');
	const path = document.createElementNS(SVG_NS, 'path');
	path.setAttribute('d', 'M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z');
	svg.appendChild(path);
	wrap.appendChild(svg);
	return wrap;
}

function buildCard(article: BlogArticle, index: number, total: number): HTMLElement {
	const card = el('article', `${BLOCK}__slide`);
	card.setAttribute('role', 'group');
	card.setAttribute('aria-roledescription', 'slide');
	card.setAttribute('aria-label', `${index + 1} z ${total}`);

	const inner = el('div', `${BLOCK}__card`);
	if (article.image) {
		const media = el('div', `${BLOCK}__media`);
		const img = document.createElement('img');
		img.className = `${BLOCK}__image`;
		img.src = article.image.src;
		img.alt = article.image.alt;
		img.setAttribute('loading', 'lazy');
		img.setAttribute('decoding', 'async');
		img.draggable = false;
		// Rozměry kvůli CLS; poměr karty vynutí CSS (aspect-ratio + object-fit)
		img.width = article.image.width || 640;
		img.height = article.image.height || 480;
		media.appendChild(img);
		inner.appendChild(media);
	} else {
		inner.appendChild(placeholder());
	}

	const body = el('div', `${BLOCK}__body`);
	if (article.date) {
		const time = el('time', `${BLOCK}__date`, article.date);
		if (article.dateTime) time.setAttribute('datetime', article.dateTime);
		body.appendChild(time);
	}
	// Odkaz je jen v nadpisu, celou kartu klikací dělá ::after odkazu
	const heading = el('h3', `${BLOCK}__name`);
	const link = el('a', `${BLOCK}__link`, article.title);
	link.href = article.url;
	link.draggable = false;
	heading.appendChild(link);
	body.appendChild(heading);
	inner.appendChild(body);
	card.appendChild(inner);
	return card;
}

/** Sestaví sekci (header s odkazem Zobrazit vše + viewport s kartami). Bez článků vrací null. */
export function buildBlogSection(articles: BlogArticle[]): HTMLElement | null {
	if (articles.length === 0) return null;
	const list = articles.slice(0, MAX_ARTICLES);

	const root = el('section', BLOCK);
	root.setAttribute('role', 'region');
	root.setAttribute('aria-roledescription', 'carousel');
	root.setAttribute('aria-labelledby', `${BLOCK}-title`);

	const head = el('div', `${BLOCK}__head`);
	const title = el('h2', `${BLOCK}__title homepage-group-title h4`, 'Z našeho blogu');
	title.id = `${BLOCK}-title`;
	const all = el('a', `${BLOCK}__all me-btn me-btn--outline`, 'Zobrazit vše');
	all.href = LIST_URL;
	head.append(title, all);

	const stage = el('div', `${BLOCK}__stage`);
	const viewport = el('div', `${BLOCK}__viewport`);
	const container = el('div', `${BLOCK}__container`);
	list.forEach((article, index) => container.appendChild(buildCard(article, index, list.length)));
	viewport.appendChild(container);
	stage.appendChild(viewport);
	root.append(head, stage);
	return root;
}

/** Spustí Emblu nad hotovou sekcí (musí být ve stránce kvůli měření). */
export function initBlogEmbla(root: HTMLElement): BlogCarouselHandle | null {
	const existing = instances.get(root);
	if (existing) return existing;
	const stage = root.querySelector<HTMLElement>(`.${BLOCK}__stage`);
	const viewport = root.querySelector<HTMLElement>(`.${BLOCK}__viewport`);
	const container = root.querySelector<HTMLElement>(`.${BLOCK}__container`);
	if (!stage || !viewport || !container) return null;

	const edge = (): number => parseFloat(getComputedStyle(container).paddingInlineStart) || 0;
	const options: EmblaOptionsType = {
		align: edge,
		containScroll: 'trimSnaps',
		loop: false,
		watchDrag: (api) => api.canScrollPrev() || api.canScrollNext(),
	};
	const embla = EmblaCarousel(viewport, options);

	const controls: CarouselControls = attachCarouselControls({
		embla,
		block: BLOCK,
		root,
		arrowHost: stage,
		prevFirst: true,
		labels: {
			prev: 'Předchozí články',
			next: 'Další články',
			dot: (position, count) => `Přejít na pozici ${position + 1} z ${count}`,
		},
		getStep: () => {
			const slide = container.firstElementChild as HTMLElement | null;
			const width = slide?.getBoundingClientRect().width ?? 0;
			if (width <= 0) return 1;
			const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
			return Math.max(Math.floor((viewport.clientWidth - 2 * edge() + gap) / (width + gap)), 1);
		},
	});

	const handle: BlogCarouselHandle = {
		embla,
		root,
		destroy() {
			controls.destroy();
			embla.destroy();
			instances.delete(root);
			root.remove();
		},
	};
	instances.set(root, handle);
	return handle;
}

/** Místo pro sekci: za posledním karuselem produktové skupiny, jinak na konec hlavního obsahu. */
function insertSection(root: HTMLElement): boolean {
	const groups = findProductGroups(document);
	const last = groups[groups.length - 1];
	if (last) {
		(last.closest<HTMLElement>('.product-carousel') ?? last).after(root);
		return true;
	}
	const main = document.querySelector<HTMLElement>('main.content');
	if (!main) return false;
	main.appendChild(root);
	return true;
}

async function load(): Promise<HTMLElement | null> {
	const existing = document.querySelector<HTMLElement>(`.${BLOCK}`);
	if (existing) return existing;
	try {
		const response = await fetch(LIST_URL, { credentials: 'same-origin' });
		if (!response.ok) return null;
		const root = buildBlogSection(parseArticles(await response.text()));
		// Mezitím mohla sekci vložit jiná instance
		if (!root || document.querySelector(`.${BLOCK}`) || !insertSection(root)) return null;
		initBlogEmbla(root);
		devLog('blog carousel ready', root.querySelectorAll(`.${BLOCK}__slide`).length);
		return root;
	} catch (error) {
		devLog('blog carousel failed', error);
		return null;
	}
}

/** Načte články a vloží sekci Blog. Opakované volání (i souběžné) vloží sekci jen jednou. */
export function initBlogCarousel(): Promise<HTMLElement | null> {
	pending ??= load().finally(() => {
		pending = null;
	});
	return pending;
}
