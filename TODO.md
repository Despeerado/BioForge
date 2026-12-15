# BioForge: TODO

Stav k 2026-12-10. Hotové položky přesouvej dolů do sekce Hotovo s datem.

## Vizuál a značka

- [ ] Bannery na titulní straně (5 placeholderů 760x1140 v ~/Desktop/BioForge).
- [ ] Fotky produktů.
- [ ] Fonty doladit (teď Exo 2 nadpisy, Source Sans 3 text, obojí z návrháře šablon).
- [ ] Náhradní písmo s metrikami (`@font-face` s `local()` a `size-adjust`/`ascent-override` pro Exo 2 a Source Sans 3): sníží přezalomení textu při načtení písma (audit 2026-12-11: CLS 0,03 až 0,06 na mobilu). Vyžaduje výjimku z pravidla „bez @font-face“, rozhodne uživatel.
- [ ] Logo: v adminu je PNG 1000x253 (38 kB, `fetchpriority=low`, bez rozměrů), zobrazuje se nejvýš ~280 px široké. Nahradit SVG (`~/Desktop/BioForge/logo/bioforge-logo.svg`, 15 kB) nebo menším PNG a v CSS rezervovat rozměry `#header .site-name img` (aspect-ratio), aby po načtení neskočila hlavička.

## Frontend (repo)

- [ ] Push v0.2.0 (`git push --follow-tags`, dělá uživatel) a pak přepnout HTML slot v adminu z v0.1.0 na v0.2.0 (`npm run loader`). Do té doby jsou na živém webu titulní strana a Časté dotazy bez stylů (obsah je už v adminu).
- [ ] Po přepnutí slotu na v0.2.0 změřit na živém webu FCP a CLS s preloadem písem z loaderu (Source Sans 3 400 a 600). V simulaci (2026-12-11) preload srazil CLS z výměny písma na ~0, ale zpozdil FCP o 150 až 250 ms (zkreslené měření). Když se FCP potvrdí, preloady z `scripts/loader.mjs` odebrat, `preconnect` nechat.
- [ ] Mobilní TBT 200 až 300 ms (4x CPU): odklad karuselů nepomohl měřitelně, zbývá rozdělit bundle nebo odložit patičku.
- [ ] Kontrola hlavičky, patičky a menu podle týmového know-how (skilly shoptet-*, claudebrain).
- [ ] Ověřit ikonu Účet s přihlášeným testovacím zákazníkem.
- [ ] Menu přes celou šířku okna? (teď po šířku obsahu)
- [ ] Test v Safari, Firefoxu a na dotykovém zařízení (bloky používají :has, mask, ::details-content, container queries).
- [ ] Sweep nálezy (docs/shop-map.md, sekce 8): přesah 10 px v `.banners-row` na 360 px, malé cíle v mobilním menu, CLS na FAQ a 404 (ověřit na buildu, může být artefakt proxy).
- [ ] Router: chybí moduly pro type-page, type-post, type-posts-listing, type-search; category/detail/cart jsou prázdné.
- [ ] Stránka /kontakty/ (ID 29) není v menu ani v patičce, rozhodnout.
- [ ] Obsahové bloky vyzkoušet i v článku a popisu kategorie.
- [ ] Detail produktu, další průchod: volné místo vpravo od popisu na desktopu (např. odkazy „Hodí se k:“ jako karty), zkontrolovat 992 px a stav bez variant; plovoucí lišta `.site-msg` na mobilu překrývá krátký popis.
- [ ] Projít `--me-space-*` v rem (rem = 10 px v Shoptetu), zda jinde nevychází mezery menší, než mají.

## Interaktivní komponenty (Preact)

Preact s `preact/compat` (asi 4 kB gzip místo asi 45 kB u React + ReactDOM) jako ostrůvky: lazy načtení jen tam, kde je kontejner, jako `src/pages/*`. Důvod: mobilní TBT 200 až 300 ms, loader z jsDelivr, komponenty musí fungovat bez JS. Košík a objednávku nechat bez Reactu (riziko, Shoptet tam řídí vlastní Ajax).

