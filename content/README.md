# Obsahové bloky pro administraci

Hotové bloky (HTML + styly `src/styles/components/_content-blocks.scss`) pro WYSIWYG pole Shoptetu: úvodní text, stránky, články, popisy kategorií a produktů. Katalog všech bloků s ukázkou je v `blocks.html`, ostré obsahy vložené do administrace jsou v `homepage.html` a `caste-dotazy.html`.

## Jak vložit blok

1. Administrace, pole s editorem (Titulní strana, Stránky, Články, Kategorie), v liště editoru `Nástroje > Zdrojový kód`.
2. Z `blocks.html` zkopírovat HTML mezi komentáři `BLOCK název` a `END název`, vložit do zdroje, potvrdit a uložit.
3. Texty a odkazy přepsat. Třídy, atributy a pořadí značek neměnit.

Náhled katalogu: `npm run dev`, pak `https://localhost:5173/@fs/<absolutní cesta k repu>/content/blocks.html`.

Styly bloků jsou ve sestaveném `dist/my-eshop.css`, který se načítá přes loader (viz README repa). Dokud není vydaná verze s tímto SCSS, zobrazí se vložené bloky na živém e-shopu bez stylů.

## Pravidla

- Jen třídy s prefixem `me-`, žádné inline styly, žádný JavaScript (FAQ je nativní `details`).
- Každý kořenový blok je CSS kontejner: rozložení se řídí šířkou sloupce, ne okna, takže blok funguje i v úzkém sloupci.
- Odkaz nikdy neobaluje blokové značky (`h3`, `p`, `div`): editor Shoptetu (TinyMCE 4.6) takový odkaz tiše smaže a ponechá obsah. Proto dlaždice mají odkaz v nadpisu a roztahují ho přes celou dlaždici.
- Ikony jsou prázdné `span` s CSS maskou (`me-glyph`). Třída `me-icon` je obsazená SVG ikonami hlavičky a patičky.

## Bloky a třídy

| Blok             | Třídy                                                                                                                | Poznámka                                                                                                                |
| ---------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Tlačítko         | `me-btn` + `me-btn--primary`, `me-btn--outline`, `me-btn--light`                                                     | `light` jen na tmavém pozadí                                                                                            |
| Ikona            | `me-glyph me-glyph--NÁZEV`                                                                                           | leaf, flask, box, truck, shield, drop, dumbbell, bolt, moon, apple, heart, sun, search, mail, book, check, arrow, image |
| Sekce            | `me-section` + `--surface`, `--fresh`, `--primary`; `me-section__head`, `__title`, `__lead`, `__foot`                | `--primary` je tmavá s bílým textem                                                                                     |
| Obrázek a text   | `me-media` (+ `--reverse`), `me-media__inner`, `__img`, `__body`, `__title`, `__text`                                | obrázek je v HTML vždy první, `--reverse` prohodí sloupce na širokém bloku                                              |
| Zástupný obrázek | `me-media__img me-media__img--placeholder`, `aria-hidden="true"`                                                     | později nahradit `<img class="me-media__img" src="..." alt="..." width height loading="lazy">`                          |
| Dlaždice         | `me-tiles` + `--2`, `--3`, `--4`; `me-tiles__list`; `li.me-tile`; `me-tile__title`, `me-tile__link`, `me-tile__text` | sloupce se na užším bloku slučují (3 nebo 4, pak 2, pak 1)                                                              |
| Výhody           | `me-usp`, `me-usp__list`, `me-usp__icon`, `me-usp__title`, `me-usp__text`                                            | 4 sloupce, 2 sloupce, 1 sloupec podle šířky bloku                                                                       |
| Výzva            | `me-cta`, `me-cta__inner`, `me-cta__title`, `me-cta__text`                                                           | tlačítko `me-btn--light`                                                                                                |
| FAQ              | `me-faq`, `details.me-faq__item`, `summary.me-faq__q`, `div.me-faq__a`                                               | `open` u `details` otevře položku; plynulé otevření v prohlížečích s `::details-content`                                |
| Seznam odkazů    | `me-links`                                                                                                           | v `me-media__body` nebo `me-section`                                                                                    |

## Co Shoptet WYSIWYG zachová (ověřeno 2026-12-10 vložením a kontrolou curlem)

- Zachová: `class` (včetně `me-*`), `details`, `summary` (atribut `open`), inline `svg` s `path` (atribut `viewBox` se uloží malými písmeny, v HTML dokumentu ho prohlížeč opraví), prázdný `span` s třídou, `ul/li`, `h2/h3`, `a` s třídou a `href`.
- Odstraní: odkaz `a`, který obaluje blokové značky (`h3`, `p`). Obsah zůstane bez odkazu.
- Upraví: prázdný `div` dostane `&nbsp;`, odřádkování mezi značkami se mírně změní. Nevadí.

## Stránka 404

Text 404 je pevně v šabloně Classicu a na tarifu Free ho administrace nenabízí. Doplňuje ho `src/components/not-found.ts` (nadpis, text, hledání, kategorie jako dlaždice, kontakt), styly jsou v `src/styles/pages/_not-found.scss`.
