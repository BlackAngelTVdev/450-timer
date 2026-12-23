# PLAN_DE_TEST.md — TaskTimer (module 450)

Plan de test exécuté aux étapes 4 et 5 du cahier des charges.
Version 1.1 — 11.12.2026 (campagne finale initiale puis corrigée).

Chaque cas porte un identifiant stable (`TC-U`, `TC-I`, `TC-E`, `TC-P`, `TC-S`), l'exigence ou le
risque couvert, les préconditions et données, les étapes, le résultat attendu **fixé avant
exécution**, le résultat observé sur la version initiale (tag `v0-initial`) puis sur la version
corrigée, le statut et la preuve.

Statuts : **OK** (observé = attendu) · **Échec** (observé ≠ attendu, défaut détecté) · **NEx**
(non exécuté). Un échec qui révèle une anomalie est un résultat de test valide, pas une erreur du
test.

Preuves versionnées :

| Preuve | Fichier |
|---|---|
| Exécution backend, version initiale | `preuves/initial/backend-tests.log` |
| Exécution E2E, version initiale | `preuves/initial/e2e.log` |
| Performance, version initiale | `preuves/initial/perf.json` |
| Exécution backend, version corrigée | `preuves/corrige/backend-tests.log` |
| Exécution E2E, version corrigée | `preuves/corrige/e2e.log` |
| Performance, version corrigée | `preuves/corrige/perf.json` |
| Capture de la charte (UI corrigée) | `preuves/corrige/charte.png` |
| Couverture de code | `preuves/corrige/coverage.log` |
| Captures réelles, interface initiale (8) | `preuves/initial/captures/P-21`…`P-28` |
| Captures réelles, interface corrigée (10) | `preuves/corrige/captures/P-11`…`P-20` |

Les captures sont produites par Chromium sur l'application démarrée
(`node e2e/capture-evidence.mjs corrected|initial`), jamais par génération de HTML :
index complet et légendes dans `RAPPORT.md` §10.1.

La campagne de la version initiale est rejouable telle quelle :
`./scripts/campagne-initiale.sh backend|e2e|perf|all` extrait le tag `v0-initial` dans un
worktree Git (`.data/campagne-initiale`), y injecte les tests de `main` et réécrit les
journaux `preuves/initial/*` avec l'horodatage réel de l'exécution.

---

## 1. Architecture des tests

| Fichier | Contenu | Exécution |
|---|---|---|
| `backend/vitest.config.js` | configuration Vitest, base éphémère, garde-fou `tasktimer_test` | — |
| `backend/test/helpers/db.js` | démarrage/arrêt MongoDB éphémère, comptage, vidage | — |
| `backend/test/fixtures/seed.js` | jeux J1, J2, J6 | — |
| `backend/test/unit/validation.test.js` | TC-U-01 à TC-U-06 | `npm run test:unit` |
| `backend/test/integration/tasks.api.test.js` | TC-I-01 à TC-I-10 | `npm run test:integration` |
| `backend/test/security/injection.test.js` | TC-S-01 | `npm run test:security` |
| `e2e/tests/tasks.spec.js` | TC-E-01 à TC-E-05 | `npm run test:e2e` |
| `backend/test/perf/load.js` + `server.mjs` | TC-P-01 | `npm run test:perf` |
| `backend/test/support/e2e-server.mjs` | API + base éphémère pour les E2E | lancé par Playwright |

Règle d'isolation : chaque fichier de test démarre sa propre instance MongoDB éphémère
(`mongodb-memory-server` avec le binaire local `.tools/mongodb/bin/mongod`), collection `tasks`
vidée avant chaque test. La base de démonstration `tasktimer` n'est jamais utilisée.

---

## 2. Tests unitaires — validation (CR-2)

Aucune I/O : ni base, ni réseau, ni DOM. Contrat attendu : `validateTaskPayload(payload)` renvoie
`{ ok: true }` ou `{ ok: false, error }`.

