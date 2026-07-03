import { useMemo, useState } from 'react';
import type { CoachFragment, FragmentDimension } from '@training-coach/coach-prompts';
import {
  applyImportedMd,
  downloadTextFile,
  exportFragmentToMd,
  fragmentFilename,
  fragmentFromParsedMd,
  parseFragmentMd,
} from '../lib/fragmentMd';
import {
  exportFragmentsJson,
  importFragmentsJson,
  resetFragments,
  saveFragments,
} from '../lib/storage';

const DIMENSIONS: FragmentDimension[] = [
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

const DIM_LABELS: Record<FragmentDimension, string> = {
  base: 'Base',
  persona: 'Persona (experiencia)',
  training_style: 'Estilo de entreno',
  goal: 'Objetivo',
  environment: 'Entorno',
  activity: 'Actividad',
  motivation: 'Motivación',
  barriers: 'Barreras',
  gender_context: 'Contexto de género',
};

type Props = {
  fragments: CoachFragment[];
  onChange: (next: CoachFragment[]) => void;
};

export function FragmentEditor({ fragments, onChange }: Props) {
  const [dim, setDim] = useState<FragmentDimension>('persona');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const inDim = useMemo(
    () => fragments.filter((f) => f.dimension === dim),
    [fragments, dim],
  );

  const selected = fragments.find((f) => f.id === selectedId) ?? inDim[0] ?? null;

  function persist(next: CoachFragment[]) {
    saveFragments(next);
    onChange(next);
  }

  function updateSelected(patch: Partial<CoachFragment>) {
    if (!selected) return;
    const next = fragments.map((f) =>
      f.id === selected.id ? { ...f, ...patch, version: f.version + 1 } : f,
    );
    persist(next);
  }

  function addFragment() {
    const key = `custom_${Date.now().toString(36).slice(2, 6)}`;
    const frag: CoachFragment = {
      id: `${dim}:${key}`,
      dimension: dim,
      key,
      label: 'Nueva variante',
      content: 'Describe el comportamiento del coach para esta variante.',
      version: 1,
    };
    persist([...fragments, frag]);
    setSelectedId(frag.id);
    setMsg({ type: 'ok', text: 'Fragmento creado.' });
  }

  function duplicateSelected() {
    if (!selected) return;
    const key = `${selected.key}_copy`;
    const frag: CoachFragment = {
      ...selected,
      id: `${dim}:${key}`,
      key,
      label: `${selected.label} (copia)`,
      version: 1,
    };
    persist([...fragments, frag]);
    setSelectedId(frag.id);
  }

  function deleteSelected() {
    if (!selected) return;
    if (!confirm(`¿Eliminar "${selected.label}"?`)) return;
    const next = fragments.filter((f) => f.id !== selected.id);
    persist(next);
    setSelectedId(next.find((f) => f.dimension === dim)?.id ?? null);
  }

  function handleRestore() {
    if (!confirm('¿Restaurar todos los fragmentos por defecto? Se perderán los cambios locales.')) return;
    const next = resetFragments();
    onChange(next);
    setSelectedId(next.find((f) => f.dimension === dim)?.id ?? null);
    setMsg({ type: 'ok', text: 'Defaults restaurados.' });
  }

  function handleExport() {
    const blob = new Blob([exportFragmentsJson(fragments)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'coach-fragments.json';
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ type: 'ok', text: 'JSON exportado.' });
  }

  function handleImport() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const next = importFragmentsJson(text);
        persist(next);
        setMsg({ type: 'ok', text: `Importados ${next.length} fragmentos.` });
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Error al importar' });
      }
    };
    input.click();
  }

  function exportSelectedMd() {
    if (!selected) return;
    downloadTextFile(fragmentFilename(selected), exportFragmentToMd(selected));
    setMsg({ type: 'ok', text: `Exportado ${fragmentFilename(selected)}` });
  }

  function exportDimensionMd() {
    const list = inDim;
    if (list.length === 0) return;
    for (const f of list) {
      downloadTextFile(fragmentFilename(f), exportFragmentToMd(f));
    }
    setMsg({
      type: 'ok',
      text: `Exportados ${list.length} archivos .md (${DIM_LABELS[dim]}).`,
    });
  }

  function exportAllMd() {
    for (const f of fragments) {
      downloadTextFile(fragmentFilename(f), exportFragmentToMd(f));
    }
    setMsg({ type: 'ok', text: `Exportados ${fragments.length} archivos .md.` });
  }

  function pickMdFile(onFile: (text: string, filename: string) => void) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.md,text/markdown,text/plain';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      onFile(await file.text(), file.name);
    };
    input.click();
  }

  function importSelectedMd(mode: 'content' | 'full') {
    if (!selected) return;
    pickMdFile((text, filename) => {
      try {
        const parsed = parseFragmentMd(text);
        if (!parsed.content.trim()) {
          setMsg({ type: 'err', text: 'El archivo .md está vacío.' });
          return;
        }
        const updated = applyImportedMd(selected, parsed, mode);
        const next = fragments.map((f) => (f.id === selected.id ? updated : f));
        persist(next);
        setSelectedId(updated.id);
        setMsg({
          type: 'ok',
          text:
            mode === 'content'
              ? `Contenido importado desde ${filename}.`
              : `Variante actualizada desde ${filename}.`,
        });
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Error al importar .md' });
      }
    });
  }

  function importNewVariantMd() {
    pickMdFile((text, filename) => {
      try {
        const parsed = parseFragmentMd(text);
        const frag = fragmentFromParsedMd(parsed, dim);
        const exists = fragments.some((f) => f.id === frag.id);
        const next = exists
          ? fragments.map((f) => (f.id === frag.id ? { ...frag, version: f.version + 1 } : f))
          : [...fragments, frag];
        persist(next);
        setSelectedId(frag.id);
        setMsg({
          type: 'ok',
          text: exists
            ? `Variante existente sobrescrita desde ${filename}.`
            : `Nueva variante importada desde ${filename}.`,
        });
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Error al importar .md' });
      }
    });
  }

  return (
    <div>
      {msg ? <div className={`msg ${msg.type}`}>{msg.text}</div> : null}

      <div className="card">
        <h2>Editor de fragmentos</h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', margin: '0 0 1rem' }}>
          Cada fragmento es un bloque .md que se combina según las respuestas del onboarding.
        </p>

        <div className="dim-tabs">
          {DIMENSIONS.map((d) => (
            <button
              key={d}
              type="button"
              className={`dim-tab tab ${dim === d ? 'active' : ''}`}
              onClick={() => {
                setDim(d);
                const first = fragments.find((f) => f.dimension === d);
                setSelectedId(first?.id ?? null);
              }}
            >
              {DIM_LABELS[d]} ({fragments.filter((f) => f.dimension === d).length})
            </button>
          ))}
        </div>

        <ul className="fragment-list">
          {inDim.map((f) => (
            <li key={f.id} className="fragment-item">
              <button
                type="button"
                className={selected?.id === f.id ? 'option-btn selected' : 'option-btn'}
                style={{ flex: 1, margin: 0 }}
                onClick={() => setSelectedId(f.id)}
              >
                <strong>{f.label}</strong>
                <span style={{ color: 'var(--muted)', marginLeft: '0.5rem' }}>({f.key})</span>
              </button>
            </li>
          ))}
        </ul>

        <div className="btn-row">
          <button type="button" className="primary" onClick={addFragment}>
            + Variante
          </button>
          <button type="button" onClick={duplicateSelected} disabled={!selected}>
            Duplicar
          </button>
          <button type="button" className="danger" onClick={deleteSelected} disabled={!selected}>
            Eliminar
          </button>
        </div>
      </div>

      {selected ? (
        <div className="card">
          <h2>Editar: {selected.label}</h2>
          <label htmlFor="frag-label">Nombre visible</label>
          <input
            id="frag-label"
            value={selected.label}
            onChange={(e) => updateSelected({ label: e.target.value })}
          />
          <label htmlFor="frag-key">Clave (key)</label>
          <input
            id="frag-key"
            value={selected.key}
            onChange={(e) =>
              updateSelected({ key: e.target.value, id: `${selected.dimension}:${e.target.value}` })
            }
          />
          <label htmlFor="frag-content">Contenido (Markdown)</label>
          <textarea
            id="frag-content"
            value={selected.content}
            onChange={(e) => updateSelected({ content: e.target.value })}
            rows={14}
          />

          <h3>Archivo .md de esta variante</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.85rem', margin: '0 0 0.5rem' }}>
            Exporta o importa solo esta variante. El .md incluye metadatos en frontmatter (id,
            dimension, key, label).
          </p>
          <div className="btn-row">
            <button type="button" className="primary" onClick={exportSelectedMd}>
              Exportar .md
            </button>
            <button type="button" onClick={() => importSelectedMd('content')}>
              Importar contenido
            </button>
            <button type="button" onClick={() => importSelectedMd('full')}>
              Importar .md completo
            </button>
          </div>
        </div>
      ) : null}

      <div className="card">
        <h2>Exportar / importar .md</h2>
        <p style={{ color: 'var(--muted)', fontSize: '0.9rem', margin: '0 0 0.75rem' }}>
          Cada variante puede guardarse como <code>{'{dimension}-{key}.md'}</code>. Importar
          contenido solo actualiza el texto; importar completo también aplica metadatos del
          frontmatter.
        </p>
        <div className="btn-row">
          <button type="button" onClick={exportDimensionMd}>
            Exportar dimensión actual (.md)
          </button>
          <button type="button" onClick={exportAllMd}>
            Exportar todas las variantes (.md)
          </button>
          <button type="button" onClick={importNewVariantMd}>
            Importar nueva variante (.md)
          </button>
        </div>
      </div>

      <div className="card">
        <h2>Backup del equipo (JSON)</h2>
        <div className="btn-row">
          <button type="button" onClick={handleExport}>
            Exportar JSON
          </button>
          <button type="button" onClick={handleImport}>
            Importar JSON
          </button>
          <button type="button" className="danger" onClick={handleRestore}>
            Restaurar defaults
          </button>
        </div>
      </div>
    </div>
  );
}
