# BioForge (my_eshop): instrukce pro Claude

Vlastní frontend vrstva (TypeScript, SCSS, vanilla, Embla) nad Shoptet e-shopem, tarif Free, šablona Classic 11, téma doplňky stravy. Živě: https://832694.myshoptet.com. Repo: GitHub Despeerado/BioForge (loader z jsDelivr, na živém e-shopu je zatím v0.1.0). DOM šablony a platformní pasti: `docs/shoptet-dom.md`. Mapa e-shopu a admin: `docs/shop-map.md` (lokální, neverzováno). Rozhodnutí: `docs/decisions.md`. Otevřené úkoly: `TODO.md` (lokální, neverzováno). Bloky pro admin: `content/README.md`. Odpovídej česky, bez em dash.

## Příkazy

- `npm run dev`: Vite na https://localhost:5173 (self-signed), proxy živého e-shopu (`tools/shoptet-proxy.ts`), HMR stylů. Proxy odstraní produkční loader (match podle jsDelivr URL, ne podle komentářů, ty Shoptet maže) a vloží `/src/dev.ts`. Do Ajax odpovědí (JSON jde jako text/html) snippet nevkládá.
- `npm test` (Vitest, jsdom, `tests/unit`), `npm run test:e2e` (Playwright, dev server si spustí, `production` projekt přeskočený), `npm run lint`, `npm run lint:css`, `npm run typecheck`, `npm run build` (tsc + vite lib IIFE do `dist/my-eshop.{js,css}`), `npm run format`.
- Release (JEN na pokyn uživatele): `npm version patch|minor` (build + `git add dist`, tag), `git push --follow-tags`, `npm run loader` vypíše snippet pro HTML sloty v adminu. `.env`: `GITHUB_USER`, `GITHUB_REPO`, `SHOP_URL`.
- CI: lint, lint:css, typecheck, test, build; u tagů `git diff --exit-code dist`. Pre-commit: lint-staged.

## Architektura

- `src/main.ts`: `window.myEshop`, `html[data-my-eshop]`, pak globální komponenty (`initHeaderActions`, `initMainMenu`, `initSiteFooter`) a `initRouter()`.
- `src/core/router.ts`: typ stránky z tříd body: `in-404` notfound, `type-index` index, `type-category` category, `type-detail` detail, `ordering-process` cart; ostatní (`type-page`, `type-post`, `type-posts-listing`, `type-search`) = `unknown`, nic se nespustí. Moduly `src/pages/*` se načítají lazy (`init()`); category, detail, cart jsou prázdné stuby.
- `src/core/shoptet.ts`: `onShoptet(událost, handler)` (Shoptet události jsou CustomEventy na document) a `initOnce(el, fn)` (guard `data-my-eshop-init`).
- Komponenty (`src/components`, vždy čisté exportované funkce + `initX`, idempotentní):
    - `header-actions`: Oblíbené (zatím bez funkce, události `me:favorites-count` a `me:favorites-open`), Účet, Košík; nativní prvky Shoptetu dostanou jen ikony a popisky. Guard `data-me-actions`.
    - `main-menu`: Escape zavře podmenu (`data-me-closed`), guard `data-me-menu`. Rozložení menu řeší CSS.
    - `site-footer`: staví patičku z nativních odkazů `.custom-footer__articles` (podle slugu) a menu, kontakty z `src/data/contact.ts`; mobil akordeon. Guard `.me-footer`.
    - `banner-carousel`: vypne Bootstrap karusel `#carousel`, přestaví na Embla; guard `data-me-carousel`.
    - `product-carousel`: z `#products-N` (`productGroup_N`) udělá Embla karusel, karty nemění.
    - `carousel-controls`: sdílené šipky a tečky.
    - `not-found`: doplní `.empty-content-404` (text, hledání, dlaždice kategorií, kontakt); guard `data-me-ready`.
- Styly: `src/styles/main.scss` (`@use`), `_tokens.scss` (jediné místo pro hex), `base/`, `layout/`, `components/`, `pages/`. `content-blocks` jsou styly obsahových bloků do WYSIWYG (`content/`).
- Třídy a atributy vlastního kódu mají prefix `me-` / `data-me-`. `me-glyph` = prázdný span s CSS maskou (v obsahových blocích v adminu), `me-icon` = inline SVG ikony hlavičky a patičky. Obojí se nezaměňuje.

## Konvence