| ID | Exigence / risque | Données | Attendu | Observé initial | Observé corrigé | Statut initial → corrigé |
|---|---|---|---|---|---|---|
| TC-U-01 | CR-2 / R2 | `{title:'Préparer le rapport', priority:'medium', description:'Relire'}` | `ok === true` | `true` (booléen, pas d'objet résultat) | `ok === true` | Échec → OK |
| TC-U-02 | CR-2 / R2 | `{priority:'low'}` (titre absent) | `ok === false` | `true` | `ok === false` + `error` | Échec → OK |
| TC-U-03 | CR-2 / R2 | `{title:'   ', priority:'high'}` | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-04 | CR-2 / R2 | `{title:'Tâche', priority:'urgent'}` | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-05 | CR-2 / R2 | `{title:'Tâche'}` (priorité absente) | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-06 | CR-2 / R2 | titre + priorité valides, description absente puis `''` | `ok === true` dans les deux cas | `true` | `ok === true` | Échec → OK |

Cause des échecs initiaux (B-02) : `validateTaskPayload()` contenait `return true`.

---

## 3. Tests d'intégration API (CR-1, CR-2, CR-5, contrat API)

Base éphémère, application Express réelle via Supertest (aucun port ouvert).

| ID | Exigence / risque | Préconditions et données | Étapes | Attendu | Observé initial | Observé corrigé | Statut |
|---|---|---|---|---|---|---|---|
| TC-I-01 | CR-1 / R1 | base vide | `GET /api/tasks` | 200, `[]` | 200, `[]` | 200, `[]` | OK → OK |
| TC-I-02 | CR-1, CR-2 / R1 | base vide, `{title:'Préparer le rapport', priority:'medium', description:'Relire'}` | `POST /api/tasks` puis lecture base | 201, champs conformes, 1 document | 500 `{"error":"create failed"}`, 0 document | 201, 1 document | Échec → OK |
| TC-I-02b | CR-2 / R2 | `{title:'Sans description', priority:'low'}` | `POST` | 201, `description === ''` | 500 | 201, `description === ''` | Échec → OK |
| TC-I-03 | CR-2 / R2 | `{title:'   ', priority:'medium'}` | `POST`, comptage | 400 + `error`, 0 document | 500 (cast B-01), 0 document | 400, 0 document | Échec → OK |
| TC-I-04 | CR-2 / R2 | `{title:'Tâche', priority:'urgent'}` | `POST`, comptage | 400, 0 document | 500 (cast B-01), 0 document | 400, 0 document | Échec → OK |
| TC-I-05 | CR-1 / R1 | J1 (1 tâche) | `PUT` avec titre/priorité/description | 200, champs remplacés, persistance | 500 `update failed` | 200, persistance vérifiée | Échec → OK |
| TC-I-06 | CR-5 / R6 | J1, `createdAt`/`updatedAt` imposés à `2020-01-01` | `PUT` | 200 ; `createdAt` inchangé ; `updatedAt` > date initiale | 500 (B-01/B-05), dates non vérifiables | 200, `createdAt` conservé, `updatedAt` actualisé | Échec → OK |
| TC-I-07 | contrat API / R8 | `PUT /api/tasks/abc` puis id ObjectId inconnu | 2 requêtes | 400 puis 404 + `error` | 400 puis **200 `null`** | 400 puis 404 | Échec → OK |
| TC-I-08 | CR-1 | J1 | `DELETE` | 204 sans corps, 0 document | 204, 0 document | 204, 0 document | OK → OK |
| TC-I-09 | contrat API / R8 | 1 tâche, id inconnu | `DELETE` | 404 + `error`, tâche conservée | **204** sans suppression | 404, tâche conservée | Échec → OK |
| TC-I-10 | contrat API / R7 | corps `{"title":` (JSON tronqué) | `POST` | 400 + `error`, 0 document | **200** `{"error":"Something went wrong"}` | 400 + `error` | Échec → OK |

Notes de lecture :
- Sur la version initiale, TC-I-03 et TC-I-04 renvoient `500` : la priorité textuelle déclenche
  le cast B-01 avant toute écriture. L'absence de validation est démontrée par TC-U-01…06 et
  par P-03 (`POST {}` → `201`, priorité par défaut `1`) et P-04 (`POST {priority:2}` sans titre
  → `201`).
- Le `500` de TC-I-06 sur la version initiale ne démontre pas à lui seul l'altération des
  dates ; B-05 est prouvée par P-05 (`PUT` valide → `200`, dates client acceptées).

---

## 4. Tests E2E — interface réelle (CR-1, CR-2, CR-3, CR-4, CR-6)

Interface Vue servie par Vite (`5173`), API réelle (`3000`), base éphémère réinitialisée par test.
Navigateur Chromium piloté par Playwright, mode headless.

| ID | Exigence / risque | Préconditions et données | Étapes | Attendu | Observé initial | Observé corrigé | Statut |
|---|---|---|---|---|---|---|---|
| TC-E-01 | CR-1, CR-4 / R1, R3, R14 | base vide ; chargement initial aussi couvert par TC-E-03/04 (tâche préchargée visible à l'ouverture, sans clic) | ouvrir l'interface, saisir « Préparer le rapport », priorité Moyenne, description, cliquer « + Ajouter une tâche », recharger | la liste se charge à l'ouverture ; la tâche apparaît, 1 document en base, toujours là après rechargement | liste vide au démarrage (B-14) ; bouton français absent (interface en anglais) ; création non persistée (API 500) | tâche affichée, 1 document, persistée après rechargement | Échec → OK |
| TC-E-02 | CR-2, CR-4 / R3, R11 | titre `"   "` | cliquer « + Ajouter une tâche », contrôler le champ titre | message « Erreur : … » visible, liste vide, saisie conservée | aucun message, liste modifiée de façon optimiste | erreur affichée, liste vide, 0 document, saisie conservée (`toHaveValue('   ')`) | Échec → OK |
| TC-E-03 | CR-1, CR-4, CR-6 / R4 | J1 « Tâche initiale » | cliquer « Modifier », vider le titre, « Enregistrer », puis saisir un titre valide et recharger | erreur affichée **dans la ligne** (CR-6) ; nouveau titre persisté | `PUT /api/tasks/0` → 400, affichage modifié sans persistance ; erreur au-dessus de la liste | erreur dans la ligne, nouveau titre affiché et persisté | Échec → OK |
| TC-E-04 | CR-1 / R5 | J1 « À supprimer » | cliquer « Supprimer », recharger | tâche retirée de la liste et de la base | `DELETE` envoyé en `GET` → 200 `null`, tâche réapparaît | tâche supprimée, 0 document, message « Aucune tâche pour le moment. » | Échec → OK |
| TC-E-05 | CR-3, CR-6 / R9, R10 | J2 (1 tâche `medium`) | contrôler libellés, couleurs et police calculées, survoler le bouton principal | libellés français ; bouton `rgb(0,123,255)` et survol `rgb(0,86,179)` ; police Arial ou Roboto 14 px ; erreurs `rgb(193,18,31)` sur `rgb(255,238,240)` | libellés anglais, bouton vert `#2ecc71` sans survol, Times New Roman 12 px, erreur `#333` | conforme, survol vérifié ; capture `preuves/corrige/charte.png` | Échec → OK |

---

## 5. Test de performance — TC-P-01

| Paramètre | Valeur |
|---|---|
| Cible | `GET /api/tasks` |
| Jeu de données | J6 — 200 tâches (`low`/`medium`/`high`) |
| Charge | 20 connexions keep-alive, 20 s, pipeline 1 |
| Environnement | même machine, serveur seul (processus séparé du client), MongoDB éphémère |
| Seuil fixé avant mesure | p95 < 300 ms, taux d'erreur < 1 %, aucune réponse non-200 |
| Preuve | `preuves/initial/perf.json`, `preuves/corrige/perf.json` |

| Version | Requêtes | req/s | p95 | Erreurs | Statut |
|---|---|---|---|---|---|
| Initiale (`v0-initial`) | 7 408 | 369,6 | 71,27 ms | 0 % | OK |
| Corrigée | 7 337 | 366,0 | 72,58 ms | 0 % | OK |

Les deux versions respectent largement le seuil ; l'écart entre elles (1,3 ms sur le p95) est
inférieur à la variabilité d'une mesure mono-machine. Les corrections étaient fonctionnelles
et n'ont pas modifié la tenue en charge. Mesures du 11.12.2026, initiale puis corrigée, dans le
même environnement. Aucun seuil universel n'est imposé par le CDC.

---

## 6. Test de sécurité — TC-S-01

| Paramètre | Valeur |
|---|---|
| Données | `{}`, `{title:'   '}`, `{priority:'DROP TABLE tasks'}`, `{title:{$ne:null}}`, `{title:['a']}`, `{priority:{$ne:null}}` ; puis `PUT` avec `_id`, `createdAt`, `updatedAt`, `isAdmin` injectés |
| Procédure | relever l'état complet de la collection, envoyer les requêtes, comparer l'état après |
| Attendu | 400 sur les données invalides, aucune écriture, dates serveur non modifiables, aucun détail interne |
| Observé initial | 201 et création pour plusieurs payloads invalides ; `createdAt` client accepté |
| Observé corrigé | 400 systématique, collection identique, `createdAt` conservé, `updatedAt` actualisé, champ inconnu ignoré |
| Statut | Échec → OK — preuve `preuves/*/backend-tests.log` |

---

## 7. Synthèse

| Niveau | Cas | Réussis initial | Échoués initial | Réussis corrigé |
|---|---|---|---|---|
| Unitaire | 6 | 0 | 6 | 6 |
| Intégration API | 11 | 2 | 9 | 11 |
| E2E | 5 | 0 | 5 | 5 |
| Performance | 1 | 1 | 0 | 1 |
| Sécurité | 2 assertions | 0 | 2 | 2 |
| **Total** | **24 cas / 25 exécutions** | **3** | **22** | **25** |

Décompte : 6 unitaires + 11 d'intégration + 5 E2E + 1 de performance + `TC-S-01` (2 assertions)
= 24 cas identifiés, 25 exécutions automatisées.

Les 22 échecs initiaux correspondent aux anomalies B-01 à B-14 ; aucun n'est imputable à une
erreur de conception du test (chaque cas a été rejoué tel quel après correction, sans modification
de son attendu).

Résultats effectivement mesurés le 11.12.2026, dans cet ordre : version initiale **17 tests
backend en échec, 2 réussis** (`preuves/initial/backend-tests.log`) et **0/5 E2E**
(`preuves/initial/e2e.log`) ; puis version corrigée **19/19**
(`preuves/corrige/backend-tests.log`), **5/5** (`preuves/corrige/e2e.log`),
**78,7 %** de couverture toutes fichiers, helpers et fixtures inclus
(`preuves/corrige/coverage.log`), et **79,74 %** sur le code applicatif `src/` seul, hors
helpers, fixtures et points d'entrée (`preuves/corrige/coverage-src.log`).

Limite assumée : sur la version initiale, les 5 parcours E2E échouent d'abord sur des
sélecteurs français absents (B-12) ; le défaut métier est prouvé séparément par les requêtes
`curl` P-01…P-10, les tests d'intégration et les captures P-21…P-28.
