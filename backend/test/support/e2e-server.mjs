// Serveur d'API pour les tests E2E : MongoDB éphémère + application réelle.
// Lancé par Playwright (webServer) ; l'URI de la base est écrite dans e2e/.mongo-uri
// pour que les tests puissent réinitialiser et alimenter les données.
import { writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const uriFile = path.join(root, 'e2e/.mongo-uri');
const mongodBinary = path.join(root, '.tools/mongodb/bin/mongod');
const PORT = Number(process.env.E2E_API_PORT || 3000);

const mongod = await MongoMemoryServer.create({
  instance: { dbName: 'tasktimer_test' },
  binary: { systemBinary: mongodBinary }
});
const uri = mongod.getUri('tasktimer_test');
process.env.MONGODB_URI = uri;

mkdirSync(path.dirname(uriFile), { recursive: true });
writeFileSync(uriFile, uri);

await mongoose.connect(uri);
const { default: app } = await import('../../src/server.js');

const server = app.listen(PORT, () => {
  console.log(`[e2e] API prête sur http://localhost:${PORT} (base éphémère)`);
});

async function shutdown() {
  server.close();
  await mongoose.disconnect();
  await mongod.stop();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
