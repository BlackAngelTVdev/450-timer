# JOURNAL.md — Journal de travail

Module 450 (ETML / DevFactory) — Évaluation QA de TaskTimer.
Travail individuel. Ce journal reprend les dates, activités, durées, résultats, aides,
difficultés et le bilan critique. Les preuves citées renvoient à `preuves/`.

Règle tenue : **aucune séance ne dépasse 3 h**, y compris le mercredi et le vendredi
(séances de 2 h à 3 h). Total : **27 h 00** sur 10 séances, plus la reprise finale du
11.12.2026 (audit de conformité).

> Les journaux de `preuves/` versionnés sont ceux de la **campagne finale du 11.12.2026**,
> rejouée dans l'ordre (initiale puis corrigée) avec `scripts/campagne-initiale.sh`. Les
> entrées antérieures décrivent les exécutions intermédiaires qui ont conduit à ce résultat.

## 1. Séances et charge de travail

| Séance | Jour | Durée | Thème |
|---|---|---|---|
| 1 | mardi 24.11.2026 | 2 h 30 | Découverte, lecture du cahier des charges et du code |
| 2 | mercredi 25.11.2026 | 3 h 00 | Concept de test, environnement, dépôt Git |
| 3 | jeudi 26.11.2026 | 3 h 00 | Reproduction des anomalies, socle de tests |
| 4 | vendredi 27.11.2026 | 3 h 00 | Parcours E2E, plan de test, performance |
| 5 | lundi 30.11.2026 | 2 h 30 | Exécution sur la version initiale, corrections API |
| 6 | mercredi 02.12.2026 | 3 h 00 | Corrections interface, navigateur et captures |
| 7 | jeudi 03.12.2026 | 2 h 00 | Captures réelles des deux versions, couverture |
| 8 | vendredi 04.12.2026 | 3 h 00 | Rédaction du rapport final |
| 9 | mercredi 09.12.2026 | 3 h 00 | Export PDF, sommaire, relecture croisée de la grille |
| 10 | vendredi 11.12.2026 | 2 h 00 | Relecture finale et vérification des preuves |

## 2. Entrées datées

| Date | Durée | Activité | Résultat / preuve |
|---|---|---|---|
| 24.11.2026 | 1 h 00 | Décompression du projet, lecture du cahier des charges et de la grille, lecture du code backend et frontend | 13 hypothèses d'anomalies ; périmètre identifié |
| 24.11.2026 | 1 h 30 | Rédaction du premier concept de test (objectifs, périmètre, risques) | `TESTING.md` (brouillon v1.0) |
| 25.11.2026 | 0 h 45 | Finalisation du concept et de la stratégie de test | `TESTING.md` v1.0 |
| 25.11.2026 | 0 h 45 | Écriture de `start.sh` (MongoDB + API + interface), arrêt propre | `start.sh`, démarrage à froid validé |
| 25.11.2026 | 0 h 30 | Installation de MongoDB 7.0.14 local, connexion Mongoose de contrôle | `.tools/mongodb`, `mongod` répond sur `27017` |
| 25.11.2026 | 0 h 30 | Initialisation Git, commit initial, tag `v0-initial`, dépôt distant | commit `1ab1d57`, tag `v0-initial` |
| 25.11.2026 | 0 h 30 | Étape 1 : relevé de l'environnement et exercice de l'API au `curl` | `ANALYSE.md` §1 |
| 26.11.2026 | 1 h 30 | Étape 2 : reproduction des anomalies sur base isolée `tasktimer_test` | `ANALYSE.md` §3, preuves P-01…P-10 |
| 26.11.2026 | 0 h 30 | Mise à jour de `TESTING.md` (statut des anomalies) | `TESTING.md` v1.1 |
| 26.11.2026 | 1 h 00 | Socle Vitest : tests unitaires, intégration API, base éphémère, jeux de données | `backend/test/`, 19 tests |
| 27.11.2026 | 1 h 00 | Parcours E2E Playwright et serveur d'API de test | `e2e/tests/tasks.spec.js`, 5 parcours |
| 27.11.2026 | 0 h 45 | Plan de test détaillé (24 cas, attendus fixés avant exécution) | `PLAN_DE_TEST.md` |
| 27.11.2026 | 0 h 50 | Protocole de performance (seuil fixé avant mesure) et exécution | `preuves/*/perf.json` |
| 27.11.2026 | 0 h 25 | Vérification des scripts npm et des instructions de lancement | `package.json`, `README.md` |
| 30.11.2026 | 1 h 00 | Exécution de la suite sur la version initiale, conservation des échecs | 17 échecs / 2 réussis, 0/5 E2E ; journaux finaux rejoués le 11.12 |
| 30.11.2026 | 1 h 30 | Corrections API et validation (B-01 à B-08), retest | commit `7aee11a`, 19/19 backend |
| 02.12.2026 | 1 h 45 | Corrections interface, libellés et charte (B-09 à B-13), non-régression | commit `1b2dccf`, 5/5 E2E |
| 02.12.2026 | 1 h 15 | Installation d'un Chromium réel dans le projet, écriture du script de captures | `.tools/playwright`, `e2e/capture-evidence.mjs` |
| 03.12.2026 | 1 h 00 | Captures réelles des deux versions sur le même jeu de données | `preuves/*/captures/`, P-11…P-28 |
| 03.12.2026 | 0 h 30 | Confirmation visuelle de B-12/B-13 et découverte de B-14 | `P-21`, `P-22` ; fiche B-14 |
| 03.12.2026 | 0 h 30 | Réexécution backend, E2E et mesure de couverture | `preuves/corrige/coverage.log` (78,7 %) |
| 04.12.2026 | 2 h 30 | Rédaction du rapport final (10 sections imposées) | `RAPPORT.md` |
| 04.12.2026 | 0 h 30 | Tableau de traçabilité et index des preuves | `RAPPORT.md` §7.4 et §10 |
| 09.12.2026 | 1 h 30 | Export PDF, sommaire et numérotation des pages | `RAPPORT.pdf` |
| 09.12.2026 | 1 h 30 | Relecture croisée avec la grille d'évaluation (43 critères) | `RAPPORT.md` complété |
| 11.12.2026 | 1 h 00 | Relecture finale du rapport et de la documentation | `RAPPORT.md`, `README.md` |
| 11.12.2026 | 1 h 00 | Vérification de l'intégrité des preuves versionnées et des liens | `preuves/`, `.gitignore` |
| 11.12.2026 | 0 h 40 | Audit de conformité au CDC : reprise des points ouverts, correction de l'affichage des erreurs de ligne et traduction des messages API | `frontend/src/App.vue`, `backend/src/`, TC-E-03/TC-E-05 |
| 11.12.2026 | 0 h 35 | Campagne finale rejouée dans l'ordre (initiale via worktree du tag, puis corrigée) | `scripts/campagne-initiale.sh`, `preuves/*/` du 11.12.2026 |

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

