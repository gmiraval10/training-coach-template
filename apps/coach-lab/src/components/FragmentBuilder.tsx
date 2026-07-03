import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CoachFragment } from '@training-coach/coach-prompts';
import { loadBuilderDrafts, saveBuilderDraft, type BuilderDraft } from '../lib/builderDrafts';
import {
  BUILDER_SECTIONS,
  buildMarkdownFromSelection,
  countWords,
  fragmentIdForVariant,
  getBuilderSection,
  type BuilderSectionId,
  type FeatureChip,
  wordCountStatus,
} from '../lib/featureCatalog';
import {
  applyImportedMd,
  downloadTextFile,
  exportFragmentToMd,
  fragmentFilename,
  parseFragmentMd,
} from '../lib/fragmentMd';
import { saveFragments } from '../lib/storage';

type Props = {
  fragments: CoachFragment[];
  onChange: (next: CoachFragment[]) => void;
};

const APP_CAPABILITIES_HEADING = '## Capacidades de la app en Routine Diet';

type FeatureChipGroup = {
  name: string;
  chips: FeatureChip[];
};

function groupChips(chips: FeatureChip[]): FeatureChipGroup[] {
  const groups = new Map<string, FeatureChip[]>();
  for (const c of chips) {
    const g = c.group ?? 'General';
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push(c);
  }
  return Array.from(groups.entries()).map(([name, list]) => ({ name, chips: list }));
}

