import { afterEach, describe, expect, it } from 'vitest';
import { initMainMenu } from '../../src/components/main-menu';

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
