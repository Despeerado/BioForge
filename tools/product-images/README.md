# Produktové fotky z mockupů

Skládá hlavní obrázky 10 produktů (1600x1600 PNG, pozadí `#eff4f1` = plocha produktové karty) z PSD mockupů. Etikety se renderují z HTML šablon (Exo 2, Source Sans 3 z Google Fonts), obsah vychází z `products.json` (údaje musí stát v textu produktu na e-shopu).

## Mockupy a licence

- PSD pocházejí z Good Mockups / Mockup Free (`Free_Protein_Supplement_Jar_Mockup_02.psd`, `Amber_Jar_with_Capsules_1.psd`, `221 Free Snack Sachet Mockup.psd`), licence „Free for personal and commercial use".
- Vodoznak Mockupfree.co je ve vrstvě `Mockupfree.co`, skript ji skrývá.
- PSD se do repa nedávají (stovky MB). Složku s nimi určuje `MOCKUP_DIR` (výchozí `~/Desktop/BioForge/mockupy`).

## Externí služba

Skládání běží v [photopea.com](https://www.photopea.com) (API v iframe, headless Chromium přes Playwright). PSD se tedy při renderu posílá na photopea.com. Používej jen mockupy, které smí opustit stroj.

## Spuštění

```sh
npm run images:labels                # všechny etikety do OUT_DIR/etikety
npm run images:labels -- whey-80     # jedna etiketa
npm run images:render -- jar         # dózy (otevření PSD trvá asi 4 min)
npm run images:render -- bottle      # lahvičky
npm run images:render -- sachet      # sáček
npm run images:render -- jar whey-80 # jen vybraný slug
npm run images:upload                # zkopíruje finální PNG do tools/product-images/upload/
```

Proměnné prostředí: `MOCKUP_DIR` (výchozí `~/Desktop/BioForge/mockupy`), `OUT_DIR` (výchozí `~/Desktop/BioForge/produkty`). Výstup: `OUT_DIR/<slug>.png` (1600), `<slug>-600.png` (náhled) a `OUT_DIR/etikety/<slug>.png`. Pracovní soubory jsou v `.work/`, kopie pro admin v `upload/` (obojí v `.gitignore`).

Pořadí: nejdřív `images:labels`, potom `images:render`. Potřeba je síť (Google Fonts, photopea.com).

## Přidání varianty nebo produktu

1. Do `products.json` přidej záznam. Pole podle obalu:
    - `jar`: `eyebrow`, `title`, `line1`, `line2`, `band` (dvojice [popisek, hodnota]), `ring` (3 texty pro pruh kolem dózy),
    - `bottle`: `tag`, `title` (s `<br>`), `chip`, `bullets`,
    - `sachet`: `title`, `sub`, `flavor`, `weight`, `fact`.
2. Variantu (jiná příchuť nebo gramáž) zapiš jako nový záznam s vlastním `slug` (např. `whey-80-vanilka`) a stejným `pack`.
3. Spusť `images:labels` a `images:render` pro daný obal a slug.

## Soubory

- `products.json`: tokeny a datová tabulka produktů (se zdrojem údajů).
- `labels.mjs`: šablony etiket podle obalu a render přes Playwright.
- `photopea.mjs`: výměna Smart Objectu, pozadí, víčko, vodoznak, export a ořez.
- `post.mjs`: čtverec 1600, vycentrování, náhled 600, kontaktní stín sáčku.
- `sheet.mjs`: kontaktní arch pro kontrolu (`node tools/product-images/sheet.mjs <složka> <out.png> <sloupce> <šířka> <slug...>`).
- `upload.mjs`, `paths.mjs`, `host.html` (stránka s iframe Photopea), `logo.svg`, `logo-light.svg`.

Řešení je křehké vůči změnám v Photopea (názvy vrstev jsou v `photopea.mjs`, konfigurace `CFG`).
