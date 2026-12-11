/**
 * Captures d'écran réelles de l'interface TaskTimer, utilisées comme preuves P-11…
 * dans le rapport et dans PLAN_DE_TEST.md.
 *
 *   node e2e/capture-evidence.mjs corrected   # interface corrigée (port 5173)
 *   node e2e/capture-evidence.mjs initial     # interface v0-initial (port 5273)
 *
 * Variables optionnelles :
 *   CAPTURE_BASE_URL  URL de l'interface à capturer (défaut : http://localhost:5173)
 *   CAPTURE_OUT       dossier de sortie des PNG
 *
 * Les captures sont prises par un Chromium réel (Playwright), en 1280×800, sur
 * l'application en cours d'exécution : aucun HTML n'est fabriqué pour la preuve.
 */
import { chromium } from '@playwright/test';
import { mkdir, copyFile } from 'node:fs/promises';
import path from 'node:path';

const mode = process.argv[2] === 'initial' ? 'initial' : 'corrected';
const baseURL = process.env.CAPTURE_BASE_URL || 'http://localhost:5173';
const outDir = process.env.CAPTURE_OUT
  || (mode === 'corrected' ? 'preuves/corrige/captures' : 'preuves/initial/captures');

await mkdir(outDir, { recursive: true });

// « channel: chromium » utilise le Chromium complet déjà installé, sans dépendre du
// paquet headless-shell séparé ; repli sur le comportement par défaut sinon.
const browser = await chromium.launch({ channel: 'chromium' }).catch(() => chromium.launch());
const context = await browser.newContext({
  viewport: { width: 1280, height: 800 },
  deviceScaleFactor: 1,
  locale: 'fr-CH'
});
const page = await context.newPage();

async function shot(name) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: true });
  console.log(`capture  ${file}`);
}

async function settle() {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(150);
}

async function corrected() {
  await page.goto(baseURL);
  await page.locator('li.item').first().waitFor();
  await settle();

  // P-11 : état nominal — libellés français, priorités traduites, charte (CR-3, CR-6)
  await shot('P-11-liste-corrigee');

  // P-12 : validation côté interface, titre vide (CR-4)
  const titleInput = page.getByPlaceholder('Titre…');
  const addButton = page.getByRole('button', { name: '+ Ajouter une tâche' });
  await titleInput.fill('   ');
  await addButton.click();
  await page.locator('#errors').waitFor();
  await shot('P-12-erreur-titre-vide');

  // P-13 : réseau coupé côté navigateur — message visible, saisie conservée (CR-4)
  await page.route('**/api/tasks**', (route) => route.abort());
  await titleInput.fill('Tâche saisie pendant la coupure réseau');
  await addButton.click();
  await page.locator('#errors').filter({ hasText: 'serveur' }).waitFor();
  await shot('P-13-erreur-reseau');
  await page.unroute('**/api/tasks**');
  await page.reload();
  await page.locator('li.item').first().waitFor();
  await settle();

  // P-14 / P-15 : création puis rechargement — la liste reflète les données persistées (CR-1)
  await titleInput.fill('Vérifier la persistance des données');
  await page.locator('textarea').first().fill('Créée depuis l’interface, puis contrôlée après rechargement.');
  await addButton.click();
  await page.locator('li.item').filter({ hasText: 'Vérifier la persistance' }).waitFor();
  await settle();
  await shot('P-14-creation-visible');

  await page.reload();
  await page.locator('li.item').filter({ hasText: 'Vérifier la persistance' }).waitFor();
  await settle();
  await shot('P-15-creation-persistee');

  // P-16 / P-17 : modification par _id, persistée après rechargement (B-09 corrigée)
  const target = page.locator('li.item').filter({ hasText: 'Vérifier la persistance' });
  await target.getByRole('button', { name: 'Modifier' }).click();
  await page.locator('li.item input').first().fill('Persistance vérifiée après modification');
  await settle();
  await shot('P-16-edition-en-cours');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await page.locator('li.item').filter({ hasText: 'Persistance vérifiée' }).waitFor();
  await page.reload();
  await page.locator('li.item').filter({ hasText: 'Persistance vérifiée' }).waitFor();
  await settle();
  await shot('P-17-modification-persistee');

  // P-18 / P-19 : suppression en DELETE, persistée après rechargement (B-10 corrigée)
  const toDelete = page.locator('li.item').filter({ hasText: 'Persistance vérifiée' });
  await toDelete.getByRole('button', { name: 'Supprimer' }).click();
  await toDelete.waitFor({ state: 'detached' });
  await settle();
  await shot('P-18-suppression-effectuee');
  await page.reload();
  await page.locator('li.item').first().waitFor();
  await settle();
  await shot('P-19-suppression-persistee');

  // P-20 : état vide
  for (const label of ['Préparer la revue de code', 'Rédiger le plan de test', 'Installer Playwright']) {
    const item = page.locator('li.item').filter({ hasText: label });
    if (await item.count()) {
      await item.getByRole('button', { name: 'Supprimer' }).click();
      await item.waitFor({ state: 'detached' });
    }
  }
  await page.getByText('Aucune tâche pour le moment.').waitFor();
  await settle();
  await shot('P-20-liste-vide');

  // Capture de la charte, identique à l'état nominal (remplace le rendu synthétique)
  await copyFile(path.join(outDir, 'P-11-liste-corrigee.png'), 'preuves/corrige/charte.png');
  console.log('charte   preuves/corrige/charte.png (copie réelle de P-11)');
}

