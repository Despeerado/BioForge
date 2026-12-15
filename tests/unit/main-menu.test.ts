import { afterEach, describe, expect, it } from 'vitest';
import { createMegaPromo, initMainMenu, setPageInert } from '../../src/components/main-menu';

function menu(): void {
	document.body.innerHTML = `<nav id="navigation"><div class="navigation-in"><ul class="menu-level-1">
		<li class="ext"><a id="top" href="/proteiny/">Proteiny</a><ul class="menu-level-2"><li><div><a id="sub" href="/a/">A</a></div></li></ul></li>
		<li><a id="other" href="/blog/">Blog</a></li></ul></div></nav>`;
}

afterEach(() => {
	document.body.innerHTML = '';
});

describe('initMainMenu', () => {
	it('Escape v podmenu zavře položku a vrátí focus na odkaz', () => {
		menu();
		initMainMenu();
		const sub = document.getElementById('sub') as HTMLAnchorElement;
		sub.focus();
		sub.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		expect(document.querySelector('li.ext')?.hasAttribute('data-me-closed')).toBe(true);
		expect(document.activeElement?.id).toBe('top');
	});

	it('uzavření se zruší, když focus odejde z položky', () => {
		menu();
		initMainMenu();
		const item = document.querySelector('li.ext') as HTMLElement;
		item.setAttribute('data-me-closed', '');
		const top = document.getElementById('top') as HTMLAnchorElement;
		top.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.getElementById('other') }));
		expect(item.hasAttribute('data-me-closed')).toBe(false);
	});

	it('je idempotentní a bez menu nespadne', () => {
		document.body.innerHTML = '';
		expect(() => initMainMenu()).not.toThrow();
		menu();
		initMainMenu();
		initMainMenu();
		expect((document.getElementById('navigation') as HTMLElement).dataset.meMenu).toBe('1');
	});
});

describe('mega menu promo', () => {
	it('přidá do podmenu dlaždici s odkazem na kategorii a nic nevymýšlí', () => {
		document.body.innerHTML = `<nav id="navigation"><div class="navigation-in"><ul class="menu-level-1">
			<li class="ext"><a href="/proteiny/"><b>Proteiny</b></a><ul class="menu-level-2"><li><div><a href="/a/">A</a></div></li><li><div><a href="/b/">B</a></div></li></ul></li>
			<li><a href="/blog/">Blog</a></li></ul></div></nav>`;
		initMainMenu();
		initMainMenu();
		const promos = [...document.querySelectorAll<HTMLElement>('.me-mega-promo')];
		expect(promos).toHaveLength(1);
		const promo = promos[0] as HTMLElement;
		const link = promo.querySelector<HTMLAnchorElement>('a');
		expect(link?.getAttribute('href')).toBe('/proteiny/');
		expect(link?.textContent).toBe('Zobrazit vše');
		expect(promo.querySelector('.me-mega-promo__title')?.textContent).toBe('Proteiny');
		expect(promo.textContent).toContain('2 podkategorie');
	});

	it('skloňuje počet podkategorií', () => {
		const text = (n: number): string => createMegaPromo(document, 'X', '/x/', n).textContent ?? '';
		expect(text(1)).toContain('1 podkategorie');
		expect(text(5)).toContain('5 podkategorií');
		expect(text(0)).not.toContain('podkategori');
	});
});

describe('mobilní drawer', () => {
	function drawer(): { ham: HTMLAnchorElement; nav: HTMLElement } {
		document.body.innerHTML = `<div class="overall-wrapper">
			<div class="top-navigation-bar"><a href="#" data-target="navigation" id="ham"></a></div>
			<header id="header"><div class="container navigation-wrapper">
				<nav id="navigation"><div class="navigation-in"><ul class="menu-level-1"><li><a id="first" href="/a/">A</a></li></ul></div></nav>
			</div></header>
			<div id="content">obsah</div>
		</div><footer id="footer"></footer><div class="siteCookies"></div>`;
		return { ham: document.getElementById('ham') as HTMLAnchorElement, nav: document.getElementById('navigation') as HTMLElement };
	}
	const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

	it('hamburger dostane aria-controls a aria-expanded podle stavu', async () => {
		const { ham } = drawer();
		initMainMenu();
		expect(ham.getAttribute('aria-controls')).toBe('navigation');
		expect(ham.getAttribute('aria-expanded')).toBe('false');
		document.body.classList.add('navigation-window-visible');
		await tick();
		expect(ham.getAttribute('aria-expanded')).toBe('true');
		document.body.classList.remove('navigation-window-visible');
		await tick();
		expect(ham.getAttribute('aria-expanded')).toBe('false');
		document.body.classList.remove('navigation-window-visible');
	});

	it('otevření přesune focus do draweru a zablokuje obsah, zavření vrátí focus na hamburger', async () => {
		const { ham } = drawer();
		initMainMenu();
		ham.focus();
		document.body.classList.add('navigation-window-visible');
		await tick();
		expect(document.activeElement?.id).toBe('first');
		expect(document.getElementById('content')?.hasAttribute('inert')).toBe(true);
		expect(document.getElementById('footer')?.hasAttribute('inert')).toBe(true);
		expect(document.getElementById('navigation')?.hasAttribute('inert')).toBe(false);
		expect(document.querySelector('.siteCookies')?.hasAttribute('inert')).toBe(false);
		document.body.classList.remove('navigation-window-visible');
		await tick();
		expect(document.getElementById('content')?.hasAttribute('inert')).toBe(false);
		expect(document.activeElement).toBe(ham);
	});

	it('setPageInert nechá původně inertní prvky na pokoji', () => {
		const { nav } = drawer();
		document.getElementById('content')?.setAttribute('inert', '');
		setPageInert(nav, true);
		setPageInert(nav, false);
		expect(document.getElementById('content')?.hasAttribute('inert')).toBe(true);
	});
});
