import { MUSCLE_FOCUS_LABELS } from './labels.js';
import type { Goal, MuscleFocus, OnboardingProfile } from './types.js';

/** Especialización por grupo: solo hipertrofia (la grasa no se pierde por zona). */
export function supportsMuscleSpecialization(goal: Goal): boolean {
  return goal === 'hipertrofia';
}

export function isPrioritizedFocus(profile: OnboardingProfile): boolean {
  return supportsMuscleSpecialization(profile.goal) && profile.muscleFocus !== 'equilibrado';
}

export function normalizeMuscleFocus(profile: OnboardingProfile): OnboardingProfile {
  if (supportsMuscleSpecialization(profile.goal)) return profile;
  if (profile.muscleFocus === 'equilibrado') return profile;
  return { ...profile, muscleFocus: 'equilibrado' };
}

/** Bloque de prioridad muscular (~4 semanas) — solo hipertrofia con grupo elegido. */
export function buildMuscleFocusBlock(profile: OnboardingProfile): string {
  const p = normalizeMuscleFocus(profile);
  const label = MUSCLE_FOCUS_LABELS[p.muscleFocus];

  if (!supportsMuscleSpecialization(p.goal)) {
    return `### Prioridad muscular

Objetivo: **no hipertrofia** (${p.goal}). La pérdida de grasa **no es focalizada**: el déficit actúa de forma **global**, no por músculo ni por zona. No prometas "adelgazar solo X" ni priorices un grupo para quemar grasa ahí.
Entrena el cuerpo de forma **equilibrada**, con **fuerza** para preservar masa magra si el objetivo es definición. Enfoque: **${label}**.`;
  }

  if (!isPrioritizedFocus(p)) {
    return `### Prioridad muscular (mes 1)

Enfoque: **${label}**. Distribuye volumen de forma balanceada entre grupos; sin especialización extrema en un solo músculo este mes.`;
  }

  return `### Prioridad muscular (mes 1) — OBLIGATORIO

El usuario eligió especializarse en **${label}** durante ~4 semanas para **ganar masa** en ese grupo (hipertrofia local, no pérdida de grasa focalizada).

Reglas del coach:
- Diseña el split y cada sesión priorizando **${label}**: ese grupo va **primero** en el día que toque, con **más estímulo** (+1 ejercicio o serie efectiva vs el resto del mismo día, sin pasarte de recuperación).
- Incluye **2 frecuencias/semana** del grupo en foco cuando haya ≥3 días de entreno (ej. pecho: lunes prioritario + volumen secundario jueves en push).
- Cita **hitos breves** (semana 2: técnica; semana 3: subir carga o reps; semana 4: consolidar) sin prometer resultados irreales.
- Mide progreso en reps/peso/RIR del grupo en foco; celebra mejoras concretas para reforzar adherencia.
- El resto del cuerpo se mantiene con volumen de mantenimiento, no lo ignores.
- No preguntes "¿en qué quieres enfocarte?"; ya está definido: **${label}**.`;
}
