// Makes the sheet a fluent speaker uses to check the Shona text.
// Run from the src folder: node ../docs/shona-review/build.js
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');

const source = fs.readFileSync(path.join(__dirname, '../../src/lib/shona.ts'), 'utf8');
const body = source.slice(source.indexOf('shona = {'), source.indexOf('} as const'));
const text = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const quoted = String.raw`('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*")`;
let n = 0, rows = '';
for (const line of body.split('\n')) {
  const heading = line.match(/^ {2}\/\/ (.*)/), phrase = line.match(new RegExp(`^ {2}${quoted}: ${quoted},`));
  if (heading) rows += `<tr class="h"><td colspan="4">${text(heading[1])}</td></tr>`;
  if (phrase) rows += `<tr><td>${++n}</td><td>${text(eval(phrase[1]))}</td><td>${text(eval(phrase[2]))}</td><td></td></tr>`;
}
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><title>Shona check</title><style>
@page{size:A4;margin:13mm 12mm}body{font:10.5pt/1.35 sans-serif;color:#203027}h1{font-size:18pt;margin:0 0 6px;color:#153d2b}p,li{margin:3px 0}
table{width:100%;border-collapse:collapse;margin-top:10px;table-layout:fixed}th,td{border:1px solid #aab8ac;padding:5px 6px;text-align:left;vertical-align:top;overflow-wrap:anywhere}
th{background:#153d2b;color:#fff}tr{break-inside:avoid}.h td{background:#e8f0e6;font-weight:700;break-after:avoid}thead{display:table-header-group}
</style><h1>ChengetAi Market: Shona check</h1>
<p>This is a first draft made by a computer, for a fluent Shona speaker to check.</p>
<ul><li>Tick the last column if the Shona is right. If not, write what people in Domboshava would really say.</li>
<li>Short, everyday words are best. Many phrases are buttons.</li><li>Keep words in {curly brackets} unchanged. The site replaces them with a name, place or number.</li></ul>
<p>Checked by: ______________________________ &nbsp; Date: ________________</p>
<table><colgroup><col style="width:7%"><col style="width:32%"><col style="width:32%"><col style="width:29%"></colgroup><thead><tr><th>No.</th><th>English</th><th>Shona draft</th><th>Tick or correction</th></tr></thead><tbody>${rows}</tbody></table></html>`;
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.setContent(html);
  await page.pdf({ path: path.join(__dirname, 'shona-check.pdf'), printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<span style="font-size:8pt;margin-left:12mm">ChengetAi Market Shona check, page <span class="pageNumber"></span> of <span class="totalPages"></span></span>' });
  await browser.close();
  console.log(`${n} phrases`);
})();
