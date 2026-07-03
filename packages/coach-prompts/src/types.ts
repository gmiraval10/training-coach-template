export type Goal = 'hipertrofia' | 'perdida_grasa' | 'fuerza' | 'mantenimiento';
export type Experience = 'principiante' | 'intermedio' | 'avanzado';
export type TrainingStyle =
  | 'ciencia'
  | 'clasico'
  | 'al_fallo'
  | 'heavy_duty'
  | 'flexible';
export type Activity = 'sedentario' | 'ligero' | 'moderado' | 'muy_activo';
export type Environment = 'gym' | 'casa' | 'calistenia';
export type Gender = 'masculino' | 'femenino' | 'otro' | 'prefiero_no_decir';
export type WeightUnit = 'kg' | 'lbs';

export type Motivation =
  | 'salud'
  | 'estetica'
  | 'rendimiento'
  | 'habito'
  | 'recuperar';

export type Barrier =
  | 'tiempo'
  | 'motivacion'
  | 'verguenza'
  | 'lesion'
  | 'ninguna';

export type DaysPerWeek = 2 | 3 | 4 | 5 | 6;

export type Weekday = 'lun' | 'mar' | 'mie' | 'jue' | 'vie' | 'sab' | 'dom';

/** Grupo muscular prioritario ~4 semanas (especialización) */
export type MuscleFocus =
  | 'equilibrado'
  | 'pecho'
  | 'espalda'
  | 'hombro'
  | 'piernas'
  | 'brazos'
  | 'core'
  | 'gluteos';

export type FragmentDimension =
  | 'base'
  | 'persona'
  | 'training_style'
  | 'goal'
  | 'environment'
  | 'activity'
  | 'motivation'
  | 'barriers'
  | 'gender_context';

export type OnboardingProfile = {
  goal: Goal;
  trainingStyle: TrainingStyle;
  experience: Experience;
  activity: Activity;
  environment: Environment;
  motivation: Motivation;
  barrier: Barrier;
  /** Días de entrenamiento por semana (plan semanal) */
  daysPerWeek: DaysPerWeek;
  /** Días preferidos; vacío = flexible dentro del total semanal */
  preferredDays: Weekday[];
  /** Prioridad de hipertrofia ~1 mes; equilibrado = sin especializar */
  muscleFocus: MuscleFocus;
  age: number;
  heightCm: number;
  weightKg: number;
  gender: Gender;
  unit: WeightUnit;
};

export type CoachFragment = {
  id: string;
  dimension: FragmentDimension;
  key: string;
  label: string;
  content: string;
  version: number;
};

import type { CoachArchetype } from './coachArchetype.js';
import type { DerivedSignals } from './deriveSignals.js';

export type ComposedCoach = {
  code: string;
  displayName: string;
  archetype: CoachArchetype;
  markdown: string;
  /** Bloque solo para el equipo; no mostrar al usuario final */
  internalMarkdown: string;
  signals: DerivedSignals;
  profile: OnboardingProfile;
  fragmentIds: string[];
};
