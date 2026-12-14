---
name: BioForge
description: Doplňky stravy s klidem laboratoře a energií tréninku, postavené nad Shoptetem Classic 11.
colors:
    ink-forest: '#162420'
    pine-primary: '#1e4638'
    pine-deep: '#145c3c'
    leaf-fresh: '#1b8a5a'
    leaf-strong: '#1a7d52'
    leaf-hover: '#167a4f'
    leaf-glow: '#3dc488'
    ember-accent: '#f26419'
    ember-strong: '#b95a1e'
    moss-muted: '#5b7065'
    stone-line: '#e2dfd7'
    oat-surface: '#f4f2ed'
    mint-surface: '#ebf5f0'
    sage-card: '#eff4f1'
    sage-card-hover: '#e3ebe6'
    vegan-pill: '#d9eee2'
    field-border: '#7d8d85'
    error-red: '#b3261e'
    error-bg: '#fdf0ef'
    warning-bg: '#fdf3e7'
    footer-text: '#d8e4df'
    footer-muted: '#b8ccc3'
    white: '#ffffff'
typography:
    display:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '40px'
        fontWeight: 800
        lineHeight: 1.1
        letterSpacing: '-0.035em'
    headline:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '32px'
        fontWeight: 700
        lineHeight: 1.2
    title:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '28px'
        fontWeight: 700
        lineHeight: 1.25
    section:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '24px'
        fontWeight: 700
        lineHeight: 1.2
    section-sm:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '22px'
        fontWeight: 700
        lineHeight: 1.3
    subtitle:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '18px'
        fontWeight: 700
        lineHeight: 1.3
    price:
        fontFamily: 'Exo 2, sans-serif'
        fontSize: '20px'
        fontWeight: 700
        lineHeight: 1.2
    body:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '16px'
        fontWeight: 400
        lineHeight: 1.55
    body-strong:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '16px'
        fontWeight: 600
        lineHeight: 1.2
    control:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '15px'
        fontWeight: 600
        lineHeight: 1.3
    caption:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '14px'
        fontWeight: 400
        lineHeight: 1.4
    label:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '12px'
        fontWeight: 700
        lineHeight: 1.2
    overline:
        fontFamily: 'Source Sans 3, sans-serif'
        fontSize: '13px'
        fontWeight: 700
        lineHeight: 1.2
        letterSpacing: '0.06em'
rounded:
    hairline: '4px'
    control: '10px'
    toast: '12px'
    card-mobile: '14px'
    card: '16px'
    pill: '999px'
spacing:
    gap-4: '4px'
    gap-8: '8px'
    gap-12: '12px'
    gap-16: '16px'
    gap-24: '24px'
    gutter-mobile: '16px'
    gutter-tablet: '24px'
    gutter-desktop: '32px'
