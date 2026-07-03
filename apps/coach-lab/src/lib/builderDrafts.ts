export const BUILDER_DRAFTS_KEY = 'coach_lab_builder_drafts_v1';

export type BuilderDraft = {
  selectedChipIds: string[];
  draftContent: string;
  manualEdit: boolean;
};

export type BuilderDraftsStore = Record<string, BuilderDraft>;

export function loadBuilderDrafts(): BuilderDraftsStore {
  try {
    const raw = sessionStorage.getItem(BUILDER_DRAFTS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as BuilderDraftsStore;
  } catch {
    return {};
  }
}

export function saveBuilderDraft(fragmentId: string, draft: BuilderDraft): void {
  const store = loadBuilderDrafts();
  store[fragmentId] = draft;
  sessionStorage.setItem(BUILDER_DRAFTS_KEY, JSON.stringify(store));
}

export function clearBuilderDraft(fragmentId: string): void {
  const store = loadBuilderDrafts();
  delete store[fragmentId];
  sessionStorage.setItem(BUILDER_DRAFTS_KEY, JSON.stringify(store));
}
