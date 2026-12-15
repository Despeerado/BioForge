import { afterEach, describe, expect, it, vi } from 'vitest';
import { IDLE_TIMEOUT_MS, whenIdle } from '../../src/core/idle';

type IdleWindow = { requestIdleCallback?: unknown };

describe('whenIdle', () => {
	afterEach(() => {
		vi.useRealTimers();
		vi.restoreAllMocks();
		delete (window as IdleWindow).requestIdleCallback;
	});

	it('spustí úlohu přes requestIdleCallback s horní mezí čekání, ne synchronně', () => {
		const ric = vi.fn((callback: () => void) => {
			queueMicrotask(callback);
			return 1;
		});
		(window as IdleWindow).requestIdleCallback = ric;
		const task = vi.fn();
		whenIdle(task);
		expect(task).not.toHaveBeenCalled();
		expect(ric).toHaveBeenCalledWith(expect.any(Function), { timeout: IDLE_TIMEOUT_MS });
		return Promise.resolve().then(() => expect(task).toHaveBeenCalledTimes(1));
	});

	it('bez requestIdleCallback (Safari) spustí úlohu přes setTimeout', () => {
		vi.useFakeTimers();
		const task = vi.fn();
		whenIdle(task);
		expect(task).not.toHaveBeenCalled();
		vi.runAllTimers();
		expect(task).toHaveBeenCalledTimes(1);
	});
});
