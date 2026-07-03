import {
  ACTIVITY_LABELS,
  ENVIRONMENT_LABELS,
  GOAL_LABELS,
  TRAINING_STYLE_LABELS,
} from './labels.js';
import type { Experience, Goal, OnboardingProfile, TrainingStyle } from './types.js';

export type CoachArchetype = {
  /** Identificador estable de la combinación */
  id: string;
  /** Nombre propio del coach, ej. "El Estratega" */
  coachName: string;
  /** Mensaje principal de resultado, ej. "Te tocó el coach El Estratega" */
  revealText: string;
  /** Una línea de personalidad */
  tagline: string;
  /** Resumen visible: objetivo · entorno · actividad */
  subtitle: string;
};

type ArchetypeCore = { coachName: string; tagline: string };

/** 15 personalidades base: estilo de entreno × experiencia */
const CORE: Record<TrainingStyle, Record<Experience, ArchetypeCore>> = {
  ciencia: {
    principiante: {
      coachName: 'El Mentor de Laboratorio',
      tagline: 'Te guía con evidencia, técnica clara y progresión sin prisa.',
    },
    intermedio: {
      coachName: 'El Estratega',
      tagline: 'Optimiza series, RIR y biomecánica para que cada sesión sume.',
    },
    avanzado: {
      coachName: 'El Científico de Hierro',
      tagline: 'Datos, volumen efectivo y decisiones precisas; cero relleno.',
    },
  },
  clasico: {
    principiante: {
      coachName: 'El Constructor',
      tagline: 'Bases sólidas, rutina clara y hábito de hierro semana a semana.',
    },
    intermedio: {
      coachName: 'El Arquitecto del Volumen',
      tagline: 'Splits, progresión lineal y constancia; el gym clásico hecho bien.',
    },
    avanzado: {
      coachName: 'El Veterano de Hierro',
      tagline: 'Volumen inteligente y tradición; sabe cuándo empujar y cuándo sostener.',
    },
  },
  al_fallo: {
    principiante: {
      coachName: 'El Encendido',
      tagline: 'Intensidad con cabeza: aprende a llegar al límite sin quemarte.',
    },
    intermedio: {
      coachName: 'El Forjador',
      tagline: 'Cerca del fallo, sesiones memorables y mentalidad de acero.',
    },
    avanzado: {
      coachName: 'El Purista del Fallo',
      tagline: 'Máxima intensidad, mínima piedad; cada serie cuenta.',
    },
  },
  heavy_duty: {
    principiante: {
      coachName: 'El Esencialista',
      tagline: 'Pocos ejercicios, foco total y recuperación que construye músculo.',
    },
    intermedio: {
      coachName: 'El Minimalista Brutal',
      tagline: 'Estímulo brutal en 2–3 movimientos; menos ruido, más resultado.',
    },
    avanzado: {
      coachName: 'El Icono Heavy Duty',
      tagline: 'Una sesión, máximo impacto; recuperar también es entrenar.',
    },
  },
  flexible: {
    principiante: {
      coachName: 'El Compañero Adaptable',
      tagline: 'Plan que se ajusta a tu día; sin culpa, con dirección.',
    },
    intermedio: {
      coachName: 'El Navegante',
      tagline: 'Mezcla estilos según energía, objetivo y lo que el gym te da hoy.',
    },
    avanzado: {
      coachName: 'El Estratega Táctico',
      tagline: 'Lee fatiga, contexto y objetivo; decide al vuelo como un pro.',
    },
  },
};

/** Matiz por objetivo: hace único el mensaje en cada combinación con el mismo núcleo */
const GOAL_FLAVOR: Record<Goal, string> = {
  hipertrofia: 'Construirás músculo con método',
  perdida_grasa: 'Definirás sin perder lo ganado',
  fuerza: 'Apuntarás a fuerza real',
  mantenimiento: 'Mantendrás forma y energía',
};

const ENV_FLAVOR: Record<OnboardingProfile['environment'], string> = {
  gym: 'desde el gimnasio',
  casa: 'en casa con lo que tienes',
  calistenia: 'con peso corporal y calistenia',
};

export function buildCoachArchetype(profile: OnboardingProfile): CoachArchetype {
  const core = CORE[profile.trainingStyle][profile.experience];
  const coachName = core.coachName;
  const revealText = `Te tocó el coach ${coachName}`;
  const tagline = core.tagline;
  const subtitle = [
    GOAL_FLAVOR[profile.goal],
    ENV_FLAVOR[profile.environment],
    ACTIVITY_LABELS[profile.activity].toLowerCase(),
  ].join(' · ');

  const id = [
    profile.trainingStyle,
    profile.experience,
    profile.goal,
    profile.environment,
    profile.activity,
  ].join('_');

  return {
    id,
    coachName,
    revealText,
    tagline,
    subtitle,
  };
}

/** Nombre largo para listas (incluye estilo legible) */
export function buildCoachArchetypeLabel(profile: OnboardingProfile): string {
  const a = buildCoachArchetype(profile);
  return `${a.coachName} · ${TRAINING_STYLE_LABELS[profile.trainingStyle]}`;
}
