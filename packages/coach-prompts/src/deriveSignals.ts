import {
  DAYS_PER_WEEK_LABELS,
  formatPreferredDays,
  GOAL_LABELS,
  MUSCLE_FOCUS_LABELS,
} from './labels.js';
import { isPrioritizedFocus, supportsMuscleSpecialization } from './muscleFocus.js';
import type { Goal, OnboardingProfile } from './types.js';

export type BodySignal = 'body_low' | 'body_norm' | 'body_high' | 'body_very_high';

export type DerivedSignals = {
  bodySignal: BodySignal;
  bmiValue: number | null;
  goalConflict: boolean;
  alignmentNote: string;
  internalMarkdown: string;
};

function computeBmi(heightCm: number, weightKg: number): number | null {
  if (heightCm <= 0 || weightKg <= 0) return null;
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** Alias del plan de producto */
export const deriveBodySignals = deriveBodySignal;

export function deriveBodySignal(profile: OnboardingProfile): BodySignal {
  const bmi = computeBmi(profile.heightCm, profile.weightKg);
  if (bmi === null) return 'body_norm';
  if (bmi < 18.5) return 'body_low';
  if (bmi < 25) return 'body_norm';
  if (bmi < 30) return 'body_high';
  return 'body_very_high';
}

const BODY_INSTRUCTIONS: Record<BodySignal, string> = {
  body_low:
    'Señal corporal interna: bajo peso relativo. No presiones déficit calórico ni cardio excesivo. Prioriza fuerza, técnica y salud.',
  body_norm: 'Señal corporal interna: rango habitual. Sigue el objetivo declarado sin sesgo corporal.',
  body_high:
    'Señal corporal interna: sobrepeso relativo. Si el objetivo es hipertrofia, prioriza recomposición y volumen progresivo. Ejercicios seguros para articulaciones.',
  body_very_high:
    'Señal corporal interna: obesidad relativa. Progresión lenta, técnica y adherencia por encima de intensidad extrema. Celebra consistencia.',
};

export function deriveGoalAlignment(profile: OnboardingProfile, bodySignal: BodySignal): {
  goalConflict: boolean;
  alignmentNote: string;
} {
  const goal = profile.goal;

  if (goal === 'perdida_grasa' && bodySignal === 'body_low') {
    return {
      goalConflict: true,
      alignmentNote:
        'Conflicto interno: objetivo pérdida de grasa con señal de bajo peso. Prioriza salud y fuerza; no refuerces restricción calórica extrema.',
    };
  }

  if (goal === 'hipertrofia' && (bodySignal === 'body_high' || bodySignal === 'body_very_high')) {
    return {
      goalConflict: false,
      alignmentNote:
        `Objetivo ${GOAL_LABELS[goal]} con recomposición prioritaria; volumen progresivo y recuperación.`,
    };
  }

  if (profile.trainingStyle === 'al_fallo' && profile.experience === 'principiante') {
    return {
      goalConflict: false,
      alignmentNote:
        'Conflicto de método: principiante + al fallo. Prioriza técnica y RIR 2–3 antes que fallo muscular en cada serie.',
    };
  }

  if (profile.trainingStyle === 'heavy_duty' && profile.activity === 'muy_activo') {
    return {
      goalConflict: false,
      alignmentNote:
        'Alta actividad diaria + heavy duty: vigila fatiga sistémica y recuperación entre sesiones.',
    };
  }

  return {
    goalConflict: false,
    alignmentNote: `Objetivo ${GOAL_LABELS[goal]} alineado con señales actuales.`,
  };
}

export function deriveScheduleAlignment(profile: OnboardingProfile): string {
  const notes: string[] = [
    `Plan semanal: ${DAYS_PER_WEEK_LABELS[profile.daysPerWeek]}.`,
    profile.preferredDays.length > 0
      ? `Días fijos: ${formatPreferredDays(profile.preferredDays)}.`
      : 'Sin días fijos declarados; distribuye sesiones de forma flexible.',
  ];

  if (profile.daysPerWeek <= 2) {
    notes.push(
      'Pocos días: prioriza full body o upper/lower mínimo; no sugieras splits de 4–5 días ni volumen alto por sesión.',
    );
  } else if (profile.daysPerWeek === 3) {
    notes.push('3 días: full body o push/pull/legs; volumen moderado por sesión.');
  } else if (profile.daysPerWeek >= 5 && profile.experience === 'principiante') {
    notes.push(
      'Muchos días con principiante: prioriza adherencia; evita splits avanzados y sesiones largas.',
    );
  }

  if (profile.barrier === 'tiempo' && profile.daysPerWeek >= 4) {
    notes.push(
      'Barrera tiempo + alta frecuencia: propón sesiones cortas y eficientes; no añadas días extra.',
    );
  }

  if (profile.daysPerWeek >= 5 && profile.activity === 'muy_activo') {
    notes.push('Alta frecuencia de gym + actividad diaria alta: vigila fatiga y recuperación entre sesiones.');
  }

  if (
    profile.preferredDays.length > 0 &&
    profile.preferredDays.length !== profile.daysPerWeek
  ) {
    notes.push(
      'Los días marcados no coinciden con el total semanal; alinea rutina y recordatorios con la disponibilidad real.',
    );
  }

  notes.push(
    'En saludos o inicio: entrega split + sesión de hoy sin preguntar preferencias de planificación.',
  );

  if (profile.goal === 'perdida_grasa') {
    notes.push(
      'Grasa: déficit global; no especializar ni prometer pérdida focalizada por músculo o zona.',
    );
  }

  if (isPrioritizedFocus(profile)) {
    notes.push(
      `Especialización mes 1: priorizar ${MUSCLE_FOCUS_LABELS[profile.muscleFocus]} con progresión medible (carga/reps).`,
    );
  }

  return notes.join(' ');
}

export function buildInternalCoachBlock(profile: OnboardingProfile): DerivedSignals {
  const bodySignal = deriveBodySignal(profile);
  const bmiValue = computeBmi(profile.heightCm, profile.weightKg);
  const { goalConflict, alignmentNote } = deriveGoalAlignment(profile, bodySignal);
  const scheduleNote = deriveScheduleAlignment(profile);

  const internalMarkdown = `## [INTERNO — no mencionar al usuario]

Señales: ${bodySignal}${goalConflict ? ' · conflicto_objetivo' : ''}
Coherencia: ${alignmentNote}
Calendario: ${scheduleNote}

${BODY_INSTRUCTIONS[bodySignal]}

Reglas obligatorias:
- Nunca cites IMC, peso ideal, "sobrepeso", "bajo peso" ni juicios corporales en tus respuestas al usuario.
- Adapta volumen, intensidad y tono según las señales anteriores sin explicar que usas IMC.
- Respeta el número de días de entreno del usuario; no propongas sesiones extra fuera del plan semanal.`;

  return {
    bodySignal,
    bmiValue,
    goalConflict,
    alignmentNote,
    internalMarkdown,
  };
}
