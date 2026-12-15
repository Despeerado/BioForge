import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EmblaCarouselType } from 'embla-carousel';
import { attachCarouselControls, createArrow } from '../../src/components/carousel-controls';

type Listener = () => void;

/** Minimální náhrada Embla instance: jen to, co ovládání používá */
function fakeEmbla(snaps: number, selected = 0) {
	const state = { snaps, selected };
	const listeners = new Map<string, Set<Listener>>();
	const api = {
		scrollSnapList: () => Array.from({ length: state.snaps }, (_, index) => index),
		selectedScrollSnap: () => state.selected,
		canScrollPrev: () => state.selected > 0,
		canScrollNext: () => state.selected < state.snaps - 1,
		scrollTo: vi.fn((index: number) => {
			state.selected = index;
			listeners.get('select')?.forEach((listener) => listener());
		}),
		on: vi.fn((event: string, listener: Listener) => {
			listeners.set(event, (listeners.get(event) ?? new Set()).add(listener));
			return api;
		}),
		off: vi.fn((event: string, listener: Listener) => {
			listeners.get(event)?.delete(listener);
			return api;
		}),
	};
	return { api, state, listeners, embla: api as unknown as EmblaCarouselType };
}

const labels = { prev: 'Zpět', next: 'Dále', dot: (index: number, count: number) => `Pozice ${index + 1} z ${count}` };

function setup(snaps: number, options: { dots?: boolean; prevFirst?: boolean; getStep?: () => number; selected?: number } = {}) {
	document.body.innerHTML = '<div class="demo"><div class="demo__stage"><div class="demo__viewport"></div></div></div>';
	const root = document.querySelector('.demo') as HTMLElement;
	const stage = document.querySelector('.demo__stage') as HTMLElement;
	const fake = fakeEmbla(snaps, options.selected ?? 0);
	const controls = attachCarouselControls({
		embla: fake.embla,
		block: 'demo',
		root,
		arrowHost: stage,
		dotsHost: options.dots ? root : null,
		prevFirst: options.prevFirst,
		labels,
		getStep: options.getStep,
	});
	return { root, stage, controls, ...fake };
}