- Vše přes tokeny `--me-*`; barvy, mezery, písma jen z `_tokens.scss`. Písma bere z `--template-font` a `--template-headings-font` (návrhář šablon: Exo 2 nadpisy, Source Sans 3 text), proto nikde `@font-face`.
- Škály v `_tokens.scss`: mezery `--me-space-N`, písmo `--me-fs-N`, výška řádku `--me-lh-N` (N v px, u lh hodnota krát 100: `--me-lh-130` = 1.3). Hodnota mimo škálu zůstává literálem. Rozměry (width, height) se tokenizují zvlášť.
- Rozměry v rem, 1rem = 10 px (`html { font-size: 62.5% }`). V px jen rámečky, obrysy, stíny, media a container queries a SVG v data URI.
- Žádné `!important` (výjimka jen pro přepis Shoptetího `!important`, s komentářem). Přepis šablony vyhrává specificitou: selektory začínají `#header`, `#navigation` apod. Mobilní pravidla Classicu jsou v `:where()`.
- Breakpointy jen přes `@use '../base/breakpoints' as bp;` a `bp.up(md)`, `bp.down(md)`, `bp.between(md, xl)`. Mapa v `base/_breakpoints.scss` odpovídá šabloně Classic (480, 768, 992, 1200, 1440, okrajově 576, 1024, 1400), vlastní je jen `xxs` 360. Jednorázová hodnota mimo škálu = pojmenovaná proměnná v souboru. Šířkové `@media` jinde zakazuje stylelint. `down` dává `max-width: X - 0,02px` (build by `<` přepsal na `not (min-width)`).
- Bloky jsou container queries (`@container`), rozložení závisí na šířce sloupce. V buildu se `@container` řadí za `@media`, na pořadí pozor.
- Stylelint vyžaduje BEM názvy tříd (`block__element--modifier`). Odsazení tabulátorem, Prettier.
- Odkaz nikdy neobaluje blokové značky (TinyMCE je smaže); dlaždice mají odkaz v nadpisu.
- Z Classicu nepřepisuj handler `.toggle-window`: bere jen HTMLElement target, SVG uvnitř má `pointer-events: none`.
- Komponenta musí fungovat bez JS (nativní DOM zůstává) a být idempotentní (Shoptet po Ajaxu pouští události znovu).
- Každá nová komponenta má unit test v `tests/unit/`.

## Omezení tarifu Free

Max 10 produktů, bez parametrických filtrů, souvisejících produktů a skladových zásob, HTML sloty (záhlaví před `</head>`, zápatí před `</body>`) max 8192 znaků, proto jen loader a build z jsDelivr. Text 404 nemá editor v adminu. Vlastní štítky jsou jen 3 sloty. Bez nativních oblíbených (vlastní modul, stránka /oblibene/). Platby převodem a dobírkou (karta, PayPal a QR vyžadují smlouvu nebo placený doplněk), dopravy jen ruční nebo Shoptet Balíky bez API, osobní odběr skrytý (nemáme adresu). Detail v `docs/shop-map.md`.

## Pravidla obsahu

- Zdravotní tvrzení jen ve schváleném znění EU (nařízení 432/2012 a navazující), žádné vlastní sliby léčby. Doplněk stravy nenahrazuje pestrou stravu, upozornění zůstává v popisech.
- Žádné falešné slevy ani vymyšlené původní ceny. Štítek Výprodej a sleva u Arašídového másla jsou demo.
- Kontakty (telefon 123 456 789, info@bioforge.cz, sociální sítě) jsou DEMO v `src/data/contact.ts`; nahradit před ostrým provozem. Bez newsletteru a hodnocení, dokud nejsou reálná data.

## Admin a prohlížeč

- Admin práci dělej přes Claude in Chrome, jen pro 832694.myshoptet.com. Hook `block-admin-browser.sh` vyžaduje před `javascript_tool` nebo `computer` nejdřív `navigate` s plnou URL (odemkne záložku). Mapa adminu: `docs/shop-map.md`.
- Prohlížení webu, kontrola nasazení a admin kroky deleguj jako celek na Sonnet subagenta se zadáním, co vrátí. Opus čte souhrn.
- Přihlášení do adminu dělá jen uživatel (`login.mjs --admin`), heslo se nikam neukládá.

## Workflow

- Commit, push, release a `npm version` jen na výslovný pokyn uživatele. Commit message `type: description`, bez odkazů na Claude.
- Před změnou přečti `docs/decisions.md` (např. patička jen zelené, bez oranžové).
- Studna know-how (čti, nekopíruj klientské projekty): skilly `~/.claude/skills/shoptet-{scss-conventions,platform-quirks,dom-data-sources,js-conventions,dev-workflow,e2e-testing}`, `~/Documents/claudebrain/04 Resources` (jen čtení). Do claudebrain a ~/.claude nezapisuj.
- Obrázky pro ruční upload ukládej do `~/Desktop/BioForge`.
- Reporty sweepu jsou v `tests/reports/` (složka `tests/` je v tomto repu verzovaná, reporty tedy neverzovat).
