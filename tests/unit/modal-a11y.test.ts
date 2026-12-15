import { afterEach, describe, expect, it } from 'vitest';
import { initModalA11y, isModalOpen, labelModal } from '../../src/components/modal-a11y';

function setup(): { box: HTMLElement; trigger: HTMLAnchorElement } {
	document.body.innerHTML = `<a id="t" href="#" class="shipping-options">Doručení</a>
		<div id="colorbox" role="dialog" style="display: none;"><div id="cboxTitle"></div><div id="cboxLoadedContent"><h2 class="x">Možnosti doručení</h2></div></div>`;
	return { box: document.getElementById('colorbox') as HTMLElement, trigger: document.getElementById('t') as HTMLAnchorElement };
}
const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

afterEach(() => {
	document.body.innerHTML = '';
});

describe('modal-a11y', () => {
	it('isModalOpen čte display colorboxu', () => {
		const { box } = setup();
		expect(isModalOpen(box)).toBe(false);
		box.style.display = 'block';
		expect(isModalOpen(box)).toBe(true);
	});

	it('labelModal nastaví aria-modal a aria-labelledby na nadpis', () => {
		const { box } = setup();
		labelModal(box);
		expect(box.getAttribute('aria-modal')).toBe('true');
		const id = box.getAttribute('aria-labelledby') ?? '';
		expect(document.getElementById(id)?.textContent).toBe('Možnosti doručení');
	});

	it('bez nadpisu použije aria-label', () => {
		const { box } = setup();
		document.querySelector('#cboxLoadedContent')!.innerHTML = '<p>Text</p>';
		labelModal(box);
		expect(box.getAttribute('aria-label')).toBe('Dialog');
	});

	it('po zavření vrátí focus na spouštěč', async () => {
		const { box, trigger } = setup();
		initModalA11y();
		trigger.dispatchEvent(new MouseEvent('click', { bubbles: true }));
		box.style.display = 'block';
		await tick();
		expect(box.getAttribute('aria-modal')).toBe('true');
		box.style.display = 'none';
		await tick();
		expect(document.activeElement).toBe(trigger);
	});

	it('je idempotentní a bez colorboxu nespadne', () => {
		document.body.innerHTML = '';
		expect(() => initModalA11y()).not.toThrow();
		const { box } = setup();
		initModalA11y();
		initModalA11y();
		expect(box.dataset.meModal).toBe('1');
	});
});
