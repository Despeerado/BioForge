import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { carouselPlugins } from '../core/embla';
import { devLog } from '../core/log';
import { attachCarouselControls, type CarouselControls } from './carousel-controls';

// Karusely produktových skupin na úvodní stránce. Shoptet dává každou skupinu jako
//   div.homepage-group-title (nadpis, text libovolný)
//   div#products-N.products.products-block[data-testid="productGroup_N"] > div.product > div.p
// Komponenta skupinu nenahrazuje: samotný #products-N se stane kontejnerem Embla (zůstanou id, třídy
// i data-testid) a vloží se do viewportu uvnitř regionu karuselu. Karty (.product) se nemění.
// Lazy load obrázků řeší Shoptet (shoptet.images.unveil nastaví src a loading="lazy"), prohlížeč je načte,
// jakmile karty posunem dorazí do blízkosti okna. Komponenta na obrázky nesahá.
// Styly: src/styles/components/_product-carousel.scss (třídy block product-carousel).

const BLOCK = 'product-carousel';
const GROUP_SELECTOR = '[data-testid^="productGroup_"], .products-block[class*="homepage-products-"]';
const TITLE_CLASS = 'homepage-group-title';

export interface ProductCarouselDom {
	root: HTMLElement;
	stage: HTMLElement;
	viewport: HTMLElement;
	container: HTMLElement;
	slides: HTMLElement[];
}

export interface ProductCarouselHandle {
	readonly embla: EmblaCarouselType;
	readonly root: HTMLElement;
	destroy(): void;
}

const instances = new WeakMap<HTMLElement, ProductCarouselHandle>();

/** Všechny produktové skupiny v dané oblasti (podle struktury Shoptetu, ne podle nadpisu ani pořadí). */
export function findProductGroups(scope: ParentNode = document): HTMLElement[] {
	return Array.from(scope.querySelectorAll<HTMLElement>(GROUP_SELECTOR));
}

/** Nadpis skupiny: nejbližší předchozí sourozenec s `.homepage-group-title`, který nepatří jiné skupině. */
export function findGroupTitle(group: HTMLElement): HTMLElement | null {
	// Přestavěná skupina leží uvnitř regionu, nadpis je pak předchůdce regionu
	const start = group.closest<HTMLElement>(`.${BLOCK}`) ?? group;
	let sibling = start.previousElementSibling;
	while (sibling) {
		if (sibling instanceof HTMLElement) {
			if (sibling.classList.contains(TITLE_CLASS)) return sibling;
			if (sibling.matches(GROUP_SELECTOR) || sibling.classList.contains(BLOCK)) return null;
		}
		sibling = sibling.previousElementSibling;
	}
	return null;
}

function productSlides(group: HTMLElement): HTMLElement[] {
	return Array.from(group.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.classList.contains('product'));
}

/**
 * Obalí skupinu do regionu karuselu (region > stage > viewport > skupina). Karty se jen označí,
 * jejich obsah ani prvky skupiny se nemění. Při opakovaném volání vrací existující prvky.
 */
