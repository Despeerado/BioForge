import { beforeEach, describe, expect, it } from 'vitest';
import { buildPreview, enrichMessages, initCartConfirm, readAddedProduct, resetCartConfirm } from '../../src/components/cart-confirm';

const CARD = (img: string): string =>
	`<div class="p"><a class="image"><img src="${img}" alt=""></a><a class="name"><span data-testid="productCardName">Whey 1 kg</span></a><form action="/action/Cart/addCartItem/" method="post"><input type="hidden" name="productId" value="1"></form></div>`;

beforeEach(() => {
	document.body.innerHTML = '';
	delete document.documentElement.dataset.meCartConfirm;
	resetCartConfirm();
});

describe('readAddedProduct', () => {
	it('název a obrázek z karty, placeholder bez obrázku', () => {
		document.body.innerHTML = CARD('https://cdn/whey.jpg');
		expect(readAddedProduct(document.querySelector('form')!)).toMatchObject({ name: 'Whey 1 kg', image: 'https://cdn/whey.jpg' });
		document.body.innerHTML = CARD('https://cdn/cms/img/common/missing_images/detail.png');
		expect(readAddedProduct(document.querySelector('form')!)?.image).toBeNull();
	});

	it('mimo kartu a detail nic', () => {
		document.body.innerHTML = '<form></form>';
		expect(readAddedProduct(document.querySelector('form')!)).toBeNull();
	});
});

describe('buildPreview', () => {
	it('miniatura je dekorativní, název je text', () => {
		const preview = buildPreview({ name: 'Whey', image: '/a.jpg', at: 0 });
		expect(preview.querySelector('img')?.getAttribute('alt')).toBe('');
		expect(preview.querySelector('.me-msg-preview__name')?.textContent).toBe('Whey');
	});
});

describe('enrichMessages', () => {
	it('po odeslání formuláře obohatí úspěšnou hlášku jednou a nezdvojí odezvu', () => {
		document.body.innerHTML = `${CARD('/a.jpg')}<div class="messages"><div class="msg msg-success"><div class="container"><span>Produkt byl přidán do košíku</span></div></div></div>`;
		initCartConfirm();
		document.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
		expect(enrichMessages()).toBe(true);
		expect(enrichMessages()).toBe(false);
		expect(document.querySelectorAll('.me-msg-preview')).toHaveLength(1);
		expect(document.querySelectorAll('.me-toast')).toHaveLength(0);
	});

	it('bez čerstvého produktu nebo s prázdnou hláškou nic', () => {
		document.body.innerHTML = '<div class="messages"><div class="msg msg-success"><div class="container"><span>Text</span></div></div></div>';
		expect(enrichMessages()).toBe(false);
	});
});
