export type PageType = 'index' | 'category' | 'detail' | 'cart' | 'favorites' | 'notfound' | 'search' | 'post' | 'unknown';

const BODY_CLASS_TO_PAGE: ReadonlyArray<readonly [string, PageType]> = [
	['in-404', 'notfound'],
	['in-oblibene', 'favorites'],
	['type-index', 'index'],
	['type-category', 'category'],
	['type-detail', 'detail'],
	['type-search', 'search'],
	['type-post', 'post'],
	['ordering-process', 'cart'],
];

export function detectPageType(classList: DOMTokenList | string[]): PageType {
	const classes = Array.from(classList);
	for (const [bodyClass, page] of BODY_CLASS_TO_PAGE) {
		if (classes.includes(bodyClass)) return page;
	}
	return 'unknown';
}

const loaders: Record<Exclude<PageType, 'unknown'>, () => Promise<{ init: () => void }>> = {
	index: () => import('../pages/index'),
	category: () => import('../pages/category'),
	detail: () => import('../pages/detail'),
	cart: () => import('../pages/cart'),
	favorites: () => import('../pages/favorites'),
	notfound: () => import('../pages/not-found'),
	search: () => import('../pages/search'),
	post: () => import('../pages/post'),
};

export async function initRouter(): Promise<void> {
	const page = detectPageType(document.body.classList);
	if (page === 'unknown') return;
	const module = await loaders[page]();
	module.init();
}
