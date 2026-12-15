import { readPhone } from '../core/contact';
import { CONTACT_FALLBACK, SUPPORT_HOURS, SUPPORT_PHOTO, type SupportHours } from '../data/contact';

// Blok zákaznické podpory: kulatá fotka se stavovou tečkou, telefon (tel:) a otevírací doba. Stav (otevřeno,
// brzy zavíráme, zavřeno) se počítá v pražském čase a každou minutu se přepočítá. Dvě umístění: hlavička
// (vedle hledání, jen desktop) a patička (staví ji site-footer přes buildSupportContact, tmavá varianta).
// Bez JS zůstává nativní telefon Shoptetu v horní liště. Styly: src/styles/components/_support-contact.scss.

const SVG_NS = 'http://www.w3.org/2000/svg';
const TIME_ZONE = 'Europe/Prague';
const CLOSING_WINDOW_MINUTES = 60;
const REFRESH_MS = 60_000;
const ISO_DAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export type SupportStatus = 'open' | 'closing' | 'closed';
export type SupportVariant = 'header' | 'footer';

export const SUPPORT_STATUS_LABELS: Record<SupportStatus, string> = {
	open: 'Nyní máme otevřeno',
	closing: 'Brzy zavíráme',
	closed: 'Nyní máme zavřeno',
};

const dateFormat = new Intl.DateTimeFormat('en-GB', {
	timeZone: TIME_ZONE,
	weekday: 'short',
	hour: 'numeric',
	minute: 'numeric',
	hourCycle: 'h23',
});

/** Stav podpory v pražském čase (ne v čase prohlížeče): `closing` je posledních 60 minut otevírací doby. */
export function getSupportStatus(date: Date, hours: SupportHours = SUPPORT_HOURS): SupportStatus {
	const parts = dateFormat.formatToParts(date);
	const part = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
	const day = ISO_DAYS[part('weekday')] ?? 0;
	const minutes = Number(part('hour')) * 60 + Number(part('minute'));
	if (!hours.days.includes(day) || minutes < hours.openMinutes || minutes >= hours.closeMinutes) return 'closed';
	return hours.closeMinutes - minutes <= CLOSING_WINDOW_MINUTES ? 'closing' : 'open';
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	node.className = className;
	if (text !== undefined) node.textContent = text;
	return node;
}

// Sluchátko s mikrofonem, 24px, stejná pravidla jako ostatní ikony (stroke 1.75)
function createHeadsetIcon(): SVGSVGElement {
	const svg = document.createElementNS(SVG_NS, 'svg');
	for (const [name, value] of Object.entries({
		viewBox: '0 0 24 24',
		fill: 'none',
		stroke: 'currentColor',
		'stroke-width': '1.75',
		'stroke-linecap': 'round',
		'stroke-linejoin': 'round',
		'aria-hidden': 'true',
		focusable: 'false',
	})) {
		svg.setAttribute(name, value);
	}
	svg.classList.add('me-support__placeholder-icon');
	for (const d of ['M4 14v-2a8 8 0 0 1 16 0v2', 'M4 14h2.5v4.5H5A1 1 0 0 1 4 17.5V14z', 'M20 14h-2.5v4.5H19a1 1 0 0 0 1-1V14z', 'M18 18.5c0 1.4-1.5 2-4 2']) {
		const path = document.createElementNS(SVG_NS, 'path');
		path.setAttribute('d', d);
		svg.append(path);
	}
	return svg;
}

export interface SupportContactOptions {
	phone: string;
	phoneHref: string;
	hoursText?: string;
	photo?: string;
	variant?: SupportVariant;
	hours?: SupportHours;
	now?: Date;
}

/** Nastaví stav na kořeni bloku: atribut, třídu tečky, `title` a skrytý text pro čtečky. */
export function applySupportStatus(root: HTMLElement, status: SupportStatus): void {
	const label = SUPPORT_STATUS_LABELS[status];
	root.dataset.meSupportStatus = status;
	const dot = root.querySelector<HTMLElement>('.me-support__dot');
	if (dot) {
		dot.className = `me-support__dot me-support__dot--${status}`;
		dot.title = label;
	}
	const text = root.querySelector<HTMLElement>('.me-support__status');
	if (text) text.textContent = label;
}

export function buildSupportContact(options: SupportContactOptions): HTMLElement {
	const root = el('div', `me-support me-support--${options.variant ?? 'header'}`);
	root.dataset.meSupport = options.variant ?? 'header';

	const avatar = el('span', 'me-support__avatar');
	const photo = options.photo ?? SUPPORT_PHOTO;
	if (photo) {
		const img = el('img', 'me-support__photo');
		img.src = photo;
		img.alt = 'Zákaznická podpora';
		img.width = 48;
		img.height = 48;
		img.loading = 'lazy';
		avatar.append(img);
	} else {
		const placeholder = el('span', 'me-support__placeholder');
		placeholder.append(createHeadsetIcon());
		avatar.append(placeholder);
	}
	avatar.append(el('span', 'me-support__dot'));

	const body = el('span', 'me-support__body');
	const phone = el('a', 'me-support__phone', options.phone);
	phone.href = options.phoneHref;
	const hours = el('span', 'me-support__hours', options.hoursText ?? CONTACT_FALLBACK.hours);
	body.append(phone, hours, el('span', 'me-support__status'));

	root.append(avatar, body);
	applySupportStatus(root, getSupportStatus(options.now ?? new Date(), options.hours));
	return root;
}

/** Přepočítá stav všech bloků v dokumentu (volá časovač i testy). */
export function refreshSupportStatus(root: ParentNode = document, now: Date = new Date()): void {
	const status = getSupportStatus(now);
	root.querySelectorAll<HTMLElement>('[data-me-support]').forEach((block) => applySupportStatus(block, status));
}

let timer: number | undefined;

export function initSupportContact(root: Document = document): void {
	// Hlavička: mezi hledáním a ikonami (Oblíbené, Účet, Košík); bez nativního telefonu platí fallback
	const search = root.querySelector<HTMLElement>('#header .navigation-wrapper .search');
	if (search && !root.querySelector('#header [data-me-support]') && !root.body.classList.contains('ordering-process')) {
		const { phone, phoneHref } = readPhone(root);
		search.after(buildSupportContact({ phone, phoneHref, variant: 'header' }));
		root.documentElement.dataset.meSupportReady = '';
	}
	// Časovač se zakládá jen jednou, i když se init zavolá znovu (Ajax)
	if (timer === undefined && typeof window !== 'undefined') {
		timer = window.setInterval(() => refreshSupportStatus(document), REFRESH_MS);
	}
}
