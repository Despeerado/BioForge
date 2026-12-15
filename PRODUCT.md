# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

BioForge je portfolio projekt. Má dvě vrstvy publika:

- **Skutečné publikum: zaměstnavatel nebo agentura.** Technicky a designově zdatní hodnotitelé. Procházejí živý e-shop i repozitář a posuzují řemeslo kódu, architekturu frontendové vrstvy, UX a vizuální kvalitu.
- **Modelový zákazník e-shopu (fikce, podle které se navrhuje).** Dvě rovnocenné skupiny:
    - aktivní sportovec, který ví, co chce (protein, kreatin), nakupuje opakovaně a rychle,
    - člověk se zdravým životním stylem, který řeší vitalitu, imunitu a spánek, potřebuje vysvětlení a důvěru.
      Web musí sloužit zkušeným i začátečníkům: rychlá cesta k produktu a zároveň srozumitelné vysvětlení.

## Product Purpose

Ukázat, že nad Shoptetem na tarifu Free (šablona Classic 11) lze postavit e-shop s prémiovým vzhledem a chováním pomocí vlastní frontendové vrstvy (TypeScript, SCSS, vanilla, Embla), načítané loaderem z jsDelivr. Úspěch: hodnotitel z agentury nebo od zaměstnavatele uvidí profesionální, konzistentní a přístupný e-shop a v repu najde čistou, testovanou a zdokumentovanou architekturu.

Reálný prodej se neplánuje.

## Positioning

Rozdíl, který projekt předvádí: prémiový zážitek a vlastní funkce (Oblíbené, lišta dopravy zdarma, „Hodí se k“ z katalogu, karusely, obsahové bloky) vytažené z nejlevnějšího tarifu Shoptetu bez přístupu k šablonám, jen přes HTML sloty a progresivní vylepšení nativního DOM.

Positioning fiktivní značky (laboratorně testované šarže, přesné dávky, bez plnidel a sladidel) je **demo text**, ne závazek. Lze ho měnit; skutečná tvrzení o kvalitě se nevymýšlí jako fakta.

## Operating Context

- Živý e-shop: https://832694.myshoptet.com. Kód: GitHub Despeerado/BioForge.
- Obsah se spravuje v adminu Shoptetu (WYSIWYG TinyMCE 4.6); obsahové bloky `me-*` jsou v `content/`.
- Vývoj přes proxy živého e-shopu (`npm run dev`), testy Vitest a Playwright, release tagem a přepnutím verze loaderu v HTML slotu.
- DOM šablony a platformní pasti: `docs/shoptet-dom.md`, rozhodnutí: `docs/decisions.md`.

## Capabilities and Constraints

- Tarif Free: max 10 produktů, bez parametrických filtrů, souvisejících produktů, skladových zásob a nativního wishlistu; 3 vlastní štítky; HTML sloty max 8192 znaků (proto jen loader).
- Platby převodem a dobírkou, doprava ručně nebo Shoptet Balíky; doprava zdarma od 1 500 Kč (`src/data/shop.ts`).
- Frontend jen progresivně vylepšuje nativní DOM Classic 11: bez JS musí stránka fungovat, komponenty jsou idempotentní (Shoptet po Ajaxu pouští události znovu).
- Typy stránek z tříd body (index, category, detail, cart, notfound, search, post, oblíbené).
- Terminologie: Oblíbené (vlastní, localStorage, stránka /oblibene/), Hodí se k / Přečtěte si (náhrada souvisejících produktů), konkurenční výhody (nativní benefit bannery).
- Otevřené: fotky produktů (zatím placeholder Shoptetu), bannery titulní strany, logo v SVG, platba kartou.

## Brand Commitments

- Název BioForge, logo (geometrická ikona, nápis Exo 2 ExtraBold v křivkách; varianty v `~/Desktop/BioForge/logo`).
- Barvy odvozené z loga schválené 2026-12-10 (viz `docs/decisions.md`); písma Exo 2 a Source Sans 3 z návrháře šablon Shoptetu.
- Jazyk čeština, tón věcný a bez „marketingové vaty“.
- Zdravotní tvrzení jen ve schváleném znění EU (nařízení 432/2012 a navazující), žádné sliby léčby; upozornění, že doplněk stravy nenahrazuje pestrou stravu, zůstává.
- Žádné falešné slevy ani vymyšlené původní ceny.

## Evidence on Hand

- 10 produktů s variantami, 6 článků (3 vlastní), 8 stránek včetně Častých dotazů; obsah v `content/` a v adminu.
- Logo a favicon v `~/Desktop/BioForge/logo`; zástupné bannery 760x1140 v `~/Desktop/BioForge`.
- **Chybí a nevymýšlet:** recenze a hodnocení, reference zákazníků, počty odběratelů, newsletter, skutečné kontakty (telefon 123 456 789, info@bioforge.cz a sociální sítě v `src/data/contact.ts` jsou DEMO), produktové fotky. Štítek Výprodej a sleva u Arašídového másla jsou demo.

## Product Principles

1. Řemeslo je produkt: každá obrazovka i každý soubor v repu musí obstát před odborným hodnotitelem.
2. Nativní základ zůstává: vylepšovat DOM Shoptetu, nerozbíjet jeho chování, fungovat bez JS.
3. Pravdivost i ve fikci: žádná vymyšlená hodnocení, slevy ani zdravotní sliby nad rámec EU.
4. Sloužit oběma zákazníkům: rychlý nákup pro znalé, vysvětlení a důvěra pro začátečníky.
5. Omezení tarifu Free jsou zadání, ne výmluva: chybějící funkce řešit vlastní vrstvou, pokud dává smysl.

## Accessibility & Inclusion

WCAG 2.2 AA jako tvrdá laťka všude: kontrast textu a ovládacích prvků, ovládání klávesnicí a viditelný fokus, cíle dotyku, `prefers-reduced-motion`. Nativní prvky Shoptetu, které vlastní vrstva přestyluje, musí po úpravě AA splňovat.
