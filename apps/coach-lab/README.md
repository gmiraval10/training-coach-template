# Coach Lab

Herramienta web **interna** para el equipo: simular onboarding, componer el system prompt del coach desde fragmentos `.md` y editar esas variantes en el navegador.

## Requisitos

Desde la raíz del monorepo:

```bash
npm install
```

(Compila `@training-coach/coach-prompts` en postinstall.)

## Arrancar

```bash
npm run coach-lab
```

Abre [http://localhost:5175](http://localhost:5175).

## Pestañas

### Simulador onboarding

Flujo multi-paso (incluye días de entreno 2–6 y días preferidos opcionales) → código tipo `RD-INT-HYP-GYM-ACT2` + markdown compuesto. Acciones: copiar, descargar `coach-{codigo}.md`, guardar perfil en historial local.

### Constructor .md

Arma fragmentos marcando **features** por dimensión (9) + sección **Capacidades app**:

1. Sección → variante → checkboxes → preview editable.
2. **Aplicar al fragmento** → persiste en localStorage (el Simulador lo usa al instante).
3. **Exportar .md** / **Copiar** / **Importar contenido**.
4. Capacidades app: **Insertar en base** o exportar `app-capabilities.md`.

Borradores de selección: `coach_lab_builder_drafts_v1` en sessionStorage.

### Editor de fragmentos

CRUD por dimensión (`base`, `persona`, `goal`, `environment`, `activity`). Edición manual avanzada; convive con el Constructor.

**Por variante (.md):**

- Exportar / importar un solo `.md` con metadatos en frontmatter
- Importar solo contenido o `.md` completo
- Exportar todas las variantes de una dimensión o de la biblioteca completa

**Backup global:** exportar/importar JSON. **Restaurar defaults** recarga los textos del paquete `coach-prompts`.

## Persistencia

Todo en **localStorage** (no toca la API ni la app móvil):

- `coach_lab_fragments_v1`
- `coach_lab_profiles_v1`

## Flujo rápido del equipo

1. Ajusta variantes en **Constructor .md** (checkboxes) o en el **Editor** (texto libre).
2. Valida combinaciones en el **Simulador**.
3. Genera el `.md` en el simulador, copia y pega en **coach-chat → Settings → Instrucciones del agente**.
4. Arranca `npm run coach-api` y prueba el chat.

## Probar el prompt con el coach real

Mismo flujo que el paso 3–4 anterior.

## Documentación

Ver [docs/COACH-FRAGMENTS-GUIDE.md](../../docs/COACH-FRAGMENTS-GUIDE.md).
