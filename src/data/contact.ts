import supportAvatar from '../assets/support-avatar.svg?raw';

// Kontakty a sítě v patičce. Údaje jsou UKÁZKOVÉ (demo e-shop): před ostrým provozem je nahraďte skutečnými.
// Telefon a e-mail se nejdřív čtou z nativních prvků Shoptetu (a.project-phone, a.project-email nebo
// libovolný mailto: odkaz mimo patičku, tj. z nastavení obchodu); tyto hodnoty se použijí, jen když tam chybí.

export interface FooterSocial {
	id: 'facebook' | 'instagram' | 'youtube';
	label: string;
	href: string;
	ariaLabel: string;
}

export interface SupportHours {
	/** Dny v týdnu podle Date.getDay() převedeného na ISO: 1 = pondělí ... 7 = neděle */
	days: readonly number[];
	/** Začátek a konec v minutách od půlnoci (pražský čas) */
	openMinutes: number;
	closeMinutes: number;
}

// Otevírací doba zákaznické podpory (časové pásmo Europe/Prague); text CONTACT_FALLBACK.hours musí s ní souhlasit
export const SUPPORT_HOURS: SupportHours = { days: [1, 2, 3, 4, 5], openMinutes: 8 * 60, closeMinutes: 16 * 60 };

// Ilustrovaný avatar podpory (src/assets/support-avatar.svg) jako data URI v bundlu, bez nahrávání do administrace
export const SUPPORT_AVATAR = `data:image/svg+xml,${encodeURIComponent(supportAvatar.trim())}`;

// Fotka podpory: URL obrázku (např. nahraný soubor v administraci), SUPPORT_AVATAR, nebo '' = placeholder s ikonou.
// Zatím ilustrovaný avatar; po nafocení skutečné podpory nahradit URL fotky.
export const SUPPORT_PHOTO: string = SUPPORT_AVATAR;

export const CONTACT_FALLBACK = {
	phone: '123 456 789',
	email: 'info@bioforge.cz',
	hours: 'Po–Pá: 8:00–16:00',
} as const;

// Zatím odkazy na domovské stránky platforem; nahraďte adresami profilů obchodu
export const SOCIALS: readonly FooterSocial[] = [
	{ id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/', ariaLabel: 'BioForge na Facebooku' },
	{ id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/', ariaLabel: 'BioForge na Instagramu' },
	{ id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/', ariaLabel: 'BioForge na YouTube' },
];

// Způsoby doručení a platby podle stránky /doprava-a-platba/ (stav 2026-12). Při změně v administraci upravte i zde.
export const SHIPPING_METHODS: readonly string[] = ['Zásilkovna', 'Balíkovna', 'PPL', 'DPD', 'GLS', 'AlzaBox'];
export const PAYMENT_METHODS: readonly string[] = ['Dobírka', 'Bankovní převod předem'];
