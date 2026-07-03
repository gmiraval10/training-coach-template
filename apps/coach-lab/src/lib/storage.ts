import { DEFAULT_FRAGMENTS, type CoachFragment, type OnboardingProfile } from '@training-coach/coach-prompts';

export const FRAGMENTS_KEY = 'coach_lab_fragments_v1';
export const PROFILES_KEY = 'coach_lab_profiles_v1';

export type SavedProfile = {
  id: string;
  label: string;
  profile: OnboardingProfile;
  composedCode: string;
  savedAt: number;
};

function mergeWithDefaults(loaded: CoachFragment[]): CoachFragment[] {
  const map = new Map(loaded.map((f) => [f.id, f]));
  for (const d of DEFAULT_FRAGMENTS) {
    if (!map.has(d.id)) map.set(d.id, d);
  }
  return Array.from(map.values());
}

export function loadFragments(): CoachFragment[] {
  try {
    const raw = localStorage.getItem(FRAGMENTS_KEY);
    if (!raw) return [...DEFAULT_FRAGMENTS];
    const parsed = JSON.parse(raw) as CoachFragment[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_FRAGMENTS];
    return mergeWithDefaults(parsed);
  } catch {
    return [...DEFAULT_FRAGMENTS];
  }
}

export function saveFragments(fragments: CoachFragment[]): void {
  localStorage.setItem(FRAGMENTS_KEY, JSON.stringify(fragments));
}

export function resetFragments(): CoachFragment[] {
  const next = [...DEFAULT_FRAGMENTS];
  saveFragments(next);
  return next;
}

export function loadSavedProfiles(): SavedProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedProfile[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProfileEntry(entry: SavedProfile): void {
  const list = loadSavedProfiles();
  const idx = list.findIndex((p) => p.id === entry.id);
  if (idx >= 0) list[idx] = entry;
  else list.unshift(entry);
  localStorage.setItem(PROFILES_KEY, JSON.stringify(list.slice(0, 50)));
}

export function deleteSavedProfile(id: string): void {
  const list = loadSavedProfiles().filter((p) => p.id !== id);
  localStorage.setItem(PROFILES_KEY, JSON.stringify(list));
}

export function exportFragmentsJson(fragments: CoachFragment[]): string {
  return JSON.stringify({ version: 1, fragments }, null, 2);
}

export function importFragmentsJson(json: string): CoachFragment[] {
  const data = JSON.parse(json) as { fragments?: CoachFragment[] };
  if (!data.fragments || !Array.isArray(data.fragments)) {
    throw new Error('JSON inválido: falta el array "fragments"');
  }
  for (const f of data.fragments) {
    if (!f.id || !f.dimension || !f.key || !f.content) {
      throw new Error('Fragmento incompleto en el JSON');
    }
  }
  return data.fragments;
}
