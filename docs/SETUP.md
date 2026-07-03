# Empezar con tu propio Training Coach

Cada persona usa **su propio repo privado**. Clonás o hacés fork del template, corrés el setup, y el agente aprende de **tu** historial — no del dueño del repo original.

## Opción A — Fork en GitHub (recomendado)

1. Abrí el repo original en GitHub.
2. **Use this template** (si está marcado como template) **o** **Fork** → repo **privado**.
3. Cloná **tu** copia:

```bash
git clone git@github.com:TU_USUARIO/training-coach.git
cd training-coach
```

4. Configurá tu atleta:

```bash
./scripts/setup.sh
```

El script resetea `workouts/`, `memory/` y `config/` del dueño anterior, detecta tu `repoUrl` desde git, y te pide nombre/objetivo básico.

5. Subí tu workspace:

```bash
git add .
git commit -m "setup: mi workspace de atleta"
git push
```

## Opción B — Clon directo (sin fork)

```bash
git clone git@github.com:ALGUIEN/training-coach.git mi-training-coach
cd mi-training-coach
git remote remove origin
gh repo create mi-training-coach --private --source=. --push
./scripts/setup.sh
```

## Después del setup

### Panel web

```bash
./dashboard/start.sh
```

Perfil, objetivos, lesiones, coach default: http://127.0.0.1:8765

### Agente en Cursor

1. **Cursor → Agents → New agent**
2. Nombre: **Entrenador Personal**
3. Repo: **tu** `training-coach` (privado)
4. Instructions: copiá desde [config/automation-prompt.md](../config/automation-prompt.md)

### Uso diario

1. Hevy → **Copiar texto**
2. Cursor → agente **Entrenador Personal**
3. Pegás el entrenamiento o charlás normal

## Qué es compartido vs personal

| Compartido (del template) | Personal (solo en tu repo) |
|---------------------------|----------------------------|
| `prompts/` — coaches y reglas | `config/athlete.json` |
| `packages/`, `apps/coach-lab/` | `memory/` |
| `dashboard/` | `workouts/` |
| `scripts/` | Coaches generados (`tc_*.md`) |
| `templates/` | `.training-coach-configured` |

**No commitees** el repo de otra persona con tus datos mezclados. Cada uno tiene su fork/clon privado.

## Resetear todo

```bash
./scripts/setup.sh --fresh
```

Borra historial y vuelve a plantillas vacías. Útil si importaste mal o querés empezar de cero.

## Importar historial Hevy (CSV)

Hevy → **Export Workouts** → guardá en `data/hevy/workout_data.csv`:

```bash
python3 scripts/import_hevy.py
```

Después pedile al agente que analice sesiones recientes para completar `memory/training-patterns.md`.

## Para quien mantiene el template

Si sos el dueño del repo original y querés compartirlo:

1. En GitHub: **Settings → General → Template repository** ✅
2. Compartí el link; tus amigos usan **Use this template** o fork.
3. Tu repo sigue con **tu** historial — no hace falta que corras `setup.sh` vos.

## Ejemplo de config

Ver [config/athlete.example.json](../config/athlete.example.json) para la estructura de `athlete.json`.
