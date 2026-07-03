import { useState } from 'react';
import type { CoachFragment } from '@training-coach/coach-prompts';
import { FragmentBuilder } from './components/FragmentBuilder';
import { FragmentEditor } from './components/FragmentEditor';
import { OnboardingSimulator } from './components/OnboardingSimulator';
import { loadFragments } from './lib/storage';

type Tab = 'simulator' | 'builder' | 'editor';

export default function App() {
  const [tab, setTab] = useState<Tab>('simulator');
  const [fragments, setFragments] = useState<CoachFragment[]>(() => loadFragments());

  return (
    <div className="app">
      <header className="app-header">
        <h1>Coach Lab</h1>
        <p>
          Generá tu coach personalizado para Training Coach: onboarding, fragmentos .md y guardado en el repo.
        </p>
      </header>

      <nav className="tabs">
        <button
          type="button"
          className={`tab ${tab === 'simulator' ? 'active' : ''}`}
          onClick={() => setTab('simulator')}
        >
          Simulador onboarding
        </button>
        <button
          type="button"
          className={`tab ${tab === 'builder' ? 'active' : ''}`}
          onClick={() => setTab('builder')}
        >
          Constructor .md
        </button>
        <button
          type="button"
          className={`tab ${tab === 'editor' ? 'active' : ''}`}
          onClick={() => setTab('editor')}
        >
          Editor de fragmentos
        </button>
      </nav>

      {tab === 'simulator' ? (
        <OnboardingSimulator fragments={fragments} />
      ) : tab === 'builder' ? (
        <FragmentBuilder fragments={fragments} onChange={setFragments} />
      ) : (
        <FragmentEditor fragments={fragments} onChange={setFragments} />
      )}
    </div>
  );
}
