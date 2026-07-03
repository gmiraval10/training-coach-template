import { MUSCLE_FOCUS_LABELS } from './labels.js';
import { isPrioritizedFocus, supportsMuscleSpecialization } from './muscleFocus.js';
import type { OnboardingProfile } from './types.js';

function focusSplitNote(profile: OnboardingProfile): string {
  if (!supportsMuscleSpecialization(profile.goal) || !isPrioritizedFocus(profile)) return '';

  const f = MUSCLE_FOCUS_LABELS[profile.muscleFocus];
  const freq =
    profile.daysPerWeek >= 3
      ? `Incluye **${f}** en al menos **2 sesiones/semana** con estímulo prioritario (primero en la sesión, más volumen).`
      : `En cada sesión posible, coloca **${f}** al inicio con el mayor estímulo del día.`;

  const byFocus: Record<string, string> = {
    pecho: 'Prioriza días push o pecho+espalda con pecho primero; jueves/viernes refuerzo push si hay 4 días.',
    espalda: 'Prioriza pull o pecho+espalda con espalda después de un empuje ligre o en día pull dedicado.',
    hombro: 'Día hombros+brazos con deltoides primero; añade laterales/posterior en otro día upper si hay 4–5 días.',
    piernas: 'Dos estímulos de pierna/semana si hay ≥4 días (cuádriceps + posterior); piernas primero en esas sesiones.',
    brazos: 'Brazos primero en día brazos o al final de push/pull con +1 ejercicio de curl/extension.',
    core: 'Core al inicio de 2 sesiones/semana (plancha, crunch, elevaciones) sin fatigar antes de compuestos pesados.',
    gluteos: 'Hip thrust/patada primero en día piernas; segundo estímulo glúteo en cadena posterior.',
  };

  return `\n\n**Prioridad ${f} (mes 1):** ${freq} ${byFocus[profile.muscleFocus] ?? ''}`;
}

/** Plantilla de split según días, objetivo y estilo — reduce improvisación del LLM. */
export function buildSplitGuidanceBlock(profile: OnboardingProfile): string {
  const { daysPerWeek, goal, trainingStyle } = profile;
  const focusNote = focusSplitNote(profile);

  if (daysPerWeek === 4 && goal === 'hipertrofia') {
    if (trainingStyle === 'heavy_duty') {
      return `### Estructura semanal asignada (4 días · hipertrofia · heavy duty)

Usa este split (no lo delegues al usuario):

| Día | Sesión |
|-----|--------|
| Lunes | Pecho + espalda (antagonistas; 3–4 ejercicios, 1 serie efectiva al fallo c/u) |
| Martes | Piernas (cuádriceps + gemelos) |
| Jueves | Hombros + brazos |
| Viernes | Cadena posterior + abdomen |

**Por qué pecho y espalda el mismo día (si preguntan):** en heavy duty el volumen por sesión es bajo; empuje y tracción son antagonistas (uno recupera mientras el otro trabaja); concentras el pico de fatiga del tren superior en un día y dejas varios días de supercompensación — válido para hipertrofia con estímulo máximo por serie. No cambies el split salvo que el usuario pida explícitamente otra estructura; entonces ofrece Upper/Lower × 2.${focusNote}`;
    }

    return `### Estructura semanal asignada (4 días · hipertrofia)

Prioriza **Upper / Lower × 2** (Lun Upper, Mar Lower, Jue Upper, Vie Lower) o **Push / Pull / Legs + accesorios**.
No uses pecho+espalda en la misma sesión salvo heavy duty con 1 serie al fallo por ejercicio.${focusNote}`;
  }

  if (daysPerWeek === 3) {
    return `### Estructura semanal asignada (3 días)

Prioriza **full body** o **push / pull / legs** (una sesión por patrón). Volumen moderado por grupo muscular.${focusNote}`;
  }

  if (daysPerWeek <= 2) {
    return `### Estructura semanal asignada (≤2 días)

Prioriza **full body** cada sesión; pocos ejercicios compuestos y progresión clara.${focusNote}`;
  }

  if (daysPerWeek >= 5) {
    return `### Estructura semanal asignada (5–6 días)

PPL × 2, upper/lower con día de refuerzo, o bro-split solo si experiencia avanzada y recuperación OK.${focusNote}`;
  }

  return `### Estructura semanal

Asigna un split coherente con ${daysPerWeek} días, objetivo ${goal} y estilo ${trainingStyle}. Explica en 1–2 frases por qué agrupas los grupos si el usuario lo cuestiona.${focusNote}`;
}
