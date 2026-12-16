// node tools/product-images/labels.mjs [slug...]  -> etikety PNG (výstup do OUT/etikety), podle products.json a šablony na typ obalu
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import { ROOT, OUT_DIR as OUT, WORK } from './paths.mjs';
const data = JSON.parse(fs.readFileSync(ROOT + '/products.json', 'utf8'));
const SIZE = { jar: [3225, 2978], bottle: [2000, 1872], sachet: [2013, 838] };
const CSS = `@import url('https://fonts.googleapis.com/css2?family=Exo+2:wght@600;700;800&family=Source+Sans+3:wght@400;600;700&display=swap');
:root{--ink:#162420;--pine:#1e4638;--leaf:#1b8a5a;--glow:#3dc488;--ember:#f26419;--muted:#5b7065;--fm:#b8ccc3}
*{box-sizing:border-box;margin:0;padding:0}html,body{background:transparent}
.h{font-family:'Exo 2',sans-serif}.t{font-family:'Source Sans 3',sans-serif}.abs{position:absolute}.nw{white-space:nowrap}
ns{display:inline-block;width:.26em}
.dia{display:inline-block;flex:none;background:var(--ember);transform:rotate(45deg)}`;
const FIT = `<script>
document.fonts.ready.then(()=>{
 document.querySelectorAll('[data-fit]').forEach(e=>{const max=+e.dataset.fit;let s=parseFloat(getComputedStyle(e).fontSize);while(e.scrollWidth>max&&s>20){s-=4;e.style.fontSize=s+'px';}});
 document.querySelectorAll('[data-fitrow]').forEach(r=>{const max=+r.dataset.fitrow;let s=parseFloat(getComputedStyle(r.querySelector('.v')).fontSize);const vs=[...r.querySelectorAll('.v')];while(r.scrollWidth>max&&s>40){s-=4;vs.forEach(v=>v.style.fontSize=s+'px');}});
 document.body.dataset.ready='1';});
</script>`;
const sp = (s) => s.replace(/(\d) (\d{3})/g, '$1<ns></ns>$2').replace(/ /g, '&nbsp;');
const jar = (p) => `<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>${CSS}
body{width:3225px;height:2978px;position:relative;overflow:hidden;color:var(--ink)}
.paper{position:absolute;inset:0;background:#fff}.band{position:absolute;left:0;right:0;top:1745px;height:865px;background:var(--pine)}
.top{position:absolute;left:830px;top:300px;width:1590px;height:1400px;display:flex;flex-direction:column;justify-content:center;gap:60px;align-items:flex-start}
.logo{width:620px;display:block}.acc{width:190px;height:16px;background:var(--ember);border-radius:2px}
.eb{font-size:96px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-top:-20px}
.ti{font-size:410px;font-weight:800;letter-spacing:-.035em;line-height:1;color:var(--ink);white-space:nowrap;margin-left:-10px;margin-top:-30px}
.l1{font-size:128px;font-weight:600;line-height:1.1;color:var(--pine);white-space:nowrap;margin-top:-20px}
.l2{font-size:96px;font-weight:400;color:var(--muted);white-space:nowrap;margin-top:-30px}
.bd{position:absolute;left:830px;top:1745px;width:1590px;height:865px;display:flex;justify-content:space-between;align-items:center}
.bd .c{display:flex;flex-direction:column;gap:30px;white-space:nowrap}.bd .c:last-child{text-align:right}
.k{font-size:92px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--fm)}
.v{font-size:190px;font-weight:800;letter-spacing:-.03em;line-height:1;color:#fff}
.ring{position:absolute;left:0;right:0;top:2610px;height:368px;background:#fff;display:flex;align-items:flex-start;justify-content:space-between;padding:56px 40px 0;font-size:88px;letter-spacing:.05em;white-space:nowrap}
.ring b{font-weight:800;color:var(--ink)}.ring span{font-weight:600;color:var(--muted)}.ring .dia{width:24px;height:24px;margin-top:38px}
</style></head><body><div class="paper"></div><div class="band"></div>
<div class="top"><img class="logo" src="${ROOT}/logo.svg"><div class="acc"></div>
<div class="h eb">${p.eyebrow}</div><div class="h ti" data-fit="1600">${sp(p.title)}</div>
<div class="t l1">${sp(p.line1)}</div><div class="t l2">${sp(p.line2)}</div></div>
<div class="bd" data-fitrow="1590">${p.band.map(([k, v]) => `<div class="c"><div class="t k">${k}</div><div class="h v">${sp(v)}</div></div>`).join('')}</div>
<div class="ring h">${[0, 1].map(() => p.ring.map((r, i) => (i == 0 ? `<b>${r.toUpperCase()}</b>` : `<span>${sp(r.toUpperCase())}</span>`)).join('<i class="dia"></i>')).join('<i class="dia"></i>')}</div>
${FIT}</body></html>`;
const bottle = (p) => `<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>${CSS}
body{width:2000px;height:1872px;position:relative;overflow:hidden;color:var(--ink)}
.band{position:absolute;left:0;top:384px;width:2000px;height:1248px;background:#fff}
.in{position:absolute;left:300px;top:384px;width:1400px;height:1248px;display:flex;flex-direction:column;justify-content:center;gap:34px;align-items:flex-start}
.logo{width:440px;display:block}.tag{font-size:50px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--muted);margin-top:-8px}
.ti{font-size:230px;font-weight:800;letter-spacing:-.03em;line-height:.98;color:var(--ink);white-space:nowrap;margin-left:-8px}
.chip{margin-top:22px;height:124px;padding:0 48px;background:var(--pine);color:#fff;font-size:84px;font-weight:700;display:flex;align-items:center;border-radius:6px;white-space:nowrap}
.li{font-size:70px;font-weight:600;color:var(--ink);white-space:nowrap;display:flex;align-items:center;gap:26px}
.li .dia{width:22px;height:22px;margin-right:6px}
.bl{display:flex;flex-direction:column;gap:14px;margin-top:6px}
</style></head><body><div class="band"></div>
<div class="in"><img class="logo" src="${ROOT}/logo.svg"><div class="t tag">${p.tag}</div>
<div class="h ti" data-fit="1400">${p.title}</div><div class="h chip">${sp(p.chip)}</div>
<div class="bl">${p.bullets.map((b) => `<div class="t li" data-fit="1380"><i class="dia"></i>${b}</div>`).join('')}</div></div>
${FIT}</body></html>`;
const sachet = (p) => `<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>${CSS}
body{width:2013px;height:838px;position:relative;overflow:hidden;background:var(--pine);color:#fff}
.in{position:absolute;left:300px;top:110px;width:1400px;height:540px;display:flex;flex-direction:column;justify-content:center;gap:14px;align-items:flex-start}
.logo{width:280px;display:block}
.ti{font-size:200px;font-weight:800;letter-spacing:-.035em;line-height:.95;color:#fff;white-space:nowrap;margin-left:-8px}
.sub{font-size:56px;font-weight:600;color:#fff;letter-spacing:.02em;white-space:nowrap}
.row{display:flex;gap:28px;align-items:center;margin-top:10px}
.pill{height:72px;padding:0 28px;border-radius:6px;display:flex;align-items:center;font-size:46px;font-weight:700;white-space:nowrap}
.p1{background:#fff;color:var(--pine)}.p2{border:3px solid var(--fm);color:#fff;font-weight:600}
.fact{font-size:50px;font-weight:600;color:#fff;white-space:nowrap}
</style></head><body><div class="in"><img class="logo" src="${ROOT}/logo-light.svg"><div class="h ti" data-fit="1400">${p.title}</div><div class="t sub">${p.sub}</div>
<div class="t fact">${sp(p.fact)}</div><div class="row"><div class="h pill p1">${sp(p.weight)}</div><div class="h pill p2">${sp(p.flavor)}</div></div>
</div>${FIT}</body></html>`;
const jarBack = (p) => `<!doctype html><html lang="cs"><head><meta charset="utf-8"><style>${CSS}
body{width:3225px;height:2978px;position:relative;overflow:hidden;color:var(--ink)}
.paper{position:absolute;inset:0;background:#fff}.band{position:absolute;left:0;right:0;top:1560px;height:1050px;background:var(--pine)}
.col{position:absolute;left:830px;width:1590px}
.top{top:250px;height:1250px;display:flex;flex-direction:column;gap:34px}
.hd{display:flex;align-items:center;justify-content:space-between}.logo{width:440px;display:block}
.nm{text-align:right;font-size:64px;font-weight:700;color:var(--muted);line-height:1.15;white-space:nowrap}
.kick{font-size:56px;font-weight:700;letter-spacing:.16em;text-transform:uppercase;color:var(--muted)}
.acc{width:150px;height:14px;background:var(--ember);border-radius:2px;margin-top:6px}
.txt{font-size:70px;font-weight:400;line-height:1.2;color:var(--ink)}.txt b{font-weight:700}
.tb{width:100%;border-collapse:collapse;font-size:68px;color:var(--ink)}
.tb caption{text-align:left;font-size:62px;font-weight:600;color:var(--pine);padding-bottom:10px}
.tb td{padding:12px 0;border-top:4px solid var(--fm)}.tb tr:last-child td{border-bottom:4px solid var(--fm)}
.tb td+td{text-align:right;font-weight:700;white-space:nowrap}.tb tr.s td:first-child{padding-left:56px;color:var(--muted)}.tb tr.s td{font-weight:400}
.low{top:1640px;height:900px;display:flex;flex-direction:column;gap:26px;color:#fff}
.low .kick{color:var(--fm)}.low .txt{color:#fff;font-size:66px}
.big{font-size:130px;font-weight:800;letter-spacing:-.02em;line-height:1;color:#fff;white-space:nowrap;margin-top:6px}
.sep{height:4px;background:var(--leaf);margin:26px 0 8px}
.ring{position:absolute;left:0;right:0;top:2610px;height:368px;background:#fff;display:flex;align-items:flex-start;justify-content:space-between;padding:56px 40px 0;font-size:88px;letter-spacing:.05em;white-space:nowrap}
.ring b{font-weight:800;color:var(--ink)}.ring span{font-weight:600;color:var(--muted)}.ring .dia{width:24px;height:24px;margin-top:38px}
</style></head><body><div class="paper"></div><div class="band"></div>
<div class="col top"><div class="hd"><img class="logo" src="${ROOT}/logo.svg"><div class="h nm">${sp(p.title)}<br>${sp(p.sub)}</div></div>
<div class="acc"></div>
<div class="t kick">Složení</div><div class="t txt">${p.composition}</div>
<table class="t tb"><caption>${sp(p.serving)}</caption>${p.rows.map(([k, v, s]) => `<tr${s ? ' class="s"' : ''}><td>${k}</td><td>${sp(v)}</td></tr>`).join('')}</table></div>
<div class="col low"><div class="t kick">Dávkování</div><div class="t txt">${p.dosage}</div><div class="h big">${sp(p.dosageBig)}</div>
<div class="sep"></div><div class="t kick">Tvrzení EU a upozornění</div><div class="t txt">${p.claim}</div><div class="t txt"><b>${p.warn}</b></div></div>
<div class="ring h">${[0, 1].map(() => p.ring.map((r, i) => (i == 0 ? `<b>${r.toUpperCase()}</b>` : `<span>${sp(r.toUpperCase())}</span>`)).join('<i class="dia"></i>')).join('<i class="dia"></i>')}</div>
${FIT}</body></html>`;
const T = { jar, bottle, sachet, 'jar-back': jarBack };
const want = process.argv.slice(2);
fs.mkdirSync(OUT + '/etikety', { recursive: true });
fs.mkdirSync(WORK + '/html', { recursive: true });
const b = await chromium.launch();
for (const p of [...data.products, ...(data.backs ?? [])]) {
	if (want.length ? !want.includes(p.slug) : p.template) continue;
	const [w, h] = SIZE[p.pack];
	const f = WORK + `/html/${p.slug}.html`;
	fs.writeFileSync(f, T[p.template ?? p.pack](p));
	const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
	await pg.goto('file://' + f);
	await pg.waitForSelector('body[data-ready]', { timeout: 30000 });
	await pg.waitForTimeout(300);
	await pg.screenshot({ path: `${OUT}/etikety/${p.slug}.png`, omitBackground: true });
	await pg.close();
	console.log('label', p.slug, w + 'x' + h);
}
await b.close();
