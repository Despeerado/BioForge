// Odložení nekritické práce mimo první úkol po načtení skriptu (kratší blokování hlavního vlákna, TBT).
// requestIdleCallback spustí úlohu ve volné chvíli, `timeout` zaručí, že proběhne nejpozději po zadané době
// i na vytížené stránce. Safari ho nemá, tam stačí setTimeout (úloha se tak aspoň oddělí od aktuálního úkolu).

export const IDLE_TIMEOUT_MS = 1500;
const FALLBACK_DELAY_MS = 50;

export function whenIdle(task: () => void, timeout: number = IDLE_TIMEOUT_MS): void {
	if (typeof window.requestIdleCallback === 'function') {
		window.requestIdleCallback(() => task(), { timeout });
		return;
	}
	window.setTimeout(task, FALLBACK_DELAY_MS);
}
