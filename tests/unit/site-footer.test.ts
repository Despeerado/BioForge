import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { buildContact, buildLinkColumns, initSiteFooter, readCategories, readContact, setAccordionMode, slugOf } from '../../src/components/site-footer';

const NAV = `<nav id="navigation"><ul class="menu-level-1">
	<li class="menu-item-781"><a href="/sortiment/"><b>Veškerý sortiment</b></a></li>
	<li class="menu-item-706 ext"><a href="/proteiny/"><b>Proteiny</b></a><ul class="menu-level-2"><li class="menu-item-727"><a href="/syrovatkove-proteiny/"><span>Syrovátkové proteiny</span></a></li></ul></li>
	<li class="menu-item-39"><a href="/obchodni-podminky/"><b>Obchodní podmínky</b></a></li>
	<li class="menu-item-29"><a href="/kontakty/"><b>Kontakty</b></a></li>
	<li class="menu-item-external-16"><a href="https://832694.myshoptet.com/nase-novinky/"><b>Blog</b></a></li>
</ul></nav>`;

const ARTICLES = `<div class="custom-footer__articles"><h3>Informace pro vás</h3><ul>
	<li><a href="/jak-nakupovat/">Jak nakupovat</a></li>
	<li><a href="/obchodni-podminky/">Obchodní podmínky</a></li>
	<li><a href="/o-nas/">O nás</a></li>
	<li><a href="/doprava-a-platba/">Doprava a platba</a></li>
	<li><a href="/novy-clanek/">Nový článek</a></li>
</ul></div>`;

const PAGE = (extra = ''): string => `${extra}${NAV}
	<footer id="footer"><div class="container footer-rows"><div class="site-name"><a class="text-logo" href="/">BioForge</a></div><div class="custom-footer">${ARTICLES}</div></div>
	<div class="container footer-bottom"><span id="signature">Shoptet</span><span class="copyright">Copyright</span></div></footer>`;

function mockMatchMedia(matches: boolean): void {
	window.matchMedia = vi.fn().mockImplementation(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })) as unknown as typeof window.matchMedia;
}

beforeEach(() => {
	document.documentElement.removeAttribute('data-me-site-footer');
	document.body.className = '';
	mockMatchMedia(false);
});

afterEach(() => {
	document.body.innerHTML = '';
});

describe('slugOf', () => {
	it('vrací poslední segment cesty i u absolutní URL', () => {
		expect(slugOf('/o-nas/')).toBe('o-nas');
		expect(slugOf('https://832694.myshoptet.com/nase-novinky/')).toBe('nase-novinky');
		expect(slugOf('/')).toBe('');
	});
});

describe('readCategories', () => {
	it('bere jen kategorie 1. úrovně, bez stránek a externích odkazů', () => {
		document.body.innerHTML = PAGE();
		expect(readCategories(document).map((l) => l.label)).toEqual(['Veškerý sortiment', 'Proteiny']);
	});

	it('bez menu použije pevný seznam', () => {
		document.body.innerHTML = '';
		expect(readCategories(document).length).toBeGreaterThan(3);
	});
});

describe('buildLinkColumns', () => {
	it('řadí nativní odkazy podle slugu, neznámé přidá na konec sloupce 3', () => {
		document.body.innerHTML = PAGE();
		const [purchase, about] = buildLinkColumns(document);
		expect(purchase?.links.map((l) => l.href).slice(0, 2)).toEqual(['/jak-nakupovat/', '/doprava-a-platba/']);
		expect(purchase?.links[purchase.links.length - 1]).toEqual({ label: 'Nový článek', href: '/novy-clanek/' });
		expect(about?.links.map((l) => l.label)).toEqual(['O nás', 'Kvalita a testování', 'Blog', 'Kontakty']);
	});

	it('název z administrace má přednost před pevným', () => {
		document.body.innerHTML = PAGE().replace('>O nás<', '>O naší firmě<');
		expect(buildLinkColumns(document)[1]?.links[0]?.label).toBe('O naší firmě');
	});
});

