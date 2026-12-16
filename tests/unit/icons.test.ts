import { describe, expect, it } from 'vitest';
import { FOOTER_ICONS, HEADER_ICONS, ICON_ARROW_UP, ICON_CAROUSEL_NEXT, ICON_CAROUSEL_PLAY, ICON_CLOSE, ICON_LOGO, TRUST_ICONS, appendIcon, pathMarkup, svgIcon } from '../../src/core/icons';

const SVG_NS = 'http://www.w3.org/2000/svg';

function parse(markup: string): SVGSVGElement {
	const host = document.createElement('div');
	host.insertAdjacentHTML('beforeend', markup);
	expect(host.children).toHaveLength(1);
	return host.firstElementChild as SVGSVGElement;
}

describe('svgIcon', () => {
	it('vrátí SVG v SVG namespace s výchozími atributy', () => {
		const svg = parse(svgIcon('M0 0h1'));
		expect(svg.namespaceURI).toBe(SVG_NS);
		expect(svg.getAttribute('viewBox')).toBe('0 0 24 24');
		expect(svg.getAttribute('aria-hidden')).toBe('true');
		expect(svg.getAttribute('focusable')).toBe('false');
		expect(svg.hasAttribute('width')).toBe(false);
		expect(svg.hasAttribute('stroke')).toBe(false);
		expect(svg.querySelector('path')?.namespaceURI).toBe(SVG_NS);
		expect(svg.querySelector('path')?.getAttribute('d')).toBe('M0 0h1');
	});

	it('obrysová ikona má stroke atributy, velikost a třídu', () => {
		const svg = parse(svgIcon(['M1 1', 'M2 2'], { size: 20, strokeWidth: 1.75, className: 'me-icon me-icon--x' }));
		expect(svg.getAttribute('width')).toBe('20');
		expect(svg.getAttribute('height')).toBe('20');
		expect(svg.getAttribute('fill')).toBe('none');
		expect(svg.getAttribute('stroke')).toBe('currentColor');
		expect(svg.getAttribute('stroke-width')).toBe('1.75');
		expect(svg.getAttribute('stroke-linecap')).toBe('round');
		expect(svg.getAttribute('stroke-linejoin')).toBe('round');
		expect(svg.getAttribute('class')).toBe('me-icon me-icon--x');
		expect(svg.querySelectorAll('path')).toHaveLength(2);
	});

	it('linejoin: false a ariaHidden: false vynechají atributy', () => {
		const svg = parse(svgIcon('M0 0', { strokeWidth: 2, linejoin: false, ariaHidden: false }));
		expect(svg.hasAttribute('stroke-linejoin')).toBe(false);
		expect(svg.hasAttribute('aria-hidden')).toBe(false);
		expect(svg.getAttribute('focusable')).toBe('false');
	});

	it('hotový markup cesty projde beze změny', () => {
		const svg = parse(svgIcon(pathMarkup('M0 0', { class: 'a', fill: 'none' })));
		expect(svg.querySelector('path')?.getAttribute('class')).toBe('a');
		expect(svg.querySelector('path')?.getAttribute('fill')).toBe('none');
	});
});

describe('exportované ikony', () => {
	const all: Record<string, string> = {
		ICON_ARROW_UP,
		ICON_CAROUSEL_NEXT,
		ICON_CAROUSEL_PLAY,
		ICON_CLOSE,
		ICON_LOGO,
		...Object.fromEntries(Object.entries(HEADER_ICONS).map(([k, v]) => [`header-${k}`, v])),
		...Object.fromEntries(Object.entries(FOOTER_ICONS).map(([k, v]) => [`footer-${k}`, v])),
		...Object.fromEntries(Object.entries(TRUST_ICONS).map(([k, v]) => [`trust-${k}`, v])),
	};

	it.each(Object.entries(all))('%s je jedno SVG s cestou a bez dat z DOM', (_name, markup) => {
		const svg = parse(markup);
		expect(svg.namespaceURI).toBe(SVG_NS);
		expect(svg.querySelectorAll('path').length).toBeGreaterThan(0);
		expect(svg.querySelector('script')).toBeNull();
	});

	it('ikony hlavičky nesou třídy me-icon a me-icon--název', () => {
		expect(parse(HEADER_ICONS.cart).getAttribute('class')).toBe('me-icon me-icon--cart');
		expect(parse(FOOTER_ICONS.chevron).getAttribute('class')).toBe('me-icon me-icon--chevron');
	});
});

describe('appendIcon', () => {
	it('vloží ikonu na konec a vrátí ji', () => {
		const host = document.createElement('button');
		host.append('text');
		const svg = appendIcon(host, ICON_ARROW_UP);
		expect(host.lastElementChild).toBe(svg);
		expect(svg.classList.contains('me-icon--arrow-up')).toBe(true);
	});
});
