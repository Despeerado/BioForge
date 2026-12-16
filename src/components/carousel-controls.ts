import type { EmblaCarouselType } from 'embla-carousel';
import { ICON_CAROUSEL_NEXT, ICON_CAROUSEL_PAUSE, ICON_CAROUSEL_PLAY, ICON_CAROUSEL_PREV } from '../core/icons';

// Společné ovládání karuselů nad Emblou (bannery, produktové skupiny): šipky, tečky, stavy disabled,
// přesun fokusu z právě skrývané šipky a úklid. Karusel si připraví Embla instanci a DOM,
// modul k ní jen připojí tlačítka. Styly tlačítek: src/styles/components/_carousel-controls.scss.

export interface CarouselLabels {
	prev: string;
	next: string;
	/** Popisek tečky: `index` je od 0, `count` je počet pozic */
	dot: (index: number, count: number) => string;
}

export interface CarouselControlsOptions {
	embla: EmblaCarouselType;
	/** Název BEM bloku karuselu, podle něj se tvoří třídy `${block}__arrow`, `${block}__dot` a `${block}--static` */
	block: string;
	/** Kořen karuselu, dostává modifikátor `--static`, když není kam posouvat */
	root: HTMLElement;
	/** Prvek, do kterého se vloží šipky */
	arrowHost: HTMLElement;
	/** Prvek, do kterého se vloží tečky. Bez něj karusel tečky nemá. */
	dotsHost?: HTMLElement | null;
	/** Šipka zpět se vloží před ostatní obsah hostitele (pořadí Tab: ovládání před slidy) */
	prevFirst?: boolean;
	labels: CarouselLabels;
	/** O kolik pozic se posune šipka. Výchozí je 1. */
	getStep?: () => number;
}

export interface CarouselControls {
	readonly prev: HTMLButtonElement;
	readonly next: HTMLButtonElement;
	readonly dots: HTMLElement | null;
	/** Přepočítá stav ovládání (aktivní tečka, disabled šipky, `--static`) */
	update(): void;
	destroy(): void;
}

export function createArrow(block: string, direction: 'prev' | 'next', label: string): HTMLButtonElement {
	const button = document.createElement('button');
	button.type = 'button';
	button.className = `${block}__arrow ${block}__arrow--${direction}`;
	button.setAttribute('aria-label', label);
	button.insertAdjacentHTML('beforeend', direction === 'prev' ? ICON_CAROUSEL_PREV : ICON_CAROUSEL_NEXT);
	return button;
}

/** Připojí šipky (a volitelně tečky) k Embla instanci. Vrací ovládání s `update()` a `destroy()`. */
export function attachCarouselControls(options: CarouselControlsOptions): CarouselControls {
	const { embla, block, root, arrowHost, dotsHost = null, prevFirst = false, labels, getStep } = options;

	const prev = createArrow(block, 'prev', labels.prev);
	const next = createArrow(block, 'next', labels.next);
	if (prevFirst) arrowHost.prepend(prev);
	else arrowHost.appendChild(prev);
	arrowHost.appendChild(next);

	let dots: HTMLElement | null = null;
	if (dotsHost) {
		dots = document.createElement('div');
		dots.className = `${block}__dots`;
		dotsHost.appendChild(dots);
	}

	const lastIndex = (): number => Math.max(embla.scrollSnapList().length - 1, 0);
	const goTo = (index: number): void => embla.scrollTo(Math.min(Math.max(index, 0), lastIndex()));
	const step = (): number => Math.max(Math.floor(getStep?.() ?? 1), 1);

	const renderDots = (): void => {
		if (!dots) return;
		const count = embla.scrollSnapList().length;
		dots.replaceChildren();
		for (let index = 0; index < count; index += 1) {
			const dot = document.createElement('button');
			dot.type = 'button';
			dot.className = `${block}__dot`;
			dot.setAttribute('aria-label', labels.dot(index, count));
			dot.addEventListener('click', () => goTo(index));
			dots?.appendChild(dot);
		}
	};

	const update = (): void => {
		const count = embla.scrollSnapList().length;
		const selected = embla.selectedScrollSnap();
		root.classList.toggle(`${block}--static`, count <= 1);
		dots?.querySelectorAll<HTMLElement>(`.${block}__dot`).forEach((dot, index) => {
			if (index === selected) dot.setAttribute('aria-current', 'true');
			else dot.removeAttribute('aria-current');
			dot.classList.toggle(`${block}__dot--active`, index === selected);
		});

		// Skrývaná šipka nesmí stáhnout fokus: druhou šipku nejdřív povolím a přesunu na ni fokus
		const prevDisabled = !embla.canScrollPrev();
		const nextDisabled = !embla.canScrollNext();
		const active = document.activeElement;
		if (!prevDisabled) prev.disabled = false;
		if (!nextDisabled) next.disabled = false;
		if (prevDisabled && active === prev && !nextDisabled) next.focus({ preventScroll: true });
		if (nextDisabled && active === next && !prevDisabled) prev.focus({ preventScroll: true });
		prev.disabled = prevDisabled;
		next.disabled = nextDisabled;
	};

	const onPrev = (): void => goTo(embla.selectedScrollSnap() - step());
	const onNext = (): void => goTo(embla.selectedScrollSnap() + step());
	const onReInit = (): void => {
		renderDots();
		update();
	};

	prev.addEventListener('click', onPrev);
	next.addEventListener('click', onNext);
	embla.on('select', update);
	embla.on('reInit', onReInit);

	renderDots();
	update();

	return {
		prev,
		next,
		dots,
		update,
		destroy() {
			prev.removeEventListener('click', onPrev);
			next.removeEventListener('click', onNext);
			embla.off('select', update);
			embla.off('reInit', onReInit);
			prev.remove();
			next.remove();
			dots?.remove();
			root.classList.remove(`${block}--static`);
		},
	};
}