describe('kontakt', () => {
	it('telefon z nativního a.project-phone, e-mail fallback', () => {
		document.body.innerHTML = '<a href="tel:123456789" class="project-phone"><span>123 456 789</span></a>';
		const contact = readContact(document);
		expect(contact.phone).toBe('123 456 789');
		expect(contact.phoneHref).toBe('tel:123456789');
		expect(contact.email).toBe('info@bioforge.cz');
	});

	it('e-mail z nativního prvku', () => {
		document.body.innerHTML = '<a class="project-email" href="mailto:shop@example.cz">shop@example.cz</a>';
		expect(readContact(document).email).toBe('shop@example.cz');
	});

	it('bez nativních prvků použije fallbacky a tel:/mailto: odkazy', () => {
		document.body.innerHTML = '';
		const block = buildContact(readContact(document));
		expect(block.querySelector('a[href^="tel:"]')?.textContent).toBe('123 456 789');
		expect(block.querySelector('a[href="mailto:info@bioforge.cz"]')).not.toBeNull();
		expect(block.textContent).toContain('8:00–16:00');
	});
});

describe('initSiteFooter', () => {
	it('sestaví sloupce, brand, sítě a řádek dopravy a plateb', () => {
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		const footer = document.querySelector('.me-footer');
		expect(footer).not.toBeNull();
		expect(footer?.querySelectorAll('.me-footer__col').length).toBe(3);
		const socials = footer?.querySelectorAll<HTMLAnchorElement>('.me-footer__social') ?? [];
		expect(socials.length).toBe(3);
		for (const a of socials) {
			expect(a.target).toBe('_blank');
			expect(a.rel).toContain('noopener');
			expect(a.getAttribute('aria-label')).toMatch(/^BioForge na /);
		}
		// Logo: ikona skrytá čtečkám, název odkazu z aria-label, nápis Bio + Forge
		const logo = footer?.querySelector<HTMLAnchorElement>('.me-footer__logo');
		expect(logo?.getAttribute('aria-label')).toBe('BioForge, domů');
		expect(logo?.querySelector('svg.me-footer__logo-icon')?.getAttribute('aria-hidden')).toBe('true');
		expect(logo?.querySelectorAll('.me-footer__logo-icon path').length).toBe(2);
		expect(logo?.querySelector('.me-footer__logo-text')?.textContent).toBe('BioForge');
		expect(logo?.querySelector('.me-footer__logo-bio')?.textContent).toBe('Bio');
		expect(footer?.querySelectorAll('.me-footer__chip').length).toBeGreaterThan(1);
		expect(document.querySelector('#footer .footer-rows')?.classList.contains('me-footer-ready')).toBe(true);
		// Nativní bloky zůstávají v DOM
		expect(document.querySelector('.custom-footer__articles')).not.toBeNull();
	});

	it('je idempotentní', () => {
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		initSiteFooter(document);
		expect(document.querySelectorAll('.me-footer').length).toBe(1);
	});

	it('v objednávkovém procesu nic nevkládá', () => {
		document.body.className = 'ordering-process';
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		expect(document.querySelector('.me-footer')).toBeNull();
	});

	it('desktop: nadpisy jsou text bez tlačítek', () => {
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		expect(document.querySelectorAll('.me-footer__toggle').length).toBe(0);
		expect(document.querySelector('.me-footer__col .me-footer__heading')?.textContent).toBe('Nakupujte');
	});

	it('mobil: akordeon zavřený, aria-expanded a aria-controls, klik přepíná', () => {
		mockMatchMedia(true);
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		const buttons = document.querySelectorAll<HTMLButtonElement>('.me-footer__toggle');
		expect(buttons.length).toBe(3);
		const first = buttons[0]!;
		expect(first.getAttribute('aria-expanded')).toBe('false');
		const panel = document.getElementById(first.getAttribute('aria-controls') ?? '');
		expect(panel?.classList.contains('me-footer__panel')).toBe(true);
		first.click();
		expect(first.getAttribute('aria-expanded')).toBe('true');
		expect(first.closest('.me-footer__col')?.classList.contains('is-open')).toBe(true);
		first.click();
		expect(first.getAttribute('aria-expanded')).toBe('false');
	});
});

describe('setAccordionMode', () => {
	it('přepnutí zpět na desktop zavře sloupec a odstraní tlačítko', () => {
		mockMatchMedia(true);
		document.body.innerHTML = PAGE();
		initSiteFooter(document);
		const section = document.querySelector<HTMLElement>('.me-footer__col')!;
		section.querySelector<HTMLButtonElement>('.me-footer__toggle')!.click();
		setAccordionMode(section, false);
		expect(section.classList.contains('is-open')).toBe(false);
		expect(section.querySelector('button')).toBeNull();
	});
});
