import { tasksCollection, clearTasks } from '../helpers/db.js';

const BASE_DATE = new Date('2026-11-01T08:00:00.000Z');

/** J1 : une tâche valide, dates serveur connues. */
export function buildTask(overrides = {}) {
  return {
    title: 'Préparer le rapport',
    priority: 'medium',
    description: 'Relire les annexes',
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    ...overrides
  };
}

/** Insère les documents demandés et les renvoie avec leur `_id`. */
export async function seedTasks(overridesList = [{}]) {
  const docs = overridesList.map((overrides) => buildTask(overrides));
  const result = await tasksCollection().insertMany(docs);
  return docs.map((doc, index) => ({ ...doc, _id: result.insertedIds[index] }));
}

/** J2 : trois tâches couvrant low / medium / high. */
export function seedThree() {
  return seedTasks([
    { title: 'Priorité basse', priority: 'low' },
    { title: 'Priorité moyenne', priority: 'medium' },
    { title: 'Priorité haute', priority: 'high' }
  ]);
}

/** J6 : jeu de performance, `count` tâches réparties sur les trois priorités. */
export async function seedMany(count = 200) {
  const priorities = ['low', 'medium', 'high'];
  const docs = Array.from({ length: count }, (_, index) => buildTask({
    title: `Tâche ${String(index + 1).padStart(3, '0')} — jeu de performance`,
    priority: priorities[index % priorities.length],
    description: index % 4 === 0 ? '' : `Description de la tâche ${index + 1}`
  }));
  await tasksCollection().insertMany(docs);
  return docs.length;
}

export { clearTasks };
