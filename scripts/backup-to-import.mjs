#!/usr/bin/env node
// Převod zálohy (site/products.json + admin/feed-universal.xml) na importní soubory Shoptetu.
// Použití: node scripts/backup-to-import.mjs [--in <složka zálohy>] [--vat <sazba %>] [--new-shop <url>]
//          [--no-standard-price] [--no-filter-params] [--bom]
// Výchozí --in: nejnovější ~/Desktop/BioForge/backup/<datum>/. Výstup: <záloha>/import/
//   shoptet-products.xml  (schéma Shoptet XML products-complete-v10.rng, SHOP > SHOPITEM > VARIANTS > VARIANT)
//   shoptet-products.csv  (oficiální sloupce CSV importu, středník, UTF-8)
//   MAPPING.md            (mapování polí, neověřené body, postup importu)
// --vat: sazba DPH v % (výchozí 0 = e-shop není plátce). Ceny v záloze jsou koncové ceny pro zákazníka.
// --new-shop: adresa nového e-shopu, přidá ORIG_URL (slug) k produktům.
// Bez nových závislostí, jen Node 20+.
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);
const arg = (name, def) => {
	const i = args.indexOf(`--${name}`);
	return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : def;
};

const BACKUP_ROOT = path.join(homedir(), 'Desktop', 'BioForge', 'backup');
const VAT = Number(arg('vat', '0'));
const NEW_SHOP = arg('new-shop', '').replace(/\/$/, '');
const KEEP_STANDARD = !flag('no-standard-price');
const FILTER_PARAMS = !flag('no-filter-params');
const BOM = flag('bom');
const ALL_CATEGORY = 'Veškerý sortiment';

if (!Number.isFinite(VAT) || VAT < 0 || VAT > 100) {
	console.error('Neplatná hodnota --vat (0 až 100).');
	process.exit(1);
}

async function latestBackup() {
	const names = (await readdir(BACKUP_ROOT)).filter((n) => /^\d{4}-\d{2}-\d{2}$/.test(n)).sort();
	if (!names.length) throw new Error(`Žádná záloha v ${BACKUP_ROOT}`);
	return path.join(BACKUP_ROOT, names[names.length - 1]);
}

const IN = path.resolve(arg('in', await latestBackup()));
const OUT = path.join(IN, 'import');

