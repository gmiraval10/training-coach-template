import { useMemo, useState } from 'react';
import {
  composeCoachPrompt,
  MUSCLE_FOCUS_LABELS,
  supportsMuscleSpecialization,
  type Activity,
  type Barrier,
  type CoachFragment,
  type ComposedCoach,
  type Environment,
  type Experience,
  type Gender,
  type Goal,
  type DaysPerWeek,
  type Motivation,
  type MuscleFocus,
  type OnboardingProfile,
  type TrainingStyle,
  type Weekday,
  type WeightUnit,
  WEEKDAY_ORDER,
} from '@training-coach/coach-prompts';
import {
  deleteSavedProfile,
  loadSavedProfiles,
  saveProfileEntry,
  type SavedProfile,
} from '../lib/storage';

const MUSCLE_FOCUSES: { value: MuscleFocus; label: string; hint?: string }[] = [
  { value: 'equilibrado', label: 'Todo el cuerpo', hint: 'Sin priorizar un solo grupo este mes' },
  { value: 'pecho', label: 'Pecho' },
  { value: 'espalda', label: 'Espalda' },
  { value: 'hombro', label: 'Hombros' },
  { value: 'piernas', label: 'Piernas' },
  { value: 'brazos', label: 'Brazos' },
  { value: 'gluteos', label: 'Glúteos' },
  { value: 'core', label: 'Core / abdomen' },
];

const GOALS: { value: Goal; label: string }[] = [
  { value: 'hipertrofia', label: 'Hipertrofia' },
  { value: 'perdida_grasa', label: 'Pérdida de grasa' },
  { value: 'fuerza', label: 'Fuerza' },
  { value: 'mantenimiento', label: 'Mantenimiento' },
];

const EXPERIENCES: { value: Experience; label: string }[] = [
  { value: 'principiante', label: 'Principiante' },
  { value: 'intermedio', label: 'Intermedio' },
  { value: 'avanzado', label: 'Avanzado' },
];

const MOTIVATIONS: { value: Motivation; label: string }[] = [
  { value: 'salud', label: 'Salud' },
  { value: 'estetica', label: 'Estética' },
  { value: 'rendimiento', label: 'Rendimiento' },
  { value: 'habito', label: 'Crear hábito' },
  { value: 'recuperar', label: 'Recuperar forma' },
];

const BARRIERS: { value: Barrier; label: string }[] = [
  { value: 'tiempo', label: 'Falta de tiempo' },
  { value: 'motivacion', label: 'Me cuesta mantener motivación' },
  { value: 'verguenza', label: 'Vergüenza en el gym' },
  { value: 'lesion', label: 'Lesión o molestia previa' },
  { value: 'ninguna', label: 'Ninguna en particular' },
];

const ACTIVITIES: { value: Activity; label: string }[] = [
  { value: 'sedentario', label: 'Sedentario' },
  { value: 'ligero', label: 'Ligero' },
  { value: 'moderado', label: 'Moderado' },
  { value: 'muy_activo', label: 'Muy activo' },
];

const ENVIRONMENTS: { value: Environment; label: string }[] = [
  { value: 'gym', label: 'Gimnasio' },
  { value: 'casa', label: 'Casa' },
  { value: 'calistenia', label: 'Calistenia' },
];

const GENDERS: { value: Gender; label: string }[] = [
  { value: 'masculino', label: 'Masculino' },
  { value: 'femenino', label: 'Femenino' },
  { value: 'otro', label: 'Otro' },
  { value: 'prefiero_no_decir', label: 'Prefiero no decir' },
];

const TRAINING_STYLES: { value: TrainingStyle; label: string; hint: string }[] = [
  {
    value: 'ciencia',
    label: 'Basado en ciencia',
    hint: 'Evidencia, RIR/RPE, técnica y biomecánica',
  },
  {
    value: 'clasico',
    label: 'Clásico / volumen',
    hint: 'Splits, series × reps, progresión lineal',
  },
  {
    value: 'al_fallo',
    label: 'Al fallo / intensidad',
    hint: 'Cerca del fallo, sesiones exigentes',
  },
  {
    value: 'heavy_duty',
    label: 'Heavy duty',
    hint: 'Pocos ejercicios, máximo estímulo',
  },
  {
    value: 'flexible',
    label: 'Híbrido / flexible',
    hint: 'El plan se adapta a tu día',
  },
];

