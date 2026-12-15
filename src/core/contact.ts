import { CONTACT_FALLBACK } from '../data/contact';

export interface PhoneContact {
	phone: string;
	phoneHref: string;
}

/** Telefon z nativního `a.project-phone` (nastavení obchodu), jinak ukázkový z data/contact.ts. Sdílí patička i blok podpory. */
export function readPhone(root: ParentNode): PhoneContact {
	const phoneEl = root.querySelector<HTMLAnchorElement>('a.project-phone');
	const phone = phoneEl?.textContent?.replace(/\s+/g, ' ').trim() || CONTACT_FALLBACK.phone;
	const telHref = phoneEl?.getAttribute('href') ?? '';
	const phoneHref = telHref.startsWith('tel:') ? telHref : `tel:${phone.replace(/[^\d+]/g, '')}`;
	return { phone, phoneHref };
}
