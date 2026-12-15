import { describe, expect, it } from 'vitest';
import { detectPageType } from '../../src/core/router';

describe('detectPageType', () => {
	it.each([
		['desktop id-1 in-index template-11 type-index', 'index'],
		['desktop id-681 in-boty template-11 type-category', 'category'],
		['desktop id-685 template-11 type-product type-detail', 'detail'],
		['desktop id--9 in-kosik template-11 ordering-process', 'cart'],
		['desktop id--3 in-404 template-11 type-page', 'notfound'],
		['desktop id-784 in-oblibene template-11 type-page one-column-body', 'favorites'],
		['desktop id--11 in-vyhledavani template-11 type-search', 'search'],
		['desktop id-682 in-nase-novinky template-11 type-post', 'post'],
		['desktop id-682 in-nase-novinky template-11 type-posts-listing', 'unknown'],
		['desktop in-kontakty template-11', 'unknown'],
	])('%s -> %s', (classes, expected) => {
		document.body.className = classes;
		expect(detectPageType(document.body.classList)).toBe(expected);
	});
});
