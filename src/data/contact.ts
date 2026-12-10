// Kontakty a sítě v patičce. Údaje jsou UKÁZKOVÉ (demo e-shop): před ostrým provozem je nahraďte skutečnými.
// Telefon a e-mail se nejdřív čtou z nativních prvků Shoptetu (a.project-phone, a.project-email nebo
// libovolný mailto: odkaz mimo patičku, tj. z nastavení obchodu); tyto hodnoty se použijí, jen když tam chybí.

export interface FooterSocial {
	id: 'facebook' | 'instagram' | 'youtube';
	label: string;
	href: string;
	ariaLabel: string;
}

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
export const SHIPPING_METHODS: readonly string[] = ['Balíkovna', 'PPL', 'Zásilkovna', 'GLS', 'AlzaBox'];
export const PAYMENT_METHODS: readonly string[] = ['Bankovní převod předem'];
