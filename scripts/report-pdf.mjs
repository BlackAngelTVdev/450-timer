/**
 * Export PDF du rapport final (RAPPORT.md → RAPPORT.pdf).
 *
 *   npm run rapport:pdf
 *
 * Le rendu est assuré par le Chromium de Playwright, déjà utilisé pour les tests et
 * les captures. Le sommaire est régénéré avec la pagination réelle : chaque section
 * commence sur une nouvelle page, son début est mesuré en imprimant le document
 * tronqué juste avant elle (avec les mêmes options d'impression), et les captures
 * référencées dans le Markdown sont incorporées au PDF.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { marked } from 'marked';
import { chromium } from '@playwright/test';

const SOURCE = 'RAPPORT.md';
const CIBLE = 'RAPPORT.pdf';
const MARGE = { top: '18mm', bottom: '18mm', left: '16mm', right: '16mm' };

let md = await readFile(SOURCE, 'utf8');

// Les captures référencées dans le Markdown (syntaxe `![](…)` ou balise `<img>`) sont
// incorporées en data URI : le PDF est autonome et les images s'affichent aussi bien
// via setContent() que dans le HTML de contrôle. Une image manquante fait échouer
// l'export plutôt que de produire un rapport avec un cadre vide.
const TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};
const images = new Set([
  ...[...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1]),
  ...[...md.matchAll(/<img[^>]+src="([^"]+)"/g)].map((m) => m[1])
]);
for (const src of images) {
  if (/^(https?:|data:)/.test(src)) continue;
  const type = TYPES[extname(src).toLowerCase()];
  if (!type) throw new Error(`Type d'image non géré : ${src}`);
  let binaire;
  try {
    binaire = await readFile(src);
  } catch {
    throw new Error(`Image introuvable, référencée dans ${SOURCE} : ${src}`);
  }
  const uri = `data:${type};base64,${binaire.toString('base64')}`;
  md = md.split(`](${src})`).join(`](${uri})`).split(`src="${src}"`).join(`src="${uri}"`);
  console.log(`image    ${src} (${Math.round(binaire.length / 1024)} Ko)`);
}

const iSommaire = md.indexOf('## Sommaire');
const iPremiere = md.indexOf('\n## 1. Introduction');
if (iSommaire < 0 || iPremiere < 0) {
  throw new Error('Structure inattendue : « ## Sommaire » ou « ## 1. Introduction » introuvable.');
}

const couverture = marked.parse(md.slice(0, iSommaire));
const sections = md.slice(iPremiere + 1).split(/^## /m).filter(Boolean).map((bloc) => {
  const [ligneTitre, ...reste] = bloc.split('\n');
  const numero = ligneTitre.match(/^(\d+)\./)?.[1] ?? '';
  const titre = ligneTitre.trim();
  return {
    numero,
    titre: titre.replace(/^\d+\.\s*/, ''),
    // Le titre de section est conservé : sans ce <h2>, le PDF enchaînait les
    // paragraphes sans repère et ne correspondait plus au sommaire.
    html: `<h2>${titre.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</h2>\n${marked.parse(reste.join('\n'))}`
  };
});

const css = `
  @page { size: A4; margin: 18mm 16mm; }
  html, body { margin: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #111; }
  h1 { font-size: 20pt; margin: 0 0 12pt; color: #007BFF; }
  h2 { font-size: 14pt; margin: 0 0 8pt; color: #0056b3; border-bottom: 1.5pt solid #007BFF; padding-bottom: 3pt; break-after: avoid; }
  h3 { font-size: 11.5pt; margin: 12pt 0 4pt; break-after: avoid; }
  h4 { font-size: 10.5pt; margin: 10pt 0 3pt; break-after: avoid; }
  p, li { text-align: justify; hyphens: auto; }
  table { border-collapse: collapse; width: 100%; margin: 6pt 0 10pt; font-size: 8.6pt; }
  th, td { border: 0.6pt solid #b9c0c7; padding: 3pt 4pt; vertical-align: top; text-align: left; overflow-wrap: anywhere; }
  /* overflow-wrap: anywhere (et non break-word) réduit aussi la largeur minimale :
     sans cela une table à 5 colonnes dépasse la page et Chromium réduit tout le
     document à environ 90 %. */
  th:first-child, td:first-child { min-width: 44px; }
  th { background: #eaf3ff; }
  code { font-family: "Courier New", monospace; font-size: 8.8pt; background: #f3f5f7; padding: 0 2pt; overflow-wrap: anywhere; }
  pre { background: #f6f8fa; border: 0.6pt solid #d7dde3; padding: 6pt; font-size: 8.4pt; overflow-wrap: anywhere; white-space: pre-wrap; }
  pre code { background: none; padding: 0; }
  blockquote { margin: 8pt 0; padding: 5pt 8pt; background: #f6f8fa; border-left: 2.5pt solid #007BFF; }
  img { max-width: 100%; }
  figure { margin: 8pt 0 10pt; break-inside: avoid; }
  figure img { display: block; width: 100%; border: 0.6pt solid #b9c0c7; }
  figcaption, .legende { margin-top: 4pt; font-size: 8.6pt; line-height: 1.35; color: #3c4650; font-style: italic; text-align: center; }
  /* Largeur absolue : une image de 1280 px en width:100 % élargit la table au-delà
     de la page et fait déborder les captures. 78 mm tiennent à deux colonnes. */
  td img { display: block; width: 78mm; max-width: 100%; height: auto; border: 0.6pt solid #b9c0c7; }
  td:has(img) { padding: 4pt; }
  tr { break-inside: avoid; }
  td .legende { margin: 4pt 0 0; font-size: 8.4pt; line-height: 1.3; color: #3c4650; font-style: italic; text-align: center; }
  .note { font-size: 8.8pt; color: #555; text-align: left; }
  .couverture { break-after: page; }
  .couverture table { font-size: 9.5pt; }
  .toc { break-after: page; }
  .toc ol { list-style: none; padding: 0; margin: 10pt 0 0; }
  .toc ol, .toc li { width: 100%; box-sizing: border-box; }
  .toc li { display: flex; gap: 4pt; align-items: baseline; font-size: 10.5pt; margin: 5pt 0; padding-right: 4pt; }
  .toc .num { min-width: 20pt; flex: none; white-space: nowrap; font-weight: bold; color: #0056b3; }
  .toc .points { flex: 1; border-bottom: 0.6pt dotted #98a2ad; margin: 0 3pt; }
  .toc .page { font-weight: bold; }
  .sec { break-before: page; }
  .sec > h2 + p { margin-top: 4pt; }
`;

