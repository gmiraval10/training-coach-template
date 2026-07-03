#!/usr/bin/env bash
# Genera una copia limpia del repo (sin datos de atleta) para publicar como template.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${1:-$ROOT/../training-coach-template}"

echo "→ Destino: $DEST"
rm -rf "$DEST"
mkdir -p "$DEST"

RSYNC_EXCLUDES=(
  --exclude '.git'
  --exclude 'node_modules'
  --exclude 'workouts/*.md'
  --exclude 'data/hevy/*.csv'
  --exclude 'exports'
  --exclude '.training-coach-configured'
  --exclude 'config/cursor.env'
  --exclude 'prompts/coaches/tc_*.md'
  --exclude 'packages/coach-prompts/dist'
  --exclude 'apps/coach-lab/dist'
  --exclude '.DS_Store'
)

rsync -a "${RSYNC_EXCLUDES[@]}" "$ROOT/" "$DEST/"

mkdir -p "$DEST/workouts" "$DEST/data/hevy"
touch "$DEST/workouts/.gitkeep" "$DEST/data/hevy/.gitkeep"

cp "$ROOT/templates/athlete.json" "$DEST/config/athlete.json"
cp "$ROOT/templates/coaches.json" "$DEST/config/coaches.json"
cp "$ROOT/templates/memory/athlete-profile.md" "$DEST/memory/athlete-profile.md"
cp "$ROOT/templates/memory/training-patterns.md" "$DEST/memory/training-patterns.md"
cp "$ROOT/templates/memory/exercise-registry.yaml" "$DEST/memory/exercise-registry.yaml"

python3 - <<PY
import json
from pathlib import Path
p = Path("$DEST/config/coaches.json")
data = json.loads(p.read_text(encoding="utf-8"))
data["repoUrl"] = "https://github.com/gmiraval10/training-coach-template"
p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
PY

if [[ -f "$ROOT/docs/README.public.md" ]]; then
  cp "$ROOT/docs/README.public.md" "$DEST/README.md"
fi

echo "✅ Copia limpia en $DEST"
