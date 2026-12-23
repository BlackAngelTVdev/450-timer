# JOURNAL.md — Journal de travail

Module 450 (ETML / DevFactory) — Évaluation QA de TaskTimer.
Travail individuel. Ce journal reprend les dates, tâches, durées, états, sources et fichiers
concernés, aides, difficultés, succès et le bilan critique. Les preuves citées renvoient à
`preuves/`. Version Excel : `docs/JOURNAL.xlsx`.

Règle tenue : **séances de 3 h 45 le mercredi et de 3 h 00 le vendredi**, jamais plus.
Total : **27 h 00** sur 8 séances, du 25.11.2026 au 18.12.2026.

> Les journaux de `preuves/` versionnés sont ceux de la **campagne finale**, rejouée dans
> l'ordre (initiale puis corrigée) avec `scripts/campagne-initiale.sh`.

## 1. Séances et charge de travail

| Séance | Date | Jour | Durée | État | Thème |
|---|---|---|---|---|---|
| 1 | 25.11.2026 | mercredi | 3 h 45 | Terminé | Découverte, environnement, Git et premier concept |
| 2 | 27.11.2026 | vendredi | 3 h 00 | Terminé | Concept final, reproduction des anomalies |
| 3 | 02.12.2026 | mercredi | 3 h 45 | Terminé | Socle de tests, E2E, plan de test, Chromium |
| 4 | 04.12.2026 | vendredi | 3 h 00 | Terminé | Performance, captures réelles, campagne initiale |
| 5 | 09.12.2026 | mercredi | 3 h 45 | Terminé | Corrections B-01 à B-13, non-régression, couverture |
| 6 | 11.12.2026 | vendredi | 3 h 00 | Terminé | Rédaction du rapport et campagne finale |
| 7 | 16.12.2026 | mercredi | 3 h 45 | Terminé | Export PDF, relecture croisée, audit CDC |
| 8 | 18.12.2026 | vendredi | 3 h 00 | Terminé | Relecture finale, journal, livraison |
| **Total** | | | **27 h 00** | | 4 mercredis × 3 h 45 + 4 vendredis × 3 h 00 |

## 2. Entrées détaillées

### Séance 1 — mercredi 25.11.2026 — 3 h 45

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 00 | Décompression du projet, lecture du cahier des charges, de la grille et du code backend et frontend | Terminé | `S-450-01_Cahier_des_charges_TaskTimer`, `backend/src/`, `frontend/src/App.vue` | 13 hypothèses d'anomalies ; périmètre identifié |
| 0 h 45 | Écriture de `start.sh` (MongoDB + API + interface), arrêt propre | Terminé | `start.sh`, `backend/.env.example` | Démarrage à froid validé, arrêt propre des 3 processus |
| 0 h 30 | Installation de MongoDB 7.0.14 local, connexion Mongoose de contrôle | Terminé | `.tools/mongodb`, `.data/mongo` | `mongod` répond sur `27017` |
| 0 h 30 | Initialisation Git, commit initial, tag `v0-initial`, dépôt distant | Terminé | `.gitignore` | Commit `1ab1d57`, tag `v0-initial` |
| 0 h 30 | Étape 1 : relevé de l'environnement et exercice de l'API au `curl` | Terminé | `docs/ANALYSE.md` §1 | Version Node/npm/MongoDB, ports, difficultés |
| 0 h 30 | Rédaction du premier concept de test (objectifs, périmètre, risques) | Brouillon | `docs/TESTING.md` | `TESTING.md` brouillon v1.0 |

### Séance 2 — vendredi 27.11.2026 — 3 h 00

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 0 h 30 | Finalisation du concept et de la stratégie de test | Terminé | `docs/TESTING.md` | `TESTING.md` v1.0 |
| 1 h 30 | Étape 2 : reproduction des anomalies sur base isolée `tasktimer_test` | Terminé | `docs/ANALYSE.md` §3–§5 | 14 fiches, preuves P-01…P-10 |
| 0 h 30 | Mise à jour de `TESTING.md` (statut des anomalies) | Terminé | `docs/TESTING.md` | `TESTING.md` v1.1 |
| 0 h 30 | Vérification des scripts npm et des instructions de lancement | Terminé | `package.json`, `README.md` | Scripts `test*` et instructions documentés |

