// Builds the printable field kit: node docs/field-kit/build.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const page = fs.readFileSync(path.join(__dirname, '../../src/app/page.tsx'), 'utf8');
const block = page.slice(page.indexOf('const data'), page.indexOf('const hubs'));
const data = eval(block.replace(/const data[^=]*=/, '').trim().replace(/;\s*$/, ''));
const missing = data.filter(b => !b.phone);
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const line = (label, hint = '', cls = '') => `<div class="f ${cls}"><b>${label}</b>${hint ? `<i>${hint}</i>` : ''}<u></u></div>`;
const boxes = items => items.map(x => `<span class="c"><s></s>${x}</span>`).join('');
const section = (n, title, body) => `<section><h2><em>${n}</em>${title}</h2>${body}</section>`;
const head = (title, right) => `<header><div><strong>ChengetAi <span>Market</span></strong><small>${title}</small></div><div class="ref">${right}</div></header>`;

const form = `<article>${head('Business details form', '<div>Form no. <u></u></div><div>Date <u></u></div>')}
${section(1, 'The business', `
<div class="opts">${boxes(['New business', 'Already on ChengetAi Market', 'Closed or moved'])}</div>
<div class="g2">${line('Trading name', 'as on the sign')}${line('What it sells or does')}</div>
<div class="opts"><b>Category</b>${boxes(['Groceries & retail', 'Markets & produce', 'Health & wellness', 'Agriculture', 'Hardware & building', 'Food & drink', 'Shopping centres', 'Services', 'Arts & crafts', 'Tourism & accommodation', 'Education & community', 'Other'])}</div>`)}
${section(2, 'Contact', `
<div class="g2">${line('Business phone', '+263')}${line('WhatsApp', '+263')}</div>
<div class="opts">${boxes(['WhatsApp is the same number', 'I rang it and it works', 'WhatsApp message delivered'])}</div>`)}
${section(3, 'Location', `
<div class="opts"><b>Area</b>${boxes(['Showground', 'Mungate', 'Mverechena', 'Other Domboshava'])}</div>
<div class="g2">${line('Shop or stand, centre, road')}${line('Nearest landmark')}</div>
<div class="g2">${line('Latitude', 'e.g. -17.xxxxx')}${line('Longitude', 'e.g. 31.xxxxx')}</div>
<p>Stand at the entrance to take the pin. Leave it blank if you are not there; never guess.</p>`)}
${section(4, 'Opening hours', `
<table><tr><th></th><th>Mon–Fri</th><th>Saturday</th><th>Sunday</th><th>Public holidays</th></tr><tr><td>Opens</td><td></td><td></td><td></td><td></td></tr><tr><td>Closes</td><td></td><td></td><td></td><td></td></tr></table>`)}
${section(5, 'Services and offers', `
<div class="opts"><b>Customers can</b>${boxes(['Collect', 'Get delivery', 'Order on WhatsApp'])}</div>
<div class="opts"><b>Pay with</b>${boxes(['USD cash', 'ZiG', 'EcoCash', 'Bank card', 'Other'])}</div>
${line('Current deal, if any', 'item, price, end date')}`)}
${section(6, 'Permission', `
<p class="consent">I agree that ChengetAi Market may publish the business details ticked below. I can ask for them to be corrected or removed at any time on WhatsApp: <b>+263 78 445 7922</b>.</p>
<div class="opts">${boxes(['Name, category and hours', 'Phone and WhatsApp', 'Location pin', 'Shop photo', 'Current deal'])}</div>
<div class="g3">${line('Name')}${line('Role', 'owner, manager, staff')}${line('Signature')}</div>`)}
<section class="office"><h2>Office use</h2><div class="g3">${line('Collected by')}${line('Entered on site by')}${line('Date entered')}</div></section>
</article>`;

const hubs = ['Showground', 'Mungate', 'Mverechena', 'Other Domboshava'];
const rows = hubs.map(h => { const list = missing.filter(b => b.hub === h);
  return `<tbody><tr class="hub"><td colspan="5">${h} (${list.length})</td></tr>${list.map(b => `<tr><td class="tick"><s></s></td><td><b>${esc(b.name)}</b></td><td>${esc(b.detail)}</td><td></td><td></td></tr>`).join('')}</tbody>`; }).join('');
const checklist = `<div class="list">${head('Visit checklist', `<div>${missing.length} listings without a phone number</div>`)}
<p>Tick each visit and write the form number. In Notes, record closed, moved, wrong name or refused.</p>
<table class="visits"><thead><tr><th></th><th>Listing</th><th>What we have now</th><th>Form no.</th><th>Notes</th></tr></thead>${rows}</table></div>`;

const css = `@page{size:A4;margin:11mm 12mm}*{box-sizing:border-box}body{margin:0;font:9.5pt/1.35 "Liberation Sans",Arial,sans-serif;color:#1c2a22}
article{height:274mm;display:flex;flex-direction:column;justify-content:space-between;break-after:page}
header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2pt solid #153d2b;padding-bottom:6pt}header strong{font-size:17pt;color:#153d2b}header strong span{color:#55705f}header small{display:block;font-size:11pt;margin-top:1pt}
.ref{font-size:9.5pt;display:grid;gap:7pt;text-align:right}.ref u{display:inline-block;width:36mm;border-bottom:.7pt solid #444;text-decoration:none}
h2{font-size:11pt;margin:0 0 5pt;color:#153d2b}h2 em{font-style:normal;display:inline-block;width:14pt}
.g2,.g3{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}.g3{grid-template-columns:repeat(3,1fr);gap:0 6mm}
.f{padding-bottom:5pt}.f b{font-size:9pt}.f i{font-style:normal;color:#5c6b62;font-size:8.5pt;margin-left:5pt}.f u{display:block;height:19pt;border-bottom:.7pt solid #444;text-decoration:none}
.opts{display:flex;flex-wrap:wrap;gap:4pt 11pt;margin:0 0 6pt}.opts>b{font-size:9pt}.c{white-space:nowrap}s{display:inline-block;width:10pt;height:10pt;border:.9pt solid #333;margin-right:4pt;vertical-align:-1.5pt;text-decoration:none}
p{margin:0 0 5pt;color:#45544b}.consent{color:#1c2a22}table{border-collapse:collapse;width:100%}th,td{border:.6pt solid #8a968e;padding:3pt 5pt;text-align:left;font-size:9pt}section td{height:19pt}section td:first-child{width:18mm}
.office{border-top:.8pt dashed #8a968e;padding-top:5pt}.office h2{font-size:9.5pt}
.list p{margin:7pt 0}.visits{table-layout:fixed}.visits th:nth-child(1){width:8mm}.visits th:nth-child(2){width:54mm}.visits th:nth-child(4){width:18mm}.visits th:nth-child(5){width:42mm}.visits tr{break-inside:avoid}.visits td{height:19pt;font-size:8.5pt}.tick s{margin:0}.hub{break-after:avoid}.hub td{background:#e8efe7;font-weight:bold;height:auto;color:#153d2b}thead{display:table-header-group}`;

const wrap = body => `<!doctype html><html lang="en"><meta charset="utf-8"><title>ChengetAi Market field kit</title><style>${css}</style><body>${body}</body></html>`;
(async () => {
  const browser = await chromium.launch();
  for (const [name, body] of [['business-details-form', form], ['visit-checklist', checklist]]) {
    const tab = await browser.newPage();
    await tab.setContent(wrap(body));
    await tab.pdf({ path: path.join(__dirname, `${name}.pdf`), preferCSSPageSize: true, printBackground: true });
  }
  await browser.close();
})();