export function FragmentBuilder({ fragments, onChange }: Props) {
  const [sectionId, setSectionId] = useState<BuilderSectionId>('base');
  const [variantKey, setVariantKey] = useState('default');
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [drafts, setDrafts] = useState(() => loadBuilderDrafts());

  const section = useMemo(() => getBuilderSection(sectionId), [sectionId]);
  const variant = useMemo(
    () => section?.variants.find((v) => v.key === variantKey) ?? section?.variants[0],
    [section, variantKey],
  );
  const fragmentId = useMemo(() => {
    if (!section || !variant) return '';
    return fragmentIdForVariant(sectionId, variant.key);
  }, [sectionId, section, variant]);

  const existingFragment = useMemo(
    () => fragments.find((f) => f.id === fragmentId),
    [fragments, fragmentId],
  );

  const storedDraft = drafts[fragmentId];
  const draft: BuilderDraft = storedDraft ?? {
    selectedChipIds: [],
    draftContent: existingFragment?.content ?? '',
    manualEdit: false,
  };

  const selectedSet = useMemo(() => new Set(draft.selectedChipIds), [draft.selectedChipIds]);

  const generatedContent = useMemo(() => {
    if (!variant || !section) return '';
    return buildMarkdownFromSelection(variant.chips, selectedSet, {
      useBullets: section.useBullets,
    });
  }, [variant, section, selectedSet]);

  const displayContent = draft.manualEdit ? draft.draftContent : generatedContent || draft.draftContent;

  const wordCount = countWords(displayContent);
  const wcStatus = section ? wordCountStatus(wordCount, section.wordMin, section.wordMax) : 'ok';

  useEffect(() => {
    if (!section) return;
    if (!section.variants.some((v) => v.key === variantKey)) {
      setVariantKey(section.variants[0]?.key ?? 'default');
    }
  }, [section, variantKey]);

  const updateDraft = useCallback((id: string, next: BuilderDraft) => {
    setDrafts((prev) => {
      const merged = { ...prev, [id]: next };
      saveBuilderDraft(id, next);
      return merged;
    });
  }, []);

  function toggleChip(chipId: string) {
    if (!fragmentId) return;
    const nextIds = selectedSet.has(chipId)
      ? draft.selectedChipIds.filter((x) => x !== chipId)
      : [...draft.selectedChipIds, chipId];
    updateDraft(fragmentId, {
      selectedChipIds: nextIds,
      draftContent: draft.draftContent,
      manualEdit: false,
    });
  }

  function selectAllChips() {
    if (!fragmentId || !variant) return;
    updateDraft(fragmentId, {
      selectedChipIds: variant.chips.map((c) => c.id),
      draftContent: draft.draftContent,
      manualEdit: false,
    });
  }

  function clearChips() {
    if (!fragmentId) return;
    updateDraft(fragmentId, { selectedChipIds: [], draftContent: '', manualEdit: false });
  }

  function onContentEdit(text: string) {
    if (!fragmentId) return;
    updateDraft(fragmentId, {
      selectedChipIds: draft.selectedChipIds,
      draftContent: text,
      manualEdit: true,
    });
  }

  function regenerateFromChips() {
    if (!fragmentId) return;
    updateDraft(fragmentId, {
      selectedChipIds: draft.selectedChipIds,
      draftContent: generatedContent,
      manualEdit: false,
    });
    setMsg({ type: 'ok', text: 'Texto regenerado desde los features marcados.' });
  }

  function persistFragments(next: CoachFragment[]) {
    saveFragments(next);
    onChange(next);
  }

  function applyToFragment() {
    if (sectionId === 'app_capabilities') {
      setMsg({ type: 'err', text: 'Usa "Insertar en base" para capacidades de app.' });
      return;
    }
    if (!existingFragment) {
      setMsg({ type: 'err', text: 'Fragmento no encontrado en la biblioteca.' });
      return;
    }
    const content = displayContent.trim();
    if (!content) {
      setMsg({ type: 'err', text: 'El contenido está vacío.' });
      return;
    }
    const next = fragments.map((f) =>
      f.id === fragmentId ? { ...f, content, version: f.version + 1 } : f,
    );
    persistFragments(next);
    setMsg({ type: 'ok', text: `Guardado en ${fragmentId}` });
  }

  function exportMd() {
    if (sectionId === 'app_capabilities') {
      const md = buildMarkdownFromSelection(variant?.chips ?? [], selectedSet, {
        useBullets: true,
        intro: APP_CAPABILITIES_HEADING,
      });
      downloadTextFile('app-capabilities.md', md.trim() ? `${md.trim()}\n` : '');
      setMsg({ type: 'ok', text: 'Exportado app-capabilities.md' });
      return;
    }
    if (!existingFragment) return;
    const frag = { ...existingFragment, content: displayContent.trim() };
    downloadTextFile(fragmentFilename(frag), exportFragmentToMd(frag));
    setMsg({ type: 'ok', text: `Exportado ${fragmentFilename(frag)}` });
  }

  function insertIntoBase() {
    const capMd = buildMarkdownFromSelection(variant?.chips ?? [], selectedSet, {
      useBullets: true,
      intro: APP_CAPABILITIES_HEADING,
    });
    if (!capMd.trim()) {
      setMsg({ type: 'err', text: 'Marca al menos una capacidad.' });
      return;
    }
    const base = fragments.find((f) => f.id === 'base:default');
    if (!base) {
      setMsg({ type: 'err', text: 'No existe fragmento base:default' });
      return;
    }
    let content = base.content.trim();
    if (content.includes(APP_CAPABILITIES_HEADING)) {
      const parts = content.split(APP_CAPABILITIES_HEADING);
      content = parts[0].trim();
    }
    const nextContent = `${content}\n\n${capMd.trim()}`;
    const next = fragments.map((f) =>
      f.id === 'base:default' ? { ...f, content: nextContent, version: f.version + 1 } : f,
    );
    persistFragments(next);
    setMsg({ type: 'ok', text: 'Capacidades insertadas en base:default' });
  }

  function copyContent() {
    void navigator.clipboard.writeText(displayContent);
    setMsg({ type: 'ok', text: 'Copiado al portapapeles.' });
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

  function importContent() {
    if (!existingFragment) {
      setMsg({ type: 'err', text: 'No hay fragmento seleccionado para importar.' });
      return;
    }
    pickMdFile((text, filename) => {
      try {
        const parsed = parseFragmentMd(text);
        const updated = applyImportedMd(existingFragment, parsed, 'content');
        if (!fragmentId) return;
        updateDraft(fragmentId, {
          selectedChipIds: draft.selectedChipIds,
          draftContent: updated.content,
          manualEdit: true,
        });
        setMsg({ type: 'ok', text: `Contenido importado desde ${filename}.` });
      } catch (e) {
        setMsg({ type: 'err', text: e instanceof Error ? e.message : 'Error al importar .md' });
      }
    });
  }

  const chipGroups = useMemo(() => (variant ? groupChips(variant.chips) : []), [variant]);

  if (!section || !variant) return null;

  return (
    <div>
      {msg ? <div className={`msg ${msg.type}`}>{msg.text}</div> : null}

      <nav className="builder-section-nav">
        {BUILDER_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={`dim-tab tab ${sectionId === s.id ? 'active' : ''}`}
            onClick={() => {
              setSectionId(s.id);
              setVariantKey(s.variants[0]?.key ?? 'default');
            }}
          >
            {s.title}
          </button>
        ))}
      </nav>

      <div className="card">
        <h2>{section.title}</h2>
        <p className="builder-section-desc">{section.description}</p>

        {section.variants.length > 1 ? (
          <div className="dim-tabs builder-variant-tabs">
            {section.variants.map((v) => (
              <button
                key={v.key}
                type="button"
                className={`dim-tab tab ${variantKey === v.key ? 'active' : ''}`}
                onClick={() => setVariantKey(v.key)}
              >
                {v.label}
              </button>
            ))}
          </div>
        ) : null}

        {sectionId === 'app_capabilities' ? (
          <p className="builder-hint">
            Pensado para pegar en fragmento <code>base</code> o documentación de producto. No se
            compone sola en el prompt.
          </p>
        ) : null}
        {sectionId === 'muscle_focus' ? (
          <p className="builder-hint">
            La prioridad muscular se define en el <strong>simulador de onboarding</strong> (
            <code>muscleFocus</code>) y se inyecta automáticamente al compilar el prompt. Usa esta
            sección solo para redactar texto de referencia.
          </p>
        ) : null}

        <div className="btn-row builder-chip-actions">
          <button type="button" onClick={selectAllChips}>
            Marcar todos
          </button>
          <button type="button" onClick={clearChips}>
            Limpiar
          </button>
          <button type="button" onClick={regenerateFromChips}>
            Regenerar desde chips
          </button>
        </div>

        {chipGroups.map((group) => (
          <div key={group.name} className="feature-group">
            <h3>{group.name}</h3>
            <ul className="feature-chip-list">
              {group.chips.map((c) => (
                <li key={c.id}>
                  <label className="feature-chip-label">
                    <input
                      type="checkbox"
                      checked={selectedSet.has(c.id)}
                      onChange={() => toggleChip(c.id)}
                    />
                    <span>
                      <strong>{c.label}</strong>
                      <span className="feature-chip-hint">{c.sentence}</span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <h3>Vista previa del .md</h3>
        <p className={`word-count word-count-${wcStatus}`}>
          {`${wordCount} palabras (objetivo ${section.wordMin}–${section.wordMax})`}
          {draft.manualEdit ? ' · editado a mano' : ''}
        </p>
        <textarea
          className="builder-preview"
          rows={12}
          value={displayContent}
          onChange={(e) => onContentEdit(e.target.value)}
        />

        <div className="btn-row">
          {sectionId === 'app_capabilities' ? (
            <>
              <button type="button" className="primary" onClick={insertIntoBase}>
                Insertar en base
              </button>
              <button type="button" onClick={exportMd}>
                Exportar .md
              </button>
            </>
          ) : (
            <>
              <button type="button" className="primary" onClick={applyToFragment}>
                Aplicar al fragmento
              </button>
              <button type="button" onClick={exportMd}>
                Exportar .md
              </button>
            </>
          )}
          <button type="button" onClick={copyContent}>
            Copiar
          </button>
          {sectionId !== 'app_capabilities' && sectionId !== 'muscle_focus' ? (
            <button type="button" onClick={importContent}>
              Importar contenido
            </button>
          ) : null}
        </div>

        {existingFragment && sectionId !== 'app_capabilities' ? (
          <p className="builder-fragment-id">
            Fragmento: <code>{fragmentId}</code>
          </p>
        ) : null}
      </div>
    </div>
  );
}
