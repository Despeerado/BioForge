import EmblaCarousel, { type EmblaCarouselType, type EmblaOptionsType } from 'embla-carousel';
import { carouselPlugins } from '../core/embla';
import { devLog } from '../core/log';
import { attachAutoplay, attachCarouselControls, type Autoplay, type CarouselControls } from './carousel-controls';

// Karusel bannerů na úvodní stránce. Shoptet dodává Bootstrap 3 karusel (#carousel > .carousel-inner > .item),
// komponenta ho vypne, přestaví DOM do struktury Embla (viewport > container > slides) a přidá ovládání.
// Styly: src/styles/components/_banner-carousel.scss (třídy block banner-carousel).

const BLOCK = 'banner-carousel';
const READY_ATTR = 'meCarousel';
const DEFAULT_INTERVAL_MS = 5000;

export interface BannerDom {
	stage: HTMLElement;
	viewport: HTMLElement;
	container: HTMLElement;
	slides: HTMLElement[];
}

export interface BannerCarouselHandle {
	readonly embla: EmblaCarouselType;
	destroy(): void;
}

type JQueryLike = {
	fn?: { carousel?: unknown };
	(element: Element): {
		carousel(command: string): unknown;
		off(namespace: string): unknown;
		removeData(key: string): unknown;
	};
};

const instances = new WeakMap<HTMLElement, BannerCarouselHandle>();

/** Vypne Bootstrap karusel: bez data-ride se sám nespustí, běžící instanci zastaví a odpojí jeho události. */
export function disableBootstrapCarousel(root: HTMLElement, jquery: JQueryLike | undefined = (window as { jQuery?: JQueryLike }).jQuery): void {
	root.removeAttribute('data-ride');
	root.removeAttribute('data-interval');
	if (!jquery?.fn?.carousel) return;
	try {
		const $root = jquery(root);
		$root.carousel('pause');
		$root.off('.bs.carousel');
		$root.removeData('bs.carousel');
	} catch (error) {
		devLog('bootstrap carousel disable failed', error);
	}
}

/**
 * Přestaví Bootstrap strukturu na Embla strukturu. Původní prvky (odkazy, data-ec-promo-id, obrázky, alt)
 * se jen přesouvají. Při opakovaném volání nad přestavěným DOM vrací existující prvky.
 */