components:
    button-primary:
        backgroundColor: '{colors.leaf-strong}'
        textColor: '{colors.white}'
        typography: '{typography.body-strong}'
        rounded: '{rounded.pill}'
        padding: '10px 26px'
        height: '48px'
    button-primary-hover:
        backgroundColor: '{colors.pine-primary}'
        textColor: '{colors.white}'
    button-outline:
        backgroundColor: 'transparent'
        textColor: '{colors.pine-primary}'
        typography: '{typography.body-strong}'
        rounded: '{rounded.pill}'
        padding: '10px 26px'
        height: '48px'
    button-outline-hover:
        backgroundColor: '{colors.pine-primary}'
        textColor: '{colors.white}'
    button-light:
        backgroundColor: '{colors.white}'
        textColor: '{colors.pine-primary}'
        rounded: '{rounded.pill}'
        height: '48px'
    button-light-hover:
        backgroundColor: '{colors.mint-surface}'
    card-image:
        backgroundColor: '{colors.sage-card}'
        rounded: '{rounded.card}'
    card-image-hover:
        backgroundColor: '{colors.sage-card-hover}'
    card-cart-button:
        backgroundColor: '{colors.leaf-strong}'
        textColor: '{colors.white}'
        rounded: '{rounded.pill}'
        size: '44px'
    card-cart-button-hover:
        backgroundColor: '{colors.pine-primary}'
    flag-new:
        backgroundColor: '{colors.leaf-strong}'
        textColor: '{colors.white}'
        typography: '{typography.label}'
        rounded: '{rounded.hairline}'
        padding: '4px 10px'
    flag-tip:
        backgroundColor: '{colors.pine-primary}'
        textColor: '{colors.white}'
        typography: '{typography.label}'
        rounded: '{rounded.hairline}'
        padding: '4px 10px'
    flag-action:
        backgroundColor: '{colors.ember-strong}'
        textColor: '{colors.white}'
        typography: '{typography.label}'
        rounded: '{rounded.hairline}'
        padding: '4px 10px'
    flag-vegan:
        backgroundColor: '{colors.vegan-pill}'
        textColor: '{colors.pine-primary}'
        typography: '{typography.label}'
        rounded: '{rounded.hairline}'
        padding: '4px 10px'
    input:
        backgroundColor: '{colors.white}'
        textColor: '{colors.ink-forest}'
        rounded: '{rounded.control}'
        height: '48px'
    tile:
        backgroundColor: '{colors.white}'
        textColor: '{colors.ink-forest}'
        rounded: '{rounded.card}'
        padding: '24px'
    toast:
        backgroundColor: '{colors.pine-primary}'
        textColor: '{colors.white}'
        rounded: '{rounded.toast}'
        width: '380px'
---

# Design System: BioForge

## Overview

**Creative North Star: „Tréninková laboratoř“**

BioForge spojuje dva světy. Ze zahradní laboratoře si bere klid, přesnost a čistotu: zelená z loga, teplá ovesná plocha, čísla, dávky a ceny podané věcně jako štítky na vzorku. Z tréninkového deníku si bere energii a disciplínu: sebevědomé nadpisy Exo 2, výrazná lesní zelená, jasný rytmus mřížky a odezva při každé interakci (karta se zvedne, tlačítko ztmavne do primary). Výsledek působí odborně a živě zároveň. Má oslovit sportovce, který chce rychle nakoupit, i začátečníka, který potřebuje důvěru.

Hloubka vzniká z tónových vrstev, ne ze stínů: bílá, ovesná, mátová a šalvějová plocha a podpisový lesní gradient (jen patička a souhrn košíku, rozhodnutí 2026-12-14). Stín se objeví až při interakci nebo u plovoucích prvků. Systém vědomě odmítá tři světy. **Slevový bazar** (červené odpočty, blikající štítky, přeplněné akce), **ezo bio** (akvarelové lístky, ruční písma, kraftový papír) a **generickou šablonu** (výchozí Shoptet, ostré rámečky, šedé boxy bez charakteru).

Celý systém leží nad nativním DOM Shoptetu Classic 11. Barvy šablony se přepisují přes její proměnné `--colors-*` a vlastní hodnoty žijí jen v `src/styles/_tokens.scss` jako `--me-*`.

**Key Characteristics:**

- Lesní a listová zelená z loga nese značku, oranžová je jen jiskra.
- Měkká geometrie: pilulková tlačítka a štítky, dlaždice a karty se zaoblením 16 px.
- Ploché tónové vrstvy, stín jen při interakci a u plovoucích prvků.
- Exo 2 pro nadpisy, ceny a logo, Source Sans 3 pro veškerý text a ovládání.
- Přístupnost je zabudovaná v tokenech: každá kombinace barev má v komentáři změřený kontrast.

## Colors

Lesní paleta odvozená z loga, uzemněná teplými přírodními neutrály a doplněná jednou oranžovou jiskrou.

### Primary

