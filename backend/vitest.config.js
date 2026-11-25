import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Binaire MongoDB local du projet : évite un téléchargement réseau et garantit
// la même version que celle utilisée pour les reproductions (7.0.14).
const mongodBinary = fileURLToPath(new URL('../.tools/mongodb/bin/mongod', import.meta.url));

export default defineConfig({
  test: {
    include: ['test/**/*.test.js'],
    environment: 'node',
    testTimeout: 20000,
    hookTimeout: 60000,
    // Une instance MongoDB éphémère par fichier de test, exécutée séquentiellement :
    // résultats lisibles et aucune interférence entre fichiers.
    pool: 'forks',
    fileParallelism: false,
    env: {
      // Garde-fou : même si backend/.env est chargé, l'URI de test n'est jamais
      // celle de la base de démonstration.
      MONGODB_URI: 'mongodb://127.0.0.1:27017/tasktimer_test',
      MONGOMS_SYSTEM_BINARY: mongodBinary,
      MONGOMS_DISABLE_POSTINSTALL: '1'
    }
  }
});
