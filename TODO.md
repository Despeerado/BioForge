# BioForge: TODO

Stav k 2026-12-10. Hotové položky přesouvej dolů do sekce Hotovo s datem.

## Vizuál a značka

- [ ] Patička: oživit pozadí gradientem jen v zelených (tmavá zelená do zelené z loga), bez oranžové (rozhodnutí uživatele 2026-12-10). Bílé texty musí držet kontrast WCAG AA. Gradient jako token v `_tokens.scss`.
- [ ] Logo (schváleno 2026-12-10, termín později): překreslit dodaná loga (~/Desktop/BioForge/bioforge_logo_svg_balicek) do čistého vektoru: ikona geometricky (šestiúhelník, list, hvězda), nápis z písma převedeného na křivky. Varianty: plné, jen nápis, jen ikona, světlá na tmavé (patička, mobilní lišta), favicon.
- [ ] Barvy značky sladit s logem: logo má zelenou #1B8A5A, tmavou #162420 a oranžovou #F26419, tokeny mají primary #1e4638, fresh #28b477, accent #d96b27. Návrh: sladit web podle loga, uživatel zatím nepotvrdil.
- [ ] Nasadit logo do hlavičky (místo textového) a patičky, nahrát do adminu jako logo obchodu a favicon.
- [ ] Bannery na titulní straně (5 placeholderů 760x1140 v ~/Desktop/BioForge).
- [ ] Fotky produktů.
- [ ] Fonty doladit (teď Exo 2 nadpisy, Source Sans 3 text, obojí z návrháře šablon).

## Frontend (repo)

- [ ] Commit a release hlavičky, patičky, menu, drobečků a obsahových bloků (`npm version`, loader do HTML slotu). Čeká na pokyn uživatele.
- [ ] Kontrola hlavičky, patičky a menu podle týmového know-how (skilly shoptet-*, claudebrain).
- [ ] Oblíbené: napojit funkci na připravené tlačítko v hlavičce (`setFavoritesCount`, událost `me:favorites-open`).
- [ ] Ověřit ikonu Účet s přihlášeným testovacím zákazníkem.
- [ ] Menu přes celou šířku okna? (teď po šířku obsahu)
- [ ] Test v Safari, Firefoxu a na dotykovém zařízení (bloky používají :has, mask, ::details-content, container queries).
- [ ] Drobečky na 404: mezera mezi domečkem a oddělovačem.
- [ ] Obsahové bloky vyzkoušet i v článku a popisu kategorie.

## Obsah a administrace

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

- 2026-12-10: struktura kategorií, 10 produktů, 6 článků, 8 stránek, kategorie Veškerý sortiment, hlavička, patička, menu (lokálně), písmo Exo 2, karusely na titulní straně, drobečky, knihovna obsahových bloků (content/), obsah titulní strany, FAQ, 404 (lokálně).
