import type { CoachFragment, FragmentDimension } from '@training-coach/coach-prompts';

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;

export function fragmentFilename(frag: CoachFragment): string {
  const safe = `${frag.dimension}-${frag.key}`.replace(/[^a-z0-9_-]/gi, '_');
  return `${safe}.md`;
}

export function exportFragmentToMd(frag: CoachFragment): string {
  const header = [
    '---',
    `id: ${frag.id}`,
    `dimension: ${frag.dimension}`,
    `key: ${frag.key}`,
    `label: ${JSON.stringify(frag.label)}`,
    `version: ${frag.version}`,
    '---',
    '',
  ].join('\n');
  return header + frag.content.trimEnd() + '\n';
}

export type ParsedFragmentMd = {
  meta: Partial<{
    id: string;
    dimension: FragmentDimension;
    key: string;
    label: string;
    version: number;
  }>;
  content: string;
};

export function parseFragmentMd(text: string): ParsedFragmentMd {
  const trimmed = text.trim();
  const match = trimmed.match(FRONTMATTER_RE);
  if (!match) {
    return { meta: {}, content: trimmed };
  }

  const meta: ParsedFragmentMd['meta'] = {};
  const yaml = match[1];
  const content = match[2].trim();

  for (const line of yaml.split('\n')) {
    const colon = line.indexOf(':');
    if (colon < 0) continue;
    const key = line.slice(0, colon).trim();
    let value: string = line.slice(colon + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (key === 'id') meta.id = value;
    else if (key === 'dimension') meta.dimension = value as FragmentDimension;
    else if (key === 'key') meta.key = value;
    else if (key === 'label') meta.label = value;
    else if (key === 'version') meta.version = Number(value) || 1;
  }

  return { meta, content };
}

export function applyImportedMd(
  target: CoachFragment,
  parsed: ParsedFragmentMd,
  mode: 'content' | 'full',
): CoachFragment {
  if (mode === 'content') {
    return {
      ...target,
      content: parsed.content,
      version: target.version + 1,
    };
  }

  const dimension = parsed.meta.dimension ?? target.dimension;
  const key = parsed.meta.key ?? target.key;
  return {
    id: parsed.meta.id ?? `${dimension}:${key}`,
    dimension,
    key,
    label: parsed.meta.label ?? target.label,
    content: parsed.content,
    version: (parsed.meta.version ?? target.version) + 1,
  };
}

export function fragmentFromParsedMd(
  parsed: ParsedFragmentMd,
  fallbackDimension: FragmentDimension,
): CoachFragment {
  const dimension = parsed.meta.dimension ?? fallbackDimension;
  const key = parsed.meta.key ?? `imported_${Date.now().toString(36).slice(2, 6)}`;
  return {
    id: parsed.meta.id ?? `${dimension}:${key}`,
    dimension,
    key,
    label: parsed.meta.label ?? key,
    content: parsed.content || 'Describe el comportamiento del coach para esta variante.',
    version: parsed.meta.version ?? 1,
  };
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