- [ ] Napojení Preactu: Vite konfigurace (`@preact/preset-vite`, JSX), mechanismus ostrůvků, unit testy (Vitest + `@testing-library/preact`), ověřit velikost bundlu.
- [ ] Průvodce výběrem (kvíz) na HP jako první ostrůvek vedle „Vyberte podle cíle“: 3 až 4 otázky (cíl, strava, forma), výsledek 1 až 3 produkty. Texty jen ve schváleném znění EU.
- [ ] Kalkulačka bílkovin (váha, typ aktivity, orientační příjem v g a počet porcí Whey 80 nebo Vegan Blend) do článku „Jak vybrat protein“ a na detail proteinu. Jen obecná výživová informace.
- [ ] Porovnání produktů (2 až 3 produkty, složení a cena za porci): až s větším katalogem (Basic).
- Oblíbené zůstávají ve vanilla TS (`src/core/favorites.ts`, hotové), přepis do Preactu nedává smysl.
- Instagram widget zamítnut: Basic Display API skončilo 12/2024, Graph API potřebuje business účet a token mimo klienta (backend), profil je zatím demo.

## Obsah a administrace

- [ ] Konkurenční výhody: nahrát ikony ručně (~/Desktop/BioForge/vyhody, upload agentem React formulář nepřijme) a srovnat pořadí (laboratoř, dávky, odeslání, doprava). 4 ukázkové výhody Shoptetu jsou skryté, nesmazané.

- [ ] Obrázky článků (6x 1600x900, `~/Desktop/BioForge/clanky/clanek-*.jpg`) nahrát v adminu k článkům, `hp-pruvodci.jpg` do Souborů a blok „Průvodci suplementací“ z `content/homepage.html` vložit do úvodního textu.
- [ ] Skutečné kontakty (e-mail v nastavení obchodu je prázdný, telefon 123 456 789) a odkazy na sociální sítě (`src/data/contact.ts`).
- [ ] Platba kartou (teď jen bankovní převod), sazba DPH u doplňků stravy (typicky 12 %).
- [ ] Skupiny na titulní straně: rozhodnout o automatickém doplňování (Nejprodávanější, Novinky), případně třetí skupina.
- [ ] Odstranit tečku za názvy článků v popisech produktů („rostlinný?.“).
- [ ] Smazat 7 skrytých položek v admin menu „patička“ a zbylé ukázkové značky (26, bez produktů).
- [ ] Projít texty: Kvalita a testování, Reklamace a vrácení (soulad s obchodními podmínkami), dávkování vitaminu D v článku.

## Tarif Basic (až po přechodu)

- [ ] Rozšířit katalog o 24 produktů a 3 články (seznam ve stránce struktury e-shopu).
- [ ] Související produkty, parametrické filtry, skladové zásoby.

## Hotovo

- 2026-12-15: Oblíbené (vanilla TS, `core/favorites.ts`, srdíčko na kartě, počet v hlavičce, stránka /oblibene/), obrázky článků a bloku Průvodci, avatar podpory, generátor produktových fotek. Historie lokálních commitů přeskládána podle funkcí.

- 2026-12-11: lišta doprava zdarma nahoře, zákaznická podpora (hlavička, patička), blog karusel na titulní straně, střední bannery (banner7, banner8, obrázky nahrává uživatel), gradient patičky, hlavička 768 px, přesah 360 px, drobečky 404, detail (2. průchod), kategorie a hledání, blog a stránky, formuláře a přihlášení, košík a objednávka, karta produktu, štítek slevy, konkurenční výhody, cookie lišta. Lokálně, necommitováno. Další kroky: artifact „BioForge: další kroky“.
- 2026-12-10: detail produktu, první průchod stylů (`pages/_detail.scss`): hlavička, obrázek na ploše, panel s cenou, variantou a košíkem, záložky, doplňkové parametry pod popisem. Lokálně, čeká na release.
- 2026-12-10: odstraněny animace při načítání (přechody vypnuté do `data-me-ready`). Lokálně, čeká na release.
- 2026-12-10: FAQ na titulní straně sjednoceno s /caste-dotazy/ (obsah v adminu uložen, styl šířky čeká na release).
- 2026-12-10: konkurenční výhody přesunuty z textu titulní strany do nativních benefit bannerů (úvod, kategorie, produkt), styly jako blok me-usp.
- 2026-12-10: barvy webu sladěny s logem (fresh #1b8a5a, accent #f26419, text #162420); logo překresleno geometricky, nápis Exo 2 ExtraBold v křivkách, varianty a favicon v ~/Desktop/BioForge/logo. Logo a favicon nahrány v adminu, barvy Návrháře šablon sladěny (sekundární #1B8A5A, terciární #F26419, hover #167A4F); patička s ikonou loga, mobilní hlavička s bílým logem (čeká na release).
- 2026-12-10: struktura kategorií, 10 produktů, 6 článků, 8 stránek, kategorie Veškerý sortiment, hlavička, patička, menu (lokálně), písmo Exo 2, karusely na titulní straně, drobečky, knihovna obsahových bloků (content/), obsah titulní strany, FAQ, 404 (lokálně).
