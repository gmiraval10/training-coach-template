import { buildCoachArchetype } from './coachArchetype.js';
import type { OnboardingProfile, TrainingStyle } from './types.js';

const EXP_CODE: Record<OnboardingProfile['experience'], string> = {
  principiante: 'PRN',
  intermedio: 'INT',
  avanzado: 'AVZ',
};

const GOAL_CODE: Record<OnboardingProfile['goal'], string> = {
  hipertrofia: 'HYP',
  perdida_grasa: 'CUT',
  fuerza: 'STR',
  mantenimiento: 'MNT',
};

const ENV_CODE: Record<OnboardingProfile['environment'], string> = {
  gym: 'GYM',
  casa: 'HOM',
  calistenia: 'CAL',
};

const ACT_CODE: Record<OnboardingProfile['activity'], string> = {
  sedentario: 'ACT0',
  ligero: 'ACT1',
  moderado: 'ACT2',
  muy_activo: 'ACT3',
};

const STY_CODE: Record<TrainingStyle, string> = {
  ciencia: 'SCI',
  clasico: 'CLA',
  al_fallo: 'FAIL',
  heavy_duty: 'HD',
  flexible: 'FLX',
};

export function buildCoachCode(profile: OnboardingProfile): string {
  return [
    'TC',
    EXP_CODE[profile.experience],
    STY_CODE[profile.trainingStyle],
    GOAL_CODE[profile.goal],
    ENV_CODE[profile.environment],
    ACT_CODE[profile.activity],
  ].join('-');
}

export function buildCoachDisplayName(profile: OnboardingProfile): string {
  return buildCoachArchetype(profile).coachName;
}
