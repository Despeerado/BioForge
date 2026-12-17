# Přesun na jinou instanci Shoptetu

Záloha e-shopu (stav 2026-12-11): `~/Desktop/BioForge/backup/2026-12-11/` (`admin/` ruční zápis nastavení a feed, `site/` produkty, kategorie, stránky, články, bannery, obrázky, URL). Mimo repo.
Postup obnovy krok za krokem: `~/Desktop/BioForge/backup/2026-12-11/RESTORE.md`.

## Obnovení zálohy znovu

- Veřejný obsah: `npm run backup` (volitelně `-- --shop <url> --out <složka>`), výstup `~/Desktop/BioForge/backup/<datum>/site`.
- Import produktů do nové administrace: `npm run backup:import` (volitelně `-- --in <záloha> --vat 12 --new-shop <url> --no-standard-price`) vytvoří v `<záloha>/import/` `shoptet-products.xml` (oficiální schéma Shoptetu), `shoptet-products.csv` a `MAPPING.md` (mapování, DPH, neověřené body, postup).
- Jen přes admin (ručně): `admin/settings.md`, `admin/feed-universal.xml` (XML feedy, Univerzální export), export produktů a zákazníků (placený doplněk, na Enterprise ověřit), objednávky, skryté kategorie, nastavení Návrháře šablon, doprava, platby, e-maily, SEO, přesměrování.
- Kód a obsahové bloky jsou v gitu (`content/`, `npm run loader` pro HTML slot).

## Místa v kódu závislá na instanci

- Adresa: `.env` `SHOP_URL`, `vite.config.ts:10`, `playwright.config.ts:3`, `scripts/backup.mjs:17`.
- Slugy a stránky: `/sortiment/` (`src/core/catalog.ts:5`, `article.ts:150`, `search-empty.ts:43`, `not-found.ts:9`, `_navigation.scss:233`), `/oblibene/` a třída `in-oblibene` (`router.ts:5`, `header-actions.ts:10`, `toast.ts:138`, `_favorites.scss`), `/kontakty/` (`search-empty.ts:51`, `not-found.ts:20,80`), `/nase-novinky/` (`blog-carousel.ts:16`).
- Patička: slugy stránek a kategorií (`src/components/site-footer.ts:32-76`).
- Obchodní data: `src/data/shop.ts` (práh dopravy zdarma 1 500 Kč, měna), `src/data/contact.ts` (demo kontakty, sítě, otevírací doba, dopravci a platby).
- Loader: `scripts/loader.mjs` (verze z `package.json`, cesty písem šablony), tag a `dist/` musí být na GitHubu.
- Testy: `tests/sweep.config.json` (cesty, produkty `whey-80`, `d3-k2`, `arasidove-maslo`), `tests/e2e/prod.spec.ts` (verze loaderu na živém webu).
- Obsah: odkazy a práh dopravy v `content/*.html`.
- Dokumentace: `docs/shoptet-dom.md` (DOM šablony, třídy body).
