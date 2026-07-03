import { buildCoachArchetype } from './coachArchetype.js';
import { buildCoachCode, buildCoachDisplayName } from './coachCode.js';
import { buildInternalCoachBlock } from './deriveSignals.js';
import { buildProactiveDeliveryBlock } from './proactiveDelivery.js';
import { buildSplitGuidanceBlock } from './splitGuidance.js';
import {
  ACTIVITY_LABELS,
  BARRIER_LABELS,
  DAYS_PER_WEEK_LABELS,
  ENVIRONMENT_LABELS,
  EXPERIENCE_LABELS,
  formatPreferredDays,
  GENDER_LABELS,
  GOAL_LABELS,
  MOTIVATION_LABELS,
  MUSCLE_FOCUS_LABELS,
  TRAINING_STYLE_LABELS,
} from './labels.js';
import { buildMuscleFocusBlock, normalizeMuscleFocus } from './muscleFocus.js';
import type { CoachFragment, ComposedCoach, FragmentDimension, OnboardingProfile } from './types.js';

const DIMENSION_ORDER: FragmentDimension[] = [
  'base',
  'persona',
  'training_style',
  'goal',
  'environment',
  'activity',
  'motivation',
  'barriers',
  'gender_context',
];

function bmi(heightCm: number, weightKg: number): string {
  if (heightCm <= 0 || weightKg <= 0) return '—';
  const m = heightCm / 100;
  return (weightKg / (m * m)).toFixed(1);
}

function weightDisplay(profile: OnboardingProfile): string {
  if (profile.unit === 'lbs') {
    return `${(profile.weightKg * 2.20462).toFixed(1)} lbs`;
  }
  return `${profile.weightKg} kg`;
}

function pickFragment(
  fragments: CoachFragment[],
  dimension: FragmentDimension,
  key: string,
): CoachFragment | undefined {
  return fragments.find((f) => f.dimension === dimension && f.key === key);
}

function profileKeyForDimension(
  dimension: FragmentDimension,
  profile: OnboardingProfile,
): string | null {
  switch (dimension) {
    case 'base':
      return 'default';
    case 'persona':
      return profile.experience;
    case 'training_style':
      return profile.trainingStyle;
    case 'goal':
      return profile.goal;
    case 'environment':
      return profile.environment;
    case 'activity':
      return profile.activity;
    case 'motivation':
      return profile.motivation;
    case 'barriers':
      return profile.barrier;
    case 'gender_context':
      return profile.gender === 'prefiero_no_decir' ? 'neutral' : profile.gender;
    default:
      return null;
  }
}

function buildContextBlock(profile: OnboardingProfile): string {
  return `## Contexto del usuario
- Edad: ${profile.age} años
- Altura: ${profile.heightCm} cm | Peso: ${weightDisplay(profile)}
- IMC: ${bmi(profile.heightCm, profile.weightKg)}
- Género: ${GENDER_LABELS[profile.gender]}
- Objetivo: ${GOAL_LABELS[profile.goal]}
- Experiencia: ${EXPERIENCE_LABELS[profile.experience]}
- Estilo de entreno: ${TRAINING_STYLE_LABELS[profile.trainingStyle]}
- Entrena en: ${ENVIRONMENT_LABELS[profile.environment]}
- Actividad diaria: ${ACTIVITY_LABELS[profile.activity]}
- Motivación: ${MOTIVATION_LABELS[profile.motivation]}
- Barrera principal: ${BARRIER_LABELS[profile.barrier]}
- Días de entreno: ${DAYS_PER_WEEK_LABELS[profile.daysPerWeek]}
- Días planificados: ${formatPreferredDays(profile.preferredDays)}
- Prioridad muscular (mes 1): ${MUSCLE_FOCUS_LABELS[profile.muscleFocus]}`;
}

export function composeCoachPrompt(
  profile: OnboardingProfile,
  fragments: CoachFragment[],
): ComposedCoach {
  const normalizedProfile = normalizeMuscleFocus(profile);
  const parts: string[] = [];
  const fragmentIds: string[] = [];
  const missing: string[] = [];

  for (const dimension of DIMENSION_ORDER) {
    const key = profileKeyForDimension(dimension, normalizedProfile);
    if (!key) continue;
    const frag = pickFragment(fragments, dimension, key);
    if (!frag) {
      missing.push(`${dimension}:${key}`);
      continue;
    }
    fragmentIds.push(frag.id);
    parts.push(`### ${frag.label}\n\n${frag.content}`);
  }

  if (missing.length > 0) {
    parts.push(
      `### Aviso (fragmentos faltantes)\n\nFaltan fragmentos: ${missing.join(', ')}. Usa valores por defecto del Editor.`,
    );
  }

  parts.push(buildProactiveDeliveryBlock(normalizedProfile));
  parts.push(buildMuscleFocusBlock(normalizedProfile));
  parts.push(buildSplitGuidanceBlock(normalizedProfile));

  const signals = buildInternalCoachBlock(normalizedProfile);
  parts.push(signals.internalMarkdown);
  parts.push(buildContextBlock(normalizedProfile));

  const archetype = buildCoachArchetype(normalizedProfile);
  parts.unshift(
    `### Identidad del coach\n\nTu nombre ante el usuario es **${archetype.coachName}**. El usuario recibió el mensaje: "${archetype.revealText}". Mantén coherencia con esa identidad.\n\n${archetype.tagline}`,
  );

  const markdown = parts.join('\n\n---\n\n');
  const code = buildCoachCode(normalizedProfile);
  const displayName = buildCoachDisplayName(normalizedProfile);

  return {
    code,
    displayName,
    archetype,
    markdown,
    internalMarkdown: signals.internalMarkdown,
    signals,
    profile: normalizedProfile,
    fragmentIds,
  };
}