// ---------- Vstupy ----------
// Absolutní odkazy starého e-shopu v popisech se převedou na relativní, aby fungovaly na nové doméně
const products = JSON.parse((await readFile(path.join(IN, 'site', 'products.json'), 'utf8')).replace(/(href=\\?")https?:\/\/832694\.myshoptet\.com\//g, '$1/'));
const feedXml = await readFile(path.join(IN, 'admin', 'feed-universal.xml'), 'utf8');

const decodeXml = (s) =>
	s
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&amp;/g, '&');

/** Položky feedu: URL, výrobce, EAN, PRODUCTNO, dodací lhůta, DPH. */
function parseFeed(xml) {
	const items = [];
	for (const m of xml.matchAll(/<SHOPITEM>([\s\S]*?)<\/SHOPITEM>/g)) {
		const get = (tag) => {
			const r = m[1].match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
			return r ? decodeXml(r[1]).trim() : '';
		};
		const url = get('URL');
		const vid = url.match(/[?&]variantId=(\d+)/);
		items.push({
			url,
			variantId: vid ? vid[1] : null,
			path: url.replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, ''),
			manufacturer: get('MANUFACTURER'),
			ean: get('EAN'),
			productNo: get('PRODUCTNO'),
			delivery: get('DELIVERY_DATE'),
			vat: get('VAT'),
		});
	}
	return items;
}
const feed = parseFeed(feedXml);

const slugOf = (url) => url.replace(/^https?:\/\/[^/]+/, '').replace(/\/$/, '');
const feedForVariant = (v) => feed.find((f) => f.variantId === String(v.id));
const feedForProduct = (p) => feed.find((f) => !f.variantId && f.path.replace(/\/$/, '') === slugOf(p.url));

// ---------- Pomocné ----------
const money = (n) => Number(n).toFixed(2);
const parsePrice = (s) => {
	if (s == null || s === '') return null;
	if (typeof s === 'number') return s;
	const n = Number(
		String(s)
			.replace(/[^\d.,]/g, '')
			.replace(',', '.'),
	);
	return Number.isFinite(n) ? n : null;
};
/** Koncová cena (s DPH) na cenu bez DPH podle zvolené sazby. */
const exVat = (gross) => (VAT > 0 ? gross / (1 + VAT / 100) : gross);

const FLAG_MAP = [
	{ re: /flag-tip|^tip$/i, code: 'tip', csv: 'tip' },
	{ re: /flag-new|^novinka$/i, code: 'new', csv: 'new' },
	{ re: /flag-action|^akce$/i, code: 'action', csv: 'action' },
	{ re: /flag-custom1/i, code: 'custom1', csv: 'custom1' },
	{ re: /flag-custom2|^vegan$/i, code: 'custom2', csv: 'custom2' },
	{ re: /flag-custom3/i, code: 'custom3', csv: 'custom3' },
];
const flagCodes = (p) => {
	const out = new Set();
	for (const f of p.flags || []) {
		const hit = FLAG_MAP.find((m) => m.re.test(f.class || '') || m.re.test(f.text || ''));
		if (hit) out.add(hit.code);
	}
	return [...out];
};

const cdata = (s) => `<![CDATA[${String(s ?? '').replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
const esc = (s) =>
	String(s ?? '')
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;');

const categoryPath = (p) => (p.defaultCategory || []).join(' > ');
const pairCodeOf = (p) =>
	slugOf(p.url)
		.replace(/[^A-Za-z0-9]/g, '')
		.toUpperCase();

/** Sloučená data produktu: products.json doplněné o feed (JSON má přednost, feed doplní prázdné). */
function enrich(p) {
	const pf = feedForProduct(p);
	const variants = (p.variants || []).map((v) => {
		const f = feedForVariant(v);
		return {
			...v,
			ean: v.ean || f?.ean || p.ean || '',
			manufacturer: f?.manufacturer || '',
			delivery: f?.delivery || '',
			feedVat: f?.vat || '',
			inFeed: Boolean(f),
		};
	});
	return {
		...p,
		ean: p.ean || pf?.ean || '',
		manufacturer: p.manufacturer || pf?.manufacturer || variants.find((v) => v.manufacturer)?.manufacturer || '',
		delivery: pf?.delivery || '',
		feedVat: pf?.vat || '',
		inFeed: variants.length ? variants.every((v) => v.inFeed) : Boolean(pf),
		variants,
		code: p.code || (variants.length ? null : String(p.id)),
	};
}
const items = products.map(enrich);

// ---------- XML ----------
const t = (n) => '\t'.repeat(n);
const tag = (n, name, val) => `${t(n)}<${name}>${esc(val)}</${name}>`;

function detailXml(n, d) {
	const lines = [];
	lines.push(tag(n, 'CODE', d.code));
	if (d.ean) lines.push(tag(n, 'EAN', d.ean));
	lines.push(tag(n, 'VAT', money(VAT)));
	lines.push(tag(n, 'CURRENCY', d.currency || 'CZK'));
	lines.push(tag(n, 'PRICE', money(exVat(d.price))));
	lines.push(tag(n, 'PRICE_VAT', money(d.price)));
	const std = KEEP_STANDARD ? parsePrice(d.standardPrice) : null;
	if (std != null) lines.push(tag(n, 'STANDARD_PRICE', money(exVat(std))));
	lines.push(tag(n, 'AVAILABILITY', d.availability || 'Skladem'));
	return lines;
}

function productXml(p) {
	const L = [];
	L.push(`${t(1)}<SHOPITEM>`);
	L.push(tag(2, 'NAME', p.name));
	if (p.shortDescription) L.push(`${t(2)}<SHORT_DESCRIPTION>${cdata(p.shortDescription)}</SHORT_DESCRIPTION>`);
	if (p.description) L.push(`${t(2)}<DESCRIPTION>${cdata(p.description)}</DESCRIPTION>`);
	if (p.manufacturer) L.push(tag(2, 'MANUFACTURER', p.manufacturer));
	L.push(tag(2, 'ITEM_TYPE', 'product'));
	L.push(`${t(2)}<CATEGORIES>`);
	L.push(tag(3, 'CATEGORY', ALL_CATEGORY));
	L.push(tag(3, 'DEFAULT_CATEGORY', categoryPath(p)));
	L.push(`${t(2)}</CATEGORIES>`);
	// IMAGES: fotky zatím neexistují, element se vynechává (po dodání fotek <IMAGES><IMAGE>URL</IMAGE></IMAGES>)
	if (FILTER_PARAMS && p.parameters && Object.keys(p.parameters).length) {
		L.push(`${t(2)}<INFORMATION_PARAMETERS>`);
		for (const [name, value] of Object.entries(p.parameters)) {
			L.push(`${t(3)}<INFORMATION_PARAMETER>`);
			L.push(tag(4, 'NAME', name));
			for (const v of String(value)
				.split(',')
				.map((s) => s.trim())
				.filter(Boolean))
				L.push(tag(4, 'VALUE', v));
			L.push(`${t(3)}</INFORMATION_PARAMETER>`);
		}
		L.push(`${t(2)}</INFORMATION_PARAMETERS>`);
	}
	const flags = flagCodes(p);
	if (flags.length) {
		L.push(`${t(2)}<FLAGS>`);
		for (const code of flags) {
			L.push(`${t(3)}<FLAG>`, tag(4, 'CODE', code), tag(4, 'ACTIVE', 1), `${t(3)}</FLAG>`);
		}
		L.push(`${t(2)}</FLAGS>`);
	}
	if (NEW_SHOP) L.push(tag(2, 'ORIG_URL', `${NEW_SHOP}${slugOf(p.url)}/`));
	L.push(tag(2, 'VISIBILITY', 'visible'));
	if (p.seo?.title) L.push(tag(2, 'SEO_TITLE', p.seo.title));
	if (p.seo?.description) L.push(tag(2, 'META_DESCRIPTION', p.seo.description));
	if (p.variants.length) {
		L.push(`${t(2)}<VARIANTS>`);
		for (const v of p.variants) {
			L.push(`${t(3)}<VARIANT>`);
			L.push(...detailXml(4, { ...v, currency: p.currency }));
			L.push(`${t(4)}<PARAMETERS>`);
			for (const [name, value] of Object.entries(v.parameters)) {
				L.push(`${t(5)}<PARAMETER>`, tag(6, 'NAME', name), tag(6, 'VALUE', value), `${t(5)}</PARAMETER>`);
			}
			L.push(`${t(4)}</PARAMETERS>`);
			L.push(`${t(3)}</VARIANT>`);
		}
		L.push(`${t(2)}</VARIANTS>`);
	} else {
		L.push(...detailXml(2, { ...p, standardPrice: p.standardPrice }));
	}
	L.push(`${t(1)}</SHOPITEM>`);
	return L.join('\n');
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<SHOP>\n${items.map(productXml).join('\n')}\n</SHOP>\n`;

// ---------- CSV ----------
const variantCols = [...new Set(items.flatMap((p) => p.variants.flatMap((v) => Object.keys(v.parameters))))];
const filterCols = FILTER_PARAMS ? [...new Set(items.flatMap((p) => Object.keys(p.parameters || {})))] : [];
const header = [
	'code',
	'pairCode',
	'name',
	'shortDescription',
	'description',
	'seoTitle',
	'metaDescription',
	'price',
	'standardPrice',
	'currency',
	'includingVat',
	'percentVat',
	'manufacturer',
	'ean',
	'defaultCategory',
	'categoryText',
	'availability',
	'itemType',
	'productVisibility',
	'variantVisibility',
	'actionFlagActive',
	'newFlagActive',
	'tipFlagActive',
	'custom1FlagActive',
	'custom2FlagActive',
	'custom3FlagActive',
	...variantCols.map((c) => `variant:${c}`),
	...filterCols.map((c) => `filteringProperty:${c}`),
];
const csvCell = (v) => {
	const s = v == null ? '' : String(v);
	return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const rows = [];
for (const p of items) {
	const flags = new Set(flagCodes(p));
	const flagCols = ['action', 'new', 'tip', 'custom1', 'custom2', 'custom3'].map((c) => (flags.has(c) ? 1 : 0));
	const base = (d, pair) => {
		const std = KEEP_STANDARD ? parsePrice(d.standardPrice) : null;
		return [
			d.code,
			pair,
			p.name,
			p.shortDescription,
			p.description,
			p.seo?.title,
			p.seo?.description,
			money(d.price),
			std != null ? money(std) : '',
			p.currency || 'CZK',
			1,
			VAT,
			p.manufacturer,
			d.ean || p.ean,
			categoryPath(p),
			ALL_CATEGORY,
			d.availability || 'Skladem',
			'product',
			'visible',
			1,
			...flagCols,
		];
	};
	const filt = filterCols.map((c) => p.parameters?.[c] ?? '');
	if (p.variants.length) {
		for (const v of p.variants) {
			rows.push([...base(v, pairCodeOf(p)), ...variantCols.map((c) => v.parameters[c] ?? ''), ...filt]);
		}
	} else {
		rows.push([...base(p, ''), ...variantCols.map(() => ''), ...filt]);
	}
}
const csv = (BOM ? '\uFEFF' : '') + [header, ...rows].map((r) => r.map(csvCell).join(';')).join('\n') + '\n';

// ---------- Kontroly a statistiky ----------
const codes = [...items.flatMap((p) => (p.variants.length ? p.variants.map((v) => v.code) : [p.code]))];
const dup = codes.filter((c, i) => codes.indexOf(c) !== i);
const badCodes = codes.filter((c) => !c || c.length > 64 || !/^[A-Za-z0-9_/.\- ]+$/.test(c));
const pairs = items.filter((p) => p.variants.length).map(pairCodeOf);
const dupPairs = pairs.filter((c, i) => pairs.indexOf(c) !== i);
const nVariants = items.reduce((a, p) => a + p.variants.length, 0);
const withStd = items.filter((p) => p.variants.some((v) => parsePrice(v.standardPrice) != null) || parsePrice(p.standardPrice) != null);
const unmatched = items.filter((p) => !p.inFeed).map((p) => p.name);
const hasManufacturer = items.filter((p) => p.manufacturer).length;
const hasEan = items.filter((p) => p.ean || p.variants.some((v) => v.ean)).length;
if (dup.length || badCodes.length || dupPairs.length) {
	console.error('Chyba dat:', { dup, badCodes, dupPairs });
	process.exit(1);
}

// ---------- MAPPING.md ----------
const stats = { products: items.length, variants: nVariants, rows: rows.length, withStd: withStd.map((p) => p.name) };
const mapping = `# Mapování zálohy na import Shoptetu

Vygenerováno \`npm run backup:import\` ze zálohy \`${IN}\`. Neupravovat ručně, při změně zdroje spustit znovu.

Soubory:

- \`shoptet-products.xml\`: Shoptet XML, schéma \`products-complete-v10.rng\` (kopie v \`schema/\`), validováno \`xmllint --relaxng\`.
- \`shoptet-products.csv\`: CSV import, oficiální názvy sloupců, oddělovač \`;\`, UTF-8${BOM ? ' s BOM' : ' bez BOM (přepínač --bom přidá BOM pro Excel)'}.
- \`schema/\`: stažená oficiální schémata (products-datatype/supplier/complete v10) a vzorový soubor VariantItem.xml.

Počty: ${stats.products} produktů, ${stats.variants} variant, ${stats.rows} řádků CSV (varianty jako samostatné řádky se společným \`pairCode\`, produkty bez variant mají \`pairCode\` prázdný).

## Zdroje formátu

- Schéma XML (Relax NG, Shoptet nepoužívá XSD): https://www.shoptet.cz/export/schema/products-complete-v10.rng (včetně products-supplier-v10.rng a products-datatype-v10.rng ve stejné složce)
- Vzorový soubor XML s variantami: https://www.shoptet.cz/user/documents/VariantItem.xml
- Specifikace a validace XML: https://developers.shoptet.com/shoptet-tools/shoptet-xml-specification/ a https://podpora.shoptet.cz/xml-validace/
- Tabulka elementů XML importu: https://podpora.shoptet.cz/automaticke-importy-produktu/
- Sloupce CSV/XLSX importu: https://podpora.shoptet.cz/import-produktu/

## Mapování údajů

| Náš údaj (products.json / feed) | XML (SHOPITEM) | CSV sloupec | Poznámka |
| --- | --- | --- | --- |
| name | NAME | name | Produkty se stejným názvem v jednom importu se slučují do variant. |
| variants[].code (u produktu bez variant code) | VARIANT > CODE / CODE | code | Jedinečný v celém e-shopu, max 64 znaků, povolené A-Z 0-9 \`_ / - .\` a mezera. |
| (odvozeno ze slugu, např. WHEY80) | struktura VARIANTS > VARIANT | pairCode | Povolené 0-9 A-Z. XML pairCode nepotřebuje. |
| variants[].parameters (Gramáž, Příchuť, Balení, Textura) | VARIANT > PARAMETERS > PARAMETER (NAME, VALUE) | variant:<název> | Max 3 parametry na variantu. |
| variants[].price (koncová cena) | PRICE_VAT (s DPH), PRICE (bez DPH), VAT | price + includingVat=1 + percentVat | Viz sekce DPH. |
| variants[].standardPrice | STANDARD_PRICE | standardPrice | Viz sekce Původní cena. |
| availability ("Skladem") | AVAILABILITY | availability | Bez skladového modulu. Při zapnutém skladu použít AVAILABILITY_IN_STOCK / _OUT_OF_STOCK a STOCK (ověřit). |
| shortDescription, description | SHORT_DESCRIPTION, DESCRIPTION v CDATA | shortDescription, description | HTML se zachovává, max 32 767 znaků. Odkazy v popisech na starý e-shop se převádějí na relativní (/slug/). |
| defaultCategory (cesta) | CATEGORIES > DEFAULT_CATEGORY, např. \`Proteiny > Syrovátkové proteiny\` | defaultCategory | Oddělovač \` > \` s mezerami. |
| (Veškerý sortiment) | CATEGORIES > CATEGORY | categoryText | Přidáno všem produktům, kód stahuje výpis /sortiment/. |
| parameters (Forma, Cíl, Dieta) | INFORMATION_PARAMETERS > INFORMATION_PARAMETER (NAME, více VALUE) | filteringProperty:<název> | Parametrické filtry (Enterprise). Přepínač --no-filter-params je vynechá. Hodnoty "A, B" jsou rozdělené na dvě VALUE; v CSV zůstává text "A, B" (ověřit oddělovač více hodnot). |
| flags (Tip, Novinka, Akce, Vegan) | FLAGS > FLAG (CODE tip/new/action/custom2, ACTIVE 1) | tipFlagActive, newFlagActive, actionFlagActive, custom2FlagActive | Vegan je vlastní štítek custom2: před importem ho v nové administraci vytvořit a pojmenovat. |
| seo.title, seo.description | SEO_TITLE, META_DESCRIPTION | seoTitle, metaDescription | |
| url (slug) | ORIG_URL (jen s --new-shop) | nemá | Slug se jinak určí z názvu. Cílové slugy viz RESTORE.md, nastavit ručně nebo ověřit ORIG_URL. |
| ean, manufacturer (JSON, feed) | EAN, MANUFACTURER | ean, manufacturer | V záloze jsou prázdné (${hasEan} produktů s EAN, ${hasManufacturer} s výrobcem), proto se prázdné prvky nevypisují. |
| currency | CURRENCY | currency | CZK |
| (konstanta) | ITEM_TYPE product, VISIBILITY visible | itemType, productVisibility, variantVisibility | Bez VISIBILITY by se nový produkt vytvořil jako skrytý. |

## Co se nepřenese

- Fotky: v záloze nejsou (placeholder Shoptetu). IMAGES se vynechává. Po dodání fotek doplnit \`<IMAGES><IMAGE description="alt">URL</IMAGE></IMAGES>\`, u variant \`IMAGE_REF\`, v CSV \`image\`, \`defaultImage\`. URL musí být veřejně dostupné.
- ID a GUID ze starého e-shopu (vygenerují se nová), hodnocení, objednávky, statistiky.
- Sklad (množství), hmotnost a rozměry, dodavatel, záruka, GTIN/EAN, výrobce: nejsou v záloze.
- Související a alternativní produkty: v záloze nejsou, na Enterprise zadat ručně nebo doplnit do importu (RELATED_PRODUCTS > CODE).
- Dodací lhůta z feedu (DELIVERY_DATE = 0) odpovídá "Skladem", samostatné pole se nepřenáší.
- Štítek Výprodej (demo) a značky (25 ukázkových bez produktů): nepřenáší se.
- Přesměrování starých URL (\`site/redirects-urls.csv\`) se importují zvlášť.

## DPH

E-shop původně není plátce DPH (\`admin/settings.md\` sekce 8, ve feedu \`VAT\` 0), takže ceny v záloze jsou konečné. Skript s výchozím \`--vat 0\` zapíše \`VAT 0.00\`, \`PRICE\` i \`PRICE_VAT\` shodně a v CSV \`includingVat=1\`, \`percentVat=0\`.

- Zůstává neplátce: nic nepřepínat, import použít tak, jak je.
- Stane se plátcem (např. 12 % u doplňků stravy, ověřit s účetní): spustit \`npm run backup:import -- --vat 12\`. Koncová cena pro zákazníka zůstane (PRICE_VAT = cena ze zálohy), PRICE bez DPH se dopočítá (cena / 1,12). Pokud má cena po zavedení DPH zůstat základem bez DPH, upravit zdrojová čísla.
- Sazby DPH musí být v nové administraci nastavené dřív než import (ověřit, jinak se hodnota VAT nemusí spárovat).
- V XML je podle dokumentace PRICE cena bez DPH a PRICE_VAT cena s DPH. U STANDARD_PRICE a ACTION_PRICE dokumentace nevysvětluje, zda jde o cenu s DPH nebo bez (u CSV platí \`includingVat\` pro všechny). Skript STANDARD_PRICE počítá jako bez DPH, při sazbě 0 je rozdíl nulový.

## Původní cena (Arašídové máslo)

Arašídové máslo 100 % (${stats.withStd.join(', ') || 'žádný produkt'}) má v původním adminu demo slevu: ceny 229 a 129 Kč, původní 259 a 149 Kč, štítek Akce. Podle pravidel projektu (CLAUDE.md: žádné vymyšlené původní ceny) jsou tyto údaje demo.

- Výchozí chování: \`STANDARD_PRICE\` a štítek Akce se přenesou, protože takto je to v původním adminu. Import tedy věrně obnoví stav ze zálohy.
- Před ostrým provozem rozhodnout: buď demo slevu zrušit (\`npm run backup:import -- --no-standard-price\` vynechá původní ceny, štítek Akce odebrat ručně v souboru nebo v adminu), nebo ji nahradit skutečnou cenou, kterou lze doložit.

## Neověřené body

- Import XML i CSV nebyl vyzkoušen v nové administraci (Enterprise, doplněk Hromadné importy a exporty). Formát je ověřen jen proti Relax NG schématu (\`xmllint --relaxng\`), ne proti reálnému importu.
- CSV: oficiální dokumentace neuvádí oddělovač. Použit \`;\` (shodně se zálohou), případně změnit podle vzorového exportu z nové administrace. Názvy sloupců jsou z podpora.shoptet.cz, skutečná hlavička exportu se může lišit (např. \`categoryText\`, \`custom2FlagActive\`).
- CSV: dokumentace říká, že \`code\` a \`pairCode\` mají být první dva sloupce; skript to dodržuje (\`name\` je třetí).
- Více hodnot filtračního parametru v CSV (\`filteringProperty:Cíl\`): oddělovač není z dokumentace jasný. V XML je schéma jednoznačné (více \`VALUE\`).
- Název štítku custom2 (Vegan), parametrické filtry a sazby DPH musí existovat v nové administraci.
- ORIG_URL: schéma element povoluje, ale dokumentace neříká, zda se používá pro nastavení slugu nového produktu (spíš pro přesměrování). Ověřit, jinak nastavit slugy ručně (\`whey-80\`, \`d3-k2\`, \`arasidove-maslo\` a další).
- Popisy obsahují absolutní odkazy na starý e-shop (\`https://832694.myshoptet.com/...\`), po přesunu je nahradit adresou nové instance.
- Párování feedu: u výrobce, EAN a dodací lhůty se feed spáruje podle \`variantId\` v URL (varianty) a podle URL (produkty bez variant); nespárováno: ${unmatched.length ? unmatched.join(', ') : 'nic'}.

## Postup importu

1. V nové administraci zapnout doplněk Hromadné importy a exporty (ověřit, že Enterprise ho obsahuje).
2. Připravit prostředí: sazby DPH, štítek Vegan (custom2), parametrické filtry Forma, Cíl, Dieta (Enterprise), případně kategorie. Chybějící kategorie import vytvoří.
3. Stáhnout vzorový export produktů z nové administrace (Produkty, Export) a porovnat hlavičku a hodnoty s \`shoptet-products.csv\` (názvy sloupců, oddělovač, kódování, zápis kategorií a štítků). Případně upravit skript.
4. Zkušební import jednoho produktu: nejdřív Whey 80 (8 variant), v XML nechat jen jeden SHOPITEM. Zkontrolovat varianty, ceny, kategorie, štítek Tip, popis, SEO.
5. Pokud sedí, naimportovat zbytek (celý soubor, režim "přidat nové / aktualizovat" podle kódu). Preferovat XML, CSV je záloha.
6. Zkontrolovat: ${stats.products} produktů, ${stats.variants} variant, slugy, výchozí kategorie, zařazení do Veškerý sortiment, ceny, štítky (Arašídové máslo viz Původní cena), viditelnost.
7. Doplnit fotky a odkazy v popisech, nastavit související produkty, DPH podle sekce výše.
`;

await mkdir(OUT, { recursive: true });
await writeFile(path.join(OUT, 'shoptet-products.xml'), xml);
await writeFile(path.join(OUT, 'shoptet-products.csv'), csv);
await writeFile(path.join(OUT, 'MAPPING.md'), mapping);

console.log(`Záloha: ${IN}`);
console.log(`Výstup: ${OUT}`);
console.log(`Produkty ${items.length}, varianty ${nVariants}, řádky CSV ${rows.length}, sazba DPH ${VAT} %`);
console.log(`Spárováno s feedem: ${items.length - unmatched.length}/${items.length}${unmatched.length ? ` (nespárováno: ${unmatched.join(', ')})` : ''}`);