const noteSommaire = `<p class="note">Pagination du fichier <code>RAPPORT.pdf</code> ({{PAGES}} pages) : couverture page 1, sommaire page 2, puis une section par page. Les numéros sont recalculés à chaque export (<code>npm run rapport:pdf</code>, §10).</p>`;

const toc = sections
  .map((s, i) => `<li><span class="num">${s.numero}</span><span class="titre">${s.titre}</span><span class="points"></span><span class="page" data-i="${i}">—</span></li>`)
  .join('\n');

const document = (contenu) => `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><title>Rapport TaskTimer — module 450</title>
<style>${css}</style></head><body>${contenu}</body></html>`;

const browser = await chromium.launch({ channel: 'chromium' }).catch(() => chromium.launch());
const page = await browser.newPage();

const stabiliser = async () => {
  // La pagination ne doit pas dépendre du décodage des captures : on attend que
  // toutes les images soient décodées avant d'imprimer.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((img) => img.decode().catch(() => {})));
  });
};

// Le comptage utilise exactement les mêmes options d'impression que l'export final
// (en-tête et pied de page compris), sinon la hauteur utile diffère et les numéros
// du sommaire sont décalés d'une page.
const OPTIONS_PDF = {
  format: 'A4',
  printBackground: true,
  margin: MARGE,
  displayHeaderFooter: true,
  headerTemplate: '<div style="font-size:7pt;color:#6c757d;width:100%;padding:0 16mm;">TaskTimer — rapport final, module 450</div>',
  footerTemplate: '<div style="font-size:7pt;color:#6c757d;width:100%;padding:0 16mm;text-align:right;">page <span class="pageNumber"></span> / <span class="totalPages"></span></div>'
};

const compterPages = async (contenu) => {
  await page.setContent(contenu.replace('{{PAGES}}', '00'), { waitUntil: 'load' });
  await stabiliser();
  const pdf = await page.pdf(OPTIONS_PDF);
  return (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
};

/**
 * Document limité aux n premières sections (n = 0 : couverture + sommaire).
 * `sentinelle` ajoute un bloc vide qui force un saut de page : sans lui, la dernière
 * section du document tronqué ne se fragmente pas comme dans le document complet (sa
 * marge de fin peut créer une page de plus) et la pagination du sommaire dérive.
 */
const avecSections = (n, sentinelle = false) => document(`
  <div class="couverture">${couverture}</div>
  <div class="toc"><h2>Sommaire</h2><ol>${toc}</ol>${noteSommaire}</div>
  ${sections.slice(0, n).map((s) => `<article class="sec">${s.html}</article>`).join('\n')}
  ${sentinelle ? '<div class="sec" aria-hidden="true">&nbsp;</div>' : ''}
`);

// Pagination cumulative : la page de la sentinelle est exactement la page de début
// de la section suivante.
const debuts = [];
for (let n = 0; n < sections.length; n += 1) {
  debuts.push(await compterPages(avecSections(n, true)));
}
const total = await compterPages(avecSections(sections.length));

const final = avecSections(sections.length).replace('{{PAGES}}', String(total));

await page.setContent(final, { waitUntil: 'load' });
await stabiliser();
await page.evaluate((pages) => {
  document.querySelectorAll('.toc .page').forEach((el) => {
    el.textContent = String(pages[Number(el.dataset.i)]);
  });
}, debuts);

await page.pdf({ ...OPTIONS_PDF, path: CIBLE });

// HTML de contrôle, écrit après injection des numéros : il montre exactement
// l'état du document imprimé.
await writeFile('.data/rapport.html', await page.content());
await browser.close();

console.log(`${CIBLE} : ${total} pages, ${sections.length} sections`);
sections.forEach((s, i) => console.log(`  ${s.numero.padStart(2)}. ${s.titre} — p. ${debuts[i]}`));