describe('createArrow', () => {
	it('vytvoří tlačítko type=button s popiskem a skrytou ikonou', () => {
		const button = createArrow('demo', 'next', 'Dále');

		expect(button.tagName).toBe('BUTTON');
		expect(button.type).toBe('button');
		expect(button.className).toBe('demo__arrow demo__arrow--next');
		expect(button.getAttribute('aria-label')).toBe('Dále');
		expect(button.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
		expect(button.querySelector('svg')?.getAttribute('focusable')).toBe('false');
	});
});

describe('attachCarouselControls', () => {
	beforeEach(() => {
		document.body.innerHTML = '';
	});

	it('vloží šipky za obsah hostitele, s prevFirst šipku zpět před něj', () => {
		const after = setup(3);
		expect(Array.from(after.stage.children).map((child) => child.className)).toEqual(['demo__viewport', 'demo__arrow demo__arrow--prev', 'demo__arrow demo__arrow--next']);

		const before = setup(3, { prevFirst: true });
		expect(Array.from(before.stage.children).map((child) => child.className)).toEqual(['demo__arrow demo__arrow--prev', 'demo__viewport', 'demo__arrow demo__arrow--next']);
	});

	it('tečky vytvoří jen na vyžádání a označí aktivní', () => {
		const without = setup(4);
		expect(without.controls.dots).toBeNull();
		expect(without.root.querySelector('.demo__dots')).toBeNull();

		const withDots = setup(4, { dots: true, selected: 2 });
		const dots = Array.from(withDots.root.querySelectorAll('.demo__dot'));
		expect(dots).toHaveLength(4);
		expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual(['Pozice 1 z 4', 'Pozice 2 z 4', 'Pozice 3 z 4', 'Pozice 4 z 4']);
		expect(dots.map((dot) => dot.getAttribute('aria-current'))).toEqual([null, null, 'true', null]);
		expect(dots[2]?.classList.contains('demo__dot--active')).toBe(true);
	});

	it('klik na tečku přejde na pozici', () => {
		const { root, api } = setup(4, { dots: true });
		(root.querySelectorAll('.demo__dot')[3] as HTMLElement).click();
		expect(api.scrollTo).toHaveBeenCalledWith(3);
	});

	it('na začátku je zakázaná šipka zpět, na konci šipka dále', () => {
		const start = setup(3);
		expect(start.controls.prev.disabled).toBe(true);
		expect(start.controls.next.disabled).toBe(false);

		const end = setup(3, { selected: 2 });
		expect(end.controls.prev.disabled).toBe(false);
		expect(end.controls.next.disabled).toBe(true);
	});

	it('šipky posouvají o jednu pozici, nebo o getStep, a nepřejedou meze', () => {
		const single = setup(5, { selected: 2 });
		single.controls.next.click();
		expect(single.api.scrollTo).toHaveBeenLastCalledWith(3);
		single.controls.prev.click();
		expect(single.api.scrollTo).toHaveBeenLastCalledWith(2);

		const paged = setup(8, { getStep: () => 4 });
		paged.controls.next.click();
		expect(paged.api.scrollTo).toHaveBeenLastCalledWith(4);
		paged.controls.next.click();
		expect(paged.api.scrollTo).toHaveBeenLastCalledWith(7);
		paged.controls.prev.click();
		expect(paged.api.scrollTo).toHaveBeenLastCalledWith(3);
		paged.controls.prev.click();
		expect(paged.api.scrollTo).toHaveBeenLastCalledWith(0);
	});

	it('krok menší než 1 nebo neceločíselný se zaokrouhlí na platný', () => {
		const zero = setup(5, { getStep: () => 0 });
		zero.controls.next.click();
		expect(zero.api.scrollTo).toHaveBeenLastCalledWith(1);

		const fraction = setup(9, { getStep: () => 2.7 });
		fraction.controls.next.click();
		expect(fraction.api.scrollTo).toHaveBeenLastCalledWith(2);
	});

	it('modifikátor --static se zapíná, když není kam posouvat', () => {
		const single = setup(1);
		expect(single.root.classList.contains('demo--static')).toBe(true);
		expect(single.controls.prev.disabled).toBe(true);
		expect(single.controls.next.disabled).toBe(true);

		const many = setup(3);
		expect(many.root.classList.contains('demo--static')).toBe(false);
	});

	it('když se šipka s fokusem zakáže, fokus přejde na druhou šipku', () => {
		const { controls, state, listeners } = setup(3, { selected: 1 });
		controls.next.focus();
		expect(document.activeElement).toBe(controls.next);

		state.selected = 2; // poslední pozice: next se zakáže
		listeners.get('select')?.forEach((listener) => listener());
		expect(controls.next.disabled).toBe(true);
		expect(document.activeElement).toBe(controls.prev);

		state.selected = 0; // první pozice: prev se zakáže, next povolí
		listeners.get('select')?.forEach((listener) => listener());
		expect(controls.prev.disabled).toBe(true);
		expect(controls.next.disabled).toBe(false);
	});

	it('po reInit s jedinou pozicí jsou zakázané obě šipky', () => {
		const { controls, state, listeners } = setup(2, { selected: 1 });
		controls.prev.focus();
		state.snaps = 1;
		state.selected = 0;
		listeners.get('reInit')?.forEach((listener) => listener());
		expect(controls.prev.disabled).toBe(true);
		expect(controls.next.disabled).toBe(true);
	});

	it('reInit přestaví tečky podle nového počtu pozic', () => {
		const { root, state, listeners } = setup(3, { dots: true });
		state.snaps = 5;
		listeners.get('reInit')?.forEach((listener) => listener());
		expect(root.querySelectorAll('.demo__dot')).toHaveLength(5);
	});

	it('destroy odstraní tlačítka, tečky, modifikátor a odpojí události', () => {
		const { root, stage, controls, listeners, api } = setup(1, { dots: true });
		expect(root.classList.contains('demo--static')).toBe(true);
		controls.destroy();

		expect(stage.querySelector('.demo__arrow')).toBeNull();
		expect(root.querySelector('.demo__dots')).toBeNull();
		expect(root.classList.contains('demo--static')).toBe(false);
		expect(listeners.get('select')?.size).toBe(0);
		expect(listeners.get('reInit')?.size).toBe(0);
		expect(api.off).toHaveBeenCalledTimes(2);
	});

	it('update() přepočítá stav na vyžádání', () => {
		const { controls, state } = setup(3);
		state.selected = 2;
		controls.update();
		expect(controls.next.disabled).toBe(true);
		expect(controls.prev.disabled).toBe(false);
	});
});

describe('attachAutoplay', () => {
	function fakeEmbla(snaps = 3): unknown {
		let selected = 0;
		const handlers: Record<string, Array<() => void>> = {};
		return {
			scrollSnapList: () => Array.from({ length: snaps }),
			canScrollNext: () => selected < snaps - 1,
			scrollNext: () => {
				selected += 1;
				handlers.select?.forEach((h) => h());
			},
			scrollTo: (i: number) => {
				selected = i;
				handlers.select?.forEach((h) => h());
			},
			on: (name: string, h: () => void) => {
				(handlers[name] ??= []).push(h);
			},
			off: () => {},
		};
	}

	it('přehrává, tlačítko pauza zastaví a přepne popisek a aria-live', async () => {
		const { attachAutoplay } = await import('../../src/components/carousel-controls');
		vi.useFakeTimers();
		const root = document.createElement('div');
		const live = document.createElement('div');
		document.body.append(root);
		const embla = fakeEmbla() as Parameters<typeof attachAutoplay>[0]['embla'];
		const scrollNext = vi.spyOn(embla, 'scrollNext');
		const autoplay = attachAutoplay({ embla, block: 'b', root, host: root, liveRegion: live, interval: 1000, reducedMotion: () => false });
		expect(autoplay.button?.getAttribute('aria-label')).toBe('Zastavit automatické přehrávání');
		expect(live.getAttribute('aria-live')).toBe('off');
		vi.advanceTimersByTime(1000);
		expect(scrollNext).toHaveBeenCalledTimes(1);
		autoplay.button?.click();
		expect(autoplay.playing()).toBe(false);
		expect(autoplay.button?.getAttribute('aria-label')).toBe('Spustit automatické přehrávání');
		expect(live.getAttribute('aria-live')).toBe('polite');
		vi.advanceTimersByTime(5000);
		expect(scrollNext).toHaveBeenCalledTimes(1);
		autoplay.button?.click();
		vi.advanceTimersByTime(1000);
		expect(scrollNext).toHaveBeenCalledTimes(2);
		autoplay.destroy();
		expect(root.querySelector('button')).toBeNull();
		vi.useRealTimers();
	});

	it('při prefers-reduced-motion ani u jediného slidu se nespustí a nemá tlačítko', async () => {
		const { attachAutoplay } = await import('../../src/components/carousel-controls');
		const root = document.createElement('div');
		const embla = fakeEmbla() as Parameters<typeof attachAutoplay>[0]['embla'];
		expect(attachAutoplay({ embla, block: 'b', root, host: root, interval: 1000, reducedMotion: () => true }).button).toBeNull();
		const single = fakeEmbla(1) as Parameters<typeof attachAutoplay>[0]['embla'];
		expect(attachAutoplay({ embla: single, block: 'b', root, host: root, interval: 1000, reducedMotion: () => false }).button).toBeNull();
	});
});