- **Borová primary** (#1e4638): plochy s bílým textem (toast, stav hover tlačítek, štítek Tip), obrys fokusu, šipky karuselu, odkazy na světlých plochách. S bílou 10,4:1.
- **Hluboká borovice** (#145c3c): konec podpisového gradientu patičky a značky.
- **Lesní inkoust** (#162420): veškerý text, překryv modalů a scrim bannerů. Tmavá z loga.

### Secondary

- **Listová zelená** (#1b8a5a): barva loga. S bílou má jen 4,35:1, proto ji používej pro velký text, ohraničení, ikony a podtržení aktivního menu, nikdy jako podklad malého bílého textu.
- **Silná listová** (#1a7d52): podklad bílého textu a ikon (primární tlačítko, štítek Novinka, kruhové tlačítko košíku v kartě, vnitřní fokus polí). S bílou 5,1:1.
- **Listová hover** (#167a4f): hover stav listové zelené.
- **Světlušková zelená** (#3dc488): zelená loga na tmavém pozadí (logo v patičce, odkaz v toastu). Na borové 4,75:1.

### Tertiary

- **Žhavá oranžová** (#f26419): oranžová z loga, jen dekorace a grafika (vyplněné srdce Oblíbených, štítek slevy s tmavým textem 4,7:1). S bílou má 3,2:1, bílý text na ní nikdy.
- **Silná žhavá** (#b95a1e): podklad bílého textu u štítků Akce a Výprodej, obrys srdce, okraj varování.

### Neutral

- **Ovesná plocha** (#f4f2ed): teplá sekundární plocha (sekce `--surface`, informační hlášky, hover kroků množství).
- **Mátová plocha** (#ebf5f0): svěží plocha (sekce `--fresh`, světlé tlačítko, začátek jemného gradientu).
- **Šalvějová karta** (#eff4f1) a **šalvějová hover** (#e3ebe6): plocha pod obrázkem produktu v kartě.
- **Vegan pilulka** (#d9eee2): štítek Vegan s primary textem 8,6:1.
- **Mechová tlumená** (#5b7065): sekundární text a neaktivní tečky karuselu (na bílé 5,3:1).
- **Kamenná linka** (#e2dfd7): dekorativní ohraničení dlaždic a oddělovače.
- **Okraj pole** (#7d8d85): ohraničení formulářových polí a tečka „zavřeno“ (na bílé 3,4:1, WCAG 1.4.11).
- **Chybová červená** (#b3261e) na **chybovém podkladu** (#fdf0ef), **varovný podklad** (#fdf3e7).
- **Text patičky** (#d8e4df) a **tlumený text patičky** (#b8ccc3) na gradientu.

### Named Rules

**The Strong Twin Rule.** Bílý text nikdy nestojí na listové zelené (#1b8a5a) ani na žhavé oranžové (#f26419). Vždy dostane jejich silné dvojče: #1a7d52 nebo #b95a1e.

**The One Spark Rule.** Oranžová je jiskra, ne plocha. Smí na srdce Oblíbených, štítky Akce, Slevy a Výprodeje a na okraj varování, nikdy na tlačítka, nadpisy ani velké plochy. Patička a gradient značky jsou čistě zelené. Jedinou plošnou výjimkou je úzká horní lišta Doprava zdarma (`.site-msg.information`, žhavá oranžová s inkoustovým textem 5,1:1): jediný proužek oranžové na stránce, který ohlašuje nabídku.

**The Measured Pair Rule.** Každá nová barevná kombinace má v `_tokens.scss` komentář se změřeným kontrastem: text aspoň 4,5:1, grafika a ohraničení aspoň 3:1.

## Typography

**Display font:** Exo 2 (záloha sans-serif). Technická, mírně hranatá geometrie, která nese energii tréninku.
**Body font:** Source Sans 3 (záloha sans-serif). Klidný a čitelný humanistický grotesk pro texty, formuláře a ovládání.

Obě písma načítá Návrhář šablon Shoptetu. Kód je bere z `--template-headings-font` a `--template-font` přes `--me-font-heading` a `--me-font-body`, a proto nikde není `@font-face`. Velikosti jsou v px: `html` má v Classic 11 velikost 10 px, takže rem by vycházel o třetinu menší.

### Hierarchy

- **Display** (800, 40 px, řádkování 1,1, prostrkání -0,035em): textové logo v hlavičce a v patičce (34 px), na tabletu a mobilu 30 až 34 px.
- **Headline** (700, 32 až 34 px, řádkování 1,2): H1 detailu produktu, článku a výpisu blogu.
- **Title** (700, 26 až 30 px, řádkování 1,25): nadpis kategorie (30), košíku (28), sekce „Hodí se k“ (28), titulek banneru (22 až 28).
- **Price** (700, Exo 2): cena v kartě 20 px (mobil 18), na detailu 32 px (mobil 28), součet košíku 30 px.
- **Body** (400, 16 px, řádkování 1,55): texty obsahových bloků a popisů. Sloupec článku je max. 720 px, perex max. 70ch.
- **Body strong** (600, 16 px): tlačítka, množství, název produktu v kartě (16 px, mobil 15, vždy výška 2 řádků).
- **Section** (700, 24 px, řádkování 1,2) a **Section small** (700, 22 px, řádkování 1,3): nadpisy sekcí (Hodí se k, výsledky hledání, titulek modalu). **Subtitle** (700, 18 px, řádkování 1,3): podnadpis karty a boxu filtrů, cena v košíku.
- **Control** (600, 15 px, řádkování 1,3): text v ovládacích prvcích (položky menu, našeptávač, tlačítka v modalu). **Caption** (400, 14 px, řádkování 1,4): drobný a sekundární text (drobečky, popisky, poznámky).
- **Label** (700, 12 px): štítky produktů. Meta text karty má 13 px.
- **Overline** (700, 13 px, prostrkání 0,04 až 0,08em, verzálky): jen popisky skupin v našeptávači a v mega menu.

### Named Rules

**The Numbers Wear Exo Rule.** Ceny a čísla, která rozhodují o nákupu, se sázejí v Exo 2 tučně. Laboratorní štítek má být čitelný na první pohled.

**The No Shouting Rule.** Verzálky jen v drobných popiscích (overline). Shoptet píše verzálkami štítky a hlavičku košíku, a to se ruší (`text-transform: none`).

## Layout

- **Kontejner:** obsah max. 1 680 px, boční odsazení 16 px (mobil), 24 px (od 768 px) a 32 px (od 1 200 px). Prvky přes celou šířku zarovnávají obsah přes `--me-container-edge`.
- **Breakpointy:** sledují Bootstrap šablony: 768 px (tablet a mobilní hlavička) a 1 200 px (postranní panel kategorie široký 260 px). Pomocně 992 a 1 024 px.
- **Obsahové bloky jsou container queries:** rozložení dlaždic (4 nebo 3, pak 2, pak 1 sloupec) a výhod se řídí šířkou sloupce, ne okna.
- **Rytmus mezer:** px kroky 4, 8, 12, 16, 24 a sekce `clamp(24px, 5vw, 64px)` svisle. Mřížka karet má mezeru 20 × 36 px (mobil 12 × 28): svislá mezera je větší, aby karty dýchaly po řádcích.
- **Cílové plochy:** ovládací prvky mají aspoň 44 px (hlavička, karta, množství), formuláře a košík 48 px, ovládání detailu 52 px.
- **Rezervy výšky:** bloky vkládané JavaScriptem (Hodí se k, Proč u nás, lišta dopravy zdarma, Oblíbené) mají v tokenu rezervovanou výšku, aby se layout neposouval (CLS).

## Elevation & Depth

Systém je plochý s tónovým vrstvením. Vrstvy jdou od bílé přes ovesnou a mátovou plochu až po šalvějovou plochu karty. Nejvyšší vrstvou je podpisový gradient: tmavý `linear-gradient(135deg, #1e4638 0%, #145c3c 100%)` jen pro patičku a souhrn košíku. Hlavička kategorie, promo v mega menu, lišta dopravy a prázdné stavy jsou ploché plochy z tokenů (mixin `brand-flat`: mátová plocha s borovým textem, nebo primary s bílým textem). Stíny jsou tónované borovou nebo inkoustovou zelenou, nikdy neutrálně šedé.

### Shadow Vocabulary

- **card-hover** (`0 10px 24px rgb(30 70 56 / 14%)`): karta produktu po najetí, spolu se zvednutím o 3 px.
- **popup** (`0 8px 24px rgb(30 70 56 / 14%)`): rozbalovací panely hlavičky a našeptávač.
- **drawer** (`-8px 0 24px rgb(30 70 56 / 18%)`): mobilní menu vysunuté z boku.
- **sticky-cart** (`0 -4px 16px rgb(30 70 56 / 14%)`): plovoucí lišta košíku na detailu.
- **fav** (`0 2px 8px rgb(22 36 32 / 18%)`): kruh srdíčka nad obrázkem.
- **toast** (`0 8px 24px rgb(22 36 32 / 28%)`): toast a plovoucí hlášky.
- **modal** (`0 16px 48px rgb(22 36 32 / 28%)`): modaly colorboxu.

### Named Rules

**The Earned Shadow Rule.** Stín si prvek zaslouží jen tím, že se hýbe (hover karty) nebo plove nad obsahem (popup, drawer, toast, modal, lišta). Statická karta, dlaždice ani sekce stín nemá.

## Shapes

Měkká a přátelská geometrie bez ostrých rohů. Interaktivní akce mají tvar pilulky (999 px): tlačítka. Štítky stavu mají 4 px, řazení a stránkování 8 px, dopravci a platby v patičce jsou text, podkategorie bez vlastního obrázku jsou textové volby. Kruh mají ikonová tlačítka (košík v kartě 44 px, srdíčko 40 px, fotka podpory). Plochy obsahu se zaoblují podle velikosti: 16 px karty, dlaždice, sekce, modaly a hlavička kategorie (mobilní karta 14 px), 10 px pole, bannery a detailní panely, 12 px toast. Ohraničení je jemné (1 px kamenná linka) u dekorativních prvků, plné (1 px #7d8d85) u polí, kde nese funkci. Obrázky produktů leží s 10% odsazením na čtvercové šalvějové ploše (`object-fit: contain`).

## Components

### Buttons

Sebevědomé pilulky, které při interakci ztmavnou do borové.

- **Tvar:** pilulka, min. výška 48 px, odsazení 10 × 26 px, ohraničení 2 px (průhledné u plných), Source Sans 3 600 16 px, mezera ikony 8 px.
- **Primary:** silná listová (#1a7d52) s bílým textem, hover a fokus borová primary.
- **Outline:** průhledné s borovým ohraničením a textem, hover vyplní borovou s bílým textem.
- **Light:** jen na tmavém pozadí: bílé s borovým textem, hover mátová, fokus bílý obrys.
- **Fokus:** obrys 3 px borová primary s odsazením 2 px (`--me-focus-outline`, `--me-focus-offset`), na tmavém podkladu bílý. Přechody 0,2 s, při `prefers-reduced-motion` vypnuté.

### Product Card (signature)

Měkká dlaždice bez rámečku (rozhodnutí 2026-12-11), celá klikací.

- Obrázek na čtvercové šalvějové ploše se zaoblením 16 px. Po najetí plocha ztmavne (#e3ebe6), karta se zvedne o 3 px se stínem card-hover a obrázek se zvětší na 1,04 (0,25 s ease-out).
- Štítky s ostrým zaoblením 4 px vlevo nahoře, srdíčko v kruhu vpravo nahoře (odsazení 12 px, mobil 8 px). Bez fotky karta ukáže typografický štítek vzorku (`me-sample`): název, balení z názvu a jedna hodnota ze štítku nebo cena za 100 g; bez JS tlumené logo.
- Název má vždy výšku 2 řádků. Pod ním je cena vlevo (Exo 2, 20 px) a vpravo kruhové tlačítko 44 px: košík (silná listová, hover borová), u variant šipka na detail (mátová s borovou ikonou).

### Flags (chips)

Malé štítky (zaoblení 4 px, 12 px, 700, odsazení 4 × 10 px, bez verzálek). Novinka je silná listová, Tip borová, Akce a Výprodej silná žhavá, vše s bílým textem. Vegan má vegan pilulku s borovým textem, sleva jasnou oranžovou s inkoustovým textem.

### Inputs

Bílé pole, výška 48 px, zaoblení 10 px, ohraničení 1 px #7d8d85. Fokus změní ohraničení na silnou listovou a přidá k němu linku 1 px (`0 0 0 1px`), takže vznikne plná linka 2 px s kontrastem 5,1:1. Chyba je #b3261e s prstencem `rgb(179 38 30 / 25%)`. Množství je rám s kroky mínus a plus po 44 px a hover v ovesné ploše.

### Navigation

Pruh menu vysoký 52 px, odkazy s odsazením 22 px. Aktivní a hover stav ukazuje podtržení 3 px v listové zelené se zaoblením 2 px nahoře. Mega menu má promo na plné barvě primary (bez gradientu), bez nadpisu nad skupinou podkategorií. Na mobilu je menu vysunutý drawer s řádky 48 px. Escape zavře podmenu.

### Tiles (content blocks)

Bílá dlaždice s kamennou linkou 1 px, zaoblení 16 px, odsazení 24 px, nahoře ikona `me-glyph` (CSS maska). Odkaz je v nadpisu a roztahuje se přes celou dlaždici, protože TinyMCE smaže odkaz kolem blokových značek. Hover změní barvu ohraničení.

### Toast and messages

Borová karta (12 px, šířka 380 px, stín toast) s bílým textem a odkazem ve světluškové zelené. Plovoucí nad cookie lištou. Nativní hlášky Shoptetu jsou přestylované na stejnou plovoucí kartu (informace v ovesné, varování ve varovném podkladu s okrajem silné žhavé).

### Brand Gradient Surfaces (signature)

Patička a souhrn košíku používají tmavý gradient s bílým textem (8,0:1 a víc), tlumeným textem #b8ccc3 (4,75:1) a zvýrazněním ve světluškové zelené. Všude jinde je plocha plochá (mátová `surface-fresh` s borovým textem, nebo primary s bílým).

## Do's and Don'ts

### Do:

- **Do** brát každou barvu, mezeru a písmo z tokenů `--me-*` v `src/styles/_tokens.scss` a hex psát jen tam.
- **Do** dávat bílému textu silná dvojčata: #1a7d52 místo #1b8a5a a #b95a1e místo #f26419.
- **Do** ke každé nové barevné dvojici zapsat změřený kontrast (text 4,5:1, grafika 3:1).
- **Do** stavět hloubku z ploch (#f4f2ed, #ebf5f0, #eff4f1, gradient značky jen v patičce a souhrnu košíku), stín jen u hover a plovoucích prvků.
- **Do** držet interaktivní prvky jako pilulky nebo kruhy s cílovou plochou aspoň 44 px.
- **Do** sázet ceny v Exo 2 tučně a velikosti psát v px (rem je v Classicu 10 px).
- **Do** rezervovat výšku bloků vkládaných JavaScriptem tokenem, aby nevznikal posun layoutu.
- **Do** vypínat přechody a zvětšení při `prefers-reduced-motion`.
- **Do** značit fokus plným obrysem `--me-focus-outline` (3 px primary, odsazení 2 px). Průhledné halo nikdy není jediným indikátorem.

### Don't:

- **Don't** dělat slevový bazar: žádné červené odpočty, blikající štítky ani přeplněné akční plochy. Oranžová zůstává jiskra.
- **Don't** sklouznout do ezo bio: žádné akvarelové lístky, ruční písma, kraftový papír ani mystické motivy.
- **Don't** nechat prosvítat generickou šablonu: žádné ostré rohy, šedé boxy, výchozí verzálky ani neutrálně šedé stíny.
- **Don't** dávat oranžovou do gradientu patičky a značky. Je čistě zelený (rozhodnutí 2026-12-10).
- **Don't** používat gradient na textu. Gradient patří plochám. Jedinou výjimkou je dekorativní číslo 404 (`.me-404__code`, `aria-hidden`, Exo 2 800, 88 až 160 px, primary do listové zelené).
- **Don't** přidávat `@font-face` ani jiná písma než Exo 2 a Source Sans 3 z Návrháře šablon.
- **Don't** používat `!important`, kromě přepisu inline barev štítků Shoptetu (s komentářem).
- **Don't** obalovat blokové značky odkazem v obsahových blocích a nezaměňovat `me-glyph` (CSS maska) s `me-icon` (inline SVG).