const DAYS_PER_WEEK: { value: string; label: string }[] = [
  { value: '2', label: '2 días' },
  { value: '3', label: '3 días' },
  { value: '4', label: '4 días' },
  { value: '5', label: '5 días' },
  { value: '6', label: '6 días' },
];

const WEEKDAYS: { value: Weekday; label: string }[] = [
  { value: 'lun', label: 'Lun' },
  { value: 'mar', label: 'Mar' },
  { value: 'mie', label: 'Mié' },
  { value: 'jue', label: 'Jue' },
  { value: 'vie', label: 'Vie' },
  { value: 'sab', label: 'Sáb' },
  { value: 'dom', label: 'Dom' },
];

const STEPS = [
  'Bienvenida',
  'Objetivo',
  'Enfoque muscular',
  'Biométricos',
  'Experiencia',
  'Estilo',
  'Motivación',
  'Barrera',
  'Días de entreno',
  'Entorno',
  'Resultado',
];

const RESULT_STEP = STEPS.length - 1;

type Props = {
  fragments: CoachFragment[];
};

function defaultProfile(): OnboardingProfile {
  return {
    goal: 'hipertrofia',
    trainingStyle: 'ciencia',
    experience: 'intermedio',
    activity: 'moderado',
    environment: 'gym',
    motivation: 'habito',
    barrier: 'ninguna',
    daysPerWeek: 3,
    preferredDays: [],
    muscleFocus: 'equilibrado',
    age: 28,
    heightCm: 175,
    weightKg: 75,
    gender: 'prefiero_no_decir',
    unit: 'kg',
  };
}

