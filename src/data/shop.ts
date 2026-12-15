// Obchodní údaje sdílené komponentami (stav administrace 2026-12-11). Při změně v administraci upravte i zde.

/** Doprava zdarma od této ceny objednávky (Kč, u všech dopravců). */
export const FREE_SHIPPING_FROM = 1500;

/** Měna obchodu pro formátování částek. */
export const CURRENCY = 'CZK';

/** Formát částky v Kč bez haléřů, např. „1 500 Kč“ (nezlomitelné mezery). */
export function formatCzk(amount: number): string {
	return new Intl.NumberFormat('cs-CZ', { style: 'currency', currency: CURRENCY, maximumFractionDigits: 0 }).format(Math.round(amount));
}
