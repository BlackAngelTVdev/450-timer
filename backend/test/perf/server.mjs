// Serveur dédié à la mesure de performance : MongoDB éphémère, jeu J6 (200 tâches),
// application réelle. Processus séparé du client de charge pour ne pas fausser les mesures.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import app from '../../src/server.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const PORT = Number(process.env.PERF_API_PORT || 3101);
const TASK_COUNT = 200;

const mongod = await MongoMemoryServer.create({
  instance: { dbName: 'tasktimer_test' },
  binary: { systemBinary: path.join(root, '.tools/mongodb/bin/mongod') }
});
const uri = mongod.getUri('tasktimer_test');
process.env.MONGODB_URI = uri;
await mongoose.connect(uri);

const base = new Date('2026-11-01T08:00:00.000Z');
const priorities = ['low', 'medium', 'high'];
await mongoose.connection.db.collection('tasks').insertMany(
  Array.from({ length: TASK_COUNT }, (_, index) => ({
    title: `Tâche ${String(index + 1).padStart(3, '0')} — jeu de performance`,
    priority: priorities[index % priorities.length],
    description: index % 4 === 0 ? '' : `Description de la tâche ${index + 1}`,
    createdAt: base,
    updatedAt: base
  }))
);

const server = app.listen(PORT, () => console.log(`READY ${TASK_COUNT} tâches sur ${PORT}`));

async function shutdown() {
  server.close();
  await mongoose.disconnect();
  await mongod.stop();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
