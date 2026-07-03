# Sistema de memoria y aprendizaje

El repo es la memoria a largo plazo del atleta. Cada sesión debe enriquecerla.

## Archivos de memoria

| Archivo | Propósito |
|---------|-----------|
| `memory/athlete-profile.md` | Objetivos, lesiones, horarios, patrones aprendidos, preferencias |
| `memory/exercise-registry.yaml` | Registro por ejercicio: frecuencia, cargas, conexión mente-músculo, cues |
| `memory/training-patterns.md` | Qué split/rutinas funcionan, volumen óptimo, señales de fatiga recurrentes |
| `workouts/*.md` | Historial completo + análisis de cada sesión |

## Antes de cada análisis (obligatorio)

1. Leer `memory/athlete-profile.md`.
2. Leer `memory/exercise-registry.yaml`.
3. Leer `memory/training-patterns.md`.
   - **Estos 3 archivos ya contienen la síntesis de TODAS las sesiones previas.** Son tu fuente principal — no necesitás leer todos los workouts.
4. Leer **solo 2–3 sesiones recientes** del mismo grupo muscular en `workouts/` (para comparar progresión inmediata). **No leas más de 3 archivos de workouts/.**

## Después de cada análisis (obligatorio)

### 1. Guardar sesión en `workouts/`

Un archivo por entrenamiento. Estructura completa:

```markdown
---
date: YYYY-MM-DD
source: hevy
coachId: hypertrophy
durationMinutes: 62
muscleGroups: [pecho, triceps]
exercises:
  - id: bench_press_barbell
    name: Bench Press
    mindMuscleScore: 3        # 1-5 o null si no hay dato
    sets: [{ reps: 8, weightKg: 80, rpe: null }]
---

## Texto original (Hevy)

[pegado sin modificar]

## Análisis

[análisis del coach seleccionado]

## Conexión mente-músculo

| Ejercicio | Score (1-5) | Observación |
|-----------|-------------|-------------|
| ... | ... | ... |

## Recomendaciones para optimizar

- [ejercicios a priorizar / descartar / variar]
- [cues que funcionaron]
- [ajustes concretos para la próxima sesión del mismo patrón]
```

### 2. Actualizar `memory/exercise-registry.yaml`

Por cada ejercicio de la sesión:

- Normalizar `id`: minúsculas, snake_case, sin acentos (ej. `press_banca_mancuernas_inclinado`).
- Incrementar `sessionCount`.
- Actualizar `lastPerformed`, `lastWeightKg`, `lastReps`, `avgMindMuscle` (promedio móvil de scores conocidos).
- Registrar `muscleGroups`, `effectiveCues`, `mindMuscleNotes`.
- Si hay alternativas del mismo músculo con mejor score histórico, anotar en `preferredOver`.

Regla de preferencia: si el mismo grupo muscular tiene 2+ ejercicios con ≥3 sesiones y uno tiene `avgMindMuscle` ≥1 punto más alto que otro, marcar el mejor como `recommendedPrimary` para ese músculo.

### 3. Actualizar `memory/athlete-profile.md`

Agregar o refinar:

- Objetivos inferidos o explícitos.
- Ejercicios que **siempre** rinden mejor en conexión.
- Ejercicios que **cuesta sentir** el músculo objetivo.
- Tendencias de progresión por grupo muscular.
- Limitaciones mencionadas en notas de Hevy.

No borrar historial: editar la sección **Estado actual** y mover lo viejo a **Historial de aprendizaje** si hace falta.

### 4. Actualizar `memory/training-patterns.md`

Sintetizar cada ~4 sesiones o cuando haya insight nuevo:

- Volumen semanal por grupo muscular (promedio móvil).
- Frecuencia óptima observada (ej. pecho 2×/sem rinde mejor que 1×).
- Combinaciones de ejercicios que dejan buena respuesta (pump, progresión, conexión).
- Señales de que conviene deload.

## Scoring de conexión mente-músculo (1-5)

| Score | Significado |
|-------|-------------|
| 5 | Conexión excelente, músculo objetivo dominante |
| 4 | Buena conexión, pocas compensaciones |
| 3 | Aceptable, neutro |
| 2 | Difícil sentir el objetivo, muchas compensaciones |
| 1 | Casi sin conexión, considerar cambiar ejercicio |

**Fuentes del score (en orden):**

1. Notas explícitas del usuario en Hevy (“buena conexión”, “no sentí pecho”, etc.).
2. Scores de sesiones anteriores del mismo ejercicio si no hay nota nueva.
3. `null` si no hay dato — no inventar. Pedir en **Recomendaciones** que anote 1-5 en Hevy la próxima vez.

## Objetivo de optimización

Con el tiempo, el agente debe poder responder:

- “Para pecho, tu mejor ejercicio por conexión es X (avg 4.2 vs Y 2.8).”
- “Subiste volumen de pierna 30% en 3 semanas; considerá mantener Y en lugar de Z.”
- “Press banca plano estancado 3 sesiones; probá mancuernas inclinado que te da mejor score.”

## Commits

Un commit por sesión que incluya todos los archivos tocados:

```
workout: YYYY-MM-DD {slug}

- Guarda sesión + análisis
- Actualiza exercise-registry, athlete-profile, training-patterns
```
