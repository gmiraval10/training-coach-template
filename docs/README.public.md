# Training Coach

Coach personal con **memoria en Git**. Analizás entrenamientos de Hevy con **Cursor**, elegís estilo de coach, y el agente aprende de tu historial a largo plazo.

[![Use this template](https://img.shields.io/badge/Use%20this%20template-2ea44f?style=for-the-badge)](https://github.com/gmiraval10/training-coach-template/generate)

## Empezar (5 minutos)

1. **Use this template** → creá **tu repo privado** en GitHub
2. Clonalo y personalizalo:

```bash
git clone git@github.com:TU_USUARIO/training-coach.git
cd training-coach
./scripts/setup.sh
```

3. Panel web: `./dashboard/start.sh` → http://127.0.0.1:8765
4. Cursor: agente **Entrenador Personal** → instrucciones en [config/automation-prompt.md](config/automation-prompt.md)

Guía detallada: [docs/SETUP.md](docs/SETUP.md)

## Uso diario

1. **Hevy** → **Copiar texto**
2. **Cursor** → agente **Entrenador Personal**
3. Pegás el entrenamiento o charlás normal (rutina, fatiga, alternativas…)

El agente guarda sesiones en `workouts/`, actualiza `memory/` y hace commit si pedís backup.

## Qué incluye

| Componente | Descripción |
|------------|-------------|
| **Entrenador Personal** | Agente Cursor con reglas y memoria persistente |
| **Coaches intercambiables** | Hipertrofia, fuerza, powerlifting, mente-músculo… |
| **Coach Lab** | Generá un coach a medida con onboarding |
| **Panel local** | Perfil, objetivos, lesiones (`:8765`) |
| **Import Hevy CSV** | Migrá historial completo con `scripts/import_hevy.py` |

## Estructura

```
config/athlete.json       # Tu perfil (panel o setup.sh)
memory/                   # Lo que el agente aprende
workouts/                 # Una sesión por archivo .md
prompts/                  # Coaches y reglas del agente
dashboard/                # Panel web local
apps/coach-lab/           # Generador de coaches
scripts/setup.sh          # Configuración inicial
```

## Requisitos

- [Cursor](https://cursor.com) (Mac, iOS o cloud agent)
- [Hevy](https://www.hevyapp.com) (u otro — el flujo principal es pegar texto exportado)
- Python 3 + Node.js (panel y Coach Lab)

## Privacidad

- **Este repo template** no tiene datos de nadie — solo código y plantillas vacías.
- **Tu repo privado** tiene tu perfil, entrenamientos y memoria. Mantenelo privado.
- Los **chats de Cursor** no viven en Git — publicar el template no expone conversaciones.

## Importar historial Hevy

Hevy → **Export Workouts** → `data/hevy/workout_data.csv`:

```bash
python3 scripts/import_hevy.py
```

## Coach Lab

```bash
npm install
./dashboard/start.sh          # terminal 1
npm run coach-lab               # terminal 2 → http://127.0.0.1:5176
```

## Licencia

Uso libre para proyectos personales. Si mejorás el template, un PR siempre suma.
