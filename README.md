# BioForge

Vlastní frontend vrstva (TypeScript, SCSS, vanilla) nad Shoptet e-shopem na tarifu Free, šablona Classic 11. Živý e-shop: https://832694.myshoptet.com. Téma: doplňky stravy.

## Omezení tarifu Free a proč loader + jsDelivr

Vlastní kód lze vložit jen do slotů "HTML kódy" (záhlaví před `</head>`, zápatí před `</body>`), každý max 8192 znaků. Do slotu proto jde jen malý loader (`<link>` + `<script>`) a samotný build se hostuje přes jsDelivr z GitHub tagu (`dist/` je verzovaný v repu). Snippet vypíše `npm run loader`.

## Vývoj

```bash
nvm use            # Node 24 (.nvmrc), minimum 22
npm install
cp .env.example .env
npm run dev
```

Otevřít https://localhost:5173 a přijmout self-signed certifikát. Dev server je proxy živého e-shopu (`tools/shoptet-proxy.ts`): přepíše URL, odstraní produkční loader (značky `my-eshop:start/end`) a vloží `/src/dev.ts` s HMR stylů.

Skripty: `dev`, `build`, `preview`, `lint`, `lint:css`, `format`, `typecheck`, `test`, `test:e2e`, `loader`.

## Testy

- `npm test`: Vitest (jsdom), unit testy (router).
- `npm run test:e2e`: Playwright (chromium) proti dev serveru, který si sám spustí. Projekt `production` je přeskočený, dokud loader není ve slotu.
- E2E není v CI, protože vyžaduje proxy k živému e-shopu (síť, stav cizího systému, self-signed cert).

## Release

```bash
npm version patch   # nebo minor
git push --follow-tags
```

Lifecycle skript `version` provede build a `git add dist`, takže commit verze obsahuje `dist/` a vznikne tag `vX.Y.Z`. Pak `npm run loader` a výstup vložit do slotu(ů) v administraci. CI u tagů kontroluje, že `dist/` odpovídá buildu. V `.env` nastavte `GITHUB_USER`.

## Struktura

```
src/main.ts        bootstrap (window.myEshop, data-my-eshop, router)
src/dev.ts         vstup pro dev proxy
src/core/          router (typ stránky z tříd body), wrapper Shoptet událostí
src/pages/         moduly stránek: index, category, detail, cart
src/styles/        tokeny (placeholder, přijdou z Figmy) a main.scss
src/data/          products.json a typy
tools/             Vite plugin shoptet-proxy
tests/             unit (Vitest) a e2e (Playwright)
scripts/           loader.mjs
dist/              verzovaný build (my-eshop.js, my-eshop.css)
```
