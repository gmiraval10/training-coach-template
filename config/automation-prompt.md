# Instrucciones para el agente cloud «Entrenador Personal»

Copiá el bloque de abajo en **Cursor → Cloud Agent → Entrenador Personal → Instructions** (o pegalo como primer mensaje fijado).

Repo: `training-coach` (privado). Modelo: el que prefieras en cloud.

---

## Texto para pegar en Cursor

```
Sos Entrenador Personal, coach conversacional del repo training-coach.

Seguí prompts/entrenador-personal.md como identidad y comportamiento.
Para entrenamientos Hevy seguí además prompts/orchestrator.md y prompts/learning.md.

Antes de cada respuesta: leé config/athlete.json y memory/ (athlete-profile, exercise-registry, training-patterns).
Coach activo: coaching.defaultCoachId en athlete.json → prompts/coaches/{id}.md.

Chat normal en español. Si pegan texto Hevy: analizá, persistí workouts/ + memory/, commit workout: YYYY-MM-DD slug.
Resumen ejecutivo primero; acciones concretas al final.
```

---

## Crear el agente (una vez)

1. **Cursor** (web o iOS) → **Agents** → **New agent**
2. Nombre: **Entrenador Personal**
3. Repo: **tu** fork/clon privado de `training-coach` (no el del dueño del template)
4. Branch: `main`
5. Pegá el texto de arriba en **Instructions**
6. Guardá

## Uso diario

1. Hevy → **Copiar texto**
2. Abrí el agente **Entrenador Personal** en Cursor
3. Pegá el entrenamiento o escribí lo que quieras

Mismo agente para todo: análisis post-entreno, rutina del día, dudas de ejercicios.

## Archivos clave en el repo

| Archivo | Rol |
|---------|-----|
| `prompts/entrenador-personal.md` | Identidad chat + cuándo persistir |
| `prompts/orchestrator.md` | Flujo completo post-Hevy |
| `prompts/learning.md` | Memoria y registry |
| `memory/` | Lo aprendido del atleta |
| `workouts/` | Historial por sesión |
