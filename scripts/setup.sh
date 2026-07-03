#!/usr/bin/env bash
# Configura tu propia copia de Training Coach después de clonar/fork.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TEMPLATES="$ROOT/templates"
MARKER="$ROOT/.training-coach-configured"
FORCE=false
NONINTERACTIVE=false

usage() {
  cat <<'EOF'
Uso: ./scripts/setup.sh [opciones]

Configura el repo para TU atleta después de clonar o hacer fork.
Borra historial del dueño anterior (workouts, memoria) y crea archivos limpios.

Opciones:
  --fresh, -f     Resetear sin preguntar (útil en CI o scripts)
  --yes, -y       Alias de --fresh
  -h, --help      Mostrar esta ayuda

Ejemplos:
  ./scripts/setup.sh              # interactivo
  ./scripts/setup.sh --fresh      # reset directo + prompts mínimos
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --fresh|-f|--yes|-y) FORCE=true; NONINTERACTIVE=true; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Opción desconocida: $1" >&2; usage; exit 1 ;;
  esac
done

confirm() {
  local prompt="$1"
  if $FORCE; then return 0; fi
  read -r -p "$prompt [s/N] " ans
  [[ "${ans,,}" == "s" || "${ans,,}" == "si" || "${ans,,}" == "sí" ]]
}

git_repo_url() {
  if ! git -C "$ROOT" rev-parse --is-inside-work-tree &>/dev/null; then
    echo ""
    return
  fi
  local remote
  remote="$(git -C "$ROOT" remote get-url origin 2>/dev/null || true)"
  case "$remote" in
    git@github.com:*)
      remote="${remote#git@github.com:}"
      remote="${remote%.git}"
      echo "https://github.com/$remote"
      ;;
    https://github.com/*)
      remote="${remote%.git}"
      echo "$remote"
      ;;
    *) echo "$remote" ;;
  esac
}

prompt_value() {
  local label="$1" default="$2" value
  if $NONINTERACTIVE; then
    echo "$default"
    return
  fi
  read -r -p "$label [$default]: " value
  echo "${value:-$default}"
}

echo ""
echo "🏋️  Training Coach — configuración personal"
echo "============================================"
echo ""

if [[ -f "$MARKER" ]] && ! $FORCE; then
  ATHLETE_NAME="$(python3 -c "import json; print(json.load(open('$MARKER')).get('athleteName','?'))" 2>/dev/null || echo "?")"
  echo "Este repo ya fue configurado (atleta: $ATHLETE_NAME)."
  if ! confirm "¿Querés resetear todo y empezar de cero?"; then
    echo "Cancelado. Usá --fresh si querés forzar el reset."
    exit 0
  fi
fi

if ! confirm "¿Resetear workouts/, memory/ y config del atleta anterior?"; then
  echo "Cancelado."
  exit 0
fi

echo ""
echo "→ Copiando plantillas base..."
cp "$TEMPLATES/athlete.json" "$ROOT/config/athlete.json"
cp "$TEMPLATES/coaches.json" "$ROOT/config/coaches.json"
cp "$TEMPLATES/memory/athlete-profile.md" "$ROOT/memory/athlete-profile.md"
cp "$TEMPLATES/memory/training-patterns.md" "$ROOT/memory/training-patterns.md"
cp "$TEMPLATES/memory/exercise-registry.yaml" "$ROOT/memory/exercise-registry.yaml"

echo "→ Limpiando historial de entrenamientos..."
find "$ROOT/workouts" -maxdepth 1 -name '*.md' -delete 2>/dev/null || true
mkdir -p "$ROOT/workouts"
rm -f "$ROOT/data/hevy/workout_data.csv" 2>/dev/null || true
mkdir -p "$ROOT/data/hevy"

echo "→ Eliminando coaches generados del dueño anterior..."
for f in "$ROOT/prompts/coaches"/tc_*.md; do
  [[ -e "$f" ]] && rm -f "$f"
done

REPO_URL="$(git_repo_url)"
if [[ -n "$REPO_URL" ]]; then
  echo "→ repoUrl = $REPO_URL"
  python3 - <<PY
import json
from pathlib import Path
p = Path("$ROOT/config/coaches.json")
data = json.loads(p.read_text(encoding="utf-8"))
data["repoUrl"] = "$REPO_URL"
p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
PY
else
  echo "⚠️  No detecté remote git. Editá config/coaches.json → repoUrl manualmente."
fi

echo ""
echo "Datos del atleta (podés cambiarlos después en el panel):"
NAME="$(prompt_value "Nombre" "Atleta")"
ALIAS="$(prompt_value "Alias (opcional)" "")"
EXPERIENCE="$(prompt_value "Experiencia (principiante/intermedio/avanzado)" "intermedio")"
DAYS="$(prompt_value "Días por semana objetivo" "3")"
GOAL="$(prompt_value "Objetivo (hypertrophy/strength/general)" "hypertrophy")"

python3 - "$ROOT/config/athlete.json" "$NAME" "$ALIAS" "$EXPERIENCE" "$GOAL" "$DAYS" <<'PY'
import json
import sys
from pathlib import Path

p = Path(sys.argv[1])
data = json.loads(p.read_text(encoding="utf-8"))
data["profile"]["name"] = sys.argv[2]
data["profile"]["alias"] = sys.argv[3]
data["profile"]["experience"] = sys.argv[4]
data["goals"]["primary"] = sys.argv[5]
try:
    data["goals"]["targetDaysPerWeek"] = int(sys.argv[6])
except ValueError:
    pass
p.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
PY

# Regenerar sección Datos base en athlete-profile.md vía dashboard helper
if [[ -x "$ROOT/dashboard/start.sh" ]] || [[ -f "$ROOT/dashboard/server.py" ]]; then
  python3 - <<PY 2>/dev/null || true
import sys
sys.path.insert(0, "$ROOT/dashboard")
from pathlib import Path
import json
import importlib.util
spec = importlib.util.spec_from_file_location("srv", "$ROOT/dashboard/server.py")
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)
athlete = json.loads(Path("$ROOT/config/athlete.json").read_text(encoding="utf-8"))
mod.sync_profile_md(athlete)
PY
fi

python3 - "$MARKER" "$NAME" <<'PY'
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

Path(sys.argv[1]).write_text(
    json.dumps(
        {"configuredAt": datetime.now(timezone.utc).isoformat(), "athleteName": sys.argv[2]},
        ensure_ascii=False,
        indent=2,
    )
    + "\n",
    encoding="utf-8",
)
PY

echo ""
echo "✅ Listo. Próximos pasos:"
echo "   1. Panel:     ./dashboard/start.sh  → http://127.0.0.1:8765"
echo "   2. Coach Lab: npm install && npm run coach-lab  (opcional, coach personalizado)"
echo "   3. Cursor:    agente «Entrenador Personal» → ver docs/SETUP.md"
echo "   4. Repo:      git add . && git commit -m \"setup: mi workspace de atleta\""
echo ""
