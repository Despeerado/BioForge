import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { carouselPlugins } from '../core/embla';
import { devLog } from '../core/log';
import { attachCarouselControls, type CarouselControls } from './carousel-controls';

// Sekce Nové články na úvodní stránce: karusel nad nativním blokem Shoptetu (zapíná se v adminu)
//   div.homepage-blog-wrapper.row.blog-wrapper > div.homepage-group-title + div.news-item > a > (.image + .text)
// Komponenta nic nenačítá: wrapper se stane kontejnerem Embla (zůstanou třídy i obsah karet) a vloží se do
// regionu s hlavičkou. Nativní nadpis se přesune do hlavičky vedle odkazu Zobrazit vše (/nase-novinky/).
// Lazy load obrázků (data-src) řeší Shoptet, komponenta na obrázky nesahá.
// Styly: src/styles/components/_blog-carousel.scss (blok me-blog).

const BLOCK = 'me-blog';
const WRAPPER_SELECTOR = '.homepage-blog-wrapper';
const TITLE_CLASS = 'homepage-group-title';
const LIST_URL = '/nase-novinky/';

export interface BlogCarouselDom {
	root: HTMLElement;
	stage: HTMLElement;
	viewport: HTMLElement;
	container: HTMLElement;
	slides: HTMLElement[];
}

export interface BlogCarouselHandle {
	readonly embla: EmblaCarouselType;
	readonly root: HTMLElement;
	destroy(): void;
}

const instances = new WeakMap<HTMLElement, BlogCarouselHandle>();

export function findBlogWrapper(scope: ParentNode = document): HTMLElement | null {
	return scope.querySelector<HTMLElement>(WRAPPER_SELECTOR);
}

function blogSlides(wrapper: HTMLElement): HTMLElement[] {
	return Array.from(wrapper.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.classList.contains('news-item'));
}

/**
 * Obalí nativní blok do regionu (region > hlavička + stage > viewport > wrapper). Karty se jen označí,
 * jejich obsah se nemění. Při opakovaném volání vrací existující prvky.
 */
export function buildBlogCarouselDom(wrapper: HTMLElement): BlogCarouselDom | null {
	const existing = wrapper.closest<HTMLElement>(`.${BLOCK}`);
	const slides = blogSlides(wrapper);
	if (existing) {
		const stage = existing.querySelector<HTMLElement>(`.${BLOCK}__stage`);
		const viewport = existing.querySelector<HTMLElement>(`.${BLOCK}__viewport`);
		return stage && viewport && slides.length > 0 ? { root: existing, stage, viewport, container: wrapper, slides } : null;
	}
	if (slides.length === 0 || !wrapper.parentElement) return null;

	const root = document.createElement('section');
	root.className = BLOCK;
	root.setAttribute('role', 'region');
	root.setAttribute('aria-roledescription', 'carousel');

	const head = document.createElement('div');
	head.className = `${BLOCK}__head`;
	const title = wrapper.querySelector<HTMLElement>(`:scope > .${TITLE_CLASS}`);
	if (title) {
		title.classList.add(`${BLOCK}__title`);
		if (!title.id) title.id = `${BLOCK}-title`;
		root.setAttribute('aria-labelledby', title.id);
		head.appendChild(title);
	} else {
		root.setAttribute('aria-label', 'Nové články');
	}
	const all = document.createElement('a');
	all.className = `${BLOCK}__all me-btn me-btn--outline`;
	all.href = LIST_URL;
	all.textContent = 'Zobrazit vše';
	head.appendChild(all);

	const stage = document.createElement('div');
	stage.className = `${BLOCK}__stage`;
	const viewport = document.createElement('div');
	viewport.className = `${BLOCK}__viewport`;

	wrapper.before(root);
	viewport.appendChild(wrapper);
	stage.appendChild(viewport);
	root.append(head, stage);

	wrapper.classList.add(`${BLOCK}__container`);
	slides.forEach((slide, index) => {
		slide.classList.add(`${BLOCK}__slide`);
		slide.setAttribute('role', 'group');
		slide.setAttribute('aria-roledescription', 'slide');
		slide.setAttribute('aria-label', `${index + 1} z ${slides.length}`);
		// Zabrání nativnímu tažení odkazu a obrázku, které by kolidovalo s tažením karuselu
		slide.querySelectorAll('a, img').forEach((element) => element.setAttribute('draggable', 'false'));
	});

	return { root, stage, viewport, container: wrapper, slides };
}

/** Vodorovné odsazení dráhy (hrana kontejneru) v px, ze kterého se počítá zarovnání snapů. */
function trackEdge(container: HTMLElement): number {
	return parseFloat(getComputedStyle(container).paddingInlineStart) || 0;
}

/** Kolik karet se vejde do šířky kontejneru, nejméně 1. O tolik se posune šipka. */
function cardsPerPage(dom: BlogCarouselDom): number {
	const { viewport, container, slides } = dom;
	const gap = parseFloat(getComputedStyle(container).columnGap) || 0;
	const width = slides[0]?.getBoundingClientRect().width ?? 0;
	if (width <= 0) return 1;
	const available = viewport.clientWidth - 2 * trackEdge(container);
	return Math.max(Math.floor((available + gap) / (width + gap)), 1);
}

/** Spustí karusel nad nativním blokem článků. Opakované volání vrací stejnou instanci, bez karet vrací null. */
export function initBlogCarousel(scope: ParentNode = document): BlogCarouselHandle | null {
	const wrapper = findBlogWrapper(scope);
	if (!wrapper) return null;
	const existing = instances.get(wrapper);
	if (existing) return existing;

	const dom = buildBlogCarouselDom(wrapper);
	if (!dom) return null;
	const { root, stage, viewport, container, slides } = dom;

	const options: EmblaOptionsType = {
		align: () => trackEdge(container),
		containScroll: 'trimSnaps',
		loop: false,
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
			prev: 'Předchozí články',
			next: 'Další články',
			dot: (position, count) => `Přejít na pozici ${position + 1} z ${count}`,
		},
		getStep: () => cardsPerPage(dom),
	});

	const handle: BlogCarouselHandle = {
		embla,
		root,
		destroy() {
			controls.destroy();
			embla.destroy();
			instances.delete(wrapper);
		},
	};
	instances.set(wrapper, handle);
	devLog('blog carousel ready', slides.length);
	return handle;
}