export function buildProductCarouselDom(group: HTMLElement, index = 0): ProductCarouselDom | null {
	const existing = group.closest<HTMLElement>(`.${BLOCK}`);
	if (existing) {
		const stage = existing.querySelector<HTMLElement>(`.${BLOCK}__stage`);
		const viewport = existing.querySelector<HTMLElement>(`.${BLOCK}__viewport`);
		const slides = productSlides(group);
		return stage && viewport && slides.length > 0 ? { root: existing, stage, viewport, container: group, slides } : null;
	}

	const slides = productSlides(group);
	if (slides.length === 0 || !group.parentElement) return null;

	const root = document.createElement('div');
	root.className = BLOCK;
	root.setAttribute('role', 'region');
	root.setAttribute('aria-roledescription', 'carousel');
	const title = findGroupTitle(group);
	if (title) {
		if (!title.id) title.id = `${group.id || `${BLOCK}-${index + 1}`}-title`;
		root.setAttribute('aria-labelledby', title.id);
	} else {
		root.setAttribute('aria-label', 'Produkty');
	}

	const stage = document.createElement('div');
	stage.className = `${BLOCK}__stage`;
	const viewport = document.createElement('div');
	viewport.className = `${BLOCK}__viewport`;

	group.before(root);
	viewport.appendChild(group);
	stage.appendChild(viewport);
	root.appendChild(stage);

	group.classList.add(`${BLOCK}__container`);
	slides.forEach((slide, slideIndex) => {
		slide.classList.add(`${BLOCK}__slide`);
		slide.setAttribute('role', 'group');
		slide.setAttribute('aria-roledescription', 'slide');
		slide.setAttribute('aria-label', `${slideIndex + 1} z ${slides.length}`);
		// Zabrání nativnímu tažení odkazu a obrázku, které by kolidovalo s tažením karuselu
		slide.querySelectorAll('a, img').forEach((element) => element.setAttribute('draggable', 'false'));
	});

	return { root, stage, viewport, container: group, slides };
}

/** Vodorovné odsazení dráhy (hrana kontejneru) v px, ze kterého se počítá zarovnání snapů. */
function trackEdge(container: HTMLElement): number {
	return parseFloat(getComputedStyle(container).paddingInlineStart) || 0;
}

/** Kolik karet se vejde do šířky kontejneru (mezi hranami loga), nejméně 1. O tolik se posune šipka. */
function cardsPerPage(dom: ProductCarouselDom): number {
	const { viewport, container, slides } = dom;
	const style = getComputedStyle(container);
	const gap = parseFloat(style.columnGap) || 0;
	const width = slides[0]?.getBoundingClientRect().width ?? 0;
	if (width <= 0) return 1;
	const available = viewport.clientWidth - 2 * trackEdge(container);
	return Math.max(Math.floor((available + gap) / (width + gap)), 1);
}

/** Spustí karusel nad jednou skupinou. Opakované volání vrací stejnou instanci, bez karet vrací null. */
export function initProductCarousel(group: HTMLElement, index = 0): ProductCarouselHandle | null {
	const existing = instances.get(group);
	if (existing) return existing;

	const dom = buildProductCarouselDom(group, index);
	if (!dom) return null;
	const { root, stage, viewport, container, slides } = dom;

	// Snap zarovná kartu na hranu kontejneru (ne na okraj okna), takže po posunu leží karty stejně jako první
	const options: EmblaOptionsType = {
		align: () => trackEdge(container),
		containScroll: 'trimSnaps',
		loop: false,
		// Když se všechny karty vejdou, není co tahat
		watchDrag: (api) => api.canScrollPrev() || api.canScrollNext(),
	};
	const embla = EmblaCarousel(viewport, options, carouselPlugins());

	const controls: CarouselControls = attachCarouselControls({
		embla,
		block: BLOCK,
		root,
		arrowHost: stage,
		prevFirst: true,
		labels: {
			prev: 'Předchozí produkty',
			next: 'Další produkty',
			dot: (position, count) => `Přejít na pozici ${position + 1} z ${count}`,
		},
		getStep: () => cardsPerPage(dom),
	});

	const handle: ProductCarouselHandle = {
		embla,
		root,
		destroy() {
			controls.destroy();
			embla.destroy();
			instances.delete(group);
		},
	};
	instances.set(group, handle);
	devLog('product carousel ready', group.id, slides.length);
	return handle;
}

/** Spustí karusely nad všemi produktovými skupinami v dané oblasti. */
export function initProductCarousels(scope: ParentNode = document): ProductCarouselHandle[] {
	const groups = findProductGroups(scope);
	// Nejdřív všechny zápisy do DOM, teprve potom měření (Embla): jinak by každá skupina vynutila nové rozvržení
	groups.forEach((group, index) => buildProductCarouselDom(group, index));
	return groups.flatMap((group, index) => {
		const handle = initProductCarousel(group, index);
		return handle ? [handle] : [];
	});
}