### Séance 3 — mercredi 02.12.2026 — 3 h 45

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 00 | Socle Vitest : tests unitaires, intégration API, base éphémère, jeux de données | Terminé | `backend/test/`, `backend/vitest.config.js` | 19 tests backend |
| 1 h 00 | Parcours E2E Playwright et serveur d'API de test | Terminé | `e2e/tests/tasks.spec.js`, `playwright.config.js` | 5 parcours |
| 0 h 45 | Plan de test détaillé (24 cas, attendus fixés avant exécution) | Terminé | `docs/PLAN_DE_TEST.md` | 24 cas détaillés avec preuves |
| 1 h 00 | Installation d'un Chromium réel dans le projet et écriture du script de captures | Terminé | `.tools/playwright`, `e2e/capture-evidence.mjs` | Navigateur opérationnel, captures prêtes |

### Séance 4 — vendredi 04.12.2026 — 3 h 00

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 0 h 50 | Protocole de performance (seuil fixé avant mesure) et exécution | Terminé | `backend/test/perf/`, `preuves/*/perf.json` | p95 très en deçà du seuil de 300 ms |
| 1 h 00 | Captures réelles des deux versions sur le même jeu de données | Terminé | `preuves/*/captures/` | P-11…P-28 |
| 0 h 30 | Confirmation visuelle de B-12/B-13 et découverte de B-14 | Terminé | `P-21`, `P-22`, `docs/ANALYSE.md` | Fiche B-14 ajoutée ; 13 anomalies → 14 |
| 0 h 40 | Exécution de la suite sur la version initiale, conservation des échecs | Terminé | `preuves/initial/` | 17 échecs / 2 réussis, 0/5 E2E |

### Séance 5 — mercredi 09.12.2026 — 3 h 45

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 30 | Corrections API et validation (B-01 à B-08), retest | Terminé | `backend/src/`, commit `7aee11a` | 19/19 backend |
| 1 h 45 | Corrections interface, libellés et charte (B-09 à B-13), non-régression | Terminé | `frontend/src/App.vue`, commit `1b2dccf` | 5/5 E2E |
| 0 h 30 | Réexécution backend, E2E et mesure de couverture | Terminé | `preuves/corrige/coverage.log` | 78,7 % toutes fichiers (79,74 % `src/`) |

### Séance 6 — vendredi 11.12.2026 — 3 h 00

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 45 | Rédaction du rapport final (10 sections imposées) | Terminé | `RAPPORT.md` | Toutes les sections rédigées |
| 0 h 30 | Tableau de traçabilité et index des preuves | Terminé | `RAPPORT.md` §7.4 et §10 | R1–R14 reliés aux cas et preuves |
| 0 h 45 | Campagne finale rejouée dans l'ordre (initiale via worktree du tag, puis corrigée) | Terminé | `scripts/campagne-initiale.sh`, `preuves/*/` | Journaux finaux horodatés (11.12.2026) |

### Séance 7 — mercredi 16.12.2026 — 3 h 45

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 00 | Export PDF, sommaire et numérotation des pages | Terminé | `RAPPORT.pdf`, `scripts/report-pdf.mjs` | PDF 34 pages, 10 sections, titres visibles |
| 1 h 00 | Relecture croisée avec la grille d'évaluation (43 critères) | Terminé | `S-P450_Grille_evaluation_TaskTimer`, `RAPPORT.md` | Rapport complété sur les points PA |
| 1 h 00 | Audit de conformité au CDC : relecture des livrables et de la chronologie | Terminé | `RAPPORT.md`, `docs/`, `preuves/` | Écarts relevés et corrigés |
| 0 h 45 | Corrections d'interface et de messages : erreur dans la ligne, API en français | Terminé | `frontend/src/App.vue`, `backend/src/`, TC-E-03/TC-E-05 | Messages français, erreurs sous l'action |

### Séance 8 — vendredi 18.12.2026 — 3 h 00

| Durée | Activité | État | Sources / fichiers | Résultat / preuve |
|---|---|---|---|---|
| 1 h 00 | Relecture finale du rapport et de la documentation | Terminé | `RAPPORT.md`, `README.md`, `docs/*.md` | Chiffres et renvois harmonisés |
| 1 h 00 | Vérification de l'intégrité des preuves versionnées et des liens | Terminé | `preuves/`, `.gitignore` | 19/19 backend, 5/5 E2E, PDF régénéré |
| 0 h 30 | Mise à jour du journal de travail et export Excel | Terminé | `docs/JOURNAL.md`, `docs/JOURNAL.xlsx` | Journal daté, 6 feuilles Excel |
| 0 h 30 | Finalisation des livrables : version du rapport, commits, envoi | Terminé | `RAPPORT.md`, `RAPPORT.pdf`, dépôt GitHub | Livrables commités et poussés |

