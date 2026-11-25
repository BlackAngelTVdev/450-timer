// TC-P-01 — GET /api/tasks sous charge reproductible.
// Seuils fixés AVANT mesure (TESTING.md §10) : p95 < 300 ms, taux d'erreur < 1 %,
// 100 % de réponses 200. Jeu J6 = 200 tâches, 20 connexions, 20 secondes.
//
// Générateur de charge maison (node:http + keep-alive) plutôt qu'autocannon :
// il permet de mesurer exactement le 95e centile demandé (autocannon ne fournit
// que p90 / p97,5) et n'ajoute aucune dépendance.
import { spawn } from 'node:child_process';
import { request, Agent } from 'node:http';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../..');
const PORT = Number(process.env.PERF_API_PORT || 3101);
const URL_TARGET = `http://127.0.0.1:${PORT}/api/tasks`;
const SEUIL_P95 = 300;
const SEUIL_ERREURS = 0.01;
const DURATION = 20;
const CONNECTIONS = 20;

const child = spawn(process.execPath, [path.join(here, 'server.mjs')], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, PERF_API_PORT: String(PORT) }
});
child.stdout.on('data', (chunk) => process.stdout.write(`[serveur] ${chunk}`));
child.stderr.on('data', (chunk) => process.stderr.write(`[serveur] ${chunk}`));

async function waitForReady(timeoutMs = 60000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(URL_TARGET);
      if (res.ok) return;
    } catch {
      // serveur pas encore prêt
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Serveur de performance indisponible');
}

const agent = new Agent({ keepAlive: true, maxSockets: CONNECTIONS });

function once() {
  return new Promise((resolve) => {
    const start = performance.now();
    const req = request(URL_TARGET, { agent, method: 'GET' }, (res) => {
      res.resume();
      res.on('end', () => resolve({ ms: performance.now() - start, status: res.statusCode }));
    });
    req.on('error', () => resolve({ ms: performance.now() - start, status: 0 }));
    req.end();
  });
}

/** 95e centile exact (interpolation par rang). */
function percentile(sorted, ratio) {
  if (sorted.length === 0) return Number.NaN;
  const index = Math.min(sorted.length - 1, Math.max(0, Math.ceil(ratio * sorted.length) - 1));
  return sorted[index];
}

const stopServer = () => {
  if (!child.killed) child.kill('SIGTERM');
};

try {
  await waitForReady();
  console.log(`TC-P-01 : ${CONNECTIONS} connexions, ${DURATION} s, cible ${URL_TARGET}`);

  const latencies = [];
  let non200 = 0;
  let networkErrors = 0;
  const deadline = performance.now() + DURATION * 1000;

  async function worker() {
    while (performance.now() < deadline) {
      const result = await once();
      latencies.push(result.ms);
      if (result.status === 0) networkErrors += 1;
      else if (result.status !== 200) non200 += 1;
    }
  }

  const startedAt = performance.now();
  await Promise.all(Array.from({ length: CONNECTIONS }, worker));
  const elapsed = (performance.now() - startedAt) / 1000;

  const sorted = [...latencies].sort((a, b) => a - b);
  const total = latencies.length;
  const failed = non200 + networkErrors;
  const errorRate = total === 0 ? 1 : failed / total;
  const p95 = percentile(sorted, 0.95);

  const summary = {
    cas: 'TC-P-01',
    cible: URL_TARGET,
    jeu: 'J6 — 200 tâches',
    connexions: CONNECTIONS,
    duree_s: Number(elapsed.toFixed(1)),
    requetes_total: total,
    requetes_par_seconde: Number((total / elapsed).toFixed(1)),
    latence_moyenne_ms: Number((sorted.reduce((sum, value) => sum + value, 0) / total).toFixed(2)),
    latence_p95_ms: Number(p95.toFixed(2)),
    latence_max_ms: Number(sorted[total - 1].toFixed(2)),
    reponses_non_200: non200,
    erreurs_reseau: networkErrors,
    taux_erreur: Number(errorRate.toFixed(4)),
    seuil_p95_ms: SEUIL_P95,
    seuil_taux_erreur: SEUIL_ERREURS,
    statut: p95 < SEUIL_P95 && errorRate < SEUIL_ERREURS ? 'OK' : 'ÉCHEC',
    horodatage: new Date().toISOString()
  };

  console.log(JSON.stringify(summary, null, 2));

  mkdirSync(path.join(root, 'test-results'), { recursive: true });
  writeFileSync(path.join(root, 'test-results/perf-tc-p-01.json'), `${JSON.stringify(summary, null, 2)}\n`);

  process.exitCode = summary.statut === 'OK' ? 0 : 1;
} catch (error) {
  console.error('TC-P-01 interrompu :', error.message);
  process.exitCode = 1;
} finally {
  agent.destroy();
  stopServer();
}