async function initial() {
  // La version initiale ne charge pas la liste au démarrage : il faut cliquer sur
  // le bouton « Create task » pour déclencher le GET (B-14).
  await page.goto(baseURL);
  await page.getByText('No tasks yet.').waitFor();
  await settle();
  await shot('P-21-ui-initiale-liste-vide');

  await page.getByRole('button', { name: 'Create task' }).click();
  await page.locator('li.item').first().waitFor();
  await settle();
  await shot('P-22-ui-initiale-liste-chargee');

  // P-23 / P-24 : création « réussie » à l'écran alors que l'API a refusé (B-11)
  const titleInput = page.getByPlaceholder('Titre…');
  await titleInput.fill('Tâche créée en apparence');
  await page.locator('textarea').first().fill('La requête POST a été refusée par l’API.');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.locator('li.item').filter({ hasText: 'Tâche créée en apparence' }).waitFor();
  await settle();
  await shot('P-23-creation-apparente');

  await page.reload();
  await page.getByRole('button', { name: 'Create task' }).click();
  await page.locator('li.item').first().waitFor();
  await settle();
  await shot('P-24-creation-apres-rechargement');

  // P-25 / P-26 : modification non persistée (PUT sur l'index du tableau, B-09)
  const first = page.locator('li.item').first();
  const originalTitle = (await first.locator('.title').innerText()).split(' [')[0];
  await first.getByRole('button', { name: 'Edit' }).click();
  await page.locator('li.item input').first().fill('Titre modifié côté écran');
  await page.getByRole('button', { name: 'Save' }).click();
  await page.locator('li.item').filter({ hasText: 'Titre modifié côté écran' }).waitFor();
  await settle();
  await shot('P-25-modification-apparente');

  await page.reload();
  await page.getByRole('button', { name: 'Create task' }).click();
  await page.locator('li.item').first().waitFor();
  await settle();
  await shot('P-26-modification-apres-rechargement');
  console.log(`note     titre réellement enregistré : ${JSON.stringify(originalTitle)}`);

  // P-27 / P-28 : suppression non persistée (GET au lieu de DELETE, B-10)
  const beforeDelete = await page.locator('li.item').count();
  await page.locator('li.item').first().getByRole('button', { name: 'Delete' }).click();
  await page.waitForFunction((n) => document.querySelectorAll('li.item').length === n - 1, beforeDelete);
  await settle();
  await shot('P-27-suppression-apparente');

  await page.reload();
  await page.getByRole('button', { name: 'Create task' }).click();
  await page.locator('li.item').first().waitFor();
  await settle();
  const afterReload = await page.locator('li.item').count();
  await shot('P-28-suppression-apres-rechargement');
  console.log(`note     tâches avant suppression : ${beforeDelete}, après rechargement : ${afterReload}`);
}

try {
  await (mode === 'initial' ? initial() : corrected());
  console.log(`\n${mode === 'initial' ? 'Version initiale' : 'Version corrigée'} : captures écrites dans ${outDir}`);
} finally {
  await browser.close();
}