export interface AutoplayOptions {
	embla: EmblaCarouselType;
	block: string;
	root: HTMLElement;
	/** Kam se vloží tlačítko pauza/přehrát */
	host: HTMLElement;
	/** Prvek s aria-live: při přehrávání se ohlašování vypíná, při pauze zapíná */
	liveRegion?: HTMLElement | null;
	interval: number;
	labels?: { pause: string; play: string };
	/** Výchozí: media query prefers-reduced-motion */
	reducedMotion?: () => boolean;
}

export interface Autoplay {
	readonly button: HTMLButtonElement | null;
	readonly playing: () => boolean;
	pause(): void;
	play(): void;
	destroy(): void;
}

const AUTOPLAY_LABELS = { pause: 'Zastavit automatické přehrávání', play: 'Spustit automatické přehrávání' };
const prefersReducedMotion = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Automatické přehrávání s tlačítkem pauza/přehrát (WCAG 2.2.2). Při prefers-reduced-motion se nespustí vůbec
 * (tlačítko se nevytvoří). Počítadlo se zastaví i při najetí myší a při fokusu uvnitř karuselu, aniž by se změnil
 * stav tlačítka. Na konci se vrací na první slide.
 */
export function attachAutoplay(options: AutoplayOptions): Autoplay {
	const { embla, block, root, host, liveRegion = null, interval, labels = AUTOPLAY_LABELS, reducedMotion = prefersReducedMotion } = options;
	if (reducedMotion() || embla.scrollSnapList().length <= 1) {
		return { button: null, playing: () => false, pause() {}, play() {}, destroy() {} };
	}

	const button = document.createElement('button');
	button.type = 'button';
	button.className = `${block}__toggle`;
	host.appendChild(button);

	let isPlaying = true;
	let held = false;
	let timer: number | undefined;

	const stop = (): void => {
		if (timer !== undefined) window.clearTimeout(timer);
		timer = undefined;
	};
	const schedule = (): void => {
		stop();
		if (!isPlaying || held) return;
		timer = window.setTimeout(() => {
			if (embla.canScrollNext()) embla.scrollNext();
			else embla.scrollTo(0);
		}, interval);
	};
	const render = (): void => {
		button.setAttribute('aria-label', isPlaying ? labels.pause : labels.play);
		button.replaceChildren();
		button.insertAdjacentHTML('beforeend', isPlaying ? ICON_CAROUSEL_PAUSE : ICON_CAROUSEL_PLAY);
		liveRegion?.setAttribute('aria-live', isPlaying ? 'off' : 'polite');
		root.classList.toggle(`${block}--paused`, !isPlaying);
	};
	const set = (value: boolean): void => {
		isPlaying = value;
		render();
		schedule();
	};

	const onToggle = (): void => set(!isPlaying);
	const hold = (): void => {
		held = true;
		stop();
	};
	const release = (): void => {
		held = false;
		schedule();
	};
	const onFocusOut = (event: FocusEvent): void => {
		if (!root.contains(event.relatedTarget as Node | null)) release();
	};

	button.addEventListener('click', onToggle);
	root.addEventListener('mouseenter', hold);
	root.addEventListener('mouseleave', release);
	root.addEventListener('focusin', hold);
	root.addEventListener('focusout', onFocusOut);
	embla.on('select', schedule);
	render();
	schedule();

	return {
		button,
		playing: () => isPlaying,
		pause: () => set(false),
		play: () => set(true),
		destroy() {
			stop();
			button.removeEventListener('click', onToggle);
			root.removeEventListener('mouseenter', hold);
			root.removeEventListener('mouseleave', release);
			root.removeEventListener('focusin', hold);
			root.removeEventListener('focusout', onFocusOut);
			embla.off('select', schedule);
			root.classList.remove(`${block}--paused`);
			liveRegion?.setAttribute('aria-live', 'polite');
			button.remove();
		},
	};
}
