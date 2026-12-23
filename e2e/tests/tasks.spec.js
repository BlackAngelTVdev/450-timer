import { test, expect } from '@playwright/test';
import {
  connectE2eDb, disconnectE2eDb, clearTasks, countTasks, seedTasks
} from '../../backend/test/support/e2e-db.mjs';

test.beforeAll(async () => {
  await connectE2eDb();
});

test.afterAll(async () => {
  await disconnectE2eDb();
});

test.beforeEach(async () => {
  await clearTasks();
});

const listItems = (page) => page.locator('li.item');
const titleInput = (page) => page.getByPlaceholder('Titre…');
const addButton = (page) => page.getByRole('button', { name: '+ Ajouter une tâche' });

test('TC-E-01 : créer une tâche depuis l\'interface et la retrouver après rechargement', async ({ page }) => {
  await page.goto('/');
  await titleInput(page).fill('Préparer le rapport');
  await page.locator('select').first().selectOption('medium');
  await page.locator('textarea').first().fill('Relire les annexes');
  await addButton(page).click();

  await expect(listItems(page).filter({ hasText: 'Préparer le rapport' })).toBeVisible();
  expect(await countTasks()).toBe(1);

  await page.reload();
  await expect(listItems(page).filter({ hasText: 'Préparer le rapport' })).toBeVisible();
  await expect(listItems(page)).toHaveCount(1);
});

test('TC-E-02 : une création invalide affiche une erreur et n\'ajoute rien', async ({ page }) => {
  await page.goto('/');
  await titleInput(page).fill('   ');
  await addButton(page).click();

  await expect(page.locator('#errors')).toBeVisible();
  await expect(page.locator('#errors')).toContainText('Erreur');
  await expect(listItems(page)).toHaveCount(0);
  expect(await countTasks()).toBe(0);
  await expect(titleInput(page)).toHaveValue('   ');
});

test('TC-E-03 : modifier une tâche depuis l\'interface persiste le nouveau titre', async ({ page }) => {
  await seedTasks([{ title: 'Tâche initiale' }]);

  await page.goto('/');
  await listItems(page).filter({ hasText: 'Tâche initiale' }).getByRole('button', { name: 'Modifier' }).click();

  // CR-6 : l'erreur de la modification s'affiche dans la ligne concernée,
  // pas au-dessus de la liste.
  await page.locator('li.item input').first().fill('   ');
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(listItems(page).first().locator('.error')).toBeVisible();
  await expect(page.locator('.list > .error')).toHaveCount(0);

  await page.locator('li.item input').first().fill('Titre corrigé');
  await page.getByRole('button', { name: 'Enregistrer' }).click();

  await expect(listItems(page).filter({ hasText: 'Titre corrigé' })).toBeVisible();

  await page.reload();
  await expect(listItems(page).filter({ hasText: 'Titre corrigé' })).toBeVisible();
});

test('TC-E-04 : supprimer une tâche la retire de la liste et de la base', async ({ page }) => {
  await seedTasks([{ title: 'À supprimer' }]);

  await page.goto('/');
  await expect(listItems(page)).toHaveCount(1);
  await listItems(page).first().getByRole('button', { name: 'Supprimer' }).click();

  await expect(listItems(page)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Aucune tâche pour le moment.')).toBeVisible();
  expect(await countTasks()).toBe(0);
});

test('TC-E-05 : libellés français et charte graphique respectée', async ({ page }) => {
  await seedTasks([{ title: 'Priorité moyenne', priority: 'medium' }]);
  await page.goto('/');

  // Libellés français (CR-3)
  await expect(addButton(page)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tâches' })).toBeVisible();
  await expect(listItems(page).first()).toContainText('Moyenne');
  await expect(listItems(page).first().getByRole('button', { name: 'Modifier' })).toBeVisible();
  await expect(listItems(page).first().getByRole('button', { name: 'Supprimer' })).toBeVisible();

  // Charte (CR-6) : bouton principal bleu, police Arial 14 px, liste claire
  const buttonStyle = await addButton(page).evaluate((el) => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, fontFamily: style.fontFamily, fontSize: style.fontSize };
  });
  expect(buttonStyle.background).toBe('rgb(0, 123, 255)');
  expect(buttonStyle.fontFamily).toMatch(/Arial|Roboto/);
  expect(buttonStyle.fontSize).toBe('14px');

  // Survol du bouton principal : #0056b3 (annexe A)
  await addButton(page).hover();
  await expect(addButton(page)).toHaveCSS('background-color', 'rgb(0, 86, 179)');

  // Erreurs : texte #c1121f sur fond #ffeef0 (annexe A)
  await page.mouse.move(0, 0);
  await titleInput(page).fill('');
  await addButton(page).click();
  const errorStyle = await page.locator('#errors').evaluate((el) => {
    const style = getComputedStyle(el);
    return { color: style.color, background: style.backgroundColor };
  });
  expect(errorStyle.color).toBe('rgb(193, 18, 31)');
  expect(errorStyle.background).toBe('rgb(255, 238, 240)');

  await page.screenshot({ path: 'test-results/e2e/charte.png', fullPage: true });
});
