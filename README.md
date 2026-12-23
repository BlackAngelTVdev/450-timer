# TaskTimer — évaluation QA (module 450)

Application TaskTimer (Node.js / Express / Mongoose + Vue 3 / Vite) évaluée comme un projet QA :
analyse des anomalies de la version fournie (`v0-initial`), concept et plan de test,
automatisation, exécution avant/après correction, corrections et vérification.

Dépôt : https://github.com/BlackAngelTVdev/450-timer (branche `main`, tag `v0-initial`).
Version corrigée et documentée : `main`, 18.12.2026.

## Résultats en un coup d'œil

| Version | Backend (19 tests) | E2E (5 parcours) | Performance `GET /api/tasks` | Couverture |
|---|---|---|---|---|
| `v0-initial` | 2 réussis / 17 échoués | 0 / 5 | p95 71,27 ms, 0 % d'erreur | non mesurée |
| corrigée | **19 / 19** | **5 / 5** | p95 72,58 ms, 0 % d'erreur | **79,74 %** du code applicatif `src/` (78,7 % toutes fichiers) |

La performance est équivalente sur les deux versions (seuil fixé à 300 ms) : les corrections
étaient fonctionnelles, pas de tenue en charge. Mesures du 11.12.2026.

14 anomalies documentées (`B-01`…`B-14`), toutes corrigées et vérifiées. Preuves d'exécution
dans `preuves/` (journaux, mesures, captures d'écran réelles des deux versions).

## Démarrage en une commande

```bash
./start.sh
```

- MongoDB : `mongodb://127.0.0.1:27017/tasktimer` — API : http://localhost:3000/api/tasks —
  Interface : http://localhost:5173
- Le script installe les dépendances au premier lancement (`node_modules` manquant), crée
  `backend/.env` depuis `.env.example`, démarre MongoDB local s'il ne répond pas, attend que
  l'API écoute, puis démarre le frontend. `Ctrl+C` arrête tout.
- Prérequis : Node.js 18+ et npm. Sur le poste de développement, un binaire MongoDB 7.0.14 est
  présent dans `.tools/mongodb` (non versionné) avec ses données dans `.data/mongo` ; sur un
  clone neuf, il faut un MongoDB système ou placer ce binaire dans `.tools/mongodb`.
- Options : `SKIP_INSTALL=1 ./start.sh`, `KEEP_MONGO=1 ./start.sh` (laisser MongoDB tourner),
  `PORT=3001 WEB_PORT=5174 ./start.sh` (autres ports).

Démarrage manuel (deux terminaux) :

```bash
cd backend  && cp .env.example .env && npm i && npm run dev
cd frontend && npm i && npm run dev
```

## Tests

```bash
npm install                                  # racine : @playwright/test + marked (export PDF)
PLAYWRIGHT_BROWSERS_PATH=.tools/playwright npx playwright install chromium   # une fois

npm test              # suite backend : unitaire + intégration + sécurité (19 tests)
npm run test:unit
npm run test:integration
npm run test:security
npm run test:e2e      # 5 parcours dans un vrai navigateur
npm run test:perf     # protocole de performance (20 connexions, 20 s, 200 tâches)
npm run test:all      # toute la suite, dans l'ordre
```

La campagne de la version initiale est rejouable sans toucher à `main` :

```bash
./scripts/campagne-initiale.sh backend|e2e|perf|all
```

Le script extrait le tag `v0-initial` dans un worktree Git (`.data/campagne-initiale`), y
injecte les tests et configurations de `main`, réutilise `.tools/` et les dépendances
installées, puis réécrit `preuves/initial/*` avec l'horodatage réel de l'exécution.

Les tests n'utilisent **jamais** la base de démonstration `tasktimer` : chaque fichier démarre
sa propre instance MongoDB éphémère (`tasktimer_test`), avec un garde-fou qui refuse toute autre
URI. Aucun secret n'est versionné (`backend/.env` est ignoré ; seul `.env.example` est fourni).

## Captures d'écran et export du rapport

```bash
PLAYWRIGHT_BROWSERS_PATH=.tools/playwright node e2e/capture-evidence.mjs corrected
PLAYWRIGHT_BROWSERS_PATH=.tools/playwright node e2e/capture-evidence.mjs initial
npm run rapport:pdf     # RAPPORT.md → RAPPORT.pdf
```

Les captures sont des copies d'écran réelles, prises par Chromium sur l'application démarrée :
`preuves/corrige/captures/P-11`…`P-20` et `preuves/initial/captures/P-21`…`P-28`.

## Documentation du projet

Rapport et README à la racine ; documentation détaillée dans `docs/`. Les chemins cités
dans les documents sont relatifs à la racine du dépôt.

| Document | Contenu |
|---|---|
| `RAPPORT.md` / `RAPPORT.pdf` | rapport final : structure imposée par le modèle ETML, 10 sections |
| `docs/TESTING.md` | concept et stratégie de test : objectifs, périmètre, risques, niveaux, outils, critères d'entrée/sortie |
| `docs/PLAN_DE_TEST.md` | plan de test : 24 cas détaillés avec résultats avant/après et preuves |
| `docs/ANALYSE.md` | rapport de mise en place et analyse initiale : 14 fiches d'anomalies, preuves P-01…P-28 |
| `docs/JOURNAL.md` / `docs/JOURNAL.xlsx` | journal de travail : dates, durées, activités, états, aides, difficultés, succès, bilan critique |
| `docs/STEP.md` | suivi d'avancement par étape du cahier des charges |

## Structure

```
README.md                point d'entrée de la livraison
RAPPORT.md / PDF         rapport final (aussi exporté en PDF)
docs/                    analyse, concept et plan de test, journal, suivi d'étapes
backend/src/             API Express (routes, services, modèle, validation)
backend/test/            tests unitaires, intégration, sécurité, performance, support
frontend/src/App.vue     interface Vue corrigée
e2e/tests/               parcours E2E Playwright
e2e/capture-evidence.mjs captures d'écran réelles des deux versions
scripts/report-pdf.mjs   export RAPPORT.md → RAPPORT.pdf
preuves/                 journaux d'exécution, mesures et captures
```

Le serveur de développement Vite proxifie `/api` vers `http://localhost:3000`.