## 3. Aides et sources

- Cahier des charges `S-450-01_Cahier_des_charges_TaskTimer` : exigences CR-1 à CR-6, contrat
  API §4, annexe A (charte), étapes 1 à 5.
- Modèle de rapport `S-P450_Modele_rapport_TaskTimer` : structure imposée, conservée à
  l'identique dans `RAPPORT.md`.
- Grille `S-P450_Grille_evaluation_TaskTimer` : relecture croisée des critères (ENV, ANA, CT,
  STR, PT, AUTO, RES, DOC, COR, PER, SEC).
- Documentation officielle : Express, Mongoose (hooks, `immutable`, `runValidators`), Vitest
  (couverture v8), Supertest, `mongodb-memory-server`, Playwright (captures, `webServer`,
  `PLAYWRIGHT_BROWSERS_PATH`).
- Notes de cours (tests, qualité, niveaux de test) pour le vocabulaire et la classification.

## 4. Difficultés et solutions

| Difficulté | Impact | Solution |
|---|---|---|
| Pas de paquet MongoDB pour l'OS (`apt` absent, `sudo` protégé par mot de passe) | Base indisponible au démarrage | Archive officielle 7.0.14 décompressée dans `.tools/mongodb` (hors versionnement), `mongod` lancé par `./start.sh` |
| Port `27017` en écoute alors que `mongod` s'arrête (`ECONNREFUSED` côté API) | Backend en échec au démarrage | `start.sh` teste une vraie connexion Mongoose avant de démarrer l'API |
| Deux terminaux à gérer (backend + frontend) | Lenteur et erreurs de lancement | Un seul script `./start.sh` démarre et arrête les trois processus, installe les dépendances et crée `backend/.env` |
| Aucun navigateur installé (Chrome absent) | Parcours d'interface non exécutables au départ | Chromium 159 installé dans `.tools/playwright` le 02.12.2026 ; E2E et captures réelles depuis |
| `shellcheck` absent | Script non analysé statiquement | Validation par exécution réelle (démarrage à froid + arrêt propre) |
| Priorité `Number` : `POST` valide en erreur `500` | Jeu de données de test difficile à créer | Seed direct en base de test isolée `tasktimer_test` ; base de démonstration jamais utilisée |
| Rapport sans titres de section à l'export PDF | Livrable non conforme au modèle | `scripts/report-pdf.mjs` corrigé, sommaire paginé, PDF vérifié avec `pdftotext` |

## 5. Succès et points marquants

- La reproduction des 14 anomalies est intégralement reproductible par `curl` et par les tests ;
  aucune hypothèse n'a été présentée comme un défaut constaté.
- Les 22 échecs de la version initiale ont tous été rejoués **sans modifier leur attendu**
  après correction, ce qui rend la comparaison avant/après défendable.
- Un garde-fou empêche toute campagne destructive de viser la base de démonstration
  (`tasktimer_test` uniquement).
- Les captures d'écran sont produites par un vrai navigateur sur l'application en cours
  d'exécution, pour les deux versions et sur le même jeu de données.
- La performance a été mesurée avec un seuil fixé **avant** exécution : p95 = 71,27 ms
  (initiale) et 72,58 ms (corrigée), très en deçà du seuil de 300 ms. Les corrections étaient
  fonctionnelles, pas de tenue en charge.
- La campagne initiale est rejouable en une commande (`./scripts/campagne-initiale.sh`).

## 6. Bilan critique

**Ce qui a bien fonctionné** : l'ordre « comprendre, tester, corriger » et un socle de tests
automatisés écrit avant toute correction. Sans lui, la correction de B-01 à B-08 puis de B-09 à
B-14 n'aurait pas pu être validée en non-régression en moins d'une heure.

**Ce que je ferais différemment** : un commit par anomalie (le cahier des charges le
recommande) plutôt qu'un commit par lot, pour une traçabilité encore plus directe entre
`B-xx`, le diff et le test de vérification ; et l'écriture des captures dès la phase d'analyse
plutôt qu'après correction.

**Limites assumées** : couverture des branches d'erreur partielle, mesure de performance
mono-machine, pas de test de concurrence d'écriture, pas de test mobile ni d'accessibilité
complète — tous hors périmètre du cahier des charges.