export function buildCarouselDom(root: HTMLElement): BannerDom | null {
	if (root.classList.contains(BLOCK)) {
		const stage = root.querySelector<HTMLElement>(`.${BLOCK}__stage`);
		const viewport = root.querySelector<HTMLElement>(`.${BLOCK}__viewport`);
		const container = root.querySelector<HTMLElement>(`.${BLOCK}__container`);
		if (!stage || !viewport || !container) return null;
		const slides = Array.from(container.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
		return slides.length > 0 ? { stage, viewport, container, slides } : null;
	}

	const inner = root.querySelector<HTMLElement>('.carousel-inner');
	const items = inner ? Array.from(inner.children).filter((child): child is HTMLElement => child instanceof HTMLElement && child.classList.contains('item')) : [];
	if (!inner || items.length === 0) return null;

	const stage = document.createElement('div');
	stage.className = `${BLOCK}__stage`;
	const viewport = document.createElement('div');
	viewport.className = `${BLOCK}__viewport`;
	const container = document.createElement('div');
	container.className = `${BLOCK}__container`;

	items.forEach((item, index) => {
		item.classList.remove('item', 'active', 'next', 'prev', 'left', 'right');
		item.classList.add(`${BLOCK}__slide`);
		item.setAttribute('role', 'group');
		item.setAttribute('aria-roledescription', 'slide');
		item.setAttribute('aria-label', `${index + 1} z ${items.length}`);
		// Zabrání nativnímu tažení obrázku a odkazu, které by kolidovalo s tažením karuselu
		item.querySelectorAll('a, img').forEach((element) => element.setAttribute('draggable', 'false'));
		container.appendChild(item);
	});

	viewport.appendChild(container);
	stage.appendChild(viewport);
	root.querySelectorAll('.carousel-control').forEach((control) => control.remove());
	inner.replaceWith(stage);

	root.classList.remove('carousel', 'slide');
	root.classList.add(BLOCK);
	root.setAttribute('role', 'region');
	root.setAttribute('aria-roledescription', 'carousel');
	root.setAttribute('aria-label', 'Bannery');

	return { stage, viewport, container, slides: items };
}

/**
 * Lazy load Shoptetu: obrázky mají data-src a prázdné SVG v src. Karusel má nejvýše pár slidů, takže se načtou
 * všechny. Slidy viditelné hned dostanou běžnou prioritu místo fetchpriority="low".
 */
export function loadSlideImages(slides: HTMLElement[], visibleIndexes: number[] = []): void {
	slides.forEach((slide, index) => {
		slide.querySelectorAll<HTMLImageElement>('img[data-src]').forEach((image) => {
			const source = image.getAttribute('data-src');
			if (!source) return;
			if (visibleIndexes.includes(index) && image.getAttribute('fetchpriority') === 'low') image.removeAttribute('fetchpriority');
			image.removeAttribute('data-src');
			image.setAttribute('src', source);
		});
	});
}

/** Indexy slidů, které se aspoň zčásti překrývají s viewportem (Embla slidesInView je asynchronní). */
export function visibleSlideIndexes(viewport: HTMLElement, slides: HTMLElement[]): number[] {
	const area = viewport.getBoundingClientRect();
	return slides.flatMap((slide, index) => {
		const box = slide.getBoundingClientRect();
		return box.width > 0 && box.right > area.left && box.left < area.right ? [index] : [];
	});
}

/** Spustí karusel nad #carousel. Opakované volání vrací stejnou instanci, bez karuselu nebo slidů vrací null. */
export function initBannerCarousel(root: HTMLElement | null = document.querySelector<HTMLElement>('#carousel')): BannerCarouselHandle | null {
	if (!root) return null;
	const existing = instances.get(root);
	if (existing) return existing;
	if (root.dataset[READY_ATTR]) return null;

	// Interval nativního karuselu (data-interval) se přečte dřív, než ho disableBootstrapCarousel odstraní
	const interval = Number(root.getAttribute('data-interval')) || DEFAULT_INTERVAL_MS;
	disableBootstrapCarousel(root);
	const dom = buildCarouselDom(root);
	if (!dom) return null;
	const { stage, viewport, container, slides } = dom;

	const options: EmblaOptionsType = { align: 'start', containScroll: 'trimSnaps', loop: false };
	const embla = EmblaCarousel(viewport, options, carouselPlugins());
	// Měření před vložením ovládání (zápisů do DOM), aby nevzniklo druhé vynucené rozvržení
	const visibleIndexes = visibleSlideIndexes(viewport, slides);
	// Při přehrávání se změny neohlašují (autoplay by čtečku zahlcoval), při pauze a bez autoplaye ano
	container.setAttribute('aria-live', 'polite');

	const controls: CarouselControls = attachCarouselControls({
		embla,
		block: BLOCK,
		root,
		arrowHost: stage,
		dotsHost: root,
		labels: {
			prev: 'Předchozí banner',
			next: 'Další banner',
			dot: (index, count) => (count === slides.length ? `Přejít na banner ${index + 1}` : `Přejít na pozici ${index + 1} z ${count}`),
		},
	});
	const autoplay: Autoplay = attachAutoplay({ embla, block: BLOCK, root, host: root, liveRegion: container, interval });
	loadSlideImages(slides, visibleIndexes);
	root.dataset[READY_ATTR] = '1';

	const handle: BannerCarouselHandle = {
		embla,
		destroy() {
			autoplay.destroy();
			controls.destroy();
			embla.destroy();
			container.removeAttribute('aria-live');
			delete root.dataset[READY_ATTR];
			instances.delete(root);
		},
	};
	instances.set(root, handle);
	devLog('banner carousel ready', slides.length);
	return handle;
}
