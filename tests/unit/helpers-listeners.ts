import { afterEach, beforeEach, vi } from 'vitest';

// Moduly s globálními posluchači (document, window) se v testech načítají znovu (vi.resetModules);
// tento pomocník zaznamená posluchače přidané během testu a po něm je odstraní, aby se nevrstvily.
export function trackGlobalListeners(): void {
	const added: Array<[EventTarget, string, EventListenerOrEventListenerObject]> = [];
	beforeEach(() => {
		for (const target of [document, window] as EventTarget[]) {
			const original = target.addEventListener.bind(target);
			vi.spyOn(target, 'addEventListener').mockImplementation((type, listener, options) => {
				if (listener) added.push([target, type, listener]);
				original(type, listener, options);
			});
		}
	});
	afterEach(() => {
		vi.restoreAllMocks();
		for (const [target, type, listener] of added.splice(0)) target.removeEventListener(type, listener);
	});
}
