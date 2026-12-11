#!/usr/bin/env bash
#
# Campagne de tests sur la VERSION INITIALE (tag v0-initial).
#
#   ./scripts/campagne-initiale.sh backend   # suite Vitest → preuves/initial/backend-tests.log
#   ./scripts/campagne-initiale.sh e2e       # parcours Playwright → preuves/initial/e2e.log
#   ./scripts/campagne-initiale.sh perf      # mesure TC-P-01   → preuves/initial/perf.{log,json}
#   ./scripts/campagne-initiale.sh all       # les trois, dans cet ordre
#
# Le code testé est extrait du tag dans `.data/campagne-initiale` par un worktree Git :
# `main` n'est ni modifié ni copié à la main. Les tests, la configuration Vitest et la
# configuration Playwright viennent de `main` (mêmes cas, mêmes attendus), seul le code
# applicatif est celui du tag. MongoDB et Chromium locaux (.tools/) et les dépendances
# déjà installées sont réutilisés via des liens symboliques.
#
# La campagne est datée : l'en-tête de chaque journal contient l'horodatage réel de
# l'exécution. Les échecs sont attendus et conservés comme preuves.
set -euo pipefail

ROOT=$(cd "$(dirname "$0")/.." && pwd)
WT="$ROOT/.data/campagne-initiale"
TAG="v0-initial"
PLAYWRIGHT_BROWSERS_PATH="${PLAYWRIGHT_BROWSERS_PATH:-$ROOT/.tools/playwright}"
export PLAYWRIGHT_BROWSERS_PATH

horodatage() { date -u +"%Y-%m-%dT%H:%M:%SZ"; }

preparer() {
  echo "== worktree $TAG dans .data/campagne-initiale =="
  git -C "$ROOT" worktree remove --force "$WT" 2>/dev/null || true
  rm -rf "$WT"
  git -C "$ROOT" worktree prune
  git -C "$ROOT" worktree add --detach "$WT" "$TAG" >/dev/null

  # Outils locaux et dépendances déjà installées : rien n'est retéléchargé.
  ln -sfn "$ROOT/.tools" "$WT/.tools"
  ln -sfn "$ROOT/backend/node_modules" "$WT/backend/node_modules"
  ln -sfn "$ROOT/frontend/node_modules" "$WT/frontend/node_modules"
  ln -sfn "$ROOT/node_modules" "$WT/node_modules"

  # Les tests de `main` sont rejoués tels quels sur le code du tag.
  rm -rf "$WT/backend/test"
  cp -R "$ROOT/backend/test" "$WT/backend/test"
  cp "$ROOT/backend/vitest.config.js" "$WT/backend/vitest.config.js"
  mkdir -p "$WT/e2e/tests"
  cp "$ROOT/e2e/tests/tasks.spec.js" "$WT/e2e/tests/tasks.spec.js"
}

campagne_backend() {
  preparer
  local log="$ROOT/preuves/initial/backend-tests.log"
  mkdir -p "$(dirname "$log")"
  {
    echo "# Exécution de la suite backend — version INITIALE (tag $TAG) — $(horodatage)"
    echo "# Commande : npx vitest run (mêmes tests que la version corrigée, code src/ du tag)"
    echo "# Procédure reproductible : scripts/campagne-initiale.sh backend"
    echo
    set +e
    ( cd "$WT/backend" && npx vitest run --reporter=verbose 2>&1 )
    rc=$?
    set -e
    echo
    echo "# Code de sortie : $rc"
  } | tee "$log"
}

campagne_e2e() {
  preparer
  cat > "$WT/playwright.config.js" <<'CONFIG'
import { defineConfig } from '@playwright/test';

// Version initiale : interface sur 5273, API sur 3000, base éphémère.
export default defineConfig({
  testDir: './e2e/tests',
  timeout: 20000,
  expect: { timeout: 4000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: 'http://localhost:5273',
    headless: true,
    channel: 'chromium',
    screenshot: 'only-on-failure',
    trace: 'off'
  },
  webServer: [
    {
      command: 'node backend/test/support/e2e-server.mjs',
      url: 'http://localhost:3000/api/tasks',
      reuseExistingServer: false,
      timeout: 60000,
      stdout: 'pipe',
      stderr: 'pipe'
    },
    {
      command: 'npm --prefix frontend run dev -- --port 5273 --strictPort',
      url: 'http://localhost:5273',
      reuseExistingServer: false,
      timeout: 120000,
      stdout: 'pipe',
      stderr: 'pipe'
    }
  ]
});
CONFIG

  local log="$ROOT/preuves/initial/e2e.log"
  {
    echo "# Exécution E2E — version INITIALE (tag $TAG, ports 5273/3000) — $(horodatage)"
    echo "# Commande : playwright test --config .data/campagne-initiale/playwright.config.js"
    echo "# 5 parcours, mêmes attendus que la version corrigée : les échecs sont attendus."
    echo
    set +e
    ( cd "$ROOT" && npx playwright test --config "$WT/playwright.config.js" 2>&1 )
    rc=$?
    set -e
    echo
    echo "# Code de sortie : $rc"
  } | tee "$log"
}

campagne_perf() {
  preparer
  local log="$ROOT/preuves/initial/perf.log"
  {
    echo "# Exécution TC-P-01 — version INITIALE (tag $TAG) — $(horodatage)"
    echo "# Commande : node test/perf/load.js (20 connexions, 20 s, 200 tâches)"
    echo
    set +e
    ( cd "$WT/backend" && node test/perf/load.js 2>&1 )
    rc=$?
    set -e
    echo
    echo "# Code de sortie : $rc"
  } | tee "$log"
  if [ -f "$WT/test-results/perf-tc-p-01.json" ]; then
    cp "$WT/test-results/perf-tc-p-01.json" "$ROOT/preuves/initial/perf.json"
    echo "mesure   preuves/initial/perf.json"
  fi
}

case "${1:-all}" in
  backend) campagne_backend ;;
  e2e) campagne_e2e ;;
  perf) campagne_perf ;;
  all) campagne_backend; campagne_e2e; campagne_perf ;;
  *) echo "Usage : $0 backend|e2e|perf|all" >&2; exit 2 ;;
esac
