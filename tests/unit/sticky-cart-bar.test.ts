import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackGlobalListeners } from './helpers-listeners';

type Sticky = typeof import('../../src/components/sticky-cart-bar');
let sticky: Sticky;
let observerCallback: IntersectionObserverCallback | null = null;

trackGlobalListeners();

const PAGE = `<div class="p-detail-inner-header"><h1>BioForge Whey 80</h1></div>
<div class="p-detail"><div class="p-final-price-wrapper"><strong class="price-final"><span class="price-final-holder">od 799 Kč <span class="pr-list-unit">/&nbsp;ks</span></span><span class="price-final-holder no-display">1 449 Kč</span></strong></div>
<div class="detail-parameters"><select id="simple-variants-select"><option value="">Vyberte</option><option value="a">A</option></select></div>
<form class="pr-action"><div class="add-to-cart"><button type="submit" class="add-to-cart-button">Přidat do košíku</button></div></form></div>`;

function intersect(isIntersecting: boolean, top: number): void {
	observerCallback?.([{ isIntersecting, boundingClientRect: { top } } as IntersectionObserverEntry], {} as IntersectionObserver);
}

beforeEach(async () => {
	vi.resetModules();
	observerCallback = null;
	vi.stubGlobal(
		'IntersectionObserver',
		class {
			constructor(callback: IntersectionObserverCallback) {
				observerCallback = callback;
			}
			observe(): void {}
			disconnect(): void {}
		},
	);
	sticky = await import('../../src/components/sticky-cart-bar');
	document.body.className = '';
	document.body.innerHTML = PAGE;
	Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe('readPriceText', () => {
	it('vezme viditelnou cenu bez jednotky', () => {
		expect(sticky.readPriceText()).toBe('od 799 Kč');
	});
});

describe('initStickyCartBar', () => {
	it('vloží skrytou lištu s názvem a cenou a označí body', () => {
		const handle = sticky.initStickyCartBar();
		expect(handle?.bar.querySelector('.me-sticky-cart__name')?.textContent).toBe('BioForge Whey 80');
		expect(handle?.bar.querySelector('.me-sticky-cart__price')?.textContent).toBe('od 799 Kč');
		expect(handle?.bar.dataset.meShown).toBe('false');
		expect(handle?.bar.hasAttribute('inert')).toBe(true);
		expect(document.body.hasAttribute('data-me-sticky-cart')).toBe(true);
	});

	it('je idempotentní a bez nativního tlačítka nic nevloží', () => {
		expect(sticky.initStickyCartBar()).not.toBeNull();
		expect(sticky.initStickyCartBar()).toBeNull();
		expect(document.querySelectorAll('.me-sticky-cart')).toHaveLength(1);
		document.body.innerHTML = '<p>nic</p>';
		expect(sticky.initStickyCartBar()).toBeNull();
	});

	it('zobrazí se, jen když tlačítko odjelo nad okno', () => {
		const bar = sticky.initStickyCartBar()!.bar;
		intersect(true, 300);
		expect(bar.dataset.meShown).toBe('false');
		intersect(false, 900); // ještě pod oknem
		expect(bar.dataset.meShown).toBe('false');
		intersect(false, -80);
		expect(bar.dataset.meShown).toBe('true');
		expect(bar.hasAttribute('inert')).toBe(false);
		expect(bar.getAttribute('aria-hidden')).toBe('false');
	});

	it('klik s vybranou variantou spustí nativní tlačítko', () => {
		document.querySelector<HTMLSelectElement>('#simple-variants-select')!.value = 'a';
		const native = document.querySelector<HTMLElement>('.add-to-cart-button')!;
		const click = vi.fn((event: Event) => event.preventDefault());
		native.addEventListener('click', click);
		sticky.initStickyCartBar()!.bar.querySelector<HTMLElement>('.me-sticky-cart__button')!.click();
		expect(click).toHaveBeenCalledTimes(1);
		expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
	});

	it('klik bez vybrané varianty posune na výběr varianty a nic nepřidá', () => {
		const native = document.querySelector<HTMLElement>('.add-to-cart-button')!;
		const click = vi.fn();
		native.addEventListener('click', click);
		sticky.initStickyCartBar()!.bar.querySelector<HTMLElement>('.me-sticky-cart__button')!.click();
		expect(click).not.toHaveBeenCalled();
		expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
		expect(document.activeElement?.id).toBe('simple-variants-select');
	});

	it('s postavenými přepínači variant posune a zaostří první přepínač, ne skrytý select', () => {
		document.querySelector('.detail-parameters')!.insertAdjacentHTML('afterbegin', '<div class="me-variants"><input type="radio" name="x" value="a"></div>');
		sticky.initStickyCartBar()!.bar.querySelector<HTMLElement>('.me-sticky-cart__button')!.click();
		expect(document.activeElement?.getAttribute('value')).toBe('a');
	});

	it('změna ceny v DOM se přenese do lišty', async () => {
		const bar = sticky.initStickyCartBar()!.bar;
		const holder = document.querySelector('.price-final-holder')!;
		holder.firstChild!.textContent = '1 449 Kč ';
		await new Promise((resolve) => setTimeout(resolve, 0));
		expect(bar.querySelector('.me-sticky-cart__price')?.textContent).toBe('1 449 Kč');
	});

	it('destroy odstraní lištu i značku na body', () => {
		const handle = sticky.initStickyCartBar()!;
		handle.destroy();
		expect(document.querySelector('.me-sticky-cart')).toBeNull();
		expect(document.body.hasAttribute('data-me-sticky-cart')).toBe(false);
	});
});

describe('cookieOffset', () => {
	it('0 bez lišty, jinak vzdálenost horní hrany od dolního okraje okna', () => {
		expect(sticky.cookieOffset(null)).toBe(0);
		const popup = document.createElement('div');
		document.body.append(popup);
		popup.getBoundingClientRect = () => ({ top: window.innerHeight - 90, height: 90 }) as DOMRect;
		expect(sticky.cookieOffset(popup)).toBe(90);
	});
});

describe('needsVariant', () => {
	it('bez výběru variant false', () => {
		document.body.innerHTML = '<button class="add-to-cart-button"></button>';
		expect(sticky.needsVariant()).toBe(false);
	});
});