function newId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function OnboardingSimulator({ fragments }: Props) {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<OnboardingProfile>(defaultProfile);
  const [result, setResult] = useState<ComposedCoach | null>(null);
  const [saved, setSaved] = useState<SavedProfile[]>(() => loadSavedProfiles());
  const [msg, setMsg] = useState<string | null>(null);
  const [savingRepo, setSavingRepo] = useState(false);
  const [showInternal, setShowInternal] = useState(false);

  const composed = useMemo(() => {
    if (step < RESULT_STEP) return null;
    return composeCoachPrompt(profile, fragments);
  }, [step, profile, fragments]);

  function patch(p: Partial<OnboardingProfile>) {
    setProfile((prev) => {
      const next = { ...prev, ...p };
      if (p.daysPerWeek !== undefined && next.preferredDays.length > p.daysPerWeek) {
        next.preferredDays = next.preferredDays.slice(0, p.daysPerWeek);
      }
      return next;
    });
  }

  function toggleWeekday(day: Weekday) {
    const current = profile.preferredDays;
    if (current.includes(day)) {
      patch({ preferredDays: current.filter((d) => d !== day) });
      return;
    }
    if (current.length >= profile.daysPerWeek) {
      setMsg(`Máximo ${profile.daysPerWeek} días (según tu disponibilidad semanal).`);
      return;
    }
    const ordered = WEEKDAY_ORDER.filter((d) => [...current, day].includes(d));
    patch({ preferredDays: ordered });
    setMsg(null);
  }

  function onNext() {
    if (step < RESULT_STEP - 1) {
      setStep((s) => s + 1);
      return;
    }
    if (step === RESULT_STEP - 1) {
      const c = composeCoachPrompt(profile, fragments);
      setResult(c);
      setStep(RESULT_STEP);
      return;
    }
  }

  function onBack() {
    if (step > 0 && step < RESULT_STEP) setStep((s) => s - 1);
  }

  function copyMarkdown() {
    const md = result?.markdown ?? composed?.markdown;
    if (!md) return;
    void navigator.clipboard.writeText(md);
    setMsg('Markdown copiado al portapapeles.');
  }

  function downloadMd() {
    const c = result ?? composed;
    if (!c) return;
    const blob = new Blob([c.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `coach-${c.code}.md`;
    a.click();
    URL.revokeObjectURL(url);
    setMsg(`Descargado coach-${c.code}.md`);
  }

  function saveToHistory() {
    const c = result ?? composed;
    if (!c) return;
    const entry: SavedProfile = {
      id: newId(),
      label: c.archetype.coachName,
      profile: c.profile,
      composedCode: c.code,
      savedAt: Date.now(),
    };
    saveProfileEntry(entry);
    setSaved(loadSavedProfiles());
    setMsg('Perfil guardado en historial local.');
  }

  async function saveToRepo() {
    const c = result ?? composed;
    if (!c) return;
    setSavingRepo(true);
    setMsg(null);
    try {
      const res = await fetch('/api/coaches/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: c.code,
          displayName: c.displayName,
          archetypeName: c.archetype.coachName,
          markdown: c.markdown,
          internalMarkdown: c.internalMarkdown,
          profile: c.profile,
          setAsDefault: true,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; coachId?: string; error?: string };
      if (!res.ok || !data.ok) throw new Error(data.error || 'Error al guardar');
      setMsg(`Coach guardado en prompts/coaches/${data.coachId}.md y marcado predeterminado.`);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      setMsg(
        `No se pudo guardar en el repo (${message}). ¿Está corriendo ./dashboard/start.sh en otra terminal?`,
      );
    } finally {
      setSavingRepo(false);
    }
  }

  function loadProfile(p: OnboardingProfile) {
    setProfile({
      ...defaultProfile(),
      ...p,
      trainingStyle: p.trainingStyle ?? 'flexible',
      motivation: p.motivation ?? 'habito',
      barrier: p.barrier ?? 'ninguna',
      daysPerWeek: p.daysPerWeek ?? 3,
      preferredDays: p.preferredDays ?? [],
      muscleFocus:
        (p.goal ?? 'hipertrofia') === 'hipertrofia' ? (p.muscleFocus ?? 'equilibrado') : 'equilibrado',
    });
    setStep(0);
    setResult(null);
    setMsg('Perfil cargado. Completa el simulador de nuevo.');
  }

  function OptionGrid<T extends string>({
    options,
    value,
    onSelect,
  }: {
    options: { value: T; label: string }[];
    value: T;
    onSelect: (v: T) => void;
  }) {
    return (
      <div className="option-grid">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={`option-btn ${value === o.value ? 'selected' : ''}`}
            onClick={() => onSelect(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    );
  }

  const display = result ?? composed;

  return (
    <div>
      {msg ? <div className="msg ok">{msg}</div> : null}

      <div className="progress">
        {STEPS.map((_, i) => (
          <div key={i} className={`progress-dot ${i <= step ? 'on' : ''}`} title={STEPS[i]} />
        ))}
      </div>

      {step === 0 ? (
        <div className="card">
          <h2>Tu Coach IA, tu nueva rutina</h2>
          <p style={{ color: 'var(--muted)' }}>
            Simula el onboarding y genera el system prompt compuesto (estilo test de personalidad).
          </p>
          <button type="button" className="primary" onClick={onNext}>
            Empezar
          </button>
        </div>
      ) : null}

      {step === 1 ? (
        <div className="card">
          <h2>¿Cuál es tu objetivo principal?</h2>
          <OptionGrid
            options={GOALS}
            value={profile.goal}
            onSelect={(v) =>
              patch({
                goal: v,
                muscleFocus: v === 'hipertrofia' ? profile.muscleFocus : 'equilibrado',
              })
            }
          />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="card">
          {supportsMuscleSpecialization(profile.goal) ? (
            <>
              <h2>¿En qué zona quieres enfocarte este mes?</h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                Solo para <strong>hipertrofia</strong>: el coach prioriza ese grupo ~4 semanas (más
                volumen y progresión en pecho, piernas, etc.). La grasa no se pierde por zona.
              </p>
              <div className="option-grid">
                {MUSCLE_FOCUSES.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    className={`option-btn ${profile.muscleFocus === o.value ? 'selected' : ''}`}
                    onClick={() => patch({ muscleFocus: o.value })}
                  >
                    <strong>{o.label}</strong>
                    {o.hint ? (
                      <span
                        style={{ display: 'block', color: 'var(--muted)', fontSize: '0.8rem', marginTop: 4 }}
                      >
                        {o.hint}
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2>Plan equilibrado</h2>
              <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
                Con <strong>pérdida de grasa</strong>, fuerza o mantenimiento la grasa no se reduce
                focalizando un músculo: el déficit es <strong>global</strong>. El coach armará un plan
                equilibrado y, si aplica, fuerza para mantener músculo — no “adelgazar solo brazos” o
                “solo abdomen”.
              </p>
            </>
          )}
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="card">
          <h2>Datos biométricos</h2>
          <div className="row-2">
            <div>
              <label htmlFor="age">Edad</label>
              <input
                id="age"
                type="number"
                min={14}
                max={99}
                value={profile.age}
                onChange={(e) => patch({ age: Number(e.target.value) || 18 })}
              />
            </div>
            <div>
              <label htmlFor="gender">Género</label>
              <select
                id="gender"
                value={profile.gender}
                onChange={(e) => patch({ gender: e.target.value as Gender })}
              >
                {GENDERS.map((g) => (
                  <option key={g.value} value={g.value}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="row-2">
            <div>
              <label htmlFor="height">Altura (cm)</label>
              <input
                id="height"
                type="number"
                value={profile.heightCm}
                onChange={(e) => patch({ heightCm: Number(e.target.value) || 170 })}
              />
            </div>
            <div>
              <label htmlFor="weight">Peso (kg en almacenamiento)</label>
              <input
                id="weight"
                type="number"
                value={profile.weightKg}
                onChange={(e) => patch({ weightKg: Number(e.target.value) || 70 })}
              />
            </div>
          </div>
          <label>Unidad de visualización</label>
          <OptionGrid
            options={[
              { value: 'kg' as WeightUnit, label: 'Kilogramos' },
              { value: 'lbs' as WeightUnit, label: 'Libras' },
            ]}
            value={profile.unit}
            onSelect={(v) => patch({ unit: v })}
          />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="card">
          <h2>Experiencia en el gimnasio</h2>
          <OptionGrid
            options={EXPERIENCES}
            value={profile.experience}
            onSelect={(v) => patch({ experience: v })}
          />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 5 ? (
        <div className="card">
          <h2>¿Qué enfoque de entrenamiento te representa?</h2>
          <div className="option-grid">
            {TRAINING_STYLES.map((o) => (
              <button
                key={o.value}
                type="button"
                className={`option-btn ${profile.trainingStyle === o.value ? 'selected' : ''}`}
                onClick={() => patch({ trainingStyle: o.value })}
              >
                <strong>{o.label}</strong>
                <span style={{ display: 'block', color: 'var(--muted)', fontSize: '0.8rem', marginTop: 4 }}>
                  {o.hint}
                </span>
              </button>
            ))}
          </div>
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 6 ? (
        <div className="card">
          <h2>¿Qué te trae aquí?</h2>
          <OptionGrid
            options={MOTIVATIONS}
            value={profile.motivation}
            onSelect={(v) => patch({ motivation: v })}
          />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 7 ? (
        <div className="card">
          <h2>¿Qué es lo que más te frena?</h2>
          <OptionGrid options={BARRIERS} value={profile.barrier} onSelect={(v) => patch({ barrier: v })} />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 8 ? (
        <div className="card">
          <h2>¿Cuántos días puedes entrenar?</h2>
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem', marginBottom: '0.75rem' }}>
            El coach ajustará volumen, tipo de rutina y expectativas a tu calendario real.
          </p>
          <OptionGrid
            options={DAYS_PER_WEEK}
            value={String(profile.daysPerWeek)}
            onSelect={(v) => patch({ daysPerWeek: Number(v) as DaysPerWeek })}
          />
          <h3 style={{ marginTop: '1rem' }}>¿Qué días prefieres? (opcional)</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
            Elige hasta {profile.daysPerWeek} días. Si no marcas ninguno, el plan es flexible.
          </p>
          <div className="option-grid weekday-grid">
            {WEEKDAYS.map((d) => (
              <button
                key={d.value}
                type="button"
                className={`option-btn ${profile.preferredDays.includes(d.value) ? 'selected' : ''}`}
                onClick={() => toggleWeekday(d.value)}
              >
                {d.label}
              </button>
            ))}
          </div>
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Siguiente
            </button>
          </div>
        </div>
      ) : null}

      {step === 9 ? (
        <div className="card">
          <h2>Entorno y actividad</h2>
          <h3>¿Dónde entrenas?</h3>
          <OptionGrid
            options={ENVIRONMENTS}
            value={profile.environment}
            onSelect={(v) => patch({ environment: v })}
          />
          <h3>Actividad diaria fuera del gym</h3>
          <OptionGrid
            options={ACTIVITIES}
            value={profile.activity}
            onSelect={(v) => patch({ activity: v })}
          />
          <div className="btn-row">
            <button type="button" onClick={onBack}>
              Atrás
            </button>
            <button type="button" className="primary" onClick={onNext}>
              Generar mi Coach
            </button>
          </div>
        </div>
      ) : null}

      {step === RESULT_STEP && display ? (
        <div className="card">
          <h2>Tu Coach</h2>
          <p style={{ margin: '0 0 0.5rem', fontSize: '1.35rem', fontWeight: 700 }}>
            {display.archetype.revealText}
          </p>
          <p style={{ margin: '0 0 0.75rem', color: 'var(--muted)' }}>{display.archetype.tagline}</p>
          <p style={{ margin: '0 0 1rem', fontSize: '0.95rem' }}>{display.archetype.subtitle}</p>
          <div className="badge">{display.code}</div>
          {supportsMuscleSpecialization(display.profile.goal) ? (
            <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--muted)' }}>
              Enfoque mes 1: <strong>{MUSCLE_FOCUS_LABELS[display.profile.muscleFocus]}</strong>
            </p>
          ) : (
            <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--muted)' }}>
              Entrenamiento equilibrado (sin especialización por grupo — la grasa no es focalizada).
            </p>
          )}

          <details
            className="internal-details"
            open={showInternal}
            onToggle={(e) => setShowInternal(e.currentTarget.open)}
          >
            <summary>Bloque interno (solo equipo — no mostrar al usuario)</summary>
            <p style={{ fontSize: '0.85rem', color: 'var(--muted)', margin: '0.5rem 0' }}>
              Señal: {display.signals.bodySignal}
              {display.signals.goalConflict ? ' · conflicto' : ''} — {display.signals.alignmentNote}
            </p>
            <div className="preview internal-preview">{display.internalMarkdown}</div>
          </details>

          <h3 style={{ marginTop: '1rem' }}>Prompt completo</h3>
          <div className="preview">{display.markdown}</div>
          <div className="btn-row">
            <button type="button" className="primary" disabled={savingRepo} onClick={() => void saveToRepo()}>
              {savingRepo ? 'Guardando…' : 'Guardar en Training Coach'}
            </button>
            <button type="button" onClick={copyMarkdown}>
              Copiar .md
            </button>
            <button type="button" onClick={downloadMd}>
              Descargar
            </button>
            <button type="button" onClick={saveToHistory}>
              Historial local
            </button>
            <button
              type="button"
              onClick={() => {
                setStep(0);
                setResult(null);
              }}
            >
              Nuevo test
            </button>
          </div>
        </div>
      ) : null}

      {saved.length > 0 ? (
        <div className="card">
          <h2>Historial local</h2>
          <ul className="saved-list">
            {saved.map((s) => (
              <li key={s.id}>
                <span>
                  <strong>{s.composedCode}</strong> — {s.label}
                </span>
                <span>
                  <button type="button" onClick={() => loadProfile(s.profile)}>
                    Cargar
                  </button>
                  <button
                    type="button"
                    className="danger"
                    style={{ marginLeft: '0.35rem' }}
                    onClick={() => {
                      deleteSavedProfile(s.id);
                      setSaved(loadSavedProfiles());
                    }}
                  >
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
