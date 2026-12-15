import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { buildSupportContact, getSupportStatus, initSupportContact, refreshSupportStatus } from '../../src/components/support-contact';
import { buildContact, readContact } from '../../src/components/site-footer';

// Zimní čas (CET, UTC+1) a letní (CEST, UTC+2): stav musí vycházet z pražských hodin
const at = (iso: string): Date => new Date(iso);

describe('getSupportStatus', () => {
	it('otevřeno v pracovní den dopoledne (zima, 10:00 praž. = 09:00 UTC)', () => {
		expect(getSupportStatus(at('2026-12-09T09:00:00Z'))).toBe('open'); // středa
	});

	it('brzy zavíráme posledních 60 minut (15:00 a 15:59)', () => {
		expect(getSupportStatus(at('2026-12-09T13:59:00Z'))).toBe('open'); // 14:59
		expect(getSupportStatus(at('2026-12-09T14:00:00Z'))).toBe('closing'); // 15:00
		expect(getSupportStatus(at('2026-12-09T14:59:00Z'))).toBe('closing'); // 15:59
	});

	it('zavřeno od 16:00 a před 8:00', () => {
		expect(getSupportStatus(at('2026-12-09T15:00:00Z'))).toBe('closed'); // 16:00
		expect(getSupportStatus(at('2026-12-09T06:59:00Z'))).toBe('closed'); // 7:59
		expect(getSupportStatus(at('2026-12-09T07:00:00Z'))).toBe('open'); // 8:00
	});

	it('víkend je zavřeno i během dne', () => {
		expect(getSupportStatus(at('2026-12-12T10:00:00Z'))).toBe('closed'); // sobota
		expect(getSupportStatus(at('2026-12-13T10:00:00Z'))).toBe('closed'); // neděle
	});

	it('letní čas: 8:00 praž. = 06:00 UTC, 16:00 = 14:00 UTC', () => {
		expect(getSupportStatus(at('2026-07-15T05:59:00Z'))).toBe('closed'); // 7:59
		expect(getSupportStatus(at('2026-07-15T06:00:00Z'))).toBe('open'); // 8:00
		expect(getSupportStatus(at('2026-07-15T13:00:00Z'))).toBe('closing'); // 15:00
		expect(getSupportStatus(at('2026-07-15T14:00:00Z'))).toBe('closed'); // 16:00
	});

	it('půlnoc UTC v pátek večer je v Praze už sobota', () => {
		expect(getSupportStatus(at('2026-12-11T23:30:00Z'))).toBe('closed');
	});
});

describe('buildSupportContact', () => {
	it('placeholder bez fotky, tel: odkaz, tečka s title a skrytým textem', () => {
		const block = buildSupportContact({
			phone: '123 456 789',
			phoneHref: 'tel:123456789',
			photo: '',
			now: at('2026-12-09T09:00:00Z'),
		});
		expect(block.querySelector('img')).toBeNull();
		expect(block.querySelector('.me-support__placeholder svg')).not.toBeNull();
		expect(block.querySelector<HTMLAnchorElement>('a.me-support__phone')?.getAttribute('href')).toBe('tel:123456789');
		expect(block.querySelector('.me-support__dot--open')?.getAttribute('title')).toBe('Nyní máme otevřeno');
		expect(block.querySelector('.me-support__status')?.textContent).toBe('Nyní máme otevřeno');
		expect(block.querySelector('.me-support__hours')?.textContent).toBe('Po–Pá: 8:00–16:00');
	});

	it('bez zadané fotky použije výchozí avatar jako SVG data URI', () => {
		const block = buildSupportContact({ phone: '1', phoneHref: 'tel:1', now: at('2026-12-09T09:00:00Z') });
		expect(block.querySelector('img')?.getAttribute('src')).toMatch(/^data:image\/svg\+xml,%3Csvg/);
	});

	it('s fotkou má img s alt', () => {
		const block = buildSupportContact({ phone: '1', phoneHref: 'tel:1', photo: '/podpora.jpg', now: at('2026-12-12T10:00:00Z') });
		expect(block.querySelector('img')?.getAttribute('alt')).toBe('Zákaznická podpora');
		expect(block.querySelector('.me-support__dot--closed')?.getAttribute('title')).toBe('Nyní máme zavřeno');
	});

	it('refreshSupportStatus přepne stav bloku', () => {
		document.body.append(buildSupportContact({ phone: '1', phoneHref: 'tel:1', now: at('2026-12-09T09:00:00Z') }));
		refreshSupportStatus(document, at('2026-12-09T14:30:00Z'));
		expect(document.querySelector('[data-me-support]')?.getAttribute('data-me-support-status')).toBe('closing');
		expect(document.querySelector('.me-support__dot--closing')).not.toBeNull();
		document.body.innerHTML = '';
	});
});

describe('initSupportContact', () => {
	const PAGE = '<header id="header"><div class="container navigation-wrapper"><div class="header-top"><div class="search"></div><div class="navigation-buttons"></div></div></div></header>';

	beforeEach(() => {
		document.body.className = '';
	});
	afterEach(() => {
		document.body.innerHTML = '';
	});

	it('vloží blok za hledání, použije nativní telefon a je idempotentní', () => {
		document.body.innerHTML = `<a class="project-phone" href="tel:777888999"><span>777 888 999</span></a>${PAGE}`;
		initSupportContact(document);
		initSupportContact(document);
		const blocks = document.querySelectorAll('#header [data-me-support]');
		expect(blocks.length).toBe(1);
		expect(document.querySelector('.search')?.nextElementSibling).toBe(blocks[0]);
		expect(blocks[0]?.querySelector('a')?.getAttribute('href')).toBe('tel:777888999');
	});

	it('bez nativního telefonu použije fallback', () => {
		document.body.innerHTML = PAGE;
		initSupportContact(document);
		const link = document.querySelector<HTMLAnchorElement>('#header .me-support__phone');
		expect(link?.textContent).toBe('123 456 789');
		expect(link?.getAttribute('href')).toBe('tel:123456789');
	});

	it('bez hlavičky nic nespadne', () => {
		document.body.innerHTML = '';
		expect(() => initSupportContact(document)).not.toThrow();
	});
});

describe('patička', () => {
	it('kontaktní sloupec obsahuje blok podpory s telefonem a e-mailem', () => {
		document.body.innerHTML = '';
		const block = buildContact(readContact(document));
		expect(block.querySelector('.me-support--footer a[href="tel:123456789"]')).not.toBeNull();
		expect(block.querySelector('a[href="mailto:info@bioforge.cz"]')).not.toBeNull();
	});
});
