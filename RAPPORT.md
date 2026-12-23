# Rapport final — TaskTimer

**Module 450 (ETML / DevFactory) — Évaluation QA de l'application TaskTimer**

Ce document est le rapport final du module 450. La fiche ci-dessous donne l'auteur, la classe, l'enseignant et la version du document.

| | |
|---|---|
| Nom(s) | Damien Rochat |
| Classe | CID3B |
| Enseignant | M. Lymberis |
| Date | 18.12.2026 |
| Version du document | v5.8.58a7 |

## Sommaire

1. Introduction et contexte
2. Mise en place de l'environnement
3. Analyse initiale de l'application
4. Concept de test
5. Stratégie et plan de test
6. Implémentation et exécution des tests
7. Résultats et analyse
8. Corrections et vérification
9. Conclusion et bilan
10. Annexes et fichiers remis

> La pagination est calculée à l'export : couverture page 1, sommaire page 2, puis une
> section par page. Les numéros affichés dans `RAPPORT.pdf` sont donc toujours à jour
> (`npm run rapport:pdf`, §10).

---

## 1. Introduction et contexte

TaskTimer est une application de gestion de tâches fournie par DevFactory en version
« buggée » : un backend Node.js / Express / Mongoose, un frontend Vue 3 / Vite et une base
MongoDB. Elle permet de lister, créer, modifier et supprimer des tâches décrites par un titre,
une priorité (`low` / `medium` / `high`) et une description facultative.

Le mandat confié est celui d'un ingénieur QA : comprendre l'application, en identifier les
écarts par rapport aux exigences de réception CR-1 à CR-6 et au contrat API de référence,
planifier et automatiser des tests, exécuter ces tests sur la version initiale, puis corriger
et vérifier les anomalies en conservant les preuves avant/après.

La démarche imposée par le cahier des charges est **comprendre avant de tester, tester avant
de corriger**. Elle structure ce rapport : analyse (§3), concept et stratégie (§4 et §5),
automatisation et exécution (§6), résultats (§7), corrections et non-régression (§8).

Périmètre couvert : l'API `/api/tasks` (CR-1, CR-2, CR-4, CR-5, contrat §4), l'interface
Vue (CR-1, CR-3, CR-4, CR-6), la cohérence interface ↔ API, un test de performance et un test
de sécurité. Hors périmètre : authentification, multi-utilisateurs, `GET /api/tasks/:id`,
responsive et accessibilité complète — justifications au §4.2 (voir `docs/TESTING.md`).

Tous les identifiants employés dans ce rapport sont stables et repris dans les autres
livrables : `CR-x` (exigences), `R-x` (risques), `B-xx` (anomalies), `TC-xxx` (cas de test),
`P-xx` (preuves).

---

## 2. Mise en place de l'environnement

### 2.1 Matériel, système, versions et outils

Le tableau ci-dessous récapitule le poste de travail et les versions réellement utilisés pour l'analyse, les tests et les corrections.

| Élément | Valeur constatée |
|---|---|
| OS | FWS Linux (base Arch-like)|
| Node.js / npm | `v26.13.1` / `12.2.3` |
| MongoDB | 7.0.14, binaire local non versionné dans `.tools/mongodb`, données dans `.data/mongo` |
| Backend | Express 4.19, Mongoose 8.6, `cors`, `dotenv`, `morgan` |
| Frontend | Vue 3.4, Vite 5.4.21 |
| Tests | Vitest 5.1 + `@vitest/coverage-v8`, Supertest 7.3, `mongodb-memory-server` 11.4 |
| E2E / captures | Playwright 1.65.1, Chromium 159.0.8154.6 (téléchargé dans `.tools/playwright`) |
| Éditeur | VS Code / terminal |
| Ports | API `3000`, interface `5173`, MongoDB `27017` |

### 2.2 Installation et lancement du backend, du frontend et de MongoDB

Le backend et le frontend s'installent séparément (`npm install` dans `backend/` et
`frontend/`). Un script unique, `./start.sh`, automatise l'ensemble :

```bash
cd x-Projets/TaskTimer_Bugged
./start.sh                 # MongoDB + API + interface ; Ctrl+C arrête les trois processus
SKIP_INSTALL=1 ./start.sh  # relance sans réinstallation
PORT=3001 WEB_PORT=5174 ./start.sh
```