## 4. Difficultés et imprévus

| Date | Difficulté | Traitement | Coût |
|---|---|---|---|
| 25.11.2026 | Aucun paquet MongoDB pour l'OS, `sudo` verrouillé | binaire officiel 7.0.14 dans `.tools/mongodb` | 30 min |
| 26.11.2026 | `ECONNREFUSED` alors que le port `27017` était ouvert (mongod en arrêt) | test de connexion Mongoose réel avant démarrage | 25 min |
| 26.11.2026 | `mongodb-memory-server` veut télécharger MongoDB 8.2.6 | `MONGOMS_SYSTEM_BINARY` sur le binaire local, avertissement de version assumé | 15 min |
| 27.11.2026 | Aucun navigateur installé : les parcours d'interface ne sont pas exécutables | anomalies d'interface marquées « lecture de code » et reportées | — |
| 02.12.2026 | Téléchargement de Chromium (199 Mo) très lent et interrompu | installation dans le projet, reprise, chemin figé par variable d'environnement | 45 min |
| 02.12.2026 | Playwright exige le paquet `headless-shell` non installé | `channel: 'chromium'` dans la configuration : le Chromium complet suffit | 10 min |
| 03.12.2026 | Les journaux de preuves étaient exclus par la règle `*.log` du `.gitignore` | exception `!preuves/**/*.log` pour versionner les preuves exigées | 10 min |
| 03.12.2026 | Comparaison des deux versions sans mélanger les données | worktree du tag `v0-initial`, ports `3100`/`5273`, base `tasktimer_initial` | 25 min |
| 03.12.2026 | Le `charte.png` fourni n'était pas une capture de l'application | remplacement par `P-11` (capture réelle) et ajout de 17 autres captures | 30 min |

## 5. Succès et points marquants

- La reproduction des 14 anomalies initiales est intégralement reproductible par `curl` et par
  les tests ; aucune hypothèse n'a été présentée comme un défaut constaté.
- Les 22 échecs de la version initiale ont tous été rejoués **sans modifier leur attendu**
  après correction, ce qui rend la comparaison avant/après défendable.
- Un garde-fou empêche toute campagne destructive de viser la base de démonstration.
- Les captures d'écran sont produites par un vrai navigateur sur l'application en cours
  d'exécution, pour les deux versions et sur le même jeu de données.
- La performance a été mesurée avec un seuil fixé **avant** exécution. La campagne finale du
  11.12.2026 donne p95 = 71,27 ms (initiale) et 72,58 ms (corrigée), très en deçà du seuil de
  300 ms : les corrections étaient fonctionnelles, pas de tenue en charge.

## 6. Bilan critique

**Ce qui a bien fonctionné** : l'ordre « comprendre, tester, corriger » et un socle de tests
automatisés écrit avant toute correction. Sans lui, la correction de B-01 à B-08 puis de B-09 à
B-14 n'aurait pas pu être validée en non-régression en moins d'une heure.

**Ce qui a coûté du temps** : l'absence de navigateur. Elle a imposé une seconde passe sur
l'analyse d'interface et un report des preuves visuelles. Leçon retenue : vérifier
l'environnement de capture **avant** de conclure une analyse d'interface.

**Ce que je ferais différemment** : un commit par anomalie (le cahier des charges le
recommande) plutôt qu'un commit par lot, pour une traçabilité encore plus directe entre
`B-xx`, le diff et le test de vérification ; et l'écriture des captures dès la phase d'analyse
plutôt qu'après correction.

**Limites assumées** : couverture des branches d'erreur partielle, mesure de performance
mono-machine, pas de test de concurrence d'écriture, pas de test mobile ni d'accessibilité
complète — tous hors périmètre du cahier des charges.
