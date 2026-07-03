import type {
  Activity,
  Barrier,
  DaysPerWeek,
  Environment,
  Experience,
  Gender,
  Goal,
  Motivation,
  TrainingStyle,
  MuscleFocus,
  Weekday,
} from './types.js';

export const GOAL_LABELS: Record<Goal, string> = {
  hipertrofia: 'Hipertrofia',
  perdida_grasa: 'Pérdida de grasa',
  fuerza: 'Fuerza',
  mantenimiento: 'Mantenimiento',
};

export const EXPERIENCE_LABELS: Record<Experience, string> = {
  principiante: 'Principiante',
  intermedio: 'Intermedio',
  avanzado: 'Avanzado',
};

export const ACTIVITY_LABELS: Record<Activity, string> = {
  sedentario: 'Sedentario',
  ligero: 'Ligero',
  moderado: 'Moderado',
  muy_activo: 'Muy activo',
};

export const ENVIRONMENT_LABELS: Record<Environment, string> = {
  gym: 'Gimnasio',
  casa: 'Casa con equipo',
  calistenia: 'Calistenia',
};

export const GENDER_LABELS: Record<Gender, string> = {
  masculino: 'Masculino',
  femenino: 'Femenino',
  otro: 'Otro',
  prefiero_no_decir: 'Prefiero no decir',
};

export const PERSONA_DISPLAY: Record<Experience, string> = {
  principiante: 'Coach Motivador',
  intermedio: 'Coach Progresivo',
  avanzado: 'Coach Analítico',
};

export const MOTIVATION_LABELS: Record<Motivation, string> = {
  salud: 'Salud',
  estetica: 'Estética',
  rendimiento: 'Rendimiento',
  habito: 'Hábito',
  recuperar: 'Recuperar forma',
};

export const BARRIER_LABELS: Record<Barrier, string> = {
  tiempo: 'Falta de tiempo',
  motivacion: 'Motivación',
  verguenza: 'Vergüenza en el gym',
  lesion: 'Lesión previa',
  ninguna: 'Ninguna en particular',
};

export const TRAINING_STYLE_LABELS: Record<TrainingStyle, string> = {
  ciencia: 'Basado en ciencia',
  clasico: 'Clásico / volumen',
  al_fallo: 'Al fallo / intensidad',
  heavy_duty: 'Heavy duty',
  flexible: 'Híbrido / flexible',
};

export const DAYS_PER_WEEK_LABELS: Record<DaysPerWeek, string> = {
  2: '2 días por semana',
  3: '3 días por semana',
  4: '4 días por semana',
  5: '5 días por semana',
  6: '6 días por semana',
};

export const WEEKDAY_LABELS: Record<Weekday, string> = {
  lun: 'Lunes',
  mar: 'Martes',
  mie: 'Miércoles',
  jue: 'Jueves',
  vie: 'Viernes',
  sab: 'Sábado',
  dom: 'Domingo',
};

export const WEEKDAY_ORDER: Weekday[] = ['lun', 'mar', 'mie', 'jue', 'vie', 'sab', 'dom'];

export const MUSCLE_FOCUS_LABELS: Record<MuscleFocus, string> = {
  equilibrado: 'Cuerpo equilibrado (sin prioridad única)',
  pecho: 'Pecho',
  espalda: 'Espalda',
  hombro: 'Hombros',
  piernas: 'Piernas',
  brazos: 'Brazos',
  core: 'Core / abdomen',
  gluteos: 'Glúteos',
};

export function formatPreferredDays(days: Weekday[]): string {
  if (days.length === 0) return 'Flexible (sin días fijos)';
  return days.map((d) => WEEKDAY_LABELS[d]).join(', ');
}