Le script : installe les dépendances si `node_modules` manque, crée `backend/.env` depuis
`backend/.env.example`, démarre le `mongod` local **après avoir vérifié une vraie connexion
Mongoose** (et non seulement l'ouverture du port), attend que l'API écoute, puis démarre
Vite. Le démarrage manuel en deux terminaux reste possible :

```bash
cd backend  && cp .env.example .env && npm i && npm run dev
cd frontend && npm i && npm run dev
```

### 2.3 Variables d'environnement et base de test, sans secrets

Le tableau ci-dessous liste les fichiers de configuration liés à l'environnement, avec leur contenu et leur versionnage.

| Fichier | Contenu (aucun secret) | Versionné |
|---|---|---|
| `backend/.env` | `MONGODB_URI=mongodb://127.0.0.1:27017/tasktimer`, `PORT=3000` | non (`.gitignore`) |
| `backend/.env.example` | mêmes clés, valeurs de développement | oui |
| `backend/vitest.config.js` | force `MONGODB_URI=.../tasktimer_test` pour toute la suite | oui |

Isolation des données, exigée par le cahier des charges :

- **base de démonstration** `tasktimer` : utilisée uniquement pour l'exploration manuelle ;
- **base de test** `tasktimer_test` : tests d'intégration et de sécurité, instance MongoDB
  éphémère par fichier de test (`mongodb-memory-server` avec le binaire local), collection
  `tasks` vidée avant chaque test ;
- **base E2E** : instance éphémère supplémentaire, URI écrite dans `e2e/.mongo-uri`
  (non versionné) par `backend/test/support/e2e-server.mjs`.

Un garde-fou dans `backend/test/support/e2e-db.mjs` et `backend/test/helpers/db.js` compare le
nom exact de la base dans l'URI (`new URL(uri).pathname`) et refuse tout nom différent de
`tasktimer_test` : une campagne destructive ne peut pas viser la base de démonstration.

### 2.4 Vérification du démarrage de l'API et de l'interface, avec preuves

```
[start] MongoDB répond sur 127.0.0.1:27017
[start] Démarrage du backend sur http://localhost:3000
[start] Démarrage du frontend sur http://localhost:5173
$ curl -s -o /dev/null -w '%{http_code}' localhost:3000/api/tasks   → 200
$ curl -s -o /dev/null -w '%{http_code}' localhost:5173/            → 200
```

Preuves : `preuves/initial/backend-tests.log` (exécution sur la version initiale),
`preuves/corrige/backend-tests.log` et `preuves/corrige/coverage.log` (version corrigée),
`preuves/*/e2e.log` (parcours navigateur), `preuves/*/perf.json` (performance) et les
captures `preuves/*/captures/` (§10).

### 2.5 Difficultés et solutions

Le tableau ci-dessous récapitule les difficultés rencontrées lors de la mise en place et la solution appliquée pour chacune.

| Difficulté | Solution appliquée |
|---|---|
| Aucun paquet MongoDB pour l'OS (`apt` absent, `sudo` verrouillé) | archive officielle 7.0.14 décompressée dans `.tools/mongodb`, lancée par `start.sh` |
| Port ouvert ≠ MongoDB prêt (un `mongod` en cours d'arrêt gardait `27017`) | test de connexion Mongoose réel avant de démarrer l'API |
| Deux serveurs à piloter, arrêts partiels | `start.sh` démarre et arrête les trois processus, `trap` sur `EXIT/INT/TERM` |
| Aucun navigateur installé sur la machine | Chromium installé **dans le projet** (`.tools/playwright`, non versionné) et piloté par Playwright |
| Téléchargement réseau du navigateur lent / instable | installation reprenable, chemin d'installation figé par `PLAYWRIGHT_BROWSERS_PATH`, binaire réutilisé ensuite hors ligne |
| `shellcheck` absent | `start.sh` validé par exécution réelle : démarrage à froid puis arrêt propre |
| Deux versions à comparer sans mélange de données | worktree Git du tag `v0-initial` sur des ports et une base dédiés (`3100`/`5273`, `tasktimer_initial`) |

---

## 3. Analyse initiale de l'application

### 3.1 Description des composants et exploration de l'UI et de l'API

Le tableau ci-dessous décrit les composants de l'application et leur rôle constaté lors de l'exploration.

| Composant | Fichier | Rôle constaté |
|---|---|---|
| Point d'entrée API | `backend/src/index.js` | connexion MongoDB puis `app.listen(PORT)` |
| Application Express | `backend/src/server.js` | `cors`, `express.json`, `morgan`, routeur `/api/tasks`, handler d'erreurs |
| Routeur | `backend/src/routes/tasks.js` | `GET /`, `GET /:id`, `POST /`, `PUT /:id`, `DELETE /:id` |
| Service | `backend/src/services/taskService.js` | accès Mongoose (`lean()` en lecture) |
| Modèle | `backend/src/models/task.js` | schéma `title`, `description`, `priority`, `createdAt`, `updatedAt`, `dueDate` |
| Validation | `backend/src/utils/validation.js` | `validateTaskPayload(payload)` |
| Interface | `frontend/src/App.vue` | formulaire de création, liste, édition en ligne, suppression, messages d'erreur |

Exploration manuelle (25.11.2026) : la liste se charge vide, la création d'une tâche par
l'interface échoue silencieusement, et l'API répond `500` sur un `POST` pourtant conforme au
contrat. La lecture du code explique ces symptômes (modèle en `Number`, validation inopérante,
interface en anglais, styles hors charte).

<figure>
<img src="preuves/initial/captures/P-21-ui-initiale-liste-vide.png" alt="P-21 — interface initiale au démarrage, liste vide malgré trois tâches en base">
<figcaption><strong>Figure 1 — P-21.</strong> Version initiale au démarrage : « No tasks yet. » alors que trois tâches existent en base (B-14) ; libellés anglais (B-12), police serif 12 px et boutons verts hors charte (B-13).</figcaption>
</figure>

### 3.2 Anomalies observées avant les tests automatisés

14 anomalies confirmées au total : B-01 à B-13 du 25 au 27.11.2026, puis B-14 le 03.12.2026
lors de la vérification visuelle de l'interface. Le tableau donne l'essentiel de chaque
reproduction ; les fiches complètes (préconditions, environnement, transcription des échanges)
sont dans `docs/ANALYSE.md` §3.

| ID | Type | Étapes de reproduction | Attendu | Observé | Preuve | Gravité |
|---|---|---|---|---|---|---|
| B-01 | modèle / API | `POST` avec `{title:'Test', priority:'medium'}` | `201` + objet créé | `500` `{"error":"create failed"}`, 0 document | P-01 | Bloquante / Haute |
| B-02 | validation | appeler `validateTaskPayload()` avec un titre vide | `{ok:false}` | `true` inconditionnel | P-02 | Élevée / Haute |
| B-03 | API `POST` | `POST {}` | `400` sans écriture | `201`, tâche sans titre créée | P-03 | Élevée / Haute |
| B-04 | modèle | `POST {priority:2}` sans titre | `400` | `201` malgré `required` | P-04 | Élevée / Haute |
| B-05 | modèle / service | `PUT` avec `createdAt`/`updatedAt` à `2020-01-01` | dates serveur, `updatedAt` actualisé | dates client acceptées | P-05 | Élevée / Moyenne |
| B-06 | API `PUT` | `PUT /api/tasks/<ObjectId inconnu>` | `404` | `200 null` | P-06 | Moyenne / Moyenne |
| B-07 | API `DELETE` | `DELETE /api/tasks/<ObjectId inconnu>` | `404` | `204` sans suppression | P-07 | Moyenne / Moyenne |
| B-08 | handler d'erreurs | `POST` avec `{"title":` (JSON tronqué) | `400` + `error` | `200` `Something went wrong` | P-08 | Moyenne / Moyenne |
| B-09 | interface | modifier un titre puis recharger la page | titre persisté | `PUT /api/tasks/0` → `400`, écran modifié sans persistance | P-09, P-25, P-26 | Élevée / Haute |
| B-10 | interface | supprimer une ligne puis recharger | ligne absente | `GET` au lieu de `DELETE` : la ligne revient | P-09, P-27, P-28 | Élevée / Haute |
| B-11 | interface | créer avec l'API en échec (`500`) | erreur visible, saisie conservée | succès affiché, saisie perdue | P-10, P-23, P-24 | Élevée / Haute |
| B-12 | interface | ouvrir l'interface | libellés et priorités en français | anglais (`Create`, `low/medium/high`) | P-10, P-21 | Faible / Moyenne |
| B-13 | interface | relever les styles calculés | boutons `#007BFF`, Arial 14 px, erreurs `#c1121f` | boutons verts, Times 12 px, erreurs `#333` | P-10, P-21 | Faible / Basse |
| B-14 | interface | ouvrir l'interface avec 3 tâches en base | liste chargée | « No tasks yet. » jusqu'au clic sur « Create task » | P-21, P-22 | Moyenne / Moyenne |

**Lecture des contradictions apparentes** : B-03 (`POST {}` → priorité par défaut numérique
`1`) et B-04 (`POST {priority:2}`) utilisent une priorité **numérique** pour isoler le défaut
de validation du titre. Avec une priorité textuelle, B-01 déclenche un `500` avant toute
écriture : c'est le cas de TC-I-03 et TC-I-04 sur la version initiale (§5.5 et §7.1).
L'absence de validation est donc prouvée par TC-U-01…06 et par P-03/P-04, pas par le statut
de TC-I-03/TC-I-04. B-01 reste **bloquante** pour l'utilisateur : les tests peuvent
précharger des tâches via le seed pour exercer `PUT`/`DELETE`, mais aucune création n'est
possible depuis l'application ni depuis l'API.

**Aucune anomalie n'a été infirmée.** Chaque fiche contient préconditions, données, étapes,
attendu, observé, preuve, gravité et priorité justifiée (`docs/ANALYSE.md` §3).

### 3.3 Hypothèses issues de la lecture de code, distinguées des anomalies reproduites

La règle appliquée est stricte : une hypothèse n'est promue « anomalie » qu'après reproduction
par exécution **ou** par lecture ciblée recoupée avec le comportement observé de l'API.

| Anomalie | Statut initial | Mode de confirmation |
|---|---|---|
| B-01 à B-08 | reproduite | exécution `curl` sur `tasktimer_test` (P-01…P-08) |
| B-09, B-10 | reproduite (API) | requêtes réellement émises par l'interface rejouées (P-09) |
| B-11 | reproduite | lecture du code + recoupement avec B-01 (P-10) |
| B-12, B-13 | confirmée par lecture | template et `<style>` de `App.vue` (P-10), confirmées visuellement ensuite |
| B-14 | reproduite | absence de `onMounted` dans `App.vue`, confirmée à l'écran |

Les anomalies d'interface ont été **volontairement reconfirmées visuellement** après
installation d'un navigateur (§6.5) : les captures `P-21` à `P-28` remplacent la lecture de
code comme preuve définitive. Aucune hypothèse de départ n'a été conservée sans preuve.

---

## 4. Concept de test

### 4.1 Objectifs

1. Vérifier la conformité aux exigences CR-1 à CR-6 et au contrat API (codes HTTP, corps,
   persistance).
2. Rendre chaque anomalie reproductible et prouvée.
3. Prioriser par le risque utilisateur et le risque de données.
4. Automatiser un socle reproductible (unitaire, intégration, E2E) exécutable en une commande.
5. Prouver l'amélioration par des résultats avant/après et une non-régression complète.

### 4.2 Périmètre et exclusions

Inclus : `GET/POST/PUT/DELETE /api/tasks`, validation, codes HTTP, dates serveur, persistance,
interface (création, affichage, modification, suppression, erreurs), cohérence UI ↔ API,
performance de `GET /api/tasks`, sécurité des entrées.

Exclus et justifiés : `GET /api/tasks/:id` (hors périmètre obligatoire), champ `dueDate`
(absent du contrat et de l'interface), authentification et multi-utilisateurs (inexistants),
responsive (non exigé), accessibilité complète (seuls contrastes et police de l'annexe A
sont contrôlés). Détail : `docs/TESTING.md` §2.2.

### 4.3 Types et niveaux de tests

Le tableau ci-dessous récapitule les cinq niveaux de tests retenus, leur outil et ce que chacun isole.

| Niveau | Outil | Portée | Ce qu'il isole |
|---|---|---|---|
| Unitaire | Vitest | `validateTaskPayload()` | base, réseau, DOM |
| Intégration API | Vitest + Supertest | Express + Mongoose + MongoDB éphémère | port réseau, interface |
| E2E | Playwright + Chromium | interface réelle + API réelle + base éphémère | rien : parcours utilisateur complet |
| Performance | script Node (`test/perf`) | `GET /api/tasks` sous charge | client et serveur séparés |
| Sécurité | Vitest + Supertest | entrées hostiles, intégrité de la base | interface |

### 4.4 Risques, impacts et liens avec les anomalies

Le tableau ci-dessous relie chaque risque à ses impacts utilisateur, aux anomalies associées et à son niveau.

Le registre complet (14 risques) est celui de `docs/TESTING.md` §4 ; le tableau reprend les
mêmes identifiants pour que les renvois de §5.5, §6 et §7 restent cohérents.

| Risque | Impact utilisateur / données | Anomalies | Niveau |
|---|---|---|---|
| R1 — tâche valide impossible à créer | fonction essentielle inutilisable, produit non démontrable | B-01, B-02, B-03 | Critique |
| R2 — données invalides acceptées | base polluée, titres vides, priorités hors contrat | B-02, B-03, B-04 | Élevé |
| R3 — succès affiché sans persistance | l'utilisateur croit avoir enregistré ; perte silencieuse | B-11 | Élevé |
| R4 — modification non persistée | travail perdu au rechargement | B-09 | Élevé |
| R5 — suppression non persistée | la tâche réapparaît ; suppression impossible | B-10 | Élevé |
| R6 — dates non maîtrisées | historique et tri faussés | B-05 | Moyen |
| R7 — erreurs masquées | diagnostic impossible, `200` sur erreur | B-08 | Moyen |
| R8 — identifiants inconnus | contrat API violé, clients trompés | B-06, B-07 | Moyen |
| R9 — libellés non français | exigence CR-3 non satisfaite | B-12 | Faible |
| R10 — charte non respectée | exigence CR-6 non satisfaite | B-13 | Faible |
| R11 — validation absente côté client | expérience dégradée, requêtes inutiles | B-11, B-02 | Moyen |
| R12 — dégradation du temps de réponse de `GET /api/tasks` | interface lente, perception de panne | — (mesure) | Faible / Moyen |
| R13 — entrée malveillante ou invalide modifiant les données | intégrité des données compromise | B-02, B-03 | Élevé |
| R14 — liste jamais chargée au démarrage | l'utilisateur croit n'avoir aucune tâche | B-14 | Moyen |

### 4.5 Ressources, données et environnement de test

Jeux de données réinitialisables : **J0** base vide, **J1** une tâche valide, **J2** une tâche
par priorité, **J6** 200 tâches pour la performance. Chaque test part d'un état connu
(collection vidée, insertion contrôlée), ce qui rend les résultats reproductibles.
Environnement : machine unique, base éphémère, aucun accès à la base de démonstration.

### 4.6 Critères d'entrée et de sortie mesurables

**Entrée** : application démarrable en une commande, suite exécutable (`npm run test:all`),
base de test isolée disponible, jeux de données définis.

**Sortie** : les critères ci-dessous sont mesurables et chacun renvoie à une preuve.

| Critère de sortie | Cible | Mesure |
|---|---|---|
| Suite backend au vert | 100 % des tests | `preuves/corrige/backend-tests.log` |
| Parcours E2E au vert | 5/5 | `preuves/corrige/e2e.log` |
| Couverture du code applicatif `src/` (hors helpers, fixtures et points d'entrée) | ≥ 75 % des instructions | `preuves/corrige/coverage-src.log` |
| Couverture toutes fichiers (indicateur brut) | documentée, sans cible | `preuves/corrige/coverage.log` |
| Performance | p95 < 300 ms, erreurs < 1 % | `preuves/*/perf.json` |
| Sécurité | 0 écriture sur entrée invalide | `preuves/*/backend-tests.log` |
| Anomalies haute priorité | corrigées **et** retestées | §8 |

---

## 5. Stratégie et plan de test

### 5.1 Approche basée sur les risques et priorisation justifiée

L'ordre de correction suit le risque, pas la facilité :

1. **R1 — CRUD** : la création est impossible pour l'utilisateur ; B-01 reste bloquante.
2. **R2 — validation** : protège la base de données.
3. **R3/R4/R5 — cohérence interface ↔ API** : protège le travail de l'utilisateur.
4. **R6/R7/R8 — contrat API** : dates, erreurs, identifiants inconnus.
5. **R9/R10/R11/R13/R14** : affichage, validation client, sécurité et chargement initial.

L'ordre des **tests** est distinct de l'ordre des **corrections** : les tests d'intégration et
E2E insèrent les tâches via le seed (J1, J2) et peuvent donc exercer `PUT`/`DELETE` et les
parcours d'édition/suppression même quand la création échoue. Seule la création utilisateur
est impossible avant B-01 ; un échec de création ne rend pas les autres parcours inobservables.
Corriger B-01 en premier évite cependant de confondre son `500` avec les autres défauts
(notamment la validation du titre, cf. §5.5).

### 5.2 Outils et justification

Le tableau ci-dessous présente les outils retenus et la justification de chacun.

| Outil | Justification |
|---|---|
| Vitest | même écosystème que Vite, exécution rapide, couverture v8 intégrée |
| Supertest | teste l'application Express réelle sans ouvrir de port : pas de conflit, résultats stables |
| `mongodb-memory-server` | base éphémère par fichier de test, isolation stricte, binaire MongoDB local imposé |
| Playwright + Chromium | seul moyen de prouver CR-3, CR-4, CR-6 et les anomalies d'interface ; captures d'écran et traces intégrées |
| `@vitest/coverage-v8` | couverture exploitable sans instrumentation manuelle |
| Script Node de charge | protocole reproductible, pas de dépendance externe |

### 5.3 Ordre d'exécution et justification

`test:unit` → `test:integration` → `test:security` → `test:e2e` → `test:perf`.
Du plus isolé au plus intégré : un échec unitaire explique immédiatement les échecs
d'intégration en cascade ; la performance est mesurée en dernier, sur une application
stabilisée, pour éviter de mesurer un état transitoire.

### 5.4 Scénarios couvrant CRUD, erreurs et limites pertinentes

Couverture des parcours nominaux (création, lecture, modification, suppression), des erreurs
attendues (titre vide, priorité hors contrat, JSON tronqué, identifiant mal formé, identifiant
inconnu, erreur interne) et des limites pertinentes (titre composé d'espaces, description
absente ou vide, dates imposées par le client, champs inconnus injectés).

### 5.5 Cas de test détaillés et conditions de réussite

Les 24 cas (`TC-U-01…06`, `TC-I-01…10` dont `TC-I-02b`, `TC-E-01…05`, `TC-P-01`, `TC-S-01`)
sont détaillés ci-dessous puis dans `docs/PLAN_DE_TEST.md` : identifiant, exigence/risque,
préconditions et données, étapes, attendu, observé initial, observé corrigé, statut et preuve.

#### Tests unitaires — `utils/validation.js`

Six cas vérifient la validation des données, sans base ni réseau. Le tableau ci-dessous donne l'attendu et le résultat avant et après correction.

| ID | Exig. / risque | Données | Étapes | Attendu | Observé initial | Observé corrigé | Statut / preuve |
|---|---|---|---|---|---|---|---|
| TC-U-01 | CR-2 / R2 | `{title:'Préparer le rapport', priority:'medium', description:'Relire'}` | appeler `validateTaskPayload` | `ok === true` | `true` (booléen au lieu d'un objet résultat) | `ok === true` | Échec → OK — `backend-tests.log` |
| TC-U-02 | CR-2 / R2 | `{priority:'low'}` | idem | `ok === false` | `true` | `ok === false` + `error` | Échec → OK |
| TC-U-03 | CR-2 / R2 | `{title:'   ', priority:'high'}` | idem | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-04 | CR-2 / R2 | `{title:'Tâche', priority:'urgent'}` | idem | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-05 | CR-2 / R2 | `{title:'Tâche'}` (priorité absente) | idem | `ok === false` | `true` | `ok === false` | Échec → OK |
| TC-U-06 | CR-2 / R2 | titre et priorité valides, description absente puis `''` | idem | `ok === true` dans les deux cas | `true` | `ok === true` | Échec → OK |

#### Tests d'intégration API — base éphémère, Supertest

Onze cas vérifient l'API sur une base éphémère avec Supertest. Le tableau ci-dessous compare les résultats avant et après correction.

| ID | Exig. / risque | Données | Étapes | Attendu | Observé initial | Observé corrigé | Statut / preuve |
|---|---|---|---|---|---|---|---|
| TC-I-01 | CR-1 / R1 | base vide | `GET /api/tasks` | `200 []` | `200 []` | `200 []` | OK → OK — `backend-tests.log` |
| TC-I-02 | CR-1, CR-2 / R1 | base vide, tâche valide | `POST` puis lecture base | `201`, champs conformes, 1 document | `500`, 0 document | `201`, 1 document | Échec → OK |
| TC-I-02b | CR-2 / R2 | `{title:'Sans description', priority:'low'}` | `POST` | `201`, `description === ''` | `500` | `201`, `description === ''` | Échec → OK |
| TC-I-03 | CR-2 / R2 | `{title:'   ', priority:'medium'}` | `POST`, comptage | `400`, 0 document | `500` (cast B-01), 0 document | `400`, 0 document | Échec → OK |
| TC-I-04 | CR-2 / R2 | `{title:'Tâche', priority:'urgent'}` | `POST`, comptage | `400`, 0 document | `500` (cast B-01), 0 document | `400`, 0 document | Échec → OK |
| TC-I-05 | CR-1 / R1 | J1 (1 tâche) | `PUT` titre/priorité/description | `200`, champs remplacés, persistance | `500` | `200`, persistance vérifiée | Échec → OK |
| TC-I-06 | CR-5 / R6 | J1, dates imposées à `2020-01-01` | `PUT` | `createdAt` inchangé, `updatedAt` actualisé | `500` (B-01/B-05), dates non vérifiables | `200`, dates serveur | Échec → OK |
| TC-I-07 | contrat / R8 | `PUT /abc` puis ObjectId inconnu | 2 requêtes | `400` puis `404` | `400` puis `200 null` | `400` puis `404` | Échec → OK |
| TC-I-08 | CR-1 | J1 | `DELETE` | `204` sans corps, 0 document | `204`, 0 document | `204`, 0 document | OK → OK |
| TC-I-09 | contrat / R8 | 1 tâche, id inconnu | `DELETE` | `404`, tâche conservée | `204` sans suppression | `404`, tâche conservée | Échec → OK |
| TC-I-10 | contrat / R7 | corps `{"title":` | `POST` | `400` + `error`, 0 document | `200` `Something went wrong` | `400` + `error` | Échec → OK |

Notes de lecture :
- Sur la version initiale, TC-I-03 et TC-I-04 reçoivent `500` : la priorité textuelle déclenche
  le cast B-01 avant toute écriture ; ils échouent sur le statut attendu (`400`) sans créer
  de document. L'absence de validation est prouvée par TC-U-01…06 et par P-03 (`POST {}` →
  `201`, priorité par défaut `1`) et P-04 (`POST {priority:2}` sans titre → `201`).
- TC-I-06 reçoit aussi `500` sur la version initiale ; ce `500` ne démontre pas à lui seul
  l'altération des dates. B-05 est prouvée par P-05 : un `PUT` avec priorité numérique aboutit
  à `200` et écrase `createdAt`/`updatedAt` côté client.

#### Parcours E2E — interface réelle et base éphémère

Cinq parcours vérifient l'interface réelle dans Chromium. Le tableau ci-dessous donne les étapes et le résultat avant et après correction.

| ID | Exig. / risque | Données | Étapes | Attendu | Observé initial | Observé corrigé | Statut / preuve |
|---|---|---|---|---|---|---|---|
| TC-E-01 | CR-1, CR-4 / R1, R3, R14 | base vide ; chargement initial aussi couvert par TC-E-03/04 (tâche préchargée visible sans clic) | saisir une tâche, cliquer « + Ajouter une tâche », recharger | liste chargée à l'ouverture, tâche persistée | liste vide (B-14), libellés anglais, création non persistée | tâche affichée, 1 document, persistée | Échec → OK — `e2e.log` |
| TC-E-02 | CR-2, CR-4 / R3, R11 | titre `"   "` | cliquer « + Ajouter une tâche », contrôler le champ titre | message visible, 0 document, saisie conservée | aucun message, liste modifiée | erreur affichée, 0 document, champ toujours `'   '` | Échec → OK |
| TC-E-03 | CR-1, CR-4, CR-6 / R4 | J1 « Tâche initiale » | modifier, vider le titre, enregistrer, puis titre valide, recharger | erreur dans la ligne ; nouveau titre persisté | `PUT /0` → `400`, écran modifié sans persistance | erreur dans la ligne, titre persisté | Échec → OK |
| TC-E-04 | CR-1 / R5 | J1 « À supprimer » | supprimer, recharger | tâche retirée de la liste et de la base | `GET` au lieu de `DELETE`, ligne de retour | supprimée, 0 document | Échec → OK |
| TC-E-05 | CR-3, CR-6 / R9, R10 | J2 (1 tâche `medium`) | contrôler libellés, styles calculés, survol | français, `#007BFF`/`#0056b3`, Arial ou Roboto 14 px, erreurs `#c1121f`/`#ffeef0` | anglais, bouton vert sans survol, Times 12 px | conforme, survol vérifié | Échec → OK — `charte.png` |

Notes de lecture :
- TC-E-01 part d'une base vide pour isoler la création ; le chargement initial de tâches déjà
  persistées (B-14) est démontré par TC-E-03 et TC-E-04 : la tâche insérée par le seed est
  attendue visible dès `page.goto('/')`, sans aucun clic.
- TC-E-02 vérifie la conservation effective de la saisie (`toHaveValue('   ')`) ; TC-E-05
  accepte Arial ou Roboto, les deux polices autorisées par l'annexe A.
- Limite assumée sur la version initiale : les 5 parcours E2E échouent d'abord sur des
  sélecteurs français absents (bouton « Create task » au lieu de « + Ajouter une tâche »,
  B-12). Un échec de sélecteur ne confirme pas à lui seul le défaut métier ; celui-ci est
  prouvé séparément par les requêtes `curl` P-01…P-10, les tests d'intégration et les
  captures P-21…P-28.

#### Performance et sécurité

Deux cas vérifient la tenue en charge et l'intégrité de la base. Le tableau ci-dessous donne le protocole, le seuil fixé avant mesure et les résultats.

| ID | Exig. / risque | Protocole | Attendu (seuil fixé avant mesure) | Observé initial | Observé corrigé | Statut / preuve |
|---|---|---|---|---|---|---|
| TC-P-01 | R12 | 200 tâches, 20 connexions, 20 s | p95 < 300 ms, taux d'erreur < 1 %, 0 réponse non-200 | 7 408 req, 369,6 req/s, p95 71,27 ms, 0 % d'erreur | 7 337 req, 366,0 req/s, p95 72,58 ms, 0 % d'erreur | OK → OK — `perf.json` |
| TC-S-01 | contrat / R13 | `{}`, titre vide, priorité hors liste, opérateurs, tableaux, puis `PUT` avec `_id`/`createdAt`/`updatedAt`/`isAdmin` ; comparaison de la collection avant/après | `400` sans écriture, dates serveur non modifiables, aucun détail interne | `201` et écritures pour plusieurs charges | `400` systématique, collection identique | Échec → OK — `backend-tests.log` |

Conditions de réussite : chaque cas a un **résultat attendu fixé avant exécution**, dérivé du
cahier des charges et non du comportement observé. Un test qui échoue parce qu'il détecte une
anomalie est un test réussi du point de vue de la conception.

---

## 6. Implémentation et exécution des tests

### 6.1 Architecture et fichiers des tests

Le tableau ci-dessous récapitule les fichiers de test et leur contenu.

| Fichier | Contenu |
|---|---|
| `backend/vitest.config.js` | configuration Vitest, base éphémère, garde-fou `tasktimer_test` |
| `backend/test/helpers/db.js` | démarrage/arrêt MongoDB éphémère, comptage, vidage |
| `backend/test/fixtures/seed.js` | jeux J1, J2, J6 |
| `backend/test/unit/validation.test.js` | 6 tests unitaires |
| `backend/test/integration/tasks.api.test.js` | 11 tests d'intégration API |
| `backend/test/security/injection.test.js` | 2 tests de sécurité |
| `backend/test/perf/load.js` + `server.mjs` | protocole de performance |
| `e2e/tests/tasks.spec.js` | 5 parcours E2E |
| `e2e/capture-evidence.mjs` | captures d'écran réelles des deux versions |

### 6.2 Commandes, configuration et préparation des données

```bash
npm install                 # racine : @playwright/test
npm --prefix backend install
npm --prefix frontend install
npx playwright install chromium        # une fois, dans .tools/playwright

npm test                    # suite backend complète (unitaire + intégration + sécurité)
npm run test:unit
npm run test:integration
npm run test:security
npm run test:e2e            # parcours navigateur
npm run test:perf           # performance
npm run test:all            # tout, dans l'ordre
```

Les données sont préparées par les tests eux-mêmes (collection vidée puis `seed`), jamais par
l'état laissé par une exécution précédente.

### 6.3 Tests unitaires

6 tests sur `validateTaskPayload()` : payload valide, titre absent, titre en espaces, priorité
invalide, priorité absente, description absente ou vide. Aucune I/O.
Résultat corrigé : **6/6**. Version initiale : **0/6** (la fonction retournait `true`).

### 6.4 Tests d'intégration API

11 tests via Supertest sur une base éphémère : liste vide, création valide, création sans
description, titre vide, priorité invalide, mise à jour, dates serveur, `PUT` sur identifiant
mal formé et inconnu, `DELETE` nominal et inconnu, JSON tronqué.
Résultat corrigé : **11/11**. Version initiale : **2/11**.

### 6.5 Tests E2E

5 parcours pilotés par Chromium sur l'interface réelle : création avec persistance après
rechargement, création invalide avec message et saisie conservée, modification persistée,
suppression retirée de la liste et de la base, libellés et charte vérifiés sur les styles
calculés (`rgb(0,123,255)`, Arial 14 px, erreurs `rgb(193,18,31)` sur `rgb(255,238,240)`).
Résultat corrigé : **5/5** (`preuves/corrige/e2e.log`). Version initiale : **0/5**
(`preuves/initial/e2e.log`) : sélecteurs français absents, liste non chargée au démarrage
(B-14), création non persistée.

<figure>
<img src="preuves/corrige/captures/P-11-liste-corrigee.png" alt="P-11 — interface corrigée, liste chargée et libellés français">
<figcaption><strong>Figure 2 — P-11.</strong> Version corrigée : liste chargée dès l'ouverture, libellés français, Arial 14 px, boutons <code>#007BFF</code> et priorité « Haute » (CR-3, CR-6, TC-E-05).</figcaption>
</figure>

### 6.6 Performance

Le tableau ci-dessous fixe le protocole de mesure de la performance avant toute exécution.

| Paramètre | Valeur |
|---|---|
| Cible | `GET /api/tasks` |
| Jeu | J6 — 200 tâches |
| Charge | 20 connexions keep-alive, 20 s |
| Seuil fixé **avant** mesure | p95 < 300 ms, taux d'erreur < 1 %, aucune réponse non-200 |
| Environnement | mêmes machine et base éphémère, client et serveur en processus séparés |

Le tableau ci-dessous compare les résultats des deux versions.

| Version | Requêtes | req/s | p95 | Erreurs | Statut |
|---|---|---|---|---|---|
| Initiale | 7 408 | 369,6 | 71,27 ms | 0 % | OK |
| Corrigée | 7 337 | 366,0 | 72,58 ms | 0 % | OK |

Seuil justifié : une API locale sans requête complexe répond en quelques dizaines de
millisecondes ; 300 ms au 95e centile laisse une marge pour 20 utilisateurs simultanés tout en
détectant une absence d'index ou une fuite de connexions. Protocole : pas de phase de chauffe
séparée ; les 200 tâches sont insérées avant l'exécution et le serveur répond avant le départ
des 20 connexions. Règle d'exclusion fixée avant les mesures : un essai est écarté si une
charge système externe non contrôlée est constatée pendant l'essai, et l'essai écarté est
conservé et signalé ; une mesure retenue par version.

Analyse : les deux versions respectent largement le seuil de 300 ms ; l'écart de 1,3 ms sur le
p95 est inférieur à la variabilité d'une mesure mono-machine. Les corrections étaient
fonctionnelles (validation, codes HTTP, interface) et n'ont pas modifié la tenue en charge :
le résultat est rapporté comme tel, sans conclure à un gain de performance. **Limites** : mesure
mono-machine, sensible à la charge du poste ; un essai réalisé pendant une charge système
externe élevée avait donné p95 = 466 ms. Il est conservé et écarté selon la règle ci-dessus,
ce qui illustre la variabilité. Le cahier des charges n'impose aucun seuil universel.

### 6.7 Sécurité

La procédure comporte deux volets distincts, qui ne testent pas le même comportement.

**Volet 1 — rejet d'entrées invalides** : relever l'état complet de la collection, envoyer
`{}`, `{title:'   ', priority:'medium'}`, `{title:'Tâche', priority:'DROP TABLE tasks'}`,
`{title:{$ne:null}, priority:'low'}`, `{title:['a'], priority:'low'}` et
`{title:'Tâche', priority:{$ne:null}}`, puis comparer. Attendu : `400` + `error`, aucune
trace de pile, collection **identique**.

**Volet 2 — champs supplémentaires sur un `PUT` valide** : envoyer un `PUT` valide avec `_id`
(autre ObjectId), `createdAt`, `updatedAt` et `isAdmin`. Attendu : `200` (l'opération est
valide), mais `_id` et `createdAt` inchangés, `updatedAt` actualisé par le serveur, `isAdmin`
absent du document. Il ne s'agit pas d'un rejet `400` : les champs inconnus ou serveur sont
ignorés.

Le tableau ci-dessous compare le résultat de la version initiale et de la version corrigée.

| Version | Résultat |
|---|---|
| Initiale | `201` et création pour plusieurs charges invalides ; `createdAt` client accepté |
| Corrigée | `400` sur toutes les entrées invalides, collection **identique** ; `PUT` valide → `200`, `_id`/`createdAt` inchangés, `updatedAt` actualisé, `isAdmin` ignoré |

État avant/après comparé dans `backend/test/security/injection.test.js` ; preuve :
`preuves/*/backend-tests.log` (statut **Échec → OK**).

### 6.8 Preuves

Le tableau ci-dessous récapitule les preuves d'exécution, la commande associée et leur statut.

| Type | Commande / procédure | Preuve | Statut |
|---|---|---|---|
| Backend initial | `npx vitest run` sur `v0-initial` | `preuves/initial/backend-tests.log` | 17 échecs / 2 réussis |
| Backend corrigé | `npm test` | `preuves/corrige/backend-tests.log` | 19/19 |
| Couverture toutes fichiers | `npx vitest run --coverage` | `preuves/corrige/coverage.log` | 78,7 % instructions |
| Couverture code applicatif `src/` | `npx vitest run --coverage` avec `--coverage.include` sur `server.js`, `models`, `routes`, `services`, `utils` | `preuves/corrige/coverage-src.log` | 79,74 % instructions |
| E2E initial | `playwright test` sur `v0-initial` | `preuves/initial/e2e.log` | 0/5 |
| E2E corrigé | `npm run test:e2e` | `preuves/corrige/e2e.log` | 5/5 |
| Performance | `npm run test:perf` | `preuves/*/perf.json` (+ `.log`) | OK |
| Interface | `node e2e/capture-evidence.mjs corrected\|initial` | `preuves/*/captures/*.png` | 18 captures |

Documents joints et versionnés dans le dépôt : `docs/ANALYSE.md`, `docs/TESTING.md`,
`docs/PLAN_DE_TEST.md`, `docs/JOURNAL.md` (et `docs/JOURNAL.xlsx`), `docs/STEP.md`. Les
journaux bruts listés ci-dessus sont dans `preuves/`.

Dates et versions : campagne finale du 11.12.2026, **initiale puis corrigée**, la version
initiale étant extraite du tag `v0-initial` par `scripts/campagne-initiale.sh` (worktree Git,
mêmes tests, mêmes attendus). Captures d'écran du 03.12.2026 et vérifications de code du
11.12.2026 (commit `acb886b`).

---

## 7. Résultats et analyse

### 7.1 Résultats sur la version initiale

Le tableau ci-dessous récapitule les résultats des 24 cas sur la version initiale.

| Niveau | Cas | Réussis | Échoués | Taux de réussite |
|---|---|---|---|---|
| Unitaire | 6 | 0 | 6 | 0 % |
| Intégration API | 11 | 2 | 9 | 18 % |
| E2E | 5 | 0 | 5 | 0 % |
| Performance | 1 | 1 | 0 | 100 % |
| Sécurité | 2 | 0 | 2 | 0 % |
| **Total** | **24 cas / 25 exécutions** | **3** | **22** | **12 %** |

Décompte : 6 unitaires, 11 d'intégration, 5 E2E, 1 mesure de performance et `TC-S-01`
(2 assertions) — soit 24 cas identifiés et 25 exécutions automatisées. Les 22 échecs
correspondent aux 14 anomalies documentées : aucun échec n'est imputable à une erreur de
conception du test, chaque cas ayant été rejoué **sans modification de son attendu** après
correction. La performance était déjà conforme : les anomalies sont fonctionnelles, pas de
tenue en charge.

### 7.2 Couverture et ses limites

Version corrigée : **78,7 %** des instructions toutes fichiers, 70,4 % des branches, 82,1 % des
fonctions (`preuves/corrige/coverage.log`). Ce total inclut les helpers et fixtures de test.
Mesure séparée du code applicatif `src/` (hors helpers, fixtures et points d'entrée
`index.js`/`db/mongo.js` non sollicités par les tests) : **79,74 %** des instructions (cible
≥ 75 % atteinte), 74,41 % des branches, 86,66 % des fonctions, 82,85 % des lignes
(`preuves/corrige/coverage-src.log`). Détail : `server.js` 100 %, `models/task.js` 88,88 %,
`services/taskService.js` 83,33 %, `utils/validation.js` 81,81 %, `routes/tasks.js` 71,42 %.
Les zones non couvertes sont des branches défensives (`server.js` l. 18-19, `routes/tasks.js`
l. 11, 15-19 pour `GET /:id`, 28, 39, 48, `taskService.js` l. 5).

La couverture mesure le code exécuté, **pas la qualité** : `GET /api/tasks/:id` est couvert
sans être exigé, certaines branches d'erreur restent non parcourues. Les exigences CR-1 à CR-6
sont toutes reliées à au moins un cas (§7.4).

### 7.3 Anomalies confirmées, infirmées, non vérifiées

Le tableau ci-dessous récapitule le statut de chaque anomalie après la campagne.

| Statut | Anomalies |
|---|---|
| Confirmées par test ou exécution | B-01 à B-11, B-14 |
| Confirmées par lecture **et** capture d'écran | B-12, B-13 |
| Infirmées | aucune |
| Non vérifiées | aucune |

Précision : B-05 est confirmée par P-05 (`curl`, `PUT` valide → `200`, `createdAt` écrasé et
`updatedAt` figé) ; sur la version initiale, TC-I-06 renvoie `500` et ne démontre pas à lui
seul l'altération des dates.

### 7.4 Tableau de traçabilité

Le tableau ci-dessous relie chaque exigence à son risque, aux anomalies, aux cas de test et aux résultats avant et après correction.

| Exigence | Risque | Anomalie | Cas | Résultat initial | Correction | Résultat après |
|---|---|---|---|---|---|---|
| CR-1 | R1 | B-01 | TC-I-02, TC-E-01 | 500, aucune création | modèle `String` + enum | 201, tâche persistée |
| CR-2 | R2 | B-02, B-03, B-04 | TC-U-01…06, TC-I-03, TC-I-04 | validation inopérante | `validateTaskPayload` complet | 400 sans écriture |
| CR-1 | R4 | B-09 | TC-E-03 | `PUT /0` → 400 | `PUT /<_id>` | titre persisté |
| CR-1 | R5 | B-10 | TC-E-04 | `GET` au lieu de `DELETE` | `DELETE /<_id>` | tâche supprimée |
| CR-4 | R3 | B-11 | TC-E-02 | succès affiché sans persistance | contrôle `res.ok`, erreur visible | message + saisie conservée |
| CR-5 | R6 | B-05 | TC-I-06 | dates client acceptées | `immutable`, hook `updatedAt` | dates serveur |
| contrat | R6, R8 | B-06, B-07 | TC-I-07, TC-I-09 | 200 / 204 | `404` explicite | 404 |
| contrat | R7 | B-08 | TC-I-10 | 200 | statut dérivé de l'erreur | 400 |
| CR-3 | R9 | B-12 | TC-E-05 | libellés anglais | libellés français | conforme |
| CR-6 | R10 | B-13 | TC-E-05 | charte non respectée | styles de l'annexe A | conforme |
| CR-1 | R14 | B-14 | TC-E-01…05 | liste vide au démarrage | `onMounted(loadTasks)` | liste chargée |

---

## 8. Corrections et vérification

### 8.1 Mesures correctives

Le tableau ci-dessous récapitule, pour chaque anomalie, la cause, la correction, le fichier concerné et la vérification.

| ID | Cause identifiée | Correction apportée | Fichier(s) / commit | Vérification et statut |
|---|---|---|---|---|
| B-01 | `priority` typée `Number` | `String` + `enum ['low','medium','high']` | `models/task.js` · `7aee11a` | TC-I-02, TC-E-01 — **corrigée et vérifiée** |
| B-02 | `return true` inconditionnel | validation complète, contrat `{ok,value\|error}`, `value` filtré | `utils/validation.js` · `7aee11a` | TC-U-01…06 — **corrigée et vérifiée** |
| B-03 | `POST` sans contrôle | validation avant toute écriture, `400` + `error` | `routes/tasks.js` · `7aee11a` | TC-I-03, TC-I-04 — **corrigée et vérifiée** |
| B-04 | `required: false` | `required: true` + validateur anti-espaces | `models/task.js` · `7aee11a` | TC-I-03 — **corrigée et vérifiée** |
| B-05 | pas de hooks, `immutable: false` | `createdAt` `immutable`, hook `updatedAt`, service sans dates client | `models/task.js`, `services/taskService.js` · `7aee11a` | P-05, TC-I-06, TC-S-01 — **corrigée et vérifiée** |
| B-06 | `findByIdAndUpdate` sans contrôle | `404` si aucun document | `routes/tasks.js` · `7aee11a` | TC-I-07 — **corrigée et vérifiée** |
| B-07 | `204` systématique | `404` si aucun document supprimé | `routes/tasks.js` · `7aee11a` | TC-I-09 — **corrigée et vérifiée** |
| B-08 | `res.status(200)` dans le handler | statut dérivé de l'erreur (`400`/`500`) | `server.js` · `7aee11a` | TC-I-10 — **corrigée et vérifiée** |
| B-09 | `PUT /<index>` | `PUT /${task._id}` | `frontend/src/App.vue` · `1b2dccf` | TC-E-03 + capture P-17 — **corrigée et vérifiée** |
| B-10 | `GET` au lieu de `DELETE` | `method:'DELETE'` sur `<_id>` | `frontend/src/App.vue` · `1b2dccf` | TC-E-04 + capture P-19 — **corrigée et vérifiée** |
| B-11 | écriture optimiste, `catch` vide | liste mise à jour **après** succès, message d'erreur, saisie conservée | `frontend/src/App.vue` · `1b2dccf` | TC-E-02 + capture P-13 — **corrigée et vérifiée** |
| B-12 | template en anglais, priorité brute | libellés français, `priorityLabel()` | `frontend/src/App.vue` · `1b2dccf` | TC-E-05 + capture P-11 — **corrigée et vérifiée** |
| B-13 | styles hors annexe A | `#007BFF`/`#0056b3`, Arial 14 px, erreurs `#c1121f` sur `#ffeef0` | `frontend/src/App.vue` · `1b2dccf` | TC-E-05 + `preuves/corrige/charte.png` — **corrigée et vérifiée** |
| B-14 | aucun `onMounted` | `onMounted(loadTasks)` | `frontend/src/App.vue` · `1b2dccf` | TC-E-01…05 + capture P-11 (état corrigé) ; P-21/P-22 documentent l'état initial — **corrigée et vérifiée** |
| B-13 (complément) | erreur de ligne affichée au-dessus de la liste ; messages API en anglais | erreur rendue **dans la ligne** concernée, messages d'erreur en français | `frontend/src/App.vue`, `backend/src/routes/tasks.js`, `server.js`, `utils/validation.js` · `acb886b` | TC-E-03, TC-E-05 (position et survol) — **corrigée et vérifiée** |

Aucune anomalie n'est laissée non corrigée. Les lots de correction sont cohérents (API puis
interface, puis finitions de conformité CR-3/CR-6), chacun référençant les identifiants `B-xx`
dans son message.

### 8.2 Tests de non-régression

Après chaque lot de corrections, **l'intégralité** de la suite a été relancée, y compris les
cas déjà au vert avant correction. Le tableau ci-dessous résume ces exécutions.

| Exécution | Backend | E2E | Couverture | Statut |
|---|---|---|---|---|
| Après corrections API (`7aee11a`) | 19/19 | 5/5 | 78,7 % | OK |
| Après corrections interface (`1b2dccf`) | 19/19 | 5/5 | 78,7 % | OK |
| Campagne finale, finitions CR-3/CR-6 (`acb886b`, 11.12.2026) | 19/19 | 5/5 | 78,7 % | OK |
| Performance après correction | p95 72,58 ms (seuil 300 ms) | — | — | OK |
| Sécurité après correction | collection inchangée | — | — | OK |

Preuves : `preuves/corrige/backend-tests.log`, `preuves/corrige/e2e.log`,
`preuves/corrige/coverage.log`, `preuves/corrige/coverage-src.log`, `preuves/corrige/perf.json`.
Couverture : 78,7 % toutes fichiers ; 79,74 % du code applicatif `src/`.

### 8.3 Vérification visuelle avant/après

Les captures d'écran réelles du 03.12.2026 (`e2e/capture-evidence.mjs`, Chromium 1280×800)
documentent les anomalies d'interface et leur correction sur la même application, même jeu de
données. Chaque colonne est une capture non retouchée ; les 18 images sont reproduites en
entier dans l'annexe §10.2.

#### Persistance : ce que l'écran affiche, puis ce que la base contient

Le tableau ci-dessous compare l'écran après rechargement dans les deux versions.

| Version initiale | Version corrigée |
|---|---|
| <img src="preuves/initial/captures/P-24-creation-apres-rechargement.png" alt="P-24 — après rechargement, la création a disparu"><div class="legende"><strong>P-24</strong> — après rechargement, la tâche « créée » a disparu : le <code>POST</code> avait été refusé (B-11).</div> | <img src="preuves/corrige/captures/P-15-creation-persistee.png" alt="P-15 — après rechargement, la tâche créée est toujours là"><div class="legende"><strong>P-15</strong> — la tâche créée est toujours présente : la persistance est réelle (CR-1, TC-E-01).</div> |
| <img src="preuves/initial/captures/P-26-modification-apres-rechargement.png" alt="P-26 — l'ancien titre est revenu"><div class="legende"><strong>P-26</strong> — l'ancien titre est revenu après rechargement : le <code>PUT /&lt;index&gt;</code> avait échoué (B-09).</div> | <img src="preuves/corrige/captures/P-17-modification-persistee.png" alt="P-17 — le titre modifié est conservé"><div class="legende"><strong>P-17</strong> — le titre modifié est conservé après rechargement : <code>PUT /&lt;_id&gt;</code> (B-09 corrigée, TC-E-03).</div> |
| <img src="preuves/initial/captures/P-28-suppression-apres-rechargement.png" alt="P-28 — la ligne supprimée est de retour"><div class="legende"><strong>P-28</strong> — la ligne « supprimée » est de retour : la requête était un <code>GET</code> (B-10).</div> | <img src="preuves/corrige/captures/P-19-suppression-persistee.png" alt="P-19 — la suppression est effective"><div class="legende"><strong>P-19</strong> — la ligne a bien disparu et ne revient pas : <code>DELETE /&lt;_id&gt;</code> (B-10 corrigée, TC-E-04).</div> |

#### Libellés, charte et chargement initial

Le tableau ci-dessous compare l'affichage de la version initiale et celui de la version corrigée.

| Version initiale | Version corrigée |
|---|---|
| <img src="preuves/initial/captures/P-21-ui-initiale-liste-vide.png" alt="P-21 — liste vide au démarrage"><div class="legende"><strong>P-21</strong> — « No tasks yet. » malgré trois tâches en base (B-14) ; anglais (B-12), serif 12 px et boutons verts (B-13).</div> | <img src="preuves/corrige/captures/P-11-liste-corrigee.png" alt="P-11 — liste chargée et libellés français"><div class="legende"><strong>P-11</strong> — liste chargée dès l'ouverture, libellés français, Arial 14 px, boutons <code>#007BFF</code>, priorité « Haute » (CR-3, CR-6).</div> |

#### Gestion des erreurs (version corrigée)

Le tableau ci-dessous montre les deux messages d'erreur de la version corrigée.

| Titre vide | Réseau coupé |
|---|---|
| <img src="preuves/corrige/captures/P-12-erreur-titre-vide.png" alt="P-12 — message d'erreur pour un titre vide"><div class="legende"><strong>P-12</strong> — titre composé d'espaces : message visible, aucune écriture en base (CR-4, TC-E-02).</div> | <img src="preuves/corrige/captures/P-13-erreur-reseau.png" alt="P-13 — message d'erreur réseau et saisie conservée"><div class="legende"><strong>P-13</strong> — requête interrompue : message explicite et saisie conservée (CR-4).</div> |

---

## 9. Conclusion et bilan

La version initiale de TaskTimer est **inutilisable pour son usage nominal** : la création
échoue systématiquement (B-01), la validation est absente (B-02 à B-04), les modifications et
suppressions ne sont pas persistées (B-09, B-10) alors que l'interface les présente comme
réussies (B-11), et l'exigence de charte n'est pas respectée (B-12, B-13). Sur 24 tests,
3 seulement passaient sur la version fournie.

Après correction, **les 24 cas passent** (19 tests backend et 5 parcours E2E), la couverture
toutes fichiers atteint 78,7 % (79,74 % du code applicatif `src/`), la performance respecte le seuil fixé avant mesure (p95
72,58 ms pour un seuil de 300 ms) et la sécurité est vérifiée : aucune entrée invalide n'écrit
en base et les dates serveur ne sont plus modifiables par le client.

**Risques résiduels** : la couverture des branches d'erreur reste partielle (erreurs MongoDB
inattendues, bras de `GET /:id` hors périmètre) ; le test de performance est mono-machine et
ne préjuge pas d'une charge réelle en production ; la conformité graphique est vérifiée sur
des styles calculés en 1280 px, pas sur d'autres résolutions.

**Limites des tests** : pas de test de charge longue durée, pas de test de concurrence
d'écriture, pas de test d'accessibilité complet, pas de test mobile — tous hors périmètre du
cahier des charges et documentés comme tels.

**Démarche** : le point le plus formateur a été de distinguer systématiquement l'hypothèse
issue de la lecture de code de l'anomalie **reproduite**. Trois anomalies d'interface (B-12,
B-13, B-14) n'ont été admises qu'après confirmation visuelle par capture d'écran réelle, et
non sur la seule lecture du template. À l'inverse, vouloir corriger avant d'avoir une suite
de tests exécutable aurait rendu toute régression indétectable : l'ordre « tester, puis
corriger » s'est révélé directement rentable lors des deux lots de correction.

**Bilan critique** : l'absence initiale de navigateur a retardé la validation visuelle et
imposé de repasser sur l'analyse d'interface ; l'installation du navigateur dans le projet
(`.tools/playwright`) a rendu la situation reproductible et a permis des captures et des
parcours E2E réels. La contrainte de temps a conduit à deux commits de correction plutôt qu'à
un commit par anomalie ; la traçabilité est néanmoins assurée par les identifiants `B-xx`
dans les fiches, les tests et les messages de commit.

---

## 10. Annexes et fichiers remis

### 10.1 Index des captures

Toutes les captures sont des copies d'écran réelles produites par Chromium sur l'application
en cours d'exécution (`node e2e/capture-evidence.mjs corrected|initial`) — aucun rendu HTML
n'est fabriqué pour la preuve.

| Preuve | Fichier | Contenu | Cas liés |
|---|---|---|---|
| P-11 | `preuves/corrige/captures/P-11-liste-corrigee.png` | état nominal corrigé | TC-E-05, CR-3, CR-6 |
| P-12 | `preuves/corrige/captures/P-12-erreur-titre-vide.png` | erreur de validation | TC-E-02, CR-4 |
| P-13 | `preuves/corrige/captures/P-13-erreur-reseau.png` | réseau coupé, saisie conservée | CR-4 |
| P-14 | `preuves/corrige/captures/P-14-creation-visible.png` | création réussie | TC-E-01 |
| P-15 | `preuves/corrige/captures/P-15-creation-persistee.png` | après rechargement | TC-E-01, CR-1 |
| P-16 | `preuves/corrige/captures/P-16-edition-en-cours.png` | édition en ligne | TC-E-03 |
| P-17 | `preuves/corrige/captures/P-17-modification-persistee.png` | modification persistée | TC-E-03, B-09 |
| P-18 | `preuves/corrige/captures/P-18-suppression-effectuee.png` | suppression | TC-E-04 |
| P-19 | `preuves/corrige/captures/P-19-suppression-persistee.png` | suppression persistée | TC-E-04, B-10 |
| P-20 | `preuves/corrige/captures/P-20-liste-vide.png` | état vide | TC-E-04 |
| P-21 | `preuves/initial/captures/P-21-ui-initiale-liste-vide.png` | liste vide malgré 3 tâches | B-14, B-12, B-13 |
| P-22 | `preuves/initial/captures/P-22-ui-initiale-liste-chargee.png` | liste après « Create task » | B-12, B-13 |
| P-23 | `preuves/initial/captures/P-23-creation-apparente.png` | création affichée | B-11 |
| P-24 | `preuves/initial/captures/P-24-creation-apres-rechargement.png` | tâche disparue | B-11 |
| P-25 | `preuves/initial/captures/P-25-modification-apparente.png` | titre modifié à l'écran | B-09 |
| P-26 | `preuves/initial/captures/P-26-modification-apres-rechargement.png` | ancien titre | B-09 |
| P-27 | `preuves/initial/captures/P-27-suppression-apparente.png` | ligne supprimée à l'écran | B-10 |
| P-28 | `preuves/initial/captures/P-28-suppression-apres-rechargement.png` | ligne de retour | B-10 |
| — | `preuves/corrige/charte.png` | charte corrigée (copie de P-11) | CR-6 |

### 10.2 Reproduction intégrale des captures

Les 18 captures sont reproduites ci-dessous dans l'ordre des preuves, sans recadrage ni
retouche. Les numéros renvoient à l'index du §10.1, aux cas de test de `docs/PLAN_DE_TEST.md`
et aux fiches de `docs/ANALYSE.md`.

<table>
<thead><tr><th colspan="2">Version corrigée — état nominal et gestion des erreurs</th></tr></thead>
<tbody>
<tr>
<td><img src="preuves/corrige/captures/P-11-liste-corrigee.png" alt="P-11 — état nominal corrigé"><div class="legende"><strong>P-11</strong> — état nominal corrigé (TC-E-05, CR-3, CR-6)</div></td>
<td><img src="preuves/corrige/captures/P-12-erreur-titre-vide.png" alt="P-12 — erreur de validation sur titre vide"><div class="legende"><strong>P-12</strong> — erreur de validation, titre vide, saisie conservée (TC-E-02, CR-4)</div></td>
</tr>
<tr>
<td><img src="preuves/corrige/captures/P-13-erreur-reseau.png" alt="P-13 — erreur réseau, saisie conservée"><div class="legende"><strong>P-13</strong> — réseau coupé, message explicite et saisie conservée (CR-4)</div></td>
<td><img src="preuves/corrige/captures/P-14-creation-visible.png" alt="P-14 — création réussie"><div class="legende"><strong>P-14</strong> — création réussie, tâche visible dans la liste (TC-E-01)</div></td>
</tr>
<tr>
<td><img src="preuves/corrige/captures/P-15-creation-persistee.png" alt="P-15 — création persistée après rechargement"><div class="legende"><strong>P-15</strong> — création toujours présente après rechargement (TC-E-01, CR-1)</div></td>
<td><img src="preuves/corrige/captures/P-16-edition-en-cours.png" alt="P-16 — édition en ligne"><div class="legende"><strong>P-16</strong> — édition en ligne d'une tâche existante (TC-E-03)</div></td>
</tr>
<tr>
<td><img src="preuves/corrige/captures/P-17-modification-persistee.png" alt="P-17 — modification persistée"><div class="legende"><strong>P-17</strong> — modification persistée après rechargement (TC-E-03, B-09)</div></td>
<td><img src="preuves/corrige/captures/P-18-suppression-effectuee.png" alt="P-18 — suppression effectuée"><div class="legende"><strong>P-18</strong> — suppression de la tâche de test, retour à l'état initial (TC-E-04)</div></td>
</tr>
<tr>
<td><img src="preuves/corrige/captures/P-19-suppression-persistee.png" alt="P-19 — suppression persistée"><div class="legende"><strong>P-19</strong> — suppression persistée : la ligne ne revient pas après rechargement (TC-E-04, B-10)</div></td>
<td><img src="preuves/corrige/captures/P-20-liste-vide.png" alt="P-20 — liste vide"><div class="legende"><strong>P-20</strong> — état vide : « Aucune tâche pour le moment. » (TC-E-04)</div></td>
</tr>
</tbody>
</table>

Le tableau suivant reproduit les captures de la version initiale.

<table>
<thead><tr><th colspan="2">Version initiale — anomalies reproduites</th></tr></thead>
<tbody>
<tr>
<td><img src="preuves/initial/captures/P-21-ui-initiale-liste-vide.png" alt="P-21 — liste vide au démarrage malgré trois tâches"><div class="legende"><strong>P-21</strong> — liste vide au démarrage malgré trois tâches en base (B-14, B-12, B-13)</div></td>
<td><img src="preuves/initial/captures/P-22-ui-initiale-liste-chargee.png" alt="P-22 — liste chargée après Create task"><div class="legende"><strong>P-22</strong> — liste chargée seulement après « Create task » (B-12, B-13)</div></td>
</tr>
<tr>
<td><img src="preuves/initial/captures/P-23-creation-apparente.png" alt="P-23 — création affichée à l'écran"><div class="legende"><strong>P-23</strong> — création affichée alors que l'API a refusé la requête (B-11)</div></td>
<td><img src="preuves/initial/captures/P-24-creation-apres-rechargement.png" alt="P-24 — création disparue après rechargement"><div class="legende"><strong>P-24</strong> — la tâche a disparu après rechargement (B-11)</div></td>
</tr>
<tr>
<td><img src="preuves/initial/captures/P-25-modification-apparente.png" alt="P-25 — titre modifié à l'écran"><div class="legende"><strong>P-25</strong> — titre modifié à l'écran seulement (B-09)</div></td>
<td><img src="preuves/initial/captures/P-26-modification-apres-rechargement.png" alt="P-26 — ancien titre après rechargement"><div class="legende"><strong>P-26</strong> — l'ancien titre est revenu après rechargement (B-09)</div></td>
</tr>
<tr>
<td><img src="preuves/initial/captures/P-27-suppression-apparente.png" alt="P-27 — ligne supprimée à l'écran"><div class="legende"><strong>P-27</strong> — ligne retirée de l'écran par une requête <code>GET</code> (B-10)</div></td>
<td><img src="preuves/initial/captures/P-28-suppression-apres-rechargement.png" alt="P-28 — ligne de retour après rechargement"><div class="legende"><strong>P-28</strong> — la ligne est de retour après rechargement (B-10)</div></td>
</tr>
</tbody>
</table>

### 10.3 Index des fichiers et commandes

Le tableau ci-dessous liste les livrables et leur chemin.

| Livrable | Chemin |
|---|---|
| Rapport final (ce document) | `RAPPORT.md`, `RAPPORT.pdf` |
| Concept et stratégie de test | `docs/TESTING.md` |
| Plan de test détaillé | `docs/PLAN_DE_TEST.md` |
| Analyse initiale et fiches d'anomalies | `docs/ANALYSE.md` |
| Journal de travail | `docs/JOURNAL.md`, `docs/JOURNAL.xlsx` |
| Suivi d'avancement par étape | `docs/STEP.md` |
| Code des tests | `backend/test/`, `e2e/tests/` |
| Captures de preuve | `e2e/capture-evidence.mjs`, `preuves/` |
| Script de démarrage | `start.sh` |
| Scripts npm | `package.json` (racine), `backend/package.json` |

```bash
./start.sh                    # application complète
npm run test:all              # suite complète
node e2e/capture-evidence.mjs corrected   # captures de la version corrigée
node e2e/capture-evidence.mjs initial     # captures de la version initiale
./scripts/campagne-initiale.sh all        # rejoue toute la campagne sur le tag v0-initial
npm run rapport:pdf           # export PDF de ce rapport
```

### 10.4 Versions et commits cités

Le tableau ci-dessous récapitule les commits cités dans ce rapport.

| Référence | Contenu |
|---|---|
| `1ab1d57` | import initial, tag `v0-initial` |
| `27bd03a` | reproduction des 13 anomalies et rapport de mise en place |
| `50ee963` | socle de tests automatisés et preuves initiales |
| `7aee11a` | corrections API et validation (B-01 à B-08) |
| `1b2dccf` | corrections interface, libellés et charte (B-09 à B-14) |
| `acb886b` | erreur de ligne sous l'action concernée, messages API en français (CR-3, CR-6) |
| `main` (11.12.2026) | version corrigée, campagne finale et documentation complètes |
