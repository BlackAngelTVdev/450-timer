// Accès direct à la base éphémère des tests E2E (réinitialisation et jeux de données).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';

const here = path.dirname(fileURLToPath(import.meta.url));
const uriFile = path.resolve(here, '../../../e2e/.mongo-uri');
const BASE_DATE = new Date('2026-11-01T08:00:00.000Z');

export async function connectE2eDb() {
  const uri = readFileSync(uriFile, 'utf8').trim();
  const dbName = new URL(uri).pathname.replace(/^\//, '');
  if (dbName !== 'tasktimer_test') throw new Error(`URI E2E inattendue : ${uri}`);
  await mongoose.connect(uri);
}

export async function disconnectE2eDb() {
  await mongoose.disconnect();
}

function tasks() {
  return mongoose.connection.db.collection('tasks');
}

export async function clearTasks() {
  await tasks().deleteMany({});
}

export async function countTasks() {
  return tasks().countDocuments();
}

export async function seedTasks(overridesList) {
  const docs = overridesList.map((overrides) => ({
    title: 'Tâche initiale',
    priority: 'medium',
    description: 'Créée par le jeu de données',
    createdAt: BASE_DATE,
    updatedAt: BASE_DATE,
    ...overrides
  }));
  await tasks().insertMany(docs);
  return docs;
}

export async function findTask(title) {
  return tasks().findOne({ title });
}
